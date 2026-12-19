"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatEther, parseAbiItem, type Address, type Hex } from "viem";
import { usePublicClient } from "wagmi";
import { Check, Inbox, RefreshCw } from "lucide-react";
import { Badge, Button } from "../ui";

const offered = parseAbiItem("event Offered(address indexed investor, bytes32 indexed id, uint256 total, uint16 units, uint64 expiry)");
const accepted = parseAbiItem("event Accepted(address indexed investor, bytes32 indexed id)");
const expired = parseAbiItem("event Expired(address indexed investor, bytes32 indexed id)");
const funded = parseAbiItem("event Funded(address indexed investor, uint256 amount)");

type Offer = { investor: Address; id: Hex; total: bigint; units: number; expiry: bigint; accepted: boolean; funded: boolean };

const CHUNK = 100n; // public RPCs cap eth_getLogs ranges; start wide, fall back to this
const MAX_REQUESTS = 120;

/**
 * Founder inbox: reads Offered / Accepted / Funded events and lists each investor's latest
 * offer. Tries one wide request first, then pages by block range. If logs cannot be read
 * the caller keeps the manual address field (onFail).
 */
export function OfferInbox({
  escrow,
  fromSeconds,
  now,
  canAccept,
  onAccept,
  onFail,
}: {
  escrow: Address;
  /** Approximate start of the funding window (unix seconds); logs are read from about here. */
  fromSeconds: number;
  now: number;
  canAccept: boolean;
  onAccept: (o: Offer) => void;
  onFail: () => void;
}) {
  const rpc = usePublicClient({ chainId: 10143 });
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!rpc || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const head = await rpc.getBlockNumber();
      const back = BigInt(Math.max(0, Math.ceil((Date.now() / 1000 - fromSeconds) / 0.3))) + 300n;
      const from = head > back ? head - back : 0n;
      const read = (fromBlock: bigint, toBlock: bigint) =>
        Promise.all([
          rpc.getLogs({ address: escrow, event: offered, fromBlock, toBlock }),
          rpc.getLogs({ address: escrow, event: accepted, fromBlock, toBlock }),
          rpc.getLogs({ address: escrow, event: funded, fromBlock, toBlock }),
          rpc.getLogs({ address: escrow, event: expired, fromBlock, toBlock }),
        ]);
      let logs: Awaited<ReturnType<typeof read>>[] = [];
      try {
        logs = [await read(from, head)];
      } catch {
        // Newest first: walk back from head so a cap never drops the latest offers.
        const ranges: [bigint, bigint][] = [];
        for (let e = head; e >= from && ranges.length < MAX_REQUESTS; e -= CHUNK) {
          const st = e - CHUNK + 1n > from ? e - CHUNK + 1n : from;
          ranges.push([st, e]);
          if (st === from) break;
        }
        for (let i = 0; i < ranges.length; i += 8) logs.push(...(await Promise.all(ranges.slice(i, i + 8).map(([x, y]) => read(x, y)))));
      }
      const map = new Map<string, Offer>();
      const key = (a: string) => a.toLowerCase();
      const flat = logs.flatMap(([o, a, f, x]) => [...o.map((l) => ({ t: 0, l })), ...a.map((l) => ({ t: 1, l })), ...f.map((l) => ({ t: 2, l })), ...x.map((l) => ({ t: 3, l }))]);
      flat.sort((x, y) => Number(x.l.blockNumber! - y.l.blockNumber!) || (x.l.logIndex ?? 0) - (y.l.logIndex ?? 0));
      for (const { t, l } of flat) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const args = (l as any).args;
        const k = key(args.investor);
        if (t === 0) map.set(k, { investor: args.investor, id: args.id, total: args.total, units: args.units, expiry: args.expiry, accepted: false, funded: false });
        else {
          const cur = map.get(k);
          if (!cur) continue;
          if (t === 3) {
            if (args.id === cur.id) map.delete(k);
          } else if (t === 1) {
            if (args.id === cur.id) map.set(k, { ...cur, accepted: true });
          } else map.set(k, { ...cur, funded: true });
        }
      }
      if (!alive.current) return;
      setOffers([...map.values()].reverse());
      setFailed(false);
    } catch {
      if (!alive.current) return;
      setFailed(true);
      onFail();
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }, [rpc, escrow, fromSeconds, onFail]);

  useEffect(() => {
    void load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted">
          <Inbox className="size-4" strokeWidth={2} /> Gelen teklifler
        </p>
        <button onClick={load} aria-label="Yenile" className="hit rounded-full p-1.5 text-muted transition-colors hover:bg-sunken hover:text-ink">
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} strokeWidth={2} />
        </button>
      </div>
      {failed ? (
        <p className="mt-3 text-[13px] text-muted">Teklifler okunamadı. Yatırımcı adresini aşağıya yazarak devam edebilirsin.</p>
      ) : offers === null ? (
        <p className="mt-3 text-[13px] text-muted">Teklifler okunuyor…</p>
      ) : offers.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted">Henüz teklif yok. Yatırımcı teklif verince burada görünür.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {offers.map((o) => {
            const expired = BigInt(now) >= o.expiry;
            return (
              <li key={o.investor} className="well rounded-[16px] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[12px] font-semibold text-ink-2">{o.investor.slice(0, 8)}…{o.investor.slice(-6)}</p>
                  <Badge tone={o.funded ? "good" : o.accepted ? "accent" : expired ? "bad" : "warn"}>
                    {o.funded ? "Fonlandı" : o.accepted ? "Kabul edildi" : expired ? "Süresi doldu" : "Bekliyor"}
                  </Badge>
                </div>
                <p className="mt-2 font-display text-lg font-bold tabular-nums tracking-[-0.02em]">
                  {Number(formatEther(o.total)).toLocaleString("tr-TR", { maximumFractionDigits: 6 })} <span className="text-[13px] font-semibold text-muted">MON</span>
                </p>
                <p className="mt-0.5 text-[12px] text-muted">
                  Hak %{(o.units / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} · son tarih {new Date(Number(o.expiry) * 1000).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}
                </p>
                {!o.accepted && !expired && (
                  <Button size="sm" className="mt-3 w-full" disabled={!canAccept} onClick={() => onAccept(o)}>
                    <Check className="size-4" strokeWidth={2.25} /> Teklifi kabul et
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
