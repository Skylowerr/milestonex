"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { useDirectory } from "@/lib/useDirectory";
import { CreateProjectSheet } from "../project/CreateProjectSheet";
import { ProjectRow } from "../ProjectRow";
import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";
import { Button } from "../ui";

const PAGE = 6;

export function ProjectList() {
  const { items, loading, configured, refetch } = useDirectory();
  const [createOpen, setCreateOpen] = useState(false);
  const closeCreate = useCallback(() => setCreateOpen(false), []);

  // Auto-open CreateProjectSheet when navigated via /projeler?create=1 without breaking static prerendering.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      setCreateOpen(true);
      params.delete("create");
      const next = params.toString();
      window.history.replaceState(null, "", next ? `${window.location.pathname}?${next}` : window.location.pathname);
    }
  }, []);

  // Infinite scroll: render PAGE rows at a time, load more when the sentinel nears the viewport.
  const [visible, setVisible] = useState(PAGE);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = visible < items.length;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible((v) => v + PAGE), {
      rootMargin: "400px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visible]);

  return (
    <section id="projeler" className="pb-8 pt-10 md:pt-16">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHead
          level={1}
          eyebrow="Projeler"
          lines={["Zincirdeki", <span key="2" className="text-grad">kampanyalar.</span>]}
          lede="Monad Testnet’te oluşturulmuş kampanyalar ve testnet provaları. Bağımsız GitHub demo vitrininden farklı olarak buradaki durum ve tutarlar doğrudan zincirden okunur."
        />
        <div className="flex shrink-0 flex-col items-start md:items-end">
          <Button size="lg" onClick={() => setCreateOpen(true)}>
            <Plus className="size-5" strokeWidth={2.25} /> Yeni proje oluştur
          </Button>
          <p className="mt-2 text-xs text-muted">Yazılımcı / kurucu olarak kendi kasasını aç</p>
        </div>
      </div>

      {!configured ? (
        <Empty title="Kontrat adresi tanımlı değil" text="NEXT_PUBLIC_FACTORY değerini deploy çıktısından .env.local dosyasına ekleyin." />
      ) : !loading && items.length === 0 ? (
        <Empty title="Henüz proje yok" text="Factory üzerinden oluşturulan projeler burada görünecek." />
      ) : (
        <ul className="mt-12 flex flex-col gap-4 md:mt-16">
          {items.slice(0, visible).map((p, i) => (
            <Reveal as="li" key={p.address} delay={(i % PAGE) * 60}>
              <ProjectRow p={p} index={i} />
            </Reveal>
          ))}
        </ul>
      )}
      {hasMore && (
        <div ref={sentinel} className="flex justify-center py-10 text-muted">
          <LoaderCircle className="size-5 animate-spin" strokeWidth={1.75} />
        </div>
      )}

      <CreateProjectSheet open={createOpen} onClose={closeCreate} onCreated={() => void refetch()} />
    </section>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <Reveal className="neu mt-12 p-8 md:mt-16 md:p-10">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mt-2 max-w-md text-[15px] leading-[1.65] text-muted">{text}</p>
    </Reveal>
  );
}
