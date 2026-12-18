import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Gift, Shield, Sparkles, Swords, Timer, Trophy, X } from 'lucide-react';
import { getCanvasImage, preloadBattleAssets } from '../assets';
import { HEROES, formatNum, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

export type DefenseMode = 'standard' | 'tiger' | 'waegu';

interface WaveDefenseCanvasProps {
  state: GameState;
  mode?: DefenseMode;
  onClose: () => void;
  onVictory: (waveNum: number, kills: number, bonusRice?: number, bonusEun?: number) => void;
  onTigerFinish?: (totalDamage: number) => void;
  onWaeguVictory?: (kills: number, bonusRice?: number, bonusEun?: number) => void;
}

interface EnemyEntity {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  atk: number;
  isBoss: boolean;
  spriteKey: string;
  hitFlash: number;
  slowTimer: number;
  attackCd: number;
  aoeCd: number;
}

interface AoETelegraph {
  id: number;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
}

interface LootOrb {
  id: number;
  x: number;
  y: number;
  kind: 'eunbyeong' | 'rice';
  value: number;
  life: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  scale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export const WaveDefenseCanvas: React.FC<WaveDefenseCanvasProps> = ({
  state,
  mode = 'standard',
  onClose,
  onVictory,
  onTigerFinish,
  onWaeguVictory,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [waveNum, setWaveNum] = useState(state.defenseWave);
  const [speed2x, setSpeed2x] = useState(false);
  const [autoSkill, setAutoSkill] = useState(false);
  const [wallHp, setWallHp] = useState(100);
  const [maxWallHp, setMaxWallHp] = useState(100);
  const [kills, setKills] = useState(0);
  const [totalEnemies, setTotalEnemies] = useState(12);
  const [tigerDmg, setTigerDmg] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [orbLoot, setOrbLoot] = useState({ rice: 0, eunbyeong: 0 });
  const [chestOpened, setChestOpened] = useState(false);
  const [result, setResult] = useState<'playing' | 'victory' | 'defeat'>('playing');
  const [rages, setRages] = useState<Record<string, number>>({});
  const [skillBanner, setSkillBanner] = useState<string | null>(null);
  const [bossBanner, setBossBanner] = useState<string | null>(null);

  const squadIds = state.squad.slice(0, 5);
  const speedRef = useRef(speed2x);
  const autoRef = useRef(autoSkill);
  speedRef.current = speed2x;
  autoRef.current = autoSkill;

  // Virtual joystick state for one-thumb Commander movement
  const joyRef = useRef<{
    active: boolean;
    pointerId: number | null;
    ox: number;
    oy: number;
    cx: number;
    cy: number;
    dx: number;
    dy: number;
  }>({
    active: false,
    pointerId: null,
    ox: 0,
    oy: 0,
    cx: 0,
    cy: 0,
    dx: 0,
    dy: 0,
  });

  const simRef = useRef<{
    enemies: EnemyEntity[];
    telegraphs: AoETelegraph[];
    orbs: LootOrb[];
    projectiles: Projectile[];
    texts: FloatText[];
    particles: Particle[];
    cmd: { x: number; y: number; fireCd: number; stunTimer: number; facing: number };
    wallHp: number;
    maxWallHp: number;
    spawned: number;
    totalToSpawn: number;
    spawnTimer: number;
    kills: number;
    tigerDmg: number;
    timeLeft: number;
    orbRice: number;
    orbEun: number;
    fireTimer: number;
    shake: number;
    rages: Record<string, number>;
    ended: boolean;
    nextId: number;
  }>({
    enemies: [],
    telegraphs: [],
    orbs: [],
    projectiles: [],
    texts: [],
    particles: [],
    cmd: { x: 180, y: 270, fireCd: 0, stunTimer: 0, facing: 1 },
    wallHp: 1000,
    maxWallHp: 1000,
    spawned: 0,
    totalToSpawn: 12,
    spawnTimer: 0.4,
    kills: 0,
    tigerDmg: 0,
    timeLeft: 30,
    orbRice: 0,
    orbEun: 0,
    fireTimer: 0,
    shake: 0,
    rages: {},
    ended: false,
    nextId: 1,
  });

  const showBossAlert = (text: string) => {
    sound.drum();
    setBossBanner(text);
    window.setTimeout(() => setBossBanner(null), 2400);
  };

  const triggerHeroSkill = (heroId: string) => {
    const sim = simRef.current;
    if (sim.ended) return;
    if ((sim.rages[heroId] || 0) < 100) return;
    const def = HEROES[heroId];
    if (!def) return;
    const stats = getHeroStats(heroId, state);
    const dmg = Math.round(stats.atk * def.conquestSkill.multiplier * (1 + (state.tech.mil_gunpowder || 0) * 0.12));

    sim.rages[heroId] = 0;
    sim.shake = 12;
    setSkillBanner(`${def.name} · ${def.conquestSkill.name}!`);
    window.setTimeout(() => setSkillBanner(null), 1500);

    if (def.conquestSkill.effect === 'cannon_barrage') sound.cannon();
    else if (def.conquestSkill.effect === 'aoe_arrows' || def.conquestSkill.effect === 'rapid_shot') sound.bow();
    else sound.skill();

    if (def.conquestSkill.effect === 'heal_buff') {
      sim.wallHp = Math.min(sim.maxWallHp, sim.wallHp + Math.round(sim.maxWallHp * 0.22));
      sim.texts.push({ x: 180, y: 155, text: '성벽 회복 +22%!', color: '#7fe0c5', life: 1.2, scale: 1.2 });
    }

    sim.enemies.forEach((en) => {
      en.hp -= dmg;
      en.hitFlash = 0.22;
      if (mode === 'tiger') sim.tigerDmg += dmg;
      if (def.conquestSkill.effect === 'aoe_arrows') en.slowTimer = 3.0;
      if (
        (def.conquestSkill.effect === 'slash_burst' || def.conquestSkill.effect === 'cavalry_charge') &&
        !en.isBoss
      ) {
        en.y = Math.min(580, en.y + 42);
      }
      sim.texts.push({
        x: en.x + (Math.random() - 0.5) * 20,
        y: en.y - 24,
        text: `-${dmg}`,
        color: '#ffcf54',
        life: 0.9,
        scale: 1.25,
      });
      for (let i = 0; i < 7; i++) {
        sim.particles.push({
          x: en.x,
          y: en.y,
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          color: def.conquestSkill.effect === 'cannon_barrage' ? '#ff7b3b' : '#ffe082',
          size: 3 + Math.random() * 3,
          life: 0.45 + Math.random() * 0.25,
        });
      }
    });
  };

  // Pointer handlers for one-thumb virtual joystick
  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 360,
      y: ((e.clientY - rect.top) / rect.height) * 640,
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.ended) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasCoords(e);
    joyRef.current = {
      active: true,
      pointerId: e.pointerId,
      ox: pt.x,
      oy: pt.y,
      cx: pt.x,
      cy: pt.y,
      dx: 0,
      dy: 0,
    };
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const joy = joyRef.current;
    if (!joy.active || joy.pointerId !== e.pointerId) return;
    const pt = toCanvasCoords(e);
    const vx = pt.x - joy.ox;
    const vy = pt.y - joy.oy;
    const dist = Math.hypot(vx, vy);
    const maxR = 42;
    const clamped = Math.min(dist, maxR);
    const nx = dist > 2 ? vx / dist : 0;
    const ny = dist > 2 ? vy / dist : 0;
    joy.cx = joy.ox + nx * clamped;
    joy.cy = joy.oy + ny * clamped;
    joy.dx = nx * (clamped / maxR);
    joy.dy = ny * (clamped / maxR);
  };

  const handleCanvasUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (joyRef.current.pointerId === e.pointerId) {
      joyRef.current.active = false;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  useEffect(() => {
    preloadBattleAssets();
    const watchLv = state.buildings.watchtower.level;
    const wallMax = 900 + watchLv * 320 + (state.activeBuffs.wall_fortify ? 350 : 0);
    const totalToSpawn = mode === 'tiger' ? 1 : mode === 'waegu' ? 14 : 10 + waveNum * 3;
    const initRages: Record<string, number> = {};
    squadIds.forEach((id) => {
      initRages[id] = 35;
    });

    simRef.current = {
      enemies: [],
      telegraphs: [],
      orbs: [],
      projectiles: [],
      texts: [],
      particles: [],
      cmd: { x: 180, y: 270, fireCd: 0, stunTimer: 0, facing: 1 },
      wallHp: wallMax,
      maxWallHp: wallMax,
      spawned: 0,
      totalToSpawn,
      spawnTimer: 0.35,
      kills: 0,
      tigerDmg: 0,
      timeLeft: 30,
      orbRice: 0,
      orbEun: 0,
      fireTimer: 0,
      shake: 0,
      rages: initRages,
      ended: false,
      nextId: 1,
    };

    setWallHp(wallMax);
    setMaxWallHp(wallMax);
    setKills(0);
    setTigerDmg(0);
    setTimeLeft(30);
    setOrbLoot({ rice: 0, eunbyeong: 0 });
    setChestOpened(false);
    setTotalEnemies(totalToSpawn);
    setResult('playing');
    setRages({ ...initRages });

    if (mode === 'tiger') {
      // Spawn Baekdusan Great Tiger immediately!
      simRef.current.spawned = 1;
      simRef.current.enemies.push({
        id: simRef.current.nextId++,
        x: 180,
        y: 480,
        hp: 999999,
        maxHp: 999999,
        speed: 22,
        atk: 42,
        isBoss: true,
        spriteKey: 'unit_boss_tiger',
        hitFlash: 0,
        slowTimer: 0,
        attackCd: 0.6,
        aoeCd: 2.2,
      });
      showBossAlert('백두산 대호 출현!');
    }

    const totalHeroAtk = squadIds.reduce((acc, id) => acc + getHeroStats(id, state).atk, 0);
    const archerBonus = 1 + (state.tech.mil_archery || 0) * 0.1 + (state.activeBuffs.atk_boost ? 0.2 : 0);
    const arrowDmg = Math.round((26 + watchLv * 14 + totalHeroAtk * 0.08) * archerBonus);
    const cmdDmg = Math.round(arrowDmg * 1.35);

    let animId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const loop = (ts: number) => {
      const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const dt = rawDt * (speedRef.current ? 1.85 : 1);
      const sim = simRef.current;

      if (!sim.ended) {
        // Tiger Hunt 30s countdown
        if (mode === 'tiger') {
          sim.timeLeft = Math.max(0, sim.timeLeft - rawDt);
          if (sim.timeLeft <= 0) {
            sim.ended = true;
            setTigerDmg(sim.tigerDmg);
            setOrbLoot({ rice: sim.orbRice, eunbyeong: sim.orbEun });
            setResult('victory');
            onTigerFinish?.(sim.tigerDmg);
          }
        }

        // 1. Spawn enemies (standard & waegu modes)
        if (mode !== 'tiger' && sim.spawned < sim.totalToSpawn) {
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            const isBoss = sim.spawned === sim.totalToSpawn - 1;
            const baseHp =
              mode === 'waegu'
                ? 110 + state.defenseWave * 35
                : 75 + waveNum * 38;
            const spriteKey =
              mode === 'waegu'
                ? 'unit_enemy_waegu'
                : isBoss
                ? 'unit_enemy_boss'
                : 'unit_enemy_khitan';
            sim.enemies.push({
              id: sim.nextId++,
              x: 48 + Math.random() * 264,
              y: 625,
              hp: isBoss ? baseHp * 4.4 : baseHp,
              maxHp: isBoss ? baseHp * 4.4 : baseHp,
              speed: isBoss ? 30 : (mode === 'waegu' ? 54 : 44) + Math.random() * 14 + Math.min(18, waveNum * 2),
              atk: isBoss ? 36 + waveNum * 7 : 12 + waveNum * 3,
              isBoss,
              spriteKey,
              hitFlash: 0,
              slowTimer: 0,
              attackCd: 0.4,
              aoeCd: isBoss ? 2.6 : 99,
            });
            if (isBoss) {
              showBossAlert(mode === 'waegu' ? '왜구 대두목 상륙!' : '거란 대장 출현!');
            }
            sim.spawned++;
            sim.spawnTimer = Math.max(0.32, 1.05 - waveNum * 0.05);
          }
        }

        // 2. Commander (성주/강감찬) Movement via Virtual Joystick
        if (sim.cmd.stunTimer > 0) {
          sim.cmd.stunTimer = Math.max(0, sim.cmd.stunTimer - dt);
        }
        const moveSpd = sim.cmd.stunTimer > 0 ? 55 : 152;
        const joy = joyRef.current;
        if (joy.active && (Math.abs(joy.dx) > 0.04 || Math.abs(joy.dy) > 0.04)) {
          sim.cmd.x = Math.max(30, Math.min(330, sim.cmd.x + joy.dx * moveSpd * dt));
          sim.cmd.y = Math.max(176, Math.min(545, sim.cmd.y + joy.dy * moveSpd * dt));
          if (Math.abs(joy.dx) > 0.1) sim.cmd.facing = joy.dx < 0 ? -1 : 1;
        }

        // Commander Auto-Fire at closest enemy within 170px
        sim.cmd.fireCd -= dt;
        if (sim.cmd.fireCd <= 0 && sim.enemies.length > 0) {
          let closest: EnemyEntity | null = null;
          let bestDist = 175;
          for (const en of sim.enemies) {
            if (en.hp <= 0) continue;
            const d = Math.hypot(en.x - sim.cmd.x, en.y - sim.cmd.y);
            if (d < bestDist) {
              bestDist = d;
              closest = en;
            }
          }
          if (closest) {
            sim.cmd.fireCd = 0.34;
            const dx = closest.x - sim.cmd.x;
            const dy = closest.y - sim.cmd.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            sim.projectiles.push({
              x: sim.cmd.x,
              y: sim.cmd.y - 6,
              vx: (dx / dist) * 480,
              vy: (dy / dist) * 480,
              color: '#7fe0c5',
              size: 4.5,
              life: Math.min(0.45, dist / 480 + 0.04),
            });
            closest.hp -= cmdDmg;
            closest.hitFlash = 0.12;
            if (mode === 'tiger') {
              sim.tigerDmg += cmdDmg;
              if (Math.random() < 0.22) {
                sim.orbs.push({
                  id: sim.nextId++,
                  x: closest.x + (Math.random() - 0.5) * 90,
                  y: Math.max(190, Math.min(520, closest.y + (Math.random() - 0.5) * 90)),
                  kind: Math.random() < 0.5 ? 'eunbyeong' : 'rice',
                  value: Math.random() < 0.5 ? 12 : 45,
                  life: 9,
                });
              }
            }
            sim.texts.push({
              x: closest.x + (Math.random() - 0.5) * 14,
              y: closest.y - 18,
              text: `-${cmdDmg}`,
              color: '#9be8d2',
              life: 0.5,
              scale: 0.95,
            });
            squadIds.forEach((id) => {
              sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + 4.5);
            });
          }
        }

        // 3. Wall Archers Auto-Fire
        sim.fireTimer -= dt;
        if (sim.fireTimer <= 0 && sim.enemies.length > 0) {
          sim.fireTimer = Math.max(0.24, 0.55 - watchLv * 0.03);
          const targets = [...sim.enemies].sort((a, b) => a.y - b.y).slice(0, 2);
          targets.forEach((target, idx) => {
            const sx = idx === 0 ? 115 : 245;
            const sy = 148;
            const dx = target.x - sx;
            const dy = target.y - sy;
            const dist = Math.max(1, Math.hypot(dx, dy));
            sim.projectiles.push({
              x: sx,
              y: sy,
              vx: (dx / dist) * 440,
              vy: (dy / dist) * 440,
              color: '#ffe082',
              size: 3.5,
              life: Math.min(0.85, dist / 440 + 0.05),
            });
            target.hp -= arrowDmg;
            target.hitFlash = 0.1;
            if (mode === 'tiger') sim.tigerDmg += arrowDmg;
            sim.texts.push({
              x: target.x + (Math.random() - 0.5) * 14,
              y: target.y - 18,
              text: `-${arrowDmg}`,
              color: '#fff6d6',
              life: 0.55,
              scale: 0.85,
            });
          });
          squadIds.forEach((id) => {
            sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + 6.5);
          });
        }

        // Auto skill if toggled
        if (autoRef.current) {
          for (const id of squadIds) {
            if ((sim.rages[id] || 0) >= 100) {
              triggerHeroSkill(id);
              break;
            }
          }
        }

        // 4. Update Enemies + Boss Red AoE Telegraphs
        const alive: EnemyEntity[] = [];
        for (const en of sim.enemies) {
          if (en.hp <= 0 && mode !== 'tiger') {
            sim.kills++;
            // Drop collectible orb!
            sim.orbs.push({
              id: sim.nextId++,
              x: Math.max(36, Math.min(324, en.x)),
              y: Math.max(185, Math.min(535, en.y)),
              kind: en.isBoss || Math.random() < 0.45 ? 'eunbyeong' : 'rice',
              value: en.isBoss ? 35 : Math.random() < 0.45 ? 10 : 40,
              life: 10,
            });
            for (let i = 0; i < (en.isBoss ? 18 : 7); i++) {
              sim.particles.push({
                x: en.x,
                y: en.y,
                vx: (Math.random() - 0.5) * 130,
                vy: (Math.random() - 0.5) * 130,
                color: en.isBoss ? '#ff7b54' : '#f0c96e',
                size: 3 + Math.random() * 2.5,
                life: 0.45,
              });
            }
            squadIds.forEach((id) => {
              sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + 7);
            });
            continue;
          }

          if (en.hitFlash > 0) en.hitFlash -= dt;
          if (en.slowTimer > 0) en.slowTimer -= dt;
          const spd = en.slowTimer > 0 ? en.speed * 0.45 : en.speed;

          if (mode === 'tiger') {
            // Tiger prowls smoothly in the arena center
            const targetX = 180 + Math.sin(ts * 0.0012) * 85;
            const targetY = 390 + Math.cos(ts * 0.0016) * 45;
            en.x += (targetX - en.x) * dt * 1.4;
            en.y += (targetY - en.y) * dt * 1.4;
          } else if (en.y > 186) {
            en.y -= spd * dt;
          } else {
            en.attackCd -= dt;
            if (en.attackCd <= 0) {
              en.attackCd = 1.0;
              sim.wallHp = Math.max(0, sim.wallHp - en.atk);
              sim.shake = 5;
              sim.texts.push({
                x: en.x,
                y: 162,
                text: `성벽 -${en.atk}`,
                color: '#ff6b5e',
                life: 0.7,
                scale: 0.9,
              });
            }
          }

          // Boss Red AoE Telegraph casting!
          if (en.isBoss) {
            en.aoeCd -= dt;
            if (en.aoeCd <= 0) {
              en.aoeCd = mode === 'tiger' ? 3.4 : 4.4;
              sim.telegraphs.push({
                id: sim.nextId++,
                x: Math.max(55, Math.min(305, sim.cmd.x + (Math.random() - 0.5) * 28)),
                y: Math.max(200, Math.min(510, sim.cmd.y + (Math.random() - 0.5) * 28)),
                radius: 56,
                timer: 1.55,
                maxTimer: 1.55,
              });
            }
          }

          alive.push(en);
        }
        sim.enemies = alive;

        // 5. Update Boss AoE Telegraphs
        const activeTele: AoETelegraph[] = [];
        for (const tg of sim.telegraphs) {
          tg.timer -= dt;
          if (tg.timer <= 0) {
            sound.cannon();
            sim.shake = 10;
            for (let i = 0; i < 14; i++) {
              const ang = (Math.PI * 2 * i) / 14;
              sim.particles.push({
                x: tg.x + Math.cos(ang) * 12,
                y: tg.y + Math.sin(ang) * 12,
                vx: Math.cos(ang) * 110,
                vy: Math.sin(ang) * 110,
                color: '#ff5247',
                size: 4,
                life: 0.45,
              });
            }
            const distCmd = Math.hypot(sim.cmd.x - tg.x, sim.cmd.y - tg.y);
            if (distCmd <= tg.radius) {
              sim.cmd.stunTimer = 0.75;
              sim.wallHp = Math.max(0, sim.wallHp - 35);
              sim.texts.push({ x: sim.cmd.x, y: sim.cmd.y - 26, text: '강타 피격!', color: '#ff6b5e', life: 0.9, scale: 1.15 });
            } else {
              sim.texts.push({ x: sim.cmd.x, y: sim.cmd.y - 26, text: '회피 성공! +분노', color: '#7fe0c5', life: 0.95, scale: 1.1 });
              squadIds.forEach((id) => {
                sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + 12);
              });
            }
          } else {
            activeTele.push(tg);
          }
        }
        sim.telegraphs = activeTele;

        // 6. Update Collectible Orbs (magnetic pickup by Commander)
        const activeOrbs: LootOrb[] = [];
        for (const orb of sim.orbs) {
          orb.life -= dt;
          if (orb.life <= 0) continue;
          const dx = sim.cmd.x - orb.x;
          const dy = sim.cmd.y - orb.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 62) {
            orb.x += (dx / Math.max(1, dist)) * 240 * dt;
            orb.y += (dy / Math.max(1, dist)) * 240 * dt;
          }
          if (dist < 22) {
            sound.coin();
            if (orb.kind === 'eunbyeong') {
              sim.orbEun += orb.value;
              sim.texts.push({ x: sim.cmd.x, y: sim.cmd.y - 22, text: `+은병 ${orb.value}`, color: '#ffe18c', life: 0.8, scale: 0.95 });
            } else {
              sim.orbRice += orb.value;
              sim.texts.push({ x: sim.cmd.x, y: sim.cmd.y - 22, text: `+미곡 ${orb.value}`, color: '#9be8d2', life: 0.8, scale: 0.95 });
            }
            squadIds.forEach((id) => {
              sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + 6);
            });
            continue;
          }
          activeOrbs.push(orb);
        }
        sim.orbs = activeOrbs;

        // 7. Update Projectiles, Particles, Floating Texts
        sim.projectiles = sim.projectiles.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          return p.life > 0;
        });

        sim.particles = sim.particles.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          return p.life > 0;
        });

        sim.texts = sim.texts.filter((t) => {
          t.y -= 28 * dt;
          t.life -= dt;
          return t.life > 0;
        });

        if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - 35 * dt);

        // 8. Check Win / Loss (standard & waegu)
        if (sim.wallHp <= 0) {
          sim.ended = true;
          sound.drum();
          setWallHp(0);
          setResult('defeat');
        } else if (mode !== 'tiger' && sim.spawned >= sim.totalToSpawn && sim.enemies.length === 0) {
          sim.ended = true;
          sound.victory();
          setKills(sim.kills);
          setOrbLoot({ rice: sim.orbRice, eunbyeong: sim.orbEun });
          setResult('victory');
          if (mode === 'waegu') {
            onWaeguVictory?.(sim.kills, sim.orbRice, sim.orbEun);
          } else {
            onVictory(waveNum, sim.kills, sim.orbRice, sim.orbEun);
          }
        }

        // Sync React HUD at ~10Hz
        uiSyncAccum += rawDt;
        if (uiSyncAccum >= 0.1) {
          uiSyncAccum = 0;
          setWallHp(Math.ceil(sim.wallHp));
          setKills(sim.kills);
          setTigerDmg(sim.tigerDmg);
          setTimeLeft(Math.ceil(sim.timeLeft));
          setOrbLoot({ rice: sim.orbRice, eunbyeong: sim.orbEun });
          setRages({ ...sim.rages });
        }
      }

      // ================= RENDER 60FPS CANVAS =================
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (sim.shake > 0.5) {
            ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
          }

          // Background road
          const bg = getCanvasImage('bg_conquest_valley');
          if (bg) {
            ctx.drawImage(bg, 0, 0, 360, 640);
          } else {
            ctx.fillStyle = '#251e16';
            ctx.fillRect(0, 0, 360, 640);
          }

          // Stone Wall line
          ctx.fillStyle = 'rgba(20, 14, 9, 0.45)';
          ctx.fillRect(0, 148, 360, 14);
          ctx.strokeStyle = 'rgba(230, 184, 92, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 162);
          ctx.lineTo(360, 162);
          ctx.stroke();

          // Watchtower & Defenders on Wall
          const towerImg = getCanvasImage('building_watchtower');
          if (towerImg) ctx.drawImage(towerImg, 134, 72, 92, 92);
          const archerImg = getCanvasImage('unit_archer');
          if (archerImg) {
            ctx.drawImage(archerImg, 78, 114, 46, 46);
            ctx.drawImage(archerImg, 236, 114, 46, 46);
          }

          // Red Boss AoE Telegraph Zones (drawn on ground)
          for (const tg of sim.telegraphs) {
            const fillPct = 1 - tg.timer / tg.maxTimer;
            ctx.save();
            ctx.beginPath();
            ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#ff5247';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(tg.x, tg.y, tg.radius * fillPct, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.38)';
            ctx.fill();

            ctx.font = '900 10px "Noto Sans KR", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffe4e1';
            ctx.fillText('⚠ 회피!', tg.x, tg.y + 4);
            ctx.restore();
          }

          // Collectible Orbs on ground
          const riceIcon = getCanvasImage('icon_rice');
          const eunIcon = getCanvasImage('icon_eunbyeong');
          for (const orb of sim.orbs) {
            const bob = Math.sin(ts * 0.008 + orb.id) * 3;
            ctx.save();
            ctx.beginPath();
            ctx.arc(orb.x, orb.y + bob, 11, 0, Math.PI * 2);
            ctx.fillStyle = orb.kind === 'eunbyeong' ? 'rgba(240, 201, 110, 0.35)' : 'rgba(127, 224, 197, 0.35)';
            ctx.fill();
            const ic = orb.kind === 'eunbyeong' ? eunIcon : riceIcon;
            if (ic) {
              ctx.drawImage(ic, orb.x - 10, orb.y - 10 + bob, 20, 20);
            } else {
              ctx.fillStyle = orb.kind === 'eunbyeong' ? '#ffd873' : '#7fe0c5';
              ctx.beginPath();
              ctx.arc(orb.x, orb.y + bob, 6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Enemies (sorted by Y for 2.5D depth)
          const sortedEnemies = [...sim.enemies].sort((a, b) => a.y - b.y);
          for (const en of sortedEnemies) {
            const sz = mode === 'tiger' ? 112 : en.isBoss ? 80 : 52;
            const sprite = getCanvasImage(en.spriteKey);

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(en.x, en.y + sz * 0.34, sz * 0.34, sz * 0.13, 0, 0, Math.PI * 2);
            ctx.fill();

            if (sprite) {
              ctx.save();
              if (en.hitFlash > 0) ctx.filter = 'brightness(1.85)';
              ctx.drawImage(sprite, en.x - sz / 2, en.y - sz / 2, sz, sz);
              ctx.restore();
            } else {
              ctx.fillStyle = en.isBoss ? '#d9483b' : '#b84237';
              ctx.beginPath();
              ctx.arc(en.x, en.y, sz * 0.32, 0, Math.PI * 2);
              ctx.fill();
            }

            // HP Bar (hidden for infinite-HP Tiger challenge, shown as boss tag)
            if (mode !== 'tiger') {
              const bw = en.isBoss ? 66 : 36;
              const pct = Math.max(0, en.hp / en.maxHp);
              ctx.fillStyle = 'rgba(0,0,0,0.75)';
              ctx.fillRect(en.x - bw / 2, en.y - sz / 2 - 8, bw, 5);
              ctx.fillStyle = en.isBoss ? '#ff7b54' : '#ef4444';
              ctx.fillRect(en.x - bw / 2, en.y - sz / 2 - 8, bw * pct, 5);
            }
          }

          // Playable Commander (성주 / 강감찬)
          const cmd = sim.cmd;
          ctx.save();
          // Subtle auto-fire range ring
          ctx.beginPath();
          ctx.arc(cmd.x, cmd.y, 26, 0, Math.PI * 2);
          ctx.strokeStyle = cmd.stunTimer > 0 ? 'rgba(255, 107, 94, 0.85)' : 'rgba(127, 224, 197, 0.65)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(cmd.x, cmd.y + 20, 18, 7, 0, 0, Math.PI * 2);
          ctx.fill();

          // Circular hero portrait medallion
          const cmdImg = getCanvasImage('hero_gang_gamchan');
          ctx.save();
          ctx.beginPath();
          ctx.arc(cmd.x, cmd.y, 20, 0, Math.PI * 2);
          ctx.clip();
          if (cmdImg) {
            ctx.drawImage(cmdImg, cmd.x - 20, cmd.y - 20, 40, 40);
          } else {
            ctx.fillStyle = '#e6b85c';
            ctx.fillRect(cmd.x - 20, cmd.y - 20, 40, 40);
          }
          ctx.restore();

          // Gold border around Commander
          ctx.beginPath();
          ctx.arc(cmd.x, cmd.y, 20, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffe18c';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // "성주" badge
          ctx.fillStyle = 'rgba(20, 14, 9, 0.88)';
          ctx.fillRect(cmd.x - 16, cmd.y - 33, 32, 12);
          ctx.font = '900 9px "Noto Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffe6a3';
          ctx.fillText('성주', cmd.x, cmd.y - 24);
          ctx.restore();

          // Projectiles
          for (const p of sim.projectiles) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
            ctx.stroke();
          }

          // Particles
          for (const pt of sim.particles) {
            ctx.globalAlpha = Math.max(0, pt.life * 2);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Floating damage & loot texts
          for (const t of sim.texts) {
            ctx.font = `900 ${Math.round(13 * t.scale)}px "Noto Sans KR", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.85)';
            ctx.lineWidth = 3;
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, t.x, t.y);
          }

          // Virtual Joystick Visual (when dragging)
          if (joyRef.current.active) {
            const j = joyRef.current;
            ctx.save();
            ctx.beginPath();
            ctx.arc(j.ox, j.oy, 42, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(230, 184, 92, 0.14)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 225, 140, 0.65)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(j.cx, j.cy, 18, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(240, 201, 110, 0.72)';
            ctx.fill();
            ctx.strokeStyle = '#fff3d1';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [waveNum, mode]);

  const wallPct = Math.max(0, Math.min(100, (wallHp / Math.max(1, maxWallHp)) * 100));

  return (
    <div className="absolute inset-0 z-50 bg-[#0d0a07] flex flex-col">
      {/* Top Defense HUD */}
      <div
        className="relative z-20 flex items-center justify-between px-3 pb-2 bg-gradient-to-b from-black/90 to-black/40 border-b border-[#e6b85c]/40"
        style={{ paddingTop: 'calc(var(--sat) + 8px)' }}
      >
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-[#9e271e] border border-[#ff978c]/60 text-[11px] font-black text-white flex items-center gap-1">
            <Swords className="w-3.5 h-3.5" />
            {mode === 'tiger' ? '호랑이 사냥' : mode === 'waegu' ? '왜구의 보복' : `Wave ${waveNum}`}
          </span>
          {mode === 'tiger' ? (
            <div className="flex flex-col">
              <div className="flex items-center gap-1 text-[10px] font-black text-[#ffe6a3]">
                <Timer className="w-3 h-3 text-[#ff7b54]" />
                <span>남은 시간 {timeLeft}초</span>
              </div>
              <div className="text-[11px] font-black text-[#8ae3c8]">
                누적 피해: {formatNum(tigerDmg)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#ffe6a3]">
                <Shield className="w-3 h-3 text-[#6bb9a4]" />
                <span>성벽 내구도 {wallHp}/{maxWallHp}</span>
              </div>
              <div className="w-28 h-2 rounded-full bg-black/70 border border-[#d6a954]/40 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-gradient-to-r from-[#5ca490] to-[#8ae3c8] transition-all"
                  style={{ width: `${wallPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSpeed2x((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer flex items-center gap-0.5 ${
              speed2x ? 'bg-[#e6b85c] text-[#1a1004] border-[#fff0c2]' : 'bg-black/60 text-[#d9ccb2] border-[#d6a954]/40'
            }`}
          >
            <FastForward className="w-3 h-3" />
            {speed2x ? '2배속' : '1배속'}
          </button>
          <button
            onClick={() => setAutoSkill((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
              autoSkill ? 'bg-[#5ca490] text-white border-[#a8f0dc]' : 'bg-black/60 text-[#d9ccb2] border-[#d6a954]/40'
            }`}
          >
            자동
          </button>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-black/70 border border-[#d6a954]/40 flex items-center justify-center text-[#f5ecd7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative flex-1 overflow-hidden flex items-center justify-center bg-black touch-none">
        <canvas
          ref={canvasRef}
          width={360}
          height={640}
          onPointerDown={handleCanvasDown}
          onPointerMove={handleCanvasMove}
          onPointerUp={handleCanvasUp}
          onPointerCancel={handleCanvasUp}
          className="w-full h-full object-cover touch-none"
        />

        {/* Kill progress & Commander hint pill */}
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="px-3 py-1 rounded-full bg-black/75 border border-[#e6b85c]/45 text-[11px] font-extrabold text-[#f7e7c4] whitespace-nowrap">
            {mode === 'tiger'
              ? `🐯 백두산 대호 피해 ${formatNum(tigerDmg)} · 획득 구슬 +${orbLoot.eunbyeong}은병`
              : `격퇴 적군 ${kills} / ${totalEnemies} · 전리품 +${orbLoot.eunbyeong}은병`}
          </div>
          <div className="px-2.5 py-0.5 rounded-full bg-black/65 text-[9.5px] font-bold text-[#9be8d2] whitespace-nowrap">
            🕹️ 드래그로 성주 이동 · 회피 · 전리품 수집
          </div>
        </div>

        {/* Dramatic Boss Entrance Banner */}
        {bossBanner && (
          <div className="pointer-events-none absolute top-24 inset-x-3 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#5a100c]/95 via-[#b8281e]/95 to-[#5a100c]/95 border-y-2 border-[#ffe18c] text-center shadow-[0_0_30px_rgba(239,68,68,0.75)] animate-boss-slam z-30">
            <div className="text-[10px] font-black tracking-widest text-[#ffd873] uppercase">
              WARNING · BOSS APPEARED
            </div>
            <div className="font-serif-kr text-xl font-black text-white drop-shadow mt-0.5">
              🔥 {bossBanner}
            </div>
          </div>
        )}

        {/* Dramatic Skill Banner */}
        {skillBanner && (
          <div className="pointer-events-none absolute top-16 inset-x-4 py-2 px-4 rounded-xl bg-gradient-to-r from-transparent via-[#9e271e]/95 to-transparent border-y border-[#ffd882] text-center animate-fade-up z-20">
            <span className="font-serif-kr text-base font-black text-[#fff3d1] drop-shadow">
              ✨ {skillBanner}
            </span>
          </div>
        )}

        {/* Victory Treasure Chest / Defeat Overlay */}
        {result !== 'playing' && (
          <div className="absolute inset-0 bg-black/82 flex items-center justify-center p-5 z-30">
            <div className="w-full max-w-[325px] goryeo-panel rounded-2xl p-5 text-center animate-fade-up">
              {result === 'victory' && !chestOpened ? (
                <>
                  <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-b from-[#f0c96e] to-[#8c5814] border-2 border-[#fff2c6] flex items-center justify-center mb-3 shadow-[0_0_32px_rgba(240,201,110,0.65)] animate-pulse-ring">
                    <AssetImg assetKey="icon_chest" alt="승전 보물함" className="w-16 h-16 object-contain animate-bounce drop-shadow-lg" />
                  </div>
                  <h2 className="font-serif-kr text-xl font-black text-[#ffe6a3]">
                    {mode === 'tiger'
                      ? '호랑이 사냥 완료!'
                      : mode === 'waegu'
                      ? '왜구 격퇴 대승!'
                      : `Wave ${waveNum} 수성 대승!`}
                  </h2>
                  <p className="text-xs text-[#d6c7ac] mt-1 mb-4">
                    전리품 보물함이 도착했습니다. 눌러서 개봉하세요!
                  </p>
                  <button
                    onClick={() => {
                      sound.victory();
                      setChestOpened(true);
                    }}
                    className="w-full py-3 rounded-xl goryeo-btn-gold text-sm font-black cursor-pointer"
                  >
                    🎁 승전 보물함 열기
                  </button>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-b from-[#f0c96e] to-[#9c6a1d] flex items-center justify-center mb-3 shadow-lg">
                    <Trophy className="w-8 h-8 text-[#1a1004]" />
                  </div>
                  <h2 className="font-serif-kr text-2xl font-black text-[#ffe6a3]">
                    {result === 'victory'
                      ? mode === 'tiger'
                        ? `총 피해 ${formatNum(tigerDmg)}!`
                        : mode === 'waegu'
                        ? '왜구 선단 격파!'
                        : `Wave ${waveNum} 수성 대승!`
                      : '성문 돌파 — 재정비 필요'}
                  </h2>
                  <p className="text-xs text-[#d6c7ac] mt-1">
                    {result === 'victory'
                      ? mode === 'tiger'
                        ? '백두산 대호에게 막대한 피해를 입히고 사냥 보상을 획득했습니다!'
                        : `적군 ${kills}명을 격퇴하고 성주가 전리품 구슬을 회수했습니다!`
                      : '영웅을 강화하거나 성문 망루를 증축한 뒤 다시 도전하세요.'}
                  </p>

                  {result === 'victory' && (
                    <div className="grid grid-cols-3 gap-2 my-4 bg-black/45 rounded-xl p-2.5 border border-[#d6a954]/30 text-[11px] font-bold">
                      <div className="flex flex-col items-center">
                        <AssetImg assetKey="icon_rice" className="w-5 h-5" />
                        <span className="text-[#f6d98a]">
                          +{mode === 'tiger' ? 800 : mode === 'waegu' ? 750 + orbLoot.rice : 450 + waveNum * 180 + orbLoot.rice}
                        </span>
                      </div>
                      <div className="flex flex-col items-center">
                        <AssetImg assetKey="icon_iron" className="w-5 h-5" />
                        <span className="text-[#9ec5e6]">
                          +{mode === 'tiger' ? 200 : mode === 'waegu' ? 420 : 200 + waveNum * 90}
                        </span>
                      </div>
                      <div className="flex flex-col items-center">
                        <AssetImg assetKey="icon_eunbyeong" className="w-5 h-5" />
                        <span className="text-[#89e3cb]">
                          +{mode === 'tiger' ? 80 : mode === 'waegu' ? 110 + orbLoot.eunbyeong : 50 + waveNum * 15 + orbLoot.eunbyeong}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={onClose}
                      className="flex-1 py-2.5 rounded-xl bg-[#2a2017] border border-[#d6a954]/40 text-xs font-bold text-[#e5d7be] cursor-pointer"
                    >
                      영지로 귀환
                    </button>
                    {mode === 'standard' && (
                      <button
                        onClick={() => {
                          sound.drum();
                          setWaveNum((w) => (result === 'victory' ? w + 1 : w));
                        }}
                        className="flex-1 py-2.5 rounded-xl goryeo-btn-gold text-xs cursor-pointer"
                      >
                        {result === 'victory' ? `Wave ${waveNum + 1} 도전` : '다시 도전'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Manual Hero Active Skill Bar */}
      <div
        className="relative z-20 bg-gradient-to-t from-[#0b0806] via-[#1a130d] to-[#231911] border-t-2 border-[#d6a954]/55 px-2 pt-2"
        style={{ paddingBottom: 'calc(var(--sab) + 10px)' }}
      >
        <div className="text-[10px] text-center text-[#e6c989] font-bold mb-1.5 flex items-center justify-center gap-1">
          <Sparkles className="w-3 h-3 text-[#f0c96e]" />
          <span>성주를 움직여 회피·구슬 수집 + 분노 100% 영웅 필살기 발동!</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {squadIds.map((id) => {
            const def = HEROES[id];
            const rage = Math.floor(rages[id] || 0);
            const ready = rage >= 100;
            return (
              <button
                key={id}
                onClick={() => triggerHeroSkill(id)}
                disabled={!ready}
                className={`relative flex flex-col items-center rounded-xl p-1 border-2 transition-all cursor-pointer ${
                  ready
                    ? 'border-[#ffe18c] bg-gradient-to-b from-[#7a4f13] to-[#2c1905] animate-pulse-ring -translate-y-1'
                    : 'border-[#5c4832] bg-[#18120c] opacity-85'
                }`}
              >
                <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                  <AssetImg assetKey={def.assetKey} className="w-full h-full object-cover" />
                  {ready && (
                    <span className="absolute inset-x-0 bottom-0 bg-[#e6b85c] text-[#1a1004] text-[8px] font-black text-center">
                      발동!
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-black text-[#fff3d4] truncate w-full text-center mt-0.5">
                  {def.name}
                </span>
                <div className="w-full h-1.5 rounded-full bg-black/80 overflow-hidden mt-0.5">
                  <div
                    className={`h-full transition-all ${ready ? 'bg-[#ffe18c]' : 'bg-[#5ca490]'}`}
                    style={{ width: `${rage}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
