"use client";
import { Coins, FolderKanban, Users } from "lucide-react";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useDirectory } from "@/lib/useDirectory";

/** Above-the-fold live numbers, read from chain. */
export function HeroStats() {
  const { items, configured } = useDirectory();
  if (!configured) return null;
  const locked = items.reduce((a, p) => a + ((p.funded ?? 0n) - (p.released ?? 0n) - (p.refunded ?? 0n)), 0n);
  const backers = items.reduce((a, p) => a + (p.backers ?? 0n), 0n);
  const stats = [
    { icon: FolderKanban, label: "proje", value: String(items.length) },
    { icon: Coins, label: `${UNIT} kasada`, value: fmtAmount(locked) },
    { icon: Users, label: "destekçi kaydı", value: backers.toString() },
  ];
  return (
    <ul className="flex flex-wrap gap-3">
      {stats.map((s) => (
        <li
          key={s.label}
          className="flex items-center gap-2.5 rounded-full border border-white/10 bg-black/25 py-2 pl-2 pr-4 backdrop-blur-md"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-white/10">
            <s.icon className="size-4 text-gold" strokeWidth={1.75} />
          </span>
          <span className="font-display text-lg font-semibold tabular-nums">{s.value}</span>
          <span className="text-[13px] text-ink-2">{s.label}</span>
        </li>
      ))}
      <li className="flex items-center gap-2 px-1 text-xs text-muted">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-good/60" />
          <span className="relative size-2 rounded-full bg-good" />
        </span>
        zincirden canlı
      </li>
    </ul>
  );
}
