"use client";
import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { formatEther, parseEther, isAddress, keccak256, stringToHex, zeroAddress, zeroHash, type Abi, type Address } from "viem";
import { useAccount, useReadContracts } from "wagmi";
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, FileCheck2, Flag, HandCoins, Lock, ShieldAlert, Sparkles } from "lucide-react";
import { MilestoneEscrowAbi as abi } from "@/abi/v1/MilestoneEscrow";
import { ProjectRightsAbi } from "@/abi/v1/ProjectRights";
import { Badge, Button, IconWell } from "@/components/ui";
import { CountUp, Meter, Ring } from "@/components/charts";
import { MonadMarks } from "@/components/MonadMarks";
import { Reveal } from "@/components/Reveal";
import { ReviewNotice } from "@/components/project/ReviewNotice";
import { OfferInbox } from "@/components/demo/OfferInbox";
import { ExitSimulator } from "@/components/project/ExitSimulator";
import { ActivityList } from "@/components/demo/ActivityList";
import { SignSheet } from "@/components/demo/SignSheet";
import { WalletStrip, type Role } from "@/components/demo/WalletStrip";
import { useActivity } from "@/components/demo/useActivity";
import { useSign } from "@/components/demo/useSign";
import { useNow } from "@/lib/useNow";
import { addrUrl } from "@/lib/chain";

const STATES: { label: string; tone: "accent" | "neutral" | "warn" | "good" | "bad"; text: string }[] = [
  { label: "Fonlama", tone: "accent", text: "Yatırımcılar teklif verir, kurucu kabul eder, kabul edilen pay yatırılır." },
  { label: "Çalışma", tone: "neutral", text: "Kurucu güncel fazın kanıtını teslim tarihinden önce gönderir." },
  { label: "İnceleme", tone: "warn", text: "Her yatırımcı kendi payı için onay ya da ret verir. Pencere süreyle sınırlı." },
  { label: "Tamamlandı", tone: "good", text: "Tüm fazlar kapandı. Onaylanan paylar kurucuya aktarılabilir." },
  { label: "İptal edildi", tone: "bad", text: "Kesinleşmemiş paylar yatırımcılara iade edilebilir." },
];
const query = { refetchInterval: 4000, retry: false } as const;
const toN = (v?: bigint) => (v === undefined ? 0 : Number(formatEther(v)));
const mon = (v?: bigint) =>
  v === undefined ? "…" : `${Number(formatEther(v)).toLocaleString("tr-TR", { maximumFractionDigits: 6 })} MON`;
const date = (n: bigint) => new Date(Number(n) * 1000).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
const input = "well mt-2 h-12 w-full rounded-[14px] px-4 text-[15px] outline-none ring-accent/40 transition-shadow focus:ring-2";

export function NativeProject({ escrow }: { escrow: Address }) {
  const { address, chainId } = useAccount();
  const now = BigInt(useNow());
  const [lookup, setLookup] = useState("");
  const [values, setValues] = useState(["0.002", "0.004", "0.004"]);
  const [units, setUnits] = useState("100");
  const [uri, setUri] = useState("");
  const [digest, setDigest] = useState("");
  const [reason, setReason] = useState("Eksik teslim");
  const [error, setError] = useState("");
  const [inboxFailed, setInboxFailed] = useState(false);
  const onInboxFail = useCallback(() => setInboxFailed(true), []);
  const e = { address: escrow, abi, chainId: 10143 } as const;
  const core = useReadContracts({
    contracts: [
      { ...e, functionName: "name" }, { ...e, functionName: "founder" }, { ...e, functionName: "state" },
      { ...e, functionName: "currentMilestone" }, { ...e, functionName: "fundingDeadline" },
      { ...e, functionName: "totalFunded" }, { ...e, functionName: "totalReleased" }, { ...e, functionName: "rights" },
      { ...e, functionName: "reporter" }, { ...e, functionName: "totalPenalties" }, { ...e, functionName: "feesClaimed" },
      { ...e, functionName: "totalRefunded" }, { ...e, functionName: "milestoneCount" },
    ],
    query,
  });
  const d = core.data;
  const founder = d?.[1].result, state = d?.[2].result, i = d?.[3].result ?? 0n;
  const same = (x?: string, y?: string) => !!x && !!y && x.toLowerCase() === y.toLowerCase();
  const owner = same(address, founder);
  const who = owner ? (isAddress(lookup) ? lookup : zeroAddress) : address ?? zeroAddress;
  const details = useReadContracts({
    contracts: [
      { ...e, functionName: "agreements", args: [who] }, { ...e, functionName: "getTranches", args: [who] },
      { ...e, functionName: "refundableOf", args: [who] }, { ...e, functionName: "withdrawalQuote", args: [who] },
      { chainId: 10143, abi: ProjectRightsAbi, address: d?.[7].result ?? zeroAddress, functionName: "balanceOf", args: [who] },
      { ...e, functionName: "getMilestone", args: [i] },
    ],
    query: { ...query, enabled: !!d?.[7].result },
  });
  const phases = useReadContracts({
    contracts: [0n, 1n, 2n].flatMap((n) => [
      { ...e, functionName: "getMilestone", args: [n] } as const,
      { ...e, functionName: "approved", args: [who, n] } as const,
      { ...e, functionName: "settled", args: [who, n] } as const,
    ]),
    query,
  });
  const activity = useActivity(escrow, address);
  const sign = useSign({
    contract: escrow,
    abi: abi as Abi,
    account: address,
    activity,
    onDone: () => Promise.all([core.refetch(), details.refetch(), phases.refetch()]),
  });

  const a = details.data?.[0].result, parts = details.data?.[1].result, refund = details.data?.[2].result;
  const quote = details.data?.[3].result, current = details.data?.[5].result;
  if (!d || !founder || state === undefined || !current || !a || d[12].result !== 3n)
    return (
      <div className="py-16">
        <div className="neu mx-auto max-w-xl p-8 text-center">
          <p className="font-display text-xl font-bold">Proje okunuyor…</p>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Üç fazlı demo projesi zincirden yükleniyor. Veri gelmezse adresi ve Monad Testnet bağlantısını kontrol et.
          </p>
        </div>
      </div>
    );

  const end = d[4].result ?? 0n;
  const ok = !!address && chainId === 10143 && !sign.busy;
  const open = state === 0 && now < end;
  const reviewing = state === 2 && now < current.reviewEnd;
  const active = a[8] && !a[9];
  const offered = a[0] !== zeroHash;
  const reporter = d[8].result;
  const role: Role | undefined = !address
    ? undefined
    : owner
      ? { label: "Kurucu", hint: "Teklifleri kabul eder, kanıt gönderir, ödemeyi alır.", tone: "accent" }
      : same(address, reporter)
        ? { label: "Rapor yayıncısı", hint: "Yalnızca inceleme raporunun özetini zincire yazar.", tone: "warn" }
        : { label: "Yatırımcı", hint: "Kendi payını teklif eder, yatırır ve her fazda kendisi onaylar.", tone: "good" };

  const ask = (label: string, functionName: string, args: readonly unknown[] = [], value: bigint | undefined, next: string) => {
    if (!ok) return;
    setError("");
    sign.open({ label, functionName, args, value, next });
  };
  const action = (label: string, fn: string, args: readonly unknown[], next: string, opts: { value?: bigint; variant?: "primary" | "secondary" | "good" | "bad" } = {}) => (
    <Button variant={opts.variant} className="w-full" disabled={!ok} onClick={() => ask(label, fn, args, opts.value, next)}>
      {label}
    </Button>
  );
  function propose() {
    if (!values.every((v) => /^\d+(\.\d{1,18})?$/.test(v)) || !/^\d+$/.test(units) || Number(units) > 10000)
      return setError("MON tutarlarını noktayla ve hak birimini 0–10000 arasında tam sayı olarak gir.");
    const amounts = values.map((v) => parseEther(v));
    if (!amounts.some((x) => x > 0n)) return setError("En az bir faza tutar gir.");
    return ask("Teklif gönder", "offer", [amounts, Number(units), end], undefined,
      "Kurucunun teklifini kabul etmesini bekle. Kabul edilince payını bu sayfadan yatırırsın.");
  }

  const target = [0, 1, 2].reduce((s, k) => {
    const m = phases.data?.[3 * k].result;
    return s + (m && typeof m === "object" ? m.target : 0n);
  }, 0n);
  const funded = d[5].result ?? 0n;
  const fundedPct = target ? Math.min(100, Number((funded * 10000n) / target) / 100) : 0;
  const st = STATES[state];
  const offerTotal = (() => {
    try { return values.reduce((s, v) => s + parseEther(v || "0"), 0n); } catch { return undefined; }
  })();

  // Everything the connected wallet can do right now, in the order the flow happens.
  const steps: ReactNode[] = [];
  if (open && !owner && !a[7])
    steps.push(
      <Step key="offer" icon={<HandCoins />} title="Teklif ver" text={`Faz başına yatırmak istediğin MON'u ve karşılığında istediğin hak birimini yaz. Teklif ${date(end)} tarihinde sona erer.`}>
        <div className="grid grid-cols-3 gap-3">
          {values.map((v, k) => (
            <label key={k} className="text-[12px] font-medium text-muted">
              Faz {k + 1}
              <input inputMode="decimal" className={input} value={v} onChange={(ev) => setValues(values.map((x, j) => (j === k ? ev.target.value.replace(",", ".") : x)))} aria-label={`Faz ${k + 1} MON`} />
            </label>
          ))}
        </div>
        <label className="mt-3 block text-[12px] font-medium text-muted">
          Hak birimi (10.000 üzerinden)
          <input inputMode="numeric" className={input} value={units} onChange={(ev) => setUnits(ev.target.value)} />
        </label>
        <p className="mt-3 flex justify-between text-[13px] text-muted">
          <span>Toplam pay</span>
          <span className="font-display font-bold text-ink">{offerTotal === undefined ? "—" : mon(offerTotal)}</span>
        </p>
        <p className="mt-1 text-[12px] text-muted">Teklif MON göndermez; yalnızca ağ ücreti ödenir.</p>
        <Button className="mt-4 w-full" disabled={!ok} onClick={propose}>Teklifi gözden geçir</Button>
      </Step>,
    );
  if (state === 0 && (owner || !open) && funded > 0n && now <= current.submitDeadline)
    steps.push(<Step key="start" icon={<Flag />} title="Fonlamayı kapat" text="Yatırılan paylar kilitlenir, ilk faz çalışması başlar.">{action("Fonlamayı kapat ve başlat", "start", [], "Kurucu ilk fazın kanıtını göndersin.")}</Step>);
  if (state === 1 && owner && now <= current.submitDeadline)
    steps.push(
      <Step key="submit" icon={<FileCheck2 />} title={`Faz ${Number(i) + 1} kanıtını gönder`} text={`GitHub commit ya da demo bağlantısı. Son tarih ${date(current.submitDeadline)}.`}>
        <input className={input} type="url" placeholder="https://github.com/…/commit/…" value={uri} onChange={(ev) => setUri(ev.target.value.trim())} aria-label="Kanıt bağlantısı" />
        <div className="mt-3">
          {/^https:\/\/[^\s]+$/.test(uri) ? action("İncelemeyi başlat", "submitMilestone", [keccak256(stringToHex(uri)), uri], "İnceleme penceresi açıldı. Yatırımcılar kendi paylarını onaylar ya da reddeder.")
            : <p className="text-[12px] text-muted">https ile başlayan bir bağlantı gir.</p>}
        </div>
      </Step>,
    );
  if (reviewing && same(address, reporter) && current.reportHash === zeroHash)
    steps.push(
      <Step key="report" icon={<Sparkles />} title="Rapor özetini yaz" text="Rapor yalnızca bilgi verir; kimsenin kararını değiştirmez.">
        <input className={input} placeholder="Rapor SHA-256 · 0x…" value={digest} onChange={(ev) => setDigest(ev.target.value.trim())} aria-label="Rapor özeti" />
        {/^0x[0-9a-f]{64}$/i.test(digest) && <div className="mt-3">{action("Rapor özetini kaydet", "publishReport", [i, current.evidenceHash, digest], "Rapor özeti zincirde. Yatırımcılar kararlarını verebilir.")}</div>}
      </Step>,
    );
  if (reviewing && active && !owner && a[4] === i)
    steps.push(
      <Step key="decide" icon={<Check />} title={`Faz ${Number(i) + 1} için kararın`} text={`Kanıtı incele, sonra yalnızca kendi payın için karar ver. Pencere ${date(current.reviewEnd)} tarihinde kapanır.`}>
        <div className="space-y-3">
          {action(`${mon(parts?.[Number(i)])} onayla`, "approve", [i], "İnceleme bitince 'Fazı sonuçlandır', ardından 'Kurucuya aktar'.", { variant: "good" })}
          <div className="well rounded-[16px] p-3">
            <label className="text-[12px] font-medium text-muted">
              Ret nedeni
              <select className="mt-1 h-11 w-full rounded-[12px] bg-raised px-3 text-[14px] outline-none" value={reason} onChange={(ev) => setReason(ev.target.value)}>
                <option>Eksik teslim</option><option>Hedef değişti</option><option>Kanıt yetersiz</option>
              </select>
            </label>
            <Button variant="bad" className="mt-3 w-full" disabled={!ok} onClick={() => ask("Reddet ve ayrıl", "reject", [i, keccak256(stringToHex(reason))], undefined, "Kalan payın iade için ayrıldı. 'İade al' ile cüzdanına çek.")}>
              Reddet ve ayrıl
            </Button>
            <p className="mt-2 text-[12px] text-muted">Ret kesintisizdir: kesinleşmemiş payının tamamı iade edilir.</p>
          </div>
        </div>
      </Step>,
    );
  if (state === 2 && !reviewing)
    steps.push(<Step key="finalize" icon={<Flag />} title="Fazı sonuçlandır" text="İnceleme süresi doldu. Herkes sonuçlandırabilir.">{action("Fazı sonuçlandır", "finalizeMilestone", [], "Eşik sağlandıysa onaylı paylar 'Kurucuya aktar' ile ödenir; sağlanmadıysa iade açılır.")}</Step>);
  if (state < 2 && now > current.submitDeadline)
    steps.push(<Step key="expire" icon={<ShieldAlert />} title="Süre aşıldı" text="Kurucu teslim tarihini kaçırdı. Herkes iptali kaydedebilir.">{action("Süre aşımını kaydet", "cancelExpired", [], "Proje iptal edildi. Yatırımcılar kalan paylarını 'İade al' ile çekebilir.")}</Step>);
  if (!owner && refund !== undefined && refund > 0n)
    steps.push(<Step key="refund" icon={<HandCoins />} title="İaden hazır" text="Kesinleşmemiş payın kesintisiz olarak cüzdanına döner.">{action(`${mon(refund)} iade al`, "claimRefund", [], "MON cüzdanına döndü.", { variant: "good" })}</Step>);
  if (owner && d[9].result !== d[10].result)
    steps.push(<Step key="fees" icon={<HandCoins />} title="Kesintiler" text="Gönüllü çıkışlardan kesilen tutar kurucuya aittir.">{action("Kesintileri al", "claimFees", [], "Kesintiler kurucu cüzdanına geçti.")}</Step>);

  const exitQuote = !owner && quote && quote[0] > 0n;

  return (
    <div className="pb-10 pt-10 md:pt-12">
      <Link href="/demo" className="hit group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink">
        <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.75} /> Kurulum
      </Link>

      <header className="mt-6 animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={st.tone}>{st.label}</Badge>
          <Badge>Faz {Math.min(Number(i) + 1, 3)}/3</Badge>
          <Badge tone="accent">Native MON</Badge>
        </div>
        <h1 className="mt-5 font-display text-[clamp(40px,5.6vw,68px)] font-extrabold leading-[1.02] tracking-[-0.045em]">{d[0].result}</h1>
        <p className="mt-3 max-w-2xl text-[16px] leading-[1.65] text-muted">{st.text}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <ExtLink href={addrUrl(escrow)}>Escrow kontratı</ExtLink>
          <a href="#ai-inceleme" className="font-semibold text-accent-strong hover:underline">AI incelemesi ↓</a>
          <ExtLink href={addrUrl(founder)}>Kurucu {founder.slice(0, 6)}…{founder.slice(-4)}</ExtLink>
        </div>
      </header>

      <div className="mt-8">
        <WalletStrip role={role} />
        {address && chainId !== 10143 && <p className="mt-3 text-[13px] text-warn">MetaMask&apos;te Monad Testnet ağına geç; işlemler ancak o zaman açılır.</p>}
      </div>

      <Reveal className="neu relative isolate mt-6 overflow-hidden p-6 md:p-10">
        <MonadMarks spots={[{ top: "-30%", right: "-6%", size: 220, filled: true }]} />
        <div className="grid items-center gap-8 md:grid-cols-[auto_1fr] md:gap-12">
          <Ring value={fundedPct} size={180} sub="hedefe ulaştı" />
          <div>
            <dl className="grid gap-6 sm:grid-cols-3 sm:gap-8">
              <Figure label="Yatırılan" value={toN(funded)} sub={`/ ${mon(target)}`} />
              <Figure label="Kurucuya ödenen" value={toN(d[6].result)} sub="MON" tone="good" />
              <Figure label="İade edilen" value={toN(d[11].result)} sub="MON" />
            </dl>
            <Meter value={fundedPct} className="mt-8" />
            <p className="mt-2 text-[12px] text-muted">Fonlama son tarihi {date(end)}</p>
          </div>
        </div>
      </Reveal>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Reveal className="neu p-6 md:p-8">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-bold tracking-[-0.03em]">Fazlar</h2>
              <span className="text-[13px] text-muted">Eşik dolmazsa faz ödenmez</span>
            </div>
            <ol className="mt-6 space-y-4">
              {[0, 1, 2].map((k) => {
                const m = phases.data?.[3 * k].result;
                if (!m || typeof m !== "object") return null;
                const isCur = BigInt(k) === i && state < 3;
                const done = BigInt(k) < i || state === 3;
                const payable = m.approved >= m.minimum && phases.data?.[3 * k + 1].result === true && phases.data?.[3 * k + 2].result === false;
                const pctA = m.target ? Number((m.approved * 10000n) / m.target) / 100 : 0;
                const pctMin = m.target ? Number((m.minimum * 10000n) / m.target) / 100 : 0;
                return (
                  <li key={k} className={`rounded-[20px] p-5 transition-shadow ${isCur ? "border border-accent-line bg-raised shadow-[var(--shadow-soft)]" : "bg-surface"}`}>
                    <div className="flex items-center gap-4">
                      <Node done={done} current={isCur} />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[17px] font-bold tracking-[-0.01em]">
                          Faz {k + 1} {isCur && <span className="ml-1 text-[12px] font-semibold text-accent-strong">· Güncel</span>}
                        </p>
                        <p className="text-[12px] text-muted">Teslim {date(m.submitDeadline)}</p>
                      </div>
                      <p className="text-right font-display font-bold tabular-nums">{mon(m.target)}</p>
                    </div>
                    <Meter value={pctA} mark={pctMin} tone={m.approved >= m.minimum && m.approved > 0n ? "good" : "accent"} height={8} className="mt-4" />
                    <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[12px] text-muted">
                      <span>Onaylanan <b className="font-semibold text-ink-2">{mon(m.approved)}</b></span>
                      <span>Eşik {mon(m.minimum)}</span>
                    </div>
                    {(parts?.length === 3 || payable || (isCur && state === 2 && current.evidenceURI)) && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        {parts?.length === 3 ? <p className="text-[13px] text-muted">{owner ? "Seçili yatırımcının payı" : "Senin payın"} <b className="font-semibold text-ink">{mon(parts[k])}</b></p> : <span />}
                        {isCur && state === 2 && current.evidenceURI && (
                          <a href={current.evidenceURI} target="_blank" rel="noreferrer" className="hit inline-flex items-center gap-1 text-[13px] font-semibold text-accent-strong">
                            Kanıtı aç <ArrowUpRight className="size-3.5" strokeWidth={2} />
                          </a>
                        )}
                        {payable && (
                          <Button size="sm" variant="secondary" disabled={!ok} onClick={() => ask("Kurucuya aktar", "settle", [who, BigInt(k)], undefined, "Ödeme kurucuya geçti, haklar aynı işlemde güncellendi.")}>
                            Kurucuya aktar
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </Reveal>

          <ReviewNotice escrow={escrow} phase={i} />

          <Reveal className="neu p-6 md:p-8">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-warn-soft text-warn"><ShieldAlert className="size-[18px]" strokeWidth={1.9} /></span>
              <p className="font-display text-lg font-bold tracking-[-0.02em]">Kurallar</p>
            </div>
            <ul className="mt-5 space-y-3 text-[13px] leading-relaxed text-muted">
              <li><b className="font-semibold text-ink-2">Bireysel onay:</b> Her yatırımcı yalnızca kendi payı için karar verir. Eşik dolmazsa faz ödenmez.</li>
              <li><b className="font-semibold text-ink-2">Gönüllü çıkış:</b> Kesinleşmemiş bakiyeden faz sırasıyla %5, %3, %1 kesilir. Ret ve korumalı iadeler kesintisizdir.</li>
              <li><b className="font-semibold text-ink-2">Manuel imza:</b> Her işlem MetaMask&apos;te senin onayınla gönderilir.</li>
              <li><b className="font-semibold text-ink-2">Testnet:</b> Haklar devredilemez test birimleridir; hisse ya da getiri vaadi değildir.</li>
            </ul>
          </Reveal>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <Reveal className="neu p-6 md:p-8">
            <p className="text-[13px] font-semibold text-muted">Sıradaki adımın</p>
            {!address || chainId !== 10143 ? (
              <p className="mt-3 text-[14px] leading-relaxed text-muted">MetaMask ile Monad Testnet ağına bağlan. Rolün ve yapabileceğin işlemler burada görünür.</p>
            ) : steps.length === 0 && !exitQuote ? (
              <div className="mt-4">
                <IconWell><Lock className="size-5" strokeWidth={1.9} /></IconWell>
                <p className="mt-4 font-display font-bold">Şu an senden beklenen işlem yok</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{st.text}</p>
              </div>
            ) : (
              <div className="mt-4 space-y-6 divide-line [&>*+*]:border-t [&>*+*]:pt-6">{steps}</div>
            )}
            {exitQuote && quote && (
              <details className="group mt-6 border-t border-line pt-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ink-2">
                  Gönüllü ayrıl · kesinti {mon(quote[1])}
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" strokeWidth={2} />
                </summary>
                <div className="mt-3">{action(`${mon(quote[0])} al ve ayrıl`, "withdraw", [i], "Kesinti sonrası tutar cüzdanına döndü.", { variant: "secondary" })}</div>
              </details>
            )}
            {owner && state < 3 && (
              <details className="group mt-6 border-t border-line pt-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-bad">
                  Projeyi sonlandır
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" strokeWidth={2} />
                </summary>
                <p className="mt-2 text-[12px] text-muted">Geri alınamaz. Yatırımcılar kesinleşmemiş paylarını iade alır.</p>
                <div className="mt-3">{action("Projeyi kalıcı olarak durdur", "stop", [], "Proje durdu. Yatırımcılar kalan paylarını iade alabilir.", { variant: "bad" })}</div>
              </details>
            )}
            {error && <p role="alert" className="mt-4 rounded-[14px] bg-bad-soft px-4 py-3 text-[13px] text-bad">{error}</p>}
          </Reveal>

          {(owner || offered) && (
            <Reveal className="neu p-6 md:p-8">
              <p className="text-[13px] font-semibold text-muted">{owner ? "Yatırımcı anlaşması" : "Senin anlaşman"}</p>
              {owner && open && !inboxFailed && (
                <OfferInbox
                  escrow={escrow}
                  fromSeconds={Number(end) - 7200 - 600}
                  now={Number(now)}
                  canAccept={ok}
                  onFail={onInboxFail}
                  onAccept={(o) => {
                    setLookup(o.investor);
                    ask("Teklifi kabul et", "accept", [o.investor, o.id], undefined, "Yatırımcı artık payını yatırabilir. Fonlama bitince 'Fonlamayı kapat ve başlat'.");
                  }}
                />
              )}
              {owner && (
                <label className="mt-3 block text-[12px] font-medium text-muted">
                  {inboxFailed || !open ? "İncelenecek yatırımcı adresi" : "Ya da adresle ara"}
                  <input className={input} placeholder="0x…" value={lookup} onChange={(ev) => setLookup(ev.target.value.trim())} />
                </label>
              )}
              {offered ? (
                <>
                  <AgreementSteps offered accepted={a[7]} funded={a[8]} exited={a[9]} />
                  <dl className="mt-5 space-y-2 text-[13px]">
                    <Line label="Yatırımcı" value={`${who.slice(0, 8)}…${who.slice(-6)}`} mono />
                    <Line label="Toplam pay" value={mon(a[1])} strong />
                    <Line label="Hak birimi" value={`${a[6]} / 10.000`} />
                    <Line label="Kazanılan hak" value={String(details.data?.[4].result ?? 0n)} />
                    <Line label="Son fonlama" value={date(a[5])} />
                  </dl>
                  <div className="mt-5 space-y-3">
                    {owner && open && !a[7] && now < a[5] && parts?.length === 3 &&
                      action("Koşulları kabul et", "accept", [who, a[0]], "Yatırımcı artık payını yatırabilir. Fonlama bitince 'Fonlamayı kapat ve başlat'.")}
                    {!owner && open && a[7] && !a[8] && now < a[5] &&
                      action(`${mon(a[1])} yatır`, "fund", [], "Payın kasada kilitli. Kurucu kanıt gönderince faz incelemesinde onay vereceksin.", { value: a[1] })}
                    {!a[8] && (!open || now >= a[5]) &&
                      action("Rezervasyonu kaldır", "expireOffer", [who], "Rezervasyon kaldırıldı; yeni teklif verilebilir.", { variant: "secondary" })}
                  </div>
                </>
              ) : (
                owner && <p className="mt-3 text-[13px] text-muted">{isAddress(lookup) ? "Bu adresin teklifi yok." : "Teklifini görmek istediğin yatırımcının adresini gir."}</p>
              )}
            </Reveal>
          )}

          {!owner && <ExitSimulator />}
          <ActivityList items={activity.items} />
        </div>
      </div>

      <SignSheet
        open={!!sign.req}
        onClose={sign.close}
        title={sign.req?.label ?? ""}
        from={address}
        to={escrow}
        value={sign.req?.value}
        fee={sign.fee}
        feeError={sign.feeError}
        next={sign.req?.next ?? ""}
        stage={sign.stage}
        error={sign.error}
        hash={sign.hash}
        onConfirm={sign.confirm}
      />
    </div>
  );
}

function Step({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <IconWell className="size-10 rounded-xl [&>svg]:size-[18px] [&>svg]:stroke-[1.9]">{icon}</IconWell>
        <div>
          <p className="font-display font-bold tracking-[-0.01em]">{title}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{text}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function AgreementSteps({ offered, accepted, funded, exited }: { offered: boolean; accepted: boolean; funded: boolean; exited: boolean }) {
  const list = [
    { label: "Teklif", on: offered },
    { label: "Kabul", on: accepted },
    { label: "Fonlandı", on: funded },
    { label: exited ? "Ayrıldı" : "Kilitli", on: funded },
  ];
  const reached = list.filter((s) => s.on).length;
  return (
    <div className="relative mt-5">
      <span aria-hidden className="well absolute left-3 right-3 top-[11px] h-1 rounded-full">
        <span className="block h-full rounded-full bg-[linear-gradient(90deg,var(--color-indigo),var(--color-accent))] transition-[width] duration-700 ease-[var(--ease-soft)]" style={{ width: `${(Math.max(0, reached - 1) / 3) * 100}%` }} />
      </span>
      <ol className="relative grid grid-cols-4">
        {list.map((s) => (
          <li key={s.label} className="flex flex-col items-center gap-2">
            <span className={`grid size-6 place-items-center rounded-full transition-colors ${s.on ? (exited && s.label === "Ayrıldı" ? "bg-bad text-white" : "bg-accent text-white") : "bg-raised shadow-[var(--shadow-soft)]"}`}>
              {s.on && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className={`text-[11px] font-semibold ${s.on ? "text-ink" : "text-faint"}`}>{s.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Node({ done, current }: { done: boolean; current: boolean }) {
  const base = "relative grid size-9 shrink-0 place-items-center rounded-full";
  if (done) return <span className={`${base} bg-good text-white shadow-[0_6px_14px_-6px_rgb(18_160_107/0.6)]`}><Check className="size-4" strokeWidth={3} /></span>;
  if (current)
    return (
      <span className={`${base} bg-raised shadow-[var(--shadow-soft)]`}>
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
        <span className="size-3 rounded-full bg-accent" />
      </span>
    );
  return <span className={`${base} well text-faint`}><Lock className="size-3.5" strokeWidth={2} /></span>;
}

function Figure({ label, value, sub, tone }: { label: string; value: number; sub: string; tone?: "good" }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-muted">{label}</dt>
      <dd className={`mt-2 font-display text-[30px] font-bold leading-none tracking-[-0.04em] ${tone === "good" ? "text-good" : ""}`}>
        <CountUp value={value} decimals={value && value < 1 ? 3 : 0} />
      </dd>
      <p className="mt-2 text-[13px] text-muted">{sub}</p>
    </div>
  );
}

function Line({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={`${mono ? "font-mono text-[12px]" : ""} ${strong ? "font-display font-bold text-ink" : "font-semibold text-ink-2"}`}>{value}</dd>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 transition-colors hover:text-accent">
      {children}
      <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" strokeWidth={2} />
    </a>
  );
}
