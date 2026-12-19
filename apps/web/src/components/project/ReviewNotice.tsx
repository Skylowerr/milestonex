"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAccount, useReadContract } from "wagmi";
import { type Address, zeroAddress } from "viem";
import { Check, ChevronDown, Copy, ExternalLink, Sparkles } from "lucide-react";
import { MilestoneEscrowAbi } from "@/abi/v1/MilestoneEscrow";
import { createAIClient } from "@/lib/frontend-client.mjs";
import { commitUrl, verifyReview } from "@/lib/verifyReview";
import { useNow } from "@/lib/useNow";
import { Badge, IconWell } from "../ui";
import { useToast } from "../Toaster";

const service = process.env.NEXT_PUBLIC_AI_REVIEW_URL;
const STATUS_META = {
  positive: { label: "Olumlu", tone: "good" as const },
  negative: { label: "Olumsuz", tone: "bad" as const },
  unknown: { label: "Kanıt yetersiz", tone: "warn" as const },
};

// Public advisory section includes evidence/service/publication status; notifications stay investor-only.
export function ReviewNotice({ escrow, phase }: { escrow: Address; phase: bigint }) {
  const { address } = useAccount();
  const now = useNow();
  const toast = useToast();
  const last = useRef("");
  const [expanded, setExpanded] = useState(true);
  const [copiedHash, setCopiedHash] = useState(false);

  const contract = { address: escrow, abi: MilestoneEscrowAbi, chainId: 10143 } as const;
  const { data: terms } = useReadContract({
    ...contract,
    functionName: "agreements",
    args: [address ?? zeroAddress],
    query: { enabled: !!address, retry: false, refetchInterval: 4000 },
  });
  const eligible = !!address && !!terms && terms[8] && !terms[9] && terms[4] === phase;

  const milestone = useReadContract({
    ...contract,
    functionName: "getMilestone",
    args: [phase],
    query: { refetchInterval: 4000 },
  });

  const m = milestone.data;
  const proof = commitUrl(m?.evidenceURI ?? "");
  const hasEvidence = !!m && (Boolean(m.evidenceURI) || Number(m.reviewEnd) > 0);
  const reviewActive = !!m && Number(m.reviewEnd) > now;

  const report = useQuery({
    queryKey: ["review", escrow, phase.toString(), proof, m?.reportHash, service],
    enabled: hasEvidence && !!proof && !!service,
    queryFn: async () => {
      if (!service || !proof || !m) return null;
      const ctx = { project: escrow, milestone: Number(phase), evidenceUrl: proof };
      const result = await createAIClient(service).getReview(ctx);
      if (!result) return null;
      try {
        return verifyReview(result, ctx, m.reportHash);
      } catch {
        throw new Error("INVALID_REPORT");
      }
    },
    retry: false,
    refetchInterval: (query) => (query.state.data ? false : 6000),
  });

  const result = report.data;

  // Toast strictly only when the connected investor has a pending decision on this phase.
  useEffect(() => {
    if (!eligible || !reviewActive || !result) return;
    const key = address + ":" + result.hash;
    if (last.current === key) return;
    last.current = key;
    toast.show({
      kind: "success",
      title: "AI raporu hazır",
      body: "Kanıtları inceleyip kendi ödemen için karar verebilirsin.",
    });
  }, [eligible, reviewActive, address, result, toast]);

  async function copyReportHash(hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1500);
    } catch {
      toast.show({ kind: "error", title: "Rapor özeti kopyalanamadı" });
    }
  }

  const stateText = result ? "Rapor hazır"
    : milestone.isError ? "Zincir verisi okunamadı"
    : !m ? "Faz okunuyor"
    : !m.evidenceURI ? "Kanıt bekleniyor"
    : !proof ? "Manuel inceleme"
    : !service ? "AI hizmeti bağlı değil"
    : report.error?.message === "INVALID_REPORT" ? "Rapor doğrulanamadı"
    : report.isError ? "AI hizmetine ulaşılamıyor"
    : report.isPending ? "Rapor kontrol ediliyor"
    : "Rapor henüz yayımlanmadı";
  const message = milestone.isError ? "Monad bağlantısını kontrol et."
    : !m ? "Milestone bilgileri zincirden okunuyor."
    : !m.evidenceURI ? "Kurucu kanıt gönderdiğinde burada kanıt ve AI rapor durumu görünecek."
    : !proof ? "AI yalnızca herkese açık, tam GitHub commit URL’lerini inceleyebilir."
    : !service ? "Canlı Gemini raporları için AI backend bağlantısı yapılandırılmalı."
    : report.error?.message === "INVALID_REPORT" ? "Raporun özeti veya bağlamı eşleşmediği için sonuç gösterilmiyor."
    : report.isError ? "Servis yanıt vermedi."
    : report.isPending ? "Yayımlanmış rapor aranıyor."
    : "Platform operatörünün raporu yayımlaması bekleniyor.";

  return (
    <section id="ai-inceleme" className="neu scroll-mt-28 p-6 md:p-8" aria-labelledby="ai-review-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <IconWell className="size-10 rounded-xl">
            <Sparkles className="size-[18px]" strokeWidth={1.9} />
          </IconWell>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="ai-review-heading" className="font-display text-lg font-bold tracking-[-0.02em]">
                Faz {Number(phase) + 1} · AI Kanıt İncelemesi
              </h2>
              <Badge tone={result ? "good" : "neutral"}>{stateText}</Badge>
              <Badge tone="accent">Yalnızca tavsiye</Badge>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              Ödeme yetkisi yoktur; her yatırımcı yalnızca kendi payı için karar verir.
            </p>
          </div>
        </div>

        {proof && (
          <a
            className="hit inline-flex min-h-9 items-center gap-1.5 rounded-full bg-raised px-4 text-[13px] font-semibold text-accent-strong shadow-[var(--shadow-soft)] transition-[transform,color,background-color] duration-150 ease-[var(--ease-snap)] hover:bg-accent-soft active:scale-[0.97]"
            href={proof}
            target="_blank"
            rel="noreferrer"
          >
            GitHub commit kanıtını aç
            <ExternalLink className="size-3.5" strokeWidth={2} />
          </a>
        )}
      </div>

      {!result ? (
        <div role="status" className="well mt-5 rounded-2xl px-4 py-3.5 text-sm text-muted">
          {message} {m?.evidenceURI && "Kanıtları kendin inceleyip karar verebilirsin."}
        </div>
      ) : (
        <div className="mt-5 rounded-[20px] bg-surface p-1.5">
          <div className="grid grid-cols-3 gap-2 p-2">
            {(["positive", "negative", "unknown"] as const).map(key => (
              <div key={key} className="rounded-xl bg-raised p-3">
                <p className="font-display text-2xl font-bold text-ink">{result.review.findings.filter(f => f.status === key).length}</p>
                <p className="text-xs text-muted">{STATUS_META[key].label}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="hit flex min-h-11 w-full items-center justify-between gap-3 rounded-[16px] px-4 py-2.5 text-left transition-colors hover:bg-raised"
          >
            <span className="text-sm font-semibold text-ink">
              Bulguları incele ({result.review.findings.length})
            </span>
            <ChevronDown
              className={`size-4 shrink-0 text-muted transition-transform duration-300 ease-[var(--ease-spring)] ${
                expanded ? "rotate-180" : ""
              }`}
              strokeWidth={2}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
              expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="space-y-3 px-2.5 pb-2.5 pt-1">
                {result.review.findings.map((finding, i) => {
                  const meta = STATUS_META[finding.status];
                  return (
                    <article key={i} className="neu-soft space-y-2 p-4 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <h3 className="font-semibold text-ink">{finding.criterion}</h3>
                      </div>
                      <p className="leading-relaxed text-ink-2">{finding.explanation}</p>
                      {finding.sources.length > 0 && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                          {finding.sources.map((s, j) => (
                            <a
                              key={j}
                              className="hit inline-flex items-center gap-1 break-all text-xs font-semibold text-accent-strong hover:text-accent"
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {s.path}
                              <ExternalLink className="size-3 shrink-0" strokeWidth={2} />
                            </a>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}

                <div className="well space-y-2.5 rounded-2xl p-4 text-xs text-muted">
                  <p className="leading-relaxed">{result.review.limitation}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Badge tone={result.anchored ? "good" : "neutral"}>
                      {result.anchored ? "Zincir özeti eşleşti" : "Zincirde kayıtlı değil"}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => copyReportHash(result.hash)}
                      aria-label="Rapor SHA-256 özetini kopyala"
                      className={`hit inline-flex items-center gap-1.5 rounded-full bg-raised px-3 py-1.5 font-mono text-[11px] font-medium text-ink-2 shadow-[var(--shadow-soft)] transition-colors hover:text-accent-strong ${
                        copiedHash ? "pulse-confirm text-good" : ""
                      }`}
                    >
                      <span className="icon-swap">
                        <Copy data-on={!copiedHash} className="size-3.5" strokeWidth={1.75} />
                        <Check data-on={copiedHash} className="size-3.5 text-good" strokeWidth={2.25} />
                      </span>
                      {copiedHash
                        ? "Kopyalandı"
                        : `SHA-256 ${result.hash.slice(0, 10)}…${result.hash.slice(-6)}`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
