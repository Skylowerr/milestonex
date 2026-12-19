import Link from "next/link";
import { ArrowUpRight, BrainCircuit, ChartNoAxesCombined, Code2, Database, GitCommitHorizontal, Layers, Monitor, Server, Sparkles, Star, Terminal, Zap } from "lucide-react";
import { demoDate, demoProjects, demoSnapshotDate, demoStars } from "@/lib/demoCatalog";

const icons = { nextjs: Layers, vscode: Monitor, vite: Zap, rust: Terminal, fastapi: Server, supabase: Database, transformers: BrainCircuit, grafana: ChartNoAxesCombined };

export function DemoCatalog() {
  return (
    <section aria-labelledby="demo-heading" className="pt-10 md:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="demo-heading" className="font-display text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Açık kaynak <span className="text-grad">demo projeleri</span>
          </h2>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted">
            Gerçek GitHub projelerinin yakın tarihli commit’leriyle MilestoneX kanıt incelemesini keşfet.
            Bunlar bağımsız vitrin örnekleridir; proje sahiplerinin onayı, fonlama kampanyası veya yatırımı değildir.
          </p>
        </div>
        <p className="text-xs font-medium text-muted">GitHub verisi · {demoDate(demoSnapshotDate)}</p>
      </div>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {demoProjects.map((project) => {
          const Icon = icons[project.id as keyof typeof icons] ?? Code2;
          return (
          <li key={project.id} className="neu flex min-w-0 flex-col p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent-strong"><Icon className="size-6" aria-hidden="true" /></span>
              <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold tracking-wide text-accent-strong">DEMO</span>
            </div>
            <p className="mt-4 text-xs font-semibold text-muted">{project.category}</p>
            <h3 className="mt-1 font-display text-xl font-bold text-ink">{project.title}</h3>
            <a href={`https://github.com/${project.repo}`} target="_blank" rel="noreferrer" className="mt-1 break-all text-xs text-muted hover:text-accent-strong hover:underline">{project.repo} <ArrowUpRight className="inline size-3" aria-hidden="true" /></a>
            <p className="mt-3 grow text-sm leading-relaxed text-muted">{project.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1"><Star className="size-3.5" aria-hidden="true" /> {demoStars(project.stars)} yıldız</span>
              <span>{project.license}</span>
            </div>
            <a href={project.commitUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted hover:text-accent-strong">
              <GitCommitHorizontal className="size-4 shrink-0" aria-hidden="true" /> {demoDate(project.commitDate)} · <span className="font-mono">{project.commitSha.slice(0, 7)}</span>
            </a>
            <div className="mt-4 rounded-xl bg-accent-soft p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-accent-strong"><Sparkles className="size-4 shrink-0" aria-hidden="true" /> AI örnek yorumu</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{project.review.observed}</p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">Canlı Gemini raporu değil · Zincir dışı</p>
            </div>
            <Link href={`/projeler/demo/${project.id}#ai-inceleme`} className="neu-soft mt-4 flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-center text-sm font-semibold text-ink transition hover:text-accent-strong focus-visible:ring-2 focus-visible:ring-current">
              İnceleme ve kanıtlar <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
