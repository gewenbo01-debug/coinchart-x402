/**
 * Discovery descriptors for CoinChart x402: /.well-known/x402.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleChange,
  getSampleChart,
  getSampleFunding,
  getSampleMetrics,
} from "./coinEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/token/metrics`,
      pricing: "$0.002 USDC (Base)",
      description: "Live token price, market cap, FDV, 24h volume, circulating/total supply & DEX liquidity",
      accepts: buildAccept(
        PRICING.metricsAtomic,
        "Live token price, market cap, volume & supply oracle ($0.002 Base USDC)",
        `${baseUrl}/api/token/metrics`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/token/chart`,
      pricing: "$0.002 USDC (Base)",
      description: "Evenly-spaced DefiLlama historical price series, volatility, max drawdown & SMA trend regime",
      accepts: buildAccept(
        PRICING.chartAtomic,
        "Evenly-spaced DefiLlama price chart & volatility oracle ($0.002 Base USDC)",
        `${baseUrl}/api/token/chart`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/token/change`,
      pricing: "$0.002 USDC (Base)",
      description: "Multi-horizon token % price deltas (1h/24h/7d/30d) & relative strength vs BTC",
      accepts: buildAccept(
        PRICING.changeAtomic,
        "Multi-horizon token percentage price change & BTC relative strength ($0.002 Base USDC)",
        `${baseUrl}/api/token/change`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/perp/funding`,
      pricing: "$0.003 USDC (Base)",
      description: "4-venue perpetual funding APR, OI-weighted rate & carry spread (Hyperliquid/Bitget/MEXC/Kraken)",
      accepts: buildAccept(
        PRICING.fundingAtomic,
        "4-venue perpetual funding rate, open interest & carry spread oracle ($0.003 Base USDC)",
        `${baseUrl}/api/perp/funding`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Token Price, Market Cap, DefiLlama Charts, % Change & 4-Venue Perp Funding Oracle`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/metrics`,
    resources: [
      `${baseUrl}/api/token/metrics`,
      `${baseUrl}/api/token/chart`,
      `${baseUrl}/api/token/change`,
      `${baseUrl}/api/perp/funding`,
    ],
    accepts: endpoints[0].accepts,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key token price, market cap, supply, evenly-spaced DefiLlama charts, multi-period % deltas, and 4-venue perp funding/OI via Base USDC (x402) or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "get_token_metrics",
        "get_token_chart",
        "get_token_change",
        "get_perp_funding",
        "get_token_metrics_paid",
        "get_token_chart_paid",
        "get_token_change_paid",
        "get_perp_funding_paid",
      ],
    },
    endpoints,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key token price, market cap, supply, evenly-spaced DefiLlama price charts, multi-period % deltas, and 4-venue perp funding & OI oracle via Base USDC x402 or MCP.",
      "x-guidance":
        "Use FREE /api/sample/metrics, /api/sample/chart, /api/sample/change, /api/sample/funding for previews. Use PAID /api/token/metrics ($0.002), /api/token/chart ($0.002), /api/token/change ($0.002), or /api/perp/funding ($0.003) via Base USDC x402.",
      contact: { name: "Gewenbo", url: PAYMENT_PORTAL },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "healthCheck",
          summary: "Service health & payment config",
          security: [],
          responses: { "200": { description: "Healthy service status" } },
        },
      },
      "/api/sample/metrics": {
        get: {
          operationId: "sampleTokenMetrics",
          summary: "Free token price, market cap & supply sample",
          security: [],
          responses: {
            "200": { description: "Sample token metrics", content: { "application/json": { example: getSampleMetrics() } } },
          },
        },
      },
      "/api/sample/chart": {
        get: {
          operationId: "sampleTokenChart",
          summary: "Free evenly-spaced DefiLlama chart sample",
          security: [],
          responses: {
            "200": { description: "Sample price chart series", content: { "application/json": { example: getSampleChart() } } },
          },
        },
      },
      "/api/sample/change": {
        get: {
          operationId: "sampleTokenChange",
          summary: "Free multi-period % delta sample",
          security: [],
          responses: {
            "200": { description: "Sample multi-period % changes", content: { "application/json": { example: getSampleChange() } } },
          },
        },
      },
      "/api/sample/funding": {
        get: {
          operationId: "samplePerpFunding",
          summary: "Free 4-venue perpetual funding & OI sample",
          security: [],
          responses: {
            "200": { description: "Sample perp funding snapshot", content: { "application/json": { example: getSampleFunding() } } },
          },
        },
      },
      "/api/token/metrics": {
        get: {
          operationId: "getTokenMetricsX402",
          summary: "Live token price, market cap, FDV, 24h volume & supply ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "token", in: "query", schema: { type: "string", default: "bitcoin" } },
            { name: "chain", in: "query", schema: { type: "string", default: "base" } },
          ],
          responses: {
            "200": { description: "Token price, market cap, volume & supply" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTokenMetricsX402",
          summary: "Live token price, market cap, FDV, 24h volume & supply via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    token: { type: "string", default: "bitcoin" },
                    chain: { type: "string", default: "base" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Token price, market cap, volume & supply" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/token/chart": {
        get: {
          operationId: "getTokenChartX402",
          summary: "Evenly-spaced DefiLlama price chart, volatility & max drawdown ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "coin", in: "query", schema: { type: "string", default: "bitcoin" } },
            { name: "span", in: "query", schema: { type: "integer", default: 14 } },
            { name: "period", in: "query", schema: { type: "string", enum: ["1h", "4h", "12h", "24h", "1d", "7d", "30d", "1w"], default: "1d" } },
          ],
          responses: {
            "200": { description: "Evenly-spaced historical price chart & volatility metrics" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTokenChartX402",
          summary: "Evenly-spaced DefiLlama price chart via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    coin: { type: "string", default: "bitcoin" },
                    span: { type: "integer", default: 14 },
                    period: { type: "string", default: "1d" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Evenly-spaced historical price chart & volatility metrics" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/token/change": {
        get: {
          operationId: "getTokenChangeX402",
          summary: "Multi-period token % price changes (1h/24h/7d/30d) & BTC relative strength ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "coins", in: "query", schema: { type: "string", default: "bitcoin,ethereum,solana" } },
            { name: "period", in: "query", schema: { type: "string", enum: ["1h", "24h", "7d", "30d"], default: "7d" } },
          ],
          responses: {
            "200": { description: "Multi-period percentage price moves" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTokenChangeX402",
          summary: "Multi-period token % price changes via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    coins: { type: "string", default: "bitcoin,ethereum,solana" },
                    period: { type: "string", default: "7d" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Multi-period percentage price moves" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/perp/funding": {
        get: {
          operationId: "getPerpFundingX402",
          summary: "4-venue perp funding APR, OI-weighted rate & carry spread (Hyperliquid/Bitget/MEXC/Kraken) ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "symbol", in: "query", schema: { type: "string", default: "BTC" } },
          ],
          responses: {
            "200": { description: "Cross-venue perp funding & open interest telemetry" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postPerpFundingX402",
          summary: "4-venue perp funding APR & open interest via POST ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    symbol: { type: "string", default: "BTC" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Cross-venue perp funding & open interest telemetry" },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "coinchartMcpEndpoint",
          summary: "Streamable HTTP MCP JSON-RPC 2.0 endpoint",
          security: [],
          responses: { "200": { description: "MCP JSON-RPC response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key token price, market cap, supply, evenly-spaced DefiLlama price charts, multi-period % deltas, and 4-venue perpetual funding & OI oracle via Base USDC x402 or MCP.

## Endpoints
- Live Interactive Token & Perp Explorer: ${baseUrl}/
- Shareable SSR Report: ${baseUrl}/report?mode=metrics
- Dynamic README Badge: ${baseUrl}/badge.svg
- Free Samples:
  - GET ${baseUrl}/api/sample/metrics
  - GET ${baseUrl}/api/sample/chart
  - GET ${baseUrl}/api/sample/change
  - GET ${baseUrl}/api/sample/funding
- Paid x402 Endpoints (Base Mainnet USDC eip155:8453 -> ${PAY_TO_ADDRESS}):
  - GET/POST ${baseUrl}/api/token/metrics?token=bitcoin ($0.002)
  - GET/POST ${baseUrl}/api/token/chart?coin=bitcoin&span=14&period=1d ($0.002)
  - GET/POST ${baseUrl}/api/token/change?coins=bitcoin,ethereum,solana&period=7d ($0.002)
  - GET/POST ${baseUrl}/api/perp/funding?symbol=BTC ($0.003)
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- Local stdio CLI: npx -y github:gewenbo01-debug/coinchart-x402 --stdio
- Discovery: ${baseUrl}/.well-known/x402.json | ${baseUrl}/.well-known/mcp.json | ${baseUrl}/openapi.json

## Pro Kit ($19 One-Time)
- 8-file CoinChart Quant Kit ZIP via 5-chain USDC/USDT (/api/verify-tx) or PayPal/WeChat/Alipay (${PAYMENT_PORTAL})
- Included in the $59 Sovereign AI Builder Bundle: ${HUB_URL}
`;
}
