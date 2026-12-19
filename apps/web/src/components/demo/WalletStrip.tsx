"use client";
import { useAccount, useBalance, useConnect } from "wagmi";
import { Network, Wallet } from "lucide-react";
import { addrUrl, monadTestnet } from "@/lib/chain";
import { Button } from "../ui";

export type Role = { label: string; hint: string; tone: "accent" | "good" | "warn" | "neutral" };

const TONE = {
  accent: "bg-accent-soft text-accent-strong",
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  neutral: "bg-sunken text-ink-2",
};

/**
 * "Which wallet am I signing with?" — address, role in this project, network and MON
 * balance in one raised strip, always above the actions.
 */
export function WalletStrip({ role }: { role?: Role }) {
  const { address, chainId } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { data: bal } = useBalance({ address, chainId: monadTestnet.id, query: { enabled: !!address, refetchInterval: 6000 } });
  const onMonad = chainId === monadTestnet.id;

  if (!address) {
    return (
      <div className="neu-soft flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div className="flex items-center gap-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-raised text-accent shadow-[var(--shadow-soft)]">
            <Wallet className="size-5" strokeWidth={1.9} />
          </span>
          <div>
            <p className="font-display font-bold tracking-[-0.01em]">Cüzdan bağlı değil</p>
            <p className="text-[13px] text-muted">İşlemler MetaMask&apos;te senin imzanla gönderilir. Kimse senin yerine imzalamaz.</p>
          </div>
        </div>
        <Button disabled={isPending || !connectors[0]} onClick={() => connectors[0] && connect({ connector: connectors[0] })}>
          <Wallet className="size-4" strokeWidth={2} /> {isPending ? "Bağlanıyor…" : !connectors[0] ? "Cüzdan bulunamadı" : "Cüzdan bağla"}
        </Button>
      </div>
    );
  }

  return (
    <div className="neu-soft grid gap-5 p-5 sm:grid-cols-[1.4fr_1fr_1fr] sm:items-center md:p-6">
      <div className="flex min-w-0 items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-raised text-accent shadow-[var(--shadow-soft)]">
          <Wallet className="size-5" strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[12px] font-medium text-muted">İmzalayan cüzdan</p>
            {role && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE[role.tone]}`}>{role.label}</span>}
          </div>
          <a href={addrUrl(address)} target="_blank" rel="noreferrer" className="hit mt-0.5 block truncate font-mono text-[14px] font-semibold text-ink hover:text-accent-strong">
            {address.slice(0, 8)}…{address.slice(-6)}
          </a>
          {role && <p className="mt-0.5 text-[12px] text-muted">{role.hint}</p>}
        </div>
      </div>
      <div>
        <p className="text-[12px] font-medium text-muted">Ağ</p>
        <p className={`mt-0.5 inline-flex items-center gap-1.5 text-[14px] font-semibold ${onMonad ? "text-good" : "text-warn"}`}>
          <Network className="size-4" strokeWidth={2} /> {onMonad ? "Monad Testnet" : "Yanlış ağ"}
        </p>
      </div>
      <div>
        <p className="text-[12px] font-medium text-muted">Bakiye</p>
        <p className="mt-0.5 font-display text-lg font-bold tabular-nums tracking-[-0.02em]">
          {bal ? Number(bal.formatted).toLocaleString("tr-TR", { maximumFractionDigits: 4 }) : "…"}{" "}
          <span className="text-[13px] font-semibold text-muted">MON</span>
        </p>
      </div>
    </div>
  );
}
