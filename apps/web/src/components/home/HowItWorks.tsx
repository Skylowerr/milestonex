import { BadgeCheck, CircleDollarSign, FileUp, Vote } from "lucide-react";
import { Reveal } from "../Reveal";
import { Eyebrow } from "../ui";

const STEPS = [
  { icon: CircleDollarSign, title: "Fonla", text: "Destekçiler hedefe ulaşana kadar projeye katkı yapar. Hedef dolunca ağırlıklar donar." },
  { icon: FileUp, title: "Kanıt gönder", text: "Kurucu kademeyi bitirir, kanıt bağlantısını ve hash'ini zincire yazar." },
  { icon: Vote, title: "Oyla", text: "Destekçiler katkılarıyla orantılı oy verir. Oylama penceresi süreyle sınırlı." },
  { icon: BadgeCheck, title: "Öde ya da iade et", text: "Onay: ödeme + haklar tek işlemde. Ret: kalan para destekçilere iade edilebilir." },
];

export function HowItWorks() {
  return (
    <section id="nasil" className="scroll-mt-24 py-20">
      <Reveal className="max-w-2xl">
        <Eyebrow>Nasıl çalışır</Eyebrow>
        <h2 className="mt-3 font-display text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.035em]">
          Dört adım. Hepsi zincir üstünde.
        </h2>
      </Reveal>
      <ol className="mt-12 grid gap-4 md:grid-cols-4">
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 90}>
            <div className="bento bento-hover group h-full p-6">
              <div className="flex items-center justify-between">
                <s.icon className="size-6 text-ink transition-colors duration-500 group-hover:text-accent" strokeWidth={1.6} />
                <span className="font-display text-sm tabular-nums text-faint">0{i + 1}</span>
              </div>
              <h3 className="mt-8 font-display text-lg font-medium tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
