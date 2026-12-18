import React, { useMemo, useState } from 'react';
import { Check, Minus, Package, Plus, Sparkles, X } from 'lucide-react';
import { BAG_ITEM_DEFS, formatNum } from '../data/gameData';
import type { BagItemCategory, GameState } from '../types';
import { BagItemIcon, RARITY_FRAME_STYLE } from './KingshotIcons';
import { sound } from '../engine/sound';

type BagFilterTab = 'all' | BagItemCategory;

const TABS: { id: BagFilterTab; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'resource', label: '자원' },
  { id: 'speedup', label: '가속' },
  { id: 'combat', label: '전투' },
  { id: 'misc', label: '조각' },
];

const RESOURCE_CHEST_IDS = [
  'chest_rice',
  'chest_wood',
  'chest_stone',
  'chest_iron',
  'chest_eunbyeong',
  'celadon_box',
] as const;

export const BackpackView: React.FC<{
  state: GameState;
  onUseItem: (itemId: string, qty?: number) => void;
  onOpenAllResourceChests: () => void;
}> = ({ state, onUseItem, onOpenAllResourceChests }) => {
  const [tab, setTab] = useState<BagFilterTab>('all');
  const [modalItemId, setModalItemId] = useState<string | null>(null);
  const [useQty, setUseQty] = useState<number>(1);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [burstLabel, setBurstLabel] = useState<string | null>(null);

  const triggerBurst = (label: string) => {
    const k = Date.now();
    setBurstKey(k);
    setBurstLabel(label);
    window.setTimeout(() => {
      setBurstLabel((cur) => (cur === label ? null : cur));
    }, 1800);
  };

  const tabCounts = useMemo(() => {
    const counts: Record<BagFilterTab, number> = {
      all: 0,
      resource: 0,
      speedup: 0,
      combat: 0,
      misc: 0,
    };
    for (const [id, def] of Object.entries(BAG_ITEM_DEFS)) {
      const qty = state.bag[id] || 0;
      if (qty > 0) {
        counts.all += qty;
        counts[def.category] += qty;
      }
    }
    return counts;
  }, [state.bag]);

  const itemsInTab = useMemo(() => {
    return Object.entries(BAG_ITEM_DEFS)
      .filter(([, def]) => tab === 'all' || def.category === tab)
      .map(([id, def]) => ({ id, def, count: state.bag[id] || 0 }))
      .filter((x) => x.count > 0);
  }, [state.bag, tab]);

  const resourceChestSummary = useMemo(() => {
    const riceChests = state.bag.chest_rice || 0;
    const woodChests = state.bag.chest_wood || 0;
    const stoneChests = state.bag.chest_stone || 0;
    const ironChests = state.bag.chest_iron || 0;
    const eunChests = state.bag.chest_eunbyeong || 0;
    const celadonChests = state.bag.celadon_box || 0;
    const totalChests =
      riceChests + woodChests + stoneChests + ironChests + eunChests + celadonChests;
    const rice = riceChests * 1000 + celadonChests * 800;
    const wood = woodChests * 1000;
    const stone = stoneChests * 800;
    const iron = ironChests * 800 + celadonChests * 500;
    const eunbyeong = eunChests * 100 + celadonChests * 150;

    const parts: string[] = [];
    if (rice > 0) parts.push(`미곡 +${formatNum(rice)}`);
    if (wood > 0) parts.push(`목재 +${formatNum(wood)}`);
    if (stone > 0) parts.push(`석재 +${formatNum(stone)}`);
    if (iron > 0) parts.push(`철광 +${formatNum(iron)}`);
    if (eunbyeong > 0) parts.push(`은병 +${formatNum(eunbyeong)}`);

    return { totalChests, parts };
  }, [state.bag]);

  const activeModalItem = useMemo(() => {
    if (!modalItemId) return null;
    const def = BAG_ITEM_DEFS[modalItemId];
    if (!def) return null;
    const count = state.bag[modalItemId] || 0;
    if (count <= 0) return null;
    return { id: modalItemId, def, count };
  }, [modalItemId, state.bag]);

  const openItemModal = (id: string, count: number) => {
    sound.tap();
    setModalItemId(id);
    setUseQty(Math.min(count, 1));
  };

  const clampedQty = activeModalItem ? Math.max(1, Math.min(activeModalItem.count, useQty)) : 1;

  const activeBuffLabels: string[] = [];
  const now = Date.now();
  if ((state.activeBuffs?.peace_shield || 0) > now) activeBuffLabels.push('평화 보호막 활성');
  if ((state.activeBuffs?.atk_boost || 0) > now) activeBuffLabels.push('공격력 +10%');
  if ((state.activeBuffs?.def_boost || 0) > now) activeBuffLabels.push('방어력 +10%');

  const handleOpenAllChests = () => {
    if (resourceChestSummary.totalChests <= 0) return;
    const summaryText =
      resourceChestSummary.parts.slice(0, 3).join(' · ') || '자원 일괄 수령 완료';
    onOpenAllResourceChests();
    triggerBurst(`상자 ${resourceChestSummary.totalChests}개 개봉! ${summaryText}`);
  };

  return (
    <div className="relative w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved Oak Header */}
      <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#4a2b13] border-2 border-[#d49635] flex items-center justify-center shrink-0 shadow-inner">
            <Package className="w-4 h-4 text-[#ffd95e]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm leading-tight">
              성주 가방 · 보물 창고
            </h2>
            <p className="text-[10px] font-bold text-[#e6cfa3] truncate">
              보유 아이템 총 {tabCounts.all.toLocaleString()}개 · 1탭 즉시 사용
            </p>
          </div>
        </div>
        {activeBuffLabels.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#248732] border border-[#8cf29b] text-[9px] font-black text-white shrink-0">
            {activeBuffLabels[0]}
          </span>
        )}
      </div>

      {/* 5 Warm-Oak 44px Category Filter Tabs */}
      <div className="px-3 pt-2.5 pb-1.5 shrink-0">
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-gradient-to-b from-[#5a381e] to-[#462912] border-2 border-[#351b09] shadow-inner">
          {TABS.map((t) => {
            const active = tab === t.id;
            const count = tabCounts[t.id];
            return (
              <button
                key={t.id}
                data-testid={`bag-tab-${t.id}`}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                  setModalItemId(null);
                }}
                className={[
                  'min-h-[44px] rounded-lg px-1 py-1 flex flex-col items-center justify-center leading-tight transition-all cursor-pointer',
                  active
                    ? 'ks-btn-gold text-[#2e1603] shadow'
                    : 'text-[#f3dec0] hover:bg-[#6a4222]/70',
                ].join(' ')}
              >
                <span className="text-[11px] font-black">{t.label}</span>
                <span
                  className={[
                    'text-[9px] font-black tabular-nums mt-0.5',
                    active ? 'text-[#5c2c04]' : 'text-[#ffd95e]/90',
                  ].join(' ')}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chunky 46px+ 1-Tap Open All Resource Chests Banner */}
      {(tab === 'all' || tab === 'resource') && (
        <div className="px-3 pb-2 shrink-0">
          <div
            key={burstKey}
            className={[
              'rounded-2xl p-2.5 bg-gradient-to-r from-[#5a381e] via-[#4a2d18] to-[#5a381e] border-2 border-[#d49635] shadow-md relative overflow-hidden',
              burstKey > 0 ? 'animate-ks-forge-flash' : '',
            ].join(' ')}
          >
            {burstLabel && (
              <div
                data-testid="bag-open-all-burst"
                className="mb-1.5 px-2.5 py-1 rounded-lg bg-[#1d6e29] border border-[#8cf29b] text-[10px] font-black text-white flex items-center justify-center gap-1 shadow"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{burstLabel}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd95e] shrink-0" />
                  <span className="text-[11.5px] font-black text-[#fff6df] truncate">
                    자원 상자 일괄 개봉
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#2d1607] border border-[#ffd95e]/60 text-[9px] font-black text-[#ffd95e] tabular-nums shrink-0">
                    {resourceChestSummary.totalChests}개
                  </span>
                </div>
                <p className="text-[9.5px] font-bold text-[#f3dfb8] truncate mt-0.5">
                  {resourceChestSummary.totalChests > 0
                    ? resourceChestSummary.parts.join(' · ')
                    : '현재 보유한 자원 상자를 모두 개봉했습니다'}
                </p>
              </div>
              <button
                data-testid="bag-open-all-res-btn"
                disabled={resourceChestSummary.totalChests <= 0}
                onClick={handleOpenAllChests}
                className={[
                  'min-h-[46px] px-3 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 transition-all',
                  resourceChestSummary.totalChests > 0
                    ? 'ks-btn-gold text-[#2e1603] cursor-pointer active:scale-95'
                    : 'bg-[#3b2210] border border-[#74512e] text-[#a78962] cursor-not-allowed',
                ].join(' ')}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">자원 상자 모두 열기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Warm Parchment Item Cards with 44px Quick-Use Controls */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4">
        {itemsInTab.length === 0 ? (
          <div className="rounded-2xl ks-card p-6 text-center space-y-1.5">
            <Package className="w-8 h-8 text-[#9a7246] mx-auto" />
            <div className="text-[12px] font-black text-[#5a381e]">
              이 분류에 보유 중인 아이템이 없습니다
            </div>
            <div className="text-[10px] font-bold text-[#8a6239]">
              정벌·월드맵 토벌과 임무 보상으로 아이템을 획득해 보세요
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {itemsInTab.map(({ id, def, count }) => {
              const rf = RARITY_FRAME_STYLE[def.rarity];
              const isResourceChest = (RESOURCE_CHEST_IDS as readonly string[]).includes(id);
              return (
                <div
                  key={id}
                  data-testid={`bag-item-${id}`}
                  className="rounded-2xl bg-gradient-to-b from-[#fbf3df] to-[#f5e8cb] border-2 border-[#b98d4b] p-2.5 shadow-sm flex items-center gap-2.5"
                >
                  {/* Item Icon Button (opens quantity slider modal) */}
                  <button
                    type="button"
                    onClick={() => openItemModal(id, count)}
                    className={[
                      'relative w-13 h-13 rounded-xl p-1.5 flex items-center justify-center border-2 bg-gradient-to-b shrink-0 cursor-pointer transition-transform active:scale-95',
                      rf.border,
                      rf.bg,
                      rf.glow,
                    ].join(' ')}
                    title="수량 직접 선택"
                  >
                    <BagItemIcon itemId={id} alt={def.name} className="w-9 h-9" />
                    <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#3a1f0b] border border-[#ffd95e] text-[9px] font-black text-[#fff4d4] leading-none tabular-nums shadow">
                      ×{count}
                    </span>
                  </button>

                  {/* Item Info */}
                  <button
                    type="button"
                    onClick={() => openItemModal(id, count)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1">
                      <span className="text-[12px] font-black text-[#2d1b0e] truncate">
                        {def.name}
                      </span>
                      {isResourceChest && (
                        <span className="px-1 py-0.5 rounded bg-[#d4890d]/20 text-[8px] font-black text-[#8f5212] shrink-0">
                          상자
                        </span>
                      )}
                    </div>
                    <p className="text-[9.5px] font-bold text-[#6e4d2b] line-clamp-2 leading-snug mt-0.5">
                      {def.desc}
                    </p>
                  </button>

                  {/* 44px One-Tap Use & Use-All Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`bag-use-one-${id}`}
                      onClick={() => {
                        onUseItem(id, 1);
                        triggerBurst(`${def.name.split(' (')[0]} 사용 완료`);
                      }}
                      className="min-h-[44px] min-w-[48px] px-2.5 rounded-xl ks-btn-green text-[11px] font-black cursor-pointer active:scale-95"
                    >
                      사용
                    </button>
                    {count > 1 && (
                      <button
                        type="button"
                        data-testid={`bag-use-all-${id}`}
                        onClick={() => {
                          onUseItem(id, count);
                          triggerBurst(`${def.name.split(' (')[0]} ×${count} 모두 사용`);
                        }}
                        className="min-h-[44px] px-2.5 rounded-xl ks-btn-gold text-[10.5px] font-black text-[#2e1603] cursor-pointer active:scale-95 whitespace-nowrap"
                      >
                        모두 사용
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Warm-Parchment Item Use Popup with Quantity Slider */}
      {activeModalItem && (
        <div
          className="absolute inset-0 z-40 bg-[#261408]/70 flex items-center justify-center p-4 animate-fade-up"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalItemId(null);
          }}
        >
          <div className="w-full max-w-[330px] ks-panel rounded-2xl overflow-hidden" data-testid="bag-use-modal">
            <div className="ks-wood-header px-3.5 py-2 flex items-center justify-between">
              <span className="font-serif-kr text-[13.5px] font-black text-[#fff6df] game-outline-sm">
                아이템 수량 사용
              </span>
              <button
                onClick={() => {
                  sound.tap();
                  setModalItemId(null);
                }}
                className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#fff5dc]" />
              </button>
            </div>

            <div className="p-3.5 space-y-3">
              {/* Item Info */}
              <div className="flex items-center gap-3">
                {(() => {
                  const rf = RARITY_FRAME_STYLE[activeModalItem.def.rarity];
                  return (
                    <div
                      className={[
                        'w-14 h-14 rounded-xl border-2 bg-gradient-to-b flex items-center justify-center shrink-0',
                        rf.border,
                        rf.bg,
                        rf.glow,
                      ].join(' ')}
                    >
                      <BagItemIcon itemId={activeModalItem.id} alt={activeModalItem.def.name} className="w-11 h-11" />
                    </div>
                  );
                })()}
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-black text-[#2d1b0e] truncate">
                    {activeModalItem.def.name}
                  </div>
                  <div className="text-[10px] font-black text-[#8f5212] mt-0.5 tabular-nums">
                    보유 수량: {activeModalItem.count.toLocaleString()}개
                  </div>
                  <p className="text-[10px] font-bold text-[#63452a] mt-1 leading-snug">
                    {activeModalItem.def.desc}
                  </p>
                </div>
              </div>

              {/* Quantity Slider */}
              <div className="ks-card-inset rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black text-[#4a2b13]">
                  <span>사용 수량</span>
                  <span className="tabular-nums text-[#8f4906]">
                    {clampedQty} / {activeModalItem.count}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      sound.tap();
                      setUseQty(Math.max(1, clampedQty - 1));
                    }}
                    className="w-10 h-10 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4 text-[#fff5dc]" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={activeModalItem.count}
                    value={clampedQty}
                    onChange={(e) => setUseQty(Number(e.target.value))}
                    className="flex-1 accent-[#d4890d] cursor-pointer"
                  />
                  <button
                    onClick={() => {
                      sound.tap();
                      setUseQty(Math.min(activeModalItem.count, clampedQty + 1));
                    }}
                    className="w-10 h-10 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#fff5dc]" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => {
                      sound.tap();
                      setUseQty(1);
                    }}
                    className="min-h-[36px] rounded-lg bg-[#efe1c2] border border-[#c39b62] text-[10px] font-black text-[#4a2b13] cursor-pointer"
                  >
                    1개
                  </button>
                  <button
                    onClick={() => {
                      sound.tap();
                      setUseQty(Math.max(1, Math.floor(activeModalItem.count / 2)));
                    }}
                    className="min-h-[36px] rounded-lg bg-[#efe1c2] border border-[#c39b62] text-[10px] font-black text-[#4a2b13] cursor-pointer"
                  >
                    절반
                  </button>
                  <button
                    onClick={() => {
                      sound.tap();
                      setUseQty(activeModalItem.count);
                    }}
                    className="min-h-[36px] rounded-lg bg-[#efe1c2] border border-[#c39b62] text-[10px] font-black text-[#4a2b13] cursor-pointer"
                  >
                    최대
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  data-testid="bag-confirm-use-btn"
                  onClick={() => {
                    onUseItem(activeModalItem.id, clampedQty);
                    setModalItemId(null);
                  }}
                  className="min-h-[44px] rounded-xl ks-btn-green text-[12px] font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{clampedQty}개 사용</span>
                </button>
                <button
                  onClick={() => {
                    onUseItem(activeModalItem.id, activeModalItem.count);
                    setModalItemId(null);
                  }}
                  className="min-h-[44px] rounded-xl ks-btn-gold text-[12px] font-black text-[#2e1603] cursor-pointer"
                >
                  모두 사용 ({activeModalItem.count})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
