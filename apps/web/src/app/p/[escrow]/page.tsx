"use client";
import Link from "next/link";
import { use } from "react";
import { isAddress, type Address } from "viem";
import { ArrowLeft, ArrowUpRight, Users } from "lucide-react";
import { addrUrl } from "@/lib/chain";
import { fmtAmount, MODE_TR, pct, STATE_TR, UNIT } from "@/lib/labels";
import { useProject } from "@/components/project/useProject";
import { Milestones } from "@/components/project/Milestones";
import { ActionPanel } from "@/components/project/ActionPanel";
import { RightsPanel } from "@/components/project/RightsPanel";
import { RiskBox } from "@/components/project/RiskBox";
import { Reveal } from "@/components/Reveal";
import { Badge } from "@/components/ui";

export default function ProjectPage({ params }: { params: Promise<{ escrow: string }> }) {
  const raw = use(params).escrow;
  if (!isAddress(raw)) {
    return <p className="py-24 text-center text-muted">Geçersiz proje adresi.</p>;
  }
  return <Project escrow={raw} />;
}

function Project({ escrow }: { escrow: Address }) {
  const data = useProject(escrow);
  const { p } = data;

  if (data.notFound) {
    return <p className="py-24 text-center text-muted">Bu adreste bir MilestoneX projesi bulunamadı (Monad Testnet).</p>;
  }

  const st = p.state !== undefined ? STATE_TR[p.state] : undefined;
  const inEscrow =
    p.funded !== undefined && p.released !== undefined ? p.funded - p.released - (p.refunded ?? 0n) : undefined;
  const progress = pct(p.funded, p.target);

  return (
    <div className="pb-10 pt-10 md:pt-14">
      <Link
        href="/#projeler"
        className="hit group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.75} />
        Projeler
      </Link>

      <header className="mt-6 animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          {st && <Badge tone={st.tone}>{st.label}</Badge>}
          {p.mode !== undefined && <Badge>{MODE_TR[p.mode]} modu</Badge>}
          <Badge>
            <Users className="size-3.5" strokeWidth={2} /> {p.backers?.toString() ?? "…"} destekçi
          </Badge>
        </div>
        <h1 className="mt-5 font-poster text-[clamp(48px,7vw,96px)] uppercase leading-[0.92] tracking-[0.005em] [text-shadow:4px_5px_0_#14071f]">
          {p.name ?? <span className="text-faint">Yükleniyor…</span>}
        </h1>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <ExtLink href={addrUrl(escrow)}>Escrow kontratı</ExtLink>
          {p.rights && <ExtLink href={addrUrl(p.rights)}>Hak kontratı</ExtLink>}
          {p.founder && <ExtLink href={addrUrl(p.founder)}>Kurucu {p.founder.slice(0, 6)}…{p.founder.slice(-4)}</ExtLink>}
        </div>
      </header>

      {/* Stats bento */}
      <div className="mt-10 grid gap-4 md:grid-cols-4 md:gap-5">
        <Reveal className="md:col-span-2">
          <div className="bento h-full p-6 md:p-8">
            <p className="text-[13px] text-muted">Toplanan</p>
            <p className="mt-3 font-display text-5xl font-semibold tabular-nums tracking-[-0.04em]">
              {fmtAmount(p.funded)}
              <span className="text-xl text-muted"> / {fmtAmount(p.target)} {UNIT}</span>
            </p>
            <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#9b6bff,#ff3d9a_60%,#ff8a3d)] shadow-[0_0_14px_rgb(255_61_154/0.6)] transition-[width] duration-1000 ease-[var(--ease-soft)]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs tabular-nums text-muted">%{progress.toFixed(0)} fonlandı</p>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <Stat label="Kurucuya ödenen" value={fmtAmount(p.released)} tone="good" />
        </Reveal>
        <Reveal delay={160}>
          <Stat label="Escrow'da kilitli" value={fmtAmount(inEscrow)} />
        </Reveal>
      </div>

      <div className="mt-4 grid items-start gap-4 md:mt-5 md:gap-5 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Milestones data={data} />
        </Reveal>
        <div className="space-y-4 md:space-y-5 lg:sticky lg:top-20">
          <Reveal delay={80}>
            <ActionPanel data={data} />
          </Reveal>
          <Reveal delay={140}>
            <RightsPanel data={data} />
          </Reveal>
          <Reveal delay={200}>
            <RiskBox mode={p.mode} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" }) {
  return (
    <div className="bento flex h-full flex-col justify-between p-6 md:p-8">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-8 font-display text-4xl font-semibold tabular-nums tracking-[-0.04em]">
        <span className={tone === "good" ? "text-money" : ""}>{value}</span>
        {" "}<span className="text-base text-muted">{UNIT}</span>
      </p>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 transition-colors hover:text-accent">
      {children}
      <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" strokeWidth={2} />
    </a>
  );
}
