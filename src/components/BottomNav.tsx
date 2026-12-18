import React from 'react';
import { Backpack, Castle, Globe2, Shield, Store, Swords, Users } from 'lucide-react';
import type { GameState, MainTab } from '../types';
import { sound } from '../engine/sound';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  state: GameState;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, state }) => {
  const isWorld = activeTab === 'world';

  const hasRecruitTokens = (state.bag.recruit_token || 0) >= 1;
  const hasBagChests =
    (state.bag.chest_rice || 0) +
      (state.bag.chest_wood || 0) +
      (state.bag.chest_stone || 0) +
      (state.bag.chest_iron || 0) +
      (state.bag.celadon_box || 0) >
    0;
  const hasAllianceDot = state.alliance.helpsAvailable > 0 || state.alliance.giftsAvailable > 0;

  const navItems: {
    id: MainTab;
    label: string;
    icon: React.ReactNode;
    badge?: boolean;
    primary?: boolean;
  }[] = [
    {
      id: isWorld ? 'town' : 'world',
      label: isWorld ? '영지' : '월드',
      icon: isWorld ? <Castle className="w-5 h-5" /> : <Globe2 className="w-5 h-5" />,
      primary: true,
    },
    {
      id: 'conquest',
      label: '정벌',
      icon: <Swords className="w-5 h-5" />,
    },
    {
      id: 'heroes',
      label: '영웅',
      icon: <Shield className="w-5 h-5" />,
      badge: hasRecruitTokens,
    },
    {
      id: 'bag',
      label: '가방',
      icon: <Backpack className="w-5 h-5" />,
      badge: hasBagChests,
    },
    {
      id: 'shop',
      label: '상점',
      icon: <Store className="w-5 h-5" />,
    },
    {
      id: 'alliance',
      label: '맹약',
      icon: <Users className="w-5 h-5" />,
      badge: hasAllianceDot,
    },
  ];

  return (
    <nav
      className="relative z-30 w-full bg-gradient-to-t from-[#0d0907] via-[#19130d] to-[#231a12] border-t-2 border-[#d6a954]/50 px-1.5 pt-1.5"
      style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}
    >
      <div className="grid grid-cols-6 gap-1">
        {navItems.map((item) => {
          const isActive =
            item.primary ? activeTab === 'town' || activeTab === 'world' : activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                sound.tap();
                onSelectTab(item.id);
              }}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer ${
                item.primary
                  ? 'goryeo-btn-celadon shadow-lg'
                  : isActive
                  ? 'bg-gradient-to-b from-[#e6b85c]/30 to-[#a16c1b]/30 border border-[#e6b85c]/80 text-[#ffe6a3]'
                  : 'bg-[#1a130e]/70 border border-transparent text-[#bda98c] hover:text-[#f5ecd7]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-extrabold mt-0.5 leading-none">{item.label}</span>
              {item.badge && (
                <span className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-[#ef4444] ring-2 ring-[#19130d]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
