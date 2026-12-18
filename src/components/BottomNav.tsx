import React from 'react';
import type { MainTab } from '../types';
import { sound } from '../engine/sound';
import { AssetImg } from './AssetImg';

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  badges?: Partial<Record<MainTab, number>>;
}

// Verified Century Games Kingshot exact mobile bottom nav order (left -> right)
const LEFT_NAV_ITEMS: { id: MainTab; label: string; assetKey: string }[] = [
  { id: 'conquest', label: '정벌', assetKey: 'ui_nav_conquest' },
  { id: 'heroes', label: '영웅', assetKey: 'ui_nav_heroes' },
  { id: 'bag', label: '가방', assetKey: 'ui_nav_bag' },
  { id: 'shop', label: '상점', assetKey: 'ui_nav_shop' },
  { id: 'alliance', label: '맹약', assetKey: 'ui_nav_alliance' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, badges }) => {
  const showReturnTown = activeTab !== 'town';
  const toggleTarget: MainTab = showReturnTown ? 'town' : 'world';
  const toggleLabel = showReturnTown ? '영지' : '월드';
  const toggleAsset = showReturnTown ? 'ui_nav_town' : 'ui_nav_world';
  const worldBadge = badges?.world || 0;

  return (
    <nav
      data-kingshot-bottom-nav="v11"
      className="relative z-30 w-full ks-wood-bar rounded-none border-x-0 border-b-0 px-1.5 pt-1"
      style={{ paddingBottom: 'calc(var(--sab) + 5px)' }}
    >
      <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1.22fr] items-end gap-1 h-[50px]">
        {LEFT_NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const badge = badges?.[item.id] || 0;

          return (
            <button
              key={item.id}
              data-nav-tab={item.id}
              onClick={() => {
                sound.tap();
                onChange(item.id);
              }}
              className={`relative flex flex-col items-center justify-end h-[46px] pb-1 rounded-xl cursor-pointer transition-all active:translate-y-[2px] active:scale-95 ${
                isActive
                  ? 'ks-btn-gold -translate-y-0.5 shadow-[0_0_12px_rgba(255,217,94,0.75)]'
                  : 'bg-[#3e2412]/88 border-[1.5px] border-[#754b27] text-[#f5e2bf] shadow-[inset_0_1px_0_rgba(255,220,165,0.22)]'
              }`}
            >
              {isActive && (
                <span className="pointer-events-none absolute -top-1.5 inset-x-1 h-7 rounded-full bg-[#ffe26a]/30 blur-md" />
              )}
              <AssetImg
                assetKey={item.assetKey}
                alt={item.label}
                className={`relative z-10 w-8 h-8 -mt-2 object-contain shrink-0 transition-transform ${
                  isActive
                    ? 'scale-110 drop-shadow-[0_0_7px_rgba(255,217,94,0.9)]'
                    : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]'
                }`}
              />
              <span
                className={`relative z-10 text-[9.5px] font-black leading-none whitespace-nowrap mt-0.5 ${
                  isActive ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm'
                }`}
              >
                {item.label}
              </span>
              {badge > 0 && (
                <span className="z-20 absolute -top-1.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#e04338] border-[1.5px] border-[#fff3d6] text-[8.5px] font-black text-white flex items-center justify-center shadow">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Far-Right Iconic Kingshot Prominent Circular/Shield World <-> Town Toggle */}
        <div className="relative flex items-end justify-center h-[50px]">
          <button
            data-nav-tab="world-town-toggle"
            onClick={() => {
              sound.tap();
              onChange(toggleTarget);
            }}
            className={`relative -mt-3 w-[56px] h-[56px] rounded-full flex flex-col items-center justify-center cursor-pointer transition-all active:translate-y-[2px] active:scale-95 border-[3px] border-[#ffd95e] ${
              showReturnTown
                ? 'bg-gradient-to-b from-[#ffe27a] via-[#e29b1d] to-[#9b5608] shadow-[0_0_16px_rgba(255,217,94,0.72),0_4px_0_#4a2304,inset_0_2px_3px_rgba(255,252,224,0.75)]'
                : 'bg-gradient-to-b from-[#3fd6ab] via-[#1f9b7e] to-[#125d4c] shadow-[0_0_16px_rgba(63,214,171,0.58),0_4px_0_#0b3b30,inset_0_2px_3px_rgba(210,255,244,0.6)]'
            }`}
            title={showReturnTown ? '영지로 복귀' : '월드맵으로 이동'}
          >
            {/* Inner ornamental gold ring */}
            <span className="pointer-events-none absolute inset-[2px] rounded-full border border-[#fff4c2]/45" />
            <AssetImg
              assetKey={toggleAsset}
              alt={toggleLabel}
              className="relative z-10 w-9 h-9 -mt-1 object-contain shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
            />
            <span
              className={`relative z-10 -mt-1 px-2 py-[1px] rounded-full border text-[9.5px] font-black leading-none whitespace-nowrap shadow ${
                showReturnTown
                  ? 'bg-[#3c1e06] border-[#ffd95e] text-[#ffe999]'
                  : 'bg-[#0e3e33] border-[#ffd95e] text-[#fff8df]'
              }`}
            >
              {toggleLabel}
            </span>
            {worldBadge > 0 && !showReturnTown && (
              <span className="z-20 absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e04338] border-[1.5px] border-[#fff3d6] text-[8.5px] font-black text-white flex items-center justify-center shadow">
                {worldBadge > 9 ? '9+' : worldBadge}
              </span>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};
