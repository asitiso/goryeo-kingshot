import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Gift,
  Hammer,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { BUILDING_LIST, CHAPTER_QUESTS, formatNum, formatSec } from '../data/gameData';
import type { BuildingId, GameState, MainTab } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TownViewProps {
  state: GameState;
  onSelectBuilding: (id: BuildingId) => void;
  onCollectBuilding: (id: BuildingId) => void;
  onStartDefense: () => void;
  onClaimQuest: (questId: string) => void;
  onOpenEvents: (tab?: 'tiger' | 'waegu' | 'login') => void;
  onOpenEdicts: () => void;
  onSpeedupBuilding: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance') => void;
  onSwitchTab: (tab: MainTab) => void;
}

export const TownView: React.FC<TownViewProps> = ({
  state,
  onSelectBuilding,
  onCollectBuilding,
  onStartDefense,
  onClaimQuest,
  onOpenEvents,
  onOpenEdicts,
  onSpeedupBuilding,
  onSwitchTab,
}) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const now = Date.now();

  const currentQuest = useMemo(() => {
    return CHAPTER_QUESTS.find((q) => !state.completedQuests.includes(q.id)) || null;
  }, [state.completedQuests]);

  const questReady = currentQuest ? currentQuest.check(state) : false;

  const activeUpgrades = useMemo(() => {
    return BUILDING_LIST.filter((b) => {
      const bs = state.buildings[b.id];
      return bs.upgradeEndAt && bs.upgradeEndAt > now;
    });
  }, [state.buildings, now]);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    setPan({
      x: Math.max(-75, Math.min(75, dragRef.current.origX + dx)),
      y: Math.max(-65, Math.min(65, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#1a2016] touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Pannable Isometric Fortress Canvas */}
      <div
        className="absolute inset-0 transition-transform duration-75 ease-out"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(1.12)`,
          transformOrigin: 'center center',
        }}
      >
        {/* Generated Goryeo Town Map Background */}
        <AssetImg
          assetKey="bg_town_map"
          alt="개경 성채 영지"
          className="w-full h-full object-cover object-center pointer-events-none"
        />

        {/* Subtle warm atmospheric overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35 pointer-events-none" />

        {/* 13 Interactive Goryeo Building Sprites */}
        {BUILDING_LIST.map((def) => {
          const bs = state.buildings[def.id];
          const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
          const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
          const canCollect = Boolean(def.produces && bs.pendingCollect >= 25);
          const sizePx = Math.round(76 * (def.scale || 1));

          return (
            <div
              key={def.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
              style={{ left: `${def.mapX}%`, top: `${def.mapY}%`, zIndex: Math.round(def.mapY) }}
            >
              {/* Floating Collect Resource Bubble */}
              {canCollect && def.produces && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCollectBuilding(def.id);
                  }}
                  className="mb-0.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1a130b]/90 border border-[#f0c96e] shadow-lg animate-float cursor-pointer z-20"
                >
                  <AssetImg assetKey={`icon_${def.produces}`} className="w-3.5 h-3.5 object-contain" />
                  <span className="text-[9px] font-black text-[#ffe49e]">+{formatNum(bs.pendingCollect)}</span>
                </button>
              )}

              {/* Watchtower pulsing Wave Defense Banner */}
              {def.id === 'watchtower' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sound.drum();
                    onStartDefense();
                  }}
                  className="mb-0.5 px-2.5 py-1 rounded-full goryeo-btn-crimson text-[10px] font-black flex items-center gap-1 animate-pulse-ring cursor-pointer z-20 whitespace-nowrap"
                >
                  <Swords className="w-3 h-3" />
                  <span>성문 방어전! Wave {state.defenseWave}</span>
                </button>
              )}

              {/* Building Sprite Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current?.moved) return;
                  sound.tap();
                  onSelectBuilding(def.id);
                }}
                className="relative flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                style={{ width: sizePx, height: sizePx }}
              >
                <AssetImg
                  assetKey={def.assetKey}
                  alt={def.name}
                  className={`w-full h-full object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.75)] ${
                    def.id === 'mine' ? 'hue-rotate-[-18deg] saturate-150 brightness-95' : ''
                  }`}
                />

                {/* Upgrade Hammer Badge */}
                {isUpgrading && (
                  <div className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#e6b85c] text-[#1a1004] text-[9px] font-black flex items-center gap-0.5 shadow">
                    <Hammer className="w-2.5 h-2.5 animate-bounce" />
                    <span>{formatSec(remSec)}</span>
                  </div>
                )}
              </button>

              {/* Compact Name & Level Pill */}
              <div className=" -mt-1.5 px-1.5 py-0.5 rounded-md bg-black/75 border border-[#d6a954]/45 text-[9px] font-bold text-[#f7ebd1] whitespace-nowrap shadow pointer-events-none flex items-center gap-1">
                <span className="text-[#f0c96e] font-black">Lv.{bs.level}</span>
                <span>{def.name.split(' ')[0]}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* LEFT-SIDE TRACKER: Chapter Quest + Active Build/Research Queue */}
      <div className="absolute left-2 top-2 z-20 flex flex-col gap-1.5 max-w-[185px] pointer-events-auto">
        {currentQuest && (
          <button
            onClick={() => {
              if (questReady) {
                onClaimQuest(currentQuest.id);
              } else if (currentQuest.focusBuilding) {
                sound.tap();
                onSelectBuilding(currentQuest.focusBuilding);
              } else if (currentQuest.focusTab) {
                sound.tap();
                onSwitchTab(currentQuest.focusTab);
              }
            }}
            className={`text-left rounded-xl p-2 border shadow-lg transition-all cursor-pointer ${
              questReady
                ? 'bg-gradient-to-r from-[#2c5e4b]/95 to-[#1d3f33]/95 border-[#8ae3c8] animate-pulse-ring'
                : 'goryeo-glass border-[#d6a954]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[9px] font-black text-[#f0c96e] tracking-wide">
                제{currentQuest.chapter}장 임무
              </span>
              {questReady ? (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-[#8ae3c8]">
                  <CheckCircle2 className="w-3 h-3" /> 보상 수령
                </span>
              ) : (
                <ScrollText className="w-3 h-3 text-[#d6a954]" />
              )}
            </div>
            <div className="text-[11px] font-extrabold text-[#fff6e0] leading-tight">
              {currentQuest.title}
            </div>
            <div className="text-[9px] text-[#d9ccb2] leading-tight mt-0.5 line-clamp-2">
              {currentQuest.desc}
            </div>
          </button>
        )}

        {/* Active Construction Queue */}
        {activeUpgrades.map((b) => {
          const bs = state.buildings[b.id];
          const rem = bs.upgradeEndAt ? Math.max(0, Math.ceil((bs.upgradeEndAt - now) / 1000)) : 0;
          return (
            <div
              key={b.id}
              className="goryeo-glass rounded-xl p-1.5 flex items-center justify-between gap-1.5 text-[10px]"
            >
              <div className="min-w-0">
                <div className="font-bold text-[#ffe6a3] truncate flex items-center gap-1">
                  <Hammer className="w-3 h-3 text-[#f0c96e] shrink-0" />
                  {b.name.split(' ')[0]}
                </div>
                <div className="text-[9px] text-[#cbbba0] tabular-nums">{formatSec(rem)}</div>
              </div>
              <button
                onClick={() => onSpeedupBuilding(b.id, (state.bag.speedup_1m || 0) > 0 ? 'item1m' : 'alliance')}
                className="px-2 py-1 rounded-lg goryeo-btn-gold text-[9px] flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                <Zap className="w-2.5 h-2.5" />
                가속
              </button>
            </div>
          );
        })}

        {/* Active Research Queue */}
        {state.activeResearch && state.activeResearch.endAt > now && (
          <div className="goryeo-glass rounded-xl p-1.5 text-[10px] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#6bb9a4] shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-[#9be8d2] truncate">국자감 연구 중</div>
              <div className="text-[9px] text-[#cbbba0] tabular-nums">
                {formatSec((state.activeResearch.endAt - now) / 1000)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT-SIDE FLOATING EVENT RAIL (Exact Kingshot Style) */}
      <div className="absolute right-2 top-2 z-20 flex flex-col gap-2 pointer-events-auto">
        <button
          onClick={() => {
            sound.tap();
            onOpenEvents('tiger');
          }}
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#e6b85c]/60 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95"
        >
          <Flame className="w-5 h-5 text-[#ff7b54]" />
          <span className="text-[8px] font-black text-[#ffe6a3] mt-0.5">호랑이사냥</span>
          {state.events.tigerAttemptsLeft > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ef4444] text-[9px] font-black text-white flex items-center justify-center">
              {state.events.tigerAttemptsLeft}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            sound.tap();
            onOpenEvents('waegu');
          }}
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#e6b85c]/60 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95"
        >
          <ShieldAlert className="w-5 h-5 text-[#e85d4c]" />
          <span className="text-[8px] font-black text-[#ffe6a3] mt-0.5">왜구보복</span>
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
        </button>

        <button
          onClick={() => {
            sound.tap();
            onOpenEvents('login');
          }}
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#6bb9a4]/70 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95"
        >
          <Gift className="w-5 h-5 text-[#7fe0c5]" />
          <span className="text-[8px] font-black text-[#d4fff2] mt-0.5">7일출석</span>
          {state.events.loginDayClaimed < 7 && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
          )}
        </button>

        <button
          onClick={() => {
            sound.tap();
            onOpenEdicts();
          }}
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#e6b85c]/60 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95"
        >
          <ScrollText className="w-5 h-5 text-[#f0c96e]" />
          <span className="text-[8px] font-black text-[#ffe6a3] mt-0.5">조정교서</span>
        </button>
      </div>

      {/* Bottom Floating Quick Defense Launch Button */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <button
          onClick={() => {
            sound.drum();
            onStartDefense();
          }}
          className="px-4 py-2 rounded-full goryeo-btn-crimson text-xs font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <Swords className="w-4 h-4" />
          <span>성문 웨이브 방어전 (Wave {state.defenseWave})</span>
        </button>
      </div>
    </div>
  );
};
