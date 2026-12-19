import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";
import { demoMon, demoProjects, findDemoProject } from "@/lib/demoCatalog";
import { Badge, IconWell } from "@/components/ui";
import { Reveal } from "@/components/Reveal";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return demoProjects.map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findDemoProject((await params).slug);
  return { title: project ? `${project.title} (Demo) · MilestoneX` : "Demo · MilestoneX" };
}

export default async function DemoProjectPage({ params }: Props) {
  const project = findDemoProject((await params).slug);
  if (!project) notFound();

  return (
    <article className="pb-16 pt-10 md:pt-12">
      <Link
        href="/projeler"
        className="hit group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft
          className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5"
          strokeWidth={1.75}
        />
        Tüm projeler
      </Link>

      <header className="mt-6 animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warn">
            <Sparkles className="size-3" strokeWidth={2} />
            Demo konsepti · Yatırım yapılamaz
          </Badge>
          <Badge tone="neutral">
            {project.category} · {project.teamTheme}
          </Badge>
        </div>

        <h1 className="mt-5 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[1.03] tracking-[-0.04em] text-ink">
          <span className="block overflow-hidden pb-[0.06em]">
            <span className="mask-reveal is-visible block">
              <span aria-hidden="true" className="mr-3">{project.icon}</span>
              {project.title}
            </span>
          </span>
        </h1>

        <p className="mt-4 max-w-3xl text-[17px] leading-[1.7] text-muted">{project.summary}</p>

        <div className="well mt-5 max-w-3xl rounded-2xl p-4 text-sm leading-relaxed text-muted">
          <strong className="font-semibold text-ink-2">Demo bildirimi:</strong> {project.affiliation}{" "}
          {project.implementation}
        </div>
      </header>

      <Reveal className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="neu-soft p-6">
          <p className="text-[13px] font-medium text-muted">Örnek hedef</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums tracking-[-0.03em] text-ink">
            {demoMon(project.fundingTargetWei)}
          </p>
        </div>
        <div className="neu-soft p-6">
          <p className="text-[13px] font-medium text-muted">Aşama sayısı</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums tracking-[-0.03em] text-ink">
            {project.milestones.length}
          </p>
        </div>
        <div className="neu-soft p-6">
          <p className="text-[13px] font-medium text-muted">Hedef ağ</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-ink">Monad testnet</p>
          <p className="mt-1 text-xs tabular-nums text-muted">Chain ID: {project.chainId}</p>
        </div>
      </Reveal>

      <Reveal className="neu mt-8 grid gap-6 p-6 md:grid-cols-3 md:p-8">
        <div>
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">Neden Monad?</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{project.monadFit}</p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">Demo akışı</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{project.demoFlow}</p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">Hedef kullanıcı</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{project.audience}</p>
        </div>
      </Reveal>

      <section className="mt-12" aria-labelledby="milestones-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="milestones-heading" className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">
            Aşamalar ve teslim kanıtları
          </h2>
          <span className="text-sm text-muted">{project.milestones.length} aşama</span>
        </div>
        <p className="mt-2 text-sm text-muted">
          Hedefler örnektir. Commit bağlantıları gerçek kaynak kodunu gösterir; zincir üstü onay veya AI kararı değildir.
        </p>

        <ol className="mt-6 grid gap-4">
          {project.milestones.map((milestone, idx) => (
            <Reveal as="li" key={milestone.index} delay={idx * 60}>
              <article className="neu-soft p-6 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <IconWell className="size-10 rounded-xl font-display text-sm font-bold text-accent">
                      {milestone.index + 1}
                    </IconWell>
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                      {milestone.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">Hedef {demoMon(milestone.targetWei)}</Badge>
                    <Badge tone="accent">Min. eşik {demoMon(milestone.minimumWei)}</Badge>
                  </div>
                </div>

                <ul className="mt-5 space-y-2 text-sm leading-relaxed text-ink-2">
                  {milestone.criteria.map((criterion) => (
                    <li key={criterion} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2} />
                      <span>{criterion}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 border-t border-line pt-4">
                  <a
                    className="hit group inline-flex h-10 items-center gap-1.5 rounded-full bg-raised px-4 text-[13px] font-semibold text-accent-strong shadow-[var(--shadow-soft)] transition-[transform,color,background-color] duration-150 ease-[var(--ease-snap)] hover:bg-accent-soft hover:text-accent active:scale-[0.97]"
                    href={milestone.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub commit kanıtını aç
                    <ArrowUpRight
                      className="size-4 transition-transform duration-200 ease-[var(--ease-spring)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      strokeWidth={2}
                    />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </ol>
      </section>
    </article>
  );
}
