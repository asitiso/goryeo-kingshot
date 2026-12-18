import React from 'react';
import { Crown, Heart, RotateCcw, Smile, Swords, Volume2, VolumeX } from 'lucide-react';
import { computeTotalPower, formatNum } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';

interface TopHudProps {
  state: GameState;
  onToggleSound: () => void;
  onOpenEdicts: () => void;
  onReset: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({ state, onToggleSound, onOpenEdicts, onReset }) => {
  const power = computeTotalPower(state);

  const resItems: { key: keyof GameState['resources']; assetKey: string; color: string }[] = [
    { key: 'rice', assetKey: 'icon_rice', color: 'text-[#f6d98a]' },
    { key: 'wood', assetKey: 'icon_wood', color: 'text-[#d9a875]' },
    { key: 'stone', assetKey: 'icon_stone', color: 'text-[#c9d2db]' },
    { key: 'iron', assetKey: 'icon_iron', color: 'text-[#9ec5e6]' },
    { key: 'eunbyeong', assetKey: 'icon_eunbyeong', color: 'text-[#89e3cb]' },
  ];

  return (
    <header
      className="relative z-30 w-full bg-gradient-to-b from-[#130e0a]/95 via-[#18120c]/90 to-[#18120c]/70 border-b border-[#d6a954]/35 px-2 pb-1.5"
      style={{ paddingTop: 'calc(var(--sat) + 6px)' }}
    >
      {/* Row 1: Lord Avatar, Power, VIP, Morale, Controls */}
      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Lord Portrait */}
          <button
            onClick={onOpenEdicts}
            className="relative w-10 h-10 rounded-xl overflow-hidden border-2 border-[#e6b85c] shadow-md shrink-0 cursor-pointer"
            title="관아 · 조정 교서"
          >
            <AssetImg assetKey="hero_gang_gamchan" className="w-full h-full object-cover" />
            <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[8px] font-bold text-[#f3d48c] text-center leading-tight">
              Lv.{state.buildings.gwana.level}
            </span>
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-black text-[#fff3d4] truncate">{state.lordName}</span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-gradient-to-r from-[#b88121] to-[#e6b85c] text-[#1a0f02] text-[9px] font-black leading-none">
                <Crown className="w-2.5 h-2.5" />
                VIP {state.vipLevel}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#ffcf6e]">
              <Swords className="w-3 h-3 text-[#e85d4c]" />
              <span>전투력 {formatNum(power)}</span>
            </div>
          </div>
        </div>

        {/* Right: Morale / Health Pill & Sound / Reset */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onOpenEdicts}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#241b14]/90 border border-[#5ca490]/45 text-[10px] font-bold cursor-pointer"
            title="백성 민심 · 건강 (교서 발령)"
          >
            <span className="flex items-center gap-0.5 text-[#8ae3c8]">
              <Smile className="w-3 h-3" />
              {state.morale}%
            </span>
            <span className="flex items-center gap-0.5 text-[#ff8b80]">
              <Heart className="w-3 h-3" />
              {state.health}%
            </span>
          </button>

          <button
            onClick={onToggleSound}
            className="w-7 h-7 rounded-lg bg-[#241b14]/90 border border-[#d6a954]/35 flex items-center justify-center text-[#e6c989] cursor-pointer"
            aria-label="소리 켜기/끄기"
          >
            {state.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-50" />}
          </button>

          <button
            onClick={() => {
              if (window.confirm('저장된 개경 성채 데이터를 초기화할까요?')) {
                onReset();
              }
            }}
            className="w-7 h-7 rounded-lg bg-[#241b14]/90 border border-[#d6a954]/35 flex items-center justify-center text-[#c9b79c] cursor-pointer"
            aria-label="게임 초기화"
            title="게임 초기화"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Row 2: 5-Resource Bar with Real Goryeo Icons */}
      <div className="grid grid-cols-5 gap-1">
        {resItems.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-center gap-1 bg-black/55 border border-[#d6a954]/25 rounded-md py-0.5 px-1"
          >
            <AssetImg assetKey={item.assetKey} className="w-4 h-4 object-contain shrink-0" />
            <span className={`text-[10px] font-extrabold tabular-nums truncate ${item.color}`}>
              {formatNum(state.resources[item.key])}
            </span>
          </div>
        ))}
      </div>
    </header>
  );
};
