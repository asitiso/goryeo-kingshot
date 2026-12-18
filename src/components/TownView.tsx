import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays, CheckCircle2, Flame, Gift, Hammer, ScrollText, Shield, Skull, Sparkles, Swords, Zap,
} from 'lucide-react';
import { BUILDING_LIST, CHAPTER_QUESTS, HEROES, formatNum, formatSec } from '../data/gameData';
import { ASSETS } from '../assets';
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

// All 13 buildings arranged cleanly in the upper walled town above the Town Gate
const TOWN_POSITIONS: Record<BuildingId, { x: number; y: number; scale: number }> = {
  houses: { x: 50, y: 16, scale: 0.85 },
  hyeminguk: { x: 25, y: 19, scale: 0.85 },
  gaekgwan: { x: 75, y: 19, scale: 0.87 },
  gwana: { x: 50, y: 31, scale: 1.18 },
  farm: { x: 15, y: 34, scale: 0.88 },
  gukjagam: { x: 85, y: 34, scale: 0.90 },
  barracks: { x: 27, y: 47, scale: 0.92 },
  archery: { x: 73, y: 47, scale: 0.92 },
  sawmill: { x: 12, y: 63, scale: 0.84 },
  stables: { x: 36, y: 66, scale: 0.88 },
  mine: { x: 64, y: 66, scale: 0.86 },
  quarry: { x: 88, y: 63, scale: 0.84 },
  watchtower: { x: 50, y: 78, scale: 1.06 },
};

interface VillagerRoute {
  id: number; robeColor: string; trimColor: string; speed: number; phase: number; points: [number, number][];
}

const VILLAGER_ROUTES: VillagerRoute[] = [
  { id: 1, robeColor: '#fff5dc', trimColor: '#3da597', speed: 0.06, phase: 0.0, points: [[18, 40], [36, 38], [50, 34], [30, 52]] },
  { id: 2, robeColor: '#48b8a8', trimColor: '#ffd95e', speed: 0.052, phase: 0.3, points: [[50, 24], [64, 30], [74, 44], [52, 48]] },
  { id: 3, robeColor: '#d9a86c', trimColor: '#5c3a21', speed: 0.055, phase: 0.6, points: [[80, 62], [65, 58], [50, 54], [68, 42]] },
  { id: 4, robeColor: '#f2e0ba', trimColor: '#c93a2e', speed: 0.048, phase: 0.8, points: [[22, 62], [40, 62], [50, 56], [32, 46]] },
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
  id: string; name: string; rarity: 'SSR' | 'SR' | 'R'; assetKey: string; skillName: string; skillEffect: string;
  isLeader: boolean; x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; atk: number; range: number; speed: number; atkCd: number; rage: number; swingAnim: number;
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
interface LiveProjectile {
  id: number; x: number; y: number; vx: number; vy: number; dmg: number; color: string; life: number;
}
interface LiveLoot { id: number; x: number; y: number; kind: 'rice' | 'eun'; amount: number; age: number; }
interface LiveFloatText { id: number; x: number; y: number; text: string; color: string; size: number; age: number; }
interface LiveVfx {
  id: number; kind: 'slash' | 'ring' | 'explosion' | 'heal' | 'boss_telegraph';
  x: number; y: number; radius: number; color: string; age: number; maxAge: number; dmgApplied?: boolean; dmg?: number;
}

export const TownView: React.FC<TownViewProps> = ({
  state, combatMode, onChangeCombatMode, onSelectBuilding, onCollectBuilding,
  onClaimQuest, onOpenEvents, onOpenEdicts, onSpeedupBuilding, onSwitchTab,
  onWaveVictory, onTigerFinish, onWaeguVictory,
}) => {
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const [autoSkill, setAutoSkill] = useState(true);
  const [speed2x, setSpeed2x] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [hudSnap, setHudSnap] = useState({
    wave: state.defenseWave, remaining: 8, gateHp: 100, gateMaxHp: 100,
    bossHp: 0, bossMaxHp: 0, bossName: '', kills: 0, lootRice: 0, lootEun: 0,
    heroRages: [] as { id: string; name: string; assetKey: string; rarity: string; skillName: string; rage: number; hpPct: number }[],
  });

  const effectIdRef = useRef(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const battleBoxRef = useRef<HTMLDivElement | null>(null);
  const imgsRef = useRef<Record<string, HTMLImageElement>>({});
  const stateRef = useRef(state); stateRef.current = state;
  const autoSkillRef = useRef(autoSkill); autoSkillRef.current = autoSkill;
  const speed2xRef = useRef(speed2x); speed2xRef.current = speed2x;
  const modeRef = useRef(combatMode); modeRef.current = combatMode;
  const callbacksRef = useRef({ onWaveVictory, onTigerFinish, onWaeguVictory, onChangeCombatMode });
  callbacksRef.current = { onWaveVictory, onTigerFinish, onWaeguVictory, onChangeCombatMode };

  const joyRef = useRef<{ active: boolean; pointerId: number | null; originX: number; originY: number; dx: number; dy: number }>({
    active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0,
  });

  const simRef = useRef({
    waveNum: state.defenseWave, mode: combatMode as UnifiedCombatMode,
    gateHp: 1000, gateMaxHp: 1000, spawnQueue: [] as LiveEnemy['kind'][],
    spawnTimer: 0.4, waveClearTimer: 0, watchtowerCd: 0.5,
    kills: 0, tigerDamage: 0, lootRice: 0, lootEun: 0, shake: 0, nextId: 1,
    heroes: [] as LiveHero[], guards: [] as LiveGuard[], enemies: [] as LiveEnemy[],
    projectiles: [] as LiveProjectile[], loots: [] as LiveLoot[], floats: [] as LiveFloatText[], vfx: [] as LiveVfx[],
  });

  useEffect(() => {
    const keys = [
      'unit_khitan_raider', 'unit_khitan_boss', 'unit_mongol_cavalry', 'unit_waegu_raider',
      'unit_tiger_boss', 'unit_infantry', 'unit_archer',
      ...Object.keys(ASSETS).filter((k) => k.startsWith('hero_')),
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

  const initWave = (mode: UnifiedCombatMode, waveNum: number, W: number, H: number) => {
    const sim = simRef.current;
    const st = stateRef.current;
    sim.mode = mode;
    sim.waveNum = waveNum;
    const wtLv = st.buildings.watchtower.level;
    const gwanaLv = st.buildings.gwana.level;
    sim.gateMaxHp = 900 + wtLv * 220 + gwanaLv * 180;
    sim.gateHp = sim.gateMaxHp;
    sim.enemies = []; sim.projectiles = []; sim.loots = []; sim.vfx = [];
    sim.kills = 0; sim.tigerDamage = 0; sim.lootRice = 0; sim.lootEun = 0;
    sim.waveClearTimer = 0; sim.spawnTimer = 0.35;

    const squadIds = (st.squad.length > 0 ? st.squad : ['gang_gamchan', 'yang_gyu', 'cheok_jungyeong'])
      .filter((id) => st.heroes[id]?.unlocked).slice(0, 4);
    const spreadX = [0.5, 0.28, 0.72, 0.40];
    const spreadY = [0.46, 0.35, 0.35, 0.26];

    sim.heroes = squadIds.map((id, idx) => {
      const def = HEROES[id];
      const hs = st.heroes[id];
      const mult = 1 + (hs.level - 1) * 0.1 + (hs.stars - 1) * 0.22;
      const isRanged = def.troopClass === 'archer';
      return {
        id, name: def.name, rarity: def.rarity, assetKey: def.assetKey,
        skillName: def.conquestSkill.name, skillEffect: def.conquestSkill.effect,
        isLeader: idx === 0, x: W * spreadX[idx], y: H * spreadY[idx],
        homeX: W * spreadX[idx], homeY: H * spreadY[idx],
        hp: Math.round(def.baseHp * mult * 0.45), maxHp: Math.round(def.baseHp * mult * 0.45),
        atk: Math.round(def.baseAtk * mult * 0.36), range: isRanged ? 120 : 44,
        speed: idx === 0 ? 115 : 82, atkCd: 0.2 * idx, rage: idx === 0 ? 60 : 30 + idx * 12, swingAnim: 0,
      };
    });

    sim.guards = [
      { id: 1, kind: 'infantry', x: W * 0.37, y: H * 0.24, homeX: W * 0.36, homeY: H * 0.28, hp: 320, maxHp: 320, atk: 24 + wtLv * 4, atkCd: 0.3, swingAnim: 0 },
      { id: 2, kind: 'infantry', x: W * 0.63, y: H * 0.24, homeX: W * 0.64, homeY: H * 0.28, hp: 320, maxHp: 320, atk: 24 + wtLv * 4, atkCd: 0.5, swingAnim: 0 },
      { id: 3, kind: 'archer', x: W * 0.20, y: H * 0.16, homeX: W * 0.20, homeY: H * 0.16, hp: 240, maxHp: 240, atk: 20 + wtLv * 4, atkCd: 0.4, swingAnim: 0 },
      { id: 4, kind: 'archer', x: W * 0.80, y: H * 0.16, homeX: W * 0.80, homeY: H * 0.16, hp: 240, maxHp: 240, atk: 20 + wtLv * 4, atkCd: 0.6, swingAnim: 0 },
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
      const count = Math.min(12, 6 + Math.floor(waveNum * 0.8));
      const q: LiveEnemy['kind'][] = [];
      for (let i = 0; i < count; i++) {
        if (i === count - 1 && waveNum % 3 === 0) q.push('boss');
        else if (i % 4 === 2) q.push('mongol');
        else if (i % 3 === 1) q.push('cavalry');
        else q.push('raider');
      }
      sim.spawnQueue = q;
    }
    // Pre-place 2 vanguard raiders already marching up the road so combat is live on frame 1!
    const wScale = 1 + (waveNum - 1) * 0.18;
    for (let v = 0; v < 2 && sim.spawnQueue.length > 0; v++) {
      const k = sim.spawnQueue.shift()!;
      const cfg = k === 'tiger' ? { name: '백두산 대호', assetKey: 'unit_tiger_boss', hp: 1250, atk: 38, spd: 32, rad: 28 }
        : k === 'waegu' ? { name: '왜구 약탈자', assetKey: 'unit_waegu_raider', hp: 175, atk: 16, spd: 42, rad: 17 }
        : k === 'boss' ? { name: '거란 대장군', assetKey: 'unit_khitan_boss', hp: 920, atk: 34, spd: 26, rad: 26 }
        : { name: '거란 척후병', assetKey: 'unit_khitan_raider', hp: 140, atk: 12, spd: 34, rad: 16 };
      sim.enemies.push({
        id: sim.nextId++, kind: k, name: cfg.name, assetKey: cfg.assetKey,
        x: W * (v === 0 ? 0.42 : 0.58), y: H * (v === 0 ? 0.72 : 0.86),
        hp: Math.round(cfg.hp * wScale), maxHp: Math.round(cfg.hp * wScale),
        atk: Math.round(cfg.atk * wScale), speed: cfg.spd, radius: cfg.rad,
        atkCd: 0.4, hitFlash: 0, walkPhase: v * 1.5, aoeCd: k === 'boss' || k === 'tiger' ? 3.5 : undefined,
      });
    }
  };

  const castHeroSkill = (heroId: string) => {
    const sim = simRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.width;
    const H = canvas.height;
    const hero = sim.heroes.find((h) => h.id === heroId);
    if (!hero || hero.rage < 100) return;
    hero.rage = 0;
    hero.swingAnim = 0.45;
    sim.shake = 7;
    sound.skill();

    const target = sim.enemies[0];
    const tx = target ? target.x : W * 0.5;
    const ty = target ? target.y : H * 0.62;
    const skillDmg = Math.round(hero.atk * 3.4);

    if (hero.skillEffect === 'heal_buff') {
      sim.heroes.forEach((h) => { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.35)); });
      sim.gateHp = Math.min(sim.gateMaxHp, sim.gateHp + Math.round(sim.gateMaxHp * 0.15));
      sim.vfx.push({ id: sim.nextId++, kind: 'heal', x: hero.x, y: hero.y, radius: 90, color: '#4cd15e', age: 0, maxAge: 0.65 });
      sim.floats.push({ id: sim.nextId++, x: hero.x, y: hero.y - 22, text: hero.skillName + '! 치유', color: '#7bf28a', size: 13, age: 0 });
    } else if (hero.skillEffect === 'cannon_barrage') {
      for (let i = 0; i < 3; i++) {
        const ex = Math.max(30, Math.min(W - 30, tx + (i - 1) * 48));
        const ey = Math.max(50, Math.min(H - 30, ty + (i === 1 ? -16 : 14)));
        sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: ex, y: ey, radius: 52, color: '#ff7b29', age: 0, maxAge: 0.55 });
        sim.enemies.forEach((e) => {
          if (Math.hypot(e.x - ex, e.y - ey) <= 68) {
            e.hp -= skillDmg; e.hitFlash = 0.2;
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 18, text: '화포 -' + skillDmg, color: '#ffcf48', size: 13, age: 0 });
          }
        });
      }
    } else {
      sim.vfx.push({ id: sim.nextId++, kind: 'ring', x: tx, y: ty, radius: 78, color: '#ffd95e', age: 0, maxAge: 0.48 });
      sim.enemies.forEach((e) => {
        if (Math.hypot(e.x - tx, e.y - ty) <= 95) {
          e.hp -= skillDmg; e.hitFlash = 0.2;
          sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 18, text: '치명 -' + skillDmg, color: '#ffe066', size: 13, age: 0 });
        }
      });
    }
  };

  useEffect(() => {
    const box = battleBoxRef.current;
    const W = box ? Math.max(300, box.clientWidth) : 390;
    const H = box ? Math.max(200, box.clientHeight) : 260;
    initWave(combatMode, stateRef.current.defenseWave, W, H);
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

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const ensureSize = () => {
      const canvas = canvasRef.current;
      const box = battleBoxRef.current;
      if (!canvas || !box) return { W: 390, H: 250 };
      const w = Math.max(280, Math.floor(box.clientWidth));
      const h = Math.max(190, Math.floor(box.clientHeight));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      return { W: w, H: h };
    };

    const { W: initW, H: initH } = ensureSize();
    if (simRef.current.heroes.length === 0) initWave(modeRef.current, stateRef.current.defenseWave, initW, initH);

    const tick = (nowTs: number) => {
      const rawDt = Math.min(0.05, (nowTs - lastTs) / 1000);
      lastTs = nowTs;
      const dt = rawDt * (speed2xRef.current ? 1.8 : 1.0);
      const { W, H } = ensureSize();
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
          const laneX = W * (0.25 + Math.random() * 0.5);
          const cfg = {
            raider: { name: '거란 척후병', assetKey: 'unit_khitan_raider', hp: 140, atk: 12, spd: 34, rad: 16 },
            cavalry: { name: '거란 철기병', assetKey: 'unit_khitan_raider', hp: 205, atk: 16, spd: 46, rad: 18 },
            mongol: { name: '몽골 기마병', assetKey: 'unit_mongol_cavalry', hp: 220, atk: 18, spd: 48, rad: 18 },
            waegu: { name: '왜구 약탈자', assetKey: 'unit_waegu_raider', hp: 175, atk: 16, spd: 42, rad: 17 },
            boss: { name: '거란 대장군', assetKey: 'unit_khitan_boss', hp: 920, atk: 34, spd: 26, rad: 26 },
            tiger: { name: '백두산 대호', assetKey: 'unit_tiger_boss', hp: 1250, atk: 38, spd: 32, rad: 28 },
          }[kind];
          sim.enemies.push({
            id: sim.nextId++, kind, name: cfg.name, assetKey: cfg.assetKey,
            x: laneX, y: H + 18, hp: Math.round(cfg.hp * wScale), maxHp: Math.round(cfg.hp * wScale),
            atk: Math.round(cfg.atk * wScale), speed: cfg.spd, radius: cfg.rad,
            atkCd: 0.5, hitFlash: 0, walkPhase: Math.random() * Math.PI * 2, aoeCd: isBoss ? 3.8 : undefined,
          });
          sim.spawnTimer = isBoss ? 2.4 : 1.05;
        }
      }

      sim.watchtowerCd -= dt;
      if (sim.watchtowerCd <= 0 && sim.enemies.length > 0) {
        const target = sim.enemies.reduce((best, e) => (e.y < best.y ? e : best), sim.enemies[0]);
        const wtLv = stateRef.current.buildings.watchtower.level;
        const sx = W * 0.5, sy = 6;
        const dist = Math.max(1, Math.hypot(target.x - sx, target.y - sy));
        sim.projectiles.push({
          id: sim.nextId++, x: sx, y: sy, vx: ((target.x - sx) / dist) * 290, vy: ((target.y - sy) / dist) * 290,
          dmg: 26 + wtLv * 9, color: '#ffe078', life: 1.4,
        });
        sim.watchtowerCd = Math.max(0.45, 0.95 - wtLv * 0.03);
      }

      const joy = joyRef.current;
      sim.heroes.forEach((h) => {
        if (h.hp <= 0) { h.hp = Math.round(h.maxHp * 0.6); h.x = h.homeX; h.y = 22; }
        if (h.swingAnim > 0) h.swingAnim = Math.max(0, h.swingAnim - dt);
        h.atkCd -= dt;
        h.rage = Math.min(100, h.rage + dt * 11);
        if (autoSkillRef.current && h.rage >= 100 && sim.enemies.length > 0) castHeroSkill(h.id);

        if (h.isLeader && joy.active && (Math.abs(joy.dx) > 0.08 || Math.abs(joy.dy) > 0.08)) {
          h.x = Math.max(22, Math.min(W - 22, h.x + joy.dx * h.speed * 1.45 * dt));
          h.y = Math.max(24, Math.min(H - 22, h.y + joy.dy * h.speed * 1.45 * dt));
        } else if (sim.enemies.length > 0) {
          let nearest = sim.enemies[0];
          let minD = Math.hypot(nearest.x - h.x, nearest.y - h.y);
          for (const e of sim.enemies) {
            const d = Math.hypot(e.x - h.x, e.y - h.y);
            if (d < minD) { minD = d; nearest = e; }
          }
          if (minD > h.range) {
            h.x = Math.max(22, Math.min(W - 22, h.x + ((nearest.x - h.x) / minD) * h.speed * dt));
            h.y = Math.max(24, Math.min(H - 24, h.y + ((nearest.y - h.y) / minD) * h.speed * dt));
          }
        } else {
          const dHome = Math.hypot(h.homeX - h.x, h.homeY - h.y);
          if (dHome > 4) {
            h.x += ((h.homeX - h.x) / dHome) * h.speed * 0.7 * dt;
            h.y += ((h.homeY - h.y) / dHome) * h.speed * 0.7 * dt;
          }
        }

        if (h.atkCd <= 0 && sim.enemies.length > 0) {
          let target: LiveEnemy | null = null;
          let bestD = h.range + 18;
          for (const e of sim.enemies) {
            const d = Math.hypot(e.x - h.x, e.y - h.y);
            if (d <= bestD) { bestD = d; target = e; }
          }
          if (target) {
            h.atkCd = 0.65; h.swingAnim = 0.25; h.rage = Math.min(100, h.rage + 12);
            const isCrit = Math.random() < 0.2;
            const dmg = Math.round(h.atk * (isCrit ? 1.65 : 1));
            if (h.range > 70) {
              const dist = Math.max(1, Math.hypot(target.x - h.x, target.y - h.y));
              sim.projectiles.push({
                id: sim.nextId++, x: h.x, y: h.y, vx: ((target.x - h.x) / dist) * 280, vy: ((target.y - h.y) / dist) * 280,
                dmg, color: '#7bf28a', life: 1.1,
              });
            } else {
              target.hp -= dmg; target.hitFlash = 0.16;
              if (target.kind === 'tiger') sim.tigerDamage += dmg;
              sim.vfx.push({ id: sim.nextId++, kind: 'slash', x: target.x, y: target.y, radius: 22, color: isCrit ? '#ffd95e' : '#ffffff', age: 0, maxAge: 0.2 });
              sim.floats.push({ id: sim.nextId++, x: target.x + (Math.random() - 0.5) * 14, y: target.y - 16, text: isCrit ? '치명 -' + dmg : '-' + dmg, color: isCrit ? '#ffd95e' : '#ffffff', size: isCrit ? 13 : 11, age: 0 });
            }
          }
        }
      });

      sim.guards.forEach((g) => {
        if (g.hp <= 0) { g.hp = g.maxHp; g.x = g.homeX; g.y = 18; }
        if (g.swingAnim > 0) g.swingAnim = Math.max(0, g.swingAnim - dt);
        g.atkCd -= dt;
        const range = g.kind === 'archer' ? 115 : 34;
        if (sim.enemies.length > 0) {
          const target = sim.enemies.reduce((best, e) => Math.hypot(e.x - g.x, e.y - g.y) < Math.hypot(best.x - g.x, best.y - g.y) ? e : best);
          const d = Math.hypot(target.x - g.x, target.y - g.y);
          if (d > range && g.kind === 'infantry' && target.y < H * 0.72) {
            g.x += ((target.x - g.x) / d) * 62 * dt; g.y += ((target.y - g.y) / d) * 62 * dt;
          } else if (d <= range + 12 && g.atkCd <= 0) {
            g.atkCd = 0.85; g.swingAnim = 0.2;
            if (g.kind === 'archer') {
              sim.projectiles.push({ id: sim.nextId++, x: g.x, y: g.y, vx: ((target.x - g.x) / Math.max(1, d)) * 260, vy: ((target.y - g.y) / Math.max(1, d)) * 260, dmg: g.atk, color: '#fff4d4', life: 1.0 });
            } else {
              target.hp -= g.atk; target.hitFlash = 0.12;
              if (target.kind === 'tiger') sim.tigerDamage += g.atk;
            }
          }
        }
      });

      for (const e of sim.enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.walkPhase += dt * 7;
        e.atkCd -= dt;
        if (e.aoeCd !== undefined) {
          e.aoeCd -= dt;
          if (e.aoeCd <= 0 && sim.heroes.length > 0) {
            e.aoeCd = 4.4;
            const lead = sim.heroes[0];
            sim.vfx.push({ id: sim.nextId++, kind: 'boss_telegraph', x: lead.x, y: lead.y, radius: 42, color: '#e04338', age: 0, maxAge: 0.95, dmg: e.atk * 2, dmgApplied: false });
          }
        }
        let blocker: { x: number; y: number; hp: number } | null = null;
        let bDist = 36;
        for (const h of sim.heroes) { const d = Math.hypot(h.x - e.x, h.y - e.y); if (d < bDist) { bDist = d; blocker = h; } }
        if (!blocker) { for (const g of sim.guards) { const d = Math.hypot(g.x - e.x, g.y - e.y); if (d < bDist) { bDist = d; blocker = g; } } }
        if (blocker) {
          if (e.atkCd <= 0) { e.atkCd = 0.95; blocker.hp = Math.max(0, blocker.hp - e.atk); }
        } else if (e.y <= 22) {
          if (e.atkCd <= 0) { e.atkCd = 1.0; sim.gateHp = Math.max(0, sim.gateHp - e.atk); sim.shake = 4; }
        } else {
          const d = Math.max(1, Math.hypot(W * 0.5 - e.x, 14 - e.y));
          e.x += ((W * 0.5 - e.x) / d) * e.speed * dt;
          e.y += ((14 - e.y) / d) * e.speed * dt;
        }
      }

      for (const p of sim.projectiles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        for (const e of sim.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 8) {
            e.hp -= p.dmg; e.hitFlash = 0.14;
            if (e.kind === 'tiger') sim.tigerDamage += p.dmg;
            sim.floats.push({ id: sim.nextId++, x: e.x, y: e.y - 14, text: '-' + p.dmg, color: '#fff8d6', size: 10, age: 0 });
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
          sim.loots.push({ id: sim.nextId++, x: e.x - 6, y: e.y, kind: 'rice', amount: isBig ? 180 : 30 + sim.waveNum * 6, age: 0 });
          if (isBig || Math.random() < 0.45) sim.loots.push({ id: sim.nextId++, x: e.x + 8, y: e.y + 4, kind: 'eun', amount: isBig ? 45 : 6 + Math.floor(sim.waveNum * 1.5), age: 0 });
          sim.vfx.push({ id: sim.nextId++, kind: 'explosion', x: e.x, y: e.y, radius: isBig ? 42 : 20, color: '#ffd95e', age: 0, maxAge: 0.35 });
        } else aliveEnemies.push(e);
      }
      sim.enemies = aliveEnemies;

      const leader = sim.heroes[0];
      const nextLoots: LiveLoot[] = [];
      for (const l of sim.loots) {
        l.age += dt;
        if (leader) {
          const d = Math.hypot(leader.x - l.x, leader.y - l.y);
          if (d < 85 || l.age > 1.8) {
            l.x += ((leader.x - l.x) / Math.max(1, d)) * 220 * dt;
            l.y += ((leader.y - l.y) / Math.max(1, d)) * 220 * dt;
          }
          if (d < 18 || l.age > 3.2) {
            if (l.kind === 'rice') sim.lootRice += l.amount; else sim.lootEun += l.amount;
            sim.floats.push({ id: sim.nextId++, x: l.x, y: l.y - 10, text: l.kind === 'rice' ? '+' + l.amount + ' 미곡' : '+' + l.amount + ' 은병', color: l.kind === 'rice' ? '#7bf28a' : '#ffd95e', size: 11, age: 0 });
            continue;
          }
        }
        nextLoots.push(l);
      }
      sim.loots = nextLoots;

      for (const v of sim.vfx) {
        v.age += dt;
        if (v.kind === 'boss_telegraph' && !v.dmgApplied && v.age >= v.maxAge * 0.85) {
          v.dmgApplied = true; sim.shake = 5;
          sim.heroes.forEach((h) => {
            if (Math.hypot(h.x - v.x, h.y - v.y) <= v.radius) {
              h.hp = Math.max(1, h.hp - (v.dmg || 45));
              sim.floats.push({ id: sim.nextId++, x: h.x, y: h.y - 18, text: '-' + (v.dmg || 45), color: '#ff6b5e', size: 12, age: 0 });
            }
          });
        }
      }
      sim.vfx = sim.vfx.filter((v) => v.age < v.maxAge);

      for (const f of sim.floats) { f.y -= 28 * dt; f.age += dt; }
      sim.floats = sim.floats.filter((f) => f.age < 0.78);

      if (sim.gateHp <= 0) {
        setBannerText('성문 긴급 수복! 다시 전열을 가다듬습니다');
        initWave('standard', sim.waveNum, W, H);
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
        if (sim.waveClearTimer >= 1.8) initWave('standard', stateRef.current.defenseWave, W, H);
      }

      // RENDER SUNLIT KINGDOM RUSH SOUTHERN APPROACH ROAD & COMBAT
      ctx.save();
      if (sim.shake > 0) ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
      ctx.clearRect(0, 0, W, H);

      const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
      grassGrad.addColorStop(0, '#6aa844');
      grassGrad.addColorStop(0.5, '#78b84c');
      grassGrad.addColorStop(1, '#589436');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(175, 228, 102, 0.28)';
      ctx.beginPath();
      ctx.ellipse(W * 0.16, H * 0.42, 54, 28, -0.2, 0, Math.PI * 2);
      ctx.ellipse(W * 0.84, H * 0.65, 58, 30, 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#9e7442';
      ctx.beginPath();
      ctx.moveTo(W * 0.34, 0); ctx.lineTo(W * 0.66, 0);
      ctx.quadraticCurveTo(W * 0.74, H * 0.5, W * 0.78, H);
      ctx.lineTo(W * 0.22, H); ctx.quadraticCurveTo(W * 0.26, H * 0.5, W * 0.34, 0);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#d9b57c';
      ctx.beginPath();
      ctx.moveTo(W * 0.37, 0); ctx.lineTo(W * 0.63, 0);
      ctx.quadraticCurveTo(W * 0.70, H * 0.5, W * 0.73, H);
      ctx.lineTo(W * 0.27, H); ctx.quadraticCurveTo(W * 0.30, H * 0.5, W * 0.37, 0);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = 'rgba(130, 92, 48, 0.28)';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.ellipse(W * (0.43 + (i % 3) * 0.07), (i + 0.5) * (H / 8), 10, 4.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const v of sim.vfx) {
        const p = v.age / v.maxAge;
        ctx.save();
        if (v.kind === 'boss_telegraph') {
          ctx.fillStyle = 'rgba(224, 67, 56, ' + (0.18 + p * 0.25) + ')';
          ctx.strokeStyle = '#ff4b3e'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#ffd95e';
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * p, 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'ring' || v.kind === 'heal') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 4 * (1 - p); ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.3 + p * 0.7), 0, Math.PI * 2); ctx.stroke();
        } else if (v.kind === 'explosion') {
          ctx.fillStyle = v.color; ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius * (0.4 + p * 0.7), 0, Math.PI * 2); ctx.fill();
        } else if (v.kind === 'slash') {
          ctx.strokeStyle = v.color; ctx.lineWidth = 3.5; ctx.globalAlpha = 1 - p;
          ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, -0.7, 1.3); ctx.stroke();
        }
        ctx.restore();
      }

      for (const l of sim.loots) {
        const bob = Math.sin(l.age * 8) * 2.5;
        ctx.save();
        ctx.fillStyle = l.kind === 'eun' ? '#ffd95e' : '#65db72';
        ctx.strokeStyle = '#3b2008'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(l.x, l.y + bob, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      for (const g of sim.guards) {
        ctx.save();
        ctx.fillStyle = 'rgba(30, 18, 6, 0.35)';
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 11, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[g.kind === 'archer' ? 'unit_archer' : 'unit_infantry'];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, g.x - 14, g.y - 14 - (g.swingAnim > 0 ? 3 : 0), 28, 28);
        } else {
          ctx.fillStyle = g.kind === 'archer' ? '#3da597' : '#38b849';
          ctx.strokeStyle = '#2d1b0e'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(g.x, g.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      for (const e of sim.enemies) {
        const bounce = Math.abs(Math.sin(e.walkPhase)) * 3.5;
        ctx.save();
        ctx.fillStyle = 'rgba(28, 14, 4, 0.42)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.radius * 0.72, e.radius * 0.85, e.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        const img = imgsRef.current[e.assetKey];
        const drawSz = e.radius * 2.4;
        if (img && img.complete && img.naturalWidth > 0) {
          if (e.hitFlash > 0) ctx.filter = 'brightness(2.1)';
          ctx.drawImage(img, e.x - drawSz / 2, e.y - drawSz / 2 - bounce, drawSz, drawSz);
          ctx.filter = 'none';
        } else {
          ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#d63529';
          ctx.strokeStyle = '#2b1506'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(e.x, e.y - bounce, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        const bw = e.radius * 1.9, bx = e.x - bw / 2, by = e.y - e.radius - 9;
        ctx.fillStyle = '#2b1506'; ctx.fillRect(bx - 1, by - 1, bw + 2, 6.5);
        ctx.fillStyle = '#e04338'; ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4.5);
        ctx.restore();
      }

      for (const h of sim.heroes) {
        const r = h.isLeader ? 19 : 15;
        const jump = h.swingAnim > 0 ? Math.sin(h.swingAnim * 14) * 4 : 0;
        ctx.save();
        if (h.isLeader) {
          ctx.strokeStyle = 'rgba(255, 217, 94, 0.9)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(h.x, h.y + r * 0.72, r + 5, 7, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(28, 14, 4, 0.45)';
        ctx.beginPath(); ctx.ellipse(h.x, h.y + r * 0.72, r * 0.9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(h.x, h.y - jump, r, 0, Math.PI * 2); ctx.clip();
        const img = imgsRef.current[h.assetKey];
        if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, h.x - r, h.y - r - jump, r * 2, r * 2);
        else { ctx.fillStyle = '#f5b82e'; ctx.fillRect(h.x - r, h.y - r - jump, r * 2, r * 2); }
        ctx.restore();
        ctx.strokeStyle = h.isLeader ? '#ffe26a' : h.rarity === 'SSR' ? '#f5b82e' : h.rarity === 'SR' ? '#c084fc' : '#60a5fa';
        ctx.lineWidth = h.isLeader ? 3.2 : 2.4;
        ctx.beginPath(); ctx.arc(h.x, h.y - jump, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#2b1506'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(h.x, h.y - jump, r + 1.6, 0, Math.PI * 2); ctx.stroke();
        const bw = r * 2, bx = h.x - bw / 2, by = h.y - r - 8 - jump;
        ctx.fillStyle = '#2b1506'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5.5);
        ctx.fillStyle = '#4cd15e'; ctx.fillRect(bx, by, bw * Math.max(0, h.hp / h.maxHp), 3.5);
        ctx.restore();
      }

      for (const p of sim.projectiles) {
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.strokeStyle = '#2b1506'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(7, 0); ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(7, 0); ctx.stroke();
        ctx.restore();
      }

      for (const f of sim.floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - f.age / 0.78);
        ctx.font = '900 ' + f.size + 'px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center'; ctx.lineWidth = 3.2; ctx.strokeStyle = '#2b1506';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      if (joy.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 120, 0.75)'; ctx.fillStyle = 'rgba(62, 36, 18, 0.35)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(joy.originX, joy.originY, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 217, 94, 0.9)'; ctx.strokeStyle = '#3e2412'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(joy.originX + joy.dx * 22, joy.originY + joy.dy * 22, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      hudTimer += rawDt;
      if (hudTimer >= 0.13) {
        hudTimer = 0;
        const boss = sim.enemies.find((e) => e.kind === 'boss' || e.kind === 'tiger');
        setHudSnap({
          wave: sim.waveNum, remaining: sim.enemies.length + sim.spawnQueue.length,
          gateHp: Math.round(sim.gateHp), gateMaxHp: Math.round(sim.gateMaxHp),
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
          bossMaxHp: boss ? boss.maxHp : 0, bossName: boss ? boss.name : '',
          kills: sim.kills, lootRice: sim.lootRice, lootEun: sim.lootEun,
          heroRages: sim.heroes.map((h) => ({
            id: h.id, name: h.name, assetKey: h.assetKey, rarity: h.rarity,
            skillName: h.skillName, rage: Math.round(h.rage), hpPct: Math.round((h.hp / Math.max(1, h.maxHp)) * 100),
          })),
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const onBattlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyRef.current = { active: true, pointerId: e.pointerId, originX: e.clientX - rect.left, originY: e.clientY - rect.top, dx: 0, dy: 0 };
  };
  const onBattlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!joyRef.current.active || joyRef.current.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const vx = e.clientX - rect.left - joyRef.current.originX;
    const vy = e.clientY - rect.top - joyRef.current.originY;
    const dist = Math.hypot(vx, vy);
    joyRef.current.dx = dist > 4 ? (vx / dist) * Math.min(1, dist / 32) : 0;
    joyRef.current.dy = dist > 4 ? (vy / dist) * Math.min(1, dist / 32) : 0;
  };
  const onBattlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (joyRef.current.pointerId !== e.pointerId) return;
    joyRef.current.active = false; joyRef.current.pointerId = null; joyRef.current.dx = 0; joyRef.current.dy = 0;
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

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-[#5d963b]">
      {/* UPPER 54%: LIVE SUNLIT GORYEO TOWN */}
      <div className="relative w-full h-[54%] shrink-0 overflow-hidden">
        <AssetImg assetKey="bg_town_map" alt="개경 성채 영지" className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#5c3a21]/85 to-transparent pointer-events-none" />

        {VILLAGER_ROUTES.map((v) => {
          const pos = sampleRoute(v.points, clock * v.speed + v.phase);
          const bob = Math.abs(Math.sin(clock * 8 + v.id * 1.4)) * 2;
          return (
            <div key={v.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pos.x + '%', top: pos.y + '%', zIndex: Math.round(pos.y) }}>
              <div className="flex flex-col items-center" style={{ transform: 'translateY(' + -bob + 'px) scaleX(' + (pos.facingLeft ? -1 : 1) + ')' }}>
                <div className="w-2 h-2 rounded-full bg-[#f5d3ad] border border-[#2d1b0e]" />
                <div className="w-2.5 h-2.5 -mt-0.5 rounded-t-sm rounded-b-xs border border-[#2d1b0e]" style={{ backgroundColor: v.robeColor, borderBottomColor: v.trimColor, borderBottomWidth: 2 }} />
              </div>
            </div>
          );
        })}

        {BUILDING_LIST.map((b) => {
          const bs = state.buildings[b.id];
          const pos = TOWN_POSITIONS[b.id];
          const isUpgrading = bs.upgradeEndAt !== null;
          const remainSec = isUpgrading ? Math.max(0, Math.ceil((bs.upgradeEndAt! - now) / 1000)) : 0;
          const pct = isUpgrading ? Math.min(100, Math.max(6, Math.round(((bs.upgradeTotalSec - remainSec) / Math.max(1, bs.upgradeTotalSec)) * 100))) : 0;
          const canCollect = b.produces && bs.pendingCollect >= 15;
          const isWatchtower = b.id === 'watchtower';
          const sizePx = Math.round(50 * pos.scale);
          return (
            <div key={b.id} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={{ left: pos.x + '%', top: pos.y + '%', zIndex: isWatchtower ? 35 : Math.round(pos.y) + 5 }}>
              {canCollect && b.produces && (
                <button
                  onClick={(e) => { e.stopPropagation(); triggerHarvest(b.id, pos, Math.floor(bs.pendingCollect), b.produces!); }}
                  className="mb-0.5 px-1.5 py-0.5 rounded-full ks-btn-gold text-[9px] font-black flex items-center gap-0.5 animate-float cursor-pointer z-20"
                >
                  <AssetImg assetKey={resIconMap[b.produces]} alt={b.produces} className="w-3 h-3 object-contain" />
                  <span>+{formatNum(Math.floor(bs.pendingCollect))}</span>
                </button>
              )}
              <button onClick={() => { sound.tap(); onSelectBuilding(b.id); }} className="relative flex flex-col items-center active:scale-95 transition-transform cursor-pointer">
                <div className="relative flex items-center justify-center" style={{ width: sizePx, height: sizePx }}>
                  <AssetImg assetKey={b.assetKey} alt={b.name} className={'w-full h-full object-contain drop-shadow-[0_4px_4px_rgba(28,14,4,0.65)] ' + (isUpgrading ? 'brightness-90' : '')} />
                  {isUpgrading && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ffd95e] border border-[#4d2d15] flex items-center justify-center animate-bounce">
                      <Hammer className="w-2.5 h-2.5 text-[#361c04]" />
                    </div>
                  )}
                </div>
                <div className="-mt-1 px-1.5 py-0.2 rounded-md bg-[#3e2412]/92 border border-[#c99652] flex items-center gap-1 shadow-sm">
                  <span className="text-[8.5px] font-black text-[#fff5dc] whitespace-nowrap leading-tight">{b.name}</span>
                  <span className="text-[8px] font-black text-[#ffd95e] leading-tight">{bs.level}</span>
                </div>
                {isUpgrading && (
                  <div className="mt-0.5 w-14 h-2 rounded-full bg-[#2e1809] border border-[#9e6e3e] overflow-hidden">
                    <div className="h-full bg-[#4cd15e]" style={{ width: pct + '%' }} />
                  </div>
                )}
              </button>
            </div>
          );
        })}

        {harvestEffects.map((ef) => (
          <div key={ef.id} className="pointer-events-none absolute z-40 animate-harvest-float" style={{ left: ef.x + '%', top: ef.y - 6 + '%' }}>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black shadow-lg">
              <AssetImg assetKey={resIconMap[ef.resource]} alt={ef.resource} className="w-3.5 h-3.5" />
              <span>+{formatNum(ef.amount)}</span>
            </div>
          </div>
        ))}

        {/* Top-Left Compact Event / Calendar / Edict Buttons */}
        <div className="absolute top-1.5 left-1.5 z-30 flex items-center gap-1">
          <button onClick={() => { sound.tap(); onOpenEvents('tiger'); }} className="px-2 py-1 rounded-xl ks-btn-red text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
            <Flame className="w-3 h-3 text-[#ffe078]" /><span>이벤트</span>
          </button>
          <button onClick={() => { sound.tap(); onOpenEvents('calendar'); }} className="px-2 py-1 rounded-xl ks-btn-gold text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
            <CalendarDays className="w-3 h-3 text-[#361c04]" /><span>일정</span>
          </button>
          <button onClick={() => { sound.tap(); onOpenEdicts(); }} className="px-2 py-1 rounded-xl ks-btn-celadon text-[9.5px] font-black flex items-center gap-1 cursor-pointer">
            <ScrollText className="w-3 h-3 text-white" /><span>교서</span>
          </button>
        </div>

        {/* Top-Right Compact Chapter Quest & Build Speedup */}
        <div className="absolute top-1.5 right-1.5 z-30 flex flex-col items-end gap-1 max-w-[164px]">
          {currentQuest && (
            <button
              onClick={() => { sound.tap(); if (questReady) onClaimQuest(currentQuest.id); else if (currentQuest.focusBuilding) onSelectBuilding(currentQuest.focusBuilding); else if (currentQuest.focusTab) onSwitchTab(currentQuest.focusTab); }}
              className={'px-2 py-1 rounded-xl border-2 text-left shadow-md cursor-pointer active:scale-95 ' + (questReady ? 'ks-btn-green' : 'bg-[#fbf3df]/95 border-[#5c3a21] text-[#2d1b0e]')}
            >
              <div className="flex items-center gap-1">
                {questReady ? <CheckCircle2 className="w-3 h-3 text-white shrink-0" /> : <Gift className="w-3 h-3 text-[#b8251a] shrink-0" />}
                <span className="text-[9.5px] font-black truncate max-w-[130px]">{questReady ? '보상 수령: ' : ''}{currentQuest.title}</span>
              </div>
            </button>
          )}
          {activeUpgrades.slice(0, 1).map((b) => {
            const bs = state.buildings[b.id];
            const rem = Math.max(0, Math.ceil((bs.upgradeEndAt! - now) / 1000));
            return (
              <button key={b.id} onClick={() => { sound.tap(); onSpeedupBuilding(b.id, 'item1m'); }} className="px-2 py-1 rounded-xl ks-btn-gold text-[9px] font-black flex items-center gap-1 cursor-pointer">
                <Zap className="w-3 h-3" /><span>{b.name} {formatSec(rem)} 가속</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MIDDLE: GORYEO CASTLE WALL & WAVE HUD BAR */}
      <div className="relative z-30 w-full shrink-0 bg-gradient-to-b from-[#6e5e4e] via-[#56493c] to-[#3f342a] border-y-2 border-[#2b1a0d] px-2 py-1 shadow-[0_3px_8px_rgba(0,0,0,0.45)]">
        <div className="pointer-events-none absolute -top-2 inset-x-0 h-2 opacity-90" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #7c6c5a 0 14px, transparent 14px 22px)' }} />
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="px-2 py-0.5 rounded-lg ks-ribbon text-[10px] font-black whitespace-nowrap flex items-center gap-1">
              <Swords className="w-3 h-3 text-[#ffe078]" />
              <span>{combatMode === 'tiger' ? '호랑이 토벌' : combatMode === 'waegu' ? '왜구 격퇴' : '제 ' + hudSnap.wave + ' 파도'}</span>
              <span className="text-[#ffe27a]">· 적 {hudSnap.remaining}</span>
            </div>
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#2b180b]/85 border border-[#8f6439]">
              <Shield className="w-3 h-3 text-[#54c4b4]" />
              <div className="w-10 h-2 rounded-full bg-[#1f1006] overflow-hidden">
                <div className="h-full bg-[#4cd15e] transition-all" style={{ width: gatePct + '%' }} />
              </div>
              <span className="text-[9px] font-black text-[#fff5dc]">{gatePct}%</span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => { sound.tap(); setAutoSkill((v) => !v); }} className={'px-1.5 py-0.5 rounded-md text-[9.5px] font-black cursor-pointer ' + (autoSkill ? 'ks-btn-green' : 'ks-btn-wood')}>자동</button>
            <button onClick={() => { sound.tap(); setSpeed2x((v) => !v); }} className={'px-1.5 py-0.5 rounded-md text-[9.5px] font-black cursor-pointer ' + (speed2x ? 'ks-btn-gold' : 'ks-btn-wood')}>{speed2x ? '2x' : '1x'}</button>
            <button onClick={() => { sound.tap(); onChangeCombatMode(combatMode === 'standard' ? 'boss' : 'standard'); }} className="px-2 py-0.5 rounded-md ks-btn-red text-[9.5px] font-black flex items-center gap-0.5 cursor-pointer">
              <Skull className="w-3 h-3" /><span>{combatMode === 'standard' ? '보스' : '일반'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* LOWER 46%: LIVE REAL-TIME TOWN-GATE BATTLEFIELD + HERO SKILL BAR */}
      <div ref={battleBoxRef} className="relative flex-1 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={onBattlePointerDown}
          onPointerMove={onBattlePointerMove}
          onPointerUp={onBattlePointerUp}
          onPointerCancel={onBattlePointerUp}
          className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
        />

        {hudSnap.bossMaxHp > 0 && (
          <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 w-[78%] z-20 px-2.5 py-1 rounded-xl ks-wood-bar border-[#ffd95e]">
            <div className="flex items-center justify-between text-[10px] font-black text-[#ffe478] game-outline-sm mb-0.5">
              <span className="flex items-center gap-1"><Skull className="w-3 h-3 text-[#ff6b5e]" />{hudSnap.bossName}</span>
              <span>{formatNum(hudSnap.bossHp)} / {formatNum(hudSnap.bossMaxHp)}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#e04338] via-[#ff7b29] to-[#ffd95e]" style={{ width: Math.round((hudSnap.bossHp / hudSnap.bossMaxHp) * 100) + '%' }} />
            </div>
          </div>
        )}

        {bannerText && (
          <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full ks-ribbon text-[11px] font-black whitespace-nowrap shadow-xl animate-hero-pop">
            <span className="game-outline-sm">{bannerText}</span>
          </div>
        )}

        <div className="pointer-events-none absolute top-1.5 right-2 z-10 px-2 py-0.5 rounded-full bg-[#2e1809]/65 border border-[#c99652]/60 text-[9px] font-bold text-[#fff4d4]">
          드래그로 성주 직접 조작
        </div>

        {/* Compact Kingshot Hero Skill Bar */}
        <div className="absolute bottom-1.5 inset-x-1.5 z-20 flex items-center justify-center gap-1.5">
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
                  {ready && (
                    <span className="absolute inset-0 bg-[#ffd95e]/25 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-white drop-shadow" />
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-start min-w-0">
                  <span className={'text-[9.5px] font-black leading-none truncate max-w-[52px] ' + (ready ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm')}>
                    {h.name}
                  </span>
                  <div className="mt-1 w-11 h-1.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
                    <div className={'h-full transition-all ' + (ready ? 'bg-[#4cd15e]' : 'bg-[#ffd95e]')} style={{ width: h.rage + '%' }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};