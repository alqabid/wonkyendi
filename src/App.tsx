import React, { useEffect, useRef, useState } from 'react';
import { SceneManager } from './game/SceneManager';
import {
  GutterMatchState,
  JERSEY_PRESETS,
  GHANA_PLAYERS,
  KUMASI_UNITED_PLAYERS,
  CUP_STAKES,
  TEAM_CHOICES,
  JerseyPresetId,
  CupStakeId,
  JerseyPreset,
  CelebrationMove,
  GameMode,
  TeamChoiceId,
  MultiplayerRoomState,
  getDistinctJerseyId,
  isValidJerseyPresetId,
} from './game/types';
import { WonkyendiMultiplayerClient } from './game/multiplayerClient';
import {
  TournamentSplashScreen,
  WonkyendiGameCharacterSvg,
} from './components/TournamentSplashAndProfile';

const INITIAL_GAME_STATE: GutterMatchState = {
  phase: 'title',
  selectedCupId: 'brass_cup',
  matchTimeRemaining: 90,
  isOvertime: false,
  playerScore: 0,
  rivalScore: 0,
  playerTackles: 0,
  rivalTackles: 0,
  possessionTeam: 'player',
  activePlayerId: 'kudus_nii',
  autoTackleEnabled: false,
  stamina: 100,
  shotCharge: 0,
  statusBannerText: '',
  statusBannerSubtext: '',
  statusBannerType: 'neutral',
  selectedJersey: 'fty_free_the_youth',
  isMuted: false,
  cameraPreset: 'street_follow',
  activeCameraZone: 'Broadcast',
  celebrationMove: 'run',
  lastScorerName: 'Nii Kudus',
  lastScoringTeam: 'player',
  hudCollapsed: false,
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth < 1024
  );
}

function formatClock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function GhanaFlagBadge({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      className={`${className} shrink-0 rounded-[3px] opacity-90`}
      aria-hidden="true"
    >
      <rect width="30" height="6.67" y="0" fill="#C92A2A" />
      <rect width="30" height="6.67" y="6.67" fill="#F5C445" />
      <rect width="30" height="6.67" y="13.33" fill="#1B6B45" />
      <polygon
        points="15,6.8 15.8,9.2 18.3,9.2 16.3,10.7 17.0,13.1 15,11.6 13.0,13.1 13.7,10.7 11.7,9.2 14.2,9.2"
        fill="#181715"
      />
    </svg>
  );
}

function FourPointStarSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2 C12.8 8.2 15.8 11.2 22 12 C15.8 12.8 12.8 15.8 12 22 C11.2 15.8 8.2 12.8 2 12 C8.2 11.2 11.2 8.2 12 2 Z" />
    </svg>
  );
}

function TrophyCupSvg({
  color = '#F5D08A',
  className = 'w-6 h-6',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" fill={color} fillOpacity="0.22" />
    </svg>
  );
}

function JerseyLogoSvg({
  fillColor = '#1E7A4C',
  trimColor = '#F5D08A',
  kitId,
  className = 'w-5 h-5',
}: {
  fillColor?: string;
  trimColor?: string;
  kitId?: JerseyPresetId;
  className?: string;
}) {
  const isFty = kitId === 'fty_free_the_youth';
  const isFtyTank = kitId === 'green_accra';
  if (isFtyTank) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        aria-hidden="true"
      >
        {/* Sleeveless Tank Top Silhouette */}
        <path
          d="M7.2 3.5H9.6C10.1 6.2 13.9 6.2 14.4 3.5H16.8C16.2 6.8 16.5 9.2 17.6 10.6V20.5H6.4V10.6C7.5 9.2 7.8 6.8 7.2 3.5Z"
          fill="#8B7355"
          stroke={trimColor}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Realtree Camo Leaf Patches */}
        <path d="M7.5 11.5L10.5 10L9.8 13.2Z" fill="#5A4632" />
        <path d="M13.5 14L16.5 12.5L15.8 16.2Z" fill="#4B5335" />
        <path d="M8.2 16.5L11.5 15.5L10.2 19.2Z" fill="#3D2F22" />
        {/* Rasta Red-Yellow-Green Tank Trim */}
        <path
          d="M9.6 3.7C10.2 6.6 13.8 6.6 14.4 3.7"
          stroke="#DC2626"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M6.9 4.2C7.4 7 7.3 9.2 6.5 10.4M17.1 4.2C16.6 7 16.7 9.2 17.5 10.4"
          stroke="#FACC15"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Green Star & FTY Text */}
        <polygon
          points="12,8.1 12.6,9.7 14.3,9.7 12.9,10.7 13.4,12.3 12,11.3 10.6,12.3 11.1,10.7 9.7,9.7 11.4,9.7"
          fill="#16A34A"
        />
        <text
          x="12"
          y="17.2"
          textAnchor="middle"
          fill="#FACC15"
          stroke="#DC2626"
          strokeWidth="0.7"
          paintOrder="stroke"
          fontFamily="'Archivo Black', sans-serif"
          fontWeight="900"
          fontSize="4.9"
        >
          FTY
        </text>
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8.5 3.5L4 6.2L2.2 11.2L6.2 12.6L7.2 9.5V20.5H16.8V9.5L17.8 12.6L21.8 11.2L20 6.2L15.5 3.5C14.7 5.1 13.4 6 12 6C10.6 6 9.3 5.1 8.5 3.5Z"
        fill={isFty ? '#141413' : fillColor}
        stroke={trimColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {isFty ? (
        <>
          <rect x="7.8" y="7.2" width="2.6" height="12.2" fill="#16A34A" opacity="0.85" />
          <rect x="10.4" y="7.2" width="2.8" height="12.2" fill="#FACC15" opacity="0.85" />
          <rect x="13.2" y="7.2" width="3.0" height="12.2" fill="#DC2626" opacity="0.85" />
          <polygon
            points="12,8.2 13.3,11.6 16.8,11.6 14.0,13.7 15.1,17.2 12,15.1 8.9,17.2 10.0,13.7 7.2,11.6 10.7,11.6"
            fill="#09090B"
            stroke="#E11D48"
            strokeWidth="1.2"
          />
        </>
      ) : (
        <path
          d="M9 11.5H15"
          stroke={trimColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function HowToPlayIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.4 9.3a2.7 2.7 0 0 1 5.1 1.1c0 1.8-2.5 2.2-2.5 3.8" />
      <circle cx="12" cy="17.3" r="0.8" fill="currentColor" />
    </svg>
  );
}

/**
 * Tactile 3D-styled SVG Sculpture Preview of the Player & Kit for the Glass Portal
 */
function SculptedKitPortalSvg({
  kit,
  number,
  className = 'w-28 h-28',
}: {
  kit: JerseyPreset;
  number: number;
  className?: string;
}) {
  const isFty = kit.id === 'fty_free_the_youth';
  const isFtyTank = kit.id === 'green_accra';
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="softStudioLight" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
        </radialGradient>
        <clipPath id="kitShirtClip">
          <path d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z" />
        </clipPath>
        <clipPath id="kitTankClip">
          <path d="M44 49 L51 48 C53 56 67 56 69 48 L76 49 C74 56 75 61 77 65 L76 92 L44 92 L43 65 C45 61 46 56 44 49 Z" />
        </clipPath>
      </defs>

      {/* Soft Head & Curly Hair Silhouette */}
      <circle cx="60" cy="36" r="16" fill="#7C4D34" />
      <circle cx="43" cy="36" r="4" fill="#7C4D34" />
      <circle cx="77" cy="36" r="4" fill="#7C4D34" />
      {/* Curly hair puffs */}
      <circle cx="52" cy="22" r="7" fill="#231B16" />
      <circle cx="60" cy="20" r="8" fill="#231B16" />
      <circle cx="68" cy="22" r="7" fill="#231B16" />
      <circle cx="46" cy="26" r="5.5" fill="#231B16" />
      <circle cx="74" cy="26" r="5.5" fill="#231B16" />
      {/* Bead eyes & button nose */}
      <circle cx="54.5" cy="35" r="1.6" fill="#141210" />
      <circle cx="65.5" cy="35" r="1.6" fill="#141210" />
      <circle cx="60" cy="37.5" r="2.2" fill="#8C5238" />

      {isFtyTank ? (
        <>
          {/* Bare Skin Upper Arms & Shoulders underneath Sleeveless Tank */}
          <path
            d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z"
            fill="#7C4D34"
          />
          {/* Realtree Camo Sleeveless Tank Top */}
          <g clipPath="url(#kitTankClip)">
            <rect x="40" y="46" width="40" height="48" fill="#8B7355" />
            <path d="M44 56 L55 52 L52 63 Z" fill="#5A4632" opacity="0.8" />
            <path d="M62 59 L76 54 L73 67 Z" fill="#4B5335" opacity="0.8" />
            <path d="M45 72 L60 68 L55 82 Z" fill="#3D2F22" opacity="0.75" />
            <path d="M61 75 L76 72 L72 88 Z" fill="#5A4632" opacity="0.78" />
            {/* 3 Green Stars */}
            <polygon points="53,61 54,63 56,63 54.4,64.2 55,66.2 53,65 51,66.2 51.6,64.2 50,63 52,63" fill="#16A34A" stroke="#DC2626" strokeWidth="0.5" />
            <polygon points="60,59.5 61.2,62 63.8,62 61.7,63.5 62.5,66 60,64.5 57.5,66 58.3,63.5 56.2,62 58.8,62" fill="#16A34A" stroke="#DC2626" strokeWidth="0.5" />
            <polygon points="67,61 68,63 70,63 68.4,64.2 69,66.2 67,65 65,66.2 65.6,64.2 64,63 66,63" fill="#16A34A" stroke="#DC2626" strokeWidth="0.5" />
            {/* Bubble FTY Chest Lettering */}
            <text
              x="60"
              y="77"
              textAnchor="middle"
              fill="#FACC15"
              stroke="#DC2626"
              strokeWidth="1.6"
              paintOrder="stroke"
              fontFamily="'Archivo Black', sans-serif"
              fontWeight="900"
              fontSize="11"
            >
              FTY
            </text>
          </g>
          {/* Rasta Red-Yellow-Green Tank Collar & Armhole Binding */}
          <path
            d="M50 48.5 C52.5 56.5 67.5 56.5 70 48.5"
            fill="none"
            stroke="#DC2626"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M51 48.5 C53.5 55 66.5 55 69 48.5"
            fill="none"
            stroke="#FACC15"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M44 49 C46 56 45 61 43 65 M76 49 C74 56 75 61 77 65"
            fill="none"
            stroke="#16A34A"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M44 49 L51 48 C53 56 67 56 69 48 L76 49 C74 56 75 61 77 65 L76 92 L44 92 L43 65 C45 61 46 56 44 49 Z"
            fill="url(#softStudioLight)"
          />
        </>
      ) : (
        <>
          {/* Rounded T-Shirt / Jersey */}
          <path
            d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z"
            fill={isFty ? '#0E0E0E' : kit.primaryColor}
          />

          {isFty ? (
            <g clipPath="url(#kitShirtClip)">
              {/* Rasta gradient background stripes */}
              <rect x="44" y="48" width="10" height="44" fill="#16A34A" opacity="0.85" />
              <rect x="54" y="48" width="12" height="44" fill="#FACC15" opacity="0.85" />
              <rect x="66" y="48" width="11" height="44" fill="#DC2626" opacity="0.85" />
              {/* Large central FTY red-bordered black star */}
              <polygon
                points="60,54 64.5,65 76.5,65 66.8,72.2 70.5,83.8 60,76.8 49.5,83.8 53.2,72.2 43.5,65 55.5,65"
                fill="#0B0B0B"
                stroke="#DC2626"
                strokeWidth="2.4"
              />
              {/* Small white-outlined stars */}
              <polygon
                points="51,61 52.2,64 55.2,64 52.8,65.8 53.6,68.8 51,67 48.4,68.8 49.2,65.8 46.8,64 49.8,64"
                fill="#0B0B0B"
                stroke="#FFFFFF"
                strokeWidth="0.9"
              />
            </g>
          ) : (
            <>
              <rect x="45" y="59" width="30" height="2" fill="#C92A2A" opacity="0.9" />
              <rect x="45" y="61" width="30" height="2" fill="#F5C445" opacity="0.9" />
              <rect x="45" y="63" width="30" height="2" fill="#1B6B45" opacity="0.9" />
            </>
          )}

          <path
            d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z"
            fill="url(#softStudioLight)"
          />
        </>
      )}

      {/* Cuffed Shorts */}
      <rect x="45" y="91" width="13.5" height="15" rx="3" fill={kit.shortsColor} />
      <rect x="61.5" y="91" width="13.5" height="15" rx="3" fill={kit.shortsColor} />

      {/* Jersey Number */}
      <text
        x="60"
        y={isFtyTank ? '88' : '84'}
        textAnchor="middle"
        fill={isFty ? '#FFFFFF' : kit.numberColor}
        stroke={isFty || isFtyTank ? '#0B0B0B' : 'none'}
        strokeWidth={isFty || isFtyTank ? '1.8' : '0'}
        paintOrder="stroke"
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="800"
        fontSize={isFtyTank ? '11' : '15'}
      >
        {number}
      </text>
    </svg>
  );
}

type ScreenLayoutMode = 'mobile' | 'tablet' | 'desktop';

interface ViewportInfo {
  width: number;
  height: number;
  rawWidth: number;
  rawHeight: number;
  layoutMode: ScreenLayoutMode;
  isRotatedLandscape: boolean;
  showTouchControls: boolean;
}

function readViewportInfo(el?: HTMLElement | null): ViewportInfo {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      rawWidth: 1280,
      rawHeight: 720,
      layoutMode: 'desktop',
      isRotatedLandscape: false,
      showTouchControls: false,
    };
  }
  const rawWidth = el?.clientWidth || window.innerWidth;
  const rawHeight = el?.clientHeight || window.innerHeight;
  const shortSide = Math.min(rawWidth, rawHeight);
  const longSide = Math.max(rawWidth, rawHeight);

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isPhoneUa =
    /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(
      ua
    );
  const isTabletUa = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua);

  // Detect device category: Phone ('mobile'), Tablet ('tablet'), or Desktop ('desktop')
  const isPhone = shortSide < 560 || rawWidth < 640 || isPhoneUa;
  const isTablet =
    !isPhone &&
    (isTabletUa ||
      rawWidth < 1024 ||
      (shortSide <= 900 && longSide <= 1366 && detectTouchDevice()));

  const layoutMode: ScreenLayoutMode = isPhone
    ? 'mobile'
    : isTablet
    ? 'tablet'
    : 'desktop';

  // Once it's a phone, automatically turn portrait screens into landscape size
  const isRotatedLandscape = isPhone && rawWidth < rawHeight;
  const width = isRotatedLandscape ? rawHeight : rawWidth;
  const height = isRotatedLandscape ? rawWidth : rawHeight;

  const isCoarsePointer =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  return {
    width,
    height,
    rawWidth,
    rawHeight,
    layoutMode,
    isRotatedLandscape,
    showTouchControls: layoutMode !== 'desktop' || isCoarsePointer,
  };
}

/**
 * Exact Mathematical Fit-Stage Box:
 * Scales a known (designWidth x designHeight) layout so its outer DOM box
 * occupies the exact scaled (designWidth * scale) x (designHeight * scale) pixels.
 * Guarantees 0% overflow and ensures bottom buttons ("Play for Cup") are NEVER pushed off-screen.
 */
function FitStageBox({
  designWidth,
  designHeight,
  availableWidth,
  availableHeight,
  children,
  className = '',
}: {
  designWidth: number;
  designHeight: number;
  availableWidth: number;
  availableHeight: number;
  children: React.ReactNode;
  className?: string;
}) {
  const scale = Math.min(
    1,
    Math.max(0.42, availableWidth / designWidth),
    Math.max(0.42, availableHeight / designHeight)
  );
  const scaledW = Math.floor(designWidth * scale);
  const scaledH = Math.floor(designHeight * scale);

  return (
    <div
      className="relative shrink-0"
      style={{
        width: `${scaledW}px`,
        height: `${scaledH}px`,
      }}
    >
      <div
        className={className}
        style={{
          width: `${designWidth}px`,
          height: `${designHeight}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Colorless Smoked Glass Virtual Joystick + D-Pad for Mobile & Tablet Viewports
 */
function GlassVirtualJoystick({
  onMove,
  isRotatedLandscape = false,
}: {
  onMove: (dx: number, dz: number) => void;
  isRotatedLandscape?: boolean;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isActive, setIsActive] = useState<boolean>(false);
  const activePointerId = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const maxRadius = 34;

  const resetStick = () => {
    if (activePointerId.current !== null) {
      activePointerId.current = null;
    }
    setIsActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMoveRef.current(0, 0);
  };

  useEffect(() => {
    const handleGlobalPointerUp = (e: PointerEvent) => {
      if (
        activePointerId.current !== null &&
        e.pointerId === activePointerId.current
      ) {
        resetStick();
      }
    };
    const handleGlobalTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0 && activePointerId.current !== null) {
        resetStick();
      }
    };
    const handleWindowBlur = () => {
      resetStick();
    };

    window.addEventListener('pointerup', handleGlobalPointerUp, true);
    window.addEventListener('pointercancel', handleGlobalPointerUp, true);
    window.addEventListener('touchend', handleGlobalTouchEnd, true);
    window.addEventListener('touchcancel', handleGlobalTouchEnd, true);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp, true);
      window.removeEventListener('pointercancel', handleGlobalPointerUp, true);
      window.removeEventListener('touchend', handleGlobalTouchEnd, true);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd, true);
      window.removeEventListener('blur', handleWindowBlur);
      onMoveRef.current(0, 0);
    };
  }, []);

  const updateVectorFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dScreenX = clientX - cx;
    const dScreenY = clientY - cy;
    // Map screen touch coordinates to stage coordinates (accounting for +90deg clockwise landscape rotation on portrait phones)
    const rawX = isRotatedLandscape ? dScreenY : dScreenX;
    const rawY = isRotatedLandscape ? -dScreenX : dScreenY;
    const dist = Math.hypot(rawX, rawY);
    if (dist < 3) {
      setKnobOffset({ x: 0, y: 0 });
      onMoveRef.current(0, 0);
      return;
    }
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(rawY, rawX);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: kx, y: ky });
    onMoveRef.current(kx / maxRadius, ky / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      activePointerId.current !== null &&
      activePointerId.current !== e.pointerId
    ) {
      return;
    }
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    activePointerId.current = e.pointerId;
    setIsActive(true);
    updateVectorFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateVectorFromClient(e.clientX, e.clientY);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    resetStick();
  };

  return (
    <div
      ref={padRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={() => {
        resetStick();
      }}
      className="relative w-26 h-26 sm:w-28 sm:h-28 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer"
      aria-label="Movement Joystick"
    >
      <span className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] text-white/45 pointer-events-none">
        ▲
      </span>
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] text-white/45 pointer-events-none">
        ▼
      </span>
      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] text-white/45 pointer-events-none">
        ◄
      </span>
      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-white/45 pointer-events-none">
        ►
      </span>

      <div className="absolute inset-0 m-auto w-12 h-12 rounded-full border border-white/15 pointer-events-none" />

      <div
        className={`absolute left-1/2 top-1/2 -ml-5 -mt-5 w-10 h-10 rounded-full flex items-center justify-center pointer-events-none shadow-lg transition-colors duration-100 ${
          isActive
            ? 'bg-[#F5D08A] border border-white/80'
            : 'bg-white/80 border border-white/45'
        }`}
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
      >
        <FourPointStarSvg className="w-3.5 h-3.5 text-[#1C1917]" />
      </div>
    </div>
  );
}

export default function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<SceneManager | null>(null);
  const [gameState, setGameState] = useState<GutterMatchState>(INITIAL_GAME_STATE);
  const [viewport, setViewport] = useState<ViewportInfo>(() =>
    readViewportInfo()
  );
  const [hasTouched, setHasTouched] = useState<boolean>(() =>
    detectTouchDevice()
  );
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [activePadBtn, setActivePadBtn] = useState<
    'triangle' | 'square' | 'circle' | 'cross' | null
  >(null);
  const [inEngineIconUrl, setInEngineIconUrl] = useState<string>(
    '/wonkyendi-icon.svg'
  );
  const [showSplashLoader, setShowSplashLoader] = useState<boolean>(true);
  const [isSplashFadingOut, setIsSplashFadingOut] = useState<boolean>(false);
  const splashBarFillRef = useRef<HTMLDivElement | null>(null);
  const splashKbTextRef = useRef<HTMLSpanElement | null>(null);
  const splashStatusTextRef = useRef<HTMLSpanElement | null>(null);

  // Game Mode Selection & Online Multiplayer State
  const mpClientRef = useRef<WonkyendiMultiplayerClient | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('computer');
  const [isMultiplayerHubOpen, setIsMultiplayerHubOpen] =
    useState<boolean>(false);
  const [mpHubStep, setMpHubStep] = useState<
    'mode_select' | 'room_entry' | 'lobby'
  >('mode_select');
  const [playerNameInput, setPlayerNameInput] = useState<string>('');
  const [selectedMpTeamId, setSelectedMpTeamId] =
    useState<TeamChoiceId>('ghana_stars');
  const [selectedMpJerseyId, setSelectedMpJerseyId] =
    useState<JerseyPresetId>('green_accra');
  const [joinRoomCodeInput, setJoinRoomCodeInput] = useState<string>('');
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpSlot, setMpSlot] = useState<'p1' | 'p2'>('p1');
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpBusy, setMpBusy] = useState<boolean>(false);
  const [copiedRoomInvite, setCopiedRoomInvite] = useState<boolean>(false);
  const [titleHubTab, setTitleHubTab] = useState<'cup' | 'squad' | 'friend'>(
    'cup'
  );

  // Continuously detect exact screen width & height of the preview/device container
  useEffect(() => {
    const updateSize = () => {
      setViewport(readViewportInfo(rootRef.current));
    };
    updateSize();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && rootRef.current) {
      ro = new ResizeObserver(() => {
        updateSize();
      });
      ro.observe(rootRef.current);
    }

    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  // Ensure action buttons never stay stuck if a finger slides off or match phase changes
  useEffect(() => {
    const clearAllButtons = () => {
      setActivePadBtn((prev) => {
        if (prev === 'square') {
          sceneManagerRef.current?.endTouchSquareShot();
        } else if (prev === 'cross') {
          sceneManagerRef.current?.endTouchPassOrHoldTackle();
        } else if (prev === 'triangle') {
          sceneManagerRef.current?.endTouchTriangleHold();
        } else if (prev === 'circle') {
          sceneManagerRef.current?.endTouchCircleHold();
        }
        return null;
      });
    };
    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        clearAllButtons();
      }
    };
    window.addEventListener('blur', clearAllButtons);
    window.addEventListener('touchend', handleTouchEnd, true);
    window.addEventListener('touchcancel', handleTouchEnd, true);
    return () => {
      window.removeEventListener('blur', clearAllButtons);
      window.removeEventListener('touchend', handleTouchEnd, true);
      window.removeEventListener('touchcancel', handleTouchEnd, true);
    };
  }, []);

  useEffect(() => {
    if (gameState.phase !== 'playing') {
      setActivePadBtn(null);
      sceneManagerRef.current?.setTouchJoystick(0, 0);
      sceneManagerRef.current?.endTouchSquareShot();
      sceneManagerRef.current?.endTouchPassOrHoldTackle();
      sceneManagerRef.current?.endTouchTriangleHold(true);
      sceneManagerRef.current?.endTouchCircleHold(true);
    }
  }, [gameState.phase]);

  useEffect(() => {
    document.title = 'Wonkyendi';
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, INITIAL_GAME_STATE, (nextState) => {
      setGameState({ ...nextState });
    });
    sceneManagerRef.current = manager;
    setInEngineIconUrl('/wonkyendi-icon.svg');

    const onFirstTouch = () => {
      setHasTouched(true);
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true });

    // Initialize Real-Time Online Multiplayer Client
    const mpClient = new WonkyendiMultiplayerClient({
      onRoomState: (room) => {
        setMpRoom({ ...room });
        const slot = mpClient.getSlot();
        setMpSlot(slot);
        const myInfo = slot === 'p1' ? room.p1 : room.p2;
        if (myInfo) {
          setSelectedMpTeamId(myInfo.teamId);
          setSelectedMpJerseyId(myInfo.jerseyId);
        }
        setMpError(null);
      },
      onMatchStart: (room) => {
        setMpRoom({ ...room });
        const slot = mpClient.getSlot();
        setMpSlot(slot);
        setGameMode('friend');
        setIsMultiplayerHubOpen(false);
        const role = slot === 'p1' ? 'host' : 'guest';
        const p1Team = room.p1?.teamId || 'ghana_stars';
        const p2Team = room.p2?.teamId || 'kumasi_united';
        const p1Jersey = room.p1?.jerseyId || 'green_accra';
        const p2Jersey = getDistinctJerseyId(
          room.p2?.jerseyId || 'red_kumasi',
          p1Jersey
        );
        sceneManagerRef.current?.configureMultiplayerSession({
          role,
          p1TeamId: p1Team,
          p2TeamId: p2Team,
          p1JerseyId: p1Jersey,
          p2JerseyId: p2Jersey,
          onSendP2Input: (input) => mpClient.sendPlayer2Input(input),
          onSendSnapshot: (snap) => mpClient.sendMatchSnapshot(snap),
        });
        sceneManagerRef.current?.startMultiplayerMatch(
          role,
          p1Team,
          p2Team,
          p1Jersey,
          p2Jersey
        );
      },
      onRematchStart: (room) => {
        setMpRoom({ ...room });
        const slot = mpClient.getSlot();
        setMpSlot(slot);
        setGameMode('friend');
        setIsMultiplayerHubOpen(false);
        const role = slot === 'p1' ? 'host' : 'guest';
        const p1Team = room.p1?.teamId || 'ghana_stars';
        const p2Team = room.p2?.teamId || 'kumasi_united';
        const p1Jersey = room.p1?.jerseyId || 'green_accra';
        const p2Jersey = getDistinctJerseyId(
          room.p2?.jerseyId || 'red_kumasi',
          p1Jersey
        );
        sceneManagerRef.current?.configureMultiplayerSession({
          role,
          p1TeamId: p1Team,
          p2TeamId: p2Team,
          p1JerseyId: p1Jersey,
          p2JerseyId: p2Jersey,
          onSendP2Input: (input) => mpClient.sendPlayer2Input(input),
          onSendSnapshot: (snap) => mpClient.sendMatchSnapshot(snap),
        });
        sceneManagerRef.current?.startMultiplayerMatch(
          role,
          p1Team,
          p2Team,
          p1Jersey,
          p2Jersey
        );
      },
      onRemoteP2Input: (input) => {
        sceneManagerRef.current?.receiveRemoteP2Input(input);
      },
      onMatchSnapshot: (snapshot) => {
        sceneManagerRef.current?.applyMultiplayerSnapshot(snapshot);
      },
      onError: (errMsg) => {
        setMpError(errMsg);
        setMpBusy(false);
      },
    });
    mpClientRef.current = mpClient;

    // Auto-detect ?room=XXXXXX invite link or shared ?profile=...&kit=...&cup=... in URL
    const params = new URLSearchParams(window.location.search);
    const invitedRoom = params.get('room');
    const sharedProfile = params.get('profile');
    const sharedKit = params.get('kit');
    const sharedCup = params.get('cup') as CupStakeId | null;

    if (sharedKit && isValidJerseyPresetId(sharedKit)) {
      setSelectedMpJerseyId(sharedKit);
      manager.updateAppearance(
        sharedKit,
        sharedProfile || INITIAL_GAME_STATE.activePlayerId
      );
    } else if (sharedProfile) {
      manager.updateAppearance(INITIAL_GAME_STATE.selectedJersey, sharedProfile);
    }

    if (
      sharedCup &&
      CUP_STAKES.some((c) => c.id === sharedCup)
    ) {
      manager.setCupStake(sharedCup);
    }

    if (invitedRoom && invitedRoom.trim().length > 0) {
      setJoinRoomCodeInput(invitedRoom.trim().toUpperCase());
      setGameMode('friend');
      setMpHubStep('room_entry');
      setIsMultiplayerHubOpen(true);
    }

    return () => {
      window.removeEventListener('touchstart', onFirstTouch);
      mpClient.leaveRoom();
      mpClientRef.current = null;
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, []);

  // Smooth, Zero-Lag 60FPS Startup Loader (Updates DOM refs directly in rAF — zero React re-renders while loading!)
  useEffect(() => {
    if (!showSplashLoader) {
      sceneManagerRef.current?.setIntroBallProgress(null);
      return;
    }

    // Activate the 3D Black Shadow Cover & 6-Character 3D Showcase in SceneManager while loading!
    sceneManagerRef.current?.setIntroBallProgress(0.5);

    let rafId = 0;
    let fadeTimeoutId = 0;
    let unmountTimeoutId = 0;
    const durationMs = 3200;
    const startTime = performance.now();

    const tickProgress = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, Math.max(0, elapsed / durationMs));
      // Smooth ease-in-out curve so the green bar glides steadily without jerking or flashing
      const eased =
        rawT < 0.5
          ? 2 * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

      const kbVal = Math.min(248, Math.max(8, Math.round(eased * 248)));
      const pctVal = Math.min(100, Math.max(3, eased * 100));

      if (splashBarFillRef.current) {
        splashBarFillRef.current.style.width = `${pctVal.toFixed(1)}%`;
      }
      if (splashKbTextRef.current) {
        splashKbTextRef.current.textContent = `${kbVal} KB / 248 KB`;
      }
      if (splashStatusTextRef.current) {
        if (rawT < 0.38) {
          splashStatusTextRef.current.textContent = 'LOADING 3D STADIUM.....';
        } else if (rawT < 0.78) {
          splashStatusTextRef.current.textContent = 'WARMING UP SQUADS.....';
        } else if (rawT < 0.99) {
          splashStatusTextRef.current.textContent = 'WARMING UP.....';
        } else {
          splashStatusTextRef.current.textContent = 'KICKOFF READY!';
        }
      }

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(tickProgress);
      } else {
        // Hold briefly at 248 KB / 248 KB so the user sees completion, then lift the shadow cover and open the Title Hub!
        fadeTimeoutId = window.setTimeout(() => {
          sceneManagerRef.current?.setIntroBallProgress(null);
          setIsSplashFadingOut(true);
          unmountTimeoutId = window.setTimeout(() => {
            setShowSplashLoader(false);
            setIsSplashFadingOut(false);
          }, 480);
        }, 320);
      }
    };

    rafId = window.requestAnimationFrame(tickProgress);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimeoutId);
      window.clearTimeout(unmountTimeoutId);
    };
  }, [showSplashLoader]);

  // Outfield switchable stars (first 4 of the 5-man squad, aware of P1/P2 team choice in multiplayer)
  const activeTeamSquad =
    gameMode === 'friend' && mpRoom
      ? (mpSlot === 'p2' ? mpRoom.p2?.teamId : mpRoom.p1?.teamId) ===
        'kumasi_united'
        ? KUMASI_UNITED_PLAYERS
        : GHANA_PLAYERS
      : GHANA_PLAYERS;
  const outfieldSquad = activeTeamSquad.slice(0, 4);

  const currentProfile =
    activeTeamSquad.find((p) => p.id === gameState.activePlayerId) ||
    GHANA_PLAYERS.find((p) => p.id === gameState.activePlayerId) ||
    activeTeamSquad[0];

  const currentKit =
    JERSEY_PRESETS.find((k) => k.id === gameState.selectedJersey) ||
    JERSEY_PRESETS[0];

  const currentCup =
    CUP_STAKES.find((c) => c.id === gameState.selectedCupId) || CUP_STAKES[1];

  const handleSelectJersey = (id: JerseyPresetId) => {
    setSelectedMpJerseyId(id);
    sceneManagerRef.current?.updateAppearance(id, gameState.activePlayerId);
  };

  const handleCycleKit = () => {
    const idx = JERSEY_PRESETS.findIndex(
      (k) => k.id === gameState.selectedJersey
    );
    const next = JERSEY_PRESETS[(idx + 1) % JERSEY_PRESETS.length];
    handleSelectJersey(next.id);
  };

  const handleSelectPlayer = (playerId: string) => {
    sceneManagerRef.current?.updateAppearance(gameState.selectedJersey, playerId);
  };

  const handleSelectCup = (cupId: CupStakeId) => {
    sceneManagerRef.current?.setCupStake(cupId);
  };

  const handleCycleCup = () => {
    const idx = CUP_STAKES.findIndex((c) => c.id === gameState.selectedCupId);
    const next = CUP_STAKES[(idx + 1) % CUP_STAKES.length];
    handleSelectCup(next.id);
  };

  const handleCycleCameraPreset = () => {
    const order: ('street_follow' | 'wide_pitch' | 'goal_line')[] = [
      'street_follow',
      'wide_pitch',
      'goal_line',
    ];
    const next =
      order[(order.indexOf(gameState.cameraPreset) + 1) % order.length];
    sceneManagerRef.current?.setCameraPreset(next);
  };

  const { width: vw, height: vh, layoutMode, isRotatedLandscape } = viewport;
  const showVirtualGamepad = viewport.showTouchControls || hasTouched;

  // Keep Three.js WebGL camera & renderer synced with the effective landscape stage dimensions
  useEffect(() => {
    sceneManagerRef.current?.syncViewportSize(vw, vh);
  }, [vw, vh, isRotatedLandscape]);

  const handleStartMatchWithLandscape = () => {
    try {
      const scr = window.screen as Screen & {
        orientation?: { lock?: (mode: string) => Promise<void> };
      };
      scr?.orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Ignore if browser does not allow orientation lock without fullscreen
    }
    setGameMode('computer');
    sceneManagerRef.current?.configureMultiplayerSession({ role: 'none' });
    sceneManagerRef.current?.startNewMatch();
  };

  const handleOpenGameModeSelection = (
    initialStep: 'mode_select' | 'room_entry' = 'mode_select'
  ) => {
    setMpError(null);
    setMpHubStep(mpRoom ? 'lobby' : initialStep);
    setIsMultiplayerHubOpen(true);
  };

  const handlePlayAsGuestName = () => {
    const code = Math.floor(1000 + Math.random() * 9000);
    setPlayerNameInput(`Guest_${code}`);
  };

  const handleCreateRoom = async () => {
    if (!mpClientRef.current || mpBusy) return;
    setMpBusy(true);
    setMpError(null);
    const res = await mpClientRef.current.createRoom(
      playerNameInput,
      selectedMpTeamId,
      selectedMpJerseyId
    );
    setMpBusy(false);
    if (res) {
      setMpSlot(res.slot);
      setMpRoom(res.room);
      setMpHubStep('lobby');
    }
  };

  const handleJoinRoom = async () => {
    if (!mpClientRef.current || mpBusy) return;
    if (!joinRoomCodeInput.trim()) {
      setMpError('Please enter a 6-character room code to join.');
      return;
    }
    setMpBusy(true);
    setMpError(null);
    const res = await mpClientRef.current.joinRoom(
      joinRoomCodeInput,
      playerNameInput,
      selectedMpTeamId,
      selectedMpJerseyId
    );
    setMpBusy(false);
    if (res) {
      setMpSlot(res.slot);
      setMpRoom(res.room);
      const myInfo = res.slot === 'p1' ? res.room.p1 : res.room.p2;
      if (myInfo) {
        setSelectedMpTeamId(myInfo.teamId);
        setSelectedMpJerseyId(myInfo.jerseyId);
      }
      setMpHubStep('lobby');
    }
  };

  const handleChangeLobbyTeam = (nextTeamId: TeamChoiceId) => {
    setSelectedMpTeamId(nextTeamId);
    if (mpRoom && mpClientRef.current) {
      const myPlayer = mpSlot === 'p1' ? mpRoom.p1 : mpRoom.p2;
      mpClientRef.current.updateLobby(
        nextTeamId,
        myPlayer?.jerseyId || selectedMpJerseyId,
        Boolean(myPlayer?.ready),
        playerNameInput || myPlayer?.name
      );
    }
  };

  const handleChangeLobbyJersey = (nextJerseyId: JerseyPresetId) => {
    if (mpRoom) {
      const otherPlayer = mpSlot === 'p1' ? mpRoom.p2 : mpRoom.p1;
      if (otherPlayer && otherPlayer.jerseyId === nextJerseyId) {
        setMpError(
          'That jersey is already worn by your friend. Please choose another kit!'
        );
        return;
      }
    }
    setMpError(null);
    setSelectedMpJerseyId(nextJerseyId);
    if (mpRoom && mpClientRef.current) {
      const myPlayer = mpSlot === 'p1' ? mpRoom.p1 : mpRoom.p2;
      mpClientRef.current.updateLobby(
        myPlayer?.teamId || selectedMpTeamId,
        nextJerseyId,
        Boolean(myPlayer?.ready),
        playerNameInput || myPlayer?.name
      );
    }
  };

  const handleToggleReady = () => {
    if (!mpRoom || !mpClientRef.current) return;
    const myPlayer = mpSlot === 'p1' ? mpRoom.p1 : mpRoom.p2;
    const nextReady = !myPlayer?.ready;
    mpClientRef.current.updateLobby(
      myPlayer?.teamId || selectedMpTeamId,
      myPlayer?.jerseyId || selectedMpJerseyId,
      nextReady,
      playerNameInput || myPlayer?.name
    );
  };

  const handleShareOrCopyRoomInvite = async () => {
    if (!mpRoom) return;
    const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${mpRoom.roomCode}`;
    const shareText = `Join my Wonkyendi 1v1 Football match! Room Code: ${mpRoom.roomCode}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Wonkyendi Online 1v1 Match',
          text: shareText,
          url: inviteUrl,
        });
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(
        `${shareText} — ${inviteUrl}`
      );
      setCopiedRoomInvite(true);
      window.setTimeout(() => setCopiedRoomInvite(false), 2400);
    } catch {
      setCopiedRoomInvite(true);
      window.setTimeout(() => setCopiedRoomInvite(false), 2400);
    }
  };

  const handleLeaveMultiplayerToModes = () => {
    mpClientRef.current?.leaveRoom();
    setMpRoom(null);
    setGameMode('computer');
    sceneManagerRef.current?.configureMultiplayerSession({ role: 'none' });
    sceneManagerRef.current?.returnToTitle();
    setMpHubStep('mode_select');
    setIsMultiplayerHubOpen(true);
  };



  // Safe inner dimensions for the FitStageBox so nothing ever clips or overflows on any screen
  const safeW = Math.max(280, vw - (layoutMode === 'mobile' ? 14 : 28));
  const safeH = Math.max(240, vh - (layoutMode === 'mobile' ? 12 : 24));

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#181715] select-none touch-none"
    >
      {/* Automatic Device-Aware Stage Container:
          On any phone held in portrait, automatically turns the entire 3D pitch & UI into Landscape size */}
      <div
        className="overflow-hidden"
        style={
          isRotatedLandscape
            ? {
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: `${vw}px`,
                height: `${vh}px`,
                transform: 'translate(-50%, -50%) rotate(90deg)',
                transformOrigin: 'center center',
              }
            : {
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
              }
        }
      >
        {/* Isolated Live 3D Park & Sculpted Character WebGL Canvas (Same 3D Pitch in the Game!) */}
        <div
          ref={canvasMountRef}
          className="absolute inset-0 w-full h-full"
          aria-label="Wonkyendi 3D 5v5 Cup Park Viewport"
        />

        {/* =====================================================================
            0. EA SPORTS FC MOBILE / TOURNAMENT STYLE INTRO SPLASH & SMOOTH LOADER
               Showcases the 6 actual Wonkyendi game characters on the right and
               a smooth, zero-lag 60fps green loading bar on the left!
           ===================================================================== */}
        {showSplashLoader && (
          <TournamentSplashScreen
            barFillRef={splashBarFillRef}
            kbTextRef={splashKbTextRef}
            statusTextRef={splashStatusTextRef}
            isFadingOut={isSplashFadingOut}
          />
        )}

        {/* =====================================================================
            1. FRONT UI — CLEAN, COHESIVE SPORTS HUB
               Remains closed while the startup black-shadow loader is active,
               then opens smoothly once loading completes!
           ===================================================================== */}
        {gameState.phase === 'title' && (!showSplashLoader || isSplashFadingOut) && (
          <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none overflow-hidden">
            <FitStageBox
              designWidth={
                layoutMode === 'mobile'
                  ? 740
                  : layoutMode === 'tablet'
                  ? 860
                  : 1040
              }
              designHeight={
                layoutMode === 'mobile'
                  ? 360
                  : layoutMode === 'tablet'
                  ? 440
                  : 490
              }
              availableWidth={safeW}
              availableHeight={safeH}
              className="flex flex-col justify-between pointer-events-auto"
            >
              {/* 1. TOP BRAND SIGNATURE (WONKYENDI) */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={inEngineIconUrl}
                    alt="Wonkyendi"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-xl object-cover border border-[#F5D08A]/50 shadow-lg shrink-0"
                  />
                  <div className="flex items-baseline gap-2.5">
                    <span className="wonkyendi-3d-letter text-2xl sm:text-3xl tracking-wider select-none">
                      WONKYENDI
                    </span>
                    <span className="px-2 py-0.5 rounded-md glass-panel text-[10px] font-mono-num font-bold uppercase tracking-widest text-[#F5D08A]">
                      5v5
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. CENTER 12-COLUMN STAGE (Left Card · Open 3D Star · Right Squad Card) */}
              <div className="grid grid-cols-12 gap-4 items-stretch my-auto py-1">
                {/* LEFT 5 COLUMNS: ACTIVE HUB CARD */}
                <div className="col-span-5 flex flex-col">
                  {titleHubTab === 'cup' && (
                    <div className="glass-hero-tournament rounded-2xl p-5 flex-1 flex flex-col justify-between relative overflow-hidden">
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-left">
                          <span className="inline-block px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono-num uppercase tracking-wider text-[#F5D08A] mb-1.5">
                            {currentCup.levelBadge} · {currentCup.difficultyTag}
                          </span>
                          <h1 className="text-2xl font-display font-black uppercase tracking-tight text-white leading-none">
                            {currentCup.name}
                          </h1>
                          <p className="text-xs text-stone-300 mt-1 font-mono-num">
                            vs {currentCup.rivalSquadName} ({currentCup.rivalOvr}{' '}
                            OVR)
                          </p>
                        </div>

                        {/* Golden Trophy Pedestal */}
                        <div className="w-20 h-22 rounded-2xl glass-well flex flex-col items-center justify-center p-2 shrink-0 border border-[#F5D08A]/35">
                          <div className="w-10 h-10 rounded-full glass-warm-ring flex items-center justify-center bg-[#F5D08A]/10">
                            <TrophyCupSvg
                              color={currentCup.accentColor}
                              className="w-5 h-5"
                            />
                          </div>
                          <span className="text-xs font-mono-num font-bold text-[#F5D08A] mt-1">
                            ₵{currentCup.stakeAmountGhc}
                          </span>
                        </div>
                      </div>

                      {/* 3-Tier Cup Stake Selector */}
                      <div className="glass-well rounded-xl p-1 grid grid-cols-3 gap-1 my-3">
                        {CUP_STAKES.map((cup) => {
                          const active = gameState.selectedCupId === cup.id;
                          return (
                            <button
                              key={cup.id}
                              type="button"
                              onClick={() => handleSelectCup(cup.id)}
                              className={`py-1.5 px-2 rounded-lg text-[10px] font-mono-num transition-all cursor-pointer flex flex-col items-center ${
                                active
                                  ? 'bg-[#F5D08A] text-[#1C1917] font-bold shadow-md'
                                  : 'text-stone-300 hover:text-white'
                              }`}
                            >
                              <span>{cup.name.split(' ')[0]}</span>
                              <span className="text-[9px] opacity-85">
                                ₵{cup.stakeAmountGhc}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Single Clean Primary Kickoff CTA */}
                      <button
                        type="button"
                        onClick={handleStartMatchWithLandscape}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-98"
                      >
                        <TrophyCupSvg
                          color="#1C1917"
                          className="w-4 h-4 shrink-0"
                        />
                        <span>Kick Off · ₵{currentCup.stakeAmountGhc}</span>
                      </button>
                    </div>
                  )}

                  {titleHubTab === 'squad' && (
                    <div className="glass-panel rounded-2xl p-5 flex-1 flex flex-col justify-between text-left">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono-num uppercase tracking-wider text-[#F5D08A] mb-1">
                            #{currentProfile.number} · {currentProfile.position}
                          </span>
                          <h2 className="text-2xl font-display font-black uppercase tracking-tight text-white leading-none">
                            {currentProfile.name}
                          </h2>
                        </div>

                        <div className="w-12 h-12 rounded-xl glass-warm-ring flex items-center justify-center bg-black/30 font-mono-num font-black text-base text-[#F5D08A] shrink-0">
                          {currentProfile.ovr}
                        </div>
                      </div>

                      {/* 3 Attribute Rating Boxes */}
                      <div className="grid grid-cols-3 gap-2 my-3">
                        <div className="glass-well rounded-xl p-2 text-center">
                          <div className="text-[9px] uppercase tracking-wider text-stone-400">
                            Pace
                          </div>
                          <div className="text-sm font-bold text-white font-mono-num mt-0.5">
                            {currentProfile.pac}
                          </div>
                        </div>
                        <div className="glass-well rounded-xl p-2 text-center">
                          <div className="text-[9px] uppercase tracking-wider text-stone-400">
                            Shoot
                          </div>
                          <div className="text-sm font-bold text-white font-mono-num mt-0.5">
                            {currentProfile.sho}
                          </div>
                        </div>
                        <div className="glass-well rounded-xl p-2 text-center">
                          <div className="text-[9px] uppercase tracking-wider text-stone-400">
                            Defend
                          </div>
                          <div className="text-sm font-bold text-[#F5D08A] font-mono-num mt-0.5">
                            {currentProfile.def}%
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleStartMatchWithLandscape}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Kick Off as {currentProfile.name.split(' ')[1]}</span>
                      </button>
                    </div>
                  )}

                  {titleHubTab === 'friend' && (
                    <div className="glass-hero-online rounded-2xl p-5 flex-1 flex flex-col justify-between text-left">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono-num uppercase tracking-wider text-[#F5D08A] mb-1.5">
                            ONLINE 1v1
                          </span>
                          <h2 className="text-2xl font-display font-black uppercase tracking-tight text-white leading-none">
                            PLAY WITH FRIEND
                          </h2>
                          <p className="text-xs text-stone-300 mt-1">
                            2 Devices · Shared Live Pitch
                          </p>
                        </div>
                        <GhanaFlagBadge className="w-6 h-4 shrink-0 mt-1" />
                      </div>

                      <div className="glass-well rounded-xl p-2.5 flex items-center justify-between my-3">
                        <span className="text-xs text-stone-300">
                          Selected Kit
                        </span>
                        <span className="text-xs font-semibold text-[#F5D08A] flex items-center gap-1.5">
                          <JerseyLogoSvg
                            fillColor={currentKit.primaryColor}
                            trimColor="#F5D08A"
                            kitId={currentKit.id}
                            className="w-4 h-4"
                          />
                          {currentKit.name}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenGameModeSelection('room_entry')
                          }
                          className="py-2.5 px-3 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold text-xs uppercase tracking-wider shadow-lg cursor-pointer text-center"
                        >
                          Create Room
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenGameModeSelection('room_entry')
                          }
                          className="py-2.5 px-3 rounded-xl glass-well hover:bg-white/15 text-white font-display font-semibold text-xs uppercase tracking-wider cursor-pointer text-center"
                        >
                          Join Room
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* CENTER 4 COLUMNS: 100% OPEN 3D HERO STAGE */}
                <div className="col-span-4 pointer-events-none" />

                {/* RIGHT 3 COLUMNS: CLEAN SQUAD & JERSEYS CARD */}
                <div className="col-span-3 flex flex-col">
                  <div className="glass-totw-card rounded-2xl p-3.5 flex-1 flex flex-col justify-between text-left">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-display font-black uppercase tracking-wider text-[#F5D08A]">
                        SQUAD &amp; KITS
                      </span>
                      <span className="text-[10px] font-mono-num text-stone-300">
                        #{currentProfile.number}{' '}
                        {currentProfile.name.split(' ')[1]}
                      </span>
                    </div>

                    {/* Player Shield Pyramid with In-Game Character Avatars (1 Top + 3 Bottom) */}
                    <div className="flex flex-col items-center gap-1.5 my-1.5">
                      {outfieldSquad.slice(0, 1).map((p) => {
                        const active = p.id === gameState.activePlayerId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPlayer(p.id)}
                            className={`w-34 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer transition-transform active:scale-96 ${
                              active
                                ? 'fut-player-shield-active'
                                : 'fut-player-shield opacity-80 hover:opacity-100'
                            }`}
                          >
                            <div className="text-left">
                              <div className="text-xs font-mono-num font-black text-[#F5D08A] leading-none">
                                {p.ovr}{' '}
                                <span className="text-[9px] font-normal text-stone-300">
                                  {p.position}
                                </span>
                              </div>
                              <div className="text-[11px] font-display font-bold text-white uppercase tracking-tight mt-0.5">
                                {p.name.split(' ')[1]}
                              </div>
                              <div className="text-[9px] font-mono-num text-stone-300">
                                #{p.number}
                              </div>
                            </div>
                            <div className="w-10 h-11 shrink-0 -my-1">
                              <WonkyendiGameCharacterSvg
                                idSuffix={`btn-${p.id}`}
                                number={p.number}
                                kitPrimary={currentKit.primaryColor}
                                kitSecondary={currentKit.shortsColor}
                                collarColor={currentKit.secondaryColor}
                                numberColor={currentKit.numberColor}
                                skinColor={p.skinColor}
                                hairStyle={p.hairStyle}
                                facialHair={p.facialHair}
                                kitId={currentKit.id}
                                hasSunglasses={p.hasSunglasses}
                                hasDiamondGrillz={p.hasDiamondGrillz}
                                hasTattoos={p.hasTattoos}
                                isKeeper={p.position === 'GK'}
                                pose="compact"
                              />
                            </div>
                          </button>
                        );
                      })}

                      <div className="grid grid-cols-3 gap-1.5 w-full">
                        {outfieldSquad.slice(1).map((p, idx) => {
                          const active = p.id === gameState.activePlayerId;
                          const skinTones = ['#6B4226', '#4A2C18', '#52321C'];
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleSelectPlayer(p.id)}
                              className={`rounded-xl px-1.5 py-1 flex flex-col items-center justify-between cursor-pointer transition-transform active:scale-96 ${
                                active
                                  ? 'fut-player-shield-active'
                                  : 'fut-player-shield opacity-80 hover:opacity-100'
                              }`}
                            >
                              <div className="w-full flex items-center justify-between px-0.5">
                                <span className="text-[9px] font-mono-num font-black text-[#F5D08A] leading-none">
                                  {p.ovr}
                                </span>
                                <span className="text-[8px] font-mono-num text-stone-300 leading-none">
                                  #{p.number}
                                </span>
                              </div>
                              <div className="w-8 h-9 my-0.5">
                                <WonkyendiGameCharacterSvg
                                  idSuffix={`btn-sub-${p.id}`}
                                  number={p.number}
                                  kitPrimary={currentKit.primaryColor}
                                  kitSecondary={currentKit.shortsColor}
                                  collarColor={currentKit.secondaryColor}
                                  numberColor={currentKit.numberColor}
                                  skinColor={p.skinColor || skinTones[idx % skinTones.length]}
                                  hairStyle={p.hairStyle}
                                  facialHair={p.facialHair}
                                  kitId={currentKit.id}
                                  hasSunglasses={p.hasSunglasses}
                                  hasDiamondGrillz={p.hasDiamondGrillz}
                                  hasTattoos={p.hasTattoos}
                                  isKeeper={p.position === 'GK'}
                                  pose="compact"
                                />
                              </div>
                              <div className="text-[9px] font-display font-bold text-white uppercase truncate max-w-full leading-none">
                                {p.name.split(' ')[1]}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 5-Jersey Selector Row */}
                    <div>
                      <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-stone-400 mb-1">
                        <span>Jersey</span>
                        <span className="text-[#F5D08A] font-medium truncate max-w-[130px]">
                          {currentKit.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {JERSEY_PRESETS.map((kit) => {
                          const active = kit.id === gameState.selectedJersey;
                          return (
                            <button
                              key={kit.id}
                              type="button"
                              onClick={() => handleSelectJersey(kit.id)}
                              className={`py-1 rounded-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer border transition-all ${
                                active
                                  ? 'bg-[#F5D08A]/25 border-[#F5D08A]'
                                  : 'bg-black/35 border-white/10 opacity-75 hover:opacity-100'
                              }`}
                              title={kit.name}
                            >
                              <JerseyLogoSvg
                                fillColor={kit.primaryColor}
                                trimColor={active ? '#F5D08A' : '#E7E5E4'}
                                kitId={kit.id}
                                className="w-4 h-4"
                              />
                              <span className="text-[7px] font-bold uppercase text-stone-200 leading-none">
                                {kit.shortLabel || kit.name.split(' ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. BOTTOM SLEEK FROSTED NAVIGATION DOCK (Single Clean Bar) */}
              <div className="glass-nav-dock rounded-2xl overflow-hidden flex items-stretch h-13">
                {/* Brand Emblem Cell */}
                <div className="px-3.5 flex items-center justify-center border-r border-white/12 bg-black/25 shrink-0">
                  <GhanaFlagBadge className="w-5 h-3.5" />
                </div>

                {/* TAB 1: WONKYENDI CUP */}
                <button
                  type="button"
                  onClick={() => setTitleHubTab('cup')}
                  className={`px-5 flex items-center gap-2.5 border-r border-white/12 cursor-pointer transition-all flex-1 ${
                    titleHubTab === 'cup'
                      ? 'bg-[#F5D08A]/18 text-white border-b-2 border-b-[#F5D08A]'
                      : 'hover:bg-white/5 text-stone-300 hover:text-white'
                  }`}
                >
                  <TrophyCupSvg color="#F5D08A" className="w-4 h-4 shrink-0" />
                  <div className="text-left">
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-white">
                      Wonkyendi Cup
                    </div>
                    <div className="text-[9px] text-[#F5D08A] font-mono-num">
                      vs Computer
                    </div>
                  </div>
                </button>

                {/* TAB 2: SQUAD & KITS */}
                <button
                  type="button"
                  onClick={() => setTitleHubTab('squad')}
                  className={`px-5 flex items-center gap-2.5 border-r border-white/12 cursor-pointer transition-all flex-1 ${
                    titleHubTab === 'squad'
                      ? 'bg-[#F5D08A]/18 text-white border-b-2 border-b-[#F5D08A]'
                      : 'hover:bg-white/5 text-stone-300 hover:text-white'
                  }`}
                >
                  <JerseyLogoSvg
                    fillColor={currentKit.primaryColor}
                    trimColor="#F5D08A"
                    kitId={currentKit.id}
                    className="w-4 h-4 shrink-0"
                  />
                  <div className="text-left">
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-white">
                      Squad &amp; Kits
                    </div>
                    <div className="text-[9px] text-stone-400">
                      {currentKit.name}
                    </div>
                  </div>
                </button>

                {/* TAB 3: PLAY WITH FRIEND */}
                <button
                  type="button"
                  onClick={() => {
                    setTitleHubTab('friend');
                    handleOpenGameModeSelection('room_entry');
                  }}
                  className={`px-5 flex items-center gap-2.5 border-r border-white/12 cursor-pointer transition-all flex-1 ${
                    titleHubTab === 'friend'
                      ? 'bg-[#F5D08A]/18 text-white border-b-2 border-b-[#F5D08A]'
                      : 'hover:bg-white/5 text-stone-300 hover:text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <div className="text-left">
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-white">
                      Play With Friend
                    </div>
                    <div className="text-[9px] text-stone-400">Online 1v1</div>
                  </div>
                </button>

                {/* RIGHT-SIDE UTILITY CELLS: SETTINGS (Opens Full Settings Modal) & CONTROLS */}
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="w-13 flex items-center justify-center border-r border-white/12 hover:bg-white/10 text-stone-200 hover:text-[#F5D08A] cursor-pointer transition-colors shrink-0"
                  title="Game Settings"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(true)}
                  className="w-13 flex items-center justify-center hover:bg-white/10 text-[#F5D08A] hover:text-white cursor-pointer transition-colors shrink-0"
                  title="Controls Guide"
                >
                  <HowToPlayIconSvg className="w-5 h-5" />
                </button>
              </div>
            </FitStageBox>
          </div>
        )}

      {/* =====================================================================
          2. ACTIVE GAMEPLAY HUD — ULTRA-CLEAN EA FC / eFOOTBALL BROADCAST UI
             Only a sleek top Broadcast Scorebug + top-right Pause icon, and
             bottom controls. Zero clutter over the live 3D pitch!
         ===================================================================== */}
      {(gameState.phase === 'playing' || gameState.phase === 'goal_scored') && (
        <div className="relative z-10 w-full h-full pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 overflow-hidden">
          {/* TOP BAR: Sleek Broadcast Scorebug (Left/Center) + Minimal Pause Icon (Right) */}
          <div className="w-full flex items-start justify-between gap-2">
            {/* Broadcast Scorebug */}
            {(() => {
              const p1JerseyObj =
                gameMode === 'friend' && mpRoom?.p1
                  ? JERSEY_PRESETS.find((k) => k.id === mpRoom.p1?.jerseyId) ||
                    JERSEY_PRESETS[0]
                  : currentKit;
              const p2JerseyObj =
                gameMode === 'friend' && mpRoom?.p2
                  ? JERSEY_PRESETS.find((k) => k.id === mpRoom.p2?.jerseyId) ||
                    JERSEY_PRESETS[3]
                  : JERSEY_PRESETS.find(
                      (k) =>
                        k.id ===
                        getDistinctJerseyId('red_kumasi', currentKit.id)
                    ) || JERSEY_PRESETS[3];

              const p1Label =
                gameMode === 'friend' && mpRoom
                  ? mpRoom.p1?.name?.slice(0, 10) || 'P1'
                  : 'GHA';
              const p2Label =
                gameMode === 'friend' && mpRoom
                  ? mpRoom.p2?.name?.slice(0, 10) || 'P2'
                  : currentCup.rivalSquadName.split(' ')[0].toUpperCase().slice(0, 3);

              return (
                <div className="glass-panel rounded-full pl-2.5 pr-3 py-1 flex items-center gap-2 sm:gap-3 pointer-events-auto shadow-lg">
                  {/* P1 Side */}
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-3.5 rounded-[3px] border border-white/40 shrink-0"
                      style={{ backgroundColor: p1JerseyObj.primaryColor }}
                    />
                    <span className="text-xs sm:text-sm font-display font-bold text-[#F5D08A] tracking-tight truncate max-w-[78px] sm:max-w-[110px]">
                      {p1Label}
                    </span>
                  </div>

                  {/* Score & Clock Pill */}
                  <div className="glass-well rounded-full px-2.5 py-0.5 flex items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-white font-mono-num">
                      {gameState.playerScore}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px] sm:text-xs font-mono-num text-[#F5D08A] font-semibold">
                      {gameState.isOvertime
                        ? 'OT'
                        : formatClock(gameState.matchTimeRemaining)}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-white font-mono-num">
                      {gameState.rivalScore}
                    </span>
                  </div>

                  {/* P2 / Rival Side */}
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs sm:text-sm font-display font-bold tracking-tight truncate max-w-[78px] sm:max-w-[110px] ${
                        gameMode === 'friend' ? 'text-emerald-300' : 'text-stone-200'
                      }`}
                    >
                      {p2Label}
                    </span>
                    <span
                      className="w-2.5 h-3.5 rounded-[3px] border border-white/40 shrink-0"
                      style={{ backgroundColor: p2JerseyObj.primaryColor }}
                    />
                  </div>
                </div>
              );
            })()}

            {/* Subtle Peer Emote Toast (only visible for 2.5s when a player sends an emote from Pause/Goal) */}
            {gameMode === 'friend' && mpRoom && gameState.activeEmote && (
              <div className="glass-panel rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1.5 shadow-lg border border-white/15">
                <span className="text-[#F5D08A]">
                  {gameState.activeEmote.slot === 'p1'
                    ? mpRoom.p1?.name || 'P1'
                    : mpRoom.p2?.name || 'P2'}
                  :
                </span>
                <span className="text-white">{gameState.activeEmote.text}</span>
              </div>
            )}

            {/* Top-Right: Single Clean Pause Icon Button */}
            <button
              type="button"
              aria-label="Pause Match"
              onClick={() => sceneManagerRef.current?.togglePause()}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full glass-panel flex items-center justify-center text-white hover:text-[#F5D08A] active:scale-95 transition-transform pointer-events-auto cursor-pointer shadow-md"
              title="Pause Match & Settings (P / Esc)"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="5" width="4" height="14" rx="1.2" />
                <rect x="14" y="5" width="4" height="14" rx="1.2" />
              </svg>
            </button>
          </div>

          {/* BOTTOM CONTROLS: Interactive FIFA/PES Goal Celebration Bar + Live Human Steering Stick */}
          {gameState.phase === 'goal_scored' ? (
            <div className="w-full flex items-end justify-between gap-2 pb-1 px-1 sm:px-3 pointer-events-none">
              {showVirtualGamepad ? (
                <div className="flex flex-col items-center gap-1 pointer-events-auto shrink-0">
                  <div className="glass-panel rounded-full px-2.5 py-0.5 text-[9px] font-semibold text-[#F5D08A]">
                    Steer Celebration
                  </div>
                  <GlassVirtualJoystick
                    isRotatedLandscape={isRotatedLandscape}
                    onMove={(dx, dz) =>
                      sceneManagerRef.current?.setTouchJoystick(dx, dz)
                    }
                  />
                </div>
              ) : (
                <div className="hidden sm:block" />
              )}

              <div className="glass-panel rounded-[26px] px-4 py-3 max-w-xl w-full flex flex-col sm:flex-row items-center justify-between gap-2.5 pointer-events-auto mx-auto">
                <div className="text-center sm:text-left">
                  <div className="text-[10px] text-[#F5D08A] font-semibold">
                    GOAL! · STEER WITH WASD / STICK
                  </div>
                  <div className="text-sm sm:text-base font-display font-medium text-white">
                    {gameState.lastScorerName} ({gameState.playerScore} -{' '}
                    {gameState.rivalScore})
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {(
                    [
                      {
                        id: 'run' as CelebrationMove,
                        label: '🏃 Run',
                        keyHint: 'R',
                      },
                      {
                        id: 'knee_slide' as CelebrationMove,
                        label: '△ Knee Slide',
                        keyHint: 'Q',
                      },
                      {
                        id: 'backflip' as CelebrationMove,
                        label: '◯ Backflip',
                        keyHint: 'Space',
                      },
                      {
                        id: 'dance' as CelebrationMove,
                        label: '✕ Azonto Dance',
                        keyHint: 'E',
                      },
                    ] as const
                  ).map((btn) => {
                    const active = gameState.celebrationMove === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() =>
                          sceneManagerRef.current?.triggerCelebrationMove(btn.id)
                        }
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F5D08A] text-[#1C1917] font-semibold shadow-md'
                            : 'glass-well text-stone-200 hover:text-white'
                        }`}
                        title={`Shortcut: ${btn.keyHint}`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      sceneManagerRef.current?.skipGoalCelebration()
                    }
                    className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-medium text-white cursor-pointer"
                    title="Skip Celebration to Kickoff (Enter)"
                  >
                    Skip ⏭
                  </button>
                </div>
              </div>
            </div>
          ) : showVirtualGamepad ? (
            <div className="w-full flex items-end justify-between pb-1 px-1 sm:px-3 pointer-events-none">
              {/* LEFT: Glass Virtual Joystick + Slim Stamina/Power Micro-Bar */}
              <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
                <div className="glass-panel rounded-full px-2.5 py-1 flex items-center gap-2">
                  <span className="text-[9px] font-mono-num text-[#F5D08A] font-semibold">
                    #{currentProfile.number}
                  </span>
                  <div className="w-10 h-1 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${gameState.stamina}%` }}
                    />
                  </div>
                  {gameState.shotCharge > 0.02 && (
                    <div className="w-8 h-1 bg-white/15 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F5D08A]"
                        style={{ width: `${gameState.shotCharge * 100}%` }}
                      />
                    </div>
                  )}
                </div>

                <GlassVirtualJoystick
                  isRotatedLandscape={isRotatedLandscape}
                  onMove={(dx, dz) =>
                    sceneManagerRef.current?.setTouchJoystick(dx, dz)
                  }
                />
              </div>

              {/* RIGHT: Multi-Touch Geometric Console Action Pad (△ Top, □ Left, ◯ Right, ✕ Bottom — Neutral until touched!) */}
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 pointer-events-auto touch-none select-none">
                {/* TOP: △ Triangle (Tap = Through Pass / Switch Player | Hold with ball = Skill Dribble!) */}
                <button
                  type="button"
                  aria-label="Triangle Button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn('triangle');
                    sceneManagerRef.current?.startTouchTriangleHold();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn((prev) =>
                      prev === 'triangle' ? null : prev
                    );
                    sceneManagerRef.current?.endTouchTriangleHold();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    setActivePadBtn((prev) =>
                      prev === 'triangle' ? null : prev
                    );
                    sceneManagerRef.current?.endTouchTriangleHold(true);
                  }}
                  onLostPointerCapture={() => {
                    setActivePadBtn((prev) =>
                      prev === 'triangle' ? null : prev
                    );
                    sceneManagerRef.current?.endTouchTriangleHold();
                  }}
                  className={`absolute top-0 left-1/2 -translate-x-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    activePadBtn === 'triangle'
                      ? 'glass-warm-ring text-[#F5D08A] scale-95'
                      : 'text-white'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 4.5 20 18.5 4 18.5" />
                  </svg>
                </button>

                {/* LEFT: □ Box / Square (Shot on Target for Scoring! Neutral until touched) */}
                <button
                  type="button"
                  aria-label="Square Button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn('square');
                    sceneManagerRef.current?.startTouchSquareShot();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn((prev) => (prev === 'square' ? null : prev));
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    setActivePadBtn((prev) => (prev === 'square' ? null : prev));
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  onLostPointerCapture={() => {
                    setActivePadBtn((prev) => (prev === 'square' ? null : prev));
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  className={`absolute left-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    activePadBtn === 'square'
                      ? 'glass-warm-ring text-[#F5D08A] scale-95'
                      : 'text-white'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4.5 h-4.5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="5.5" y="5.5" width="13" height="13" rx="1.5" />
                  </svg>
                </button>

                {/* RIGHT: ◯ Circle (Tap with ball = Shoot Without Target unless aimed | Hold with ball = Skill Dribble | Without ball = Cut & Slide) */}
                <button
                  type="button"
                  aria-label="Circle Button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn('circle');
                    sceneManagerRef.current?.startTouchCircleHold();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn((prev) => (prev === 'circle' ? null : prev));
                    sceneManagerRef.current?.endTouchCircleHold();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    setActivePadBtn((prev) => (prev === 'circle' ? null : prev));
                    sceneManagerRef.current?.endTouchCircleHold(true);
                  }}
                  onLostPointerCapture={() => {
                    setActivePadBtn((prev) => (prev === 'circle' ? null : prev));
                    sceneManagerRef.current?.endTouchCircleHold();
                  }}
                  className={`absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    activePadBtn === 'circle'
                      ? 'glass-warm-ring text-[#F5D08A] scale-95'
                      : 'text-white'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <circle cx="12" cy="12" r="7" />
                  </svg>
                </button>

                {/* BOTTOM: ✕ Cross / X (Tap = Pass to Teammates | Hold = Force Tackle) */}
                <button
                  type="button"
                  aria-label="X Button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn('cross');
                    sceneManagerRef.current?.startTouchPassOrHoldTackle();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                    setActivePadBtn((prev) => (prev === 'cross' ? null : prev));
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    setActivePadBtn((prev) => (prev === 'cross' ? null : prev));
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  onLostPointerCapture={() => {
                    setActivePadBtn((prev) => (prev === 'cross' ? null : prev));
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    activePadBtn === 'cross'
                      ? 'glass-warm-ring text-[#F5D08A] scale-95'
                      : 'text-white'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
                    <line x1="17.5" y1="6.5" x2="6.5" y2="17.5" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            /* DESKTOP COMPACT CORNER PLAYER STATUS HUD (Leaves center pitch 100% open) */
            <div className="flex justify-start w-full pointer-events-none">
              <div className="glass-panel rounded-full px-4 py-1.5 flex items-center gap-3.5">
                <span className="text-xs font-display font-semibold text-[#F5D08A] font-mono-num">
                  #{currentProfile.number} {currentProfile.name.split(' ').pop()}
                </span>

                <div className="flex items-center gap-2 w-24">
                  <span className="text-[10px] text-stone-300">STA</span>
                  <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${gameState.stamina}%` }}
                    />
                  </div>
                </div>

                {gameState.shotCharge > 0.02 && (
                  <div className="flex items-center gap-2 w-20">
                    <span className="text-[10px] text-[#F5D08A]">PWR</span>
                    <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F5D08A]"
                        style={{ width: `${gameState.shotCharge * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          3. PAUSE / VICTORY CELEBRATION / GAME OVER & MULTIPLAYER REMATCH OVERLAY
         ===================================================================== */}
      {(gameState.phase === 'paused' ||
        gameState.phase === 'victory' ||
        gameState.phase === 'gameover') && (
        <div
          className={`relative z-20 w-full h-full flex justify-center p-3 sm:p-4 ${
            gameState.phase === 'paused'
              ? 'items-center bg-black/50'
              : 'items-end pb-4 sm:pb-6 bg-transparent pointer-events-none'
          }`}
        >
          {gameMode === 'friend' &&
          mpRoom &&
          (gameState.phase === 'victory' || gameState.phase === 'gameover') ? (
            /* ONLINE MULTIPLAYER RESULTS & REMATCH SCREEN */
            <FitStageBox
              designWidth={540}
              designHeight={268}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-5 flex flex-col justify-between text-center pointer-events-auto"
            >
              {(() => {
                const p1Name = mpRoom.p1?.name || 'Player 1';
                const p2Name = mpRoom.p2?.name || 'Player 2';
                const p1Team =
                  TEAM_CHOICES.find((t) => t.id === mpRoom.p1?.teamId) ||
                  TEAM_CHOICES[0];
                const p2Team =
                  TEAM_CHOICES.find((t) => t.id === mpRoom.p2?.teamId) ||
                  TEAM_CHOICES[1];
                const p1Won = gameState.playerScore >= gameState.rivalScore;
                const winnerName = p1Won ? p1Name : p2Name;
                const winnerTeamName = p1Won ? p1Team.name : p2Team.name;
                const myInfo = mpSlot === 'p1' ? mpRoom.p1 : mpRoom.p2;
                const oppInfo = mpSlot === 'p1' ? mpRoom.p2 : mpRoom.p1;

                return (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-left">
                        <div className="w-11 h-11 rounded-full glass-warm-ring flex items-center justify-center bg-white/5 shrink-0">
                          <TrophyCupSvg color="#F5D08A" className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-[11px] text-[#F5D08A] font-mono-num">
                            Online Multiplayer · Room {mpRoom.roomCode}
                          </div>
                          <h2 className="text-lg font-display font-semibold text-white">
                            Winner: {winnerName} ({winnerTeamName})
                          </h2>
                        </div>
                      </div>

                      <div className="px-3 py-1 rounded-full bg-white/10 text-xs font-mono-num text-white">
                        Full Time · {gameState.playerScore} -{' '}
                        {gameState.rivalScore}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div
                        className={`glass-well rounded-2xl p-3 text-left border ${
                          p1Won
                            ? 'border-[#F5D08A]/60 bg-[#F5D08A]/10'
                            : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#F5D08A]">
                            P1 · {p1Name} {mpSlot === 'p1' ? '(You)' : ''}
                          </span>
                          {p1Won && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5D08A] text-[#1C1917] font-bold">
                              WINNER
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          Team: {p1Team.name}
                        </div>
                        <div className="text-xl font-display font-bold text-white font-mono-num mt-1">
                          {gameState.playerScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals ({gameState.playerTackles} tackles)
                          </span>
                        </div>
                      </div>

                      <div
                        className={`glass-well rounded-2xl p-3 text-left border ${
                          !p1Won
                            ? 'border-[#38BDF8]/60 bg-[#38BDF8]/10'
                            : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#38BDF8]">
                            P2 · {p2Name} {mpSlot === 'p2' ? '(You)' : ''}
                          </span>
                          {!p1Won && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#38BDF8] text-[#1C1917] font-bold">
                              WINNER
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          Team: {p2Team.name}
                        </div>
                        <div className="text-xl font-display font-bold text-white font-mono-num mt-1">
                          {gameState.rivalScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals ({gameState.rivalTackles} tackles)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="text-left text-[11px] text-stone-300">
                        {myInfo?.rematchRequested
                          ? 'Rematch requested — waiting for friend...'
                          : oppInfo?.rematchRequested
                          ? `${oppInfo.name} wants a Rematch!`
                          : 'Ready for another match?'}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => mpClientRef.current?.requestRematch()}
                          disabled={Boolean(myInfo?.rematchRequested)}
                          className={`px-5 py-2 rounded-full font-semibold text-xs cursor-pointer transition-all ${
                            myInfo?.rematchRequested
                              ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                              : 'bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] shadow-lg'
                          }`}
                        >
                          {myInfo?.rematchRequested
                            ? 'Rematch Sent ✓'
                            : oppInfo?.rematchRequested
                            ? 'Accept Rematch'
                            : 'Rematch'}
                        </button>

                        <button
                          type="button"
                          onClick={handleLeaveMultiplayerToModes}
                          className="px-4 py-2 rounded-full glass-well text-stone-200 hover:text-white font-medium text-xs cursor-pointer"
                        >
                          Game Mode Selection
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </FitStageBox>
          ) : gameMode === 'friend' &&
            mpRoom &&
            gameState.phase === 'paused' ? (
            /* ONLINE MULTIPLAYER SYNCHRONIZED PAUSE SCREEN (AFFECTS BOTH PEERS) */
            <FitStageBox
              designWidth={540}
              designHeight={280}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-5 flex flex-col justify-between text-center pointer-events-auto"
            >
              {(() => {
                const p1Name = mpRoom.p1?.name || 'Player 1';
                const p2Name = mpRoom.p2?.name || 'Player 2';
                const p1Team =
                  TEAM_CHOICES.find((t) => t.id === mpRoom.p1?.teamId) ||
                  TEAM_CHOICES[0];
                const p2Team =
                  TEAM_CHOICES.find((t) => t.id === mpRoom.p2?.teamId) ||
                  TEAM_CHOICES[1];
                const pausedByLabel =
                  gameState.pausedBySlot === 'p2'
                    ? `Paused by P2 · ${p2Name}`
                    : `Paused by P1 · ${p1Name}`;

                return (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-left">
                        <div className="w-11 h-11 rounded-full glass-warm-ring flex items-center justify-center bg-white/5 shrink-0">
                          <GhanaFlagBadge className="w-6 h-4" />
                        </div>
                        <div>
                          <div className="text-[11px] text-[#F5D08A] font-mono-num">
                            Synchronized 1v1 Pause · Room {mpRoom.roomCode}
                          </div>
                          <h2 className="text-lg font-display font-semibold text-white">
                            {pausedByLabel}
                          </h2>
                        </div>
                      </div>

                      <div className="px-3 py-1 rounded-full bg-white/10 text-xs font-mono-num text-white">
                        {gameState.isOvertime
                          ? 'GOLDEN GOAL OT'
                          : formatClock(gameState.matchTimeRemaining)}{' '}
                        · {gameState.playerScore} - {gameState.rivalScore}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="glass-well rounded-2xl p-2.5 text-left border border-[#F5D08A]/40">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#F5D08A]">
                            P1 · {p1Name} {mpSlot === 'p1' ? '(You)' : ''}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {p1Team.name}
                          </span>
                        </div>
                        <div className="text-lg font-display font-bold text-white font-mono-num mt-0.5">
                          {gameState.playerScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals · {gameState.playerTackles} tackles
                          </span>
                        </div>
                      </div>

                      <div className="glass-well rounded-2xl p-2.5 text-left border border-[#38BDF8]/40">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#38BDF8]">
                            P2 · {p2Name} {mpSlot === 'p2' ? '(You)' : ''}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {p2Team.name}
                          </span>
                        </div>
                        <div className="text-lg font-display font-bold text-white font-mono-num mt-0.5">
                          {gameState.rivalScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals · {gameState.rivalTackles} tackles
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Match Settings Row inside Pause Menu (Camera Angle, Sound, Emotes) */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCycleCameraPreset}
                          className="px-3 py-1 rounded-full glass-well text-[11px] text-stone-200 hover:text-white cursor-pointer"
                        >
                          Camera: {gameState.activeCameraZone}
                        </button>

                        <button
                          type="button"
                          onClick={() => sceneManagerRef.current?.toggleMute()}
                          className="px-3 py-1 rounded-full glass-well text-[11px] text-stone-200 hover:text-white cursor-pointer"
                        >
                          {gameState.isMuted ? 'Sound: Off' : 'Sound: On'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {[
                          { emoji: '🔥', text: '🔥 Ready!' },
                          { emoji: '👏', text: '👏 Good Game!' },
                          { emoji: '⚡', text: '⚡ Let’s Go!' },
                        ].map((item) => (
                          <button
                            key={item.emoji}
                            type="button"
                            onClick={() =>
                              sceneManagerRef.current?.triggerMultiplayerEmote(
                                item.text
                              )
                            }
                            className="px-2.5 py-1 rounded-full glass-well text-xs hover:bg-white/15 cursor-pointer"
                            title={`Send "${item.text}"`}
                          >
                            {item.emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => sceneManagerRef.current?.togglePause()}
                        className="px-5 py-2 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-semibold text-xs cursor-pointer shadow-lg"
                      >
                        Resume Match for Both
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsHowToPlayOpen(true)}
                        className="px-3.5 py-2 rounded-full glass-well text-stone-200 hover:text-white font-medium text-xs cursor-pointer"
                      >
                        Controls
                      </button>

                      <button
                        type="button"
                        onClick={handleLeaveMultiplayerToModes}
                        className="px-3.5 py-2 rounded-full glass-well text-stone-300 hover:text-white font-medium text-xs cursor-pointer"
                      >
                        Leave
                      </button>
                    </div>
                  </>
                );
              })()}
            </FitStageBox>
          ) : (
            /* SINGLE-PLAYER COMPUTER MODE PAUSE / VICTORY / GAMEOVER OVERLAY */
            <FitStageBox
              designWidth={500}
              designHeight={262}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-5 flex flex-col justify-between text-center pointer-events-auto"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-left">
                  <div className="w-11 h-11 rounded-full glass-warm-ring flex items-center justify-center bg-white/5 shrink-0">
                    <TrophyCupSvg
                      color={currentCup.accentColor}
                      className="w-5 h-5"
                    />
                  </div>

                  <div>
                    <div className="text-xs text-stone-300">
                      {currentCup.name} · GH₵{' '}
                      {currentCup.stakeAmountGhc.toLocaleString()} Stakes
                    </div>
                    <h2 className="text-lg font-display font-medium text-white">
                      {gameState.phase === 'paused'
                        ? 'Match Paused'
                        : gameState.phase === 'victory'
                        ? `Champions! You Won the ${currentCup.name}!`
                        : 'Rival Squad Took the Cup'}
                    </h2>
                  </div>
                </div>

                {gameState.phase === 'paused' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCycleCameraPreset}
                      className="px-3 py-1 rounded-full glass-well text-[11px] text-stone-200 hover:text-white cursor-pointer"
                    >
                      Cam: {gameState.activeCameraZone}
                    </button>
                    <button
                      type="button"
                      onClick={() => sceneManagerRef.current?.toggleMute()}
                      className="px-3 py-1 rounded-full glass-well text-[11px] text-stone-200 hover:text-white cursor-pointer"
                    >
                      {gameState.isMuted ? 'Muted' : 'Sound On'}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="glass-well rounded-2xl p-2.5">
                  <div className="text-xs text-stone-400">Your Squad</div>
                  <div className="text-lg font-display font-medium text-[#F5D08A] font-mono-num">
                    {gameState.playerScore}{' '}
                    <span className="text-xs text-stone-400">
                      ({gameState.playerTackles} tackles)
                    </span>
                  </div>
                </div>
                <div className="glass-well rounded-2xl p-2.5">
                  <div className="text-xs text-stone-400">Rival Squad</div>
                  <div className="text-lg font-display font-medium text-white font-mono-num">
                    {gameState.rivalScore}{' '}
                    <span className="text-xs text-stone-400">
                      ({gameState.rivalTackles} tackles)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2">
                {gameState.phase === 'paused' && (
                  <button
                    type="button"
                    onClick={() => sceneManagerRef.current?.togglePause()}
                    className="px-5 py-2 rounded-full bg-[#F5D08A] text-[#1C1917] font-semibold text-xs cursor-pointer"
                  >
                    Resume Match
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(true)}
                  className="px-4 py-2 rounded-full glass-well text-stone-200 hover:text-white font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <HowToPlayIconSvg className="w-3.5 h-3.5 text-[#F5D08A]" />
                  <span>How to Play</span>
                </button>

                {gameMode === 'computer' && (
                  <button
                    type="button"
                    onClick={handleStartMatchWithLandscape}
                    className="px-5 py-2 rounded-full bg-[#F5D08A] text-[#1C1917] font-semibold text-xs cursor-pointer"
                  >
                    {gameState.phase === 'paused'
                      ? 'Restart Match'
                      : 'Play Again for Cup'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (gameMode === 'friend') {
                      handleLeaveMultiplayerToModes();
                    } else {
                      sceneManagerRef.current?.returnToTitle();
                    }
                  }}
                  className="px-4 py-2 rounded-full glass-well text-stone-300 hover:text-white font-medium text-xs cursor-pointer"
                >
                  {gameMode === 'friend' ? 'Leave Match' : 'Main Menu'}
                </button>
              </div>
            </FitStageBox>
          )}
        </div>
      )}

      {/* =====================================================================
          3B. GAME MODE SELECTION & ONLINE MULTIPLAYER HUB (CREATE / JOIN / LOBBY)
         ===================================================================== */}
      {isMultiplayerHubOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-md pointer-events-auto"
          onClick={() => setIsMultiplayerHubOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <FitStageBox
              designWidth={640}
              designHeight={355}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-2xl p-4.5 flex flex-col justify-between text-left"
            >
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={inEngineIconUrl}
                    alt="Wonkyendi"
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-lg object-cover border border-[#F5D08A]/50 shrink-0"
                  />
                  <div>
                    <h2 className="text-base font-display font-bold uppercase tracking-wider text-white leading-tight">
                      {mpHubStep === 'mode_select'
                        ? 'GAME MODES'
                        : mpHubStep === 'room_entry'
                        ? 'ONLINE 1v1'
                        : `ROOM ${mpRoom?.roomCode || ''}`}
                    </h2>
                    <span className="text-[11px] text-[#F5D08A]">
                      {mpHubStep === 'mode_select'
                        ? 'Solo Cup or Online 1v1'
                        : mpHubStep === 'room_entry'
                        ? 'Create or join a 2-player room'
                        : 'Select kit & mark Ready'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {mpHubStep !== 'mode_select' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (mpHubStep === 'lobby') {
                          mpClientRef.current?.leaveRoom();
                          setMpRoom(null);
                          setMpHubStep('room_entry');
                        } else {
                          setMpHubStep('mode_select');
                        }
                      }}
                      className="px-3 py-1 rounded-xl glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                    >
                      ← Back
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsMultiplayerHubOpen(false)}
                    className="px-3 py-1 rounded-xl glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* STEP 1: GAME MODE SELECTION (PLAY AGAINST COMPUTER vs PLAY WITH A FRIEND) */}
              {mpHubStep === 'mode_select' && (
                <div className="grid grid-cols-2 gap-3.5 my-2 flex-1 items-stretch">
                  {/* Option 1: Play Against Computer */}
                  <div className="glass-hero-tournament rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-black/35 border border-[#F5D08A]/40 text-[#F5D08A] text-[10px] font-bold uppercase tracking-wider">
                          SOLO CUP
                        </span>
                        <TrophyCupSvg color="#F5D08A" className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-display font-black uppercase tracking-tight text-white">
                        Vs Computer
                      </h3>
                      <p className="text-xs text-stone-300 mt-1">
                        3 Cup Tiers · ₵100 to ₵5000 Prize
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setGameMode('computer');
                          setIsMultiplayerHubOpen(false);
                          handleStartMatchWithLandscape();
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold uppercase tracking-wider text-xs cursor-pointer shadow-md"
                      >
                        Kick Off
                      </button>
                    </div>
                  </div>

                  {/* Option 2: Play With a Friend */}
                  <div className="glass-hero-online rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-black/35 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          ONLINE 1v1
                        </span>
                        <GhanaFlagBadge className="w-5 h-3.5" />
                      </div>
                      <h3 className="text-lg font-display font-black uppercase tracking-tight text-white">
                        Play With Friend
                      </h3>
                      <p className="text-xs text-stone-300 mt-1">
                        Live 2-Device Match · Room Code
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setGameMode('friend');
                          setMpHubStep('room_entry');
                        }}
                        className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091510] font-display font-bold uppercase tracking-wider text-xs cursor-pointer shadow-md"
                      >
                        Open Room →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: CREATE OR JOIN ROOM + PLAYER NAME + TEAM + ALL 4 JERSEYS */}
              {mpHubStep === 'room_entry' && (
                <div className="grid grid-cols-12 gap-3 my-1 flex-1 items-stretch">
                  {/* Left 6 Cols: Player Name + Team Choice + 4 Jersey Presets */}
                  <div className="col-span-6 glass-well rounded-2xl p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-stone-300">
                          1. Player Name
                        </label>
                        <button
                          type="button"
                          onClick={handlePlayAsGuestName}
                          className="text-[10px] text-[#F5D08A] hover:underline cursor-pointer"
                        >
                          Guest
                        </button>
                      </div>
                      <input
                        type="text"
                        value={playerNameInput}
                        onChange={(e) => setPlayerNameInput(e.target.value)}
                        placeholder="Your name..."
                        maxLength={20}
                        className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-[#F5D08A]"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-medium text-stone-300 block mb-1">
                        2. Team
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {TEAM_CHOICES.map((team) => {
                          const active = selectedMpTeamId === team.id;
                          return (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => setSelectedMpTeamId(team.id)}
                              className={`rounded-xl px-2.5 py-1.5 text-left transition-all cursor-pointer border ${
                                active
                                  ? 'bg-white/15 border-[#F5D08A] shadow-sm'
                                  : 'bg-black/25 border-white/10 opacity-80 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-display font-semibold text-white truncate">
                                  {team.name}
                                </span>
                                <span className="text-[10px] font-mono-num text-[#F5D08A]">
                                  {team.ovr}
                                </span>
                              </div>
                              <div className="text-[9px] text-stone-400 truncate">
                                {team.starCaptain}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-medium text-stone-300">
                          3. Kit
                        </span>
                        <span className="text-[10px] text-[#F5D08A]">
                          {
                            JERSEY_PRESETS.find(
                              (k) => k.id === selectedMpJerseyId
                            )?.name
                          }
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1">
                        {JERSEY_PRESETS.map((kit) => {
                          const active = selectedMpJerseyId === kit.id;
                          return (
                            <button
                              key={kit.id}
                              type="button"
                              onClick={() => setSelectedMpJerseyId(kit.id)}
                              className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer border transition-all ${
                                active
                                  ? 'bg-white/15 border-[#F5D08A] shadow-sm'
                                  : 'bg-black/25 border-white/10 opacity-75 hover:opacity-100'
                              }`}
                              title={kit.name}
                            >
                              <JerseyLogoSvg
                                fillColor={kit.primaryColor}
                                trimColor={active ? '#F5D08A' : '#E7E5E4'}
                                kitId={kit.id}
                                className="w-4 h-4"
                              />
                              <span className="text-[8px] text-stone-200 truncate">
                                {kit.shortLabel || kit.name.split(' ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right 6 Cols: Create Private Room OR Join Friend's Room */}
                  <div className="col-span-6 flex flex-col justify-between gap-2.5">
                    <div className="glass-well rounded-2xl p-3 flex flex-col justify-between flex-1">
                      <div>
                        <div className="text-xs font-display font-semibold text-white">
                          Create Room
                        </div>
                        <div className="text-[10px] text-stone-400 mt-0.5">
                          Get a 6-character code to share.
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={mpBusy}
                        onClick={handleCreateRoom}
                        className="w-full mt-2 py-2 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold uppercase tracking-wider text-xs cursor-pointer shadow-md disabled:opacity-50"
                      >
                        {mpBusy ? 'Creating...' : 'Create Room'}
                      </button>
                    </div>

                    <div className="glass-well rounded-2xl p-3 flex flex-col justify-between flex-1">
                      <div className="text-xs font-display font-semibold text-white">
                        Join Room
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <input
                          type="text"
                          value={joinRoomCodeInput}
                          onChange={(e) =>
                            setJoinRoomCodeInput(e.target.value.toUpperCase())
                          }
                          placeholder="ROOM CODE"
                          maxLength={8}
                          className="w-32 rounded-xl bg-black/40 border border-white/15 px-3 py-1.5 text-xs font-mono-num uppercase text-white placeholder:text-stone-500 focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          type="button"
                          disabled={mpBusy}
                          onClick={handleJoinRoom}
                          className="flex-1 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091510] font-display font-bold uppercase tracking-wider text-xs cursor-pointer shadow-md disabled:opacity-50"
                        >
                          {mpBusy ? 'Joining...' : 'Join'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: MULTIPLAYER LOBBY */}
              {mpHubStep === 'lobby' && mpRoom && (
                <div className="flex flex-col justify-between flex-1 my-1 gap-2">
                  {/* Room Code & Share Invitation Bar */}
                  <div className="glass-well rounded-2xl px-3.5 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] text-stone-400">Code:</span>
                      <span className="px-3 py-0.5 rounded-lg bg-[#F5D08A]/20 border border-[#F5D08A]/50 text-sm font-mono-num font-bold text-[#F5D08A] tracking-wider">
                        {mpRoom.roomCode}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleShareOrCopyRoomInvite}
                      className="px-3.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      {copiedRoomInvite ? 'Copied ✓' : 'Copy Code'}
                    </button>
                  </div>

                  {/* Two Player Cards (P1 vs P2) */}
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {(
                      [
                        {
                          slotKey: 'p1' as const,
                          info: mpRoom.p1,
                          otherInfo: mpRoom.p2,
                          badge: 'P1 · HOST',
                          color: '#F5D08A',
                        },
                        {
                          slotKey: 'p2' as const,
                          info: mpRoom.p2,
                          otherInfo: mpRoom.p1,
                          badge: 'P2 · GUEST',
                          color: '#34D399',
                        },
                      ] as const
                    ).map(({ slotKey, info, otherInfo, badge, color }) => {
                      const isMe = mpSlot === slotKey;
                      const teamObj =
                        TEAM_CHOICES.find((t) => t.id === info?.teamId) ||
                        TEAM_CHOICES[0];
                      const kitObj =
                        JERSEY_PRESETS.find((k) => k.id === info?.jerseyId) ||
                        JERSEY_PRESETS[slotKey === 'p1' ? 0 : 3];

                      return (
                        <div
                          key={slotKey}
                          className="glass-well rounded-2xl p-2.5 flex flex-col justify-between border border-white/10"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md text-[#1C1917]"
                              style={{ backgroundColor: color }}
                            >
                              {badge} {isMe ? '(YOU)' : ''}
                            </span>

                            {info ? (
                              <span className="flex items-center gap-1 text-[10px] font-mono-num text-emerald-400">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    info.online
                                      ? 'bg-emerald-400'
                                      : 'bg-amber-400'
                                  }`}
                                />
                                {info.online ? 'Online' : 'Away'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-stone-400 animate-pulse">
                                Waiting...
                              </span>
                            )}
                          </div>

                          {info ? (
                            <>
                              <div className="flex items-center justify-between gap-2 my-1">
                                <div className="min-w-0">
                                  <div className="text-sm font-display font-semibold text-white truncate">
                                    {info.name}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <JerseyLogoSvg
                                      fillColor={kitObj.primaryColor}
                                      trimColor={kitObj.secondaryColor}
                                      kitId={kitObj.id}
                                      className="w-4 h-4 shrink-0"
                                    />
                                    <span className="text-[11px] text-[#F5D08A] font-medium truncate">
                                      {teamObj.name} · {kitObj.name}
                                    </span>
                                  </div>
                                </div>

                                <span
                                  className={`px-2 py-0.5 rounded-md text-[9px] font-semibold shrink-0 ${
                                    info.ready
                                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                      : 'bg-white/10 text-stone-300'
                                  }`}
                                >
                                  {info.ready ? 'READY ✓' : 'WAIT'}
                                </span>
                              </div>

                              {/* Interactive Team & Distinct Jersey Picker for Current Player */}
                              {isMe ? (
                                <div className="pt-1.5 border-t border-white/10 flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[9px] text-stone-400">
                                      Team:
                                    </span>
                                    <div className="flex items-center gap-1">
                                      {TEAM_CHOICES.map((t) => (
                                        <button
                                          key={t.id}
                                          type="button"
                                          onClick={() =>
                                            handleChangeLobbyTeam(t.id)
                                          }
                                          className={`px-2 py-0.5 rounded-md text-[9px] cursor-pointer ${
                                            info.teamId === t.id
                                              ? 'bg-white/25 text-white font-semibold'
                                              : 'text-stone-400 hover:text-white'
                                          }`}
                                        >
                                          {t.name}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-5 gap-1">
                                    {JERSEY_PRESETS.map((kit) => {
                                      const isSelected =
                                        info.jerseyId === kit.id;
                                      const isTakenByFriend =
                                        Boolean(otherInfo) &&
                                        otherInfo?.jerseyId === kit.id;
                                      return (
                                        <button
                                          key={kit.id}
                                          type="button"
                                          disabled={isTakenByFriend}
                                          onClick={() =>
                                            handleChangeLobbyJersey(kit.id)
                                          }
                                          className={`py-1 rounded-lg flex flex-col items-center justify-center border text-[8px] transition-all ${
                                            isSelected
                                              ? 'bg-white/20 border-[#F5D08A] text-white font-semibold cursor-pointer'
                                              : isTakenByFriend
                                              ? 'bg-black/40 border-white/5 opacity-35 cursor-not-allowed'
                                              : 'bg-black/25 border-white/10 text-stone-300 hover:text-white cursor-pointer'
                                          }`}
                                          title={
                                            isTakenByFriend
                                              ? `${kit.name} (Taken)`
                                              : kit.name
                                          }
                                        >
                                          <JerseyLogoSvg
                                            fillColor={kit.primaryColor}
                                            trimColor={
                                              isSelected ? '#F5D08A' : '#E7E5E4'
                                            }
                                            kitId={kit.id}
                                            className="w-3.5 h-3.5"
                                          />
                                          <span className="truncate max-w-full px-0.5">
                                            {isTakenByFriend
                                              ? 'Taken'
                                              : kit.shortLabel ||
                                                kit.name.split(' ')[0]}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] text-stone-400">
                                  <span>{teamObj.starCaptain}</span>
                                  <span className="text-stone-300">
                                    {kitObj.name}
                                  </span>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="text-xs text-stone-400 my-auto">
                              Share code{' '}
                              <span className="text-[#F5D08A] font-mono-num font-semibold">
                                {mpRoom.roomCode}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bottom Status & Action Strip */}
              <div className="glass-well rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
                <div className="text-xs text-stone-300 truncate">
                  {mpError ? (
                    <span className="text-rose-400 font-medium">{mpError}</span>
                  ) : mpHubStep === 'lobby' && mpRoom ? (
                    mpRoom.p1 && mpRoom.p2 ? (
                      mpRoom.p1.ready && mpRoom.p2.ready ? (
                        <span className="text-emerald-400 font-semibold">
                          Starting match...
                        </span>
                      ) : (
                        'Both players mark Ready to start'
                      )
                    ) : (
                      'Waiting for Friend to join...'
                    )
                  ) : (
                    'Live 2-Player 3D Match'
                  )}
                </div>

                {mpHubStep === 'lobby' && mpRoom && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleReady}
                      className={`px-5 py-1.5 rounded-xl font-display font-bold uppercase tracking-wider text-xs cursor-pointer transition-all ${
                        (mpSlot === 'p1' ? mpRoom.p1?.ready : mpRoom.p2?.ready)
                          ? 'bg-emerald-400 text-[#091510] shadow-md'
                          : 'bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] shadow-md'
                      }`}
                    >
                      {(mpSlot === 'p1' ? mpRoom.p1?.ready : mpRoom.p2?.ready)
                        ? 'Ready ✓'
                        : 'Ready'}
                    </button>
                  </div>
                )}
              </div>
            </FitStageBox>
          </div>
        </div>
      )}

      {/* =====================================================================
          3C. DEDICATED SETTINGS MODAL (AUDIO, CAMERA, TACKLE ASSIST, KITS & NAVIGATION)
         ===================================================================== */}
      {isSettingsOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-md pointer-events-auto"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <FitStageBox
              designWidth={590}
              designHeight={345}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-2xl p-4.5 flex flex-col justify-between text-left"
            >
              {/* Top Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#F5D08A]/15 border border-[#F5D08A]/45 flex items-center justify-center text-[#F5D08A] text-base font-bold">
                    ⚙
                  </div>
                  <div>
                    <h2 className="text-base font-display font-bold uppercase tracking-wider text-white leading-tight">
                      GAME SETTINGS
                    </h2>
                    <span className="text-[11px] text-[#F5D08A]">
                      Audio · Camera · Controls · Kit
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-3 py-1 rounded-xl glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Main 2-Column Settings Grid */}
              <div className="grid grid-cols-2 gap-3 my-2 flex-1">
                {/* Left Column: Audio + Camera Angle + Tackle Mode */}
                <div className="flex flex-col justify-between gap-2">
                  {/* 1. Stadium Audio */}
                  <div className="glass-well rounded-xl p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-display font-bold uppercase text-white">
                        Stadium Sound
                      </div>
                      <div className="text-[10px] text-stone-400">
                        Crowd & Match FX
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => sceneManagerRef.current?.toggleMute()}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                        !gameState.isMuted
                          ? 'bg-emerald-400 text-[#091510]'
                          : 'bg-white/10 text-stone-300 border border-white/15'
                      }`}
                    >
                      {gameState.isMuted ? '🔇 Muted' : '🔊 Sound On'}
                    </button>
                  </div>

                  {/* 2. Camera View */}
                  <div className="glass-well rounded-xl p-2.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-display font-bold uppercase text-white">
                        Camera Angle
                      </span>
                      <span className="text-[10px] text-[#F5D08A]">
                        {gameState.cameraPreset === 'wide_pitch'
                          ? 'Wide Pitch'
                          : gameState.cameraPreset === 'goal_line'
                          ? 'Goal Line'
                          : 'Broadcast'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'street_follow', label: 'Broadcast' },
                          { id: 'wide_pitch', label: 'Wide' },
                          { id: 'goal_line', label: 'Goal Line' },
                        ] as const
                      ).map((cam) => {
                        const active = gameState.cameraPreset === cam.id;
                        return (
                          <button
                            key={cam.id}
                            type="button"
                            onClick={() =>
                              sceneManagerRef.current?.setCameraPreset(cam.id)
                            }
                            className={`py-1.5 rounded-lg text-[10px] font-display font-bold uppercase cursor-pointer transition-all border ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] border-[#F5D08A]'
                                : 'bg-black/30 text-stone-300 border-white/10 hover:text-white'
                            }`}
                          >
                            {cam.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Defending Assist */}
                  <div className="glass-well rounded-xl p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-display font-bold uppercase text-white">
                        Defending
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {gameState.autoTackleEnabled
                          ? 'Auto-Tackle Assist'
                          : 'Manual Hold X'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        sceneManagerRef.current?.toggleAutoTackle()
                      }
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                        gameState.autoTackleEnabled
                          ? 'bg-[#F5D08A] text-[#1C1917]'
                          : 'bg-white/10 text-stone-200 border border-white/15'
                      }`}
                    >
                      {gameState.autoTackleEnabled ? 'Auto ON' : 'Manual'}
                    </button>
                  </div>
                </div>

                {/* Right Column: Team Kit + Star Captain + Quick Navigation */}
                <div className="flex flex-col justify-between gap-2">
                  {/* 4. Team Jersey Selector */}
                  <div className="glass-well rounded-xl p-2.5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-display font-bold uppercase text-white">
                        Home Kit
                      </span>
                      <span className="text-[10px] text-[#F5D08A]">
                        {currentKit.name}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {JERSEY_PRESETS.map((kit) => {
                        const active = kit.id === gameState.selectedJersey;
                        return (
                          <button
                            key={kit.id}
                            type="button"
                            onClick={() => handleSelectJersey(kit.id)}
                            className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer border transition-all ${
                              active
                                ? 'bg-white/20 border-[#F5D08A]'
                                : 'bg-black/30 border-white/10 opacity-75 hover:opacity-100'
                            }`}
                            title={kit.name}
                          >
                            <JerseyLogoSvg
                              fillColor={kit.primaryColor}
                              trimColor={active ? '#F5D08A' : '#E7E5E4'}
                              kitId={kit.id}
                              className="w-4 h-4"
                            />
                            <span className="text-[8px] font-bold uppercase text-stone-200">
                              {kit.shortLabel || kit.name.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {currentKit.imageUrl && (
                      <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                        <div className="text-[10px] text-stone-300 leading-tight">
                          <div className="font-display font-bold text-[#F5D08A] uppercase">
                            {currentKit.id === 'green_accra'
                              ? 'FTY · Tank Top'
                              : 'FTY · Free The Youth'}
                          </div>
                          <div className="text-[9px] text-stone-400">
                            {currentKit.id === 'green_accra'
                              ? 'Realtree Camo Front & Back'
                              : 'Front Star & Back Youth Edition'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="w-9 h-9 rounded-lg bg-white/95 p-0.5 overflow-hidden border border-[#F5D08A]/50">
                            <img
                              src={currentKit.imageUrl}
                              alt={`${currentKit.name} Front`}
                              className={
                                currentKit.id === 'green_accra'
                                  ? 'w-[225%] max-w-none h-full object-cover object-left'
                                  : 'w-full h-[180%] object-cover object-top'
                              }
                            />
                          </div>
                          <div className="w-9 h-9 rounded-lg bg-white/95 p-0.5 overflow-hidden border border-[#F5D08A]/50">
                            <img
                              src={currentKit.imageUrl}
                              alt={`${currentKit.name} Back`}
                              className={
                                currentKit.id === 'green_accra'
                                  ? 'w-[225%] max-w-none h-full object-cover object-right'
                                  : 'w-full h-[180%] object-cover object-bottom'
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 5. Captain Selector */}
                  <div className="glass-well rounded-xl p-2.5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-display font-bold uppercase text-white">
                        Captain
                      </span>
                      <span className="text-[10px] text-[#F5D08A]">
                        {currentProfile.name} ({currentProfile.ovr} OVR)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {outfieldSquad.map((p) => {
                        const active = p.id === gameState.activePlayerId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPlayer(p.id)}
                            className={`py-1 rounded-lg text-center cursor-pointer border transition-all ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] border-[#F5D08A] font-bold'
                                : 'bg-black/30 text-stone-300 border-white/10 hover:text-white'
                            }`}
                          >
                            <div className="text-[9px] font-mono-num">
                              #{p.number}
                            </div>
                            <div className="text-[8px] uppercase truncate px-0.5">
                              {p.name.split(' ').slice(-1)[0]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 6. Quick Shortcuts to Controls & Online 1v1 */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        setIsHowToPlayOpen(true);
                      }}
                      className="py-2 rounded-xl glass-well hover:bg-white/15 text-xs font-display font-bold uppercase tracking-wider text-white cursor-pointer"
                    >
                      ? Controls
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        handleOpenGameModeSelection('room_entry');
                      }}
                      className="py-2 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 text-xs font-display font-bold uppercase tracking-wider text-emerald-300 cursor-pointer"
                    >
                      Online 1v1
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Done Bar */}
              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-5 py-1.5 rounded-xl bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-bold uppercase tracking-wider text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </FitStageBox>
          </div>
        </div>
      )}



      {/* =====================================================================
          4. VISUALIZED "HOW TO PLAY" MODAL — GRAPHIC DIAGRAMS, MINIMAL TEXT
         ===================================================================== */}
      {isHowToPlayOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-3 bg-black/65 pointer-events-auto"
          onClick={() => setIsHowToPlayOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <FitStageBox
              designWidth={570}
              designHeight={328}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-4.5 flex flex-col justify-between text-left"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full glass-warm-ring flex items-center justify-center bg-white/5 text-[#F5D08A]">
                    <HowToPlayIconSvg className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h2 className="text-base font-display font-medium text-white leading-tight">
                      How to Play · FC 24 Controls
                    </h2>
                    <span className="text-[11px] text-stone-400">
                      □ Shot on Target · ✕ Pass &amp; Tackle · △ Through &amp; Switch · ◯ Cut &amp; Lob
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(false)}
                  className="px-3.5 py-1.5 rounded-full glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* 4 VISUAL DIAGRAM CARDS (Explaining □, ✕, ◯, △ Functions) */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. □ SQUARE — SHOT ON TARGET (SCORING) */}
                <div className="glass-well rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">
                      1. Shot on Target (□)
                    </span>
                    <span className="text-[10px] font-mono-num text-[#F5D08A] px-2 py-0.5 rounded-full bg-white/5">
                      □ · Space / K
                    </span>
                  </div>

                  <div className="h-14 rounded-xl bg-black/25 border border-white/8 flex items-center justify-around px-2">
                    <div className="w-10 h-10 rounded-full bg-[#F5D08A]/15 border border-[#F5D08A]/50 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-[#F5D08A] leading-none">
                        □
                      </span>
                      <span className="text-[8px] text-white font-mono-num">
                        Score
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-[10px]">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F5D08A]/20 text-[#F5D08A] font-medium">
                        <span>Tap / Hold □:</span>
                        <span className="text-white">Shot on Target</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-stone-200">
                        <span className="text-[#F5D08A]">Stick:</span>
                        <span>Move &amp; Aim Goal</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. ✕ CROSS — PASS & HOLD TACKLE */}
                <div className="glass-well rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">
                      2. Pass &amp; Tackle (✕)
                    </span>
                    <span className="text-[10px] font-mono-num text-[#F5D08A] px-2 py-0.5 rounded-full bg-white/5">
                      ✕ · X / E
                    </span>
                  </div>

                  <div className="h-14 rounded-xl bg-black/25 border border-white/8 flex items-center justify-around px-2">
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/30 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-white leading-none">
                        ✕
                      </span>
                      <span className="text-[8px] text-[#F5D08A] font-mono-num">
                        X / E
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-[10px]">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-white">
                        <span className="text-[#F5D08A]">Hold ✕:</span>
                        <span>Force Tackle</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-stone-200">
                        <span className="text-[#F5D08A]">Tap ✕:</span>
                        <span>Short Pass</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. ◯ CIRCLE — CUT & LOB / WIDE SHOT */}
                <div className="glass-well rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">
                      3. Cut &amp; Lob / Clear (◯)
                    </span>
                    <span className="text-[10px] font-mono-num text-[#F5D08A] px-2 py-0.5 rounded-full bg-white/5">
                      ◯ · C Key
                    </span>
                  </div>

                  <div className="h-14 rounded-xl bg-black/25 border border-white/8 flex items-center justify-around px-2">
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/30 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-white leading-none">
                        ◯
                      </span>
                      <span className="text-[8px] text-[#F5D08A] font-mono-num">
                        Cut / Lob
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-[10px]">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-white">
                        <span className="text-[#F5D08A]">Defend:</span>
                        <span>Cut &amp; Slide Tackle</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-stone-200">
                        <span className="text-[#F5D08A]">Attack:</span>
                        <span>Lob / Off-Target</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. △ TRIANGLE — THROUGH PASS & SWITCH */}
                <div className="glass-well rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">
                      4. Through &amp; Switch (△)
                    </span>
                    <span className="text-[10px] font-mono-num text-[#F5D08A] px-2 py-0.5 rounded-full bg-white/5">
                      △ · Q / Tab
                    </span>
                  </div>

                  <div className="h-14 rounded-xl bg-black/25 border border-white/8 flex items-center justify-around px-2">
                    <div className="w-10 h-10 rounded-full bg-white/10 border border-white/30 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-white leading-none">
                        △
                      </span>
                      <span className="text-[8px] text-[#F5D08A] font-mono-num">
                        Q / Tab
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-[10px]">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-white">
                        <span className="text-[#F5D08A]">Attack:</span>
                        <span>Long Through Pass</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 text-stone-200">
                        <span className="text-[#F5D08A]">Defend:</span>
                        <span>Switch Player</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Visual Strip */}
              <div className="glass-well rounded-2xl p-2 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="px-2.5 py-1 rounded-full bg-[#F5D08A]/15 text-[#F5D08A] font-medium">
                    Highest Score Wins Cup
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/8 text-white font-mono-num">
                    △ Slide · ◯ Flip · ✕ Dance
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/8 text-stone-300 font-mono-num">
                    V · Camera
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(false)}
                  className="px-5 py-1.5 rounded-full bg-[#F5D08A] text-[#1C1917] font-semibold text-xs shrink-0 cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </FitStageBox>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}


