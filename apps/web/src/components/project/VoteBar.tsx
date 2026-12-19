import { pct } from "@/lib/labels";

/** Yes / no weight vs TOTAL funded (not vs votes cast), with the 50% threshold marked. */
export function VoteBar({ yes, no, total }: { yes: bigint; no: bigint; total?: bigint }) {
  const y = pct(yes, total);
  const n = pct(no, total);
  return (
    <div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-sunken">
        <div
          className="absolute inset-y-0 left-0 rounded-l-full bg-good transition-[width] duration-700 ease-[var(--ease-soft)]"
          style={{ width: `${y}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 rounded-r-full bg-bad/80 transition-[width] duration-700 ease-[var(--ease-soft)]"
          style={{ width: `${n}%` }}
        />
        <div className="absolute inset-y-[-2px] left-1/2 w-0.5 -translate-x-1/2 rounded bg-ink/60" />
      </div>
      <div className="mt-1.5 flex justify-between text-xs tabular-nums text-muted">
        <span className="text-good">Evet %{y.toFixed(1)}</span>
        <span>eşik %50</span>
        <span className="text-bad">Hayır %{n.toFixed(1)}</span>
      </div>
    </div>
  );
}
