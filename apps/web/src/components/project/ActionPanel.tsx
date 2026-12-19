"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { formatEther, isAddress, keccak256, parseEther, stringToHex, toHex, type Abi, type Address, type Hash } from "viem";
import { useAccount, useConnect, useReadContract } from "wagmi";
import {
  Ban,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDollarSign,
  Copy,
  ExternalLink,
  FileUp,
  Gavel,
  Handshake,
  LoaderCircle,
  PartyPopper,
  RotateCcw,
  Send,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Wallet,
} from "lucide-react";
import { txUrl } from "@/lib/chain";
import { MilestoneEscrowAbi } from "@/lib/contracts";
import { fmtAmount, fmtUnits, UNIT } from "@/lib/labels";
import { projectRole, projectTitle } from "@/lib/projectPresentation";
import { useTx } from "@/lib/tx";
import { fmtCountdown, useNow } from "@/lib/useNow";
import { OfferInbox } from "../demo/OfferInbox";
import { Sheet } from "../Sheet";
import { Badge, Button } from "../ui";
import type { ProjectData } from "./useProject";

const STATE = { Funding: 0, Active: 1, Review: 2, Completed: 3, Cancelled: 4 } as const;
const ZERO = "0x0000000000000000000000000000000000000000" as const;
const REASONS = [
  { label: "Eksik teslim", detail: "Taahhüt edilen çıktılar veya modüller tamamlanmamış." },
  { label: "Hedef değişti", detail: "Teslimat kabul edilen aşama kapsamından uzaklaşmış." },
  { label: "Kanıt yetersiz", detail: "Bağlantı veya dokümantasyon doğrulama için yetersiz." },
] as const;
const AMOUNT_PRESETS = ["0.01", "0.05", "0.1"] as const;
const SHARE_PRESETS = ["0.5", "1", "2", "5"] as const;
const field =
  "well mt-2 h-12 w-full rounded-[14px] px-4 text-sm outline-none ring-accent/40 transition-shadow focus:ring-2";

/** Split a total across phases in proportion to the phase targets (illustrative, D43); remainder to the last. */
function split(total: bigint, targets: bigint[]) {
  const sum = targets.reduce((a, b) => a + b, 0n);
  if (!sum || !targets.length) return [];
  const parts = targets.map((t) => (total * t) / sum);
  parts[parts.length - 1] += total - parts.reduce((a, b) => a + b, 0n);
  return parts;
}

function safeParseEther(raw: string): bigint | undefined {
  const clean = raw.trim().replace(",", ".");
  if (!clean || !/^\d+(\.\d{1,18})?$/.test(clean)) return undefined;
  try {
    return parseEther(clean);
  } catch {
    return undefined;
  }
}

export function ActionPanel({ data }: { data: ProjectData }) {
  const { isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { p, user, milestones, escrow, refetchAll } = data;
  const tx = useTx();
  const now = useNow();

  const [mode, setMode] = useState<"auto" | "custom">("auto");
  const [amount, setAmount] = useState("0.01");
  const [customParts, setCustomParts] = useState<string[]>([]);
  const [share, setShare] = useState("1");
  const [proof, setProof] = useState("");
  const [reason, setReason] = useState<string>(REASONS[0].label);
  const [lookup, setLookup] = useState("");
  const [sheet, setSheet] = useState(false);
  const [rejectSheet, setRejectSheet] = useState(false);
  const [exitSheet, setExitSheet] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [optimistic, setOptimistic] = useState<{ fn: string; label: string; hash: Hash } | null>(null);

  const closeSheet = useCallback(() => setSheet(false), []);
  const closeRejectSheet = useCallback(() => setRejectSheet(false), []);
  const closeExitSheet = useCallback(() => setExitSheet(false), []);
  const onInboxFail = useCallback(() => setManualOpen(true), []);

  const i = p.current ?? 0n;
  const cur = milestones?.[Number(i)];
  const a = user.agreement;

  function openOfferSheet() {
    if (milestones && milestones.length > 0 && customParts.length !== milestones.length) {
      const seed = split(safeParseEther(amount) ?? 0n, milestones.map((m) => m.amount));
      setCustomParts(seed.map((v) => formatEther(v)));
    }
    setSheet(true);
  }

  function switchOfferMode(next: "auto" | "custom") {
    if (next === "custom" && milestones && milestones.length > 0) {
      const seed = split(safeParseEther(amount) ?? 0n, milestones.map((m) => m.amount));
      setCustomParts(seed.map((v) => formatEther(v)));
    }
    setMode(next);
  }

  function copyAddress() {
    if (!user.address) return;
    navigator.clipboard?.writeText(user.address).catch(() => {});
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1500);
  }

  async function run(label: string, functionName: string, args?: readonly unknown[], value?: bigint) {
    if (!user.address) return;
    try {
      await tx.send({
        address: escrow,
        abi: MilestoneEscrowAbi as Abi,
        functionName,
        args,
        value,
        account: user.address,
        label,
        onHash: (h) => {
          setOptimistic({ fn: functionName, label, hash: h });
          setSheet(false);
          setRejectSheet(false);
          setExitSheet(false);
        },
      });
      setOptimistic(null);
      setPulse((n) => n + 1);
      setTimeout(() => setPulse(0), 1900);
    } catch {
      // useTx already surfaced the revert/wallet message via global toast; roll back optimistic banner cleanly.
      setOptimistic(null);
    } finally {
      await refetchAll();
    }
  }

  // ---------- derived ----------
  const autoTotal = safeParseEther(amount);
  const autoParts =
    autoTotal && milestones ? split(autoTotal, milestones.map((m) => m.amount)) : [];
  const parsedCustom =
    milestones && customParts.length === milestones.length
      ? customParts.map((v) => safeParseEther(v))
      : [];
  const customComplete =
    parsedCustom.length > 0 && parsedCustom.every((v): v is bigint => v !== undefined);
  const parts = mode === "auto" ? autoParts : customComplete ? (parsedCustom as bigint[]) : [];
  const total =
    mode === "auto"
      ? autoTotal
      : customComplete
        ? (parsedCustom as bigint[]).reduce((sum, v) => sum + v, 0n)
        : undefined;

  const units = /^\d+(\.\d{1,2})?$/.test(share) ? BigInt(Math.round(Number(share) * 100)) : undefined;
  const offerValid =
    !!total &&
    total > 0n &&
    units !== undefined &&
    units <= 10000n &&
    parts.length > 0 &&
    parts.length === (milestones?.length ?? 0);

  const fundingOpen = p.fundingDeadline !== undefined && now < Number(p.fundingDeadline);
  const submitExpired = !!cur && now > Number(cur.submitDeadline);
  const reviewOpen = !!cur && p.state === STATE.Review && now < Number(cur.reviewEnd);
  const eligible = !!a && a.funded && !a.exited && a.next === i;
  const proofValid = /^https:\/\/\S+\.\S+/.test(proof.trim());
  const proofHash = proofValid ? keccak256(toHex(proof.trim())) : undefined;
  const payable = (milestones ?? [])
    .map((m, k) => ({ k, m }))
    .filter(({ k, m }) => user.approvedPhases[k] && !user.settledPhases[k] && m.approved >= m.minimum);
  const refundable = user.refundable ?? 0n;
  const protectedRefund = a
    ? a.total > (user.committed ?? a.authorized)
      ? a.total - (user.committed ?? a.authorized)
      : 0n
    : 0n;

  // Founder: manual fallback lookup by investor address (auto-expands if event logs fail).
  const who = (isAddress(lookup) ? lookup : ZERO) as Address;
  const look = useReadContract({
    address: escrow,
    abi: MilestoneEscrowAbi,
    functionName: "agreements",
    args: [who],
    query: { enabled: user.isFounder && who !== ZERO, refetchInterval: 3000 },
  });
  const la = look.data as readonly [`0x${string}`, bigint, bigint, bigint, bigint, bigint, number, boolean, boolean, boolean] | undefined;
  const lookOffered = !!la && la[1] > 0n;

  const offerSheet = (
    <Sheet open={sheet} onClose={closeSheet} title={a && !a.accepted ? "Teklif koşullarını güncelle" : "Yatırım teklifi"}>
      <p className="text-sm text-muted">
        {projectTitle(p.name)} · bakiyen <b className="tabular-nums text-ink">{fmtAmount(user.monBalance)} {UNIT}</b>
      </p>

      {/* Segmented mode switcher: auto proportional vs per-phase custom */}
      <div className="well mt-4 grid grid-cols-2 gap-1 rounded-full p-1" role="tablist" aria-label="Teklif dağılım yöntemi">
        {(
          [
            ["auto", "Otomatik dağıt"],
            ["custom", "Aşama bazlı"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            onClick={() => switchOfferMode(k)}
            className={`h-10 rounded-full text-[13px] font-semibold transition-[background-color,box-shadow,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] ${
              mode === k ? "bg-raised text-accent-strong shadow-[var(--shadow-soft)]" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "auto" ? (
        <>
          <label className="mt-4 block text-[13px] font-medium text-muted">
            Toplam tutar ({UNIT})
            <input
              inputMode="decimal"
              className={field}
              value={amount}
              onChange={(x) => setAmount(x.target.value.replace(",", "."))}
            />
          </label>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {AMOUNT_PRESETS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(v)}
                className={`h-11 rounded-[14px] text-sm font-semibold tabular-nums transition-[box-shadow,color,background-color,transform] duration-150 ease-[var(--ease-snap)] active:scale-[0.97] ${
                  amount === v
                    ? "bg-accent-soft text-accent-strong shadow-[var(--shadow-press)]"
                    : "bg-raised text-ink-2 shadow-[var(--shadow-soft)] hover:text-accent-strong"
                }`}
              >
                {v} MON
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-2.5">
          {(milestones ?? []).map((m, k) => (
            <label key={k} className="block text-[12px] font-medium text-muted">
              Aşama {k + 1} payı ({UNIT}) · Min. eşik {fmtAmount(m.minimum)} {UNIT}
              <input
                inputMode="decimal"
                className={field}
                value={customParts[k] ?? ""}
                onChange={(x) =>
                  setCustomParts((prev) => {
                    const next = [...prev];
                    next[k] = x.target.value.replace(",", ".");
                    return next;
                  })
                }
              />
            </label>
          ))}
          <p className="flex items-center justify-between pt-1 text-[13px] text-muted">
            <span>Toplam teklif</span>
            <b className="font-display tabular-nums text-ink">{total !== undefined ? `${fmtAmount(total)} ${UNIT}` : "—"}</b>
          </p>
        </div>
      )}

      <label className="mt-4 block text-[13px] font-medium text-muted">
        <span className="flex items-center justify-between">
          <span>İstenen proje hakkı (%)</span>
          <span className="text-[11px] tabular-nums text-faint">{units?.toString() ?? "0"} / 10.000 birim</span>
        </span>
        <input
          inputMode="decimal"
          className={field}
          value={share}
          onChange={(x) => setShare(x.target.value.replace(",", "."))}
        />
      </label>
      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {SHARE_PRESETS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setShare(v)}
            className={`h-10 rounded-[12px] text-[13px] font-semibold tabular-nums transition-[box-shadow,color,background-color,transform] duration-150 ease-[var(--ease-snap)] active:scale-[0.97] ${
              share === v
                ? "bg-accent-soft text-accent-strong shadow-[var(--shadow-press)]"
                : "bg-raised text-ink-2 shadow-[var(--shadow-soft)] hover:text-accent-strong"
            }`}
          >
            %{v}
          </button>
        ))}
      </div>

      {/* D22 phase & minimum budget disclosure */}
      {milestones && milestones.length > 0 && (
        <div className="well mt-4 space-y-2 rounded-2xl p-3.5 text-xs">
          <p className="font-semibold text-ink-2">Aşama dağılımı ve minimum onay eşikleri</p>
          {milestones.map((m, k) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-2 text-muted">
              <span className="font-medium text-ink">
                Aşama {k + 1}:{" "}
                <b className="tabular-nums text-accent-strong">
                  {parts[k] !== undefined ? `${fmtAmount(parts[k])} ${UNIT}` : "—"}
                </b>
              </span>
              <span className="tabular-nums">
                Hedef {fmtAmount(m.amount)} · Min. eşik {fmtAmount(m.minimum)} {UNIT}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* D45 immutable exit fee schedule disclosure */}
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Korumalı iade (ret, süre aşımı, iptal) <b className="text-ink-2">%0 kesintilidir</b>. Gönüllü çıkış kesintisi aşamaya göre{" "}
        <b className="text-ink-2">%5 → %3 → %1</b> uygulanır. Hedefler tavan değildir; kurucu kabul edince deposit yapılır.
      </p>

      <div className="mt-5 flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={closeSheet}>
          Vazgeç
        </Button>
        <Button
          className="flex-[2]"
          disabled={tx.pending || !offerValid}
          onClick={() => run("Teklif", "offer", [parts, Number(units), p.fundingDeadline])}
        >
          {tx.pending ? "İşlem sürüyor…" : a && !a.accepted ? "Koşulları güncelle" : "Teklifi gönder"}
        </Button>
      </div>
    </Sheet>
  );

  // ---------- render ----------
  let body: React.ReactNode;

  if (!isConnected) {
    body = (
      <Hint icon={<Wallet />} title="İşlem yapmak için cüzdan bağla" text="Teklif, fonlama, onay ve iade için Monad Testnet cüzdanı gerekir.">
        <Button className="mt-4 w-full" onClick={() => connect({ connector: connectors[0] })}>
          Cüzdan bağla
        </Button>
      </Hint>
    );
  } else if (p.state === STATE.Funding) {
    body = user.isFounder ? (
      <div className="space-y-5">
        <div>
          <Title icon={<Handshake />}>Yatırım tekliflerini kabul et</Title>
          <p className="mt-2 text-[13px] leading-[1.6] text-muted">
            Gelen teklifleri inceleyip kabul et. Kabul edilen hak, sonraki tekliflerle seyreltilemez.
          </p>
        </div>

        <OfferInbox
          escrow={escrow}
          fromSeconds={Math.max(0, Number(p.fundingDeadline ?? 0n) - 86400)}
          now={now}
          canAccept={!tx.pending && fundingOpen}
          onAccept={(o) => run("Teklif kabulü", "accept", [o.investor, o.id])}
          onFail={onInboxFail}
        />

        {/* Expand the same element: manual address lookup fallback */}
        <div className="rounded-[18px] bg-surface p-1.5">
          <button
            type="button"
            onClick={() => setManualOpen((v) => !v)}
            aria-expanded={manualOpen}
            className="hit flex min-h-11 w-full items-center justify-between gap-2 rounded-[14px] px-3.5 text-left text-[13px] font-semibold text-ink-2 transition-colors hover:bg-raised hover:text-ink"
          >
            <span>Yatırımcı adresini elle sorgula</span>
            <ChevronDown
              className={`size-4 shrink-0 text-muted transition-transform duration-300 ease-[var(--ease-spring)] ${
                manualOpen ? "rotate-180" : ""
              }`}
              strokeWidth={2}
            />
          </button>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
              manualOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-2 pb-2 pt-1">
                <input
                  className={field}
                  placeholder="0x… yatırımcı adresi"
                  value={lookup}
                  onChange={(x) => setLookup(x.target.value.trim())}
                />
                {lookOffered && la && (
                  <div className="mt-3 rounded-2xl bg-raised p-4 text-[13px] shadow-[var(--shadow-soft)]">
                    <p>
                      <b className="tabular-nums">{fmtAmount(la[1])} {UNIT}</b> · {fmtUnits(BigInt(la[6]))} hak ·{" "}
                      {la[8] ? "Fonlandı" : la[7] ? "Kabul edildi, fon bekleniyor" : "Kabul bekliyor"}
                    </p>
                    {!la[7] && now < Number(la[5]) && (
                      <Button className="mt-3 w-full" disabled={tx.pending} onClick={() => run("Teklif kabulü", "accept", [who, la[0]])}>
                        Koşulları kabul et
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {(p.funded ?? 0n) > 0n && (
          <Button variant="secondary" className="w-full" disabled={tx.pending} onClick={() => run("Çalışmayı başlat", "start")}>
            Fonlamayı kapat ve çalışmayı başlat
          </Button>
        )}
      </div>
    ) : !a ? (
      fundingOpen ? (
        <div>
          <Title icon={<Send />}>Yatırım teklifi ver</Title>
          <p className="mt-2 text-[13px] leading-[1.6] text-muted">
            Tutarı ve istediğin hak payını öner. Kurucu kabul edince tam tutarı yatırırsın. Teklif{" "}
            {fmtCountdown(Number(p.fundingDeadline) - now)} içinde geçerli.
          </p>
          <Button size="lg" className="mt-5 w-full" disabled={tx.pending} onClick={openOfferSheet}>
            <Send className="size-5" strokeWidth={1.75} /> Teklif ver
          </Button>
          <p className="mt-4 text-center text-xs leading-relaxed text-muted">
            Kendi projeni yazılımcı olarak açmak mı istiyorsun?{" "}
            <Link href="/projeler?create=1" className="hit font-semibold text-accent-strong hover:text-accent">
              Yeni proje oluştur →
            </Link>
          </p>
          {offerSheet}
        </div>
      ) : (
        <Hint icon={<CircleDollarSign />} title="Fonlama kapandı" text="Bu proje yeni teklif kabul etmiyor." />
      )
    ) : !a.accepted ? (
      <div>
        <Hint
          icon={<Handshake />}
          title="Teklifin kurucu onayı bekliyor"
          text={`${fmtAmount(a.total)} ${UNIT} · ${fmtUnits(a.units)} hak. Kurucu kabul edene kadar MON gönderilmez.`}
        />
        <div className="mt-4 flex flex-col gap-2">
          <Button
            variant="secondary"
            className={`w-full ${copiedAddr ? "pulse-confirm text-good" : ""}`}
            onClick={copyAddress}
          >
            <span className="icon-swap">
              <Copy data-on={!copiedAddr} className="size-4" strokeWidth={1.75} />
              <Check data-on={copiedAddr} className="size-4 text-good" strokeWidth={2.25} />
            </span>
            {copiedAddr ? "Cüzdan adresi kopyalandı" : "Adresimi kopyala (kurucuya ilet)"}
          </Button>
          {fundingOpen && (
            <Button variant="ghost" size="sm" className="w-full" disabled={tx.pending} onClick={openOfferSheet}>
              Teklif koşullarını güncelle
            </Button>
          )}
        </div>
        {offerSheet}
      </div>
    ) : !a.funded ? (
      <div>
        <Title icon={<CircleDollarSign />}>Teklifin kabul edildi</Title>
        <p className="mt-2 text-[13px] text-muted">
          Anlaşılan tutarı yatır. Para proje kasasında kilitli kalır; her aşamayı sen onaylamadan kurucuya geçmez.
        </p>
        <Button size="lg" className="mt-5 w-full" disabled={tx.pending || now >= Number(a.expiry)} onClick={() => run("Fonlama", "fund", [], a.total)}>
          {fmtAmount(a.total)} {UNIT} yatır
        </Button>
      </div>
    ) : (
      <Hint icon={<CircleCheck />} title="Fonladın" text={`${fmtAmount(a.total)} ${UNIT} kasada. Kurucu çalışmayı başlatınca ilk aşama açılır.`} />
    );

    if (a && !a.funded && (!fundingOpen || now >= Number(a.expiry))) {
      body = (
        <>
          {body}
          <Button variant="secondary" size="sm" className="mt-3 w-full" disabled={tx.pending} onClick={() => run("Rezervasyonu kaldır", "expireOffer", [user.address])}>
            Süresi dolan teklifi kaldır
          </Button>
        </>
      );
    }
    if (!user.isFounder && !fundingOpen && (p.funded ?? 0n) > 0n) {
      body = (
        <>
          {body}
          <Button variant="secondary" className="mt-3 w-full" disabled={tx.pending} onClick={() => run("Çalışmayı başlat", "start")}>
            Fonlama bitti · çalışmayı başlat
          </Button>
        </>
      );
    }
  } else if (p.state === STATE.Active) {
    body = user.isFounder && !submitExpired ? (
      <div>
        <Title icon={<FileUp />}>Aşama {Number(i) + 1} kanıtını gönder</Title>
        <p className="mt-1 text-[13px] text-muted">GitHub commit veya teslim bağlantısı; keccak256 özeti zincire yazılır.</p>
        <input className={field} placeholder="https://github.com/…/commit/…" value={proof} onChange={(x) => setProof(x.target.value)} />
        {proofHash && <p className="mt-2 truncate font-mono text-[11px] text-muted">hash: {proofHash}</p>}
        <Button className="mt-4 w-full" disabled={tx.pending || !proofValid} onClick={() => run("Kanıt gönderimi", "submitMilestone", [proofHash, proof.trim()])}>
          İncelemeye sun
        </Button>
        {cur && <p className="mt-2 text-center text-xs text-faint">Son teslim: {fmtCountdown(Number(cur.submitDeadline) - now)} kaldı</p>}
      </div>
    ) : !submitExpired ? (
      <Hint icon={<FileUp />} title="Kurucunun kanıtı bekleniyor" text={cur ? `Aşama ${Number(i) + 1} için son teslime ${fmtCountdown(Number(cur.submitDeadline) - now)} var.` : ""} />
    ) : (
      <div className="rounded-2xl bg-warn-soft p-4">
        <p className="text-[13px] text-warn">Kurucu teslim süresini kaçırdı. Herkes projeyi iptal edip iadeleri açabilir.</p>
        <Button variant="secondary" size="sm" className="mt-3 w-full" disabled={tx.pending} onClick={() => run("İptal", "cancelExpired")}>
          Süre aşımını kaydet
        </Button>
      </div>
    );
  } else if (p.state === STATE.Review) {
    const tranche = user.tranches?.[Number(i)];
    body = (
      <>
        {reviewOpen && eligible ? (
          <div>
            <Title icon={<Gavel />}>Aşama {Number(i) + 1}: kararın</Title>
            <p className="mt-1 text-[13px] text-muted">
              Onay yalnızca senin <b className="tabular-nums text-ink">{fmtAmount(tranche)} {UNIT}</b> payını yetkilendirir. Ret seni
              kesintisiz çıkarır; diğer yatırımcılar devam edebilir.
            </p>
            <Button variant="good" size="lg" className="mt-4 w-full" disabled={tx.pending} onClick={() => run("Onay", "approve", [i])}>
              <ThumbsUp className="size-4" strokeWidth={1.75} /> Payımı onayla ({fmtAmount(tranche)} {UNIT})
            </Button>
            <Button variant="bad" className="mt-2.5 w-full" disabled={tx.pending} onClick={() => setRejectSheet(true)}>
              <ThumbsDown className="size-4" strokeWidth={1.75} /> Reddet ve korumalı ayrıl…
            </Button>

            <Sheet open={rejectSheet} onClose={closeRejectSheet} title="Aşamayı reddet ve ayrıl">
              <p className="text-sm text-muted">
                Kurucuya yapıcı geri bildirim için bir neden seç (keccak256 özeti zincire yazılır).
              </p>
              <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Ret nedeni">
                {REASONS.map((r) => {
                  const selected = reason === r.label;
                  return (
                    <button
                      key={r.label}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setReason(r.label)}
                      className={`flex min-h-12 w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-[background-color,box-shadow,border-color,transform] duration-150 ease-[var(--ease-snap)] active:scale-[0.985] ${
                        selected
                          ? "border-bad/40 bg-bad-soft/60 shadow-[var(--shadow-press)]"
                          : "border-transparent bg-raised shadow-[var(--shadow-soft)] hover:bg-surface"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
                          selected ? "border-bad bg-bad text-white" : "border-line-strong bg-surface text-transparent"
                        }`}
                      >
                        <span className="icon-swap">
                          <Check data-on={selected} className="size-3.5" strokeWidth={3} />
                          <span data-on={!selected} className="size-2" />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{r.label}</span>
                        <span className="mt-0.5 block text-xs text-muted">{r.detail}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="well mt-4 space-y-1.5 rounded-2xl p-4 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink-2">Korumalı iade</span>
                  <Badge tone="good">%0 kesinti</Badge>
                </div>
                <p className="font-display text-xl font-bold tabular-nums text-good">
                  {fmtAmount(protectedRefund)} {UNIT}
                </p>
                <p className="text-xs leading-relaxed text-muted">
                  Kesinleşmemiş payın iadeye ayrılır; önceki aşamalardan kazanılmış proje hakların sende kalır.
                </p>
              </div>

              <div className="mt-5 flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={closeRejectSheet}>
                  Vazgeç
                </Button>
                <Button
                  variant="bad"
                  className="flex-[2]"
                  disabled={tx.pending}
                  onClick={() => run("Ret ve çıkış", "reject", [i, keccak256(stringToHex(reason))])}
                >
                  Reddet ve iadeye ayır
                </Button>
              </div>
            </Sheet>
          </div>
        ) : user.voted ? (
          <Hint icon={<CircleCheck />} title="Payını onayladın" text="Eşik aşılırsa payın kurucuya ödenebilir; aşılmazsa iade alırsın." />
        ) : reviewOpen ? (
          <Hint icon={<Gavel />} title="İnceleme sürüyor" text={user.isFounder ? "Yatırımcılar kanıtını değerlendiriyor." : "Bu aşamada karar verecek payın yok."} />
        ) : null}
        <div className="mt-4 border-t border-line pt-4">
          <Button variant="secondary" className="w-full" disabled={tx.pending || reviewOpen} onClick={() => run("Sonuçlandırma", "finalizeMilestone")}>
            Aşamayı sonuçlandır
          </Button>
          <p className="mt-2 text-center text-xs text-faint">
            {reviewOpen && cur
              ? `İnceleme ${fmtCountdown(Number(cur.reviewEnd) - now)} sonra kapanıyor; sonra herkes sonuçlandırabilir.`
              : "Eşik aşıldıysa sonraki aşama açılır, aşılmadıysa proje iptal olur."}
          </p>
        </div>
      </>
    );
  } else if (p.state === STATE.Completed) {
    body = <Hint icon={<PartyPopper />} title="Proje tamamlandı" text="Tüm aşamalar eşiği geçti; onaylanan paylar ödenebilir, haklar ödemeyle kazanılır." />;
  } else if (p.state === STATE.Cancelled) {
    body = refundable > 0n ? null : a?.exited ? (
      <Hint icon={<CircleCheck />} title="İaden alındı" text="Bu projedeki kesinleşmemiş payın cüzdanına döndü." />
    ) : (
      <Hint icon={<Ban />} title="Proje iptal edildi" text="Bu cüzdan için iade edilecek tutar yok." />
    );
  } else {
    body = <p className="text-sm text-muted">Yükleniyor…</p>;
  }

  return (
    <div key={pulse} className={`neu p-6 md:p-8 ${pulse ? "pulse-confirm" : ""}`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink">Sıradaki işlemin</h2>
        {!isConnected ? (
          <Badge tone="neutral">Ziyaretçi</Badge>
        ) : user.isFounder ? (
          <Badge tone="good">Kurucu · Yazılımcı</Badge>
        ) : (
          <Badge tone="accent">{projectRole(user)}</Badge>
        )}
      </div>

      {/* Optimistic in-flight transaction banner shown immediately on wallet sign (before block receipt) */}
      {optimistic && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-accent-line bg-accent-soft p-3.5 text-[13px] animate-fade-in"
        >
          <span className="icon-swap mt-0.5 shrink-0 text-accent-strong">
            <LoaderCircle data-on className="size-4 animate-spin" strokeWidth={2.25} />
            <Send data-on={false} className="size-4" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{optimistic.label} zincire iletildi — blok onayı bekleniyor…</p>
            <a
              href={txUrl(optimistic.hash)}
              target="_blank"
              rel="noreferrer"
              className="hit mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent-strong hover:text-accent"
            >
              Explorer&apos;da izle <ExternalLink className="size-3" strokeWidth={2} />
            </a>
          </div>
        </div>
      )}

      {body}

      {isConnected && refundable > 0n && (
        <div className="mt-5 border-t border-line pt-5">
          <Title icon={<RotateCcw />}>İadeni al</Title>
          <p className="mt-1 text-[13px] text-muted">Korumalı iade, kesintisiz. Yalnızca fonladığın cüzdana döner.</p>
          <Button className="mt-3 w-full" disabled={tx.pending} onClick={() => run("İade", "claimRefund")}>
            {fmtAmount(refundable)} {UNIT} iade al
          </Button>
        </div>
      )}

      {isConnected && payable.length > 0 && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-[13px] text-muted">Eşiği geçen onaylı payların kurucuya aktarılabilir; haklar aynı işlemde kazanılır.</p>
          {payable.map(({ k }) => (
            <Button key={k} variant="secondary" size="sm" className="mt-2 w-full" disabled={tx.pending} onClick={() => run("Ödeme", "settle", [user.address, BigInt(k)])}>
              Aşama {k + 1} payını kurucuya aktar
            </Button>
          ))}
        </div>
      )}

      {isConnected && user.withdrawal && user.withdrawal.refund > 0n && (
        <div className="mt-5 border-t border-line pt-5">
          <Button variant="ghost" size="sm" className="w-full justify-between text-muted" disabled={tx.pending} onClick={() => setExitSheet(true)}>
            <span>Gönüllü ayrıl</span>
            <span className="tabular-nums text-xs">Kesinti {fmtAmount(user.withdrawal.fee)} {UNIT}</span>
          </Button>
          <Sheet open={exitSheet} onClose={closeExitSheet} title="Gönüllü çıkış">
            <p className="text-sm text-muted">
              İnceleme reddi veya süre aşımı dışındaki gönüllü ayrılışlarda kalan taahhütsüz paydan aşamaya göre kesinti yapılır (D45: %5 → %3 → %1).
            </p>
            <div className="well mt-4 grid grid-cols-2 gap-3 rounded-2xl p-4 text-[13px]">
              <div>
                <p className="text-xs text-muted">Cüzdanına dönecek</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-good">
                  {fmtAmount(user.withdrawal.refund)} {UNIT}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Çıkış kesintisi (kurucuya)</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-warn">
                  {fmtAmount(user.withdrawal.fee)} {UNIT}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Ret, süre aşımı veya minimum eşik sağlanamaması durumlarında bu kesinti uygulanmaz (%0 korumalı iade).
            </p>
            <div className="mt-5 flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={closeExitSheet}>
                Vazgeç
              </Button>
              <Button
                variant="bad"
                className="flex-[2]"
                disabled={tx.pending}
                onClick={() => run("Gönüllü çıkış", "withdraw", [i])}
              >
                {fmtAmount(user.withdrawal.refund)} {UNIT} al ve ayrıl
              </Button>
            </div>
          </Sheet>
        </div>
      )}

      {user.isFounder && (p.feesOwed ?? 0n) > 0n && (
        <Button variant="secondary" size="sm" className="mt-5 w-full" disabled={tx.pending} onClick={() => run("Kesintileri al", "claimFees")}>
          {fmtAmount(p.feesOwed)} {UNIT} çıkış kesintisini al
        </Button>
      )}

      {user.isFounder && p.state !== undefined && p.state < STATE.Completed && (
        <div className="mt-5 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setStopOpen((v) => !v)}
            aria-expanded={stopOpen}
            className="hit flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2 text-left text-[13px] font-semibold text-bad/90 transition-colors hover:bg-bad-soft/50 hover:text-bad"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="size-4" strokeWidth={2} />
              Projeyi durdur
            </span>
            <ChevronDown
              className={`size-4 transition-transform duration-300 ease-[var(--ease-spring)] ${stopOpen ? "rotate-180" : ""}`}
              strokeWidth={2}
            />
          </button>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
              stopOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="pt-2">
                <p className="text-xs leading-relaxed text-muted">
                  Ödenebilir onaylar korunur; kalan para tüm yatırımcılara %0 kesintiyle iade edilebilir olur.
                </p>
                <Button variant="bad" size="sm" className="mt-3 w-full" disabled={tx.pending} onClick={() => run("Projeyi durdur", "stop")}>
                  Projeyi kalıcı olarak durdur
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Title({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 font-display text-lg font-bold tracking-[-0.02em] [&>svg]:size-5 [&>svg]:stroke-[1.9] [&>svg]:text-accent">
      {icon}
      {children}
    </p>
  );
}

function Hint({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div>
      <span className="flex size-11 items-center justify-center rounded-2xl bg-raised text-accent shadow-[var(--shadow-soft)] [&>svg]:size-5 [&>svg]:stroke-[1.9]">{icon}</span>
      <p className="mt-4 font-display font-bold tracking-[-0.01em]">{title}</p>
      {text && <p className="mt-1 break-words text-[13px] leading-relaxed text-muted">{text}</p>}
      {children}
    </div>
  );
}
