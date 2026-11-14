import React from 'react';

export interface WonkyendiCharacterPortraitProps {
  idSuffix: string;
  number: string | number;
  kitPrimary: string;
  kitSecondary?: string;
  collarColor?: string;
  numberColor?: string;
  skinColor?: string;
  noseColor?: string;
  pose?: 'clapping' | 'captain' | 'profile_left' | 'front' | 'compact';
  showGhanaStripe?: boolean;
  className?: string;
}

/**
 * Renders the Wonkyendi 3D-shaded character avatar for the Squad & Kits buttons
 * matching the exact `createGhanaianPlayerMesh` 3D model in the game.
 */
export function WonkyendiGameCharacterSvg({
  idSuffix,
  number,
  kitPrimary,
  collarColor = '#F5D08A',
  numberColor = '#FFFFFF',
  skinColor = '#4A2C18',
  noseColor = '#6E3B26',
  pose = 'compact',
  showGhanaStripe = true,
  className = 'w-full h-full',
}: WonkyendiCharacterPortraitProps) {
  const isCompact = pose === 'compact';
  const viewBox = isCompact ? '30 6 160 198' : '0 0 220 265';

  return (
    <svg
      viewBox={viewBox}
      className={`${className} select-none overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`wkSkin-${idSuffix}`} cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor={skinColor} />
          <stop offset="72%" stopColor={skinColor} />
          <stop offset="100%" stopColor="#241309" />
        </radialGradient>

        <radialGradient id={`wkKitLight-${idSuffix}`} cx="36%" cy="24%" r="75%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.36)" />
        </radialGradient>
      </defs>

      <g>
        {/* Left & Right Sculpted Arms */}
        <rect
          x="24"
          y="142"
          width="28"
          height="78"
          rx="14"
          transform="rotate(16 38 165)"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="2.5"
        />
        <rect
          x="168"
          y="140"
          width="28"
          height="78"
          rx="14"
          transform="rotate(-18 182 165)"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="2.5"
        />

        {/* Short-Sleeve Jersey Shoulders */}
        <path
          d="M 48 128 C 34 130 22 146 18 172 L 48 180 L 56 148 Z"
          fill={kitPrimary}
          stroke="#181715"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M 172 128 C 186 130 198 146 202 172 L 172 180 L 164 148 Z"
          fill={kitPrimary}
          stroke="#181715"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Sculpted Rounded Torso */}
        <rect
          x="48"
          y="118"
          width="124"
          height="136"
          rx="38"
          fill={kitPrimary}
          stroke="#181715"
          strokeWidth="3.5"
        />
        <rect
          x="48"
          y="118"
          width="124"
          height="136"
          rx="38"
          fill={`url(#wkKitLight-${idSuffix})`}
        />

        {/* Signature Ghana Red-Gold-Green Chest Ribbon */}
        {showGhanaStripe && (
          <g>
            <rect x="52" y="146" width="116" height="6.5" fill="#C92A2A" opacity="0.95" />
            <rect x="52" y="152.5" width="116" height="6.5" fill="#F5C445" opacity="0.95" />
            <rect x="52" y="159" width="116" height="6.5" fill="#1B6B45" opacity="0.95" />
          </g>
        )}

        {/* Crew-Neck Collar Ring */}
        <path
          d="M 82 119 Q 110 138 138 119"
          fill="none"
          stroke={collarColor}
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Sculpted Neck */}
        <rect
          x="94"
          y="96"
          width="32"
          height="28"
          rx="12"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="2.5"
        />

        {/* Bold Jersey Chest Number */}
        <text
          x="110"
          y="214"
          textAnchor="middle"
          fill={numberColor}
          fontFamily="'Archivo Black', 'Plus Jakarta Sans', sans-serif"
          fontWeight="900"
          fontSize="44"
          letterSpacing="-1"
        >
          {number}
        </text>

        {/* Sculpted 3D Side Ears */}
        <circle
          cx="56"
          cy="68"
          r="13"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="3"
        />
        <circle
          cx="164"
          cy="68"
          r="13"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="3"
        />

        {/* Sculpted 3D Round Head */}
        <circle
          cx="110"
          cy="66"
          r="52"
          fill={`url(#wkSkin-${idSuffix})`}
          stroke="#181715"
          strokeWidth="3.5"
        />

        {/* Studio Rim Light on Cheek */}
        <path
          d="M 150 46 A 46 46 0 0 1 144 98"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Sculpted Curly Hair Puffs */}
        <g fill="#1C1613" stroke="#14100E" strokeWidth="2">
          <circle cx="70" cy="30" r="17" />
          <circle cx="88" cy="20" r="21" />
          <circle cx="110" cy="17" r="23" />
          <circle cx="132" cy="20" r="21" />
          <circle cx="150" cy="30" r="17" />
          <circle cx="62" cy="43" r="13" />
          <circle cx="158" cy="43" r="13" />
        </g>

        {/* Arched Eyebrows */}
        <path
          d="M 84 52 Q 93 47 101 52 M 119 52 Q 127 47 136 52"
          fill="none"
          stroke="#14100E"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Glossy Dark Bead Eyes with White Catchlights */}
        <ellipse cx="93" cy="63" rx="5.8" ry="7.5" fill="#0F0E0D" />
        <ellipse cx="127" cy="63" rx="5.8" ry="7.5" fill="#0F0E0D" />
        <circle cx="95" cy="60.5" r="2" fill="#FFFFFF" />
        <circle cx="129" cy="60.5" r="2" fill="#FFFFFF" />

        {/* Signature Rounded Button Nose */}
        <circle
          cx="110"
          cy="74"
          r="9.5"
          fill={noseColor}
          stroke="#181715"
          strokeWidth="2"
        />
        <circle
          cx="107.5"
          cy="71.5"
          r="2.2"
          fill="rgba(255,255,255,0.22)"
        />

        {/* Mouth */}
        <path
          d="M 101 91 Q 110 96 119 91"
          fill="none"
          stroke="#1C1613"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

interface TournamentSplashScreenProps {
  barFillRef: React.RefObject<HTMLDivElement | null>;
  kbTextRef: React.RefObject<HTMLSpanElement | null>;
  statusTextRef: React.RefObject<HTMLSpanElement | null>;
  isFadingOut: boolean;
}

/**
 * Wonkyendi 3D Startup Splash & Smooth Loader:
 * - Transparent over the right side so the LIVE 3D WebGL game characters stand in full 3D
 *   on top of the dark-black-shadow-covered distant 3D park & pitch!
 * - Uses ONLY the exact Wonkyendi game colors (Warm Obsidian #181715, Champagne Gold #F5D08A,
 *   Accra Turf Green #2E6B47, Ashanti Gold #E5B842, and Kumasi Red #A8383B).
 */
export function TournamentSplashScreen({
  barFillRef,
  kbTextRef,
  statusTextRef,
  isFadingOut,
}: TournamentSplashScreenProps) {
  return (
    <div
      style={{
        background:
          'linear-gradient(90deg, rgba(10, 9, 8, 0.88) 0%, rgba(14, 13, 12, 0.72) 38%, rgba(14, 13, 12, 0.14) 62%, rgba(14, 13, 12, 0.0) 100%)',
      }}
      className={`fixed inset-0 z-50 w-full h-full overflow-hidden select-none flex items-center justify-between px-6 sm:px-12 md:px-16 py-6 pointer-events-auto transition-opacity duration-500 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Top-Left Geometric Pitch Lines in Warm Champagne Gold */}
      <svg
        viewBox="0 0 600 600"
        className="absolute -top-24 -left-24 w-[500px] h-[500px] opacity-[0.05] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M 0 180 L 600 320 M 140 0 L 360 600 M 480 0 L 120 600 M 0 420 L 600 120"
          stroke="#F5D08A"
          strokeWidth="24"
        />
      </svg>

      {/* Top-Right Subtle Stadium Frame Ribbons in Exact Game Colors (Gold, Green, Red) */}
      <svg
        viewBox="0 0 500 360"
        className="absolute top-0 right-0 w-[48%] h-[58%] opacity-75 pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wkFlagWaveRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8383B" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#181715" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="wkFlagWaveGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2E6B47" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#181715" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M 180 0 Q 300 60 440 20 L 500 170 Q 340 195 210 110 Z"
          fill="url(#wkFlagWaveRed)"
        />
        <path
          d="M 240 40 Q 360 100 485 55 L 500 260 Q 350 245 240 160 Z"
          fill="url(#wkFlagWaveGreen)"
        />
        <polygon
          points="430,12 500,45 500,310 400,255"
          fill="none"
          stroke="#2E6B47"
          strokeWidth="10"
          opacity="0.65"
        />
        <polygon
          points="455,35 500,60 500,285 430,238"
          fill="none"
          stroke="#F5D08A"
          strokeWidth="4"
          opacity="0.6"
        />
      </svg>

      {/* Bottom-Right Iconic Diagonal Ribbons in EXACT Wonkyendi Game Kit Colors
          (Ashanti Gold #E5B842, Accra Green #2E6B47, Kumasi Red #A8383B, Champagne Gold #F5D08A) */}
      <svg
        viewBox="0 0 360 220"
        className="absolute bottom-0 right-0 w-60 sm:w-84 h-32 sm:h-44 pointer-events-none z-30"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="360,45 360,98 165,220 98,220" fill="#E5B842" />
        <polygon points="360,88 360,142 215,220 150,220" fill="#2E6B47" />
        <polygon points="360,128 360,185 268,220 200,220" fill="#A8383B" />
        <polygon points="360,172 360,220 360,220 258,220" fill="#F5D08A" />
      </svg>

      {/* =====================================================================
          LEFT COLUMN: WONKYENDI BRAND LOCKUP + SMOOTH 60FPS LOADING BAR
         ===================================================================== */}
      <div className="relative z-20 w-full sm:w-[46%] max-w-xl flex flex-col justify-center gap-6">
        {/* 1. Dual Crest Lockup in Exact Wonkyendi Game Identity */}
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Left Brand Lockup */}
          <div className="flex items-center gap-3">
            <img
              src="/wonkyendi-icon.svg"
              alt="Wonkyendi"
              referrerPolicy="no-referrer"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl object-cover border border-[#F5D08A]/60 shadow-xl shrink-0"
            />
            <div className="flex flex-col">
              <span className="wonkyendi-3d-letter text-2xl sm:text-3xl tracking-wider leading-none">
                WONKYENDI
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono-num font-bold uppercase tracking-widest text-[#F5D08A] mt-1">
                GHANA 5v5 ARENA
              </span>
            </div>
          </div>

          {/* Vertical Divider Line */}
          <div className="h-11 w-px bg-[#F5D08A]/30 shrink-0" />

          {/* Right Tournament Crest & Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full p-0.5 bg-gradient-to-tr from-[#A8383B] via-[#E5B842] to-[#2E6B47] shadow-lg flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full bg-[#181715] flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-[#F5D08A]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path
                    d="M18 2H6v7a6 6 0 0 0 12 0V2Z"
                    fill="currentColor"
                    fillOpacity="0.25"
                  />
                </svg>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-[9px] font-mono-num uppercase tracking-widest text-stone-300">
                CHAMPIONS
              </span>
              <span className="text-sm sm:text-base font-display font-black uppercase tracking-wide text-white leading-tight">
                WONKYENDI CUP
              </span>
              <span className="text-[9px] font-mono-num uppercase tracking-widest text-[#F5D08A]">
                ACCRA · KUMASI
              </span>
            </div>
          </div>
        </div>

        {/* 2. Smooth 60FPS KB Counter + Game-Matched Green & Gold Progress Bar */}
        <div className="w-full max-w-md">
          <div className="flex items-baseline justify-between mb-1.5">
            <span
              ref={kbTextRef}
              className="text-xs sm:text-sm font-mono-num font-bold text-[#F5D08A] tracking-wide"
            >
              12 KB / 248 KB
            </span>
          </div>

          {/* High-Contrast Accra Turf Green & Champagne Gold Progress Bar */}
          <div className="w-full h-2.5 bg-white/12 rounded-full overflow-hidden border border-white/10">
            <div
              ref={barFillRef}
              className="h-full bg-gradient-to-r from-[#2E6B47] via-[#34D399] to-[#F5D08A] will-change-[width] rounded-full"
              style={{ width: '5%' }}
            />
          </div>

          <div className="mt-2">
            <span
              ref={statusTextRef}
              className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white"
            >
              WARMING UP.....
            </span>
          </div>
        </div>

        {/* 3. Concise Game Footer in Warm Stone & Gold */}
        <div className="w-full max-w-md text-[10px] sm:text-[11px] text-stone-300/90 leading-snug space-y-1 font-sans">
          <p>
            5v5 Ghanaian street and stadium football. Compete in the Wonkyendi
            Cup or play live 1v1 with a friend across devices.
          </p>
          <p className="text-[#F5D08A] font-medium">
            © Wonkyendi Football, 2026.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN IS 100% OPEN TRANSPARENT STAGE:
          Reveals the live 3D WebGL game characters standing in front of the
          dark-black-shadow-covered distant 3D park & pitch! */}
      <div className="hidden sm:block w-[54%] h-full pointer-events-none" />
    </div>
  );
}
