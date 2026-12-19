import { ArrowDown, ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import { Badge } from "../ui";

export function Hero() {
  return (
    <section className="relative pb-24 pt-16 md:pt-24">
      <div className="dot-grid pointer-events-none absolute inset-x-[-20vw] top-0 -z-10 h-[520px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />

      <div className="mx-auto max-w-4xl text-center">
        <div className="animate-fade-up" style={{ animationDelay: "0ms" }}>
          <Badge tone="accent">
            <Sparkles className="size-3.5" strokeWidth={2} /> Monad testnet üzerinde canlı
          </Badge>
        </div>
        <h1
          className="mt-7 animate-fade-up font-display text-[clamp(64px,12vw,148px)] font-medium leading-[0.9] tracking-[-0.055em] text-ink"
          style={{ animationDelay: "80ms" }}
        >
          Milestone<span className="text-accent">X</span>
        </h1>
        <p
          className="mt-7 animate-fade-up font-display text-[clamp(22px,2.6vw,32px)] font-normal tracking-[-0.02em] text-ink"
          style={{ animationDelay: "180ms" }}
        >
          Sözlere değil, ilerlemeye fonla.
        </p>
        <p
          className="mx-auto mt-4 max-w-2xl animate-fade-up text-[17px] leading-relaxed text-muted"
          style={{ animationDelay: "260ms" }}
        >
          Destekçilerin parası proje başına ayrı bir escrow&apos;da kilitli kalır. Her kademe onaylandığında ödeme ve
          proje hakları aynı işlemde serbest kalır. Proje durursa harcanmamış kısım destekçilere geri döner.
        </p>
        <div
          className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "340ms" }}
        >
          <a
            href="#projeler"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-white transition-all duration-300 hover:bg-[#2a2a33] active:scale-[0.98]"
          >
            Projeleri keşfet
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2} />
          </a>
          <a
            href="#hizmetler"
            className="group inline-flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-6 text-[15px] font-medium text-ink transition-all duration-300 hover:border-line-strong"
          >
            Nasıl koruyoruz?
            <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" strokeWidth={2} />
          </a>
        </div>
      </div>

      <HeroPreview />
    </section>
  );
}

/** Illustrative (not live) preview card — labeled "Örnek" per the no-fake-data rule. */
function HeroPreview() {
  const steps = [
    { label: "Kademe 1 · Prototip", pct: 30, state: "done" as const },
    { label: "Kademe 2 · Beta", pct: 40, state: "review" as const },
    { label: "Kademe 3 · Lansman", pct: 30, state: "todo" as const },
  ];
  return (
    <div className="mx-auto mt-16 max-w-3xl animate-fade-up" style={{ animationDelay: "480ms" }}>
      <div className="bento relative overflow-hidden p-6 md:p-8">
        <div className="absolute right-5 top-5">
          <Badge>Örnek görünüm</Badge>
        </div>
        <p className="text-[13px] text-muted">Kampüs Robotik Kulübü</p>
        <p className="mt-1 font-display text-3xl font-medium tracking-[-0.03em]">
          100 / 100 <span className="text-lg text-muted">fonlandı</span>
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.label} className="rounded-2xl bg-sunken/70 p-4 text-left">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-ink-2">{s.label}</span>
                {s.state === "done" ? (
                  <span className="flex size-6 items-center justify-center rounded-full bg-good-soft text-good">
                    <Check className="size-3.5" strokeWidth={2.5} />
                  </span>
                ) : s.state === "review" ? (
                  <span className="relative flex size-6 items-center justify-center rounded-full bg-accent-soft">
                    <span className="absolute inset-1 animate-ping rounded-full bg-accent/25" />
                    <span className="size-2 rounded-full bg-accent" />
                  </span>
                ) : (
                  <span className="flex size-6 items-center justify-center rounded-full bg-surface text-faint">
                    <Lock className="size-3" strokeWidth={2.25} />
                  </span>
                )}
              </div>
              <p className="mt-3 font-display text-xl font-medium tracking-[-0.02em]">%{s.pct}</p>
              <p className="text-xs text-muted">
                {s.state === "done" ? "Ödendi · haklar verildi" : s.state === "review" ? "Oylamada" : "Escrow'da kilitli"}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-xs text-muted">
            <span>Evet %62</span>
            <span>Eşik %50</span>
          </div>
          <div className="relative mt-1.5 h-2 overflow-hidden rounded-full bg-sunken">
            <div className="h-full w-[62%] rounded-full bg-accent" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-ink/40" />
          </div>
        </div>
      </div>
    </div>
  );
}
