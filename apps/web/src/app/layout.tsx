import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { ConnectBar } from "@/components/ConnectBar";

export const metadata: Metadata = {
  title: "MilestoneX — fund progress, not promises",
  description: "Milestone-gated funding with on-chain project rights on Monad testnet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="antialiased bg-white text-zinc-900">
        <Providers>
          <ConnectBar />
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
