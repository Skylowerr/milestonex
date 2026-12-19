"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isAddress, parseAbiItem, type Address, type Hash } from "viem";
import { usePublicClient, useReadContract, useReadContracts } from "wagmi";
import { ArrowUpRight, RefreshCw, Users, Wallet } from "lucide-react";
import { addrUrl, txUrl } from "@/lib/chain";
import { MilestoneEscrowAbi } from "@/lib/contracts";
import { fmtAmount, fmtUnits, UNIT } from "@/lib/labels";
import { projectRole, shortWallet } from "@/lib/projectPresentation";
import { Badge, Button } from "../ui";
import type { ProjectData } from "./useProject";

const fundedEvent = parseAbiItem("event Funded(address indexed investor, uint256 amount)");
const ZERO = "0x0000000000000000000000000000000000000000" as const;

type Entry = { address: Address; amount: bigint; transactionHash: Hash | null };

export function ProjectParticipants({ data }: { data: ProjectData }) {
  const { escrow, p, user } = data;
  const rpc = usePublicClient({ chainId: 10143 });
  const [lookup, setLookup] = useState("");
  const actualAddress = isAddress(lookup) ? lookup as Address : ZERO;
  const canLookup = actualAddress !== ZERO;
  const found = useReadContract({
    address: escrow, abi: MilestoneEscrowAbi, functionName: "agreements", args: [actualAddress], chainId: 10143,
    query: { enabled: canLookup, retry: false },
  });
  const list = useQuery({
    queryKey: ["project-funded-wallets", escrow, p.backers?.toString()],
    enabled: !!rpc && p.backers !== undefined && p.backers > 0n,
    retry: false,
    staleTime: 60_000,
    queryFn: async () => {
      if (!rpc) return [] as Entry[];
      const head = await rpc.getBlockNumber();
      const read = (fromBlock: bigint, toBlock: bigint) => rpc.getLogs({ address: escrow, event: fundedEvent, fromBlock, toBlock, strict: true });
      let logs: Awaited<ReturnType<typeof read>> = [];
      try {
        logs = await read(0n, head);
      } catch {
        // Some public RPCs restrict the log range. Read a bounded recent window, not an unbounded scan.
        const start = head > 4000n ? head - 4000n : 0n;
        try {
          logs = await read(start, head);
        } catch {
          const ranges: [bigint, bigint][] = [];
          for (let end = head; end >= start && ranges.length < 40; end -= 100n) {
            const first = end - 99n > start ? end - 99n : start;
            ranges.push([first, end]);
            if (first === start) break;
          }
          for (let i = 0; i < ranges.length; i += 5) {
            const batch = await Promise.allSettled(ranges.slice(i, i + 5).map(([a,b]) => read(a,b)));
            for (const result of batch) if (result.status === "fulfilled") logs.push(...result.value);
            if (p.backers !== undefined && BigInt(new Set(logs.map(l => l.args.investor.toLowerCase())).size) >= p.backers) break;
          }
        }
      }
      const result = new Map<string, Entry>();
      for (const log of logs) {
        const { investor, amount } = log.args;
        result.set(investor.toLowerCase(), { address: investor, amount, transactionHash: log.transactionHash });
      }
      return [...result.values()];
    },
  });
  const entries = [...(list.data ?? [])];
  if (user.address && user.agreement?.funded && !entries.some(e => e.address.toLowerCase() === user.address!.toLowerCase())) {
    entries.push({ address: user.address, amount: user.agreement.total, transactionHash: null });
  }
  const agreements = useReadContracts({
    contracts: entries.map(entry => ({ address: escrow, abi: MilestoneEscrowAbi, functionName: "agreements", args: [entry.address], chainId: 10143 }) as const),
    query: { enabled: entries.length > 0, refetchInterval: 5000 },
  });
  const incomplete = p.backers !== undefined && BigInt(entries.length) < p.backers;
  const account = found.data;

  return (
    <section className="neu p-6 md:p-8" aria-labelledby="participants-heading">
      <h2 id="participants-heading" className="flex items-center gap-2 font-display text-xl font-bold"><Users className="size-5 text-accent-strong" /> Proje katılımcıları</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-4">
          <p className="text-xs text-muted">Kurucu</p>
          {p.founder ? <a href={addrUrl(p.founder)} target="_blank" rel="noreferrer" title={p.founder} className="mt-2 flex items-center gap-1 break-all font-mono text-sm font-semibold text-accent-strong">{shortWallet(p.founder)} <ArrowUpRight className="size-3.5" /></a> : <p className="mt-2 text-sm text-muted">Okunuyor…</p>}
          <p className="mt-1 text-xs text-muted">Proje sahibi · teklifleri ve teslimleri yönetir</p>
        </div>
        <div className="rounded-xl bg-surface p-4">
          <p className="text-xs text-muted">Senin rolün</p>
          <p className="mt-2 flex items-center gap-2 font-semibold"><Wallet className="size-4 text-accent-strong" />{projectRole(user)}</p>
          <p className="mt-1 text-xs text-muted">{user.address ? shortWallet(user.address) : "Cüzdan bağlı değil"}</p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-2">
        <h3 className="font-semibold">Fonlayan yatırımcılar <span className="text-muted">({p.backers?.toString() ?? "…"})</span></h3>
        {p.backers !== undefined && p.backers > 0n && <Button size="sm" variant="ghost" disabled={list.isFetching} onClick={() => void list.refetch()}><RefreshCw className={`size-4 ${list.isFetching ? "animate-spin" : ""}`} /> Yenile</Button>}
      </div>
      {p.backers === 0n ? <p className="mt-3 text-sm text-muted">Henüz fon gönderen yatırımcı yok.</p> :
        p.backers === undefined || list.isLoading ? <p role="status" className="mt-3 text-sm text-muted">Yatırımcı kayıtları okunuyor…</p> :
        <>
          {entries.length > 0 && <ul className="mt-3 divide-y divide-line">
            {entries.map((entry, i) => {
              const agreement = agreements.data?.[i]?.result;
              return <li key={entry.address} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <a href={addrUrl(entry.address)} target="_blank" rel="noreferrer" title={entry.address} className="font-mono text-sm font-semibold text-accent-strong">{shortWallet(entry.address)} ↗</a>
                  <p className="mt-1 text-xs text-muted">{user.address?.toLowerCase() === entry.address.toLowerCase() ? "Sen · " : ""}{agreement?.[9] ? "Ayrılmış" : agreement?.[8] ? "Fonladı" : "Zincir kaydı"}{agreement ? ` · ${fmtUnits(BigInt(agreement[6]))} anlaşma hakkı` : ""}</p>
                </div>
                <div className="text-right"><p className="font-semibold">{fmtAmount(entry.amount)} {UNIT}</p>{entry.transactionHash && <a href={txUrl(entry.transactionHash)} target="_blank" rel="noreferrer" className="text-xs text-muted hover:underline">İşlem ↗</a>}</div>
              </li>;
            })}
          </ul>}
          {(incomplete || list.isError) && <p className="mt-3 rounded-xl bg-surface p-3 text-xs leading-relaxed text-muted">Ağ geçmişi erişimi sınırlı. Zincirde {p.backers?.toString() ?? "…"} fonlayan cüzdan kaydı var; {entries.length} adres gösterilebildi. Belirli bir adresi aşağıda doğrulayabilirsin.</p>}
        </>}
      <label className="mt-5 block text-xs font-medium text-muted">Yatırımcı cüzdanı sorgula
        <input value={lookup} onChange={e => setLookup(e.target.value.trim())} placeholder="0x…" className="well mt-2 w-full rounded-xl px-3 py-3 font-mono text-sm text-ink outline-none" />
      </label>
      {lookup && !canLookup ? <p className="mt-2 text-xs text-warn">Geçerli bir cüzdan adresi gir.</p> : canLookup && (found.isFetching ? <p className="mt-2 text-xs text-muted">Okunuyor…</p> : found.isError ? <p className="mt-2 text-xs text-warn">Kayıt okunamadı.</p> : account && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3 text-sm">
        <Badge tone={account[8] ? "good" : "neutral"}>{account[9] ? "Ayrılmış" : account[8] ? "Fonladı" : account[7] ? "Kabul edildi" : account[1] > 0n ? "Teklif verdi" : "Kayıt yok"}</Badge>
        {account[1] > 0n && <span>{fmtAmount(account[1])} {UNIT} · {fmtUnits(BigInt(account[6]))} anlaşma hakkı</span>}
      </div>)}
    </section>
  );
}
