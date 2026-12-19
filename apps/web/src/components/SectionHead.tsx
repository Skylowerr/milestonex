import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./ui";

/**
 * Section header: neon script eyebrow + condensed poster title whose lines are
 * revealed through a mask, one after another (stagger), then the lede.
 */
export function SectionHead({
  eyebrow,
  lines,
  lede,
  aside,
}: {
  eyebrow: string;
  lines: ReactNode[];
  lede?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
      <div className="max-w-3xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-4 font-poster text-[clamp(44px,6.2vw,84px)] uppercase leading-[0.92] tracking-[0.005em]">
          {lines.map((l, i) => (
            <span key={i} className="-mt-[0.14em] block overflow-hidden pb-[0.04em] pt-[0.14em]">
              <span className="mask-reveal block" style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}>
                {l}
              </span>
            </span>
          ))}
        </h2>
        {lede && <p className="mt-6 max-w-2xl text-[17px] leading-[1.65] text-ink-2">{lede}</p>}
      </div>
      {aside}
    </Reveal>
  );
}
