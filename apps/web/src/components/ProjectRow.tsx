import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { fmtAmount, pct, STATE_TR, UNIT } from "@/lib/labels";
import { projectTitle, shortWallet } from "@/lib/projectPresentation";
import type { ProjectSummary } from "@/lib/useDirectory";
import { Meter } from "./charts";
import { Badge } from "./ui";

export function ProjectRow({ p, isMine = false, invested = false, open }: { p: ProjectSummary; index: number; isMine?: boolean; invested?: boolean; open: boolean }) {
  const st = p.state === 0 && !open && p.fundingDeadline !== undefined
    ? { label: "Teklif süresi kapandı", tone: "warn" as const }
    : p.state !== undefined ? STATE_TR[p.state] : undefined;
  const progress = pct(p.funded, p.target);
  const step = p.state === 3 ? "Tamamlandı" : p.count !== undefined && p.current !== undefined ? `${Math.min(Number(p.current) + 1, Number(p.count))} / ${p.count} aşama` : "—";
  return (
    <Link href={`/p/${p.address}`} className="neu-soft neu-hover group grid gap-4 p-5 md:grid-cols-[1.5fr_1fr_auto] md:items-center md:p-6">
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Badge tone={st?.tone}>{st?.label ?? "Okunuyor"}</Badge>
          {isMine && <Badge tone="good">Kurucusu sensin</Badge>}
          {invested && <Badge tone="accent">Yatırımın var</Badge>}
        </div>
        <h3 className="mt-2 font-display text-xl font-bold text-ink">{projectTitle(p.name)}</h3>
        <p className="mt-1 text-xs text-muted">Kurucu <span className="font-mono font-semibold text-ink-2">{shortWallet(p.founder)}</span></p>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted"><Users className="size-4" />{p.backers?.toString() ?? "…"} yatırımcı <span>·</span> {step}</p>
      </div>
      <div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted"><span>Toplanan</span><span>Hedef</span></div>
        <div className="mt-1 flex justify-between gap-2 font-display font-bold tabular-nums"><span>{fmtAmount(p.funded)} {UNIT}</span><span className="text-muted">{fmtAmount(p.target)} {UNIT}</span></div>
        <Meter value={progress} className="mt-3" height={6} />
      </div>
      <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-strong">
        {isMine ? "Yönet" : invested ? "Yatırımımı gör" : open ? "Teklif ver" : "İncele"} <ArrowUpRight className="size-4 shrink-0" />
      </span>
    </Link>
  );
}
