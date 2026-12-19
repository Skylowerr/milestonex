"use client";
import { useState } from "react";
import { keccak256, parseUnits, toHex, type Abi, type Address } from "viem";
import { useAccount, useConnect } from "wagmi";
import {
  Ban,
  CircleCheck,
  CircleDollarSign,
  Droplets,
  FileUp,
  Gavel,
  PartyPopper,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Wallet,
} from "lucide-react";
import { ADDR, MilestoneEscrowAbi, MockUSDAbi, USD_DECIMALS } from "@/lib/contracts";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useTx } from "@/lib/tx";
import { fmtCountdown, useNow } from "@/lib/useNow";
import { Button } from "../ui";
import type { ProjectData } from "./useProject";

const STATE = { Funding: 0, Active: 1, Review: 2, Completed: 3, Cancelled: 4 } as const;

export function ActionPanel({ data }: { data: ProjectData }) {
  const { isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { p, user, milestones, escrow, refetchAll } = data;
  const tx = useTx();
  const now = useNow();
  const [amount, setAmount] = useState("10");
  const [proof, setProof] = useState("");

  const cur = p.current !== undefined ? milestones?.[Number(p.current)] : undefined;

  async function run(label: string, address: Address, abi: Abi, functionName: string, args?: readonly unknown[]) {
    if (!user.address) return;
    try {
      await tx.send({ address, abi, functionName, args, account: user.address, label });
    } finally {
      await refetchAll();
    }
  }
  const esc = (label: string, fn: string, args?: readonly unknown[]) =>
    run(label, escrow, MilestoneEscrowAbi as Abi, fn, args);

  // ---------- derived ----------
  let amt: bigint | undefined;
  try {
    amt = amount ? parseUnits(amount, USD_DECIMALS) : undefined;
  } catch {
    amt = undefined;
  }
  const remaining = p.target !== undefined && p.funded !== undefined ? p.target - p.funded : undefined;
  const fundingOpen = p.fundingDeadline !== undefined && now < Number(p.fundingDeadline);
  const fundingExpired = p.fundingDeadline !== undefined && now >= Number(p.fundingDeadline);
  const submitExpired = cur && now > Number(cur.submitDeadline);
  const reviewOpen = cur && cur.status === 1 && now < Number(cur.reviewEnd);
  const half = (p.funded ?? 0n) / 2n;
  const decided = cur && (cur.yesWeight > half || cur.noWeight > half);
  const canFinalize = cur && cur.status === 1 && (decided || now >= Number(cur.reviewEnd));
  const proofValid = /^https?:\/\/\S+\.\S+/.test(proof.trim());
  const proofHash = proofValid ? keccak256(toHex(proof.trim())) : undefined;

  async function fund() {
    if (!amt) return;
    // approve + fund = two txs from one wallet; run() awaits each receipt (Monad reserve-balance rule).
    if ((user.allowance ?? 0n) < amt) await run("Harcama onayı", ADDR.usd!, MockUSDAbi as Abi, "approve", [escrow, amt]);
    await esc("Fonlama", "fund", [amt]);
  }

  // ---------- render ----------
  let body: React.ReactNode;

  if (!isConnected) {
    body = (
      <Hint icon={<Wallet />} title="İşlem yapmak için cüzdan bağla" text="Fonlama, oy ve iade için Monad Testnet cüzdanı gerekir.">
        <Button className="mt-4 w-full" onClick={() => connect({ connector: connectors[0] })}>
          Cüzdan bağla
        </Button>
      </Hint>
    );
  } else if (p.state === STATE.Funding) {
    body = (
      <>
        {user.isFounder ? (
          <Hint icon={<CircleDollarSign />} title="Fonlama sürüyor" text="Kurucu kendi projesini fonlayamaz. Hedef dolunca ilk kademe başlar." />
        ) : fundingOpen ? (
          <div>
            <Title icon={<CircleDollarSign />}>Projeyi fonla</Title>
            <div className="mt-4 flex items-center rounded-2xl border border-line bg-surface px-4 transition-colors focus-within:border-accent">
              <input
                inputMode="decimal"
                className="h-12 w-full bg-transparent font-display text-xl tabular-nums outline-none"
                value={amount}
                onChange={(x) => setAmount(x.target.value.replace(",", "."))}
                aria-label="Tutar"
              />
              <span className="text-sm text-muted">{UNIT}</span>
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>Bakiye: {fmtAmount(user.usdBalance)}</span>
              <span>Kalan hedef: {fmtAmount(remaining)}</span>
            </div>
            {amt !== undefined && remaining !== undefined && amt > remaining && (
              <p className="mt-2 text-xs text-warn">Hedefi aşan kısım alınmaz; yalnızca kalan {fmtAmount(remaining)} kabul edilir.</p>
            )}
            <Button className="mt-4 w-full" disabled={tx.pending || !amt} onClick={fund}>
              {tx.pending ? "İşlem sürüyor…" : (user.allowance ?? 0n) < (amt ?? 0n) ? "Onayla ve fonla" : "Fonla"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full"
              disabled={tx.pending}
              onClick={() => run("Test mUSD", ADDR.usd!, MockUSDAbi as Abi, "faucet")}
            >
              <Droplets className="size-4" strokeWidth={1.75} /> Test {UNIT} al
            </Button>
            <p className="mt-2 text-center text-xs text-faint">
              Fonlama {fmtCountdown(Number(p.fundingDeadline) - now)} sonra kapanıyor
            </p>
          </div>
        ) : null}
        {fundingExpired && <CancelExpired onClick={() => esc("İptal", "cancelExpired")} pending={tx.pending} text="Fonlama süresi doldu ve hedefe ulaşılmadı." />}
      </>
    );
  } else if (p.state === STATE.Active) {
    body = (
      <>
        {user.isFounder && !submitExpired ? (
          <div>
            <Title icon={<FileUp />}>Kademe {Number(p.current) + 1} kanıtını gönder</Title>
            <p className="mt-1 text-[13px] text-muted">Bağlantı ve keccak256 hash&apos;i zincire yazılır.</p>
            <input
              className="mt-4 h-11 w-full rounded-2xl border border-line bg-surface px-4 text-sm outline-none transition-colors focus:border-accent"
              placeholder="https://github.com/…/commit/…"
              value={proof}
              onChange={(x) => setProof(x.target.value)}
            />
            {proofHash && <p className="mt-2 truncate font-mono text-[11px] text-muted">hash: {proofHash}</p>}
            <Button
              className="mt-4 w-full"
              disabled={tx.pending || !proofValid}
              onClick={() => esc("Kanıt gönderimi", "submitMilestone", [proofHash, proof.trim()])}
            >
              Oylamaya sun
            </Button>
            {cur && (
              <p className="mt-2 text-center text-xs text-faint">
                Son teslim: {fmtCountdown(Number(cur.submitDeadline) - now)} kaldı
              </p>
            )}
          </div>
        ) : !submitExpired ? (
          <Hint
            icon={<FileUp />}
            title="Kurucunun kanıtı bekleniyor"
            text={cur ? `Kademe ${Number(p.current) + 1} için son teslime ${fmtCountdown(Number(cur.submitDeadline) - now)} var.` : ""}
          />
        ) : null}
        {submitExpired && (
          <CancelExpired onClick={() => esc("İptal", "cancelExpired")} pending={tx.pending} text="Kurucu kademe teslim süresini kaçırdı." />
        )}
      </>
    );
  } else if (p.state === STATE.Review) {
    const isBacker = (user.contribution ?? 0n) > 0n;
    body = (
      <>
        {reviewOpen && isBacker && !user.voted ? (
          <div>
            <Title icon={<Gavel />}>Kademe {Number(p.current) + 1} için oyun</Title>
            <p className="mt-1 text-[13px] text-muted">
              Oy ağırlığın: <b className="tabular-nums text-ink">{fmtAmount(user.contribution)} {UNIT}</b>. Tek oy, geri alınamaz.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="good" disabled={tx.pending} onClick={() => esc("Onay oyu", "vote", [true])}>
                <ThumbsUp className="size-4" strokeWidth={1.75} /> Onayla
              </Button>
              <Button variant="bad" disabled={tx.pending} onClick={() => esc("Ret oyu", "vote", [false])}>
                <ThumbsDown className="size-4" strokeWidth={1.75} /> Reddet
              </Button>
            </div>
          </div>
        ) : user.voted ? (
          <Hint icon={<CircleCheck />} title="Oyun zincirde" text="Bu kademe için oyunu kullandın." />
        ) : reviewOpen ? (
          <Hint icon={<Gavel />} title="Oylama sürüyor" text={user.isFounder ? "Destekçiler kanıtını değerlendiriyor." : "Yalnızca destekçiler oy verebilir."} />
        ) : null}
        <div className="mt-4 border-t border-line pt-4">
          <Button variant="secondary" className="w-full" disabled={tx.pending || !canFinalize} onClick={() => esc("Sonuçlandırma", "finalizeMilestone")}>
            Sonuçlandır
          </Button>
          <p className="mt-2 text-center text-xs text-faint">
            {canFinalize
              ? "Herkes sonuçlandırabilir: ödeme + haklar ya da ret tek işlemde."
              : cur
                ? `Çoğunluk oluşmadı; pencere ${fmtCountdown(Number(cur.reviewEnd) - now)} sonra kapanıyor.`
                : ""}
          </p>
        </div>
      </>
    );
  } else if (p.state === STATE.Cancelled) {
    body =
      (user.refundable ?? 0n) > 0n ? (
        <div>
          <Title icon={<RotateCcw />}>İadeni al</Title>
          <p className="mt-1 text-[13px] text-muted">Proje durdu. Harcanmamış paydaki payın:</p>
          <p className="mt-3 font-display text-3xl font-medium tabular-nums tracking-[-0.03em]">
            {fmtAmount(user.refundable)} <span className="text-base text-muted">{UNIT}</span>
          </p>
          <Button className="mt-4 w-full" disabled={tx.pending} onClick={() => esc("İade", "claimRefund")}>
            İademi al
          </Button>
        </div>
      ) : user.hasRefunded ? (
        <Hint icon={<CircleCheck />} title="İaden alındı" text="Bu projedeki payın cüzdanına döndü." />
      ) : (
        <Hint icon={<Ban />} title="Proje iptal edildi" text="Bu cüzdan için iade edilecek tutar yok." />
      );
  } else if (p.state === STATE.Completed) {
    body = <Hint icon={<PartyPopper />} title="Proje tamamlandı" text="Tüm kademeler onaylandı; ödemeler ve haklar dağıtıldı." />;
  } else {
    body = <p className="text-sm text-muted">Yükleniyor…</p>;
  }

  return (
    <div className="bento p-6">
      <p className="mb-4 text-[13px] font-medium text-accent">İşlemler</p>
      {body}
    </div>
  );
}

function Title({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 font-display text-lg font-medium tracking-[-0.02em] [&>svg]:size-5 [&>svg]:stroke-[1.75] [&>svg]:text-accent">
      {icon}
      {children}
    </p>
  );
}

function Hint({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div>
      <span className="flex size-10 items-center justify-center rounded-2xl bg-sunken text-ink-2 [&>svg]:size-5 [&>svg]:stroke-[1.75]">{icon}</span>
      <p className="mt-3 font-medium">{title}</p>
      {text && <p className="mt-1 text-[13px] leading-relaxed text-muted">{text}</p>}
      {children}
    </div>
  );
}

function CancelExpired({ onClick, pending, text }: { onClick: () => void; pending: boolean; text: string }) {
  return (
    <div className="mt-4 rounded-2xl bg-warn-soft p-4">
      <p className="text-[13px] text-warn">{text} Herkes projeyi iptal edip iadeleri açabilir.</p>
      <Button variant="secondary" size="sm" className="mt-3 w-full" disabled={pending} onClick={onClick}>
        Süresi dolanı iptal et
      </Button>
    </div>
  );
}
