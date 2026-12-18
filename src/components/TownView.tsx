import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Gift,
  Hammer,
  ScrollText,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { BUILDING_LIST, CHAPTER_QUESTS, formatNum, formatSec } from '../data/gameData';
import type { BuildingId, GameState, MainTab, ResourceType } from '../types';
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

interface HarvestEffect {
  id: number;
  x: number; // %
  y: number; // %
  amount: number;
  resource: Exclude<ResourceType, 'eunbyeong'>;
}

interface VillagerRoute {
  id: number;
  robeColor: string;
  trimColor: string;
  carry: 'rice' | 'wood' | 'stone' | 'none';
  speed: number; // cycles per sec
  phase: number;
  points: [number, number][];
}

const VILLAGER_ROUTES: VillagerRoute[] = [
  { id: 1, robeColor: '#e8dfc8', trimColor: '#5ca490', carry: 'rice', speed: 0.055, phase: 0.0, points: [[20, 62], [35, 58], [50, 48], [32, 50]] },
  { id: 2, robeColor: '#5ca490', trimColor: '#f0c96e', carry: 'none', speed: 0.048, phase: 0.25, points: [[50, 38], [54, 48], [66, 56], [52, 58]] },
  { id: 3, robeColor: '#c9a36a', trimColor: '#5a3c22', carry: 'wood', speed: 0.05, phase: 0.5, points: [[78, 56], [64, 52], [50, 46], [68, 44]] },
  { id: 4, robeColor: '#d9cbb3', trimColor: '#8c4232', carry: 'stone', speed: 0.044, phase: 0.72, points: [[80, 72], [65, 68], [50, 60], [64, 62]] },
  { id: 5, robeColor: '#759c8d', trimColor: '#e6d7b8', carry: 'rice', speed: 0.052, phase: 0.14, points: [[22, 46], [36, 44], [48, 39], [34, 54]] },
  { id: 6, robeColor: '#b58d5b', trimColor: '#3b2b1d', carry: 'none', speed: 0.046, phase: 0.62, points: [[24, 74], [40, 70], [54, 68], [38, 62]] },
  { id: 7, robeColor: '#e0d6c1', trimColor: '#486b5e', carry: 'wood', speed: 0.058, phase: 0.88, points: [[50, 78], [46, 66], [50, 52], [58, 64]] },
];

function sampleRoute(points: [number, number][], t: number): { x: number; y: number; facingLeft: boolean } {
  const n = points.length;
  const scaled = ((t % 1) + 1) % 1 * n;
  const idx = Math.floor(scaled) % n;
  const next = (idx + 1) % n;
  const frac = scaled - Math.floor(scaled);
  const [x1, y1] = points[idx];
  const [x2, y2] = points[next];
  return {
    x: x1 + (x2 - x1) * frac,
    y: y1 + (y2 - y1) * frac,
    facingLeft: x2 < x1,
  };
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
  const [clock, setClock] = useState(() => performance.now() / 1000);
  const [harvestEffects, setHarvestEffects] = useState<HarvestEffect[]>([]);
  const effectIdRef = useRef(1);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const now = Date.now();

  // Smooth lightweight villager walk animation loop (~20fps for low battery usage)
  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(performance.now() / 1000);
    }, 55);
    return () => window.clearInterval(id);
  }, []);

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

  const triggerCollect = (id: BuildingId, mapX: number, mapY: number, resource: Exclude<ResourceType, 'eunbyeong'>, pending: number) => {
    const amt = Math.floor(pending);
    if (amt < 1) return;
    onCollectBuilding(id);
    const eid = effectIdRef.current++;
    setHarvestEffects((prev) => [...prev, { id: eid, x: mapX, y: mapY, amount: amt, resource }]);
    window.setTimeout(() => {
      setHarvestEffects((prev) => prev.filter((e) => e.id !== eid));
    }, 980);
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

        {/* Animated Walking Goryeo Villagers strolling along town paths */}
        {VILLAGER_ROUTES.map((v) => {
          const pos = sampleRoute(v.points, clock * v.speed + v.phase);
          return (
            <div
              key={v.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: Math.round(pos.y) + 1,
              }}
            >
              <div
                className="relative flex flex-col items-center animate-villager-bob"
                style={{ transform: pos.facingLeft ? 'scaleX(-1)' : 'scaleX(1)' }}
              >
                {/* Head + Goryeo topknot */}
                <div className="w-2 h-2 rounded-full bg-[#e6b98a] border border-[#3d2817] relative">
                  <div className="w-1 h-1 rounded-full bg-[#241a12] -mt-0.5 mx-auto" />
                </div>
                {/* Goryeo Hanbok Robe */}
                <div
                  className="w-2.5 h-3 rounded-b-sm border border-black/45 relative -mt-0.5"
                  style={{ backgroundColor: v.robeColor }}
                >
                  <div
                    className="absolute inset-x-0 top-1 h-0.5"
                    style={{ backgroundColor: v.trimColor }}
                  />
                  {v.carry !== 'none' && (
                    <div
                      className="absolute -right-1 top-0.5 w-1.5 h-1.5 rounded-full border border-black/40"
                      style={{
                        backgroundColor:
                          v.carry === 'rice' ? '#f5cf6e' : v.carry === 'wood' ? '#8c562c' : '#9ca3af',
                      }}
                    />
                  )}
                </div>
                {/* Soft ground shadow */}
                <div className="w-3 h-1 rounded-full bg-black/45 -mt-0.5 blur-[0.5px]" />
              </div>
            </div>
          );
        })}

        {/* 13 Interactive Goryeo Building Sprites */}
        {BUILDING_LIST.map((def) => {
          const bs = state.buildings[def.id];
          const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
          const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
          const upgPct =
            isUpgrading && bs.upgradeTotalSec > 0
              ? Math.max(4, Math.min(100, ((bs.upgradeTotalSec - remSec) / bs.upgradeTotalSec) * 100))
              : 0;
          const canCollect = Boolean(def.produces && bs.pendingCollect >= 10);
          const sizePx = Math.round(76 * (def.scale || 1));

          return (
            <div
              key={def.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
              style={{ left: `${def.mapX}%`, top: `${def.mapY}%`, zIndex: Math.round(def.mapY) + 2 }}
            >
              {/* Floating Collect Resource Bubble */}
              {canCollect && def.produces && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerCollect(def.id, def.mapX, def.mapY, def.produces!, bs.pendingCollect);
                  }}
                  className="mb-0.5 flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#2b1f10]/95 to-[#160f08]/95 border border-[#ffd873] shadow-[0_4px_12px_rgba(230,184,92,0.45)] animate-float cursor-pointer z-20 active:scale-90 transition-transform"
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
                {/* Pulsing Gold Construction Ring under upgrading building */}
                {isUpgrading && (
                  <div className="absolute inset-1 rounded-full border-2 border-[#ffd873] bg-[#f0c96e]/15 animate-pulse-ring pointer-events-none" />
                )}

                <AssetImg
                  assetKey={def.assetKey}
                  alt={def.name}
                  className={`w-full h-full object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.75)] ${
                    isUpgrading ? 'brightness-90' : ''
                  }`}
                />

                {/* Visible Timber Construction Scaffolding Overlay */}
                {isUpgrading && (
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-90"
                  >
                    <line x1="16" y1="86" x2="16" y2="26" stroke="#c89248" strokeWidth="3.5" />
                    <line x1="84" y1="86" x2="84" y2="26" stroke="#c89248" strokeWidth="3.5" />
                    <line x1="14" y1="44" x2="86" y2="44" stroke="#e0aa58" strokeWidth="2.8" />
                    <line x1="14" y1="68" x2="86" y2="68" stroke="#e0aa58" strokeWidth="2.8" />
                    <line x1="16" y1="44" x2="84" y2="68" stroke="#b57d36" strokeWidth="2" strokeDasharray="4 2" />
                    <line x1="84" y1="44" x2="16" y2="68" stroke="#b57d36" strokeWidth="2" strokeDasharray="4 2" />
                  </svg>
                )}

                {/* Upgrade Hammer + Live Countdown & Progress Badge */}
                {isUpgrading && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 flex flex-col items-center z-30">
                    <div className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#f0c96e] to-[#c89132] text-[#1a1004] text-[9px] font-black flex items-center gap-0.5 shadow-lg border border-[#fff2c6] whitespace-nowrap">
                      <Hammer className="w-2.5 h-2.5 animate-bounce" />
                      <span className="tabular-nums">{formatSec(remSec)}</span>
                    </div>
                    <div className="w-12 h-1 rounded-full bg-black/80 border border-[#f0c96e]/50 overflow-hidden mt-0.5">
                      <div className="h-full bg-[#7fe0c5]" style={{ width: `${upgPct}%` }} />
                    </div>
                  </div>
                )}
              </button>

              {/* Compact Name & Level Pill */}
              <div className="-mt-1.5 px-1.5 py-0.5 rounded-md bg-black/75 border border-[#d6a954]/45 text-[9px] font-bold text-[#f7ebd1] whitespace-nowrap shadow pointer-events-none flex items-center gap-1">
                <span className="text-[#f0c96e] font-black">Lv.{bs.level}</span>
                <span>{def.name.split(' ')[0]}</span>
              </div>
            </div>
          );
        })}

        {/* Floating +N Numbers & Flying Resource Particles toward Top HUD */}
        {harvestEffects.map((ef) => (
          <div
            key={ef.id}
            className="absolute pointer-events-none z-50"
            style={{ left: `${ef.x}%`, top: `${ef.y}%` }}
          >
            <div className="animate-harvest-float whitespace-nowrap px-2 py-0.5 rounded-full bg-black/80 border border-[#ffe18c] text-xs font-black text-[#ffe6a3] shadow-lg flex items-center gap-1">
              <AssetImg assetKey={`icon_${ef.resource}`} className="w-3.5 h-3.5" />
              <span>+{formatNum(ef.amount)}</span>
            </div>
            {[0, 1, 2, 3, 4].map((p) => {
              const midX = (p - 2) * 16;
              const midY = -20 - (p % 2) * 14;
              const endX = (2 - p) * 12;
              const endY = -240 - p * 18;
              return (
                <div
                  key={p}
                  className="absolute top-0 left-0 animate-fly-hud"
                  style={
                    {
                      animationDelay: `${p * 55}ms`,
                      '--mid-x': `${midX}px`,
                      '--mid-y': `${midY}px`,
                      '--end-x': `${endX}px`,
                      '--end-y': `${endY}px`,
                    } as React.CSSProperties
                  }
                >
                  <AssetImg assetKey={`icon_${ef.resource}`} className="w-4 h-4 drop-shadow" />
                </div>
              );
            })}
          </div>
        ))}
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
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#e6b85c]/70 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95 overflow-visible"
        >
          <AssetImg assetKey="unit_boss_tiger" className="w-6 h-6 object-contain drop-shadow" />
          <span className="text-[8px] font-black text-[#ffe6a3] leading-none mt-0.5">호랑이사냥</span>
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
          className="relative w-12 h-12 rounded-xl goryeo-glass border-[#e6b85c]/70 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-95 overflow-visible"
        >
          <AssetImg assetKey="unit_enemy_waegu" className="w-6 h-6 object-contain drop-shadow" />
          <span className="text-[8px] font-black text-[#ffe6a3] leading-none mt-0.5">왜구보복</span>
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
          className="px-5 py-2.5 rounded-full goryeo-btn-crimson text-xs font-black flex items-center gap-1.5 shadow-xl cursor-pointer whitespace-nowrap"
        >
          <Swords className="w-4 h-4" />
          <span>성문 방어전 · Wave {state.defenseWave}</span>
        </button>
      </div>
    </div>
  );
};
