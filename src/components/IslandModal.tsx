import React, { useEffect, useState } from 'react';
import { ArrowUp, Check, Droplets, Gift, Plus, Sparkles, Trees, X } from 'lucide-react';
import {
  ISLAND_DECOS,
  ISLAND_DECO_LIST,
  ISLAND_PROSPERITY_LEVELS,
  createInitialIslandState,
  formatNum,
  getIslandBonuses,
  getIslandDecoCost,
} from '../data/gameData';
import type { GameState, IslandDecoId } from '../types';
import { sound } from '../engine/sound';

interface IslandModalProps {
  state: GameState;
  onClose: () => void;
  onHarvestEssence: () => void;
  onPlaceOrUpgradeDeco: (slotIndex: number, decoId?: IslandDecoId) => void;
  onClaimProsperityChest: (level: number) => void;
}

const EssenceDropSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="essenceGrad" x1="8" y1="4" x2="24" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#a7f3d0" />
        <stop offset="52%" stopColor="#2dd4bf" />
        <stop offset="100%" stopColor="#0f766e" />
      </linearGradient>
    </defs>
    <path
      d="M16 3 C16 3 6 14.5 6 20.5 C6 25.8 10.5 29.5 16 29.5 C21.5 29.5 26 25.8 26 20.5 C26 14.5 16 3 16 3 Z"
      fill="url(#essenceGrad)"
      stroke="#134e4a"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <ellipse cx="12.5" cy="18.5" rx="2.1" ry="4" transform="rotate(-18 12.5 18.5)" fill="#ecfdf5" fillOpacity="0.82" />
  </svg>
);

const IslandDecoSvg: React.FC<{ decoId: IslandDecoId; className?: string }> = ({
  decoId,
  className = 'w-9 h-9',
}) => {
  switch (decoId) {
    case 'celadon_pavilion':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M5 17 Q20 6 35 17 L32 20 H8 Z" fill="#4aa391" stroke="#1e4d43" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 13 Q20 7 29 13" stroke="#b9f3e4" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="10" y="20" width="3" height="11" fill="#8b4d24" stroke="#3f1e09" strokeWidth="1.2" />
          <rect x="27" y="20" width="3" height="11" fill="#8b4d24" stroke="#3f1e09" strokeWidth="1.2" />
          <rect x="18.5" y="20" width="3" height="11" fill="#a85e2b" stroke="#3f1e09" strokeWidth="1.2" />
          <rect x="6" y="31" width="28" height="4.5" rx="1.5" fill="#d9c6a3" stroke="#5c4223" strokeWidth="1.5" />
        </svg>
      );
    case 'gaegyeong_lantern':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M9 14 L20 7 L31 14 Z" fill="#9ca3af" stroke="#374151" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="13" y="14" width="14" height="9" rx="1.5" fill="#fef08a" stroke="#78350f" strokeWidth="1.7" />
          <circle cx="20" cy="18.5" r="2.7" fill="#f59e0b" />
          <rect x="16.5" y="23" width="7" height="8" fill="#9ca3af" stroke="#374151" strokeWidth="1.6" />
          <rect x="10" y="31" width="20" height="4.5" rx="1.5" fill="#6b7280" stroke="#1f2937" strokeWidth="1.6" />
        </svg>
      );
    case 'plum_garden':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M19 34 C19 26 17 22 12 17 M20 28 C23 23 26 20 30 16 M20 34 V14" stroke="#5c3317" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="12" cy="15" r="4.5" fill="#f472b6" stroke="#831843" strokeWidth="1.4" />
          <circle cx="20" cy="11" r="5" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.4" />
          <circle cx="29" cy="15" r="4.5" fill="#f472b6" stroke="#831843" strokeWidth="1.4" />
          <circle cx="16" cy="19" r="3.4" fill="#fce7f3" stroke="#9d174d" strokeWidth="1.2" />
          <circle cx="25" cy="19" r="3.4" fill="#f9a8d4" stroke="#831843" strokeWidth="1.2" />
          <ellipse cx="20" cy="34.5" rx="12" ry="2.5" fill="#65a30d" stroke="#365314" strokeWidth="1.3" />
        </svg>
      );
    case 'goryeo_pond':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <ellipse cx="20" cy="24" rx="15" ry="9" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2" />
          <ellipse cx="20" cy="24" rx="11" ry="5.8" fill="#7dd3fc" fillOpacity="0.6" />
          <circle cx="14" cy="23" r="3.8" fill="#22c55e" stroke="#14532d" strokeWidth="1.3" />
          <circle cx="26" cy="25" r="3.3" fill="#22c55e" stroke="#14532d" strokeWidth="1.3" />
          <path d="M18 19 L20 13 L22 19 L25 16 L22 21 H18 L15 16 Z" fill="#f472b6" stroke="#831843" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case 'tripitaka_hall':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M4 16 L20 6 L36 16 H4 Z" fill="#7c2d12" stroke="#3a1204" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="8" y="16" width="24" height="15" fill="#f3d5a5" stroke="#5c3317" strokeWidth="1.7" />
          <path d="M13 16 V31 M20 16 V31 M27 16 V31" stroke="#8b4d24" strokeWidth="1.6" />
          <rect x="16.5" y="21" width="7" height="10" fill="#a16207" stroke="#422006" strokeWidth="1.4" />
          <rect x="6" y="31" width="28" height="4" rx="1.2" fill="#9ca3af" stroke="#374151" strokeWidth="1.4" />
        </svg>
      );
    case 'taejo_statue':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="29" width="24" height="6" rx="1.5" fill="#d6b376" stroke="#5c3d14" strokeWidth="1.7" />
          <path
            d="M12 29 L14 21 L24 20 L29 14 L31 17 L27 22 L28 29 M17 21 L18 11 L22 10 L24 14 L21 17"
            fill="#eab308"
            stroke="#5c3004"
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle cx="19.5" cy="8.5" r="2.6" fill="#fde047" stroke="#5c3004" strokeWidth="1.4" />
        </svg>
      );
  }
};

export const IslandModal: React.FC<IslandModalProps> = ({
  state,
  onClose,
  onHarvestEssence,
  onPlaceOrUpgradeDeco,
  onClaimProsperityChest,
}) => {
  const [now, setNow] = useState(Date.now());
  const [selectedSlot, setSelectedSlot] = useState<number>(2);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const island = state.island || createInitialIslandState();
  const bonuses = getIslandBonuses(state, now);
  const ownedEssence = state.bag.life_essence || 0;
  const activeSlotState = island.slots[selectedSlot] || null;

  const currentMilestoneIdx = ISLAND_PROSPERITY_LEVELS.findIndex((m) => m.level === bonuses.prosperityLevel);
  const curThreshold = ISLAND_PROSPERITY_LEVELS[Math.max(0, currentMilestoneIdx)]?.threshold || 0;
  const nextThreshold = bonuses.nextThreshold;
  const progPct =
    nextThreshold > curThreshold
      ? Math.min(100, Math.round(((bonuses.prosperity - curThreshold) / (nextThreshold - curThreshold)) * 100))
      : 100;

  const nextClaimableChest = ISLAND_PROSPERITY_LEVELS.find(
    (m) => bonuses.prosperityLevel >= m.level && !island.claimedProsperityLevels.includes(m.level)
  );

  return (
    <div
      data-testid="island-modal"
      className="fixed inset-0 z-[95] bg-[#16231e]/78 backdrop-blur-[2px] flex items-center justify-center p-2 animate-fade-up"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[408px] max-h-[91dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Dark Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1f3d36] border-2 border-[#7de3cc] flex items-center justify-center shrink-0">
              <Trees className="w-5 h-5 text-[#9af5de]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-serif-kr text-[14px] font-black text-[#ffe478] game-outline-sm truncate">
                  고려 별서 · 개경 별궁 정원
                </h2>
                <span className="px-1.5 py-0.5 rounded-md bg-[#1f5e52] border border-[#7de3cc] text-[9px] font-black text-[#d8fff5] shrink-0">
                  번영도 Lv.{bonuses.prosperityLevel}
                </span>
              </div>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                생명의 정수를 수확해 청자 정원을 꾸미고 영구 버프를 획득하세요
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
          {/* Fountain of Life + Live Essence Harvest Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-[#1c4b44] via-[#225c53] to-[#1a433d] border-2 border-[#76d4bf] p-2.5 text-[#ecfdf5] shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#0f2f2a] border-2 border-[#6ee7b7] flex items-center justify-center shrink-0">
                  <EssenceDropSvg className="w-7 h-7" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px] font-black text-[#a7f3d0]">생명의 샘</span>
                    <span className="text-[9.5px] font-bold text-[#d1fae5]">
                      분당 +{bonuses.essencePerMin} 자동 생산
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[10.5px] font-black">
                    <span className="text-[#fde68a] tabular-nums" data-testid="island-live-essence">
                      수확 대기: {formatNum(bonuses.liveEssence)}
                    </span>
                    <span className="text-[#bbf7d0] tabular-nums" data-testid="island-owned-essence">
                      보유: {formatNum(ownedEssence)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="island-harvest-btn"
                disabled={bonuses.liveEssence <= 0}
                onClick={() => {
                  sound.tap();
                  onHarvestEssence();
                }}
                className={
                  'px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer ' +
                  (bonuses.liveEssence > 0
                    ? 'ks-btn-gold'
                    : 'bg-[#2e524c] text-[#8eb6ae] border border-[#3e6b63] cursor-not-allowed')
                }
              >
                <Droplets className="w-3.5 h-3.5" />
                정수 수확
              </button>
            </div>
          </div>

          {/* Prosperity Level Progress & Active Garden Buffs */}
          <div className="rounded-2xl ks-card border-2 border-[#c89643] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#c87d14]" />
                <span className="text-[11px] font-black text-[#4a2608]">
                  별서 번영도 Lv.{bonuses.prosperityLevel}
                </span>
                <span className="text-[10px] font-black text-[#8f4c06] tabular-nums" data-testid="island-prosperity">
                  ({formatNum(bonuses.prosperity)} / {formatNum(nextThreshold)})
                </span>
              </div>

              {nextClaimableChest && (
                <button
                  type="button"
                  data-testid="island-claim-chest-btn"
                  onClick={() => {
                    sound.tap();
                    onClaimProsperityChest(nextClaimableChest.level);
                  }}
                  className="px-2 py-0.5 rounded-lg ks-btn-green text-[9.5px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Gift className="w-3 h-3" />
                  Lv.{nextClaimableChest.level} 보상
                </button>
              )}
            </div>

            <div className="h-2.5 rounded-full bg-[#dec697] border border-[#b58c4d] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2e9f87] via-[#4ac9a9] to-[#ffd95e] transition-all"
                style={{ width: `${progPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1 text-center">
              {[
                { label: '건설 속도', val: `+${bonuses.buildSpeedPct}%` },
                { label: '연구 속도', val: `+${bonuses.researchSpeedPct}%` },
                { label: '훈련 속도', val: `+${bonuses.trainSpeedPct}%` },
                { label: '치료 효율', val: `+${bonuses.healSpeedPct}%` },
                { label: '부대 공격', val: `+${bonuses.atkPct}%` },
                { label: '살상·체력', val: `+${bonuses.lethalityPct}%` },
              ].map((b) => (
                <div key={b.label} className="rounded-lg bg-[#f3e3bf] border border-[#d6b376] py-1 px-1">
                  <div className="text-[8.5px] font-bold text-[#6e4823]">{b.label}</div>
                  <div className="text-[10px] font-black text-[#1d6b58] tabular-nums">{b.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive 4x3 Goryeo Celadon Garden Placement Grid */}
          <div className="rounded-2xl bg-gradient-to-b from-[#d9eee3] to-[#bfe0d0] border-2 border-[#4d937e] p-2.5 shadow-inner">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black text-[#174237]">
                고려 청자 정원 배치판 (4×3)
              </span>
              <span className="text-[9.5px] font-bold text-[#286153]">
                배치 {bonuses.placedCount}/12 · 칸을 눌러 배치·강화
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {island.slots.map((slot, idx) => {
                const isSelected = selectedSlot === idx;
                const def = slot ? ISLAND_DECOS[slot.decoId] : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`island-slot-${idx}`}
                    onClick={() => {
                      sound.tap();
                      setSelectedSlot(idx);
                    }}
                    className={
                      'relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-1 transition-all cursor-pointer ' +
                      (isSelected
                        ? 'bg-[#fff9e6] border-[#d98719] shadow-[0_2px_0_#9a5508] scale-[1.03]'
                        : slot
                        ? 'bg-[#eefaf4] border-[#4e9c85] hover:border-[#2e7a65]'
                        : 'bg-[#cde6da]/80 border-dashed border-[#6aa693] hover:bg-[#ddf0e6]')
                    }
                  >
                    {slot && def ? (
                      <>
                        <IslandDecoSvg decoId={slot.decoId} className="w-8 h-8" />
                        <span className="text-[8.5px] font-black text-[#173d32] leading-tight truncate max-w-full">
                          {def.name}
                        </span>
                        <span className="absolute top-0.5 right-0.5 px-1 rounded bg-[#1f5e52] text-[8px] font-black text-[#d8fff5]">
                          Lv.{slot.level}
                        </span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#4c8675]" />
                        <span className="text-[8.5px] font-bold text-[#3f7364]">빈 터</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot Action Panel: Upgrade Existing OR Place New Goryeo Monument */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-2.5">
            {activeSlotState ? (() => {
              const def = ISLAND_DECOS[activeSlotState.decoId];
              const isMax = activeSlotState.level >= def.maxLevel;
              const upgCost = getIslandDecoCost(activeSlotState.decoId, activeSlotState.level + 1);
              const canUpgrade = !isMax && ownedEssence >= upgCost;
              return (
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#e3f5ec] border-2 border-[#4d937e] flex items-center justify-center shrink-0">
                      <IslandDecoSvg decoId={def.id} className="w-9 h-9" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-black text-[#3a1d06]">
                          {def.name} Lv.{activeSlotState.level}
                        </span>
                        <span className="text-[9.5px] font-bold text-[#7d5529]">({def.hanja})</span>
                      </div>
                      <p className="text-[10px] font-bold text-[#1d6b58]">
                        현재 효과: {def.buffLabel} +{def.buffPerLevel * activeSlotState.level}% · 번영도 +
                        {def.prosperityPerLevel * activeSlotState.level}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#6e4823] truncate">{def.desc}</p>
                    </div>
                  </div>
                  {isMax ? (
                    <span className="px-2.5 py-1.5 rounded-xl bg-[#e7f5e9] border border-[#6cb878] text-[10px] font-black text-[#1d5e2c] flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      최고
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="island-upgrade-deco-btn"
                      disabled={!canUpgrade}
                      onClick={() => {
                        sound.tap();
                        onPlaceOrUpgradeDeco(selectedSlot);
                      }}
                      className={
                        'px-3 py-1.5 rounded-xl text-[10.5px] font-black flex flex-col items-center shrink-0 cursor-pointer ' +
                        (canUpgrade
                          ? 'ks-btn-green'
                          : 'bg-[#c5b08a] text-[#6e5638] border border-[#9e845c] cursor-not-allowed')
                      }
                    >
                      <span className="flex items-center gap-0.5">
                        <ArrowUp className="w-3 h-3" />
                        강화
                      </span>
                      <span className="text-[9px] opacity-90">정수 {upgCost}</span>
                    </button>
                  )}
                </div>
              );
            })() : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-[#4a2608]">
                    {selectedSlot + 1}번 정원 터에 배치할 고려 조형물 선택
                  </span>
                  <span className="text-[9.5px] font-bold text-[#1d6b58]">보유 정수 {formatNum(ownedEssence)}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ISLAND_DECO_LIST.map((def) => {
                    const cost = getIslandDecoCost(def.id, 1);
                    const canPlace = ownedEssence >= cost;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        data-testid={`island-place-${def.id}`}
                        disabled={!canPlace}
                        onClick={() => {
                          sound.tap();
                          onPlaceOrUpgradeDeco(selectedSlot, def.id);
                        }}
                        className={
                          'rounded-xl p-2 border-2 flex items-center gap-2 text-left transition-all cursor-pointer ' +
                          (canPlace
                            ? 'bg-[#fbf3df] border-[#c89a52] hover:border-[#2e8b7a] active:scale-[0.98]'
                            : 'bg-[#e8d9b8] border-[#bfa67b] opacity-65 cursor-not-allowed')
                        }
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#e3f5ec] border border-[#4d937e] flex items-center justify-center shrink-0">
                          <IslandDecoSvg decoId={def.id} className="w-7 h-7" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10.5px] font-black text-[#3a1d06] truncate">{def.name}</div>
                          <div className="text-[9px] font-bold text-[#1d6b58] truncate">
                            {def.buffLabel} +{def.buffPerLevel}%
                          </div>
                          <div className="text-[9px] font-black text-[#8f4c06]">정수 {cost}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
