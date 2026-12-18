import React from 'react';
import { Backpack, Castle, Globe2, Shield, Store, Swords, Users } from 'lucide-react';
import type { MainTab } from '../types';
import { sound } from '../engine/sound';

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  badges?: Partial<Record<MainTab, number>>;
}

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'world', label: '월드', icon: Globe2 },
  { id: 'conquest', label: '정벌', icon: Swords },
  { id: 'heroes', label: '영웅', icon: Users },
  { id: 'bag', label: '가방', icon: Backpack },
  { id: 'alliance', label: '맹약', icon: Shield },
  { id: 'shop', label: '상점', icon: Store },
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
          const Icon = showReturnTown ? Castle : item.icon;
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
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer transition-transform active:translate-y-[1px] ${
                isActive
                  ? 'ks-btn-gold'
                  : showReturnTown
                  ? 'ks-btn-celadon'
                  : 'bg-[#3e2412]/80 border-2 border-[#754b27] text-[#f5e2bf] shadow-[inset_0_1px_0_rgba(255,220,165,0.2)]'
              }`}
            >
              <Icon
                className={`w-4 h-4 mb-0.5 shrink-0 ${
                  isActive ? 'text-[#361c04]' : showReturnTown ? 'text-white' : 'text-[#ffd978]'
                }`}
              />
              <span
                className={`text-[10px] font-black leading-none whitespace-nowrap ${
                  isActive ? 'text-[#361c04]' : 'text-[#fff5dc] game-outline-sm'
                }`}
              >
                {label}
              </span>
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e04338] border-2 border-[#fff3d6] text-[9px] font-black text-white flex items-center justify-center shadow">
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
