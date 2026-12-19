"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { encodeFunctionData, isAddress, parseEther, zeroAddress, type Address, type Hash, type Hex } from "viem";
import { useAccount, usePublicClient, useWalletClient } from "wagmi";
import { ArrowUpRight, Boxes, Check, Clock, Coins, Factory, Lock, Percent, Rocket } from "lucide-react";
import { ProjectFactoryAbi as abi } from "@/abi/v1/ProjectFactory";
import { addrUrl, monadTestnet, txUrl } from "@/lib/chain";
import { explainError } from "@/lib/errors";
import { Button, Eyebrow, IconWell } from "@/components/ui";
import { MonadMarks } from "@/components/MonadMarks";
import { Reveal } from "@/components/Reveal";
import { ActivityList } from "@/components/demo/ActivityList";
import { SignSheet, type Stage } from "@/components/demo/SignSheet";
import { WalletStrip } from "@/components/demo/WalletStrip";
import { useActivity } from "@/components/demo/useActivity";

type RecordTx = { hash: Hex; factory?: Address };
type Prepared = { label: string; next: string; to?: Address; data: Hex; gas: bigint; cost: bigint };

const STEPS = [
  { icon: Factory, title: "Ortak factory", text: "Projeleri üreten kontrat. Yerel derlemeyle aynı kodu taşıdığı zincirde doğrulanır." },
  { icon: Boxes, title: "MileStoneX A", text: "Üç fazlı ilk demo projesi. Kurucu sensin; rapor cüzdanı isteğe bağlı." },
  { icon: Boxes, title: "MileStoneX B", text: "Bağımsız ikinci proje. Ayrı kasa, ayrı durum: Monad bunları paralel işler." },
];

export function DeployPanel({ bytecode, runtime }: { bytecode: Hex; runtime: Hex }) {
  const { address, chainId } = useAccount();
  const rpc = usePublicClient({ chainId: 10143 });
  const { data: wallet } = useWalletClient();
  const [history, setHistory] = useState<RecordTx[]>([]);
  const [names, setNames] = useState<Address[]>([]);
  const [status, setStatus] = useState("");
  const [reporter, setReporter] = useState("");
  const [busy, setBusy] = useState(false);
  const [prep, setPrep] = useState<Prepared | null>(null);
  const [stage, setStage] = useState<Stage>("review");
  const [sheetError, setSheetError] = useState<string>();
  const [hash, setHash] = useState<Hash>();
  const activity = useActivity("deploy", address);
  const actId = useRef<string | undefined>(undefined);
  const key = "mx-10143-" + address + "-" + runtime.slice(-80);
  const ready = address && chainId === 10143 && wallet && rpc;
  const factory = history[0]?.factory;
  const pending = history.find((t) => !t.factory);
  // 0 = factory, 1 = project A, 2 = project B, 3 = all done
  const cur = !factory ? 0 : names.length + 1;

  useEffect(() => {
    try {
      setHistory(address ? JSON.parse(localStorage.getItem(key) || "[]") : []);
    } catch {
      setHistory([]);
    }
    setNames([]);
    setStatus("");
  }, [key, address]);
  useEffect(() => {
    if (!rpc || !factory) return;
    let live = true;
    rpc
      .readContract({ address: factory, abi, functionName: "getProjects" })
      .then((x) => {
        if (live) setNames([...x]);
      })
      .catch(() => setStatus("Projeler okunamadı. Ağı kontrol et."));
    return () => {
      live = false;
    };
  }, [factory, rpc, history]);

  const save = (list: RecordTx[]) => {
    setHistory(list);
    localStorage.setItem(key, JSON.stringify(list));
  };

  /** Wait for a receipt and verify the factory runtime code, as before. */
  async function finish(h: Hex, list: RecordTx[]) {
    if (!rpc) return;
    const receipt = await rpc.waitForTransactionReceipt({ hash: h });
    const previous = list.filter((t) => t.hash !== h);
    if (receipt.status !== "success") {
      save(previous);
      throw Error("İşlem zincirde geri alındı.");
    }
    const deployed = factory ?? receipt.contractAddress;
    if (!deployed || (await rpc.getCode({ address: deployed })) !== runtime) throw Error("Factory doğrulanamadı.");
    save([...previous, { hash: h, factory: deployed }]);
    setStatus("İşlem onaylandı. Factory kodu doğrulandı.");
  }

  /** Validate and estimate; opens the review sheet. A stuck pending tx is only re-checked. */
  async function prepare() {
    if (!ready || busy) return;
    setBusy(true);
    setStatus("");
    try {
      if ((await rpc.getChainId()) !== 10143 || (await wallet.getChainId()) !== 10143) throw Error("Monad Testnet seç.");
      if (pending) {
        setStatus("Makbuz kontrol ediliyor…");
        await finish(pending.hash, history);
        return;
      }
      let data = bytecode;
      if (factory) {
        if ((await rpc.getCode({ address: factory })) !== runtime) throw Error("Factory kodu yerel derlemeyle uyuşmuyor.");
        const projects = await rpc.readContract({ address: factory, abi, functionName: "getProjects" });
        if (projects.length !== names.length || projects.length >= 2) throw Error("Proje listesi değişti. Sayfayı yenile.");
        const end = (await rpc.getBlock()).timestamp + 7200n;
        const operator = reporter.trim() || zeroAddress;
        if (!isAddress(operator) || operator.toLowerCase() === address.toLowerCase()) throw Error("Rapor için ayrı bir adres gir veya boş bırak.");
        data = encodeFunctionData({
          abi,
          functionName: "createProject",
          args: [
            {
              founder: address,
              reporter: operator,
              name: projects.length ? "MileStoneX B" : "MileStoneX A",
              fundingDeadline: end,
              reviewWindow: 120n,
              phases: [1n, 3n, 5n].map((h, i) => ({
                target: parseEther(i ? "0.04" : "0.02"),
                minimum: parseEther(i ? "0.024" : "0.012"),
                submitDeadline: end + h * 3600n,
              })),
            },
          ],
        });
      }
      const call = { account: address, to: factory, data, value: 0n };
      const gas = ((await rpc.estimateGas(call)) * 115n) / 100n;
      const price = await rpc.getGasPrice();
      const cost = gas * price;
      if ((await rpc.getBalance({ address })) < cost) throw Error("Gas için test MON bakiyesi yetersiz.");
      const step = STEPS[cur];
      setPrep({
        label: !factory ? "Factory oluştur" : `${step.title} oluştur`,
        next: !factory ? "MileStoneX A projesini oluştur." : names.length ? "Kurulum bitti. Projeyi aç ve yatırımcı cüzdanıyla teklif ver." : "MileStoneX B projesini oluştur ya da A'yı açıp teklif sürecini dene.",
        to: factory,
        data,
        gas,
        cost,
      });
      setStage("review");
      setSheetError(undefined);
      setHash(undefined);
    } catch (err) {
      setStatus(err instanceof Error ? err.message.slice(0, 350) : "İşlem tamamlanamadı.");
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    if (!hash) return void confirm();
    const id = actId.current ?? activity.add({ label: prep?.label ?? "Dağıtım", hash });
    actId.current = id;
    setStage("pending");
    setSheetError(undefined);
    setBusy(true);
    activity.update(id, { status: "pending", error: undefined });
    try {
      await finish(hash, history);
      setStage("success");
      activity.update(id, { status: "success" });
    } catch (err) {
      const msg = err instanceof Error && /geri alındı|doğrulanamadı/.test(err.message) ? err.message : explainError(err);
      setStage("failed");
      setSheetError(msg);
      activity.update(id, { status: "failed", error: msg.slice(0, 120) });
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!prep || !ready) return;
    const id = activity.add({ label: prep.label });
    actId.current = id;
    setHash(undefined);
    setStage("signing");
    setSheetError(undefined);
    setBusy(true);
    try {
      const h = await wallet.sendTransaction({ account: address, to: prep.to, data: prep.data, value: 0n, chain: monadTestnet, gas: prep.gas });
      setHash(h);
      setStage("pending");
      activity.update(id, { hash: h, status: "pending" });
      const list = [...history, { hash: h }];
      save(list);
      await finish(h, list);
      setStage("success");
      activity.update(id, { status: "success" });
    } catch (err) {
      const msg = err instanceof Error && /geri alındı|doğrulanamadı/.test(err.message) ? err.message : explainError(err);
      setStage("failed");
      setSheetError(msg);
      activity.update(id, { status: "failed", error: msg.slice(0, 120) });
    } finally {
      setBusy(false);
    }
  }

  const doneCount = Math.min(3, (factory ? 1 : 0) + names.length);

  return (
    <div className="pb-10 pt-10 md:pt-12">
      <section className="relative isolate">
        <MonadMarks spots={[{ top: "-10%", right: "-4%", size: 200, filled: true }, { top: "60%", left: "-6%", size: 120, delay: 3 }]} />
        <div className="max-w-2xl animate-fade-up">
          <Eyebrow>Demo kurulumu · Monad Testnet 10143</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(40px,5.6vw,68px)] font-extrabold leading-[1.02] tracking-[-0.045em]">
            MilestoneX <span className="text-grad">kurulumu</span>
          </h1>
          <p className="mt-5 text-[17px] leading-[1.7] text-muted">
            Kurucu cüzdanıyla bağlan. Önce ortak factory, sonra A ve B projeleri oluşturulur. Her adım ayrı imzalanır.
            Bu adımlarda MON yatırılmaz, yalnızca ağ ücreti ödenir.
          </p>
        </div>
      </section>

      <div className="mt-8">
        <WalletStrip role={address ? { label: "Kurucu", hint: "Kurulumu yapan cüzdan projelerin kurucusu olur.", tone: "accent" } : undefined} />
      </div>

      <Reveal className="mt-6 grid gap-4 sm:grid-cols-3 sm:gap-6">
        <Fact icon={<Coins />} label="Proje başına hedef" value="0,1 MON" />
        <Fact icon={<Percent />} label="Faz eşiği" value="%60" />
        <Fact icon={<Clock />} label="İnceleme penceresi" value="120 sn" />
      </Reveal>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Reveal className="neu p-6 md:p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-bold tracking-[-0.03em]">Kurulum adımları</h2>
            <span className="text-[13px] tabular-nums text-muted">{doneCount}/3 tamam</span>
          </div>
          <ol className="relative mt-6 space-y-4">
            {STEPS.map((s, k) => {
              const done = k < cur;
              const isCur = k === cur;
              const created = k === 0 ? factory : names[k - 1];
              return (
                <li key={s.title} className={`rounded-[20px] p-5 transition-shadow ${isCur ? "border border-accent-line bg-raised shadow-[var(--shadow-soft)]" : "bg-surface"}`}>
                  <div className="flex items-start gap-4">
                    <span className={`relative grid size-10 shrink-0 place-items-center rounded-full ${done ? "bg-good text-white" : isCur ? "bg-raised text-accent shadow-[var(--shadow-soft)]" : "well text-faint"}`}>
                      {done ? <Check className="size-4" strokeWidth={3} /> : isCur ? <s.icon className="size-[18px]" strokeWidth={1.9} /> : <Lock className="size-3.5" strokeWidth={2} />}
                      {isCur && <span className="absolute inset-0 animate-ping rounded-full bg-accent/15" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-faint">Adım {k + 1}</p>
                      <p className="font-display text-[17px] font-bold tracking-[-0.01em]">{s.title}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.text}</p>
                      {created && (
                        <a href={addrUrl(created)} target="_blank" rel="noreferrer" className="hit mt-2 inline-flex items-center gap-1 font-mono text-[12px] text-accent-strong">
                          {created.slice(0, 10)}…{created.slice(-6)} <ArrowUpRight className="size-3.5" strokeWidth={2} />
                        </a>
                      )}
                      {isCur && (
                        <div className="mt-4 space-y-3">
                          {k > 0 && (
                            <label className="block text-[12px] font-medium text-muted">
                              Rapor yayımlayan ayrı cüzdan (isteğe bağlı)
                              <input
                                className="well mt-2 h-12 w-full rounded-[14px] px-4 font-mono text-[14px] outline-none ring-accent/40 transition-shadow focus:ring-2"
                                value={reporter}
                                onChange={(e) => setReporter(e.target.value)}
                                placeholder="Boşsa zincire rapor özeti yazılmaz"
                              />
                            </label>
                          )}
                          <Button disabled={!ready || busy} onClick={prepare}>
                            <Rocket className="size-4" strokeWidth={2} />
                            {busy && !prep ? "Hazırlanıyor…" : pending ? "Makbuzu kontrol et" : "Gözden geçir ve imzala"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p role="status" className="mt-5 text-[13px] text-muted">
            {!ready ? "Monad Testnet ağına geç ve cüzdanını bağla." : cur === 3 && !pending ? "Kurulum tamam. Bir projeyi açıp yatırımcı cüzdanıyla teklif ver." : status}
          </p>
          {pending && (
            <a href={txUrl(pending.hash)} target="_blank" rel="noreferrer" className="hit mt-1 inline-flex items-center gap-1 font-mono text-[12px] text-accent-strong">
              Bekleyen işlem {pending.hash.slice(0, 10)}… <ArrowUpRight className="size-3.5" strokeWidth={2} />
            </a>
          )}
        </Reveal>

        <div className="space-y-6 lg:sticky lg:top-24">
          {names.length > 0 && (
            <Reveal className="neu p-6 md:p-8">
              <p className="text-[13px] font-semibold text-muted">Oluşturulan projeler</p>
              <ul className="mt-4 space-y-3">
                {names.map((a, i) => (
                  <li key={a}>
                    <Link href={"/demo/" + a} className="neu-soft neu-hover group flex items-center gap-4 p-4">
                      <IconWell className="size-10 rounded-xl"><Boxes className="size-[18px]" strokeWidth={1.9} /></IconWell>
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-bold">MileStoneX {i ? "B" : "A"}</p>
                        <p className="truncate font-mono text-[12px] text-muted">{a}</p>
                      </div>
                      <ArrowUpRight className="size-5 text-faint transition-colors group-hover:text-accent" strokeWidth={2} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
          <ActivityList items={activity.items} />
        </div>
      </div>

      <SignSheet
        open={!!prep}
        onClose={() => setPrep(null)}
        title={prep?.label ?? ""}
        from={address}
        to={prep?.to ?? "Yeni kontrat (deploy)"}
        value={0n}
        fee={prep?.cost}
        next={prep?.next ?? ""}
        stage={stage}
        error={sheetError}
        hash={hash}
        onConfirm={stage === "failed" ? retry : confirm}
      />
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="neu-soft flex items-center gap-4 p-5">
      <IconWell className="size-10 rounded-xl [&>svg]:size-[18px] [&>svg]:stroke-[1.9]">{icon}</IconWell>
      <div>
        <p className="text-[12px] font-medium text-muted">{label}</p>
        <p className="font-display text-xl font-bold tracking-[-0.02em]">{value}</p>
      </div>
    </div>
  );
}
