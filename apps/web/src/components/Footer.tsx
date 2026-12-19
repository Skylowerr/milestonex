import { Wordmark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-28 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-[13px] text-muted md:flex-row md:items-center md:justify-between">
        <Wordmark />
        <p className="max-w-xl leading-relaxed">
          Yalnızca Monad testnet. Proje hakları devredilemez testnet birimleridir; hisse, yatırım ya da getiri
          vaadi değildir.
        </p>
      </div>
    </footer>
  );
}
