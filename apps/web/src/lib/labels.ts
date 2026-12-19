import { formatUnits } from "viem";
import { USD_DECIMALS } from "./contracts";

export type Tone = "neutral" | "accent" | "good" | "bad" | "warn";

/** Turkish labels + badge tones for on-chain enums (order matches contracts). */
export const STATE_TR: { label: string; tone: Tone }[] = [
  { label: "Fonlanıyor", tone: "accent" },
  { label: "Aktif", tone: "neutral" },
  { label: "Oylamada", tone: "warn" },
  { label: "Tamamlandı", tone: "good" },
  { label: "İptal edildi", tone: "bad" },
];

export const MSTATUS_TR: { label: string; tone: Tone }[] = [
  { label: "Bekliyor", tone: "neutral" },
  { label: "Oylamada", tone: "warn" },
  { label: "Ödendi", tone: "good" },
  { label: "Reddedildi", tone: "bad" },
];

export const MODE_TR = ["Çoğunluk", "İyimser"] as const;

export const UNIT = "mUSD";

export function fmtAmount(v?: bigint, decimals = USD_DECIMALS) {
  if (v === undefined) return "…";
  return Number(formatUnits(v, decimals)).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
}

export function pct(part?: bigint, whole?: bigint) {
  if (part === undefined || !whole) return 0;
  return Math.min(100, Number((part * 10000n) / whole) / 100);
}
