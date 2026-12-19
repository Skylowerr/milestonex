"use client";
import { useState } from "react";
import Link from "next/link";
import type { Abi, Hash } from "viem";
import { useConnect } from "wagmi";
import { ArrowUpRight, ExternalLink, Gavel, LoaderCircle, RotateCcw, Wallet } from "lucide-react";
import { txUrl } from "@/lib/chain";
import { MilestoneEscrowAbi } from "@/lib/contracts";
import { fmtAmount, fmtUnits, STATE_TR, UNIT } from "@/lib/labels";
import { useTx } from "@/lib/tx";
import { useDirectory, usePositions } from "@/lib/useDirectory";
import { projectTitle, shortWallet } from "@/lib/projectPresentation";
import { Reveal } from "@/components/Reveal";
import { SectionHead } from "@/components/SectionHead";
import { Badge, Button } from "@/components/ui";

export default function Portfolio() {
  const dir = useDirectory();
  const { address, positions, refetch } = usePositions(dir.items);
  const { connect, connectors } = useConnect();
  const tx = useTx();
  const [claiming, setClaiming] = useState<{ escrow: `0x${string}`; hash: Hash } | null>(null);
  const [pulsedEscrow, setPulsedEscrow] = useState<string | null>(null);

  const backed = positions.filter((x) => (x.contribution ?? 0n) > 0n);
  const founded = positions.filter((x) => x.isFounder);
  const totalIn = backed.reduce((a, x) => a + (x.contribution ?? 0n), 0n);
  const totalRefundable = backed.reduce((a, x) => a + (x.refundable ?? 0n), 0n);
  const pendingVotes = backed.filter((x) => x.project.state === 2 && !x.voted && !x.exited).length;
  const withRights = positions.filter((x) => (x.rights ?? 0n) > 0n).length;

  async function claim(escrow: `0x${string}`) {
    if (!address) return;
    try {
      await tx.send({
        address: escrow,
        abi: MilestoneEscrowAbi as Abi,
        functionName: "claimRefund",
        account: address,
        label: "İade",
        onHash: (h) => setClaiming({ escrow, hash: h }),
      });
      setClaiming(null);
      setPulsedEscrow(escrow);
      setTimeout(() => setPulsedEscrow((cur) => (cur === escrow ? null : cur)), 1900);
    } catch {
      setClaiming(null);
    } finally {
      await Promise.all([refetch(), dir.refetch()]);
    }
  }

  return (
    <div className="pb-10 pt-12 md:pt-16">
      <SectionHead
        level={1}
        eyebrow="Portföy"
        lines={["Hesabım ve", <span key="2" className="text-grad">portföyüm.</span>]}
        lede="Katkın, kazandığın proje hakları ve iade edilebilir tutarlar doğrudan Monad Testnet üzerinden okunur."
      />

      {!address ? (
        <Reveal className="mt-10">
          <div className="neu flex flex-col items-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-raised text-accent shadow-[var(--shadow-soft)]">
              <Wallet className="size-6" strokeWidth={1.6} />
            </span>
            <p className="mt-4 font-medium">Canlı portföyünü görmek için cüzdan bağla</p>
            <p className="mt-1.5 max-w-md text-sm text-muted">
              Kurucusu olduğun projeler ve yatırım yaptığın projeler bu cüzdanın zincir kayıtlarına göre gösterilir.
            </p>
            <Button className="mt-5" onClick={() => connect({ connector: connectors[0] })}>
              Cüzdan bağla
            </Button>
          </div>
        </Reveal>
      ) : (
        <>
          <Reveal className="mt-10">
            <div className="neu mb-5 flex flex-wrap items-center justify-between gap-3 p-5">
              <div><p className="text-xs text-muted">Bağlı cüzdan</p><p className="mt-1 font-mono font-semibold">{shortWallet(address)}</p></div>
              <div className="flex flex-wrap gap-2"><Badge tone="good">{founded.length} kurucu projesi</Badge><Badge tone="accent">{backed.length} yatırım</Badge></div>
            </div>
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              <Tile label={`Toplam katkı (${UNIT})`} value={fmtAmount(totalIn)} />
              <Tile label="Hak birimi olan proje" value={String(withRights)} />
              <Tile label="Karar bekleyen aşama" value={String(pendingVotes)} tone={pendingVotes ? "warn" : undefined} />
              <Tile label={`İade edilebilir (${UNIT})`} value={fmtAmount(totalRefundable)} tone={totalRefundable ? "good" : undefined} />
            </dl>
          </Reveal>

          <Reveal className="mt-8">
            <h2 className="mb-4 font-display text-xl font-bold">Yatırımlarım</h2>
            <div className="neu overflow-hidden px-6 md:px-8">
              <div className="hidden grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr] gap-4 border-b border-line py-5 text-[12px] font-semibold text-muted md:grid">
                <span>Proje</span>
                <span className="text-right">Katkın</span>
                <span className="text-right">Hak birimin</span>
                <span className="text-right">İade edilebilir</span>
                <span className="text-right">Hızlı işlem</span>
              </div>
              {backed.length === 0 ? (
                <p className="py-12 text-sm text-muted">
                  Henüz bir projeyi desteklemedin.{" "}
                  <Link href="/projeler" className="hit font-medium text-accent hover:text-accent-strong">
                    Projelere göz at
                  </Link>
                </p>
              ) : (
                <ul>
                  {backed.map((x) => {
                    const st = x.project.state !== undefined ? STATE_TR[x.project.state] : undefined;
                    const refundable = x.refundable ?? 0n;
                    const isClaiming = claiming?.escrow === x.project.address;
                    const isPulsed = pulsedEscrow === x.project.address;
                    return (
                      <li
                        key={x.project.address}
                        className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-line py-5 transition-colors last:border-b-0 md:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr] ${
                          isPulsed ? "pulse-confirm rounded-2xl px-2" : ""
                        }`}
                      >
                        <Link href={`/p/${x.project.address}`} className="group col-span-2 md:col-span-1">
                          <p className="flex items-center gap-1 font-medium">
                            {projectTitle(x.project.name)}
                            <ArrowUpRight className="size-4 text-faint transition-all group-hover:text-accent" strokeWidth={1.75} />
                          </p>
                          {st && <Badge tone={st.tone} className="mt-1">{st.label}</Badge>}
                        </Link>
                        <Num label="Katkın" value={`${fmtAmount(x.contribution)} ${UNIT}`} />
                        <Num label="Hak birimin" value={fmtUnits(x.rights)} />
                        <Num label="İade edilebilir" value={refundable ? `${fmtAmount(refundable)} ${UNIT}` : x.hasRefunded ? "Alındı" : "—"} />
                        <div className="col-span-2 flex flex-col items-end gap-1.5 md:col-span-1">
                          {isClaiming ? (
                            <>
                              <Button size="sm" variant="secondary" disabled>
                                <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} /> İade çekiliyor…
                              </Button>
                              <a
                                href={txUrl(claiming.hash)}
                                target="_blank"
                                rel="noreferrer"
                                className="hit inline-flex items-center gap-1 text-[11px] font-semibold text-accent-strong hover:text-accent"
                              >
                                Explorer <ExternalLink className="size-3" strokeWidth={2} />
                              </a>
                            </>
                          ) : refundable > 0n ? (
                            <Button size="sm" disabled={tx.pending} onClick={() => claim(x.project.address)}>
                              <RotateCcw className="size-3.5" strokeWidth={2} /> İademi al
                            </Button>
                          ) : x.project.state === 2 && !x.voted && !x.exited ? (
                            <Link href={`/p/${x.project.address}`}>
                              <Button size="sm" variant="secondary">
                                <Gavel className="size-3.5" strokeWidth={2} /> Karar ver
                              </Button>
                            </Link>
                          ) : (
                            <Link href={`/p/${x.project.address}`}>
                              <Button size="sm" variant="ghost">Görüntüle</Button>
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Reveal>

          <Reveal className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold tracking-[-0.02em]">Kurucusu olduğun projeler</h2>
              <Link href="/projeler?create=1">
                <Button variant="secondary" size="sm">+ Yeni proje oluştur</Button>
              </Link>
            </div>
            {founded.length === 0 ? (
              <div className="neu-soft mt-4 flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <p className="font-medium text-ink">Bu cüzdanla açılmış bir projen henüz yok</p>
                  <p className="mt-1 text-[13px] text-muted">
                    Yazılımcı / kurucu olarak kendi proje kasanı açıp yatırımcı tekliflerini kabul edebilirsin.
                  </p>
                </div>
                <Link href="/projeler?create=1">
                  <Button size="sm">Kurucu olarak başlat</Button>
                </Link>
              </div>
            ) : (
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {founded.map((x) => (
                  <li key={x.project.address}>
                    <Link href={`/p/${x.project.address}`} className="neu-soft neu-hover group flex items-center justify-between p-6">
                      <div>
                        <p className="font-medium">{projectTitle(x.project.name)}</p>
                        <p className="mt-1 text-[13px] text-muted">
                          {fmtAmount(x.project.released)} {UNIT} aldın · {fmtUnits(x.rights)} hak
                        </p>
                      </div>
                      <ArrowUpRight className="size-5 text-faint transition-all group-hover:text-accent" strokeWidth={1.75} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </>
      )}

    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone?: "good" | "warn" }) {
  return (
    <div className="neu-soft p-5 md:p-6">
      <dt className="text-[13px] font-medium text-muted">{label}</dt>
      <dd className={`mt-3 font-display text-3xl font-bold tabular-nums tracking-[-0.03em] ${tone === "good" ? "text-good" : tone === "warn" ? "text-warn" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function Num({ label, value }: { label: string; value: string }) {
  return (
    <div className="md:text-right">
      <p className="text-[11px] text-muted md:hidden">{label}</p>
      <p className="text-sm tabular-nums">{value}</p>
    </div>
  );
}
