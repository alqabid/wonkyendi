export type GamePhase =
  | 'title'
  | 'playing'
  | 'var_review'
  | 'goal_scored'
  | 'paused'
  | 'victory'
  | 'gameover';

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

export type JerseyPresetId = 'green_accra' | 'black_stars_white' | 'gold_star' | 'red_kumasi';

export interface JerseyPreset {
  id: JerseyPresetId;
  name: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  numberColor: string;
}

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
}

export const CUP_STAKES: CupStakeOption[] = [
  {
    id: 'brass_cup',
    level: 1,
    levelBadge: 'Level 1',
    difficultyTag: 'Easy',
    playstyleLabel: 'Amateur',
    rivalSquadName: 'Accra Stars',
    rivalOvr: 75,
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
    difficultyTag: 'Pro',
    playstyleLabel: 'Professional',
    rivalSquadName: 'Kumasi United',
    rivalOvr: 83,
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
    difficultyTag: 'Legend',
    playstyleLabel: 'World Class',
    rivalSquadName: 'Black Stars XI',
    rivalOvr: 89,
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
    id: 'green_accra',
    name: 'Green Kit',
    subtitle: 'Home Kit',
    primaryColor: '#4F6D44',
    secondaryColor: '#D9C398',
    shortsColor: '#A68B61',
    socksColor: '#E6D5A7',
    numberColor: '#F5F5F4',
  },
  {
    id: 'black_stars_white',
    name: 'White Kit',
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
    subtitle: 'Classic Kit',
    primaryColor: '#A8423F',
    secondaryColor: '#E6D5A7',
    shortsColor: '#36322E',
    socksColor: '#A8423F',
    numberColor: '#F5F5F4',
  },
];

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
  },
];
