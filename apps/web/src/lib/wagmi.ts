import { createConfig, fallback, http, webSocket } from "wagmi";
import { injected } from "wagmi/connectors";
import { monadTestnet, RPC_URLS } from "./chain";

const httpTransports = RPC_URLS.map((url) =>
  http(url, { retryCount: 2, retryDelay: 500, timeout: 12_000 })
);
const explicitWs = process.env.NEXT_PUBLIC_WS_URL?.trim();
const transports = explicitWs
  ? [...httpTransports, webSocket(explicitWs, { retryCount: 1 })]
  : httpTransports;

export const wagmiConfig = createConfig({
  chains: [monadTestnet],
  connectors: [injected()],
  transports: {
    // HTTP fallback list prevents browser WS 429 bursts on testnet-rpc.monad.xyz.
    [monadTestnet.id]: fallback(transports, { rank: false }),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
