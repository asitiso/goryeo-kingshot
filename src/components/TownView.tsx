import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2, Hammer, Landmark, Minus, Plus, Shield, Skull, Sparkles, Swords, Zap,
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

interface HarvestEffect { id: number; x: number; y: number; amount: number; resource: Exclude<ResourceType, 'eunbyeong'>; }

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
  barracks:   { x: 325, y: 565, scale: 1.14 },
  archery:    { x: 755, y: 565, scale: 1.14 },
  sawmill:    { x: 150, y: 675, scale: 1.02 },
  stables:    { x: 375, y: 745, scale: 1.06 },
  mine:       { x: 685, y: 745, scale: 1.06 },
  quarry:     { x: 925, y: 675, scale: 1.02 },
  watchtower: { x: 815, y: 790, scale: 1.22 },
  wall:       { x: 540, y: 895, scale: 1.45 },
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

interface VillagerRoute { id: number; robeColor: string; trimColor: string; speed: number; phase: number; points: [number, number][]; }
const VILLAGER_ROUTES: VillagerRoute[] = [
  { id: 1, robeColor: '#fff5dc', trimColor: '#3da597', speed: 0.055, phase: 0.0, points: [[200, 420], [380, 410], [540, 390], [340, 560]] },
  { id: 2, robeColor: '#48b8a8', trimColor: '#ffd95e', speed: 0.048, phase: 0.25, points: [[540, 220], [690, 260], [790, 430], [540, 480]] },
  { id: 3, robeColor: '#d9a86c', trimColor: '#5c3a21', speed: 0.052, phase: 0.52, points: [[880, 650], [700, 620], [540, 560], [740, 420]] },
  { id: 4, robeColor: '#f2e0ba', trimColor: '#c93a2e', speed: 0.046, phase: 0.78, points: [[190, 650], [390, 670], [540, 620], [320, 470]] },
  { id: 5, robeColor: '#e8dfc8', trimColor: '#486b5e', speed: 0.05, phase: 0.14, points: [[540, 740], [450, 660], [540, 510], [630, 660]] },
  { id: 6, robeColor: '#c9a36a', trimColor: '#3b2b1d', speed: 0.044, phase: 0.64, points: [[310, 260], [460, 260], [540, 350], [340, 360]] },
];

function sampleRoute(points: [number, number][], t: number) {
  const n = points.length;
  const scaled = (((t % 1) + 1) % 1) * n;
  const idx = Math.floor(scaled) % n;
  const next = (idx + 1) % n;
  const frac = scaled - Math.floor(scaled);
  const [x1, y1] = points[idx];
  const [x2, y2] = points[next];
  return { x: x1 + (x2 - x1) * frac, y: y1 + (y2 - y1) * frac, facingLeft: x2 < x1 };
}

interface LiveHero {
  speech?: string; speechTimer?: number;
  id: string; name: string; rarity: 'SSR' | 'SR' | 'R'; assetKey: string; battleSpriteKey: string; skillName: string; skillEffect: string;
  isLeader: boolean; isRanged: boolean; x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; atk: number; range: number; speed: number; atkCd: number; rage: number; swingAnim: number;
  facingLeft: boolean; walkPhase: number; isMoving: boolean; lungeDirX: number; lungeDirY: number;
}
interface LiveGuard {
  id: number; kind: 'infantry' | 'archer'; x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; atk: number; atkCd: number; swingAnim: number;
}
interface LiveEnemy {
  id: number; kind: 'raider' | 'cavalry' | 'mongol' | 'waegu' | 'boss' | 'tiger'; name: string; assetKey: string;
  x: number; y: number; hp: number; maxHp: number; atk: number; speed: number; radius: number;
  atkCd: number; hitFlash: number; walkPhase: number; aoeCd?: number;
}
interface LiveProjectile { id: number; x: number; y: number; vx: number; vy: number; dmg: number; color: string; life: number; }
interface LiveLoot { id: number; x: number; y: number; kind: 'rice' | 'eun'; amount: number; age: number; }
interface LiveFloatText { id: number; x: number; y: number; text: string; color: string; size: number; age: number; }
interface LiveVfx { id: number; kind: 'slash' | 'ring' | 'explosion' | 'smoke' | 'heal' | 'boss_telegraph'; x: number; y: number; radius: number; color: string; age: number; maxAge: number; dmgApplied?: boolean; dmg?: number; }

export const TownView: React.FC<TownViewProps> = ({
  state, combatMode, onChangeCombatMode, onSelectBuilding, onCollectBuilding,
  onClaimQuest, onOpenEvents, onOpenEdicts, onSpeedupBuilding, onSwitchTab,
  onWaveVictory, onTigerFinish, onWaeguVictory,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // Start camera showing BOTH upper open wilderness town clearing + valley choke + live non-stop battle!
  const [cam, setCam] = useState({ x: WORLD_W * 0.5, y: 860, zoom: 0.66 });
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const [buildBursts, setBuildBursts] = useState<{ id: number; x: number; y: number; name: string }[]>([]);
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
      setBuildBursts((prev) => [...prev, ...newlyBuilt]);
      setTimeout(() => {
        const ids = new Set(newlyBuilt.map((nb) => nb.id));
        setBuildBursts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1100);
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

  const jumpCamera = (tx: number, ty: number, tz?: number) => {
    sound.tap();
    setCam((prev) => clampCam(tx, ty, tz ?? prev.zoom));
  };

  const simRef = useRef({
    waveNum: state.defenseWave, mode: combatMode as UnifiedCombatMode,
    gateHp: 1100, gateMaxHp: 1100, specialQueue: [] as LiveEnemy['kind'][],
    spawnTimer: 0.45, watchtowerCd: 0.5,
    kills: 0, waveKills: 0, tigerDamage: 0, lootRice: 0, lootEun: 0, shake: 0, nextId: 1,
    heroes: [] as LiveHero[], guards: [] as LiveGuard[], enemies: [] as LiveEnemy[],
    projectiles: [] as LiveProjectile[], loots: [] as LiveLoot[], floats: [] as LiveFloatText[], vfx: [] as LiveVfx[],
  });

  useEffect(() => {
    const keys = [
      'unit_enemy_khitan', 'unit_enemy_boss', 'unit_enemy_mongol', 'unit_enemy_waegu',
      'unit_boss_tiger', 'unit_infantry', 'unit_archer',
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

  const makeEnemy = (kind: LiveEnemy['kind'], waveNum: number, x: number, y: number): LiveEnemy => {
    const wScale = 1 + (waveNum - 1) * 0.16;
    const isBoss = kind === 'boss' || kind === 'tiger';
    const cfg = {
      raider:  { name: '거란 척후병', assetKey: 'unit_enemy_khitan', hp: 210, atk: 11, spd: 54, rad: 22 },
      cavalry: { name: '거란 철기병', assetKey: 'unit_enemy_khitan', hp: 280, atk: 15, spd: 64, rad: 24 },
      mongol:  { name: '몽골 기마병', assetKey: 'unit_enemy_mongol', hp: 310, atk: 17, spd: 68, rad: 24 },
      waegu:   { name: '왜구 약탈자', assetKey: 'unit_enemy_waegu',  hp: 250, atk: 15, spd: 58, rad: 23 },
      boss:    { name: '거란 대장군', assetKey: 'unit_enemy_boss',   hp: 880, atk: 32, spd: 38, rad: 33 },
      tiger:   { name: '백두산 대호', assetKey: 'unit_boss_tiger',   hp: 1220, atk: 36, spd: 44, rad: 35 },
    }[kind];
    return {
      id: simRef.current.nextId++,
      kind,
      name: cfg.name,
      assetKey: cfg.assetKey,
      x,
      y,
      hp: Math.round(cfg.hp * wScale),
      maxHp: Math.round(cfg.hp * wScale),
      atk: Math.round(cfg.atk * wScale),
      speed: cfg.spd,
      radius: cfg.rad,
      atkCd: 0.45,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      aoeCd: isBoss ? 3.8 : undefined,
    };
  };

  const pickStandardEnemyKind = (waveNum: number): LiveEnemy['kind'] => {
    const r = Math.random();
    if (waveNum >= 3 && r < 0.24) return 'mongol';
    if (waveNum >= 2 && r < 0.46) return 'cavalry';
    if (r < 0.64) return 'waegu';
    return 'raider';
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
    sim.spawnTimer = 0.7;

    const squadIds = (st.squad.length > 0 ? st.squad : ['gang_gamchan', 'yang_gyu', 'cheok_jungyeong'])
      .filter((id) => st.heroes[id]?.unlocked).slice(0, 4);
    const spreadX = [0.50, 0.41, 0.59, 0.48];
    const spreadY = [0.32, 0.24, 0.24, 0.17];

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
        atk: Math.round(def.baseAtk * mult * 0.40), range: isRanged ? 180 : 54,
        speed: idx === 0 ? 160 : 118, atkCd: 0.2 * idx, rage: idx === 0 ? 65 : 35 + idx * 12, swingAnim: 0,
        facingLeft: false, walkPhase: idx * 1.3, isMoving: false, lungeDirX: 0, lungeDirY: 1,
      };
    });

    sim.guards = [
      { id: 1, kind: 'infantry', x: W * 0.44, y: 115, homeX: W * 0.44, homeY: 120, hp: 380, maxHp: 380, atk: 26 + wtLv * 4, atkCd: 0.3, swingAnim: 0 },
      { id: 2, kind: 'infantry', x: W * 0.56, y: 115, homeX: W * 0.56, homeY: 120, hp: 380, maxHp: 380, atk: 26 + wtLv * 4, atkCd: 0.5, swingAnim: 0 },
      { id: 3, kind: 'archer', x: W * 0.37, y: 74, homeX: W * 0.37, homeY: 74, hp: 280, maxHp: 280, atk: 22 + wtLv * 4, atkCd: 0.4, swingAnim: 0 },
      { id: 4, kind: 'archer', x: W * 0.63, y: 74, homeX: W * 0.63, homeY: 74, hp: 280, maxHp: 280, atk: 22 + wtLv * 4, atkCd: 0.6, swingAnim: 0 },
    ];

    if (mode === 'tiger') {
      sim.specialQueue = ['raider', 'tiger', 'raider', 'cavalry', 'raider'];
      setBannerText('백두산 대호 습격! 계곡 긴급 토벌');
    } else if (mode === 'waegu') {
      sim.specialQueue = ['waegu', 'waegu', 'waegu', 'waegu', 'waegu', 'boss'];
      setBannerText('왜구의 보복! 약탈 선단 격퇴전');
    } else {
      sim.specialQueue = [];
    }

    // Immediately pre-spawn 5 active raiders staggered up the valley road so combat is NON-STOP from frame 1!
    for (let v = 0; v < 7; v++) {
      const k: LiveEnemy['kind'] =
        mode === 'tiger' && v === 2
          ? 'tiger'
          : mode === 'waegu'
          ? 'waegu'
          : pickStandardEnemyKind(waveNum);
      const laneX = W * (0.40 + (v % 3) * 0.10 + (Math.random() - 0.5) * 0.04);
      const startY = 215 + v * 58;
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

  const castHeroSkill = (heroId: string) => {
    const sim = simRef.current;
    const hero = sim.heroes.find((h) => h.id === heroId);
    if (!hero || hero.rage < 100) return;
    hero.rage = 0;
    hero.speech = hero.skillName + '!';
    hero.speechTimer = 2.8; hero.swingAnim = 0.45; sim.shake = 8; sound.skill();
    const target = sim.enemies[0];
    const tx = target ? target.x : WORLD_W * 0.5;
    const ty = target ? target.y : BATTLE_H * 0.46;
    const skillDmg = Math.round(hero.atk * 3.4);
    if (hero.skillEffect === 'heal_buff') {
      sim.heroes.forEach((h) => { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.35)); });
      sim.gateHp = Math.min(sim.gateMaxHp, sim.gateHp + Math.round(sim.gateMaxHp * 0.15));
      sim.vfx.push({ id: sim.nextId++, kind: 'heal', x: hero.x, y: hero.y, radius: 110, color: '#4cd15e', age: 0, maxAge: 0.65 });
      sim.floats.push({ id: sim.nextId++, x: hero.x, y: hero.y - 28, text: hero.skillName + '! 치유', color: '#7bf28a', size: 17, age: 0 });
    } else if (hero.skillEffect === 'cannon_barrage') {
      for (let i = 0; i < 3; i++) {
        const ex = Math.max(260, Math.min(WORLD_W - 260, tx + (i - 1) * 68));
        const ey = Math.max(60, Math.min(BATTLE_H - 40, ty + (i === 1 ? -22 : 18)));
        sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: ex, y: ey, radius: 72, color: '#ff7b29', age: 0, maxAge: 0.55 });
        sim.enemies.forEach((e) => {
          if (Math.hypot(e.x - ex, e.y - ey) <= 92) {
            e.hp -= skillDmg; e.hitFlash = 0.22; e.y = Math.min(BATTLE_H - 20, e.y + 12);
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 22, text: '화포 -' + skillDmg, color: '#ffcf48', size: 17, age: 0 });
          }
        });
      }
    } else {
      sim.vfx.push({ id: sim.nextId++, kind: 'ring', x: tx, y: ty, radius: 110, color: '#ffd95e', age: 0, maxAge: 0.48 });
      sim.enemies.forEach((e) => {
        if (Math.hypot(e.x - tx, e.y - ty) <= 130) {
          e.hp -= skillDmg; e.hitFlash = 0.22; e.y = Math.min(BATTLE_H - 20, e.y + 10);
          sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 22, text: '치명 -' + skillDmg, color: '#ffe066', size: 17, age: 0 });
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

      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - rawDt * 24);

      const wallLv = stateRef.current.buildings.wall?.level ?? 0;
      const wtLv = stateRef.current.buildings.watchtower?.level ?? 0;

      // RELENTLESS NON-STOP ENEMY SPAWNER (Zero dead air!)
      sim.spawnTimer -= dt;
      if (sim.mode === 'standard') {
        if (sim.spawnTimer <= 0 && sim.enemies.length < 14) {
          const burst = sim.enemies.length < 5 ? 2 : 1;
          for (let b = 0; b < burst; b++) {
            const kind = pickStandardEnemyKind(sim.waveNum);
            const laneX = W * (0.36 + Math.random() * 0.28);
            sim.enemies.push(makeEnemy(kind, sim.waveNum, laneX, H - 6 - b * 24));
          }
          // Keep 5-10+ enemies actively streaming & clashing at all times!
          sim.spawnTimer = sim.enemies.length < 6 ? 0.55 : 0.90 + Math.random() * 0.45;
        }
      } else {
        if (sim.specialQueue.length > 0 && sim.spawnTimer <= 0) {
          const kind = sim.specialQueue.shift()!;
          const laneX = W * (0.38 + Math.random() * 0.24);
          sim.enemies.push(makeEnemy(kind, sim.waveNum, laneX, H - 6));
          sim.spawnTimer = kind === 'boss' || kind === 'tiger' ? 2.1 : 1.0;
        }
      }

      // Watchtower fires arrows ONLY once built (Lv.1+)
      if (wtLv > 0) {
        sim.watchtowerCd -= dt;
        if (sim.watchtowerCd <= 0 && sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => (e.y < best.y ? e : best), sim.enemies[0]);
          const sx = 760, sy = 6;
          const dist = Math.max(1, Math.hypot(target.x - sx, target.y - sy));
          sim.projectiles.push({
            id: sim.nextId++, x: sx, y: sy, vx: ((target.x - sx) / dist) * 390, vy: ((target.y - sy) / dist) * 390,
            dmg: 28 + wtLv * 11, color: '#ffe078', life: 1.6,
          });
          sim.watchtowerCd = Math.max(0.42, 0.90 - wtLv * 0.03);
        }
      }

      const joy = joyRef.current;
      sim.heroes.forEach((h) => {
        if (h.hp <= 0) { h.hp = Math.round(h.maxHp * 0.65); h.x = h.homeX; h.y = 35; }
        if (h.swingAnim > 0) h.swingAnim = Math.max(0, h.swingAnim - dt);
        h.atkCd -= dt;
        h.rage = Math.min(100, h.rage + dt * 11.5);
        if (autoSkillRef.current && h.rage >= 100 && sim.enemies.length > 0) castHeroSkill(h.id);
        if (h.speechTimer && h.speechTimer > 0) {
          h.speechTimer -= dt;
          if (h.speechTimer <= 0) h.speech = undefined;
        } else if (sim.enemies.length > 0 && Math.random() < dt * 0.09) {
          h.speech = HERO_QUOTES[Math.floor(Math.random() * HERO_QUOTES.length)];
          h.speechTimer = 2.6;
        }

        const prevX = h.x, prevY = h.y;
        if (h.isLeader && joy.active && (Math.abs(joy.dx) > 0.05 || Math.abs(joy.dy) > 0.05)) {
          h.x = Math.max(200, Math.min(W - 200, h.x + joy.dx * h.speed * 1.45 * dt));
          h.y = Math.max(28, Math.min(H - 35, h.y + joy.dy * h.speed * 1.45 * dt));
        } else if (sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) =>
            Math.hypot(e.x - h.x, e.y - h.y) < Math.hypot(best.x - h.x, best.y - h.y) ? e : best
          );
          const dist = Math.hypot(target.x - h.x, target.y - h.y);
          if (dist > h.range) {
            h.x += ((target.x - h.x) / dist) * h.speed * dt;
            h.y += ((target.y - h.y) / dist) * h.speed * dt;
          }
        } else {
          const dx = h.homeX - h.x, dy = h.homeY - h.y, d = Math.hypot(dx, dy);
          if (d > 8) { h.x += (dx / d) * h.speed * 0.7 * dt; h.y += (dy / d) * h.speed * 0.7 * dt; }
        }
        const mvX = h.x - prevX, mvY = h.y - prevY;
        const mvDist = Math.hypot(mvX, mvY);
        h.isMoving = mvDist > 0.35;
        if (h.isMoving) {
          h.walkPhase += dt * (h.isLeader ? 12.5 : 10.5);
          if (Math.abs(mvX) > 0.25) h.facingLeft = mvX < 0;
        }

        if (h.atkCd <= 0 && sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) =>
            Math.hypot(e.x - h.x, e.y - h.y) < Math.hypot(best.x - h.x, best.y - h.y) ? e : best
          );
          const dist = Math.hypot(target.x - h.x, target.y - h.y);
          if (dist <= h.range + 18) {
            h.atkCd = h.isRanged ? 0.72 : 0.62;
            h.swingAnim = 0.25;
            if (Math.abs(target.x - h.x) > 3) h.facingLeft = target.x < h.x;
            const norm = Math.max(1, dist);
            h.lungeDirX = (target.x - h.x) / norm;
            h.lungeDirY = (target.y - h.y) / norm;
            h.rage = Math.min(100, h.rage + 14);
            const isCrit = Math.random() < 0.22;
            const dmg = Math.round(h.atk * (isCrit ? 1.6 : 1));
            if (h.isRanged) {
              sim.projectiles.push({ id: sim.nextId++, x: h.x, y: h.y - 8, vx: ((target.x - h.x) / norm) * 390, vy: ((target.y - h.y) / norm) * 390, dmg, color: '#7bf2ff', life: 1.4 });
            } else {
              target.hp -= dmg; target.hitFlash = 0.16;
              target.y = Math.min(H - 16, target.y + (target.kind === 'boss' || target.kind === 'tiger' ? 2 : 7));
              if (target.kind === 'tiger') sim.tigerDamage += dmg;
              sim.vfx.push({ id: sim.nextId++, kind: 'slash', x: target.x, y: target.y, radius: 32, color: isCrit ? '#ffd95e' : '#ffffff', age: 0, maxAge: 0.22 });
              sim.floats.push({ id: sim.nextId++, x: target.x + (Math.random() - 0.5) * 18, y: target.y - 22, text: isCrit ? '치명 -' + dmg : '-' + dmg, color: isCrit ? '#ffd95e' : '#ffffff', size: isCrit ? 17 : 14, age: 0 });
            }
          }
        }
      });

      sim.guards.forEach((g) => {
        if (g.hp <= 0) { g.hp = g.maxHp; g.x = g.homeX; g.y = 30; }
        if (g.swingAnim > 0) g.swingAnim = Math.max(0, g.swingAnim - dt);
        g.atkCd -= dt;
        const range = g.kind === 'archer' ? 180 : 46;
        if (sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => Math.hypot(e.x - g.x, e.y - g.y) < Math.hypot(best.x - g.x, best.y - g.y) ? e : best);
          const d = Math.hypot(target.x - g.x, target.y - g.y);
          if (d > range && g.kind === 'infantry' && target.y < H * 0.78) {
            g.x += ((target.x - g.x) / d) * 86 * dt; g.y += ((target.y - g.y) / d) * 86 * dt;
          } else if (d <= range + 14 && g.atkCd <= 0) {
            g.atkCd = 0.82; g.swingAnim = 0.2;
            if (g.kind === 'archer') {
              sim.projectiles.push({ id: sim.nextId++, x: g.x, y: g.y, vx: ((target.x - g.x) / Math.max(1, d)) * 350, vy: ((target.y - g.y) / Math.max(1, d)) * 350, dmg: g.atk, color: '#fff4d4', life: 1.2 });
            } else {
              target.hp -= g.atk; target.hitFlash = 0.12;
              if (target.kind === 'tiger') sim.tigerDamage += g.atk;
            }
          }
        }
      });

      const defenseStopY = wallLv >= 1 ? 42 : 20;
      for (const e of sim.enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.walkPhase += dt * 7.5; e.atkCd -= dt;
        if (e.aoeCd !== undefined) {
          e.aoeCd -= dt;
          if (e.aoeCd <= 0 && sim.heroes.length > 0) {
            e.aoeCd = 4.4;
            const lead = sim.heroes[0];
            sim.vfx.push({ id: sim.nextId++, kind: 'boss_telegraph', x: lead.x, y: lead.y, radius: 74, color: '#ff4b3e', age: 0, maxAge: 1.25, dmg: Math.round(e.atk * 2.1) });
          }
        }
        const nearHero = sim.heroes.find((h) => Math.hypot(h.x - e.x, h.y - e.y) <= e.radius + 32);
        const nearGuard = sim.guards.find((g) => Math.hypot(g.x - e.x, g.y - e.y) <= e.radius + 26);
        if (nearHero) {
          if (e.atkCd <= 0) { e.atkCd = 1.05; nearHero.hp -= e.atk; }
        } else if (nearGuard) {
          if (e.atkCd <= 0) { e.atkCd = 1.05; nearGuard.hp -= e.atk; }
        } else if (e.y > defenseStopY) {
          // Buildable Palisade / Fortress Wall slows enemies approaching the choke point!
          const slowMult = wallLv >= 3 && e.y < 150 ? 0.65 : wallLv >= 1 && e.y < 140 ? 0.75 : 1.0;
          e.y -= e.speed * slowMult * dt;
          e.x += (W * 0.5 - e.x) * 0.32 * dt;
        } else if (e.atkCd <= 0) {
          e.atkCd = 1.1; sim.gateHp = Math.max(0, sim.gateHp - e.atk); sim.shake = Math.max(sim.shake, 3);
        }
      }

      for (const p of sim.projectiles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        for (const e of sim.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 10) {
            e.hp -= p.dmg; e.hitFlash = 0.14;
            if (e.kind === 'tiger') sim.tigerDamage += p.dmg;
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 18, text: '-' + p.dmg, color: '#fff8d6', size: 13, age: 0 });
            p.life = 0; break;
          }
        }
      }
      sim.projectiles = sim.projectiles.filter((p) => p.life > 0);

      const aliveEnemies: LiveEnemy[] = [];
      for (const e of sim.enemies) {
        if (e.hp <= 0) {
          sim.kills += 1;
          sim.waveKills += 1;
          const isBig = e.kind === 'boss' || e.kind === 'tiger';
          sim.loots.push({ id: sim.nextId++, x: e.x - 10, y: e.y, kind: 'rice', amount: isBig ? 220 : 35 + sim.waveNum * 6, age: 0 });
          if (isBig || Math.random() < 0.52) sim.loots.push({ id: sim.nextId++, x: e.x + 10, y: e.y + 4, kind: 'eun', amount: isBig ? 55 : 7 + Math.floor(sim.waveNum * 1.5), age: 0 });
          sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: e.x, y: e.y, radius: isBig ? 58 : 28, color: '#ffd95e', age: 0, maxAge: 0.34 });
          sim.vfx.push({ id: sim.nextId++, kind: 'smoke', x: e.x, y: e.y - 6, radius: isBig ? 42 : 22, color: '#f2e8d5', age: 0, maxAge: 0.45 });
        } else aliveEnemies.push(e);
      }
      sim.enemies = aliveEnemies;

      // Seamless non-stop wave progression in standard mode (NEVER pauses spawning!)
      if (sim.mode === 'standard' && sim.waveKills >= KILLS_PER_WAVE) {
        const clearedWave = sim.waveNum;
        sim.waveKills -= KILLS_PER_WAVE;
        sim.waveNum += 1;
        sound.victory();
        callbacksRef.current.onWaveVictory(clearedWave, KILLS_PER_WAVE, sim.lootRice, sim.lootEun);
        sim.lootRice = 0;
        sim.lootEun = 0;
        if (sim.waveNum % 5 === 0) {
          const bossKind: LiveEnemy['kind'] = sim.waveNum % 10 === 0 ? 'tiger' : 'boss';
          sim.enemies.push(makeEnemy(bossKind, sim.waveNum, W * 0.5, H - 10));
          setBannerText('제 ' + sim.waveNum + ' 침공! 강적 보스 출현!');
        } else {
          setBannerText('제 ' + clearedWave + ' 침공 돌파! 적군이 계속 몰려옵니다!');
        }
      }

      const leader = sim.heroes[0];
      const nextLoots: LiveLoot[] = [];
      for (const l of sim.loots) {
        l.age += dt;
        if (leader) {
          const d = Math.hypot(leader.x - l.x, leader.y - l.y);
          if (d < 135 || l.age > 1.5) { l.x += ((leader.x - l.x) / Math.max(1, d)) * 310 * dt; l.y += ((leader.y - l.y) / Math.max(1, d)) * 310 * dt; }
          if (d < 24 || l.age > 2.8) {
            if (l.kind === 'rice') sim.lootRice += l.amount; else sim.lootEun += l.amount;
            sim.floats.push({ id: sim.nextId++, x: l.x, y: l.y - 12, text: l.kind === 'rice' ? '+' + l.amount + ' 미곡' : '+' + l.amount + ' 은병', color: l.kind === 'rice' ? '#7bf28a' : '#ffd95e', size: 14, age: 0 });
            continue;
          }
        }
        nextLoots.push(l);
      }
      sim.loots = nextLoots;

      for (const v of sim.vfx) {
        v.age += dt;
        if (v.kind === 'boss_telegraph' && !v.dmgApplied && v.age >= v.maxAge * 0.85) {
          v.dmgApplied = true; sim.shake = 6;
          sim.heroes.forEach((h) => {
            if (Math.hypot(h.x - v.x, h.y - v.y) <= v.radius) {
              h.hp = Math.max(1, h.hp - (v.dmg || 45));
              sim.floats.push({ id: sim.nextId++, x: h.x, y: h.y - 22, text: '-' + (v.dmg || 45), color: '#ff6b5e', size: 15, age: 0 });
            }
          });
        }
      }
      sim.vfx = sim.vfx.filter((v) => v.age < v.maxAge);
      for (const f of sim.floats) { f.y -= 34 * dt; f.age += dt; }
      sim.floats = sim.floats.filter((f) => f.age < 0.82);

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

      // === TRANSPARENT CANVAS DRAW (Lush Kingdom Rush open-wilderness-valley shows right through!) ===
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (sim.shake > 0) ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);

      for (const v of sim.vfx) {
        const p = v.age / v.maxAge; ctx.save();
        if (v.kind === 'boss_telegraph') {
          ctx.fillStyle = 'rgba(224, 67, 56, ' + (0.18 + p * 0.25) + ')'; ctx.strokeStyle = '#ff4b3e'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#ffd95e'; ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * p, 0, Math.PI * 2); ctx.stroke();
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
        } else if (v.kind === 'slash') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 5; ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, -0.7, 1.3); ctx.stroke();
        }
        ctx.restore();
      }

      for (const l of sim.loots) {
        const bob = Math.sin(l.age * 8) * 3;
        ctx.save(); ctx.fillStyle = l.kind === 'eun' ? '#ffd95e' : '#65db72'; ctx.strokeStyle = '#3b2008'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(l.x, l.y + bob, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      }

      for (const g of sim.guards) {
        ctx.save(); ctx.fillStyle = 'rgba(20, 12, 4, 0.38)';
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 18, 16, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[g.kind === 'archer' ? 'unit_archer' : 'unit_infantry'];
        if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, g.x - 22, g.y - 22 - (g.swingAnim > 0 ? 4 : 0), 44, 44);
        ctx.restore();
      }

      for (const e of sim.enemies) {
        const bounce = Math.abs(Math.sin(e.walkPhase)) * 4.5;
        const sz = e.radius * 2.25;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 12, 4, 0.42)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.radius * 0.72, e.radius * 0.9, e.radius * 0.34, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[e.assetKey];
        if (img && img.complete && img.naturalWidth > 0) {
          if (e.hitFlash > 0) ctx.filter = 'brightness(1.85)';
          ctx.drawImage(img, e.x - sz / 2, e.y - sz / 2 - bounce, sz, sz);
          ctx.filter = 'none';
        }
        const bw = e.radius * 1.9, bx = e.x - bw / 2, by = e.y - sz / 2 - 10;
        ctx.fillStyle = '#2b1506'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
        ctx.fillStyle = e.kind === 'boss' || e.kind === 'tiger' ? '#ff9d2e' : '#e8483c';
        ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 5);
        ctx.restore();
      }

      for (const h of sim.heroes) {
        const spriteSz = h.isLeader ? 78 : 68;
        const half = spriteSz / 2;
        const walkBounce = h.isMoving ? Math.abs(Math.sin(h.walkPhase)) * 5.5 : Math.sin(performance.now() * 0.004 + h.homeX) * 1.6;
        const tilt = h.isMoving ? Math.sin(h.walkPhase) * 0.08 : 0;
        const swingAmt = h.swingAnim > 0 ? Math.sin((h.swingAnim / 0.25) * Math.PI) : 0;
        const drawX = h.x + h.lungeDirX * swingAmt * 11;
        const drawY = h.y + h.lungeDirY * swingAmt * 9 - walkBounce;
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
          const pulse = Math.sin(performance.now() * 0.012) * 3;
          ctx.save();
          ctx.strokeStyle = h.rarity === 'SSR' ? '#ffe26a' : '#5ef2d6';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = h.rarity === 'SSR' ? '#ffd95e' : '#4cd4bc';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(drawX, footY, half * 0.8 + pulse, 12.5 + pulse * 0.35, 0, 0, Math.PI * 2);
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

        const bw = h.isLeader ? 52 : 44;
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

      for (const p of sim.projectiles) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.strokeStyle = '#2b1506'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.restore();
      }

      for (const f of sim.floats) {
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.age / 0.82);
        ctx.font = '900 ' + f.size + 'px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2b1506';
        ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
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

  // Dedicated Bottom-Left Virtual Joystick Pad (moves Commander without panning camera!)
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
    const maxR = 26;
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

  const currentQuest = useMemo(() => CHAPTER_QUESTS.find((q) => !state.completedQuests.includes(q.id)) || null, [state.completedQuests]);
  const questReady = currentQuest ? currentQuest.check(state) : false;
  const activeUpgrades = useMemo(() => BUILDING_LIST.filter((b) => state.buildings[b.id]?.upgradeEndAt !== null), [state.buildings]);
  const now = Date.now();
  const resIconMap: Record<Exclude<ResourceType, 'eunbyeong'>, string> = { rice: 'icon_rice', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };

  const triggerHarvest = (bId: BuildingId, pos: { x: number; y: number }, amount: number, resource: Exclude<ResourceType, 'eunbyeong'>) => {
    sound.coin(); onCollectBuilding(bId);
    const id = effectIdRef.current++;
    setHarvestEffects((prev) => [...prev, { id, x: pos.x, y: pos.y, amount, resource }]);
    window.setTimeout(() => setHarvestEffects((prev) => prev.filter((e) => e.id !== id)), 900);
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
        className="absolute top-0 left-0 origin-top-left will-change-transform"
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
                    style={{
                      transform: `translateY(${-bob}px) scaleX(${p.facingLeft ? -1 : 1})`,
                    }}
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

          {/* 13 Town Buildings (excluding 'wall' which renders dynamically across the valley choke point below) */}
          {BUILDING_LIST.filter((b) => b.id !== 'wall').map((b) => {
            const bs = state.buildings[b.id];
            const pos = TOWN_POSITIONS[b.id];
            const isUnbuilt = bs.level === 0;
            const isUnlocked = state.buildings.gwana.level >= b.unlockTownLevel;
            const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
            const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
            const pct = isUpgrading && bs.upgradeTotalSec > 0 ? Math.min(100, Math.max(6, Math.round(((bs.upgradeTotalSec - remSec) / bs.upgradeTotalSec) * 100))) : 0;
            const canCollect = !isUnbuilt && b.produces && bs.pendingCollect >= 12;

            return (
              <div
                key={b.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: pos.x, top: pos.y, zIndex: Math.round(pos.y / 10) }}
              >
                {canCollect && b.produces && (
                  <button
                    onClick={(e) => { e.stopPropagation(); triggerHarvest(b.id, pos, Math.floor(bs.pendingCollect), b.produces!); }}
                    className="absolute -top-9 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-1 rounded-full ks-btn-gold text-xs font-black animate-comic-bounce cursor-pointer whitespace-nowrap"
                  >
                    <AssetImg assetKey={resIconMap[b.produces]} alt={b.produces} className="w-4 h-4 object-contain" />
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
                        <>
                          <AssetImg assetKey="ui_plot_signpost" alt={b.name} className="w-4/5 h-4/5 object-contain opacity-85 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]" />
                          <div className="pointer-events-none absolute inset-x-3 bottom-3 h-10 rounded-lg border-2 border-dashed border-[#ffd95e] bg-[#4a2b13]/45 flex items-center justify-center">
                            <Hammer className="w-6 h-6 text-[#ffd95e] animate-bounce" />
                          </div>
                        </>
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
                    {isUpgrading && !isUnbuilt && (
                      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full ks-btn-gold flex items-center justify-center animate-bounce">
                        <Hammer className="w-4 h-4 text-[#361c04]" />
                      </div>
                    )}
                  </div>

                  {isUnbuilt && !isUpgrading ? (
                    isUnlocked ? (
                      <div className="-mt-1 px-2.5 py-0.5 rounded-lg bg-[#2f5229]/92 border-2 border-[#ffd95e] flex items-center gap-1 shadow-md">
                        <span className="text-[11px] font-black text-[#fff7dc] whitespace-nowrap">{b.name} 터</span>
                      </div>
                    ) : (
                      <div className="-mt-1 px-2 py-0.5 rounded-lg bg-[#382718]/88 border border-[#9c7b56] flex items-center gap-1 shadow">
                        <span className="text-[10px] font-black text-[#e6d1ab] whitespace-nowrap">관아 Lv.{b.unlockTownLevel} 개척</span>
                      </div>
                    )
                  ) : (
                    <div className="-mt-1.5 px-2.5 py-0.5 rounded-lg bg-[#3e2412]/92 border-2 border-[#c99652] flex items-center gap-1.5 shadow-md">
                      <span className="text-xs font-black text-[#fff5dc] whitespace-nowrap">{b.name}</span>
                      <span className="text-xs font-black text-[#ffd95e]">
                        {isUpgrading && isUnbuilt ? '신축중' : 'Lv.' + bs.level}
                      </span>
                    </div>
                  )}

                  {isUpgrading && (
                    <div className="mt-1 w-24 h-2.5 rounded-full bg-[#2e1809] border border-[#9e6e3e] overflow-hidden">
                      <div className="h-full bg-[#4cd15e]" style={{ width: pct + '%' }} />
                    </div>
                  )}
                </button>
              </div>
            );
          })}

          {/* BUILDABLE VALLEY WALL AT CHOKE POINT (y = 895):
              Lv.0 = PURE OPEN WILDERNESS (no wall at all! just an off-road clickable signpost)
              Lv.1-2 = Wooden Palisade Wall spanning the valley choke point
              Lv.3+ = Grand Goryeo Stone Fortress Wall spanning the valley choke point */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 z-[95]"
            style={{ left: wallLv === 0 ? 650 : 540, top: 892 }}
          >
            <button
              onClick={() => { if (!panDragRef.current?.moved) { sound.tap(); onSelectBuilding('wall'); } }}
              className="group relative flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
            >
              {wallLv === 0 ? (
                <>
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <AssetImg
                      assetKey="ui_plot_signpost"
                      alt="방벽 건설 부지"
                      className="w-[78%] h-[78%] object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)] animate-comic-bounce"
                    />
                    <span className="absolute top-1 right-1 px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black shadow">
                      {wallUpgrading ? '축성중' : '방벽'}
                    </span>
                  </div>
                  <div className="-mt-1 px-2.5 py-0.5 rounded-lg bg-[#2f5229]/92 border-2 border-[#ffd95e] shadow-md">
                    <span className="text-[11px] font-black text-[#fff7dc] whitespace-nowrap">
                      {wallUpgrading ? '목책 방벽 신축중...' : '방벽 건설 터'}
                    </span>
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
                      <div className="absolute top-0 right-16 w-8 h-8 rounded-full ks-btn-gold flex items-center justify-center animate-bounce">
                        <Hammer className="w-4 h-4 text-[#361c04]" />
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

          {/* Golden Dust & Leaf Burst on Lv.0 -> Lv.1 New Construction Completion */}
          {buildBursts.map((bb) => (
            <div key={bb.id} className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-1/2" style={{ left: bb.x, top: bb.y }}>
              <div className="w-32 h-32 rounded-full bg-radial from-[#ffe787]/80 via-[#88e882]/40 to-transparent animate-ping" />
              <div className="absolute inset-0 flex items-center justify-center animate-harvest-float">
                <div className="px-3 py-1 rounded-full ks-btn-gold text-xs font-black whitespace-nowrap shadow-xl border-2 border-[#fff5d6]">
                  {bb.name} 신축 완료!
                </div>
              </div>
            </div>
          ))}

          {harvestEffects.map((ef) => (
            <div key={ef.id} className="pointer-events-none absolute z-50 animate-harvest-float" style={{ left: ef.x, top: ef.y - 40 }}>
              <div className="flex items-center gap-1 px-3 py-1 rounded-full ks-btn-gold text-sm font-black shadow-lg">
                <AssetImg assetKey={resIconMap[ef.resource]} alt={ef.resource} className="w-4 h-4" />
                <span>+{formatNum(ef.amount)}</span>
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
          CLEAN KINGSHOT-STYLE VIEWPORT HUD OVERLAYS
         ============================================================ */}
      {/* Top-Left: Compact Wilderness Prosperity Pill */}
      <div className="absolute top-1.5 left-1.5 z-30">
        <div className="px-2 py-0.5 rounded-xl bg-[#38210f]/90 border-2 border-[#d4a254] text-[9.5px] font-black text-[#fff3d1] flex items-center gap-1 shadow-md">
          <AssetImg assetKey={builtCount >= 6 ? 'ui_nav_town' : 'ui_plot_signpost'} alt="개척도" className="w-4 h-4 object-contain shrink-0" />
          <span>{builtCount >= 6 ? '고을 번영' : '황무지'}</span>
          <span className="text-[#ffd95e] tabular-nums">{builtCount}/{BUILDING_LIST.length}</span>
        </div>
      </div>

      {/* Top-Center: Sleek Kingshot Non-Stop Wave & Defense HP Pill */}
      <div className="pointer-events-none absolute top-1.5 left-[94px] right-[112px] z-30">
        <div className="px-2 py-1 rounded-xl bg-[#38210f]/90 border-2 border-[#ffd95e]/90 shadow-lg">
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

      {/* Left Vertical Rail: Compact Illustrated Event & Edict Buttons (Zero overlap!) */}
      <div className="absolute top-[52px] left-1.5 z-30 flex flex-col gap-1">
        <button onClick={() => { sound.tap(); onOpenEvents('tiger'); }} className="pl-1 pr-1.5 py-0.5 rounded-xl ks-btn-red text-[9px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_event_tiger" alt="대호" className="w-5 h-5 object-contain shrink-0 drop-shadow" /><span>대호</span>
        </button>
        <button onClick={() => { sound.tap(); onOpenEvents('waegu'); }} className="pl-1 pr-1.5 py-0.5 rounded-xl ks-btn-celadon text-[9px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_event_waegu" alt="왜구" className="w-5 h-5 object-contain shrink-0 drop-shadow" /><span>왜구</span>
        </button>
        <button onClick={() => { sound.tap(); onOpenEdicts(); }} className="pl-1 pr-1.5 py-0.5 rounded-xl ks-btn-gold text-[9px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_edict" alt="교서" className="w-5 h-5 object-contain shrink-0 drop-shadow" /><span>교서</span>
        </button>
        {wallLv === 0 && (
          <button
            onClick={() => { sound.tap(); jumpCamera(600, 880, 0.78); onSelectBuilding('wall'); }}
            className="pl-1 pr-1.5 py-0.5 rounded-xl ks-btn-green text-[9px] font-black flex items-center gap-1 cursor-pointer animate-pulse"
          >
            <Shield className="w-3.5 h-3.5 shrink-0" /><span>방벽</span>
          </button>
        )}
      </div>

      {/* Right Vertical Rail: Camera Quick-Jump + Zoom + Auto/2x Speed */}
      <div className="absolute top-1.5 right-1.5 z-30 flex flex-col gap-1 items-end">
        <div className="flex gap-1">
          <button onClick={() => jumpCamera(540, 420, 0.68)} className="px-2 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black flex items-center gap-1 cursor-pointer" title="관아 영지로 이동">
            <Landmark className="w-3 h-3 text-[#ffd95e]" /><span>관아</span>
          </button>
          <button onClick={() => jumpCamera(540, 1140, 0.74)} className="px-2 py-1 rounded-lg ks-btn-red text-[9.5px] font-black flex items-center gap-1 cursor-pointer" title="실시간 계곡 전장으로 이동">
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

      {/* Compact Active Upgrade Queue Pill (Right-Middle) */}
      {activeUpgrades.length > 0 && (
        <div className="absolute top-[74px] right-1.5 z-30 flex flex-col gap-1">
          {activeUpgrades.slice(0, 1).map((b) => {
            const bs = state.buildings[b.id];
            const rem = bs.upgradeEndAt ? Math.max(0, Math.ceil((bs.upgradeEndAt - now) / 1000)) : 0;
            return (
              <div key={b.id} className="px-2 py-1 rounded-xl ks-wood-bar flex items-center gap-1.5 text-[9.5px] font-black text-[#fff5dc]">
                <Hammer className="w-3 h-3 text-[#ffd95e]" />
                <span className="max-w-[60px] truncate">{b.name}</span>
                <span className="text-[#ffd95e] tabular-nums">{formatSec(rem)}</span>
                <button onClick={() => { sound.tap(); onSpeedupBuilding(b.id, 'item1m'); }} className="px-1.5 py-0.5 rounded-md ks-btn-gold text-[9px] flex items-center gap-0.5 cursor-pointer">
                  <Zap className="w-2.5 h-2.5" />가속
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Chapter Quest Pill (Bottom-Right above Hero Skill Bar) */}
      {currentQuest && (
        <button
          onClick={() => {
            sound.tap();
            if (questReady) onClaimQuest(currentQuest.id);
            else if (currentQuest.focusBuilding) {
              const pos = TOWN_POSITIONS[currentQuest.focusBuilding];
              jumpCamera(pos.x, pos.y, 0.78);
              onSelectBuilding(currentQuest.focusBuilding);
            } else if (currentQuest.focusTab) onSwitchTab(currentQuest.focusTab);
          }}
          className={'absolute right-2 bottom-[66px] z-30 max-w-[186px] px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg ' + (questReady ? 'ks-btn-green animate-comic-bounce' : 'ks-wood-bar border-[#ffd95e]/80')}
        >
          <CheckCircle2 className={'w-3.5 h-3.5 shrink-0 ' + (questReady ? 'text-white' : 'text-[#ffd95e]')} />
          <span className="text-[10px] font-black text-[#fff5dc] truncate game-outline-sm">
            {questReady ? '보상 수령: ' + currentQuest.title : currentQuest.title}
          </span>
        </button>
      )}

      {/* Dedicated Bottom-Left Commander Virtual Joystick */}
      <div
        onPointerDown={onJoyDown}
        onPointerMove={onJoyMove}
        onPointerUp={onJoyUp}
        onPointerCancel={onJoyUp}
        className="absolute left-2 bottom-[64px] z-30 w-[66px] h-[66px] rounded-full bg-[#3e2412]/72 border-2 border-[#ffd95e]/85 shadow-xl flex items-center justify-center touch-none cursor-pointer"
        title="성주 직접 이동 조이스틱"
      >
        <div
          className="w-7 h-7 rounded-full ks-btn-gold flex items-center justify-center pointer-events-none shadow-md"
          style={{ transform: 'translate(' + (joyKnob.dx * 18) + 'px, ' + (joyKnob.dy * 18) + 'px)' }}
        >
          <Swords className="w-3.5 h-3.5 text-[#361c04]" />
        </div>
        <span className="pointer-events-none absolute -bottom-3.5 text-[8.5px] font-black text-[#fff5dc] game-outline-sm whitespace-nowrap">성주 조작</span>
      </div>

      {/* Boss HP Bar */}
      {hudSnap.bossMaxHp > 0 && (
        <div className="pointer-events-none absolute top-[54px] left-1/2 -translate-x-1/2 w-[56%] z-30 px-2 py-1 rounded-xl ks-wood-bar border-[#ffd95e]">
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

      {/* Bottom Compact Kingshot Hero Skill Bar */}
      <div className="absolute bottom-1.5 inset-x-1.5 z-30 flex items-center justify-center gap-1.5">
        {hudSnap.heroRages.map((h) => {
          const ready = h.rage >= 100;
          return (
            <button
              key={h.id}
              onClick={() => castHeroSkill(h.id)}
              className={'relative flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl border-2 cursor-pointer transition-transform active:scale-95 ' + (ready ? 'ks-btn-gold animate-comic-bounce' : 'bg-[#4a2c14]/92 border-[#8c5a30] text-[#fff5dc]')}
            >
              <div className="relative w-8 h-8 rounded-lg overflow-hidden border-2 border-[#ffd95e] shrink-0 bg-[#2b180b]">
                <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover" />
                {ready && <span className="absolute inset-0 bg-[#ffd95e]/25 flex items-center justify-center"><Sparkles className="w-4 h-4 text-white drop-shadow" /></span>}
              </div>
              <div className="flex flex-col items-start min-w-0">
                <span className={'text-[9.5px] font-black leading-none truncate max-w-[52px] ' + (ready ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm')}>{h.name}</span>
                <div className="mt-1 w-11 h-1.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
                  <div className={'h-full transition-all ' + (ready ? 'bg-[#4cd15e]' : 'bg-[#ffd95e]')} style={{ width: h.rage + '%' }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
