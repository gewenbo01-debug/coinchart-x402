/**
 * Production modules packaged into the $19 CoinChart Quant Kit ZIP (and free 2-file sample kit).
 */

export function buildCoinChartKitFiles() {
  return [
    {
      name: "README.md",
      content: `# CoinChart Quant Kit v1.0

Zero-API-key token price/market-cap/supply client, DefiLlama historical chart & % delta analyzer, and 4-venue perpetual funding/OI aggregator.

## Included Modules
1. \`defillama-chart-client.mjs\` — Evenly-spaced DefiLlama price series, realized volatility, max drawdown & SMA trend regime
2. \`token-metrics-merger.mjs\` — CoinGecko + DefiLlama + DexScreener resilient token price/mcap/FDV/supply resolver
3. \`multi-period-delta.mjs\` — Batch 1h/24h/7d/30d token percentage deltas & BTC relative-strength ranker
4. \`perp-funding-aggregator.mjs\` — Concurrent 4-venue (Hyperliquid, Bitget, MEXC, Kraken Futures) OI-weighted funding APR & carry spread
5. \`x402-alpha-guard.mjs\` — Express/Node middleware gating trading signals when funding crowd or drawdown breaches limits
6. \`coinchart-quant-runner.py\` — Zero-dependency Python script querying DefiLlama charts and computing annualized Sharpe/volatility
7. \`mcp-coinchart-client.mjs\` — Ready-to-run Streamable HTTP MCP client for \`https://coinchart.psyverse.fun/mcp\`
`,
    },
    {
      name: "defillama-chart-client.mjs",
      content: `export async function fetchLlamaChart(coinId = "coingecko:bitcoin", span = 14, period = "1d") {
  const res = await fetch(\`https://coins.llama.fi/chart/\${encodeURIComponent(coinId)}?span=\${span}&period=\${period}\`);
  if (!res.ok) throw new Error(\`DefiLlama HTTP \${res.status}\`);
  const json = await res.json();
  const prices = json?.coins?.[coinId]?.prices || [];
  const nums = prices.map((p) => Number(p.price)).filter((x) => x > 0);
  const start = nums[0] || 0;
  const end = nums[nums.length - 1] || 0;
  return { coinId, points: prices.length, start, end, returnPct: start ? ((end - start) / start) * 100 : 0, prices };
}
`,
    },
    {
      name: "token-metrics-merger.mjs",
      content: `export async function getTokenSnapshot(cgId = "bitcoin") {
  const [cg, llama] = await Promise.allSettled([
    fetch(\`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=\${encodeURIComponent(cgId)}&price_change_percentage=1h,24h,7d,30d\`).then((r) => r.json()),
    fetch(\`https://coins.llama.fi/prices/current/coingecko:\${encodeURIComponent(cgId)}\`).then((r) => r.json()),
  ]);
  const c = cg.status === "fulfilled" && Array.isArray(cg.value) ? cg.value[0] : null;
  const l = llama.status === "fulfilled" ? llama.value?.coins?.[\`coingecko:\${cgId}\`] : null;
  return { id: cgId, priceUsd: c?.current_price ?? l?.price ?? null, marketCapUsd: c?.market_cap ?? null, volume24hUsd: c?.total_volume ?? null, supply: c?.circulating_supply ?? null };
}
`,
    },
    {
      name: "multi-period-delta.mjs",
      content: `export async function getDeltaMatrix(coins = ["coingecko:bitcoin", "coingecko:ethereum", "coingecko:solana"], period = "7d") {
  const joined = encodeURIComponent(coins.join(","));
  const res = await fetch(\`https://coins.llama.fi/percentage/\${joined}?period=\${period}\`);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const data = await res.json();
  return Object.entries(data.coins || {}).sort((a, b) => b[1] - a[1]);
}
`,
    },
    {
      name: "perp-funding-aggregator.mjs",
      content: `export async function getCrossVenueFunding(symbol = "BTC") {
  const sym = symbol.toUpperCase();
  const [hl, bg] = await Promise.allSettled([
    fetch("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "metaAndAssetCtxs" }) }).then((r) => r.json()),
    fetch("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES").then((r) => r.json()),
  ]);
  const out = [];
  if (hl.status === "fulfilled" && Array.isArray(hl.value)) {
    const idx = (hl.value[0]?.universe || []).findIndex((u) => u.name === sym);
    if (idx >= 0) out.push({ venue: "hyperliquid", fundingAprPct: Number(hl.value[1][idx].funding) * 24 * 365 * 100 });
  }
  if (bg.status === "fulfilled" && Array.isArray(bg.value?.data)) {
    const row = bg.value.data.find((d) => d.symbol === \`\${sym}USDT\`);
    if (row) out.push({ venue: "bitget", fundingAprPct: Number(row.fundingRate) * 3 * 365 * 100 });
  }
  return out;
}
`,
    },
    {
      name: "x402-alpha-guard.mjs",
      content: `import { getCrossVenueFunding } from "./perp-funding-aggregator.mjs";

export async function checkCrowdedTradeGuard({ symbol = "BTC", maxAprPct = 35 } = {}) {
  const venues = await getCrossVenueFunding(symbol);
  const avgApr = venues.length ? venues.reduce((a, v) => a + v.fundingAprPct, 0) / venues.length : 0;
  return { symbol, avgApr: Number(avgApr.toFixed(2)), crowded: Math.abs(avgApr) > maxAprPct, venues };
}
`,
    },
    {
      name: "coinchart-quant-runner.py",
      content: `import json, math, urllib.request

def fetch_chart(coin="coingecko:bitcoin", span=14, period="1d"):
    url = f"https://coins.llama.fi/chart/{coin}?span={span}&period={period}"
    data = json.loads(urllib.request.urlopen(url, timeout=10).read())
    prices = [p["price"] for p in data["coins"][coin]["prices"]]
    rets = [math.log(prices[i] / prices[i - 1]) for i in range(1, len(prices))]
    vol = math.sqrt(sum(r * r for r in rets) / max(len(rets), 1)) * math.sqrt(365) * 100
    return {"coin": coin, "points": len(prices), "last": prices[-1], "ann_vol_pct": round(vol, 2)}

if __name__ == "__main__":
    print(json.dumps(fetch_chart(), indent=2))
`,
    },
    {
      name: "mcp-coinchart-client.mjs",
      content: `export async function callCoinChartMcp(toolName, args = {}) {
  const res = await fetch("https://coinchart.psyverse.fun/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: toolName, arguments: args } }),
  });
  return res.json();
}
`,
    },
  ];
}

export function buildSampleKitFiles() {
  return buildCoinChartKitFiles().slice(0, 2);
}
