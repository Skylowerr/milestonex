"use client";
import Link from "next/link";
import type { Address } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { ArrowUpRight, FolderOpen, PlugZap } from "lucide-react";
import { ADDR, MilestoneEscrowAbi, ProjectFactoryAbi } from "@/lib/contracts";
import { fmtAmount, pct, STATE_TR, UNIT } from "@/lib/labels";
import { Reveal } from "../Reveal";
import { Badge, Eyebrow } from "../ui";

const FIELDS = ["name", "state", "totalFunded", "target"] as const;

export function ProjectList() {
  const { data: projects, isLoading } = useReadContract({
    address: ADDR.factory,
    abi: ProjectFactoryAbi,
    functionName: "getProjects",
    query: { enabled: !!ADDR.factory },
  });

  const { data } = useReadContracts({
    contracts: (projects ?? []).flatMap((p) =>
      FIELDS.map((f) => ({ address: p as Address, abi: MilestoneEscrowAbi, functionName: f })),
    ),
    query: { enabled: !!projects?.length, refetchInterval: 2000 },
  });

  return (
    <section id="projeler" className="scroll-mt-24 py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Projeler</Eyebrow>
          <h2 className="mt-3 font-display text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.035em]">
            Zincirdeki kampanyalar
          </h2>
        </div>
        <p className="text-sm text-muted">Veriler doğrudan Monad testnet&apos;ten okunur.</p>
      </Reveal>

      {!ADDR.factory ? (
        <Empty
          icon={<PlugZap className="size-6" strokeWidth={1.6} />}
          title="Kontrat adresi tanımlı değil"
          text="NEXT_PUBLIC_FACTORY değerini deploy çıktısından .env.local dosyasına ekleyin."
        />
      ) : !isLoading && !projects?.length ? (
        <Empty
          icon={<FolderOpen className="size-6" strokeWidth={1.6} />}
          title="Henüz proje yok"
          text="Factory üzerinden oluşturulan projeler burada görünecek."
        />
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(projects ?? []).map((p, i) => {
            const r = (k: number) => data?.[i * FIELDS.length + k]?.result;
            const funded = r(2) as bigint | undefined;
            const target = r(3) as bigint | undefined;
            const st = STATE_TR[Number(r(1) ?? 0)];
            const progress = pct(funded, target);
            return (
              <Reveal as="li" key={p} delay={(i % 3) * 80}>
                <Link href={`/p/${p}`} className="bento group block p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-medium tracking-[-0.02em]">{(r(0) as string) ?? "…"}</h3>
                    <ArrowUpRight
                      className="size-5 shrink-0 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                      strokeWidth={1.75}
                    />
                  </div>
                  <Badge tone={st?.tone} className="mt-3">{st?.label ?? "…"}</Badge>
                  <div className="mt-8 flex items-baseline justify-between text-sm">
                    <span className="font-medium tabular-nums">
                      {fmtAmount(funded)} <span className="text-muted">/ {fmtAmount(target)} {UNIT}</span>
                    </span>
                    <span className="tabular-nums text-muted">%{Math.round(progress)}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-[var(--ease-soft)]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <Reveal className="mt-10">
      <div className="bento flex flex-col items-center px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-sunken text-muted">{icon}</span>
        <p className="mt-4 font-medium">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      </div>
    </Reveal>
  );
}
