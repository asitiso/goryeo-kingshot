import React, { useState } from 'react';
import { Check, Crown, Flame, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';
import {
  TRUEGOLD_BUILDINGS,
  TRUEGOLD_DAILY_REFINE_LIMIT,
  TRUEGOLD_MAX_TIER,
  TRUEGOLD_SEGMENTS_PER_TIER,
  createInitialTruegoldState,
  formatNum,
  getTruegoldBonuses,
  getTruegoldRefineCost,
  getTruegoldSegmentCost,
} from '../data/gameData';
import type { GameState, TruegoldBuildingId } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TruegoldModalProps {
  state: GameState;
  onClose: () => void;
  onRefineTruegold: () => void;
  onUpgradeSegment: (buildingId: TruegoldBuildingId) => void;
}

const TruegoldCrystalSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="tgGemGrad" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fff3a8" />
        <stop offset="48%" stopColor="#f5b82e" />
        <stop offset="100%" stopColor="#b85d0a" />
      </linearGradient>
    </defs>
    <polygon
      points="16,2 27,10 23,28 9,28 5,10"
      fill="url(#tgGemGrad)"
      stroke="#5c2d06"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <polygon points="16,2 22,11 16,26 10,11" fill="#fff7c9" fillOpacity="0.48" />
    <path d="M5 10 L16 14 L27 10" stroke="#7a3e09" strokeWidth="1.4" strokeOpacity="0.65" />
    <circle cx="13" cy="8.5" r="1.7" fill="#ffffff" fillOpacity="0.85" />
  </svg>
);

const CrucibleSvg: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="cruciblePot" x1="10" y1="18" x2="38" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7a4c28" />
        <stop offset="55%" stopColor="#4c2b13" />
        <stop offset="100%" stopColor="#2c1708" />
      </linearGradient>
      <linearGradient id="moltenGold" x1="14" y1="14" x2="34" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fff7b8" />
        <stop offset="55%" stopColor="#ffc533" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <path
      d="M17 15 C18 8, 22 6, 24 4 C26 8, 29 7, 30 14 C32 10, 34 12, 33 17"
      fill="#ffcf4a"
      stroke="#9a3412"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <ellipse cx="24" cy="20" rx="13.5" ry="4.5" fill="url(#moltenGold)" stroke="#5c2d06" strokeWidth="2" />
    <path
      d="M10.5 20 L14 38 C14.6 41 18.8 43 24 43 C29.2 43 33.4 41 34 38 L37.5 20 Z"
      fill="url(#cruciblePot)"
      stroke="#2a1506"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M15 27 H33" stroke="#e8b85a" strokeWidth="2" strokeLinecap="round" />
    <circle cx="24" cy="33" r="3.2" fill="#ffd95e" stroke="#5c2d06" strokeWidth="1.5" />
  </svg>
);

export const TruegoldModal: React.FC<TruegoldModalProps> = ({
  state,
  onClose,
  onRefineTruegold,
  onUpgradeSegment,
}) => {
  const [selectedId, setSelectedId] = useState<TruegoldBuildingId>('gwana');
  const tg = state.truegold || createInitialTruegoldState();
  const bonuses = getTruegoldBonuses(state);
  const crystals = state.bag.truegold_crystal || 0;

  const refineCost = getTruegoldRefineCost(tg.dailyRefinesUsed);
  const canRefine =
    tg.dailyRefinesUsed < TRUEGOLD_DAILY_REFINE_LIMIT &&
    state.resources.rice >= refineCost.rice &&
    state.resources.wood >= refineCost.wood &&
    state.resources.stone >= refineCost.stone &&
    state.resources.iron >= refineCost.iron;

  const selectedDef = TRUEGOLD_BUILDINGS.find((b) => b.id === selectedId) || TRUEGOLD_BUILDINGS[0];
  const selectedState = tg.buildings[selectedDef.id] || { tier: 0, segment: 0 };
  const isMaxTier = selectedState.tier >= TRUEGOLD_MAX_TIER;
  const segCost = getTruegoldSegmentCost(selectedState.tier, selectedState.segment);
  const canUpgradeSeg =
    !isMaxTier &&
    crystals >= segCost.crystals &&
    state.resources.rice >= segCost.rice &&
    state.resources.wood >= segCost.wood &&
    state.resources.iron >= segCost.iron;

  const popup = tg.lastRefinePopup;

  return (
    <div
      data-testid="truegold-modal"
      className="fixed inset-0 z-[95] bg-[#211005]/78 backdrop-blur-[2px] flex items-center justify-center p-2 animate-fade-up"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[408px] max-h-[91dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Dark Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2a1608] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <TruegoldCrystalSvg className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-serif-kr text-[14px] font-black text-[#ffe478] game-outline-sm truncate">
                  진금 승급 · 진금 도가니
                </h2>
                {bonuses.gwanaTier > 0 && (
                  <span
                    data-testid="truegold-header-badge"
                    className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#fff09a] to-[#d4890d] border border-[#6e3f04] text-[9px] font-black text-[#2e1603] shrink-0"
                  >
                    진금 {bonuses.gwanaTier}단
                  </span>
                )}
              </div>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                5분할 황금 진금 제련으로 핵심 시설과 전군 능력치 영구 승급
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 text-[#ffe8a3]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-2.5 bg-gradient-to-b from-[#faf0d7] to-[#efdcb6]">
          {/* Summary Strip: Owned Truegold + Cumulative Buffs */}
          <div className="rounded-2xl ks-card border-2 border-[#c89643] p-2.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <TruegoldCrystalSvg className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-black text-[#4a2608]">보유 진금 결정</span>
                <span
                  data-testid="truegold-crystal-count"
                  className="px-2 py-0.5 rounded-lg bg-[#3c220f] border border-[#e0ab43] text-[12px] font-black text-[#ffe478] tabular-nums"
                >
                  {formatNum(crystals)}개
                </span>
              </div>
              <span className="text-[10px] font-black text-[#7d4912]">
                총 진금 전투력 +{formatNum(bonuses.power)}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1 text-center">
              {[
                { label: '공격력', val: `+${bonuses.atkPct}%`, color: 'text-[#9e2a1c]' },
                { label: '살상력', val: `+${bonuses.lethalityPct}%`, color: 'text-[#b45309]' },
                { label: '방어력', val: `+${bonuses.defPct}%`, color: 'text-[#1d5b8a]' },
                { label: '체력', val: `+${bonuses.hpPct}%`, color: 'text-[#1f7a3e]' },
                { label: '수용량', val: `+${bonuses.hospitalCap}`, color: 'text-[#6b3a12]' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg bg-[#f3e3bf] border border-[#d6b376] py-1 px-0.5">
                  <div className="text-[8.5px] font-bold text-[#6e4823] leading-tight">{stat.label}</div>
                  <div className={`text-[10px] font-black tabular-nums ${stat.color}`}>{stat.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Truegold Crucible (진금 도가니 정련) */}
          <div className="rounded-2xl bg-gradient-to-br from-[#553116] to-[#3a1f0c] border-2 border-[#d49b3b] p-2.5 text-[#fff5dc] shadow-md">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#271306] border-2 border-[#f2be4f] flex items-center justify-center shrink-0">
                  <CrucibleSvg className="w-9 h-9" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-black text-[#ffe478]">진금 도가니 정련</span>
                    {refineCost.isHalfPrice && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#dc2626] border border-[#fca5a5] text-[8.5px] font-black text-white">
                        1회차 반값
                      </span>
                    )}
                  </div>
                  <p className="text-[9.5px] font-bold text-[#e7cda0]">
                    일일 정련 ({tg.dailyRefinesUsed}/{TRUEGOLD_DAILY_REFINE_LIMIT}회) · 대성공 시 ×2 / ×3 배수 획득
                  </p>
                </div>
              </div>
            </div>

            {popup && (
              <div
                data-testid="truegold-refine-result"
                className={
                  'mb-2 px-2.5 py-1.5 rounded-xl border flex items-center justify-between text-[10.5px] font-black ' +
                  (popup.mult >= 2
                    ? 'bg-[#7c2d12]/90 border-[#ffd95e] text-[#fff1a8]'
                    : 'bg-[#2a1507]/85 border-[#a87540] text-[#f8e4be]')
                }
              >
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd95e]" />
                  최근 정련 결과: 진금 결정 +{popup.amount}개
                </span>
                <span
                  className={
                    'px-1.5 py-0.5 rounded-md text-[9.5px] font-black ' +
                    (popup.mult === 3
                      ? 'bg-[#dc2626] text-white'
                      : popup.mult === 2
                      ? 'bg-[#d97706] text-white'
                      : 'bg-[#5c3618] text-[#f5dfb8]')
                  }
                >
                  {popup.mult >= 2 ? `대성공 ×${popup.mult}` : '정련 완료'}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] font-bold text-[#f3dfb8]">
                <span>미곡 {formatNum(refineCost.rice)}</span>
                <span>목재 {formatNum(refineCost.wood)}</span>
                <span>석재 {formatNum(refineCost.stone)}</span>
                <span>철광 {formatNum(refineCost.iron)}</span>
              </div>
              <button
                type="button"
                data-testid="truegold-refine-btn"
                disabled={!canRefine}
                onClick={() => {
                  sound.tap();
                  onRefineTruegold();
                }}
                className={
                  'px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer ' +
                  (canRefine ? 'ks-btn-gold' : 'bg-[#6b523b] text-[#cbb697] border border-[#4a3625] opacity-70 cursor-not-allowed')
                }
              >
                <Flame className="w-3.5 h-3.5" />
                {tg.dailyRefinesUsed >= TRUEGOLD_DAILY_REFINE_LIMIT ? '오늘 완료' : '진금 정련'}
              </button>
            </div>
          </div>

          {/* 5 Core Facilities Selector Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-black text-[#4a2608] flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-[#c87d14]" />
                5대 핵심 시설 진금 승급
              </span>
              <span className="text-[9.5px] font-bold text-[#7a5229]">시설 선택 후 5분할 제련</span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {TRUEGOLD_BUILDINGS.map((b) => {
                const st = tg.buildings[b.id] || { tier: 0, segment: 0 };
                const active = selectedId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`truegold-tab-${b.id}`}
                    onClick={() => {
                      sound.tap();
                      setSelectedId(b.id);
                    }}
                    className={
                      'rounded-xl p-1.5 flex flex-col items-center gap-1 border-2 transition-all cursor-pointer ' +
                      (active
                        ? 'bg-[#fff7df] border-[#d98719] shadow-[0_2px_0_#9a5508] scale-[1.02]'
                        : 'bg-[#f2e2be] border-[#c8a66e] opacity-90 hover:opacity-100')
                    }
                  >
                    <div className="relative w-10 h-10 rounded-lg bg-[#3c220f] border border-[#c89643] p-1 flex items-center justify-center">
                      <AssetImg assetKey={b.assetKey} alt={b.name} className="w-full h-full object-contain" />
                      <span className="absolute -top-1 -right-1 px-1 py-0 rounded bg-gradient-to-b from-[#ffe985] to-[#cc7d0b] border border-[#5c3004] text-[8px] font-black text-[#2a1403]">
                        {st.tier > 0 ? `진금${st.tier}` : `${st.segment}/5`}
                      </span>
                    </div>
                    <span className="text-[9px] font-black text-[#3a1f08] leading-tight text-center truncate w-full">
                      {b.name.replace('개경 ', '').replace('신보군 ', '').replace('신기군 ', '').replace('궁병대 ', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Facility 5-Segment Golden Progress Detail Card */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="relative w-14 h-14 rounded-2xl bg-[#3c220f] border-2 border-[#f2be4f] p-1.5 flex items-center justify-center shrink-0 shadow-inner">
                <AssetImg assetKey={selectedDef.assetKey} alt={selectedDef.name} className="w-full h-full object-contain" />
                {selectedState.tier > 0 && (
                  <span className="absolute -bottom-1.5 inset-x-1 text-center py-0.5 rounded-md bg-gradient-to-b from-[#fff09a] to-[#cc7d0b] border border-[#5c3004] text-[8.5px] font-black text-[#2a1403]">
                    진금 {selectedState.tier}단
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-[13px] font-black text-[#3a1d06] truncate">
                    {selectedDef.name}
                    <span className="ml-1 text-[10px] font-bold text-[#8a6030]">({selectedDef.hanja})</span>
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#ebd39e] border border-[#c59a51] text-[9px] font-black text-[#5c350a] shrink-0">
                    {selectedDef.roleLabel}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-[#6e4823] mt-0.5 leading-snug">{selectedDef.desc}</p>
                <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#e6f3e6] border border-[#72b57e] text-[9.5px] font-black text-[#1d5e2c]">
                  <Shield className="w-3 h-3" />
                  단계당 효과: {selectedDef.bonusPerTierLabel}
                </div>
              </div>
            </div>

            {/* 5-Segment Golden Truegold Bar */}
            <div className="rounded-xl bg-[#ead5aa] border border-[#c8a05c] p-2.5">
              <div className="flex items-center justify-between text-[10.5px] font-black text-[#4a2608] mb-1.5">
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-[#c87d14]" />
                  {isMaxTier
                    ? `최고 등급 달성 (진금 ${TRUEGOLD_MAX_TIER}단)`
                    : `진금 ${selectedState.tier + 1}단 승급 진행도`}
                </span>
                <span data-testid="truegold-segment-progress" className="tabular-nums text-[#8f4c06]">
                  {isMaxTier
                    ? '5 / 5 완료'
                    : `${selectedState.segment} / ${TRUEGOLD_SEGMENTS_PER_TIER} 분할`}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: TRUEGOLD_SEGMENTS_PER_TIER }).map((_, idx) => {
                  const filled = isMaxTier || idx < selectedState.segment;
                  const isNext = !isMaxTier && idx === selectedState.segment;
                  return (
                    <div
                      key={idx}
                      className={
                        'h-5 rounded-lg border-2 flex items-center justify-center transition-all ' +
                        (filled
                          ? 'bg-gradient-to-b from-[#fff09a] via-[#f5b82e] to-[#c4760a] border-[#6e3f04] shadow-[0_1px_0_#5c3004]'
                          : isNext
                          ? 'bg-[#fbf1d6] border-[#d98719] border-dashed'
                          : 'bg-[#d9c193] border-[#b39058]')
                      }
                    >
                      {filled ? (
                        <Check className="w-3 h-3 text-[#3a1c04] stroke-[3]" />
                      ) : (
                        <span className="text-[9px] font-black text-[#7d5830]">{idx + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cost & Upgrade CTA */}
            {!isMaxTier ? (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-black text-[#4a2608]">
                    <TruegoldCrystalSvg className="w-4 h-4" />
                    <span className={crystals >= segCost.crystals ? 'text-[#1d6b34]' : 'text-[#b91c1c]'}>
                      진금 결정 {segCost.crystals}개
                    </span>
                  </div>
                  <div className="text-[9px] font-bold text-[#755029] flex flex-wrap gap-x-2">
                    <span>미곡 {formatNum(segCost.rice)}</span>
                    <span>목재 {formatNum(segCost.wood)}</span>
                    <span>철광 {formatNum(segCost.iron)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="truegold-upgrade-btn"
                  disabled={!canUpgradeSeg}
                  onClick={() => {
                    sound.tap();
                    onUpgradeSegment(selectedDef.id);
                  }}
                  className={
                    'px-3.5 py-2 rounded-xl text-[11.5px] font-black flex items-center gap-1.5 shrink-0 cursor-pointer ' +
                    (canUpgradeSeg
                      ? 'ks-btn-green'
                      : 'bg-[#c5b08a] text-[#6e5638] border border-[#9e845c] cursor-not-allowed')
                  }
                >
                  <Swords className="w-3.5 h-3.5" />
                  {selectedState.segment === TRUEGOLD_SEGMENTS_PER_TIER - 1
                    ? `진금 ${selectedState.tier + 1}단 승급!`
                    : `제련 (${selectedState.segment + 1}/5)`}
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-[#e7f5e9] border border-[#6cb878] px-3 py-2 text-center text-[11px] font-black text-[#1d5e2c]">
                {selectedDef.name} 진금 {TRUEGOLD_MAX_TIER}단 최고 경지에 도달했습니다!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
