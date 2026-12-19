import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Code2, GitCommitHorizontal, Sparkles } from "lucide-react";
import { demoDate, demoProjects, demoSnapshotDate, demoStars, findDemoProject } from "@/lib/demoCatalog";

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
    <article className="py-10 md:py-16">
      <Link href="/projeler" className="text-sm font-semibold text-muted hover:underline">← Tüm projeler</Link>
      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold tracking-wide text-accent-strong">DEMO</span>
          <p className="text-sm font-semibold text-muted">{project.category} · {project.license}</p>
        </div>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink md:text-5xl">{project.title}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">{project.summary}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`https://github.com/${project.repo}`} target="_blank" rel="noreferrer" className="neu-soft inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"><Code2 className="size-4" /> {project.repo} <ArrowUpRight className="size-4" /></a>
          <a href={project.commitUrl} target="_blank" rel="noreferrer" className="neu-soft inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"><GitCommitHorizontal className="size-4" /> Commit {project.commitSha.slice(0, 7)} <ArrowUpRight className="size-4" /></a>
        </div>
        <p className="mt-4 rounded-xl border border-line p-4 text-sm leading-relaxed text-muted">
          <strong className="text-ink">Bağımsız, salt okunur demo.</strong> Bu mevcut açık kaynak proje MilestoneX ile ilişkili değildir.
          Bu sayfa bağış, yatırım, proje hakkı veya gerçek fonlama talebi oluşturmaz.
        </p>
      </header>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="neu p-5"><p className="text-sm text-muted">GitHub yıldızı</p><p className="mt-2 font-display text-2xl font-bold">{demoStars(project.stars)}</p></div>
        <div className="neu p-5"><p className="text-sm text-muted">İncelenen commit</p><p className="mt-2 font-display text-xl font-bold">{demoDate(project.commitDate)}</p></div>
        <div className="neu p-5"><p className="text-sm text-muted">Veri tarihi</p><p className="mt-2 font-display text-xl font-bold">{demoDate(demoSnapshotDate)}</p></div>
      </div>
      <section id="ai-inceleme" aria-labelledby="demo-ai-heading" className="neu mt-6 scroll-mt-28 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="demo-ai-heading" className="flex items-center gap-2 font-display text-2xl font-bold"><Sparkles className="size-6 text-accent-strong" /> AI incelemesi</h2>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">Örnek yorum · Zincir dışı</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">Bu sabit AI örnek yorumu, seçilen gerçek GitHub commit diff’i üzerinden hazırlanmıştır; MilestoneX Gemini servisinin canlı, yayımlanmış veya zincire bağlı raporu değildir.</p>
        <h3 className="mt-6 font-display text-xl font-bold">{project.changeTitle}</h3>
        <p className="mt-2 leading-relaxed text-ink-2">{project.review.observed}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <h3 className="font-semibold text-good">Olumlu gözlem</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{project.review.positive}</p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <h3 className="font-semibold text-warn">Belirsizlik / doğrulanmadı</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{project.review.unknown}</p>
          </div>
        </div>
        <h3 className="mt-6 font-semibold">GitHub kanıtları</h3>
        <ul className="mt-2 space-y-2">
          {project.review.files.map((file) => (
            <li key={file}><a href={project.commitUrl} target="_blank" rel="noreferrer" className="break-all text-sm font-medium text-accent-strong underline underline-offset-4">{file} ↗</a></li>
          ))}
        </ul>
        <p className="mt-5 text-xs leading-relaxed text-muted">Yalnızca seçilen değişiklikler incelenmiştir; proje bütünü, test başarısı, güvenlik veya yatırım uygunluğu doğrulanmamıştır.</p>
      </section>
      <section className="neu mt-6 p-6">
        <h2 className="font-display text-xl font-bold">Canlı inceleme nasıl çalışır?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Gerçek MilestoneX testnet kampanyasında kurucu milestone kanıtını zincire gönderir. Operatör Gemini raporunu yayımlar; yatırımcı raporu kanıtlarla birlikte değerlendirip kendi payı için karar verir. AI ödeme yapmaz.</p>
        <Link href="/projeler#projeler" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-strong">Zincirdeki kampanyalara git <ArrowUpRight className="size-4" /></Link>
      </section>
    </article>
  );
}
