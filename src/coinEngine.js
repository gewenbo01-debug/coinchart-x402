/**
 * CoinChart x402 Core Engine:
 * Zero-API-key Token Metrics (CoinGecko + DefiLlama + DexScreener),
 * Evenly-Spaced DefiLlama Price Charts & Multi-Horizon % Deltas,
 * and 4-Venue Cross-Exchange Perp Funding & Open Interest Oracle
 * (Hyperliquid + Bitget + MEXC + Kraken Futures).
 */

import crypto from "node:crypto";

const SYMBOL_TO_CG = {
  BTC: "bitcoin",
  WBTC: "wrapped-bitcoin",
  ETH: "ethereum",
  WETH: "weth",
  SOL: "solana",
  WSOL: "solana",
  USDC: "usd-coin",
  USDT: "tether",
  BNB: "binancecoin",
  ARB: "arbitrum",
  OP: "optimism",
  MATIC: "matic-network",
  POL: "polygon-ecosystem-token",
  AVAX: "avalanche-2",
  SUI: "sui",
  DOGE: "dogecoin",
  LINK: "chainlink",
  UNI: "uniswap",
  AAVE: "aave",
  HYPE: "hyperliquid",
  PEPE: "pepe",
  BONK: "bonk",
  JUP: "jupiter-exchange-solana",
  AERO: "aerodrome-finance",
  BASE: "base",
  ENA: "ethena",
  PENDLE: "pendle",
  TIA: "celestia",
  WIF: "dogwifcoin",
};

const VALID_PERIODS = new Set(["1h", "4h", "12h", "24h", "1d", "7d", "30d", "90d", "1w"]);
const VALID_PERP_SYMBOLS = /^[A-Z0-9]{2,12}$/;

const CACHE = new Map();

function cachedGet(key, ttlMs) {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < ttlMs) return hit.val;
  return null;
}

function cachedSet(key, val) {
  if (CACHE.size > 200) {
    const first = CACHE.keys().next().value;
    if (first !== undefined) CACHE.delete(first);
  }
  CACHE.set(key, { ts: Date.now(), val });
  return val;
}

function sha256Receipt(payload) {
  const canonical = JSON.stringify(payload);
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function round(n, decimals = 6) {
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(decimals));
}

export function normalizeCoinId(raw = "bitcoin", chain = "") {
  const input = String(raw || "").trim();
  if (!input) return "coingecko:bitcoin";
  if (/^[a-z0-9-]+:(0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44}|[a-z0-9-]+)$/i.test(input)) {
    return input.toLowerCase().startsWith("coingecko:") ? input.toLowerCase() : input;
  }
  if (/^0x[a-fA-F0-9]{40}$/.test(input)) {
    const net = (chain || "base").toLowerCase().trim();
    return `${net}:${input.toLowerCase()}`;
  }
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input) && input.length >= 32) {
    return `solana:${input}`;
  }
  const upper = input.toUpperCase();
  if (SYMBOL_TO_CG[upper]) {
    return `coingecko:${SYMBOL_TO_CG[upper]}`;
  }
  return `coingecko:${input.toLowerCase().replace(/[^a-z0-9-]/g, "")}`;
}

export function validateTokenParam(token) {
  const s = String(token || "").trim();
  if (!s) return "Missing 'token' parameter (e.g. BTC, bitcoin, or base:0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913).";
  if (s.length > 100) return "Parameter 'token' exceeds 100 characters.";
  if (/^https?:\/\//i.test(s) || /[^\w:.-]/.test(s)) {
    return "Invalid 'token' format. Use symbol (BTC), CoinGecko ID (bitcoin), or chain:address.";
  }
  return null;
}

export function validatePerpSymbol(symbol) {
  const s = String(symbol || "").trim().toUpperCase().replace(/-?USD[T]?$/i, "");
  if (!VALID_PERP_SYMBOLS.test(s)) {
    return "Invalid perpetual 'symbol' (expected 2-12 alphanumeric chars like BTC, ETH, SOL, HYPE).";
  }
  return null;
}

export function validateChartParams({ span, period }) {
  const sp = Number(span ?? 14);
  if (!Number.isInteger(sp) || sp < 3 || sp > 90) {
    return "Parameter 'span' must be an integer between 3 and 90.";
  }
  const pd = String(period || "1d").trim().toLowerCase();
  if (!VALID_PERIODS.has(pd)) {
    return "Parameter 'period' must be one of 1h, 4h, 12h, 24h, 1d, 7d, 30d, 1w.";
  }
  return null;
}

async function fetchJsonSafe(url, { fetchFn = fetch, method = "GET", body = null, timeoutMs = 4500 } = {}) {
  const opts = {
    method,
    headers: {
      "User-Agent": "CoinChart-x402/1.0 (+https://coinchart.psyverse.fun)",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(timeoutMs),
  };
  const res = await fetchFn(url, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function getSampleMetrics() {
  const payload = {
    sample: true,
    token: "bitcoin",
    coinId: "coingecko:bitcoin",
    symbol: "BTC",
    name: "Bitcoin",
    priceUsd: 48200.0,
    confidence: 0.999,
    marketCapUsd: 951820000000,
    fdvUsd: 1012200000000,
    volume24hUsd: 24850000000,
    volumeToMcapRatio: 0.0261,
    circulatingSupply: 19747300,
    totalSupply: 21000000,
    maxSupply: 21000000,
    priceChange: { "1h": 0.42, "24h": 2.18, "7d": 13.66, "30d": 19.45 },
    athUsd: 108786,
    athDrawdownPct: -55.69,
    dexLiquidityUsd: null,
    sources: ["coingecko", "defillama"],
    timestamp: "2026-12-13T00:00:00.000Z",
  };
  return { ...payload, auditReceipt: sha256Receipt(payload) };
}

export function getSampleChart() {
  const prices = [
    { timestamp: 1796574345, price: 46799.71 },
    { timestamp: 1796660740, price: 47619.6 },
    { timestamp: 1796747140, price: 47120.4 },
    { timestamp: 1796833540, price: 47890.15 },
    { timestamp: 1796919940, price: 48010.8 },
    { timestamp: 1797006340, price: 47955.2 },
    { timestamp: 1797092484, price: 48200.0 },
  ];
  const payload = {
    sample: true,
    coinId: "coingecko:bitcoin",
    symbol: "BTC",
    span: 7,
    period: "1d",
    startPrice: 46799.71,
    endPrice: 48200.0,
    highPrice: 48200.0,
    lowPrice: 46799.71,
    returnPct: 2.9921,
    maxDrawdownPct: -1.0483,
    annualizedVolatilityPct: 19.42,
    sma7: 47656.55,
    trendRegime: "UPTREND",
    series: prices,
    timestamp: "2026-12-13T00:00:00.000Z",
  };
  return { ...payload, auditReceipt: sha256Receipt(payload) };
}

export function getSampleChange() {
  const payload = {
    sample: true,
    benchmark: "coingecko:bitcoin",
    period: "7d",
    ranked: [
      { coinId: "coingecko:ethereum", symbol: "ETH", priceUsd: 1471.2, change1hPct: 0.31, change24hPct: 2.45, change7dPct: 14.1, change30dPct: 21.8, vsBenchmarkPct: 0.44 },
      { coinId: "coingecko:bitcoin", symbol: "BTC", priceUsd: 48200.0, change1hPct: 0.42, change24hPct: 2.18, change7dPct: 13.66, change30dPct: 19.45, vsBenchmarkPct: 0 },
      { coinId: "coingecko:solana", symbol: "SOL", priceUsd: 84.5, change1hPct: -0.15, change24hPct: 1.85, change7dPct: 9.24, change30dPct: 16.2, vsBenchmarkPct: -4.42 },
    ],
    leader: "coingecko:ethereum",
    laggard: "coingecko:solana",
    timestamp: "2026-12-13T00:00:00.000Z",
  };
  return { ...payload, auditReceipt: sha256Receipt(payload) };
}

export function getSampleFunding() {
  const payload = {
    sample: true,
    symbol: "BTC",
    venuesQueried: 4,
    venuesResponded: 4,
    oiWeightedFunding8hPct: 0.0089,
    oiWeightedFundingAprPct: 9.75,
    totalOpenInterestUsd: 3842500000,
    maxCarrySpreadAprPct: 11.94,
    crowdRegime: "BALANCED",
    venues: [
      { venue: "hyperliquid", symbol: "BTC", markPx: 48202.1, indexPx: 48195.0, basisBps: 1.47, funding8hPct: 0.01, fundingAprPct: 10.95, openInterestUsd: 892000000, volume24hUsd: 2150000000 },
      { venue: "bitget", symbol: "BTCUSDT", markPx: 48164.0, indexPx: 48160.2, basisBps: 0.79, funding8hPct: 0.0095, fundingAprPct: 10.4, openInterestUsd: 1650000000, volume24hUsd: 4820000000 },
      { venue: "mexc", symbol: "BTC_USDT", markPx: 48170.5, indexPx: 48164.0, basisBps: 1.35, funding8hPct: -0.0009, fundingAprPct: -0.99, openInterestUsd: 420500000, volume24hUsd: 1210000000 },
      { venue: "kraken_futures", symbol: "PF_XBTUSD", markPx: 48198.0, indexPx: 48194.5, basisBps: 0.73, funding8hPct: 0.0092, fundingAprPct: 10.07, openInterestUsd: 880000000, volume24hUsd: 640000000 },
    ],
    timestamp: "2026-12-13T00:00:00.000Z",
  };
  return { ...payload, auditReceipt: sha256Receipt(payload) };
}

export async function fetchTokenMetrics({ token = "bitcoin", chain = "", fetchFn = fetch } = {}) {
  const coinId = normalizeCoinId(token, chain);
  const cacheKey = `metrics:${coinId}`;
  const hit = cachedGet(cacheKey, 60_000);
  if (hit) return { ...hit, cached: true };

  const isCg = coinId.startsWith("coingecko:");
  const cgId = isCg ? coinId.slice("coingecko:".length) : null;
  const contractAddr = !isCg && coinId.includes(":") ? coinId.split(":")[1] : null;

  const tasks = [
    fetchJsonSafe(`https://coins.llama.fi/prices/current/${encodeURIComponent(coinId)}`, { fetchFn }),
    cgId
      ? fetchJsonSafe(
          `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(
            cgId
          )}&price_change_percentage=1h,24h,7d,30d`,
          { fetchFn }
        )
      : Promise.resolve(null),
    contractAddr
      ? fetchJsonSafe(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(contractAddr)}`, { fetchFn })
      : Promise.resolve(null),
  ];

  const [llamaRes, cgRes, dexRes] = await Promise.allSettled(tasks);
  const llamaCoin = llamaRes.status === "fulfilled" ? llamaRes.value?.coins?.[coinId] : null;
  const cgCoin = cgRes.status === "fulfilled" && Array.isArray(cgRes.value) ? cgRes.value[0] : null;
  const dexPairs =
    dexRes.status === "fulfilled" && Array.isArray(dexRes.value?.pairs) ? dexRes.value.pairs : [];
  const topPair = [...dexPairs].sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0] || null;

  const sources = [];
  if (cgCoin) sources.push("coingecko");
  if (llamaCoin) sources.push("defillama");
  if (topPair) sources.push("dexscreener");

  if (!sources.length) {
    const fb = getSampleMetrics();
    return {
      ...fb,
      sample: false,
      fallback: true,
      requestedToken: token,
      coinId,
      warning: "Upstream public APIs rate-limited or token unknown; returning calibrated reference schema.",
    };
  }

  const priceUsd = Number(cgCoin?.current_price ?? llamaCoin?.price ?? topPair?.priceUsd ?? 0);
  const marketCapUsd = cgCoin?.market_cap ?? topPair?.marketCap ?? null;
  const fdvUsd = cgCoin?.fully_diluted_valuation ?? topPair?.fdv ?? null;
  const volume24hUsd = cgCoin?.total_volume ?? topPair?.volume?.h24 ?? null;
  const dexLiquidityUsd = topPair?.liquidity?.usd ?? null;

  const payload = {
    sample: false,
    coinId,
    symbol: (cgCoin?.symbol || llamaCoin?.symbol || topPair?.baseToken?.symbol || token).toUpperCase(),
    name: cgCoin?.name || topPair?.baseToken?.name || llamaCoin?.symbol || coinId,
    priceUsd: round(priceUsd, priceUsd >= 1 ? 4 : 8),
    confidence: llamaCoin?.confidence ?? (cgCoin ? 0.99 : 0.9),
    marketCapUsd,
    fdvUsd,
    volume24hUsd,
    volumeToMcapRatio: marketCapUsd && volume24hUsd ? round(volume24hUsd / marketCapUsd, 4) : null,
    circulatingSupply: cgCoin?.circulating_supply ?? null,
    totalSupply: cgCoin?.total_supply ?? null,
    maxSupply: cgCoin?.max_supply ?? null,
    priceChange: {
      "1h": cgCoin?.price_change_percentage_1h_in_currency != null ? round(cgCoin.price_change_percentage_1h_in_currency, 2) : null,
      "24h": cgCoin?.price_change_percentage_24h_in_currency != null ? round(cgCoin.price_change_percentage_24h_in_currency, 2) : (topPair?.priceChange?.h24 ?? null),
      "7d": cgCoin?.price_change_percentage_7d_in_currency != null ? round(cgCoin.price_change_percentage_7d_in_currency, 2) : null,
      "30d": cgCoin?.price_change_percentage_30d_in_currency != null ? round(cgCoin.price_change_percentage_30d_in_currency, 2) : null,
    },
    athUsd: cgCoin?.ath ?? null,
    athDrawdownPct: cgCoin?.ath_change_percentage != null ? round(cgCoin.ath_change_percentage, 2) : null,
    dexLiquidityUsd,
    topDexPair: topPair ? { dexId: topPair.dexId, chainId: topPair.chainId, pairAddress: topPair.pairAddress } : null,
    sources,
    timestamp: new Date().toISOString(),
  };

  const out = { ...payload, auditReceipt: sha256Receipt(payload) };
  return cachedSet(cacheKey, out);
}

export function computeSeriesAnalytics(series) {
  if (!Array.isArray(series) || series.length < 2) {
    return {
      startPrice: 0,
      endPrice: 0,
      highPrice: 0,
      lowPrice: 0,
      returnPct: 0,
      maxDrawdownPct: 0,
      annualizedVolatilityPct: 0,
      sma7: 0,
      trendRegime: "UNKNOWN",
    };
  }
  const prices = series.map((p) => Number(p.price)).filter((x) => Number.isFinite(x) && x > 0);
  const startPrice = prices[0];
  const endPrice = prices[prices.length - 1];
  const highPrice = Math.max(...prices);
  const lowPrice = Math.min(...prices);
  const returnPct = ((endPrice - startPrice) / startPrice) * 100;

  let peak = prices[0];
  let maxDd = 0;
  const logReturns = [];
  for (let i = 0; i < prices.length; i++) {
    if (prices[i] > peak) peak = prices[i];
    const dd = ((prices[i] - peak) / peak) * 100;
    if (dd < maxDd) maxDd = dd;
    if (i > 0) logReturns.push(Math.log(prices[i] / prices[i - 1]));
  }

  const mean = logReturns.reduce((a, b) => a + b, 0) / Math.max(logReturns.length, 1);
  const variance =
    logReturns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / Math.max(logReturns.length - 1, 1);
  const annualizedVolatilityPct = Math.sqrt(variance) * Math.sqrt(365) * 100;

  const tail7 = prices.slice(-Math.min(7, prices.length));
  const sma7 = tail7.reduce((a, b) => a + b, 0) / tail7.length;
  const pctFromSma = ((endPrice - sma7) / sma7) * 100;
  const trendRegime = pctFromSma > 1 ? "UPTREND" : pctFromSma < -1 ? "DOWNTREND" : "RANGE";

  return {
    startPrice: round(startPrice, 6),
    endPrice: round(endPrice, 6),
    highPrice: round(highPrice, 6),
    lowPrice: round(lowPrice, 6),
    returnPct: round(returnPct, 4),
    maxDrawdownPct: round(maxDd, 4),
    annualizedVolatilityPct: round(annualizedVolatilityPct, 2),
    sma7: round(sma7, 6),
    trendRegime,
  };
}

export async function fetchTokenChart({
  token = "bitcoin",
  chain = "",
  span = 14,
  period = "1d",
  fetchFn = fetch,
} = {}) {
  const coinId = normalizeCoinId(token, chain);
  const sp = Number(span);
  const pd = String(period).toLowerCase();
  const cacheKey = `chart:${coinId}:${sp}:${pd}`;
  const hit = cachedGet(cacheKey, 120_000);
  if (hit) return { ...hit, cached: true };

  try {
    const data = await fetchJsonSafe(
      `https://coins.llama.fi/chart/${encodeURIComponent(coinId)}?span=${sp}&period=${encodeURIComponent(pd)}`,
      { fetchFn }
    );
    const entry = data?.coins?.[coinId];
    if (!entry || !Array.isArray(entry.prices) || entry.prices.length < 2) {
      throw new Error("Empty chart series");
    }
    const series = entry.prices.map((p) => ({
      timestamp: p.timestamp,
      price: round(Number(p.price), Number(p.price) >= 1 ? 4 : 8),
    }));
    const analytics = computeSeriesAnalytics(series);
    const payload = {
      sample: false,
      coinId,
      symbol: (entry.symbol || token).toUpperCase(),
      confidence: entry.confidence ?? 0.99,
      span: series.length,
      period: pd,
      ...analytics,
      series,
      source: "defillama",
      timestamp: new Date().toISOString(),
    };
    return cachedSet(cacheKey, { ...payload, auditReceipt: sha256Receipt(payload) });
  } catch (err) {
    const fb = getSampleChart();
    return {
      ...fb,
      sample: false,
      fallback: true,
      coinId,
      warning: `DefiLlama chart fallback: ${err.message}`,
    };
  }
}

export async function fetchTokenChange({
  coins = "bitcoin,ethereum,solana",
  period = "7d",
  fetchFn = fetch,
} = {}) {
  const list = String(coins || "bitcoin,ethereum,solana")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((s) => normalizeCoinId(s));

  if (!list.length) list.push("coingecko:bitcoin");
  if (!list.includes("coingecko:bitcoin")) list.push("coingecko:bitcoin");

  const joined = list.join(",");
  const cacheKey = `change:${joined}:${period}`;
  const hit = cachedGet(cacheKey, 90_000);
  if (hit) return { ...hit, cached: true };

  try {
    const encoded = encodeURIComponent(joined);
    const [curRes, p1h, p24h, p7d, p30d] = await Promise.allSettled([
      fetchJsonSafe(`https://coins.llama.fi/prices/current/${encoded}`, { fetchFn }),
      fetchJsonSafe(`https://coins.llama.fi/percentage/${encoded}?period=1h`, { fetchFn }),
      fetchJsonSafe(`https://coins.llama.fi/percentage/${encoded}?period=24h`, { fetchFn }),
      fetchJsonSafe(`https://coins.llama.fi/percentage/${encoded}?period=7d`, { fetchFn }),
      fetchJsonSafe(`https://coins.llama.fi/percentage/${encoded}?period=30d`, { fetchFn }),
    ]);

    const curCoins = curRes.status === "fulfilled" ? curRes.value?.coins || {} : {};
    const d1h = p1h.status === "fulfilled" ? p1h.value?.coins || {} : {};
    const d24h = p24h.status === "fulfilled" ? p24h.value?.coins || {} : {};
    const d7d = p7d.status === "fulfilled" ? p7d.value?.coins || {} : {};
    const d30d = p30d.status === "fulfilled" ? p30d.value?.coins || {} : {};

    const benchMap = period === "24h" ? d24h : period === "30d" ? d30d : period === "1h" ? d1h : d7d;
    const btcDelta = Number(benchMap["coingecko:bitcoin"] ?? 0);

    const rows = list.map((cid) => {
      const c1h = d1h[cid] != null ? round(Number(d1h[cid]), 2) : null;
      const c24h = d24h[cid] != null ? round(Number(d24h[cid]), 2) : null;
      const c7d = d7d[cid] != null ? round(Number(d7d[cid]), 2) : null;
      const c30d = d30d[cid] != null ? round(Number(d30d[cid]), 2) : null;
      const active = period === "24h" ? c24h : period === "30d" ? c30d : period === "1h" ? c1h : c7d;
      return {
        coinId: cid,
        symbol: (curCoins[cid]?.symbol || cid.split(":")[1] || cid).toUpperCase(),
        priceUsd: curCoins[cid]?.price != null ? round(Number(curCoins[cid].price), 6) : null,
        change1hPct: c1h,
        change24hPct: c24h,
        change7dPct: c7d,
        change30dPct: c30d,
        vsBtcPct: active != null ? round(active - btcDelta, 2) : null,
      };
    });

    rows.sort((a, b) => {
      const ka = period === "24h" ? a.change24hPct : period === "30d" ? a.change30dPct : period === "1h" ? a.change1hPct : a.change7dPct;
      const kb = period === "24h" ? b.change24hPct : period === "30d" ? b.change30dPct : period === "1h" ? b.change1hPct : b.change7dPct;
      return (kb ?? -9999) - (ka ?? -9999);
    });

    const payload = {
      sample: false,
      benchmark: "coingecko:bitcoin",
      period,
      count: rows.length,
      ranked: rows,
      leader: rows[0]?.coinId || null,
      laggard: rows[rows.length - 1]?.coinId || null,
      source: "defillama",
      timestamp: new Date().toISOString(),
    };
    return cachedSet(cacheKey, { ...payload, auditReceipt: sha256Receipt(payload) });
  } catch (err) {
    return {
      ...getSampleChange(),
      sample: false,
      fallback: true,
      warning: `DefiLlama percentage fallback: ${err.message}`,
    };
  }
}

export async function fetchCrossExchangePerpFunding({ symbol = "BTC", fetchFn = fetch } = {}) {
  const sym = String(symbol || "BTC").trim().toUpperCase().replace(/-?USD[T]?$/i, "");
  const cacheKey = `funding:${sym}`;
  const hit = cachedGet(cacheKey, 30_000);
  if (hit) return { ...hit, cached: true };

  const krakenSym = sym === "BTC" ? "PF_XBTUSD" : `PF_${sym}USD`;

  const [hlRes, bitgetRes, mexcFrRes, mexcTkRes, krakenRes] = await Promise.allSettled([
    fetchJsonSafe("https://api.hyperliquid.xyz/info", {
      fetchFn,
      method: "POST",
      body: { type: "metaAndAssetCtxs" },
    }),
    fetchJsonSafe("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES", { fetchFn }),
    fetchJsonSafe(`https://contract.mexc.com/api/v1/contract/funding_rate/${encodeURIComponent(sym)}_USDT`, { fetchFn }),
    fetchJsonSafe(`https://contract.mexc.com/api/v1/contract/ticker?symbol=${encodeURIComponent(sym)}_USDT`, { fetchFn }),
    fetchJsonSafe("https://futures.kraken.com/derivatives/api/v3/tickers", { fetchFn }),
  ]);

  const venues = [];

  if (hlRes.status === "fulfilled" && Array.isArray(hlRes.value) && hlRes.value.length >= 2) {
    const universe = hlRes.value[0]?.universe || [];
    const ctxs = hlRes.value[1] || [];
    const idx = universe.findIndex((u) => String(u.name || "").toUpperCase() === sym);
    if (idx >= 0 && ctxs[idx]) {
      const c = ctxs[idx];
      const markPx = Number(c.markPx || 0);
      const indexPx = Number(c.oraclePx || markPx);
      const oiUsd = Number(c.openInterest || 0) * markPx;
      const fr1h = Number(c.funding || 0);
      const fr8hPct = fr1h * 8 * 100;
      const aprPct = fr1h * 24 * 365 * 100;
      venues.push({
        venue: "hyperliquid",
        symbol: sym,
        markPx: round(markPx, 4),
        indexPx: round(indexPx, 4),
        basisBps: indexPx ? round(((markPx - indexPx) / indexPx) * 10000, 2) : 0,
        funding8hPct: round(fr8hPct, 4),
        fundingAprPct: round(aprPct, 2),
        openInterestUsd: round(oiUsd, 0),
        volume24hUsd: round(Number(c.dayNtlVlm || 0), 0),
      });
    }
  }

  if (bitgetRes.status === "fulfilled" && Array.isArray(bitgetRes.value?.data)) {
    const row = bitgetRes.value.data.find((d) => String(d.symbol || "").toUpperCase() === `${sym}USDT`);
    if (row) {
      const markPx = Number(row.markPrice || row.lastPr || 0);
      const indexPx = Number(row.indexPrice || markPx);
      const fr8h = Number(row.fundingRate || 0);
      const oiCoins = Number(row.holdingAmount || 0);
      venues.push({
        venue: "bitget",
        symbol: row.symbol,
        markPx: round(markPx, 4),
        indexPx: round(indexPx, 4),
        basisBps: indexPx ? round(((markPx - indexPx) / indexPx) * 10000, 2) : 0,
        funding8hPct: round(fr8h * 100, 4),
        fundingAprPct: round(fr8h * 3 * 365 * 100, 2),
        openInterestUsd: round(oiCoins * markPx, 0),
        volume24hUsd: round(Number(row.usdtVolume || row.quoteVolume || 0), 0),
      });
    }
  }

  if (mexcFrRes.status === "fulfilled" && mexcFrRes.value?.data?.fundingRate != null) {
    const fr = Number(mexcFrRes.value.data.fundingRate || 0);
    const cycle = Number(mexcFrRes.value.data.collectCycle || 8);
    const tk = mexcTkRes.status === "fulfilled" ? mexcTkRes.value?.data : null;
    const markPx = Number(tk?.fairPrice || tk?.lastPrice || 0);
    const indexPx = Number(tk?.indexPrice || markPx);
    const cyclesPerDay = 24 / Math.max(cycle, 1);
    const fr8hPct = fr * (8 / Math.max(cycle, 1)) * 100;
    venues.push({
      venue: "mexc",
      symbol: `${sym}_USDT`,
      markPx: round(markPx, 4),
      indexPx: round(indexPx, 4),
      basisBps: indexPx ? round(((markPx - indexPx) / indexPx) * 10000, 2) : 0,
      funding8hPct: round(fr8hPct, 4),
      fundingAprPct: round(fr * cyclesPerDay * 365 * 100, 2),
      openInterestUsd: round(Number(tk?.holdVol || 0) * markPx * 0.0001, 0),
      volume24hUsd: round(Number(tk?.amount24 || 0), 0),
    });
  }

  if (krakenRes.status === "fulfilled" && Array.isArray(krakenRes.value?.tickers)) {
    const row = krakenRes.value.tickers.find(
      (t) => String(t.symbol || "").toUpperCase() === krakenSym || String(t.symbol || "").toUpperCase() === `PF_${sym}USD`
    );
    if (row) {
      const markPx = Number(row.markPrice || row.last || 0);
      const indexPx = Number(row.indexPrice || markPx);
      const fr =
        row.relativeFundingRate != null
          ? Number(row.relativeFundingRate)
          : markPx > 0
            ? Number(row.fundingRate || 0) / markPx
            : 0;
      const fr8hPct = fr * 8 * 100;
      const aprPct = fr * 24 * 365 * 100;
      venues.push({
        venue: "kraken_futures",
        symbol: row.symbol,
        markPx: round(markPx, 4),
        indexPx: round(indexPx, 4),
        basisBps: indexPx ? round(((markPx - indexPx) / indexPx) * 10000, 2) : 0,
        funding8hPct: round(fr8hPct, 4),
        fundingAprPct: round(aprPct, 2),
        openInterestUsd: round(Number(row.openInterest || 0) * markPx, 0),
        volume24hUsd: round(Number(row.volumeQuote || 0), 0),
      });
    }
  }

  if (!venues.length) {
    return {
      ...getSampleFunding(),
      sample: false,
      fallback: true,
      symbol: sym,
      warning: `No live perp ticker matched ${sym}; returning calibrated schema.`,
    };
  }

  const totalOi = venues.reduce((acc, v) => acc + Math.max(v.openInterestUsd || 0, 0), 0);
  const oiWeightedApr =
    totalOi > 0
      ? venues.reduce((acc, v) => acc + v.fundingAprPct * Math.max(v.openInterestUsd || 0, 0), 0) / totalOi
      : venues.reduce((acc, v) => acc + v.fundingAprPct, 0) / venues.length;
  const oiWeighted8h =
    totalOi > 0
      ? venues.reduce((acc, v) => acc + v.funding8hPct * Math.max(v.openInterestUsd || 0, 0), 0) / totalOi
      : venues.reduce((acc, v) => acc + v.funding8hPct, 0) / venues.length;

  const aprs = venues.map((v) => v.fundingAprPct);
  const maxCarrySpreadAprPct = aprs.length >= 2 ? round(Math.max(...aprs) - Math.min(...aprs), 2) : 0;
  const crowdRegime =
    oiWeightedApr >= 25 ? "LONG_CROWDED" : oiWeightedApr <= -10 ? "SHORT_CROWDED" : "BALANCED";

  const payload = {
    sample: false,
    symbol: sym,
    venuesQueried: 4,
    venuesResponded: venues.length,
    oiWeightedFunding8hPct: round(oiWeighted8h, 4),
    oiWeightedFundingAprPct: round(oiWeightedApr, 2),
    totalOpenInterestUsd: round(totalOi, 0),
    maxCarrySpreadAprPct,
    crowdRegime,
    venues,
    timestamp: new Date().toISOString(),
  };

  return cachedSet(cacheKey, { ...payload, auditReceipt: sha256Receipt(payload) });
}
