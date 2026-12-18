import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { getCanvasImage, preloadBattleAssets } from '../assets';
import { HEROES, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface WaveDefenseCanvasProps {
  state: GameState;
  onClose: () => void;
  onVictory: (waveNum: number, kills: number) => void;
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
  hitFlash: number;
  slowTimer: number;
  attackCd: number;
}

interface Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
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

export const WaveDefenseCanvas: React.FC<WaveDefenseCanvasProps> = ({ state, onClose, onVictory }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [waveNum, setWaveNum] = useState(state.defenseWave);
  const [speed2x, setSpeed2x] = useState(false);
  const [autoSkill, setAutoSkill] = useState(false);
  const [wallHp, setWallHp] = useState(100);
  const [maxWallHp, setMaxWallHp] = useState(100);
  const [kills, setKills] = useState(0);
  const [totalEnemies, setTotalEnemies] = useState(12);
  const [result, setResult] = useState<'playing' | 'victory' | 'defeat'>('playing');
  const [rages, setRages] = useState<Record<string, number>>({});
  const [skillBanner, setSkillBanner] = useState<string | null>(null);

  const squadIds = state.squad.slice(0, 5);
  const speedRef = useRef(speed2x);
  const autoRef = useRef(autoSkill);
  speedRef.current = speed2x;
  autoRef.current = autoSkill;

  // Mutable simulation ref for 60fps Canvas
  const simRef = useRef<{
    enemies: EnemyEntity[];
    projectiles: Projectile[];
    texts: FloatText[];
    particles: Particle[];
    wallHp: number;
    maxWallHp: number;
    spawned: number;
    totalToSpawn: number;
    spawnTimer: number;
    kills: number;
    fireTimer: number;
    shake: number;
    rages: Record<string, number>;
    ended: boolean;
    nextId: number;
  }>({
    enemies: [],
    projectiles: [],
    texts: [],
    particles: [],
    wallHp: 1000,
    maxWallHp: 1000,
    spawned: 0,
    totalToSpawn: 12,
    spawnTimer: 0.4,
    kills: 0,
    fireTimer: 0,
    shake: 0,
    rages: {},
    ended: false,
    nextId: 1,
  });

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
    setTimeout(() => setSkillBanner(null), 1500);

    if (def.conquestSkill.effect === 'cannon_barrage') sound.cannon();
    else if (def.conquestSkill.effect === 'aoe_arrows' || def.conquestSkill.effect === 'rapid_shot') sound.bow();
    else sound.skill();

    // Apply effect
    if (def.conquestSkill.effect === 'heal_buff') {
      sim.wallHp = Math.min(sim.maxWallHp, sim.wallHp + Math.round(sim.maxWallHp * 0.22));
      sim.texts.push({ x: 180, y: 155, text: '성벽 회복 +22%!', color: '#7fe0c5', life: 1.2, scale: 1.2 });
    }

    sim.enemies.forEach((en) => {
      en.hp -= dmg;
      en.hitFlash = 0.22;
      if (def.conquestSkill.effect === 'aoe_arrows') en.slowTimer = 3.0;
      if (def.conquestSkill.effect === 'slash_burst' || def.conquestSkill.effect === 'cavalry_charge') {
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
          life: 0.55,
        });
      }
    });
  };

  // Initialize wave & run 60fps loop
  useEffect(() => {
    preloadBattleAssets();
    const wallLv = state.buildings.watchtower.level;
    const fortifyBuff = (state.activeBuffs.wall_fortify || 0) > Date.now() ? 1.4 : 1.0;
    const maxHp = Math.round((900 + wallLv * 240) * fortifyBuff);
    const totalToSpawn = 10 + waveNum * 3;
    const initRages: Record<string, number> = {};
    squadIds.forEach((id) => {
      initRages[id] = 45;
    });

    simRef.current = {
      enemies: [],
      projectiles: [],
      texts: [],
      particles: [],
      wallHp: maxHp,
      maxWallHp: maxHp,
      spawned: 0,
      totalToSpawn,
      spawnTimer: 0.4,
      kills: 0,
      fireTimer: 0,
      shake: 0,
      rages: initRages,
      ended: false,
      nextId: 1,
    };

    setWallHp(maxHp);
    setMaxWallHp(maxHp);
    setKills(0);
    setTotalEnemies(totalToSpawn);
    setResult('playing');
    setRages({ ...initRages });

    let animId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const W = 360;
    const H = 640;
    const WALL_Y = 178;

    const loop = (ts: number) => {
      const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const dt = rawDt * (speedRef.current ? 2 : 1);
      const sim = simRef.current;

      if (!sim.ended) {
        // Spawn enemies
        if (sim.spawned < sim.totalToSpawn) {
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            sim.spawned += 1;
            const isBoss = sim.spawned === sim.totalToSpawn;
            const laneX = 85 + Math.random() * 190;
            const baseHp = (120 + waveNum * 65) * (isBoss ? 4.2 : 1);
            sim.enemies.push({
              id: sim.nextId++,
              x: laneX,
              y: H - 28,
              hp: baseHp,
              maxHp: baseHp,
              speed: isBoss ? 26 : 38 + Math.random() * 16,
              atk: (14 + waveNum * 5) * (isBoss ? 2.4 : 1),
              isBoss,
              hitFlash: 0,
              slowTimer: 0,
              attackCd: 0.5,
            });
            sim.spawnTimer = isBoss ? 1.4 : Math.max(0.45, 1.15 - waveNum * 0.04);
          }
        }

        // Charge hero rage
        squadIds.forEach((id) => {
          sim.rages[id] = Math.min(100, (sim.rages[id] || 0) + dt * 11.5);
          if (autoRef.current && sim.rages[id] >= 100 && sim.enemies.length > 0) {
            triggerHeroSkill(id);
          }
        });

        // Auto-fire from wall archers & heroes
        sim.fireTimer -= dt;
        if (sim.fireTimer <= 0 && sim.enemies.length > 0) {
          sim.fireTimer = Math.max(0.22, 0.42 - state.buildings.archery.level * 0.015);
          // Pick closest enemy to wall
          const sorted = [...sim.enemies].sort((a, b) => a.y - b.y);
          const targets = sorted.slice(0, Math.min(3, sorted.length));
          const squadAtk =
            squadIds.reduce((acc, id) => acc + getHeroStats(id, state).atk, 0) / Math.max(1, squadIds.length);
          const shotDmg = Math.round(
            squadAtk * 0.42 + state.troops.archer.count * 0.65 + state.buildings.watchtower.level * 12
          );

          targets.forEach((target, idx) => {
            const originX = 100 + idx * 80;
            const originY = WALL_Y - 10;
            const dx = target.x - originX;
            const dy = target.y - originY;
            const dist = Math.hypot(dx, dy) || 1;
            sim.projectiles.push({
              x: originX,
              y: originY,
              tx: target.x,
              ty: target.y,
              vx: (dx / dist) * 440,
              vy: (dy / dist) * 440,
              color: idx === 1 ? '#ffcf54' : '#f5ecd7',
              size: 3,
              life: dist / 440,
            });
            target.hp -= shotDmg;
            target.hitFlash = 0.12;
            sim.texts.push({
              x: target.x + (Math.random() - 0.5) * 16,
              y: target.y - 16,
              text: `-${shotDmg}`,
              color: '#ffffff',
              life: 0.6,
              scale: 0.9,
            });
          });
          sound.bow();
        }

        // Update enemies
        for (const en of sim.enemies) {
          if (en.hitFlash > 0) en.hitFlash -= dt;
          if (en.slowTimer > 0) en.slowTimer -= dt;
          const spd = en.slowTimer > 0 ? en.speed * 0.45 : en.speed;
          if (en.y > WALL_Y + 24) {
            en.y -= spd * dt;
            // Subtle convergence toward gate center
            en.x += (W / 2 - en.x) * 0.25 * dt;
          } else {
            en.attackCd -= dt;
            if (en.attackCd <= 0) {
              en.attackCd = 1.0;
              sim.wallHp = Math.max(0, sim.wallHp - en.atk);
              sim.shake = 4;
              sim.texts.push({
                x: en.x,
                y: WALL_Y,
                text: `-${Math.round(en.atk)}`,
                color: '#ff6b6b',
                life: 0.7,
                scale: 1,
              });
              sound.sword();
            }
          }
        }

        // Remove dead enemies
        const alive: EnemyEntity[] = [];
        for (const en of sim.enemies) {
          if (en.hp <= 0) {
            sim.kills += 1;
            for (let i = 0; i < 6; i++) {
              sim.particles.push({
                x: en.x,
                y: en.y,
                vx: (Math.random() - 0.5) * 100,
                vy: (Math.random() - 0.5) * 100,
                color: en.isBoss ? '#f0c96e' : '#e85d4c',
                size: 3,
                life: 0.45,
              });
            }
          } else {
            alive.push(en);
          }
        }
        sim.enemies = alive;

        // Update projectiles, particles, texts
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
        if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 28);

        // Win / Lose check
        if (sim.wallHp <= 0) {
          sim.ended = true;
          setResult('defeat');
        } else if (sim.spawned >= sim.totalToSpawn && sim.enemies.length === 0) {
          sim.ended = true;
          sound.victory();
          setResult('victory');
          onVictory(waveNum, sim.kills);
        }

        // Periodic React UI sync (10fps)
        uiSyncAccum += rawDt;
        if (uiSyncAccum >= 0.1) {
          uiSyncAccum = 0;
          setWallHp(Math.ceil(sim.wallHp));
          setKills(sim.kills);
          setRages({ ...sim.rages });
        }
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (sim.shake > 0) {
            ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
          }

          // Background road
          const bg = getCanvasImage('bg_defense_road');
          if (bg) {
            ctx.drawImage(bg, 0, 0, W, H);
          } else {
            ctx.fillStyle = '#241c14';
            ctx.fillRect(0, 0, W, H);
          }

          // Watchtower gate sprite at top
          const gate = getCanvasImage('building_watchtower');
          if (gate) {
            ctx.drawImage(gate, W / 2 - 74, 48, 148, 148);
          }

          // Wall defenders (Goryeo Archers & Infantry)
          const archerImg = getCanvasImage('unit_archer');
          const infImg = getCanvasImage('unit_infantry');
          const defenderPositions = [
            { x: 96, y: 156, img: archerImg },
            { x: 180, y: 152, img: infImg },
            { x: 264, y: 156, img: archerImg },
          ];
          defenderPositions.forEach((d) => {
            if (d.img) {
              ctx.drawImage(d.img, d.x - 24, d.y - 24, 48, 48);
            }
          });

          // Enemies sorted by Y for proper depth
          const khitanImg = getCanvasImage('unit_enemy_khitan');
          const bossImg = getCanvasImage('unit_enemy_boss');
          const sortedEnemies = [...sim.enemies].sort((a, b) => a.y - b.y);
          for (const en of sortedEnemies) {
            const size = en.isBoss ? 78 : 48;
            // Ground shadow
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(en.x, en.y + size * 0.34, size * 0.32, size * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();

            const sprite = en.isBoss ? bossImg : khitanImg;
            if (sprite) {
              ctx.save();
              if (en.hitFlash > 0) ctx.filter = 'brightness(2.1)';
              ctx.drawImage(sprite, en.x - size / 2, en.y - size / 2, size, size);
              ctx.restore();
            } else {
              ctx.fillStyle = en.isBoss ? '#d9483b' : '#b53a30';
              ctx.beginPath();
              ctx.arc(en.x, en.y, size / 3, 0, Math.PI * 2);
              ctx.fill();
            }

            // HP bar
            const bw = en.isBoss ? 56 : 32;
            const ratio = Math.max(0, en.hp / en.maxHp);
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(en.x - bw / 2, en.y - size / 2 - 6, bw, 5);
            ctx.fillStyle = en.isBoss ? '#f59e0b' : '#ef4444';
            ctx.fillRect(en.x - bw / 2 + 1, en.y - size / 2 - 5, (bw - 2) * ratio, 3);
          }

          // Projectiles (arrows)
          for (const p of sim.projectiles) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
            ctx.stroke();
          }

          // Particles
          for (const pt of sim.particles) {
            ctx.fillStyle = pt.color;
            ctx.globalAlpha = Math.max(0, pt.life * 1.6);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Floating damage numbers
          for (const t of sim.texts) {
            ctx.font = `900 ${Math.round(13 * t.scale)}px "Noto Sans KR", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.85)';
            ctx.lineWidth = 3;
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, t.x, t.y);
          }

          ctx.restore();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [waveNum]);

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
            Wave {waveNum}
          </span>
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
      <div className="relative flex-1 overflow-hidden flex items-center justify-center bg-black">
        <canvas
          ref={canvasRef}
          width={360}
          height={640}
          className="w-full h-full object-cover"
        />

        {/* Kill progress pill */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 border border-[#e6b85c]/40 text-[11px] font-extrabold text-[#f7e7c4]">
          격퇴 적군 {kills} / {totalEnemies}
        </div>

        {/* Dramatic Skill Banner */}
        {skillBanner && (
          <div className="absolute top-16 inset-x-4 py-2 px-4 rounded-xl bg-gradient-to-r from-transparent via-[#9e271e]/95 to-transparent border-y border-[#ffd882] text-center animate-fade-up">
            <span className="font-serif-kr text-base font-black text-[#fff3d1] drop-shadow">
              ✨ {skillBanner}
            </span>
          </div>
        )}

        {/* Victory / Defeat Overlay */}
        {result !== 'playing' && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-5 z-30">
            <div className="w-full max-w-[320px] goryeo-panel rounded-2xl p-5 text-center animate-fade-up">
              <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-b from-[#f0c96e] to-[#9c6a1d] flex items-center justify-center mb-3 shadow-lg">
                <Trophy className="w-8 h-8 text-[#1a1004]" />
              </div>
              <h2 className="font-serif-kr text-2xl font-black text-[#ffe6a3]">
                {result === 'victory' ? `Wave ${waveNum} 수성 대승!` : '성문 돌파 — 재정비 필요'}
              </h2>
              <p className="text-xs text-[#d6c7ac] mt-1">
                {result === 'victory'
                  ? `거란·반란군 ${kills}명을 격퇴하고 개경 성문을 지켜냈습니다!`
                  : '영웅을 강화하거나 성문 망루를 증축한 뒤 다시 도전하세요.'}
              </p>

              {result === 'victory' && (
                <div className="grid grid-cols-3 gap-2 my-4 bg-black/45 rounded-xl p-2.5 border border-[#d6a954]/30 text-[11px] font-bold">
                  <div className="flex flex-col items-center">
                    <AssetImg assetKey="icon_rice" className="w-5 h-5" />
                    <span className="text-[#f6d98a]">+{450 + waveNum * 180}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <AssetImg assetKey="icon_iron" className="w-5 h-5" />
                    <span className="text-[#9ec5e6]">+{200 + waveNum * 90}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <AssetImg assetKey="icon_eunbyeong" className="w-5 h-5" />
                    <span className="text-[#89e3cb]">+{50 + waveNum * 15}</span>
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
                <button
                  onClick={() => {
                    sound.drum();
                    setWaveNum((w) => (result === 'victory' ? w + 1 : w));
                  }}
                  className="flex-1 py-2.5 rounded-xl goryeo-btn-gold text-xs cursor-pointer"
                >
                  {result === 'victory' ? `Wave ${waveNum + 1} 도전` : '다시 도전'}
                </button>
              </div>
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
          <span>분노가 100% 차면 영웅 초상화를 눌러 필살기를 발동하세요!</span>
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
