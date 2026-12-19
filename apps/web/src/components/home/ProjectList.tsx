"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Plus, Search, Wallet } from "lucide-react";
import { useConnect } from "wagmi";
import { useDirectory, usePositions } from "@/lib/useDirectory";
import { projectTitle, shortWallet } from "@/lib/projectPresentation";
import { useNow } from "@/lib/useNow";
import { CreateProjectSheet } from "../project/CreateProjectSheet";
import { ProjectRow } from "../ProjectRow";
import { Button } from "../ui";

const filters = [
  ["all", "Tüm projeler"], ["open", "Teklife açık"], ["mine", "Projelerim"], ["backed", "Yatırımlarım"]
] as const;
type Filter = typeof filters[number][0];
const PAGE = 8;

export function ProjectList() {
  const dir = useDirectory();
  const { address, positions, loading: positionsLoading } = usePositions(dir.items);
  const { connect, connectors } = useConnect();
  const now = useNow();
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const closeCreate = useCallback(() => setCreateOpen(false), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      setCreateOpen(true);
      params.delete("create");
      const next = params.toString();
      window.history.replaceState(null, "", next ? `${window.location.pathname}?${next}` : window.location.pathname);
    }
  }, []);

  const isOpen = (p: typeof dir.items[number]) => p.state === 0 && p.fundingDeadline !== undefined && Number(p.fundingDeadline) > now;
  const getPosition = (p: typeof dir.items[number]) => positions.find(x => x.project.address === p.address);
  const searchTerm = search.trim().toLocaleLowerCase("tr-TR");
  const items = dir.items.filter(p => {
    const pos = getPosition(p);
    return (filter === "all" || (filter === "open" && isOpen(p)) || (filter === "mine" && pos?.isFounder) || (filter === "backed" && (pos?.contribution ?? 0n) > 0n)) &&
      (!searchTerm || projectTitle(p.name).toLocaleLowerCase("tr-TR").includes(searchTerm) || p.address.toLowerCase().includes(searchTerm) || p.founder?.toLowerCase().includes(searchTerm));
  }).sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)));
  const needsWallet = (filter === "mine" || filter === "backed") && !address;
  const waiting = dir.loading || ((filter === "mine" || filter === "backed") && !!address && positionsLoading);

  return (
    <section id="projeler" className="pb-12 pt-10 md:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink md:text-5xl">Projeler</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Fikirleri keşfet, bir projeye yatırım teklifi ver veya kendi projen için fonlama başlat.</p>
        </div>
        <Button size="lg" onClick={() => setCreateOpen(true)}><Plus className="size-5" /> Proje oluştur</Button>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => { setFilter("open"); setSearch(""); setVisible(PAGE); }} className="neu-soft neu-hover p-5 text-left">
          <p className="font-display text-lg font-bold text-ink">Yatırımcı</p>
          <p className="mt-1 text-sm text-muted">Teklife açık projeleri incele ve kendi yatırım koşullarını belirle.</p>
          <p className="mt-3 text-sm font-semibold text-accent-strong">Teklife açık projeler →</p>
        </button>
        <button type="button" onClick={() => setCreateOpen(true)} className="neu-soft neu-hover p-5 text-left">
          <p className="font-display text-lg font-bold text-ink">Kurucu / geliştirici</p>
          <p className="mt-1 text-sm text-muted">Proje hedeflerini belirle, yatırımcıların tekliflerini yönet.</p>
          <p className="mt-3 text-sm font-semibold text-accent-strong">Yeni proje aç →</p>
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap gap-2">
          {filters.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => { setFilter(key); setVisible(PAGE); }}
              className={`rounded-full px-4 py-2.5 text-sm font-semibold ${filter === key ? "bg-accent-soft text-accent-strong" : "bg-raised text-muted hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {address ? <Link href="/me" className="text-xs font-semibold text-accent-strong">Hesabım · {shortWallet(address)}</Link> : <span className="text-xs text-muted">Ziyaretçi görünümü</span>}
      </div>
      <label className="well mt-5 flex items-center gap-3 rounded-2xl px-4 py-3 text-muted">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <input value={search} onChange={e => { setSearch(e.target.value); setVisible(PAGE); }} placeholder="Proje adı veya cüzdan adresi ara" aria-label="Proje veya cüzdan ara" className="w-full bg-transparent text-sm text-ink outline-none" />
      </label>
      {!dir.configured ? <Empty title="Proje ağı bağlı değil" text="Ağ yapılandırması eksik." /> :
        needsWallet ? <div className="neu mt-5 p-6"><p className="font-semibold">Kendi projelerini ve yatırımlarını görmek için cüzdanını bağla.</p><Button className="mt-4" onClick={() => connect({ connector: connectors[0] })}><Wallet className="size-4" /> Cüzdan bağla</Button></div> :
        waiting ? <p role="status" className="mt-8 flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Projeler okunuyor…</p> :
        dir.error ? <div className="neu mt-5 p-6"><p className="font-semibold">Ağ verileri okunamadı.</p><Button className="mt-3" size="sm" variant="secondary" onClick={() => void dir.refetch()}>Yeniden dene</Button></div> :
        items.length === 0 ? <Empty title="Bu görünümde proje bulunamadı" text="Farklı bir filtre seçebilir veya yeni proje oluşturabilirsin." /> :
        <>
          <p className="mt-5 text-xs font-medium text-muted">{items.length} proje</p>
          <ul className="mt-3 space-y-4">
            {items.slice(0, visible).map((p, index) => <li key={p.address}><ProjectRow p={p} index={index} isMine={getPosition(p)?.isFounder} invested={(getPosition(p)?.contribution ?? 0n) > 0n} open={isOpen(p)} /></li>)}
          </ul>
          {visible < items.length && <Button className="mt-6" variant="secondary" onClick={() => setVisible(v => v + PAGE)}>Daha fazla proje</Button>}
        </>
      }
      <CreateProjectSheet open={createOpen} onClose={closeCreate} onCreated={() => void dir.refetch()} />
    </section>
  );
}

function Empty({ title, text }: {title: string; text: string}) {
  return <div className="neu mt-5 p-6"><p className="font-display text-lg font-bold">{title}</p><p className="mt-2 text-sm text-muted">{text}</p></div>;
}
