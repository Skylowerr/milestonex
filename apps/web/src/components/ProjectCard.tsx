import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { fmtAmount, MODE_TR, pct, STATE_TR, UNIT } from "@/lib/labels";
import type { ProjectSummary } from "@/lib/useDirectory";
import { Badge } from "./ui";

export function ProjectCard({ p, featured = false }: { p: ProjectSummary; featured?: boolean }) {
  const st = p.state !== undefined ? STATE_TR[p.state] : undefined;
  const progress = pct(p.funded, p.target);
  const step =
    p.count !== undefined && p.current !== undefined
      ? `Kademe ${Math.min(Number(p.current) + 1, Number(p.count))}/${p.count}`
      : "…";
  return (
    <Link href={`/p/${p.address}`} className={`bento group flex h-full flex-col justify-between p-6 md:p-7 ${featured ? "md:p-9" : ""}`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={st?.tone}>{st?.label ?? "…"}</Badge>
            {p.mode !== undefined && <Badge>{MODE_TR[p.mode]}</Badge>}
          </div>
          <ArrowUpRight
            className="size-5 shrink-0 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
            strokeWidth={1.75}
          />
        </div>
        <h3
          className={`mt-5 ${featured ? "font-poster text-4xl uppercase tracking-[0.01em] md:text-5xl" : "font-display text-xl font-semibold tracking-[-0.02em]"}`}
        >
          {p.name ?? "…"}
        </h3>
        <p className="mt-2 flex items-center gap-3 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" strokeWidth={1.75} /> {p.backers?.toString() ?? "…"} destekçi
          </span>
          <span>·</span>
          <span>{p.state === 3 ? "Tüm kademeler bitti" : step}</span>
        </p>
      </div>
      <div className="mt-8">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium tabular-nums">
            {fmtAmount(p.funded)} <span className="text-muted">/ {fmtAmount(p.target)} {UNIT}</span>
          </span>
          <span className="tabular-nums text-muted">%{Math.round(progress)}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#9b6bff,#ff3d9a_60%,#ff8a3d)] shadow-[0_0_12px_rgb(255_61_154/0.6)] transition-[width] duration-1000 ease-[var(--ease-soft)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        {p.released !== undefined && p.released > 0n && (
          <p className="mt-2 text-xs text-good">{fmtAmount(p.released)} {UNIT} kurucuya ödendi</p>
        )}
      </div>
    </Link>
  );
}
