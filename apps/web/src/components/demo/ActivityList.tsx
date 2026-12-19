"use client";
import { CircleCheck, CircleX, ExternalLink, LoaderCircle, PenLine } from "lucide-react";
import { txUrl } from "@/lib/chain";
import type { Activity } from "./useActivity";

const META = {
  signing: { label: "İmza bekleniyor", cls: "bg-warn-soft text-warn" },
  pending: { label: "Blokta bekliyor", cls: "bg-accent-soft text-accent-strong" },
  success: { label: "Onaylandı", cls: "bg-good-soft text-good" },
  failed: { label: "Başarısız", cls: "bg-bad-soft text-bad" },
} as const;

/** Status icon that crossfades (with blur) as the tx moves signing → pending → success | failed. */
export function StatusIcon({ status, className = "size-5" }: { status: Activity["status"]; className?: string }) {
  return (
    <span className="icon-swap">
      <PenLine data-on={status === "signing"} className={`${className} text-warn`} strokeWidth={1.9} />
      <LoaderCircle data-on={status === "pending"} className={`${className} animate-spin text-accent`} strokeWidth={1.9} />
      <CircleCheck data-on={status === "success"} className={`${className} text-good`} strokeWidth={1.9} />
      <CircleX data-on={status === "failed"} className={`${className} text-bad`} strokeWidth={1.9} />
    </span>
  );
}

export function ActivityList({ items }: { items: Activity[] }) {
  return (
    <div className="neu p-6 md:p-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold tracking-[-0.02em]">İşlem geçmişi</h2>
        <span className="text-[12px] text-muted">Bu tarayıcıda, bu cüzdan</span>
      </div>
      {items.length === 0 ? (
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Henüz işlem yok. İmzaladığın her işlem burada bekliyor, onaylandı ya da başarısız olarak görünür.
        </p>
      ) : (
        <ol className="mt-5 space-y-3">
          {items.map((a) => (
            <li key={a.id} className="well flex items-start gap-3 rounded-[16px] px-4 py-3.5">
              <span className="pt-0.5">
                <StatusIcon status={a.status} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="text-[14px] font-semibold text-ink">{a.label}</p>
                  {a.value && <span className="text-[13px] font-semibold tabular-nums text-ink-2">{a.value} MON</span>}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${META[a.status].cls}`}>{META[a.status].label}</span>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {new Date(a.at).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "medium" })}
                  {a.error && <span className="text-bad"> · {a.error}</span>}
                </p>
                {a.hash && (
                  <a
                    href={txUrl(a.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="hit mt-1 inline-flex items-center gap-1 font-mono text-[12px] text-accent-strong hover:text-accent"
                  >
                    {a.hash.slice(0, 10)}…{a.hash.slice(-6)}
                    <ExternalLink className="size-3.5" strokeWidth={2} />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
