import React, { useEffect, useRef, useState } from 'react';
import { Award, Check, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { getCanvasImage, getHeroBattleSpriteKey, preloadBattleAssets } from '../assets';
import { ARENA_RIVALS, CONQUEST_STAGES, HEROES, HERO_LIST, formatNum, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface ConquestViewProps {
  state: GameState;
  onToggleSquad: (heroId: string) => void;
  onStageWin: (stageId: number, rewardRice: number, rewardXp: number, rewardEun: number) => void;
  onArenaWin: (newRank: number, rewardEun: number, points: number) => void;
}

interface BattleRequest {
  mode: 'stage' | 'arena';
  title: string;
  enemyName: string;
  enemyPower: number;
  onWin: () => void;
}

export const ConquestView: React.FC<ConquestViewProps> = ({
  state,
  onToggleSquad,
  onStageWin,
  onArenaWin,
}) => {
  const [subTab, setSubTab] = useState<'stages' | 'arena'>('stages');
  const [activeBattle, setActiveBattle] = useState<BattleRequest | null>(null);
  const [battleResult, setBattleResult] = useState<'fighting' | 'victory' | 'defeat'>('fighting');
  const [allyPct, setAllyPct] = useState(100);
  const [enemyPct, setEnemyPct] = useState(100);
  const [rage, setRage] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const squadPower = state.squad.reduce((acc, id) => acc + getHeroStats(id, state).power, 0);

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
    sim.flash = 0.35;
    const burst = Math.round(squadPower * 0.42);
    sim.enemyHp = Math.max(0, sim.enemyHp - burst);
    sound.cannon();
  };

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

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const sim = battleSimRef.current;
      sim.t += dt;

      if (!sim.ended) {
        sim.rage = Math.min(100, sim.rage + dt * 22);
        sim.enemyHp = Math.max(0, sim.enemyHp - squadPower * 0.28 * dt);
        sim.allyHp = Math.max(0, sim.allyHp - activeBattle.enemyPower * 0.23 * dt);
        if (sim.flash > 0) sim.flash = Math.max(0, sim.flash - dt);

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

      // Draw 5v5 Battle Canvas
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const W = c.width;
          const H = c.height;
          const bg = getCanvasImage('bg_conquest_valley');
          if (bg) ctx.drawImage(bg, 0, 0, W, H);
          else {
            ctx.fillStyle = '#1b1510';
            ctx.fillRect(0, 0, W, H);
          }

          if (sim.flash > 0) {
            ctx.fillStyle = `rgba(255, 224, 130, ${sim.flash})`;
            ctx.fillRect(0, 0, W, H);
          }

          const bob = Math.sin(sim.t * 8) * 3;
          // Draw Allies on Left (2 front, 3 back) as full-body Kingdom Rush chibi battle hero sprites!
          const allyCoords = [
            { x: 122, y: 88 },
            { x: 122, y: 154 },
            { x: 58, y: 66 },
            { x: 58, y: 120 },
            { x: 58, y: 174 },
          ];
          state.squad.slice(0, 5).forEach((hid, idx) => {
            const p = allyCoords[idx];
            const h = HEROES[hid];
            if (!h) return;
            const spriteKey = getHeroBattleSpriteKey(hid);
            const img = getCanvasImage(spriteKey);
            const phase = sim.t * 7.5 + idx * 1.1;
            const walkBob = Math.abs(Math.sin(phase)) * 4;
            const lunge = !sim.ended ? Math.max(0, Math.sin(sim.t * 5 + idx * 0.9)) * 6 : 0;
            const tilt = Math.sin(phase) * 0.06;
            const drawX = p.x + lunge;
            const drawY = p.y - walkBob;

            ctx.save();
            // Ground contact shadow
            ctx.fillStyle = 'rgba(26, 14, 5, 0.42)';
            ctx.beginPath();
            ctx.ellipse(drawX, p.y + 22, 18, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Golden rage aura when squad burst is ready
            if (sim.rage >= 100) {
              ctx.strokeStyle = 'rgba(255, 217, 94, 0.92)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(drawX, p.y + 22, 22 + Math.sin(sim.t * 10) * 2, 8.5, 0, 0, Math.PI * 2);
              ctx.stroke();
            }

            ctx.translate(drawX, drawY);
            ctx.rotate(tilt);
            if (img) {
              ctx.drawImage(img, -28, -32, 56, 56);
            }
            ctx.restore();

            // Tiny crisp Korean name tag above hero head
            ctx.save();
            ctx.font = '900 9px "Noto Sans KR", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#241205';
            ctx.strokeText(h.name, drawX, drawY - 32);
            ctx.fillStyle = '#fff5dc';
            ctx.fillText(h.name, drawX, drawY - 32);
            ctx.restore();
          });

          // Draw Enemies on Right
          const enemyImg = getCanvasImage('unit_enemy_khitan');
          const bossImg = getCanvasImage('unit_enemy_boss');
          const enemyCoords = [
            { x: 242, y: 85, boss: false },
            { x: 242, y: 150, boss: false },
            { x: 300, y: 68, boss: false },
            { x: 304, y: 120, boss: true },
            { x: 300, y: 170, boss: false },
          ];
          enemyCoords.forEach((p) => {
            const img = p.boss ? bossImg : enemyImg;
            const sz = p.boss ? 62 : 46;
            if (img) ctx.drawImage(img, p.x - sz / 2, p.y - sz / 2 - bob, sz, sz);
          });

          // Clash sparks in center
          if (!sim.ended) {
            ctx.strokeStyle = '#ffcf54';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(145, 118 + Math.sin(sim.t * 16) * 20);
            ctx.lineTo(215, 118 - Math.cos(sim.t * 16) * 20);
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [activeBattle]);

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Sub-navigation: 정벌 vs 경기장 */}
      <div className="px-3 pt-2.5 pb-2 border-b border-[#c8a873] flex items-center justify-between gap-2">
        <div className="flex gap-1.5 flex-1">
          <button
            onClick={() => {
              sound.tap();
              setSubTab('stages');
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
              subTab === 'stages' ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            정벌 (제1~5장)
          </button>
          <button
            onClick={() => {
              sound.tap();
              setSubTab('arena');
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
              subTab === 'arena' ? 'ks-btn-celadon' : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            경기장 (#{state.arenaRank}위)
          </button>
        </div>
      </div>

      {/* 5-Hero Squad Formation Bar */}
      <div className="px-3 py-2 bg-[#ecdbb7] border-b border-[#c8a873]">
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="font-black text-[#7d3f04] flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#1b6e5e]" />
            출전 편성 (전열 2 · 후열 3)
          </span>
          <span className="text-[11px] font-black text-[#8f4c06]">부대 전투력 {formatNum(squadPower)}</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked).map((h) => {
            const inSquad = state.squad.includes(h.id);
            return (
              <button
                key={h.id}
                onClick={() => onToggleSquad(h.id)}
                className={`relative w-12 shrink-0 rounded-lg p-0.5 border-2 transition-all cursor-pointer ${
                  inSquad ? 'border-[#f0c96e] bg-[#3a2810]' : 'border-[#4a3c2c] bg-[#e7d4ad] opacity-55'
                }`}
              >
                <AssetImg assetKey={h.assetKey} className="w-full aspect-square object-cover rounded" />
                <div className="text-[8px] font-black text-center text-white truncate mt-0.5">{h.name}</div>
                {inSquad && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#5ca490] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage List or Arena Ladder */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
        {subTab === 'stages'
          ? CONQUEST_STAGES.map((st) => {
              const cleared = state.conquestStage >= st.id;
              const unlocked = st.id <= state.conquestStage + 1;
              return (
                <div
                  key={st.id}
                  className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${
                    cleared
                      ? 'bg-[#19241e]/80 border-[#5ca490]/45'
                      : unlocked
                      ? 'ks-panel border-[#e6b85c]/60'
                      : 'bg-[#ecdbb7] border-[#3d3327] opacity-60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-[#1b6e5e]">{st.chapter}</div>
                    <div className="text-xs font-black text-[#2d1b0e] truncate">{st.name}</div>
                    <div className="text-[10px] text-[#63452a] mt-0.5">
                      적장: {st.enemyName} · 권장 전투력 {formatNum(st.power)}
                    </div>
                  </div>
                  <button
                    disabled={!unlocked}
                    onClick={() => {
                      sound.drum();
                      setActiveBattle({
                        mode: 'stage',
                        title: st.name,
                        enemyName: st.enemyName,
                        enemyPower: st.power,
                        onWin: () => onStageWin(st.id, st.rewardRice, st.rewardXp, st.rewardEun),
                      });
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 cursor-pointer ${
                      cleared
                        ? 'bg-[#2a4a3d] text-[#a9eedb] border border-[#6bb9a4]/50'
                        : unlocked
                        ? 'ks-btn-red'
                        : 'bg-[#e7d4ad] text-[#6e6251]'
                    }`}
                  >
                    {cleared ? '재도전' : unlocked ? '출정!' : '잠김'}
                  </button>
                </div>
              );
            })
          : ARENA_RIVALS.map((rv) => (
              <div
                key={rv.id}
                className="ks-panel rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#2c1e15] border border-[#e6b85c]/50 flex items-center justify-center font-black text-xs text-[#7d3f04] shrink-0">
                    #{rv.rank}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[#2d1b0e] truncate">{rv.name}</div>
                    <div className="text-[10px] text-[#63452a]">{rv.title} · 전투력 {formatNum(rv.power)}</div>
                    <div className="text-[10px] text-[#1b6e5e] font-bold">승리 보상: 은병 +{rv.rewardEun}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    sound.drum();
                    setActiveBattle({
                      mode: 'arena',
                      title: `경기장 대결 — #${rv.rank} ${rv.name}`,
                      enemyName: rv.name,
                      enemyPower: rv.power,
                      onWin: () => onArenaWin(rv.rank, rv.rewardEun, rv.points),
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl ks-btn-gold text-xs shrink-0 cursor-pointer"
                >
                  도전
                </button>
              </div>
            ))}
      </div>

      {/* Live 5v5 Battle Modal */}
      {activeBattle && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-3">
          <div className="w-full max-w-[390px] ks-panel rounded-2xl overflow-hidden animate-fade-up">
            <div className="px-3.5 py-2.5 bg-[#e7d4ad] border-b border-[#e6b85c]/40 flex items-center justify-between">
              <span className="text-xs font-black text-[#7d3f04] truncate">{activeBattle.title}</span>
              <span className="text-[10px] font-bold text-[#ff978c]">VS {activeBattle.enemyName}</span>
            </div>

            <div className="relative">
              <canvas ref={canvasRef} width={360} height={225} className="w-full h-[210px] object-cover" />
              {/* HP Bars */}
              <div className="absolute top-2 inset-x-3 flex justify-between gap-3 text-[10px] font-black">
                <div className="flex-1">
                  <div className="text-[#1b6e5e] mb-0.5">아군 {allyPct}%</div>
                  <div className="h-2 rounded-full bg-[#261408]/70 overflow-hidden">
                    <div className="h-full bg-[#5ca490]" style={{ width: `${allyPct}%` }} />
                  </div>
                </div>
                <div className="flex-1 text-right">
                  <div className="text-[#ff8f8f] mb-0.5">적군 {enemyPct}%</div>
                  <div className="h-2 rounded-full bg-[#261408]/70 overflow-hidden">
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
                    rage >= 100 ? 'ks-btn-gold animate-pulse-ring' : 'bg-[#e7d4ad] text-[#9b8d77] border border-[#524636]'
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
    </div>
  );
};
