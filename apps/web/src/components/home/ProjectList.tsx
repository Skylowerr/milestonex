"use client";
import { useEffect, useRef, useState } from "react";
import { FolderOpen, LoaderCircle, PlugZap } from "lucide-react";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useDirectory } from "@/lib/useDirectory";
import { ProjectCard } from "../ProjectCard";
import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";

const PAGE = 6;

export function ProjectList() {
  const { items, loading, configured } = useDirectory();
  // Infinite scroll: render PAGE cards at a time, load more when the sentinel nears the viewport.
  const [visible, setVisible] = useState(PAGE);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = visible < items.length;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible((v) => v + PAGE), {
      rootMargin: "400px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visible]);

  const sum = (k: "funded" | "released") => items.reduce((a, p) => a + (p[k] ?? 0n), 0n);
  const locked = items.reduce((a, p) => a + ((p.funded ?? 0n) - (p.released ?? 0n) - (p.refunded ?? 0n)), 0n);
  const active = items.filter((p) => p.state !== undefined && p.state <= 2).length;

  return (
    <section id="projeler" className="scroll-mt-20 py-24 md:py-32">
      <SectionHead
        eyebrow="Projeler"
        lines={["Zincirdeki", <span key="2" className="text-sunset">kampanyalar</span>]}
        aside={<p className="text-sm text-muted">Veriler doğrudan zincirden okunur.</p>}
      />

      {!configured ? (
        <Empty
          icon={<PlugZap className="size-6" strokeWidth={1.6} />}
          title="Kontrat adresi tanımlı değil"
          text="NEXT_PUBLIC_FACTORY değerini deploy çıktısından .env.local dosyasına ekleyin."
        />
      ) : !loading && items.length === 0 ? (
        <Empty
          icon={<FolderOpen className="size-6" strokeWidth={1.6} />}
          title="Henüz proje yok"
          text="Factory üzerinden oluşturulan projeler burada görünecek."
        />
      ) : (
        <>
          <div className="mt-14 grid grid-cols-2 gap-4 md:mt-16 md:grid-cols-4 md:gap-5">
            <Metric label="Proje" value={String(items.length)} delay={0} />
            <Metric label="Devam eden" value={String(active)} delay={60} />
            <Metric label={`Toplanan (${UNIT})`} value={fmtAmount(sum("funded"))} delay={120} />
            <Metric label={`Escrow'da kilitli (${UNIT})`} value={fmtAmount(locked)} delay={180} />
          </div>
          <ul className="mt-4 grid gap-4 md:mt-5 md:grid-cols-6 md:gap-5">
            {items.slice(0, visible).map((p, i) => {
              // Bento rhythm: first card wide, then a 3-up row, repeat.
              const span = i % 4 === 0 ? "md:col-span-6 lg:col-span-4" : i % 4 === 1 ? "md:col-span-6 lg:col-span-2" : "md:col-span-3";
              return (
                <Reveal as="li" key={p.address} delay={(i % 3) * 80} className={span}>
                  <ProjectCard p={p} featured={i % 4 === 0} />
                </Reveal>
              );
            })}
          </ul>
          {hasMore && (
            <div ref={sentinel} className="flex justify-center py-10 text-muted">
              <LoaderCircle className="size-5 animate-spin" strokeWidth={1.75} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Metric({ label, value, delay }: { label: string; value: string; delay: number }) {
  return (
    <Reveal delay={delay}>
      <div className="rounded-[var(--radius-card)] border border-line bg-white/[0.03] p-5 md:p-6">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-3 font-display text-3xl font-semibold tabular-nums tracking-[-0.03em]">{value}</p>
      </div>
    </Reveal>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <Reveal className="mt-10">
      <div className="bento flex flex-col items-center px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-sunken text-muted">{icon}</span>
        <p className="mt-4 font-medium">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      </div>
    </Reveal>
  );
}
