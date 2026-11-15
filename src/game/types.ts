export type GamePhase =
  | 'title'
  | 'playing'
  | 'var_review'
  | 'goal_scored'
  | 'paused'
  | 'victory'
  | 'gameover';

export type GameMode = 'computer' | 'friend';

export type TeamChoiceId = 'ghana_stars' | 'kumasi_united';

export interface TeamChoiceOption {
  id: TeamChoiceId;
  name: string;
  shortName: string;
  subtitle: string;
  ovr: number;
  defaultJersey: JerseyPresetId;
  primaryColor: string;
  secondaryColor: string;
  badgeColor: string;
  starCaptain: string;
}

export interface RoomPlayerInfo {
  playerId: string;
  slot: 'p1' | 'p2';
  name: string;
  teamId: TeamChoiceId;
  jerseyId: JerseyPresetId;
  ready: boolean;
  online: boolean;
  rematchRequested: boolean;
  lastSeenAt?: number;
}

export interface MultiplayerRoomState {
  roomCode: string;
  status: 'lobby' | 'playing' | 'finished';
  matchSeed: number;
  p1: RoomPlayerInfo | null;
  p2: RoomPlayerInfo | null;
}

export interface MultiplayerInputPacket {
  seq: number;
  moveX: number;
  moveZ: number;
  sprint: boolean;
  tackleHeld: boolean;
  skillDribbleHeld?: boolean;
  shotCharging: boolean;
  shotChargeValue: number;
  action?:
    | 'pass'
    | 'through'
    | 'square_shot'
    | 'circle_action'
    | 'switch_player'
    | 'celebration_move'
    | 'skip_celebration'
    | 'toggle_pause'
    | 'emote';
  actionValue?: number | string;
}

export interface MultiplayerActorSnapshot {
  id: string;
  profileId: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  angle: number;
  kickTimer: number;
  tackleTimer: number;
  fallTimer: number;
}

export interface MultiplayerImpactCue {
  seq: number;
  kind: 'tackle' | 'cut_slide' | 'shot' | 'pass' | 'post_hit' | 'gk_save' | 'whistle';
  x: number;
  z: number;
}

export interface MultiplayerEmoteCue {
  seq: number;
  slot: 'p1' | 'p2';
  text: string;
}

export interface MultiplayerMatchSnapshot {
  seq: number;
  phase: GamePhase;
  pausedBySlot?: 'p1' | 'p2' | null;
  matchTimeRemaining: number;
  isOvertime: boolean;
  playerScore: number;
  rivalScore: number;
  playerTackles: number;
  rivalTackles: number;
  possessionTeam: 'player' | 'rival' | 'loose';
  p1ActiveProfileId: string;
  p2ActiveProfileId: string;
  p1Stamina: number;
  p2Stamina: number;
  p1ShotCharge: number;
  p2ShotCharge: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  ballOwnerId: string | null;
  celebrationMove: CelebrationMove;
  lastScorerName: string;
  lastScoringTeam: 'player' | 'rival';
  statusBannerText: string;
  statusBannerType: 'neutral' | 'player_chance' | 'rival_chance' | 'goal';
  impactCue?: MultiplayerImpactCue | null;
  emoteCue?: MultiplayerEmoteCue | null;
  actors: MultiplayerActorSnapshot[];
}

export interface VarReviewInfo {
  checkType: 'offside' | 'penalty' | 'goal_line';
  stage: 'checking' | 'decision';
  headline: string;
  detail: string;
  verdict:
    | 'goal_stands'
    | 'no_goal_offside'
    | 'penalty_awarded'
    | 'clean_tackle';
  beneficiaryTeam: 'player' | 'rival';
}

export type CupStakeId = 'brass_cup' | 'gold_cup' | 'supreme_cup';

export interface CupStakeOption {
  id: CupStakeId;
  level: 1 | 2 | 3;
  levelBadge: string;
  difficultyTag: string;
  playstyleLabel: string;
  rivalSquadName: string;
  rivalOvr: number;
  name: string;
  subtitle: string;
  stakeAmountGhc: number;
  durationSeconds: number;
  cupColorHex: number;
  accentColor: string;
}

export type JerseyPresetId =
  | 'fty_free_the_youth'
  | 'green_accra'
  | 'black_stars_white'
  | 'gold_star'
  | 'red_kumasi';

export interface JerseyPreset {
  id: JerseyPresetId;
  name: string;
  shortLabel?: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  numberColor: string;
  imageUrl?: string;
}

export type HumanHairStyle =
  | 'short_curls_fade'
  | 'cornrows'
  | 'dreadlocks'
  | 'afro_fade'
  | 'waves_fade';

export type HumanFacialHair = 'clean' | 'goatee' | 'beard' | 'mustache';

export interface PlayerProfile {
  id: string;
  name: string;
  nickname: string;
  hometown: string;
  position: string;
  ovr: number;
  number: number;
  speed: number;
  shotPower: number;
  dribbleControl: number;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
  skillStars: number;
  skinHex: number;
  skinColor: string;
  hairStyle: HumanHairStyle;
  facialHair: HumanFacialHair;
  hasSunglasses?: boolean;
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
}

export type CelebrationMove = 'run' | 'knee_slide' | 'backflip' | 'dance';

export interface GutterMatchState {
  phase: GamePhase;
  selectedCupId: CupStakeId;
  matchTimeRemaining: number; // in seconds
  isOvertime: boolean;
  playerScore: number;
  rivalScore: number;
  playerTackles: number;
  rivalTackles: number;
  possessionTeam: 'player' | 'rival' | 'loose';
  activePlayerId: string;
  autoTackleEnabled: boolean;
  stamina: number; // 0 to 100
  shotCharge: number; // 0 to 1
  statusBannerText: string;
  statusBannerSubtext: string;
  statusBannerType: 'neutral' | 'player_chance' | 'rival_chance' | 'goal';
  selectedJersey: JerseyPresetId;
  isMuted: boolean;
  cameraPreset: 'street_follow' | 'wide_pitch' | 'goal_line';
  activeCameraZone: string;
  celebrationMove: CelebrationMove;
  lastScorerName: string;
  lastScoringTeam: 'player' | 'rival';
  hudCollapsed: boolean;
  varReview?: VarReviewInfo | null;
  pausedBySlot?: 'p1' | 'p2' | null;
  activeEmote?: MultiplayerEmoteCue | null;
}

export const TEAM_CHOICES: TeamChoiceOption[] = [
  {
    id: 'ghana_stars',
    name: 'Ghana Stars',
    shortName: 'GHA',
    subtitle: 'Nii Kudus #10 · Asamoah Gyan #3 · Abedi Pele #7',
    ovr: 93,
    defaultJersey: 'green_accra',
    primaryColor: '#4F6D44',
    secondaryColor: '#F5D08A',
    badgeColor: '#1B6B45',
    starCaptain: 'Nii Kudus (#10)',
  },
  {
    id: 'kumasi_united',
    name: 'Kumasi United',
    shortName: 'KUM',
    subtitle: 'Sulemana #9 · Boateng #11 · Mensah #14',
    ovr: 90,
    defaultJersey: 'red_kumasi',
    primaryColor: '#A8423F',
    secondaryColor: '#E6D5A7',
    badgeColor: '#C92A2A',
    starCaptain: 'Sulemana (#9)',
  },
];

export const CUP_STAKES: CupStakeOption[] = [
  {
    id: 'brass_cup',
    level: 1,
    levelBadge: 'Level 1',
    difficultyTag: 'Easy',
    playstyleLabel: 'Easy · Amateur',
    rivalSquadName: 'Accra Stars',
    rivalOvr: 74,
    name: 'Bronze Cup',
    subtitle: 'GH₵ 500',
    stakeAmountGhc: 500,
    durationSeconds: 90,
    cupColorHex: 0xd99b52,
    accentColor: '#D99B52',
  },
  {
    id: 'gold_cup',
    level: 2,
    levelBadge: 'Level 2',
    difficultyTag: 'Moderate',
    playstyleLabel: 'Moderate · Tough',
    rivalSquadName: 'Kumasi United',
    rivalOvr: 84,
    name: 'Gold Cup',
    subtitle: 'GH₵ 2,000',
    stakeAmountGhc: 2000,
    durationSeconds: 120,
    cupColorHex: 0xf5d08a,
    accentColor: '#F5D08A',
  },
  {
    id: 'supreme_cup',
    level: 3,
    levelBadge: 'Level 3',
    difficultyTag: 'Hardest',
    playstyleLabel: 'Toppest · Legend',
    rivalSquadName: 'Black Stars XI',
    rivalOvr: 94,
    name: 'Champions Cup',
    subtitle: 'GH₵ 5,000',
    stakeAmountGhc: 5000,
    durationSeconds: 150,
    cupColorHex: 0xfde68a,
    accentColor: '#FDE68A',
  },
];

export const JERSEY_PRESETS: JerseyPreset[] = [
  {
    id: 'fty_free_the_youth',
    name: 'FTY — Free The Youth',
    shortLabel: 'FTY',
    subtitle: 'Free The Youth Jersey',
    primaryColor: '#141413',
    secondaryColor: '#E11D48',
    shortsColor: '#18181B',
    socksColor: '#141413',
    numberColor: '#E11D48',
    imageUrl: '/assets/aistudio/image_b1381759.png',
  },
  {
    id: 'green_accra',
    name: 'FTY Tank Top',
    shortLabel: 'FTY Tank',
    subtitle: 'Free The Youth Tank',
    primaryColor: '#8B7355',
    secondaryColor: '#DC2626',
    shortsColor: '#36322E',
    socksColor: '#8B7355',
    numberColor: '#FACC15',
    imageUrl: '/assets/aistudio/Screenshot_2026-11-15_160427_efc67bb1.png',
  },
  {
    id: 'black_stars_white',
    name: 'White Kit',
    shortLabel: 'White',
    subtitle: 'Away Kit',
    primaryColor: '#EFECE6',
    secondaryColor: '#D9B36C',
    shortsColor: '#9C8563',
    socksColor: '#EFECE6',
    numberColor: '#1C1917',
  },
  {
    id: 'gold_star',
    name: 'Gold Kit',
    shortLabel: 'Gold',
    subtitle: 'Third Kit',
    primaryColor: '#D9A74A',
    secondaryColor: '#4F6D44',
    shortsColor: '#4F6D44',
    socksColor: '#D9A74A',
    numberColor: '#1C1917',
  },
  {
    id: 'red_kumasi',
    name: 'Red Kit',
    shortLabel: 'Red',
    subtitle: 'Classic Kit',
    primaryColor: '#A8423F',
    secondaryColor: '#E6D5A7',
    shortsColor: '#36322E',
    socksColor: '#A8423F',
    numberColor: '#F5F5F4',
  },
];

export function isValidJerseyPresetId(val: unknown): val is JerseyPresetId {
  return (
    val === 'fty_free_the_youth' ||
    val === 'green_accra' ||
    val === 'black_stars_white' ||
    val === 'gold_star' ||
    val === 'red_kumasi'
  );
}

/**
 * Ensures two teams/players never wear the same jersey on the pitch.
 * If `preferred` clashes with `takenByOther`, returns the first available distinct jersey.
 */
export function getDistinctJerseyId(
  preferred: JerseyPresetId,
  takenByOther?: JerseyPresetId | null
): JerseyPresetId {
  const validPreferred: JerseyPresetId = isValidJerseyPresetId(preferred)
    ? preferred
    : 'fty_free_the_youth';
  if (!takenByOther || validPreferred !== takenByOther) {
    return validPreferred;
  }
  const fallbackOrder: JerseyPresetId[] = [
    'fty_free_the_youth',
    'red_kumasi',
    'green_accra',
    'black_stars_white',
    'gold_star',
  ];
  return fallbackOrder.find((id) => id !== takenByOther) || 'red_kumasi';
}

/**
 * The 5-Man Ghanaian Squad (4 Outfield Stars you can switch between + 1 Goalkeeper)
 */
export const GHANA_PLAYERS: PlayerProfile[] = [
  {
    id: 'kudus_nii',
    name: 'Nii Kudus',
    nickname: 'Starboy',
    hometown: 'Nima, Accra',
    position: 'CAM',
    ovr: 93,
    number: 10,
    speed: 93,
    shotPower: 89,
    dribbleControl: 96,
    pac: 93,
    sho: 89,
    pas: 90,
    dri: 96,
    def: 76,
    phy: 88,
    skillStars: 5,
    skinHex: 0xb87a4b,
    skinColor: '#B87A4B',
    hairStyle: 'cornrows',
    facialHair: 'goatee',
  },
  {
    id: 'asamoah_kofi',
    name: 'Asamoah Gyan',
    nickname: 'Baby Jet',
    hometown: 'Osu, Accra',
    position: 'ST',
    ovr: 94,
    number: 3,
    speed: 91,
    shotPower: 96,
    dribbleControl: 89,
    pac: 91,
    sho: 96,
    pas: 84,
    dri: 89,
    def: 70,
    phy: 91,
    skillStars: 4,
    skinHex: 0x9e6236,
    skinColor: '#9E6236',
    hairStyle: 'short_curls_fade',
    facialHair: 'goatee',
    hasTattoos: true,
  },
  {
    id: 'abedi_kwame',
    name: 'Abedi Pele',
    nickname: 'Maestro',
    hometown: 'Tamale',
    position: 'LW',
    ovr: 95,
    number: 7,
    speed: 94,
    shotPower: 88,
    dribbleControl: 97,
    pac: 94,
    sho: 88,
    pas: 95,
    dri: 97,
    def: 72,
    phy: 84,
    skillStars: 5,
    skinHex: 0xc68b59,
    skinColor: '#C68B59',
    hairStyle: 'dreadlocks',
    facialHair: 'goatee',
    hasSunglasses: true,
    hasDiamondGrillz: true,
    hasTattoos: true,
  },
  {
    id: 'essien_yaw',
    name: 'Michael Essien',
    nickname: 'The Bison',
    hometown: 'Kumasi',
    position: 'CDM',
    ovr: 92,
    number: 8,
    speed: 88,
    shotPower: 95,
    dribbleControl: 89,
    pac: 88,
    sho: 95,
    pas: 91,
    dri: 89,
    def: 96,
    phy: 97,
    skillStars: 4,
    skinHex: 0x7e4826,
    skinColor: '#7E4826',
    hairStyle: 'dreadlocks',
    facialHair: 'beard',
    hasSunglasses: true,
    hasDiamondGrillz: true,
    hasTattoos: true,
  },
  {
    id: 'partey_thomas',
    name: 'Thomas Partey',
    nickname: 'Octopus',
    hometown: 'Odumase Krobo',
    position: 'CB',
    ovr: 91,
    number: 5,
    speed: 86,
    shotPower: 91,
    dribbleControl: 88,
    pac: 86,
    sho: 91,
    pas: 92,
    dri: 88,
    def: 94,
    phy: 95,
    skillStars: 4,
    skinHex: 0xa86b3e,
    skinColor: '#A86B3E',
    hairStyle: 'afro_fade',
    facialHair: 'beard',
  },
];

/**
 * The 5-Man Kumasi United / Rival Squad
 */
export const KUMASI_UNITED_PLAYERS: PlayerProfile[] = [
  {
    id: 'sulemana_k',
    name: 'K. Sulemana',
    nickname: 'Speedster',
    hometown: 'Techiman',
    position: 'ST',
    ovr: 91,
    number: 9,
    speed: 95,
    shotPower: 89,
    dribbleControl: 93,
    pac: 95,
    sho: 89,
    pas: 86,
    dri: 93,
    def: 70,
    phy: 85,
    skillStars: 5,
    skinHex: 0xba7c4d,
    skinColor: '#BA7C4D',
    hairStyle: 'dreadlocks',
    facialHair: 'beard',
    hasSunglasses: true,
    hasDiamondGrillz: true,
    hasTattoos: true,
  },
  {
    id: 'boateng_kp',
    name: 'K.P. Boateng',
    nickname: 'Prince',
    hometown: 'Kumasi',
    position: 'LW',
    ovr: 92,
    number: 11,
    speed: 90,
    shotPower: 94,
    dribbleControl: 92,
    pac: 90,
    sho: 94,
    pas: 89,
    dri: 92,
    def: 78,
    phy: 91,
    skillStars: 5,
    skinHex: 0xc88e5d,
    skinColor: '#C88E5D',
    hairStyle: 'short_curls_fade',
    facialHair: 'goatee',
    hasSunglasses: true,
    hasTattoos: true,
  },
  {
    id: 'mensah_john',
    name: 'John Mensah',
    nickname: 'Rock of Gibraltar',
    hometown: 'Obuasi',
    position: 'RW',
    ovr: 90,
    number: 14,
    speed: 88,
    shotPower: 90,
    dribbleControl: 87,
    pac: 88,
    sho: 90,
    pas: 87,
    dri: 87,
    def: 94,
    phy: 96,
    skillStars: 4,
    skinHex: 0x824b28,
    skinColor: '#824B28',
    hairStyle: 'cornrows',
    facialHair: 'beard',
    hasDiamondGrillz: true,
    hasTattoos: true,
  },
  {
    id: 'amartey_d',
    name: 'D. Amartey',
    nickname: 'The Wall',
    hometown: 'Accra',
    position: 'CB',
    ovr: 89,
    number: 4,
    speed: 86,
    shotPower: 86,
    dribbleControl: 85,
    pac: 86,
    sho: 86,
    pas: 88,
    dri: 85,
    def: 93,
    phy: 94,
    skillStars: 4,
    skinHex: 0x965b32,
    skinColor: '#965B32',
    hairStyle: 'waves_fade',
    facialHair: 'mustache',
  },
  {
    id: 'razak_gk',
    name: 'B. Razak',
    nickname: 'Safe Hands',
    hometown: 'Tamale',
    position: 'GK',
    ovr: 89,
    number: 1,
    speed: 84,
    shotPower: 85,
    dribbleControl: 82,
    pac: 84,
    sho: 85,
    pas: 86,
    dri: 82,
    def: 92,
    phy: 90,
    skillStars: 3,
    skinHex: 0xb27445,
    skinColor: '#B27445',
    hairStyle: 'cornrows',
    facialHair: 'goatee',
  },
];
