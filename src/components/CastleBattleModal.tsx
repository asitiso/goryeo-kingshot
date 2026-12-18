import React, { useEffect, useState } from 'react';
import { Crown, Shield, Swords, Trophy, X, CheckCircle2, Flame } from 'lucide-react';
import { HEROES, KVK_REWARD_MILESTONES, computeTotalPower, formatNum } from '../data/gameData';
import type { GameState } from '../types';
import { sound } from '../engine/sound';
import { AssetImg } from './AssetImg';

export interface CastleAttackResult {
  victory: boolean;
  targetName: string;
  myPower: number;
  enemyPower: number;
  kvkPoints: number;
  progressGain: number;
  eunReward: number;
  troopsInjured: number;
}

interface CastleBattleModalProps {
  state: GameState;
  onClose: () => void;
  onAttackTarget: (target: 'throne' | 'east' | 'west' | 'south' | 'north') => CastleAttackResult;
  onClaimKvkReward: (milestone: number) => void;
}

export const CastleBattleModal: React.FC<CastleBattleModalProps> = ({
  state,
  onClose,
  onAttackTarget,
  onClaimKvkReward,
}) => {
  const [subTab, setSubTab] = useState<'castle' | 'kvk'>('castle');
  const [selectedTarget, setSelectedTarget] = useState<'throne' | 'east' | 'west' | 'south' | 'north'>('throne');
  const [battling, setBattling] = useState(false);
  const [battleProgress, setBattleProgress] = useState(0);
  const [lastResult, setLastResult] = useState<CastleAttackResult | null>(null);

  const cb = state.castleBattle;
  const myPower = computeTotalPower(state);
  const totalTroops =
    state.troops.infantry.count +
    state.troops.cavalry.count +
    state.troops.archer.count +
    state.troops.monk.count;
  const capturedCount = cb.turrets.filter((t) => t.captured).length;
  const isKing = cb.captureProgress >= 100 && cb.throneHolder === state.lordName;

  useEffect(() => {
    if (!battling) return;
    let p = 0;
    const id = setInterval(() => {
      p += 16;
      setBattleProgress(Math.min(100, p));
      if (p >= 100) {
        clearInterval(id);
        const res = onAttackTarget(selectedTarget);
        setLastResult(res);
        setBattling(false);
      }
    }, 110);
    return () => clearInterval(id);
  }, [battling, onAttackTarget, selectedTarget]);

  const launchRally = (target: 'throne' | 'east' | 'west' | 'south' | 'north') => {
    if (battling) return;
    sound.drum();
    setSelectedTarget(target);
    setLastResult(null);
    setBattleProgress(0);
    setBattling(true);
  };

  const myTotal = cb.kvkScoreMyServer;
  const enemyTotal = cb.kvkScoreEnemyServer;
  const mySharePct = Math.round((myTotal / Math.max(1, myTotal + enemyTotal)) * 100);

  const leaderboard = [
    { rank: 1, name: '[高麗] 강감찬 장군', server: '#101 개경', score: 6420 },
    { rank: 2, name: '[元] 정동행성 살리타', server: '#102 대도', score: 5890 },
    { rank: 3, name: '[高麗] 윤관 별무반장', server: '#101 개경', score: 4510 },
    {
      rank: cb.myContribution >= 4510 ? 3 : cb.myContribution >= 2000 ? 4 : 5,
      name: `[${state.alliance.tag}] ${state.lordName} (나)`,
      server: '#101 개경',
      score: cb.myContribution,
      isMe: true,
    },
  ].sort((a, b) => b.score - a.score);

  return (
    <div className="absolute inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 animate-fade-up">
      <div className="w-full max-w-[408px] goryeo-panel rounded-2xl overflow-hidden flex flex-col max-h-[88dvh]">
        {/* Header */}
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#3d1712] via-[#2b1e16] to-[#172823] border-b border-[#e6b85c]/40 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-4 h-4 text-[#ffd966] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black text-[#ffe6a3] truncate">
                개경 왕성 쟁탈전 · 양계 대전쟁
              </div>
              <div className="text-[10px] text-[#cbbba0] truncate">
                만월대 옥좌 쟁탈 & 서버 대항전 (KvK)
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/50 border border-white/15 flex items-center justify-center text-[#cbbba0] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-2 border-b border-[#d6a954]/20 bg-black/35 text-xs font-extrabold">
          <button
            onClick={() => {
              sound.tap();
              setSubTab('castle');
            }}
            className={`py-2.5 cursor-pointer flex items-center justify-center gap-1.5 ${
              subTab === 'castle'
                ? 'text-[#ffe6a3] border-b-2 border-[#f0c96e] bg-[#f0c96e]/10'
                : 'text-[#9e9484]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>만월대 왕성 쟁탈전</span>
          </button>
          <button
            onClick={() => {
              sound.tap();
              setSubTab('kvk');
            }}
            className={`py-2.5 cursor-pointer flex items-center justify-center gap-1.5 ${
              subTab === 'kvk'
                ? 'text-[#ffe6a3] border-b-2 border-[#f0c96e] bg-[#f0c96e]/10'
                : 'text-[#9e9484]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>양계 대전쟁 (KvK)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {subTab === 'castle' ? (
            <>
              {/* Throne Overview Card */}
              <div className="rounded-xl p-3 bg-gradient-to-br from-[#2b1a14] via-[#1c1a17] to-[#12231e] border border-[#e6b85c]/45 relative overflow-hidden">
                <div className="flex items-center gap-3">
                  <div className="relative w-20 h-20 shrink-0 rounded-xl bg-black/45 border border-[#e6b85c]/40 p-1 flex items-center justify-center">
                    <AssetImg
                      assetKey="building_royal_palace"
                      alt="개경 만월대 왕성"
                      className="w-full h-full object-contain drop-shadow"
                    />
                    {isKing && (
                      <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#f0c96e] text-[#2a1905] text-[9px] font-black">
                        국왕
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-[#ff9f8e] px-1.5 py-0.5 rounded bg-[#4a1812] border border-[#e85d4c]/40">
                        현재 점령: {cb.throneAlliance}
                      </span>
                      <span className="text-[10px] font-extrabold text-[#7fe0c5]">
                        성루 {capturedCount}/4
                      </span>
                    </div>
                    <div className="text-sm font-black text-[#fff3d1] mt-1 truncate">
                      옥좌 수비대장 · {cb.throneHolder}
                    </div>
                    <div className="text-[11px] text-[#cbbba0] mt-0.5 flex items-center gap-2">
                      <span>수비 전투력 {formatNum(cb.garrisonPower)}</span>
                      <span className="text-[#ffe6a3]">· 아군 {formatNum(myPower)}</span>
                    </div>
                  </div>
                </div>

                {/* Live Capture Progress Bar */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                    <span className="text-[#ffe6a3]">고려 왕성 점령도 (100% 시 국왕 즉위)</span>
                    <span className="text-[#7fe0c5] tabular-nums">{cb.captureProgress}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/65 overflow-hidden border border-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#2e9f82] via-[#7fe0c5] to-[#ffe18c] transition-all duration-300"
                      style={{ width: `${cb.captureProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 4 Turret Forts (동서남북 성루) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#ffe6a3]">
                    동서남북 4성루 (점령 시 집결 공격력 +12%/개)
                  </span>
                  <span className="text-[10px] text-[#8ae3c8] font-bold">
                    현재 보너스 +{capturedCount * 12}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {cb.turrets.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-xl p-2 border flex flex-col justify-between gap-1.5 ${
                        t.captured
                          ? 'bg-[#122a23]/80 border-[#68d3b4]/50'
                          : 'bg-[#2a1513]/75 border-[#e85d4c]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-[11px] font-black text-white truncate">{t.name}</div>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                            t.captured
                              ? 'bg-[#1d4c3e] text-[#8ae3c8]'
                              : 'bg-[#4f1b16] text-[#ff9f8e]'
                          }`}
                        >
                          {t.captured ? '아군' : '몽골군'}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#cbbba0] flex items-center justify-between">
                        <span>전투력 {formatNum(t.garrisonPower)}</span>
                        <button
                          disabled={battling}
                          onClick={() => launchRally(t.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer active:scale-95 ${
                            t.captured
                              ? 'bg-[#1c3d32] text-[#8ae3c8] border border-[#68d3b4]/40'
                              : 'bg-[#a83226] text-white border border-[#ff8b7b]/50'
                          }`}
                        >
                          {t.captured ? '방어 지원' : '탈환 출격'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Real 5-Hero + Troop Battle Preview vs Mongol Garrison */}
              <div className="rounded-xl p-2.5 bg-black/45 border border-[#d6a954]/30">
                <div className="text-[11px] font-black text-[#ffe6a3] mb-2 flex items-center justify-between">
                  <span>집결 출전 5인 영웅 & 병력 ({formatNum(totalTroops)}명)</span>
                  <span className="text-[10px] text-[#ff9f8e]">적군: 몽골 기마 수비대</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  {/* Player 5-hero squad */}
                  <div className="flex items-center -space-x-1.5">
                    {state.squad.slice(0, 5).map((hid) => {
                      const h = HEROES[hid];
                      if (!h) return null;
                      return (
                        <div
                          key={hid}
                          className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#f0c96e] bg-[#1a1510] shadow"
                          title={h.name}
                        >
                          <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover" />
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs font-black text-[#ffcf54] shrink-0">VS</div>

                  {/* Enemy Mongol Garrison */}
                  <div className="flex items-center gap-1">
                    <div className="w-11 h-11 rounded-lg bg-[#381613] border border-[#e85d4c]/60 p-0.5 flex items-center justify-center">
                      <AssetImg assetKey="unit_enemy_mongol" alt="몽골 기마병" className="w-full h-full object-contain" />
                    </div>
                    <div className="w-11 h-11 rounded-lg bg-[#381613] border border-[#e85d4c]/60 p-0.5 flex items-center justify-center">
                      <AssetImg assetKey="unit_enemy_boss" alt="수비대장" className="w-full h-full object-contain" />
                    </div>
                  </div>
                </div>

                {/* Live Clash Bar when battling */}
                {battling && (
                  <div className="mt-2.5 p-2 rounded-lg bg-[#2a1612] border border-[#ff8b7b]/40">
                    <div className="flex items-center justify-between text-[10px] font-black text-[#ffe6a3] mb-1">
                      <span className="flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-[#ff8b7b] animate-pulse" />
                        5인 영웅 집결 공성전 교전 중...
                      </span>
                      <span>{battleProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-black/60 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#e85d4c] via-[#f0c96e] to-[#7fe0c5] transition-all duration-100"
                        style={{ width: `${battleProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Battle Result Report */}
                {lastResult && !battling && (
                  <div
                    className={`mt-2.5 p-2.5 rounded-lg border text-[11px] ${
                      lastResult.victory
                        ? 'bg-[#122e24]/90 border-[#68d3b4]/60 text-[#d6fff0]'
                        : 'bg-[#361714]/90 border-[#e85d4c]/60 text-[#ffd8d3]'
                    }`}
                  >
                    <div className="font-black flex items-center justify-between">
                      <span>
                        {lastResult.victory ? '🎉 공성 집결 대승!' : '🛡️ 강습 분전 (전투력 보강 권장)'} · {lastResult.targetName}
                      </span>
                      <span className="text-[#ffe6a3]">+{lastResult.kvkPoints} KvK</span>
                    </div>
                    <div className="text-[10px] opacity-90 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>점령도 +{lastResult.progressGain}%</span>
                      <span>은병 +{lastResult.eunReward}</span>
                      <span>부상병 {lastResult.troopsInjured}명 (혜민국 치료)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Primary Rally CTA */}
              <button
                disabled={battling}
                onClick={() => launchRally('throne')}
                className="w-full py-3 rounded-xl goryeo-btn-crimson text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60"
              >
                <Swords className="w-4 h-4" />
                <span>
                  {battling
                    ? '만월대 왕성 교전 진행 중...'
                    : isKing
                    ? '👑 개경 만월대 왕성 수비 훈련 & KvK 점수 획득'
                    : '개경 만월대 왕성 집결 공성전 개시!'}
                </span>
              </button>
            </>
          ) : (
            <>
              {/* Server vs Server Score Comparison */}
              <div className="rounded-xl p-3 bg-gradient-to-br from-[#162823] via-[#1c1a17] to-[#2e1714] border border-[#e6b85c]/40">
                <div className="text-center text-xs font-black text-[#ffe6a3] mb-2">
                  양계 대전쟁 (서버 대항전 KvK 실시간 현황)
                </div>
                <div className="flex items-center justify-between text-[11px] font-black mb-1">
                  <span className="text-[#8ae3c8]">#101 고려 개경</span>
                  <span className="text-[#ff9f8e]">#102 북방 대도</span>
                </div>
                <div className="flex items-center justify-between text-xs font-black tabular-nums mb-1.5">
                  <span className="text-white">{formatNum(myTotal)}</span>
                  <span className="text-white">{formatNum(enemyTotal)}</span>
                </div>
                <div className="h-3 rounded-full bg-[#7a231c] overflow-hidden border border-white/15 flex">
                  <div
                    className="h-full bg-gradient-to-r from-[#237f66] to-[#7fe0c5] transition-all duration-300"
                    style={{ width: `${mySharePct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-[#cbbba0]">
                  <span>내 KvK 기여도: <b className="text-[#ffe6a3]">{formatNum(cb.myContribution)}점</b></span>
                  <span>왕성 전투 승리: <b className="text-[#8ae3c8]">{cb.battlesWon}회</b></span>
                </div>
              </div>

              {/* KvK Milestone Rewards */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-black text-[#ffe6a3] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#7fe0c5]" />
                  <span>양계 대전쟁 개인 공훈 보상 (태조 왕건 조각)</span>
                </div>
                {KVK_REWARD_MILESTONES.map((m) => {
                  const claimed = cb.claimedRewards.includes(m.score);
                  const canClaim = !claimed && cb.myContribution >= m.score;
                  return (
                    <div
                      key={m.score}
                      className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                        claimed
                          ? 'bg-black/25 border-white/10 opacity-65'
                          : canClaim
                          ? 'bg-[#193026] border-[#68d3b4]/60'
                          : 'bg-black/40 border-[#d6a954]/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white">
                          {m.label} ({formatNum(m.score)}점)
                        </div>
                        <div className="text-[10px] text-[#cbbba0] mt-0.5">
                          은병 +{m.eunbyeong} · 모집령 ×{m.tokens} · <b className="text-[#ffe6a3]">태조 왕건 조각 ×{m.wangGeonShards}</b>
                        </div>
                      </div>
                      <button
                        disabled={!canClaim}
                        onClick={() => onClaimKvkReward(m.score)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${
                          claimed
                            ? 'bg-white/10 text-[#9e9484]'
                            : canClaim
                            ? 'goryeo-btn-gold'
                            : 'bg-white/10 text-[#9e9484]'
                        }`}
                      >
                        {claimed ? (
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 완료
                          </span>
                        ) : canClaim ? (
                          '수령'
                        ) : (
                          '진행 중'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* KvK Leaderboard */}
              <div className="rounded-xl p-2.5 bg-black/40 border border-[#d6a954]/25">
                <div className="text-[11px] font-black text-[#ffe6a3] mb-2">
                  실시간 양계 대전쟁 공훈 순위
                </div>
                <div className="space-y-1.5">
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.name}
                      className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] ${
                        row.isMe
                          ? 'bg-[#2a2315] border border-[#f0c96e]/50 font-black text-[#ffe6a3]'
                          : 'bg-white/5 text-[#e6dfd1]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-4 text-center font-black text-[#f0c96e]">{idx + 1}</span>
                        <span className="truncate">{row.name}</span>
                        <span className="text-[9px] text-[#9e9484] shrink-0">{row.server}</span>
                      </div>
                      <span className="tabular-nums font-extrabold shrink-0">{formatNum(row.score)}점</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
