import { ShieldAlert } from "lucide-react";

export function RiskBox({ mode }: { mode?: number }) {
  return (
    <div className="neu p-6 md:p-8">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-warn-soft text-warn">
          <ShieldAlert className="size-[18px]" strokeWidth={1.9} />
        </span>
        <p className="font-display text-lg font-bold tracking-[-0.02em]">Riskleri bil</p>
      </div>
      <ul className="mt-5 space-y-3 text-[13px] leading-relaxed text-muted">
        <li>
          <b className="font-medium text-ink-2">Çoğunluk kuralı:</b> Karar, toplam fonun %50&apos;sinden fazlasıyla verilir; az
          oy kullanılsa da sonuç bağlayıcıdır.{" "}
          {mode === 1
            ? "Bu proje İyimser modda: pencere bittiğinde evet ≥ hayır ise ödeme yapılır, sessizlik onay sayılır."
            : "Bu proje Çoğunluk modunda: pencere bittiğinde %50'yi aşan evet yoksa aşama reddedilir."}
        </li>
        <li>
          <b className="font-medium text-ink-2">Süreler:</b> Fonlama ve teslim süreleri kaçarsa herkes projeyi iptal edebilir.
          Onaylanmış ödemeler kesindir, geri alınamaz.
        </li>
        <li>
          <b className="font-medium text-ink-2">Kanıt:</b> Hash, kurucunun belgeye bağlılığını kanıtlar; işin kalitesini değil.
        </li>
        <li>
          <b className="font-medium text-ink-2">Testnet:</b> Proje hakları devredilemez testnet birimleridir; hisse, yatırım ya
          da getiri vaadi değildir.
        </li>
      </ul>
    </div>
  );
}
