import { Wordmark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-12 text-[13px] text-muted md:flex-row md:items-center md:justify-between">
        <Wordmark />
        <p className="max-w-xl leading-relaxed">
          Yalnızca Monad testnet. Proje hakları devredilemez testnet birimleridir; hisse, yatırım ya da getiri
          vaadi değildir.
        </p>
      </div>
    </footer>
  );
}
