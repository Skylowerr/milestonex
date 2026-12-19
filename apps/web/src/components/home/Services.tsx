import { Coins, FileCheck2, Layers, RotateCcw, Vault, Vote, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "../Reveal";
import { Eyebrow } from "../ui";

export function Services() {
  return (
    <section id="hizmetler" className="scroll-mt-24 py-20">
      <Reveal className="max-w-2xl">
        <Eyebrow>Hizmetler</Eyebrow>
        <h2 className="mt-3 font-display text-[clamp(34px,4.4vw,52px)] font-medium leading-[1.05] tracking-[-0.035em]">
          Güven, kodun içinde.
          <br />
          <span className="text-muted">Söze gerek yok.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">
          MilestoneX küçük ekipler ile onları destekleyenler arasındaki anlaşmayı akıllı kontratlara taşır. İşte
          sunduklarımız.
        </p>
      </Reveal>

      <div className="mt-12 grid auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-6">
        <Tile className="md:col-span-4" delay={0} icon={<Vault />} title="Proje başına escrow"
          text="Her projenin kendi kontratı ve kendi kasası var. Para kurucunun cüzdanına değil, kurallara emanet.">
          <VaultArt />
        </Tile>
        <Tile className="md:col-span-2" delay={80} icon={<Vote />} title="Sermaye ağırlıklı oy"
          text="Her kademeyi destekçiler onaylar. Oy ağırlığı katkıyla orantılıdır; eşik toplam fonun %50'si.">
          <VoteArt />
        </Tile>
        <Tile className="md:col-span-2" delay={0} icon={<Layers />} title="Haklar parayla birlikte"
          text="Proje hakları yalnızca para serbest kaldıkça oluşur. Ödeme ve hak tek işlemde, atomik." />
        <Tile className="md:col-span-2" delay={80} icon={<RotateCcw />} title="Harcanmamış kısım geri"
          text="Proje durursa her destekçi kalan paydaki payını kendisi geri çeker. Tek tek, beklemeden." />
        <Tile className="md:col-span-2" delay={160} icon={<FileCheck2 />} title="Kanıtla ilerle"
          text="Kurucu her kademede kanıt bağlantısı ve hash'ini zincire yazar. Herkes aynı belgeye bakar." />
        <Tile className="md:col-span-3" delay={0} icon={<Coins />} title="Küçük katkı, gerçek söz hakkı"
          text="Monad'da ücretler bir sentin altında (Monad dokümanlarına göre). 10 birimlik bir katkı ve bir oy bile anlamlı.">
          <CrowdArt />
        </Tile>
        <Tile className="md:col-span-3" delay={80} icon={<Zap />} title="Monad hızında"
          text="300 ms blok, 600 ms kesinlik (Monad dokümanlarına göre). Oy çoğunluğa ulaştığı an ödeme ve haklar zincirde.">
          <SpeedArt />
        </Tile>
      </div>
    </section>
  );
}

function Tile({
  icon,
  title,
  text,
  children,
  className = "",
  delay = 0,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children?: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="bento bento-hover group flex h-full flex-col justify-between gap-6 overflow-hidden p-7">
        <div>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-transform duration-500 ease-[var(--ease-soft)] group-hover:-translate-y-0.5 group-hover:scale-105 [&>svg]:size-[22px] [&>svg]:stroke-[1.75]">
            {icon}
          </span>
          <h3 className="mt-5 font-display text-[21px] font-medium tracking-[-0.02em]">{title}</h3>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{text}</p>
        </div>
        {children}
      </div>
    </Reveal>
  );
}

function VaultArt() {
  return (
    <div className="flex gap-3">
      {["Proje A", "Proje B", "Proje C"].map((p, i) => (
        <div
          key={p}
          className="flex-1 rounded-2xl border border-line bg-sunken/60 p-3.5 transition-transform duration-700 ease-[var(--ease-soft)] group-hover:-translate-y-1"
          style={{ transitionDelay: `${i * 60}ms` }}
        >
          <p className="text-xs text-muted">{p}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-accent/70" style={{ width: `${[72, 45, 90][i]}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-faint">ayrı escrow</p>
        </div>
      ))}
    </div>
  );
}

function VoteArt() {
  return (
    <div className="space-y-2">
      <div className="flex h-2 overflow-hidden rounded-full bg-sunken">
        <div className="h-full w-[58%] bg-good transition-all duration-700 group-hover:w-[64%]" />
        <div className="h-full w-[14%] bg-bad/70" />
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>Evet</span>
        <span>Hayır</span>
      </div>
    </div>
  );
}

function SpeedArt() {
  return (
    <div className="flex items-end gap-1.5">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="w-full rounded-md bg-accent/15 transition-colors duration-500 group-hover:bg-accent/30"
          style={{ height: `${10 + ((i * 7) % 22)}px`, transitionDelay: `${i * 25}ms` }}
        />
      ))}
    </div>
  );
}

function CrowdArt() {
  const amounts = [10, 25, 10, 50, 15, 10, 40];
  return (
    <div className="flex flex-wrap gap-2">
      {amounts.map((a, i) => (
        <span
          key={i}
          className="rounded-full border border-line bg-sunken/60 px-3 py-1 text-xs tabular-nums text-ink-2 transition-all duration-500 ease-[var(--ease-soft)] group-hover:border-accent-line group-hover:bg-accent-soft group-hover:text-accent-strong"
          style={{ transitionDelay: `${i * 40}ms` }}
        >
          +{a}
        </span>
      ))}
    </div>
  );
}
