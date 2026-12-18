import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2, Gift, Hammer, Landmark, Minus, Plus, ScrollText, Shield, Skull, Sparkles, Swords, Zap,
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

// Sprawling 4-directional 1080 x 1520 logical world (Upper Town 0..880px + Castle Wall 880..920px + Siege Road 920..1520px)
const WORLD_W = 1080;
const TOWN_H = 880;
const WALL_H = 40;
const BATTLE_H = 600;
const WORLD_H = TOWN_H + WALL_H + BATTLE_H; // 1520px

// Spacious district coordinates in px on the 1080 x 880 town grounds
const TOWN_POSITIONS: Record<BuildingId, { x: number; y: number; scale: number }> = {
  houses:     { x: 540, y: 175, scale: 1.05 },
  hyeminguk:  { x: 295, y: 215, scale: 1.02 },
  gaekgwan:   { x: 785, y: 215, scale: 1.06 },
  gwana:      { x: 540, y: 385, scale: 1.48 },
  farm:       { x: 185, y: 405, scale: 1.12 },
  gukjagam:   { x: 875, y: 400, scale: 1.14 },
  barracks:   { x: 325, y: 565, scale: 1.15 },
  archery:    { x: 755, y: 565, scale: 1.15 },
  sawmill:    { x: 145, y: 675, scale: 1.04 },
  stables:    { x: 385, y: 745, scale: 1.08 },
  mine:       { x: 695, y: 745, scale: 1.08 },
  quarry:     { x: 935, y: 675, scale: 1.04 },
  watchtower: { x: 540, y: 825, scale: 1.32 },
};


const VILLAGER_QUOTES = [
  '미곡이 풍년이오!',
  '관아 증축 중이오!',
  '성문을 사수하라!',
  '개경 성채 만세!',
  '거란군을 물리쳐라!',
  '철광을 나르오!',
];

const HERO_QUOTES = [
  '성문을 사수하라!',
  '거란군을 물리쳐라!',
  '고려의 기상을 보라!',
  '전군 돌격하라!',
  '개경은 무너지지 않는다!',
];

interface VillagerRoute { id: number; robeColor: string; trimColor: string; speed: number; phase: number; points: [number, number][]; }
const VILLAGER_ROUTES: VillagerRoute[] = [
  { id: 1, robeColor: '#fff5dc', trimColor: '#3da597', speed: 0.055, phase: 0.0, points: [[200, 420], [380, 410], [540, 390], [340, 560]] },
  { id: 2, robeColor: '#48b8a8', trimColor: '#ffd95e', speed: 0.048, phase: 0.25, points: [[540, 220], [690, 260], [790, 430], [540, 480]] },
  { id: 3, robeColor: '#d9a86c', trimColor: '#5c3a21', speed: 0.052, phase: 0.52, points: [[880, 650], [700, 620], [540, 560], [740, 420]] },
  { id: 4, robeColor: '#f2e0ba', trimColor: '#c93a2e', speed: 0.046, phase: 0.78, points: [[190, 650], [390, 670], [540, 620], [320, 470]] },
  { id: 5, robeColor: '#e8dfc8', trimColor: '#486b5e', speed: 0.05, phase: 0.14, points: [[540, 760], [450, 680], [540, 510], [630, 680]] },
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
interface LiveVfx { id: number; kind: 'slash' | 'ring' | 'explosion' | 'heal' | 'boss_telegraph'; x: number; y: number; radius: number; color: string; age: number; maxAge: number; dmgApplied?: boolean; dmg?: number; }

export const TownView: React.FC<TownViewProps> = ({
  state, combatMode, onChangeCombatMode, onSelectBuilding, onCollectBuilding,
  onClaimQuest, onOpenEvents, onOpenEdicts, onSpeedupBuilding, onSwitchTab,
  onWaveVictory, onTigerFinish, onWaeguVictory,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // Camera center in world coordinates + zoom level
  const [cam, setCam] = useState({ x: WORLD_W * 0.5, y: 920, zoom: 0.72 });
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const [buildBursts, setBuildBursts] = useState<{ id: number; x: number; y: number; name: string }[]>([]);
  const prevLevelsRef = useRef<Record<string, number>>(
    Object.fromEntries(BUILDING_LIST.map((b) => [b.id, state.buildings[b.id].level]))
  );

  useEffect(() => {
    const newlyBuilt: { id: number; x: number; y: number; name: string }[] = [];
    for (const b of BUILDING_LIST) {
      const prevLv = prevLevelsRef.current[b.id] ?? 0;
      const curLv = state.buildings[b.id].level;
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
    wave: state.defenseWave, remaining: 8, gateHp: 100, gateMaxHp: 100,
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
    gateHp: 1200, gateMaxHp: 1200, spawnQueue: [] as LiveEnemy['kind'][],
    spawnTimer: 0.4, waveClearTimer: 0, watchtowerCd: 0.5,
    kills: 0, tigerDamage: 0, lootRice: 0, lootEun: 0, shake: 0, nextId: 1,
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

  const initWave = (mode: UnifiedCombatMode, waveNum: number) => {
    const sim = simRef.current;
    const st = stateRef.current;
    const W = WORLD_W;
    const H = BATTLE_H;
    sim.mode = mode;
    sim.waveNum = waveNum;
    const wtLv = st.buildings.watchtower.level;
    const gwanaLv = st.buildings.gwana.level;
    sim.gateMaxHp = 1000 + wtLv * 240 + gwanaLv * 200;
    sim.gateHp = sim.gateMaxHp;
    sim.enemies = []; sim.projectiles = []; sim.loots = []; sim.vfx = [];
    sim.kills = 0; sim.tigerDamage = 0; sim.lootRice = 0; sim.lootEun = 0;
    sim.waveClearTimer = 0; sim.spawnTimer = 0.4;

    const squadIds = (st.squad.length > 0 ? st.squad : ['gang_gamchan', 'yang_gyu', 'cheok_jungyeong'])
      .filter((id) => st.heroes[id]?.unlocked).slice(0, 4);
    const spreadX = [0.50, 0.41, 0.59, 0.47];
    const spreadY = [0.36, 0.27, 0.27, 0.20];

    sim.heroes = squadIds.map((id, idx) => {
      const def = HEROES[id];
      const hs = st.heroes[id];
      const mult = 1 + (hs.level - 1) * 0.1 + (hs.stars - 1) * 0.22;
      const isRanged = def.troopClass === 'archer';
      return {
        id, name: def.name, rarity: def.rarity, assetKey: def.assetKey,
        battleSpriteKey: getHeroBattleSpriteKey(id),
        skillName: def.conquestSkill.name, skillEffect: def.conquestSkill.effect,
        speech: idx === 0 ? '성문을 사수하라!' : undefined, speechTimer: idx === 0 ? 3.2 : 0,
        isLeader: idx === 0, isRanged, x: W * spreadX[idx], y: H * spreadY[idx],
        homeX: W * spreadX[idx], homeY: H * spreadY[idx],
        hp: Math.round(def.baseHp * mult * 0.5), maxHp: Math.round(def.baseHp * mult * 0.5),
        atk: Math.round(def.baseAtk * mult * 0.38), range: isRanged ? 175 : 54,
        speed: idx === 0 ? 155 : 112, atkCd: 0.2 * idx, rage: idx === 0 ? 60 : 30 + idx * 12, swingAnim: 0,
        facingLeft: false, walkPhase: idx * 1.3, isMoving: false, lungeDirX: 0, lungeDirY: 1,
      };
    });

    sim.guards = [
      { id: 1, kind: 'infantry', x: W * 0.45, y: 110, homeX: W * 0.45, homeY: 120, hp: 360, maxHp: 360, atk: 26 + wtLv * 4, atkCd: 0.3, swingAnim: 0 },
      { id: 2, kind: 'infantry', x: W * 0.55, y: 110, homeX: W * 0.55, homeY: 120, hp: 360, maxHp: 360, atk: 26 + wtLv * 4, atkCd: 0.5, swingAnim: 0 },
      { id: 3, kind: 'archer', x: W * 0.36, y: 66, homeX: W * 0.36, homeY: 66, hp: 260, maxHp: 260, atk: 22 + wtLv * 4, atkCd: 0.4, swingAnim: 0 },
      { id: 4, kind: 'archer', x: W * 0.64, y: 66, homeX: W * 0.64, homeY: 66, hp: 260, maxHp: 260, atk: 22 + wtLv * 4, atkCd: 0.6, swingAnim: 0 },
    ];

    if (mode === 'tiger') {
      sim.spawnQueue = ['raider', 'tiger', 'raider', 'raider'];
      setBannerText('백두산 대호 습격! 성문 앞 긴급 토벌');
    } else if (mode === 'waegu') {
      sim.spawnQueue = ['waegu', 'waegu', 'waegu', 'waegu', 'waegu', 'waegu', 'waegu', 'boss'];
      setBannerText('왜구의 보복! 개경 성문을 사수하라');
    } else if (mode === 'boss') {
      sim.spawnQueue = ['raider', 'cavalry', 'mongol', 'raider', 'cavalry', 'boss'];
      setBannerText('제 ' + waveNum + ' 파도 거란 대장군 출현!');
    } else {
      const count = Math.min(12, 7 + Math.floor(waveNum * 0.8));
      const q: LiveEnemy['kind'][] = [];
      for (let i = 0; i < count; i++) {
        if (i === count - 1 && waveNum % 3 === 0) q.push('boss');
        else if (i % 4 === 2) q.push('mongol');
        else if (i % 3 === 1) q.push('cavalry');
        else q.push('raider');
      }
      sim.spawnQueue = q;
    }

    // Pre-place 3 vanguard raiders already marching up the road so combat is live on frame 1!
    const wScale = 1 + (waveNum - 1) * 0.18;
    for (let v = 0; v < 3 && sim.spawnQueue.length > 0; v++) {
      const k = sim.spawnQueue.shift()!;
      const cfg = k === 'tiger' ? { name: '백두산 대호', assetKey: 'unit_boss_tiger', hp: 1250, atk: 38, spd: 42, rad: 34 }
        : k === 'waegu' ? { name: '왜구 약탈자', assetKey: 'unit_enemy_waegu', hp: 175, atk: 16, spd: 54, rad: 22 }
        : k === 'boss' ? { name: '거란 대장군', assetKey: 'unit_enemy_boss', hp: 920, atk: 34, spd: 36, rad: 32 }
        : { name: '거란 척후병', assetKey: 'unit_enemy_khitan', hp: 145, atk: 12, spd: 46, rad: 21 };
      sim.enemies.push({
        id: sim.nextId++, kind: k, name: cfg.name, assetKey: cfg.assetKey,
        x: W * (0.44 + v * 0.06), y: 260 + v * 65,
        hp: Math.round(cfg.hp * wScale), maxHp: Math.round(cfg.hp * wScale),
        atk: Math.round(cfg.atk * wScale), speed: cfg.spd, radius: cfg.rad,
        atkCd: 0.4, hitFlash: 0, walkPhase: v * 1.4, aoeCd: k === 'boss' || k === 'tiger' ? 3.5 : undefined,
      });
    }
  };

  const castHeroSkill = (heroId: string) => {
    const sim = simRef.current;
    const hero = sim.heroes.find((h) => h.id === heroId);
    if (!hero || hero.rage < 100) return;
    hero.rage = 0;
    hero.speech = hero.skillName + '!';
    hero.speechTimer = 2.8; hero.swingAnim = 0.45; sim.shake = 8; sound.skill();
    const target = sim.enemies[0];
    const tx = target ? target.x : WORLD_W * 0.5;
    const ty = target ? target.y : BATTLE_H * 0.48;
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
        sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: ex, y: ey, radius: 68, color: '#ff7b29', age: 0, maxAge: 0.55 });
        sim.enemies.forEach((e) => {
          if (Math.hypot(e.x - ex, e.y - ey) <= 88) {
            e.hp -= skillDmg; e.hitFlash = 0.2;
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 22, text: '화포 -' + skillDmg, color: '#ffcf48', size: 17, age: 0 });
          }
        });
      }
    } else {
      sim.vfx.push({ id: sim.nextId++, kind: 'ring', x: tx, y: ty, radius: 105, color: '#ffd95e', age: 0, maxAge: 0.48 });
      sim.enemies.forEach((e) => {
        if (Math.hypot(e.x - tx, e.y - ty) <= 125) {
          e.hp -= skillDmg; e.hitFlash = 0.2;
          sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 22, text: '치명 -' + skillDmg, color: '#ffe066', size: 17, age: 0 });
        }
      });
    }
  };

  useEffect(() => {
    initWave(combatMode, stateRef.current.defenseWave);
    if (combatMode !== 'standard') setCam((p) => clampCam(WORLD_W * 0.5, 1040, Math.max(p.zoom, 0.72)));
  }, [combatMode]);

  useEffect(() => {
    if (!bannerText) return;
    const t = window.setTimeout(() => setBannerText(null), 2400);
    return () => window.clearTimeout(t);
  }, [bannerText]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(performance.now() / 1000), 65);
    return () => window.clearInterval(id);
  }, []);

  // 60fps Live Siege Combat Loop on the 1080 x 600 Southern Approach Road Canvas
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

      if (sim.spawnQueue.length > 0) {
        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          const kind = sim.spawnQueue.shift()!;
          const wScale = 1 + (sim.waveNum - 1) * 0.18;
          const isBoss = kind === 'boss' || kind === 'tiger';
          const laneX = W * (0.40 + Math.random() * 0.20);
          const cfg = {
            raider: { name: '거란 척후병', assetKey: 'unit_enemy_khitan', hp: 145, atk: 12, spd: 46, rad: 21 },
            cavalry: { name: '거란 철기병', assetKey: 'unit_enemy_khitan', hp: 215, atk: 16, spd: 60, rad: 23 },
            mongol: { name: '몽골 기마병', assetKey: 'unit_enemy_mongol', hp: 230, atk: 18, spd: 64, rad: 23 },
            waegu: { name: '왜구 약탈자', assetKey: 'unit_enemy_waegu', hp: 180, atk: 16, spd: 54, rad: 22 },
            boss: { name: '거란 대장군', assetKey: 'unit_enemy_boss', hp: 960, atk: 34, spd: 36, rad: 32 },
            tiger: { name: '백두산 대호', assetKey: 'unit_boss_tiger', hp: 1300, atk: 38, spd: 42, rad: 34 },
          }[kind];
          sim.enemies.push({
            id: sim.nextId++, kind, name: cfg.name, assetKey: cfg.assetKey,
            x: laneX, y: H - 10, hp: Math.round(cfg.hp * wScale), maxHp: Math.round(cfg.hp * wScale),
            atk: Math.round(cfg.atk * wScale), speed: cfg.spd, radius: cfg.rad,
            atkCd: 0.5, hitFlash: 0, walkPhase: Math.random() * Math.PI * 2, aoeCd: isBoss ? 3.8 : undefined,
          });
          sim.spawnTimer = isBoss ? 2.4 : 1.1;
        }
      }

      sim.watchtowerCd -= dt;
      if (sim.watchtowerCd <= 0 && sim.enemies.length > 0) {
        const target = sim.enemies.reduce((best, e) => (e.y < best.y ? e : best), sim.enemies[0]);
        const wtLv = stateRef.current.buildings.watchtower.level;
        const sx = W * 0.5, sy = 8;
        const dist = Math.max(1, Math.hypot(target.x - sx, target.y - sy));
        sim.projectiles.push({
          id: sim.nextId++, x: sx, y: sy, vx: ((target.x - sx) / dist) * 380, vy: ((target.y - sy) / dist) * 380,
          dmg: 28 + wtLv * 10, color: '#ffe078', life: 1.6,
        });
        sim.watchtowerCd = Math.max(0.45, 0.92 - wtLv * 0.03);
      }

      const joy = joyRef.current;
      sim.heroes.forEach((h) => {
        if (h.hp <= 0) { h.hp = Math.round(h.maxHp * 0.6); h.x = h.homeX; h.y = 35; }
        if (h.swingAnim > 0) h.swingAnim = Math.max(0, h.swingAnim - dt);
        h.atkCd -= dt;
        h.rage = Math.min(100, h.rage + dt * 11);
        if (autoSkillRef.current && h.rage >= 100 && sim.enemies.length > 0) castHeroSkill(h.id);

        h.isMoving = false;
        if (h.isLeader && joy.active && (Math.abs(joy.dx) > 0.08 || Math.abs(joy.dy) > 0.08)) {
          const moveX = joy.dx * h.speed * 1.65 * dt;
          const moveY = joy.dy * h.speed * 1.65 * dt;
          h.x = Math.max(240, Math.min(W - 240, h.x + moveX));
          h.y = Math.max(36, Math.min(H - 36, h.y + moveY));
          if (Math.abs(moveX) > 0.15) h.facingLeft = moveX < 0;
          h.isMoving = true;
          h.walkPhase += dt * 11;
        } else if (sim.enemies.length > 0) {
          let nearest = sim.enemies[0];
          let minD = Math.hypot(nearest.x - h.x, nearest.y - h.y);
          for (const e of sim.enemies) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < minD) { minD = d; nearest = e; } }
          if (Math.abs(nearest.x - h.x) > 4) h.facingLeft = nearest.x < h.x;
          if (minD > h.range) {
            h.x = Math.max(240, Math.min(W - 240, h.x + ((nearest.x - h.x) / minD) * h.speed * dt));
            h.y = Math.max(36, Math.min(H - 36, h.y + ((nearest.y - h.y) / minD) * h.speed * dt));
            h.isMoving = true;
            h.walkPhase += dt * 9.5;
          } else {
            h.walkPhase += dt * 3.2;
          }
        } else {
          const dHome = Math.hypot(h.homeX - h.x, h.homeY - h.y);
          if (dHome > 5) {
            const dx = ((h.homeX - h.x) / dHome) * h.speed * 0.7 * dt;
            const dy = ((h.homeY - h.y) / dHome) * h.speed * 0.7 * dt;
            h.x += dx; h.y += dy;
            if (Math.abs(dx) > 0.15) h.facingLeft = dx < 0;
            h.isMoving = true;
            h.walkPhase += dt * 8;
          } else {
            h.walkPhase += dt * 2.5;
          }
        }

        if (h.atkCd <= 0 && sim.enemies.length > 0) {
          let target: LiveEnemy | null = null; let bestD = h.range + 22;
          for (const e of sim.enemies) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d <= bestD) { bestD = d; target = e; } }
          if (target) {
            const distToTarget = Math.max(1, Math.hypot(target.x - h.x, target.y - h.y));
            h.lungeDirX = (target.x - h.x) / distToTarget;
            h.lungeDirY = (target.y - h.y) / distToTarget;
            if (Math.abs(target.x - h.x) > 3) h.facingLeft = target.x < h.x;
            h.atkCd = 0.65; h.swingAnim = 0.25; h.rage = Math.min(100, h.rage + 12);
            const isCrit = Math.random() < 0.22;
            const dmg = Math.round(h.atk * (isCrit ? 1.65 : 1));
            if (h.range > 90) {
              const dist = Math.max(1, Math.hypot(target.x - h.x, target.y - h.y));
              sim.projectiles.push({ id: sim.nextId++, x: h.x, y: h.y, vx: ((target.x - h.x) / dist) * 360, vy: ((target.y - h.y) / dist) * 360, dmg, color: '#7bf28a', life: 1.2 });
            } else {
              target.hp -= dmg; target.hitFlash = 0.16;
              if (target.kind === 'tiger') sim.tigerDamage += dmg;
              sim.vfx.push({ id: sim.nextId++, kind: 'slash', x: target.x, y: target.y, radius: 30, color: isCrit ? '#ffd95e' : '#ffffff', age: 0, maxAge: 0.22 });
              sim.floats.push({ id: sim.nextId++, x: target.x + (Math.random() - 0.5) * 18, y: target.y - 22, text: isCrit ? '치명 -' + dmg : '-' + dmg, color: isCrit ? '#ffd95e' : '#ffffff', size: isCrit ? 17 : 14, age: 0 });
            }
          }
        }
      });

      sim.guards.forEach((g) => {
        if (g.hp <= 0) { g.hp = g.maxHp; g.x = g.homeX; g.y = 26; }
        if (g.swingAnim > 0) g.swingAnim = Math.max(0, g.swingAnim - dt);
        g.atkCd -= dt;
        const range = g.kind === 'archer' ? 175 : 44;
        if (sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => Math.hypot(e.x - g.x, e.y - g.y) < Math.hypot(best.x - g.x, best.y - g.y) ? e : best);
          const d = Math.hypot(target.x - g.x, target.y - g.y);
          if (d > range && g.kind === 'infantry' && target.y < H * 0.72) {
            g.x += ((target.x - g.x) / d) * 80 * dt; g.y += ((target.y - g.y) / d) * 80 * dt;
          } else if (d <= range + 14 && g.atkCd <= 0) {
            g.atkCd = 0.85; g.swingAnim = 0.2;
            if (g.kind === 'archer') {
              sim.projectiles.push({ id: sim.nextId++, x: g.x, y: g.y, vx: ((target.x - g.x) / Math.max(1, d)) * 340, vy: ((target.y - g.y) / Math.max(1, d)) * 340, dmg: g.atk, color: '#fff4d4', life: 1.2 });
            } else {
              target.hp -= g.atk; target.hitFlash = 0.12;
              if (target.kind === 'tiger') sim.tigerDamage += g.atk;
            }
          }
        }
      });

      for (const e of sim.enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.walkPhase += dt * 7; e.atkCd -= dt;
        if (e.aoeCd !== undefined) {
          e.aoeCd -= dt;
          if (e.aoeCd <= 0 && sim.heroes.length > 0) {
            e.aoeCd = 4.4;
            const lead = sim.heroes[0];
            sim.vfx.push({ id: sim.nextId++, kind: 'boss_telegraph', x: lead.x, y: lead.y, radius: 56, color: '#e04338', age: 0, maxAge: 0.95, dmg: e.atk * 2, dmgApplied: false });
          }
        }
        let blocker: { x: number; y: number; hp: number } | null = null; let bDist = 48;
        for (const h of sim.heroes) { const d = Math.hypot(h.x - e.x, h.y - e.y); if (d < bDist) { bDist = d; blocker = h; } }
        if (!blocker) { for (const g of sim.guards) { const d = Math.hypot(g.x - e.x, g.y - e.y); if (d < bDist) { bDist = d; blocker = g; } } }
        if (blocker) {
          if (e.atkCd <= 0) { e.atkCd = 0.95; blocker.hp = Math.max(0, blocker.hp - e.atk); }
        } else if (e.y <= 32) {
          if (e.atkCd <= 0) { e.atkCd = 1.0; sim.gateHp = Math.max(0, sim.gateHp - e.atk); sim.shake = 5; }
        } else {
          const d = Math.max(1, Math.hypot(W * 0.5 - e.x, 18 - e.y));
          e.x += ((W * 0.5 - e.x) / d) * e.speed * dt; e.y += ((18 - e.y) / d) * e.speed * dt;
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
          const isBig = e.kind === 'boss' || e.kind === 'tiger';
          sim.loots.push({ id: sim.nextId++, x: e.x - 8, y: e.y, kind: 'rice', amount: isBig ? 180 : 32 + sim.waveNum * 6, age: 0 });
          if (isBig || Math.random() < 0.45) sim.loots.push({ id: sim.nextId++, x: e.x + 10, y: e.y + 4, kind: 'eun', amount: isBig ? 45 : 6 + Math.floor(sim.waveNum * 1.5), age: 0 });
          sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: e.x, y: e.y, radius: isBig ? 54 : 26, color: '#ffd95e', age: 0, maxAge: 0.35 });
        } else aliveEnemies.push(e);
      }
      sim.enemies = aliveEnemies;

      const leader = sim.heroes[0];
      const nextLoots: LiveLoot[] = [];
      for (const l of sim.loots) {
        l.age += dt;
        if (leader) {
          const d = Math.hypot(leader.x - l.x, leader.y - l.y);
          if (d < 120 || l.age > 1.8) { l.x += ((leader.x - l.x) / Math.max(1, d)) * 280 * dt; l.y += ((leader.y - l.y) / Math.max(1, d)) * 280 * dt; }
          if (d < 22 || l.age > 3.2) {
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
        setBannerText('성문 긴급 수복! 다시 전열을 가다듬습니다');
        initWave('standard', sim.waveNum);
      } else if (sim.spawnQueue.length === 0 && sim.enemies.length === 0) {
        if (sim.waveClearTimer === 0) {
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
          } else {
            callbacksRef.current.onWaveVictory(sim.waveNum, sim.kills, sim.lootRice, sim.lootEun);
            setBannerText('제 ' + sim.waveNum + ' 파도 격퇴! 미곡 +' + sim.lootRice + ' · 은병 +' + sim.lootEun);
            if (sim.mode === 'boss') callbacksRef.current.onChangeCombatMode('standard');
          }
        }
        sim.waveClearTimer += rawDt;
        if (sim.waveClearTimer >= 1.8) initWave('standard', stateRef.current.defenseWave);
      }

      // RENDER 1080 x 600 SUNLIT KINGDOM RUSH APPROACH ROAD & MEADOW
      ctx.save();
      if (sim.shake > 0) ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
      ctx.clearRect(0, 0, W, H);

      const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
      grassGrad.addColorStop(0, '#6ba844'); grassGrad.addColorStop(0.5, '#78b84c'); grassGrad.addColorStop(1, '#589436');
      ctx.fillStyle = grassGrad; ctx.fillRect(0, 0, W, H);

      // Sunlit meadow hills & flanking pine trees
      ctx.fillStyle = 'rgba(175, 228, 102, 0.28)';
      ctx.beginPath();
      ctx.ellipse(210, 220, 140, 68, -0.15, 0, Math.PI * 2);
      ctx.ellipse(870, 320, 150, 74, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Cartoon pine trees along left & right outer borders
      const trees = [[110, 110], [220, 170], [150, 330], [260, 460], [960, 120], [850, 190], [920, 350], [820, 480]];
      for (const [tx, ty] of trees) {
        ctx.fillStyle = 'rgba(28, 14, 4, 0.28)'; ctx.beginPath(); ctx.ellipse(tx, ty + 22, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5c3a21'; ctx.fillRect(tx - 5, ty + 4, 10, 18);
        ctx.fillStyle = '#2f6e28'; ctx.strokeStyle = '#1b3d16'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(tx, ty - 34); ctx.lineTo(tx - 24, ty + 8); ctx.lineTo(tx + 24, ty + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3f8c35';
        ctx.beginPath(); ctx.moveTo(tx, ty - 42); ctx.lineTo(tx - 18, ty - 8); ctx.lineTo(tx + 18, ty - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      // Wide sunlit cobblestone approach road leading straight to Town Gate (x: 540)
      ctx.fillStyle = '#9e7442';
      ctx.beginPath();
      ctx.moveTo(395, 0); ctx.lineTo(685, 0);
      ctx.quadraticCurveTo(735, H * 0.5, 765, H);
      ctx.lineTo(315, H); ctx.quadraticCurveTo(345, H * 0.5, 395, 0);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#d9b57c';
      ctx.beginPath();
      ctx.moveTo(418, 0); ctx.lineTo(662, 0);
      ctx.quadraticCurveTo(705, H * 0.5, 732, H);
      ctx.lineTo(348, H); ctx.quadraticCurveTo(375, H * 0.5, 418, 0);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = 'rgba(130, 92, 48, 0.25)';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath(); ctx.ellipse(475 + (i % 3) * 65, 35 + i * 48, 16, 7, 0.1, 0, Math.PI * 2); ctx.fill();
      }

      for (const v of sim.vfx) {
        const p = v.age / v.maxAge; ctx.save();
        if (v.kind === 'boss_telegraph') {
          ctx.fillStyle = 'rgba(224, 67, 56, ' + (0.18 + p * 0.25) + ')'; ctx.strokeStyle = '#ff4b3e'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#ffd95e'; ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * p, 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'ring' || v.kind === 'heal') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 5 * (1 - p); ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.3 + p * 0.7), 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'explosion') {
          ctx.fillStyle = v.color; ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.4 + p * 0.7), 0, Math.PI * 2); ctx.fill();
        } else if (v.kind === 'slash') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 4.5; ctx.globalAlpha = 1 - p;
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
        ctx.save(); ctx.fillStyle = 'rgba(30, 18, 6, 0.35)';
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 16, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[g.kind === 'archer' ? 'unit_archer' : 'unit_infantry'];
        if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, g.x - 20, g.y - 20 - (g.swingAnim > 0 ? 4 : 0), 40, 40);
        ctx.restore();
      }

      for (const e of sim.enemies) {
        const bounce = Math.abs(Math.sin(e.walkPhase)) * 4.5;
        ctx.save(); ctx.fillStyle = 'rgba(28, 14, 4, 0.42)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.radius * 0.72, e.radius * 0.85, e.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[e.assetKey]; const drawSz = e.radius * 2.5;
        if (img && img.complete && img.naturalWidth > 0) {
          if (e.hitFlash > 0) ctx.filter = 'brightness(2.1)';
          ctx.drawImage(img, e.x - drawSz / 2, e.y - drawSz / 2 - bounce, drawSz, drawSz);
          ctx.filter = 'none';
        }
        const bw = e.radius * 2, bx = e.x - bw / 2, by = e.y - e.radius - 12;
        ctx.fillStyle = '#2b1506'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 8);
        ctx.fillStyle = '#e04338'; ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 5);
        ctx.restore();
      }

      for (const h of sim.heroes) {
        const spriteSz = h.isLeader ? 78 : 66;
        const half = spriteSz / 2;
        const walkBob = h.isMoving ? Math.abs(Math.sin(h.walkPhase)) * 5.5 : Math.sin(h.walkPhase) * 1.4;
        const tilt = h.isMoving ? Math.sin(h.walkPhase) * 0.085 : 0;
        const swingAmt = h.swingAnim > 0 ? Math.sin((h.swingAnim / 0.25) * Math.PI) : 0;
        const lungeMag = h.isRanged ? -swingAmt * 6 : swingAmt * 11;
        const drawX = h.x + h.lungeDirX * lungeMag;
        const drawY = h.y + h.lungeDirY * lungeMag - walkBob;
        const footY = h.y + half * 0.56;

        ctx.save();
        // Ground contact shadow underneath feet
        ctx.fillStyle = 'rgba(26, 13, 4, 0.48)';
        ctx.beginPath();
        ctx.ellipse(drawX, footY, half * 0.58, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Leader golden command ring
        if (h.isLeader) {
          ctx.strokeStyle = 'rgba(255, 224, 102, 0.92)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(drawX, footY, half * 0.72, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Glowing golden/celadon aura ring when active skill rage is 100%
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

        // Full-body Kingdom Rush chibi hero sprite with smooth facing flip & lively walk tilt
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(tilt + (h.facingLeft ? -swingAmt * 0.14 : swingAmt * 0.14));
        ctx.scale(h.facingLeft ? -1 : 1, 1);
        const img = imgsRef.current[h.battleSpriteKey] || imgsRef.current[h.assetKey];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -half, -half * 1.08, spriteSz, spriteSz);
        }
        ctx.restore();

        // Crisp outlined comic HP bar & tiny Korean name tag above head (never obscuring sprite)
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
          const py = by - ph - 26;
          ctx.fillStyle = '#fff9e6';
          ctx.strokeStyle = '#3b2008';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(px, py, pw, ph, 10);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(h.x - 5, py + ph - 1);
          ctx.lineTo(h.x + 5, py + ph - 1);
          ctx.lineTo(h.x, py + ph + 6);
          ctx.closePath();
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
          wave: sim.waveNum, remaining: sim.enemies.length + sim.spawnQueue.length,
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
  const activeUpgrades = useMemo(() => BUILDING_LIST.filter((b) => state.buildings[b.id].upgradeEndAt !== null), [state.buildings]);
  const now = Date.now();
  const resIconMap: Record<Exclude<ResourceType, 'eunbyeong'>, string> = { rice: 'icon_rice', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };

  const triggerHarvest = (bId: BuildingId, pos: { x: number; y: number }, amount: number, resource: Exclude<ResourceType, 'eunbyeong'>) => {
    onCollectBuilding(bId);
    const id = effectIdRef.current++;
    setHarvestEffects((prev) => [...prev, { id, x: pos.x, y: pos.y, amount, resource }]);
    window.setTimeout(() => setHarvestEffects((prev) => prev.filter((item) => item.id !== id)), 900);
  };

  const gatePct = Math.round((hudSnap.gateHp / Math.max(1, hudSnap.gateMaxHp)) * 100);
  const vw = viewportRef.current?.clientWidth || 390;
  const vh = viewportRef.current?.clientHeight || 620;
  const worldTx = vw / 2 - cam.x * cam.zoom;
  const worldTy = vh / 2 - cam.y * cam.zoom;

  return (
    <div
      ref={viewportRef}
      onPointerDown={onMapPointerDown}
      onPointerMove={onMapPointerMove}
      onPointerUp={onMapPointerUp}
      onPointerCancel={onMapPointerUp}
      className="relative w-full h-full overflow-hidden bg-[#558c34] touch-none cursor-grab active:cursor-grabbing"
    >
      {/* ============================================================
          SPRAWLING 1080 x 1520 4-DIRECTIONAL PANNABLE & ZOOMABLE WORLD
         ============================================================ */}
      <div
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transform: 'translate3d(' + worldTx + 'px, ' + worldTy + 'px, 0) scale(' + cam.zoom + ')',
        }}
      >
        {/* UPPER 1080 x 880: WILDERNESS-TO-TOWN PROGRESSION GROUNDS */}
        <div className="relative w-full overflow-hidden" style={{ height: TOWN_H }}>
          <AssetImg
            assetKey="bg_wilderness_town"
            alt="개경 황무지 개척지"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
          <AssetImg
            assetKey="bg_town_map"
            alt="개경 성채 영지"
            className={
              'absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-1000 ' +
              (getBuiltCount(state) >= 6 ? 'opacity-100' : 'opacity-0')
            }
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#5c3a21]/80 to-transparent pointer-events-none" />

          {/* Walking Kingdom Rush Goryeo Villagers with Comic Speech Bubbles */}
          {VILLAGER_ROUTES.map((v, idx) => {
            const pos = sampleRoute(v.points, clock * v.speed + v.phase);
            const bob = Math.abs(Math.sin(clock * 8 + v.id * 1.4)) * 3.5;
            const cycleSlot = Math.floor(clock / 4.2);
            const activeSpeakerA = cycleSlot % VILLAGER_ROUTES.length;
            const activeSpeakerB = (cycleSlot + 3) % VILLAGER_ROUTES.length;
            const showSpeech = idx === activeSpeakerA || idx === activeSpeakerB;
            const quote = VILLAGER_QUOTES[(cycleSlot + idx) % VILLAGER_QUOTES.length];
            return (
              <div key={v.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pos.x, top: pos.y, zIndex: Math.round(pos.y / 10) + 5 }}>
                {showSpeech && (
                  <div
                    key={cycleSlot + '-' + v.id}
                    className="absolute -top-9 left-1/2 animate-speech-fade whitespace-nowrap z-30"
                  >
                    <div className="relative px-2.5 py-0.5 rounded-xl bg-[#fff9e6] border-2 border-[#3b2008] text-[10px] font-black text-[#2d1b0e] shadow-md">
                      {quote}
                      <span className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-2.5 h-2.5 bg-[#fff9e6] border-r-2 border-b-2 border-[#3b2008] rotate-45" />
                    </div>
                  </div>
                )}
                <div className="relative flex flex-col items-center" style={{ transform: 'translateY(' + -bob + 'px)' }}>
                  <div className="w-7 h-2 rounded-full bg-[#241306]/35 blur-[1px] translate-y-10" />
                  <AssetImg
                    assetKey="unit_villager"
                    alt="고려 백성"
                    className="w-11 h-11 object-contain drop-shadow-[0_2px_2px_rgba(30,15,5,0.55)]"
                    style={{ transform: 'scaleX(' + (pos.facingLeft ? -1 : 1) + ')' }}
                  />
                </div>
              </div>
            );
          })}

          {/* 13 Interactive Goryeo Buildings & Wilderness Construction Plots */}
          {BUILDING_LIST.map((b) => {
            const bs = state.buildings[b.id];
            const pos = TOWN_POSITIONS[b.id];
            const isUnbuilt = bs.level === 0;
            const isUnlocked = state.buildings.gwana.level >= b.unlockTownLevel;
            const isUpgrading = bs.upgradeEndAt !== null;
            const remainSec = isUpgrading ? Math.max(0, Math.ceil((bs.upgradeEndAt! - now) / 1000)) : 0;
            const pct = isUpgrading ? Math.min(100, Math.max(6, Math.round(((bs.upgradeTotalSec - remainSec) / Math.max(1, bs.upgradeTotalSec)) * 100))) : 0;
            const canCollect = !isUnbuilt && b.produces && bs.pendingCollect >= 15;
            const sizePx = Math.round((isUnbuilt ? 86 : 108) * pos.scale);

            return (
              <div key={b.id} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={{ left: pos.x, top: pos.y, zIndex: Math.round(pos.y / 8) + 10 }}>
                {canCollect && b.produces && (
                  <button
                    onClick={(e) => { e.stopPropagation(); triggerHarvest(b.id, pos, Math.floor(bs.pendingCollect), b.produces!); }}
                    className="mb-1 px-2.5 py-1 rounded-full ks-btn-gold text-xs font-black flex items-center gap-1 animate-float cursor-pointer z-20"
                  >
                    <AssetImg assetKey={resIconMap[b.produces]} alt={b.produces} className="w-4 h-4 object-contain" />
                    <span>+{formatNum(Math.floor(bs.pendingCollect))}</span>
                  </button>
                )}

                {isUnbuilt && !isUpgrading && isUnlocked && (
                  <div className="pointer-events-none mb-0.5 px-2.5 py-0.5 rounded-full ks-btn-gold text-[10.5px] font-black text-[#361c04] shadow-md animate-bounce z-20">
                    건설
                  </div>
                )}

                <button
                  onClick={(e) => { e.stopPropagation(); sound.tap(); onSelectBuilding(b.id); }}
                  className="relative flex flex-col items-center active:scale-95 transition-transform cursor-pointer"
                >
                  <div className="relative flex items-center justify-center" style={{ width: sizePx, height: sizePx }}>
                    {isUnbuilt && !isUpgrading && isUnlocked && (
                      <div className="pointer-events-none absolute inset-x-1 bottom-0.5 h-8 rounded-full bg-[#ffd95e]/40 border-2 border-dashed border-[#ffe27a] blur-[0.5px] animate-pulse" />
                    )}
                    {!isUnbuilt && bs.level >= 5 && (
                      <div
                        className={
                          'pointer-events-none absolute inset-2 rounded-full blur-md opacity-55 ' +
                          (bs.level >= 10
                            ? 'bg-radial from-[#ffd95e]/75 to-transparent'
                            : 'bg-radial from-[#63e0b5]/65 to-transparent')
                        }
                      />
                    )}
                    {isUnbuilt && !isUpgrading ? (
                      <AssetImg
                        assetKey={isUnlocked ? 'ui_plot_signpost' : 'ui_plot_wilderness'}
                        alt={isUnlocked ? b.name + ' 건설 부지' : '미개척 황무지'}
                        className={
                          'relative z-10 w-full h-full object-contain drop-shadow-[0_6px_6px_rgba(28,14,4,0.65)] ' +
                          (isUnlocked ? '' : 'opacity-90 saturate-90')
                        }
                      />
                    ) : (
                      <AssetImg
                        assetKey={b.assetKey}
                        alt={b.name}
                        className={
                          'relative z-10 w-full h-full object-contain drop-shadow-[0_6px_6px_rgba(28,14,4,0.65)] ' +
                          (isUpgrading && isUnbuilt ? 'opacity-75 brightness-95 ' : isUpgrading ? 'brightness-90 ' : '') +
                          (bs.level >= 10 ? 'animate-tier-gold' : bs.level >= 5 ? 'animate-tier-celadon' : '')
                        }
                      />
                    )}
                    {!isUnbuilt && bs.level >= 5 && !isUpgrading && (
                      <div
                        className={
                          'absolute -top-1 -left-1 z-20 px-1.5 py-0.5 rounded-full border-2 text-[9px] font-black shadow-md flex items-center gap-0.5 ' +
                          (bs.level >= 10
                            ? 'bg-gradient-to-b from-[#ffe27a] to-[#d4890d] border-[#4d2704] text-[#2e1603]'
                            : 'bg-gradient-to-b from-[#7ce8c3] to-[#2e8f75] border-[#113d32] text-[#0b2922]')
                        }
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>{bs.level >= 10 ? '황실' : '청자'}</span>
                      </div>
                    )}
                    {isUpgrading && (
                      <div className="absolute -top-1 -right-1 z-20 w-7 h-7 rounded-full bg-[#ffd95e] border-2 border-[#4d2d15] flex items-center justify-center animate-bounce shadow-md">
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

        {/* MIDDLE 1080 x 40: FORTIFIED GORYEO STONE CASTLE WALL & ARCHED GATE */}
        <div className="relative w-full bg-gradient-to-b from-[#7a6b5b] via-[#5c4f41] to-[#3f342a] border-y-4 border-[#2b1a0d] flex items-center justify-center" style={{ height: WALL_H }}>
          <div className="pointer-events-none absolute -top-3 inset-x-0 h-3" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #877765 0 22px, transparent 22px 34px)' }} />
          <div className="px-6 py-1 rounded-full ks-ribbon text-xs font-black tracking-wider">개경 남대문 · 성문 방어선</div>
        </div>

        {/* LOWER 1080 x 600: LIVE REAL-TIME SIEGE APPROACH ROAD CANVAS */}
        <div className="relative w-full" style={{ height: BATTLE_H }}>
          <canvas ref={canvasRef} width={WORLD_W} height={BATTLE_H} className="w-full h-full block" />
        </div>
      </div>

      {/* ============================================================
          FIXED VIEWPORT HUD OVERLAYS (ALWAYS CRISP & ACCESSIBLE)
         ============================================================ */}
            {/* Top-Left: Town Prosperity Pill */}
      <div className="absolute top-1.5 left-1.5 z-30">
        <div className="px-2 py-1 rounded-xl bg-[#38210f]/92 border-2 border-[#d4a254] text-[9.5px] font-black text-[#fff3d1] flex items-center gap-1.5 shadow-md">
          <AssetImg assetKey={getBuiltCount(state) >= 6 ? 'ui_nav_town' : 'ui_plot_signpost'} alt="개척도" className="w-4 h-4 object-contain shrink-0" />
          <span>{getBuiltCount(state) >= 6 ? '고을 번영' : '황무지 개척'}</span>
          <span className="text-[#ffd95e] tabular-nums">{getBuiltCount(state)}/13</span>
        </div>
      </div>

      {/* Left Vertical Rail below Wave Bar: Illustrated Kingdom Rush Event & Edict Buttons */}
      <div className="absolute top-[72px] left-1.5 z-30 flex flex-col gap-1">
        <button onClick={() => { sound.tap(); onOpenEvents('tiger'); }} className="pl-1 pr-2 py-0.5 rounded-xl ks-btn-red text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_event_tiger" alt="호랑이" className="w-5 h-5 object-contain shrink-0" /><span>대호 사냥</span>
        </button>
        <button onClick={() => { sound.tap(); onOpenEvents('waegu'); }} className="pl-1 pr-2 py-0.5 rounded-xl bg-[#4a2614]/92 border-2 border-[#d97742] text-[#fff2d6] text-[9.5px] font-black flex items-center gap-1 shadow-md cursor-pointer">
          <AssetImg assetKey="ui_event_waegu" alt="왜구" className="w-5 h-5 object-contain shrink-0" /><span>왜구 보복</span>
        </button>
        <button onClick={() => { sound.tap(); onOpenEvents('calendar'); }} className="pl-1 pr-2 py-0.5 rounded-xl ks-btn-gold text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_event_castle" alt="왕성전" className="w-5 h-5 object-contain shrink-0" /><span>왕성·일정</span>
        </button>
        <button onClick={() => { sound.tap(); onOpenEdicts(); }} className="pl-1 pr-2 py-0.5 rounded-xl ks-btn-celadon text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
          <AssetImg assetKey="ui_edict" alt="교서" className="w-5 h-5 object-contain shrink-0" /><span>조정 교서</span>
        </button>
      </div>

      {/* Top-Right: Quest & Active Build Speedup */}
      <div className="absolute top-1.5 right-1.5 z-30 flex flex-col items-end gap-1 max-w-[162px]">
        {currentQuest && (
          <button
            onClick={() => { sound.tap(); if (questReady) onClaimQuest(currentQuest.id); else if (currentQuest.focusBuilding) onSelectBuilding(currentQuest.focusBuilding); else if (currentQuest.focusTab) onSwitchTab(currentQuest.focusTab); }}
            className={'px-2 py-1 rounded-xl border-2 text-left shadow-md cursor-pointer active:scale-95 ' + (questReady ? 'ks-btn-green' : 'bg-[#fbf3df]/95 border-[#5c3a21] text-[#2d1b0e]')}
          >
            <div className="flex items-center gap-1">
              {questReady ? <AssetImg assetKey="icon_chest" alt="보상" className="w-4 h-4 object-contain shrink-0 animate-bounce" /> : <AssetImg assetKey="icon_scroll" alt="임무" className="w-4 h-4 object-contain shrink-0" />}
              <span className="text-[9.5px] font-black truncate max-w-[128px]">{questReady ? '보상: ' : ''}{currentQuest.title}</span>
            </div>
          </button>
        )}
        {activeUpgrades.slice(0, 1).map((b) => {
          const bs = state.buildings[b.id];
          const rem = Math.max(0, Math.ceil((bs.upgradeEndAt! - now) / 1000));
          return (
            <button key={b.id} onClick={() => { sound.tap(); onSpeedupBuilding(b.id, 'item1m'); }} className="px-2 py-1 rounded-xl ks-btn-gold text-[9px] font-black flex items-center gap-1 cursor-pointer">
              <Zap className="w-3 h-3" /><span>{b.name} {formatSec(rem)}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Wave & Gate Status Strip */}
      <div className="absolute top-10 left-1.5 z-30 flex items-center gap-1">
        <div className="px-2 py-0.5 rounded-lg ks-ribbon text-[9.5px] font-black whitespace-nowrap flex items-center gap-1">
          <Swords className="w-3 h-3 text-[#ffe078]" />
          <span>{combatMode === 'tiger' ? '호랑이 토벌' : combatMode === 'waegu' ? '왜구 격퇴' : '제 ' + hudSnap.wave + ' 파도'}</span>
          <span className="text-[#ffe27a]">· 적 {hudSnap.remaining}</span>
        </div>
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#2e1809]/90 border border-[#9e6e3e]">
          <Shield className="w-3 h-3 text-[#54c4b4]" />
          <span className="text-[9px] font-black text-[#7bf28a]">{gatePct}%</span>
        </div>
        <button onClick={() => { sound.tap(); setAutoSkill((v) => !v); }} className={'px-1.5 py-0.5 rounded-md text-[9px] font-black cursor-pointer ' + (autoSkill ? 'ks-btn-green' : 'ks-btn-wood')}>자동</button>
        <button onClick={() => { sound.tap(); setSpeed2x((v) => !v); }} className={'px-1.5 py-0.5 rounded-md text-[9px] font-black cursor-pointer ' + (speed2x ? 'ks-btn-gold' : 'ks-btn-wood')}>{speed2x ? '2x' : '1x'}</button>
        <button onClick={() => { sound.tap(); onChangeCombatMode(combatMode === 'standard' ? 'boss' : 'standard'); }} className="px-1.5 py-0.5 rounded-md ks-btn-red text-[9px] font-black flex items-center gap-0.5 cursor-pointer">
          <Skull className="w-3 h-3" /><span>{combatMode === 'standard' ? '보스' : '일반'}</span>
        </button>
      </div>

      {/* Right-Side Quick Camera Pills ("관아" / "성문 전투") + Zoom (+/-) */}
      <div className="absolute right-1.5 bottom-16 z-30 flex flex-col items-end gap-1.5">
        <button onClick={() => jumpCamera(WORLD_W * 0.5, 420, 0.72)} className="px-2.5 py-1 rounded-xl ks-btn-gold text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-md">
          <Landmark className="w-3 h-3" /><span>관아</span>
        </button>
        <button onClick={() => jumpCamera(WORLD_W * 0.5, 1080, 0.74)} className="px-2.5 py-1 rounded-xl ks-btn-red text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-md">
          <Swords className="w-3 h-3" /><span>성문 전투</span>
        </button>
        <div className="flex flex-col gap-1">
          <button onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom + 0.16)); }} className="w-8 h-8 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer" title="확대"><Plus className="w-4 h-4" /></button>
          <button onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom - 0.16)); }} className="w-8 h-8 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer" title="축소"><Minus className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Dedicated Bottom-Left Virtual Joystick Pad (Moves Commander without panning map!) */}
      <div
        onPointerDown={onJoyDown}
        onPointerMove={onJoyMove}
        onPointerUp={onJoyUp}
        onPointerCancel={onJoyUp}
        className="absolute left-2.5 bottom-16 z-30 w-[72px] h-[72px] rounded-full bg-[#3e2412]/72 border-2 border-[#ffd95e]/85 shadow-xl flex items-center justify-center touch-none cursor-pointer"
        title="성주 직접 이동 조이스틱"
      >
        <div
          className="w-8 h-8 rounded-full ks-btn-gold flex items-center justify-center pointer-events-none shadow-md"
          style={{ transform: 'translate(' + (joyKnob.dx * 20) + 'px, ' + (joyKnob.dy * 20) + 'px)' }}
        >
          <Swords className="w-3.5 h-3.5 text-[#361c04]" />
        </div>
        <span className="pointer-events-none absolute -bottom-4 text-[8.5px] font-black text-[#fff5dc] game-outline-sm whitespace-nowrap">성주 조작</span>
      </div>

      {/* Boss HP Bar */}
      {hudSnap.bossMaxHp > 0 && (
        <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 w-[78%] z-30 px-2.5 py-1 rounded-xl ks-wood-bar border-[#ffd95e]">
          <div className="flex items-center justify-between text-[10px] font-black text-[#ffe478] game-outline-sm mb-0.5">
            <span className="flex items-center gap-1"><Skull className="w-3 h-3 text-[#ff6b5e]" />{hudSnap.bossName}</span>
            <span>{formatNum(hudSnap.bossHp)} / {formatNum(hudSnap.bossMaxHp)}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#e04338] via-[#ff7b29] to-[#ffd95e]" style={{ width: Math.round((hudSnap.bossHp / hudSnap.bossMaxHp) * 100) + '%' }} />
          </div>
        </div>
      )}

      {/* Wave Victory / Event Arrival Banner */}
      {bannerText && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full ks-ribbon text-[11px] font-black whitespace-nowrap shadow-xl animate-hero-pop">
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