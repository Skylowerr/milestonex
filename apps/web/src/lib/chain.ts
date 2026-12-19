import { defineChain } from "viem";

// Source: https://docs.monad.xyz/ai/current-facts â€” re-check before the demo.
// Keep drpc ahead of the public Monad RPC because testnet-rpc.monad.xyz frequently returns 429.
export const RPC_URLS = [
  ...new Set(
    [
      "https://rpc.ankr.com/monad_testnet",
      process.env.NEXT_PUBLIC_RPC_URL?.trim(),
      "https://monad-testnet.drpc.org",
      "https://rpc.ankr.com/monad_testnet",
      "https://testnet-rpc.monad.xyz",
    ].filter((u): u is string => Boolean(u))
  ),
];

export const monadTestnet = defineChain({
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: {
    default: {
      http: RPC_URLS,
      webSocket: [process.env.NEXT_PUBLIC_WS_URL ?? "wss://testnet-rpc.monad.xyz"],
    },
  },
  // Required for readContracts to batch calls instead of falling back to individual RPC calls.
  contracts: {
    multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11", blockCreated: 251449 },
  },
  blockExplorers: {
    default: { name: "MonadVision", url: "https://testnet.monadvision.com" },
  },
  testnet: true,
});

export const txUrl = (hash: string) => `${monadTestnet.blockExplorers.default.url}/tx/${hash}`;
export const addrUrl = (a: string) => `${monadTestnet.blockExplorers.default.url}/address/${a}`;
