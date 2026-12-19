"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAccount, useReadContract } from "wagmi";
import { type Address, zeroAddress } from "viem";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { MilestoneEscrowAbi } from "@/abi/v1/MilestoneEscrow";
import { createAIClient } from "@/lib/frontend-client.mjs";
import { commitUrl, verifyReview } from "@/lib/verifyReview";
import { useNow } from "@/lib/useNow";
import { useToast } from "../Toaster";

const service = process.env.NEXT_PUBLIC_AI_REVIEW_URL;
const status = { positive: "Olumlu", negative: "Olumsuz", unknown: "Kanıt yetersiz" };
const tone = { positive: "text-good", negative: "text-warn", unknown: "text-muted" };

// Report visibility is public. Only the investor with a pending decision receives a toast.
export function ReviewNotice({ escrow, phase }: { escrow: Address; phase: bigint }) {
  const { address } = useAccount();
  const now = useNow();
  const toast = useToast();
  const last = useRef("");
  const contract = { address: escrow, abi: MilestoneEscrowAbi, chainId: 10143 } as const;
  const { data: terms } = useReadContract({
    ...contract, functionName: "agreements", args: [address ?? zeroAddress],
    query: { enabled: !!address, retry: false, refetchInterval: 4000 },
  });
  const eligible = !!address && !!terms && terms[8] && !terms[9] && terms[4] === phase;
  const milestone = useReadContract({
    ...contract, functionName: "getMilestone", args: [phase],
    query: { refetchInterval: 4000 },
  });
  const m = milestone.data;
  const proof = commitUrl(m?.evidenceURI ?? "");
  const open = !!m && Number(m.reviewEnd) > now;
  const report = useQuery({
    queryKey: ["review", escrow, phase.toString(), proof, m?.reportHash, service],
    enabled: !!m && !!proof && !!service,
    queryFn: async () => {
      if (!service || !proof || !m) return null;
      const ctx = { project: escrow, milestone: Number(phase), evidenceUrl: proof };
      const result = await createAIClient(service).getReview(ctx);
      if (!result) return null;
      try { return verifyReview(result, ctx, m.reportHash); }
      catch { throw new Error("INVALID_REPORT"); }
    },
    retry: false,
    refetchInterval: query => query.state.data ? false : 6000,
  });
  const result = report.data;
  useEffect(() => {
    if (!eligible || !open || !result) return;
    const key = address + ":" + result.hash;
    if (last.current === key) return;
    last.current = key;
    toast.show({ kind: "success", title: "AI raporu hazır",
      body: "Kanıtları inceleyip kendi ödemen için karar verebilirsin." });
  }, [eligible, open, address, result, toast]);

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
    : !m.evidenceURI ? "Kurucu kanıt gönderdiğinde burada GitHub bağlantısı ve AI rapor durumu görünecek."
    : !proof ? "AI yalnızca herkese açık, tam GitHub commit URL'lerini inceleyebilir. Kanıtı kendin inceleyebilirsin."
    : !service ? "Canlı Gemini raporları için AI backend bağlantısı yapılandırılmalı."
    : report.error?.message === "INVALID_REPORT" ? "Raporun özeti veya bağlamı eşleşmediği için sonuç gösterilmiyor."
    : report.isError ? "Servis yanıt vermedi. Kanıtı kendin inceleyebilirsin."
    : report.isPending ? "Yayımlanmış rapor aranıyor."
    : "Platform operatörünün raporu yayımlaması bekleniyor. Kanıtı kendin inceleyebilirsin.";

  return (
    <section id="ai-inceleme" className="neu scroll-mt-28 space-y-4 p-6 md:p-8" aria-labelledby="ai-review-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="ai-review-heading" className="flex items-center gap-2 font-display text-2xl font-bold tracking-[-0.02em]">
          <Sparkles className="size-6 text-accent-strong" aria-hidden="true" /> AI incelemesi
        </h2>
        <span role="status" className={`rounded-full px-3 py-1 text-xs font-semibold ${result ? "bg-good-soft text-good" : "bg-accent-soft text-accent-strong"}`}>{stateText}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted">Faz {Number(phase) + 1} · AI raporu danışma amaçlıdır. Ödeme için yatırımcının kendi kararı gerekir.</p>
      {!result ? <p className="rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted">{message}</p> :
        <>
          <div className="grid grid-cols-3 gap-2">
            {(["positive", "negative", "unknown"] as const).map(key => (
              <div key={key} className="rounded-xl bg-surface p-3">
                <p className={`font-display text-2xl font-bold ${tone[key]}`}>{result.review.findings.filter(f => f.status === key).length}</p>
                <p className="text-xs text-muted">{status[key]}</p>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h3 className="font-semibold">Bulgular ve kaynaklar</h3>
            {result.review.findings.map((finding, i) => (
              <article key={i} className="rounded-xl border border-line p-4 text-sm">
                <h4 className={`font-semibold ${tone[finding.status]}`}>{status[finding.status]} · {finding.criterion}</h4>
                <p className="mt-2 leading-relaxed text-muted">{finding.explanation}</p>
                {finding.sources.map((source, j) => (
                  <a key={j} className="mt-2 block break-all text-xs font-medium text-accent-strong hover:underline" href={source.url} target="_blank" rel="noreferrer">{source.path} ↗</a>
                ))}
              </article>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-muted">{result.review.limitation}</p>
          <p className="break-all text-xs text-muted">{result.anchored ? "Rapor özeti zincirle eşleşti" : "Rapor özeti zincirde kayıtlı değil"} · SHA-256 {result.hash}</p>
        </>}
      {proof && <a className="hit inline-flex items-center gap-1.5 text-sm font-semibold text-accent-strong" href={proof} target="_blank" rel="noreferrer">GitHub değişikliklerini aç <ArrowUpRight className="size-4" /></a>}
    </section>
  );
}
