import React, { useMemo, useState } from 'react';
import { Crown, Flag, Medal, Shield, Swords, Trophy, X } from 'lucide-react';
import { buildRankingsData } from '../data/gameData';
import type { GameState, RankingTabId } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const RANKING_TABS: { id: RankingTabId; label: string; icon: typeof Trophy }[] = [
  { id: 'power', label: '개인 전투력', icon: Crown },
  { id: 'alliance', label: '연맹 전투력', icon: Flag },
  { id: 'conquest', label: '정벌 관문', icon: Swords },
  { id: 'arena', label: '경기장 순위', icon: Shield },
];

export const RankingsModal: React.FC<{
  state: GameState;
  initialTab?: RankingTabId;
  onClose: () => void;
}> = ({ state, initialTab = 'power', onClose }) => {
  const [tab, setTab] = useState<RankingTabId>(initialTab);

  const { top15, selfEntry } = useMemo(() => buildRankingsData(state, tab), [state, tab]);
  const top3 = top15.slice(0, 3);
  const rest = top15.slice(3, 15);

  // Display podium order: 2nd (left) · 1st (center, taller) · 3rd (right)
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-[96] bg-black/74 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="rankings-modal"
    >
      <div
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Dark Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2a1608] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Trophy className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                개경 순위표
              </h2>
              <div className="text-[9.5px] font-bold text-[#ffd95e]">
                고려 서버 실시간 명예의 전당
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="rankings-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* 4 Ranking Tabs */}
        <div className="grid grid-cols-4 gap-1 px-2.5 pt-2 pb-1.5 bg-[#e6d0a6] border-b-2 border-[#c69f63] shrink-0">
          {RANKING_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                data-testid={'rankings-tab-' + t.id}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                }}
                className={
                  'py-1.5 px-1 rounded-xl text-[9.5px] font-black flex flex-col items-center gap-0.5 transition-all cursor-pointer ' +
                  (active
                    ? 'ks-btn-gold text-[#2b1504] shadow-sm'
                    : 'bg-[#f6e8c8] text-[#6a4420] border border-[#b58d52]')
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate leading-none">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Top-3 Podium + #4 ~ #15 List */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Top-3 Gold / Silver / Bronze Podium Cards */}
          <div className="grid grid-cols-3 gap-1.5 items-end pt-1">
            {podiumOrder.map((entry) => {
              const isFirst = entry.rank === 1;
              const isSecond = entry.rank === 2;
              const cardStyle = isFirst
                ? 'bg-gradient-to-b from-[#fff1a8] via-[#f6c445] to-[#d98c14] border-[#8a4d04] shadow-[0_4px_14px_rgba(217,140,20,0.45)] pb-2.5 pt-2'
                : isSecond
                ? 'bg-gradient-to-b from-[#f3f6fa] via-[#d3dde8] to-[#9fb0c2] border-[#526478] pb-2 pt-1.5'
                : 'bg-gradient-to-b from-[#f9dfc4] via-[#d99a62] to-[#a8612b] border-[#663410] pb-2 pt-1.5';
              const badgeStyle = isFirst
                ? 'bg-[#7a3f03] text-[#ffe985]'
                : isSecond
                ? 'bg-[#364657] text-[#edf4fb]'
                : 'bg-[#572909] text-[#ffdfc2]';

              return (
                <div
                  key={entry.rank + '-' + entry.name}
                  data-testid={'ranking-podium-' + entry.rank}
                  className={'rounded-2xl border-2 px-1.5 flex flex-col items-center text-center ' + cardStyle}
                >
                  <div className={'px-2 py-0.5 rounded-full text-[9px] font-black flex items-center gap-0.5 mb-1 ' + badgeStyle}>
                    {isFirst ? <Crown className="w-3 h-3" /> : <Medal className="w-3 h-3" />}
                    <span>{entry.rank}위</span>
                  </div>
                  <div
                    className={
                      'rounded-2xl overflow-hidden border-2 border-[#fff5dc] bg-[#3a1f0c] shadow ' +
                      (isFirst ? 'w-13 h-13' : 'w-11 h-11')
                    }
                  >
                    <AssetImg assetKey={entry.avatarKey} alt={entry.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-[9px] font-black text-[#4a2608] mt-1 leading-none">
                    [{entry.allianceTag}]
                  </div>
                  <div className="text-[10.5px] font-black text-[#261204] truncate w-full leading-tight mt-0.5">
                    {entry.name}
                  </div>
                  <div className="mt-1 px-1.5 py-0.5 rounded-lg bg-[#2e1707]/88 text-[9.5px] font-black text-[#ffe68a] tabular-nums">
                    {entry.scoreLabel}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scrollable Rank Rows #4 ~ #15 */}
          <div className="space-y-1.5">
            {rest.map((entry) => (
              <div
                key={entry.rank + '-' + entry.name}
                className={
                  'rounded-xl px-2.5 py-1.5 border flex items-center justify-between gap-2 ' +
                  (entry.isSelf
                    ? 'bg-[#fff2be] border-2 border-[#d4890d] shadow-sm'
                    : 'bg-[#f8edd5] border-[#d4bc90]')
                }
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-[#e2cca4] border border-[#b58d52] flex items-center justify-center text-[10px] font-black text-[#4e2d10] tabular-nums shrink-0">
                    {entry.rank}
                  </span>
                  <AssetImg
                    assetKey={entry.avatarKey}
                    alt={entry.name}
                    className="w-8 h-8 rounded-xl object-cover border border-[#a87c43] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-[#2d1b0e] truncate">
                      [{entry.allianceTag}] {entry.name}
                    </div>
                    <div className="text-[9px] font-bold text-[#7d5125] truncate">{entry.title}</div>
                  </div>
                </div>
                <span className="text-[11px] font-black text-[#7d3f04] tabular-nums shrink-0">
                  {entry.scoreLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pinned Live Player Rank Card at Bottom */}
        <div
          data-testid="rankings-self-card"
          className="px-3 py-2.5 bg-gradient-to-b from-[#4e2c14] to-[#2f1808] border-t-2 border-[#ffd95e] flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="px-2 py-1 rounded-xl bg-gradient-to-b from-[#ffe484] to-[#d4890d] border border-[#6e3f04] text-[11px] font-black text-[#2b1504] tabular-nums shrink-0">
              #{selfEntry.rank}
            </div>
            <AssetImg
              assetKey={selfEntry.avatarKey}
              alt={selfEntry.name}
              className="w-9 h-9 rounded-xl object-cover border-2 border-[#ffd95e] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11.5px] font-black text-[#fff6df] truncate">
                내 순위: #{selfEntry.rank} · {selfEntry.name}
              </div>
              <div className="text-[9px] font-bold text-[#ffd95e] truncate">
                {selfEntry.title} · 실시간 반영
              </div>
            </div>
          </div>
          <div className="px-2.5 py-1 rounded-xl ks-res-pill text-[11.5px] font-black text-[#ffe68a] tabular-nums shrink-0">
            {selfEntry.scoreLabel}
          </div>
        </div>
      </div>
    </div>
  );
};
