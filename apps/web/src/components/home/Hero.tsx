import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { Mascot } from "../Mascot";
import { Badge } from "../ui";
import { HeroStats } from "./HeroStats";
import { Scene } from "./Scene";

export function Hero() {
  return (
    <section className="relative left-1/2 isolate -mt-16 w-screen -translate-x-1/2 overflow-hidden">
      <Scene />
      <div className="relative mx-auto flex min-h-[min(100svh,980px)] max-w-6xl flex-col px-5 pb-20 pt-36 md:pt-44">
        {/* Mascot sits BEHIND the wordmark */}
        <div className="pointer-events-none absolute bottom-0 right-[-10%] z-0 w-[min(70vw,560px)] animate-fade-up md:right-[-2%]" style={{ animationDelay: "380ms" }}>
          <div className="animate-float">
            <Mascot className="h-auto w-full drop-shadow-[0_30px_40px_rgb(0_0_0/0.45)]" />
          </div>
          <SpeechBubble />
        </div>

        <div className="relative z-10 max-w-3xl">
          <div className="animate-fade-up" style={{ animationDelay: "0ms" }}>
            <Badge tone="accent" className="border border-accent-line backdrop-blur">
              <Sparkles className="size-3.5" strokeWidth={2} /> Monad testnet üzerinde
            </Badge>
          </div>
          <h1 lang="en" className="relative mt-6 font-poster text-[clamp(68px,11.5vw,168px)] uppercase leading-[0.86] tracking-[0.01em]">
            {/* poster extrusion layer */}
            <span aria-hidden className="absolute left-[5px] top-[7px] animate-fade-up text-[#14071f]" style={{ animationDelay: "80ms" }}>
              MilestoneX
            </span>
            <span className="relative block animate-fade-up" style={{ animationDelay: "80ms" }}>
              <span className="text-sunset">MilestoneX</span>
            </span>
          </h1>
          <p
            className="mt-3 animate-fade-up font-script text-[clamp(30px,4vw,48px)] leading-tight text-ink [text-shadow:0_0_24px_rgb(255_61_154/0.6)]"
            style={{ animationDelay: "180ms" }}
          >
            Sözlere değil, ilerlemeye fonla.
          </p>
          <p
            className="mt-5 max-w-xl animate-fade-up text-[17px] leading-[1.65] text-ink-2"
            style={{ animationDelay: "260ms" }}
          >
            Para, proje başına ayrı bir kasada kilitli durur. Her kademe onaylandığında ödeme ve proje hakları aynı
            işlemde serbest kalır. Proje durursa harcanmamış kısım destekçiye döner.
          </p>
          <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3" style={{ animationDelay: "340ms" }}>
            <a
              href="#projeler"
              className="group inline-flex h-14 items-center gap-2 rounded-full bg-[linear-gradient(100deg,#ff3d9a,#ff6a5c_55%,#ff8a3d)] px-7 text-base font-semibold text-white shadow-[0_12px_30px_-8px_rgb(255_61_154/0.8),inset_0_1px_0_rgb(255_255_255/0.3)] transition-[transform,filter] duration-150 ease-[var(--ease-snap)] hover:brightness-110 active:scale-[0.97]"
            >
              Projeleri keşfet
              <ArrowRight className="size-5 transition-transform duration-200 ease-[var(--ease-spring)] group-hover:translate-x-1" strokeWidth={2} />
            </a>
            <a
              href="#hizmetler"
              className="group inline-flex h-14 items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-6 text-base font-semibold text-ink backdrop-blur-md transition-[transform,background-color] duration-150 ease-[var(--ease-snap)] hover:bg-white/[0.12] active:scale-[0.97]"
            >
              Nasıl koruyoruz?
              <ArrowDown className="size-5 transition-transform duration-200 ease-[var(--ease-spring)] group-hover:translate-y-0.5" strokeWidth={2} />
            </a>
          </div>
          <div className="mt-10 animate-fade-up" style={{ animationDelay: "440ms" }}>
            <HeroStats />
          </div>
        </div>
      </div>
    </section>
  );
}

function SpeechBubble() {
  return (
    <div className="absolute right-[-4%] top-[44%] hidden max-w-[220px] rotate-3 animate-fade-up rounded-2xl rounded-tl-sm border-2 border-[#14071f] bg-[#fff8e6] px-4 py-3 text-[#14071f] shadow-[6px_6px_0_#14071f] xl:block" style={{ animationDelay: "900ms" }}>
      <p className="hang-quote text-[15px] font-semibold leading-snug">
        “Kademe onaylanmadan tek kuruş çıkmaz, kardeşim.”
      </p>
      <p className="mt-1.5 font-script text-lg leading-none text-[#6b38e0]">Av. Kâzım Kasa</p>
    </div>
  );
}
