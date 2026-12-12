#!/usr/bin/env node
import readline from "node:readline";
import {
  fetchCrossExchangePerpFunding,
  fetchTokenChange,
  fetchTokenChart,
  fetchTokenMetrics,
  getSampleChange,
  getSampleChart,
  getSampleFunding,
  getSampleMetrics,
} from "../src/coinEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const out = await handleMcpRequest(rpc);
      if (out !== null) process.stdout.write(JSON.stringify(out) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n"
      );
    }
  });
} else if (args.includes("--sample")) {
  console.log(
    JSON.stringify(
      {
        metrics: getSampleMetrics(),
        chart: getSampleChart(),
        change: getSampleChange(),
        funding: getSampleFunding(),
      },
      null,
      2
    )
  );
} else if (args.includes("--metrics")) {
  const idx = args.indexOf("--metrics");
  const token = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "bitcoin";
  console.log(JSON.stringify(await fetchTokenMetrics({ token }), null, 2));
} else if (args.includes("--chart")) {
  const idx = args.indexOf("--chart");
  const coin = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "bitcoin";
  console.log(JSON.stringify(await fetchTokenChart({ token: coin, span: 14, period: "1d" }), null, 2));
} else if (args.includes("--change")) {
  const idx = args.indexOf("--change");
  const coins = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "bitcoin,ethereum,solana";
  console.log(JSON.stringify(await fetchTokenChange({ coins, period: "7d" }), null, 2));
} else if (args.includes("--funding")) {
  const idx = args.indexOf("--funding");
  const symbol = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "BTC";
  console.log(JSON.stringify(await fetchCrossExchangePerpFunding({ symbol }), null, 2));
} else {
  console.log(`CoinChart x402 CLI
Usage:
  coinchart-x402 --sample
  coinchart-x402 --metrics <token|symbol|chain:address>
  coinchart-x402 --chart <coin>
  coinchart-x402 --change <comma-separated-coins>
  coinchart-x402 --funding <BTC|ETH|SOL|...>
  coinchart-x402 --stdio`);
}
