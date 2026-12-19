"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, FlaskConical, LoaderCircle } from "lucide-react";
import { fmtAmount, fmtUnits, pct, UNIT } from "@/lib/labels";
import { SIMULATED_HISTORY, type SimPhase } from "@/lib/simulatedHistory";
import { Meter } from "../charts";
import { Reveal } from "../Reveal";
import { Badge, IconWell } from "../ui";

const PAGE = 4;

const PHASE_LABEL: Record<SimPhase["status"], string> = {
  paid: "Ödendi",
  refunded: "İade",
  locked: "Kilitli",
  exited_fee: "Kesinti",
};

const PHASE_TONE: Record<SimPhase["status"], "good" | "accent" | "neutral" | "warn"> = {
  paid: "good",
  refunded: "accent",
  locked: "neutral",
  exited_fee: "warn",
};

/**
 * Simulated investor portfolio history (D23).
 * Features IntersectionObserver infinite scroll (PAGE = 4 → 8) and smooth
 * expand-the-same-element rows. Always visually separated and labeled as simulation.
 */
export function SimulatedHistory() {
  const [visible, setVisible] = useState(PAGE);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = visible < SIMULATED_HISTORY.length;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible((v) => Math.min(SIMULATED_HISTORY.length, v + PAGE));
      },
      { rootMargin: "240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visible]);

  return (
    <section aria-labelledby="sim-history-heading" className="mt-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <IconWell className="size-11 rounded-2xl text-warn">
            <FlaskConical className="size-5" strokeWidth={1.9} />
          </IconWell>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="sim-history-heading"
                className="font-display text-2xl font-bold tracking-[-0.03em] text-ink"
              >
                Örnek yatırımcı geçmişi
              </h2>
              <Badge tone="warn">Simülasyon · Örnek Yatırımcı Geçmişi (D23)</Badge>
            </div>
            <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted">
              Aşağıdaki kayıtlar canlı zincir işlemi değildir; v1 kontrat kurallarını (D17–D25, D45) göstermek için hazırlanmış
              simüle edilmiş örnek senaryolardır.
            </p>
          </div>
        </div>
        <span className="text-xs font-medium tabular-nums text-faint">
          {Math.min(visible, SIMULATED_HISTORY.length)} / {SIMULATED_HISTORY.length} senaryo
        </span>
      </div>

      <ul className="mt-6 space-y-3.5" data-testid="simulated-history-list">
        {SIMULATED_HISTORY.slice(0, visible).map((entry, idx) => {
          const expanded = Boolean(open[entry.id]);
          const vestedPct = pct(BigInt(entry.vestedUnits), BigInt(entry.agreedUnits));
          return (
            <Reveal as="li" key={entry.id} delay={(idx % PAGE) * 50}>
              <article
                className={`neu-soft overflow-hidden transition-[box-shadow,background-color] duration-200 ${
                  expanded ? "bg-raised shadow-[var(--shadow-card)]" : "hover:bg-raised"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpen((prev) => ({ ...prev, [entry.id]: !expanded }))}
                  aria-expanded={expanded}
                  className="flex min-h-16 w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition-transform duration-150 ease-[var(--ease-snap)] active:scale-[0.995] md:flex-nowrap md:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                        {entry.projectTitle}
                      </span>
                      <Badge tone={entry.outcomeTone}>{entry.outcomeLabel}</Badge>
                      <Badge tone="neutral">{entry.decisionTag}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {entry.investorLabel} · <span className="font-mono">{entry.investorShort}</span> · {entry.dateLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <p className="text-[11px] text-muted">Toplam</p>
                      <p className="font-display text-sm font-bold tabular-nums text-ink">
                        {fmtAmount(entry.totalWei)} {UNIT}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-[11px] text-muted">Kazanılan hak</p>
                      <p className="font-display text-sm font-bold tabular-nums text-accent-strong">
                        {fmtUnits(BigInt(entry.vestedUnits))}
                      </p>
                    </div>
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted transition-transform duration-300 ease-[var(--ease-spring)] ${
                        expanded ? "rotate-180" : ""
                      }`}
                      strokeWidth={2}
                    />
                  </div>
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
                    expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-4 border-t border-line px-5 pb-5 pt-4 md:px-6">
                      <blockquote className="hang hang-quote text-[14px] leading-relaxed text-ink-2">
                        {entry.noteQuote}
                      </blockquote>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Mini label="Ödenen" value={`${fmtAmount(entry.paidWei)} ${UNIT}`} tone="good" />
                        <Mini label="İade edilen" value={`${fmtAmount(entry.refundedWei)} ${UNIT}`} tone="accent" />
                        <Mini
                          label={`Çıkış kesintisi (${entry.feeBps / 100}%)`}
                          value={`${fmtAmount(entry.feeWei)} ${UNIT}`}
                          tone={entry.feeWei > 0n ? "warn" : undefined}
                        />
                        <Mini label="Kasada kilitli" value={`${fmtAmount(entry.lockedWei)} ${UNIT}`} />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs text-muted">
                          <span>Kazanılan hak / anlaşma</span>
                          <span className="tabular-nums">
                            {fmtUnits(BigInt(entry.vestedUnits))} / {fmtUnits(BigInt(entry.agreedUnits))} (%{Math.round(vestedPct)})
                          </span>
                        </div>
                        <Meter value={vestedPct} height={8} className="mt-2" />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {entry.phases.map((ph, k) => (
                          <div
                            key={k}
                            className="well inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs"
                          >
                            <span className="font-medium text-ink-2">{ph.label}</span>
                            <span className="tabular-nums text-muted">{fmtAmount(ph.amountWei)} {UNIT}</span>
                            <Badge tone={PHASE_TONE[ph.status]}>{PHASE_LABEL[ph.status]}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </ul>

      {hasMore && (
        <div
          ref={sentinel}
          data-testid="simulated-history-sentinel"
          className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-muted"
        >
          <LoaderCircle className="size-5 animate-spin text-accent" strokeWidth={1.75} />
          <span>Daha fazla örnek senaryo yükleniyor…</span>
        </div>
      )}
    </section>
  );
}

function Mini({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "accent" | "warn";
}) {
  return (
    <div className="well rounded-2xl p-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p
        className={`mt-1 font-display text-[15px] font-bold tabular-nums ${
          tone === "good"
            ? "text-good"
            : tone === "accent"
              ? "text-accent-strong"
              : tone === "warn"
                ? "text-warn"
                : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
