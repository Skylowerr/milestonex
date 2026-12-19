/** MilestoneX mark: three ascending steps (milestones) inside a rounded square. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#17171c" />
      <rect x="7" y="19" width="5" height="6" rx="1.5" fill="#fff" opacity="0.45" />
      <rect x="13.5" y="14" width="5" height="11" rx="1.5" fill="#fff" opacity="0.7" />
      <rect x="20" y="8" width="5" height="17" rx="1.5" fill="#8b9af5" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
        Milestone<span className="text-accent">X</span>
      </span>
    </span>
  );
}
