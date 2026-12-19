"use client";
import { Check, Clock, ExternalLink, Fingerprint, Lock, X } from "lucide-react";
import { fmtAmount, MSTATUS_TR, UNIT } from "@/lib/labels";
import { fmtCountdown, fmtDate, useNow } from "@/lib/useNow";
import { Badge } from "../ui";
import { VoteBar } from "./VoteBar";
import type { ProjectData } from "./useProject";

export function Milestones({ data }: { data: ProjectData }) {
  const { milestones, p } = data;
  const now = useNow();

  return (
    <div className="bento p-6 md:p-7">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-medium tracking-[-0.02em]">Kademeler</h2>
        <span className="text-sm text-muted">{milestones?.length ?? "…"} kademe</span>
      </div>
      <ol className="relative mt-6">
        {(milestones ?? []).map((m, i) => {
          const isCurrent = BigInt(i) === p.current && (p.state === 1 || p.state === 2);
          const st = MSTATUS_TR[m.status];
          const last = i === (milestones?.length ?? 0) - 1;
          const inReview = m.status === 1;
          const left = Number(m.reviewEnd) - now;
          return (
            <li key={i} className="relative flex gap-4 pb-7 last:pb-0">
              {!last && (
                <span
                  className={`absolute left-[15px] top-9 bottom-1 w-px ${m.status === 2 ? "bg-good/40" : "bg-line"}`}
                  aria-hidden
                />
              )}
              <Node status={m.status} current={isCurrent} />
              <div
                className={`flex-1 rounded-2xl border p-4 transition-colors duration-500 ${
                  isCurrent ? "border-accent-line bg-accent-soft/40" : "border-transparent"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    Kademe {i + 1}
                    <span className="ml-2 font-normal tabular-nums text-muted">
                      {fmtAmount(m.amount)} {UNIT}
                    </span>
                  </p>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                  <Clock className="size-3.5" strokeWidth={1.75} />
                  Teslim son tarihi {fmtDate(m.submitDeadline)}
                  {m.status === 0 && isCurrent && Number(m.submitDeadline) > now && (
                    <span className="text-ink-2">· {fmtCountdown(Number(m.submitDeadline) - now)} kaldı</span>
                  )}
                </p>

                {m.status >= 1 && m.evidenceURI && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                    <a
                      href={m.evidenceURI}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-strong"
                    >
                      Kanıtı aç <ExternalLink className="size-3.5" strokeWidth={2} />
                    </a>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-muted" title={m.evidenceHash}>
                      <Fingerprint className="size-3.5" strokeWidth={1.75} />
                      {m.evidenceHash.slice(0, 10)}…{m.evidenceHash.slice(-6)}
                    </span>
                  </div>
                )}

                {m.status >= 1 && (
                  <div className="mt-4">
                    <VoteBar yes={m.yesWeight} no={m.noWeight} total={p.funded} />
                    {inReview && (
                      <p className="mt-2 text-[13px] text-ink-2">
                        {left > 0 ? (
                          <>
                            Oylama <b className="tabular-nums">{fmtCountdown(left)}</b> sonra kapanıyor
                          </>
                        ) : (
                          "Oylama penceresi kapandı · sonuçlandırılabilir"
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Node({ status, current }: { status: number; current: boolean }) {
  const base = "relative z-10 mt-3.5 flex size-8 shrink-0 items-center justify-center rounded-full";
  if (status === 2)
    return (
      <span className={`${base} bg-good text-white`}>
        <Check className="size-4" strokeWidth={2.5} />
      </span>
    );
  if (status === 3)
    return (
      <span className={`${base} bg-bad text-white`}>
        <X className="size-4" strokeWidth={2.5} />
      </span>
    );
  if (current)
    return (
      <span className={`${base} bg-accent-soft`}>
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
        <span className="size-2.5 rounded-full bg-accent" />
      </span>
    );
  return (
    <span className={`${base} border border-line bg-surface text-faint`}>
      <Lock className="size-3.5" strokeWidth={2} />
    </span>
  );
}
