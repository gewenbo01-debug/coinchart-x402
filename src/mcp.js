/**
 * Streamable HTTP & stdio MCP Server for CoinChart x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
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
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_token_metrics",
    description:
      "Query live token price, market cap, FDV, 24h volume, circulating/total supply & DEX liquidity via CoinGecko, DefiLlama, and DexScreener (or pass sample=true).",
    annotations: {
      title: "Token Price, Mcap & Supply Oracle",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        token: { type: "string", description: "Symbol (BTC, SOL), CoinGecko ID (bitcoin), or chain:0xAddress" },
        chain: { type: "string", description: "Optional chain hint (base, ethereum, solana, arbitrum)" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_token_chart",
    description:
      "Fetch evenly-spaced DefiLlama historical price series, realized volatility, max drawdown, and SMA-7 trend regime (or pass sample=true).",
    annotations: {
      title: "DefiLlama Historical Price Chart & Volatility",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        coin: { type: "string", description: "Token symbol, CoinGecko ID, or chain:address" },
        span: { type: "integer", minimum: 3, maximum: 90, description: "Number of data points (3-90)" },
        period: { type: "string", enum: ["1h", "4h", "12h", "24h", "1d", "7d", "30d", "1w"] },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_token_change",
    description:
      "Compare multi-horizon token percentage price moves (1h/24h/7d/30d) and relative strength vs BTC across up to 12 coins.",
    annotations: {
      title: "Multi-Period Token % Change Ranker",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        coins: { type: "string", description: "Comma-separated symbols or IDs (e.g. bitcoin,ethereum,solana)" },
        period: { type: "string", enum: ["1h", "24h", "7d", "30d"] },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_perp_funding",
    description:
      "Aggregate live perpetual futures funding rate (8h & annualized APR), open interest, mark/index basis, and carry spread across Hyperliquid, Bitget, MEXC, and Kraken Futures.",
    annotations: {
      title: "4-Venue Perp Funding & Open Interest Oracle",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbol: { type: "string", description: "Base asset ticker (e.g. BTC, ETH, SOL, HYPE)" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_token_metrics_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live token price, market cap, FDV, volume, supply & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Token Metrics Oracle (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        token: { type: "string" },
        chain: { type: "string" },
      },
    },
  },
  {
    name: "get_token_chart_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): evenly-spaced DefiLlama price chart, volatility & max drawdown with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid DefiLlama Price Chart (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        coin: { type: "string" },
        span: { type: "integer", minimum: 3, maximum: 90 },
        period: { type: "string", enum: ["1h", "4h", "12h", "24h", "1d", "7d", "30d", "1w"] },
      },
    },
  },
  {
    name: "get_token_change_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): multi-period % price moves & BTC relative strength with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Token % Delta Ranker (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        coins: { type: "string" },
        period: { type: "string", enum: ["1h", "24h", "7d", "30d"] },
      },
    },
  },
  {
    name: "get_perp_funding_paid",
    description:
      "Paid x402 endpoint ($0.003 Base USDC): 4-venue perp funding APR, OI-weighted rate & carry spread with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid 4-Venue Perp Funding Oracle (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbol: { type: "string" },
      },
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function okContent(data, extra = {}) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    ...extra,
  };
}

function errContent(msg) {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: msg }) }],
  };
}

async function runPaidMcpTool({ args, headers, meta, baseUrl, amountAtomic, resourcePath, description, validateFn, execFn }) {
  const paymentPayload = extractPaymentHeader(headers || {}, meta);
  const resourceUrl = `${baseUrl}${resourcePath}`;
  if (!paymentPayload) {
    const reqBody = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description });
    return {
      isError: true,
      _meta: { "x402/error": reqBody },
      content: [{ type: "text", text: JSON.stringify(reqBody, null, 2) }],
    };
  }
  const err = validateFn ? validateFn(args) : null;
  if (err) return errContent(err);
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  if (!settled.ok) return errContent(`Payment verification failed: ${settled.reason}`);
  const out = await execFn(args);
  return okContent({ ...out, x402_settlement: settled.settlement });
}

export async function handleMcpRequest(rpc, { headers = {}, baseUrl = "https://coinchart.psyverse.fun", fetchFn = fetch } = {}) {
  if (!rpc || rpc.jsonrpc !== "2.0") {
    return { jsonrpc: "2.0", id: rpc?.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" } };
  }
  const { id, method, params = {} } = rpc;
  if (method === "notifications/initialized") return null;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      },
    };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};
    const meta = params?._meta || {};

    try {
      if (name === "get_token_metrics") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okContent(getSampleMetrics()) };
        const token = args.token || "bitcoin";
        const err = validateTokenParam(token);
        if (err) return { jsonrpc: "2.0", id, result: errContent(err) };
        return { jsonrpc: "2.0", id, result: okContent(await fetchTokenMetrics({ token, chain: args.chain || "", fetchFn })) };
      }

      if (name === "get_token_chart") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okContent(getSampleChart()) };
        const coin = args.coin || "bitcoin";
        const err = validateTokenParam(coin) || validateChartParams({ span: args.span ?? 14, period: args.period ?? "1d" });
        if (err) return { jsonrpc: "2.0", id, result: errContent(err) };
        return { jsonrpc: "2.0", id, result: okContent(await fetchTokenChart({ token: coin, span: args.span ?? 14, period: args.period ?? "1d", fetchFn })) };
      }

      if (name === "get_token_change") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okContent(getSampleChange()) };
        return { jsonrpc: "2.0", id, result: okContent(await fetchTokenChange({ coins: args.coins || "bitcoin,ethereum,solana", period: args.period || "7d", fetchFn })) };
      }

      if (name === "get_perp_funding") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okContent(getSampleFunding()) };
        const sym = args.symbol || "BTC";
        const err = validatePerpSymbol(sym);
        if (err) return { jsonrpc: "2.0", id, result: errContent(err) };
        return { jsonrpc: "2.0", id, result: okContent(await fetchCrossExchangePerpFunding({ symbol: sym, fetchFn })) };
      }

      if (name === "get_token_metrics_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          meta,
          baseUrl,
          amountAtomic: PRICING.metricsAtomic,
          resourcePath: "/api/token/metrics",
          description: "Live token price, market cap, volume & supply oracle ($0.002 Base USDC)",
          validateFn: (a) => validateTokenParam(a.token || "bitcoin"),
          execFn: (a) => fetchTokenMetrics({ token: a.token || "bitcoin", chain: a.chain || "", fetchFn }),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "get_token_chart_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          meta,
          baseUrl,
          amountAtomic: PRICING.chartAtomic,
          resourcePath: "/api/token/chart",
          description: "Evenly-spaced DefiLlama price chart & volatility oracle ($0.002 Base USDC)",
          validateFn: (a) => validateTokenParam(a.coin || "bitcoin") || validateChartParams({ span: a.span ?? 14, period: a.period ?? "1d" }),
          execFn: (a) => fetchTokenChart({ token: a.coin || "bitcoin", span: a.span ?? 14, period: a.period ?? "1d", fetchFn }),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "get_token_change_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          meta,
          baseUrl,
          amountAtomic: PRICING.changeAtomic,
          resourcePath: "/api/token/change",
          description: "Multi-horizon token % change & BTC relative strength ($0.002 Base USDC)",
          validateFn: null,
          execFn: (a) => fetchTokenChange({ coins: a.coins || "bitcoin,ethereum,solana", period: a.period || "7d", fetchFn }),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "get_perp_funding_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          meta,
          baseUrl,
          amountAtomic: PRICING.fundingAtomic,
          resourcePath: "/api/perp/funding",
          description: "4-venue perpetual funding rate & open interest oracle ($0.003 Base USDC)",
          validateFn: (a) => validatePerpSymbol(a.symbol || "BTC"),
          execFn: (a) => fetchCrossExchangePerpFunding({ symbol: a.symbol || "BTC", fetchFn }),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    } catch (err) {
      return { jsonrpc: "2.0", id, result: errContent(err.message) };
    }
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
