/**
 * Shared HTTP router for Vercel Serverless (api/index.js) and local Node server (server.js).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_URL,
  COINCHART_GUIDES,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  fetchCrossExchangePerpFunding,
  fetchTokenChange,
  fetchTokenChart,
  fetchTokenMetrics,
  getSampleChange,
  getSampleChart,
  getSampleFunding,
  getSampleMetrics,
  validateChartParams,
  validatePerpSymbol,
  validateTokenParam,
} from "./coinEngine.js";
import { buildLlmsTxt, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (host.includes("coinchart.psyverse.fun")) return CANONICAL_URL;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handlePaidX402Route({
  req,
  res,
  baseUrl,
  amountAtomic,
  description,
  bazaarMeta,
  validateInput,
  runner,
}) {
  const resourceUrl = `${baseUrl}${new URL(req.url, baseUrl).pathname}`;
  const paymentPayload = extractPaymentHeader(req.headers);

  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const inputError = validateInput ? validateInput() : null;
  if (inputError) {
    return sendJson(req, res, 400, { error: inputError });
  }

  let settled;
  try {
    settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  } catch (err) {
    return sendJson(req, res, 400, { error: err?.message || "Invalid request parameters" });
  }

  if (!settled.ok) {
    const body = {
      ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta }),
      verificationFailedReason: settled.reason,
    };
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const result = await runner();
  const receiptHeader = encodeBase64Json({ success: true, payer: settled.payer, settlement: settled.settlement });
  return sendJson(
    req,
    res,
    200,
    { ...result, x402_settlement: settled.settlement },
    { "PAYMENT-RESPONSE": receiptHeader, "X-PAYMENT-RESPONSE": receiptHeader }
  );
}

export async function routeRequest(req, res, { fetchFn = fetch } = {}) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  const baseUrl = getBaseUrl(req);
  const parsedUrl = new URL(req.url, baseUrl);
  const pathname = parsedUrl.pathname;

  try {
    if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
      return sendHtml(req, res, 200, renderHomePage(baseUrl));
    }

    if (pathname.startsWith("/guides/") && (req.method === "GET" || req.method === "HEAD")) {
      const slug = pathname.replace("/guides/", "").replace(/\/$/, "");
      const guide = COINCHART_GUIDES.find((g) => g.slug === slug);
      if (!guide) return sendJson(req, res, 404, { error: "Guide not found" });
      return sendHtml(req, res, 200, renderGuidePage(guide, baseUrl));
    }

    if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
      const mode = parsedUrl.searchParams.get("mode") || "metrics";
      const sample =
        mode === "chart"
          ? getSampleChart()
          : mode === "change"
            ? getSampleChange()
            : mode === "funding"
              ? getSampleFunding()
              : getSampleMetrics();
      return sendHtml(req, res, 200, renderReportPage(sample, baseUrl));
    }

    if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
      const sample = getSampleFunding();
      const metric = `${sample.venuesResponded} Venues · ${sample.oiWeightedFundingAprPct}% APR`;
      return sendRaw(req, res, 200, renderBadgeSvg({ label: "CoinChart x402", metric }), {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }

    if (pathname === "/icon.svg" && (req.method === "GET" || req.method === "HEAD")) {
      const buf = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"));
      return sendRaw(req, res, 200, buf, { "Content-Type": "image/svg+xml; charset=utf-8" });
    }

    if (pathname === "/og.png" && (req.method === "GET" || req.method === "HEAD")) {
      const ogPath = path.join(PUBLIC_DIR, "og.png");
      if (fs.existsSync(ogPath)) {
        return sendRaw(req, res, 200, fs.readFileSync(ogPath), { "Content-Type": "image/png" });
      }
      return sendJson(req, res, 404, { error: "og.png not generated yet" });
    }

    if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`, {
        "Content-Type": "text/plain; charset=utf-8",
      });
    }

    if (pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
      const urls = [`${baseUrl}/`, `${baseUrl}/report`, ...COINCHART_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`)];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc></url>`)
        .join("\n")}\n</urlset>\n`;
      return sendRaw(req, res, 200, xml, { "Content-Type": "application/xml; charset=utf-8" });
    }

    if (pathname === "/llms.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(req, res, 200, buildLlmsTxt(baseUrl), { "Content-Type": "text/plain; charset=utf-8" });
    }

    if (pathname === "/openapi.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
    }

    if (
      (pathname === "/.well-known/x402" ||
        pathname === "/.well-known/x402.json" ||
        pathname === "/api/x402/catalog") &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      return sendJson(req, res, 200, buildX402Catalog(baseUrl));
    }

    if (pathname === "/.well-known/mcp.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
        name: "io.github.gewenbo01-debug/coinchart-x402",
        title: SERVICE_NAME,
        version: SERVICE_VERSION,
        description: "Zero-key token price/mcap/supply, DefiLlama price charts, % change & 4-venue perp funding/OI oracle.",
        url: baseUrl,
        remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
      });
    }

    if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        status: "ok",
        service: SERVICE_ID,
        version: SERVICE_VERSION,
        payTo: PAY_TO_ADDRESS,
        ens: "gewenbo.eth",
        network: "eip155:8453",
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === "/api/sample/metrics" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleMetrics());
    }
    if (pathname === "/api/sample/chart" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleChart());
    }
    if (pathname === "/api/sample/change" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleChange());
    }
    if (pathname === "/api/sample/funding" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleFunding());
    }
    if (pathname === "/api/kit-manifest" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getKitManifest());
    }
    if (pathname === "/api/sample-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const zip = buildSampleZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="coinchart-sample-kit.zip"',
        "Content-Length": String(zip.length),
      });
    }

    if (pathname === "/api/preview" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const mode = parsedUrl.searchParams.get("mode") || body.mode || "metrics";
      if (mode === "chart") {
        const coin = body.coin || body.token || parsedUrl.searchParams.get("coin") || parsedUrl.searchParams.get("token") || "bitcoin";
        const span = Number(body.span ?? parsedUrl.searchParams.get("span") ?? 14);
        const period = body.period || parsedUrl.searchParams.get("period") || "1d";
        const err = validateTokenParam(coin) || validateChartParams({ span, period });
        if (err) return sendJson(req, res, 400, { error: err });
        return sendJson(req, res, 200, await fetchTokenChart({ token: coin, span, period, fetchFn }));
      }
      if (mode === "change") {
        const coins = body.coins || parsedUrl.searchParams.get("coins") || "bitcoin,ethereum,solana";
        const period = body.period || parsedUrl.searchParams.get("period") || "7d";
        return sendJson(req, res, 200, await fetchTokenChange({ coins, period, fetchFn }));
      }
      if (mode === "funding") {
        const symbol = body.symbol || parsedUrl.searchParams.get("symbol") || "BTC";
        const err = validatePerpSymbol(symbol);
        if (err) return sendJson(req, res, 400, { error: err });
        return sendJson(req, res, 200, await fetchCrossExchangePerpFunding({ symbol, fetchFn }));
      }
      const token = body.token || parsedUrl.searchParams.get("token") || "bitcoin";
      const chain = body.chain || parsedUrl.searchParams.get("chain") || "";
      const err = validateTokenParam(token);
      if (err) return sendJson(req, res, 400, { error: err });
      return sendJson(req, res, 200, await fetchTokenMetrics({ token, chain, fetchFn }));
    }

    if (pathname === "/api/verify-tx" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({ chain: body.chain || "base", txHash: body.txHash || "", fetchFn });
      return sendJson(req, res, result.status, result);
    }

    if (pathname === "/api/download-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const token = parsedUrl.searchParams.get("token") || "";
      const check = verifyKitToken(token);
      if (!check.valid) return sendJson(req, res, 401, { error: check.reason });
      const zip = buildZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="coinchart-quant-kit-v1.0.zip"',
        "Content-Length": String(zip.length),
      });
    }

    if (pathname === "/api/token/metrics" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const token = body.token || parsedUrl.searchParams.get("token") || "bitcoin";
      const chain = body.chain || parsedUrl.searchParams.get("chain") || "";
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.metricsAtomic,
        description: "Live token price, market cap, FDV, 24h volume & supply oracle ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method,
          queryParams: { token: "bitcoin", chain: "base" },
          bodyParams: { token: "bitcoin", chain: "base" },
          outputExample: getSampleMetrics(),
        },
        validateInput: () => validateTokenParam(token),
        runner: () => fetchTokenMetrics({ token, chain, fetchFn }),
      });
    }

    if (pathname === "/api/token/chart" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const coin = body.coin || body.token || parsedUrl.searchParams.get("coin") || parsedUrl.searchParams.get("token") || "bitcoin";
      const span = Number(body.span ?? parsedUrl.searchParams.get("span") ?? 14);
      const period = body.period || parsedUrl.searchParams.get("period") || "1d";
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.chartAtomic,
        description: "Evenly-spaced DefiLlama price chart, volatility & max drawdown ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method,
          queryParams: { coin: "bitcoin", span: "14", period: "1d" },
          bodyParams: { coin: "bitcoin", span: 14, period: "1d" },
          outputExample: getSampleChart(),
        },
        validateInput: () => validateTokenParam(coin) || validateChartParams({ span, period }),
        runner: () => fetchTokenChart({ token: coin, span, period, fetchFn }),
      });
    }

    if (pathname === "/api/token/change" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const coins = body.coins || parsedUrl.searchParams.get("coins") || "bitcoin,ethereum,solana";
      const period = body.period || parsedUrl.searchParams.get("period") || "7d";
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.changeAtomic,
        description: "Multi-horizon token % price moves (1h/24h/7d/30d) & BTC relative strength ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method,
          queryParams: { coins: "bitcoin,ethereum,solana", period: "7d" },
          bodyParams: { coins: "bitcoin,ethereum,solana", period: "7d" },
          outputExample: getSampleChange(),
        },
        validateInput: () => null,
        runner: () => fetchTokenChange({ coins, period, fetchFn }),
      });
    }

    if (pathname === "/api/perp/funding" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const symbol = body.symbol || parsedUrl.searchParams.get("symbol") || "BTC";
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.fundingAtomic,
        description: "4-venue perpetual funding APR, OI-weighted rate & carry spread ($0.003 Base USDC)",
        bazaarMeta: {
          method: req.method,
          queryParams: { symbol: "BTC" },
          bodyParams: { symbol: "BTC" },
          outputExample: getSampleFunding(),
        },
        validateInput: () => validatePerpSymbol(symbol),
        runner: () => fetchCrossExchangePerpFunding({ symbol, fetchFn }),
      });
    }

    if (pathname === "/mcp" && req.method === "POST") {
      const rpc = await readJsonBody(req);
      const out = await handleMcpRequest(rpc, { headers: req.headers, baseUrl, fetchFn });
      if (out === null) {
        res.writeHead(204, corsHeaders());
        res.end();
        return;
      }
      return sendJson(req, res, 200, out);
    }

    if (pathname === "/mcp" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        protocol: "mcp-streamable-http",
        server: SERVICE_ID,
        version: SERVICE_VERSION,
        endpoint: `${baseUrl}/mcp`,
        tools: 8,
      });
    }

    return sendJson(req, res, 404, { error: `Not found: ${pathname}` });
  } catch (err) {
    return sendJson(req, res, 500, { error: err?.message || "Internal server error" });
  }
}
