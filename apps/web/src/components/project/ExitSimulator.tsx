"use client";
import { useMemo, useState } from "react";
import { formatEther, parseEther } from "viem";
import { Calculator, ShieldCheck, TrendingDown } from "lucide-react";

type Kind = "protected" | "voluntary";
const PHASES = 3;
const input =
  "well mt-1.5 h-11 w-full rounded-[14px] px-3.5 text-[15px] tabular-nums outline-none ring-accent/40 transition-shadow focus:ring-2";

const fmt = (v: bigint) => {
  const n = Number(formatEther(v));
  return n === 0 ? "0" : n < 0.000001 ? "<0,000001" : n.toLocaleString("tr-TR", { maximumFractionDigits: 6 });
};

/**
 * Pure client-side "what do I get?" calculator, BigInt only. Mirrors the escrow's exit
 * rules (D45): protected exits cost 0; a voluntary exit during phase i (0-based) costs
 * rateBps = 500 - floor(400 * i / (n - 1)) of the uncommitted amount. Sends no tx and
 * makes no RPC call.
 */
export function ExitSimulator() {
  const [amount, setAmount] = useState("0.04");
  const [split, setSplit] = useState(["20", "40", "40"]);
  const [units, setUnits] = useState("400");
  const [phase, setPhase] = useState(1);
  const [kind, setKind] = useState<Kind>("protected");

  const r = useMemo(() => {
    try {
      if (!/^\d+(\.\d{1,18})?$/.test(amount) || !/^\d+$/.test(units) || Number(units) > 10000) return null;
      const pcts = split.map((s) => (/^\d+$/.test(s) ? BigInt(s) : -1n));
      if (pcts.some((p) => p < 0n) || pcts.reduce((a, b) => a + b, 0n) !== 100n) return { error: "Faz yüzdeleri toplamı 100 olmalı." };
      const total = parseEther(amount);
      if (total === 0n) return null;
      // Integer split; the remainder goes to the last phase so parts always sum to total.
      const parts = pcts.map((p) => (total * p) / 100n);
      parts[PHASES - 1] += total - parts.reduce((a, b) => a + b, 0n);
      const paid = parts.slice(0, phase).reduce((a, b) => a + b, 0n);
      const uncommitted = total - paid;
      const rateBps = kind === "protected" ? 0n : BigInt(500 - Math.floor((400 * phase) / (PHASES - 1)));
      const penalty = (uncommitted * rateBps) / 10000n;
      const keptUnits = (BigInt(units) * paid) / total;
      return { total, paid, uncommitted, rateBps, penalty, net: uncommitted - penalty, keptUnits };
    } catch {
      return null;
    }
  }, [amount, split, units, phase, kind]);

  return (
    <div className="neu p-6 md:p-8">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-raised text-accent shadow-[var(--shadow-soft)]">
          <Calculator className="size-[18px]" strokeWidth={1.9} />
        </span>
        <div>
          <p className="font-display text-lg font-bold tracking-[-0.02em]">Ne olursa ne alırım?</p>
          <p className="text-[12px] text-muted">Cüzdan gerekmez, işlem göndermez.</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <label className="col-span-2 text-[12px] font-medium text-muted">
          Katkın (MON)
          <input inputMode="decimal" className={input} value={amount} onChange={(e) => setAmount(e.target.value.replace(",", "."))} />
        </label>
        {split.map((v, k) => (
          <label key={k} className={`text-[12px] font-medium text-muted ${k === 2 ? "col-span-1" : ""}`}>
            Faz {k + 1} (%)
            <input inputMode="numeric" className={input} value={v} onChange={(e) => setSplit(split.map((x, j) => (j === k ? e.target.value : x)))} />
          </label>
        ))}
        <label className="text-[12px] font-medium text-muted">
          Hak birimi
          <input inputMode="numeric" className={input} value={units} onChange={(e) => setUnits(e.target.value)} />
        </label>
      </div>

      <div className="well mt-5 grid grid-cols-3 gap-1 rounded-full p-1" role="tablist" aria-label="Çıkış fazı">
        {[0, 1, 2].map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={phase === k}
            onClick={() => setPhase(k)}
            className={`h-10 rounded-full text-[13px] font-semibold transition-[background-color,box-shadow,color] duration-150 ${phase === k ? "bg-raised text-accent-strong shadow-[var(--shadow-soft)]" : "text-muted hover:text-ink"}`}
          >
            Faz {k + 1}
          </button>
        ))}
      </div>
      <div className="well mt-3 grid grid-cols-2 gap-1 rounded-full p-1" role="tablist" aria-label="Çıkış türü">
        {([["protected", "Korumalı iade"], ["voluntary", "Gönüllü çıkış"]] as const).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={`h-10 rounded-full text-[13px] font-semibold transition-[background-color,box-shadow,color] duration-150 ${kind === k ? "bg-raised text-accent-strong shadow-[var(--shadow-soft)]" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-muted">
        {kind === "protected" ? "İncelemede ret, süre aşımı, teslim edilmeme, asgari bütçe sağlanmaması ya da kurucu iptali: kesinti yok." : "Kesinleşmemiş bakiyeden faz sırasıyla %5, %3, %1 kesilir."}
      </p>

      <div className="mt-5 rounded-[20px] bg-surface p-5">
        {r && "error" in r ? (
          <p role="alert" className="text-[13px] text-bad">{r.error}</p>
        ) : r ? (
          <dl className="space-y-3 text-[14px]">
            <Row label="Önceki fazlarda kurucuya ödenen" value={`${fmt(r.paid)} MON`} />
            <Row label={`Kesinti (%${Number(r.rateBps) / 100})`} value={`${fmt(r.penalty)} MON`} icon={<TrendingDown className="size-4 text-bad" strokeWidth={2} />} />
            <div className="border-t border-line pt-3">
              <Row label="Cüzdanına dönen net" value={`${fmt(r.net)} MON`} strong />
            </div>
            <Row label="Korunan proje hakkı" value={`${r.keptUnits.toLocaleString("tr-TR")} birim`} icon={<ShieldCheck className="size-4 text-good" strokeWidth={2} />} />
          </dl>
        ) : (
          <p className="text-[13px] text-muted">Tutarı MON olarak, hak birimini 0–10000 arasında tam sayı gir.</p>
        )}
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Tahmini simülasyondur; gerçek tutar ve haklar Monad Testnet üzerindeki escrow kontratı tarafından belirlenir. Proje hakları devredilemez testnet birimleridir.
      </p>
    </div>
  );
}

function Row({ label, value, strong, icon }: { label: string; value: string; strong?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="inline-flex items-center gap-1.5 text-muted">{icon}{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? "font-display text-lg font-bold text-ink" : "font-semibold text-ink-2"}`}>{value}</dd>
    </div>
  );
}
