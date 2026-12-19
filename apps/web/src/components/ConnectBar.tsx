"use client";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { monadTestnet } from "@/lib/chain";

export function ConnectBar() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const wrongChain = isConnected && chainId !== monadTestnet.id;

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-bold">
          MilestoneX <span className="text-xs font-normal text-zinc-500">Monad testnet</span>
        </Link>
        {!isConnected ? (
          <button
            className="rounded bg-zinc-900 px-3 py-2 text-sm text-white"
            onClick={() => connect({ connector: connectors[0] })}
          >
            Cüzdan bağla
          </button>
        ) : wrongChain ? (
          <button
            className="rounded bg-amber-500 px-3 py-2 text-sm text-white"
            onClick={() => switchChain({ chainId: monadTestnet.id })}
          >
            Monad Testnet&apos;e geç
          </button>
        ) : (
          <button className="rounded border px-3 py-2 text-sm" onClick={() => disconnect()}>
            {address?.slice(0, 6)}…{address?.slice(-4)}
          </button>
        )}
      </div>
    </header>
  );
}
