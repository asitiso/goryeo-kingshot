import React, { useMemo, useState } from 'react';
import { Package, Sparkles } from 'lucide-react';
import { BAG_ITEM_DEFS } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type BagTab = 'resource' | 'speedup' | 'hero' | 'special';

const BAG_TABS: { id: BagTab; label: string }[] = [
  { id: 'resource', label: '자원' },
  { id: 'speedup', label: '가속' },
  { id: 'hero', label: '영웅' },
  { id: 'special', label: '기타' },
];

const ITEM_ASSET_MAP: Record<string, string> = {
  chest_rice: 'icon_rice',
  chest_wood: 'icon_wood',
  chest_stone: 'icon_stone',
  chest_iron: 'icon_iron',
  celadon_box: 'icon_celadon',
  recruit_token: 'icon_chest',
};

export const BackpackView: React.FC<{
  state: GameState;
  onUseItem: (id: string, qty?: number) => void;
}> = ({ state, onUseItem }) => {
  const [activeTab, setActiveTab] = useState<BagTab>('resource');
  const [selectedId, setSelectedId] = useState<string>('chest_rice');

  const itemsInTab = useMemo(() => {
    return Object.entries(BAG_ITEM_DEFS)
      .filter(([, def]) => def.category === activeTab)
      .map(([id, def]) => ({ id, def, count: state.bag[id] || 0 }));
  }, [activeTab, state.bag]);

  const selectedItem =
    itemsInTab.find((it) => it.id === selectedId) ||
    itemsInTab.find((it) => it.count > 0) ||
    itemsInTab[0];

  const handleSelectTab = (tab: BagTab) => {
    sound.tap();
    setActiveTab(tab);
    const first = Object.entries(BAG_ITEM_DEFS).find(([, d]) => d.category === tab);
    if (first) setSelectedId(first[0]);
  };

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved Oak Header */}
      <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#4a2b13] border border-[#ffd95e] flex items-center justify-center shrink-0">
            <AssetImg assetKey="icon_chest" alt="가방" className="w-6 h-6 object-contain" />
          </div>
          <div>
            <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm leading-tight">
              보물 창고 (가방)
            </h2>
            <p className="text-[10px] font-bold text-[#e6cfa3]">자원 상자 · 파발 가속령 · 영웅 서책 보관함</p>
          </div>
        </div>
        <div className="px-2 py-1 rounded-full ks-res-pill flex items-center gap-1">
          <Package className="w-3.5 h-3.5 text-[#ffd95e]" />
          <span className="text-[10.5px] font-black text-[#ffe68a] tabular-nums">
            {Object.values(state.bag).reduce((a, b) => a + b, 0)}개
          </span>
        </div>
      </div>

      {/* Kingshot 4-Tab Wooden Shelf Bar */}
      <div className="px-3 pt-2.5 pb-2 shrink-0">
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl ks-card-inset">
          {BAG_TABS.map((t) => {
            const tabCount = Object.entries(BAG_ITEM_DEFS)
              .filter(([, d]) => d.category === t.id)
              .reduce((sum, [id]) => sum + (state.bag[id] || 0), 0);
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleSelectTab(t.id)}
                className={[
                  'relative py-2 rounded-lg text-[11.5px] font-black transition-all cursor-pointer',
                  active ? 'ks-btn-gold text-[#361c04]' : 'text-[#63452a] hover:bg-[#f6ecd6]/60',
                ].join(' ')}
              >
                {t.label}
                {tabCount > 0 && (
                  <span className="ml-0.5 text-[9.5px] opacity-80">({tabCount})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Warm Wooden Item Tile Shelf Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3">
        <div className="ks-card-inset rounded-2xl p-2.5">
          <div className="grid grid-cols-4 gap-2">
            {itemsInTab.map(({ id, def, count }) => {
              const isSelected = selectedItem?.id === id;
              const assetKey = ITEM_ASSET_MAP[id];
              return (
                <button
                  key={id}
                  onClick={() => {
                    sound.tap();
                    setSelectedId(id);
                  }}
                  className={[
                    'relative aspect-square rounded-xl flex flex-col items-center justify-center p-1.5 transition-all cursor-pointer',
                    isSelected
                      ? 'bg-gradient-to-b from-[#fff7dc] to-[#f0d28b] border-2 border-[#d4890d] shadow-[0_0_0_2px_#ffd95e,0_3px_0_#7d4f29] scale-[1.03]'
                      : 'bg-gradient-to-b from-[#fbf1db] to-[#e6d0a4] border-2 border-[#a8824e] shadow-[0_2px_0_#856235]',
                    count === 0 ? 'opacity-50 grayscale-[40%]' : '',
                  ].join(' ')}
                >
                  {assetKey ? (
                    <AssetImg assetKey={assetKey} alt={def.name} className="w-9 h-9 object-contain drop-shadow" />
                  ) : (
                    <span className="text-2xl drop-shadow">{def.icon}</span>
                  )}
                  <span className="text-[9px] font-black text-[#4a2b13] truncate w-full text-center mt-0.5 leading-none">
                    {def.name.split(' ')[0]}
                  </span>
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#4a2b13] border border-[#ffd95e] text-[9.5px] font-black text-[#fff4d4] leading-none tabular-nums shadow">
                    ×{count}
                  </span>
                </button>
              );
            })}
            {Array.from({ length: Math.max(0, 8 - itemsInTab.length) }).map((_, i) => (
              <div
                key={'empty-' + i}
                className="aspect-square rounded-xl bg-[#dec9a0]/65 border-2 border-dashed border-[#c4a471]/60"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Kingshot Item Detail Drawer */}
      {selectedItem && (
        <div className="px-3 pb-3 shrink-0">
          <div className="ks-panel rounded-2xl p-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-[#fff5dc] to-[#e7cfa0] border-2 border-[#b58246] flex items-center justify-center shrink-0 shadow-inner">
                {ITEM_ASSET_MAP[selectedItem.id] ? (
                  <AssetImg
                    assetKey={ITEM_ASSET_MAP[selectedItem.id]}
                    alt={selectedItem.def.name}
                    className="w-9 h-9 object-contain drop-shadow"
                  />
                ) : (
                  <span className="text-2xl">{selectedItem.def.icon}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[13px] font-black text-[#2d1b0e] truncate">
                    {selectedItem.def.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#7d4f29] text-[#ffe68a] text-[10px] font-black shrink-0 tabular-nums">
                    보유 {selectedItem.count}개
                  </span>
                </div>
                <p className="text-[10.5px] font-semibold text-[#63452a] mt-0.5 leading-snug">
                  {selectedItem.def.desc}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                disabled={selectedItem.count < 1}
                onClick={() => onUseItem(selectedItem.id, 1)}
                className={[
                  'py-2 rounded-xl text-[12px] flex items-center justify-center gap-1 cursor-pointer',
                  selectedItem.count > 0 ? 'ks-btn-green' : 'ks-card-inset text-[#8c7253] font-bold',
                ].join(' ')}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>사용 (1개)</span>
              </button>
              <button
                disabled={selectedItem.count < 1}
                onClick={() => onUseItem(selectedItem.id, selectedItem.count)}
                className={[
                  'py-2 rounded-xl text-[12px] flex items-center justify-center gap-1 cursor-pointer',
                  selectedItem.count > 0 ? 'ks-btn-gold' : 'ks-card-inset text-[#8c7253] font-bold',
                ].join(' ')}
              >
                <span>일괄 사용 (×{selectedItem.count})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};