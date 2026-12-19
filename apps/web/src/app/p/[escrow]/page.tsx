"use client";
import { use, useState } from "react";
import { formatUnits, keccak256, parseUnits, toHex, type Abi, type Address } from "viem";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { ADDR, MilestoneEscrowAbi, MockUSDAbi, ProjectRightsAbi, MODE, MSTATUS, STATE, USD_DECIMALS } from "@/lib/contracts";
import { addrUrl, txUrl } from "@/lib/chain";
import { useTx } from "@/lib/tx";

const fmt = (v?: bigint) => (v === undefined ? "…" : formatUnits(v, USD_DECIMALS));

export default function ProjectPage({ params }: { params: Promise<{ escrow: string }> }) {
  const escrow = use(params).escrow as Address;
  const { address } = useAccount();
  const tx = useTx();
  const [amount, setAmount] = useState("10");
  const [proof, setProof] = useState("https://github.com/osmnmlh/milestoneX/commit/…");

  const e = { address: escrow, abi: MilestoneEscrowAbi } as const;
  const live = { refetchInterval: 1500 };
  const { data: s, refetch } = useReadContracts({
    contracts: [
      { ...e, functionName: "name" },
      { ...e, functionName: "state" },
      { ...e, functionName: "mode" },
      { ...e, functionName: "founder" },
      { ...e, functionName: "target" },
      { ...e, functionName: "totalFunded" },
      { ...e, functionName: "totalReleased" },
      { ...e, functionName: "currentMilestone" },
      { ...e, functionName: "rights" },
      { ...e, functionName: "backerCount" },
    ],
    query: live,
  });
  const [name, state, mode, founder, target, funded, released, current, rights, backers] = (s ?? []).map(
    (x) => x.result,
  ) as [string, number, number, Address, bigint, bigint, bigint, bigint, Address, bigint];

  const { data: milestones, refetch: refetchM } = useReadContract({ ...e, functionName: "getMilestones", query: live });

  const me = address ?? "0x0000000000000000000000000000000000000000";
  const { data: u, refetch: refetchU } = useReadContracts({
    contracts: [
      { ...e, functionName: "contributionOf", args: [me] },
      { ...e, functionName: "refundableOf", args: [me] },
      { ...e, functionName: "hasVoted", args: [current ?? 0n, me] },
      { address: rights, abi: ProjectRightsAbi, functionName: "balanceOf", args: [me] },
      { address: ADDR.usd, abi: MockUSDAbi, functionName: "balanceOf", args: [me] },
      { address: ADDR.usd, abi: MockUSDAbi, functionName: "allowance", args: [me, escrow] },
    ],
    query: { ...live, enabled: !!address && !!rights },
  });
  const [contrib, refundable, voted, myRights, usdBal, allowance] = (u ?? []).map((x) => x.result) as [
    bigint, bigint, boolean, bigint, bigint, bigint,
  ];

  const isFounder = !!address && founder?.toLowerCase() === address.toLowerCase();
  const stateName = STATE[state ?? 0];

  async function run(address_: Address, abi: Abi, functionName: string, args?: readonly unknown[]) {
    if (!address) return;
    await tx.send({ address: address_, abi, functionName, args, account: address });
    await Promise.all([refetch(), refetchM(), refetchU()]);
  }

  async function fund() {
    const amt = parseUnits(amount, USD_DECIMALS);
    // Two txs from one wallet: run() awaits the receipt in between (Monad reserve-balance rule).
    // Upgrade path: fundWithPermit (one tx) via signTypedData.
    if ((allowance ?? 0n) < amt) await run(ADDR.usd!, MockUSDAbi as Abi, "approve", [escrow, amt]);
    await run(escrow, MilestoneEscrowAbi as Abi, "fund", [amt]);
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold">{name ?? "…"}</h1>
        <p className="text-sm text-zinc-500">
          {stateName} · {MODE[mode ?? 0]} mod · {backers?.toString() ?? "…"} destekçi ·{" "}
          <a className="underline" href={addrUrl(escrow)} target="_blank">escrow</a>
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <Stat label="Toplanan" value={`${fmt(funded)} / ${fmt(target)}`} />
          <Stat label="Kurucuya giden" value={fmt(released)} />
          <Stat label="Escrow'da" value={funded !== undefined && released !== undefined ? fmt(funded - released) : "…"} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Milestone&apos;lar</h2>
        <ol className="space-y-2">
          {(milestones ?? []).map((m, i) => {
            const yesPct = funded ? Number((m.yesWeight * 100n) / funded) : 0;
            const noPct = funded ? Number((m.noWeight * 100n) / funded) : 0;
            return (
              <li key={i} className={`rounded-lg border p-3 ${BigInt(i) === current ? "border-violet-600" : ""}`}>
                <div className="flex justify-between">
                  <b>#{i + 1} · {fmt(m.amount)} mUSD</b>
                  <span className="text-sm">{MSTATUS[m.status]}</span>
                </div>
                {m.status >= 1 && (
                  <div className="mt-2 text-sm">
                    <a className="underline" href={m.evidenceURI} target="_blank">kanıt</a>{" "}
                    <code className="text-xs text-zinc-500">{m.evidenceHash.slice(0, 10)}…</code>
                    <div className="mt-1 flex h-2 overflow-hidden rounded bg-zinc-100">
                      <div className="bg-emerald-500" style={{ width: `${yesPct}%` }} />
                      <div className="bg-rose-500" style={{ width: `${noPct}%` }} />
                    </div>
                    <div className="text-xs text-zinc-500">evet %{yesPct} · hayır %{noPct} (toplam fon ağırlığına göre, eşik &gt;%50)</div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="mb-3 text-xl font-semibold">İşlemler</h2>
        {!address ? (
          <p>Cüzdan bağlayın.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">
              mUSD: {fmt(usdBal)} · katkın: {fmt(contrib)} · hakların: {myRights !== undefined ? formatUnits(myRights, 18) : "…"} MXR
              {refundable ? ` · iade edilebilir: ${fmt(refundable)}` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => run(ADDR.usd!, MockUSDAbi as Abi, "faucet")}>Test mUSD al</Btn>
              {stateName === "Funding" && !isFounder && (
                <>
                  <input className="w-24 rounded border px-2" value={amount} onChange={(x) => setAmount(x.target.value)} />
                  <Btn onClick={fund}>Fonla</Btn>
                </>
              )}
              {stateName === "Active" && isFounder && (
                <>
                  <input className="min-w-64 flex-1 rounded border px-2" value={proof} onChange={(x) => setProof(x.target.value)} />
                  <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "submitMilestone", [keccak256(toHex(proof)), proof])}>
                    Milestone gönder
                  </Btn>
                </>
              )}
              {stateName === "Review" && !!contrib && !voted && (
                <>
                  <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "vote", [true])}>Onayla</Btn>
                  <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "vote", [false])}>Reddet</Btn>
                </>
              )}
              {stateName === "Review" && <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "finalizeMilestone")}>Sonuçlandır</Btn>}
              {(stateName === "Funding" || stateName === "Active") && (
                <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "cancelExpired")}>Süresi dolanı iptal et</Btn>
              )}
              {stateName === "Cancelled" && !!refundable && (
                <Btn onClick={() => run(escrow, MilestoneEscrowAbi as Abi, "claimRefund")}>İademi al</Btn>
              )}
            </div>
            {tx.pending && <p className="text-sm">İşlem bekleniyor…</p>}
            {tx.hash && (
              <p className="text-sm">
                <a className="underline" href={txUrl(tx.hash)} target="_blank">{tx.hash.slice(0, 12)}…</a>
                {tx.ms !== undefined && ` · gönderimden makbuza ${tx.ms} ms (yerel ölçüm)`}
              </p>
            )}
            {tx.error && <p className="text-sm text-red-600">{tx.error}</p>}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 p-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function Btn(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className="rounded bg-violet-600 px-3 py-2 text-sm text-white disabled:opacity-50" />;
}
