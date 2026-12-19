"use client";
import { FolderOpen, PlugZap } from "lucide-react";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useDirectory } from "@/lib/useDirectory";
import { ProjectCard } from "../ProjectCard";
import { Reveal } from "../Reveal";
import { Eyebrow } from "../ui";

export function ProjectList() {
  const { items, loading, configured } = useDirectory();

  const sum = (k: "funded" | "released") => items.reduce((a, p) => a + (p[k] ?? 0n), 0n);
  const locked = items.reduce((a, p) => a + ((p.funded ?? 0n) - (p.released ?? 0n) - (p.refunded ?? 0n)), 0n);
  const active = items.filter((p) => p.state !== undefined && p.state <= 2).length;

  return (
    <section id="projeler" className="scroll-mt-24 py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Projeler</Eyebrow>
          <h2 className="mt-3 font-display text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.035em]">
            Zincirdeki kampanyalar
          </h2>
        </div>
        <p className="text-sm text-muted">Veriler doğrudan Monad testnet&apos;ten okunur.</p>
      </Reveal>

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
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Metric label="Proje" value={String(items.length)} delay={0} />
            <Metric label="Devam eden" value={String(active)} delay={60} />
            <Metric label={`Toplanan (${UNIT})`} value={fmtAmount(sum("funded"))} delay={120} />
            <Metric label={`Escrow'da kilitli (${UNIT})`} value={fmtAmount(locked)} delay={180} />
          </div>
          <ul className="mt-4 grid gap-4 md:grid-cols-6">
            {items.map((p, i) => {
              // Bento rhythm: first card wide, then a 3-up row, repeat.
              const span = i % 4 === 0 ? "md:col-span-6 lg:col-span-4" : i % 4 === 1 ? "md:col-span-6 lg:col-span-2" : "md:col-span-3";
              return (
                <Reveal as="li" key={p.address} delay={(i % 3) * 80} className={span}>
                  <ProjectCard p={p} featured={i % 4 === 0} />
                </Reveal>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function Metric({ label, value, delay }: { label: string; value: string; delay: number }) {
  return (
    <Reveal delay={delay}>
      <div className="rounded-[var(--radius-card)] border border-line bg-sunken/50 p-5">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-2 font-display text-2xl font-medium tabular-nums tracking-[-0.03em]">{value}</p>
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
