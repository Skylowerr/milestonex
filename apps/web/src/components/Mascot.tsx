/**
 * "Av. Kâzım Kasa" — MilestoneX's original mascot: a flashy, smooth-talking escrow lawyer.
 * Hand-built vector, cel-shaded poster style. Not based on any real person or existing character.
 */
export function Mascot({ className = "" }: { className?: string }) {
  const O = "#14071f"; // outline
  return (
    <svg viewBox="0 0 360 470" className={className} role="img" aria-label="MilestoneX maskotu Avukat Kâzım Kasa">
      <defs>
        <linearGradient id="mx-lens" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff3d9a" />
          <stop offset="0.55" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ffd166" />
        </linearGradient>
        <linearGradient id="mx-suit" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f5cff" />
          <stop offset="1" stopColor="#5a2bc4" />
        </linearGradient>
        <linearGradient id="mx-skin" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f2b48a" />
          <stop offset="1" stopColor="#d98d63" />
        </linearGradient>
        <linearGradient id="mx-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff8e6" />
          <stop offset="1" stopColor="#ffe2b0" />
        </linearGradient>
      </defs>

      {/* ── Body / suit ── */}
      <path d="M30 470 C34 360 70 300 130 286 L230 286 C290 300 326 360 330 470 Z" fill="url(#mx-suit)" stroke={O} strokeWidth="5" />
      {/* shirt V */}
      <path d="M140 286 L180 372 L220 286 Z" fill="#fff0f7" stroke={O} strokeWidth="4" />
      {/* tie */}
      <path d="M170 300 L190 300 L196 318 L186 324 L198 420 L180 446 L162 420 L174 324 L164 318 Z" fill="#ffd166" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M176 340 L192 352 M172 366 L194 382 M170 394 L194 410" stroke="#ff3d9a" strokeWidth="5" strokeLinecap="round" />
      {/* lapels */}
      <path d="M130 286 L176 380 L150 470 L96 470 L118 360 L104 318 Z" fill="#6b38e0" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M230 286 L184 380 L210 470 L264 470 L242 360 L256 318 Z" fill="#6b38e0" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      {/* lapel shine */}
      <path d="M124 300 L150 352" stroke="#c7a8ff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      {/* pocket square */}
      <path d="M258 372 L292 366 L294 380 L260 386 Z" fill="#3a1680" stroke={O} strokeWidth="3.5" />
      <path d="M262 372 L270 352 L278 368 L286 350 L292 366 Z" fill="#ff3d9a" stroke={O} strokeWidth="3.5" strokeLinejoin="round" />
      {/* gold pin */}
      <circle cx="122" cy="404" r="7" fill="#ffd166" stroke={O} strokeWidth="3" />

      {/* ── Neck ── */}
      <path d="M150 232 L150 292 L210 292 L210 232 Z" fill="#c97c55" stroke={O} strokeWidth="5" />
      {/* collar */}
      <path d="M140 278 L180 300 L160 318 Z M220 278 L180 300 L200 318 Z" fill="#ffffff" stroke={O} strokeWidth="4" strokeLinejoin="round" />

      {/* ── Head ── */}
      <ellipse cx="116" cy="168" rx="14" ry="20" fill="#d98d63" stroke={O} strokeWidth="5" />
      <ellipse cx="244" cy="168" rx="14" ry="20" fill="#d98d63" stroke={O} strokeWidth="5" />
      <path d="M118 140 C118 92 146 74 180 74 C214 74 242 92 242 140 L242 186 C242 228 214 252 180 252 C146 252 118 228 118 186 Z" fill="url(#mx-skin)" stroke={O} strokeWidth="5" />
      {/* cheek shadow */}
      <path d="M226 190 C224 222 206 240 184 246" stroke="#b86e4a" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.55" />

      {/* pompadour */}
      <path d="M112 150 C100 96 120 46 176 34 C222 24 270 46 262 92 C258 112 246 120 242 138 C238 112 226 98 206 94 C178 90 150 100 132 118 C124 126 118 138 112 150 Z" fill="#2a1442" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M142 70 C170 50 214 46 240 62" stroke="#7a52c8" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M150 92 C176 78 206 76 228 84" stroke="#5b36a0" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* sideburns */}
      <path d="M118 150 L124 186 L132 186 L128 146 Z M242 150 L236 186 L228 186 L232 146 Z" fill="#2a1442" stroke={O} strokeWidth="3" />

      {/* eyebrows: one cocked */}
      <path d="M134 126 C146 116 162 116 172 122" stroke={O} strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M190 118 C202 106 218 106 230 114" stroke={O} strokeWidth="7" strokeLinecap="round" fill="none" />

      {/* aviators */}
      <path d="M128 138 L174 138 C176 160 168 176 150 176 C134 176 126 162 128 138 Z" fill="url(#mx-lens)" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M186 138 L232 138 C234 162 226 176 210 176 C192 176 184 160 186 138 Z" fill="url(#mx-lens)" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M174 142 C178 138 182 138 186 142" stroke={O} strokeWidth="5" fill="none" />
      <path d="M136 146 L150 146 M194 146 L208 146" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <path d="M118 142 L128 140 M232 140 L242 142" stroke={O} strokeWidth="4" />

      {/* nose */}
      <path d="M180 170 C178 186 174 194 182 198" stroke="#9c5636" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* mustache */}
      <path d="M150 206 C162 196 174 198 180 204 C186 198 198 196 210 206 C200 212 190 212 180 208 C170 212 160 212 150 206 Z" fill="#2a1442" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      {/* grin */}
      <path d="M154 216 C166 238 196 238 208 214 Z" fill="#fff" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M160 222 L202 220" stroke={O} strokeWidth="2.5" />
      {/* gold tooth */}
      <rect x="186" y="216" width="8" height="7" fill="#ffd166" stroke={O} strokeWidth="2" />
      {/* chin dimple */}
      <path d="M176 242 C180 246 184 246 188 242" stroke="#b86e4a" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* ── Arm + business card ── */}
      <path d="M90 470 C64 420 52 360 62 300 L104 304 C100 352 108 404 130 470 Z" fill="url(#mx-suit)" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M58 304 L108 308 L104 290 L60 286 Z" fill="#fff0f7" stroke={O} strokeWidth="4" />
      <circle cx="84" cy="298" r="4" fill="#ffd166" stroke={O} strokeWidth="2" />
      <g transform="rotate(-10 70 230)">
        <rect x="-4" y="196" width="150" height="82" rx="8" fill="url(#mx-card)" stroke={O} strokeWidth="5" />
        <rect x="6" y="206" width="22" height="22" rx="5" fill="#14071f" />
        <path d="M10 224 L14 224 L14 218 M17 224 L17 214 M21 224 L21 210 L24 210 L24 224" stroke="#ff3d9a" strokeWidth="2.5" fill="none" />
        <text x="34" y="222" fontFamily="Anton, Impact, sans-serif" fontSize="17" fill="#14071f" letterSpacing="0.5">AV. KÂZIM KASA</text>
        <text x="8" y="246" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="700" fill="#6b38e0">Kademe &amp; Escrow Hukuku</text>
        <text x="8" y="262" fontFamily="Inter, sans-serif" fontSize="10" fill="#7a5a3a">&quot;Onay yoksa ödeme yok.&quot;</text>
      </g>
      {/* hand gripping card */}
      <g transform="translate(-10 26)">
      <path d="M50 276 C40 262 46 248 60 250 L92 254 C102 256 104 268 96 272 L98 280 C108 284 104 298 94 298 L64 298 C52 298 46 288 50 276 Z" fill="url(#mx-skin)" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M62 262 L90 266 M60 276 L94 280" stroke="#b86e4a" strokeWidth="3.5" strokeLinecap="round" />
      {/* thumb on card */}
      <path d="M86 254 C92 238 104 234 110 242 C114 250 104 256 96 260" fill="url(#mx-skin)" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      {/* pinky ring */}
      <path d="M58 286 L66 287" stroke="#ffd166" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
