"use client";
import Link from "next/link";
import type { Abi } from "viem";
import { useConnect } from "wagmi";
import { ArrowUpRight, Briefcase, Gavel, Layers, RotateCcw, Wallet } from "lucide-react";
import { MilestoneEscrowAbi } from "@/lib/contracts";
import { fmtAmount, STATE_TR, UNIT } from "@/lib/labels";
import { useTx } from "@/lib/tx";
import { useDirectory, usePositions } from "@/lib/useDirectory";
import { Reveal } from "@/components/Reveal";
import { Badge, Button, Eyebrow } from "@/components/ui";

export default function Portfolio() {
  const dir = useDirectory();
  const { address, positions, refetch } = usePositions(dir.items);
  const { connect, connectors } = useConnect();
  const tx = useTx();

  const backed = positions.filter((x) => (x.contribution ?? 0n) > 0n);
  const founded = positions.filter((x) => x.isFounder);
  const totalIn = backed.reduce((a, x) => a + (x.contribution ?? 0n), 0n);
  const totalRefundable = backed.reduce((a, x) => a + (x.project.state === 4 ? (x.refundable ?? 0n) : 0n), 0n);
  const pendingVotes = backed.filter((x) => x.project.state === 2 && !x.voted).length;
  const withRights = positions.filter((x) => (x.rights ?? 0n) > 0n).length;

  async function claim(escrow: `0x${string}`) {
    if (!address) return;
    try {
      await tx.send({ address: escrow, abi: MilestoneEscrowAbi as Abi, functionName: "claimRefund", account: address, label: "İade" });
    } finally {
      await Promise.all([refetch(), dir.refetch()]);
    }
  }

  return (
    <div className="pb-10 pt-14 md:pt-20">
      <div className="animate-fade-up">
        <Eyebrow>Portföyüm</Eyebrow>
        <h1 className="mt-4 font-poster text-[clamp(48px,7vw,96px)] uppercase leading-[0.92] tracking-[0.005em] [text-shadow:4px_5px_0_#14071f]">
          Desteklediğin <span className="text-sunset">projeler</span>
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-[1.65] text-ink-2">Katkıların, hak birimlerin ve iade edilebilir tutarların; hepsi zincirden.</p>
      </div>

      {!address ? (
        <Reveal className="mt-10">
          <div className="bento flex flex-col items-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-sunken text-muted">
              <Wallet className="size-6" strokeWidth={1.6} />
            </span>
            <p className="mt-4 font-medium">Portföyünü görmek için cüzdan bağla</p>
            <Button className="mt-5" onClick={() => connect({ connector: connectors[0] })}>
              Cüzdan bağla
            </Button>
          </div>
        </Reveal>
      ) : (
        <>
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            <Tile icon={<Briefcase />} label={`Toplam katkı (${UNIT})`} value={fmtAmount(totalIn)} delay={0} />
            <Tile icon={<Layers />} label="Hak birimi olan proje" value={String(withRights)} delay={60} />
            <Tile icon={<Gavel />} label="Oy bekleyen kademe" value={String(pendingVotes)} delay={120} tone={pendingVotes ? "warn" : undefined} />
            <Tile icon={<RotateCcw />} label={`İade edilebilir (${UNIT})`} value={fmtAmount(totalRefundable)} delay={180} tone={totalRefundable ? "good" : undefined} />
          </div>

          <Reveal className="mt-4">
            <div className="bento overflow-hidden">
              <div className="hidden grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr] gap-4 border-b border-line px-6 py-3 text-xs text-muted md:grid">
                <span>Proje</span>
                <span className="text-right">Katkın</span>
                <span className="text-right">Hak birimin</span>
                <span className="text-right">İade edilebilir</span>
                <span className="text-right">Hızlı işlem</span>
              </div>
              {backed.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-muted">
                  Henüz bir projeyi desteklemedin.{" "}
                  <Link href="/#projeler" className="font-medium text-accent hover:text-accent-strong">
                    Projelere göz at
                  </Link>
                </p>
              ) : (
                <ul>
                  {backed.map((x) => {
                    const st = x.project.state !== undefined ? STATE_TR[x.project.state] : undefined;
                    const refundable = x.project.state === 4 ? (x.refundable ?? 0n) : 0n;
                    return (
                      <li
                        key={x.project.address}
                        className="grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-line px-6 py-4 transition-colors last:border-0 hover:bg-sunken/40 md:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr]"
                      >
                        <Link href={`/p/${x.project.address}`} className="group col-span-2 md:col-span-1">
                          <p className="flex items-center gap-1 font-medium">
                            {x.project.name ?? "…"}
                            <ArrowUpRight className="size-4 text-faint transition-all group-hover:text-accent" strokeWidth={1.75} />
                          </p>
                          {st && <Badge tone={st.tone} className="mt-1">{st.label}</Badge>}
                        </Link>
                        <Num label="Katkın" value={`${fmtAmount(x.contribution)} ${UNIT}`} />
                        <Num label="Hak birimin" value={fmtAmount(x.rights, 18)} />
                        <Num label="İade edilebilir" value={refundable ? `${fmtAmount(refundable)} ${UNIT}` : x.hasRefunded ? "Alındı" : "—"} />
                        <div className="col-span-2 flex justify-end md:col-span-1">
                          {refundable > 0n ? (
                            <Button size="sm" disabled={tx.pending} onClick={() => claim(x.project.address)}>
                              <RotateCcw className="size-3.5" strokeWidth={2} /> İademi al
                            </Button>
                          ) : x.project.state === 2 && !x.voted ? (
                            <Link href={`/p/${x.project.address}`}>
                              <Button size="sm" variant="secondary">
                                <Gavel className="size-3.5" strokeWidth={2} /> Oy ver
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

          {founded.length > 0 && (
            <Reveal className="mt-10">
              <h2 className="font-display text-xl font-medium tracking-[-0.02em]">Kurucusu olduğun projeler</h2>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {founded.map((x) => (
                  <li key={x.project.address}>
                    <Link href={`/p/${x.project.address}`} className="bento group flex items-center justify-between p-5">
                      <div>
                        <p className="font-medium">{x.project.name}</p>
                        <p className="mt-1 text-[13px] text-muted">
                          {fmtAmount(x.project.released)} {UNIT} aldın · {fmtAmount(x.rights, 18)} hak birimi
                        </p>
                      </div>
                      <ArrowUpRight className="size-5 text-faint transition-all group-hover:text-accent" strokeWidth={1.75} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </>
      )}
    </div>
  );
}

function Tile({ icon, label, value, delay, tone }: { icon: React.ReactNode; label: string; value: string; delay: number; tone?: "good" | "warn" }) {
  return (
    <Reveal delay={delay}>
      <div className="bento h-full p-6">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white/[0.06] text-gold [&>svg]:size-[18px] [&>svg]:stroke-[1.75]">{icon}</span>
        <p className="mt-4 text-xs text-muted">{label}</p>
        <p className={`mt-1 font-display text-2xl font-medium tabular-nums tracking-[-0.03em] ${tone === "good" ? "text-money" : tone === "warn" ? "text-warn" : ""}`}>
          {value}
        </p>
      </div>
    </Reveal>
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
