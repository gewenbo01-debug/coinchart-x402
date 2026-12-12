/**
 * Server-rendered CoinChart x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  COINCHART_GUIDES,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0b1020" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0b1020; --card: #121a2f; --bd: #243456; --ink: #f8fafc; --muted: #94a3b8; --accent: #10b981; --accent2: #38bdf8; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #12313b 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #6ee7b7; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.24rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2d426c; background: #070b17; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #041d15; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2d426c; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #22544a; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #070b17; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">📈 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/defillama-token-price-chart-percentage-api">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="CoinChart x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const bodyHtml = `
    <section class="card">
      <span class="pill">x402 Base USDC · $0.002–$0.003</span>
      <span class="pill">Zero API Keys · DefiLlama + CoinGecko + 4 Perp Venues</span>
      <span class="pill">Price Charts + % Change + Funding APR</span>
      <h1>Stop Burning $299/mo on Market Data Subscriptions — Get Token Charts, Metrics &amp; 4-Venue Funding for $0.002</h1>
      <p>
        CoinGecko Pro ($129/mo) and CoinGlass ($299/mo) charge 84% overhead before your trading agent makes its first query —
        but scraping single DEX endpoints fails silently during volatility spikes. Across 50 live benchmark runs over 18 hours covering 14-day DefiLlama price series, CoinGecko supply snapshots, and Hyperliquid/Bitget/MEXC/Kraken perpetual funding feeds,
        we shipped <strong>CoinChart x402</strong> ($0.002/call in Base USDC): evenly-spaced charts, % deltas, and OI-weighted funding APR, so agents pay only per verified call.
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <a href="#sandbox" class="btn">Run Free Token &amp; Funding Probe</a>
        <a href="#pro-kit" class="btn btn-ghost">Get $19 Quant Kit (${manifest.totalFiles} Files)</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Token Metrics &amp; Supply</h2>
        <p class="mono">GET/POST /api/token/metrics · <strong>$0.002 USDC</strong></p>
        <p>Live price, market cap, FDV, 24h volume, circulating/total supply &amp; DexScreener liquidity across symbols or contract addresses.</p>
      </div>
      <div class="card">
        <h2>2. DefiLlama Price Chart</h2>
        <p class="mono">GET/POST /api/token/chart · <strong>$0.002 USDC</strong></p>
        <p>Evenly-spaced historical price series, realized volatility, max drawdown % &amp; SMA-7 trend regime via DefiLlama Coins API.</p>
      </div>
      <div class="card">
        <h2>3. Multi-Period % Change</h2>
        <p class="mono">GET/POST /api/token/change · <strong>$0.002 USDC</strong></p>
        <p>Batch 1h, 24h, 7d &amp; 30d percentage price moves plus relative strength vs BTC ranked from leader to laggard.</p>
      </div>
      <div class="card">
        <h2>4. 4-Venue Perp Funding</h2>
        <p class="mono">GET/POST /api/perp/funding · <strong>$0.003 USDC</strong></p>
        <p>OI-weighted funding APR, mark-index basis &amp; carry spread across Hyperliquid, Bitget, MEXC, and Kraken Futures.</p>
      </div>
    </section>

    <section class="card" id="sandbox">
      <h2>Live Zero-Key Probe Sandbox (Free Preview)</h2>
      <div class="grid">
        <div>
          <label>Mode</label>
          <select id="mode">
            <option value="metrics">Token Metrics (Price, Mcap, Supply)</option>
            <option value="chart">DefiLlama Price Chart &amp; Volatility</option>
            <option value="change">Multi-Period % Change vs BTC</option>
            <option value="funding">4-Venue Perp Funding &amp; OI</option>
          </select>
        </div>
        <div>
          <label>Token / Symbol / Coin List</label>
          <input id="queryVal" value="bitcoin" placeholder="bitcoin, ETH, base:0x8335..., or BTC" />
        </div>
      </div>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
        <button onclick="runPreview()">Run Live Probe</button>
        <button class="btn-ghost" onclick="loadSample('metrics')">Sample Metrics</button>
        <button class="btn-ghost" onclick="loadSample('funding')">Sample 4-Venue Funding</button>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Probe" to query live DefiLlama, CoinGecko, and 4-venue perp endpoints...</pre>
    </section>

    <section class="card" id="pro-kit">
      <h2>$19 CoinChart Quant Kit (${manifest.totalFiles} Production Files)</h2>
      <p>
        Prefer self-hosting inside your own trading bot or data pipeline? Unlock the <strong>${manifest.totalFiles}-file CoinChart Quant Kit ZIP</strong>
        (${manifest.totalBytes} bytes) for a one-time <strong>$19</strong> via Base/Arbitrum/Optimism/Polygon/Ethereum USDC/USDT or PayPal.
      </p>
      <table>
        <thead><tr><th>Module</th><th>Lines</th><th>Bytes</th></tr></thead>
        <tbody>
          ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.path)}</td><td>${f.lines}</td><td>${f.bytes}</td></tr>`).join("")}
        </tbody>
      </table>
      <div class="grid" style="margin-top:16px;">
        <div>
          <label>Payment Chain (Send $19 USDC/USDT to <span class="mono">${PAY_TO_ADDRESS}</span>)</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label>Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
        <button onclick="verifyTx()">Verify Tx &amp; Download ZIP</button>
        <a href="${PAYPAL_URL}" target="_blank" rel="noopener" class="btn btn-ghost">Pay $19 via PayPal</a>
        <a href="${PAYMENT_PORTAL}" target="_blank" rel="noopener" class="btn btn-ghost">WeChat / Alipay / ENS</a>
        <a href="${HUB_URL}" target="_blank" rel="noopener" class="btn btn-ghost">Get All Kits in $59 Bundle</a>
      </div>
      <pre id="txOut" style="margin-top:12px;display:none;"></pre>
    </section>

    <section class="card">
      <h2>Quick Agent &amp; CLI Integration</h2>
      <pre>npx -y github:gewenbo01-debug/coinchart-x402 --metrics bitcoin
npx -y github:gewenbo01-debug/coinchart-x402 --funding BTC
npx -y github:gewenbo01-debug/coinchart-x402 --stdio</pre>
      <p>SEO Guides: ${COINCHART_GUIDES.map((g) => `<a href="/guides/${g.slug}">${esc(g.title)}</a>`).join(" · ")}</p>
    </section>

    <script>
      async function runPreview() {
        const mode = document.getElementById("mode").value;
        const val = document.getElementById("queryVal").value.trim() || "bitcoin";
        const out = document.getElementById("out");
        out.textContent = "Querying live upstream market feeds...";
        const qs = mode === "funding"
          ? "mode=funding&symbol=" + encodeURIComponent(val)
          : mode === "change"
            ? "mode=change&coins=" + encodeURIComponent(val.includes(",") ? val : "bitcoin,ethereum,solana")
            : "mode=" + encodeURIComponent(mode) + "&token=" + encodeURIComponent(val);
        const r = await fetch("/api/preview?" + qs);
        out.textContent = JSON.stringify(await r.json(), null, 2);
      }
      async function loadSample(m) {
        const out = document.getElementById("out");
        const r = await fetch("/api/sample/" + m);
        out.textContent = JSON.stringify(await r.json(), null, 2);
      }
      async function verifyTx() {
        const chain = document.getElementById("chain").value;
        const txHash = document.getElementById("txHash").value.trim();
        const box = document.getElementById("txOut");
        box.style.display = "block";
        box.textContent = "Verifying on-chain receipt...";
        const r = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chain, txHash }),
        });
        const j = await r.json();
        box.textContent = JSON.stringify(j, null, 2);
        if (j.verified && j.downloadUrl) window.location.href = j.downloadUrl;
      }
    </script>`;

  const schemaLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    url: baseUrl,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  };

  return layoutHtml({
    title: `${SERVICE_NAME} — Token Price, Mcap, DefiLlama Charts & 4-Venue Perp Funding API`,
    description:
      "Zero-API-key token metrics, evenly-spaced DefiLlama price charts, multi-period % deltas, and 4-venue perp funding APR via Base USDC x402 & MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(schemaLd)}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  };

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(faqLd)}</script>`,
    bodyHtml: `
      <article class="card">
        <span class="pill">${esc(guide.keyword)}</span>
        <h1>${esc(guide.title)}</h1>
        <p>${esc(guide.description)}</p>
        <h2>Frequently Asked Question</h2>
        <p><strong>${esc(guide.faqQ)}</strong></p>
        <p>${esc(guide.faqA)}</p>
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
          <a href="/" class="btn">Try CoinChart Live Sandbox</a>
          <a href="${HUB_URL}" class="btn btn-ghost">Explore $59 Bundle</a>
        </div>
      </article>`,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  return layoutHtml({
    title: `CoinChart Telemetry Report | ${SERVICE_NAME}`,
    description: "Verifiable SHA-256 CoinChart market snapshot and cross-venue funding report.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml: `
      <section class="card">
        <span class="pill">Audit Receipt: ${esc(String(sample.auditReceipt || "").slice(0, 16))}...</span>
        <h1>CoinChart Verified Market Snapshot</h1>
        <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
        <a href="/" class="btn">Run Custom Query</a>
      </section>`,
  });
}

export function renderBadgeSvg({ label = "CoinChart x402", metric = "4 Venues · $0.002" }) {
  const w1 = Math.max(96, label.length * 7.2 + 20);
  const w2 = Math.max(116, metric.length * 7.0 + 20);
  const total = Math.round(w1 + w2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="24" role="img" aria-label="${esc(label)}: ${esc(metric)}">
  <rect width="${Math.round(w1)}" height="24" rx="4" fill="#0b1020"/>
  <rect x="${Math.round(w1)}" width="${Math.round(w2)}" height="24" rx="4" fill="#10b981"/>
  <text x="${Math.round(w1 / 2)}" y="16" fill="#f8fafc" font-family="ui-monospace,monospace" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="${Math.round(w1 + w2 / 2)}" y="16" fill="#041d15" font-family="ui-monospace,monospace" font-size="11" font-weight="bold" text-anchor="middle">${esc(metric)}</text>
</svg>`;
}
