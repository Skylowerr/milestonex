/** Sunset-coast backdrop for the hero: sky, striped sun, sea, palms. Original vector art. */
export function Scene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* sky */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0d0717_0%,#1d0b38_30%,#4a1263_55%,#a3246f_72%,#ff6a5c_86%,#ff9a52_100%)]" />
      {/* stars */}
      <div className="absolute inset-x-0 top-0 h-1/2 opacity-60 [background-image:radial-gradient(1px_1px_at_10%_20%,#fff,transparent),radial-gradient(1px_1px_at_30%_8%,#fff,transparent),radial-gradient(1.5px_1.5px_at_55%_18%,#ffd9f0,transparent),radial-gradient(1px_1px_at_75%_6%,#fff,transparent),radial-gradient(1px_1px_at_88%_26%,#fff,transparent),radial-gradient(1px_1px_at_42%_32%,#fff,transparent)]" />
      {/* sun */}
      <div className="sun absolute bottom-[22%] right-[6%] aspect-square w-[min(46vw,560px)] rounded-full opacity-95 blur-[0.3px] [filter:drop-shadow(0_0_60px_rgb(255_61_154/0.55))]" />
      {/* sea */}
      <div className="absolute inset-x-0 bottom-0 h-[24%] bg-[linear-gradient(180deg,#3a0f55_0%,#1a0a30_60%,#0d0717_100%)]" />
      <div className="absolute inset-x-0 bottom-[24%] h-px bg-[linear-gradient(90deg,transparent,#ffb3d6,transparent)] opacity-80" />
      <div className="absolute inset-x-0 bottom-0 h-[24%] opacity-50 [background:repeating-linear-gradient(180deg,transparent_0_10px,rgb(255_138_180/0.18)_10px_12px)] [mask-image:linear-gradient(180deg,#000,transparent)]" />
      {/* palms */}
      <Palm className="absolute -left-10 bottom-[12%] h-[70%] text-[#12061f]" />
      <Palm className="absolute left-[9%] bottom-[18%] h-[46%] -scale-x-100 text-[#1a0a2c] opacity-90" />
      <Palm className="absolute -right-16 bottom-[8%] h-[64%] -scale-x-100 text-[#12061f]" />
      {/* fade into page */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-canvas" />
    </div>
  );
}

function Palm({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 400" className={className} fill="currentColor" preserveAspectRatio="xMidYMax meet">
      <path d="M96 400 C92 320 96 230 112 150 L122 152 C110 230 108 320 112 400 Z" />
      <path d="M116 150 C80 120 40 118 4 140 C40 108 86 106 118 138 Z" />
      <path d="M116 148 C96 100 60 80 20 84 C62 66 108 88 122 140 Z" />
      <path d="M118 146 C120 96 150 60 190 56 C160 78 138 104 126 148 Z" />
      <path d="M120 150 C150 124 186 126 200 150 C176 138 150 140 124 158 Z" />
      <path d="M118 148 C112 110 122 70 150 40 C136 74 130 110 126 146 Z" />
      <circle cx="116" cy="156" r="8" />
      <circle cx="126" cy="160" r="7" />
    </svg>
  );
}
