"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseEventLogs, type Abi, type Hash } from "viem";
import { useAccount, useConnect, usePublicClient } from "wagmi";
import { ChevronDown, Code2, ExternalLink, LoaderCircle, Rocket, Wallet } from "lucide-react";
import { txUrl } from "@/lib/chain";
import { ADDR, ProjectFactoryAbi } from "@/lib/contracts";
import { buildProjectConfig, presetPhases, PHASE_PROFILES, type PhaseInput, type PhaseProfile } from "@/lib/createProjectConfig";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useTx } from "@/lib/tx";
import { Sheet } from "../Sheet";
import { Badge, Button } from "../ui";

const TARGET_PRESETS = ["0.05", "0.1", "0.2"] as const;
const field =
  "well mt-1.5 h-11 w-full rounded-[14px] px-3.5 text-sm outline-none ring-accent/40 transition-shadow focus:ring-2";

/**
 * Founder / Developer Bottom Sheet to deploy a new v1 MilestoneEscrow via ProjectFactory.
 * Uses D29/D46 presets (0.1 MON, 20/40/40 split, 60% min threshold, 120s review window).
 * Never sends MON value — only gas is paid.
 */
export function CreateProjectSheet({
  open,
  onClose,
  onCreated,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  initial?: { name: string; total: string; profile: PhaseProfile };
}) {
  const router = useRouter();
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors } = useConnect();
  const rpc = usePublicClient({ chainId: 10143 });
  const tx = useTx();

  const [name, setName] = useState(initial?.name ?? "");
  const [mode, setMode] = useState<"preset" | "custom">("preset");
  const [presetTotal, setPresetTotal] = useState(initial?.total ?? "0.1");
  const [profile, setProfile] = useState<PhaseProfile>(initial?.profile ?? "product");
  const [fundingHours, setFundingHours] = useState<24 | 2>(24);
  const [customPhases, setCustomPhases] = useState<PhaseInput[]>(() => presetPhases(initial?.total ?? "0.1", initial?.profile ?? "product"));
  const [reviewSeconds, setReviewSeconds] = useState("120");
  const [reporter, setReporter] = useState("");
  const [advOpen, setAdvOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [optimisticHash, setOptimisticHash] = useState<Hash | null>(null);

  const activePhases = mode === "preset" ? presetPhases(presetTotal, profile) : customPhases;
  const preview = address
    ? buildProjectConfig({
        name,
        founder: address,
        reporter,
        nowTimestamp: BigInt(Math.floor(Date.now() / 1000)),
        fundingHours,
        reviewWindowSeconds: Number(reviewSeconds) || 120,
        phases: activePhases,
      })
    : null;

  function switchMode(next: "preset" | "custom") {
    if (next === "custom" && mode === "preset") {
      setCustomPhases(presetPhases(presetTotal, profile));
    }
    setMode(next);
    setFormError(null);
  }

  function updateCustomPhase(idx: number, patch: Partial<PhaseInput>) {
    setCustomPhases((prev) => prev.map((p, k) => (k === idx ? { ...p, ...patch } : p)));
    setFormError(null);
  }

  async function handleSubmit() {
    if (!address || !ADDR.factory || chainId !== 10143) return;
    setFormError(null);

    let nowTs = BigInt(Math.floor(Date.now() / 1000));
    if (rpc) {
      try {
        const block = await rpc.getBlock();
        if (block.timestamp > nowTs) nowTs = block.timestamp;
      } catch {
        // Fallback to local clock if RPC block read briefly rate-limits; simulateContract validates on-chain.
      }
    }

    const built = buildProjectConfig({
      name,
      founder: address,
      reporter,
      nowTimestamp: nowTs,
      fundingHours,
      reviewWindowSeconds: Number(reviewSeconds) || 120,
      phases: activePhases,
    });

    if (!built.ok) {
      setFormError(built.error);
      return;
    }

    try {
      const receipt = await tx.send({
        address: ADDR.factory,
        abi: ProjectFactoryAbi as Abi,
        functionName: "createProject",
        args: [built.config],
        account: address,
        label: "Proje oluşturma",
        onHash: (h) => setOptimisticHash(h),
      });
      setOptimisticHash(null);

      const logs = parseEventLogs({
        abi: ProjectFactoryAbi,
        eventName: "ProjectCreated",
        logs: receipt.logs,
      });
      const createdEscrow = logs[0]?.args?.escrow;
      onCreated?.();
      onClose();
      if (createdEscrow) {
        router.push(`/p/${createdEscrow}`);
      }
    } catch {
      setOptimisticHash(null);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={initial ? "Yeni kampanya aç" : "Proje oluştur"}>
      <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
        {!ADDR.factory ? (
          <div className="well rounded-2xl p-4 text-sm text-muted">
            <p className="font-semibold text-ink">Factory adresi tanımlı değil</p>
            <p className="mt-1">
              <code>NEXT_PUBLIC_FACTORY</code> ortam değişkenini Monad Testnet deploy çıktısıyla ayarlayın.
            </p>
          </div>
        ) : !isConnected ? (
          <div className="flex flex-col items-center py-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-raised text-accent shadow-[var(--shadow-soft)]">
              <Wallet className="size-6" strokeWidth={1.6} />
            </span>
            <p className="mt-4 font-display text-lg font-bold text-ink">Kurucu cüzdanını bağla</p>
            <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">
              Bağladığın cüzdan bu projenin yazılımcı/kurucu adresi olur. İşlem yalnızca ağ ücreti öder; MON yatırmaz.
            </p>
            <Button className="mt-5 w-full" onClick={() => connect({ connector: connectors[0] })}>
              Cüzdan bağla
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-good-soft/60 px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2">
                <Badge tone="good">
                  <Code2 className="size-3" strokeWidth={2.25} /> Kurucu · Yazılımcı
                </Badge>
                <span className="font-mono font-medium text-ink-2">
                  {address?.slice(0, 6)}…{address?.slice(-4)}
                </span>
              </span>
              <span className="text-[11px] text-muted">Yalnızca gas ödenir</span>
            </div>

            {initial && <p className="rounded-xl bg-accent-soft p-3 text-sm text-ink-2">Yeni bir kasa açılacak. Eski kampanyanın fonları, hakları ve geçmişi bu işleme taşınmaz veya değiştirilmez. Aşağıdaki önerilen hedefleri onaylamadan önce düzenleyebilirsin.</p>}
            {chainId !== 10143 && <p role="alert" className="text-sm text-warn">Devam etmek için cüzdanında Monad Testnet ağına geç.</p>}
            <p className="text-[12px] leading-relaxed text-muted">
              Bu işlem MON yatırmaz (yalnızca ağ ücreti ödenir). Proje oluştuğunda bu cüzdan kurucu olur ve seni
              doğrudan yeni kasa sayfasına yönlendirir.
            </p>

            {optimisticHash && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-accent-line bg-accent-soft p-3.5 text-[13px] animate-fade-in"
              >
                <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-accent-strong" strokeWidth={2.25} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">Proje kasası zincirde açılıyor…</p>
                  <a
                    href={txUrl(optimisticHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="hit mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent-strong hover:text-accent"
                  >
                    Explorer&apos;da izle <ExternalLink className="size-3" strokeWidth={2} />
                  </a>
                </div>
              </div>
            )}

            <label className="block text-[13px] font-medium text-muted">
              Proje adı
              <input
                className={field}
                placeholder="Örn. MonadPay Campus"
                value={name}
                maxLength={64}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError(null);
                }}
              />
            </label>

            {/* Segmented mode tablist */}
            <div className="well grid grid-cols-2 gap-1 rounded-full p-1" role="tablist" aria-label="Kurulum modu">
              {(
                [
                  ["preset", "Hazır bütçe planı"],
                  ["custom", "Aşamaları düzenle"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={mode === k}
                  onClick={() => switchMode(k)}
                  className={`h-10 rounded-full text-[13px] font-semibold transition-[background-color,box-shadow,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] ${
                    mode === k ? "bg-raised text-accent-strong shadow-[var(--shadow-soft)]" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === "preset" ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-[13px] font-medium text-muted">Proje türü ve aşama dağılımı
                    <select value={profile} onChange={e => setProfile(e.target.value as PhaseProfile)} className={field}>
                      {Object.entries(PHASE_PROFILES).map(([key, plan]) => <option key={key} value={key}>{plan.label} · {plan.split.join(" / ")}%</option>)}
                    </select>
                  </label>
                  <label className="mt-3 block text-[13px] font-medium text-muted">Toplam hedef (MON)
                    <input className={field} inputMode="decimal" value={presetTotal} onChange={e => setPresetTotal(e.target.value)} />
                  </label>
                  <p className="mt-2 text-xs text-muted">Hazır planda her aşamanın minimum onay eşiği hedefinin %60’ıdır. İstersen aşamaları düzenle.</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {TARGET_PRESETS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setPresetTotal(v)}
                        className={`h-11 rounded-[14px] text-sm font-semibold tabular-nums transition-[box-shadow,color,background-color,transform] duration-150 ease-[var(--ease-snap)] active:scale-[0.97] ${
                          presetTotal === v
                            ? "bg-accent-soft text-accent-strong shadow-[var(--shadow-press)]"
                            : "bg-raised text-ink-2 shadow-[var(--shadow-soft)] hover:text-accent-strong"
                        }`}
                      >
                        {v} MON
                      </button>
                    ))}
                  </div>
                </div>


              </div>
            ) : (
              <div className="space-y-3">
                {customPhases.map((ph, idx) => (
                  <div key={idx} className="well grid grid-cols-2 gap-2.5 rounded-2xl p-3">
                    <div className="col-span-2 flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-ink">Aşama {idx + 1}</p>
                      {customPhases.length > 1 && <button type="button" className="text-xs font-semibold text-bad" onClick={() => setCustomPhases(prev => prev.filter((_, k) => k !== idx))}>Kaldır</button>}
                    </div>
                    <label className="text-[11px] text-muted">
                      Hedef (MON)
                      <input
                        inputMode="decimal"
                        className={field}
                        value={ph.targetEth}
                        onChange={(e) => updateCustomPhase(idx, { targetEth: e.target.value })}
                      />
                    </label>
                    <label className="text-[11px] text-muted">
                      Min. eşik (MON)
                      <input
                        inputMode="decimal"
                        className={field}
                        value={ph.minimumEth}
                        onChange={(e) => updateCustomPhase(idx, { minimumEth: e.target.value })}
                      />
                    </label>
                    <label className="col-span-2 text-[11px] text-muted">Fonlama bitiminden sonra teslim (saat)
                      <input type="number" min={1} className={field} value={ph.submitAfterFundingHours} onChange={e => updateCustomPhase(idx, { submitAfterFundingHours: Number(e.target.value) })} />
                    </label>
                  </div>
                ))}
                {customPhases.length < 5 && <Button variant="secondary" className="w-full" onClick={() => setCustomPhases(prev => [...prev, { targetEth: "0.01", minimumEth: "0.006", submitAfterFundingHours: prev[prev.length - 1].submitAfterFundingHours + 2 }])}>+ Aşama ekle</Button>}

                {/* Expand the same element: optional advanced settings */}
                <div className="rounded-[18px] bg-surface p-1.5">
                  <button
                    type="button"
                    onClick={() => setAdvOpen((v) => !v)}
                    aria-expanded={advOpen}
                    className="hit flex min-h-11 w-full items-center justify-between gap-2 rounded-[14px] px-3.5 text-left text-[13px] font-semibold text-ink-2 transition-colors hover:bg-raised hover:text-ink"
                  >
                    <span>Gelişmiş (İnceleme süresi &amp; AI rapor adresi)</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted transition-transform duration-300 ease-[var(--ease-spring)] ${
                        advOpen ? "rotate-180" : ""
                      }`}
                      strokeWidth={2}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
                      advOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="space-y-3 px-2.5 pb-2.5 pt-1">
                        <label className="block text-[11px] font-medium text-muted">
                          İnceleme penceresi (saniye, min. 60)
                          <input
                            inputMode="numeric"
                            className={field}
                            value={reviewSeconds}
                            onChange={(e) => {
                              setReviewSeconds(e.target.value);
                              setFormError(null);
                            }}
                          />
                        </label>
                        <label className="block text-[11px] font-medium text-muted">
                          AI rapor yayımlayıcı adresi (opsiyonel, boş bırakılabilir)
                          <input
                            className={field}
                            placeholder="0x… (boş = zincir dışı)"
                            value={reporter}
                            onChange={(e) => {
                              setReporter(e.target.value.trim());
                              setFormError(null);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

                <div>
                  <p className="text-[12px] font-medium text-muted">Fonlama süresi</p>
                  <div className="well mt-1.5 grid grid-cols-2 gap-1 rounded-full p-1" role="tablist" aria-label="Fonlama süresi">
                    {(
                      [
                        [24, "24 saat"],
                        [2, "2 saat"],
                      ] as const
                    ).map(([h, label]) => (
                      <button
                        key={h}
                        type="button"
                        role="tab"
                        aria-selected={fundingHours === h}
                        onClick={() => setFundingHours(h)}
                        className={`h-10 rounded-full text-[12px] font-semibold transition-[background-color,box-shadow,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] ${
                          fundingHours === h ? "bg-raised text-accent-strong shadow-[var(--shadow-soft)]" : "text-muted hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    İlk yatırımcı fonladıktan sonra süreyi beklemeden çalışmayı hemen başlatabilirsin.
                  </p>
                </div>

            {/* Live summary */}
            {preview?.ok ? (
              <div className="well space-y-2 rounded-2xl p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink-2">Proje özeti</span>
                  <span className="font-display font-bold tabular-nums text-accent-strong">
                    Toplam {fmtAmount(preview.totalTargetWei)} {UNIT}
                  </span>
                </div>
                {preview.config.phases.map((ph, k) => (
                  <div key={k} className="flex items-center justify-between text-muted">
                    <span>Aşama {k + 1}</span>
                    <span className="tabular-nums">
                      Hedef <b className="text-ink">{fmtAmount(ph.target)}</b> · Min. eşik{" "}
                      <b className="text-accent-strong">{fmtAmount(ph.minimum)} {UNIT}</b>
                    </span>
                  </div>
                ))}
                <p className="border-t border-line pt-2 text-[11px] leading-relaxed text-muted">
                  İnceleme: <b>{preview.config.reviewWindow.toString()} sn</b> · Proje hakları:{" "}
                  <b>10.000 birim</b> (%100 kurucuda başlar, yalnızca kabul edilen tekliflerle ayrılır).
                </p>
              </div>
            ) : (
              preview && (
                <p role="alert" className="rounded-2xl bg-bad-soft px-3.5 py-2.5 text-xs font-medium text-bad">
                  {preview.error}
                </p>
              )
            )}

            {formError && (
              <p role="alert" className="rounded-2xl bg-bad-soft px-3.5 py-2.5 text-xs font-medium text-bad">
                {formError}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <Button variant="secondary" className="flex-1" onClick={onClose}>
                Vazgeç
              </Button>
              <Button
                className="flex-[2]"
                disabled={tx.pending || !preview?.ok || chainId !== 10143}
                onClick={handleSubmit}
              >
                <Rocket className="size-4" strokeWidth={2} />
                {tx.pending ? "Oluşturuluyor…" : "Projeyi oluştur"}
              </Button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
