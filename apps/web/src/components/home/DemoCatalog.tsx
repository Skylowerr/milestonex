"use client";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { demoMon, demoProjects } from "@/lib/demoCatalog";
import { useDirectory } from "@/lib/useDirectory";
import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";
import { Badge, IconWell } from "../ui";

export function DemoCatalog() {
  const { items } = useDirectory();

  return (
    <section aria-labelledby="demo-heading" className="pb-12 pt-16 md:pt-24">
      <div id="demo-heading">
        <SectionHead
          eyebrow="Örnek Katalog"
          lines={["Hackathon", <span key="2" className="text-grad">demo konseptleri.</span>]}
          lede="Monad Blitz Kayseri için hazırlanmış örnek senaryolar ve gerçek GitHub commit kanıtları. Takım adları esinlenmedir; gerçek bakiyeler yukarıdaki canlı zincir listesindedir."
        />
      </div>

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {demoProjects.map((project, i) => {
          const live = items.find((item) => item.name === project.displayName);
          const minWei = (BigInt(project.fundingTargetWei) * 60n) / 100n;
          return (
            <Reveal as="li" key={project.id} delay={i * 60} className="flex">
              <article className="neu-soft neu-hover group flex w-full flex-col p-6">
                <div className="flex items-center justify-between gap-3">
                  <IconWell className="text-xl" aria-hidden="true">
                    <span aria-hidden="true">{project.icon}</span>
                  </IconWell>
                  <Badge tone="warn">
                    <Sparkles className="size-3" strokeWidth={2} />
                    Demo konsepti
                  </Badge>
                </div>

                <p className="mt-5 text-xs font-semibold text-muted">
                  {project.teamTheme} · {project.category}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold tracking-[-0.025em] text-ink">
                  {project.title}
                </h3>
                <p className="mt-2 grow text-sm leading-relaxed text-muted">{project.summary}</p>

                <div className="well mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
                  <span className="tabular-nums text-ink">
                    <strong>{demoMon(project.fundingTargetWei)}</strong>{" "}
                    <span className="text-muted">hedef</span>
                  </span>
                  <span className="tabular-nums text-accent-strong">
                    <strong>{demoMon(minWei.toString())}</strong>{" "}
                    <span className="text-muted">min. %60</span>
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  <Link
                    href={`/projeler/demo/${project.id}`}
                    className="hit group/cta flex h-11 items-center justify-center gap-1.5 rounded-full bg-raised text-[13px] font-semibold text-ink shadow-[var(--shadow-soft)] transition-[transform,color,background-color,box-shadow] duration-150 ease-[var(--ease-snap)] hover:bg-accent-soft hover:text-accent-strong active:scale-[0.97]"
                  >
                    Detay ve GitHub kanıtları
                    <ArrowUpRight
                      className="size-4 transition-transform duration-200 ease-[var(--ease-spring)] group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5"
                      strokeWidth={2}
                    />
                  </Link>

                  {live && (
                    <Link
                      href={`/p/${live.address}`}
                      className="hit flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold text-accent-strong transition-colors hover:bg-accent-soft hover:text-accent"
                    >
                      Canlı kasayı aç
                      <ArrowUpRight className="size-3.5" strokeWidth={2} />
                    </Link>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
