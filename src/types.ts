export type ResourceType = 'rice' | 'wood' | 'stone' | 'iron' | 'eunbyeong';

export interface Resources {
  rice: number;
  wood: number;
  stone: number;
  iron: number;
  eunbyeong: number;
}

export type BuildingId =
  | 'gwana'
  | 'wall'
  | 'watchtower'
  | 'barracks'
  | 'archery'
  | 'stables'
  | 'houses'
  | 'farm'
  | 'sawmill'
  | 'quarry'
  | 'mine'
  | 'gukjagam'
  | 'hyeminguk'
  | 'gaekgwan';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  hanja: string;
  role: string;
  description: string;
  assetKey: string;
  /** Position on the isometric town map (% of map width/height) */
  mapX: number;
  mapY: number;
  scale?: number;
  produces?: Exclude<ResourceType, 'eunbyeong'>;
  baseProdPerSec?: number;
  maxWorkers?: number;
  baseCost: Partial<Resources>;
  baseBuildSec: number;
  initialBuildSec?: number;
  unlockTownLevel: number;
  maxLevel: number;
}

export interface BuildingState {
  id: BuildingId;
  level: number;
  workers: number;
  upgradeEndAt: number | null;
  upgradeTotalSec: number;
  pendingCollect: number;
}

export type HeroRarity = 'SSR' | 'SR' | 'R';
export type TroopClass = 'infantry' | 'cavalry' | 'archer' | 'monk';

export interface HeroSkill {
  name: string;
  desc: string;
  multiplier: number;
  effect: 'aoe_arrows' | 'slash_burst' | 'cannon_barrage' | 'rapid_shot' | 'cavalry_charge' | 'heal_buff' | 'shield_wall' | 'monk_smite' | 'fortress_guard';
}

export interface HeroDef {
  id: string;
  name: string;
  hanja: string;
  title: string;
  eraNote: string;
  rarity: HeroRarity;
  troopClass: TroopClass;
  assetKey: string;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  conquestSkill: HeroSkill;
  expeditionSkill: { name: string; desc: string; bonusText: string };
}

export type HeroGearSlot = 'helm' | 'armor' | 'gloves' | 'boots';

export interface HeroGearSlotState {
  enhLevel: number; // 0..100 (일반 강화 XP)
  masteryLevel: number; // 0..20 (단조 망치 마스터리)
}

export interface HeroState {
  id: string;
  unlocked: boolean;
  level: number;
  stars: number; // 1..5
  starSegments?: number; // 0..5 (6 segments per star tier)
  shards: number;
  gearLevel: number; // 1..10 (legacy kept for compat)
  conquestSkillLevels?: [number, number, number]; // Lv.1..5
  expeditionSkillLevels?: [number, number, number]; // Lv.1..5
  gearSlots?: Record<HeroGearSlot, HeroGearSlotState>;
  exclusiveWeaponLevel?: number; // SSR 전용무기 Lv.0..10
}

export interface TroopGroup {
  type: TroopClass;
  name: string;
  hanja: string;
  tier: number; // 1..10
  count: number;
  injured: number;
  trainingEndAt: number | null;
  trainingCount: number;
  trainingTotalSec: number;
}

export interface TechDef {
  id: string;
  branch: 'economy' | 'growth' | 'military';
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: Partial<Resources>;
  baseSec: number;
  effectPerLevel: string;
  percentPerLevel: number;
  effectLabel: string;
  row: number; // 0..3 visual tree row
  col: number; // 0 | 1 | 2 visual tree column (0=left, 1=center, 2=right)
  prereq?: { id: string; level: number }[];
  icon: string;
}

export interface TroopTierDef {
  tier: number; // 1..5
  name: string;
  hanja: string;
  atk: number;
  def: number;
  hp: number;
  power: number;
  cost: { rice: number; wood: number; iron: number };
  secPerUnit: number;
  unlockBuildingLevel: number;
}

export interface GachaPullResult {
  kind: 'hero' | 'item';
  heroId?: string;
  isNew?: boolean;
  shards?: number;
  itemId?: string;
  itemName?: string;
  itemIcon?: string;
  itemCount?: number;
  rarity: HeroRarity;
}

export interface TavernState {
  normalFreeUsed: boolean;
  advancedFreeAt: number; // timestamp ms
  pityCount: number; // 0..9, 10th pull guarantees SSR
  totalNormalPulls: number;
  totalAdvancedPulls: number;
}

export interface EdictDef {
  id: string;
  name: string;
  hanja: string;
  subtitle: string;
  desc: string;
  effectBadge: string;
  moraleDelta: number;
  healthDelta?: number;
  riceCost?: number;
  cooldownSec: number;
  durationSec: number;
  buffType: 'prod_boost' | 'build_speed' | 'atk_boost' | 'instant_tax' | 'relief' | 'wall_fortify';
}

export type DailyTaskKey = 'collect' | 'recruit' | 'train' | 'research' | 'intel' | 'arena' | 'help';

export interface DailyProgress {
  collect: number;
  recruit: number;
  train: number;
  research: number;
  intel: number;
  arena: number;
  help: number;
}

export interface DailyTaskDef {
  id: string;
  key: DailyTaskKey;
  title: string;
  desc: string;
  target: number;
  points: number;
  reward: Partial<Resources> & { speedups?: number; hammers?: number; recruitTokens?: number; xpBooks?: number };
  focusBuilding?: BuildingId;
  focusTab?: MainTab;
  openModal?: 'tavern' | 'training' | 'academy' | 'intel';
}

export interface DailyActivityChestDef {
  points: number;
  label: string;
  rewards: Partial<Resources> & { speedups5m?: number; hammers?: number; recruitTokens?: number };
}

export interface GrowthQuestDef {
  id: string;
  title: string;
  desc: string;
  check: (s: GameState) => boolean;
  progress: (s: GameState) => { current: number; target: number };
  reward: Partial<Resources> & { speedups?: number; hammers?: number; recruitTokens?: number; universalShards?: number };
  focusBuilding?: BuildingId;
  focusTab?: MainTab;
}

export interface QuestDef {
  id: string;
  chapter: number;
  title: string;
  desc: string;
  check: (s: GameState) => boolean;
  progress?: (s: GameState) => { current: number; target: number };
  reward: Partial<Resources> & { xpBooks?: number; speedups?: number; recruitTokens?: number };
  focusBuilding?: BuildingId;
  focusTab?: MainTab;
}

export interface BagItem {
  id: string;
  name: string;
  desc: string;
  category: 'speedup' | 'resource' | 'hero' | 'special';
  count: number;
  icon: string;
}

export interface WorldTile {
  id: string;
  x: number; // 0..100
  y: number; // 0..100
  type: 'capital' | 'fortress' | 'rice' | 'wood' | 'stone' | 'iron' | 'bandit' | 'khitan' | 'mongol' | 'boss';
  name: string;
  level: number;
  power?: number;
  amount?: number;
  owner?: string;
  zone?: number; // 1..5 progressive fog-of-war ring
}

export interface MarchReport {
  id: string;
  tileName: string;
  tileType: WorldTile['type'];
  kind: 'gather' | 'battle' | 'boss';
  troopsSent: number;
  heroes: string[];
  rewards: Partial<Resources>;
  enemiesDefeated?: number;
  completedAt: number;
  read: boolean;
}

export interface ActiveMarch {
  id: string;
  tileId: string;
  tileName: string;
  tileType: WorldTile['type'];
  startAt: number;
  arriveAt: number;
  returnAt: number;
  troopsSent: number;
  heroes: string[];
  troopMix?: { infantry: number; cavalry: number; archer: number };
  ratioLabel?: string;
  status: 'marching' | 'returning';
  rewardClaimed?: boolean;
  isRally?: boolean;
  rallyMaxMembers?: number;
  rallyJoiners?: RallyJoiner[];
}

export interface IntelMission {
  id: string;
  title: string;
  desc: string;
  kind: 'rescue' | 'scout' | 'beast' | 'escort';
  rarity: HeroRarity;
  staminaCost: number;
  power: number;
  status: 'available' | 'completed' | 'claimed';
  rewards: {
    shards?: number;
    heroId?: string;
    hammers?: number;
    speedups?: number;
    rice?: number;
    iron?: number;
  };
}

export interface ArenaOpponent {
  id: string;
  name: string;
  title: string;
  allianceTag: string;
  power: number;
  rank: number;
  heroes: string[];
  rewardPoints: number;
  rewardCoins: number;
}

export type MealTier = 'gruel' | 'standard' | 'feast';

export interface AllianceTechState {
  level: number;
  progress: number; // 0..100
}

export type AllianceTechBranch = 'growth' | 'territory' | 'battle';

export interface AllianceState {
  name: string;
  tag: string;
  rank?: number;
  level: number;
  members: number;
  maxMembers: number;
  power?: number;
  helpsAvailable: number;
  giftsAvailable: number;
  territoryBuff: string;
  points: number; // 연맹 주화
  techs?: Record<string, AllianceTechState>;
  donationChances?: number; // 0..20
  donationUpdatedAt?: number;
  recommendedTechId?: string;
  myDonations?: number;
  myDonationCoins?: number;
  bannersBuilt?: number;
  bannersMax?: number;
  autoJoinEnabled?: boolean;
  autoJoinHeroId?: string;
  rallies: {
    id: string;
    target: string;
    leader: string;
    power: number;
    joined: boolean;
    endsInSec: number;
  }[];
}

export interface EmbassyHelpRequest {
  id: string;
  lordName: string;
  title: string;
  taskKind: 'build' | 'research' | 'heal';
  taskName: string;
  currentHelps: number;
  maxHelps: number;
  helpedByMe: boolean;
}

export interface EmbassyReinforcement {
  id: string;
  lordName: string;
  allianceTag: string;
  heroId: string;
  infantry: number;
  cavalry: number;
  archer: number;
  totalPower: number;
  arrivedAt: number;
}

export interface EmbassyState {
  level: number;
  dailyHelpCoins: number;
  helpRequests: EmbassyHelpRequest[];
  reinforcements: EmbassyReinforcement[];
}

export type GovernorGearSlot = 'helm' | 'armor' | 'sword' | 'belt' | 'necklace' | 'ring';
export type BagItemCategory = 'resource' | 'speedup' | 'combat' | 'misc';
export type ItemRarity = 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface CastleTurret {
  id: 'east' | 'west' | 'south' | 'north';
  name: string;
  hanja: string;
  ownerAlliance: string;
  garrisonPower: number;
  captured: boolean;
}

export type RoyalOfficeId = 'munhasijung' | 'byeongbu' | 'hobu' | 'eosadaebu';

export interface RoyalOfficeDef {
  id: RoyalOfficeId;
  name: string;
  hanja: string;
  title: string;
  buffLabel: string;
  buffKind: 'build' | 'train' | 'research' | 'heal';
  buffPct: number;
  desc: string;
}

export interface SanctuaryZone {
  id: string;
  name: string;
  hanja: string;
  occupier: string;
  allianceTag: string;
  garrisonPower: number;
  holdMinutes: number;
  targetMinutes: number; // 30분 성역 목표
  buffLabel: string;
  captured: boolean;
}

export interface CastleBattleState {
  throneHolder: string;
  throneAlliance: string;
  garrisonPower: number;
  captureProgress: number; // 0..100
  holdMinutes?: number; // 0..150 (2시간 30분 황성 목표)
  targetHoldMinutes?: number;
  turrets: CastleTurret[];
  sanctuaries?: SanctuaryZone[];
  activeRoyalOffice?: RoyalOfficeId | null;
  royalOfficeExpiresAt?: number;
  claimedParticipationChests?: number[];
  rulerChestClaimed?: boolean;
  kvkScoreMyServer: number;
  kvkScoreEnemyServer: number;
  myContribution: number;
  battlesWon: number;
  claimedRewards: number[];
}

export type EventCenterId = 'tiger' | 'waegu' | 'growth';
export type EventsModalTabId = 'tiger' | 'growth' | 'waegu' | 'roulette' | 'khitan' | 'mobilization';

export interface StorehouseSupplyState {
  sessionStartedAt: number;
  claimedIndices: number[];
}

export interface HeroRouletteState {
  freeSpinUsed: boolean;
  totalSpins: number;
  claimedBonusChests: number[];
}

export type GarrisonFormation = 'iron_wall' | 'firepower';

export interface WallGarrisonState {
  durability: number;
  maxDurability: number;
  heroes: string[]; // up to 3 owned hero IDs
  formation: GarrisonFormation;
}

export interface HallOfGovernorsState {
  activeStage: number; // 1..5
  stagePoints: [number, number, number, number, number];
  claimedChests: Record<number, number[]>;
}

export type RankingTabId = 'power' | 'alliance' | 'conquest' | 'arena';

export interface RankingEntry {
  rank: number;
  name: string;
  title: string;
  allianceTag: string;
  avatarKey: string;
  score: number;
  scoreLabel: string;
  isSelf?: boolean;
}

export type MailCategory = 'system' | 'battle' | 'alliance';

export interface MailReward {
  rice?: number;
  wood?: number;
  stone?: number;
  iron?: number;
  eunbyeong?: number;
  speedups?: number;
  xpBooks?: number;
  recruitTokens?: number;
  vipPoints?: number;
  alliancePoints?: number;
  heroShards?: { heroId: string; count: number };
}

export interface MailEntry {
  id: string;
  category: MailCategory;
  title: string;
  sender: string;
  body: string;
  createdAt: number;
  read: boolean;
  claimed: boolean;
  rewards?: MailReward;
  scout?: {
    tileId: string;
    tileName: string;
    tileType: string;
    location: string;
    enemyPower: number;
    infantry: number;
    cavalry: number;
    archer: number;
    recommendedRatio: string;
    counterTip: string;
    estimatedLoot: string;
  };
  battle?: {
    result: 'victory' | 'defeat';
    location: string;
    enemiesKilled: number;
    heroes: string[];
    waveOrStage?: string;
    allyTroops?: number;
    enemyTroops?: number;
    allyLightWounded?: number;
    allyHeavyWounded?: number;
    enemyLightWounded?: number;
    enemyHeavyWounded?: number;
    heroDamages?: Record<string, number>;
    formulaAnalysis?: {
      totalRounds: number;
      skillMod: number;
      counterTriggers: number;
      cavalryFlanks: number;
      joinerSkillsApplied?: string[];
      roundLogs: string[];
      troopStatSummary?: {
        atkPct: number;
        lethalityPct: number;
        defPct: number;
        hpPct: number;
      };
    };
  };
}

export type ChatChannel = 'world' | 'alliance';

export interface ChatRallyCard {
  id: string;
  target: string;
  level: number;
  leader: string;
  currentMembers: number;
  maxMembers: number;
  power: number;
  joined: boolean;
}

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  sender: string;
  allianceTag?: string;
  avatarKey: string;
  isSelf?: boolean;
  text: string;
  timestamp: number;
  rally?: ChatRallyCard;
}

export type TownAtmosphere = 'day' | 'dusk' | 'night';
export type CastleSkinId = 'manwoldae' | 'celadon_palace' | 'tripitaka_citadel';

export interface CastleSkinDef {
  id: CastleSkinId;
  name: string;
  subtitle: string;
  desc: string;
  buffLabel: string;
  buffType: 'none' | 'def' | 'atk';
  buffPercent: number;
  costEunbyeong: number;
  auraColor: string;
  ringColor: string;
  badgeText: string;
}

export interface RallyJoiner {
  name: string;
  allianceTag: string;
  troops: number;
  heroId?: string;
  joinedAt: number;
}


// v23: Royal Hunting Grounds & Spirit Beasts (왕실 수렵장 · 영수)
export type PetId = 'baekdu_tiger' | 'gaema_wolf' | 'jiri_bear' | 'songak_hawk';
export type PetRefinementGrade = 'common' | 'rare' | 'epic' | 'legendary';
export type PetSkillEffectType = 'lethality' | 'gather' | 'defense_hp' | 'march_speed';

export interface PetRefinementStat {
  value: number; // percentage e.g. 4.2
  grade: PetRefinementGrade;
}

export interface PetRefinementSet {
  atk: PetRefinementStat;
  lethality: PetRefinementStat;
  def: PetRefinementStat;
  hp: PetRefinementStat;
}

export interface PetDef {
  id: PetId;
  name: string;
  hanja: string;
  rarity: HeroRarity;
  roleLabel: string;
  habitat: string;
  desc: string;
  skillName: string;
  skillDesc: string;
  skillEffect: PetSkillEffectType;
  skillBonusPct: number;
  skillDurationSec: number;
  basePower: number;
  accentColor: string;
}

export interface PetInstanceState {
  id: PetId;
  level: number; // 1..50
  stars: number; // 1..5
  refinement: PetRefinementSet;
  pendingRefinement: PetRefinementSet | null;
}

export interface ActivePetSkillState {
  petId: PetId;
  activatedAt: number;
  expiresAt: number;
}

export interface PetsState {
  pets: Record<PetId, PetInstanceState>;
  activeSkill: ActivePetSkillState | null;
  totalFeeds: number;
}

// v23: Khitan Vengeance (거란의 복수 — 20웨이브 연맹 방어전)
export type KhitanDefenseStrategy = 'home' | 'reinforce';

export interface KhitanWaveLog {
  wave: number;
  result: 'victory' | 'defeat';
  specialTag?: 'online_raid' | 'hq_assault';
  enemyKilled: number;
  heavyWounded: number;
  pointsEarned: number;
  alliancePointsEarned: number;
  strategy: KhitanDefenseStrategy;
  timestamp: number;
}

export interface KhitanVengeanceState {
  difficulty: number; // 1..5
  currentWave: number; // 0..20 (last completed wave)
  failures: number; // 0..2
  eliminated: boolean;
  strategy: KhitanDefenseStrategy;
  personalPoints: number;
  alliancePoints: number;
  claimedMilestones: number[];
  waveResults: Record<number, 'victory' | 'defeat'>;
  lastLog: KhitanWaveLog | null;
}

// v23: Alliance Mobilization (연맹 총동원 — 6칸 임무 게시판)
export type MobilizationTaskKind = 'train' | 'donate' | 'pet_feed' | 'khitan' | 'gather' | 'speedup';

export interface MobilizationTask {
  id: string;
  slotType: 'personal' | 'alliance';
  kind: MobilizationTaskKind;
  title: string;
  desc: string;
  target: number;
  progress: number;
  points: number;
  rarity: 'common' | 'rare' | 'epic';
  status: 'open' | 'accepted' | 'completed';
}

export interface AllianceMobilizationState {
  attemptsLeft: number;
  maxAttempts: number;
  personalPoints: number;
  alliancePoints: number;
  claimedMilestones: number[];
  tasks: MobilizationTask[];
  activeTaskId: string | null;
  completedCount: number;
}


// v24: Truegold Crucible & 5-Segment Golden Upgrade (진금 승급 TG1~TG5)
export type TruegoldBuildingId = 'gwana' | 'barracks' | 'stables' | 'archery' | 'hyeminguk';

export interface TruegoldBuildingState {
  tier: number; // 0..5 (진금 1단~5단)
  segment: number; // 0..4 (5분할 진행)
}

export interface TruegoldRefinePopup {
  amount: number;
  mult: 1 | 2 | 3;
  timestamp: number;
}

export interface TruegoldState {
  buildings: Record<TruegoldBuildingId, TruegoldBuildingState>;
  dailyRefinesUsed: number; // 0..5
  totalRefines: number;
  lastRefinePopup?: TruegoldRefinePopup | null;
}

// v24: Goryeo Byeolseo — Daybreak Island Garden (고려 별서 · 정원 꾸미기)
export type IslandDecoId =
  | 'celadon_pavilion'
  | 'gaegyeong_lantern'
  | 'plum_garden'
  | 'goryeo_pond'
  | 'tripitaka_hall'
  | 'taejo_statue';

export interface IslandSlotState {
  slotIndex: number; // 0..11 (4x3 grid)
  decoId: IslandDecoId;
  level: number; // 1..5
}

export interface IslandState {
  slots: (IslandSlotState | null)[];
  lastHarvestAt: number;
  storedEssence: number;
  claimedProsperityLevels: number[];
}

// v24: Mystic Trial (신비의 시련 — 정벌 3번째 탭)
export type MysticRatioId = 'balanced' | 'phalanx' | 'burst' | 'cavalry_rush';
export type MysticTrialStageId =
  | 'forest_of_life'
  | 'khitan_fortress'
  | 'flame_canyon'
  | 'frozen_steppe'
  | 'gaegyeong_defense';

export interface MysticTrialLastBattle {
  stageId: MysticTrialStageId;
  stageName: string;
  ratioId: MysticRatioId;
  victory: boolean;
  totalRounds: number;
  allyStart: number;
  allySurviving: number;
  enemyStart: number;
  enemyRemaining: number;
  enemyKilled: number;
  cavalryFlanks: number;
  counterTriggers: number;
  roundLogs: string[];
  rewards?: {
    petFood: number;
    petSeal: number;
    truegold: number;
    lifeEssence: number;
  };
  timestamp: number;
}

export interface MysticTrialState {
  clearedStages: Record<MysticTrialStageId, number>;
  selectedRatio: MysticRatioId;
  attemptsLeft: number;
  lastBattle: MysticTrialLastBattle | null;
}


// v25: Swordland Showdown (검역 대결전 — 연맹 거점 점령전)
export type SwordlandBuildingId =
  | 'north_sanctum'
  | 'south_sanctum'
  | 'north_shrine'
  | 'east_shrine'
  | 'west_shrine'
  | 'south_shrine'
  | 'bell_tower'
  | 'royal_stables'
  | 'sword_shrine'
  | 'hall_of_reform'
  | 'mercenary_camp';

export type SwordlandOwner = 'ally' | 'enemy' | 'neutral';

export interface SwordlandBuildingState {
  id: SwordlandBuildingId;
  owner: SwordlandOwner;
  firstCapturedBy: SwordlandOwner | null;
  garrisonPower: number;
  captureProgress: number; // 0..100
  garrisonedByMe: boolean;
}

export interface SwordlandBattleLog {
  id: string;
  buildingId: SwordlandBuildingId;
  buildingName: string;
  action: 'capture' | 'garrison' | 'mercenary';
  victory: boolean;
  relicsEarned: number;
  enemyKilled: number;
  timestamp: number;
}

export interface SwordlandState {
  phase: 1 | 2;
  elapsedMin: number;
  personalRelics: number;
  allianceRelics: number;
  rivalRelics: number;
  freeTeleports: number;
  freeSpeedups: number;
  teleportCooldownSec: number;
  speedupBoostActive: boolean;
  buildings: Record<SwordlandBuildingId, SwordlandBuildingState>;
  claimedMilestones: number[];
  logs: SwordlandBattleLog[];
}

// v25: 6-Slot Saved March Presets (부대 출정 프리셋 6슬롯)
export interface MarchPresetSlot {
  slot: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  heroes: string[];
  infPct: number;
  cavPct: number;
  arcPct: number;
}

// v25: Hero Generations & Historical Bonds (영웅 세대 도감 & 역사 인연)
export interface HeroGenerationDef {
  id: 'gen1' | 'gen2' | 'gen3';
  name: string;
  subtitle: string;
  heroIds: string[];
}

export interface HeroBondDef {
  id: string;
  name: string;
  desc: string;
  heroIds: string[];
  effectText: string;
  bonuses: {
    atkPct?: number;
    defPct?: number;
    lethalityPct?: number;
    hpPct?: number;
    marchSpeedPct?: number;
  };
}

export type MainTab = 'town' | 'world' | 'conquest' | 'heroes' | 'bag' | 'shop' | 'alliance';

export interface GameState {
  lordName: string;
  vipLevel: number;
  vipPoints?: number;
  vipDailyChestClaimed?: boolean;
  vipDailyPointsClaimed?: boolean;
  governorGear?: Record<GovernorGearSlot, number>;
  governorCharms?: Record<GovernorGearSlot, [number, number, number]>;
  resources: Resources;
  morale: number; // 0..100
  health: number; // 0..100
  totalVillagers: number;
  buildings: Record<BuildingId, BuildingState>;
  heroes: Record<string, HeroState>;
  squad: string[]; // up to 5 hero IDs (2 front, 3 back)
  troops: Record<TroopClass, TroopGroup>;
  tech: Record<string, number>;
  activeResearch: { techId: string; endAt: number; totalSec: number } | null;
  edictCooldowns: Record<string, number>; // timestamp ms
  activeBuffs: Record<string, number>; // buffType -> expire timestamp ms
  completedQuests: string[];
  claimedChapterChests?: number[];
  dailyProgress?: DailyProgress;
  dailyActivityPoints?: number;
  dailyActivityChestsClaimed?: number[];
  growthQuestsClaimed?: string[];
  defenseWave: number;
  worldUnlockedZone?: number; // 1..5
  conquestStage: number; // highest cleared stage 0..15
  arenaRank: number;
  arenaPoints: number;
  arenaAttemptsLeft?: number;
  arenaCoins?: number;
  arenaOpponents?: ArenaOpponent[];
  drillCampSlots?: string[];
  stamina?: number;
  staminaUpdatedAt?: number;
  intelMissions?: IntelMission[];
  intelResetAt?: number;
  mealTier?: MealTier;
  sickVillagers?: number;
  bag: Record<string, number>;
  marches: ActiveMarch[];
  marchReports: MarchReport[];
  alliance: AllianceState;
  embassy?: EmbassyState;
  castleBattle: CastleBattleState;
  events: {
    tigerBossDamage: number;
    tigerAttemptsLeft: number;
    waeguWaveCleared: number;
    loginDayClaimed: number; // 1..7
    dailyQuestsClaimed: string[];
    eventScores?: Record<EventCenterId, number>;
    claimedMilestones?: Record<EventCenterId, number[]>;
    growthMissionsClaimed?: string[];
    bearDamageChestsClaimed?: number[];
    bearRallyHeroes?: string[];
    hallOfGovernors?: HallOfGovernorsState;
    heroRoulette?: HeroRouletteState;
    khitanVengeance?: KhitanVengeanceState;
    allianceMobilization?: AllianceMobilizationState;
  };
  pets?: PetsState;
  truegold?: TruegoldState;
  island?: IslandState;
  mysticTrial?: MysticTrialState;
  swordland?: SwordlandState;
  marchPresets?: MarchPresetSlot[];
  storehouseSupply?: StorehouseSupplyState;
  wallGarrison?: WallGarrisonState;
  tavern?: TavernState;
  hospitalHelpUsedAt?: number;
  mails?: MailEntry[];
  chatMessages?: ChatMessage[];
  chatUnread?: number;
  stats: {
    enemiesDefeated: number;
    wavesCleared: number;
    recruitsDone: number;
    upgradesDone: number;
    collectionsDone?: number;
  };
  peaceShieldUntil?: number;
  raidedTiles?: Record<string, number>;
  townAtmosphere?: TownAtmosphere;
  unlockedCastleSkins?: CastleSkinId[];
  activeCastleSkin?: CastleSkinId;
  soundEnabled: boolean;
  lastSavedAt: number;
}
