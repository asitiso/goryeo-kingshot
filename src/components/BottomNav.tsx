import React from 'react';
import type { MainTab } from '../types';
import { sound } from '../engine/sound';
import { AssetImg } from './AssetImg';

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  badges?: Partial<Record<MainTab, number>>;
}

const NAV_ITEMS: { id: MainTab; label: string; assetKey: string }[] = [
  { id: 'world', label: '월드', assetKey: 'ui_nav_world' },
  { id: 'conquest', label: '정벌', assetKey: 'ui_nav_conquest' },
  { id: 'heroes', label: '영웅', assetKey: 'ui_nav_heroes' },
  { id: 'bag', label: '가방', assetKey: 'ui_nav_bag' },
  { id: 'alliance', label: '맹약', assetKey: 'ui_nav_alliance' },
  { id: 'shop', label: '상점', assetKey: 'ui_nav_shop' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, badges }) => {
  return (
    <nav
      className="relative z-30 w-full ks-wood-bar rounded-none border-x-0 border-b-0 px-1.5 pt-1.5"
      style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}
    >
      <div className="grid grid-cols-6 gap-1">
        {NAV_ITEMS.map((item) => {
          const isWorldSlot = item.id === 'world';
          const showReturnTown = isWorldSlot && activeTab !== 'town';
          const assetKey = showReturnTown ? 'ui_nav_town' : item.assetKey;
          const label = showReturnTown ? '영지' : item.label;
          const targetTab: MainTab = showReturnTown ? 'town' : item.id;
          const isActive = !showReturnTown && activeTab === item.id;
          const badge = badges?.[item.id] || 0;

          return (
            <button
              key={item.id}
              onClick={() => {
                sound.tap();
                onChange(targetTab);
              }}
              className={`relative flex flex-col items-center justify-end pt-0.5 pb-1 rounded-xl cursor-pointer transition-all active:translate-y-[2px] active:scale-95 ${
                isActive
                  ? 'ks-btn-gold -translate-y-1 shadow-[0_0_14px_rgba(255,217,94,0.75)]'
                  : showReturnTown
                  ? 'ks-btn-celadon -translate-y-0.5 shadow-[0_0_10px_rgba(84,196,180,0.55)]'
                  : 'bg-[#3e2412]/85 border-2 border-[#754b27] text-[#f5e2bf] shadow-[inset_0_1px_0_rgba(255,220,165,0.22)]'
              }`}
            >
              {isActive && (
                <span className="pointer-events-none absolute -top-2 inset-x-1 h-8 rounded-full bg-[#ffe26a]/30 blur-md" />
              )}
              <AssetImg
                assetKey={assetKey}
                alt={label}
                className={`relative z-10 w-9 h-9 -mt-2.5 object-contain shrink-0 transition-transform ${
                  isActive
                    ? 'scale-110 drop-shadow-[0_0_8px_rgba(255,217,94,0.9)]'
                    : showReturnTown
                    ? 'scale-105 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]'
                    : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]'
                }`}
              />
              <span
                className={`relative z-10 text-[10px] font-black leading-none whitespace-nowrap mt-0.5 ${
                  isActive ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm'
                }`}
              >
                {label}
              </span>
              {badge > 0 && (
                <span className="z-20 absolute -top-2 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e04338] border-2 border-[#fff3d6] text-[9px] font-black text-white flex items-center justify-center shadow">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
