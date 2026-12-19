"use client";
import Link from "next/link";
import { formatUnits, type Address } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { ADDR, MilestoneEscrowAbi, ProjectFactoryAbi, STATE, USD_DECIMALS } from "@/lib/contracts";

export default function Home() {
  const { data: projects } = useReadContract({
    address: ADDR.factory,
    abi: ProjectFactoryAbi,
    functionName: "getProjects",
    query: { enabled: !!ADDR.factory },
  });

  const fields = ["name", "state", "totalFunded", "target"] as const;
  const { data } = useReadContracts({
    contracts: (projects ?? []).flatMap((p) =>
      fields.map((f) => ({ address: p as Address, abi: MilestoneEscrowAbi, functionName: f })),
    ),
    query: { enabled: !!projects?.length, refetchInterval: 2000 },
  });

  if (!ADDR.factory) {
    return <p className="text-red-600">NEXT_PUBLIC_FACTORY tanımlı değil. Önce kontratları deploy edin (.env.local).</p>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Sözlere değil, ilerlemeye fonla.</h1>
      <p className="mt-2 text-zinc-600">
        Para proje başına ayrı bir escrow&apos;da kilitli. Her milestone onaylandığında ödeme ve proje hakları aynı
        işlemde güncellenir; proje durursa harcanmamış kısım geri alınır.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {(projects ?? []).map((p, i) => {
          const r = (k: number) => data?.[i * fields.length + k]?.result;
          const funded = (r(2) as bigint | undefined) ?? 0n;
          const target = (r(3) as bigint | undefined) ?? 1n;
          return (
            <li key={p} className="rounded-xl border p-4">
              <Link href={`/p/${p}`} className="text-lg font-semibold hover:underline">
                {(r(0) as string) ?? "…"}
              </Link>
              <div className="text-sm text-zinc-500">{STATE[Number(r(1) ?? 0)]}</div>
              <div className="mt-3 h-2 rounded bg-zinc-100">
                <div className="h-2 rounded bg-violet-600" style={{ width: `${Number((funded * 100n) / target)}%` }} />
              </div>
              <div className="mt-1 text-sm">
                {formatUnits(funded, USD_DECIMALS)} / {formatUnits(target, USD_DECIMALS)} mUSD
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
