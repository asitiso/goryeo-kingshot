import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown, Flame, Landmark, Minus, Plus, Shield, Skull, Sparkles, Swords, Zap,
} from 'lucide-react';
import { BUILDING_LIST, CHAPTER_QUESTS, HEROES, formatNum, formatSec, getBuiltCount } from '../data/gameData';
import { ASSETS, getHeroBattleSpriteKey } from '../assets';
import type { BuildingId, GameState, MainTab, ResourceType } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

export type UnifiedCombatMode = 'standard' | 'boss' | 'tiger' | 'waegu';

interface TownViewProps {
  state: GameState;
  combatMode: UnifiedCombatMode;
  onChangeCombatMode: (mode: UnifiedCombatMode) => void;
  onSelectBuilding: (id: BuildingId) => void;
  onCollectBuilding: (id: BuildingId) => void;
  onClaimQuest: (questId: string) => void;
  onOpenEvents: (tab?: 'tiger' | 'waegu' | 'login' | 'calendar') => void;
  onOpenEdicts: () => void;
  onSpeedupBuilding: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance') => void;
  onSwitchTab: (tab: MainTab) => void;
  onWaveVictory: (waveNum: number, kills: number, bonusRice?: number, bonusEun?: number) => void;
  onTigerFinish: (damage: number) => void;
  onWaeguVictory: (kills: number, bonusRice?: number, bonusEun?: number) => void;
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

interface VillagerRoute { id: number; speed: number; phase: number; points: [number, number][]; }
const VILLAGER_ROUTES: VillagerRoute[] = [
  { id: 1, speed: 0.055, phase: 0.0, points: [[200, 420], [380, 410], [540, 390], [340, 560]] },
  { id: 2, speed: 0.048, phase: 0.25, points: [[540, 220], [690, 260], [790, 430], [540, 480]] },
  { id: 3, speed: 0.052, phase: 0.52, points: [[880, 650], [700, 620], [540, 560], [740, 420]] },
  { id: 4, speed: 0.050, phase: 0.78, points: [[190, 650], [360, 690], [540, 740], [320, 570]] },
  { id: 5, speed: 0.045, phase: 0.38, points: [[310, 240], [540, 200], [760, 240], [540, 360]] },
];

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
  kind: 'slash_crescent' | 'shockwave' | 'ring' | 'explosion' | 'smoke' | 'heal' | 'boss_telegraph' | 'spark';
  x: number; y: number;
  vx?: number; vy?: number;
  angle?: number;
  radius: number; color: string; age: number; maxAge: number;
  dmgApplied?: boolean; dmg?: number;
}

export const TownView: React.FC<TownViewProps> = ({
  state, combatMode, onChangeCombatMode, onSelectBuilding, onCollectBuilding,
  onClaimQuest, onOpenEvents, onOpenEdicts, onSpeedupBuilding, onSwitchTab,
  onWaveVictory, onTigerFinish, onWaeguVictory,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // Start camera showing BOTH upper open wilderness town clearing + valley choke + live non-stop battle!
  const [cam, setCam] = useState({ x: WORLD_W * 0.5, y: 905, zoom: 0.62 });
  const [smoothCam, setSmoothCam] = useState(false);
  const [highlightBuildingId, setHighlightBuildingId] = useState<BuildingId | null>(null);
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const [buildBursts, setBuildBursts] = useState<{ id: number; x: number; y: number; name: string }[]>([]);
  const [questClaimBurst, setQuestClaimBurst] = useState<string | null>(null);
  const prevLevelsRef = useRef<Record<string, number>>(
    Object.fromEntries(BUILDING_LIST.map((b) => [b.id, state.buildings[b.id]?.level ?? 0]))
  );

  useEffect(() => {
    const newlyBuilt: { id: number; x: number; y: number; name: string }[] = [];
    for (const b of BUILDING_LIST) {
      const prevLv = prevLevelsRef.current[b.id] ?? 0;
      const curLv = state.buildings[b.id]?.level ?? 0;
      if (prevLv === 0 && curLv >= 1) {
        const pos = TOWN_POSITIONS[b.id];
        newlyBuilt.push({ id: Date.now() + Math.random(), x: pos.x, y: pos.y, name: b.name });
      }
      prevLevelsRef.current[b.id] = curLv;
    }
    if (newlyBuilt.length > 0) {
      sound.victory();
      setBuildBursts((prev) => [...prev, ...newlyBuilt]);
      setTimeout(() => {
        const ids = new Set(newlyBuilt.map((nb) => nb.id));
        setBuildBursts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1300);
    }
  }, [state.buildings]);

  const [autoSkill, setAutoSkill] = useState(true);
  const [speed2x, setSpeed2x] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [joyKnob, setJoyKnob] = useState({ dx: 0, dy: 0, active: false });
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

  // Pan & pinch pointers
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panDragRef = useRef<{ sx: number; sy: number; cx: number; cy: number; moved: boolean } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  // Dedicated Commander joystick ref (never conflicts with map panning!)
  const joyRef = useRef<{ active: boolean; pointerId: number | null; cx: number; cy: number; dx: number; dy: number }>({
    active: false, pointerId: null, cx: 0, cy: 0, dx: 0, dy: 0,
  });

  const clampCam = (x: number, y: number, zoom: number) => {
    const vw = viewportRef.current?.clientWidth || 390;
    const vh = viewportRef.current?.clientHeight || 620;
    const z = Math.max(0.52, Math.min(1.35, zoom));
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

  const simRef = useRef({
    waveNum: state.defenseWave, mode: combatMode as UnifiedCombatMode,
    gateHp: 1100, gateMaxHp: 1100, specialQueue: [] as EnemyKind[],
    spawnTimer: 0.45, watchtowerCd: 0.5,
    kills: 0, waveKills: 0, tigerDamage: 0, lootRice: 0, lootEun: 0, shake: 0, nextId: 1,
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
    sim.kills = 0; sim.waveKills = 0; sim.tigerDamage = 0; sim.lootRice = 0; sim.lootEun = 0;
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
    } else if (mode === 'waegu') {
      sim.specialQueue = ['waegu', 'waegu', 'waegu', 'archer', 'waegu', 'boss'];
      setBannerText('왜구의 보복! 약탈 선단 격퇴전');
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
    const id = window.setInterval(() => setClock(performance.now() / 1000), 65);
    return () => window.clearInterval(id);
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

      const wallLv = stateRef.current.buildings.wall?.level ?? 0;
      const wtLv = stateRef.current.buildings.watchtower?.level ?? 0;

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

      // Heroes march out and crush enemies
      sim.heroes.forEach((h) => {
        if (h.swingAnim > 0) h.swingAnim = Math.max(0, h.swingAnim - dt);
        if (h.speechTimer && h.speechTimer > 0) h.speechTimer = Math.max(0, h.speechTimer - dt);
        else if (Math.random() < dt * 0.06 && sim.enemies.length > 0) {
          h.speech = HERO_QUOTES[Math.floor(Math.random() * HERO_QUOTES.length)];
          h.speechTimer = 2.6;
        }
        if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.05 * dt);
        h.atkCd -= dt;
        h.rage = Math.min(100, h.rage + dt * 7.5);
        if (autoSkillRef.current && h.rage >= 100 && sim.enemies.length > 0) castHeroSkill(h.id);

        if (h.isLeader && joyRef.current.active && (Math.abs(joyRef.current.dx) > 0.05 || Math.abs(joyRef.current.dy) > 0.05)) {
          const vx = joyRef.current.dx * h.speed;
          const vy = joyRef.current.dy * h.speed;
          h.x = Math.max(210, Math.min(W - 210, h.x + vx * dt));
          h.y = Math.max(46, Math.min(H - 28, h.y + vy * dt));
          h.isMoving = true;
          h.walkPhase += dt * 11;
          if (Math.abs(vx) > 2) h.facingLeft = vx < 0;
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
                  text: isCrit ? '치명 -' + dmg : '-' + dmg,
                  color: isCrit ? '#ffe066' : '#fff9e6',
                  size: isCrit ? 17 : 14,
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
          sim.shake = Math.max(sim.shake, 3);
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
              e.hp -= p.dmg; e.hitFlash = 0.16;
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
          setBannerText('제 ' + sim.waveNum + ' 침공! 강적 보스 출현!');
        } else {
          setBannerText('제 ' + clearedWave + ' 침공 돌파! 적군이 계속 몰려옵니다!');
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
          if (l.age > 0.65) l.flyingToHud = true;
        } else {
          const targetX = W * 0.5;
          const targetY = -30;
          const dx = targetX - l.x, dy = targetY - l.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          l.x += (dx / dist) * 560 * dt;
          l.y += (dy / dist) * 560 * dt;
          if (dist < 40 || l.age > 2.1) {
            if (l.kind === 'eun') sim.lootEun += l.amount; else sim.lootRice += l.amount;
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

        // Full-body sprite with flip & hit-flash
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(tilt);
        ctx.scale(e.facingLeft ? -1 : 1, 1);
        const img = imgsRef.current[e.assetKey];
        if (img && img.complete && img.naturalWidth > 0) {
          if (e.hitFlash > 0) ctx.filter = 'brightness(2.35) contrast(1.15)';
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
          ctx.font = '900 11px "Noto Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = '#2b1506';
          ctx.strokeText('👑 ' + e.name, e.x, by - 5);
          ctx.fillStyle = '#ffe066';
          ctx.fillText('👑 ' + e.name, e.x, by - 5);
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
          ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(drawX, footY, half * 0.72, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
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

        ctx.font = '900 10.5px "Noto Sans KR", sans-serif';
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
          ctx.font = '900 12px "Noto Sans KR", sans-serif';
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
        if (p.trail.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < p.trail.length; i++) {
            const frac = i / p.trail.length;
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = frac * 0.65;
            ctx.lineWidth = (p.kind === 'fire_arrow' ? 6.5 : 4.2) * frac;
            ctx.beginPath();
            ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.strokeStyle = '#2b1506'; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
        // Glowing arrowhead
        ctx.fillStyle = p.kind === 'fire_arrow' ? '#fff08a' : '#ffffff';
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(7, -4); ctx.lineTo(7, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Bold Cartoon-Outlined Floating Damage & Crit Numbers
      for (const f of sim.floats) {
        const popScale = f.isCrit && f.age < 0.16 ? 0.85 + (f.age / 0.16) * 0.42 : 1.0;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - f.age / 0.88);
        ctx.translate(f.x, f.y);
        ctx.scale(popScale, popScale);
        ctx.font = '900 ' + f.size + 'px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = f.isCrit ? 5 : 4;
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
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // 4-Directional Map Pan + 2-Finger Pinch Zoom
  const onMapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setSmoothCam(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      panDragRef.current = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchRef.current = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: cam.zoom };
      panDragRef.current = null;
    }
  };
  const onMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextZ = pinchRef.current.zoom * (dist / Math.max(10, pinchRef.current.dist));
      setCam((p) => clampCam(p.x, p.y, nextZ));
    } else if (panDragRef.current) {
      const dx = e.clientX - panDragRef.current.sx;
      const dy = e.clientY - panDragRef.current.sy;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) panDragRef.current.moved = true;
      const nx = panDragRef.current.cx - dx / cam.zoom;
      const ny = panDragRef.current.cy - dy / cam.zoom;
      setCam((p) => clampCam(nx, ny, p.zoom));
    }
  };
  const onMapPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) panDragRef.current = null;
  };

  // Dedicated Bottom-Left Virtual Joystick Pad
  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyRef.current = { active: true, pointerId: e.pointerId, cx, cy, dx: 0, dy: 0 };
    setJoyKnob({ dx: 0, dy: 0, active: true });
  };
  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyRef.current.active || joyRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const vx = e.clientX - joyRef.current.cx;
    const vy = e.clientY - joyRef.current.cy;
    const dist = Math.hypot(vx, vy);
    const maxR = 24;
    const dx = dist > 3 ? (vx / dist) * Math.min(1, dist / maxR) : 0;
    const dy = dist > 3 ? (vy / dist) * Math.min(1, dist / maxR) : 0;
    joyRef.current.dx = dx; joyRef.current.dy = dy;
    setJoyKnob({ dx, dy, active: true });
  };
  const onJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    joyRef.current = { active: false, pointerId: null, cx: 0, cy: 0, dx: 0, dy: 0 };
    setJoyKnob({ dx: 0, dy: 0, active: false });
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
    if (!currentQuest) return;
    if (questReady) {
      sound.victory();
      onClaimQuest(currentQuest.id);
      setQuestClaimBurst(currentQuest.title + ' 보상 수령!');
      window.setTimeout(() => setQuestClaimBurst(null), 2000);
    } else if (currentQuest.focusBuilding) {
      const pos = TOWN_POSITIONS[currentQuest.focusBuilding];
      jumpCamera(pos.x, pos.y, 0.80, currentQuest.focusBuilding);
    } else if (currentQuest.focusTab) {
      sound.tap();
      onSwitchTab(currentQuest.focusTab);
    }
  };

  const triggerHarvest = (bId: BuildingId, pos: { x: number; y: number }, amount: number, resource: Exclude<ResourceType, 'eunbyeong'>) => {
    sound.coin(); onCollectBuilding(bId);
    const id = effectIdRef.current++;
    setHarvestEffects((prev) => [...prev, { id, x: pos.x, y: pos.y, amount, resource }]);
    window.setTimeout(() => setHarvestEffects((prev) => prev.filter((e) => e.id !== id)), 950);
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

  // Format concise reward chips for the bottom main quest banner
  const questRewardChips = useMemo(() => {
    if (!currentQuest) return [];
    const chips: string[] = [];
    if (currentQuest.reward.wood) chips.push('+' + formatNum(currentQuest.reward.wood) + ' 목재');
    if (currentQuest.reward.rice) chips.push('+' + formatNum(currentQuest.reward.rice) + ' 미곡');
    if (currentQuest.reward.eunbyeong) chips.push('+' + formatNum(currentQuest.reward.eunbyeong) + ' 은병');
    return chips.slice(0, 2);
  }, [currentQuest]);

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
          {/* Walking Goryeo Villagers with Chibi Cartoon Sprites & Occasional Speech Bubbles */}
          {VILLAGER_ROUTES.map((v, idx) => {
            const p = sampleRoute(v.points, clock * v.speed + v.phase);
            const bob = Math.abs(Math.sin(clock * 7 + v.id)) * 3.5;
            const quoteCycle = Math.floor((clock + idx * 3.7) / 8);
            const quotePhase = (clock + idx * 3.7) % 8;
            const showBubble = idx < 3 && quotePhase < 2.6;
            const quoteText = VILLAGER_QUOTES[(quoteCycle + idx) % VILLAGER_QUOTES.length];
            return (
              <div key={v.id} className="pointer-events-none absolute z-10" style={{ left: p.x, top: p.y, transform: 'translate(-50%, -85%)' }}>
                {showBubble && (
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#fff9e6]/95 border-[1.5px] border-[#3b2008] text-[9.5px] font-black text-[#3b2008] whitespace-nowrap shadow-md">
                    {quoteText}
                    <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-[#fff9e6] border-r-[1.5px] border-b-[1.5px] border-[#3b2008] rotate-45" />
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
                  </div>
                  <div className="-mt-1.5 w-6 h-2 rounded-full bg-black/30" />
                </div>
              </div>
            );
          })}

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

                {/* Kingshot Floating Tappable Resource Harvest Bubble */}
                {canCollect && b.produces && (
                  <button
                    onClick={(e) => { e.stopPropagation(); triggerHarvest(b.id, pos, Math.floor(bs.pendingCollect), b.produces!); }}
                    className="absolute -top-11 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 pl-1.5 pr-2.5 py-1 rounded-full bg-gradient-to-b from-[#fff5cf] to-[#ffd45c] border-[2.5px] border-[#4e2809] shadow-[0_4px_0_#3b1d06,0_6px_12px_rgba(0,0,0,0.4)] text-[#361c04] text-[11px] font-black animate-comic-bounce cursor-pointer whitespace-nowrap"
                  >
                    <AssetImg assetKey="ui_harvest_crate" alt="수확" className="w-5 h-5 object-contain shrink-0" />
                    <AssetImg assetKey={resIconMap[b.produces]} alt={b.produces} className="w-4 h-4 object-contain shrink-0 -ml-1" />
                    <span>+{formatNum(bs.pendingCollect)}</span>
                  </button>
                )}

                <button
                  onClick={() => { if (!panDragRef.current?.moved) { sound.tap(); onSelectBuilding(b.id); } }}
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
                      <AssetImg assetKey={b.assetKey} alt={b.name} className={'w-full h-full object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.5)] ' + (isUpgrading ? 'opacity-85' : '')} />
                    )}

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
                  ) : (
                    <div className="-mt-1.5 px-2.5 py-0.5 rounded-full ks-wood-bar text-[11px] font-black text-[#fff5dc] flex items-center gap-1 whitespace-nowrap">
                      <span>{b.name}</span>
                      <span className="text-[#ffd95e]">{isUnbuilt ? '신축' : 'Lv.' + bs.level}</span>
                    </div>
                  )}

                  {isUpgrading && (
                    <div className="mt-1 w-28 px-1.5 py-0.5 rounded-full ks-wood-bar border-[#ffd95e]">
                      <div className="flex items-center justify-between text-[9.5px] font-black text-[#ffe478] mb-0.5">
                        <span>{isUnbuilt ? '개척중' : '증축중'}</span><span>{formatSec(remSec)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#241205] overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#ff9e22] to-[#ffe66d]" style={{ width: pct + '%' }} />
                      </div>
                    </div>
                  )}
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
              onClick={() => { if (!panDragRef.current?.moved) { sound.tap(); onSelectBuilding('wall'); } }}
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

          {/* Golden Dust & Sparkle Burst on New Construction Completion */}
          {buildBursts.map((bb) => (
            <div key={bb.id} className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-1/2" style={{ left: bb.x, top: bb.y }}>
              <div className="w-36 h-36 rounded-full bg-radial from-[#ffe787]/85 via-[#88e882]/40 to-transparent animate-ping" />
              <div className="absolute inset-0 flex items-center justify-center animate-harvest-float">
                <div className="px-3.5 py-1 rounded-full ks-btn-gold text-xs font-black whitespace-nowrap shadow-xl border-2 border-[#fff5d6]">
                  ✨ {bb.name} 신축 완료!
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
      </div>

      {/* ============================================================
          AUTHENTIC KINGSHOT VIEWPORT HUD OVERLAYS (v8)
         ============================================================ */}
      {/* Top-Left: Compact Wilderness Prosperity Pill */}
      <div className="absolute top-1.5 left-1.5 z-30">
        <div className="px-2 py-0.5 rounded-xl bg-[#38210f]/92 border-2 border-[#d4a254] text-[9.5px] font-black text-[#fff3d1] flex items-center gap-1 shadow-md">
          <AssetImg assetKey={builtCount >= 6 ? 'ui_nav_town' : 'ui_plot_signpost'} alt="개척도" className="w-4 h-4 object-contain shrink-0" />
          <span>{builtCount >= 6 ? '고을 번영' : '황무지'}</span>
          <span className="text-[#ffd95e] tabular-nums">{builtCount}/{BUILDING_LIST.length}</span>
        </div>
      </div>

      {/* Top-Center: Sleek Kingshot Non-Stop Wave & Defense HP Pill */}
      <div className="pointer-events-none absolute top-1.5 left-[96px] right-[108px] z-30">
        <div className="px-2 py-1 rounded-xl bg-[#38210f]/92 border-2 border-[#ffd95e]/90 shadow-lg">
          <div className="flex items-center justify-between text-[9.5px] font-black text-[#fff5dc] game-outline-sm leading-none mb-1">
            <span className="flex items-center gap-1 text-[#ffe478]">
              <Swords className="w-3 h-3 text-[#ff8b5e]" />
              제{hudSnap.wave}침공
            </span>
            <span className="text-[#7bf28a] tabular-nums">적 {hudSnap.activeEnemies} · {hudSnap.waveKills}/{KILLS_PER_WAVE}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[8.5px] font-black text-[#ffd95e] whitespace-nowrap">{wallLabel}</span>
            <div className="flex-1 h-2 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38b853] to-[#7bf28a] transition-all"
                style={{ width: Math.max(4, Math.round((hudSnap.gateHp / Math.max(1, hudSnap.gateMaxHp)) * 100)) + '%' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* PILLAR 1: KINGSHOT LEFT CIRCULAR MEDALLION RAIL (44x44px Wooden-Gold Medallions) */}
      <div className="absolute top-[42px] left-2 z-30 flex flex-col items-center gap-3">
        {/* 1. Builder Queue Medallion */}
        <button
          onClick={handleBuilderMedallionTap}
          className="ks-medallion"
          title={activeUpgrades.length > 0 ? '건설 현장으로 이동' : '추천 황무지 부지로 이동'}
        >
          <AssetImg assetKey="ui_builder_hammer" alt="건설" className="w-7 h-7 object-contain drop-shadow" />
          <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-[#e03e32] border border-[#fff5dc] text-[8.5px] font-black text-white flex items-center justify-center shadow">
            {activeUpgrades.length}/2
          </span>
          <span className="ks-medallion-label">
            {activeUpgrades.length > 0
              ? formatSec(Math.max(0, Math.ceil(((state.buildings[activeUpgrades[0].id].upgradeEndAt ?? now) - now) / 1000)))
              : '건설'}
          </span>
        </button>

        {/* 2. Tiger Hunt Event Medallion */}
        <button
          onClick={() => { sound.tap(); onOpenEvents('tiger'); }}
          className="ks-medallion"
          title="백두산 대호 사냥"
        >
          <AssetImg assetKey="ui_event_tiger" alt="대호" className="w-7 h-7 object-contain drop-shadow" />
          {state.events.tigerAttemptsLeft > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#ff3b30] border-[1.5px] border-[#fff5dc] shadow" />
          )}
          <span className="ks-medallion-label">대호</span>
        </button>

        {/* 3. Waegu Raid Event Medallion */}
        <button
          onClick={() => { sound.tap(); onOpenEvents('waegu'); }}
          className="ks-medallion"
          title="왜구의 보복"
        >
          <AssetImg assetKey="ui_event_waegu" alt="왜구" className="w-7 h-7 object-contain drop-shadow" />
          {state.events.waeguWaveCleared < 3 && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#ff3b30] border-[1.5px] border-[#fff5dc] shadow" />
          )}
          <span className="ks-medallion-label">왜구</span>
        </button>

        {/* 4. Royal Edicts Medallion */}
        <button
          onClick={() => { sound.tap(); onOpenEdicts(); }}
          className="ks-medallion"
          title="조정 교서"
        >
          <AssetImg assetKey="ui_edict" alt="교서" className="w-7 h-7 object-contain drop-shadow" />
          {edictReady && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#ff3b30] border-[1.5px] border-[#fff5dc] shadow" />
          )}
          <span className="ks-medallion-label">교서</span>
        </button>
      </div>

      {/* Right Vertical Rail: Camera Quick-Jump + Zoom + Auto/2x Speed */}
      <div className="absolute top-1.5 right-1.5 z-30 flex flex-col gap-1 items-end">
        <div className="flex gap-1">
          <button onClick={() => jumpCamera(540, 420, 0.68)} className="px-2 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black flex items-center gap-1 cursor-pointer" title="관아 영지로 이동">
            <Landmark className="w-3 h-3 text-[#ffd95e]" /><span>관아</span>
          </button>
          <button onClick={() => jumpCamera(540, 1255, 0.78)} className="px-2 py-1 rounded-lg ks-btn-red text-[9.5px] font-black flex items-center gap-1 cursor-pointer" title="실시간 계곡 전장으로 이동">
            <Swords className="w-3 h-3" /><span>전장</span>
          </button>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setCam((p) => clampCam(p.x, p.y, p.zoom + 0.14))} className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer" title="확대"><Plus className="w-3.5 h-3.5" /></button>
          <button onClick={() => setCam((p) => clampCam(p.x, p.y, p.zoom - 0.14))} className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer" title="축소"><Minus className="w-3.5 h-3.5" /></button>
          <button onClick={() => setAutoSkill((v) => !v)} className={'px-1.5 h-6 rounded-lg text-[9px] font-black cursor-pointer ' + (autoSkill ? 'ks-btn-green' : 'ks-btn-wood')}>자동</button>
          <button onClick={() => setSpeed2x((v) => !v)} className={'px-1.5 h-6 rounded-lg text-[9px] font-black cursor-pointer ' + (speed2x ? 'ks-btn-gold' : 'ks-btn-wood')}>2배</button>
        </div>
      </div>

      {/* Compact Active Upgrade Speedup Pill (Right-Middle, only when building) */}
      {activeUpgrades.length > 0 && (
        <div className="absolute top-[74px] right-1.5 z-30 flex flex-col gap-1">
          {activeUpgrades.slice(0, 1).map((b) => {
            const bs = state.buildings[b.id];
            const rem = bs.upgradeEndAt ? Math.max(0, Math.ceil((bs.upgradeEndAt - now) / 1000)) : 0;
            return (
              <div key={b.id} className="px-2 py-1 rounded-xl ks-wood-bar flex items-center gap-1.5 text-[9.5px] font-black text-[#fff5dc]">
                <AssetImg assetKey="ui_builder_hammer" alt="건설" className="w-3.5 h-3.5 object-contain shrink-0" />
                <span className="max-w-[54px] truncate">{b.name}</span>
                <span className="text-[#ffd95e] tabular-nums">{formatSec(rem)}</span>
                <button onClick={() => { sound.tap(); onSpeedupBuilding(b.id, 'item1m'); }} className="px-1.5 py-0.5 rounded-md ks-btn-gold text-[9px] flex items-center gap-0.5 cursor-pointer">
                  <Zap className="w-2.5 h-2.5" />가속
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* PILLAR 2: KINGSHOT ICONIC BOTTOM MAIN QUEST BANNER (주 임무) */}
      {currentQuest && (
        <button
          onClick={handleMainQuestTap}
          className={
            'absolute left-[76px] right-2 bottom-[60px] z-30 px-2 py-1.5 rounded-2xl flex items-center gap-2 cursor-pointer text-left transition-transform active:scale-[0.98] ' +
            (questReady
              ? 'bg-gradient-to-b from-[#6e4214] to-[#472608] border-2 border-[#ffe26a] shadow-[0_0_16px_rgba(255,217,94,0.65),0_4px_0_#2c1404]'
              : 'ks-wood-bar border-[#e6b85c]')
          }
        >
          {/* Left Quest Scroll Medallion */}
          <div className="relative w-9 h-9 rounded-full bg-[#361c07] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow-inner">
            <AssetImg assetKey="ui_quest_scroll" alt="주 임무" className="w-7 h-7 object-contain" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-[#c9342a] border border-[#fff5dc] text-[7.5px] font-black text-white leading-tight">
              {currentQuest.chapter}장
            </span>
          </div>

          {/* Center Title + Progress + Reward Preview */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] font-black text-[#fff7e2] game-outline-sm truncate">
                {currentQuest.title}
              </span>
              {questProg && (
                <span className={'text-[9.5px] font-black tabular-nums shrink-0 ' + (questReady ? 'text-[#7bf28a]' : 'text-[#ffd95e]')}>
                  {questProg.current}/{questProg.target}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              {questProg && (
                <div className="w-14 h-1.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden shrink-0">
                  <div
                    className={'h-full transition-all ' + (questReady ? 'bg-[#56e86b]' : 'bg-[#ffd95e]')}
                    style={{ width: Math.min(100, Math.round((questProg.current / Math.max(1, questProg.target)) * 100)) + '%' }}
                  />
                </div>
              )}
              <span className="text-[8.5px] font-bold text-[#ffe6a3] truncate">
                {questRewardChips.join(' · ')}
              </span>
            </div>
          </div>

          {/* Right Action Pill (수령 / 이동) */}
          <span
            className={
              'px-2 py-1 rounded-xl text-[10px] font-black shrink-0 ' +
              (questReady ? 'ks-btn-gold animate-comic-bounce' : 'ks-btn-wood text-[#ffe478]')
            }
          >
            {questReady ? '수령' : '이동'}
          </span>
        </button>
      )}

      {/* Quest Claim Celebratory Toast */}
      {questClaimBurst && (
        <div className="pointer-events-none absolute bottom-[122px] left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full ks-btn-gold text-xs font-black whitespace-nowrap shadow-2xl animate-hero-pop">
          ✨ {questClaimBurst}
        </div>
      )}

      {/* Dedicated Bottom-Left Commander Virtual Joystick */}
      <div
        onPointerDown={onJoyDown}
        onPointerMove={onJoyMove}
        onPointerUp={onJoyUp}
        onPointerCancel={onJoyUp}
        className="absolute left-2 bottom-[60px] z-30 w-[62px] h-[62px] rounded-full bg-[#3e2412]/78 border-2 border-[#ffd95e]/90 shadow-xl flex items-center justify-center touch-none cursor-pointer"
        title="성주 직접 이동 조이스틱"
      >
        <div
          className="w-7 h-7 rounded-full ks-btn-gold flex items-center justify-center pointer-events-none shadow-md"
          style={{ transform: 'translate(' + (joyKnob.dx * 16) + 'px, ' + (joyKnob.dy * 16) + 'px)' }}
        >
          <Swords className="w-3.5 h-3.5 text-[#361c04]" />
        </div>
        <span className="pointer-events-none absolute -bottom-3 text-[8px] font-black text-[#fff5dc] game-outline-sm whitespace-nowrap">성주 조작</span>
      </div>

      {/* Boss HP Bar */}
      {hudSnap.bossMaxHp > 0 && (
        <div className="pointer-events-none absolute top-[54px] left-1/2 -translate-x-1/2 w-[54%] z-30 px-2 py-1 rounded-xl ks-wood-bar border-[#ffd95e]">
          <div className="flex items-center justify-between text-[9.5px] font-black text-[#ffe478] game-outline-sm mb-0.5">
            <span className="flex items-center gap-1"><Skull className="w-3 h-3 text-[#ff6b5e]" />{hudSnap.bossName}</span>
            <span>{formatNum(hudSnap.bossHp)}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#e04338] via-[#ff7b29] to-[#ffd95e]" style={{ width: Math.round((hudSnap.bossHp / hudSnap.bossMaxHp) * 100) + '%' }} />
          </div>
        </div>
      )}

      {/* Non-Blocking Golden Horn Wave / Boss Toast */}
      {bannerText && (
        <div className="pointer-events-none absolute top-[84px] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full ks-ribbon text-[10.5px] font-black whitespace-nowrap shadow-xl animate-hero-pop">
          <span className="game-outline-sm">{bannerText}</span>
        </div>
      )}

      {/* Bottom Compact Kingshot Hero Ultimate Skill Bar */}
      <div className="absolute bottom-1.5 inset-x-1.5 z-30 flex items-center justify-center gap-1.5">
        {hudSnap.heroRages.map((h) => {
          const ready = h.rage >= 100;
          return (
            <button
              key={h.id}
              onClick={() => castHeroSkill(h.id)}
              className={
                'relative flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl border-2 cursor-pointer transition-transform active:scale-95 ' +
                (ready
                  ? 'bg-gradient-to-b from-[#ffe785] via-[#f7b731] to-[#d97706] border-[#fff5c0] text-[#361c04] ks-ult-ready'
                  : 'bg-[#4a2c14]/92 border-[#8c5a30] text-[#fff5dc]')
              }
            >
              <div className="relative w-8 h-8 rounded-lg overflow-hidden border-2 border-[#ffd95e] shrink-0 bg-[#2b180b]">
                <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover" />
                {ready && (
                  <span className="absolute inset-0 bg-[#ffd95e]/30 flex items-center justify-center">
                    <Flame className="w-4 h-4 text-[#fff7d6] drop-shadow" />
                  </span>
                )}
              </div>
              <div className="flex flex-col items-start min-w-0">
                <span className={'text-[9.5px] font-black leading-none truncate max-w-[52px] ' + (ready ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm')}>
                  {ready ? '필살!' : h.name}
                </span>
                <div className="mt-1 w-11 h-1.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
                  <div className={'h-full transition-all ' + (ready ? 'bg-[#4cd15e]' : 'bg-[#ffd95e]')} style={{ width: h.rage + '%' }} />
                </div>
              </div>
              {ready && (
                <Sparkles className="w-3 h-3 text-[#fff9d6] absolute -top-1 -right-1 drop-shadow" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
