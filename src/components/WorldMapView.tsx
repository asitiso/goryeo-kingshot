import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudFog, Compass, Crown, Flag, Home, Lock, Minus, Plus, ScrollText, ShieldAlert, Sparkles, Swords, Trophy, X,
} from 'lucide-react';
import { HEROES, WORLD_TILES, WORLD_ZONES, formatNum, formatSec } from '../data/gameData';
import type { GameState, MarchReport, WorldTile } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface WorldMapViewProps {
  state: GameState;
  onDispatchMarch: (tile: WorldTile) => void;
  onMarkReportsRead: () => void;
  onOpenCastleBattle: () => void;
  onExpandZone: () => void;
}

const MAP_SIZE = 2000;

// Stylized cartoon cloud positions placed around rings 2..5
const CLOUD_CLUSTERS = [
  { x: 24, y: 24, r: 170, zone: 3 }, { x: 76, y: 22, r: 180, zone: 3 },
  { x: 18, y: 52, r: 165, zone: 3 }, { x: 83, y: 52, r: 175, zone: 3 },
  { x: 22, y: 78, r: 170, zone: 3 }, { x: 78, y: 78, r: 180, zone: 3 },
  { x: 50, y: 15, r: 190, zone: 4 }, { x: 50, y: 86, r: 190, zone: 4 },
  { x: 12, y: 14, r: 200, zone: 5 }, { x: 88, y: 14, r: 200, zone: 5 },
  { x: 12, y: 86, r: 200, zone: 5 }, { x: 88, y: 86, r: 200, zone: 5 },
  { x: 32, y: 34, r: 135, zone: 2 }, { x: 68, y: 34, r: 135, zone: 2 },
  { x: 32, y: 66, r: 135, zone: 2 }, { x: 68, y: 66, r: 135, zone: 2 },
];

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state, onDispatchMarch, onMarkReportsRead, onOpenCastleBattle, onExpandZone,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [cam, setCam] = useState({ x: MAP_SIZE * 0.5, y: MAP_SIZE * 0.5, zoom: 0.56 });
  const [selectedTile, setSelectedTile] = useState<WorldTile | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeReport, setActiveReport] = useState<MarchReport | null>(null);
  const [showReportsDrawer, setShowReportsDrawer] = useState(false);
  const [revealFlash, setRevealFlash] = useState(false);
  const lastSeenReportIdRef = useRef<string | null>(state.marchReports?.[0]?.id || null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{ sx: number; sy: number; cx: number; cy: number; moved: boolean } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  // Progressive unlocked zone: advances automatically with 관아 level / wave clears OR manual scout expansion
  const unlockedZone = useMemo(() => {
    let z = state.worldUnlockedZone || 1;
    for (const def of WORLD_ZONES) {
      if (state.buildings.gwana.level >= def.reqGwanaLv || state.defenseWave >= def.reqWave) {
        z = Math.max(z, def.zone);
      }
    }
    return Math.min(5, z);
  }, [state.worldUnlockedZone, state.buildings.gwana.level, state.defenseWave]);

  const currentZoneDef = WORLD_ZONES[unlockedZone - 1] || WORLD_ZONES[0];
  const nextZoneDef = unlockedZone < 5 ? WORLD_ZONES[unlockedZone] : null;
  const unlockedRadiusPx = (currentZoneDef.radiusPct / 100) * MAP_SIZE;

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const latest = state.marchReports?.[0];
    if (latest && latest.id !== lastSeenReportIdRef.current) {
      lastSeenReportIdRef.current = latest.id;
      if (!latest.read) { sound.victory(); setActiveReport(latest); }
    }
  }, [state.marchReports]);

  const unreadCount = (state.marchReports || []).filter((r) => !r.read).length;

  const clampCam = (x: number, y: number, zoom: number) => {
    const vw = viewportRef.current?.clientWidth || 390;
    const vh = viewportRef.current?.clientHeight || 620;
    const z = Math.max(0.36, Math.min(1.25, zoom));
    const halfW = vw / (2 * z);
    const halfH = vh / (2 * z);
    return {
      x: Math.max(Math.min(MAP_SIZE / 2, halfW), Math.min(Math.max(MAP_SIZE / 2, MAP_SIZE - halfW), x)),
      y: Math.max(Math.min(MAP_SIZE / 2, halfH), Math.min(Math.max(MAP_SIZE / 2, MAP_SIZE - halfH), y)),
      zoom: z,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragRef.current = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchRef.current = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: cam.zoom };
      dragRef.current = null;
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      setCam((p) => clampCam(p.x, p.y, pinchRef.current!.zoom * (dist / Math.max(10, pinchRef.current!.dist))));
    } else if (dragRef.current) {
      const dx = e.clientX - dragRef.current.sx;
      const dy = e.clientY - dragRef.current.sy;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragRef.current.moved = true;
      setCam((p) => clampCam(dragRef.current!.cx - dx / cam.zoom, dragRef.current!.cy - dy / cam.zoom, p.zoom));
    }
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) dragRef.current = null;
  };

  const handleExpandClick = () => {
    onExpandZone();
    setRevealFlash(true);
    window.setTimeout(() => setRevealFlash(false), 750);
  };

  const getTileAsset = (t: WorldTile): string => {
    if (t.type === 'capital') return 'building_royal_palace';
    if (t.type === 'fortress') return 'building_watchtower';
    if (t.type === 'rice') return 'icon_rice';
    if (t.type === 'wood') return 'icon_wood';
    if (t.type === 'stone') return 'icon_stone';
    if (t.type === 'iron') return 'icon_iron';
    if (t.type === 'boss') return 'unit_enemy_boss';
    if (t.type === 'mongol') return 'unit_enemy_mongol';
    return 'unit_enemy_khitan';
  };

  const vw = viewportRef.current?.clientWidth || 390;
  const vh = viewportRef.current?.clientHeight || 620;
  const tx = vw / 2 - cam.x * cam.zoom;
  const ty = vh / 2 - cam.y * cam.zoom;

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full overflow-hidden bg-[#3c6e32] touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* ============================================================
          2000 x 2000 4-DIRECTIONAL PANNABLE & ZOOMABLE 4X WORLD MAP
         ============================================================ */}
      <div
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{ width: MAP_SIZE, height: MAP_SIZE, transform: 'translate3d(' + tx + 'px, ' + ty + 'px, 0) scale(' + cam.zoom + ')' }}
      >
        <AssetImg assetKey="bg_world_map" alt="고려 5도 양계 월드맵" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />

        {/* Expansion Territory Ring Guides + Active Marches SVG */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" viewBox="0 0 2000 2000">
          {/* Golden Dashed Current Unlocked Frontier */}
          <circle
            cx="1000" cy="1000" r={unlockedRadiusPx}
            fill="none" stroke="#ffd95e" strokeWidth="6" strokeDasharray="18 12" opacity="0.92"
          />
          {/* Next Zone Preview Ring */}
          {nextZoneDef && (
            <circle
              cx="1000" cy="1000" r={(nextZoneDef.radiusPct / 100) * MAP_SIZE}
              fill="none" stroke="rgba(255,244,212,0.45)" strokeWidth="4" strokeDasharray="12 14"
            />
          )}
          {/* Active March Lines from Center 개경 영지 (1000,1000) */}
          {state.marches.map((m) => {
            const tile = WORLD_TILES.find((t) => t.id === m.tileId);
            if (!tile) return null;
            return (
              <line
                key={m.id} x1="1000" y1="1000" x2={tile.x * 20} y2={tile.y * 20}
                stroke={m.status === 'marching' ? '#ffd95e' : '#54c4b4'} strokeWidth="6" strokeDasharray="14 10"
              />
            );
          })}
        </svg>

        {/* Center Player Home Citadel (개경 내 영지) */}
        <div className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none" style={{ left: 1000, top: 1000 }}>
          <div className="w-24 h-24 rounded-full bg-[#38b849]/25 border-4 border-[#ffd95e] flex items-center justify-center shadow-xl">
            <AssetImg assetKey="building_town_center" alt="내 영지" className="w-20 h-20 object-contain drop-shadow-lg" />
          </div>
          <div className="-mt-1 px-3 py-0.5 rounded-full ks-btn-green text-xs font-black whitespace-nowrap">내 개경 영지 Lv.{state.buildings.gwana.level}</div>
        </div>

        {/* 20 World Map Tiles across 5 Progressive Rings */}
        {WORLD_TILES.map((tile) => {
          const tileZone = tile.zone || 1;
          const isUnlocked = tileZone <= unlockedZone;
          const isCapital = tile.type === 'capital';
          const isEnemy = tile.type === 'bandit' || tile.type === 'khitan' || tile.type === 'mongol' || tile.type === 'boss';
          return (
            <button
              key={tile.id}
              onClick={(e) => {
                e.stopPropagation();
                if (!isUnlocked) { sound.tap(); handleExpandClick(); return; }
                sound.tap();
                setSelectedTile(tile);
              }}
              className={'absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20 transition-transform active:scale-95 cursor-pointer ' + (isUnlocked ? '' : 'opacity-55')}
              style={{ left: tile.x * 20, top: tile.y * 20 }}
            >
              <div
                className={'relative flex items-center justify-center rounded-full shadow-lg ' + (
                  isCapital ? 'w-28 h-28 bg-[#ffd95e]/30 border-4 border-[#ffd95e]'
                    : isEnemy ? 'w-20 h-20 bg-[#3e2412]/85 border-4 border-[#e04338]'
                    : tile.type === 'fortress' ? 'w-22 h-22 bg-[#3e2412]/85 border-4 border-[#54c4b4]'
                    : 'w-16 h-16 bg-[#3e2412]/85 border-3 border-[#ffd95e]'
                )}
              >
                <AssetImg assetKey={getTileAsset(tile)} alt={tile.name} className={(isCapital ? 'w-24 h-24' : 'w-14 h-14') + ' object-contain drop-shadow-md'} />
                {!isUnlocked && (
                  <span className="absolute inset-0 rounded-full bg-[#24160b]/55 flex items-center justify-center">
                    <Lock className="w-6 h-6 text-[#ffe478]" />
                  </span>
                )}
              </div>
              <div className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#3e2412]/95 border-2 border-[#c99652] text-xs font-black text-[#fff5dc] game-outline-sm whitespace-nowrap shadow-md">
                {isCapital ? '👑 개경 만월대 왕성' : tile.type === 'boss' ? '연맹 보스 Lv.' + tile.level : tile.name.split(' ')[0] + ' Lv.' + tile.level}
              </div>
            </button>
          );
        })}

        {/* Animated Real-Time Marching Unit Sprites */}
        {state.marches.map((m) => {
          const tile = WORLD_TILES.find((t) => t.id === m.tileId);
          if (!tile) return null;
          const total = Math.max(1, m.status === 'marching' ? m.arriveAt - m.startAt : m.returnAt - m.arriveAt);
          const elapsed = m.status === 'marching' ? nowMs - m.startAt : nowMs - m.arriveAt;
          const frac = Math.max(0, Math.min(1, elapsed / total));
          const sx = m.status === 'marching' ? 1000 : tile.x * 20;
          const sy = m.status === 'marching' ? 1000 : tile.y * 20;
          const ex = m.status === 'marching' ? tile.x * 20 : 1000;
          const ey = m.status === 'marching' ? tile.y * 20 : 1000;
          const mx = sx + (ex - sx) * frac;
          const my = sy + (ey - sy) * frac;
          return (
            <div key={m.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center" style={{ left: mx, top: my }}>
              <AssetImg assetKey="unit_cavalry" alt="행군 부대" className="w-16 h-16 object-contain drop-shadow-lg animate-bounce" />
              <span className="px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black">{m.status === 'marching' ? '출정' : '귀환'}</span>
            </div>
          );
        })}

        {/* ============================================================
            PROGRESSIVE FOG-OF-WAR & STYLIZED CARTOON CLOUDS LAYER
           ============================================================ */}
        {unlockedZone < 5 && (
          <svg className="pointer-events-none absolute inset-0 w-full h-full z-25" viewBox="0 0 2000 2000">
            <defs>
              <mask id="goryeo-fog-mask">
                <rect width="2000" height="2000" fill="white" />
                <circle cx="1000" cy="1000" r={unlockedRadiusPx} fill="black" />
              </mask>
            </defs>
            <rect width="2000" height="2000" fill="rgba(235, 226, 204, 0.72)" mask="url(#goryeo-fog-mask)" />
            {CLOUD_CLUSTERS.filter((c) => c.zone > unlockedZone).map((c, idx) => (
              <g key={idx} transform={'translate(' + (c.x * 20) + ',' + (c.y * 20) + ')'} opacity="0.92">
                <ellipse cx="0" cy="18" rx={c.r * 0.95} ry={c.r * 0.42} fill="#cbbba0" />
                <circle cx={-c.r * 0.42} cy="0" r={c.r * 0.44} fill="#fdf6e6" stroke="#c8b38c" strokeWidth="5" />
                <circle cx={c.r * 0.38} cy="4" r={c.r * 0.40} fill="#fdf6e6" stroke="#c8b38c" strokeWidth="5" />
                <circle cx="0" cy={-c.r * 0.16} r={c.r * 0.52} fill="#fffdf7" stroke="#c8b38c" strokeWidth="5" />
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* Golden Reveal Flash when Fog Clears */}
      {revealFlash && <div className="pointer-events-none absolute inset-0 z-40 bg-[#ffd95e]/35 animate-pulse" />}

      {/* ============================================================
          FIXED VIEWPORT WORLD MAP HUD
         ============================================================ */}
      {/* Top-Left: Territory Expansion Progress & Scout Fog-Clear CTA */}
      <div className="absolute top-2 left-2 z-30 flex flex-col gap-1.5 max-w-[235px]">
        <div className="px-2.5 py-1.5 rounded-xl ks-wood-bar flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-[#ffd95e] shrink-0" />
          <div className="min-w-0">
            <div className="text-[10.5px] font-black text-[#ffe478] game-outline-sm truncate">
              {currentZoneDef.name} ({unlockedZone}/5)
            </div>
            <div className="text-[9px] font-bold text-[#f5e2bf] truncate">{currentZoneDef.subtitle}</div>
          </div>
        </div>

        {nextZoneDef ? (
          <button
            onClick={handleExpandClick}
            className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <CloudFog className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
            <span className="truncate">척후 파견 · {nextZoneDef.zone}구역 안개 개척</span>
          </button>
        ) : (
          <button
            onClick={() => { sound.tap(); onOpenCastleBattle(); }}
            className="px-2.5 py-1.5 rounded-xl ks-btn-red text-[10px] font-black flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Crown className="w-3.5 h-3.5 text-[#ffe478]" />
            <span>만월대 왕성 쟁탈전 · KvK ({state.castleBattle.captureProgress}%)</span>
          </button>
        )}
      </div>

      {/* Top-Right: Reports & Castle Battle Shortcut */}
      <div className="absolute top-2 right-2 z-30 flex flex-col items-end gap-1.5">
        <button
          onClick={() => { sound.tap(); setShowReportsDrawer(true); onMarkReportsRead(); }}
          className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-md"
        >
          <ScrollText className="w-3.5 h-3.5" />
          <span>보고서</span>
          {unreadCount > 0 && <span className="px-1.5 rounded-full bg-[#e04338] text-white text-[9px]">{unreadCount}</span>}
        </button>
        <button
          onClick={() => { sound.tap(); onOpenCastleBattle(); }}
          className="px-2.5 py-1.5 rounded-xl ks-btn-red text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-md"
        >
          <Crown className="w-3.5 h-3.5 text-[#ffe478]" />
          <span>왕성전</span>
        </button>
      </div>

      {/* Bottom-Right: Quick Camera Jump (내 영지 / 왕성) + Zoom (+/-) */}
      <div className="absolute right-2 bottom-3 z-30 flex flex-col items-end gap-1.5">
        <button onClick={() => { sound.tap(); setCam((p) => clampCam(1000, 1000, 0.58)); }} className="px-2.5 py-1 rounded-xl ks-btn-celadon text-[10px] font-black flex items-center gap-1 cursor-pointer">
          <Home className="w-3 h-3" /><span>내 영지</span>
        </button>
        <button onClick={() => { sound.tap(); setCam((p) => clampCam(320, 320, 0.62)); }} className="px-2.5 py-1 rounded-xl ks-btn-gold text-[10px] font-black flex items-center gap-1 cursor-pointer">
          <Crown className="w-3 h-3" /><span>만월대</span>
        </button>
        <div className="flex gap-1">
          <button onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom + 0.14)); }} className="w-8 h-8 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer"><Plus className="w-4 h-4" /></button>
          <button onClick={() => { sound.tap(); setCam((p) => clampCam(p.x, p.y, p.zoom - 0.14)); }} className="w-8 h-8 rounded-xl ks-btn-wood flex items-center justify-center cursor-pointer"><Minus className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Active March Tracker (Bottom-Left) */}
      {state.marches.length > 0 && (
        <div className="absolute left-2 bottom-3 z-30 space-y-1 max-w-[205px]">
          {state.marches.map((m) => {
            const targetTs = m.status === 'marching' ? m.arriveAt : m.returnAt;
            const rem = Math.max(0, Math.ceil((targetTs - nowMs) / 1000));
            return (
              <div key={m.id} className="px-2.5 py-1.5 rounded-xl ks-wood-bar text-[10px] text-[#fff5dc]">
                <div className="font-black text-[#ffe478] truncate">{m.tileName}</div>
                <div className="flex justify-between text-[9px] text-[#f5e2bf]">
                  <span>{m.status === 'marching' ? '출정 중' : '귀환 중'}</span>
                  <span className="font-black text-[#7bf28a]">{formatSec(rem)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Tile Detail Parchment Modal */}
      {selectedTile && (
        <div className="absolute inset-0 z-40 bg-[#261408]/65 flex items-end justify-center p-3" onClick={() => setSelectedTile(null)}>
          <div className="w-full ks-panel rounded-2xl p-3.5 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 rounded-xl ks-card-inset flex items-center justify-center p-1">
                  <AssetImg assetKey={getTileAsset(selectedTile)} alt={selectedTile.name} className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="font-serif-kr text-sm font-black text-[#2d1b0e]">{selectedTile.name}</h3>
                  <div className="text-[11px] font-bold text-[#63452a]">
                    {selectedTile.power ? '적 전투력: ' + formatNum(selectedTile.power) : '매장 자원: ' + formatNum(selectedTile.amount || 0)}
                    {selectedTile.owner ? ' · 점령: ' + selectedTile.owner : ''}
                  </div>
                </div>
              </div>
              <button onClick={() => setSelectedTile(null)} className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex gap-2">
              {selectedTile.type === 'capital' ? (
                <button onClick={() => { setSelectedTile(null); onOpenCastleBattle(); }} className="flex-1 py-2.5 rounded-xl ks-btn-red text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                  <Crown className="w-4 h-4" /> 개경 만월대 왕성 쟁탈전 입장
                </button>
              ) : (
                <button onClick={() => { onDispatchMarch(selectedTile); setSelectedTile(null); }} className="flex-1 py-2.5 rounded-xl ks-btn-green text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                  {selectedTile.power ? <Swords className="w-4 h-4" /> : <Flag className="w-4 h-4" />}
                  <span>{selectedTile.power ? '부대 출정 (토벌)' : '채집 부대 파견'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Battle / Gather Report Popup */}
      {activeReport && (
        <div className="absolute inset-0 z-50 bg-[#261408]/70 flex items-center justify-center p-4" onClick={() => setActiveReport(null)}>
          <div className="w-full max-w-[340px] ks-panel rounded-2xl p-4 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-sm font-black text-[#8f4c06]"><Trophy className="w-4 h-4 text-[#d4880c]" />원정 보고서</span>
              <button onClick={() => setActiveReport(null)} className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="ks-card rounded-xl p-2.5 mb-3">
              <div className="text-xs font-black text-[#2d1b0e]">{activeReport.tileName}</div>
              <div className="text-[11px] font-bold text-[#63452a] mt-1">파견 병력 {activeReport.troopsSent}명 · 출전 영웅 {activeReport.heroes.map((id) => HEROES[id]?.name || id).join(', ')}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(activeReport.rewards).map(([k, v]) => (
                  <span key={k} className="px-2 py-0.5 rounded-full ks-btn-gold text-[10px] font-black">{k} +{formatNum(v || 0)}</span>
                ))}
              </div>
            </div>
            <button onClick={() => setActiveReport(null)} className="w-full py-2 rounded-xl ks-btn-green text-xs cursor-pointer">확인</button>
          </div>
        </div>
      )}

      {/* Reports History Drawer */}
      {showReportsDrawer && (
        <div className="absolute inset-0 z-50 bg-[#261408]/70 flex items-end justify-center p-3" onClick={() => setShowReportsDrawer(false)}>
          <div className="w-full max-h-[70%] ks-panel rounded-2xl p-3.5 flex flex-col animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-serif-kr text-sm font-black text-[#2d1b0e] flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#d4880c]" />원정 · 채집 보고서함</span>
              <button onClick={() => setShowReportsDrawer(false)} className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
              {(state.marchReports || []).length === 0 ? (
                <div className="ks-card-inset rounded-xl p-4 text-center text-xs font-bold text-[#63452a] flex flex-col items-center gap-1">
                  <ShieldAlert className="w-5 h-5 text-[#944d06]" /><span>아직 완료된 원정 보고서가 없습니다.</span>
                </div>
              ) : (
                state.marchReports.map((r) => (
                  <div key={r.id} className="ks-card rounded-xl p-2.5">
                    <div className="text-xs font-black text-[#2d1b0e]">{r.tileName}</div>
                    <div className="text-[10px] font-bold text-[#63452a]">병력 {r.troopsSent}명 · 보상 {Object.values(r.rewards).reduce((a, b) => a + (b || 0), 0)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};