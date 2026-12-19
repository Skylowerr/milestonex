import { BadgeCheck, CircleDollarSign, FileUp, Vote } from "lucide-react";
import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";

const STEPS = [
  { icon: CircleDollarSign, title: "Fonla", text: "Destekçiler hedefe ulaşana kadar projeye katkı yapar. Hedef dolunca ağırlıklar donar." },
  { icon: FileUp, title: "Kanıt gönder", text: "Kurucu kademeyi bitirir, kanıt bağlantısını ve hash'ini zincire yazar." },
  { icon: Vote, title: "Oyla", text: "Destekçiler katkılarıyla orantılı oy verir. Oylama penceresi süreyle sınırlı." },
  { icon: BadgeCheck, title: "Öde ya da iade et", text: "Onay: ödeme + haklar tek işlemde. Ret: kalan para destekçilere iade edilebilir." },
];

export function HowItWorks() {
  return (
    <section id="nasil" className="scroll-mt-20 py-24 md:py-32">
      <SectionHead eyebrow="Nasıl çalışır" lines={["Dört adım.", <span key="2" className="text-sunset">Hepsi zincirde.</span>]} />
      <ol className="mt-14 grid gap-4 md:mt-16 md:grid-cols-4 md:gap-5">
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 90}>
            <div className="bento bento-hover group h-full p-7">
              <div className="flex items-center justify-between">
                <s.icon className="size-7 text-gold transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110" strokeWidth={1.6} />
                <span className="font-poster text-4xl leading-none text-white/10 transition-colors duration-300 group-hover:text-accent/40">0{i + 1}</span>
              </div>
              <h3 className="mt-10 font-display text-xl font-semibold tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 text-sm leading-[1.6] text-muted">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
