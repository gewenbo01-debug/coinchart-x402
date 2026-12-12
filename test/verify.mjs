import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeSeriesAnalytics,
  fetchCrossExchangePerpFunding,
  fetchTokenChange,
  fetchTokenChart,
  fetchTokenMetrics,
  normalizeCoinId,
} from "../src/coinEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  evaluateStablecoinReceipt,
  getKitManifest,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";
import { BASE_USDC_ADDRESS, EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function createMockFetch() {
  return async (url) => {
    const u = String(url);
    if (u.includes("coins.llama.fi/prices/current")) {
      return new Response(
        JSON.stringify({
          coins: {
            "coingecko:bitcoin": { price: 48200, symbol: "BTC", confidence: 0.999 },
            "coingecko:ethereum": { price: 1471.2, symbol: "ETH", confidence: 0.998 },
            "coingecko:solana": { price: 84.5, symbol: "SOL", confidence: 0.995 },
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("api.coingecko.com/api/v3/coins/markets")) {
      return new Response(
        JSON.stringify([
          {
            id: "bitcoin",
            symbol: "btc",
            name: "Bitcoin",
            current_price: 48200,
            market_cap: 951820000000,
            fully_diluted_valuation: 1012200000000,
            total_volume: 24850000000,
            circulating_supply: 19747300,
            total_supply: 21000000,
            max_supply: 21000000,
            ath: 108786,
            ath_change_percentage: -55.69,
            price_change_percentage_1h_in_currency: 0.42,
            price_change_percentage_24h_in_currency: 2.18,
            price_change_percentage_7d_in_currency: 13.66,
            price_change_percentage_30d_in_currency: 19.45,
          },
        ]),
        { status: 200 }
      );
    }
    if (u.includes("coins.llama.fi/chart")) {
      return new Response(
        JSON.stringify({
          coins: {
            "coingecko:bitcoin": {
              symbol: "BTC",
              confidence: 0.99,
              prices: [
                { timestamp: 1796574345, price: 46800 },
                { timestamp: 1796660740, price: 47600 },
                { timestamp: 1796747140, price: 47100 },
                { timestamp: 1796833540, price: 48200 },
              ],
            },
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("coins.llama.fi/percentage")) {
      return new Response(
        JSON.stringify({
          coins: {
            "coingecko:bitcoin": u.includes("24h") ? 2.18 : 13.66,
            "coingecko:ethereum": u.includes("24h") ? 2.45 : 14.1,
            "coingecko:solana": u.includes("24h") ? 1.85 : 9.24,
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("api.hyperliquid.xyz/info")) {
      return new Response(
        JSON.stringify([
          { universe: [{ name: "BTC" }] },
          [{ funding: "0.0000125", openInterest: "18500", markPx: "48202.1", oraclePx: "48195.0", dayNtlVlm: "2150000000" }],
        ]),
        { status: 200 }
      );
    }
    if (u.includes("api.bitget.com")) {
      return new Response(
        JSON.stringify({
          data: [{ symbol: "BTCUSDT", markPrice: "48164", indexPrice: "48160", fundingRate: "0.000095", holdingAmount: "34000", usdtVolume: "4820000000" }],
        }),
        { status: 200 }
      );
    }
    if (u.includes("contract.mexc.com/api/v1/contract/funding_rate")) {
      return new Response(JSON.stringify({ data: { fundingRate: -0.000009, collectCycle: 8 } }), { status: 200 });
    }
    if (u.includes("contract.mexc.com/api/v1/contract/ticker")) {
      return new Response(JSON.stringify({ data: { fairPrice: 48170, indexPrice: 48164, holdVol: 100000, amount24: 1200000000 } }), { status: 200 });
    }
    if (u.includes("futures.kraken.com")) {
      return new Response(
        JSON.stringify({
          tickers: [{ symbol: "PF_XBTUSD", markPrice: 48198, indexPrice: 48194, fundingRate: 0.506, relativeFundingRate: 0.0000105, openInterest: 18000, volumeQuote: 640000000 }],
        }),
        { status: 200 }
      );
    }
    return new Response("{}", { status: 404 });
  };
}

const mockFetch = createMockFetch();

// 1. Engine & normalization tests
assert.equal(normalizeCoinId("BTC"), "coingecko:bitcoin");
assert.equal(normalizeCoinId("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "base"), "base:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913");

const metrics = await fetchTokenMetrics({ token: "BTC", fetchFn: mockFetch });
assert.equal(metrics.symbol, "BTC");
assert.equal(metrics.priceUsd, 48200);
assert.ok(metrics.auditReceipt.length === 64);

const chart = await fetchTokenChart({ token: "bitcoin", span: 4, period: "1d", fetchFn: mockFetch });
assert.equal(chart.trendRegime, "UPTREND");
assert.ok(chart.maxDrawdownPct < 0);
assert.equal(computeSeriesAnalytics(chart.series).highPrice, 48200);

const change = await fetchTokenChange({ coins: "bitcoin,ethereum,solana", period: "7d", fetchFn: mockFetch });
assert.equal(change.leader, "coingecko:ethereum");

const funding = await fetchCrossExchangePerpFunding({ symbol: "BTC", fetchFn: mockFetch });
assert.equal(funding.venuesResponded, 4);
assert.ok(funding.maxCarrySpreadAprPct > 5);
console.log("PASS 1: CoinChart engine, analytics, and 4-venue funding aggregation");

// 2. ZIP & 5-chain stablecoin receipt verification
const manifest = getKitManifest();
assert.equal(manifest.totalFiles, 8);
const fullZip = buildZipBuffer();
const sampleZip = buildSampleZipBuffer();
assert.equal(fullZip.readUInt32LE(0), 0x04034b50);
assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

const tmpZip = path.join(ROOT, "tmp-coinchart-test.zip");
fs.writeFileSync(tmpZip, fullZip);
execFileSync("python3", ["-c", `import zipfile, sys; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert len(z.namelist()) == 8`, tmpZip]);
fs.unlinkSync(tmpZip);

const paddedTo = "0x" + "0".repeat(24) + PAY_TO_ADDRESS.slice(2).toLowerCase();
const paddedFrom = "0x" + "0".repeat(24) + "11".repeat(20);
const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const receiptCheck = evaluateStablecoinReceipt({
  chainKey: "base",
  receipt: {
    status: "0x1",
    logs: [{ address: BASE_USDC_ADDRESS, topics: [transferTopic, paddedFrom, paddedTo], data: "0x" + (19_000_000n).toString(16) }],
  },
});
assert.equal(receiptCheck.verified, true);
assert.equal(receiptCheck.amountUsd, 19);
const tok = issueKitToken({ payer: "0x1", chain: "base", txHash: "0x" + "a".repeat(64), amountUsd: 19 });
assert.equal(verifyKitToken(tok).valid, true);
assert.equal(Object.keys(EVM_PAYMENT_CHAINS).length, 5);
console.log("PASS 2: ZIP integrity (Python zipfile.testzip) & 5-chain USDC receipt verification");

// 3. HTTP router tests
const srv = http.createServer((req, res) => routeRequest(req, res, { fetchFn: mockFetch }));
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;

try {
  for (const p of [
    "/",
    "/sitemap.xml",
    "/robots.txt",
    "/llms.txt",
    "/openapi.json",
    "/.well-known/x402.json",
    "/.well-known/mcp.json",
    "/api/health",
    "/api/sample/metrics",
    "/api/sample/chart",
    "/api/sample/change",
    "/api/sample/funding",
    "/api/kit-manifest",
    "/api/sample-kit",
    "/icon.svg",
    "/badge.svg",
    "/report",
    "/guides/defillama-token-price-chart-percentage-api",
  ]) {
    const r = await fetch(`${base}${p}`);
    assert.equal(r.status, 200, `GET ${p} expected 200`);
  }
  assert.equal((await fetch(`${base}/`, { method: "HEAD" })).status, 200);
  assert.equal((await fetch(`${base}/sitemap.xml`, { method: "HEAD" })).status, 200);

  const x402Doc = await (await fetch(`${base}/.well-known/x402.json`)).json();
  assert.equal(x402Doc.resources.length, 4);
  assert.equal(x402Doc.resources.some((r) => r.includes("/sample/")), false);

  for (const ep of ["/api/token/metrics", "/api/token/chart", "/api/token/change", "/api/perp/funding"]) {
    const rGet = await fetch(`${base}${ep}`);
    assert.equal(rGet.status, 402);
    assert.ok(rGet.headers.get("payment-required"));
    assert.ok((rGet.headers.get("access-control-expose-headers") || "").includes("PAYMENT-REQUIRED"));
    const rPost = await fetch(`${base}${ep}`, { method: "POST", body: "{}" });
    assert.equal(rPost.status, 402);
  }

  const badPaid = await fetch(`${base}/api/token/metrics?token=https://evil.local`, {
    headers: { "PAYMENT-SIGNATURE": Buffer.from(JSON.stringify({ x402Version: 2 })).toString("base64") },
  });
  assert.equal(badPaid.status, 400);

  const mcpList = await (
    await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    })
  ).json();
  assert.equal(mcpList.result.tools.length, 8);
  for (const t of mcpList.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.inputSchema.additionalProperties, false);
  }

  const zipDl = await fetch(`${base}/api/download-kit?token=${encodeURIComponent(tok)}`);
  assert.equal(zipDl.status, 200);
  assert.equal((await fetch(`${base}/api/download-kit`)).status, 401);
} finally {
  srv.close();
}
console.log("PASS 3: HTTP router, HEAD, dual GET/POST 402-first, CORS, x402.json & MCP annotations");

// 4. stdio MCP roundtrip
await new Promise((resolve, reject) => {
  const child = spawn("node", [path.join(ROOT, "bin/cli.mjs"), "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => {
    out += d.toString();
    if (out.includes("get_perp_funding")) {
      child.kill();
      resolve();
    }
  });
  child.on("error", reject);
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 5, method: "tools/list", params: {} }) + "\n");
});
console.log("PASS 4: stdio MCP round-trip verified");
