"use client";
import { ArrowRight, ExternalLink, Info } from "lucide-react";
import { formatEther, type Hash } from "viem";
import { txUrl } from "@/lib/chain";
import { Sheet } from "../Sheet";
import { Button } from "../ui";
import { StatusIcon } from "./ActivityList";

export type Stage = "review" | "signing" | "pending" | "success" | "failed";

const fmt = (v: bigint) => {
  const n = Number(formatEther(v));
  return n === 0 ? "0" : n < 0.000001 ? "<0,000001" : n.toLocaleString("tr-TR", { maximumFractionDigits: 6 });
};

/**
 * Review-then-sign bottom sheet. Shows who signs, where it goes, the MON value, the
 * estimated network fee and what happens next; then tracks signing → pending → result.
 */
export function SignSheet({
  open,
  onClose,
  title,
  from,
  to,
  value = 0n,
  fee,
  feeError,
  next,
  stage,
  error,
  hash,
  onConfirm,
  confirmLabel = "Cüzdanda imzala",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  from?: string;
  to: string;
  value?: bigint;
  /** undefined = estimating, null = could not estimate */
  fee?: bigint | null;
  feeError?: string;
  next: string;
  stage: Stage;
  error?: string;
  hash?: Hash;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  const busy = stage === "signing" || stage === "pending";
  const steps: { key: Stage[]; label: string }[] = [
    { key: ["signing"], label: stage === "failed" && !hash ? "İmzalanmadı" : "Cüzdanda imzala" },
    { key: ["pending"], label: "Zincire gönderildi" },
    { key: ["success", "failed"], label: stage === "failed" && hash ? "Başarısız" : "Onaylandı" },
  ];
  // A failure before a hash means the wallet refused to sign: mark the first step, not the last.
  const reached = stage === "review" ? -1 : stage === "signing" ? 0 : stage === "pending" ? 1 : stage === "failed" && !hash ? 0 : 2;

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} title={title}>
      {/* the amount you sign, big and first */}
      <div className="well rounded-[20px] px-5 py-5">
        <p className="text-[12px] font-medium text-muted">{value > 0n ? "Cüzdanından çıkacak tutar" : "Bu işlem MON göndermez"}</p>
        <p className="mt-1 font-display text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">
          {fmt(value)} <span className="text-base font-semibold text-muted">MON</span>
        </p>
      </div>

      <dl className="mt-4 space-y-2.5 text-[14px]">
        <Row label="İmzalayan cüzdan" value={from ? `${from.slice(0, 8)}…${from.slice(-6)}` : "—"} mono />
        <Row label="Gönderildiği yer" value={to.startsWith("0x") ? `${to.slice(0, 8)}…${to.slice(-6)}` : to} mono={to.startsWith("0x")} />
        <Row
          label="Tahmini ağ ücreti"
          value={fee === undefined ? "Hesaplanıyor…" : fee === null ? "Hesaplanamadı" : `${fmt(fee)} MON`}
        />
        {fee ? <Row label="En fazla toplam" value={`${fmt(value + fee)} MON`} strong /> : null}
      </dl>
      <p className="mt-3 flex gap-2 text-[12px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} />
        Monad gas limitini ücretlendirir; limit tahminin %15 fazlasıyla sabitlenir. Son tutarı MetaMask&apos;te kontrol et.
      </p>
      {feeError && stage === "review" && (
        <p role="alert" className="mt-3 rounded-[14px] bg-bad-soft px-4 py-3 text-[13px] text-bad">
          Bu işlem şu an geri çevrilir: {feeError}
        </p>
      )}

      {stage !== "review" && (
        <ol className="mt-5 grid grid-cols-3 gap-2">
          {steps.map((s, i) => {
            const st: Stage =
              i < reached ? "success" : i === reached ? (stage === "failed" ? "failed" : stage === "success" ? "success" : stage) : "review";
            return (
              <li key={s.label} className={`flex flex-col items-center gap-2 rounded-[14px] px-2 py-3 text-center transition-colors ${i <= reached ? "bg-raised shadow-[var(--shadow-soft)]" : "well"}`}>
                {st === "review" ? <span className="size-5 rounded-full border-2 border-line-strong" /> : <StatusIcon status={st === "signing" ? "signing" : st === "pending" ? "pending" : st === "failed" ? "failed" : "success"} />}
                <span className={`text-[12px] font-semibold ${i <= reached ? "text-ink" : "text-faint"}`}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {stage === "success" && (
        <div className="mt-4 flex gap-3 rounded-[16px] bg-good-soft px-4 py-3.5 text-[13px] leading-relaxed text-ink-2">
          <ArrowRight className="mt-0.5 size-4 shrink-0 text-good" strokeWidth={2.25} />
          <p><b className="font-semibold text-ink">Sırada:</b> {next}</p>
        </div>
      )}
      {stage === "failed" && error && (
        <p role="alert" className="mt-4 rounded-[14px] bg-bad-soft px-4 py-3 text-[13px] text-bad">{error}</p>
      )}
      {hash && (
        <a href={txUrl(hash)} target="_blank" rel="noreferrer" className="hit mt-3 inline-flex items-center gap-1 font-mono text-[12px] text-accent-strong">
          {hash.slice(0, 12)}…{hash.slice(-8)} <ExternalLink className="size-3.5" strokeWidth={2} />
        </a>
      )}

      <div className="mt-6 flex gap-3">
        {stage === "review" || stage === "failed" ? (
          <>
            <Button variant="secondary" className="flex-1" onClick={onClose}>Vazgeç</Button>
            <Button className="flex-[2]" disabled={!!feeError && stage === "review"} onClick={onConfirm}>
              {stage === "failed" ? "Tekrar dene" : confirmLabel}
            </Button>
          </>
        ) : stage === "success" ? (
          <Button variant="good" className="flex-1 pulse-confirm" onClick={onClose}>Tamam</Button>
        ) : (
          <Button className="flex-1" disabled>
            {stage === "signing" ? "MetaMask'te onay bekleniyor…" : "Blok onayı bekleniyor…"}
          </Button>
        )}
      </div>
    </Sheet>
  );
}

function Row({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`text-right ${mono ? "font-mono text-[13px]" : ""} ${strong ? "font-display font-bold text-ink" : "font-semibold text-ink-2"}`}>{value}</dd>
    </div>
  );
}
