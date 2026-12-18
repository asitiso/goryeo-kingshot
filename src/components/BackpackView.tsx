import React, { useMemo, useState } from 'react';
import { Minus, Package, Plus, Sparkles, X } from 'lucide-react';
import { BAG_ITEM_DEFS } from '../data/gameData';
import type { BagItemCategory, GameState } from '../types';
import { BagItemIcon, RARITY_FRAME_STYLE } from './KingshotIcons';
import { sound } from '../engine/sound';

const TABS: { id: BagItemCategory; label: string }[] = [
  { id: 'resource', label: '자원' },
  { id: 'speedup', label: '가속' },
  { id: 'combat', label: '전투' },
  { id: 'misc', label: '기타' },
];

export const BackpackView: React.FC<{
  state: GameState;
  onUseItem: (itemId: string, qty?: number) => void;
}> = ({ state, onUseItem }) => {
  const [tab, setTab] = useState<BagItemCategory>('resource');
  const [modalItemId, setModalItemId] = useState<string | null>(null);
  const [useQty, setUseQty] = useState<number>(1);

  const itemsInTab = useMemo(() => {
    return Object.entries(BAG_ITEM_DEFS)
      .filter(([, def]) => def.category === tab)
      .map(([id, def]) => ({ id, def, count: state.bag[id] || 0 }))
      .filter((x) => x.count > 0);
  }, [state.bag, tab]);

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
              성주 가방
            </h2>
            <p className="text-[10px] font-bold text-[#e6cfa3] truncate">
              아이템을 선택해 수량 슬라이더로 즉시 사용하세요
            </p>
          </div>
        </div>
        {activeBuffLabels.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#248732] border border-[#8cf29b] text-[9px] font-black text-white shrink-0">
            {activeBuffLabels[0]}
          </span>
        )}
      </div>

      {/* 4 Kingshot Backpack Tabs */}
      <div className="px-3 pt-2.5 pb-2 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl ks-card-inset">
          {TABS.map((t) => {
            const tabCount = Object.entries(BAG_ITEM_DEFS)
              .filter(([, def]) => def.category === t.id)
              .reduce((sum, [id]) => sum + (state.bag[id] || 0), 0);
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
                  'py-1.5 px-1 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center gap-1',
                  tab === t.id ? 'ks-btn-gold text-[#361c04]' : 'text-[#63452a] hover:bg-[#f6ecd6]/60',
                ].join(' ')}
              >
                <span>{t.label}</span>
                {tabCount > 0 && (
                  <span className="text-[9px] opacity-80 tabular-nums">({tabCount})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Warm Carved Wooden 4-Column Inventory Shelf Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4">
        <div className="rounded-2xl p-2.5 bg-gradient-to-b from-[#6e4522] via-[#593518] to-[#462811] border-2 border-[#351b09] shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
          <div className="grid grid-cols-4 gap-2">
            {itemsInTab.map(({ id, def, count }) => {
              const rf = RARITY_FRAME_STYLE[def.rarity];
              const isSelected = modalItemId === id;
              return (
                <button
                  key={id}
                  data-testid={`bag-item-${id}`}
                  onClick={() => openItemModal(id, count)}
                  className={[
                    'relative aspect-square rounded-xl p-1.5 flex flex-col items-center justify-center border-2 bg-gradient-to-b transition-all cursor-pointer',
                    rf.border,
                    rf.bg,
                    rf.glow,
                    isSelected ? 'ring-2 ring-[#ffe078] scale-[1.04]' : 'hover:scale-[1.02]',
                  ].join(' ')}
                >
                  <BagItemIcon itemId={id} alt={def.name} className="w-9 h-9" />
                  <span className="mt-0.5 text-[8.5px] font-black text-[#2d1b0e] truncate w-full text-center leading-tight">
                    {def.name.split(' (')[0]}
                  </span>
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#3a1f0b] border border-[#ffd95e] text-[9.5px] font-black text-[#fff4d4] leading-none tabular-nums shadow">
                    x{count}
                  </span>
                </button>
              );
            })}
            {Array.from({ length: Math.max(0, 12 - itemsInTab.length) }).map((_, i) => (
              <div
                key={'empty-' + i}
                className="aspect-square rounded-xl bg-[#3d230f]/55 border-2 border-[#2e1808]/60 shadow-inner"
              />
            ))}
          </div>
        </div>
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
                아이템 사용
              </span>
              <button
                onClick={() => {
                  sound.tap();
                  setModalItemId(null);
                }}
                className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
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
                      className={`w-14 h-14 rounded-xl border-2 bg-gradient-to-b flex items-center justify-center shrink-0 ${rf.border} ${rf.bg} ${rf.glow}`}
                    >
                      <BagItemIcon itemId={activeModalItem.id} alt={activeModalItem.def.name} className="w-10 h-10" />
                    </div>
                  );
                })()}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[13.5px] font-black text-[#2d1b0e]">
                      {activeModalItem.def.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${RARITY_FRAME_STYLE[activeModalItem.def.rarity].badgeBg} ${RARITY_FRAME_STYLE[activeModalItem.def.rarity].badgeText}`}
                    >
                      {RARITY_FRAME_STYLE[activeModalItem.def.rarity].label}
                    </span>
                  </div>
                  <div className="text-[10px] font-black text-[#8a4706] mt-0.5 tabular-nums">
                    보유 수량: {activeModalItem.count}개
                  </div>
                  <p className="text-[10.5px] font-semibold text-[#5c3e24] mt-1 leading-snug">
                    {activeModalItem.def.desc}
                  </p>
                </div>
              </div>

              {activeModalItem.def.usable !== false ? (
                <>
                  {/* Quantity Slider + - / + / 최대 */}
                  <div className="ks-card-inset rounded-xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-black text-[#4a2b13]">
                      <span>사용 수량</span>
                      <span className="text-[#8a4706] tabular-nums" data-testid="bag-qty-label">
                        {clampedQty} / {activeModalItem.count}개
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        data-testid="bag-qty-minus"
                        onClick={() => {
                          sound.tap();
                          setUseQty((q) => Math.max(1, q - 1));
                        }}
                        className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5 text-[#ffe68a]" />
                      </button>

                      <input
                        data-testid="bag-qty-slider"
                        type="range"
                        min={1}
                        max={activeModalItem.count}
                        value={clampedQty}
                        onChange={(e) => setUseQty(Number(e.target.value))}
                        className="flex-1 accent-[#d4890d] h-2 cursor-pointer"
                      />

                      <button
                        data-testid="bag-qty-plus"
                        onClick={() => {
                          sound.tap();
                          setUseQty((q) => Math.min(activeModalItem.count, q + 1));
                        }}
                        className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#ffe68a]" />
                      </button>

                      <button
                        data-testid="bag-qty-max"
                        onClick={() => {
                          sound.tap();
                          setUseQty(activeModalItem.count);
                        }}
                        className="px-2.5 h-8 rounded-lg ks-btn-gold text-[10.5px] font-black text-[#361c04] shrink-0 cursor-pointer"
                      >
                        최대
                      </button>
                    </div>
                  </div>

                  {/* Chunky Emerald Use Button */}
                  <button
                    data-testid="bag-use-confirm"
                    onClick={() => {
                      const remaining = activeModalItem.count - clampedQty;
                      onUseItem(activeModalItem.id, clampedQty);
                      if (remaining <= 0) {
                        setModalItemId(null);
                      } else {
                        setUseQty(Math.min(remaining, 1));
                      }
                    }}
                    className="w-full py-2.5 rounded-xl ks-btn-green text-[13px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>사용하기 ({clampedQty}개)</span>
                  </button>
                </>
              ) : (
                <div className="ks-card-inset rounded-xl p-2.5 text-center space-y-1">
                  <div className="text-[11px] font-black text-[#7d3f04]">강화 · 승급 전용 재료</div>
                  <div className="text-[10px] font-bold text-[#63452a]">
                    사용처: {activeModalItem.def.usageHint || '영웅 또는 성주 장비 강화 창'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
