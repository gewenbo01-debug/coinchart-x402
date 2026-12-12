/**
 * Core configuration for CoinChart x402.
 */

export const SERVICE_ID = "coinchart-x402";
export const SERVICE_NAME = "CoinChart x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://coinchart.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/coinchart-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/coinchart-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/coinchart-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.COINCHART_LICENSE_SECRET || "coinchart-x402-quant-kit-secret-2026";

export const PRICING = {
  metricsAtomic: "2000", // $0.002 USDC on Base
  chartAtomic: "2000", // $0.002 USDC on Base
  changeAtomic: "2000", // $0.002 USDC on Base
  fundingAtomic: "3000", // $0.003 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    nativeSymbol: "ETH",
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    nativeSymbol: "POL",
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    nativeSymbol: "ETH",
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const COINCHART_GUIDES = [
  {
    slug: "defillama-token-price-chart-percentage-api",
    title: "DefiLlama Token Price Chart & Percentage Change API Without API Keys",
    description:
      "Fetch evenly-spaced historical price series, realized volatility, max drawdown, and multi-period % deltas via DefiLlama Coins API & x402.",
    keyword: "defillama price chart percentage api",
    faqQ: "How does CoinChart compute evenly-spaced historical price series and % deltas?",
    faqA: "CoinChart queries DefiLlama coins.llama.fi/chart and /percentage endpoints with symbol-to-CoinGecko normalization, returning clean timestamps, SMA-7/14 regime, max drawdown, and 1h/24h/7d/30d % deltas.",
  },
  {
    slug: "token-market-cap-volume-supply-oracle",
    title: "Live Token Price, Market Cap, FDV, Volume & Supply API ($0.002/call)",
    description:
      "Replace $99-$299/mo CoinGecko Pro and CoinMarketCap plans with a $0.002 Base USDC x402 endpoint combining CoinGecko, DefiLlama, and DexScreener.",
    keyword: "token price market cap volume supply api",
    faqQ: "Can CoinChart resolve both ticker symbols like BTC/SOL and on-chain contract addresses?",
    faqA: "Yes. Pass any major ticker (BTC, ETH, SOL, ARB, HYPE), CoinGecko slug, or chain:0xAddress; CoinChart automatically merges CoinGecko/DefiLlama metrics with DexScreener DEX liquidity.",
  },
  {
    slug: "cross-exchange-perp-funding-rate-open-interest",
    title: "Cross-Exchange Perpetual Funding Rate & Open Interest Oracle (4 Venues)",
    description:
      "Aggregate live funding APR, mark-vs-index basis, and open interest across Hyperliquid, Bitget, MEXC, and Kraken Futures with zero API keys.",
    keyword: "perp funding rate open interest aggregator api",
    faqQ: "Which perpetual futures venues does /api/perp/funding aggregate?",
    faqA: "It fans out concurrently to Hyperliquid, Bitget, MEXC, and Kraken Futures public endpoints to compute OI-weighted annualized funding APR, cross-venue carry spread, and crowd regime.",
  },
  {
    slug: "agent-crypto-alpha-vs-coingecko-pro-pricing",
    title: "CoinChart x402 vs CoinGecko Pro vs CoinGlass: Cost Math for AI Agents",
    description:
      "Why pay-per-call Base USDC micropayments ($0.002-$0.003) cut monthly market-data costs by 84% for trading bots and portfolio agents.",
    keyword: "coingecko pro alternative x402 api",
    faqQ: "How much does 1,000 token metrics and funding lookups cost on CoinChart x402?",
    faqA: "1,000 calls at $0.002 cost $2.00 total in Base USDC with zero monthly subscription, compared to $129-$299/mo for CoinGecko Analyst or CoinGlass Pro.",
  },
  {
    slug: "x402-mcp-crypto-price-chart-integration",
    title: "Connect Claude, Cursor & Autonomous Agents to CoinChart via MCP or x402",
    description:
      "Drop-in Streamable HTTP /mcp, npx --stdio CLI, and EIP-3009 x402 client snippets for real-time token charts, % moves, and perp funding.",
    keyword: "mcp crypto price chart funding server",
    faqQ: "How many MCP tools does CoinChart expose?",
    faqA: "Eight read-only annotated MCP tools: four free preview/live queries and four paid x402 settlement tools returning SHA-256 auditReceipts.",
  },
];
