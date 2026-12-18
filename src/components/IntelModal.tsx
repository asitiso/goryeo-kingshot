import React, { useEffect, useState } from 'react';
import { Clock, Compass, Gift, Sparkles, Swords, X, Zap } from 'lucide-react';
import { HEROES, createInitialIntelMissions, formatNum } from '../data/gameData';
import type { GameState, IntelMission } from '../types';
import { sound } from '../engine/sound';

interface IntelModalProps {
  state: GameState;
  onClose: () => void;
  onRunMission: (missionId: string) => void;
  onClaimAll: () => void;
  onRefillStamina: (mode: 'item' | 'eunbyeong') => void;
}

const KIND_META: Record<IntelMission['kind'], { label: string; icon: string; badge: string }> = {
  rescue: { label: '피난민 구출', icon: '🏕️', badge: 'bg-[#1d7366] text-[#d6fff5]' },
  scout: { label: '척후 격파', icon: '⚔️', badge: 'bg-[#b52a20] text-[#fff5dc]' },
  beast: { label: '야수 토벌', icon: '🐻', badge: 'bg-[#8f4c06] text-[#fff5dc]' },
  escort: { label: '상단 호위', icon: '🐎', badge: 'bg-[#6b21a8] text-[#f3e8ff]' },
};

function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const IntelModal: React.FC<IntelModalProps> = ({
  state,
  onClose,
  onRunMission,
  onClaimAll,
  onRefillStamina,
}) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const missions = state.intelMissions || createInitialIntelMissions();
  const stamina = typeof state.stamina === 'number' ? state.stamina : 120;
  const resetAt = state.intelResetAt || now + 8 * 3600 * 1000;
  const readyCount = missions.filter((m) => m.status === 'completed').length;
  const doneCount = missions.filter((m) => m.status === 'claimed').length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-2.5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] max-h-[88dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#ffe478]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                정찰탑 첩보 임무 ({doneCount}/{missions.length})
              </h3>
              <p className="text-[10px] font-bold text-[#f5e2bf] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#7bf28a]" />
                <span>8시간 주기 갱신 · 남음 {formatCountdown(resetAt - now)}</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 text-[#ffe8a3]" />
          </button>
        </div>

        {/* Stamina & Batch Claim Ribbon */}
        <div className="px-3 py-2 bg-[#e6d1a5] border-b border-[#b98d4b] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3e2412] border border-[#ffd95e] text-[11px] font-black text-[#ffe478] tabular-nums">
              <Zap className="w-3.5 h-3.5 text-[#7bf28a]" />
              <span>체력 {stamina}/120</span>
            </div>
            <button
              onClick={() => onRefillStamina((state.bag.stamina_tonic || 0) > 0 ? 'item' : 'eunbyeong')}
              className="px-2 py-1 rounded-lg ks-btn-gold text-[10px] font-black cursor-pointer"
            >
              +보충
            </button>
          </div>

          <button
            disabled={readyCount === 0}
            onClick={onClaimAll}
            className={[
              'px-2.5 py-1 rounded-xl text-[10.5px] font-black flex items-center gap-1 cursor-pointer',
              readyCount > 0 ? 'ks-btn-green' : 'ks-card-inset text-[#8a6a45]',
            ].join(' ')}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>일괄 수령 ({readyCount})</span>
          </button>
        </div>

        {/* Missions List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
          {missions.map((m) => {
            const meta = KIND_META[m.kind];
            const heroName = m.rewards.heroId ? HEROES[m.rewards.heroId]?.name : null;
            return (
              <div
                key={m.id}
                className={[
                  'ks-card rounded-xl p-2.5 border',
                  m.status === 'claimed'
                    ? 'opacity-60 border-[#c8a873]'
                    : m.rarity === 'SSR'
                    ? 'border-[#d99b26] ring-1 ring-[#f5b82e]/40'
                    : 'border-[#c8a873]',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-1">
                      <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${meta.badge}`}>
                        {meta.icon} {meta.label}
                      </span>
                      <span
                        className={[
                          'px-1.5 py-0.5 rounded text-[8.5px] font-black',
                          m.rarity === 'SSR'
                            ? 'bg-[#f5b82e] text-[#2e1603]'
                            : m.rarity === 'SR'
                            ? 'bg-[#9333ea] text-white'
                            : 'bg-[#2563eb] text-white',
                        ].join(' ')}
                      >
                        {m.rarity === 'SSR' ? '★★★ 전설' : m.rarity === 'SR' ? '★★ 영웅' : '★ 희귀'}
                      </span>
                      <span className="text-[11.5px] font-black text-[#2d1b0e]">{m.title}</span>
                    </div>
                    <p className="text-[10px] font-bold text-[#63452a] mt-1 leading-snug">{m.desc}</p>

                    {/* Rewards Strip */}
                    <div className="mt-1.5 flex flex-wrap gap-1 text-[9.5px] font-black text-[#4a2b13]">
                      {m.rewards.shards && heroName && (
                        <span className="px-1.5 py-0.5 rounded bg-[#fff4d4] border border-[#d9a441]">
                          🌟 {heroName} 조각 ×{m.rewards.shards}
                        </span>
                      )}
                      {m.rewards.hammers && (
                        <span className="px-1.5 py-0.5 rounded bg-[#fff4d4] border border-[#d9a441]">
                          🔨 단조 망치 ×{m.rewards.hammers}
                        </span>
                      )}
                      {m.rewards.speedups && (
                        <span className="px-1.5 py-0.5 rounded bg-[#fff4d4] border border-[#d9a441]">
                          ⚡ 가속령 ×{m.rewards.speedups}
                        </span>
                      )}
                      {m.rewards.rice && (
                        <span className="px-1.5 py-0.5 rounded bg-[#f5e8cb] border border-[#c8a873]">
                          🌾 {formatNum(m.rewards.rice)}
                        </span>
                      )}
                      {m.rewards.iron && (
                        <span className="px-1.5 py-0.5 rounded bg-[#f5e8cb] border border-[#c8a873]">
                          ⚒️ {formatNum(m.rewards.iron)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    disabled={m.status === 'claimed'}
                    onClick={() => onRunMission(m.id)}
                    className={[
                      'px-2.5 py-2 rounded-xl text-[10px] font-black shrink-0 flex flex-col items-center gap-0.5 cursor-pointer',
                      m.status === 'claimed'
                        ? 'ks-card-inset text-[#7a5b39]'
                        : m.status === 'completed'
                        ? 'ks-btn-gold'
                        : 'ks-btn-green',
                    ].join(' ')}
                  >
                    {m.status === 'claimed' ? (
                      <span>완료됨</span>
                    ) : m.status === 'completed' ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>보상 수령</span>
                      </>
                    ) : (
                      <>
                        <Swords className="w-3.5 h-3.5" />
                        <span>출정 (⚡{m.staminaCost})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
