import React, { useRef, useState } from 'react';
import { Castle, Compass, Flag, ShieldAlert, Swords, X } from 'lucide-react';
import { WORLD_TILES, formatNum, formatSec } from '../data/gameData';
import type { GameState, WorldTile } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface WorldMapViewProps {
  state: GameState;
  onDispatchMarch: (tile: WorldTile) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({ state, onDispatchMarch }) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedTile, setSelectedTile] = useState<WorldTile | null>(null);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const now = Date.now();

  const onDown = (e: React.PointerEvent) => {
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.sx;
    const dy = e.clientY - dragRef.current.sy;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragRef.current.moved = true;
    setPan({
      x: Math.max(-90, Math.min(90, dragRef.current.ox + dx)),
      y: Math.max(-90, Math.min(90, dragRef.current.oy + dy)),
    });
  };
  const onUp = () => {
    dragRef.current = null;
  };

  const getTileAsset = (t: WorldTile): string => {
    if (t.type === 'capital') return 'building_town_center';
    if (t.type === 'fortress') return 'building_watchtower';
    if (t.type === 'rice') return 'icon_rice';
    if (t.type === 'wood') return 'icon_wood';
    if (t.type === 'stone') return 'icon_stone';
    if (t.type === 'iron') return 'icon_iron';
    if (t.type === 'boss') return 'unit_enemy_boss';
    return 'unit_enemy_khitan';
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#1e261a] touch-none"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* Top World Map Region Pill */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full goryeo-glass text-[11px] font-black text-[#ffe6a3] flex items-center gap-1.5 shadow-lg">
        <Compass className="w-3.5 h-3.5 text-[#6bb9a4]" />
        <span>고려 5도 양계 · 4X 월드맵</span>
      </div>

      {/* Active March Tracker */}
      {state.marches.length > 0 && (
        <div className="absolute left-2 top-11 z-20 space-y-1.5 max-w-[205px]">
          {state.marches.map((m) => {
            const targetTs = m.status === 'marching' ? m.arriveAt : m.returnAt;
            const rem = Math.max(0, Math.ceil((targetTs - now) / 1000));
            return (
              <div
                key={m.id}
                className="goryeo-glass rounded-xl px-2.5 py-1.5 text-[10px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-black text-[#8ae3c8] truncate">
                    {m.status === 'marching' ? '⚔️ 출병 중' : '🚩 귀환 중'} · {m.tileName}
                  </div>
                  <div className="text-[#cbbba0] tabular-nums">
                    병력 {m.troopsSent}명 · {formatSec(rem)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pannable 4X Map Layer */}
      <div
        className="absolute inset-0 transition-transform duration-75"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(1.18)`,
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(65, 92, 62, 0.9) 0%, rgba(34, 48, 36, 0.98) 65%, rgba(19, 26, 22, 1) 100%)',
        }}
      >
        {/* Subtle parchment grid lines */}
        <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none">
          <defs>
            <pattern id="goryeoGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#d6a954" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#goryeoGrid)" />
          {/* Active March Lines from Capital (50%, 48%) */}
          {state.marches.map((m) => {
            const tile = WORLD_TILES.find((t) => t.id === m.tileId);
            if (!tile) return null;
            return (
              <line
                key={m.id}
                x1="50%"
                y1="48%"
                x2={`${tile.x}%`}
                y2={`${tile.y}%`}
                stroke={m.status === 'marching' ? '#ffcf54' : '#7fe0c5'}
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            );
          })}
        </svg>

        {/* World Map Tiles */}
        {WORLD_TILES.map((tile) => {
          const isHostile = tile.type === 'bandit' || tile.type === 'khitan' || tile.type === 'boss';
          const isCapital = tile.type === 'capital';
          return (
            <button
              key={tile.id}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current?.moved) return;
                sound.tap();
                setSelectedTile(tile);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer active:scale-95"
              style={{ left: `${tile.x}%`, top: `${tile.y}%` }}
            >
              <div
                className={`rounded-full p-1.5 border-2 shadow-xl flex items-center justify-center ${
                  isCapital
                    ? 'w-16 h-16 bg-[#2c2013]/90 border-[#ffe18c]'
                    : tile.type === 'boss'
                    ? 'w-14 h-14 bg-[#4a1612]/90 border-[#ff756b] animate-pulse-ring'
                    : isHostile
                    ? 'w-12 h-12 bg-[#331614]/85 border-[#e85d4c]'
                    : tile.type === 'fortress'
                    ? 'w-13 h-13 bg-[#1b2e28]/90 border-[#7fe0c5]'
                    : 'w-11 h-11 bg-[#221d15]/85 border-[#d6a954]/70'
                }`}
              >
                <AssetImg assetKey={getTileAsset(tile)} className="w-full h-full object-contain" />
              </div>
              <span className="mt-0.5 px-1.5 py-0.5 rounded bg-black/80 border border-[#d6a954]/40 text-[9px] font-black text-[#fff3d4] whitespace-nowrap">
                {tile.name.split(' ')[0]} {tile.type !== 'capital' ? `Lv.${tile.level}` : ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tile Inspection Drawer */}
      {selectedTile && (
        <div className="absolute bottom-3 inset-x-3 z-30 goryeo-panel rounded-2xl p-3.5 animate-fade-up">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-xl bg-black/50 border border-[#e6b85c]/50 p-1 flex items-center justify-center shrink-0">
                <AssetImg assetKey={getTileAsset(selectedTile)} className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-serif-kr text-sm font-black text-[#ffe6a3]">{selectedTile.name}</h3>
                <p className="text-[11px] text-[#cbbba0]">
                  {selectedTile.type === 'capital'
                    ? '아군 개경 본성 · 안전 구역'
                    : selectedTile.amount
                    ? `예상 채집량: ${formatNum(selectedTile.amount)}`
                    : `적 부대 전투력: ${formatNum(selectedTile.power || 3000)}`}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedTile(null)}
              className="w-7 h-7 rounded-lg bg-black/50 flex items-center justify-center text-[#d9ccb2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedTile.type !== 'capital' && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  onDispatchMarch(selectedTile);
                  setSelectedTile(null);
                }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedTile.amount ? 'goryeo-btn-celadon' : 'goryeo-btn-crimson'
                }`}
              >
                {selectedTile.amount ? (
                  <>
                    <Flag className="w-3.5 h-3.5" />
                    <span>채집 부대 파견</span>
                  </>
                ) : selectedTile.type === 'boss' ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>연맹 집결 공격!</span>
                  </>
                ) : (
                  <>
                    <Swords className="w-3.5 h-3.5" />
                    <span>토벌 출병!</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
