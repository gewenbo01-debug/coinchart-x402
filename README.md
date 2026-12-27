# CoinChart x402 · Zero-Key Token Charts, Market Metrics & 4-Venue Perp Funding

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-coinchart-x402-6891f028/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-coinchart-x402-6891f028)

Live token price, market cap, FDV, volume & supply, evenly-spaced DefiLlama price charts, multi-period `%` deltas, and 4-venue perpetual funding/OI oracle via Base USDC x402 & MCP.

## Links

- **Live:** [coinchart.psyverse.fun](https://coinchart.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/coinchart-x402](https://github.com/gewenbo01-debug/coinchart-x402)
- **MCP Endpoint:** `https://coinchart.psyverse.fun/mcp`
- **All-Kit Bundle:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Endpoints (Base Mainnet USDC)

- `GET/POST /api/token/metrics` (`$0.002`) — CoinGecko + DefiLlama + DexScreener price, mcap, FDV, volume & supply
- `GET/POST /api/token/chart` (`$0.002`) — Evenly-spaced DefiLlama price series, annualized volatility, max drawdown & SMA-7 trend
- `GET/POST /api/token/change` (`$0.002`) — Multi-horizon 1h/24h/7d/30d % deltas & relative strength vs BTC
- `GET/POST /api/perp/funding` (`$0.003`) — 4-venue OI-weighted perp funding APR & carry spread (Hyperliquid, Bitget, MEXC, Kraken Futures)

## Quick Start

```bash
npx -y github:gewenbo01-debug/coinchart-x402 --sample
npx -y github:gewenbo01-debug/coinchart-x402 --metrics bitcoin
npx -y github:gewenbo01-debug/coinchart-x402 --funding BTC
npx -y github:gewenbo01-debug/coinchart-x402 --stdio
```

## Part of Psyverse

Part of the [Psyverse](https://psyverse.fun) portfolio by [gewenbo.eth](https://psyverse.fun/payment).
