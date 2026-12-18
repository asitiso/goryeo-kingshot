import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  FastForward,
  Flame,
  Gift,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { getCanvasImage, getHeroBattleSpriteKey, preloadBattleAssets } from '../assets';
import {
  ARENA_SHOP_ITEMS,
  CONQUEST_STAGES,
  HEROES,
  HERO_LIST,
  MYSTIC_TRIAL_RATIOS,
  MYSTIC_TRIAL_STAGES,
  createInitialMysticTrialState,
  formatNum,
  generateArenaOpponents,
  getActivePetSkill,
  getHeroStats,
  getPetCombatBonuses,
} from '../data/gameData';
import type { ArenaOpponent, GameState, MysticRatioId, MysticTrialStageId, TroopClass } from '../types';
import { sound } from '../engine/sound';
import { AssetImg } from './AssetImg';

interface ConquestViewProps {
  state: GameState;
  onToggleSquad: (heroId: string) => void;
  onSetSquadSlot?: (slotIndex: number, heroId: string) => void;
  onStageWin: (stageNum: number, rewardRice: number, rewardXp: number, rewardEun: number) => void;
  onArenaWin: (newRank: number, rewardEun: number, points: number) => void;
  onClaimIdle: (rice: number, wood: number, xpBooks: number, eunbyeong: number) => void;
  onRefreshArenaOpponents: () => void;
  onChallengeArenaOpponent: (
    opponentId: string,
    forcedWon?: boolean
  ) => { won: boolean; opponentName: string; coins: number; points: number; newRank: number } | null;
  onBuyArenaShopItem: (itemId: string) => void;
  onSetMysticRatio?: (ratioId: MysticRatioId) => void;
  onChallengeMysticTrial?: (stageId: MysticTrialStageId, ratioId: MysticRatioId) => void;
  onNavigateToHeroes?: () => void;
}

/**
 * Exact Kingshot 5-Slot Conquest Formation:
 *   0: FL (전열 좌) — 2인 압박 (faces Enemy FL + BL)
 *   1: FR (전열 우) — 3인 집중 압박 (faces Enemy FL/FR/BM/BR — tank anchor!)
 *   2: BL (후열 좌)
 *   3: BM (후열 중)
 *   4: BR (후열 우) — backline sniper priority #1 (BR -> BM -> BL)
 */
const SLOT_META = [
  { idx: 0, code: 'FL', shortLabel: '전좌', label: '전열 좌', badge: '2인 압박', badgeStyle: 'bg-[#f5d89a] text-[#6e3d05] border-[#c88d2c]', laneHint: '적 전열 좌 집중' },
  { idx: 1, code: 'FR', shortLabel: '전우', label: '전열 우', badge: '3인 집중 압박', badgeStyle: 'bg-[#f7c4bc] text-[#8f1d14] border-[#c94a3c]', laneHint: '탱커 핵심 · 적 전열 우 집중' },
  { idx: 2, code: 'BL', shortLabel: '후좌', label: '후열 좌', badge: '전열 좌 지원', badgeStyle: 'bg-[#e6d5b3] text-[#5c3b1a] border-[#bfa06a]', laneHint: '전열 좌와 협공' },
  { idx: 3, code: 'BM', shortLabel: '후중', label: '후열 중', badge: '전열 우 지원', badgeStyle: 'bg-[#e6d5b3] text-[#5c3b1a] border-[#bfa06a]', laneHint: '전열 우와 협공' },
  { idx: 4, code: 'BR', shortLabel: '후우', label: '후열 우', badge: '저격 1순위', badgeStyle: 'bg-[#e8d2f5] text-[#5d2687] border-[#9d67c7]', laneHint: '후열 우→중→좌 타격' },
] as const;

// Canvas positions for 360x212 battlefield (left = Allies, right = Enemies)
const ALLY_POS = [
  { x: 118, y: 110 }, // 0: FL (전열 좌 - upper front)
  { x: 124, y: 158 }, // 1: FR (전열 우 - lower front, 3-man pressure anchor)
  { x: 46, y: 94 },   // 2: BL (후열 좌)
  { x: 52, y: 134 },  // 3: BM (후열 중)
  { x: 48, y: 174 },  // 4: BR (후열 우)
];

const ENEMY_POS = [
  { x: 242, y: 110 }, // 0: Enemy FL
  { x: 236, y: 158 }, // 1: Enemy FR
  { x: 314, y: 94 },  // 2: Enemy BL
  { x: 308, y: 134 }, // 3: Enemy BM
  { x: 312, y: 174 }, // 4: Enemy BR
];

const ENEMY_SPRITES = [
  'enemy_khitan_infantry',
  'enemy_khitan_boss',
  'enemy_khitan_archer',
  'enemy_wokou_raider',
  'enemy_red_turban',
];

interface BattleUnit {
  slot: number;
  side: 'ally' | 'enemy';
  heroId: string;
  name: string;
  troopClass: TroopClass;
  spriteKey: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  def: number;
  rage: number; // 0..100
  stunTimer: number;
  hitFlash: number;
  atkCd: number;
  escortsAlive: number; // 0..3 miniature escort soldiers
  totalDmg: number;
  skillEffect: string;
  skillName: string;
  skillMult: number;
}

interface ArcProj {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  dur: number;
  color: string;
  isSkill?: boolean;
}

interface HitSpark {
  x: number;
  y: number;
  r: number;
  t: number;
  dur: number;
  color: string;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  dur: number;
  big?: boolean;
}

interface SkillVfx {
  kind: 'arrow_rain' | 'stun_wave' | 'shield_dome' | 'heal_pillar' | 'sniper_streak';
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  t: number;
  dur: number;
  color: string;
}

interface UltCutIn {
  id: number;
  heroId: string;
  heroName: string;
  skillName: string;
  side: 'ally' | 'enemy';
  assetKey: string;
}

let ultCutInSeq = 1;

interface BattleSim5v5 {
  allies: BattleUnit[];
  enemies: BattleUnit[];
  projectiles: ArcProj[];
  sparks: HitSpark[];
  floats: FloatText[];
  vfxEffects: SkillVfx[];
  lastUlt: UltCutIn | null;
  elapsed: number;
  laneEvents: string[];
  finished: 'fighting' | 'victory' | 'defeat';
}

interface BattleRequest {
  mode: 'stage' | 'arena';
  stageNum?: number;
  arenaOpponent?: ArenaOpponent;
  title: string;
  enemyName: string;
  enemyPower: number;
  enemyHeroes?: string[];
  onWin?: () => void;
}

/**
 * Exact Kingshot 5v5 Lane Targeting AI:
 * - FL(0) & BL(2) focus Enemy FL(0) first -> then FR(1) -> then BR(4) -> BM(3) -> BL(2)
 * - FR(1), BM(3) & BR(4) focus Enemy FR(1) first -> then FL(0) -> then BR(4) -> BM(3) -> BL(2)
 * - Backline-sniper Conquest Skills target BR(4) -> BM(3) -> BL(2) -> FR(1) -> FL(0)
 */
function pickLaneTarget(attacker: BattleUnit, foes: BattleUnit[], isBacklineSniper = false): BattleUnit | null {
  const alive = foes.filter((u) => u.hp > 0);
  if (alive.length === 0) return null;

  let priority: number[];
  if (isBacklineSniper) {
    priority = [4, 3, 2, 1, 0]; // BR -> BM -> BL exact Kingshot sniper order!
  } else if (attacker.slot === 0 || attacker.slot === 2) {
    priority = [0, 1, 4, 3, 2]; // FL + BL pressure Enemy FL
  } else {
    priority = [1, 0, 4, 3, 2]; // FR + BM + BR 3-man pressure on Enemy FR
  }

  for (const sIdx of priority) {
    const found = alive.find((u) => u.slot === sIdx);
    if (found) return found;
  }
  return alive[0];
}

function createUnitFromHero(
  heroId: string,
  slot: number,
  side: 'ally' | 'enemy',
  state: GameState,
  enemyScale = 1.0,
  fallbackSprite?: string
): BattleUnit {
  const def = HEROES[heroId] || HEROES.gang_gamchan;
  const pos = side === 'ally' ? ALLY_POS[slot] : ENEMY_POS[slot];
  if (side === 'ally') {
    const st = getHeroStats(heroId, state);
    return {
      slot,
      side,
      heroId,
      name: def.name,
      troopClass: def.troopClass,
      spriteKey: getHeroBattleSpriteKey(heroId),
      x: pos.x,
      y: pos.y,
      hp: st.hp * 2.2,
      maxHp: st.hp * 2.2,
      shield: 0,
      atk: st.atk * 1.15,
      def: st.def,
      rage: 15 + slot * 6,
      stunTimer: 0,
      hitFlash: 0,
      atkCd: 0.45 + slot * 0.14,
      escortsAlive: 3,
      totalDmg: 0,
      skillEffect: def.conquestSkill.effect,
      skillName: def.conquestSkill.name,
      skillMult: def.conquestSkill.multiplier,
    };
  }

  const baseHp = Math.round(def.baseHp * 2.0 * enemyScale);
  const baseAtk = Math.round(def.baseAtk * 1.05 * enemyScale);
  const baseDef = Math.round(def.baseDef * enemyScale);
  return {
    slot,
    side,
    heroId,
    name: def.name,
    troopClass: def.troopClass,
    spriteKey: fallbackSprite || getHeroBattleSpriteKey(heroId),
    x: pos.x,
    y: pos.y,
    hp: baseHp,
    maxHp: baseHp,
    shield: 0,
    atk: baseAtk,
    def: baseDef,
    rage: 10 + slot * 5,
    stunTimer: 0,
    hitFlash: 0,
    atkCd: 0.55 + slot * 0.15,
    escortsAlive: 3,
    totalDmg: 0,
    skillEffect: def.conquestSkill.effect,
    skillName: def.conquestSkill.name,
    skillMult: def.conquestSkill.multiplier,
  };
}

function createInitialSim(
  state: GameState,
  enemyPower: number,
  enemyHeroIds?: string[],
  isArena = false
): BattleSim5v5 {
  const squad = (state.squad.length > 0 ? state.squad : ['gang_gamchan', 'cheok_jungyeong', 'seo_hee']).slice(0, 5);
  const allies = squad.map((hid, idx) => createUnitFromHero(hid, idx, 'ally', state, 1.0));

  const allyPowerSum = Math.max(1000, squad.reduce((acc, id) => acc + getHeroStats(id, state).power, 0));
  const ratio = Math.max(0.55, Math.min(1.45, enemyPower / allyPowerSum));
  const defaultEnemyPool = ['cheok_jungyeong', 'bae_jungson', 'gang_gamchan', 'yang_gyu', 'choe_museon'];
  const eIds = (enemyHeroIds && enemyHeroIds.length > 0 ? enemyHeroIds : defaultEnemyPool).slice(0, 5);
  while (eIds.length < 5) eIds.push(defaultEnemyPool[eIds.length % defaultEnemyPool.length]);

  const enemies = eIds.map((hid, idx) =>
    createUnitFromHero(
      hid,
      idx,
      'enemy',
      state,
      ratio * 0.88,
      isArena ? getHeroBattleSpriteKey(hid) : ENEMY_SPRITES[idx % ENEMY_SPRITES.length]
    )
  );

  return {
    allies,
    enemies,
    projectiles: [],
    sparks: [],
    floats: [],
    vfxEffects: [],
    lastUlt: null,
    elapsed: 0,
    laneEvents: [],
    finished: 'fighting',
  };
}

function applyDamage(target: BattleUnit, rawDmg: number): number {
  const mitigated = Math.max(18, Math.round(rawDmg * (100 / (100 + target.def * 0.35))));
  let remaining = mitigated;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
  }
  target.hp = Math.max(0, target.hp - remaining);
  target.hitFlash = 0.22;
  target.rage = Math.min(100, target.rage + 8);
  const hpRatio = target.hp / Math.max(1, target.maxHp);
  target.escortsAlive = target.hp <= 0 ? 0 : hpRatio > 0.66 ? 3 : hpRatio > 0.33 ? 2 : 1;
  return mitigated;
}

function triggerUnitConquestSkill(unit: BattleUnit, sim: BattleSim5v5, playAudio: boolean) {
  if (unit.hp <= 0 || unit.rage < 100) return;
  unit.rage = 0;
  sim.lastUlt = {
    id: ++ultCutInSeq,
    heroId: unit.heroId,
    heroName: unit.name,
    skillName: unit.skillName,
    side: unit.side,
    assetKey: HEROES[unit.heroId]?.assetKey || 'hero_gang_gamchan',
  };
  const friends = unit.side === 'ally' ? sim.allies : sim.enemies;
  const foes = unit.side === 'ally' ? sim.enemies : sim.allies;
  const aliveFoes = foes.filter((u) => u.hp > 0);
  if (aliveFoes.length === 0) return;

  if (playAudio) sound.skill();

  const eff = unit.skillEffect;
  const baseSkillDmg = unit.atk * unit.skillMult;

  if (eff === 'heal_buff') {
    const healAmt = Math.round(unit.maxHp * 0.22);
    friends.forEach((f) => {
      if (f.hp > 0) {
        f.hp = Math.min(f.maxHp, f.hp + healAmt);
        f.shield += Math.round(f.maxHp * 0.08);
        sim.sparks.push({ x: f.x, y: f.y - 6, r: 16, t: 0, dur: 0.45, color: '#6ff288' });
        sim.vfxEffects.push({ kind: 'heal_pillar', x: f.x, y: f.y, t: 0, dur: 0.72, color: '#5ef285' });
      }
    });
    sim.floats.push({ x: unit.x, y: unit.y - 34, text: unit.skillName + ' [회복]', color: '#7bf28a', t: 0, dur: 1.15, big: true });
    if (unit.side === 'ally' && sim.laneEvents.length < 8) {
      sim.laneEvents.push(unit.name + ': ' + unit.skillName + ' 발동 (아군 전체 회복)');
    }
    return;
  }

  if (eff === 'shield_wall' || eff === 'slash_burst' || eff === 'fortress_guard') {
    // Tank stun + shield + heavy frontline hit
    unit.shield += Math.round(unit.maxHp * 0.24);
    sim.vfxEffects.push({ kind: 'shield_dome', x: unit.x, y: unit.y, t: 0, dur: 0.85, color: '#4ee89e' });
    const target = pickLaneTarget(unit, foes, false);
    if (target) {
      const dmg = applyDamage(target, baseSkillDmg);
      unit.totalDmg += dmg;
      target.stunTimer = Math.max(target.stunTimer, 1.4);
      sim.sparks.push({ x: target.x, y: target.y - 8, r: 22, t: 0, dur: 0.42, color: '#ffd95e' });
      sim.vfxEffects.push({ kind: 'stun_wave', x: target.x, y: target.y, t: 0, dur: 0.65, color: '#5ee8ff' });
      sim.floats.push({ x: target.x, y: target.y - 28, text: '기절! -' + dmg, color: '#ffe478', t: 0, dur: 1.0, big: true });
    }
    sim.floats.push({ x: unit.x, y: unit.y - 34, text: unit.skillName + ' [보호막]', color: '#7ad8ff', t: 0, dur: 1.15, big: true });
    if (unit.side === 'ally' && sim.laneEvents.length < 8) {
      sim.laneEvents.push(unit.name + ': ' + unit.skillName + ' 발동 (기절 + 철벽 보호막)');
    }
    return;
  }

  if (eff === 'rapid_shot' || eff === 'monk_smite') {
    // Exact Kingshot Backline Sniper: BR -> BM -> BL
    const target = pickLaneTarget(unit, foes, true);
    if (target) {
      const dmg = applyDamage(target, baseSkillDmg * 1.12);
      unit.totalDmg += dmg;
      sim.projectiles.push({ x0: unit.x, y0: unit.y - 12, x1: target.x, y1: target.y - 10, t: 0, dur: 0.26, color: '#ff8a3d', isSkill: true });
      sim.sparks.push({ x: target.x, y: target.y - 10, r: 24, t: 0, dur: 0.45, color: '#ff6b4a' });
      sim.vfxEffects.push({ kind: 'sniper_streak', x: unit.x, y: unit.y - 10, tx: target.x, ty: target.y - 10, t: 0, dur: 0.52, color: '#ff4238' });
      sim.floats.push({ x: target.x, y: target.y - 28, text: '후열 저격! -' + dmg, color: '#ff9f43', t: 0, dur: 1.1, big: true });
      if (unit.side === 'ally' && sim.laneEvents.length < 8) {
        sim.laneEvents.push(unit.name + ': 후열 저격(' + SLOT_META[target.slot].label + ') -' + dmg);
      }
    }
    sim.floats.push({ x: unit.x, y: unit.y - 34, text: unit.skillName + '!', color: '#ffd95e', t: 0, dur: 1.1, big: true });
    return;
  }

  // AOE Conquest Skills (aoe_arrows, cannon_barrage, cavalry_charge)
  aliveFoes.forEach((f) => {
    const dmg = applyDamage(f, baseSkillDmg * 0.64);
    unit.totalDmg += dmg;
    sim.projectiles.push({ x0: unit.x, y0: unit.y - 12, x1: f.x, y1: f.y - 10, t: 0, dur: 0.3, color: '#ffd95e', isSkill: true });
    sim.sparks.push({ x: f.x, y: f.y - 8, r: 18, t: 0, dur: 0.4, color: '#ffae33' });
    sim.vfxEffects.push({ kind: 'arrow_rain', x: f.x, y: f.y, t: 0, dur: 0.62, color: '#ffe066' });
  });
  sim.floats.push({ x: unit.x, y: unit.y - 34, text: unit.skillName + ' [광역]', color: '#ffe478', t: 0, dur: 1.15, big: true });
  if (unit.side === 'ally' && sim.laneEvents.length < 8) {
    sim.laneEvents.push(unit.name + ': ' + unit.skillName + ' 광역 타격 (' + aliveFoes.length + '인)');
  }
}

function stepSim5v5(sim: BattleSim5v5, dt: number, autoSkill: boolean, playAudio: boolean, loopInfinite: boolean) {
  if (sim.finished !== 'fighting' && !loopInfinite) return;
  sim.elapsed += dt;

  const allUnits = [...sim.allies, ...sim.enemies];
  for (const u of allUnits) {
    if (u.hp <= 0) continue;
    if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
    if (u.stunTimer > 0) {
      u.stunTimer = Math.max(0, u.stunTimer - dt);
      continue;
    }

    // Auto-cast Conquest ultimate at 100% Rage
    if (u.rage >= 100 && (u.side === 'enemy' || autoSkill || loopInfinite)) {
      triggerUnitConquestSkill(u, sim, playAudio && u.side === 'ally');
      u.atkCd = 0.65;
      continue;
    }

    u.atkCd -= dt;
    if (u.atkCd <= 0) {
      const foes = u.side === 'ally' ? sim.enemies : sim.allies;
      const target = pickLaneTarget(u, foes, false);
      if (target) {
        // Hero + Escort soldiers combined strike
        const escortMult = 1 + u.escortsAlive * 0.1;
        const dmg = applyDamage(target, u.atk * escortMult);
        u.totalDmg += dmg;
        u.rage = Math.min(100, u.rage + 19);

        const isRanged = u.troopClass === 'archer' || u.troopClass === 'monk';
        if (isRanged) {
          sim.projectiles.push({
            x0: u.x,
            y0: u.y - 12,
            x1: target.x,
            y1: target.y - 10,
            t: 0,
            dur: 0.28,
            color: u.side === 'ally' ? '#ffe066' : '#ff6b57',
          });
        }
        sim.sparks.push({
          x: target.x,
          y: target.y - 10,
          r: 10,
          t: 0,
          dur: 0.24,
          color: u.side === 'ally' ? '#ffd95e' : '#ff7b6b',
        });
        if (sim.floats.length < 18) {
          sim.floats.push({
            x: target.x + (Math.random() - 0.5) * 14,
            y: target.y - 22,
            text: '-' + dmg,
            color: u.side === 'ally' ? '#fff4c2' : '#ff998a',
            t: 0,
            dur: 0.65,
          });
        }
      }
      u.atkCd = 0.85 + Math.random() * 0.25;
    }
  }

  sim.projectiles = sim.projectiles.filter((p) => {
    p.t += dt;
    return p.t < p.dur;
  });
  sim.sparks = sim.sparks.filter((s) => {
    s.t += dt;
    return s.t < s.dur;
  });
  sim.floats = sim.floats.filter((f) => {
    f.t += dt;
    return f.t < f.dur;
  });
  sim.vfxEffects = sim.vfxEffects.filter((v) => {
    v.t += dt;
    return v.t < v.dur;
  });

  const allyAlive = sim.allies.some((u) => u.hp > 0);
  const enemyAlive = sim.enemies.some((u) => u.hp > 0);

  if (loopInfinite) {
    if (!allyAlive || !enemyAlive) {
      // Respawn wave cleanly on background live battlefield
      [...sim.allies, ...sim.enemies].forEach((u) => {
        u.hp = u.maxHp;
        u.shield = 0;
        u.rage = 20;
        u.escortsAlive = 3;
        u.stunTimer = 0;
      });
    }
  } else if (!enemyAlive) {
    sim.finished = 'victory';
  } else if (!allyAlive) {
    sim.finished = 'defeat';
  }
}

/**
 * Draw 3 miniature Escort Soldiers (호위 병사) around each hero in Kingdom Rush 2D cartoon vector style.
 */
function drawEscorts(ctx: CanvasRenderingContext2D, unit: BattleUnit, nowMs: number) {
  if (unit.escortsAlive <= 0) return;
  const dir = unit.side === 'ally' ? 1 : -1;
  const offsets = [
    { dx: -15 * dir, dy: -8 },
    { dx: -17 * dir, dy: 8 },
    { dx: 13 * dir, dy: 10 },
  ];
  const bodyColor = unit.side === 'ally' ? '#2e8b57' : '#a82c24';
  const helmColor =
    unit.troopClass === 'infantry'
      ? '#cfd6df'
      : unit.troopClass === 'cavalry'
      ? '#f5b83d'
      : unit.troopClass === 'archer'
      ? '#74c476'
      : '#b589d6';

  for (let i = 0; i < unit.escortsAlive; i++) {
    const o = offsets[i];
    const bob = Math.sin(nowMs * 0.008 + unit.slot + i) * 1.2;
    const ex = unit.x + o.dx;
    const ey = unit.y + o.dy + bob;

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(ex, ey + 5, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tunic body
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#241409';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(ex - 3.5, ey - 2, 7, 7, 2);
    ctx.fill();
    ctx.stroke();

    // Helmet / Head
    ctx.fillStyle = helmColor;
    ctx.beginPath();
    ctx.arc(ex, ey - 4.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny weapon hint (spear / bow / shield)
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (unit.troopClass === 'archer') {
      ctx.arc(ex + 4 * dir, ey, 3.5, -Math.PI * 0.45, Math.PI * 0.45, dir < 0);
    } else {
      ctx.moveTo(ex + 3 * dir, ey + 2);
      ctx.lineTo(ex + 7 * dir, ey - 6);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawBattle5v5Frame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sim: BattleSim5v5,
  nowMs: number
) {
  ctx.clearRect(0, 0, w, h);

  // Valley backdrop
  const bg = getCanvasImage('bg_conquest_valley');
  if (bg) {
    ctx.drawImage(bg, 0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a8a3d');
    grad.addColorStop(1, '#365824');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle lane divider line (Frontline clash zone)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 226, 138, 0.25)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w / 2, 72);
  ctx.lineTo(w / 2, h - 12);
  ctx.stroke();
  ctx.restore();

  // Sort units by Y for clean 2.5D depth
  const units = [...sim.allies, ...sim.enemies].sort((a, b) => a.y - b.y);

  for (const u of units) {
    if (u.hp <= 0) continue;
    const bob = Math.sin(nowMs * 0.006 + u.slot * 1.4) * 2;
    const ux = u.x;
    const uy = u.y + bob;

    // Escort soldiers behind/around hero
    drawEscorts(ctx, u, nowMs);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(ux, u.y + 12, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shield aura ring if shielded
    if (u.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(122, 216, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ux, uy - 8, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hero sprite
    const img = getCanvasImage(u.spriteKey);
    const sz = u.slot <= 1 ? 42 : 38;
    ctx.save();
    if (u.side === 'enemy') {
      ctx.translate(ux, uy);
      ctx.scale(-1, 1);
      if (img) ctx.drawImage(img, -sz / 2, -sz + 12, sz, sz);
    } else {
      if (img) ctx.drawImage(img, ux - sz / 2, uy - sz + 12, sz, sz);
    }
    if (!img) {
      ctx.fillStyle = u.side === 'ally' ? '#2ea84e' : '#c93a2b';
      ctx.beginPath();
      ctx.arc(u.side === 'enemy' ? 0 : ux, u.side === 'enemy' ? -10 : uy - 10, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hit flash overlay
    if (u.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(ux, uy - 8, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stun indicator
    if (u.stunTimer > 0) {
      ctx.font = '900 9px "Maplestory", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe478';
      ctx.fillText('기절', ux, uy - sz + 6);
    }

    // HP Bar + Golden Rage Bar (0 -> 100%)
    const barW = 30;
    const bx = ux - barW / 2;
    const by = u.y + 14;
    const hpPct = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
    const ragePct = Math.max(0, Math.min(1, u.rage / 100));

    ctx.fillStyle = '#201007';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 7.5);
    ctx.fillStyle = u.side === 'ally' ? '#38cc5e' : '#e0483e';
    ctx.fillRect(bx, by, barW * hpPct, 3.5);
    ctx.fillStyle = ragePct >= 1 ? '#fff282' : '#f2a81d';
    ctx.fillRect(bx, by + 4, barW * ragePct, 2.5);
  }

  // Projectiles
  for (const p of sim.projectiles) {
    const k = Math.min(1, p.t / p.dur);
    const px = p.x0 + (p.x1 - p.x0) * k;
    const py = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * (p.isSkill ? 28 : 16);
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.isSkill ? 8 : 3;
    ctx.beginPath();
    ctx.arc(px, py, p.isSkill ? 4 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // v26 Conquest Spectacle Skill VFX (Arrow Rain, Stun Shockwave, Shield Dome, Heal Pillars, Sniper Streak)
  for (const v of sim.vfxEffects) {
    const k = Math.min(1, v.t / v.dur);
    const alpha = Math.max(0, 1 - k);
    ctx.save();
    if (v.kind === 'arrow_rain') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = v.color;
      ctx.shadowColor = '#ffb72b';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.4;
      for (let i = -2; i <= 2; i++) {
        const ox = v.x + i * 9;
        const oy = v.y - 62 + k * 66 + (i % 2) * 8;
        ctx.beginPath();
        ctx.moveTo(ox - 5, oy - 16);
        ctx.lineTo(ox + 2, oy + 4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ff9d2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y + 4, 18 * (0.4 + k * 0.8), 7 * (0.4 + k * 0.8), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.kind === 'stun_wave') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = v.color;
      ctx.shadowColor = '#3be8ff';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.2 * (1 - k * 0.5);
      ctx.beginPath();
      ctx.arc(v.x, v.y - 4, 10 + k * 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(v.x, v.y - 4, 4 + k * 20, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.kind === 'shield_dome') {
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = 'rgba(78, 232, 158, 0.22)';
      ctx.strokeStyle = v.color;
      ctx.shadowColor = '#4ee89e';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(v.x, v.y - 6, 20 + Math.sin(k * Math.PI) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (v.kind === 'heal_pillar') {
      const grad = ctx.createLinearGradient(v.x, v.y - 54, v.x, v.y + 8);
      grad.addColorStop(0, 'rgba(94, 242, 133, 0)');
      grad.addColorStop(0.5, 'rgba(130, 255, 165, ' + (alpha * 0.55) + ')');
      grad.addColorStop(1, 'rgba(94, 242, 133, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(v.x - 11, v.y - 54, 22, 62);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#9dffb8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y + 4, 14 + k * 8, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.kind === 'sniper_streak' && v.tx !== undefined && v.ty !== undefined) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ff4238';
      ctx.shadowColor = '#ff3b30';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4.2 * (1 - k * 0.5);
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(v.tx, v.ty);
      ctx.stroke();
      ctx.strokeStyle = '#fff0a3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(v.tx, v.ty);
      ctx.stroke();
      ctx.strokeStyle = '#ff4238';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, 8 + k * 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hit Sparks
  for (const s of sim.sparks) {
    const k = Math.min(1, s.t / s.dur);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * (0.4 + k * 0.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating Damage & Conquest Skill Callouts
  for (const f of sim.floats) {
    const k = Math.min(1, f.t / f.dur);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k * k);
    ctx.font = (f.big ? '900 11px' : '800 9.5px') + ' "Maplestory", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#241105';
    ctx.strokeText(f.text, f.x, f.y - k * 18);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - k * 18);
    ctx.restore();
  }
}

function formatIdleTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h + '시간 ' + String(m).padStart(2, '0') + '분 ' + String(s).padStart(2, '0') + '초';
}

export const ConquestView: React.FC<ConquestViewProps> = ({
  state,
  onToggleSquad,
  onSetSquadSlot,
  onStageWin,
  onArenaWin: _onArenaWin,
  onClaimIdle,
  onRefreshArenaOpponents,
  onChallengeArenaOpponent,
  onBuyArenaShopItem,
  onSetMysticRatio,
  onChallengeMysticTrial,
  onNavigateToHeroes,
}) => {
  const [subTab, setSubTab] = useState<'stages' | 'arena' | 'mystic'>('stages');
  const mysticState = state.mysticTrial || createInitialMysticTrialState();
  const [localMysticRatio, setLocalMysticRatio] = useState<MysticRatioId>(mysticState.selectedRatio || 'balanced');
  const petBonuses = getPetCombatBonuses(state);
  const activePetSkill = getActivePetSkill(state);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [formationNotice, setFormationNotice] = useState<string | null>(null);
  const [swappedSlots, setSwappedSlots] = useState<[number, number] | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const flashFormationNotice = (msg: string, pair?: [number, number]) => {
    setFormationNotice(msg);
    if (pair) setSwappedSlots(pair);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setFormationNotice(null);
      setSwappedSlots(null);
    }, 1800);
  };

  const handleSlotTap = (slotIdx: number) => {
    sound.tap();
    if (editingSlot === null) {
      setEditingSlot(slotIdx);
      return;
    }
    if (editingSlot === slotIdx) {
      setEditingSlot(null);
      return;
    }
    // 1-Tap Instant Swap between editingSlot and slotIdx!
    const fromHeroId = state.squad[editingSlot];
    const toHeroId = state.squad[slotIdx];
    if (onSetSquadSlot) {
      if (fromHeroId) {
        onSetSquadSlot(slotIdx, fromHeroId);
      } else if (toHeroId) {
        onSetSquadSlot(editingSlot, toHeroId);
      }
      flashFormationNotice(
        SLOT_META[editingSlot].label + ' ↔ ' + SLOT_META[slotIdx].label + ' 자리 교체 완료!',
        [editingSlot, slotIdx]
      );
    }
    setEditingSlot(null);
  };

  const handleAutoFormation = () => {
    if (!onSetSquadSlot) return;
    sound.victory();
    const unlocked = HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked);
    const ranked = [...unlocked].sort((a, b) => getHeroStats(b.id, state).power - getHeroStats(a.id, state).power);
    const frontlinePool = ranked.filter((h) => h.troopClass === 'infantry' || h.troopClass === 'cavalry');
    const backlinePool = ranked.filter((h) => h.troopClass === 'archer');

    const picked: string[] = [];
    const pickUnique = (pool: typeof ranked) => {
      const found = pool.find((h) => !picked.includes(h.id));
      if (found) {
        picked.push(found.id);
        return found.id;
      }
      const fallback = ranked.find((h) => !picked.includes(h.id));
      if (fallback) {
        picked.push(fallback.id);
        return fallback.id;
      }
      return '';
    };

    // Slot 1 (전열 우 - 3인 집중 압박 탱커 핵심) gets #1 frontline tank, Slot 0 (전열 좌) gets #2 frontline
    const slot1 = pickUnique(frontlinePool);
    const slot0 = pickUnique(frontlinePool);
    // Backline slots 2, 3, 4 prioritize Archers/DPS
    const slot2 = pickUnique(backlinePool);
    const slot3 = pickUnique(backlinePool);
    const slot4 = pickUnique(backlinePool);
    const ordered = [slot0, slot1, slot2, slot3, slot4];
    ordered.forEach((hid, idx) => {
      if (hid) onSetSquadSlot(idx, hid);
    });
    setEditingSlot(null);
    flashFormationNotice('최적 자동 편성 완료 · 전열 탱커 / 후열 궁병 배치!');
  };
  const [activeBattle, setActiveBattle] = useState<BattleRequest | null>(null);
  const [battleSpeed, setBattleSpeed] = useState<1 | 2 | 3>(1);
  const [autoSkill, setAutoSkill] = useState(true);
  const [showDamageMeter, setShowDamageMeter] = useState(true);
  const [ultCutIn, setUltCutIn] = useState<UltCutIn | null>(null);
  const lastShownUltIdRef = useRef<number>(0);
  const [battleSnap, setBattleSnap] = useState<{
    finished: 'fighting' | 'victory' | 'defeat';
    allies: { slot: number; heroId: string; name: string; hpPct: number; rage: number; totalDmg: number }[];
    enemiesAlive: number;
    laneEvents: string[];
  } | null>(null);
  const [arenaOutcome, setArenaOutcome] = useState<{
    won: boolean;
    opponentName: string;
    coins: number;
    points: number;
    newRank: number;
  } | null>(null);
  const [showIdleModal, setShowIdleModal] = useState(false);
  const [idleSec, setIdleSec] = useState(2140);
  const [idleBurstToast, setIdleBurstToast] = useState<string | null>(null);

  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalSimRef = useRef<BattleSim5v5 | null>(null);
  const arenaSettledRef = useRef(false);

  const nextStage = CONQUEST_STAGES[Math.min(state.conquestStage, CONQUEST_STAGES.length - 1)];
  const stageCardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const roadmapNodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [highlightedStageId, setHighlightedStageId] = useState<number | null>(null);
  const scrollToStage = useCallback((stageId: number) => {
    sound.tap();
    roadmapNodeRefs.current[stageId]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    stageCardRefs.current[stageId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedStageId(stageId);
    window.setTimeout(() => {
      setHighlightedStageId((cur) => (cur === stageId ? null : cur));
    }, 1500);
  }, []);
  const squadPower = useMemo(
    () => state.squad.reduce((acc, id) => acc + getHeroStats(id, state).power, 0),
    [state]
  );
  const unlockedHeroes = useMemo(
    () => HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked),
    [state.heroes]
  );

  // Idle timer
  useEffect(() => {
    const iv = window.setInterval(() => setIdleSec((s) => Math.min(28800, s + 1)), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const stageRate = 1 + state.conquestStage * 0.35;
  const idleRice = Math.max(120, Math.round((idleSec / 60) * 32 * stageRate));
  const idleWood = Math.max(90, Math.round((idleSec / 60) * 24 * stageRate));
  const idleXpBooks = Math.max(1, Math.floor((idleSec / 180) * stageRate));
  const idleEun = Math.max(8, Math.round((idleSec / 180) * 5 * stageRate));
  const idleFillPct = Math.min(100, Math.round((idleSec / 28800) * 100));

  useEffect(() => {
    preloadBattleAssets();
  }, []);

  // Background live 5v5 Conquest Valley canvas loop (with Escorts + Rage bars + Lane targeting!)
  useEffect(() => {
    const bgSim = createInitialSim(state, nextStage.power, undefined, false);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepSim5v5(bgSim, dt, true, false, true);
      const c = liveCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) drawBattle5v5Frame(ctx, c.width, c.height, bgSim, now);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.squad, nextStage.power]);

  // Settle finished battle once
  const settleBattleOutcome = useCallback(
    (req: BattleRequest, sim: BattleSim5v5) => {
      if (arenaSettledRef.current) return;
      arenaSettledRef.current = true;
      const won = sim.finished === 'victory';
      if (req.mode === 'arena' && req.arenaOpponent) {
        const res = onChallengeArenaOpponent(req.arenaOpponent.id, won);
        if (res) setArenaOutcome(res);
      } else if (won && req.onWin) {
        sound.victory();
        req.onWin();
      } else {
        sound.drum();
      }
    },
    [onChallengeArenaOpponent]
  );

  // Active 5v5 Stage / Arena Conquest Battle Modal Loop
  useEffect(() => {
    if (!activeBattle) {
      modalSimRef.current = null;
      setUltCutIn(null);
      return;
    }
    arenaSettledRef.current = false;
    setArenaOutcome(null);
    setUltCutIn(null);
    const sim = createInitialSim(
      state,
      activeBattle.enemyPower,
      activeBattle.enemyHeroes,
      activeBattle.mode === 'arena'
    );
    modalSimRef.current = sim;

    let raf = 0;
    let last = performance.now();
    let uiSync = 0;

    const syncSnap = () => {
      if (sim.finished !== 'fighting') {
        setUltCutIn(null);
      } else if (sim.lastUlt && sim.lastUlt.id !== lastShownUltIdRef.current) {
        lastShownUltIdRef.current = sim.lastUlt.id;
        const captured = sim.lastUlt;
        setUltCutIn(captured);
        window.setTimeout(() => {
          setUltCutIn((cur) => (cur && cur.id === captured.id ? null : cur));
        }, 1480);
      }
      setBattleSnap({
        finished: sim.finished,
        allies: sim.allies.map((u) => ({
          slot: u.slot,
          heroId: u.heroId,
          name: u.name,
          hpPct: Math.round((u.hp / Math.max(1, u.maxHp)) * 100),
          rage: Math.round(u.rage),
          totalDmg: Math.round(u.totalDmg),
        })),
        enemiesAlive: sim.enemies.filter((e) => e.hp > 0).length,
        laneEvents: [...sim.laneEvents].slice(-4),
      });
    };
    syncSnap();

    const tick = (now: number) => {
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const dt = rawDt * battleSpeed;
      for (let stepIdx = 0; stepIdx < battleSpeed; stepIdx++) {
        stepSim5v5(sim, rawDt, autoSkill, true, false);
        if (sim.finished !== 'fighting') break;
      }
      const c = modalCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) drawBattle5v5Frame(ctx, c.width, c.height, sim, now);
      }
      uiSync += dt;
      if (uiSync >= 0.14 || sim.finished !== 'fighting') {
        uiSync = 0;
        syncSnap();
      }
      if (sim.finished !== 'fighting') {
        setUltCutIn(null);
        if (c) {
          const ctx = c.getContext('2d');
          if (ctx) drawBattle5v5Frame(ctx, c.width, c.height, sim, now);
        }
        settleBattleOutcome(activeBattle, sim);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeBattle, battleSpeed, autoSkill, settleBattleOutcome]);

  const handleManualSkillCast = (slot: number) => {
    const sim = modalSimRef.current;
    if (!sim || sim.finished !== 'fighting') return;
    const unit = sim.allies.find((u) => u.slot === slot);
    if (unit && unit.hp > 0 && unit.rage >= 100) {
      triggerUnitConquestSkill(unit, sim, true);
    }
  };

  const handleSkipBattle = () => {
    const sim = modalSimRef.current;
    if (!sim || !activeBattle || sim.finished !== 'fighting') return;
    sound.tap();
    for (let i = 0; i < 600 && sim.finished === 'fighting'; i++) {
      stepSim5v5(sim, 0.1, true, false, false);
    }
    if (sim.finished === 'fighting') {
      const allyHp = sim.allies.reduce((s, u) => s + u.hp, 0);
      const enemyHp = sim.enemies.reduce((s, u) => s + u.hp, 0);
      sim.finished = allyHp >= enemyHp ? 'victory' : 'defeat';
    }
    setUltCutIn(null);
    const c = modalCanvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      if (ctx) drawBattle5v5Frame(ctx, c.width, c.height, sim, performance.now());
    }
    setBattleSnap({
      finished: sim.finished,
      allies: sim.allies.map((u) => ({
        slot: u.slot,
        heroId: u.heroId,
        name: u.name,
        hpPct: Math.round((u.hp / Math.max(1, u.maxHp)) * 100),
        rage: Math.round(u.rage),
        totalDmg: Math.round(u.totalDmg),
      })),
      enemiesAlive: sim.enemies.filter((e) => e.hp > 0).length,
      laneEvents: [...sim.laneEvents].slice(-4),
    });
    settleBattleOutcome(activeBattle, sim);
  };

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden relative">
      {/* LIVE 5v5 CONQUEST VALLEY BATTLEFIELD */}
      <div className="relative w-full h-[206px] shrink-0 overflow-hidden border-b-[3px] border-[#4a2b12] bg-[#2a4021] shadow-md">
        <canvas ref={liveCanvasRef} width={360} height={212} className="w-full h-full object-cover block" />

        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-gradient-to-b from-[#6e1c17] to-[#420e0b] border-2 border-[#ffd95e] shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Skull className="w-3.5 h-3.5 text-[#ffd95e]" />
          <span className="text-[10.5px] font-black text-[#fff5dc] game-outline-sm">
            제 {nextStage.id} 관문 · {nextStage.enemyName} (5v5 호위대)
          </span>
        </div>

        {/* Golden Bouncing Idle Loot Chest */}
        <button
          onClick={() => {
            sound.tap();
            setShowIdleModal(true);
          }}
          className="absolute left-2.5 bottom-2 z-20 flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-2xl bg-gradient-to-b from-[#6a3e1a]/95 to-[#3d210b]/95 border-2 border-[#ffd95e] shadow-[0_4px_12px_rgba(0,0,0,0.55)] cursor-pointer active:scale-95 transition-transform"
        >
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-b from-[#ffe785] to-[#c97a0c] border-2 border-[#fff5c0] flex items-center justify-center shadow-inner animate-chest-bounce">
            <AssetImg assetKey="ui_harvest_crate" alt="방치 보상 상자" className="w-7 h-7 object-contain drop-shadow" />
            <span className="absolute -top-1.5 -right-1.5 px-1 rounded-full bg-[#e04338] border border-[#fff5dc] text-[8px] font-black text-white leading-tight">
              {idleFillPct}%
            </span>
          </div>
          <div className="text-left leading-tight">
            <div className="text-[10px] font-black text-[#ffe478] game-outline-sm flex items-center gap-1">
              <Gift className="w-3 h-3 text-[#ffd95e]" />
              방치 보상 상자
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[9px] font-bold text-[#f5e2bf] tabular-nums">
              <Clock className="w-2.5 h-2.5 text-[#7bf28a]" />
              <span>{formatIdleTime(idleSec)}</span>
            </div>
          </div>
        </button>

        {/* Quick 5v5 Stage Challenge CTA */}
        <button
          onClick={() => {
            sound.drum();
            setActiveBattle({
              mode: 'stage',
              stageNum: nextStage.id,
              title: '제 ' + nextStage.id + ' 관문 · ' + nextStage.name,
              enemyName: nextStage.enemyName,
              enemyPower: nextStage.power,
              onWin: () => onStageWin(nextStage.id, nextStage.rewardRice, nextStage.rewardXp, nextStage.rewardEun),
            });
          }}
          data-testid="conquest-quick-challenge-btn"
          className="absolute right-2.5 bottom-2 z-20 px-3 py-2 rounded-2xl ks-btn-red text-[11px] font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5 text-[#ffe478]" />
          <span>5v5 관문 도전</span>
        </button>

        {idleBurstToast && (
          <div className="absolute top-11 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-[#1d6b38]/95 border border-[#8cf0a4] text-[10.5px] font-black text-[#fff9df] shadow-lg whitespace-nowrap">
            {idleBurstToast}
          </div>
        )}
      </div>

      {/* SCROLLABLE BODY: Sub-tabs + 2-Front/3-Back Formation Grid + Stage/Arena List */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 pb-6">
        {/* Sub-tabs (3 Tabs: 정벌 관문 | 경기장 | 신비의 시련) */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => {
              sound.tap();
              setSubTab('stages');
            }}
            data-testid="conquest-tab-stages"
            className={
              'py-2 px-1 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ' +
              (subTab === 'stages' ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]')
            }
          >
            <Swords className="w-3.5 h-3.5 shrink-0" />
            정벌 ({state.conquestStage}/{CONQUEST_STAGES.length})
          </button>
          <button
            onClick={() => {
              sound.tap();
              setSubTab('arena');
            }}
            data-testid="conquest-tab-arena"
            className={
              'py-2 px-1 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ' +
              (subTab === 'arena' ? 'ks-btn-celadon' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]')
            }
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            경기장 (#{state.arenaRank})
          </button>
          <button
            onClick={() => {
              sound.tap();
              setSubTab('mystic');
            }}
            data-testid="conquest-tab-mystic"
            className={
              'py-2 px-1 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ' +
              (subTab === 'mystic' ? 'ks-btn-green' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]')
            }
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            신비의 시련
          </button>
        </div>

        {/* EXACT KINGSHOT 2-FRONT (FL/FR) + 3-BACK (BL/BM/BR) FORMATION GRID */}
        {subTab !== 'mystic' && (
        <div
          data-testid="conquest-formation-grid"
          className="ks-card rounded-2xl p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#8f4c06] shrink-0" />
                <span className="text-[11px] font-black text-[#2d1b0e] truncate">5v5 정벌 진형 (전열 2 · 후열 3)</span>
              </div>
              <div className="text-[9.5px] font-black text-[#8f4c06] mt-0.5">
                진형 전투력 {formatNum(squadPower)} · 두 칸 탭으로 즉시 교체
              </div>
            </div>
            {onSetSquadSlot && (
              <button
                type="button"
                data-testid="conquest-auto-formation-btn"
                onClick={handleAutoFormation}
                className="min-h-[44px] px-3 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black text-[#2b1504] flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#8a4504]" />
                <span>최적 자동 편성</span>
              </button>
            )}
          </div>

          {editingSlot !== null && (
            <div
              data-testid="conquest-slot-swap-prompt"
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5c3208] via-[#7a4208] to-[#5c3208] border-2 border-[#ffd95e] text-[#fff8dc] text-[10px] font-black flex items-center justify-between gap-2 shadow-md animate-ks-modal-pop"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#ffd95e] shrink-0" />
                <span className="truncate">
                  [{SLOT_META[editingSlot].label}] 교체할 자리를 탭하세요 · 취소하려면 다시 탭
                </span>
              </div>
              <button
                type="button"
                onClick={() => { sound.tap(); setEditingSlot(null); }}
                className="px-2 py-0.5 rounded-lg bg-[#3b1e05] border border-[#ffd95e]/70 text-[#ffe478] text-[9px] font-black shrink-0 cursor-pointer"
              >
                취소
              </button>
            </div>
          )}

          {formationNotice && (
            <div
              data-testid="conquest-formation-notice"
              className="px-2.5 py-1 rounded-xl bg-[#248732] border border-[#b5ffd0] text-[#fffdf5] text-[10px] font-black text-center shadow-sm animate-ks-modal-pop"
            >
              {formationNotice}
            </div>
          )}

          {/* Frontline Row: FL (2인 압박) & FR (3인 집중 압박) */}
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((slotIdx) => {
              const meta = SLOT_META[slotIdx];
              const hid = state.squad[slotIdx];
              const hero = hid ? HEROES[hid] : null;
              const isSelected = editingSlot === slotIdx;
              return (
                <button
                  key={meta.code}
                  data-testid={'formation-slot-' + meta.code}
                  onClick={() => handleSlotTap(slotIdx)}
                  className={
                    'rounded-xl p-2 border-2 text-left transition-all cursor-pointer flex items-center gap-2 active:scale-[0.98] ' +
                    (isSelected
                      ? 'bg-[#fff0b3] border-[#e68a00] animate-ks-slot-select scale-[1.02] relative'
                      : swappedSlots?.includes(slotIdx)
                      ? 'bg-[#e6faea] border-[#248732] ring-2 ring-[#7bf28a] shadow-md animate-ks-ring-pulse relative'
                      : editingSlot !== null
                      ? 'bg-[#fff9e6] border-[#d99526] border-dashed ring-1 ring-[#f2c14e]/80 relative'
                      : 'bg-[#f8edd5] border-[#cfb07a] hover:border-[#b58742] relative')
                  }
                >
                  <div className="w-10 h-10 rounded-xl border-2 border-[#b5853b] bg-[#ebd3a7] overflow-hidden shrink-0">
                    {hero ? (
                      <AssetImg assetKey={hero.assetKey} alt={hero.name} className="w-full h-full object-cover object-top" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-[#8c6b43]">빈칸</div>
                    )}
                  </div>
                  {isSelected && (
                    <span className="absolute -top-2 right-1.5 px-1.5 py-0.5 rounded-full bg-[#d97706] border border-[#fff2b2] text-[#fffdf5] text-[8px] font-black shadow">
                      선택 중
                    </span>
                  )}
                  {!isSelected && editingSlot !== null && (
                    <span className="absolute -top-2 right-1.5 px-1.5 py-0.5 rounded-full bg-[#2a6f44] border border-[#b5ffd0] text-[#fffdf5] text-[8px] font-black shadow">
                      교체 대상
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[9.5px] font-black text-[#5c3614]">{meta.label}</span>
                      <span className={'px-1.5 py-0.5 rounded-full text-[8px] font-black border ' + meta.badgeStyle}>
                        {meta.badge}
                      </span>
                    </div>
                    <div className="text-[11px] font-black text-[#2a1506] truncate mt-0.5">
                      {hero ? hero.name : '영웅 배치'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lane Pressure Hint Strip (100% Korean) */}
          <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-[#eedcb8] border border-[#d1b077] text-[8.5px] font-bold text-[#66411c]">
            <span>전좌+후좌 → 적 전좌</span>
            <span>전우+후중+후우 → 3인 압박</span>
            <span>저격: 후우→중→좌</span>
          </div>

          {/* Backline Row: BL · BM · BR */}
          <div className="grid grid-cols-3 gap-1.5">
            {[2, 3, 4].map((slotIdx) => {
              const meta = SLOT_META[slotIdx];
              const hid = state.squad[slotIdx];
              const hero = hid ? HEROES[hid] : null;
              const isSelected = editingSlot === slotIdx;
              return (
                <button
                  key={meta.code}
                  data-testid={'formation-slot-' + meta.code}
                  onClick={() => handleSlotTap(slotIdx)}
                  className={
                    'rounded-xl px-1.5 pt-2.5 pb-1.5 border-2 text-center transition-all cursor-pointer flex flex-col items-center active:scale-[0.98] ' +
                    (isSelected
                      ? 'bg-[#fff0b3] border-[#e68a00] animate-ks-slot-select scale-[1.03] relative'
                      : swappedSlots?.includes(slotIdx)
                      ? 'bg-[#e6faea] border-[#248732] ring-2 ring-[#7bf28a] shadow-md animate-ks-ring-pulse relative'
                      : editingSlot !== null
                      ? 'bg-[#fff9e6] border-[#d99526] border-dashed ring-1 ring-[#f2c14e]/80 relative'
                      : 'bg-[#f8edd5] border-[#cfb07a] hover:border-[#b58742] relative')
                  }
                >
                  {isSelected && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[#d97706] border border-[#fff2b2] text-[#fffdf5] text-[7.5px] font-black shadow whitespace-nowrap leading-none">
                      선택 중
                    </span>
                  )}
                  {!isSelected && editingSlot !== null && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[#2a6f44] border border-[#b5ffd0] text-[#fffdf5] text-[7.5px] font-black shadow whitespace-nowrap leading-none">
                      교체
                    </span>
                  )}
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-[9px] font-black text-[#5c3614]">{meta.label}</span>
                  </div>
                  <div className="w-9 h-9 rounded-lg border-2 border-[#b5853b] bg-[#ebd3a7] overflow-hidden">
                    {hero ? (
                      <AssetImg assetKey={hero.assetKey} alt={hero.name} className="w-full h-full object-cover object-top" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[9px] font-black text-[#8c6b43]">+</div>
                    )}
                  </div>
                  <div className="text-[10px] font-black text-[#2a1506] truncate w-full mt-1">
                    {hero ? hero.name : '비어있음'}
                  </div>
                  <span className={'mt-0.5 px-1 py-0.2 rounded text-[7.5px] font-black border ' + meta.badgeStyle}>
                    {meta.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* v33 Pre-Battle Ally vs Enemy Combat Power Comparison Gauge & Launch CTA */}
          {subTab === 'stages' && (() => {
            const enemyPwr = Math.max(1, nextStage.power);
            const allyPwr = Math.max(1, squadPower);
            const ratio = allyPwr / enemyPwr;
            const allyPct = Math.max(12, Math.min(88, Math.round((allyPwr / (allyPwr + enemyPwr)) * 100)));
            const verdict =
              ratio >= 1.25
                ? { label: '압도적 우세', cls: 'bg-[#196e35] border-[#7bf28a] text-[#ecfff0]' }
                : ratio >= 1.0
                ? { label: '승산 높음', cls: 'bg-[#176b63] border-[#6ee7dc] text-[#e6fffc]' }
                : ratio >= 0.8
                ? { label: '호각 승부', cls: 'bg-[#9a5508] border-[#ffd95e] text-[#fff6d6]' }
                : { label: '전력 보강 권장', cls: 'bg-[#991f16] border-[#ff998a] text-[#fff0ed]' };
            return (
              <div
                data-testid="conquest-power-compare"
                className="rounded-xl p-2.5 bg-[#f2e2be] border-2 border-[#c8a363] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-[#4a2b0f] truncate">
                    제 {nextStage.id} 관문 · 전투력 비교
                  </span>
                  <span
                    data-testid="conquest-verdict-badge"
                    className={'px-2 py-0.5 rounded-full border text-[9.5px] font-black shrink-0 shadow-sm ' + verdict.cls}
                  >
                    {verdict.label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-black tabular-nums leading-none">
                  <span className="text-[#166630]">아군 {formatNum(allyPwr)}</span>
                  <span className="text-[9px] text-[#7a5a38]">대비</span>
                  <span className="text-[#9e2318]">적군 {formatNum(enemyPwr)}</span>
                </div>
                <div className="relative h-3 rounded-full bg-[#3a1f0b] border border-[#8f6028] overflow-hidden flex shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-[#28a84b] to-[#5ee67e] transition-all duration-300"
                    style={{ width: allyPct + '%' }}
                  />
                  <div
                    className="h-full bg-gradient-to-r from-[#e04a38] to-[#a81c14] flex-1"
                  />
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 w-1 bg-[#fff4bf] shadow-[0_0_8px_#ffd95e]"
                    style={{ left: `calc(${allyPct}% - 2px)` }}
                  />
                </div>
                <button
                  type="button"
                  data-testid="conquest-launch-battle-btn"
                  onClick={() => {
                    sound.drum();
                    setActiveBattle({
                      mode: 'stage',
                      stageNum: nextStage.id,
                      title: '제 ' + nextStage.id + ' 관문 · ' + nextStage.name,
                      enemyName: nextStage.enemyName,
                      enemyPower: nextStage.power,
                      onWin: () => onStageWin(nextStage.id, nextStage.rewardRice, nextStage.rewardXp, nextStage.rewardEun),
                    });
                  }}
                  className="w-full min-h-[44px] py-2 px-3 rounded-xl ks-btn-red text-[12px] font-black flex items-center justify-center gap-1.5 shadow-md cursor-pointer active:scale-[0.98]"
                >
                  <Swords className="w-4 h-4 text-[#ffe478] shrink-0" />
                  <span>전투 개시 · 제 {nextStage.id} 관문</span>
                </button>
              </div>
            );
          })()}

          {/* Inline Hero Swapper when a slot is tapped */}
          {editingSlot !== null && (
            <div className="rounded-xl p-2 bg-[#efe0bf] border border-[#c9a15d] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-[#4a2b0f]">
                  {SLOT_META[editingSlot].label} 배치 · 다른 진형 칸을 탭하면 즉시 자리 교체
                </span>
                <button
                  onClick={() => setEditingSlot(null)}
                  className="text-[9.5px] font-black text-[#8f4c06] cursor-pointer"
                >
                  닫기
                </button>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {unlockedHeroes.map((h) => {
                  const curSlot = state.squad.indexOf(h.id);
                  return (
                    <button
                      key={h.id}
                      onClick={() => {
                        if (onSetSquadSlot) onSetSquadSlot(editingSlot, h.id);
                        else onToggleSquad(h.id);
                        setEditingSlot(null);
                      }}
                      className={
                        'shrink-0 px-2 py-1 rounded-lg border text-[10px] font-black flex items-center gap-1.5 cursor-pointer ' +
                        (curSlot === editingSlot
                          ? 'bg-[#ffd95e] border-[#a86408] text-[#331a04]'
                          : 'bg-[#fff9eb] border-[#c8a368] text-[#3b200a]')
                      }
                    >
                      <AssetImg assetKey={h.assetKey} alt={h.name} className="w-5 h-5 rounded object-cover object-top" />
                      <span>{h.name}</span>
                      {curSlot !== -1 && (
                        <span className="text-[8px] px-1 rounded bg-[#3b200a] text-[#ffd966]">
                          {SLOT_META[curSlot].shortLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        )}

        {/* STAGES / ARENA / MYSTIC TRIAL TABS */}
        {subTab === 'mystic' ? (
          (() => {
            const clearedCount = MYSTIC_TRIAL_STAGES.filter((st) => (mysticState.clearedStages[st.id] || 0) > 0).length;
            const nextTrialStage =
              MYSTIC_TRIAL_STAGES.find((st) => !(mysticState.clearedStages[st.id] || 0)) ||
              MYSTIC_TRIAL_STAGES[MYSTIC_TRIAL_STAGES.length - 1];
            const highestClearedStage = [...MYSTIC_TRIAL_STAGES]
              .reverse()
              .find((st) => (mysticState.clearedStages[st.id] || 0) > 0);
            const allyTrialPower = Math.max(
              1,
              Math.round(
                squadPower *
                  (1 + (petBonuses.atkPct + petBonuses.lethalityPct + petBonuses.defPct + petBonuses.hpPct) / 220)
              )
            );
            const getStagePower = (st: (typeof MYSTIC_TRIAL_STAGES)[number]) => {
              const totalEnemy = st.enemyTroops.infantry + st.enemyTroops.cavalry + st.enemyTroops.archer;
              return Math.max(1000, Math.round(totalEnemy * 42 * st.enemyStatMult));
            };
            const featuredEnemyPower = getStagePower(nextTrialStage);
            const featuredRatio = allyTrialPower / Math.max(1, featuredEnemyPower);
            const featuredAllyPct = Math.max(
              18,
              Math.min(82, Math.round((allyTrialPower / Math.max(1, allyTrialPower + featuredEnemyPower)) * 100))
            );
            const featuredVerdict =
              featuredRatio >= 1.25
                ? { label: '압도적 우세', cls: 'bg-[#1f7a38] text-[#ecfff0] border-[#7ce395]' }
                : featuredRatio >= 1.0
                ? { label: '승산 높음', cls: 'bg-[#2c7a5b] text-[#e8fff7] border-[#7de3be]' }
                : featuredRatio >= 0.85
                ? { label: '호각 승부', cls: 'bg-[#b3680a] text-[#fff6dc] border-[#ffd95e]' }
                : { label: '전력 보강 권장', cls: 'bg-[#a8261b] text-[#ffece8] border-[#ff9a8f]' };

            return (
              <div data-testid="mystic-trial-panel" className="space-y-2.5">
                {/* v36 Carved-Oak Mystic Trial Progress Strip */}
                <div
                  data-testid="mystic-progress-strip"
                  className="ks-panel rounded-2xl p-2.5 border-2 border-[#c89643] bg-gradient-to-b from-[#fffaf0] to-[#f4e3c0] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#2b6b4f] to-[#194532] border border-[#8ce6be] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#ffe885]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-black text-[#3a1d06] truncate">
                          신비의 시련 · 생명의 숲
                        </div>
                        <div className="text-[9px] font-bold text-[#6e4823] truncate">
                          영수 버프: 공+{petBonuses.atkPct}% · 살상+{petBonuses.lethalityPct}% · 방+{petBonuses.defPct}% · 체+{petBonuses.hpPct}%
                        </div>
                      </div>
                    </div>
                    <span
                      data-testid="mystic-attempts-left"
                      className="px-2 py-1 rounded-xl bg-[#4a2b13] border border-[#ffd95e] text-[10px] font-black text-[#ffe478] shrink-0 tabular-nums"
                    >
                      도전 {mysticState.attemptsLeft}/5회
                    </span>
                  </div>

                  {/* 5-Floor Connected Progress Nodes */}
                  <div className="rounded-xl bg-[#ebd8b2] border border-[#c8a363] px-2 py-2">
                    <div className="flex items-center justify-between text-[9.5px] font-black text-[#4d2a0d] mb-1.5">
                      <span>시련 층별 돌파 현황</span>
                      <span className="text-[#1f7a38] tabular-nums">
                        {clearedCount}/{MYSTIC_TRIAL_STAGES.length} 관문 돌파
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {MYSTIC_TRIAL_STAGES.map((st) => {
                        const isCleared = (mysticState.clearedStages[st.id] || 0) > 0;
                        const isCurrent = st.id === nextTrialStage.id;
                        return (
                          <div
                            key={st.id}
                            className={[
                              'rounded-lg py-1 px-1 text-center border transition-all',
                              isCleared
                                ? 'bg-[#dff5e3] border-[#4ca85a] text-[#175e2b]'
                                : isCurrent
                                ? 'bg-[#fff3c4] border-[#d98719] text-[#5c2c04] shadow-sm'
                                : 'bg-[#f7ebd2] border-[#c8ab79] text-[#8a6a45]',
                            ].join(' ')}
                          >
                            <div className="text-[9.5px] font-black leading-none">{st.order}층</div>
                            <div className="text-[8px] font-bold mt-0.5 truncate">
                              {isCleared ? '돌파' : isCurrent ? '목표' : '대기'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* v36 Ally vs Trial Power Comparison Gauge */}
                  <div
                    data-testid="mystic-power-compare"
                    className="rounded-xl bg-[#fff8e8] border border-[#d6b376] p-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black">
                      <span className="text-[#3a1d06] truncate">
                        목표: 제{nextTrialStage.order}관문 · {nextTrialStage.name}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full border text-[9px] font-black shrink-0 ${featuredVerdict.cls}`}>
                        {featuredVerdict.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] font-black tabular-nums">
                      <span className="text-[#1f7a38]">아군 전력 {formatNum(allyTrialPower)}</span>
                      <span className="text-[#a8261b]">시련 전력 {formatNum(featuredEnemyPower)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#d64538] border border-[#8a5b2c] overflow-hidden flex">
                      <div
                        className="h-full bg-gradient-to-r from-[#28a745] to-[#56d672] transition-all duration-300"
                        style={{ width: `${featuredAllyPct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <span className="px-1.5 py-0.5 rounded-md bg-[#ddf5e3] border border-[#6cb878] text-[8.5px] font-black text-[#175e2b]">
                        사료 +{nextTrialStage.rewards.petFood}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#ddf5e3] border border-[#6cb878] text-[8.5px] font-black text-[#175e2b]">
                        인장 +{nextTrialStage.rewards.petSeal}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#fef0c7] border border-[#d99b26] text-[8.5px] font-black text-[#7c4306]">
                        진금 +{nextTrialStage.rewards.truegold}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#d5f5ec] border border-[#3d9c82] text-[8.5px] font-black text-[#115e4a]">
                        정수 +{nextTrialStage.rewards.lifeEssence}
                      </span>
                    </div>
                  </div>

                  {/* 44px+ Featured 시련 도전 & 일괄 소탕 Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="trial-challenge-btn"
                      disabled={mysticState.attemptsLeft <= 0}
                      onClick={() => {
                        sound.tap();
                        onChallengeMysticTrial?.(nextTrialStage.id, localMysticRatio);
                      }}
                      className={[
                        'min-h-[46px] px-3 py-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1.5 transition-all',
                        mysticState.attemptsLeft > 0
                          ? 'ks-btn-gold cursor-pointer active:scale-[0.98]'
                          : 'bg-[#c5b08a] text-[#6e5638] border border-[#9e845c] cursor-not-allowed',
                      ].join(' ')}
                    >
                      <Swords className="w-4 h-4 shrink-0" />
                      <span>시련 도전 ({nextTrialStage.order}층)</span>
                    </button>
                    <button
                      type="button"
                      data-testid="trial-sweep-btn"
                      disabled={mysticState.attemptsLeft <= 0 || !highestClearedStage}
                      onClick={() => {
                        if (!highestClearedStage) return;
                        sound.tap();
                        onChallengeMysticTrial?.(highestClearedStage.id, localMysticRatio);
                      }}
                      className={[
                        'min-h-[46px] px-3 py-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1.5 transition-all',
                        mysticState.attemptsLeft > 0 && highestClearedStage
                          ? 'ks-btn-green cursor-pointer active:scale-[0.98]'
                          : 'bg-[#d6c4a3] text-[#7a6142] border border-[#b09468] cursor-not-allowed',
                      ].join(' ')}
                    >
                      <Zap className="w-4 h-4 shrink-0" />
                      <span>{highestClearedStage ? `일괄 소탕 (${highestClearedStage.order}층)` : '돌파 후 소탕'}</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Troop Ratio Presets (44px+ Touch Ergonomics) */}
                <div className="rounded-2xl ks-card border-2 border-[#c89643] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-[#4a2608] flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-[#c87d14]" />
                      병종 비율 프리셋 (신보군 / 신기군 / 궁병대)
                    </span>
                    {activePetSkill && (
                      <span className="px-1.5 py-0.5 rounded bg-[#92400e] border border-[#ffd95e] text-[8.5px] font-black text-[#fff3c4]">
                        {activePetSkill.def.skillName}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MYSTIC_TRIAL_RATIOS.map((r) => {
                      const selected = localMysticRatio === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          data-testid={'mystic-ratio-' + r.id}
                          onClick={() => {
                            sound.tap();
                            setLocalMysticRatio(r.id);
                            onSetMysticRatio?.(r.id);
                          }}
                          className={
                            'min-h-[44px] rounded-xl px-2.5 py-1.5 border-2 text-left transition-all cursor-pointer active:scale-[0.98] ' +
                            (selected
                              ? 'bg-[#fff7df] border-[#d98719] shadow-[0_2px_0_#9a5508]'
                              : 'bg-[#f2e2be] border-[#c8a66e] hover:border-[#b5873e]')
                          }
                        >
                          <div className="text-[10.5px] font-black text-[#3a1d06]">{r.label}</div>
                          <div className="text-[8.5px] font-bold text-[#6e4823] leading-tight mt-0.5 truncate">
                            {r.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Last Battle Multi-Round Simulation Result Breakdown */}
                {mysticState.lastBattle && (
                  <div
                    data-testid="mystic-battle-report"
                    className={
                      'rounded-2xl border-2 p-2.5 space-y-1.5 ' +
                      (mysticState.lastBattle.victory
                        ? 'bg-[#eaf7ec] border-[#3d9956]'
                        : 'bg-[#fcecea] border-[#c94a3c]')
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={
                          'text-[11.5px] font-black flex items-center gap-1 ' +
                          (mysticState.lastBattle.victory ? 'text-[#1b5e2b]' : 'text-[#8f1d14]')
                        }
                      >
                        {mysticState.lastBattle.victory ? (
                          <CheckCircle2 className="w-4 h-4 text-[#238636]" />
                        ) : (
                          <Skull className="w-4 h-4 text-[#c93a2b]" />
                        )}
                        {mysticState.lastBattle.stageName} —{' '}
                        {mysticState.lastBattle.victory ? '시련 돌파 성공!' : '시련 실패'}
                      </span>
                      <span className="text-[9.5px] font-black text-[#5c3d1e]">
                        {mysticState.lastBattle.totalRounds}라운드 · 잔여 적군 {mysticState.lastBattle.enemyRemaining}명
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 text-center text-[9.5px] font-black">
                      <div className="rounded-lg bg-white/75 border border-[#d6b376] py-1">
                        <div className="text-[8px] text-[#755029]">아군 생존</div>
                        <div className="text-[#1d6b34]">
                          {mysticState.lastBattle.allySurviving}/{mysticState.lastBattle.allyStart}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/75 border border-[#d6b376] py-1">
                        <div className="text-[8px] text-[#755029]">적군 격파</div>
                        <div className="text-[#9e2a1c]">
                          {mysticState.lastBattle.enemyKilled}/{mysticState.lastBattle.enemyStart}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/75 border border-[#d6b376] py-1">
                        <div className="text-[8px] text-[#755029]">상성 · 후열돌파</div>
                        <div className="text-[#8f4c06]">
                          {mysticState.lastBattle.counterTriggers}회 · {mysticState.lastBattle.cavalryFlanks}회
                        </div>
                      </div>
                    </div>

                    {mysticState.lastBattle.rewards && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-black text-[#1d5e2c] pt-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#d2f1d8] border border-[#6cb878]">
                          영수 사료 +{mysticState.lastBattle.rewards.petFood}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#d2f1d8] border border-[#6cb878]">
                          영수 인장 +{mysticState.lastBattle.rewards.petSeal}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#fef0c7] border border-[#d99b26] text-[#7c4306]">
                          진금 +{mysticState.lastBattle.rewards.truegold}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#d5f5ec] border border-[#3d9c82] text-[#115e4a]">
                          생명의 정수 +{mysticState.lastBattle.rewards.lifeEssence}
                        </span>
                      </div>
                    )}

                    {mysticState.lastBattle.roundLogs.length > 0 && (
                      <div className="rounded-lg bg-[#fff9eb] border border-[#d8bd8a] px-2 py-1 space-y-0.5 max-h-20 overflow-y-auto no-scrollbar">
                        {mysticState.lastBattle.roundLogs.slice(0, 4).map((log, i) => (
                          <div key={i} className="text-[8.5px] font-bold text-[#5c3d1e] leading-snug">
                            {log}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 5 Tactical PvE Mystic Trial Stages */}
                <div className="space-y-2">
                  {MYSTIC_TRIAL_STAGES.map((st) => {
                    const clears = mysticState.clearedStages[st.id] || 0;
                    const totalEnemy = st.enemyTroops.infantry + st.enemyTroops.cavalry + st.enemyTroops.archer;
                    const stPower = getStagePower(st);
                    return (
                      <div
                        key={st.id}
                        data-testid={'mystic-stage-' + st.id}
                        className="rounded-2xl ks-card border-2 border-[#b98d4b] p-2.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded-md bg-[#3c220f] text-[9px] font-black text-[#ffe478]">
                                제{st.order}관문
                              </span>
                              <span className="text-[12.5px] font-black text-[#3a1d06] truncate">
                                {st.name}
                              </span>
                              <span className="text-[9.5px] font-bold text-[#7d5529]">({st.hanja})</span>
                              {clears > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-[#d2f1d8] border border-[#6cb878] text-[8.5px] font-black text-[#1d5e2c]">
                                  {clears}회 돌파
                                </span>
                              )}
                            </div>
                            <div className="text-[9.5px] font-bold text-[#6e4823] mt-0.5">
                              {st.subtitle} · 적 전력 <strong className="text-[#9e2a1c] tabular-nums">{formatNum(stPower)}</strong> ({totalEnemy}명)
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={'mystic-challenge-' + st.id}
                            disabled={mysticState.attemptsLeft <= 0}
                            onClick={() => {
                              sound.tap();
                              onChallengeMysticTrial?.(st.id, localMysticRatio);
                            }}
                            className={
                              'min-h-[44px] px-3 py-1.5 rounded-xl text-[10.5px] font-black flex items-center gap-1 shrink-0 cursor-pointer active:scale-[0.98] ' +
                              (mysticState.attemptsLeft > 0
                                ? 'ks-btn-gold'
                                : 'bg-[#c5b08a] text-[#6e5638] border border-[#9e845c] cursor-not-allowed')
                            }
                          >
                            <Swords className="w-3.5 h-3.5" />
                            <span>시련 도전</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 text-[8.5px] font-black">
                          <span className="px-2 py-0.5 rounded-md bg-[#f5e3be] border border-[#d6b376] text-[#7c4306]">
                            약점: {st.weaknessHint}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#ddf5e3] border border-[#6cb878] text-[#175e2b]">
                            사료 +{st.rewards.petFood}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#fef0c7] border border-[#d99b26] text-[#7c4306]">
                            진금 +{st.rewards.truegold}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#d5f5ec] border border-[#3d9c82] text-[#115e4a]">
                            정수 +{st.rewards.lifeEssence}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()
        ) : subTab === 'stages' ? (
          <div className="space-y-2">
            {/* v30 Horizontal Chapter Progress Roadmap Strip + 44px+ 현재 관문 바로가기 */}
            <div
              data-testid="conquest-roadmap-bar"
              className="ks-panel rounded-2xl p-2.5 border-2 border-[#c8a363]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-[#2d1b0e] flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-[#c97a06] shrink-0" />
                    <span>관문 진행 로드맵</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-[#4a2b13] text-[#ffe478] text-[9px] font-black tabular-nums">
                      {state.conquestStage}/{CONQUEST_STAGES.length}
                    </span>
                  </div>
                  <div className="text-[9.5px] font-semibold text-[#6e4d2e] truncate">
                    다음 목표: 제 {nextStage.id} 관문 · {nextStage.name}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="conquest-jump-current-btn"
                  onClick={() => scrollToStage(nextStage.id)}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black flex items-center gap-1 shrink-0 cursor-pointer active:scale-95"
                >
                  <FastForward className="w-3.5 h-3.5 shrink-0" />
                  <span>현재 관문 바로가기</span>
                </button>
              </div>

              {/* Horizontal Node Track */}
              <div className="flex items-center overflow-x-auto pb-1 pt-0.5 gap-0 no-scrollbar">
                {CONQUEST_STAGES.map((st, idx) => {
                  const cleared = st.id <= state.conquestStage;
                  const isNext = st.id === nextStage.id;
                  const isBoss = st.id % 5 === 0 || idx === CONQUEST_STAGES.length - 1;
                  return (
                    <React.Fragment key={st.id}>
                      {idx > 0 && (
                        <div
                          className={
                            'h-1 w-4 shrink-0 rounded-full ' +
                            (cleared ? 'bg-[#e59a0c]' : isNext ? 'bg-[#45c95c]' : 'bg-[#cbb082]')
                          }
                        />
                      )}
                      <button
                        ref={(el) => {
                          roadmapNodeRefs.current[st.id] = el;
                        }}
                        type="button"
                        data-testid={`roadmap-node-${st.id}`}
                        onClick={() => scrollToStage(st.id)}
                        className="flex flex-col items-center shrink-0 min-w-[48px] cursor-pointer active:scale-95"
                      >
                        <div
                          className={
                            'w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-sm transition-all ' +
                            (cleared
                              ? 'bg-gradient-to-b from-[#ffe27a] to-[#d4890d] border-[#6e3f04] text-[#3a1d06]'
                              : isNext
                              ? 'bg-gradient-to-b from-[#56e86b] to-[#1e8f38] border-[#fff5d1] text-white ring-2 ring-[#ffd95e] animate-pulse'
                              : isBoss
                              ? 'bg-[#6e241b] border-[#d9776c] text-[#ffd9c9]'
                              : 'bg-[#e5d2ab] border-[#b89762] text-[#7a5a38]')
                          }
                        >
                          {cleared ? (
                            <CheckCircle2 className="w-4 h-4 stroke-[2.6]" />
                          ) : isBoss ? (
                            <Crown className="w-4 h-4" />
                          ) : isNext ? (
                            <Swords className="w-3.5 h-3.5" />
                          ) : (
                            <span className="text-[10px] font-black tabular-nums">{st.id}</span>
                          )}
                        </div>
                        <span
                          className={
                            'mt-1 text-[8.5px] font-black whitespace-nowrap ' +
                            (isNext ? 'text-[#166e2c]' : isBoss ? 'text-[#9e2318]' : 'text-[#5a3b1f]')
                          }
                        >
                          {isBoss ? `제${st.id} 보스` : `제${st.id}관문`}
                        </span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {CONQUEST_STAGES.map((st) => {
              const cleared = st.id <= state.conquestStage;
              const isNext = st.id === state.conquestStage + 1;
              const locked = st.id > state.conquestStage + 1;
              const isFlashed = highlightedStageId === st.id;
              return (
                <div
                  key={st.id}
                  ref={(el) => {
                    stageCardRefs.current[st.id] = el;
                  }}
                  className={
                    'ks-card rounded-2xl p-2.5 flex items-center justify-between gap-2 transition-all ' +
                    (isFlashed
                      ? 'ring-3 ring-[#ffd95e] bg-[#fff8dc] scale-[1.01]'
                      : isNext
                      ? 'ring-2 ring-[#d98719]'
                      : locked
                      ? 'opacity-65'
                      : '')
                  }
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded-md bg-[#3b200a] text-[#ffd966] text-[9px] font-black">
                        {st.id}관문
                      </span>
                      <span className="text-[12px] font-black text-[#2a1506] truncate">{st.name}</span>
                      {cleared && <CheckCircle2 className="w-3.5 h-3.5 text-[#228b3b] shrink-0" />}
                    </div>
                    <div className="text-[10px] font-bold text-[#6e4d2e] mt-0.5">
                      적장: {st.enemyName} · 권장 전투력 {formatNum(st.power)}
                    </div>
                    {st.id % 5 === 0 && (
                      <div
                        data-testid={'conquest-boss-trait-' + st.id}
                        className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#8f1d14] to-[#b53a1e] border border-[#ffd966] text-[9px] font-black text-[#fff5dc] shadow-sm"
                      >
                        <Flame className="w-3 h-3 text-[#ffd966] shrink-0" />
                        <span>
                          보스 특기 ·{' '}
                          {st.id % 15 === 0
                            ? '거란 철기 광역 돌격'
                            : st.id % 10 === 0
                            ? '화염 폭격 · 방어력 관통'
                            : '철벽 강타 · 전열 기절'}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    disabled={locked}
                    onClick={() => {
                      sound.drum();
                      setActiveBattle({
                        mode: 'stage',
                        stageNum: st.id,
                        title: '제 ' + st.id + ' 관문 · ' + st.name,
                        enemyName: st.enemyName,
                        enemyPower: st.power,
                        onWin: () => onStageWin(st.id, st.rewardRice, st.rewardXp, st.rewardEun),
                      });
                    }}
                    className={
                      'px-3 py-1.5 rounded-xl text-[10.5px] font-black shrink-0 cursor-pointer ' +
                      (locked ? 'bg-[#d4c2a1] text-[#8c7355] cursor-not-allowed' : isNext ? 'ks-btn-red' : 'ks-btn-gold')
                    }
                  >
                    {cleared ? '재도전' : locked ? '잠김' : '도전'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          /* ARENA TAB — REAL 5v5 CONQUEST-SKILL ENGINE */
          (() => {
            const attemptsLeft = typeof state.arenaAttemptsLeft === 'number' ? state.arenaAttemptsLeft : 5;
            const arenaCoins = state.arenaCoins || 0;
            const opponents = state.arenaOpponents || generateArenaOpponents(squadPower, state.arenaRank);
            return (
              <div className="space-y-2.5">
                <div className="ks-card rounded-2xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-black text-[#2a1506] flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#d98719]" />
                      <span>개경 비무 경기장 · 정벌 스킬 5v5</span>
                    </div>
                    <div className="text-[9.5px] font-bold text-[#6e4d2e] mt-0.5">
                      내 순위 #{state.arenaRank}위 · 오늘 무료 도전 {attemptsLeft}/5 · 주화 {formatNum(arenaCoins)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      sound.tap();
                      onRefreshArenaOpponents();
                    }}
                    className="px-2.5 py-1.5 rounded-xl ks-btn-wood text-[10px] font-black text-[#ffe478] flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>무료 갱신</span>
                  </button>
                </div>

                {/* v35 Selectable Arena Opponents with Ally vs Enemy Power Comparison Bar */}
                <div className="space-y-2.5">
                  {opponents.map((opp, idx) => {
                    const ratio = squadPower / Math.max(1, opp.power);
                    const verdict =
                      ratio >= 1.1
                        ? { label: '승산 높음', cls: 'bg-[#1c7c3b] border-[#86efac] text-[#ecfdf5]' }
                        : ratio >= 0.9
                        ? { label: '호각', cls: 'bg-[#b56608] border-[#fde08d] text-[#fffbeb]' }
                        : { label: '강적 주의', cls: 'bg-[#a8241c] border-[#fca5a5] text-[#fef2f2]' };
                    const allyShare = Math.max(18, Math.min(82, Math.round((squadPower / Math.max(1, squadPower + opp.power)) * 100)));
                    const powerDiff = squadPower - opp.power;
                    return (
                      <div
                        key={opp.id}
                        data-testid={'arena-opponent-card-' + idx}
                        className="ks-card rounded-2xl p-3 border-2 border-[#c8a363] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded bg-[#4a2b12] text-[#ffd966] text-[9.5px] font-black shrink-0">
                                #{opp.rank}위
                              </span>
                              <span className="text-[12px] font-black text-[#2a1506] truncate">
                                {opp.allianceTag.startsWith('[') ? opp.allianceTag : '[' + opp.allianceTag + ']'} {opp.name}
                              </span>
                              <span
                                data-testid={'arena-verdict-' + idx}
                                className={'px-2 py-0.5 rounded-full border text-[9px] font-black shrink-0 ' + verdict.cls}
                              >
                                {verdict.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <div className="flex items-center gap-1">
                                {opp.heroes.slice(0, 5).map((hid, i) => {
                                  const h = HEROES[hid];
                                  return h ? (
                                    <div key={hid + i} className="w-7 h-7 rounded-lg border border-[#b5853b] overflow-hidden bg-[#ebd3a7]">
                                      <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover object-top" />
                                    </div>
                                  ) : null;
                                })}
                              </div>
                              <span className="text-[9.5px] font-black text-[#8f4c06] ml-1 shrink-0">
                                주화 +{opp.rewardCoins}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={'arena-challenge-btn-' + idx}
                            disabled={attemptsLeft <= 0}
                            onClick={() => {
                              sound.drum();
                              setActiveBattle({
                                mode: 'arena',
                                arenaOpponent: opp,
                                title: '경기장 5v5 · ' + opp.name,
                                enemyName: opp.name,
                                enemyPower: opp.power,
                                enemyHeroes: opp.heroes,
                              });
                            }}
                            className={
                              'min-h-[46px] px-3.5 py-2 rounded-xl text-[12px] font-black shrink-0 cursor-pointer flex items-center gap-1.5 active:scale-95 transition-transform ' +
                              (attemptsLeft <= 0 ? 'bg-[#d4c2a1] text-[#8c7355] cursor-not-allowed' : 'ks-btn-red')
                            }
                          >
                            <Swords className="w-4 h-4" />
                            <span>도전</span>
                          </button>
                        </div>

                        {/* Ally vs Opponent Power Comparison Bar */}
                        <div className="rounded-xl bg-[#f5e7c8] border border-[#cfa868] px-2.5 py-1.5 space-y-1">
                          <div className="flex items-center justify-between text-[9.5px] font-black tabular-nums">
                            <span className="text-[#166534]">아군 {formatNum(squadPower)}</span>
                            <span className={powerDiff >= 0 ? 'text-[#166534]' : 'text-[#b91c1c]'}>
                              {powerDiff >= 0 ? '+' : ''}{formatNum(powerDiff)}
                            </span>
                            <span className="text-[#991b1b]">상대 {formatNum(opp.power)}</span>
                          </div>
                          <div className="relative h-2.5 rounded-full overflow-hidden bg-[#c93326] border border-[#7c532c]/60 flex">
                            <div
                              className="h-full bg-gradient-to-r from-[#1c7c3b] to-[#4ad970] transition-all duration-300"
                              style={{ width: allyShare + '%' }}
                            />
                            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#fff5d6]/90 -translate-x-1/2" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Arena Exchange Shop */}
                <div className="ks-card rounded-2xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-[#2a1506] flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-[#c97a0c]" />
                      경기장 주화 교환소
                    </span>
                    <span className="text-[10px] font-black text-[#8f4c06]">보유 {formatNum(arenaCoins)}</span>
                  </div>
                  <div className="space-y-1.5">
                    {ARENA_SHOP_ITEMS.map((item) => (
                      <div key={item.id} className="rounded-xl p-2 bg-[#f5e7c8] border border-[#cfa868] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-black text-[#2a1506]">{item.name}</div>
                          <div className="text-[9px] font-bold text-[#7c5c39]">{item.desc}</div>
                        </div>
                        <button
                          onClick={() => onBuyArenaShopItem(item.id)}
                          className="px-2.5 py-1.5 rounded-lg ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer"
                        >
                          {item.cost} 주화
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* ============================================================
          ACTIVE 5v5 CONQUEST / ARENA BATTLE MODAL
         ============================================================ */}
      {activeBattle && (
        <div
          data-testid="conquest-5v5-battle-modal"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3"
        >
          <div className="w-full max-w-[374px] ks-wood-frame rounded-3xl overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-3.5 py-2.5 bg-gradient-to-b from-[#6b3f1a] to-[#44240b] border-b-2 border-[#c89643] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] font-black text-[#ffe478] game-outline-sm truncate">
                  {activeBattle.title}
                </div>
                <div className="text-[9px] font-bold text-[#f2dbb0]">
                  {activeBattle.mode === 'arena'
                    ? '정벌 스킬 5v5 대결 · 원정 살상력 미적용'
                    : '전열 2 · 후열 3 레인 타겟팅 · 호위 병사 참전'}
                </div>
              </div>
              <button
                type="button"
                data-testid="conquest-battle-close-btn"
                onClick={() => {
                  sound.tap();
                  setActiveBattle(null);
                }}
                className="w-11 h-11 rounded-full ks-btn-wood flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
                title="전투 창 닫기"
              >
                <X className="w-5 h-5 text-[#ffe478]" />
              </button>
            </div>

            {/* 5v5 Live Canvas with v33 Preserved Battlefield Backdrop, Micro-Shake & Auto-Cleared Cut-In */}
            <div
              className={
                'relative bg-[#263d1d] border-b-2 border-[#4a2b12] overflow-hidden ' +
                (ultCutIn && battleSnap?.finished === 'fighting' ? 'animate-ks-cam-shake' : '')
              }
            >
              <canvas ref={modalCanvasRef} width={360} height={212} className="w-full h-[204px] object-cover block" />

              {battleSnap && battleSnap.finished !== 'fighting' && (
                <div
                  data-testid="conquest-result-backdrop-tint"
                  className={
                    'pointer-events-none absolute inset-0 z-10 ' +
                    (battleSnap.finished === 'victory'
                      ? 'bg-gradient-to-t from-[#1f1206]/75 via-transparent to-[#ffd95e]/12'
                      : 'bg-gradient-to-t from-[#240b08]/80 via-transparent to-[#8c1d14]/15')
                  }
                />
              )}

              {ultCutIn && battleSnap?.finished === 'fighting' && (
                <div
                  key={'flash-' + ultCutIn.id}
                  data-testid="conquest-ult-flash"
                  className={
                    'pointer-events-none absolute inset-0 z-10 animate-ks-ult-flash ' +
                    (ultCutIn.side === 'ally'
                      ? 'bg-[radial-gradient(circle_at_center,rgba(255,232,128,0.52)_0%,rgba(245,158,11,0.22)_55%,transparent_85%)]'
                      : 'bg-[radial-gradient(circle_at_center,rgba(255,96,72,0.52)_0%,rgba(181,42,32,0.25)_55%,transparent_85%)]')
                  }
                />
              )}

              {/* v26 Dramatic Hero Ultimate Cut-In Banner (auto-cleared on battle end) */}
              {ultCutIn && battleSnap?.finished === 'fighting' && (
                <div
                  key={ultCutIn.id}
                  data-testid="conquest-ult-cutin"
                  className="pointer-events-none absolute left-0 right-0 top-[54px] z-20 px-2 animate-ks-ult-cutin"
                >
                  <div
                    className={
                      'rounded-xl px-2.5 py-1.5 border-2 shadow-[0_6px_20px_rgba(0,0,0,0.65)] flex items-center gap-2 ' +
                      (ultCutIn.side === 'ally'
                        ? 'bg-gradient-to-r from-[#5a3108]/95 via-[#a66208]/95 to-[#4a2606]/90 border-[#ffe885]'
                        : 'bg-gradient-to-r from-[#691010]/95 via-[#9e1b1b]/95 to-[#470909]/90 border-[#ff9d8a]')
                    }
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-[#fff4c4] bg-[#2e1606] shrink-0 shadow">
                      <AssetImg assetKey={ultCutIn.assetKey} alt={ultCutIn.heroName} className="w-full h-full object-cover object-top" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] font-black text-[#ffe999] leading-none">
                        {ultCutIn.side === 'ally' ? '아군 궁극기 발동!' : '적장 필살기 경보!'}
                      </div>
                      <div className="text-[12.5px] font-black text-white game-outline-sm truncate leading-tight mt-0.5">
                        {ultCutIn.heroName} · {ultCutIn.skillName}!
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* v26 Toggleable Live Damage Meter Overlay */}
              {battleSnap?.finished === 'fighting' && showDamageMeter && (
                <div
                  data-testid="conquest-live-damage-meter"
                  className="pointer-events-none absolute left-1.5 bottom-1.5 z-10 w-[148px] rounded-xl bg-[#2a1507]/84 border border-[#d4a254]/85 px-2 py-1.5 backdrop-blur-[1px]"
                >
                  <div className="text-[8.5px] font-black text-[#ffe478] mb-1">실시간 피해량</div>
                  <div className="space-y-1">
                    {(() => {
                      const maxD = Math.max(1, ...battleSnap.allies.map((a) => a.totalDmg));
                      return [...battleSnap.allies]
                        .sort((a, b) => b.totalDmg - a.totalDmg)
                        .slice(0, 3)
                        .map((a) => (
                          <div key={a.slot} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[8px] font-black text-[#fff5dc] leading-none">
                              <span className="truncate max-w-[72px]">{a.name}</span>
                              <span className="text-[#ffd95e] tabular-nums">{formatNum(a.totalDmg)}</span>
                            </div>
                            <div className="h-1 rounded-full bg-[#1a0d04] overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#f09b1d] to-[#ffe478]"
                                style={{ width: Math.max(6, Math.round((a.totalDmg / maxD) * 100)) + '%' }}
                              />
                            </div>
                          </div>
                        ));
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* v26 Comfortable 44px+ Mobile Touch Controls Bar (1배/2배속 · 자동/수동 · 피해량 · 건너뛰기) */}
            {battleSnap?.finished === 'fighting' && (
              <div className="grid grid-cols-4 gap-1.5 px-2.5 py-2 bg-[#4a2b12] border-b-2 border-[#6e4520]">
                <button
                  type="button"
                  data-testid="conquest-speed-btn"
                  onClick={() => {
                    sound.tap();
                    setBattleSpeed((sp) => (sp === 1 ? 2 : sp === 2 ? 3 : 1));
                  }}
                  className={
                    'min-h-[44px] rounded-xl border-2 text-[11px] font-black cursor-pointer active:scale-95 transition-all ' +
                    (battleSpeed === 3
                      ? 'bg-gradient-to-b from-[#ffd452] via-[#f29f18] to-[#c46806] border-[#fff5ba] text-[#2b1202] shadow-[0_0_12px_rgba(255,204,64,0.65)]'
                      : battleSpeed === 2
                      ? 'bg-[#5c3614] border-[#ffd95e] text-[#fff0a8]'
                      : 'bg-[#2e1808] border-[#ffd95e] text-[#ffe478]')
                  }
                >
                  {battleSpeed}배속
                </button>
                <button
                  type="button"
                  data-testid="conquest-auto-btn"
                  onClick={() => {
                    sound.tap();
                    setAutoSkill((a) => !a);
                  }}
                  className={
                    'min-h-[44px] rounded-xl border-2 text-[11px] font-black cursor-pointer active:scale-95 transition-transform ' +
                    (autoSkill
                      ? 'bg-[#1f7d38] border-[#7bf28a] text-white'
                      : 'bg-[#5c3614] border-[#ffd95e] text-[#ffe478]')
                  }
                >
                  {autoSkill ? '자동' : '수동'}
                </button>
                <button
                  type="button"
                  data-testid="conquest-damage-meter-toggle"
                  onClick={() => {
                    sound.tap();
                    setShowDamageMeter((v) => !v);
                  }}
                  className={
                    'min-h-[44px] rounded-xl border-2 text-[10.5px] font-black cursor-pointer active:scale-95 transition-transform ' +
                    (showDamageMeter
                      ? 'bg-[#6e4216] border-[#ffd95e] text-[#fff6dc]'
                      : 'bg-[#2e1808] border-[#9e723d] text-[#cbb698]')
                  }
                >
                  피해량
                </button>
                <button
                  type="button"
                  data-testid="conquest-skip-battle-btn"
                  onClick={handleSkipBattle}
                  className="min-h-[44px] rounded-xl ks-btn-gold text-[10.5px] font-black flex items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>건너뛰기</span>
                </button>
              </div>
            )}

            {/* Bottom Panel: Hero Rage Portraits (while fighting) OR Outcome & Damage Report */}
            <div className="p-3 bg-[#f7ead0] space-y-2.5">
              {battleSnap?.finished === 'fighting' ? (
                <>
                  <div className="flex items-center justify-between text-[10px] font-black text-[#5c3614]">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[#d98719]" />
                      {autoSkill ? '영웅 분노 게이지 (자동 발동)' : '수동 모드 · 빛나는 명장을 눌러 궁극기 발동!'}
                    </span>
                    <span>잔여 적장 {battleSnap.enemiesAlive}/5</span>
                  </div>
                  {!autoSkill && (() => {
                    const readySlots = battleSnap.allies.filter((u) => u.rage >= 100 && u.hpPct > 0);
                    if (readySlots.length < 2) return null;
                    return (
                      <button
                        type="button"
                        data-testid="conquest-cast-all-ult-btn"
                        onClick={() => {
                          readySlots.forEach((u) => handleManualSkillCast(u.slot));
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-[#ff7a1a] via-[#d9440f] to-[#9c2408] border-2 border-[#ffe885] text-[#fffbe6] text-[11px] font-black flex items-center justify-center gap-1.5 shadow-[0_3px_0_#591304,0_0_16px_rgba(255,180,36,0.65)] cursor-pointer active:scale-95 transition-transform animate-ks-ult-glow"
                      >
                        <Flame className="w-4 h-4 text-[#ffe885]" />
                        <span>전원 궁극기 일괄 발동 ({readySlots.length}명 준비!)</span>
                      </button>
                    );
                  })()}
                  <div className="grid grid-cols-5 gap-1.5 pt-1.5">
                    {battleSnap.allies.map((u) => {
                      const h = HEROES[u.heroId];
                      const ready = u.rage >= 100 && u.hpPct > 0;
                      return (
                        <button
                          key={u.slot}
                          type="button"
                          data-testid={`conquest-ult-btn-${u.slot}`}
                          data-ult-ready={ready ? 'true' : 'false'}
                          onClick={() => handleManualSkillCast(u.slot)}
                          className={
                            'relative min-h-[68px] rounded-xl p-1 border-2 flex flex-col items-center justify-center cursor-pointer transition-all active:scale-95 ' +
                            (ready
                              ? 'bg-gradient-to-b from-[#fff5ba] to-[#ffd257] border-[#f59e0b] animate-ks-ult-glow z-10'
                              : 'bg-[#fff9eb] border-[#c8a368]')
                          }
                        >
                          {ready && (
                            <span
                              data-testid={`conquest-ult-badge-${u.slot}`}
                              className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded-full bg-gradient-to-b from-[#ff5e1a] to-[#c92a0e] border border-[#fff2a6] text-[8px] font-black text-[#fffbe6] whitespace-nowrap shadow-md"
                            >
                              궁극기!
                            </span>
                          )}
                          <div className={'w-10 h-10 rounded-lg overflow-hidden border bg-[#e8d5ae] relative ' + (ready ? 'border-[#ffcf33] ring-2 ring-[#ffe478]' : 'border-[#a87c3d]')}>
                            {h && <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover object-top" />}
                            {u.hpPct <= 0 && <div className="absolute inset-0 bg-black/60" />}
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#361c08] mt-1 overflow-hidden">
                            <div className="h-full bg-[#35c458]" style={{ width: u.hpPct + '%' }} />
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#361c08] mt-0.5 overflow-hidden">
                            <div
                              className={ready ? 'h-full bg-gradient-to-r from-[#ff7a00] via-[#ffd95e] to-[#fff7b2]' : 'h-full bg-[#f5b422]'}
                              style={{ width: u.rage + '%' }}
                            />
                          </div>
                          <span className="text-[8px] font-black text-[#4a2b0f] mt-0.5">{SLOT_META[u.slot].shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                  {battleSnap.laneEvents.length > 0 && (
                    <div className="rounded-xl p-2 bg-[#efe0bf] border border-[#cfa868] space-y-0.5">
                      {battleSnap.laneEvents.slice(-2).map((ev, i) => (
                        <div key={i} className="text-[9.5px] font-bold text-[#4a2b0f] truncate">
                          {ev}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                /* v32 CELEBRATORY VICTORY / DEFEAT MVP RESULT CARD: 관문 돌파! / 전열 정비 필요 + TOP-3 DAMAGE + 1-TAP CTA */
                (() => {
                  const isVictory = battleSnap?.finished === 'victory';
                  const aliveCount = battleSnap ? battleSnap.allies.filter((u) => u.hpPct > 0).length : 0;
                  const starCount = !isVictory ? 0 : aliveCount >= 4 ? 3 : aliveCount >= 2 ? 2 : 1;
                  const sortedAllies = battleSnap
                    ? [...battleSnap.allies].sort((a, b) => b.totalDmg - a.totalDmg)
                    : [];
                  const totalTeamDmg = Math.max(1, sortedAllies.reduce((sum, u) => sum + u.totalDmg, 0));
                  const top3Allies = sortedAllies.slice(0, 3);
                  const mvpUnit = sortedAllies[0] || null;
                  const mvpHero = mvpUnit ? HEROES[mvpUnit.heroId] : null;
                  const mvpSharePct = mvpUnit ? Math.round((mvpUnit.totalDmg / totalTeamDmg) * 100) : 0;
                  const curStageDef =
                    activeBattle.mode === 'stage' && activeBattle.stageNum
                      ? CONQUEST_STAGES.find((s) => s.id === activeBattle.stageNum) || null
                      : null;
                  const followUpStage =
                    activeBattle.mode === 'stage' && activeBattle.stageNum
                      ? CONQUEST_STAGES.find((s) => s.id === activeBattle.stageNum! + 1) || null
                      : null;

                  return (
                    <div className="space-y-2.5 animate-ks-modal-pop" data-testid="conquest-result-overlay">
                      {/* Dramatic Golden '관문 돌파!' / Crimson '전열 정비 필요' Ribbon */}
                      <div
                        className={
                          'rounded-2xl p-3 text-center border-2 shadow-lg relative overflow-hidden ' +
                          (isVictory
                            ? 'bg-gradient-to-b from-[#a86a10] via-[#7a4808] to-[#4f2c04] border-[#ffe478] text-[#fff9e2]'
                            : 'bg-gradient-to-b from-[#a82c20] via-[#7d1c13] to-[#4f0f09] border-[#ffaba0] text-[#fff5f2]')
                        }
                      >
                        <div className="flex items-center justify-center gap-2 mb-1">
                          {[1, 2, 3].map((idx) => {
                            const lit = idx <= starCount;
                            return (
                              <Star
                                key={idx}
                                className={
                                  (idx === 2 ? 'w-7 h-7 -mt-1.5 ' : 'w-5 h-5 ') +
                                  (lit
                                    ? 'text-[#ffe45e] fill-[#ffe45e] drop-shadow-[0_2px_6px_rgba(255,217,74,0.85)] animate-ks-star-pop'
                                    : 'text-[#3b2212]/55 fill-[#2e1a0d]/45')
                                }
                                style={lit ? { animationDelay: (idx - 1) * 0.14 + 's' } : undefined}
                              />
                            );
                          })}
                        </div>
                        <div className="font-serif-kr text-xl font-black game-outline tracking-wide flex items-center justify-center gap-1.5">
                          {isVictory ? (
                            <Trophy className="w-5 h-5 text-[#ffe45e]" />
                          ) : (
                            <Flame className="w-5 h-5 text-[#ffab91]" />
                          )}
                          <span>{isVictory ? '관문 돌파!' : '전열 정비 필요'}</span>
                        </div>
                        <div className="text-[10px] font-bold text-[#ffe9b3] mt-0.5">
                          {isVictory
                            ? activeBattle.title + ' · 승전 달성'
                            : activeBattle.title + ' · 영웅 승급 후 다시 도전하세요'}
                        </div>
                        {arenaOutcome && (
                          <div className="text-[10.5px] font-black mt-1 text-[#fff2c2]">
                            순위 #{arenaOutcome.newRank}위 · 점수 +{arenaOutcome.points} · 경기장 주화 +{arenaOutcome.coins}
                          </div>
                        )}
                        {isVictory && curStageDef && (
                          <div className="flex items-center justify-center flex-wrap gap-1.5 mt-2 text-[10px] font-black">
                            <span className="px-2 py-0.5 rounded-full bg-black/30 border border-[#ffe478]/60 text-[#fff5cc]">
                              미곡 +{formatNum(curStageDef.rewardRice)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-black/30 border border-[#ffe478]/60 text-[#fff5cc]">
                              경험치 +{formatNum(curStageDef.rewardXp)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-black/30 border border-[#ffe478]/60 text-[#fff5cc]">
                              은병 +{formatNum(curStageDef.rewardEun)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* MVP Hero Highlight Card */}
                      {mvpUnit && mvpHero && (
                        <div
                          data-testid="conquest-mvp-card"
                          className="rounded-2xl p-2.5 bg-gradient-to-r from-[#fff8e1] via-[#fbf0cf] to-[#f4e0ae] border-2 border-[#e0a630] shadow-sm flex items-center gap-2.5"
                        >
                          <div className="relative w-13 h-13 rounded-xl bg-[#4a2b13] border-2 border-[#ffd95e] overflow-hidden shrink-0 shadow">
                            <AssetImg assetKey={mvpHero.assetKey} alt={mvpHero.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#d98a0c] to-[#a65f04] text-[#fff8dc] text-[9px] font-black shadow-sm">
                                최우수 명장
                              </span>
                              <span className="text-[13px] font-black text-[#2d1b0e] truncate">
                                {mvpHero.name}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-[#6e461d] mt-0.5">
                              최고 피해량{' '}
                              <strong className="text-[#a3380d] tabular-nums">{formatNum(mvpUnit.totalDmg)}</strong>
                              <span className="ml-1.5 text-[#8a5814] font-black">({mvpSharePct}%)</span>
                            </div>
                          </div>
                          <Trophy className="w-5 h-5 text-[#d98719] shrink-0" />
                        </div>
                      )}

                      {/* Top-3 Hero Damage Comparison Bars */}
                      {top3Allies.length > 0 && (
                        <div
                          data-testid="conquest-top3-damage"
                          className="rounded-xl p-2.5 bg-[#fff9eb] border border-[#cfa868] space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[10px] font-black text-[#4a2b0f]">
                            <span>상위 3명 피해량 비교</span>
                            <span className="text-[#8f4c06] tabular-nums">총 피해 {formatNum(totalTeamDmg)}</span>
                          </div>
                          {top3Allies.map((u, idx) => {
                            const maxD = Math.max(1, top3Allies[0].totalDmg);
                            const pct = Math.max(14, Math.round((u.totalDmg / maxD) * 100));
                            const rankBadge =
                              idx === 0
                                ? 'bg-[#d98a0c] text-[#fff8dc]'
                                : idx === 1
                                ? 'bg-[#7d6852] text-[#fff7e6]'
                                : 'bg-[#8c5228] text-[#fff0d9]';
                            return (
                              <div key={u.slot} className="flex items-center gap-2 text-[9.5px] font-black">
                                <span className={'px-1.5 py-0.5 rounded text-[8.5px] font-black shrink-0 ' + rankBadge}>
                                  {idx + 1}위
                                </span>
                                <span className="w-14 text-[#3b200a] truncate">{u.name}</span>
                                <div className="flex-1 h-2.5 rounded-full bg-[#e8d5ae] overflow-hidden border border-[#d6ba84]">
                                  <div
                                    className={
                                      idx === 0
                                        ? 'h-full bg-gradient-to-r from-[#d97706] to-[#ffd452]'
                                        : 'h-full bg-gradient-to-r from-[#b8732a] to-[#e6b35c]'
                                    }
                                    style={{ width: pct + '%' }}
                                  />
                                </div>
                                <span className="w-12 text-right text-[#8f4c06] tabular-nums">{formatNum(u.totalDmg)}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* 44px+ One-Thumb Action Row */}
                      {isVictory ? (
                        <div className="flex gap-2">
                          {followUpStage && (
                            <button
                              type="button"
                              data-testid="conquest-next-stage-btn"
                              onClick={() => {
                                sound.drum();
                                setActiveBattle({
                                  mode: 'stage',
                                  stageNum: followUpStage.id,
                                  title: '제 ' + followUpStage.id + ' 관문 · ' + followUpStage.name,
                                  enemyName: followUpStage.enemyName,
                                  enemyPower: followUpStage.power,
                                  onWin: () =>
                                    onStageWin(
                                      followUpStage.id,
                                      followUpStage.rewardRice,
                                      followUpStage.rewardXp,
                                      followUpStage.rewardEun
                                    ),
                                });
                              }}
                              className="flex-1 min-h-[46px] py-2.5 px-3 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-lg"
                            >
                              <Swords className="w-4 h-4 text-[#4a2304]" />
                              <span>다음 관문 즉시 도전 (제 {followUpStage.id} 관문)</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveBattle(null)}
                            className={
                              (followUpStage ? 'px-4 ' : 'flex-1 ') +
                              'min-h-[46px] py-2.5 rounded-xl ks-btn-green text-xs font-black cursor-pointer active:scale-95'
                            }
                          >
                            확인
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          {onNavigateToHeroes && (
                            <button
                              type="button"
                              data-testid="conquest-goto-heroes-btn"
                              onClick={() => {
                                sound.tap();
                                setActiveBattle(null);
                                onNavigateToHeroes();
                              }}
                              className="flex-1 min-h-[46px] py-2.5 px-3 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-lg"
                            >
                              <Sparkles className="w-4 h-4 text-[#4a2304]" />
                              <span>영웅 강화하러 가기</span>
                            </button>
                          )}
                          <button
                            type="button"
                            data-testid="conquest-retry-stage-btn"
                            onClick={() => {
                              sound.drum();
                              setActiveBattle({ ...activeBattle });
                            }}
                            className="px-4 min-h-[46px] py-2.5 rounded-xl ks-btn-green text-xs font-black cursor-pointer active:scale-95"
                          >
                            재도전
                          </button>
                        </div>
                      )}                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* IDLE LOOT CHEST MODAL */}
      {showIdleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] ks-wood-frame rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-4 py-2.5 bg-gradient-to-b from-[#6b3f1a] to-[#44240b] border-b-2 border-[#c89643] flex items-center justify-between">
              <span className="text-xs font-black text-[#ffe478] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                정벌 방치 보상 상자
              </span>
              <button
                onClick={() => setShowIdleModal(false)}
                className="w-7 h-7 rounded-full ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-[#ffe478]" />
              </button>
            </div>
            <div className="p-4 bg-[#f7ead0] space-y-3 text-center">
              <div className="text-[11px] font-bold text-[#6e4d2e]">
                누적 시간: {formatIdleTime(idleSec)} ({idleFillPct}%)
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-black text-[#3b200a]">
                <div className="rounded-xl p-2 bg-[#fff9eb] border border-[#cfa868]">미곡 +{formatNum(idleRice)}</div>
                <div className="rounded-xl p-2 bg-[#fff9eb] border border-[#cfa868]">목재 +{formatNum(idleWood)}</div>
                <div className="rounded-xl p-2 bg-[#fff9eb] border border-[#cfa868]">경험서 +{idleXpBooks}</div>
                <div className="rounded-xl p-2 bg-[#fff9eb] border border-[#cfa868]">은병 +{idleEun}</div>
              </div>
              <button
                onClick={() => {
                  onClaimIdle(idleRice, idleWood, idleXpBooks, idleEun);
                  setIdleSec(0);
                  setShowIdleModal(false);
                  setIdleBurstToast('방치 보상 수령! 미곡 +' + formatNum(idleRice) + ' · 은병 +' + idleEun);
                  window.setTimeout(() => setIdleBurstToast(null), 2400);
                }}
                className="w-full py-2.5 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>보상 일괄 수령</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
