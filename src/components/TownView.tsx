import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Coins, Flame, Heart, HeartPulse, Info, Landmark, MessageCircle, Moon, ScrollText, Crown, Shield, Skull, Compass, Sparkles, Sun, Sunset, Swords, Trees, Users, X, Zap, ZoomIn, ZoomOut,
} from 'lucide-react';
import { BUILDINGS, BUILDING_LIST, CHAPTER_QUESTS, HEROES, STOREHOUSE_SUPPLY_MILESTONES, formatNum, formatSec, getActiveCastleSkin, getBuildingUpgradeCost, getBuiltCount, getIslandBonuses, getTruegoldBonuses } from '../data/gameData';
import { ASSETS, getHeroBattleSpriteKey } from '../assets';
import type { BuildingId, EventsModalTabId, GameState, MainTab, ResourceType, TownAtmosphere } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playCoinChime, playFanfare, playWoodClick } from '../utils/sound';

export type UnifiedCombatMode = 'standard' | 'boss' | 'tiger' | 'waegu';

interface TownViewProps {
  state: GameState;
  combatMode: UnifiedCombatMode;
  onChangeCombatMode: (mode: UnifiedCombatMode) => void;
  onSelectBuilding: (id: BuildingId) => void;
  onCollectBuilding: (id: BuildingId) => void;
  onClaimQuest: (questId: string) => void;
  onOpenQuests: () => void;
  onOpenEvents: (tab?: EventsModalTabId) => void;
  onOpenSupply: () => void;
  onOpenEdicts: () => void;
  onOpenChat: () => void;
  onOpenTraining: (tc: 'infantry' | 'archer' | 'cavalry') => void;
  onOpenAcademy: () => void;
  onOpenTavern: () => void;
  onOpenHospital: () => void;
  onOpenFacilities: () => void;
  onOpenGarrison: () => void;
  onOpenEmbassy: () => void;
  onOpenPets: () => void;
  onOpenTruegold: () => void;
  onOpenIsland: () => void;
  onUpgradeBuilding: (id: BuildingId) => void;
  onSpeedupBuilding: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance' | 'free') => void;
  onSwitchTab: (tab: MainTab) => void;
  onWaveVictory: (waveNum: number, kills: number, bonusRice?: number, bonusEun?: number) => void;
  onTigerFinish: (damage: number) => void;
  onWaeguVictory: (kills: number, bonusRice?: number, bonusEun?: number) => void;
  onChangeAtmosphere: (mode: TownAtmosphere) => void;
  onCheerVillager?: () => void;
  onSpeedupAllBuildings?: () => void;
  onHealAllTroops?: () => void;
}

interface HarvestEffect {
  id: number;
  x: number;
  y: number;
  amount: number;
  resource: Exclude<ResourceType, 'eunbyeong'>;
}

// Seamless 4-directional 1080 x 1520 logical world (Upper Wilderness Town 0..900px + Valley Choke 900px + Scenic Battle Valley 900..1520px)
const WORLD_W = 1080;
const TOWN_H = 900;
const BATTLE_H = 620;
const WORLD_H = TOWN_H + BATTLE_H; // 1520px
const KILLS_PER_WAVE = 10;

// Spacious district coordinates in px on the 1080 x 900 upper wilderness clearing
const TOWN_POSITIONS: Record<BuildingId, { x: number; y: number; scale: number }> = {
  houses:     { x: 540, y: 175, scale: 1.04 },
  hyeminguk:  { x: 295, y: 215, scale: 1.02 },
  gaekgwan:   { x: 785, y: 215, scale: 1.05 },
  gwana:      { x: 540, y: 385, scale: 1.46 },
  farm:       { x: 185, y: 405, scale: 1.10 },
  gukjagam:   { x: 875, y: 400, scale: 1.12 },
  barracks:   { x: 392, y: 565, scale: 1.14 },
  archery:    { x: 755, y: 565, scale: 1.14 },
  sawmill:    { x: 150, y: 675, scale: 1.02 },
  stables:    { x: 408, y: 745, scale: 1.06 },
  mine:       { x: 685, y: 745, scale: 1.06 },
  quarry:     { x: 925, y: 675, scale: 1.02 },
  watchtower: { x: 815, y: 790, scale: 1.22 },
  wall:       { x: 540, y: 895, scale: 1.45 },
};

const RECOMMENDED_BUILD_ORDER: BuildingId[] = [
  'wall', 'sawmill', 'farm', 'barracks', 'houses', 'watchtower', 'archery', 'quarry', 'mine', 'gaekgwan', 'hyeminguk', 'gukjagam', 'stables',
];

const RESOURCE_LABEL_MAP: Record<Exclude<ResourceType, 'eunbyeong'>, string> = {
  rice: '미곡',
  wood: '목재',
  stone: '석재',
  iron: '철광',
};

const VILLAGER_QUOTES = [
  '황무지를 개척하세!',
  '목책부터 세워야 하오!',
  '적군이 몰려오고 있소!',
  '고려 만세!',
  '미곡을 거두러 가세!',
  '철광을 나르오!',
];

const HERO_QUOTES = [
  '계곡을 사수하라!',
  '적군이 쉼없이 온다!',
  '고려의 기상을 보라!',
  '전군 돌격하라!',
  '한 놈도 들여보내지 마라!',
];

type VillagerCarry = 'grain' | 'wood' | 'stone' | 'iron' | 'herb' | 'none';
interface VillagerRoute {
  id: number;
  speed: number;
  phase: number;
  carry: VillagerCarry;
  points: [number, number][];
}
const VILLAGER_ROUTES: VillagerRoute[] = [
  // 1. 취사장·방앗간(farm) <-> 관아(gwana): 미곡 다발 운반
  { id: 1, speed: 0.056, phase: 0.0, carry: 'grain', points: [[195, 425], [365, 410], [535, 395], [360, 445]] },
  // 2. 제재소(sawmill) <-> 관아(gwana): 통나무 묶음 운반
  { id: 2, speed: 0.049, phase: 0.18, carry: 'wood', points: [[175, 655], [355, 595], [520, 435], [335, 535]] },
  // 3. 채석장(quarry) <-> 관아(gwana): 화강암 석재 운반
  { id: 3, speed: 0.051, phase: 0.42, carry: 'stone', points: [[900, 655], [735, 580], [565, 435], [755, 515]] },
  // 4. 철광산(mine) <-> 병영/관아: 철광석 바구니 운반
  { id: 4, speed: 0.053, phase: 0.66, carry: 'iron', points: [[680, 725], [540, 610], [415, 565], [560, 655]] },
  // 5. 혜민국(hyeminguk) <-> 민가(houses) <-> 관아(gwana): 약초 꾸러미 운반
  { id: 5, speed: 0.046, phase: 0.31, carry: 'herb', points: [[305, 240], [535, 195], [540, 365], [395, 315]] },
  // 6. 객관(gaekgwan) <-> 국자감 <-> 관아: 개경 순찰 백성
  { id: 6, speed: 0.048, phase: 0.55, carry: 'grain', points: [[775, 235], [845, 395], [565, 400], [670, 300]] },
  // 7. 민가 <-> 관아 <-> 방벽 보급로: 보급 백성
  { id: 7, speed: 0.044, phase: 0.84, carry: 'wood', points: [[540, 205], [440, 385], [540, 755], [640, 425]] },
];

const VillagerBundleSvg: React.FC<{ carry: VillagerCarry }> = ({ carry }) => {
  if (carry === 'none') return null;
  if (carry === 'grain') {
    return (
      <svg width="16" height="14" viewBox="0 0 16 14" fill="none">
        <path d="M2 10C4 5 11 4 14 7C12 11 5 12 2 10Z" fill="#f3c542" stroke="#4a2608" strokeWidth="1.5" />
        <path d="M6 5.5L8 11" stroke="#b83824" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M9 5.5L10.5 10.5" stroke="#b83824" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (carry === 'wood') {
    return (
      <svg width="16" height="14" viewBox="0 0 16 14" fill="none">
        <rect x="2" y="5" width="12" height="4" rx="2" fill="#9c5a24" stroke="#3a1c06" strokeWidth="1.4" />
        <rect x="3" y="2.5" width="10" height="3.5" rx="1.7" fill="#ba7334" stroke="#3a1c06" strokeWidth="1.3" />
        <circle cx="13" cy="7" r="1.4" fill="#e8c38e" />
      </svg>
    );
  }
  if (carry === 'stone') {
    return (
      <svg width="15" height="13" viewBox="0 0 15 13" fill="none">
        <path d="M2.5 9.5L4.5 3.5L10.5 3L13 8.5L9.5 11H4L2.5 9.5Z" fill="#aeb6bd" stroke="#363c42" strokeWidth="1.5" />
        <path d="M5 5L9.5 4.8L11 7.8" stroke="#e2e8ed" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (carry === 'iron') {
    return (
      <svg width="15" height="13" viewBox="0 0 15 13" fill="none">
        <path d="M2 7H13L11.5 11.5H3.5L2 7Z" fill="#7c4a1d" stroke="#331a06" strokeWidth="1.4" />
        <circle cx="6" cy="5.5" r="2.2" fill="#5e7285" stroke="#222d38" strokeWidth="1.2" />
        <circle cx="9.5" cy="5.8" r="2" fill="#8299ad" stroke="#222d38" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg width="15" height="13" viewBox="0 0 15 13" fill="none">
      <circle cx="7.5" cy="8" r="4" fill="#e6cfa0" stroke="#4a2b10" strokeWidth="1.4" />
      <path d="M5.5 4.5C6.5 2 8.5 2 9.5 4.5" stroke="#2e8b46" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

function sampleRoute(points: [number, number][], t: number): { x: number; y: number; facingLeft: boolean } {
  const n = points.length;
  const wrapped = ((t % 1) + 1) % 1;
  const segFloat = wrapped * n;
  const idx = Math.floor(segFloat) % n;
  const next = (idx + 1) % n;
  const f = segFloat - Math.floor(segFloat);
  const dx = points[next][0] - points[idx][0];
  return {
    x: points[idx][0] + dx * f,
    y: points[idx][1] + (points[next][1] - points[idx][1]) * f,
    facingLeft: dx < -0.5,
  };
}

interface LiveHero {
  id: string; name: string; rarity: string; assetKey: string; battleSpriteKey: string;
  skillName: string; skillEffect: string;
  speech?: string; speechTimer?: number;
  isLeader: boolean; isRanged: boolean;
  x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; atk: number; range: number; speed: number;
  atkCd: number; rage: number; swingAnim: number;
  facingLeft: boolean; walkPhase: number; isMoving: boolean;
  lungeDirX: number; lungeDirY: number;
}
interface LiveGuard {
  id: number; kind: 'infantry' | 'archer'; x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; atk: number; atkCd: number; swingAnim: number;
}
type EnemyKind = 'infantry' | 'archer' | 'waegu' | 'red_turban' | 'boss' | 'tiger';
interface LiveEnemy {
  id: number; kind: EnemyKind; name: string; assetKey: string;
  x: number; y: number; hp: number; maxHp: number; atk: number; speed: number; radius: number;
  isRanged?: boolean; range?: number;
  atkCd: number; attackAnim: number; hitFlash: number; walkPhase: number; facingLeft: boolean;
  aoeCd?: number;
}
interface LiveProjectile {
  id: number;
  kind: 'arrow' | 'fire_arrow' | 'enemy_arrow';
  x: number; y: number; vx: number; vy: number;
  dmg: number; color: string; life: number;
  fromEnemy?: boolean;
  trail: { x: number; y: number }[];
}
interface LiveLoot {
  id: number;
  x: number; y: number;
  vx: number; vy: number;
  groundY: number;
  kind: 'rice' | 'wood' | 'eun';
  amount: number;
  age: number;
  flyingToHud?: boolean;
}
interface LiveFloatText {
  id: number; x: number; y: number; text: string; color: string; size: number; age: number; isCrit?: boolean;
}
interface LiveVfx {
  id: number;
  kind: 'slash_crescent' | 'shockwave' | 'ring' | 'explosion' | 'smoke' | 'heal' | 'boss_telegraph' | 'spark' | 'move_ripple';
  x: number; y: number;
  vx?: number; vy?: number;
  angle?: number;
  radius: number; color: string; age: number; maxAge: number;
  dmgApplied?: boolean; dmg?: number;
}

export const TownView: React.FC<TownViewProps> = ({
  state, combatMode, onChangeCombatMode, onSelectBuilding, onCollectBuilding,
  onClaimQuest, onOpenQuests, onOpenEvents, onOpenSupply, onOpenEdicts, onOpenChat, onOpenTraining, onOpenAcademy, onOpenTavern, onOpenHospital, onOpenFacilities, onOpenGarrison, onOpenEmbassy, onOpenPets, onOpenTruegold, onOpenIsland, onUpgradeBuilding, onSpeedupBuilding, onSwitchTab,
  onWaveVictory, onTigerFinish, onWaeguVictory,
  onChangeAtmosphere,
  onCheerVillager,
  onSpeedupAllBuildings,
  onHealAllTroops,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // Start camera showing BOTH upper open wilderness town clearing + valley choke + live non-stop battle!
  const [cam, setCam] = useState({ x: WORLD_W * 0.5, y: 905, zoom: 0.62 });
  const [smoothCam, setSmoothCam] = useState(false);
  const [highlightBuildingId, setHighlightBuildingId] = useState<BuildingId | null>(null);
  const [killStreak, setKillStreak] = useState(0);
  const lastStreakRef = useRef(0);
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const [buildBursts, setBuildBursts] = useState<
    { id: number; x: number; y: number; name: string; level: number; isNew: boolean; powerGain: number }[]
  >([]);
  const [questClaimBurst, setQuestClaimBurst] = useState<string | null>(null);
  const [villagerPops, setVillagerPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const villagerCooldownRef = useRef<Record<number, number>>({});
  const handleTapVillager = useCallback((vid: number, x: number, y: number) => {
    const now = Date.now();
    if ((villagerCooldownRef.current[vid] || 0) > now) return;
    villagerCooldownRef.current[vid] = now + 4000;
    sound.tap();
    onCheerVillager?.();
    const popId = now + Math.random();
    setVillagerPops((prev) => [...prev, { id: popId, x, y }]);
    window.setTimeout(() => {
      setVillagerPops((prev) => prev.filter((item) => item.id !== popId));
    }, 1400);
  }, [onCheerVillager]);
  const prevLevelsRef = useRef<Record<string, number>>(
    Object.fromEntries(BUILDING_LIST.map((b) => [b.id, state.buildings[b.id]?.level ?? 0]))
  );

  useEffect(() => {
    const completed: { id: number; x: number; y: number; name: string; level: number; isNew: boolean; powerGain: number }[] = [];
    for (const b of BUILDING_LIST) {
      const prevLv = prevLevelsRef.current[b.id] ?? 0;
      const curLv = state.buildings[b.id]?.level ?? 0;
      if (curLv > prevLv) {
        if (b.id === 'gwana') {
          const newlyUnlocked = BUILDING_LIST.filter(
            (item) => item.id !== 'gwana' && item.unlockTownLevel === curLv && (state.buildings[item.id]?.level ?? 0) === 0
          );
          const promoId = Date.now();
          setGwanaPromoBanner({
            id: promoId,
            level: curLv,
            unlockedIds: newlyUnlocked.map((u) => u.id),
            unlockedNames: newlyUnlocked.map((u) => u.name),
          });
          window.setTimeout(() => {
            setGwanaPromoBanner((cur) => (cur && cur.id === promoId ? null : cur));
          }, 9500);
        }
        const pos = TOWN_POSITIONS[b.id];
        completed.push({
          id: Date.now() + Math.random(),
          x: pos.x,
          y: pos.y,
          name: b.name,
          level: curLv,
          isNew: prevLv === 0,
          powerGain: Math.round(120 + curLv * 95),
        });
      }
      prevLevelsRef.current[b.id] = curLv;
    }
    if (completed.length > 0) {
      sound.victory();
      setBuildBursts((prev) => [...prev, ...completed]);
      setTimeout(() => {
        const ids = new Set(completed.map((nb) => nb.id));
        setBuildBursts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 2350);
    }
  }, [state.buildings]);

  const [autoSkill, setAutoSkill] = useState(true);
  const [speed2x, setSpeed2x] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [waveVictory, setWaveVictory] = useState<{ id: number; wave: number; rice: number; eun: number } | null>(null);
  const [bossBanner, setBossBanner] = useState<{ id: number; title: string; subtitle: string } | null>(null);
  const [bossEdgeAlertId, setBossEdgeAlertId] = useState<number>(0);
  const lastBossEdgeRef = useRef<number>(0);
  const triggerBossEdgeAlert = useCallback((force = false) => {
    const now = performance.now();
    if (!force && now - lastBossEdgeRef.current < 2200) return;
    lastBossEdgeRef.current = now;
    setBossEdgeAlertId((id) => id + 1);
  }, []);
  const [gwanaPromoBanner, setGwanaPromoBanner] = useState<{
    id: number;
    level: number;
    unlockedIds: BuildingId[];
    unlockedNames: string[];
  } | null>(null);
  const triggerBossBanner = useCallback((title: string, subtitle: string) => {
    const id = Date.now();
    setBossBanner({ id, title, subtitle });
    triggerBossEdgeAlert(true);
    window.setTimeout(() => {
      setBossBanner((cur) => (cur && cur.id === id ? null : cur));
    }, 2850);
  }, []);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [questCollapsed, setQuestCollapsed] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [rapidFireUi, setRapidFireUi] = useState<{ active: number; cd: number }>({ active: 0, cd: 0 });
  const [floatingJoy, setFloatingJoy] = useState<{ active: boolean; originX: number; originY: number; dx: number; dy: number }>({
    active: false, originX: 0, originY: 0, dx: 0, dy: 0,
  });
  const [ringBuildingId, setRingBuildingId] = useState<BuildingId | null>(null);
  const [tapRipples, setTapRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [flyParticles, setFlyParticles] = useState<{ id: number; x: number; y: number; dx: number; dy: number; assetKey: string }[]>([]);
  const [hudSnap, setHudSnap] = useState({
    wave: state.defenseWave, activeEnemies: 5, waveKills: 0, gateHp: 100, gateMaxHp: 100,
    bossHp: 0, bossMaxHp: 0, bossName: '', kills: 0,
    heroRages: [] as { id: string; name: string; assetKey: string; rarity: string; skillName: string; rage: number }[],
  });

  const effectIdRef = useRef(1);
  const highlightTimerRef = useRef<number | null>(null);
  const smoothTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgsRef = useRef<Record<string, HTMLImageElement>>({});
  const stateRef = useRef(state); stateRef.current = state;
  const autoSkillRef = useRef(autoSkill); autoSkillRef.current = autoSkill;
  const speed2xRef = useRef(speed2x); speed2xRef.current = speed2x;
  const modeRef = useRef(combatMode); modeRef.current = combatMode;
  const callbacksRef = useRef({ onWaveVictory, onTigerFinish, onWaeguVictory, onChangeCombatMode });
  callbacksRef.current = { onWaveVictory, onTigerFinish, onWaeguVictory, onChangeCombatMode };

  const camRef = useRef(cam);
  camRef.current = cam;
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panDragRef = useRef<{
    sx: number; sy: number; cx: number; cy: number;
    lastX: number; lastY: number; lastT: number;
    vx: number; vy: number; moved: boolean; startedOnBuilding: boolean;
  } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number; worldX: number; worldY: number } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const swipeHarvestRef = useRef<{ active: boolean; pointerId: number | null; combo: number; visited: Set<BuildingId> }>({
    active: false, pointerId: null, combo: 0, visited: new Set(),
  });

  // Floating + bottom-left Commander thumbstick ref
  const joyRef = useRef<{ active: boolean; pointerId: number | null; cx: number; cy: number; dx: number; dy: number; isFloating: boolean }>({
    active: false, pointerId: null, cx: 0, cy: 0, dx: 0, dy: 0, isFloating: false,
  });

  const stopInertia = () => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };

  useEffect(() => () => stopInertia(), []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setRingBuildingId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const clampCam = (x: number, y: number, zoom: number) => {
    const vw = viewportRef.current?.clientWidth || 390;
    const vh = viewportRef.current?.clientHeight || 620;
    const z = Math.max(0.48, Math.min(1.45, zoom));
    const halfW = vw / (2 * z);
    const halfH = vh / (2 * z);
    const minX = Math.min(WORLD_W / 2, halfW);
    const maxX = Math.max(WORLD_W / 2, WORLD_W - halfW);
    const minY = Math.min(WORLD_H / 2, halfH);
    const maxY = Math.max(WORLD_H / 2, WORLD_H - halfH);
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
      zoom: z,
    };
  };

  const jumpCamera = (tx: number, ty: number, tz?: number, highlightId?: BuildingId) => {
    stopInertia();
    sound.tap();
    setSmoothCam(true);
    setCam((prev) => clampCam(tx, ty, tz ?? prev.zoom));
    if (smoothTimerRef.current) window.clearTimeout(smoothTimerRef.current);
    smoothTimerRef.current = window.setTimeout(() => setSmoothCam(false), 460);

    if (highlightId) {
      setHighlightBuildingId(highlightId);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = window.setTimeout(() => setHighlightBuildingId(null), 4600);
    }
  };

  const handleStartNextWaveNow = () => {
    const sim = simRef.current;
    sound.drum();
    setWaveVictory(null);
    if (sim && sim.mode === 'standard') {
      sim.spawnTimer = 0.05;
      const W = WORLD_W;
      const H = WORLD_H;
      for (let b = 0; b < 3; b++) {
        const laneX = W * (0.38 + b * 0.12);
        const kind = pickStandardEnemyKind(sim.waveNum);
        sim.enemies.push(makeEnemy(kind, sim.waveNum, laneX, H - 14 - b * 18));
      }
      setBannerText(`제 ${sim.waveNum} 침공 즉시 개시! 전군 요격!`);
    }
  };

  const spawnTapRipple = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = effectIdRef.current++;
    setTapRipples((prev) => [...prev.slice(-5), { id, x: clientX - rect.left, y: clientY - rect.top }]);
    window.setTimeout(() => {
      setTapRipples((prev) => prev.filter((r) => r.id !== id));
    }, 400);
  };

  const startInertia = (vxWorldPerFrame: number, vyWorldPerFrame: number) => {
    stopInertia();
    let vx = vxWorldPerFrame;
    let vy = vyWorldPerFrame;
    let lastT = performance.now();
    const step = (now: number) => {
      const dtFrames = Math.min(2.5, Math.max(0.25, (now - lastT) / 16.67));
      lastT = now;
      const decay = Math.pow(0.92, dtFrames);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < 0.2) {
        inertiaRafRef.current = null;
        return;
      }
      setCam((prev) => clampCam(prev.x + vx * dtFrames, prev.y + vy * dtFrames, prev.zoom));
      inertiaRafRef.current = requestAnimationFrame(step);
    };
    inertiaRafRef.current = requestAnimationFrame(step);
  };

  const simRef = useRef({
    waveNum: state.defenseWave, mode: combatMode as UnifiedCombatMode,
    gateHp: 1100, gateMaxHp: 1100, specialQueue: [] as EnemyKind[],
    spawnTimer: 0.45, watchtowerCd: 0.5, wallCannonCd: 1.1, rapidFireTimer: 0, rapidFireCd: 0, emergencyHealCd: 0,
    kills: 0, waveKills: 0, streak: 0, streakTimer: 0, moveTarget: null as { x: number; y: number } | null, tigerDamage: 0, lootRice: 0, lootEun: 0, shake: 0, nextId: 1,
    heroes: [] as LiveHero[], guards: [] as LiveGuard[], enemies: [] as LiveEnemy[],
    projectiles: [] as LiveProjectile[], loots: [] as LiveLoot[], floats: [] as LiveFloatText[], vfx: [] as LiveVfx[],
  });

  useEffect(() => {
    const keys = [
      'enemy_khitan_infantry', 'enemy_khitan_archer', 'enemy_wokou_raider',
      'enemy_red_turban', 'enemy_khitan_boss', 'unit_boss_tiger',
      'unit_infantry', 'unit_archer', 'icon_rice', 'icon_wood', 'icon_eunbyeong',
      ...Object.keys(ASSETS).filter((k) => k.startsWith('hero_') || k.startsWith('battle_hero_')),
    ];
    keys.forEach((key) => {
      if (imgsRef.current[key]) return;
      const entry = ASSETS[key];
      if (!entry) return;
      const img = new Image();
      img.src = entry.webp;
      img.onerror = () => { img.src = entry.png; };
      imgsRef.current[key] = img;
    });
  }, []);

  const makeEnemy = (kind: EnemyKind, waveNum: number, x: number, y: number): LiveEnemy => {
    const wScale = 1 + (waveNum - 1) * 0.16;
    const isBoss = kind === 'boss' || kind === 'tiger';
    const cfg: Record<EnemyKind, { name: string; assetKey: string; hp: number; atk: number; spd: number; rad: number; isRanged?: boolean; range?: number }> = {
      infantry:   { name: '거란 보병',     assetKey: 'enemy_khitan_infantry', hp: 225, atk: 12, spd: 54, rad: 28 },
      archer:     { name: '거란 궁수',     assetKey: 'enemy_khitan_archer',   hp: 175, atk: 14, spd: 50, rad: 27, isRanged: true, range: 165 },
      waegu:      { name: '왜구 약탈자',   assetKey: 'enemy_wokou_raider',    hp: 245, atk: 16, spd: 64, rad: 28 },
      red_turban: { name: '홍건적 돌격병', assetKey: 'enemy_red_turban',      hp: 310, atk: 19, spd: 58, rad: 30 },
      boss:       { name: '거란 대장군',   assetKey: 'enemy_khitan_boss',     hp: 940, atk: 34, spd: 38, rad: 42 },
      tiger:      { name: '백두산 대호',   assetKey: 'unit_boss_tiger',       hp: 1260, atk: 38, spd: 44, rad: 42 },
    };
    const c = cfg[kind];
    return {
      id: simRef.current.nextId++,
      kind,
      name: c.name,
      assetKey: c.assetKey,
      x,
      y,
      hp: Math.round(c.hp * wScale),
      maxHp: Math.round(c.hp * wScale),
      atk: Math.round(c.atk * wScale),
      speed: c.spd,
      radius: c.rad,
      isRanged: c.isRanged,
      range: c.range,
      atkCd: 0.45,
      attackAnim: 0,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      facingLeft: x > WORLD_W * 0.5,
      aoeCd: isBoss ? 3.8 : undefined,
    };
  };

  const pickStandardEnemyKind = (waveNum: number): EnemyKind => {
    const r = Math.random();
    if (waveNum >= 3 && r < 0.22) return 'red_turban';
    if (r < 0.44) return 'archer';
    if (r < 0.68) return 'waegu';
    return 'infantry';
  };

  const computeDefenseMaxHp = (st: GameState) => {
    const gwanaLv = st.buildings.gwana?.level ?? 1;
    const wallLv = st.buildings.wall?.level ?? 0;
    const wtLv = st.buildings.watchtower?.level ?? 0;
    return 900 + gwanaLv * 180 + wallLv * 450 + wtLv * 200;
  };

  const initWave = (mode: UnifiedCombatMode, waveNum: number) => {
    const sim = simRef.current;
    const st = stateRef.current;
    const W = WORLD_W;
    const H = BATTLE_H;
    sim.mode = mode;
    sim.waveNum = waveNum;
    const wtLv = st.buildings.watchtower?.level ?? 0;
    sim.gateMaxHp = computeDefenseMaxHp(st);
    sim.gateHp = sim.gateMaxHp;
    sim.enemies = []; sim.projectiles = []; sim.loots = []; sim.vfx = [];
    sim.kills = 0; sim.waveKills = 0; sim.streak = 0; sim.streakTimer = 0; sim.moveTarget = null; sim.tigerDamage = 0; sim.lootRice = 0; sim.lootEun = 0;
    sim.spawnTimer = 0.65;

    const squadIds = (st.squad.length > 0 ? st.squad : ['gang_gamchan', 'yang_gyu', 'cheok_jungyeong'])
      .filter((id) => st.heroes[id]?.unlocked).slice(0, 4);
    const spreadX = [0.50, 0.41, 0.59, 0.48];
    const spreadY = [0.29, 0.22, 0.22, 0.15];

    sim.heroes = squadIds.map((id, idx) => {
      const def = HEROES[id];
      const hs = st.heroes[id];
      const mult = 1 + (hs.level - 1) * 0.1 + (hs.stars - 1) * 0.22;
      const isRanged = def.troopClass === 'archer';
      return {
        id, name: def.name, rarity: def.rarity, assetKey: def.assetKey,
        battleSpriteKey: getHeroBattleSpriteKey(id),
        skillName: def.conquestSkill.name, skillEffect: def.conquestSkill.effect,
        speech: idx === 0 ? '계곡을 사수하라!' : undefined, speechTimer: idx === 0 ? 3.2 : 0,
        isLeader: idx === 0, isRanged, x: W * spreadX[idx], y: H * spreadY[idx],
        homeX: W * spreadX[idx], homeY: H * spreadY[idx],
        hp: Math.round(def.baseHp * mult * 0.55), maxHp: Math.round(def.baseHp * mult * 0.55),
        atk: Math.round(def.baseAtk * mult * 0.42), range: isRanged ? 195 : 58,
        speed: idx === 0 ? 162 : 120, atkCd: 0.2 * idx, rage: idx === 0 ? 75 : 42 + idx * 14, swingAnim: 0,
        facingLeft: false, walkPhase: idx * 1.3, isMoving: false, lungeDirX: 0, lungeDirY: 1,
      };
    });

    sim.guards = [
      { id: 1, kind: 'infantry', x: W * 0.44, y: 112, homeX: W * 0.44, homeY: 118, hp: 380, maxHp: 380, atk: 26 + wtLv * 4, atkCd: 0.3, swingAnim: 0 },
      { id: 2, kind: 'infantry', x: W * 0.56, y: 112, homeX: W * 0.56, homeY: 118, hp: 380, maxHp: 380, atk: 26 + wtLv * 4, atkCd: 0.5, swingAnim: 0 },
      { id: 3, kind: 'archer', x: W * 0.37, y: 74, homeX: W * 0.37, homeY: 74, hp: 280, maxHp: 280, atk: 22 + wtLv * 4, atkCd: 0.4, swingAnim: 0 },
      { id: 4, kind: 'archer', x: W * 0.63, y: 74, homeX: W * 0.63, homeY: 74, hp: 280, maxHp: 280, atk: 22 + wtLv * 4, atkCd: 0.6, swingAnim: 0 },
    ];

    if (mode === 'tiger') {
      sim.specialQueue = ['infantry', 'tiger', 'archer', 'red_turban', 'infantry'];
      setBannerText('백두산 대호 습격! 계곡 긴급 토벌');
      triggerBossBanner('백두산 대호 출현!', '전군 총력 토벌 · 최대 피해 경신');
    } else if (mode === 'waegu') {
      sim.specialQueue = ['waegu', 'waegu', 'waegu', 'archer', 'waegu', 'boss'];
      setBannerText('왜구의 보복! 약탈 선단 격퇴전');
      triggerBossBanner('왜구 선봉장 출현!', '개경 남부 계곡 방어선 사수');
    } else if (mode === 'boss') {
      sim.specialQueue = ['infantry', 'archer', 'red_turban', 'boss', 'archer'];
      setBannerText('거란 대장군 출진! 영지 수성 총력전');
      triggerBossBanner('거란 선봉장 출현!', '강적 보스 돌파 저지전');
    } else {
      sim.specialQueue = [];
    }

    // Pre-spawn diverse Kingdom Rush enemies staggered up the valley road so combat is NON-STOP from frame 1!
    const starterMix: EnemyKind[] = ['infantry', 'archer', 'waegu', 'red_turban', 'infantry', 'archer', 'waegu'];
    for (let v = 0; v < 7; v++) {
      const k: EnemyKind =
        mode === 'tiger' && v === 2
          ? 'tiger'
          : mode === 'waegu'
          ? 'waegu'
          : starterMix[v % starterMix.length];
      const laneX = W * (0.39 + (v % 3) * 0.11 + (Math.random() - 0.5) * 0.04);
      const startY = 152 + v * 32;
      sim.enemies.push(makeEnemy(k, waveNum, laneX, startY));
    }
  };

  // Update defense max HP live when wall/watchtower/gwana is upgraded!
  useEffect(() => {
    const sim = simRef.current;
    const nextMax = computeDefenseMaxHp(state);
    if (nextMax !== sim.gateMaxHp) {
      const diff = nextMax - sim.gateMaxHp;
      sim.gateMaxHp = nextMax;
      if (diff > 0) sim.gateHp = Math.min(nextMax, sim.gateHp + diff);
    }
  }, [state.buildings.wall?.level, state.buildings.watchtower?.level, state.buildings.gwana?.level]);

  const spawnSparks = (x: number, y: number, color: string, count: number) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 75 + Math.random() * 130;
      sim.vfx.push({
        id: sim.nextId++,
        kind: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        radius: 3.5 + Math.random() * 3,
        color,
        age: 0,
        maxAge: 0.42 + Math.random() * 0.18,
      });
    }
  };

  const castHeroSkill = (heroId: string) => {
    const sim = simRef.current;
    const hero = sim.heroes.find((h) => h.id === heroId);
    if (!hero || hero.rage < 100) return;
    hero.rage = 0;
    hero.speech = hero.skillName + '!';
    hero.speechTimer = 2.6;
    hero.swingAnim = 0.45;
    sim.shake = 10;
    sound.skill();

    const target = sim.enemies[0];
    const tx = target ? target.x : WORLD_W * 0.5;
    const ty = target ? target.y : BATTLE_H * 0.46;
    const skillDmg = Math.round(hero.atk * 3.6);

    if (hero.skillEffect === 'heal_buff') {
      sim.heroes.forEach((h) => { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.35)); });
      sim.gateHp = Math.min(sim.gateMaxHp, sim.gateHp + Math.round(sim.gateMaxHp * 0.18));
      sim.vfx.push({ id: sim.nextId++, kind: 'heal', x: hero.x, y: hero.y, radius: 130, color: '#4cd15e', age: 0, maxAge: 0.7 });
      spawnSparks(hero.x, hero.y, '#7bf28a', 12);
      sim.floats.push({ id: sim.nextId++, x: hero.x, y: hero.y - 34, text: hero.skillName + '! 치유', color: '#7bf28a', size: 19, age: 0, isCrit: true });
    } else if (hero.skillEffect === 'cannon_barrage') {
      for (let i = 0; i < 3; i++) {
        const ex = Math.max(260, Math.min(WORLD_W - 260, tx + (i - 1) * 72));
        const ey = Math.max(60, Math.min(BATTLE_H - 40, ty + (i === 1 ? -24 : 20)));
        sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: ex, y: ey, radius: 80, color: '#ff7b29', age: 0, maxAge: 0.55 });
        sim.vfx.push({ id: sim.nextId++, kind: 'shockwave', x: ex, y: ey, radius: 98, color: '#ffe066', age: 0, maxAge: 0.5 });
        spawnSparks(ex, ey, '#ffcf48', 10);
        sim.enemies.forEach((e) => {
          if (Math.hypot(e.x - ex, e.y - ey) <= 100) {
            e.hp -= skillDmg; e.hitFlash = 0.25; e.y = Math.min(BATTLE_H - 20, e.y + 14);
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 26, text: '화포! -' + skillDmg, color: '#ffcf48', size: 19, age: 0, isCrit: true });
          }
        });
      }
    } else if (hero.isRanged) {
      // Fire-arrow volley fan from Yang Gyu / archers!
      for (let i = -2; i <= 2; i++) {
        const ang = Math.atan2(ty - hero.y, tx - hero.x) + i * 0.16;
        sim.projectiles.push({
          id: sim.nextId++,
          kind: 'fire_arrow',
          x: hero.x,
          y: hero.y - 8,
          vx: Math.cos(ang) * 460,
          vy: Math.sin(ang) * 460,
          dmg: Math.round(skillDmg * 0.72),
          color: '#ff9029',
          life: 1.4,
          trail: [{ x: hero.x, y: hero.y - 8 }],
        });
      }
      sim.vfx.push({ id: sim.nextId++, kind: 'shockwave', x: hero.x, y: hero.y, radius: 95, color: '#ff9d2e', age: 0, maxAge: 0.45 });
      spawnSparks(hero.x, hero.y, '#ffe066', 10);
      sim.floats.push({ id: sim.nextId++, x: hero.x, y: hero.y - 34, text: hero.skillName + '!', color: '#ffb84d', size: 19, age: 0, isCrit: true });
    } else {
      // Golden Shockwave + Heavy Crescent Slash (Gang Gamchan / Cheok Jungyeong / Bak Seo)
      sim.vfx.push({ id: sim.nextId++, kind: 'shockwave', x: tx, y: ty, radius: 138, color: '#ffd95e', age: 0, maxAge: 0.56 });
      sim.vfx.push({ id: sim.nextId++, kind: 'slash_crescent', x: tx, y: ty, radius: 74, angle: Math.atan2(ty - hero.y, tx - hero.x), color: '#fff3a8', age: 0, maxAge: 0.36 });
      spawnSparks(tx, ty, '#ffd95e', 14);
      sim.enemies.forEach((e) => {
        if (Math.hypot(e.x - tx, e.y - ty) <= 145) {
          e.hp -= skillDmg; e.hitFlash = 0.25; e.y = Math.min(BATTLE_H - 20, e.y + 12);
          sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 26, text: '치명! -' + skillDmg, color: '#ffe066', size: 20, age: 0, isCrit: true });
        }
      });
    }
  };

  useEffect(() => {
    initWave(combatMode, stateRef.current.defenseWave);
    if (combatMode !== 'standard') setCam((p) => clampCam(WORLD_W * 0.5, 1080, Math.max(p.zoom, 0.72)));
  }, [combatMode]);

  useEffect(() => {
    if (!bannerText) return;
    const t = window.setTimeout(() => setBannerText(null), 2600);
    return () => window.clearTimeout(t);
  }, [bannerText]);

  useEffect(() => {
    if (!waveVictory) return;
    const t = window.setTimeout(() => setWaveVictory(null), 7000);
    return () => window.clearTimeout(t);
  }, [waveVictory]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(performance.now() / 1000), 65);
    return () => window.clearInterval(id);
  }, []);

  const triggerGovernorRapidFire = useCallback(() => {
    const sim = simRef.current;
    if (sim.rapidFireCd > 0) return false;
    sim.rapidFireTimer = 5.0;
    sim.rapidFireCd = 12.0;
    sim.shake = Math.max(sim.shake, 7.5);
    sound.skill();
    const leader = sim.heroes.find((h) => h.isLeader) || sim.heroes[0];
    if (leader) {
      leader.speech = '성주 속사 연발!';
      leader.speechTimer = 2.4;
      sim.vfx.push({ id: sim.nextId++, kind: 'ring', x: leader.x, y: leader.y, radius: 130, color: '#ffe066', age: 0, maxAge: 0.65 });
      sim.floats.push({ id: sim.nextId++, x: leader.x, y: leader.y - 42, text: '성주 속사 연발! (3연사 · 공속 2배)', color: '#ffe478', size: 17, age: 0, isCrit: true });
    }
    setRapidFireUi({ active: 5, cd: 12 });
    setBannerText('성주 속사 연발 발동! 5초간 화살 3연사 + 공속 2배');
    return true;
  }, []);
  // 60fps Relentless Non-Stop Combat Loop on Transparent Valley Canvas
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;
    if (simRef.current.heroes.length === 0) initWave(modeRef.current, stateRef.current.defenseWave);

    const tick = (nowTs: number) => {
      const rawDt = Math.min(0.05, (nowTs - lastTs) / 1000);
      lastTs = nowTs;
      const dt = rawDt * (speed2xRef.current ? 1.8 : 1.0);
      const W = WORLD_W, H = BATTLE_H;
      const sim = simRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) { rafId = requestAnimationFrame(tick); return; }

      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - rawDt * 28);

      const wtLv = stateRef.current.buildings.watchtower?.level ?? 0;
      const wallLv = stateRef.current.buildings.wall?.level ?? 0;
      if (sim.rapidFireTimer > 0) sim.rapidFireTimer = Math.max(0, sim.rapidFireTimer - dt);
      if (sim.rapidFireCd > 0) sim.rapidFireCd = Math.max(0, sim.rapidFireCd - dt);
      if (sim.emergencyHealCd > 0) sim.emergencyHealCd = Math.max(0, sim.emergencyHealCd - dt);

      // RELENTLESS NON-STOP ENEMY SPAWNER (Zero dead air!)
      sim.spawnTimer -= dt;
      if (sim.mode === 'standard') {
        if (sim.spawnTimer <= 0 && sim.enemies.length < 14) {
          const burst = sim.enemies.length < 6 ? 2 : 1;
          for (let b = 0; b < burst; b++) {
            const kind = pickStandardEnemyKind(sim.waveNum);
            const laneX = W * (0.36 + Math.random() * 0.28);
            sim.enemies.push(makeEnemy(kind, sim.waveNum, laneX, H - 120 - b * 22));
          }
          sim.spawnTimer = sim.enemies.length < 6 ? 0.52 : 0.88 + Math.random() * 0.42;
        }
      } else {
        if (sim.specialQueue.length > 0 && sim.spawnTimer <= 0) {
          const kind = sim.specialQueue.shift()!;
          const laneX = W * (0.38 + Math.random() * 0.24);
          sim.enemies.push(makeEnemy(kind, sim.waveNum, laneX, H - 6));
          if (kind === 'boss' || kind === 'tiger') {
            sim.shake = Math.max(sim.shake, 6.5);
            triggerBossBanner(
              kind === 'tiger' ? '백두산 대호 출현!' : '거란 선봉장 출현!',
              '성주 속사 연발과 영웅 필살기로 저지하라'
            );
          }
          sim.spawnTimer = kind === 'boss' || kind === 'tiger' ? 2.1 : 1.0;
        }
      }

      // Watchtower fires glowing arrows ONLY once built (Lv.1+)
      if (wtLv > 0) {
        sim.watchtowerCd -= dt;
        if (sim.watchtowerCd <= 0 && sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => (e.y < best.y ? e : best), sim.enemies[0]);
          const sx = 760, sy = 6;
          const dist = Math.max(1, Math.hypot(target.x - sx, target.y - sy));
          sim.projectiles.push({
            id: sim.nextId++,
            kind: 'arrow',
            x: sx, y: sy,
            vx: ((target.x - sx) / dist) * 420,
            vy: ((target.y - sy) / dist) * 420,
            dmg: 28 + wtLv * 11, color: '#ffe078', life: 1.6,
            trail: [{ x: sx, y: sy }],
          });
          sim.watchtowerCd = Math.max(0.42, 1.0 - wtLv * 0.06);
        }
      }

      // Wall Bastion / Fire Cannon (화통 포대) fires fiery bolts once wall Lv.1+
      if (wallLv > 0) {
        sim.wallCannonCd -= dt;
        if (sim.wallCannonCd <= 0 && sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => (e.hp > best.hp ? e : best), sim.enemies[0]);
          const sx = 445, sy = 10;
          const dist = Math.max(1, Math.hypot(target.x - sx, target.y - sy));
          sim.projectiles.push({
            id: sim.nextId++,
            kind: 'fire_arrow',
            x: sx, y: sy,
            vx: ((target.x - sx) / dist) * 390,
            vy: ((target.y - sy) / dist) * 390,
            dmg: 38 + wallLv * 14, color: '#ff8b2b', life: 1.7,
            trail: [{ x: sx, y: sy }],
          });
          sim.wallCannonCd = Math.max(1.15, 2.2 - wallLv * 0.1);
        }
      }

      // Heroes march out and crush enemies
      sim.heroes.forEach((h) => {
        if (h.swingAnim > 0) h.swingAnim = Math.max(0, h.swingAnim - dt);
        if (h.speechTimer && h.speechTimer > 0) h.speechTimer = Math.max(0, h.speechTimer - dt);
        else if (Math.random() < dt * 0.06 && sim.enemies.length > 0) {
          h.speech = HERO_QUOTES[Math.floor(Math.random() * HERO_QUOTES.length)];
          h.speechTimer = 2.6;
        }
        if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.05 * dt);
        if (h.isLeader && h.hp > 0 && h.hp < h.maxHp * 0.3 && sim.emergencyHealCd <= 0) {
          h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.38);
          sim.emergencyHealCd = 14;
          sim.vfx.push({ id: sim.nextId++, kind: 'heal', x: h.x, y: h.y, radius: 75, color: '#56e86b', age: 0, maxAge: 0.55 });
          sim.floats.push({ id: sim.nextId++, x: h.x, y: h.y - 34, text: '긴급 회복!', color: '#7bf28a', size: 16, age: 0, isCrit: true });
        }
        h.atkCd -= dt * (h.isLeader && sim.rapidFireTimer > 0 ? 2.0 : 1.0);
        h.rage = Math.min(100, h.rage + dt * 7.5);
        if (autoSkillRef.current && h.rage >= 100 && sim.enemies.length > 0) castHeroSkill(h.id);

        const joyMag = joyRef.current.active ? Math.hypot(joyRef.current.dx, joyRef.current.dy) : 0;
        const leaderHero = sim.heroes.find((hh) => hh.isLeader);
        const hIdx = sim.heroes.indexOf(h);
        if (h.isLeader && joyRef.current.active && joyMag > 0.05) {
          sim.moveTarget = null;
          const vx = joyRef.current.dx * h.speed * 1.18;
          const vy = joyRef.current.dy * h.speed * 1.18;
          h.x = Math.max(210, Math.min(W - 210, h.x + vx * dt));
          h.y = Math.max(46, Math.min(H - 28, h.y + vy * dt));
          h.isMoving = true;
          h.walkPhase += dt * 12;
          if (Math.abs(vx) > 2) h.facingLeft = vx < 0;
          // Snappy auto-attack while kiting near enemies
          if (h.atkCd <= 0 && sim.enemies.length > 0) {
            let nearE = sim.enemies[0], nearD = Infinity;
            for (const e of sim.enemies) {
              const d = Math.hypot(e.x - h.x, e.y - h.y);
              if (d < nearD) { nearD = d; nearE = e; }
            }
            const rapidOn = h.isLeader && sim.rapidFireTimer > 0;
            if (nearD <= Math.max(h.range * 1.15, 195)) {
              h.atkCd = (h.isRanged ? 0.8 : 0.68) * (rapidOn ? 0.5 : 1);
              h.swingAnim = 0.26;
              h.rage = Math.min(100, h.rage + 14);
              const lDist = Math.max(1, nearD);
              h.lungeDirX = (nearE.x - h.x) / lDist;
              h.lungeDirY = (nearE.y - h.y) / lDist;
              if (h.isRanged || rapidOn) {
                const baseAng = Math.atan2(nearE.y - h.y, nearE.x - h.x);
                const angles = rapidOn ? [baseAng - 0.16, baseAng, baseAng + 0.16] : [baseAng];
                for (const ang of angles) {
                  sim.projectiles.push({
                    id: sim.nextId++, kind: 'fire_arrow', x: h.x, y: h.y - 6,
                    vx: Math.cos(ang) * 460, vy: Math.sin(ang) * 460,
                    dmg: rapidOn ? Math.round(h.atk * 0.92) : h.atk, color: rapidOn ? '#ffe066' : '#ff8b2b', life: 1.4, trail: [{ x: h.x, y: h.y - 6 }],
                  });
                }
              } else {
                const dmg = Math.round(h.atk * 1.1);
                nearE.hp -= dmg; nearE.hitFlash = 0.16;
                if (nearE.kind === 'tiger') sim.tigerDamage += dmg;
                sim.vfx.push({
                  id: sim.nextId++, kind: 'slash_crescent', x: nearE.x, y: nearE.y,
                  angle: Math.atan2(nearE.y - h.y, nearE.x - h.x), radius: 36,
                  color: '#ffe066', age: 0, maxAge: 0.24,
                });
                sim.floats.push({ id: sim.nextId++, x: nearE.x, y: nearE.y - 24, text: '-' + dmg, color: '#fff9e6', age: 0, size: 15 });
              }
            }
          }
        } else if (h.isLeader && sim.moveTarget) {
          const mdx = sim.moveTarget.x - h.x;
          const mdy = sim.moveTarget.y - h.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist <= 14) {
            sim.moveTarget = null;
            h.isMoving = false;
          } else {
            const spd = h.speed * 1.16;
            const vx = (mdx / mdist) * spd;
            const vy = (mdy / mdist) * spd;
            h.x = Math.max(210, Math.min(W - 210, h.x + vx * dt));
            h.y = Math.max(46, Math.min(H - 28, h.y + vy * dt));
            h.isMoving = true;
            h.walkPhase += dt * 11;
            if (Math.abs(vx) > 2) h.facingLeft = vx < 0;
          }
        } else if (!h.isLeader && leaderHero && joyRef.current.active && joyMag > 0.08 && Math.hypot(leaderHero.x - h.x, leaderHero.y - h.y) > 130) {
          // Allied heroes subtly rally toward the moving Commander
          const slotAngle = (hIdx - 1) * 1.45 - 0.7;
          const rallyX = Math.max(210, Math.min(W - 210, leaderHero.x + Math.cos(slotAngle) * 68));
          const rallyY = Math.max(46, Math.min(H - 28, leaderHero.y + Math.sin(slotAngle) * 44));
          const rx = rallyX - h.x, ry = rallyY - h.y;
          const rDist = Math.max(1, Math.hypot(rx, ry));
          h.x += (rx / rDist) * h.speed * 0.92 * dt;
          h.y += (ry / rDist) * h.speed * 0.92 * dt;
          h.isMoving = true;
          h.walkPhase += dt * 10;
          if (Math.abs(rx) > 3) h.facingLeft = rx < 0;
        } else if (sim.enemies.length > 0) {
          let target = sim.enemies[0], minD = Infinity;
          for (const e of sim.enemies) {
            const d = Math.hypot(e.x - h.x, e.y - h.y);
            if (d < minD) { minD = d; target = e; }
          }
          if (Math.abs(target.x - h.x) > 4) h.facingLeft = target.x < h.x;
          if (minD > h.range) {
            const dx = target.x - h.x, dy = target.y - h.y;
            h.x += (dx / minD) * h.speed * dt;
            h.y += (dy / minD) * h.speed * dt;
            h.isMoving = true;
            h.walkPhase += dt * 9.5;
          } else {
            h.isMoving = false;
            if (h.atkCd <= 0) {
              h.atkCd = h.isRanged ? 0.85 : 0.72;
              h.swingAnim = 0.26;
              h.rage = Math.min(100, h.rage + 15);
              const lDist = Math.max(1, minD);
              h.lungeDirX = (target.x - h.x) / lDist;
              h.lungeDirY = (target.y - h.y) / lDist;
              if (h.isRanged) {
                const isFire = Math.random() < 0.35;
                const dmg = isFire ? Math.round(h.atk * 1.35) : h.atk;
                sim.projectiles.push({
                  id: sim.nextId++,
                  kind: isFire ? 'fire_arrow' : 'arrow',
                  x: h.x, y: h.y - 6,
                  vx: ((target.x - h.x) / lDist) * 440,
                  vy: ((target.y - h.y) / lDist) * 440,
                  dmg,
                  color: isFire ? '#ff8b2b' : '#7bf2ff',
                  life: 1.4,
                  trail: [{ x: h.x, y: h.y - 6 }],
                });
              } else {
                const isCrit = Math.random() < 0.24;
                const dmg = isCrit ? Math.round(h.atk * 1.55) : h.atk;
                target.hp -= dmg; target.hitFlash = 0.16;
                if (target.kind === 'tiger') sim.tigerDamage += dmg;
                const ang = Math.atan2(target.y - h.y, target.x - h.x);
                sim.vfx.push({
                  id: sim.nextId++,
                  kind: 'slash_crescent',
                  x: target.x, y: target.y,
                  angle: ang,
                  radius: isCrit ? 46 : 34,
                  color: isCrit ? '#ffe066' : '#fff5cc',
                  age: 0, maxAge: 0.26,
                });
                if (isCrit) spawnSparks(target.x, target.y, '#ffd95e', 6);
                sim.floats.push({
                  id: sim.nextId++,
                  x: target.x + (Math.random() - 0.5) * 14,
                  y: target.y - 24,
                  text: isCrit ? '치명타! -' + dmg : '-' + dmg,
                  color: isCrit ? '#ffe866' : '#fff9e6',
                  size: isCrit ? 18 : 14,
                  age: 0,
                  isCrit,
                });
              }
            }
          }
        } else {
          const dx = h.homeX - h.x, dy = h.homeY - h.y, d = Math.hypot(dx, dy);
          if (d > 4) {
            h.x += (dx / d) * h.speed * 0.7 * dt;
            h.y += (dy / d) * h.speed * 0.7 * dt;
            h.isMoving = true;
            h.walkPhase += dt * 7;
            if (Math.abs(dx) > 2) h.facingLeft = dx < 0;
          } else {
            h.isMoving = false;
          }
        }
      });

      // Garrison guards engage incoming enemies
      sim.guards.forEach((g) => {
        if (g.swingAnim > 0) g.swingAnim = Math.max(0, g.swingAnim - dt);
        if (g.hp < g.maxHp) g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.06 * dt);
        g.atkCd -= dt;
        if (sim.enemies.length > 0) {
          let target = sim.enemies[0], minD = Infinity;
          for (const e of sim.enemies) {
            const d = Math.hypot(e.x - g.x, e.y - g.y);
            if (d < minD) { minD = d; target = e; }
          }
          const range = g.kind === 'archer' ? 195 : 44;
          if (minD > range && g.kind === 'infantry' && minD < 260) {
            g.x += ((target.x - g.x) / minD) * 76 * dt;
            g.y += ((target.y - g.y) / minD) * 76 * dt;
          } else if (minD <= range && g.atkCd <= 0) {
            g.atkCd = g.kind === 'archer' ? 1.0 : 0.92;
            g.swingAnim = 0.2;
            if (g.kind === 'archer') {
              const d = Math.max(1, minD);
              sim.projectiles.push({
                id: sim.nextId++, kind: 'arrow',
                x: g.x, y: g.y - 4,
                vx: ((target.x - g.x) / d) * 410,
                vy: ((target.y - g.y) / d) * 410,
                dmg: g.atk, color: '#ffe580', life: 1.35,
                trail: [{ x: g.x, y: g.y - 4 }],
              });
            } else {
              target.hp -= g.atk; target.hitFlash = 0.14;
              if (target.kind === 'tiger') sim.tigerDamage += g.atk;
            }
          }
        }
      });

      const defenseStopY = wallLv >= 1 ? 42 : 20;
      for (const e of sim.enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
        e.walkPhase += dt * 7.8; e.atkCd -= dt;
        if (e.aoeCd !== undefined) {
          e.aoeCd -= dt;
          if (e.aoeCd <= 0 && sim.heroes.length > 0) {
            e.aoeCd = 4.4;
            const lead = sim.heroes[0];
            sim.vfx.push({ id: sim.nextId++, kind: 'boss_telegraph', x: lead.x, y: lead.y, radius: 74, color: '#ff4b3e', age: 0, maxAge: 1.25, dmg: Math.round(e.atk * 2.1) });
          }
        }

        const nearHero = sim.heroes.find((h) => Math.hypot(h.x - e.x, h.y - e.y) <= (e.isRanged ? (e.range || 160) : e.radius + 32));
        const nearGuard = sim.guards.find((g) => Math.hypot(g.x - e.x, g.y - e.y) <= (e.isRanged ? (e.range || 160) : e.radius + 26));
        if (nearHero) {
          e.facingLeft = nearHero.x < e.x;
          if (e.atkCd <= 0) {
            e.atkCd = e.isRanged ? 1.45 : 1.05;
            e.attackAnim = 0.22;
            if (e.isRanged) {
              const d = Math.max(1, Math.hypot(nearHero.x - e.x, nearHero.y - e.y));
              sim.projectiles.push({
                id: sim.nextId++, kind: 'enemy_arrow', fromEnemy: true,
                x: e.x, y: e.y - 6,
                vx: ((nearHero.x - e.x) / d) * 320,
                vy: ((nearHero.y - e.y) / d) * 320,
                dmg: e.atk, color: '#ff5c45', life: 1.2,
                trail: [{ x: e.x, y: e.y - 6 }],
              });
            } else {
              nearHero.hp -= e.atk;
            }
          }
        } else if (nearGuard) {
          e.facingLeft = nearGuard.x < e.x;
          if (e.atkCd <= 0) {
            e.atkCd = e.isRanged ? 1.45 : 1.05;
            e.attackAnim = 0.22;
            nearGuard.hp -= e.atk;
          }
        } else if (e.y > defenseStopY) {
          const slowMult = wallLv >= 3 && e.y < 150 ? 0.65 : wallLv >= 1 && e.y < 140 ? 0.75 : 1.0;
          const dx = (W * 0.5 - e.x) * 0.34;
          e.y -= e.speed * slowMult * dt;
          e.x += dx * dt;
          if (Math.abs(dx) > 4) e.facingLeft = dx < 0;
        } else if (e.atkCd <= 0) {
          e.atkCd = 1.1; e.attackAnim = 0.22;
          sim.gateHp = Math.max(0, sim.gateHp - e.atk);
          const isHeavyHit = e.atk >= 18 || e.kind === 'boss' || e.kind === 'tiger';
          if (isHeavyHit) { triggerBossEdgeAlert(false); }
          sim.shake = Math.max(sim.shake, isHeavyHit ? 8.5 : 4.2);
        }
      }

      // Projectiles with multi-point glowing trails
      for (const p of sim.projectiles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 7) p.trail.shift();

        if (p.fromEnemy) {
          for (const h of sim.heroes) {
            if (Math.hypot(h.x - p.x, h.y - p.y) <= 28) {
              h.hp = Math.max(1, h.hp - p.dmg);
              p.life = 0; break;
            }
          }
        } else {
          for (const e of sim.enemies) {
            if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 10) {
              const isBossHit = e.kind === 'boss' || e.kind === 'tiger';
              e.hp -= p.dmg;
              e.hitFlash = p.kind === 'fire_arrow' ? 0.22 : 0.18;
              e.y = Math.min(H - 18, e.y + (isBossHit ? 2.6 : p.kind === 'fire_arrow' ? 9.5 : 5.2));
              if (isBossHit) sim.shake = Math.max(sim.shake, p.kind === 'fire_arrow' ? 4.8 : 2.8);
              if (e.kind === 'tiger') sim.tigerDamage += p.dmg;
              if (p.kind === 'fire_arrow') {
                sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: p.x, y: p.y, radius: 26, color: '#ff8a29', age: 0, maxAge: 0.26 });
                spawnSparks(p.x, p.y, '#ffcf48', 5);
              }
              sim.floats.push({
                id: sim.nextId++,
                x: e.x, y: e.y - 22,
                text: p.kind === 'fire_arrow' ? '화시 -' + p.dmg : '-' + p.dmg,
                color: p.kind === 'fire_arrow' ? '#ffb84d' : '#fff8d6',
                size: p.kind === 'fire_arrow' ? 16 : 13,
                age: 0,
                isCrit: p.kind === 'fire_arrow',
              });
              p.life = 0; break;
            }
          }
        }
      }
      sim.projectiles = sim.projectiles.filter((p) => p.life > 0);

      // Defeated enemies burst physical coins/wood tokens & smoke!
      const aliveEnemies: LiveEnemy[] = [];
      for (const e of sim.enemies) {
        if (e.hp <= 0) {
          sim.kills += 1;
          sim.waveKills += 1;
          sim.streak += 1;
          sim.streakTimer = 5.5;
          const isBig = e.kind === 'boss' || e.kind === 'tiger';
          const dropCount = isBig ? 4 : 2;
          for (let d = 0; d < dropCount; d++) {
            const k: LiveLoot['kind'] = d === 0 ? 'eun' : d === 1 ? 'wood' : 'rice';
            const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
            const spd = 70 + Math.random() * 65;
            sim.loots.push({
              id: sim.nextId++,
              x: e.x, y: e.y - 8,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 45,
              groundY: e.y + 8 + Math.random() * 14,
              kind: k,
              amount: k === 'eun' ? (isBig ? 45 : 6 + Math.floor(sim.waveNum * 1.5)) : (isBig ? 180 : 32 + sim.waveNum * 5),
              age: 0,
            });
          }
          sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: e.x, y: e.y, radius: isBig ? 64 : 30, color: '#ffd95e', age: 0, maxAge: 0.34 });
          sim.vfx.push({ id: sim.nextId++, kind: 'smoke', x: e.x, y: e.y - 6, radius: isBig ? 44 : 24, color: '#f2e8d5', age: 0, maxAge: 0.45 });
          spawnSparks(e.x, e.y, '#ffe066', isBig ? 14 : 6);
        } else aliveEnemies.push(e);
      }
      sim.enemies = aliveEnemies;
      if (sim.streakTimer > 0) {
        sim.streakTimer = Math.max(0, sim.streakTimer - dt);
        if (sim.streakTimer <= 0) sim.streak = 0;
      }
      if (sim.streak !== lastStreakRef.current) {
        lastStreakRef.current = sim.streak;
        setKillStreak(sim.streak);
      }

      // Seamless non-stop wave progression in standard mode
      if (sim.mode === 'standard' && sim.waveKills >= KILLS_PER_WAVE) {
        const clearedWave = sim.waveNum;
        sim.waveKills -= KILLS_PER_WAVE;
        sim.waveNum += 1;
        sound.victory();
        callbacksRef.current.onWaveVictory(clearedWave, KILLS_PER_WAVE, sim.lootRice, sim.lootEun);
        sim.lootRice = 0;
        sim.lootEun = 0;
        if (sim.waveNum % 5 === 0) {
          const bossKind: EnemyKind = sim.waveNum % 10 === 0 ? 'tiger' : 'boss';
          sim.enemies.push(makeEnemy(bossKind, sim.waveNum, W * 0.5, H - 10));
          sim.shake = Math.max(sim.shake, 6.5);
          setBannerText('제 ' + sim.waveNum + ' 침공! 강적 보스 출현!');
          triggerBossBanner(
            bossKind === 'tiger' ? '백두산 대호 출현!' : '거란 선봉장 출현!',
            '제 ' + sim.waveNum + ' 침공 보스전 개시'
          );
        } else {
          setBannerText('제 ' + clearedWave + ' 침공 돌파! 적군이 계속 몰려옵니다!');
          const bonusRice = 120 + clearedWave * 35;
          const bonusEun = 8 + clearedWave * 3;
          setWaveVictory({ id: Date.now(), wave: clearedWave, rice: bonusRice, eun: bonusEun });
        }
      }

      // Physical Loot Drops: arc + bounce + fly up toward top HUD!
      const nextLoots: LiveLoot[] = [];
      for (const l of sim.loots) {
        l.age += dt;
        if (!l.flyingToHud) {
          l.vy += 320 * dt;
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          if (l.y >= l.groundY) {
            l.y = l.groundY;
            l.vy = -Math.abs(l.vy) * 0.32;
            l.vx *= 0.6;
          }
          const govHero = sim.heroes.find((hh) => hh.isLeader) || sim.heroes[0];
          const distToGov = govHero ? Math.hypot(govHero.x - l.x, govHero.y - l.y) : 999;
          if (distToGov < 185 || l.age > 1.65) l.flyingToHud = true;
        } else {
          const govHero = sim.heroes.find((hh) => hh.isLeader) || sim.heroes[0];
          const targetX = govHero ? govHero.x : W * 0.5;
          const targetY = govHero ? govHero.y - 8 : H * 0.4;
          const dx = targetX - l.x, dy = targetY - l.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          l.x += (dx / dist) * 520 * dt;
          l.y += (dy / dist) * 520 * dt;
          if (dist < 28 || l.age > 3.2) {
            if (l.kind === 'eun') sim.lootEun += l.amount; else sim.lootRice += l.amount;
            sim.floats.push({ id: sim.nextId++, x: targetX, y: targetY - 22, text: (l.kind === 'eun' ? '은병 +' : '자원 +') + l.amount, color: '#ffe478', size: 12, age: 0 });
            continue;
          }
        }
        nextLoots.push(l);
      }
      sim.loots = nextLoots;

      for (const v of sim.vfx) {
        v.age += dt;
        if (v.kind === 'spark' && v.vx !== undefined && v.vy !== undefined) {
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          v.vy += 190 * dt;
        }
        if (v.kind === 'boss_telegraph' && !v.dmgApplied && v.age >= v.maxAge * 0.85) {
          v.dmgApplied = true; sim.shake = 7;
          sim.heroes.forEach((h) => {
            if (Math.hypot(h.x - v.x, h.y - v.y) <= v.radius) {
              h.hp = Math.max(1, h.hp - (v.dmg || 45));
              sim.floats.push({ id: sim.nextId++, x: h.x, y: h.y - 22, text: '-' + (v.dmg || 45), color: '#ff6b5e', size: 15, age: 0 });
            }
          });
        }
      }
      sim.vfx = sim.vfx.filter((v) => v.age < v.maxAge);
      for (const f of sim.floats) { f.y -= (f.isCrit ? 42 : 34) * dt; f.age += dt; }
      sim.floats = sim.floats.filter((f) => f.age < 0.88);

      if (sim.gateHp <= 0) {
        setBannerText(wallLv > 0 ? '방벽 긴급 보수! 전열을 가다듬습니다' : '본진 방어선 재정비! 방벽을 세워 막으세요');
        sim.gateHp = sim.gateMaxHp;
      } else if (sim.mode !== 'standard' && sim.specialQueue.length === 0 && sim.enemies.length === 0) {
        sound.victory();
        if (sim.mode === 'tiger') {
          const totalDmg = Math.max(1800, sim.tigerDamage + sim.kills * 420);
          callbacksRef.current.onTigerFinish(totalDmg);
          setBannerText('백두산 대호 토벌 완료! 피해 ' + formatNum(totalDmg));
          callbacksRef.current.onChangeCombatMode('standard');
        } else if (sim.mode === 'waegu') {
          callbacksRef.current.onWaeguVictory(sim.kills, sim.lootRice, sim.lootEun);
          setBannerText('왜구의 보복 격퇴! 미곡 +' + sim.lootRice + ' 은병 +' + sim.lootEun);
          callbacksRef.current.onChangeCombatMode('standard');
        }
      }

      // === TRANSPARENT CANVAS DRAW ===
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (sim.shake > 0) ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);

      // Ground VFX (telegraph, shockwave, heal, smoke)
      for (const v of sim.vfx) {
        const p = v.age / v.maxAge; ctx.save();
        if (v.kind === 'boss_telegraph') {
          ctx.fillStyle = 'rgba(224, 67, 56, ' + (0.18 + p * 0.25) + ')'; ctx.strokeStyle = '#ff4b3e'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#ffd95e'; ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * p, 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'shockwave') {
          const r = v.radius * (0.22 + p * 0.85);
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = '#3b1e08'; ctx.lineWidth = 10 * (1 - p);
          ctx.beginPath(); ctx.ellipse(v.x, v.y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = v.color; ctx.lineWidth = 6 * (1 - p);
          ctx.shadowColor = v.color; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.ellipse(v.x, v.y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'ring' || v.kind === 'heal') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 5.5 * (1 - p); ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.3 + p * 0.7), 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'explosion') {
          ctx.fillStyle = v.color; ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.4 + p * 0.7), 0, Math.PI * 2); ctx.fill();
        } else if (v.kind === 'smoke') {
          ctx.fillStyle = v.color; ctx.globalAlpha = (1 - p) * 0.65;
          ctx.beginPath(); ctx.arc(v.x - 8 * p, v.y - 16 * p, v.radius * (0.45 + p * 0.65), 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(v.x + 10 * p, v.y - 10 * p, v.radius * (0.35 + p * 0.55), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Physical Loot Tokens (golden coins / wood / rice)
      for (const l of sim.loots) {
        ctx.save();
        const scale = l.flyingToHud ? 0.85 : 1.0;
        ctx.translate(l.x, l.y);
        ctx.scale(scale, scale);
        ctx.fillStyle = l.kind === 'eun' ? '#ffd95e' : l.kind === 'wood' ? '#d98a42' : '#65db72';
        ctx.strokeStyle = '#3b2008';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath(); ctx.arc(-2.5, -2.5, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Garrison Guards
      for (const g of sim.guards) {
        ctx.save(); ctx.fillStyle = 'rgba(20, 12, 4, 0.38)';
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 18, 16, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[g.kind === 'archer' ? 'unit_archer' : 'unit_infantry'];
        if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, g.x - 23, g.y - 23 - (g.swingAnim > 0 ? 4 : 0), 46, 46);
        ctx.restore();
      }

      // Real Kingdom Rush Full-Body Enemies (walk-bob, lunge, white hit-flash, directional flip, boss golden aura)
      for (const e of sim.enemies) {
        const isBoss = e.kind === 'boss' || e.kind === 'tiger';
        const bounce = Math.abs(Math.sin(e.walkPhase)) * 5.0;
        const tilt = Math.sin(e.walkPhase) * 0.065;
        const lunge = e.attackAnim > 0 ? Math.sin((e.attackAnim / 0.22) * Math.PI) * 9 : 0;
        const sz = isBoss ? 104 : 72;
        const drawX = e.x;
        const drawY = e.y - bounce - lunge;
        const footY = e.y + sz * 0.34;

        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(20, 12, 4, 0.44)';
        ctx.beginPath(); ctx.ellipse(e.x, footY, sz * 0.34, sz * 0.13, 0, 0, Math.PI * 2); ctx.fill();

        // Boss golden pulsing aura
        if (isBoss) {
          const pulse = Math.sin(nowTs * 0.009) * 4;
          ctx.save();
          ctx.strokeStyle = '#ffd95e';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#ff9d2e';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.ellipse(e.x, footY, sz * 0.44 + pulse, sz * 0.17 + pulse * 0.3, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Full-body sprite with flip, hit-flash & impact squash
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(tilt + (e.hitFlash > 0 ? (e.facingLeft ? -0.1 : 0.1) : 0));
        const squashX = e.hitFlash > 0 ? 1.1 : 1;
        const squashY = e.hitFlash > 0 ? 0.91 : 1;
        ctx.scale((e.facingLeft ? -1 : 1) * squashX, squashY);
        const img = imgsRef.current[e.assetKey];
        if (img && img.complete && img.naturalWidth > 0) {
          if (e.hitFlash > 0) ctx.filter = 'brightness(2.55) contrast(1.2)';
          ctx.drawImage(img, -sz / 2, -sz * 0.56, sz, sz);
          ctx.filter = 'none';
        }
        ctx.restore();

        // HP bar + Boss crown
        const bw = isBoss ? 72 : 46;
        const bx = e.x - bw / 2;
        const by = drawY - sz * 0.56 - 9;
        ctx.fillStyle = '#2b1506'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 7.5);
        ctx.fillStyle = isBoss ? '#ff9d2e' : '#e8483c';
        ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4.5);

        if (isBoss) {
          ctx.font = '900 11px "Maplestory", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = '#2b1506';
          ctx.strokeText('[보스] ' + e.name, e.x, by - 5);
          ctx.fillStyle = '#ffe066';
          ctx.fillText('[보스] ' + e.name, e.x, by - 5);
        }
        ctx.restore();
      }

      // Full-Body Kingdom Rush Heroes
      for (const h of sim.heroes) {
        const spriteSz = h.isLeader ? 82 : 72;
        const half = spriteSz / 2;
        const walkBounce = h.isMoving ? Math.abs(Math.sin(h.walkPhase)) * 5.5 : Math.sin(nowTs * 0.004 + h.homeX) * 1.6;
        const tilt = h.isMoving ? Math.sin(h.walkPhase) * 0.08 : 0;
        const swingAmt = h.swingAnim > 0 ? Math.sin((h.swingAnim / 0.26) * Math.PI) : 0;
        const drawX = h.x + h.lungeDirX * swingAmt * 12;
        const drawY = h.y + h.lungeDirY * swingAmt * 10 - walkBounce;
        const footY = h.y + half * 0.56;

        ctx.save();
        ctx.fillStyle = 'rgba(20, 11, 3, 0.44)';
        ctx.beginPath();
        ctx.ellipse(drawX, footY, half * 0.62, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (h.isLeader) {
          const joyActive = joyRef.current.active;
          const rapidOn = sim.rapidFireTimer > 0;
          ctx.save();
          const atkRange = Math.max(h.range, 165);
          ctx.strokeStyle = rapidOn ? 'rgba(255, 224, 92, 0.78)' : joyActive ? 'rgba(255, 224, 110, 0.42)' : 'rgba(255, 224, 110, 0.24)';
          ctx.fillStyle = rapidOn ? 'rgba(255, 217, 94, 0.11)' : 'rgba(255, 224, 120, 0.04)';
          ctx.lineWidth = rapidOn ? 2.6 : 1.8;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.ellipse(drawX, footY, atkRange, atkRange * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          if (rapidOn) {
            // v30 Pulsing Rotating Golden Aura Ring around Governor during 속사 연발 (5s)
            const rot = nowTs * 0.0045;
            const auraPulse = 1 + Math.sin(nowTs * 0.016) * 0.1;
            ctx.save();
            ctx.translate(drawX, footY - 12);
            ctx.scale(1, 0.56);
            ctx.rotate(rot);
            ctx.strokeStyle = '#ffe875';
            ctx.lineWidth = 4;
            ctx.shadowColor = '#ffd23f';
            ctx.shadowBlur = 18;
            ctx.setLineDash([16, 10]);
            ctx.beginPath();
            ctx.arc(0, 0, half * 1.18 * auraPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.rotate(-rot * 1.8);
            ctx.strokeStyle = 'rgba(255, 248, 196, 0.92)';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([8, 12]);
            ctx.beginPath();
            ctx.arc(0, 0, half * 0.88 * auraPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
            // Rising golden embers around Governor
            for (let si = 0; si < 4; si++) {
              const phase = ((nowTs * 0.002 + si * 0.25) % 1);
              const ang = si * (Math.PI / 2) + nowTs * 0.003;
              const sx = drawX + Math.cos(ang) * (half * 0.72);
              const sy = footY - 6 - phase * 48;
              ctx.fillStyle = `rgba(255, 236, 128, ${(1 - phase).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, 2.8 * (1 - phase * 0.4), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
          const pulse = Math.sin(nowTs * 0.01) * 2.5;
          ctx.save();
          ctx.strokeStyle = joyActive ? '#ffe46b' : 'rgba(255, 224, 102, 0.85)';
          ctx.lineWidth = joyActive ? 3.5 : 2.5;
          if (joyActive) {
            ctx.shadowColor = '#ffd95e';
            ctx.shadowBlur = 12;
          }
          ctx.beginPath();
          ctx.ellipse(drawX, footY, half * 0.76 + (joyActive ? pulse : 0), 11.5 + (joyActive ? pulse * 0.25 : 0), 0, 0, Math.PI * 2);
          ctx.stroke();
          // Golden directional arrow under feet when steering Commander
          const jMag = Math.hypot(joyRef.current.dx, joyRef.current.dy);
          if (joyActive && jMag > 0.08) {
            const ang = Math.atan2(joyRef.current.dy, joyRef.current.dx);
            const ax = drawX + Math.cos(ang) * (half * 0.96);
            const ay = footY + Math.sin(ang) * 16;
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffe46b';
            ctx.strokeStyle = '#3b1d06';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-5, -7);
            ctx.lineTo(-2, 0);
            ctx.lineTo(-5, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        if (h.rage >= 100) {
          const pulse = Math.sin(nowTs * 0.012) * 3.5;
          ctx.save();
          ctx.strokeStyle = h.rarity === 'SSR' ? '#ffe26a' : '#5ef2d6';
          ctx.lineWidth = 3.8;
          ctx.shadowColor = h.rarity === 'SSR' ? '#ffd95e' : '#4cd4bc';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.ellipse(drawX, footY, half * 0.82 + pulse, 13 + pulse * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(tilt + (h.facingLeft ? -swingAmt * 0.14 : swingAmt * 0.14));
        ctx.scale(h.facingLeft ? -1 : 1, 1);
        const img = imgsRef.current[h.battleSpriteKey] || imgsRef.current[h.assetKey];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -half, -half * 1.08, spriteSz, spriteSz);
        }
        ctx.restore();

        const bw = h.isLeader ? 54 : 46;
        const bx = drawX - bw / 2;
        const by = drawY - half * 1.06 - 9;
        ctx.fillStyle = '#2b1506';
        ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 7.5);
        ctx.fillStyle = h.isLeader ? '#56e86b' : '#4cd15e';
        ctx.fillRect(bx, by, bw * Math.max(0, h.hp / h.maxHp), 4.5);

        ctx.font = '900 10.5px "Maplestory", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#2b1506';
        ctx.strokeText(h.name, drawX, by - 5);
        ctx.fillStyle = h.isLeader ? '#ffe680' : '#fff7e0';
        ctx.fillText(h.name, drawX, by - 5);

        if (h.speech && h.speechTimer && h.speechTimer > 0) {
          const alpha = Math.min(1, h.speechTimer < 0.45 ? h.speechTimer / 0.45 : 1);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = '900 12px "Maplestory", sans-serif';
          const tw = ctx.measureText(h.speech).width;
          const pw = tw + 18;
          const ph = 24;
          const px = h.x - pw / 2;
          const py = by - ph - 24;
          ctx.fillStyle = '#fff9e6';
          ctx.strokeStyle = '#3b2008';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(px, py, pw, ph, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#3b2008';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(h.speech, h.x, py + ph / 2 + 0.5);
          ctx.restore();
        }
        ctx.restore();
      }

      // Foreground Slash Crescents & Sparks
      for (const v of sim.vfx) {
        const p = v.age / v.maxAge;
        if (v.kind === 'slash_crescent') {
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(v.angle || 0);
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = '#3b1e08';
          ctx.lineWidth = 9 * (1 - p * 0.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, v.radius * (0.75 + p * 0.35), -1.05, 1.05);
          ctx.stroke();
          ctx.strokeStyle = v.color;
          ctx.lineWidth = 5 * (1 - p * 0.4);
          ctx.shadowColor = v.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, v.radius * (0.75 + p * 0.35), -1.0, 1.0);
          ctx.stroke();
          ctx.restore();
        } else if (v.kind === 'spark') {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = v.color;
          ctx.strokeStyle = '#3b1e08';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.radius * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Flying Projectiles with Glowing Trails & Feathered Arrowheads
      for (const p of sim.projectiles) {
        const isFire = p.kind === 'fire_arrow';
        if (p.trail.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.shadowColor = isFire ? '#ff5e1a' : '#ffe066';
          ctx.shadowBlur = isFire ? 14 : 8;
          for (let i = 1; i < p.trail.length; i++) {
            const frac = i / p.trail.length;
            ctx.strokeStyle = isFire ? '#ff6a1a' : p.color;
            ctx.globalAlpha = frac * (isFire ? 0.85 : 0.72);
            ctx.lineWidth = (isFire ? 8.5 : 5.0) * frac;
            ctx.beginPath();
            ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();
            if (isFire) {
              ctx.strokeStyle = '#fff199';
              ctx.globalAlpha = frac * 0.9;
              ctx.lineWidth = 3.2 * frac;
              ctx.beginPath();
              ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
              ctx.lineTo(p.trail[i].x, p.trail[i].y);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.shadowColor = isFire ? '#ff6a1a' : '#ffe066';
        ctx.shadowBlur = isFire ? 12 : 7;
        ctx.strokeStyle = '#2b1506'; ctx.lineWidth = isFire ? 6.5 : 5.5;
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(12, 0); ctx.stroke();
        ctx.strokeStyle = isFire ? '#ffbe3d' : p.color; ctx.lineWidth = isFire ? 3.5 : 2.8;
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(12, 0); ctx.stroke();
        // Glowing arrowhead + flame flare
        ctx.fillStyle = isFire ? '#fff4a3' : '#ffffff';
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(7, -4.5); ctx.lineTo(7, 4.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Bold Cartoon-Outlined Floating Damage & Elastic Scale-Pop Crit Numbers
      for (const f of sim.floats) {
        const popScale = f.isCrit
          ? (f.age < 0.12 ? 0.62 + (f.age / 0.12) * 0.78 : f.age < 0.24 ? 1.4 - ((f.age - 0.12) / 0.12) * 0.28 : 1.12)
          : (f.age < 0.09 ? 0.82 + (f.age / 0.09) * 0.22 : 1.0);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - f.age / 0.88);
        ctx.translate(f.x, f.y);
        ctx.scale(popScale, popScale);
        if (f.isCrit) {
          ctx.shadowColor = '#ffb72b';
          ctx.shadowBlur = 10;
        }
        ctx.font = '900 ' + f.size + 'px "Maplestory", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = f.isCrit ? 5.5 : 4;
        ctx.strokeStyle = '#2b1506';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }
      ctx.restore();

      hudTimer += rawDt;
      if (hudTimer >= 0.14) {
        hudTimer = 0;
        const boss = sim.enemies.find((e) => e.kind === 'boss' || e.kind === 'tiger');
        setHudSnap({
          wave: sim.waveNum, activeEnemies: sim.enemies.length, waveKills: sim.waveKills,
          gateHp: Math.round(sim.gateHp), gateMaxHp: Math.round(sim.gateMaxHp),
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0, bossMaxHp: boss ? boss.maxHp : 0, bossName: boss ? boss.name : '',
          kills: sim.kills,
          heroRages: sim.heroes.map((h) => ({ id: h.id, name: h.name, assetKey: h.assetKey, rarity: h.rarity, skillName: h.skillName, rage: Math.round(h.rage) })),
        });
        setRapidFireUi({ active: Math.ceil(sim.rapidFireTimer), cd: Math.ceil(sim.rapidFireCd) });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Helper: Sweep-check harvest bubbles under (clientX, clientY) for Kingshot Swipe-to-Harvest
  const sweepHarvestAtPoint = (clientX: number, clientY: number) => {
    if (typeof document === 'undefined' || !document.elementsFromPoint) return false;
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const btn = (el as HTMLElement).closest?.('[data-harvest-building]') as HTMLElement | null;
      if (!btn) continue;
      const bId = btn.getAttribute('data-harvest-building') as BuildingId | null;
      if (!bId || swipeHarvestRef.current.visited.has(bId)) continue;
      const def = BUILDINGS[bId];
      const bs = stateRef.current.buildings[bId];
      if (!def || !def.produces || !bs || bs.level === 0 || bs.pendingCollect < 5) continue;
      swipeHarvestRef.current.visited.add(bId);
      const combo = swipeHarvestRef.current.combo++;
      triggerHarvest(bId, TOWN_POSITIONS[bId], Math.floor(bs.pendingCollect), def.produces, combo, clientX, clientY);
      return true;
    }
    return false;
  };

  // Unified Kingshot Touch Handler:
  // - 2 fingers anywhere -> Pinch-to-Zoom around pinch midpoint
  // - Lower battle zone touch -> Floating One-Hand Golden Thumbstick steering Commander!
  // - Harvest bubble drag -> Swipe-to-Harvest across bubbles with ascending pentatonic chime!
  // - Upper town drag -> 1-Finger Inertia Panning (8px deadzone)
  // - Clean ground tap -> Golden Tap Ripple + Dismiss Radial Ring + Double-Tap Zoom
  const onMapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    // Ignore HUD buttons & radial ring buttons (allow building/harvest buttons to participate cleanly)
    if (targetEl.closest('[data-radial-ring]') || targetEl.closest('[data-hud-overlay]')) return;
    setLeftDrawerOpen(false);
    setSkillsOpen(false);
    const harvestEl = targetEl.closest('[data-harvest-building]') as HTMLElement | null;
    if (harvestEl) {
      e.stopPropagation();
      stopInertia();
      setRingBuildingId(null);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      swipeHarvestRef.current = { active: true, pointerId: e.pointerId, combo: 0, visited: new Set() };
      sweepHarvestAtPoint(e.clientX, e.clientY);
      return;
    }
    const nonBuildingBtn = targetEl.closest('button:not([data-town-building])');
    if (nonBuildingBtn) return;

    const startedOnBuilding = Boolean(targetEl.closest('button[data-town-building]'));
    stopInertia();
    setSmoothCam(false);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const rect = viewportRef.current?.getBoundingClientRect();
    const vwCur = rect?.width || 390;
    const vhCur = rect?.height || 620;
    const c = camRef.current;

    if (pointersRef.current.size === 2) {
      // Cancel any single-finger joystick or pan and enter 2-finger pinch zoom
      if (joyRef.current.active) {
        joyRef.current = { active: false, pointerId: null, cx: 0, cy: 0, dx: 0, dy: 0, isFloating: false };
        setFloatingJoy({ active: false, originX: 0, originY: 0, dx: 0, dy: 0 });
      }
      const pts = Array.from(pointersRef.current.values());
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left || 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top || 0);
      pinchRef.current = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        zoom: c.zoom,
        worldX: c.x + (midX - vwCur / 2) / c.zoom,
        worldY: c.y + (midY - vhCur / 2) / c.zoom,
      };
      panDragRef.current = null;
      return;
    }

    if (pointersRef.current.size === 1) {
      const localX = e.clientX - (rect?.left || 0);
      const localY = e.clientY - (rect?.top || 0);
      const worldY = c.y + (localY - vhCur / 2) / c.zoom;

      // Touching the lower battle zone (not on a building) spawns Kingshot's Floating Thumbstick!
      if (!startedOnBuilding && worldY >= TOWN_H - 35) {
        setRingBuildingId(null);
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        joyRef.current = {
          active: true, pointerId: e.pointerId, cx: e.clientX, cy: e.clientY, dx: 0, dy: 0, isFloating: true,
        };
        setFloatingJoy({ active: true, originX: localX, originY: localY, dx: 0, dy: 0 });
        sound.haptic(6);
        panDragRef.current = null;
        return;
      }

      if (!startedOnBuilding) {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      panDragRef.current = {
        sx: e.clientX, sy: e.clientY, cx: c.x, cy: c.y,
        lastX: e.clientX, lastY: e.clientY, lastT: performance.now(),
        vx: 0, vy: 0, moved: false, startedOnBuilding,
      };
      pinchRef.current = null;
    }
  };

  const onMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Swipe-to-harvest mode
    if (swipeHarvestRef.current.active && swipeHarvestRef.current.pointerId === e.pointerId) {
      sweepHarvestAtPoint(e.clientX, e.clientY);
      return;
    }

    // Floating Commander Thumbstick steering
    if (joyRef.current.active && joyRef.current.isFloating && joyRef.current.pointerId === e.pointerId) {
      const vx = e.clientX - joyRef.current.cx;
      const vy = e.clientY - joyRef.current.cy;
      const dist = Math.hypot(vx, vy);
      const maxR = 36;
      const dx = dist > 3 ? (vx / dist) * Math.min(1, dist / maxR) : 0;
      const dy = dist > 3 ? (vy / dist) * Math.min(1, dist / maxR) : 0;
      joyRef.current.dx = dx;
      joyRef.current.dy = dy;
      setFloatingJoy((prev) => ({ ...prev, dx, dy }));
      return;
    }

    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const rect = viewportRef.current?.getBoundingClientRect();
      const vwCur = rect?.width || 390;
      const vhCur = rect?.height || 620;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left || 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top || 0);
      const nextZ = Math.max(0.48, Math.min(1.45, pinchRef.current.zoom * (dist / Math.max(10, pinchRef.current.dist))));
      const nextX = pinchRef.current.worldX - (midX - vwCur / 2) / nextZ;
      const nextY = pinchRef.current.worldY - (midY - vhCur / 2) / nextZ;
      setCam(clampCam(nextX, nextY, nextZ));
    } else if (panDragRef.current) {
      const d = panDragRef.current;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (!d.moved && Math.hypot(dx, dy) > 8) {
        d.moved = true;
        setRingBuildingId(null);
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (!d.moved) return;
      const nowT = performance.now();
      const dtMs = Math.max(4, nowT - d.lastT);
      const c = camRef.current;
      const instVx = (-(e.clientX - d.lastX) / c.zoom) * (16.67 / dtMs);
      const instVy = (-(e.clientY - d.lastY) / c.zoom) * (16.67 / dtMs);
      d.vx = d.vx * 0.45 + instVx * 0.55;
      d.vy = d.vy * 0.45 + instVy * 0.55;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastT = nowT;
      setCam((p) => clampCam(d.cx - dx / p.zoom, d.cy - dy / p.zoom, p.zoom));
    }
  };

  const onMapPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeHarvestRef.current.active && swipeHarvestRef.current.pointerId === e.pointerId) {
      swipeHarvestRef.current = { active: false, pointerId: null, combo: 0, visited: new Set() };
      suppressClickUntilRef.current = performance.now() + 200;
      return;
    }

    if (joyRef.current.active && joyRef.current.isFloating && joyRef.current.pointerId === e.pointerId) {
      const movedDist = Math.hypot(e.clientX - joyRef.current.cx, e.clientY - joyRef.current.cy);
      joyRef.current = { active: false, pointerId: null, cx: 0, cy: 0, dx: 0, dy: 0, isFloating: false };
      setFloatingJoy({ active: false, originX: 0, originY: 0, dx: 0, dy: 0 });
      if (movedDist < 8) {
        spawnTapRipple(e.clientX, e.clientY);
        const rect = viewportRef.current?.getBoundingClientRect();
        if (rect) {
          const c = camRef.current;
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          const wx = c.x + (lx - rect.width / 2) / c.zoom;
          const wy = c.y + (ly - rect.height / 2) / c.zoom;
          const battleX = Math.max(210, Math.min(WORLD_W - 210, wx));
          const battleY = Math.max(46, Math.min(BATTLE_H - 28, wy - TOWN_H));
          simRef.current.moveTarget = { x: battleX, y: battleY };
          simRef.current.vfx.push({
            id: simRef.current.nextId++,
            kind: 'move_ripple',
            x: battleX,
            y: battleY,
            radius: 44,
            color: '#ffe478',
            age: 0,
            maxAge: 0.65,
          });
        }
      }
      pointersRef.current.delete(e.pointerId);
      return;
    }

    const d = panDragRef.current;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      if (d) {
        if (d.moved) {
          suppressClickUntilRef.current = performance.now() + 260;
          if (Math.hypot(d.vx, d.vy) > 1.2) {
            startInertia(d.vx, d.vy);
          }
        } else if (!d.startedOnBuilding) {
          // Clean empty ground tap: dismiss radial ring, spawn golden ripple, check double-tap zoom
          setRingBuildingId(null);
          spawnTapRipple(e.clientX, e.clientY);
          const nowT = performance.now();
          const prev = lastTapRef.current;
          if (prev && nowT - prev.time < 300 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 28) {
            lastTapRef.current = null;
            const rect = viewportRef.current?.getBoundingClientRect();
            const c = camRef.current;
            const vwCur = rect?.width || 390;
            const vhCur = rect?.height || 620;
            const tapWorldX = c.x + (e.clientX - (rect?.left || 0) - vwCur / 2) / c.zoom;
            const tapWorldY = c.y + (e.clientY - (rect?.top || 0) - vhCur / 2) / c.zoom;
            const targetZ = c.zoom < 0.85 ? 1.06 : 0.60;
            jumpCamera(tapWorldX, tapWorldY, targetZ);
          } else {
            lastTapRef.current = { time: nowT, x: e.clientX, y: e.clientY };
          }
        }
      }
      panDragRef.current = null;
    }
  };

  const now = Date.now();
  const currentQuest = useMemo(() => CHAPTER_QUESTS.find((q) => !state.completedQuests.includes(q.id)) || null, [state.completedQuests]);
  const questReady = currentQuest ? currentQuest.check(state) : false;
  const questProg = currentQuest?.progress ? currentQuest.progress(state) : null;
  const activeUpgrades = useMemo(
    () => BUILDING_LIST.filter((b) => state.buildings[b.id]?.upgradeEndAt !== null && (state.buildings[b.id]?.upgradeEndAt ?? 0) > now),
    [state.buildings, now]
  );
  const resIconMap: Record<Exclude<ResourceType, 'eunbyeong'>, string> = { rice: 'icon_rice', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };

  const nextRecommendedPlot = useMemo<BuildingId>(() => {
    const gwanaLv = state.buildings.gwana.level;
    for (const id of RECOMMENDED_BUILD_ORDER) {
      const def = BUILDING_LIST.find((b) => b.id === id);
      if (def && state.buildings[id].level === 0 && gwanaLv >= def.unlockTownLevel) return id;
    }
    return 'gwana';
  }, [state.buildings]);

  const handleBuilderMedallionTap = () => {
    if (activeUpgrades.length > 0) {
      const target = activeUpgrades[0];
      const pos = TOWN_POSITIONS[target.id];
      jumpCamera(pos.x, pos.y, 0.80, target.id);
    } else {
      const pos = TOWN_POSITIONS[nextRecommendedPlot];
      jumpCamera(pos.x, pos.y, 0.80, nextRecommendedPlot);
    }
  };

  const handleMainQuestTap = () => {
    sound.tap();
    onOpenQuests();
  };

  const totalWounded = (state.troops.infantry?.injured || 0) + (state.troops.archer?.injured || 0) + (state.troops.cavalry?.injured || 0);
  const readyHarvestBuildings = useMemo(() => {
    return BUILDING_LIST.filter((def) => {
      if (!def.produces) return false;
      const bs = state.buildings[def.id];
      return Boolean(bs && bs.level > 0 && bs.pendingCollect >= 5);
    });
  }, [state.buildings]);

  const handleHarvestAll = () => {
    if (readyHarvestBuildings.length === 0) return;
    const harvestedResources: string[] = [];
    readyHarvestBuildings.forEach((def, idx) => {
      const bs = state.buildings[def.id];
      if (!def.produces || !bs || bs.pendingCollect < 5) return;
      harvestedResources.push(def.produces);
      triggerHarvest(def.id, TOWN_POSITIONS[def.id], Math.floor(bs.pendingCollect), def.produces, idx);
    });
    if (harvestedResources.length > 0 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('goryeo:resource-pop', { detail: { resources: harvestedResources } }));
    }
  };

  const smartNextStep = useMemo(() => {
    if (currentQuest && questReady) {
      return {
        badge: '보상 수령',
        label: currentQuest.title,
        ready: true,
        action: () => {
          sound.victory();
          onClaimQuest(currentQuest.id);
        },
      };
    }
    if (readyHarvestBuildings.length > 0) {
      return {
        badge: '추천 목표',
        label: '영지 자원 수확 (' + readyHarvestBuildings.length + '곳)',
        ready: true,
        action: handleHarvestAll,
      };
    }
    const gwanaBs = state.buildings.gwana;
    const gwanaUpgrading = Boolean(gwanaBs.upgradeEndAt && gwanaBs.upgradeEndAt > now);
    if (!gwanaUpgrading) {
      const cost = getBuildingUpgradeCost('gwana', gwanaBs.level);
      const canAfford =
        state.resources.rice >= (cost.rice || 0) &&
        state.resources.wood >= (cost.wood || 0) &&
        state.resources.stone >= (cost.stone || 0) &&
        state.resources.iron >= (cost.iron || 0);
      if (canAfford) {
        return {
          badge: '추천 목표',
          label: '관아 Lv.' + (gwanaBs.level + 1) + ' 승급',
          ready: false,
          action: () => {
            sound.tap();
            jumpCamera(TOWN_POSITIONS.gwana.x, TOWN_POSITIONS.gwana.y, 0.84, 'gwana');
            onSelectBuilding('gwana');
          },
        };
      }
    }
    if (currentQuest) {
      return {
        badge: '추천 목표',
        label: currentQuest.title + (questProg ? ' (' + questProg.current + '/' + questProg.target + ')' : ''),
        ready: false,
        action: handleMainQuestTap,
      };
    }
    if (state.buildings.barracks.level > 0) {
      return {
        badge: '추천 목표',
        label: '신보군 병력 훈련',
        ready: false,
        action: () => {
          sound.tap();
          onOpenTraining('infantry');
        },
      };
    }
    return {
      badge: '추천 목표',
      label: '정벌 관문 도전',
      ready: false,
      action: () => {
        sound.tap();
        onSwitchTab('conquest');
      },
    };
  }, [currentQuest, questReady, questProg, readyHarvestBuildings, state.buildings, state.resources, now]);

  const triggerHarvest = (
    bId: BuildingId,
    pos: { x: number; y: number },
    amount: number,
    resource: Exclude<ResourceType, 'eunbyeong'>,
    comboIndex = 0,
    clientX?: number,
    clientY?: number
  ) => {
    sound.harvestChime(comboIndex);
    playCoinChime();
    onCollectBuilding(bId);
    const id = effectIdRef.current++;
    setHarvestEffects((prev) => [...prev, { id, x: pos.x, y: pos.y, amount, resource }]);
    window.setTimeout(() => setHarvestEffects((prev) => prev.filter((e) => e.id !== id)), 950);

    // Spawn 3 flying resource particles arcing to the top resource bar!
    const rect = viewportRef.current?.getBoundingClientRect();
    if (rect) {
      const c = camRef.current;
      const sx = clientX !== undefined ? clientX - rect.left : rect.width / 2 + (pos.x - c.x) * c.zoom;
      const sy = clientY !== undefined ? clientY - rect.top : rect.height / 2 + (pos.y - c.y) * c.zoom;
      const targetXMap: Record<Exclude<ResourceType, 'eunbyeong'>, number> = {
        rice: rect.width * 0.20,
        wood: rect.width * 0.42,
        stone: rect.width * 0.64,
        iron: rect.width * 0.84,
      };
      const txHud = targetXMap[resource];
      const tyHud = 8;
      const newParts = [0, 1, 2].map((i) => ({
        id: effectIdRef.current++,
        x: sx + (i - 1) * 10,
        y: sy + (i === 1 ? -6 : 4),
        dx: txHud - sx + (i - 1) * 8,
        dy: tyHud - sy,
        assetKey: resIconMap[resource],
      }));
      setFlyParticles((prev) => [...prev.slice(-15), ...newParts]);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('goryeo:resource-pop', { detail: { resources: [resource] } }));
      }
      const pIds = new Set(newParts.map((p) => p.id));
      window.setTimeout(() => setFlyParticles((prev) => prev.filter((p) => !pIds.has(p.id))), 660);
    }
  };

  // Tap handler for any building (opens Kingshot Radial Ring for built buildings, compact Build Confirm bubble for Lv.0!)
  const handleBuildingTap = (bId: BuildingId) => {
    if (performance.now() < suppressClickUntilRef.current) return;
    const bs = state.buildings[bId];
    const def = BUILDINGS[bId];
    if (bs.level === 0 && state.buildings.gwana.level < def.unlockTownLevel) {
      sound.tap();
      onSelectBuilding(bId);
      return;
    }
    if (ringBuildingId === bId) {
      // Second tap on same building opens full details
      setRingBuildingId(null);
      sound.tap();
      onSelectBuilding(bId);
      return;
    }
    sound.ringOpen();
    setRingBuildingId(bId);
    const pos = TOWN_POSITIONS[bId];
    const targetZ = Math.max(camRef.current.zoom, 0.78);
    setSmoothCam(true);
    setCam(clampCam(pos.x, pos.y + 24, targetZ));
    if (smoothTimerRef.current) window.clearTimeout(smoothTimerRef.current);
    smoothTimerRef.current = window.setTimeout(() => setSmoothCam(false), 420);
  };

  const vw = viewportRef.current?.clientWidth || 390;
  const vh = viewportRef.current?.clientHeight || 620;
  const tx = vw / 2 - cam.x * cam.zoom;
  const ty = vh / 2 - cam.y * cam.zoom;
  const wallState = state.buildings.wall;
  const wallLv = wallState?.level ?? 0;
  const wallUpgrading = Boolean(wallState?.upgradeEndAt && wallState.upgradeEndAt > now);
  const wallLabel = wallLv >= 3 ? '석축 성벽' : wallLv >= 1 ? '목책 방벽' : '본진 방어';
  const builtCount = getBuiltCount(state);
  const edictReady = Object.values(state.edictCooldowns).every((cd) => cd <= now);
  const supplyState = state.storehouseSupply || { sessionStartedAt: now, claimedIndices: [] };
  const supplyElapsedSec = Math.max(0, Math.floor((now - supplyState.sessionStartedAt) / 1000));
  const supplyReadyCount = STOREHOUSE_SUPPLY_MILESTONES.filter(
    (m) => !supplyState.claimedIndices.includes(m.index) && supplyElapsedSec >= m.delaySec
  ).length;
  const nextSupplyMilestone = STOREHOUSE_SUPPLY_MILESTONES.find(
    (m) => !supplyState.claimedIndices.includes(m.index)
  );

  return (
    <div
      ref={viewportRef}
      onPointerDown={onMapPointerDown}
      onPointerMove={onMapPointerMove}
      onPointerUp={onMapPointerUp}
      onPointerCancel={onMapPointerUp}
      onWheel={(e) => setCam((p) => clampCam(p.x, p.y, p.zoom * (e.deltaY > 0 ? 0.92 : 1.08)))}
      className="relative w-full h-full overflow-hidden select-none touch-none bg-[#538436] cursor-grab active:cursor-grabbing"
    >
      {/* ============================================================
          SEAMLESS 1080 x 1520 4-DIRECTIONAL WILDERNESS VALLEY + LIVE COMBAT WORLD
         ============================================================ */}
      <div
        className={'absolute top-0 left-0 origin-top-left will-change-transform ' + (smoothCam ? 'transition-transform duration-400 ease-out' : '')}
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transform: 'translate3d(' + tx + 'px, ' + ty + 'px, 0) scale(' + cam.zoom + ')',
        }}
      >
        {/* UNIFIED SCENIC BACKGROUND: Pure wall-less Kingdom Rush pine valley covering BOTH town & battle! */}
        <AssetImg
          assetKey="bg_open_wilderness_valley"
          alt="개경 순수 황무지 계곡"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover"
        />

        {/* UPPER 1080 x 900: OPEN WILDERNESS TOWN CLEARING */}
        <div className="relative w-full" style={{ height: TOWN_H }}>
          {/* v27 Walking Goryeo Villagers with Live Mood Bubbles & 1-Tap Cheer Interaction */}
          {VILLAGER_ROUTES.map((v, idx) => {
            const p = sampleRoute(v.points, clock * v.speed + v.phase);
            const bob = Math.abs(Math.sin(clock * 7 + v.id)) * 3.5;
            const quoteCycle = Math.floor((clock + idx * 3.1) / 6.5);
            const quotePhase = (clock + idx * 3.1) % 6.5;
            const showBubble = idx < 4 && quotePhase < 3.4;
            const liveQuotes: string[] = [
              state.morale >= 70 ? '배불러서 힘난다!' : '성주님 만세!',
              state.buildings.gwana.level >= 2 ? '관아가 웅장해졌어' : '고려 만세!',
              v.carry === 'wood'
                ? '목재를 나르는 중'
                : v.carry === 'grain'
                ? '미곡을 나르는 중'
                : v.carry === 'herb'
                ? '약초를 나르는 중'
                : v.carry === 'stone'
                ? '석재를 나르는 중'
                : '철광을 나르는 중',
              state.buildings.hyeminguk.level > 0 ? '혜민국 덕분에 든든하오' : '성주님 만세!',
            ];
            const quoteText = liveQuotes[(quoteCycle + idx) % liveQuotes.length];
            return (
              <button
                key={v.id}
                type="button"
                data-testid={'town-villager-' + v.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTapVillager(v.id, p.x, p.y);
                }}
                className="pointer-events-auto absolute z-15 min-w-[44px] min-h-[44px] flex items-end justify-center bg-transparent border-0 p-0 cursor-pointer active:scale-110 transition-transform"
                style={{ left: p.x, top: p.y, transform: 'translate(-50%, -85%)' }}
                title="백성 격려 (민심 +1%)"
              >
                {showBubble && (
                  <div
                    data-testid={'town-villager-bubble-' + v.id}
                    className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#fff9e6]/95 border-[1.5px] border-[#4a280a] text-[10px] font-black text-[#3b2008] whitespace-nowrap shadow-md"
                  >
                    {quoteText}
                    <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-[#fff9e6] border-r-[1.5px] border-b-[1.5px] border-[#4a280a] rotate-45" />
                  </div>
                )}
                <div className="relative flex flex-col items-center">
                  <div
                    className="relative"
                    style={{ transform: `translateY(${-bob}px) scaleX(${p.facingLeft ? -1 : 1})` }}
                  >
                    <AssetImg
                      assetKey="unit_villager"
                      alt="고려 백성"
                      className="w-11 h-11 object-contain drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]"
                    />
                    {v.carry !== 'none' && (
                      <div className="absolute -right-1.5 bottom-2.5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">
                        <VillagerBundleSvg carry={v.carry} />
                      </div>
                    )}
                  </div>
                  <div className="-mt-1.5 w-6 h-2 rounded-full bg-black/30" />
                </div>
              </button>
            );
          })}

          {/* Floating Villager Cheer Heart & Morale +1% Pops */}
          {villagerPops.map((pop) => (
            <div
              key={pop.id}
              data-testid="villager-cheer-pop"
              className="pointer-events-none absolute z-50 animate-ks-heart-pop"
              style={{ left: pop.x, top: pop.y - 46 }}
            >
              <div className="px-2.5 py-1 rounded-full bg-gradient-to-b from-[#ff7a8a] to-[#c92a42] border-2 border-[#fff4d6] shadow-lg flex items-center gap-1 whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 text-[#ffe680] fill-[#ffe680]" />
                <span className="text-[10.5px] font-black text-[#fff9eb]">민심 +1%</span>
              </div>
            </div>
          ))}

          {/* 13 Town Buildings */}
          {BUILDING_LIST.filter((b) => b.id !== 'wall').map((b) => {
            const bs = state.buildings[b.id];
            const pos = TOWN_POSITIONS[b.id];
            const isUnbuilt = bs.level === 0;
            const isUnlocked = state.buildings.gwana.level >= b.unlockTownLevel;
            const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
            const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
            const pct = isUpgrading && bs.upgradeTotalSec > 0 ? Math.min(100, Math.max(6, Math.round(((bs.upgradeTotalSec - remSec) / bs.upgradeTotalSec) * 100))) : 0;
            const canCollect = !isUnbuilt && b.produces && bs.pendingCollect >= 5;
            const isHighlighted = highlightBuildingId === b.id;
            const canUpgrade = (() => {
              if (isUnbuilt || isUpgrading || bs.level >= b.maxLevel) return false;
              if (b.id !== 'gwana' && bs.level >= state.buildings.gwana.level) return false;
              const cost = getBuildingUpgradeCost(b.id, bs.level);
              return (
                state.resources.rice >= (cost.rice || 0) &&
                state.resources.wood >= (cost.wood || 0) &&
                state.resources.stone >= (cost.stone || 0) &&
                state.resources.iron >= (cost.iron || 0)
              );
            })();

            return (
              <div
                key={b.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: pos.x, top: pos.y, zIndex: isHighlighted ? 45 : Math.round(pos.y / 10) }}
              >
                {/* Golden Bouncing Quest / Builder Pointer Arrow */}
                {isHighlighted && (
                  <div className="pointer-events-none absolute -top-14 left-1/2 z-50 animate-quest-arrow flex flex-col items-center">
                    <div className="px-2.5 py-0.5 rounded-full ks-btn-gold text-[10px] font-black whitespace-nowrap shadow-lg mb-0.5">
                      여기를 터치!
                    </div>
                    <div className="w-8 h-8 rounded-full ks-btn-gold flex items-center justify-center shadow-xl">
                      <ChevronDown className="w-5 h-5 text-[#361c04] stroke-[3]" />
                    </div>
                  </div>
                )}

                {/* Kingshot Floating Tappable & Swipe-to-Harvest Resource Bubble */}
                {canCollect && b.produces && (
                  <button
                    data-harvest-building={b.id}
                    onClick={(e) => { e.stopPropagation(); if (performance.now() < suppressClickUntilRef.current) return; triggerHarvest(b.id, pos, Math.floor(bs.pendingCollect), b.produces!, 0, e.clientX, e.clientY); }}
                    className="absolute -top-11 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 pl-1.5 pr-2.5 py-1 rounded-full bg-gradient-to-b from-[#fff5cf] to-[#ffd45c] border-[2.5px] border-[#4e2809] shadow-[0_4px_0_#3b1d06,0_6px_12px_rgba(0,0,0,0.4)] text-[#361c04] text-[11px] font-black animate-comic-bounce active:scale-90 cursor-pointer whitespace-nowrap"
                  >
                    <AssetImg assetKey="ui_harvest_crate" alt="수확" className="w-5 h-5 object-contain shrink-0" />
                    <AssetImg assetKey={resIconMap[b.produces]} alt={b.produces} className="w-4 h-4 object-contain shrink-0 -ml-1" />
                    <span>+{formatNum(bs.pendingCollect)}</span>
                  </button>
                )}

                <button
                  data-town-building={b.id}
                  onClick={() => handleBuildingTap(b.id)}
                  className="group relative flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
                >
                  <div className="relative flex items-center justify-center" style={{ width: Math.round(114 * pos.scale), height: Math.round(114 * pos.scale) }}>
                    {isUnbuilt ? (
                      isUpgrading ? (
                        <AssetImg assetKey="ui_plot_signpost" alt={b.name} className="w-4/5 h-4/5 object-contain opacity-80 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]" />
                      ) : isUnlocked ? (
                        <div className="relative w-full h-full flex items-center justify-center">
                          <AssetImg assetKey="ui_plot_signpost" alt={b.name + ' 건설 부지'} className="w-[74%] h-[74%] object-contain drop-shadow-[0_6px_7px_rgba(0,0,0,0.45)] animate-comic-bounce" />
                          <span className="absolute top-1.5 right-2.5 px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black shadow">건설</span>
                        </div>
                      ) : (
                        <AssetImg assetKey="ui_plot_wilderness" alt="미개척 황무지" className="w-[76%] h-[76%] object-contain opacity-90 drop-shadow-[0_5px_6px_rgba(0,0,0,0.4)]" />
                      )
                    ) : (
                      <>
                        {b.id === 'gwana' && getTruegoldBonuses(state).gwanaTier > 0 && (
                          <div
                            data-testid="town-gwana-truegold-badge"
                            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#fff3a8] via-[#f5b82e] to-[#b8660a] border-2 border-[#5c2e04] text-[9.5px] font-black text-[#2e1603] shadow-[0_2px_6px_rgba(0,0,0,0.5)] whitespace-nowrap"
                          >
                            진금 {getTruegoldBonuses(state).gwanaTier}단
                          </div>
                        )}
                        {b.id === 'gwana' && (() => {
                          const skin = getActiveCastleSkin(state.activeCastleSkin);
                          if (skin.buffPercent <= 0) return null;
                          return (
                            <>
                              <div
                                data-castle-skin-aura={skin.id}
                                className="pointer-events-none absolute left-1/2 top-[56%] w-[154px] h-[94px] rounded-full animate-ks-skin-aura"
                                style={{
                                  background: `radial-gradient(ellipse at center, ${skin.auraColor} 0%, rgba(0,0,0,0) 72%)`,
                                  border: `2.5px solid ${skin.ringColor}`,
                                  boxShadow: `0 0 22px ${skin.auraColor}, inset 0 0 14px ${skin.auraColor}`,
                                }}
                              />
                              <span
                                data-testid="gwana-skin-badge"
                                className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-full text-[9px] font-black whitespace-nowrap shadow-md border"
                                style={{
                                  background: skin.id === 'celadon_palace'
                                    ? 'linear-gradient(180deg, #42c9b2 0%, #1c7c6d 100%)'
                                    : 'linear-gradient(180deg, #ffe27a 0%, #c87b0b 100%)',
                                  borderColor: skin.ringColor,
                                  color: skin.id === 'celadon_palace' ? '#ffffff' : '#331702',
                                }}
                              >
                                {skin.badgeText}
                              </span>
                            </>
                          );
                        })()}
                        <AssetImg assetKey={b.assetKey} alt={b.name} className={'relative z-10 w-full h-full object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.5)] ' + (isUpgrading ? 'opacity-85' : '')} />
                        {/* v30 Subtle Pulsing Emerald Upgradeable Cue */}
                        {canUpgrade && (
                          <span
                            data-testid={`building-upgrade-cue-${b.id}`}
                            className="pointer-events-none absolute -top-1 -right-1 z-30 w-6 h-6 rounded-full bg-gradient-to-b from-[#45e86c] to-[#178a35] border-2 border-[#f2ffe8] shadow-[0_0_12px_rgba(69,232,108,0.85)] flex items-center justify-center animate-bounce"
                            title="승급 가능"
                          >
                            <ArrowUp className="w-3.5 h-3.5 text-white stroke-[3]" />
                          </span>
                        )}
                      </>
                    )}

                    {/* v33 On-Map Construction/Upgrade Progress Bar + 44px 1-Tap 무료 완료 / 가속 Pill */}
                    {isUpgrading && (() => {
                      const canFreeFinish = remSec <= 300;
                      return (
                        <div
                          data-testid={'building-onmap-progress-' + b.id}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 pointer-events-auto"
                        >
                          <div className="w-[114px] px-2 py-1 rounded-xl bg-gradient-to-b from-[#5a3519]/95 to-[#3b200c]/95 border-2 border-[#ffd95e] shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
                            <div className="flex items-center justify-between text-[9.5px] font-black text-[#fff3cc] leading-none mb-1 tabular-nums">
                              <span className="text-[#ffe478]">{isUnbuilt ? '신축' : '승급'} {pct}%</span>
                              <span>{formatSec(remSec)}</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#210f04] border border-[#8f5d2b]/70 overflow-hidden">
                              <div
                                className={
                                  'h-full rounded-full transition-all duration-300 ' +
                                  (canFreeFinish
                                    ? 'bg-gradient-to-r from-[#27b54c] to-[#74f595]'
                                    : 'bg-gradient-to-r from-[#f09318] to-[#ffe66d]')
                                }
                                style={{ width: pct + '%' }}
                              />
                            </div>
                          </div>
                          <span
                            role="button"
                            tabIndex={0}
                            data-testid={'building-speedup-' + b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.tap();
                              if (canFreeFinish) {
                                onSpeedupBuilding(b.id, 'free');
                              } else {
                                onSpeedupBuilding(b.id, (state.bag.speedup_1m || 0) > 0 ? 'item1m' : 'alliance');
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                sound.tap();
                                if (canFreeFinish) {
                                  onSpeedupBuilding(b.id, 'free');
                                } else {
                                  onSpeedupBuilding(b.id, (state.bag.speedup_1m || 0) > 0 ? 'item1m' : 'alliance');
                                }
                              }
                            }}
                            className={
                              'min-h-[44px] px-3 rounded-xl text-[10.5px] font-black flex items-center gap-1 whitespace-nowrap shadow-lg cursor-pointer active:scale-95 transition-transform ' +
                              (canFreeFinish
                                ? 'ks-btn-green animate-ks-free-glow'
                                : 'ks-btn-gold text-[#331a04]')
                            }
                          >
                            <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
                            <span>{canFreeFinish ? '무료 완료' : '가속'}</span>
                          </span>
                        </div>
                      );
                    })()}

                    {/* LIVE CONSTRUCTION JUICE: Wooden Scaffolding + Rising Dust Puffs + Hammering Worker */}
                    {isUpgrading && (
                      <>
                        <div className="pointer-events-none absolute inset-2 rounded-xl border-[3px] border-dashed border-[#ffd95e]/90 bg-[#4a2b13]/25">
                          <div className="absolute inset-x-1 top-1/2 h-[3px] bg-[#b57a3c]/85 -rotate-6" />
                          <div className="absolute inset-y-1 left-2 w-[3px] bg-[#8f5623]/90" />
                          <div className="absolute inset-y-1 right-2 w-[3px] bg-[#8f5623]/90" />
                        </div>
                        {/* Rising Dust Puffs */}
                        <span className="pointer-events-none absolute bottom-3 left-4 w-4 h-4 rounded-full bg-[#f5e7c8]/85 animate-dust-rise" style={{ ['--dx' as string]: '-8px' }} />
                        <span className="pointer-events-none absolute bottom-4 right-5 w-5 h-5 rounded-full bg-[#f5e7c8]/80 animate-dust-rise" style={{ animationDelay: '0.45s', ['--dx' as string]: '10px' }} />
                        <span className="pointer-events-none absolute bottom-2 left-1/2 w-3.5 h-3.5 rounded-full bg-[#ffe6a8]/80 animate-dust-rise" style={{ animationDelay: '0.85s', ['--dx' as string]: '4px' }} />
                        {/* Little Cartoon Worker Hammering */}
                        <div className="pointer-events-none absolute -bottom-1 -right-2 flex items-end">
                          <AssetImg assetKey="unit_villager" alt="목수" className="w-10 h-10 object-contain drop-shadow" />
                          <div className="-ml-5 -mb-0.5 animate-hammer-swing">
                            <AssetImg assetKey="ui_builder_hammer" alt="망치" className="w-7 h-7 object-contain drop-shadow" />
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {isUnbuilt && !isUpgrading ? (
                    isUnlocked ? (
                      <div className="-mt-2 px-2.5 py-0.5 rounded-full bg-[#5a3618]/92 border-2 border-[#ffd95e] text-[11px] font-black text-[#fff3d1] flex items-center gap-1 whitespace-nowrap shadow-md">
                        <span className="text-[#ffd95e]">+</span><span>{b.name}</span>
                      </div>
                    ) : (
                      <div className="-mt-2 px-2 py-0.5 rounded-full bg-[#2c1a0c]/85 border border-[#8f6439] text-[10px] font-bold text-[#d4b896] whitespace-nowrap">
                        관아 Lv.{b.unlockTownLevel} 개방
                      </div>
                    )
                  ) : ringBuildingId !== b.id ? (
                    <div className="-mt-1.5 px-2.5 py-0.5 rounded-full ks-wood-bar text-[11px] font-black text-[#fff5dc] flex items-center gap-1 whitespace-nowrap">
                      <span>{b.name}</span>
                      <span className="text-[#ffd95e]">{isUnbuilt ? '신축' : 'Lv.' + bs.level}</span>
                    </div>
                  ) : null}


                </button>
              </div>
            );
          })}

          {/* BUILDABLE VALLEY DEFENSE WALL (Starts COMPLETELY OPEN — no wall! Build Palisade -> Fortress Wall later!) */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: TOWN_POSITIONS.wall.x, top: TOWN_POSITIONS.wall.y, zIndex: highlightBuildingId === 'wall' ? 45 : 35 }}
          >
            {highlightBuildingId === 'wall' && (
              <div className="pointer-events-none absolute -top-14 left-1/2 z-50 animate-quest-arrow flex flex-col items-center">
                <div className="px-2.5 py-0.5 rounded-full ks-btn-gold text-[10px] font-black whitespace-nowrap shadow-lg mb-0.5">
                  방벽 건설!
                </div>
                <div className="w-8 h-8 rounded-full ks-btn-gold flex items-center justify-center shadow-xl">
                  <ChevronDown className="w-5 h-5 text-[#361c04] stroke-[3]" />
                </div>
              </div>
            )}

            <button
              data-town-building="wall"
              onClick={() => handleBuildingTap('wall')}
              className="group relative flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
            >
              {wallLv === 0 ? (
                <>
                  <div className="relative flex items-center justify-center w-[150px] h-[72px]">
                    <AssetImg
                      assetKey="ui_plot_signpost"
                      alt="방벽 건설 터"
                      className="w-16 h-16 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)] animate-comic-bounce"
                    />
                    {wallUpgrading ? (
                      <>
                        <span className="pointer-events-none absolute bottom-1 left-6 w-4 h-4 rounded-full bg-[#f5e7c8]/85 animate-dust-rise" />
                        <div className="pointer-events-none absolute right-2 bottom-0 flex items-end">
                          <AssetImg assetKey="unit_villager" alt="목수" className="w-9 h-9 object-contain" />
                          <div className="-ml-4 animate-hammer-swing">
                            <AssetImg assetKey="ui_builder_hammer" alt="망치" className="w-6 h-6 object-contain" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="absolute -top-1 right-4 px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black shadow">방벽 건설</span>
                    )}
                  </div>
                  <div className="-mt-2 px-3 py-0.5 rounded-full bg-[#5a3618]/92 border-2 border-[#ffd95e] text-[11px] font-black text-[#fff3d1] flex items-center gap-1 whitespace-nowrap shadow-md">
                    <Shield className="w-3.5 h-3.5 text-[#ffd95e]" />
                    <span>{wallUpgrading ? '목책 방벽 신축중...' : '계곡 방벽 건설 터'}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative flex items-center justify-center" style={{ width: wallLv >= 3 ? 620 : 540, height: wallLv >= 3 ? 132 : 112 }}>
                    <AssetImg
                      assetKey={wallLv >= 3 ? 'building_wall_fortress' : 'building_wall_palisade'}
                      alt={wallLv >= 3 ? '개경 석축 성벽' : '목책 방벽'}
                      className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)]"
                    />
                    {wallUpgrading && (
                      <div className="pointer-events-none absolute right-14 bottom-2 flex items-end">
                        <span className="w-5 h-5 rounded-full bg-[#f5e7c8]/85 animate-dust-rise mr-2" />
                        <AssetImg assetKey="unit_villager" alt="목수" className="w-11 h-11 object-contain" />
                        <div className="-ml-5 animate-hammer-swing">
                          <AssetImg assetKey="ui_builder_hammer" alt="망치" className="w-8 h-8 object-contain" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="-mt-3 px-3 py-0.5 rounded-full ks-ribbon text-[11px] font-black flex items-center gap-1.5 shadow-lg">
                    <Shield className="w-3.5 h-3.5 text-[#ffd95e]" />
                    <span>{wallLv >= 3 ? '개경 석축 성벽' : '목책 방벽'}</span>
                    <span className="text-[#ffd95e]">Lv.{wallLv}</span>
                  </div>
                </>
              )}
            </button>
          </div>


          {/* ============================================================
              KINGSHOT ICONIC RADIAL ACTION RING (Built Buildings) &
              COMPACT FLOATING BUILD CONFIRM BUBBLE (Lv.0 Wilderness Plots)
             ============================================================ */}
          {ringBuildingId && (() => {
            const b = BUILDINGS[ringBuildingId];
            const bs = state.buildings[ringBuildingId];
            const pos = TOWN_POSITIONS[ringBuildingId];
            if (!b || !bs || !pos) return null;
            const isUnbuilt = bs.level === 0;
            const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
            const canCollect = !isUnbuilt && b.produces && bs.pendingCollect >= 5;
            const cost = getBuildingUpgradeCost(ringBuildingId, bs.level);
            const canAffordUpgrade =
              state.resources.rice >= cost.rice &&
              state.resources.wood >= cost.wood &&
              state.resources.stone >= cost.stone &&
              state.resources.iron >= cost.iron &&
              state.resources.eunbyeong >= cost.eunbyeong;
            const isMax = bs.level >= b.maxLevel;

            if (isUnbuilt && !isUpgrading) {
              const costEntries: { key: string; val: number }[] = [];
              if (cost.wood > 0) costEntries.push({ key: 'icon_wood', val: cost.wood });
              if (cost.rice > 0) costEntries.push({ key: 'icon_rice', val: cost.rice });
              if (cost.stone > 0) costEntries.push({ key: 'icon_stone', val: cost.stone });
              if (cost.iron > 0) costEntries.push({ key: 'icon_iron', val: cost.iron });
              return (
                <div
                  data-radial-ring="true"
                  className="absolute z-[58]"
                  style={{ left: pos.x, top: pos.y }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {/* Golden Pulsing Ground Selection Ring */}
                  <div className="pointer-events-none absolute left-0 top-0 w-36 h-20 rounded-full border-[3.5px] border-[#ffd95e] shadow-[0_0_20px_rgba(255,217,94,0.8)] animate-ks-radial-pulse" />
                  {/* Compact Kingshot Floating Build Confirm Bubble */}
                  <div
                    className="absolute left-0 -top-[92px] min-w-[216px] ks-panel rounded-2xl p-2.5 flex flex-col items-center gap-1.5 shadow-2xl animate-ks-radial-pop"
                  >
                    <div className="flex items-center gap-1.5 w-full justify-between px-0.5">
                      <span className="text-[13px] font-black text-[#2d1b0e] truncate">{b.name} 개척</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-[#3e2412] text-[#ffd95e] text-[10px] font-black">
                        {formatSec(b.initialBuildSec || 4)}
                      </span>
                    </div>
                    <div className="flex items-center justify-center flex-wrap gap-1.5">
                      {costEntries.map((ce) => (
                        <span key={ce.key} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-[#e7d4ad] border border-[#b58d52] text-[11px] font-black text-[#2d1b0e]">
                          <AssetImg assetKey={ce.key} alt="" className="w-3.5 h-3.5 object-contain" />
                          {formatNum(ce.val)}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 w-full mt-0.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.tap();
                          setRingBuildingId(null);
                          onSelectBuilding(ringBuildingId);
                        }}
                        className="px-2.5 py-1.5 rounded-xl ks-btn-wood text-[11px] font-black cursor-pointer"
                      >
                        상세
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canAffordUpgrade) {
                            onUpgradeBuilding(ringBuildingId);
                            setRingBuildingId(null);
                          } else {
                            sound.tap();
                            setRingBuildingId(null);
                            onSelectBuilding(ringBuildingId);
                          }
                        }}
                        className={'flex-1 py-1.5 rounded-xl text-[12px] font-black cursor-pointer ' + (canAffordUpgrade ? 'ks-btn-green' : 'ks-btn-gold')}
                      >
                        {canAffordUpgrade ? '건설 시작' : '자원 확인'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            // Context-specific 3rd radial action button
            const contextAction = (() => {
              if (canCollect && b.produces) {
                return {
                  label: '수확',
                  icon: <Coins className="w-6 h-6 text-[#361c04]" />,
                  btnClass: 'ks-radial-btn-gold text-[#361c04]',
                  onClick: () => {
                    triggerHarvest(ringBuildingId, pos, Math.floor(bs.pendingCollect), b.produces!);
                    setRingBuildingId(null);
                  },
                };
              }
              if (ringBuildingId === 'barracks' || ringBuildingId === 'archery' || ringBuildingId === 'stables') {
                const tc = ringBuildingId === 'barracks' ? 'infantry' : ringBuildingId === 'archery' ? 'archer' : 'cavalry';
                return {
                  label: '훈련',
                  icon: <Swords className="w-6 h-6 text-[#ffe8a3]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onOpenTraining(tc); },
                };
              }
              if (ringBuildingId === 'gukjagam') {
                return {
                  label: '연구',
                  icon: <BookOpen className="w-6 h-6 text-[#ffe8a3]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onOpenAcademy(); },
                };
              }
              if (ringBuildingId === 'gwana') {
                return {
                  label: '교서',
                  icon: <ScrollText className="w-6 h-6 text-[#ffe8a3]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onSelectBuilding('gwana'); },
                };
              }
              if (ringBuildingId === 'hyeminguk') {
                return {
                  label: '치료',
                  icon: <HeartPulse className="w-6 h-6 text-[#ff9f96]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onOpenHospital(); },
                };
              }
              if (ringBuildingId === 'gaekgwan') {
                return {
                  label: '모집',
                  icon: <Sparkles className="w-6 h-6 text-[#ffe8a3]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onOpenTavern(); },
                };
              }
              if (ringBuildingId === 'wall') {
                return {
                  label: '주둔',
                  icon: <Shield className="w-6 h-6 text-[#ffe8a3]" />,
                  btnClass: 'ks-radial-btn text-[#fff5dc]',
                  onClick: () => { sound.tap(); setRingBuildingId(null); onOpenGarrison(); },
                };
              }
              return {
                label: '배치',
                icon: <Users className="w-6 h-6 text-[#ffe8a3]" />,
                btnClass: 'ks-radial-btn text-[#fff5dc]',
                onClick: () => { sound.tap(); setRingBuildingId(null); onSelectBuilding(ringBuildingId); },
              };
            })();

            return (
              <div
                data-radial-ring="true"
                className="absolute z-[58]"
                style={{ left: pos.x, top: pos.y }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {/* Golden Pulsing Ground Halo Ring */}
                <div className="pointer-events-none absolute left-0 top-2 w-44 h-24 rounded-full border-[4px] border-[#ffd95e] bg-[#ffd95e]/15 shadow-[0_0_24px_rgba(255,217,94,0.85)] animate-ks-radial-pulse" />

                {/* Floating Building Title Header Pill above building */}
                <div
                  className="pointer-events-none absolute left-0 -top-[92px] px-3.5 py-1 rounded-full ks-wood-bar border-2 border-[#ffd95e] shadow-xl whitespace-nowrap flex items-center gap-1.5 animate-ks-radial-pop"
                >
                  <span className="text-[13px] font-black text-[#fff7df] game-outline-sm">{b.name}</span>
                  <span className="text-[13px] font-black text-[#ffd95e] game-outline-sm">Lv.{bs.level}</span>
                </div>

                {/* Curved Dotted Golden Arc Connecting Radial Buttons */}
                <svg className="pointer-events-none absolute -left-[120px] -top-[20px] w-[240px] h-[145px] overflow-visible" viewBox="-120 -20 240 145">
                  <path
                    d="M -86 52 Q 0 118 86 52"
                    fill="none"
                    stroke="rgba(255, 224, 112, 0.72)"
                    strokeWidth="3.5"
                    strokeDasharray="7 6"
                  />
                </svg>

                {/* Radial Button 1 (Left-Bottom): 상세 */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sound.tap();
                    setRingBuildingId(null);
                    onSelectBuilding(ringBuildingId);
                  }}
                  style={{ left: -86, top: 64, animationDelay: '0ms' }}
                  className="absolute w-[62px] h-[62px] rounded-full ks-radial-btn flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-ks-radial-pop"
                >
                  <Info className="w-6 h-6 text-[#ffe8a3] drop-shadow" />
                  <span className="text-[11px] font-black text-[#fff7df] game-outline-sm leading-none">상세</span>
                </button>

                {/* Radial Button 2 (Bottom-Center): 증축 or 가속 */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isUpgrading) {
                      if (state.bag.speedup_1m > 0) {
                        onSpeedupBuilding(ringBuildingId, 'item1m');
                      } else if (state.resources.eunbyeong >= 20) {
                        onSpeedupBuilding(ringBuildingId, 'eunbyeong');
                      } else {
                        setRingBuildingId(null);
                        onSelectBuilding(ringBuildingId);
                      }
                    } else if (!isMax && canAffordUpgrade) {
                      onUpgradeBuilding(ringBuildingId);
                      setRingBuildingId(null);
                    } else {
                      sound.tap();
                      setRingBuildingId(null);
                      onSelectBuilding(ringBuildingId);
                    }
                  }}
                  style={{ left: 0, top: 96, animationDelay: '45ms' }}
                  className={
                    'absolute w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-ks-radial-pop ' +
                    (isUpgrading
                      ? 'ks-radial-btn-gold'
                      : !isMax && canAffordUpgrade
                      ? 'ks-radial-btn-green'
                      : 'ks-radial-btn')
                  }
                >
                  {isUpgrading ? (
                    <>
                      <Zap className="w-6 h-6 text-[#361c04] fill-[#361c04]" />
                      <span className="text-[11px] font-black text-[#361c04] leading-none">가속</span>
                    </>
                  ) : (
                    <>
                      <ArrowUp className="w-6 h-6 text-white stroke-[3] drop-shadow" />
                      <span className="text-[11px] font-black text-white game-outline-sm leading-none">{isMax ? '최대' : '증축'}</span>
                    </>
                  )}
                  {!isUpgrading && !isMax && canAffordUpgrade && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#38e858] border-2 border-[#fff7df] flex items-center justify-center shadow-md animate-bounce">
                      <ArrowUp className="w-3 h-3 text-[#124219] stroke-[3.5]" />
                    </span>
                  )}
                </button>

                {/* Radial Button 3 (Right-Bottom): Context Action (훈련/연구/교서/수확/배치) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    contextAction.onClick();
                  }}
                  style={{ left: 86, top: 64, animationDelay: '90ms' }}
                  className={'absolute w-[62px] h-[62px] rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer animate-ks-radial-pop ' + contextAction.btnClass}
                >
                  {contextAction.icon}
                  <span className={'text-[11px] font-black leading-none ' + (canCollect ? 'text-[#361c04]' : 'text-[#fff7df] game-outline-sm')}>
                    {contextAction.label}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* v27 Golden Vertical Light Pillar + Radial Sparkles + Floating Lv.N 완공! Ribbon */}
          {buildBursts.map((bb) => (
            <div
              key={bb.id}
              data-testid="town-build-pillar-vfx"
              className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-1/2"
              style={{ left: bb.x, top: bb.y }}
            >
              {/* Golden Vertical Light Pillar */}
              <div
                className="absolute bottom-2 left-1/2 w-24 h-64 origin-bottom animate-ks-light-pillar rounded-t-full"
                style={{
                  background:
                    'linear-gradient(to top, rgba(255,224,102,0.92) 0%, rgba(255,204,64,0.52) 48%, rgba(255,244,185,0) 100%)',
                  boxShadow: '0 0 36px rgba(255,214,82,0.85)',
                }}
              />
              {/* Inner Bright Core Beam */}
              <div
                className="absolute bottom-2 left-1/2 w-10 h-56 origin-bottom animate-ks-light-pillar rounded-t-full"
                style={{
                  background:
                    'linear-gradient(to top, rgba(255,252,224,0.98) 0%, rgba(255,232,128,0.68) 55%, rgba(255,252,224,0) 100%)',
                }}
              />
              <div className="w-44 h-44 rounded-full bg-radial from-[#ffe787]/90 via-[#ffd042]/45 to-transparent animate-ping" />
              <svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-44 h-44 animate-spin"
                style={{ animationDuration: '3.6s' }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <polygon
                    key={i}
                    points="60,4 64,44 60,52 56,44"
                    fill="#ffe675"
                    opacity={i % 2 === 0 ? '0.95' : '0.65'}
                    transform={`rotate(${i * 30} 60 60)`}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 animate-harvest-float">
                <div className="px-4 py-1.5 rounded-full bg-gradient-to-b from-[#ffe885] via-[#f0ad26] to-[#b56606] text-xs font-black text-[#331702] whitespace-nowrap shadow-[0_4px_18px_rgba(255,208,66,0.9)] border-2 border-[#fff8dc] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#5c2c04]" />
                  <span>{bb.name} Lv.{bb.level} 완공!</span>
                </div>
                <div className="px-2.5 py-0.5 rounded-full bg-[#248732] border border-[#c7ffd0] text-[10.5px] font-black text-[#fffbe6] shadow-lg whitespace-nowrap">
                  전투력 +{bb.powerGain.toLocaleString()}
                </div>
              </div>
            </div>
          ))}

          {/* Floating Harvest Collection Feedback (+120 미곡) */}
          {harvestEffects.map((ef) => (
            <div key={ef.id} className="pointer-events-none absolute z-50 animate-harvest-float" style={{ left: ef.x, top: ef.y - 44 }}>
              <div className="flex items-center gap-1 px-3 py-1 rounded-full ks-btn-gold text-sm font-black shadow-lg border-2 border-[#fff5d6]">
                <AssetImg assetKey={resIconMap[ef.resource]} alt={ef.resource} className="w-4 h-4" />
                <span>+{formatNum(ef.amount)} {RESOURCE_LABEL_MAP[ef.resource]}</span>
              </div>
            </div>
          ))}
        </div>

        {/* LOWER 1080 x 620: TRANSPARENT LIVE NON-STOP VALLEY COMBAT CANVAS */}
        <div className="relative w-full" style={{ height: BATTLE_H }}>
          <canvas ref={canvasRef} width={WORLD_W} height={BATTLE_H} className="w-full h-full block" />
        </div>

        {/* v20 Day / Golden Dusk / Lantern-Lit Night Atmospheric Wash & Flickering Torch Pools */}
        {(() => {
          const atmo: TownAtmosphere = state.townAtmosphere || 'day';
          if (atmo === 'day') return null;
          const isNight = atmo === 'night';
          const builtFacilities = BUILDING_LIST.filter(
            (b) => b.id !== 'wall' && (state.buildings[b.id]?.level || 0) > 0
          );
          const bridgeTorches = [
            { id: 'bridge_l', x: 405, y: 892, r: isNight ? 135 : 95 },
            { id: 'bridge_c', x: 540, y: 902, r: isNight ? 175 : 115 },
            { id: 'bridge_r', x: 675, y: 892, r: isNight ? 135 : 95 },
          ];
          return (
            <div
              data-town-atmosphere={atmo}
              className="pointer-events-none absolute inset-0 z-[55] overflow-hidden"
            >
              {/* Atmospheric Tint Wash */}
              <div
                className="absolute inset-0 transition-opacity duration-500"
                style={{
                  background: isNight
                    ? 'linear-gradient(180deg, rgba(10,18,46,0.58) 0%, rgba(16,28,68,0.48) 52%, rgba(8,14,38,0.62) 100%)'
                    : 'linear-gradient(180deg, rgba(176,74,18,0.28) 0%, rgba(235,126,38,0.20) 48%, rgba(82,36,16,0.32) 100%)',
                }}
              />

              {/* Warm Golden Torch / Lantern Pools around 관아 & every built facility */}
              {builtFacilities.map((b, idx) => {
                const pos = TOWN_POSITIONS[b.id];
                const isGwana = b.id === 'gwana';
                const radius = isGwana ? (isNight ? 250 : 185) : isNight ? 155 : 115;
                return (
                  <div
                    key={'lantern_' + b.id}
                    className="absolute rounded-full animate-ks-torch"
                    style={{
                      left: pos.x,
                      top: pos.y + 8,
                      width: radius,
                      height: Math.round(radius * 0.78),
                      animationDelay: (idx * 0.37) % 2.4 + 's',
                      background: isNight
                        ? 'radial-gradient(ellipse at center, rgba(255,214,102,0.56) 0%, rgba(255,152,42,0.30) 42%, rgba(255,120,20,0) 74%)'
                        : 'radial-gradient(ellipse at center, rgba(255,210,112,0.36) 0%, rgba(255,146,48,0.16) 46%, rgba(255,120,20,0) 75%)',
                      mixBlendMode: 'screen',
                    }}
                  >
                    {/* Crisp flickering lantern flame point */}
                    <span
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                      style={{
                        width: isGwana ? 10 : 7,
                        height: isGwana ? 10 : 7,
                        background: '#fff5c4',
                        boxShadow: '0 0 12px 4px rgba(255, 196, 66, 0.9)',
                      }}
                    />
                  </div>
                );
              })}

              {/* Valley Battle Bridge Torches (especially vivid at Night!) */}
              {bridgeTorches.map((t, idx) => (
                <div
                  key={t.id}
                  className="absolute rounded-full animate-ks-torch"
                  style={{
                    left: t.x,
                    top: t.y,
                    width: t.r,
                    height: Math.round(t.r * 0.76),
                    animationDelay: (0.6 + idx * 0.5) + 's',
                    background: isNight
                      ? 'radial-gradient(ellipse at center, rgba(255,198,84,0.58) 0%, rgba(245,124,28,0.28) 44%, rgba(245,124,28,0) 75%)'
                      : 'radial-gradient(ellipse at center, rgba(255,196,90,0.32) 0%, rgba(245,124,28,0.14) 48%, rgba(245,124,28,0) 75%)',
                    mixBlendMode: 'screen',
                  }}
                >
                  <span
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#fff5c4]"
                    style={{ boxShadow: '0 0 10px 3px rgba(255, 178, 56, 0.9)' }}
                  />
                </div>
              ))}

              {/* v28 Softly Drifting Golden Fireflies across the Goryeo Valley */}
              {[
                { x: 220, y: 310, d: 0, s: 5 }, { x: 380, y: 245, d: 0.6, s: 4 },
                { x: 520, y: 360, d: 1.2, s: 6 }, { x: 670, y: 270, d: 1.9, s: 4 },
                { x: 810, y: 345, d: 0.4, s: 5 }, { x: 300, y: 495, d: 2.3, s: 5 },
                { x: 475, y: 530, d: 1.5, s: 4 }, { x: 620, y: 470, d: 2.8, s: 6 },
                { x: 760, y: 580, d: 0.9, s: 5 }, { x: 250, y: 710, d: 1.7, s: 4 },
                { x: 430, y: 760, d: 3.1, s: 5 }, { x: 590, y: 720, d: 2.1, s: 5 },
                { x: 740, y: 790, d: 0.3, s: 4 }, { x: 340, y: 980, d: 1.4, s: 5 },
                { x: 540, y: 1050, d: 2.6, s: 6 }, { x: 720, y: 1010, d: 0.8, s: 4 },
              ].map((f, idx) => (
                <div
                  key={'firefly_' + idx}
                  data-town-firefly="true"
                  className="absolute rounded-full animate-ks-firefly"
                  style={{
                    left: f.x,
                    top: f.y,
                    width: f.s,
                    height: f.s,
                    animationDelay: f.d + 's',
                    animationDuration: (3.8 + (idx % 4) * 0.75) + 's',
                    background: isNight ? '#fff3a8' : '#ffe082',
                    boxShadow: isNight
                      ? '0 0 12px 4px rgba(255, 224, 102, 0.92)'
                      : '0 0 9px 3px rgba(255, 198, 72, 0.75)',
                  }}
                />
              ))}
            </div>
          );
        })()}
      </div>


      {/* Kingshot Golden Ground Tap Ripples */}
      {tapRipples.map((r) => (
        <div
          key={r.id}
          className="pointer-events-none absolute z-[38] w-12 h-12 rounded-full border-[3px] border-[#ffd95e] shadow-[0_0_12px_rgba(255,217,94,0.9)] animate-ks-tap-ripple"
          style={{ left: r.x, top: r.y }}
        />
      ))}

      {/* Flying Resource Particles Arcing to Top Resource Bar */}
      {flyParticles.map((p) => (
        <div
          key={p.id}
          className="pointer-events-none absolute z-[45] w-6 h-6 -translate-x-1/2 -translate-y-1/2 animate-ks-fly-hud"
          style={{
            left: p.x,
            top: p.y,
            ['--fly-dx' as string]: p.dx + 'px',
            ['--fly-dy' as string]: p.dy + 'px',
          }}
        >
          <AssetImg assetKey={p.assetKey} alt="" className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]" />
        </div>
      ))}

      {/* Kingshot Translucent Golden Floating One-Hand Thumbstick (Spawns where thumb touches battle zone!) */}
      {floatingJoy.active && (
        <div
          data-floating-joystick="true"
          className="pointer-events-none absolute z-[42] -translate-x-1/2 -translate-y-1/2"
          style={{ left: floatingJoy.originX, top: floatingJoy.originY }}
        >
          <div className="relative w-[104px] h-[104px] rounded-full bg-[#2c180a]/42 border-[3px] border-[#ffd95e]/88 shadow-[0_0_24px_rgba(255,217,94,0.45),inset_0_0_16px_rgba(255,217,94,0.25)] flex items-center justify-center">
            {/* Inner Guide Ring */}
            <div className="w-[58px] h-[58px] rounded-full border border-dashed border-[#ffe89e]/55" />
            {/* Directional Glow Wedge */}
            {(Math.abs(floatingJoy.dx) > 0.08 || Math.abs(floatingJoy.dy) > 0.08) && (
              <div
                className="absolute inset-0 flex items-center justify-end pr-1.5"
                style={{ transform: 'rotate(' + (Math.atan2(floatingJoy.dy, floatingJoy.dx) * 180 / Math.PI) + 'deg)' }}
              >
                <div className="w-3 h-3 rotate-45 border-t-[3px] border-r-[3px] border-[#ffe678] drop-shadow-[0_0_6px_rgba(255,217,94,0.95)]" />
              </div>
            )}
            {/* Glossy Golden Thumb Nub */}
            <div
              className="absolute w-[42px] h-[42px] rounded-full ks-btn-gold border-[2.5px] border-[#fff7d1] shadow-[0_4px_14px_rgba(0,0,0,0.55),0_0_14px_rgba(255,217,94,0.7)] flex items-center justify-center"
              style={{ transform: 'translate(' + (floatingJoy.dx * 34) + 'px, ' + (floatingJoy.dy * 34) + 'px)' }}
            >
              <Swords className="w-5 h-5 text-[#361c04]" />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          v11 EXACT REAL KINGSHOT 1:1 OPEN-BATTLEFIELD HUD OVERLAYS
          (Wide-open 85%+ valley & combat visibility)
         ============================================================ */}

      {/* 1. Top-Center: Ultra-Slim Translucent Wave & Defense HP Pill (v32 <40% Danger + v34 Boss Marker & Smooth Wave Fill) */}
      {(() => {
        const gatePct = Math.round((hudSnap.gateHp / Math.max(1, hudSnap.gateMaxHp)) * 100);
        const isGateDanger = gatePct < 40;
        const isBossWave = hudSnap.wave % 5 === 0;
        const wavesUntilBoss = isBossWave ? 0 : 5 - (hudSnap.wave % 5);
        const waveFillPct = Math.max(6, Math.min(100, Math.round((hudSnap.waveKills / KILLS_PER_WAVE) * 100)));
        return (
          <div className="pointer-events-none absolute top-1.5 left-[82px] right-[122px] z-30 flex justify-center">
            <div
              data-testid="town-defense-hp-pill"
              className={[
                'relative overflow-hidden h-[27px] px-2 rounded-full backdrop-blur-[2px] shadow-md flex items-center gap-1 whitespace-nowrap transition-colors',
                isGateDanger
                  ? 'bg-[#5c120b]/92 border-2 border-[#ff6b57] animate-ks-barricade-danger'
                  : isBossWave
                  ? 'bg-[#45130d]/88 border border-[#ff9d42]'
                  : 'bg-[#2a170a]/82 border border-[#ffd95e]/80',
              ].join(' ')}
              title={wallLabel}
            >
              <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#140a03]/80">
                <div
                  data-testid="town-wave-progress-fill"
                  className={
                    isBossWave
                      ? 'h-full bg-gradient-to-r from-[#d9381e] via-[#ff9d2e] to-[#ffe478] transition-all duration-300 ease-out'
                      : 'h-full bg-gradient-to-r from-[#2ea84e] via-[#7bf28a] to-[#ffe478] transition-all duration-300 ease-out'
                  }
                  style={{ width: waveFillPct + '%' }}
                />
              </div>
              <Swords className={isGateDanger ? 'w-2.5 h-2.5 text-[#ff8773] shrink-0' : 'w-2.5 h-2.5 text-[#ff8b5e] shrink-0'} />
              <span className="text-[9px] font-black text-[#ffe478] game-outline-sm">
                제{hudSnap.wave}침공
              </span>
              {isGateDanger ? (
                <span
                  data-testid="town-barricade-danger-badge"
                  className="px-1 py-0.5 rounded bg-[#d9261c] text-[#fff6e6] text-[8px] font-black leading-none"
                >
                  방벽 위험!
                </span>
              ) : (
                <span className="text-[8.5px] font-black text-[#7bf28a] tabular-nums game-outline-sm">
                  · 적 {hudSnap.waveKills}/{KILLS_PER_WAVE}
                </span>
              )}
              <span
                data-testid="town-wave-boss-marker"
                className={[
                  'px-1 py-0.5 rounded-full text-[7.5px] font-black leading-none inline-flex items-center gap-0.5 shrink-0',
                  isBossWave
                    ? 'bg-[#b82016] text-[#ffe99e] border border-[#ffb347]'
                    : 'bg-[#3d230e]/90 text-[#ffd97d] border border-[#a8793e]/80',
                ].join(' ')}
              >
                <Crown className="w-2.5 h-2.5 text-[#ffd95e] shrink-0" />
                <span>{isBossWave ? '보스전' : '보스-' + wavesUntilBoss}</span>
              </span>
              <div className="w-7 h-1.5 rounded-full bg-[#1a0d04] border border-[#8f6439]/90 overflow-hidden shrink-0">
                <div
                  className={
                    isGateDanger
                      ? 'h-full bg-gradient-to-r from-[#b51c14] via-[#e83b2c] to-[#ff8566] transition-all'
                      : 'h-full bg-gradient-to-r from-[#38b853] to-[#7bf28a] transition-all'
                  }
                  style={{ width: Math.max(4, gatePct) + '%' }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Top-Left (right under Governor Avatar): Real Kingshot Collapsible Left Slide-Out Shortcut Drawer */}
      <div
        data-hud-overlay="left-drawer"
        className="absolute top-[8px] left-0 z-40 flex items-start"
      >
        {!leftDrawerOpen ? (
          <button
            data-left-drawer-toggle="true"
            onClick={() => {
              sound.tap();
              setLeftDrawerOpen(true);
            }}
            className="flex items-center gap-1 pl-1.5 pr-1 py-1.5 rounded-r-xl ks-wood-bar border-l-0 border-[#ffd95e] shadow-[0_3px_10px_rgba(0,0,0,0.45)] cursor-pointer active:scale-95 transition-transform"
            title="단축 서랍 열기 (건설·훈련·연구)"
          >
            <div className="relative flex items-center justify-center">
              <AssetImg assetKey="ui_builder_hammer" alt="건설" className="w-4 h-4 object-contain drop-shadow" />
              {activeUpgrades.length > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#56e86b] border border-[#1a0d04] animate-pulse" />
              )}
            </div>
            <span className="text-[9px] font-black text-[#ffe478] tabular-nums game-outline-sm">
              {activeUpgrades.length}/2
            </span>
            {supplyReadyCount > 0 && (
              <span className="relative flex items-center justify-center ml-0.5">
                <AssetImg assetKey="icon_chest" alt="창고 보급" className="w-3.5 h-3.5 object-contain animate-pulse drop-shadow" />
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#ffe478] border border-[#3a1c06]" />
              </span>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-[#ffd95e] -ml-0.5" />
          </button>
        ) : (
          <div
            data-left-drawer-panel="true"
            className="flex items-stretch animate-fade-up"
          >
            <div className="w-[192px] rounded-r-2xl ks-wood-bar border-l-0 border-2 border-[#ffd95e] shadow-[0_8px_22px_rgba(0,0,0,0.6)] p-2 flex flex-col gap-1.5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-1 pb-1 border-b border-[#8c5a30]/70">
                <span className="text-[10px] font-black text-[#ffe478] game-outline-sm flex items-center gap-1">
                  <AssetImg assetKey={builtCount >= 6 ? 'ui_nav_town' : 'ui_plot_signpost'} alt="개척" className="w-3.5 h-3.5 object-contain" />
                  영지 단축키
                </span>
                <span className="text-[9px] font-black text-[#d9f5c8] tabular-nums">
                  개척 {builtCount}/{BUILDING_LIST.length}
                </span>
              </div>

              {/* v28 Unified Queue Section: 건설 · 훈련 · 연구 · 행군 (1-Tap 도움/가속/이동) */}
              <div
                data-testid="town-unified-queue"
                className="rounded-xl bg-[#2c1708]/95 border border-[#b57d3b] p-1.5 space-y-1.5"
              >
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[9.5px] font-black text-[#ffe478] flex items-center gap-1">
                    <Zap className="w-3 h-3 text-[#7bf28a]" />
                    통합 대기열
                  </span>
                  <span className="text-[8.5px] font-bold text-[#e5cfa4] tabular-nums">
                    활성 {activeUpgrades.length + (state.activeResearch ? 1 : 0) + state.marches.length + Object.values(state.troops).filter((tr) => (tr.trainingEndAt || 0) > now).length}건
                  </span>
                </div>

                {activeUpgrades.length > 0 ? (
                  activeUpgrades.map((b) => {
                    const bs = state.buildings[b.id];
                    const remSec = Math.max(0, Math.ceil(((bs.upgradeEndAt ?? now) - now) / 1000));
                    const totalSec = Math.max(15, (bs.level + 1) * 20);
                    const pct = Math.min(96, Math.max(12, Math.round(((totalSec - remSec) / totalSec) * 100)));
                    const pos = TOWN_POSITIONS[b.id];
                    return (
                      <div
                        key={'uq_' + b.id}
                        data-testid={'queue-row-build-' + b.id}
                        onClick={() => {
                          setLeftDrawerOpen(false);
                          jumpCamera(pos.x, pos.y + 18, 0.86, b.id);
                        }}
                        className="rounded-lg bg-[#3e230e] border border-[#9e6e36] p-1.5 space-y-1 cursor-pointer active:scale-[0.98] transition-all"
                      >
                        <div className="flex items-center justify-between gap-1 text-[9.5px] font-black text-[#fff5dc]">
                          <span className="truncate">건설 · {b.name}</span>
                          <span className="text-[#ffe478] tabular-nums shrink-0">{formatSec(remSec)}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#1f0f04] overflow-hidden border border-[#6e4620]">
                          <div
                            className="h-full bg-gradient-to-r from-[#f5b427] to-[#7bf28a] transition-all duration-300"
                            style={{ width: pct + '%' }}
                          />
                        </div>
                        <div className="flex items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            data-testid={'queue-help-' + b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.tap();
                              onSpeedupBuilding(b.id, 'alliance');
                            }}
                            className="flex-1 min-h-[34px] px-1.5 py-1 rounded-lg ks-btn-green text-[9px] font-black cursor-pointer active:scale-95"
                          >
                            연맹 도움
                          </button>
                          <button
                            type="button"
                            data-testid={'queue-speed-' + b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.tap();
                              onSpeedupBuilding(b.id, 'item1m');
                            }}
                            className="flex-1 min-h-[34px] px-1.5 py-1 rounded-lg ks-btn-gold text-[9px] font-black text-[#2b1504] cursor-pointer active:scale-95"
                          >
                            즉시 가속
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setLeftDrawerOpen(false);
                      const pos = TOWN_POSITIONS.gwana;
                      jumpCamera(pos.x, pos.y + 18, 0.86, 'gwana');
                    }}
                    className="w-full min-h-[36px] px-2 py-1.5 rounded-lg bg-[#3e230e]/90 border border-[#7c5328] flex items-center justify-between text-[9px] font-bold text-[#e6d0a6] cursor-pointer active:scale-[0.98]"
                  >
                    <span>건설 대기 중 · 관아로 이동</span>
                    <span className="text-[#ffe478] font-black">이동 ▶</span>
                  </button>
                )}

                {(() => {
                  const trainingEntries = (['infantry', 'archer', 'cavalry'] as const)
                    .map((tc) => ({ tc, tr: state.troops[tc] }))
                    .filter((x) => (x.tr.trainingEndAt || 0) > now);
                  const tcLabel: Record<'infantry' | 'archer' | 'cavalry', { name: string; bid: BuildingId }> = {
                    infantry: { name: '보병 훈련', bid: 'barracks' },
                    archer: { name: '궁병 훈련', bid: 'archery' },
                    cavalry: { name: '기병 훈련', bid: 'stables' },
                  };
                  return (
                    <>
                      {trainingEntries.map(({ tc, tr }) => {
                        const rem = Math.max(0, Math.ceil(((tr.trainingEndAt || now) - now) / 1000));
                        const meta = tcLabel[tc];
                        const pos = TOWN_POSITIONS[meta.bid];
                        return (
                          <button
                            key={'uq_tr_' + tc}
                            type="button"
                            onClick={() => {
                              setLeftDrawerOpen(false);
                              jumpCamera(pos.x, pos.y + 18, 0.86, meta.bid);
                            }}
                            className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[#3e230e] border border-[#9e6e36] flex items-center justify-between gap-1 text-[9px] font-black text-[#fff5dc] cursor-pointer"
                          >
                            <span className="truncate">{meta.name}</span>
                            <span className="text-[#7bf28a] tabular-nums shrink-0">{formatSec(rem)} · 이동</span>
                          </button>
                        );
                      })}
                      {state.activeResearch && (
                        <button
                          type="button"
                          onClick={() => {
                            setLeftDrawerOpen(false);
                            const pos = TOWN_POSITIONS.gukjagam;
                            jumpCamera(pos.x, pos.y + 18, 0.86, 'gukjagam');
                          }}
                          className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[#3e230e] border border-[#56a89b] flex items-center justify-between gap-1 text-[9px] font-black text-[#d6fff5] cursor-pointer"
                        >
                          <span className="truncate">연구 진행 중</span>
                          <span className="text-[#ffe478] tabular-nums shrink-0">
                            {formatSec(Math.max(0, Math.ceil((state.activeResearch.endAt - now) / 1000)))} · 이동
                          </span>
                        </button>
                      )}
                      {state.marches.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setLeftDrawerOpen(false);
                            onSwitchTab('world');
                          }}
                          className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[#3e230e] border border-[#d66545] flex items-center justify-between gap-1 text-[9px] font-black text-[#ffd8cc] cursor-pointer"
                        >
                          <span className="truncate">행군 {state.marches.length}부대 출정 중</span>
                          <span className="text-[#ffe478] shrink-0">월드 ▶</span>
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Shortcut 0: 창고 접속 보급 (Online Supply Chest) */}
              <button
                data-drawer-supply="true"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenSupply();
                }}
                className={[
                  'w-full px-2 py-1.5 rounded-xl border-2 flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all',
                  supplyReadyCount > 0
                    ? 'bg-gradient-to-r from-[#6e3d12] via-[#8c5218] to-[#5a2f0b] border-[#ffd95e] shadow-[0_0_10px_rgba(255,217,94,0.45)] animate-pulse'
                    : 'bg-[#3c220f]/92 border-[#a87540] hover:border-[#ffd95e]',
                ].join(' ')}
              >
                <div className="relative w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/90 flex items-center justify-center shrink-0">
                  <AssetImg assetKey="icon_chest" alt="창고 보급" className="w-5 h-5 object-contain" />
                  {supplyReadyCount > 0 && (
                    <span className="absolute -top-1 -right-1 px-1 rounded-full bg-[#e03e32] border border-[#fff5dc] text-[7.5px] font-black text-white leading-tight">
                      {supplyReadyCount}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#ffe478] leading-tight">창고 접속 보급</div>
                  <div className="text-[8.5px] font-bold text-[#fff5dc] truncate tabular-nums">
                    {supplyReadyCount > 0
                      ? '보급 상자 수령 가능!'
                      : nextSupplyMilestone
                      ? formatSec(Math.max(0, nextSupplyMilestone.delaySec - supplyElapsedSec)) + ' 후 보급'
                      : '오늘 보급 모두 완료'}
                  </div>
                </div>
              </button>

              {/* v24 Shortcut: 진금 승급 · 진금 도가니 */}
              <button
                type="button"
                data-testid="town-drawer-truegold"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenTruegold();
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#4f2c0e]/95 border border-[#f0b429] hover:border-[#fff09a] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="w-7 h-7 rounded-lg bg-[#2a1506] border border-[#ffd95e] flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4 text-[#ffd95e]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#ffe68a] leading-tight">
                    진금 승급{getTruegoldBonuses(state).gwanaTier > 0 ? ` · 진금 ${getTruegoldBonuses(state).gwanaTier}단` : ''}
                  </div>
                  <div className="text-[8.5px] font-bold text-[#f3dfb8] truncate">
                    진금 도가니 · 5분할 황금 승급
                  </div>
                </div>
              </button>

              {/* v24 Shortcut: 고려 별서 · 정원 꾸미기 */}
              <button
                type="button"
                data-testid="town-drawer-island"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenIsland();
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#1c423a]/95 border border-[#6bd1b7] hover:border-[#a7f3d0] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0f2923] border border-[#7de3cc] flex items-center justify-center shrink-0">
                  <Trees className="w-4 h-4 text-[#9af5de]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#c7fff0] leading-tight">
                    고려 별서 · 번영 Lv.{getIslandBonuses(state).prosperityLevel}
                  </div>
                  <div className="text-[8.5px] font-bold text-[#d1fae5] truncate">
                    생명의 정수 · 청자 정원 꾸미기
                  </div>
                </div>
              </button>

              {/* v23 Shortcut: 왕실 수렵장 · 영수 */}
              <button
                type="button"
                data-testid="town-drawer-pets"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenPets();
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#492710]/95 border border-[#d49b3b] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="relative w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/90 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4 text-[#ffd95e]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#ffe68a] leading-tight">영수 · 왕실 수렵장</div>
                  <div className="text-[8.5px] font-bold text-[#f3dfb8] truncate">
                    백호·청랑·흑곰·황매 육성·세련
                  </div>
                </div>
              </button>

              {/* v22 Shortcut: 사신관 (연맹 도움 · 지원군) */}
              <button
                type="button"
                data-testid="town-drawer-embassy"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenEmbassy();
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#3c220f]/92 border border-[#a87540] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="relative w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/80 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4 text-[#7bf28a]" />
                  {state.alliance.helpsAvailable > 0 && (
                    <span className="absolute -top-1 -right-1 px-1 rounded-full bg-[#248732] border border-[#fff5dc] text-[7.5px] font-black text-white leading-tight">
                      {state.alliance.helpsAvailable}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#fff5dc] leading-tight">사신관 · 연맹 도움</div>
                  <div className="text-[8.5px] font-bold text-[#7bf28a] truncate">
                    {state.alliance.helpsAvailable > 0
                      ? `연맹 도움 ${state.alliance.helpsAvailable}건 대기 · 지원군`
                      : '아군 지원군 주둔소 열기'}
                  </div>
                </div>
              </button>

              {/* Shortcut 1: 건설 대기열 */}
              <div
                role="button"
                tabIndex={0}
                data-drawer-facilities="true"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenFacilities();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    sound.tap();
                    setLeftDrawerOpen(false);
                    onOpenFacilities();
                  }
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#3c220f]/92 border border-[#a87540] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="relative w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/80 flex items-center justify-center shrink-0">
                  <AssetImg assetKey="ui_builder_hammer" alt="건설" className="w-5 h-5 object-contain" />
                  <span className="absolute -top-1 -right-1 px-1 rounded-full bg-[#e03e32] border border-[#fff5dc] text-[7.5px] font-black text-white leading-tight">
                    {activeUpgrades.length}/2
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#fff5dc] leading-tight">건설 대기열</div>
                  <div className="text-[8.5px] font-bold text-[#ffd95e] truncate">
                    {activeUpgrades.length > 0
                      ? activeUpgrades[0].name + ' · ' + formatSec(Math.max(0, Math.ceil(((state.buildings[activeUpgrades[0].id].upgradeEndAt ?? now) - now) / 1000)))
                      : '대기 중 · 시설 일람 열기'}
                  </div>
                </div>
                {activeUpgrades.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.tap();
                      onSpeedupBuilding(activeUpgrades[0].id, 'item1m');
                    }}
                    className="px-1.5 py-0.5 rounded-md ks-btn-gold text-[8.5px] font-black shrink-0 flex items-center gap-0.5 cursor-pointer"
                  >
                    <Zap className="w-2.5 h-2.5" />가속
                  </button>
                )}
              </div>

              {/* Shortcut 2: 병사 훈련 */}
              <button
                data-drawer-training="true"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenTraining('infantry');
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#3c220f]/92 border border-[#a87540] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/80 flex items-center justify-center shrink-0">
                  <Swords className="w-4 h-4 text-[#ffd95e]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#fff5dc] leading-tight">병사 훈련</div>
                  <div className="text-[8.5px] font-bold text-[#a6e6b0] truncate">
                    신보군·궁병·신기군 T1~T5 훈련
                  </div>
                </div>
              </button>

              {/* Shortcut 3: 학당 연구 */}
              <button
                data-drawer-academy="true"
                onClick={() => {
                  sound.tap();
                  setLeftDrawerOpen(false);
                  onOpenAcademy();
                }}
                className="w-full px-2 py-1.5 rounded-xl bg-[#3c220f]/92 border border-[#a87540] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ffd95e]/80 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-[#7bdff2]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black text-[#fff5dc] leading-tight">학당 연구</div>
                  <div className="text-[8.5px] font-bold text-[#9de3f5] truncate">
                    {state.activeResearch ? '국자감 연구 진행 중 · 가속' : '성장·경제·전투 3트리 연구'}
                  </div>
                </div>
              </button>

              {/* Shortcut 4: 혜민국 치료 (when wounded > 0) */}
              {Object.values(state.troops).reduce((a, t) => a + t.injured, 0) > 0 && (
                <button
                  data-drawer-hospital="true"
                  onClick={() => {
                    sound.tap();
                    setLeftDrawerOpen(false);
                    onOpenHospital();
                  }}
                  className="w-full px-2 py-1.5 rounded-xl bg-[#3c220f]/92 border border-[#e07a5f] hover:border-[#ffd95e] flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-all"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#2a1608] border border-[#ff9f96]/80 flex items-center justify-center shrink-0">
                    <HeartPulse className="w-4 h-4 text-[#ff9f96]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-black text-[#fff5dc] leading-tight">혜민국 치료</div>
                    <div className="text-[8.5px] font-bold text-[#ffb4a8] truncate">
                      부상병 {Object.values(state.troops).reduce((a, t) => a + t.injured, 0)}명 대기
                    </div>
                  </div>
                </button>
              )}

              {/* v20 Compact 1-Tap Town Atmosphere Selector (낮 / 황혼 / 밤) */}
              <div className="pt-1 border-t border-[#8f6439]/60">
                <div className="text-[8.5px] font-black text-[#f5ddb0] px-0.5 mb-1 flex items-center justify-between">
                  <span>영지 분위기</span>
                  <span className="text-[#ffe478]">
                    {(state.townAtmosphere || 'day') === 'day'
                      ? '맑은 낮'
                      : state.townAtmosphere === 'dusk'
                      ? '황혼 등불'
                      : '야간 횃불'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'day' as TownAtmosphere, label: '낮', Icon: Sun },
                      { id: 'dusk' as TownAtmosphere, label: '황혼', Icon: Sunset },
                      { id: 'night' as TownAtmosphere, label: '밤', Icon: Moon },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = (state.townAtmosphere || 'day') === id;
                    return (
                      <button
                        key={id}
                        data-testid={'atmosphere-' + id}
                        onClick={() => {
                          playWoodClick();
                          onChangeAtmosphere(id);
                        }}
                        className={[
                          'py-1 px-1 rounded-lg text-[9px] font-black flex items-center justify-center gap-0.5 cursor-pointer transition-all border',
                          active
                            ? 'bg-gradient-to-b from-[#ffe27a] to-[#d4890d] text-[#2e1603] border-[#fff5cc] shadow'
                            : 'bg-[#2a1608]/85 text-[#e8d2ab] border-[#8f6439]/70 hover:bg-[#3a200d]',
                        ].join(' ')}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right-edge Collapse Handle (◀) */}
            <button
              data-left-drawer-close="true"
              onClick={() => {
                sound.tap();
                setLeftDrawerOpen(false);
              }}
              className="self-center -ml-[2px] px-1 py-3 rounded-r-xl ks-wood-bar border-l-0 border-[#ffd95e] shadow-md cursor-pointer active:scale-95"
              title="단축 서랍 접기"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#ffd95e]" />
            </button>
          </div>
        )}
      </div>

      {/* 3. Top-Right (under Resource Bar): Slim Camera/2x Micro-Row + Real Kingshot Circular Event Icons (대호, 왜구) */}
      <div data-hud-overlay="top-right" className="absolute top-1.5 right-1.5 z-30 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => jumpCamera(540, 420, 0.68)}
            className="h-[22px] px-1.5 rounded-lg ks-btn-wood text-[8.5px] font-black flex items-center gap-0.5 cursor-pointer"
            title="관아 영지로 이동"
          >
            <Landmark className="w-2.5 h-2.5 text-[#ffd95e]" />
            <span>관아</span>
          </button>
          <button
            onClick={() => jumpCamera(540, 1255, 0.78)}
            className="h-[22px] px-1.5 rounded-lg ks-btn-red text-[8.5px] font-black flex items-center gap-0.5 cursor-pointer"
            title="실시간 계곡 전장으로 이동"
          >
            <Swords className="w-2.5 h-2.5" />
            <span>전장</span>
          </button>
          <button
            onClick={() => setSpeed2x((v) => !v)}
            className={'h-[22px] px-1.5 rounded-lg text-[8.5px] font-black cursor-pointer ' + (speed2x ? 'ks-btn-gold' : 'ks-btn-wood')}
            title="전투 배속"
          >
            2배
          </button>
        </div>

        {/* Real Kingshot Top-Right Event Circular Icons (38x38px) */}
        <div className="flex flex-col items-center gap-2.5 pr-0.5">
          <button
            onClick={() => { sound.tap(); onOpenEvents('tiger'); }}
            className="ks-medallion-sm"
            title="백두산 대호 사냥"
          >
            <AssetImg assetKey="ui_event_tiger" alt="대호" className="w-6 h-6 object-contain drop-shadow" />
            {state.events.tigerAttemptsLeft > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] shadow" />
            )}
            <span className="ks-medallion-sm-label">대호</span>
          </button>

          <button
            onClick={() => { sound.tap(); onOpenEvents('waegu'); }}
            className="ks-medallion-sm"
            title="왜구의 보복"
          >
            <AssetImg assetKey="ui_event_waegu" alt="왜구" className="w-6 h-6 object-contain drop-shadow" />
            {state.events.waeguWaveCleared < 3 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] shadow" />
            )}
            <span className="ks-medallion-sm-label">왜구</span>
          </button>

          {/* v29 44px+ 1-Tap 전체 보기 ↔ 확대 Smooth Camera Zoom Toggle */}
          {(() => {
            const isOverview = cam.zoom <= 0.56;
            return (
              <button
                type="button"
                data-testid="town-zoom-toggle"
                data-zoom-mode={isOverview ? 'overview' : 'closeup'}
                onClick={() => {
                  if (isOverview) {
                    jumpCamera(540, 445, 0.98);
                  } else {
                    jumpCamera(540, 610, 0.48);
                  }
                }}
                className="min-h-[44px] px-2.5 rounded-xl ks-btn-wood border-2 border-[#ffd95e] text-[10px] font-black text-[#fff3d1] flex flex-col items-center justify-center gap-0.5 shadow-md cursor-pointer active:scale-95 transition-transform"
                title={isOverview ? '영지 확대 보기' : '고려 계곡 전체 보기'}
              >
                {isOverview ? (
                  <ZoomIn className="w-4 h-4 text-[#ffd95e]" />
                ) : (
                  <ZoomOut className="w-4 h-4 text-[#ffd95e]" />
                )}
                <span className="leading-none whitespace-nowrap">{isOverview ? '확대' : '전체 보기'}</span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* v31 Crimson Screen-Edge Alert Vignette (Boss Entry / Heavy Barricade Hit) */}
      {bossEdgeAlertId > 0 && (
        <div
          key={'boss-edge-' + bossEdgeAlertId}
          data-testid="town-boss-edge-vignette"
          className="pointer-events-none fixed inset-0 z-[52] animate-ks-boss-edge"
          style={{
            boxShadow: 'inset 0 0 64px 16px rgba(224, 43, 30, 0.72), inset 0 0 18px 4px rgba(255, 118, 84, 0.55)',
          }}
        />
      )}

      {/* v31 Sleek Crimson-Oak Boss HP Bar (보스 출현 · 보스명) */}
      {hudSnap.bossMaxHp > 0 && (() => {
        const bossPct = Math.max(0, Math.min(100, Math.round((hudSnap.bossHp / Math.max(1, hudSnap.bossMaxHp)) * 100)));
        return (
          <div
            data-testid="town-boss-hp-bar"
            className="pointer-events-none absolute top-[14px] left-1/2 -translate-x-1/2 w-[78%] max-w-[300px] z-30 px-2.5 py-1.5 rounded-2xl bg-gradient-to-b from-[#6e1a12]/95 via-[#4d120c]/95 to-[#330b07]/95 border-2 border-[#ff8e6b] shadow-[0_6px_18px_rgba(0,0,0,0.55),0_0_14px_rgba(224,52,36,0.45)]"
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-black text-[#fff3d6] game-outline-sm mb-1">
              <span className="flex items-center gap-1 truncate">
                <Skull className="w-3.5 h-3.5 text-[#ff7366] shrink-0" />
                <span className="text-[#ffd275]">보스 출현</span>
                <span>·</span>
                <span className="truncate">{hudSnap.bossName}</span>
              </span>
              <span className="tabular-nums shrink-0 text-[#ffe0a3]">
                {formatNum(hudSnap.bossHp)} / {formatNum(hudSnap.bossMaxHp)} ({bossPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#240a07] border border-[#b55543] overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#c41f14] via-[#f25236] to-[#ffd257] transition-all duration-150"
                style={{ width: bossPct + '%' }}
              />
            </div>
          </div>
        );
      })()}

      {/* v31 Celebratory Warm-Gold 관아(개경부) Lv.N 승급 달성 배너 & 신규 해금 터 1탭 이동 */}
      {gwanaPromoBanner && (
        <div
          key={'gwana-promo-' + gwanaPromoBanner.id}
          data-testid="town-gwana-promo-banner"
          className="absolute top-[16px] left-1/2 z-[39] w-[90%] max-w-[350px] animate-ks-gwana-banner"
        >
          <div className="relative rounded-2xl px-3.5 py-2.5 bg-gradient-to-b from-[#734214]/97 via-[#542e0c]/97 to-[#381d06]/97 border-2 border-[#ffe078] shadow-[0_12px_30px_rgba(0,0,0,0.62),0_0_24px_rgba(255,217,94,0.48)] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#ffe478] to-[#c77b0a] border-2 border-[#fff8d4] flex items-center justify-center shrink-0 shadow">
                  <Sparkles className="w-5 h-5 text-[#381804]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-black text-[#ffe994] game-outline-sm leading-tight">
                    관아 Lv.{gwanaPromoBanner.level} 승급 달성!
                  </div>
                  <div className="text-[10.5px] font-bold text-[#fff3d6] mt-0.5 leading-snug">
                    {gwanaPromoBanner.unlockedNames.length > 0
                      ? '신규 개척 터 해금: ' + gwanaPromoBanner.unlockedNames.slice(0, 3).join(' · ')
                      : '고려 개경부 시설 증축 상한이 확장되었습니다!'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => {
                  sound.tap();
                  setGwanaPromoBanner(null);
                }}
                className="w-7 h-7 rounded-lg bg-[#2e1606]/80 border border-[#d6a954] flex items-center justify-center text-[#ffe9a8] cursor-pointer shrink-0 active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {gwanaPromoBanner.unlockedIds.length > 0 && (
              <button
                type="button"
                data-testid="town-gwana-goto-plot-btn"
                onClick={() => {
                  sound.tap();
                  const targetId = gwanaPromoBanner.unlockedIds[0];
                  const pos = TOWN_POSITIONS[targetId];
                  if (pos) {
                    jumpCamera(pos.x, pos.y, 1.02);
                    setRingBuildingId(targetId);
                  }
                  setGwanaPromoBanner(null);
                }}
                className="w-full min-h-[44px] py-2 rounded-xl ks-btn-gold border-2 border-[#fff5c2] text-[12px] font-black text-[#2b1504] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Compass className="w-4 h-4" />
                <span>새 터로 이동 ({gwanaPromoBanner.unlockedNames[0]})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Non-Blocking Golden Horn Wave / Boss Toast */}
      {/* v29 Celebratory Wave Clear Golden Oak Ribbon + 1-Tap 다음 침공 바로 시작 */}
      {waveVictory && !bossBanner && (
        <div
          key={waveVictory.id}
          data-testid="town-wave-clear-banner"
          className="absolute top-[16px] left-1/2 z-[38] w-[90%] max-w-[342px] animate-ks-wave-ribbon"
        >
          <div className="relative rounded-2xl px-3.5 py-2.5 bg-gradient-to-b from-[#6b3c14]/96 via-[#4d280c]/96 to-[#341a06]/96 border-2 border-[#ffd95e] shadow-[0_10px_28px_rgba(0,0,0,0.6),0_0_22px_rgba(255,217,94,0.45)] space-y-2">
            {/* Floating Golden Spark Dots */}
            <span className="pointer-events-none absolute -top-1.5 left-6 w-2.5 h-2.5 rounded-full bg-[#ffe885] shadow-[0_0_8px_#ffd95e] animate-ping" />
            <span className="pointer-events-none absolute -top-1 right-8 w-2 h-2 rounded-full bg-[#fff4b8] shadow-[0_0_8px_#ffd95e] animate-pulse" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#ffe26a] to-[#c47a0b] border-2 border-[#fff7cf] flex items-center justify-center shrink-0 shadow">
                  <Sparkles className="w-5 h-5 text-[#381804]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-black text-[#ffe88a] game-outline-sm leading-tight truncate">
                    제{waveVictory.wave}침공 격퇴 완료!
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded-full bg-[#1f6b36]/90 border border-[#7ce395] text-[8.5px] font-black text-[#ecfff0]">
                      전리품 획득
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2a1506]/90 border border-[#ffd95e]/85 text-[9.5px] font-black text-[#fff3d1] inline-flex items-center gap-1 shadow-sm">
                      <AssetImg assetKey="icon_rice" alt="미곡" className="w-3 h-3" />
                      <span>미곡 +{waveVictory.rice}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2a1506]/90 border border-[#ffd95e]/85 text-[9.5px] font-black text-[#ffe478] inline-flex items-center gap-1 shadow-sm">
                      <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3 h-3" />
                      <span>은병 +{waveVictory.eun}</span>
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWaveVictory(null)}
                className="w-7 h-7 rounded-lg bg-[#2a1506]/70 border border-[#a87539] text-[#ffd95e] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              data-testid="town-next-wave-btn"
              onClick={handleStartNextWaveNow}
              className="w-full min-h-[44px] rounded-xl ks-btn-gold text-xs font-black text-[#331603] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>다음 침공 바로 시작 (제{waveVictory.wave + 1}침공)</span>
            </button>
          </div>
        </div>
      )}

      {/* v26 Dramatic Boss Wave Entrance Banner */}
      {bossBanner && (
        <div
          key={bossBanner.id}
          data-testid="town-boss-banner"
          className="pointer-events-none fixed top-[104px] left-1/2 z-[65] w-[86%] max-w-[330px] animate-ks-boss-banner"
        >
          <div className="relative rounded-2xl px-4 py-2.5 bg-gradient-to-b from-[#7a1616]/96 via-[#4d0d0d]/96 to-[#2c0707]/96 border-2 border-[#ffd95e] shadow-[0_10px_28px_rgba(0,0,0,0.65),0_0_24px_rgba(255,90,48,0.45)] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#ffd95e] to-[#b56707] border-2 border-[#fff4c2] flex items-center justify-center shrink-0 shadow-md">
              <Swords className="w-5 h-5 text-[#381604]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-black text-[#ffe88a] game-outline-sm leading-tight truncate">
                {bossBanner.title}
              </div>
              <div className="text-[10px] font-bold text-[#ffd6c9] leading-tight mt-0.5 truncate">
                {bossBanner.subtitle}
              </div>
            </div>
            <Skull className="w-5 h-5 text-[#ff8a75] shrink-0" />
          </div>
        </div>
      )}

      {rapidFireUi.active > 0 ? (
        <div
          data-testid="town-rapidfire-banner"
          className="pointer-events-none absolute top-[60px] left-1/2 -translate-x-1/2 z-35 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#5a3208] via-[#b86d0b] to-[#5a3208] border-2 border-[#ffe878] shadow-[0_4px_16px_rgba(255,212,68,0.55)] flex items-center gap-1.5 whitespace-nowrap animate-hero-pop"
        >
          <Zap className="w-3.5 h-3.5 text-[#ffe878] animate-pulse shrink-0" />
          <span className="text-[10.5px] font-black text-[#fff7d1] game-outline-sm tabular-nums">
            성주 속사 연발 · 3연사 &amp; 공속 2배 ({rapidFireUi.active}초)
          </span>
        </div>
      ) : bannerText && (
        <div className="pointer-events-none absolute top-[62px] left-1/2 -translate-x-1/2 z-30 px-3 py-0.5 rounded-full ks-ribbon text-[10px] font-black whitespace-nowrap shadow-xl animate-hero-pop">
          <span className="game-outline-sm">{bannerText}</span>
        </div>
      )}

      {/* v28 Valley Defense Kill Streak Combo Badge (연속 격파 ×3 / ×5 / ×10 / ×20) */}
      {killStreak >= 3 && (
        <div
          key={'streak-' + killStreak}
          data-testid="valley-kill-streak-badge"
          className="pointer-events-none absolute top-[92px] left-1/2 z-30 animate-ks-combo-pop"
        >
          <div
            className={[
              'px-3.5 py-1 rounded-full border-2 shadow-[0_4px_14px_rgba(0,0,0,0.55)] flex items-center gap-1.5 whitespace-nowrap',
              killStreak >= 10
                ? 'bg-gradient-to-r from-[#8f1d14] via-[#d95319] to-[#8f1d14] border-[#ffe478] text-[#fff6c2]'
                : killStreak >= 5
                ? 'bg-gradient-to-r from-[#6e3608] via-[#b8670c] to-[#6e3608] border-[#ffd95e] text-[#fff6cc]'
                : 'bg-[#3e220d]/95 border-[#f5b427] text-[#ffe478]',
            ].join(' ')}
          >
            <Flame className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
            <span className="text-[11px] font-black game-outline-sm tabular-nums">
              연속 격파 ×{killStreak}
            </span>
          </div>
        </div>
      )}

      {/* Quest Claim Celebratory Toast */}
      {questClaimBurst && (
        <div className="pointer-events-none absolute bottom-[56px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full ks-btn-gold text-[11px] font-black whitespace-nowrap shadow-2xl animate-hero-pop flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-[#5c2c04]" />
          <span>{questClaimBurst}</span>
        </div>
      )}

      {/* 4. Bottom-Left: v27 1-Tap Quick-Action Pills (일괄 가속 · 일괄 치료 · 모두 수확) + Smart Next-Step Pill */}
      <div
        data-hud-overlay="bottom-left-quest"
        className={
          'absolute left-1.5 bottom-1.5 z-30 flex flex-col items-start gap-1.5 transition-opacity duration-150 ' +
          (floatingJoy.active ? 'opacity-30 pointer-events-none' : 'opacity-100')
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 max-w-[235px]">
          {activeUpgrades.length > 0 && (
            <button
              type="button"
              data-testid="town-batch-speedup-btn"
              onClick={() => {
                playWoodClick();
                if (onSpeedupAllBuildings) onSpeedupAllBuildings();
                else onSpeedupBuilding(activeUpgrades[0].id, (state.bag.speedup_1m || 0) > 0 ? 'item1m' : 'alliance');
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-full bg-gradient-to-b from-[#45c75a] via-[#2b993d] to-[#1b6928] border-2 border-[#d4ffdb] shadow-[0_3px_0_#0f3d17,0_6px_14px_rgba(0,0,0,0.45)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Zap className="w-4 h-4 text-[#ffe87a] fill-[#ffe87a] shrink-0" />
              <span className="text-[11px] font-black text-[#fffbe8] game-outline-sm whitespace-nowrap">
                일괄 가속 ({activeUpgrades.length})
              </span>
            </button>
          )}

          {totalWounded > 0 && (
            <button
              type="button"
              data-testid="town-batch-heal-btn"
              onClick={() => {
                playWoodClick();
                if (onHealAllTroops) onHealAllTroops();
                else onOpenHospital();
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-full bg-gradient-to-b from-[#33b8a6] via-[#1f8a7c] to-[#135c52] border-2 border-[#c2fff4] shadow-[0_3px_0_#0a3630,0_6px_14px_rgba(0,0,0,0.45)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <HeartPulse className="w-4 h-4 text-[#ffe87a] shrink-0" />
              <span className="text-[11px] font-black text-[#fffbe8] game-outline-sm whitespace-nowrap">
                일괄 치료 ({totalWounded})
              </span>
            </button>
          )}

          {readyHarvestBuildings.length > 0 && (
            <button
              type="button"
              data-testid="town-harvest-all-btn"
              onClick={handleHarvestAll}
              className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#ffe478] via-[#f0ad26] to-[#c47608] border-2 border-[#fff7d1] shadow-[0_3px_0_#593104,0_6px_14px_rgba(0,0,0,0.45)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Sparkles className="w-4 h-4 text-[#3b1c03] shrink-0" />
              <span className="text-[11px] font-black text-[#2e1402] whitespace-nowrap">
                모두 수확 ({readyHarvestBuildings.length})
              </span>
            </button>
          )}

          {/* v32 Single Compact Actionable Idle Domestic 1-Tap Pill */}
          {(() => {
            const gwana = state.buildings.gwana;
            const gwanaUpgrading = Boolean(gwana?.upgradeEndAt && gwana.upgradeEndAt > now);
            const gwanaCost = getBuildingUpgradeCost('gwana', gwana.level);
            const canUpgradeGwana =
              !gwanaUpgrading &&
              activeUpgrades.length < 2 &&
              state.resources.rice >= gwanaCost.rice &&
              state.resources.wood >= gwanaCost.wood &&
              state.resources.stone >= gwanaCost.stone &&
              state.resources.iron >= gwanaCost.iron;

            const barracksList: { id: BuildingId; tc: 'infantry' | 'archer' | 'cavalry' }[] = [
              { id: 'barracks', tc: 'infantry' },
              { id: 'archery', tc: 'archer' },
              { id: 'stables', tc: 'cavalry' },
            ];
            const idleBarracks = barracksList.find((b) => {
              const bs = state.buildings[b.id];
              const isTraining = Boolean(state.troops[b.tc]?.trainingEndAt && (state.troops[b.tc]?.trainingEndAt || 0) > now);
              return bs && bs.level > 0 && !(bs.upgradeEndAt && bs.upgradeEndAt > now) && !isTraining;
            });

            let pill: { label: string; targetId: BuildingId; action: () => void; tone: 'gold' | 'wood' | 'teal' } | null = null;
            if (canUpgradeGwana) {
              pill = {
                label: '관아 승급 가능',
                targetId: 'gwana',
                tone: 'gold',
                action: () => onSelectBuilding('gwana'),
              };
            } else if (idleBarracks) {
              pill = {
                label: '병사 훈련 대기',
                targetId: idleBarracks.id,
                tone: 'wood',
                action: () => onOpenTraining(idleBarracks.tc),
              };
            } else if (totalWounded > 0 && (state.buildings.hyeminguk?.level || 0) > 0) {
              pill = {
                label: '부상병 치료 가능',
                targetId: 'hyeminguk',
                tone: 'teal',
                action: () => onOpenHospital(),
              };
            }

            if (!pill) return null;
            const currentPill = pill;
            return (
              <button
                type="button"
                data-testid="town-idle-domestic-pill"
                onClick={() => {
                  playWoodClick();
                  const pos = TOWN_POSITIONS[currentPill.targetId];
                  if (pos) jumpCamera(pos.x, pos.y, 1.05);
                  currentPill.action();
                }}
                className={[
                  'min-h-[44px] px-3 py-1.5 rounded-full border-2 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform',
                  currentPill.tone === 'gold'
                    ? 'bg-gradient-to-b from-[#7a4a16] via-[#5c330c] to-[#3d1f05] border-[#ffe078] shadow-[0_3px_0_#241103,0_6px_14px_rgba(0,0,0,0.45)] text-[#ffe994]'
                    : currentPill.tone === 'teal'
                    ? 'bg-gradient-to-b from-[#2b9c8d] via-[#1c7368] to-[#114a43] border-[#b8fff4] shadow-[0_3px_0_#082925,0_6px_14px_rgba(0,0,0,0.45)] text-[#eafffc]'
                    : 'bg-gradient-to-b from-[#69401d] via-[#4a2b11] to-[#301a08] border-[#f2c66d] shadow-[0_3px_0_#1c0d03,0_6px_14px_rgba(0,0,0,0.45)] text-[#fff0c4]',
                ].join(' ')}
              >
                <Compass className="w-4 h-4 text-[#ffe478] shrink-0" />
                <span className="text-[11px] font-black game-outline-sm whitespace-nowrap">
                  {currentPill.label}
                </span>
              </button>
            );
          })()}
        </div>

        {questCollapsed ? (
          <button
            onClick={() => {
              sound.tap();
              setQuestCollapsed(false);
            }}
            className={
              'relative w-[44px] h-[44px] rounded-full border-2 shadow-lg flex items-center justify-center cursor-pointer active:scale-95 ' +
              (smartNextStep.ready
                ? 'bg-gradient-to-b from-[#7a4a16] to-[#472608] border-[#ffe26a] animate-pulse-ring'
                : 'bg-[#3b210e]/92 border-[#e6b85c]')
            }
            title="추천 목표 펼치기"
          >
            <AssetImg assetKey="ui_quest_scroll" alt="추천 목표" className="w-6 h-6 object-contain" />
            {smartNextStep.ready && (
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#4ee86c] border border-[#fff5dc]" />
            )}
          </button>
        ) : (
          <div
            className={
              'max-w-[205px] min-h-[44px] pl-1.5 pr-1.5 py-1 rounded-full flex items-center gap-1.5 shadow-lg ' +
              (smartNextStep.ready
                ? 'bg-gradient-to-b from-[#6e4214] to-[#472608] border-2 border-[#ffe26a] shadow-[0_0_14px_rgba(255,217,94,0.55)]'
                : 'bg-[#38210f]/94 border-2 border-[#d4a254]')
            }
          >
            <button
              onClick={() => {
                sound.tap();
                setQuestCollapsed(true);
              }}
              className="relative w-7 h-7 rounded-full bg-[#2a1506] border border-[#ffd95e] flex items-center justify-center shrink-0 cursor-pointer active:scale-90"
              title="추천 목표 접기"
            >
              <AssetImg assetKey="ui_quest_scroll" alt="목표" className="w-4 h-4 object-contain" />
            </button>

            <button
              onClick={smartNextStep.action}
              data-testid="town-quest-chip"
              className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer active:scale-95 transition-transform"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[8px] font-black text-[#ffd95e] leading-none">{smartNextStep.badge}</div>
                <div className="text-[10px] font-black text-[#fff7e2] game-outline-sm truncate leading-tight mt-0.5">
                  {smartNextStep.label}
                </div>
              </div>
              <span
                className={
                  'px-2 py-1 rounded-full text-[9px] font-black leading-none shrink-0 ' +
                  (smartNextStep.ready ? 'ks-btn-gold animate-comic-bounce' : 'ks-btn-green text-white')
                }
              >
                {smartNextStep.ready ? '실행' : '이동'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 5. Bottom-Right (right above big 월드 toggle): Compact Royal Edict (교서) + Collapsible 스킬/자동 Pill */}
      <div
        data-hud-overlay="bottom-right-controls"
        className={
          'absolute right-1.5 bottom-1.5 z-30 flex flex-col items-end gap-1.5 transition-opacity duration-150 ' +
          (floatingJoy.active ? 'opacity-35 pointer-events-none' : 'opacity-100')
        }
      >
        {/* v35 1-Tap 44px+ 전원 필살기 Button when >= 2 garrison heroes have full rage */}
        {(() => {
          const readyHeroes = hudSnap.heroRages.filter((h) => h.rage >= 100);
          if (readyHeroes.length < 2) return null;
          return (
            <button
              type="button"
              data-testid="town-all-hero-ult-btn"
              onClick={() => {
                playFanfare();
                readyHeroes.forEach((h) => castHeroSkill(h.id));
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-full ks-btn-gold border-2 border-[#fff7c2] shadow-[0_0_18px_rgba(255,215,80,0.9)] text-[11px] font-black text-[#3a1c04] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform animate-ks-ult-glow whitespace-nowrap"
              title="준비된 수성 영웅 필살기 일괄 발동"
            >
              <Flame className="w-4 h-4 text-[#b52a20] fill-[#ff6a33] shrink-0" />
              <span>전원 필살기 ({readyHeroes.length})</span>
            </button>
          );
        })()}

        {/* v30 Expandable Vertical 4x 44px Circular Hero Ultimate Tokens with SVG Radial Rage Ring */}
        {skillsOpen && (
          <div className="flex flex-col items-center gap-1.5 pb-0.5 animate-fade-up" data-testid="town-hero-ult-tray">
            {hudSnap.heroRages.map((h) => {
              const ready = h.rage >= 100;
              const ringCirc = 2 * Math.PI * 19;
              const ringOffset = ringCirc * (1 - Math.max(0, Math.min(1, h.rage / 100)));
              return (
                <button
                  key={h.id}
                  type="button"
                  data-testid={'town-hero-ult-token-' + h.id}
                  onClick={() => castHeroSkill(h.id)}
                  className={
                    'relative w-[44px] h-[44px] rounded-full overflow-hidden border-2 cursor-pointer transition-transform active:scale-90 bg-[#2b180b] shadow-lg ' +
                    (ready ? 'border-[#fff5b8] ks-ult-ready animate-ks-ult-glow' : 'border-[#c4924c]')
                  }
                  title={h.name + ' 필살기 (' + Math.round(h.rage) + '%)'}
                >
                  <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover object-top" />
                  <svg className="pointer-events-none absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 44 44">
                    <circle cx="22" cy="22" r="19" fill="none" stroke="rgba(26,13,4,0.6)" strokeWidth="3" />
                    <circle
                      cx="22"
                      cy="22"
                      r="19"
                      fill="none"
                      stroke={ready ? '#56e86b' : '#ffd95e'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      style={{ transition: 'stroke-dashoffset 0.2s linear' }}
                    />
                  </svg>
                  {ready && (
                    <span className="absolute inset-0 bg-[#ffd95e]/28 flex items-center justify-center">
                      <Flame className="w-4 h-4 text-[#fff7d6] drop-shadow" />
                    </span>
                  )}
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-[#211005]/88 text-[7.5px] font-black text-[#ffe89e] leading-tight whitespace-nowrap">
                    {ready ? '발동!' : Math.round(h.rage) + '%'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* v26 One-Handed 48px+ Thumb Combat Controls with Radial Sweep Cooldown Ring */}
        <div className="flex items-end gap-1.5">
          {(() => {
            const circ = 2 * Math.PI * 21;
            const ratio = rapidFireUi.active > 0
              ? rapidFireUi.active / 5
              : rapidFireUi.cd > 0
              ? 1 - rapidFireUi.cd / 12
              : 1;
            const dashOffset = circ * (1 - Math.max(0, Math.min(1, ratio)));
            return (
              <button
                type="button"
                data-testid="town-rapid-fire-skill-btn"
                onClick={() => {
                  const fired = triggerGovernorRapidFire();
                  if (!fired) sound.tap();
                  setSkillsOpen((v) => !v);
                }}
                className={
                  'relative w-[50px] h-[50px] rounded-full flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-[0_3px_0_#2b1304,0_6px_14px_rgba(0,0,0,0.48)] border-2 ' +
                  (rapidFireUi.active > 0
                    ? 'bg-gradient-to-b from-[#ffe880] to-[#d98a12] border-[#fff8d6] text-[#361c04]'
                    : rapidFireUi.cd > 0
                    ? 'bg-[#3b210e]/95 border-[#a87540] text-[#e8d2ab]'
                    : 'bg-gradient-to-b from-[#6e3c14] to-[#3d1e07] border-[#ffd95e] text-[#fff6dc]')
                }
                title="성주 속사 연발 (5초간 3연사·공속 2배) & 영웅 필살기"
              >
                <svg className="pointer-events-none absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 50 50">
                  <circle cx="25" cy="25" r="21" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="3.2" />
                  <circle
                    cx="25"
                    cy="25"
                    r="21"
                    fill="none"
                    stroke={rapidFireUi.active > 0 ? '#ffffff' : rapidFireUi.cd > 0 ? '#f5b427' : '#56e86b'}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 0.25s linear' }}
                  />
                </svg>
                <Sparkles className="w-4 h-4 relative z-10" />
                <span className="text-[9px] font-black leading-none mt-0.5 relative z-10 tabular-nums">
                  {rapidFireUi.active > 0 ? rapidFireUi.active + '초' : rapidFireUi.cd > 0 ? rapidFireUi.cd + '초' : '속사'}
                </span>
                {hudSnap.heroRages.some((h) => h.rage >= 100) && !skillsOpen && (
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#56e86b] border border-[#fff5dc] animate-pulse" />
                )}
              </button>
            );
          })()}

          <button
            type="button"
            data-testid="town-auto-skill-btn"
            onClick={() => {
              sound.tap();
              setAutoSkill((v) => !v);
            }}
            className={
              'w-[48px] h-[48px] rounded-full border-2 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-[0_3px_0_#1e1005,0_5px_12px_rgba(0,0,0,0.45)] ' +
              (autoSkill
                ? 'bg-gradient-to-b from-[#3cc452] to-[#1f7d30] border-[#a5f5b2] text-white'
                : 'bg-[#361e0c]/95 border-[#a87540] text-[#cbb698]')
            }
            title="영웅 필살기 자동 발동"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="text-[9.5px] font-black leading-none mt-0.5">{autoSkill ? '자동' : '수동'}</span>
          </button>

          <button
            onClick={() => { sound.tap(); onOpenChat(); }}
            data-testid="chat-open-btn"
            className="relative w-[34px] h-[34px] rounded-full ks-btn-wood border-2 border-[#d4a254] flex items-center justify-center cursor-pointer active:scale-95 shadow-lg"
            title="고려 대화창 (전체 · 맹약)"
          >
            <MessageCircle className="w-4 h-4 text-[#ffe699] drop-shadow" />
            {(state.chatUnread || 0) > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] shadow" />
            )}
          </button>

          {/* Live Active Decree Buff Pills */}
          {(() => {
            const nowMs = Date.now();
            const pills: { key: string; label: string; leftSec: number }[] = [];
            if ((state.activeBuffs.build_speed || 0) > nowMs) {
              pills.push({ key: 'build', label: '건설 -20%', leftSec: Math.ceil((state.activeBuffs.build_speed - nowMs) / 1000) });
            }
            if ((state.activeBuffs.prod_boost || 0) > nowMs) {
              pills.push({ key: 'prod', label: '생산 +100%', leftSec: Math.ceil((state.activeBuffs.prod_boost - nowMs) / 1000) });
            }
            if ((state.activeBuffs.atk_boost || 0) > nowMs) {
              pills.push({ key: 'atk', label: '공격+15%', leftSec: Math.ceil((state.activeBuffs.atk_boost - nowMs) / 1000) });
            }
            if (pills.length === 0) return null;
            return (
              <button
                onClick={() => { sound.tap(); onOpenEdicts(); }}
                data-testid="town-active-decree-pill"
                className="px-2 py-0.5 rounded-full bg-[#246b37]/95 border border-[#8cf09f] text-[8.5px] font-black text-[#f4ffef] shadow-md flex items-center gap-1 cursor-pointer active:scale-95"
                title="적용 중인 영지 교서"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#7cff95] animate-pulse" />
                <span>{pills[0].label}</span>
                <span className="text-[#ffe478] tabular-nums">
                  {String(Math.floor(pills[0].leftSec / 60)).padStart(2, '0')}:{String(pills[0].leftSec % 60).padStart(2, '0')}
                </span>
              </button>
            );
          })()}
          <button
            onClick={() => { sound.tap(); onOpenGarrison(); }}
            data-testid="town-garrison-btn"
            className="ks-medallion-sm cursor-pointer active:scale-95"
            title="방벽 주둔"
          >
            <Shield className="w-5 h-5 text-[#ffd95e] drop-shadow" />
            <span className="ks-medallion-sm-label">주둔</span>
          </button>
          <button
            onClick={() => { sound.tap(); onOpenEdicts(); }}
            data-testid="town-edict-btn"
            className="ks-medallion-sm cursor-pointer active:scale-95"
            title="영지 교서"
          >
            <AssetImg assetKey="ui_edict" alt="교서" className="w-6 h-6 object-contain drop-shadow" />
            {edictReady && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] shadow" />
            )}
            <span className="ks-medallion-sm-label">교서</span>
          </button>
        </div>
      </div>
    </div>
  );
};
