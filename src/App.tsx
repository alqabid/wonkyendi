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
} from './game/types';
import { WonkyendiMultiplayerClient } from './game/multiplayerClient';

const INITIAL_GAME_STATE: GutterMatchState = {
  phase: 'title',
  selectedCupId: 'gold_cup',
  matchTimeRemaining: 120,
  isOvertime: false,
  playerScore: 0,
  rivalScore: 0,
  playerTackles: 0,
  rivalTackles: 0,
  possessionTeam: 'player',
  activePlayerId: 'kudus_nii',
  autoTackleEnabled: true,
  stamina: 100,
  shotCharge: 0,
  statusBannerText: '',
  statusBannerSubtext: '',
  statusBannerType: 'neutral',
  selectedJersey: 'green_accra',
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
  className = 'w-5 h-5',
}: {
  fillColor?: string;
  trimColor?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8.5 3.5L4 6.2L2.2 11.2L6.2 12.6L7.2 9.5V20.5H16.8V9.5L17.8 12.6L21.8 11.2L20 6.2L15.5 3.5C14.7 5.1 13.4 6 12 6C10.6 6 9.3 5.1 8.5 3.5Z"
        fill={fillColor}
        stroke={trimColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 11.5H15"
        stroke={trimColor}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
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
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="softStudioLight" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
        </radialGradient>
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

      {/* Rounded T-Shirt / Jersey */}
      <path
        d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z"
        fill={kit.primaryColor}
      />
      <path
        d="M36 55 C36 50 46 48 60 48 C74 48 84 50 84 55 L91 74 L79 77 L76 64 L76 92 L44 92 L44 64 L41 77 L29 74 Z"
        fill="url(#softStudioLight)"
      />

      {/* Subtle Ghana Flag Chest Ribbon */}
      <rect x="45" y="59" width="30" height="2" fill="#C92A2A" opacity="0.9" />
      <rect x="45" y="61" width="30" height="2" fill="#F5C445" opacity="0.9" />
      <rect x="45" y="63" width="30" height="2" fill="#1B6B45" opacity="0.9" />

      {/* Cuffed Shorts */}
      <rect x="45" y="91" width="13.5" height="15" rx="3" fill={kit.shortsColor} />
      <rect x="61.5" y="91" width="13.5" height="15" rx="3" fill={kit.shortsColor} />

      {/* Jersey Number */}
      <text
        x="60"
        y="82"
        textAnchor="middle"
        fill={kit.numberColor}
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="700"
        fontSize="16"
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
  const activePointerId = useRef<number | null>(null);
  const maxRadius = 34;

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
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(rawY, rawX);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: kx, y: ky });
    onMove(kx / maxRadius, ky / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null && activePointerId.current !== e.pointerId) {
      return;
    }
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    activePointerId.current = e.pointerId;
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
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={() => {
        activePointerId.current = null;
        setKnobOffset({ x: 0, y: 0 });
        onMove(0, 0);
      }}
      className="relative w-26 h-26 sm:w-28 sm:h-28 rounded-full glass-panel flex items-center justify-center touch-none select-none cursor-pointer"
      aria-label="Movement Joystick"
    >
      <span className="absolute top-1.5 text-[9px] text-white/45 pointer-events-none">
        ▲
      </span>
      <span className="absolute bottom-1.5 text-[9px] text-white/45 pointer-events-none">
        ▼
      </span>
      <span className="absolute left-2 text-[9px] text-white/45 pointer-events-none">
        ◄
      </span>
      <span className="absolute right-2 text-[9px] text-white/45 pointer-events-none">
        ►
      </span>

      <div className="w-12 h-12 rounded-full border border-white/10 pointer-events-none" />

      <div
        className="w-10 h-10 rounded-full bg-[#F5D08A]/90 border border-white/60 flex items-center justify-center pointer-events-none shadow-lg"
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
  const [isHoldingTackleBtn, setIsHoldingTackleBtn] = useState<boolean>(false);
  const [inEngineIconUrl, setInEngineIconUrl] = useState<string>(
    '/wonkyendi-icon.svg'
  );
  const [introLoader, setIntroLoader] = useState<{
    mode: 'initial' | 'kickoff' | null;
    progress: number;
  }>({ mode: 'initial', progress: 0 });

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
  const [joinRoomCodeInput, setJoinRoomCodeInput] = useState<string>('');
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpSlot, setMpSlot] = useState<'p1' | 'p2'>('p1');
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpBusy, setMpBusy] = useState<boolean>(false);
  const [copiedRoomInvite, setCopiedRoomInvite] = useState<boolean>(false);
  const [mpPitchMarkers, setMpPitchMarkers] = useState<{
    p1: {
      xPct: number;
      yPct: number;
      number: number;
      name: string;
      visible: boolean;
    };
    p2: {
      xPct: number;
      yPct: number;
      number: number;
      name: string;
      visible: boolean;
    };
  } | null>(null);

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
        setMpSlot(mpClient.getSlot());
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
        sceneManagerRef.current?.configureMultiplayerSession({
          role,
          p1TeamId: p1Team,
          p2TeamId: p2Team,
          onSendP2Input: (input) => mpClient.sendPlayer2Input(input),
          onSendSnapshot: (snap) => mpClient.sendMatchSnapshot(snap),
        });
        sceneManagerRef.current?.startMultiplayerMatch(role, p1Team, p2Team);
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
        sceneManagerRef.current?.configureMultiplayerSession({
          role,
          p1TeamId: p1Team,
          p2TeamId: p2Team,
          onSendP2Input: (input) => mpClient.sendPlayer2Input(input),
          onSendSnapshot: (snap) => mpClient.sendMatchSnapshot(snap),
        });
        sceneManagerRef.current?.startMultiplayerMatch(role, p1Team, p2Team);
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

    // Auto-detect ?room=XXXXXX invite link in URL
    const params = new URLSearchParams(window.location.search);
    const invitedRoom = params.get('room');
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

  // Track 3D screen markers for P1 & P2 controlled stars during Online Multiplayer matches
  useEffect(() => {
    if (
      gameMode !== 'friend' ||
      (gameState.phase !== 'playing' && gameState.phase !== 'goal_scored')
    ) {
      setMpPitchMarkers(null);
      return;
    }
    let rafId = 0;
    const updateMarkers = () => {
      const m = sceneManagerRef.current?.getMultiplayerPlayerScreenMarkers();
      if (m) {
        setMpPitchMarkers(m);
      }
      rafId = requestAnimationFrame(updateMarkers);
    };
    rafId = requestAnimationFrame(updateMarkers);
    return () => cancelAnimationFrame(rafId);
  }, [gameMode, gameState.phase]);

  // Animate the WONKYENDI 3D Ball-Spelling Animation only on initial app open
  useEffect(() => {
    if (!introLoader.mode) {
      sceneManagerRef.current?.setIntroBallProgress(null);
      return;
    }

    const durationMs = 2650;
    const holdAfterCompleteMs = 320;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawP = Math.min(1, elapsed / durationMs);
      const easedP =
        rawP < 0.5
          ? 2 * rawP * rawP
          : 1 - Math.pow(-2 * rawP + 2, 2) / 2;

      setIntroLoader((prev) =>
        prev.mode ? { ...prev, progress: easedP } : prev
      );
      sceneManagerRef.current?.setIntroBallProgress(easedP);

      if (elapsed < durationMs + holdAfterCompleteMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        sceneManagerRef.current?.setIntroBallProgress(null);
        setIntroLoader({ mode: null, progress: 1 });
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [introLoader.mode]);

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
      selectedMpTeamId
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
      selectedMpTeamId
    );
    setMpBusy(false);
    if (res) {
      setMpSlot(res.slot);
      setMpRoom(res.room);
      const myInfo = res.slot === 'p1' ? res.room.p1 : res.room.p2;
      if (myInfo) setSelectedMpTeamId(myInfo.teamId);
      setMpHubStep('lobby');
    }
  };

  const handleChangeLobbyTeam = (nextTeamId: TeamChoiceId) => {
    setSelectedMpTeamId(nextTeamId);
    if (mpRoom && mpClientRef.current) {
      const myPlayer = mpSlot === 'p1' ? mpRoom.p1 : mpRoom.p2;
      mpClientRef.current.updateLobby(
        nextTeamId,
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
      selectedMpTeamId,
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
  const wonkyendiLetters = ['W', 'O', 'N', 'K', 'Y', 'E', 'N', 'D', 'I'];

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
            0. INITIAL STARTUP 3D BALL-SPELLING ANIMATION OVER THE LIVE 3D PITCH
               Plays only when first opening the game — pure 3D ball rolling &
               bouncing across the live 3D pitch while W - O - N - K - Y - E - N - D - I
               spells out in big, bold, 3D white letters!
           ===================================================================== */}
        {introLoader.mode !== null && (
          <div className="relative z-30 w-full h-full flex items-center justify-center pointer-events-none overflow-hidden">
            <div className="relative w-full h-40 pointer-events-none">
              {wonkyendiLetters.map((letter, idx) => {
                const threshold = idx / (wonkyendiLetters.length - 1);
                const isSpelled = introLoader.progress >= threshold - 0.02;
                const distFromBall = Math.abs(introLoader.progress - threshold);
                const isBallTouching = distFromBall < 0.085;
                const leftPct = 14 + threshold * 72;
                const popLift = isBallTouching ? -14 : isSpelled ? 0 : 22;
                const scaleVal = isBallTouching
                  ? 1.22
                  : isSpelled
                  ? 1.0
                  : 0.4;

                return (
                  <div
                    key={`${letter}-${idx}`}
                    className="absolute top-[58%] flex flex-col items-center justify-center"
                    style={{
                      left: `${leftPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <span
                      className="wonkyendi-3d-letter text-5xl sm:text-7xl md:text-[5.4rem] select-none transition-all duration-150"
                      style={{
                        opacity: isSpelled ? 1 : 0,
                        transform: `perspective(520px) rotateX(8deg) translateY(${popLift}px) scale(${scaleVal})`,
                      }}
                    >
                      {letter}
                    </span>

                    <span
                      className={`w-6 sm:w-8 h-1.5 rounded-full mt-3 shadow-md transition-all duration-150 ${
                        isBallTouching
                          ? 'bg-white scale-x-125'
                          : isSpelled
                          ? idx < 3
                            ? 'bg-[#C92A2A]'
                            : idx < 6
                            ? 'bg-[#F5C445]'
                            : 'bg-[#1B6B45]'
                          : 'bg-transparent'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =====================================================================
            1. FRONT UI — AUTOMATIC SCREEN-SIZE STRUCTURING (MOBILE LANDSCAPE, TABLET, DESKTOP)
               Uses FitStageBox so the Top Bar, Center Cards, and Bottom "Play for Cup"
               Button are 100% visible inside the viewport on every screen size!
           ===================================================================== */}
        {gameState.phase === 'title' && introLoader.mode === null && (
          <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none overflow-hidden">
            {layoutMode === 'mobile' && (
              /* -----------------------------------------------------------------
                 PHONE LANDSCAPE VIEW STRUCTURE (656x332 Landscape Stage for All Phones)
                 ----------------------------------------------------------------- */
              <FitStageBox
                designWidth={656}
                designHeight={332}
                availableWidth={safeW}
                availableHeight={safeH}
                className="flex flex-col justify-between pointer-events-auto"
              >
                {/* 1. Top Phone Landscape Header Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="glass-panel rounded-full pl-1.5 pr-3.5 py-1 flex items-center gap-2">
                    <img
                      src={inEngineIconUrl}
                      alt="Wonkyendi 1v1 Logo"
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-[#F5D08A]/40 shrink-0"
                    />
                    <span className="wonkyendi-3d-title text-sm text-white">
                      WONKYENDI
                    </span>
                    <span className="text-white/30 text-[10px]">·</span>
                    <span className="text-[11px] text-[#F5D08A]">
                      Welcome to Ghanaian Game
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenGameModeSelection('mode_select')}
                      className="glass-panel rounded-full px-3 py-1 text-[11px] font-semibold text-[#1C1917] bg-[#F5D08A] hover:bg-[#ffe0a3] flex items-center gap-1 cursor-pointer shadow-sm"
                    >
                      <span>Game Modes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsHowToPlayOpen(true)}
                      className="glass-panel rounded-full px-3 py-1 text-[11px] font-medium text-[#F5D08A] hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <HowToPlayIconSvg className="w-3.5 h-3.5" />
                      <span>How to Play</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => sceneManagerRef.current?.toggleMute()}
                      className="glass-panel rounded-full px-3 py-1 text-[11px] font-medium text-stone-200 hover:text-white cursor-pointer"
                    >
                      {gameState.isMuted ? 'Sound: Off' : 'Sound: On'}
                    </button>
                  </div>
                </div>

                {/* 2. Center Phone Landscape 12-Col Grid (Left: Cup Level + Jersey, Right: Captain + 5v5 Stats + Squad) */}
                <div className="grid grid-cols-12 gap-2.5 items-center">
                  {/* Left 5 Cols: Cup Stakes Level Card + Team Jersey Card */}
                  <div className="col-span-5 flex flex-col gap-2">
                    {/* Cup Stakes & Level Card */}
                    <div className="glass-panel rounded-[22px] p-2.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="text-left min-w-0">
                          <div className="text-[9px] text-[#F5D08A] font-mono-num truncate">
                            {currentCup.levelBadge} · {currentCup.difficultyTag}
                          </div>
                          <div className="text-xs font-display font-medium text-white truncate">
                            {currentCup.name}
                          </div>
                        </div>
                        <div className="w-9 h-9 rounded-full glass-warm-ring flex flex-col items-center justify-center bg-white/5 shrink-0">
                          <TrophyCupSvg
                            color={currentCup.accentColor}
                            className="w-3.5 h-3.5"
                          />
                          <span className="text-[8px] font-semibold text-white font-mono-num">
                            ₵{currentCup.stakeAmountGhc}
                          </span>
                        </div>
                      </div>

                      <div className="w-full glass-well rounded-full p-0.5 flex items-center justify-between gap-1">
                        {CUP_STAKES.map((cup) => {
                          const active = gameState.selectedCupId === cup.id;
                          return (
                            <button
                              key={cup.id}
                              type="button"
                              onClick={() => handleSelectCup(cup.id)}
                              className={`flex-1 py-1 rounded-full text-[9px] font-mono-num cursor-pointer ${
                                active
                                  ? 'bg-[#F5D08A] text-[#1C1917] font-semibold shadow-sm'
                                  : 'text-stone-300 hover:text-white'
                              }`}
                            >
                              Lv.{cup.level} ₵{cup.stakeAmountGhc}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team Jersey Card (Uses Jersey Logo!) */}
                    <div className="glass-panel rounded-[22px] p-2.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="text-left min-w-0">
                          <div className="text-[9px] text-stone-400">
                            Team Jersey
                          </div>
                          <div className="text-xs font-display font-medium text-white truncate">
                            {currentKit.name}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleCycleKit}
                          className="px-2.5 py-0.5 rounded-full glass-well text-[10px] text-[#F5D08A] hover:text-white flex items-center gap-1 cursor-pointer"
                        >
                          <JerseyLogoSvg
                            fillColor={currentKit.primaryColor}
                            trimColor="#F5D08A"
                            className="w-3 h-3"
                          />
                          <span>Change</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-1 mt-1.5">
                        {JERSEY_PRESETS.map((kit) => {
                          const active = kit.id === gameState.selectedJersey;
                          return (
                            <button
                              key={kit.id}
                              type="button"
                              onClick={() => handleSelectJersey(kit.id)}
                              className={`py-1.5 rounded-xl flex items-center justify-center cursor-pointer ${
                                active
                                  ? 'bg-white/15 border border-[#F5D08A]'
                                  : 'glass-well opacity-75'
                              }`}
                              title={kit.name}
                            >
                              <JerseyLogoSvg
                                fillColor={kit.primaryColor}
                                trimColor={active ? '#F5D08A' : '#E7E5E4'}
                                className="w-4 h-4"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right 7 Cols: Captain Portal + 5v5 Squad Stats + 4-Star Switcher */}
                  <div className="col-span-7 glass-panel rounded-[24px] p-3 flex flex-col justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-21 h-21 rounded-full glass-warm-ring flex items-center justify-center bg-black/25 shrink-0 overflow-hidden">
                        <SculptedKitPortalSvg
                          kit={currentKit}
                          number={currentProfile.number}
                          className="w-19 h-19"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-[#F5D08A] font-mono-num truncate">
                            vs {currentCup.rivalSquadName} (
                            {currentCup.rivalOvr} OVR)
                          </span>
                          <span className="text-[10px] text-stone-300 font-mono-num shrink-0">
                            #{currentProfile.number}
                          </span>
                        </div>

                        <div className="text-sm font-display font-semibold text-white truncate">
                          {currentProfile.name}
                        </div>
                        <div className="text-[10px] text-stone-300 truncate font-mono-num">
                          {currentProfile.position} · {currentProfile.ovr} OVR
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                          <div className="glass-well rounded-xl py-1 px-1.5 text-center">
                            <div className="text-[8px] text-stone-400">
                              Pace
                            </div>
                            <div className="text-[11px] font-semibold text-white font-mono-num">
                              {currentProfile.pac}
                            </div>
                          </div>
                          <div className="glass-well rounded-xl py-1 px-1.5 text-center">
                            <div className="text-[8px] text-stone-400">
                              Shoot
                            </div>
                            <div className="text-[11px] font-semibold text-white font-mono-num">
                              {currentProfile.sho}
                            </div>
                          </div>
                          <div className="glass-well rounded-xl py-1 px-1.5 text-center">
                            <div className="text-[8px] text-stone-400">
                              Defend
                            </div>
                            <div className="text-[11px] font-semibold text-[#F5D08A] font-mono-num">
                              {currentProfile.def}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4-Star Squad Switcher Row */}
                    <div className="glass-well rounded-full p-1 grid grid-cols-4 gap-1 mt-2">
                      {outfieldSquad.map((p) => {
                        const active = p.id === gameState.activePlayerId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPlayer(p.id)}
                            className={`py-1 rounded-full text-[10px] font-medium transition-all cursor-pointer ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] font-semibold shadow-sm'
                                : 'text-stone-300 hover:text-white'
                            }`}
                          >
                            #{p.number} {p.name.split(' ')[1].slice(0, 5)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 3. Bottom Phone Landscape Action Dock — "Play Against Computer" & "Play With a Friend" Always Visible */}
                <div className="flex items-center justify-center">
                  <div className="glass-panel rounded-full p-1 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCycleKit}
                      className="glass-well rounded-full px-3 py-2 text-[11px] font-medium text-white hover:bg-white/10 flex items-center gap-1 cursor-pointer"
                    >
                      <JerseyLogoSvg
                        fillColor={currentKit.primaryColor}
                        trimColor="#F5D08A"
                        className="w-3.5 h-3.5"
                      />
                      <span>Jersey</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleStartMatchWithLandscape}
                      className="px-4.5 py-2 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-semibold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <TrophyCupSvg color="#1C1917" className="w-3.5 h-3.5" />
                      <span>
                        Play vs Computer · ₵{currentCup.stakeAmountGhc}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenGameModeSelection('room_entry')}
                      className="px-4 py-2 rounded-full bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 border border-[#38BDF8]/50 text-[#38BDF8] font-display font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                      <span>Play With a Friend</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsHowToPlayOpen(true)}
                      className="glass-well rounded-full px-3 py-2 text-[11px] font-medium text-stone-200 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <HowToPlayIconSvg className="w-3.5 h-3.5 text-[#F5D08A]" />
                      <span>Controls</span>
                    </button>
                  </div>
                </div>
              </FitStageBox>
            )}

          {layoutMode === 'tablet' && (
            /* -----------------------------------------------------------------
               TABLET VIEW STRUCTURE (Fits 768px-1023px of any height without clipping)
               ----------------------------------------------------------------- */
            <FitStageBox
              designWidth={710}
              designHeight={448}
              availableWidth={safeW}
              availableHeight={safeH}
              className="flex flex-col justify-between pointer-events-auto"
            >
              {/* 1. Top Tablet Spatial Bar */}
              <div className="flex items-center justify-between gap-3">
                <div className="glass-panel rounded-full pl-1.5 pr-4 py-1 flex items-center gap-2.5">
                  <img
                    src={inEngineIconUrl}
                    alt="Wonkyendi 1v1 Logo"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-[#F5D08A]/40 shrink-0"
                  />
                  <span className="wonkyendi-3d-title text-base text-white">
                    WONKYENDI
                  </span>
                  <span className="text-white/30 text-xs">·</span>
                  <span className="text-xs text-[#F5D08A]">
                    Welcome to Ghanaian Game
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenGameModeSelection('mode_select')}
                    className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F5D08A] hover:bg-[#ffe0a3] flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <span>Game Modes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHowToPlayOpen(true)}
                    className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F5D08A] hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <HowToPlayIconSvg className="w-4 h-4" />
                    <span>How to Play</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => sceneManagerRef.current?.toggleMute()}
                    className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-medium text-stone-200 hover:text-white cursor-pointer"
                  >
                    {gameState.isMuted ? 'Sound: Off' : 'Sound: On'}
                  </button>
                </div>
              </div>

              {/* 2. Center Tablet 12-Col Grid (Left: Cup + Jersey, Right: Captain + 5v5 Stats + Squad) */}
              <div className="grid grid-cols-12 gap-3.5 items-center">
                {/* Left 5 Cols: Cup Stakes Card + Team Jersey Card */}
                <div className="col-span-5 flex flex-col gap-3">
                  {/* Place Cup & Stakes Level Card */}
                  <div className="glass-panel rounded-[26px] p-3.5 flex flex-col items-center text-center">
                    <div className="w-full flex items-center justify-between mb-2">
                      <div className="text-left min-w-0">
                        <div className="text-[10px] text-[#F5D08A] font-mono-num">
                          {currentCup.levelBadge} · {currentCup.difficultyTag}
                        </div>
                        <div className="text-xs font-display font-medium text-white truncate">
                          {currentCup.name}
                        </div>
                        <div className="text-[10px] text-stone-400 truncate">
                          {currentCup.playstyleLabel}
                        </div>
                      </div>
                      <div className="w-11 h-11 rounded-full glass-warm-ring flex flex-col items-center justify-center bg-white/5 shrink-0">
                        <TrophyCupSvg
                          color={currentCup.accentColor}
                          className="w-4 h-4"
                        />
                        <span className="text-[9px] font-semibold text-white font-mono-num">
                          ₵{currentCup.stakeAmountGhc}
                        </span>
                      </div>
                    </div>

                    <div className="w-full glass-well rounded-full p-1 flex items-center justify-between gap-1">
                      {CUP_STAKES.map((cup) => {
                        const active = gameState.selectedCupId === cup.id;
                        return (
                          <button
                            key={cup.id}
                            type="button"
                            onClick={() => handleSelectCup(cup.id)}
                            className={`flex-1 py-1.5 rounded-full text-[10px] font-medium transition-all cursor-pointer font-mono-num ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] shadow-md font-semibold'
                                : 'text-stone-400 hover:text-white'
                            }`}
                          >
                            Lv.{cup.level} · ₵{cup.stakeAmountGhc}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Team Jersey Card (Uses Jersey Logo!) */}
                  <div className="glass-panel rounded-[26px] p-3.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <div className="text-[10px] text-stone-400">
                          Team Jersey
                        </div>
                        <div className="text-xs font-display font-medium text-white">
                          {currentKit.name}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCycleKit}
                        className="px-3 py-1 rounded-full glass-well text-[11px] text-[#F5D08A] hover:text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <JerseyLogoSvg
                          fillColor={currentKit.primaryColor}
                          trimColor="#F5D08A"
                          className="w-3.5 h-3.5"
                        />
                        <span>Change</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                      {JERSEY_PRESETS.map((kit) => {
                        const active = kit.id === gameState.selectedJersey;
                        return (
                          <button
                            key={kit.id}
                            type="button"
                            onClick={() => handleSelectJersey(kit.id)}
                            className={`py-2 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                              active
                                ? 'bg-white/15 border border-[#F5D08A] shadow-sm'
                                : 'glass-well opacity-75 hover:opacity-100'
                            }`}
                            title={kit.name}
                          >
                            <JerseyLogoSvg
                              fillColor={kit.primaryColor}
                              trimColor={active ? '#F5D08A' : '#E7E5E4'}
                              className="w-5 h-5"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right 7 Cols: Combined Captain Portal + 5v5 Squad Stats + Vertical Squad Switcher */}
                <div className="col-span-7 flex items-center justify-center gap-2.5">
                  <div className="glass-panel rounded-[30px] p-4 flex-1 flex flex-col items-center text-center">
                    <div className="flex items-center gap-2 text-[11px] text-stone-300 mb-2">
                      <TrophyCupSvg color="#F5D08A" className="w-3.5 h-3.5" />
                      <span className="text-[#F5D08A] font-mono-num">
                        {currentCup.levelBadge}
                      </span>
                      <span>·</span>
                      <span className="text-white font-medium font-mono-num">
                        GH₵ {currentCup.stakeAmountGhc} vs{' '}
                        {currentCup.rivalSquadName} ({currentCup.rivalOvr} OVR)
                      </span>
                    </div>

                    <div className="flex items-center gap-4 w-full justify-center my-1">
                      {/* Glowing Warm Circular Ring Portal */}
                      <div className="w-28 h-28 rounded-full glass-warm-ring flex items-center justify-center bg-black/25 shrink-0 overflow-hidden">
                        <SculptedKitPortalSvg
                          kit={currentKit}
                          number={currentProfile.number}
                          className="w-24 h-24"
                        />
                      </div>

                      {/* Captain Name + 3 Stat Wells */}
                      <div className="text-left flex-1">
                        <div className="text-lg font-display font-medium text-white leading-tight">
                          {currentProfile.name}
                        </div>
                        <div className="text-[11px] text-stone-300 mb-2.5 font-mono-num">
                          {currentProfile.position} · {currentProfile.ovr} OVR
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <div className="glass-well rounded-xl py-1.5 px-2 text-center">
                            <div className="text-[9px] text-stone-400">
                              Pace
                            </div>
                            <div className="text-xs font-medium text-white font-mono-num">
                              {currentProfile.pac}
                            </div>
                          </div>
                          <div className="glass-well rounded-xl py-1.5 px-2 text-center">
                            <div className="text-[9px] text-stone-400">
                              Shoot
                            </div>
                            <div className="text-xs font-medium text-white font-mono-num">
                              {currentProfile.sho}
                            </div>
                          </div>
                          <div className="glass-well rounded-xl py-1.5 px-2 text-center">
                            <div className="text-[9px] text-stone-400">
                              Defend
                            </div>
                            <div className="text-xs font-medium text-[#F5D08A] font-mono-num">
                              {currentProfile.def}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Icons Row inside Tablet Card */}
                    <div className="flex items-center justify-center gap-2.5 mt-2.5">
                      <button
                        type="button"
                        onClick={handleCycleKit}
                        className="w-9 h-9 rounded-full glass-pill-btn flex items-center justify-center text-stone-200 hover:text-white cursor-pointer"
                        title="Change Jersey"
                      >
                        <JerseyLogoSvg
                          fillColor={currentKit.primaryColor}
                          trimColor="#F5D08A"
                          className="w-4 h-4"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={handleCycleCup}
                        className="w-9 h-9 rounded-full glass-pill-btn flex items-center justify-center text-[#F5D08A] hover:text-white cursor-pointer"
                        title="Change Cup Level & Stakes"
                      >
                        <TrophyCupSvg color="#F5D08A" className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsHowToPlayOpen(true)}
                        className="w-9 h-9 rounded-full glass-pill-btn flex items-center justify-center text-stone-200 hover:text-white cursor-pointer"
                        title="How to Play"
                      >
                        <HowToPlayIconSvg className="w-4 h-4 text-[#F5D08A]" />
                      </button>
                    </div>
                  </div>

                  {/* Vertical Squad Switcher Pill */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-11 h-11 rounded-full glass-panel flex items-center justify-center text-xs font-medium text-white font-mono-num">
                      #{currentProfile.number}
                    </div>

                    <div className="glass-panel rounded-full p-1.5 flex flex-col items-center gap-1.5">
                      {outfieldSquad.map((p) => {
                        const active = p.id === gameState.activePlayerId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPlayer(p.id)}
                            className={`w-9.5 h-9.5 rounded-full text-[10px] font-medium transition-all flex items-center justify-center cursor-pointer ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] font-semibold shadow-md'
                                : 'glass-well text-stone-300 hover:text-white'
                            }`}
                            title={`Select ${p.name}`}
                          >
                            <span>{p.name.split(' ')[1].slice(0, 4)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Bottom Tablet Capsule Dock — "Play vs Computer" & "Play With a Friend" Prominently Centered */}
              <div className="flex items-center justify-center">
                <div className="glass-panel rounded-full p-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCycleKit}
                    className="glass-well rounded-full px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <JerseyLogoSvg
                      fillColor={currentKit.primaryColor}
                      trimColor="#F5D08A"
                      className="w-4 h-4"
                    />
                    <span>Jersey</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartMatchWithLandscape}
                    className="px-5 py-2.5 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-semibold text-xs sm:text-sm shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <TrophyCupSvg color="#1C1917" className="w-4 h-4" />
                    <span>
                      Play vs Computer · ₵{currentCup.stakeAmountGhc}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenGameModeSelection('room_entry')}
                    className="px-5 py-2.5 rounded-full bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 border border-[#38BDF8]/50 text-[#38BDF8] font-display font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                    <span>Play With a Friend</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHowToPlayOpen(true)}
                    className="glass-well rounded-full px-3.5 py-2.5 text-xs font-medium text-stone-200 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <HowToPlayIconSvg className="w-4 h-4 text-[#F5D08A]" />
                    <span>How to Play</span>
                  </button>
                </div>
              </div>
            </FitStageBox>
          )}

          {layoutMode === 'desktop' && (
            /* -----------------------------------------------------------------
               DESKTOP VIEW STRUCTURE (Full 3-Column Spatial Glass Architecture)
               ----------------------------------------------------------------- */
            <FitStageBox
              designWidth={1050}
              designHeight={486}
              availableWidth={safeW}
              availableHeight={safeH}
              className="flex flex-col justify-between pointer-events-auto"
            >
              {/* 1. Top Desktop Spatial Bar */}
              <div className="flex items-center justify-between gap-3">
                <div className="glass-panel rounded-full pl-2 pr-4 py-1.5 flex items-center gap-2.5">
                  <img
                    src={inEngineIconUrl}
                    alt="Wonkyendi 1v1 Logo"
                    referrerPolicy="no-referrer"
                    className="w-7.5 h-7.5 rounded-full object-cover border border-[#F5D08A]/40 shrink-0"
                  />
                  <span className="wonkyendi-3d-title text-lg text-white">
                    WONKYENDI
                  </span>
                  <span className="text-white/30 text-xs">·</span>
                  <span className="text-xs text-[#F5D08A]">
                    Welcome to Ghanaian Game
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenGameModeSelection('mode_select')}
                    className="glass-panel rounded-full px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F5D08A] hover:bg-[#ffe0a3] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Game Modes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHowToPlayOpen(true)}
                    className="glass-panel rounded-full px-4 py-2 text-xs font-medium text-[#F5D08A] hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <HowToPlayIconSvg className="w-4 h-4" />
                    <span>How to Play</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => sceneManagerRef.current?.toggleMute()}
                    className="glass-panel rounded-full px-4 py-2 text-xs font-medium text-stone-200 hover:text-white transition-colors cursor-pointer"
                  >
                    {gameState.isMuted ? 'Sound: Off' : 'Sound: On'}
                  </button>
                </div>
              </div>

              {/* 2. Center 3-Column Spatial Glass Dashboard */}
              <div className="grid grid-cols-12 gap-4 items-center">
                {/* LEFT STACK (3 Cols): Place Cup & Stakes Card + Team Jersey Card */}
                <div className="col-span-3 flex flex-col gap-3">
                  {/* Top Square Glass Card: Place Cup & Stakes Level Pot */}
                  <div className="glass-panel rounded-[28px] p-3.5 flex flex-col items-center text-center">
                    <div className="text-[11px] text-[#F5D08A] font-mono-num">
                      {currentCup.levelBadge} · {currentCup.difficultyTag}
                    </div>
                    <div className="text-sm font-display font-medium text-white mt-0.5">
                      {currentCup.name}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {currentCup.playstyleLabel}
                    </div>

                    <div className="my-2 w-15 h-15 rounded-full glass-warm-ring flex flex-col items-center justify-center bg-white/5">
                      <TrophyCupSvg
                        color={currentCup.accentColor}
                        className="w-4.5 h-4.5"
                      />
                      <span className="text-[11px] font-semibold text-white font-mono-num mt-0.5">
                        ₵{currentCup.stakeAmountGhc}
                      </span>
                    </div>

                    <div className="w-full glass-well rounded-full p-1 flex items-center justify-between gap-1">
                      {CUP_STAKES.map((cup) => {
                        const active = gameState.selectedCupId === cup.id;
                        return (
                          <button
                            key={cup.id}
                            type="button"
                            onClick={() => handleSelectCup(cup.id)}
                            className={`flex-1 py-1.5 rounded-full text-[10px] font-medium transition-all cursor-pointer font-mono-num ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] shadow-md font-semibold'
                                : 'text-stone-400 hover:text-white'
                            }`}
                          >
                            Lv.{cup.level} ₵{cup.stakeAmountGhc}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Square Glass Card: Team Jersey & Kit Selector (Jersey Logo) */}
                  <div className="glass-panel rounded-[28px] p-3.5 flex flex-col justify-between">
                    <div className="flex items-start justify-between">
                      <div className="text-left">
                        <div className="text-[11px] text-stone-400">
                          Team Jersey
                        </div>
                        <div className="text-sm font-display font-medium text-white">
                          {currentKit.name}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCycleKit}
                        className="w-8.5 h-8.5 rounded-full glass-well flex items-center justify-center hover:bg-white/10 cursor-pointer"
                        title="Cycle Team Jersey"
                      >
                        <JerseyLogoSvg
                          fillColor={currentKit.primaryColor}
                          trimColor="#F5D08A"
                          className="w-4.5 h-4.5"
                        />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 my-2">
                      {JERSEY_PRESETS.map((kit) => {
                        const active = kit.id === gameState.selectedJersey;
                        return (
                          <button
                            key={kit.id}
                            type="button"
                            onClick={() => handleSelectJersey(kit.id)}
                            className={`py-2 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                              active
                                ? 'bg-white/15 border border-[#F5D08A] shadow-sm'
                                : 'glass-well opacity-75 hover:opacity-100'
                            }`}
                            title={kit.name}
                          >
                            <JerseyLogoSvg
                              fillColor={kit.primaryColor}
                              trimColor={active ? '#F5D08A' : '#E7E5E4'}
                              className="w-5 h-5"
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-300">
                        {currentKit.subtitle}
                      </span>

                      <button
                        type="button"
                        onClick={handleCycleKit}
                        className="px-3 py-1 rounded-full glass-well text-xs text-[#F5D08A] hover:text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <JerseyLogoSvg
                          fillColor={currentKit.primaryColor}
                          trimColor="#F5D08A"
                          className="w-3.5 h-3.5"
                        />
                        <span>Change</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* CENTER TALL CAPSULE CARD (4 Cols): "5v5 Squad Stats" */}
                <div className="col-span-4 flex justify-center">
                  <div className="glass-panel rounded-[999px] px-6 py-5 w-full max-w-[285px] flex flex-col items-center text-center">
                    <div className="text-base font-display font-medium text-white">
                      Player Stats
                    </div>
                    <div className="text-xs text-stone-400 mt-0.5 font-mono-num">
                      #{currentProfile.number} · {currentProfile.position}
                    </div>

                    <div className="grid grid-cols-3 gap-2 w-full my-3">
                      <div>
                        <div className="text-[11px] text-stone-300 mb-1">
                          Pace
                        </div>
                        <div className="glass-well rounded-2xl py-2.5 px-1 text-xs font-medium text-white font-mono-num">
                          {currentProfile.pac}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-stone-300 mb-1">
                          Shoot
                        </div>
                        <div className="glass-well rounded-2xl py-2.5 px-1 text-xs font-medium text-white font-mono-num">
                          {currentProfile.sho}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-stone-300 mb-1">
                          Defend
                        </div>
                        <div className="glass-well rounded-2xl py-2.5 px-1 text-xs font-medium text-[#F5D08A] font-mono-num">
                          {currentProfile.def}%
                        </div>
                      </div>
                    </div>

                    <div className="w-34 h-34 rounded-full glass-well border border-white/15 flex flex-col items-center justify-center relative overflow-hidden">
                      <SculptedKitPortalSvg
                        kit={currentKit}
                        number={currentProfile.number}
                        className="w-24 h-24"
                      />
                      <span className="text-[11px] text-stone-300 -mt-1">
                        {currentKit.name}
                      </span>
                    </div>
                  </div>
                </div>

                {/* RIGHT MAIN PORTAL CARD + SIDE 5v5 SQUAD SWITCHER PILL (5 Cols) */}
                <div className="col-span-5 flex items-center justify-center gap-3">
                  <div className="glass-panel rounded-[32px] p-4.5 w-full max-w-[330px] flex flex-col items-center text-center relative">
                    <div className="flex items-center gap-1.5 text-[11px] text-stone-300 mb-2.5">
                      <TrophyCupSvg color="#F5D08A" className="w-4 h-4" />
                      <span className="text-[#F5D08A] font-mono-num">
                        {currentCup.levelBadge}
                      </span>
                      <span>·</span>
                      <span className="text-white font-medium font-mono-num">
                        ₵{currentCup.stakeAmountGhc} vs{' '}
                        {currentCup.rivalSquadName} ({currentCup.rivalOvr} OVR)
                      </span>
                    </div>

                    <div className="w-32 h-32 rounded-full glass-warm-ring flex items-center justify-center bg-black/25 mb-2.5 overflow-hidden">
                      <SculptedKitPortalSvg
                        kit={currentKit}
                        number={currentProfile.number}
                        className="w-28 h-28"
                      />
                    </div>

                    <div className="text-xl font-display font-medium text-white tracking-tight">
                      {currentProfile.name}
                    </div>
                    <div className="text-xs text-stone-300 mt-0.5 font-mono-num">
                      {currentProfile.position} · {currentProfile.ovr} OVR
                    </div>

                    <div className="flex items-center justify-center gap-3 mt-3.5">
                      <button
                        type="button"
                        onClick={handleCycleKit}
                        className="w-10 h-10 rounded-full glass-pill-btn flex items-center justify-center text-stone-200 hover:text-white cursor-pointer"
                        title="Change Jersey"
                      >
                        <JerseyLogoSvg
                          fillColor={currentKit.primaryColor}
                          trimColor="#F5D08A"
                          className="w-4.5 h-4.5"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={handleCycleCup}
                        className="w-10 h-10 rounded-full glass-pill-btn flex items-center justify-center text-xs font-medium text-[#F5D08A] hover:text-white cursor-pointer"
                        title="Change Cup Level & Stakes"
                      >
                        <TrophyCupSvg color="#F5D08A" className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsHowToPlayOpen(true)}
                        className="w-10 h-10 rounded-full glass-pill-btn flex items-center justify-center text-stone-200 hover:text-white cursor-pointer"
                        title="How to Play & Controls"
                      >
                        <HowToPlayIconSvg className="w-4 h-4 text-[#F5D08A]" />
                      </button>
                    </div>
                  </div>

                  {/* Floating Right Side Vertical Pill (Switchable Outfield Squad Stars) */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-full glass-panel flex items-center justify-center text-sm font-medium text-white font-mono-num">
                      #{currentProfile.number}
                    </div>

                    <div className="glass-panel rounded-full p-1.5 flex flex-col items-center gap-1.5">
                      {outfieldSquad.map((p) => {
                        const active = p.id === gameState.activePlayerId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPlayer(p.id)}
                            className={`w-10 h-10 rounded-full text-[11px] font-medium transition-all flex flex-col items-center justify-center cursor-pointer ${
                              active
                                ? 'bg-[#F5D08A] text-[#1C1917] font-semibold shadow-md'
                                : 'glass-well text-stone-300 hover:text-white'
                            }`}
                            title={`Select ${p.name}`}
                          >
                            <span>{p.name.split(' ')[1].slice(0, 4)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Bottom Desktop Floating Capsule Dock — "Play Against Computer" & "Play With a Friend" Always Visible */}
              <div className="flex items-center justify-center">
                <div className="glass-panel rounded-full p-1.5 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCycleKit}
                    className="glass-well rounded-full px-5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <JerseyLogoSvg
                      fillColor={currentKit.primaryColor}
                      trimColor="#F5D08A"
                      className="w-4 h-4"
                    />
                    <span>Change Jersey</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartMatchWithLandscape}
                    className="px-7 py-2.5 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-semibold text-sm shadow-lg flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <TrophyCupSvg color="#1C1917" className="w-4 h-4" />
                    <span>
                      Play Against Computer · ₵{currentCup.stakeAmountGhc}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenGameModeSelection('room_entry')}
                    className="px-6 py-2.5 rounded-full bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 border border-[#38BDF8]/50 text-[#38BDF8] font-display font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                    <span>Play With a Friend</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHowToPlayOpen(true)}
                    className="glass-well rounded-full px-5 py-2.5 text-xs font-medium text-stone-200 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <HowToPlayIconSvg className="w-4 h-4 text-[#F5D08A]" />
                    <span>How to Play</span>
                  </button>
                </div>
              </div>
            </FitStageBox>
          )}
        </div>
      )}

      {/* =====================================================================
          2. ACTIVE GAMEPLAY HUD — AUTOMATICALLY ADAPTS TO SCREEN SIZE
         ===================================================================== */}
      {(gameState.phase === 'playing' || gameState.phase === 'goal_scored') && (
        <div className="relative z-10 w-full h-full pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 overflow-hidden">
          {/* TOP SPATIAL GLASS 5v5 CUP SCOREBOARD + SQUAD SWITCHER */}
          <div className="flex flex-col items-center gap-1.5 w-full">
            <div className="w-full flex items-center justify-between gap-1.5 sm:gap-2">
              {/* Left Glass Pill Controls: Multi-Camera Director & Player Switch */}
              <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    const order: (
                      | 'street_follow'
                      | 'wide_pitch'
                      | 'goal_line'
                    )[] = ['street_follow', 'wide_pitch', 'goal_line'];
                    const next =
                      order[
                        (order.indexOf(gameState.cameraPreset) + 1) %
                          order.length
                      ];
                    sceneManagerRef.current?.setCameraPreset(next);
                  }}
                  className="glass-panel rounded-full px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-stone-200 hover:text-white cursor-pointer flex items-center gap-1.5"
                  title="Switch Multi-Camera Mode (V)"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F5D08A]" />
                  <span className="truncate max-w-[92px] sm:max-w-none">
                    {gameState.activeCameraZone}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => sceneManagerRef.current?.switchActivePlayer()}
                  className="glass-panel rounded-full px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[#F5D08A] hover:text-white cursor-pointer"
                  title="Switch Controlled Teammate (Q)"
                >
                  #{currentProfile.number}
                </button>
              </div>

              {/* Center Glass Capsule Scoreboard + Cup Level Pot + Clock */}
              <div className="glass-panel rounded-full px-3 sm:px-5 py-1 sm:py-1.5 flex items-center gap-2 sm:gap-4 pointer-events-auto">
                <div className="flex items-center gap-1.5">
                  <GhanaFlagBadge className="w-4 h-3 hidden sm:block" />
                  <span className="text-xs sm:text-sm font-medium text-[#F5D08A] truncate max-w-[85px] sm:max-w-[130px]">
                    {gameMode === 'friend' && mpRoom
                      ? `P1 ${mpRoom.p1?.name || 'Host'} (${
                          mpRoom.p1?.teamId === 'kumasi_united' ? 'KUM' : 'GHA'
                        })`
                      : 'GHA'}
                  </span>
                </div>

                <div className="glass-well rounded-full px-3 py-0.5 sm:py-1 flex items-center gap-2">
                  <span className="text-sm sm:text-base font-semibold text-[#F5D08A] font-mono-num">
                    {gameState.playerScore}
                  </span>
                  <span className="text-[11px] sm:text-xs text-stone-400 font-mono-num">
                    {gameState.isOvertime
                      ? 'OT'
                      : formatClock(gameState.matchTimeRemaining)}
                  </span>
                  <span className="text-sm sm:text-base font-semibold text-white font-mono-num">
                    {gameState.rivalScore}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <span
                    className={`text-xs sm:text-sm font-medium truncate max-w-[85px] sm:max-w-[130px] ${
                      gameMode === 'friend'
                        ? 'text-[#38BDF8]'
                        : 'text-stone-300'
                    }`}
                  >
                    {gameMode === 'friend' && mpRoom
                      ? `P2 ${mpRoom.p2?.name || 'Friend'} (${
                          mpRoom.p2?.teamId === 'ghana_stars' ? 'GHA' : 'KUM'
                        })`
                      : 'RIV'}
                  </span>
                  {gameMode === 'computer' ? (
                    <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-[#F5D08A] font-mono-num ml-1">
                      <TrophyCupSvg color="#F5D08A" className="w-3.5 h-3.5" />
                      Lv.{currentCup.level} · ₵{currentCup.stakeAmountGhc}
                    </span>
                  ) : (
                    <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-emerald-400 font-mono-num ml-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      LIVE
                    </span>
                  )}
                </div>
              </div>

              {/* Right Glass Pill Controls */}
              <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(true)}
                  className="glass-panel rounded-full px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[#F5D08A] hover:text-white cursor-pointer flex items-center gap-1"
                  title="How to Play & Controls"
                >
                  <HowToPlayIconSvg className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">How to Play</span>
                </button>

                <button
                  type="button"
                  onClick={() => sceneManagerRef.current?.togglePause()}
                  className="glass-panel rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-medium text-white cursor-pointer"
                >
                  Pause
                </button>
              </div>
            </div>

            {/* Interactive 5-Man Squad Quick-Switch Strip + Live Peer Emote Reactions */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto">
              <div className="glass-panel rounded-full px-1.5 py-0.5 flex items-center gap-1">
                {outfieldSquad.map((p) => {
                  const active = p.id === gameState.activePlayerId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        sceneManagerRef.current?.switchActivePlayer(p.id);
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? gameMode === 'friend' && mpSlot === 'p2'
                            ? 'bg-[#38BDF8] text-[#1C1917] font-semibold'
                            : 'bg-[#F5D08A] text-[#1C1917] font-semibold'
                          : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      #{p.number} {p.name.split(' ').pop()}
                    </button>
                  );
                })}
              </div>

              {gameMode === 'friend' && mpRoom && (
                <div className="glass-panel rounded-full px-1.5 py-0.5 flex items-center gap-1">
                  {[
                    { emoji: '🔥', text: '🔥 Fire!' },
                    { emoji: '👏', text: '👏 Nice Play!' },
                    { emoji: '⚡', text: '⚡ What a Save!' },
                    { emoji: '😂', text: '😂 Unlucky!' },
                  ].map((item) => (
                    <button
                      key={item.emoji}
                      type="button"
                      onClick={() =>
                        sceneManagerRef.current?.triggerMultiplayerEmote(
                          item.text
                        )
                      }
                      className="px-2 py-0.5 rounded-full text-[11px] hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
                      title={`Send "${item.text}" to friend`}
                    >
                      {item.emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Live Peer Reaction Emote Banner */}
            {gameMode === 'friend' && mpRoom && gameState.activeEmote && (
              <div className="flex justify-center pointer-events-none">
                <div
                  className={`glass-panel rounded-full px-3.5 py-1 text-xs font-semibold flex items-center gap-2 shadow-lg border ${
                    gameState.activeEmote.slot === 'p1'
                      ? 'border-[#F5D08A]/70 text-[#F5D08A]'
                      : 'border-[#38BDF8]/70 text-[#38BDF8]'
                  }`}
                >
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold text-[#1C1917] ${
                      gameState.activeEmote.slot === 'p1'
                        ? 'bg-[#F5D08A]'
                        : 'bg-[#38BDF8]'
                    }`}
                  >
                    {gameState.activeEmote.slot === 'p1'
                      ? `P1 · ${mpRoom.p1?.name || 'Host'}`
                      : `P2 · ${mpRoom.p2?.name || 'Friend'}`}
                  </span>
                  <span className="text-white">{gameState.activeEmote.text}</span>
                </div>
              </div>
            )}
          </div>

          {/* FLOATING P1 & P2 PLAYER INDICATORS ON 3D PITCH (ONLINE MULTIPLAYER)
              Distinguishes Player 1 (Gold) and Player 2 (Cyan) even when both select the same team! */}
          {gameMode === 'friend' && mpRoom && mpPitchMarkers && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {mpPitchMarkers.p1.visible && (
                <div
                  className="absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-full bg-black/75 border border-[#F5D08A] text-[10px] font-semibold text-[#F5D08A] flex items-center gap-1 shadow-md whitespace-nowrap"
                  style={{
                    left: `${mpPitchMarkers.p1.xPct}%`,
                    top: `${mpPitchMarkers.p1.yPct}%`,
                  }}
                >
                  <span className="px-1 rounded bg-[#F5D08A] text-[#1C1917] text-[9px] font-bold">
                    P1
                  </span>
                  <span>
                    {mpRoom.p1?.name || 'Host'} · #{mpPitchMarkers.p1.number}
                  </span>
                </div>
              )}

              {mpPitchMarkers.p2.visible && (
                <div
                  className="absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-full bg-black/75 border border-[#38BDF8] text-[10px] font-semibold text-[#38BDF8] flex items-center gap-1 shadow-md whitespace-nowrap"
                  style={{
                    left: `${mpPitchMarkers.p2.xPct}%`,
                    top: `${mpPitchMarkers.p2.yPct}%`,
                  }}
                >
                  <span className="px-1 rounded bg-[#38BDF8] text-[#1C1917] text-[9px] font-bold">
                    P2
                  </span>
                  <span>
                    {mpRoom.p2?.name || 'Friend'} · #{mpPitchMarkers.p2.number}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* BOTTOM CONTROLS: Interactive FIFA/PES Goal Celebration Bar OR Active Gameplay Controls */}
          {gameState.phase === 'goal_scored' ? (
            <div className="w-full flex flex-col items-center gap-2 pb-1 pointer-events-auto">
              <div className="glass-panel rounded-[26px] px-4 py-3 max-w-xl w-full flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <div className="text-center sm:text-left">
                  <div className="text-[10px] text-[#F5D08A] font-semibold">
                    GOAL!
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
              {/* LEFT: Glass Virtual Joystick */}
              <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
                <div className="glass-panel rounded-2xl px-2.5 py-1 w-26 space-y-1">
                  <div className="flex items-center justify-between text-[9px] text-stone-300">
                    <span>Sprint</span>
                    <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-white/80"
                        style={{ width: `${gameState.stamina}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[9px] text-[#F5D08A]">
                    <span>Power</span>
                    <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F5D08A]"
                        style={{ width: `${gameState.shotCharge * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <GlassVirtualJoystick
                  isRotatedLandscape={isRotatedLandscape}
                  onMove={(dx, dz) =>
                    sceneManagerRef.current?.setTouchJoystick(dx, dz)
                  }
                />
              </div>

              {/* RIGHT: Multi-Touch Geometric Console Action Pad (△ Top, □ Left, ◯ Right, ✕ Bottom — Symbols Only) */}
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 pointer-events-auto touch-none select-none">
                {/* TOP: △ Triangle (Long Through Pass when attacking | Switch Player when defending) */}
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
                    sceneManagerRef.current?.triggerTouchTriangleThroughOrSwitch();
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
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                  }}
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel active:scale-92 text-white flex items-center justify-center touch-none select-none cursor-pointer"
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

                {/* LEFT: □ Box / Square (Shot on Target for Scoring!) */}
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
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  onLostPointerCapture={() => {
                    sceneManagerRef.current?.endTouchSquareShot();
                  }}
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel glass-warm-ring active:scale-92 text-[#F5D08A] flex items-center justify-center touch-none select-none cursor-pointer"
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

                {/* RIGHT: ◯ Circle (Cut / Slide when defending | Lob / Off-Target Shot when attacking) */}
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
                    sceneManagerRef.current?.triggerTouchCircleCutOrLob();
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
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel active:scale-92 text-white flex items-center justify-center touch-none select-none cursor-pointer"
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
                    setIsHoldingTackleBtn(true);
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
                    setIsHoldingTackleBtn(false);
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    setIsHoldingTackleBtn(false);
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  onLostPointerCapture={() => {
                    setIsHoldingTackleBtn(false);
                    sceneManagerRef.current?.endTouchPassOrHoldTackle();
                  }}
                  className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full glass-panel active:scale-92 flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    isHoldingTackleBtn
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
            /* DESKTOP SPATIAL GLASS CAPSULE DOCK */
            <div className="flex justify-center w-full pointer-events-auto">
              <div className="glass-panel rounded-full px-5 py-2 flex items-center gap-5">
                <div className="flex items-center gap-3 w-32">
                  <span className="text-xs text-stone-300">Sprint</span>
                  <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white/85"
                      style={{ width: `${gameState.stamina}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 w-32">
                  <span className="text-xs text-[#F5D08A]">Power</span>
                  <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#F5D08A]"
                      style={{ width: `${gameState.shotCharge * 100}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(true)}
                  className="glass-well rounded-full px-3.5 py-1.5 text-xs font-medium text-stone-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <HowToPlayIconSvg className="w-3.5 h-3.5 text-[#F5D08A]" />
                  <span>How to Play</span>
                </button>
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
              designWidth={530}
              designHeight={262}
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
                      <div className="glass-well rounded-2xl p-3 text-left border border-[#F5D08A]/40">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#F5D08A]">
                            P1 · {p1Name} {mpSlot === 'p1' ? '(You)' : ''}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {p1Team.name}
                          </span>
                        </div>
                        <div className="text-xl font-display font-bold text-white font-mono-num mt-1">
                          {gameState.playerScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals · {gameState.playerTackles} tackles
                          </span>
                        </div>
                      </div>

                      <div className="glass-well rounded-2xl p-3 text-left border border-[#38BDF8]/40">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#38BDF8]">
                            P2 · {p2Name} {mpSlot === 'p2' ? '(You)' : ''}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {p2Team.name}
                          </span>
                        </div>
                        <div className="text-xl font-display font-bold text-white font-mono-num mt-1">
                          {gameState.rivalScore}{' '}
                          <span className="text-[11px] font-normal text-stone-400">
                            goals · {gameState.rivalTackles} tackles
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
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
                            className="px-2.5 py-1.5 rounded-full glass-well text-xs hover:bg-white/15 cursor-pointer"
                            title={`Send "${item.text}"`}
                          >
                            {item.emoji}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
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
                    </div>
                  </>
                );
              })()}
            </FitStageBox>
          ) : (
            /* EXISTING COMPUTER MODE PAUSE / VICTORY / GAMEOVER OVERLAY */
            <FitStageBox
              designWidth={480}
              designHeight={235}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-5 flex flex-col justify-between text-center pointer-events-auto"
            >
              <div className="flex items-center justify-center gap-3">
                <div className="w-11 h-11 rounded-full glass-warm-ring flex items-center justify-center bg-white/5 shrink-0">
                  <TrophyCupSvg
                    color={currentCup.accentColor}
                    className="w-5 h-5"
                  />
                </div>

                <div className="text-left">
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
                    Play Again for Cup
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
          className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 pointer-events-auto"
          onClick={() => setIsMultiplayerHubOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <FitStageBox
              designWidth={640}
              designHeight={350}
              availableWidth={safeW}
              availableHeight={safeH}
              className="glass-panel rounded-[30px] p-4.5 flex flex-col justify-between text-left"
            >
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={inEngineIconUrl}
                    alt="Wonkyendi"
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-[#F5D08A]/40 shrink-0"
                  />
                  <div>
                    <h2 className="text-base font-display font-semibold text-white leading-tight">
                      {mpHubStep === 'mode_select'
                        ? 'Select Game Mode'
                        : mpHubStep === 'room_entry'
                        ? 'Play With a Friend · Online Multiplayer'
                        : `Multiplayer Lobby · Room ${mpRoom?.roomCode || ''}`}
                    </h2>
                    <span className="text-[11px] text-[#F5D08A]">
                      {mpHubStep === 'mode_select'
                        ? 'Choose between Computer Cup Stakes or Real-Time Online 1v1'
                        : mpHubStep === 'room_entry'
                        ? 'Create or join a private 2-player room across phones, tablets, or laptops'
                        : 'Both players select any team and mark Ready to kick off'}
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
                      className="px-3 py-1 rounded-full glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                    >
                      ← Back
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsMultiplayerHubOpen(false)}
                    className="px-3 py-1 rounded-full glass-well text-xs font-medium text-stone-300 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* STEP 1: GAME MODE SELECTION (PLAY AGAINST COMPUTER vs PLAY WITH A FRIEND) */}
              {mpHubStep === 'mode_select' && (
                <div className="grid grid-cols-2 gap-3.5 my-2 flex-1 items-stretch">
                  {/* Option 1: Play Against Computer */}
                  <div className="glass-well rounded-[24px] p-4 flex flex-col justify-between border border-[#F5D08A]/35 hover:border-[#F5D08A] transition-colors">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F5D08A]/20 text-[#F5D08A] text-[10px] font-semibold">
                          SINGLE PLAYER
                        </span>
                        <TrophyCupSvg color="#F5D08A" className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-display font-semibold text-white">
                        Play Against Computer
                      </h3>
                      <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                        Compete for Bronze, Gold, and Champions Cups against AI
                        squads with all classic Wonkyendi rules and controls.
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
                        className="flex-1 py-2.5 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-semibold text-xs cursor-pointer shadow-md"
                      >
                        Play vs Computer Now
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGameMode('computer');
                          setIsMultiplayerHubOpen(false);
                        }}
                        className="px-3.5 py-2.5 rounded-full glass-panel text-xs text-stone-200 hover:text-white cursor-pointer"
                      >
                        Setup Cup
                      </button>
                    </div>
                  </div>

                  {/* Option 2: Play With a Friend */}
                  <div className="glass-well rounded-[24px] p-4 flex flex-col justify-between border border-[#38BDF8]/40 hover:border-[#38BDF8] transition-colors">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#38BDF8] text-[10px] font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                          ONLINE 1v1 MULTIPLAYER
                        </span>
                        <GhanaFlagBadge className="w-5 h-3.5" />
                      </div>
                      <h3 className="text-base font-display font-semibold text-white">
                        Play With a Friend
                      </h3>
                      <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                        Create a private room code or join a friend on another
                        phone, tablet, or laptop in one live synchronized 3D
                        match.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setGameMode('friend');
                          setMpHubStep('room_entry');
                        }}
                        className="w-full py-2.5 rounded-full bg-[#38BDF8] hover:bg-[#7dd3fc] text-[#1C1917] font-display font-semibold text-xs cursor-pointer shadow-md"
                      >
                        Create or Join Room →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: CREATE OR JOIN ROOM + PLAYER NAME + TEAM SELECTION */}
              {mpHubStep === 'room_entry' && (
                <div className="grid grid-cols-12 gap-3 my-1 flex-1 items-stretch">
                  {/* Left 6 Cols: Player Identity & Team Selection (2 Existing Teams) */}
                  <div className="col-span-6 glass-well rounded-2xl p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-stone-300">
                          1. Your Display Name
                        </label>
                        <button
                          type="button"
                          onClick={handlePlayAsGuestName}
                          className="text-[10px] text-[#F5D08A] hover:underline cursor-pointer"
                        >
                          Play as Guest
                        </button>
                      </div>
                      <input
                        type="text"
                        value={playerNameInput}
                        onChange={(e) => setPlayerNameInput(e.target.value)}
                        placeholder="Enter name or leave blank for Guest..."
                        maxLength={20}
                        className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-[#F5D08A]"
                      />
                    </div>

                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-medium text-stone-300">
                          2. Select Team (Same or Different Allowed)
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {TEAM_CHOICES.map((team) => {
                          const active = selectedMpTeamId === team.id;
                          return (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => setSelectedMpTeamId(team.id)}
                              className={`rounded-xl p-2 text-left transition-all cursor-pointer border ${
                                active
                                  ? 'bg-white/15 border-[#F5D08A] shadow-sm'
                                  : 'bg-black/25 border-white/10 opacity-80 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <JerseyLogoSvg
                                  fillColor={team.primaryColor}
                                  trimColor={team.secondaryColor}
                                  className="w-4 h-4"
                                />
                                <span className="text-[10px] font-mono-num text-[#F5D08A]">
                                  {team.ovr} OVR
                                </span>
                              </div>
                              <div className="text-xs font-display font-semibold text-white mt-1 truncate">
                                {team.name}
                              </div>
                              <div className="text-[9px] text-stone-400 truncate">
                                {team.starCaptain}
                              </div>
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
                          Create Private Room
                        </div>
                        <div className="text-[10px] text-stone-400 mt-0.5">
                          Generate a 6-character Room Code to share with your
                          friend.
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={mpBusy}
                        onClick={handleCreateRoom}
                        className="w-full mt-2 py-2 rounded-full bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] font-display font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50"
                      >
                        {mpBusy ? 'Creating Room...' : 'Create Room & Get Code'}
                      </button>
                    </div>

                    <div className="glass-well rounded-2xl p-3 flex flex-col justify-between flex-1">
                      <div className="text-xs font-display font-semibold text-white">
                        Join Friend&apos;s Room
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <input
                          type="text"
                          value={joinRoomCodeInput}
                          onChange={(e) =>
                            setJoinRoomCodeInput(e.target.value.toUpperCase())
                          }
                          placeholder="CODE (e.g. WK842A)"
                          maxLength={8}
                          className="w-32 rounded-xl bg-black/40 border border-white/15 px-3 py-1.5 text-xs font-mono-num uppercase text-white placeholder:text-stone-500 focus:outline-none focus:border-[#38BDF8]"
                        />
                        <button
                          type="button"
                          disabled={mpBusy}
                          onClick={handleJoinRoom}
                          className="flex-1 py-2 rounded-full bg-[#38BDF8] hover:bg-[#7dd3fc] text-[#1C1917] font-display font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50"
                        >
                          {mpBusy ? 'Joining...' : 'Join Room'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: MULTIPLAYER LOBBY (2 PLAYERS, TEAMS, ONLINE STATUS, READY, ROOM CODE & SHARE) */}
              {mpHubStep === 'lobby' && mpRoom && (
                <div className="flex flex-col justify-between flex-1 my-1 gap-2.5">
                  {/* Room Code & Share Invitation Bar */}
                  <div className="glass-well rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] text-stone-400">
                        Room Code:
                      </span>
                      <span className="px-3 py-0.5 rounded-lg bg-[#F5D08A]/20 border border-[#F5D08A]/50 text-sm font-mono-num font-bold text-[#F5D08A] tracking-wider">
                        {mpRoom.roomCode}
                      </span>
                      {mpRoom.p1 &&
                        mpRoom.p2 &&
                        mpRoom.p1.teamId === mpRoom.p2.teamId && (
                          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-stone-200">
                            Same Team · P1 (Gold) &amp; P2 (Cyan) Pitch Markers
                            Active
                          </span>
                        )}
                    </div>

                    <button
                      type="button"
                      onClick={handleShareOrCopyRoomInvite}
                      className="px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      {copiedRoomInvite
                        ? 'Invite Copied ✓'
                        : 'Copy / Share Invite'}
                    </button>
                  </div>

                  {/* Two Player Cards (P1 vs P2) */}
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {(
                      [
                        { slotKey: 'p1' as const, info: mpRoom.p1, badge: 'P1 · HOST', color: '#F5D08A' },
                        { slotKey: 'p2' as const, info: mpRoom.p2, badge: 'P2 · CHALLENGER', color: '#38BDF8' },
                      ] as const
                    ).map(({ slotKey, info, badge, color }) => {
                      const isMe = mpSlot === slotKey;
                      const teamObj =
                        TEAM_CHOICES.find((t) => t.id === info?.teamId) ||
                        TEAM_CHOICES[0];

                      return (
                        <div
                          key={slotKey}
                          className="glass-well rounded-2xl p-3 flex flex-col justify-between border border-white/10"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full text-[#1C1917]"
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
                                {info.online ? 'Online' : 'Reconnecting'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-stone-400 animate-pulse">
                                Waiting for friend...
                              </span>
                            )}
                          </div>

                          {info ? (
                            <>
                              <div className="my-1">
                                <div className="text-sm font-display font-semibold text-white truncate">
                                  {info.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <JerseyLogoSvg
                                    fillColor={teamObj.primaryColor}
                                    trimColor={teamObj.secondaryColor}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-xs text-[#F5D08A] font-medium">
                                    {teamObj.name}
                                  </span>
                                  <span className="text-[10px] text-stone-400 font-mono-num">
                                    ({teamObj.ovr} OVR)
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                                {isMe ? (
                                  <div className="flex items-center gap-1">
                                    {TEAM_CHOICES.map((t) => (
                                      <button
                                        key={t.id}
                                        type="button"
                                        onClick={() =>
                                          handleChangeLobbyTeam(t.id)
                                        }
                                        className={`px-2 py-0.5 rounded-full text-[10px] cursor-pointer ${
                                          info.teamId === t.id
                                            ? 'bg-white/25 text-white font-semibold'
                                            : 'text-stone-400 hover:text-white'
                                        }`}
                                      >
                                        {t.shortName}
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-stone-400">
                                    {teamObj.starCaptain}
                                  </span>
                                )}

                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                    info.ready
                                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                      : 'bg-white/10 text-stone-300'
                                  }`}
                                >
                                  {info.ready ? 'READY ✓' : 'NOT READY'}
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-stone-400 my-auto">
                              Share room code{' '}
                              <span className="text-[#F5D08A] font-mono-num font-semibold">
                                {mpRoom.roomCode}
                              </span>{' '}
                              with your friend to join on their device.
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
                          Both players Ready! Starting match...
                        </span>
                      ) : (
                        'Waiting for both players to mark Ready...'
                      )
                    ) : (
                      'Waiting for Player 2 to join with the Room Code...'
                    )
                  ) : (
                    'Real-time synchronized 3D physics across both devices'
                  )}
                </div>

                {mpHubStep === 'lobby' && mpRoom && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleReady}
                      className={`px-5 py-1.5 rounded-full font-display font-semibold text-xs cursor-pointer transition-all ${
                        (mpSlot === 'p1' ? mpRoom.p1?.ready : mpRoom.p2?.ready)
                          ? 'bg-emerald-500 text-[#1C1917] shadow-md'
                          : 'bg-[#F5D08A] hover:bg-[#ffe0a3] text-[#1C1917] shadow-md'
                      }`}
                    >
                      {(mpSlot === 'p1' ? mpRoom.p1?.ready : mpRoom.p2?.ready)
                        ? 'Ready ✓ (Tap to Cancel)'
                        : "I'm Ready!"}
                    </button>
                  </div>
                )}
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


