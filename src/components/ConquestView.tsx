import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Clock, Gift, RefreshCw, Shield, ShoppingBag, Skull, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { getCanvasImage, getHeroBattleSpriteKey, preloadBattleAssets } from '../assets';
import { ARENA_SHOP_ITEMS, CONQUEST_STAGES, HEROES, HERO_LIST, formatNum, generateArenaOpponents, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface ConquestViewProps {
  state: GameState;
  onToggleSquad: (heroId: string) => void;
  onStageWin: (stageId: number, rewardRice: number, rewardXp: number, rewardEun: number) => void;
  onArenaWin: (newRank: number, rewardEun: number, points: number) => void;
  onClaimIdle?: (rice: number, wood: number, xpBooks: number, eunbyeong: number) => void;
  onRefreshArenaOpponents: () => void;
  onChallengeArenaOpponent: (opponentId: string) => { won: boolean; opponentName: string; coins: number; points: number; newRank: number } | null;
  onBuyArenaShopItem: (itemId: string) => void;
}

interface BattleRequest {
  mode: 'stage' | 'arena';
  stageNum?: number;
  title: string;
  enemyName: string;
  enemyPower: number;
  onWin: () => void;
}

interface ArcProj {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  p: number;
  speed: number;
  arcH: number;
  color: string;
  fromAlly: boolean;
}

interface HitSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  color: string;
  size: number;
}

interface FloatDmg {
  x: number;
  y: number;
  text: string;
  crit: boolean;
  age: number;
  maxAge: number;
}

const KR_ENEMY_FORMATION: {
  key: string;
  label: string;
  x: number;
  y: number;
  boss: boolean;
  size: number;
}[] = [
  { key: 'enemy_khitan_infantry', label: '거란 보병', x: 238, y: 86, boss: false, size: 54 },
  { key: 'enemy_wokou_raider', label: '왜구 해적', x: 236, y: 150, boss: false, size: 54 },
  { key: 'enemy_khitan_archer', label: '여진 궁수', x: 304, y: 66, boss: false, size: 52 },
  { key: 'enemy_khitan_boss', label: '거란 대장군', x: 304, y: 118, boss: true, size: 68 },
  { key: 'enemy_red_turban', label: '홍건 정예', x: 302, y: 168, boss: false, size: 54 },
];

const ALLY_FORMATION = [
  { x: 118, y: 86 },
  { x: 118, y: 150 },
  { x: 54, y: 66 },
  { x: 56, y: 118 },
  { x: 54, y: 168 },
];

function drawBattleFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  squadIds: string[],
  rage: number,
  flash: number,
  ended: boolean,
  projs: ArcProj[],
  sparks: HitSpark[],
  dmgs: FloatDmg[],
  bossLabel: string,
) {
  const bg = getCanvasImage('bg_conquest_valley');
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else {
    ctx.fillStyle = '#2d4726';
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle golden sunbeam vignette for Kingshot warmth
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(32, 18, 6, 0.28)');
  grad.addColorStop(0.25, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(28, 15, 5, 0.36)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 224, 130, ${flash})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Draw Allies on Left (5 full-body Kingdom Rush Goryeo heroes)
  squadIds.slice(0, 5).forEach((hid, idx) => {
    const p = ALLY_FORMATION[idx];
    const h = HEROES[hid];
    if (!p || !h) return;
    const spriteKey = getHeroBattleSpriteKey(hid);
    const img = getCanvasImage(spriteKey);
    const phase = t * 7.2 + idx * 1.15;
    const walkBob = Math.abs(Math.sin(phase)) * 4;
    const lunge = !ended ? Math.max(0, Math.sin(t * 4.8 + idx * 0.95)) * 7 : 0;
    const tilt = Math.sin(phase) * 0.055;
    const drawX = p.x + lunge;
    const drawY = p.y - walkBob;

    ctx.save();
    ctx.fillStyle = 'rgba(26, 14, 5, 0.45)';
    ctx.beginPath();
    ctx.ellipse(drawX, p.y + 22, 18, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rage >= 100) {
      ctx.strokeStyle = 'rgba(255, 217, 94, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(drawX, p.y + 22, 22 + Math.sin(t * 10) * 2, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(drawX, drawY);
    ctx.rotate(tilt);
    if (img) ctx.drawImage(img, -28, -32, 56, 56);
    ctx.restore();

    // Crisp hero name pill
    ctx.save();
    ctx.font = '900 8.5px "Maplestory", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#241205';
    ctx.strokeText(h.name, drawX, drawY - 30);
    ctx.fillStyle = '#fff5dc';
    ctx.fillText(h.name, drawX, drawY - 30);
    ctx.restore();
  });

  // Draw 5 real Kingdom Rush full-body enemy sprites on Right
  KR_ENEMY_FORMATION.forEach((e, idx) => {
    const img = getCanvasImage(e.key);
    const phase = t * 6.8 + idx * 1.3;
    const walkBob = Math.abs(Math.sin(phase)) * 3.8;
    const lunge = !ended ? Math.max(0, Math.sin(t * 4.5 + idx * 1.1)) * 6 : 0;
    const tilt = -Math.sin(phase) * 0.05;
    const drawX = e.x - lunge;
    const drawY = e.y - walkBob;

    ctx.save();
    ctx.fillStyle = 'rgba(26, 14, 5, 0.48)';
    ctx.beginPath();
    ctx.ellipse(drawX, e.y + (e.boss ? 26 : 21), e.boss ? 24 : 17, e.boss ? 8 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss crimson command ring
    if (e.boss) {
      ctx.strokeStyle = 'rgba(244, 63, 52, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(drawX, e.y + 26, 27 + Math.sin(t * 6) * 2.5, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(drawX, drawY);
    ctx.rotate(tilt);
    if (img) {
      ctx.drawImage(img, -e.size / 2, -e.size / 2 - 4, e.size, e.size);
    }
    ctx.restore();

    // Enemy mini HP bar & boss tag
    const barW = e.boss ? 42 : 28;
    const hpRatio = 0.35 + 0.65 * Math.abs(Math.cos(t * 0.45 + idx * 0.7));
    ctx.fillStyle = 'rgba(26, 12, 4, 0.85)';
    ctx.fillRect(drawX - barW / 2, drawY - (e.boss ? 40 : 32), barW, 4);
    ctx.fillStyle = e.boss ? '#ff4d3d' : '#f97316';
    ctx.fillRect(drawX - barW / 2 + 0.5, drawY - (e.boss ? 39.5 : 31.5), (barW - 1) * hpRatio, 3);

    if (e.boss) {
      ctx.save();
      ctx.font = '900 8.5px "Maplestory", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#241205';
      ctx.strokeText(bossLabel, drawX, drawY - 44);
      ctx.fillStyle = '#ffd95e';
      ctx.fillText(bossLabel, drawX, drawY - 44);
      ctx.restore();
    }
  });

  // Crisp Parabolic Projectile Arcs
  for (const pr of projs) {
    const p = pr.p;
    const prevP = Math.max(0, p - 0.14);
    const curX = pr.sx + (pr.tx - pr.sx) * p;
    const curY = pr.sy + (pr.ty - pr.sy) * p - Math.sin(p * Math.PI) * pr.arcH;
    const oldX = pr.sx + (pr.tx - pr.sx) * prevP;
    const oldY = pr.sy + (pr.ty - pr.sy) * prevP - Math.sin(prevP * Math.PI) * pr.arcH;

    ctx.save();
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = pr.fromAlly ? 2.6 : 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(oldX, oldY);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(curX, curY, pr.fromAlly ? 2.6 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hit Sparks
  for (const sp of sparks) {
    const alpha = Math.max(0, 1 - sp.age / sp.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Damage Numbers
  for (const dm of dmgs) {
    const alpha = Math.max(0, 1 - dm.age / dm.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = dm.crit ? '900 11px "Maplestory", sans-serif' : '800 9.5px "Maplestory", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#241205';
    ctx.strokeText(dm.text, dm.x, dm.y);
    ctx.fillStyle = dm.crit ? '#ffe45e' : '#ffffff';
    ctx.fillText(dm.text, dm.x, dm.y);
    ctx.restore();
  }
}

function formatIdleTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ConquestView: React.FC<ConquestViewProps> = ({
  state,
  onToggleSquad,
  onStageWin,
  onArenaWin: _onArenaWin,
  onClaimIdle,
  onRefreshArenaOpponents,
  onChallengeArenaOpponent,
  onBuyArenaShopItem,
}) => {
  const [arenaResult, setArenaResult] = useState<{ won: boolean; opponentName: string; coins: number; points: number; newRank: number } | null>(null);
  const [subTab, setSubTab] = useState<'stages' | 'arena'>('stages');
  const [activeBattle, setActiveBattle] = useState<BattleRequest | null>(null);
  const [battleResult, setBattleResult] = useState<'fighting' | 'victory' | 'defeat'>('fighting');
  const [allyPct, setAllyPct] = useState(100);
  const [enemyPct, setEnemyPct] = useState(100);
  const [rage, setRage] = useState(0);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Idle Loot Chest state (starts partially filled so player can feel Kingshot idle reward immediately!)
  const [idleSec, setIdleSec] = useState(10340); // 02:52:20 accumulated
  const [showIdleModal, setShowIdleModal] = useState(false);
  const [idleBurstToast, setIdleBurstToast] = useState<string | null>(null);

  const squadPower = state.squad.reduce((acc, id) => acc + getHeroStats(id, state).power, 0);
  const nextStage = useMemo(
    () => CONQUEST_STAGES.find((s) => s.id === state.conquestStage + 1) || CONQUEST_STAGES[CONQUEST_STAGES.length - 1],
    [state.conquestStage],
  );

  // Idle timer ticks every second (max 6 hours = 21600s for 100%)
  useEffect(() => {
    const id = window.setInterval(() => {
      setIdleSec((s) => Math.min(21600, s + 12));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const idleFillPct = Math.min(100, Math.round((idleSec / 21600) * 100));
  const idleRewards = useMemo(() => {
    const stageMult = 1 + state.conquestStage * 0.25;
    const ratio = Math.max(0.08, idleSec / 21600);
    return {
      rice: Math.round(1800 * stageMult * ratio),
      wood: Math.round(1500 * stageMult * ratio),
      xpBooks: Math.max(1, Math.round(8 * stageMult * ratio)),
      eunbyeong: Math.max(15, Math.round(160 * stageMult * ratio)),
    };
  }, [idleSec, state.conquestStage]);

  const handleClaimIdle = () => {
    if (idleSec < 60) return;
    const r = idleRewards;
    if (onClaimIdle) {
      onClaimIdle(r.rice, r.wood, r.xpBooks, r.eunbyeong);
    } else {
      sound.coin();
    }
    setShowIdleModal(false);
    setIdleSec(180); // restart accumulating
    setIdleBurstToast(`미곡 +${formatNum(r.rice)} · 서책 +${r.xpBooks} · 은병 +${r.eunbyeong}`);
    window.setTimeout(() => setIdleBurstToast(null), 2600);
  };

  // Always-live background Conquest Valley auto-skirmish (shows all 5 KR full-body enemies + 5 heroes + arcs/sparks)
  useEffect(() => {
    preloadBattleAssets();
    let animId = 0;
    let last = performance.now();
    let t = 0;
    let shotCd = 0.2;
    const projs: ArcProj[] = [];
    const sparks: HitSpark[] = [];
    const dmgs: FloatDmg[] = [];

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      t += dt;

      shotCd -= dt;
      if (shotCd <= 0) {
        shotCd = 0.36;
        const fromAlly = Math.random() < 0.62;
        if (fromAlly) {
          const a = ALLY_FORMATION[Math.floor(Math.random() * Math.min(5, Math.max(1, state.squad.length)))];
          const e = KR_ENEMY_FORMATION[Math.floor(Math.random() * KR_ENEMY_FORMATION.length)];
          projs.push({
            sx: a.x + 12,
            sy: a.y - 8,
            tx: e.x,
            ty: e.y - 4,
            p: 0,
            speed: 1.9 + Math.random() * 0.5,
            arcH: 26 + Math.random() * 18,
            color: Math.random() < 0.45 ? '#ffe066' : '#7bf2ff',
            fromAlly: true,
          });
        } else {
          const e = KR_ENEMY_FORMATION[Math.floor(Math.random() * KR_ENEMY_FORMATION.length)];
          const a = ALLY_FORMATION[Math.floor(Math.random() * Math.min(5, Math.max(1, state.squad.length)))];
          projs.push({
            sx: e.x - 12,
            sy: e.y - 8,
            tx: a.x,
            ty: a.y - 4,
            p: 0,
            speed: 1.7 + Math.random() * 0.4,
            arcH: 22 + Math.random() * 16,
            color: '#ff6b5e',
            fromAlly: false,
          });
        }
      }

      for (let i = projs.length - 1; i >= 0; i--) {
        const pr = projs[i];
        pr.p += pr.speed * dt;
        if (pr.p >= 1) {
          for (let s = 0; s < 6; s++) {
            const ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.4;
            const spd = 35 + Math.random() * 55;
            sparks.push({
              x: pr.tx,
              y: pr.ty,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              age: 0,
              maxAge: 0.34,
              color: pr.fromAlly ? '#ffd95e' : '#ff6b5e',
              size: 2.8,
            });
          }
          if (pr.fromAlly) {
            const crit = Math.random() < 0.28;
            const val = Math.round((240 + Math.random() * 220) * (crit ? 1.8 : 1));
            dmgs.push({
              x: pr.tx + (Math.random() - 0.5) * 14,
              y: pr.ty - 14,
              text: crit ? `치명 -${val}` : `-${val}`,
              crit,
              age: 0,
              maxAge: 0.72,
            });
          }
          projs.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.age += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.age >= sp.maxAge) sparks.splice(i, 1);
      }
      for (let i = dmgs.length - 1; i >= 0; i--) {
        const dm = dmgs[i];
        dm.age += dt;
        dm.y -= 24 * dt;
        if (dm.age >= dm.maxAge) dmgs.splice(i, 1);
      }

      const c = liveCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          drawBattleFrame(
            ctx,
            c.width,
            c.height,
            t,
            state.squad,
            60,
            0,
            false,
            projs,
            sparks,
            dmgs,
            nextStage.enemyName.split(' ')[0] || '거란 대장군',
          );
        }
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [state.squad, nextStage.enemyName]);

  const battleSimRef = useRef({
    allyHp: 1000,
    allyMax: 1000,
    enemyHp: 1000,
    enemyMax: 1000,
    rage: 40,
    ended: false,
    flash: 0,
    t: 0,
  });

  const triggerSquadBurst = () => {
    const sim = battleSimRef.current;
    if (sim.ended || sim.rage < 100) return;
    sim.rage = 0;
    sim.flash = 0.42;
    const burst = Math.round(squadPower * 0.45);
    sim.enemyHp = Math.max(0, sim.enemyHp - burst);
    sound.cannon();
  };

  // Active 5v5 Stage / Arena Boss Battle Modal Loop
  useEffect(() => {
    if (!activeBattle) return;
    preloadBattleAssets();
    const allyMax = Math.max(1000, squadPower * 2.1);
    const enemyMax = Math.max(900, activeBattle.enemyPower * 1.9);
    battleSimRef.current = {
      allyHp: allyMax,
      allyMax,
      enemyHp: enemyMax,
      enemyMax,
      rage: 45,
      ended: false,
      flash: 0,
      t: 0,
    };
    setBattleResult('fighting');
    setAllyPct(100);
    setEnemyPct(100);
    setRage(45);

    let animId = 0;
    let last = performance.now();
    let syncAcc = 0;
    let shotCd = 0.15;
    const projs: ArcProj[] = [];
    const sparks: HitSpark[] = [];
    const dmgs: FloatDmg[] = [];

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const sim = battleSimRef.current;
      sim.t += dt;

      if (!sim.ended) {
        sim.rage = Math.min(100, sim.rage + dt * 24);
        sim.enemyHp = Math.max(0, sim.enemyHp - squadPower * 0.28 * dt);
        sim.allyHp = Math.max(0, sim.allyHp - activeBattle.enemyPower * 0.23 * dt);
        if (sim.flash > 0) sim.flash = Math.max(0, sim.flash - dt);

        shotCd -= dt;
        if (shotCd <= 0) {
          shotCd = 0.26;
          const fromAlly = Math.random() < 0.6;
          const a = ALLY_FORMATION[Math.floor(Math.random() * Math.min(5, Math.max(1, state.squad.length)))];
          const e = KR_ENEMY_FORMATION[Math.floor(Math.random() * KR_ENEMY_FORMATION.length)];
          projs.push({
            sx: fromAlly ? a.x + 12 : e.x - 12,
            sy: (fromAlly ? a.y : e.y) - 8,
            tx: fromAlly ? e.x : a.x,
            ty: (fromAlly ? e.y : a.y) - 4,
            p: 0,
            speed: 2.1,
            arcH: 28,
            color: fromAlly ? '#ffe066' : '#ff6b5e',
            fromAlly,
          });
        }

        if (sim.enemyHp <= 0) {
          sim.ended = true;
          sound.victory();
          setBattleResult('victory');
          activeBattle.onWin();
        } else if (sim.allyHp <= 0) {
          sim.ended = true;
          setBattleResult('defeat');
        }

        syncAcc += dt;
        if (syncAcc >= 0.08) {
          syncAcc = 0;
          setAllyPct(Math.round((sim.allyHp / sim.allyMax) * 100));
          setEnemyPct(Math.round((sim.enemyHp / sim.enemyMax) * 100));
          setRage(Math.floor(sim.rage));
        }
      }

      for (let i = projs.length - 1; i >= 0; i--) {
        const pr = projs[i];
        pr.p += pr.speed * dt;
        if (pr.p >= 1) {
          for (let s = 0; s < 7; s++) {
            const ang = (Math.PI * 2 * s) / 7;
            sparks.push({
              x: pr.tx,
              y: pr.ty,
              vx: Math.cos(ang) * 58,
              vy: Math.sin(ang) * 58,
              age: 0,
              maxAge: 0.34,
              color: pr.fromAlly ? '#ffd95e' : '#ff6b5e',
              size: 3,
            });
          }
          const crit = Math.random() < 0.3;
          dmgs.push({
            x: pr.tx,
            y: pr.ty - 14,
            text: crit ? `치명 -${Math.round(squadPower * 0.09)}` : `-${Math.round(squadPower * 0.05)}`,
            crit,
            age: 0,
            maxAge: 0.7,
          });
          projs.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        sparks[i].age += dt;
        sparks[i].x += sparks[i].vx * dt;
        sparks[i].y += sparks[i].vy * dt;
        if (sparks[i].age >= sparks[i].maxAge) sparks.splice(i, 1);
      }
      for (let i = dmgs.length - 1; i >= 0; i--) {
        dmgs[i].age += dt;
        dmgs[i].y -= 24 * dt;
        if (dmgs[i].age >= dmgs[i].maxAge) dmgs.splice(i, 1);
      }

      const c = modalCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          drawBattleFrame(
            ctx,
            c.width,
            c.height,
            sim.t,
            state.squad,
            sim.rage,
            sim.flash,
            sim.ended,
            projs,
            sparks,
            dmgs,
            activeBattle.enemyName,
          );
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [activeBattle, squadPower, state.squad]);

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden relative">
      {/* ============================================================
          KINGSHOT 1:1 LIVE CONQUEST VALLEY BATTLEFIELD + IDLE CHEST
         ============================================================ */}
      <div className="relative w-full h-[212px] shrink-0 overflow-hidden border-b-[3px] border-[#4a2b12] bg-[#2a4021] shadow-md">
        <canvas ref={liveCanvasRef} width={360} height={212} className="w-full h-full object-cover block" />

        {/* Boss Stage Indicator Ribbon */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-gradient-to-b from-[#6e1c17] to-[#420e0b] border-2 border-[#ffd95e] shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Skull className="w-3.5 h-3.5 text-[#ffd95e]" />
          <span className="text-[10.5px] font-black text-[#fff5dc] game-outline-sm">
            제 {nextStage.id} 관문 · {nextStage.enemyName} 출현
          </span>
        </div>

        {/* Golden Bouncing Idle Loot Chest (방치 보상 상자) */}
        <button
          onClick={() => {
            sound.tap();
            setShowIdleModal(true);
          }}
          className="absolute left-2.5 bottom-2 z-20 flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-2xl bg-gradient-to-b from-[#6a3e1a]/95 to-[#3d210b]/95 border-2 border-[#ffd95e] shadow-[0_4px_12px_rgba(0,0,0,0.55)] cursor-pointer active:scale-95 transition-transform"
        >
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-b from-[#ffe785] to-[#c97a0c] border-2 border-[#fff5c0] flex items-center justify-center shadow-inner animate-chest-bounce">
            <AssetImg assetKey="ui_harvest_crate" alt="방치 보상 상자" className="w-8 h-8 object-contain drop-shadow" />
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
            <div className="mt-0.5 w-16 h-1.5 rounded-full bg-[#241205] border border-[#8f6439] overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#56e86b] to-[#ffd95e]" style={{ width: `${idleFillPct}%` }} />
            </div>
          </div>
        </button>

        {/* Quick Boss Challenge CTA (Bottom-Right) */}
        <button
          onClick={() => {
            sound.drum();
            setActiveBattle({
              mode: 'stage',
              stageNum: nextStage.id,
              title: `제 ${nextStage.id} 관문 · ${nextStage.name}`,
              enemyName: nextStage.enemyName,
              enemyPower: nextStage.power,
              onWin: () => onStageWin(nextStage.id, nextStage.rewardRice, nextStage.rewardXp, nextStage.rewardEun),
            });
          }}
          className="absolute right-2.5 bottom-2 z-20 px-3 py-2 rounded-2xl ks-btn-red text-[11px] font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5 text-[#ffe478]" />
          <span>관문 도전</span>
        </button>

        {/* Instant Reward Burst Toast */}
        {idleBurstToast && (
          <div className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full ks-btn-gold text-[10.5px] font-black whitespace-nowrap shadow-xl animate-hero-pop">
            ✨ {idleBurstToast}
          </div>
        )}
      </div>

      {/* Sub-navigation: 정벌 vs 경기장 */}
      <div className="px-3 pt-2 pb-1.5 border-b border-[#c8a873] flex items-center justify-between gap-2 shrink-0">
        <div className="flex gap-1.5 flex-1">
          <button
            onClick={() => {
              sound.tap();
              setSubTab('stages');
            }}
            className={`flex-1 py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
              subTab === 'stages' ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            정벌 관문 ({state.conquestStage}/{CONQUEST_STAGES.length})
          </button>
          <button
            onClick={() => {
              sound.tap();
              setSubTab('arena');
            }}
            data-testid="conquest-tab-arena"
            className={`flex-1 py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
              subTab === 'arena' ? 'ks-btn-celadon' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            경기장 (#{state.arenaRank}위)
          </button>
        </div>
      </div>

      {/* 5-Hero Squad Formation Bar */}
      <div className="px-3 py-1.5 bg-[#ecdbb7] border-b border-[#c8a873] shrink-0">
        <div className="flex items-center justify-between text-[10.5px] mb-1">
          <span className="font-black text-[#7d3f04] flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#1b6e5e]" />
            출전 편성 (전열 2 · 후열 3)
          </span>
          <span className="text-[10.5px] font-black text-[#8f4c06]">부대 전투력 {formatNum(squadPower)}</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked).map((h) => {
            const inSquad = state.squad.includes(h.id);
            return (
              <button
                key={h.id}
                onClick={() => onToggleSquad(h.id)}
                className={`relative w-11 shrink-0 rounded-lg p-0.5 border-2 transition-all cursor-pointer ${
                  inSquad ? 'border-[#f0c96e] bg-[#3a2810]' : 'border-[#8f7450] bg-[#e7d4ad] opacity-60'
                }`}
              >
                <AssetImg assetKey={h.assetKey} className="w-full aspect-square object-cover rounded" />
                <div className="text-[8px] font-black text-center text-white truncate mt-0.5">{h.name}</div>
                {inSquad && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#38b849] text-white flex items-center justify-center border border-white">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage List or Arena Ladder */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-2">
        {subTab === 'stages'
          ? CONQUEST_STAGES.map((st) => {
              const cleared = state.conquestStage >= st.id;
              const unlocked = st.id <= state.conquestStage + 1;
              return (
                <div
                  key={st.id}
                  className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                    cleared
                      ? 'bg-[#e3edd8] border-[#4b9468]'
                      : unlocked
                      ? 'ks-panel border-[#d4962a]'
                      : 'bg-[#ecdbb7] border-[#b59763] opacity-65'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-black text-[#1b6e5e] flex items-center gap-1">
                      <span>{st.chapter}</span>
                      <span>· 제 {st.id} 관문</span>
                    </div>
                    <div className="text-xs font-black text-[#2d1b0e] truncate">{st.name}</div>
                    <div className="text-[10px] font-semibold text-[#63452a] mt-0.5">
                      보스: {st.enemyName} · 권장 전투력 {formatNum(st.power)}
                    </div>
                  </div>
                  <button
                    disabled={!unlocked}
                    onClick={() => {
                      sound.drum();
                      setActiveBattle({
                        mode: 'stage',
                        stageNum: st.id,
                        title: `제 ${st.id} 관문 · ${st.name}`,
                        enemyName: st.enemyName,
                        enemyPower: st.power,
                        onWin: () => onStageWin(st.id, st.rewardRice, st.rewardXp, st.rewardEun),
                      });
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 cursor-pointer ${
                      cleared
                        ? 'ks-btn-celadon'
                        : unlocked
                        ? 'ks-btn-red'
                        : 'bg-[#d8c49e] text-[#7a6445] border border-[#b59763]'
                    }`}
                  >
                    {cleared ? '재도전' : unlocked ? '출정!' : '잠김'}
                  </button>
                </div>
              );
            })
          : (() => {
              const attemptsLeft = typeof state.arenaAttemptsLeft === 'number' ? state.arenaAttemptsLeft : 5;
              const arenaCoins = state.arenaCoins ?? 360;
              const opponents = state.arenaOpponents?.length === 3
                ? state.arenaOpponents
                : generateArenaOpponents(squadPower, state.arenaRank);

              return (
                <div className="space-y-2.5">
                  {/* Arena Status & Free Refresh Header Card */}
                  <div className="ks-panel rounded-2xl p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#d99b38] to-[#7d4908] border-2 border-[#ffe478] flex flex-col items-center justify-center shrink-0">
                          <Trophy className="w-4 h-4 text-[#fff8dc]" />
                          <span className="text-[8.5px] font-black text-[#fff8dc] leading-none">#{state.arenaRank}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-black text-[#2d1b0e]">
                            경기장 순위 #{state.arenaRank} · 점수 {state.arenaPoints.toLocaleString()}
                          </div>
                          <div className="text-[10px] font-bold text-[#63452a] flex items-center gap-2 mt-0.5">
                            <span>오늘 남은 도전: <strong className="text-[#b52a20]">{attemptsLeft}/5</strong></span>
                            <span>🪙 주화 <strong className="text-[#8a4706]">{arenaCoins}</strong></span>
                          </div>
                        </div>
                      </div>
                      <button
                        data-testid="arena-refresh-btn"
                        onClick={onRefreshArenaOpponents}
                        className="px-2.5 py-1.5 rounded-xl ks-btn-wood text-[10px] font-black text-[#ffe478] flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>무료 갱신</span>
                      </button>
                    </div>
                  </div>

                  {/* 3 Selectable Opponents */}
                  <div className="space-y-2">
                    {opponents.map((opp) => {
                      const ratio = squadPower / Math.max(1, opp.power);
                      const badge =
                        ratio >= 1.05
                          ? { label: '우세', cls: 'bg-[#248732] text-white' }
                          : ratio >= 0.92
                          ? { label: '비등', cls: 'bg-[#d4890d] text-[#2e1603]' }
                          : { label: '강적', cls: 'bg-[#c9382e] text-white' };

                      return (
                        <div
                          key={opp.id}
                          className="ks-panel rounded-2xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded bg-[#4a2b12] text-[#ffe478] text-[9px] font-black">
                                #{opp.rank}
                              </span>
                              <span className="text-[12px] font-black text-[#2d1b0e] truncate">
                                {opp.allianceTag} {opp.name}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1.5">
                              {/* 3-Hero Lineup Portraits */}
                              <div className="flex items-center gap-1">
                                {opp.heroes.map((hid) => {
                                  const hDef = HEROES[hid];
                                  if (!hDef) return null;
                                  return (
                                    <div
                                      key={hid}
                                      className="w-7 h-7 rounded-lg overflow-hidden border border-[#8f6439] bg-[#3a1d08]"
                                      title={hDef.name}
                                    >
                                      <AssetImg assetKey={hDef.assetKey} alt={hDef.name} className="w-full h-full object-cover" />
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="text-[9.5px] font-bold text-[#63452a] leading-tight">
                                <div>전투력 <strong className="text-[#8a4706]">{formatNum(opp.power)}</strong></div>
                                <div className="text-[#1d7366] font-black">🪙 +{opp.rewardCoins} · 점수 +{opp.rewardPoints}</div>
                              </div>
                            </div>
                          </div>

                          <button
                            disabled={attemptsLeft <= 0}
                            onClick={() => {
                              const res = onChallengeArenaOpponent(opp.id);
                              if (res) setArenaResult(res);
                            }}
                            className="px-3.5 py-2.5 rounded-xl ks-btn-gold text-[11px] font-black shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            도전
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Compact Arena Coin Exchange Shop (경기장 교환소) */}
                  <div className="ks-panel rounded-2xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-serif-kr text-[12px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#8a4706]" />
                        <span>경기장 교환소 (전설 장비 · 망치)</span>
                      </h4>
                      <span className="text-[10.5px] font-black text-[#8a4706] tabular-nums">🪙 {arenaCoins}</span>
                    </div>
                    <div className="space-y-1.5">
                      {ARENA_SHOP_ITEMS.map((item) => (
                        <div
                          key={item.id}
                          className="ks-card rounded-xl p-2 flex items-center justify-between gap-2 border border-[#c8a873]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-lg">{item.icon}</span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-black text-[#2d1b0e] truncate">{item.name}</div>
                              <div className="text-[9.5px] font-bold text-[#63452a] truncate">{item.desc}</div>
                            </div>
                          </div>
                          <button
                            disabled={arenaCoins < item.cost}
                            onClick={() => onBuyArenaShopItem(item.id)}
                            className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black shrink-0 cursor-pointer disabled:opacity-45"
                          >
                            🪙 {item.cost}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
      </div>

      {/* Idle Loot Chest Reward Modal */}
      {showIdleModal && (
        <div
          className="absolute inset-0 z-50 bg-[#1f1005]/75 flex items-center justify-center p-4"
          onClick={() => setShowIdleModal(false)}
        >
          <div
            className="w-full max-w-[330px] ks-panel rounded-2xl p-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#ffe785] to-[#c97a0c] border-2 border-[#fff5c0] flex items-center justify-center">
                  <AssetImg assetKey="ui_harvest_crate" alt="방치 상자" className="w-7 h-7 object-contain" />
                </div>
                <div>
                  <h3 className="font-serif-kr text-sm font-black text-[#2d1b0e]">정벌 방치 보상 상자</h3>
                  <p className="text-[10px] font-bold text-[#63452a]">
                    누적 시간 {formatIdleTime(idleSec)} · 적재율 {idleFillPct}%
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowIdleModal(false)}
                className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="ks-card-inset rounded-xl p-2 flex items-center gap-2">
                <AssetImg assetKey="icon_rice" className="w-7 h-7 object-contain" />
                <div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">미곡</div>
                  <div className="text-xs font-black text-[#2d1b0e]">+{formatNum(idleRewards.rice)}</div>
                </div>
              </div>
              <div className="ks-card-inset rounded-xl p-2 flex items-center gap-2">
                <AssetImg assetKey="icon_wood" className="w-7 h-7 object-contain" />
                <div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">목재</div>
                  <div className="text-xs font-black text-[#2d1b0e]">+{formatNum(idleRewards.wood)}</div>
                </div>
              </div>
              <div className="ks-card-inset rounded-xl p-2 flex items-center gap-2">
                <AssetImg assetKey="ui_quest_scroll" className="w-7 h-7 object-contain" />
                <div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">병법 서책</div>
                  <div className="text-xs font-black text-[#1b6e5e]">+{idleRewards.xpBooks}권</div>
                </div>
              </div>
              <div className="ks-card-inset rounded-xl p-2 flex items-center gap-2">
                <AssetImg assetKey="icon_eunbyeong" className="w-7 h-7 object-contain" />
                <div>
                  <div className="text-[9.5px] font-bold text-[#63452a]">은병</div>
                  <div className="text-xs font-black text-[#8f4c06]">+{formatNum(idleRewards.eunbyeong)}</div>
                </div>
              </div>
            </div>

            <button
              onClick={handleClaimIdle}
              className="w-full py-2.5 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>방치 전리품 모두 수령</span>
            </button>
          </div>
        </div>
      )}

      {/* Live 5v5 Boss Battle Modal */}
      {activeBattle && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-3">
          <div className="w-full max-w-[390px] ks-panel rounded-2xl overflow-hidden animate-fade-up">
            <div className="px-3.5 py-2 ks-wood-header flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#ffe478] game-outline-sm truncate flex items-center gap-1">
                <Skull className="w-3.5 h-3.5 text-[#ff8a7a]" />
                {activeBattle.stageNum
                  ? `제 ${activeBattle.stageNum} 관문 · ${activeBattle.enemyName} 출현`
                  : activeBattle.title}
              </span>
              <button
                onClick={() => setActiveBattle(null)}
                className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="relative">
              <canvas ref={modalCanvasRef} width={360} height={225} className="w-full h-[215px] object-cover block" />
              {/* HP Bars */}
              <div className="absolute top-2 inset-x-3 flex justify-between gap-3 text-[10px] font-black">
                <div className="flex-1">
                  <div className="text-[#7bf28a] game-outline-sm mb-0.5">고려군 {allyPct}%</div>
                  <div className="h-2 rounded-full bg-[#261408]/80 border border-[#ffd95e]/60 overflow-hidden">
                    <div className="h-full bg-[#38b849]" style={{ width: `${allyPct}%` }} />
                  </div>
                </div>
                <div className="flex-1 text-right">
                  <div className="text-[#ff8f8f] game-outline-sm mb-0.5">{activeBattle.enemyName} {enemyPct}%</div>
                  <div className="h-2 rounded-full bg-[#261408]/80 border border-[#ff8f8f]/60 overflow-hidden">
                    <div className="h-full bg-[#ef4444] ml-auto" style={{ width: `${enemyPct}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3.5 space-y-2.5">
              {battleResult === 'fighting' ? (
                <button
                  onClick={triggerSquadBurst}
                  disabled={rage < 100}
                  className={`w-full py-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                    rage >= 100 ? 'ks-btn-gold animate-pulse-ring' : 'bg-[#e7d4ad] text-[#8a7558] border border-[#b59763]'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{rage >= 100 ? '고려 명장 합동 필살기 발동!' : `필살기 충전 중... ${rage}%`}</span>
                </button>
              ) : (
                <div className="text-center space-y-2.5">
                  <div className="flex items-center justify-center gap-1.5 text-lg font-serif-kr font-black text-[#7d3f04]">
                    <Award className="w-5 h-5 text-[#944d06]" />
                    <span>{battleResult === 'victory' ? '정벌 대승리!' : '전투 패배 — 영웅을 강화하세요'}</span>
                  </div>
                  <button
                    onClick={() => setActiveBattle(null)}
                    className="w-full py-2.5 rounded-xl ks-btn-celadon text-xs cursor-pointer"
                  >
                    확인
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Arena Battle Resolution Modal */}
      {arenaResult && (
        <div
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setArenaResult(null)}
        >
          <div
            className="w-full max-w-[330px] ks-panel rounded-2xl overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between">
              <span className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm">
                {arenaResult.won ? '🏆 경기장 대결 승리!' : '⚔️ 경기장 대결 종료'}
              </span>
              <button
                onClick={() => setArenaResult(null)}
                className="w-7 h-7 rounded-full ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-[#ffe478]" />
              </button>
            </div>
            <div className="p-4 text-center space-y-2.5">
              <div className="text-[12px] font-black text-[#2d1b0e]">
                상대: {arenaResult.opponentName}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="ks-card-inset rounded-xl p-2">
                  <div className="text-[9px] font-bold text-[#63452a]">현재 순위</div>
                  <div className="text-xs font-black text-[#8a4706]">#{arenaResult.newRank}</div>
                </div>
                <div className="ks-card-inset rounded-xl p-2">
                  <div className="text-[9px] font-bold text-[#63452a]">점수 획득</div>
                  <div className="text-xs font-black text-[#1d7366]">+{arenaResult.points}</div>
                </div>
                <div className="ks-card-inset rounded-xl p-2">
                  <div className="text-[9px] font-bold text-[#63452a]">경기장 주화</div>
                  <div className="text-xs font-black text-[#b52a20]">🪙 +{arenaResult.coins}</div>
                </div>
              </div>
              <button
                onClick={() => setArenaResult(null)}
                className="w-full py-2.5 rounded-xl ks-btn-green text-xs font-black cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
