import React, { useEffect, useRef, useState } from 'react';
import { Compass, Crown, Flag, ScrollText, ShieldAlert, Swords, Trophy, X } from 'lucide-react';
import { HEROES, WORLD_TILES, formatNum, formatSec } from '../data/gameData';
import type { GameState, MarchReport, WorldTile } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface WorldMapViewProps {
  state: GameState;
  onDispatchMarch: (tile: WorldTile) => void;
  onMarkReportsRead: () => void;
  onOpenCastleBattle: () => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state,
  onDispatchMarch,
  onMarkReportsRead,
  onOpenCastleBattle,
}) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedTile, setSelectedTile] = useState<WorldTile | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeReport, setActiveReport] = useState<MarchReport | null>(null);
  const [showReportsDrawer, setShowReportsDrawer] = useState(false);
  const lastSeenReportIdRef = useRef<string | null>(state.marchReports?.[0]?.id || null);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  // Smooth 100ms tick for real-time animated marching unit sprites
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  // Auto-pop Battle/Gather Report modal when a new march finishes
  useEffect(() => {
    const latest = state.marchReports?.[0];
    if (latest && latest.id !== lastSeenReportIdRef.current) {
      lastSeenReportIdRef.current = latest.id;
      if (!latest.read) {
        sound.victory();
        setActiveReport(latest);
      }
    }
  }, [state.marchReports]);

  const unreadCount = (state.marchReports || []).filter((r) => !r.read).length;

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

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#1e261a] touch-none"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* Top World Map Region Pill */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full goryeo-glass text-[11px] font-black text-[#7d3f04] flex items-center gap-1.5 shadow-lg whitespace-nowrap">
        <Compass className="w-3.5 h-3.5 text-[#1b6e5e]" />
        <span>고려 5도 양계 · 4X 월드맵</span>
      </div>

      {/* Top-Right Battle & Gather Reports Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          sound.tap();
          setShowReportsDrawer(true);
          onMarkReportsRead();
        }}
        className="absolute right-2 top-2 z-20 px-2.5 py-1.5 rounded-xl goryeo-glass border-[#e6b85c]/60 text-[10px] font-black text-[#7d3f04] flex items-center gap-1 shadow-lg cursor-pointer active:scale-95"
      >
        <ScrollText className="w-3.5 h-3.5 text-[#944d06]" />
        <span>보고서</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-[#ef4444] text-white text-[9px]">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Quick Castle Battle / KvK Entry Badge */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          sound.tap();
          onOpenCastleBattle();
        }}
        className="absolute left-2 top-11 z-20 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5a1f18]/95 to-[#2b1d10]/95 border border-[#f0c96e]/75 text-[10px] font-black text-[#ffe478] game-outline-sm flex items-center gap-1.5 shadow-lg cursor-pointer active:scale-95"
      >
        <Crown className="w-3.5 h-3.5 text-[#ffd966]" />
        <span>왕성 쟁탈전 · KvK ({state.castleBattle.captureProgress}%)</span>
      </button>

      {/* Active March Tracker */}
      {state.marches.length > 0 && (
        <div className="absolute left-2 top-20 z-20 space-y-1.5 max-w-[205px]">
          {state.marches.map((m) => {
            const targetTs = m.status === 'marching' ? m.arriveAt : m.returnAt;
            const rem = Math.max(0, Math.ceil((targetTs - nowMs) / 1000));
            return (
              <div
                key={m.id}
                className="goryeo-glass rounded-xl px-2.5 py-1.5 text-[10px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-black text-[#1b6e5e] truncate">
                    {m.status === 'marching' ? '⚔️ 출병 중' : '🚩 귀환 중'} · {m.tileName}
                  </div>
                  <div className="text-[#63452a] tabular-nums">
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
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(1.2)`,
        }}
      >
        {/* Stylized Goryeo 5도 양계 World Map Terrain */}
        <AssetImg
          assetKey="bg_world_map"
          alt="고려 5도 양계 전략 월드맵"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        <div className="absolute inset-0 bg-black/15 pointer-events-none" />

        {/* Subtle tactical grid + Dotted March Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <pattern id="goryeoGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#ffe6a3" strokeWidth="0.5" opacity="0.16" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#goryeoGrid)" />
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
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            );
          })}
        </svg>

        {/* World Map Tiles */}
        {WORLD_TILES.map((tile) => {
          const isHostile = tile.type === 'bandit' || tile.type === 'khitan' || tile.type === 'mongol' || tile.type === 'boss';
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
              style={{ left: `${tile.x}%`, top: `${tile.y}%`, zIndex: isCapital ? 15 : 10 }}
            >
              {isCapital ? (
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <div className="absolute inset-3 rounded-full bg-[#ffe18c]/20 blur-md animate-pulse pointer-events-none" />
                  <AssetImg
                    assetKey="building_royal_palace"
                    alt="개경 만월대 왕성"
                    className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                  />
                </div>
              ) : (
                <div
                  className={`rounded-full p-1.5 border-2 shadow-xl flex items-center justify-center ${
                    tile.type === 'boss'
                      ? 'w-14 h-14 bg-[#4a1612]/90 border-[#ff756b] animate-pulse-ring'
                      : isHostile
                      ? 'w-12 h-12 bg-[#331614]/85 border-[#e85d4c]'
                      : tile.type === 'fortress'
                      ? 'w-13 h-13 bg-[#1b2e28]/90 border-[#7fe0c5]'
                      : 'w-11 h-11 bg-[#221d15]/85 border-[#d6a954]/75'
                  }`}
                >
                  <AssetImg assetKey={getTileAsset(tile)} className="w-full h-full object-contain" />
                </div>
              )}
              <span
                className={`${
                  isCapital ? '-mt-2 px-2 py-0.5 border-[#ffe18c] text-[#fff5dc] game-outline-sm' : 'mt-0.5 px-1.5 py-0.5 border-[#d6a954]/45 text-[#fff5dc] game-outline-sm'
                } rounded bg-[#261408]/75 border text-[9px] font-black whitespace-nowrap shadow`}
              >
                {isCapital ? '👑 개경 만월대 왕성' : tile.type === 'boss' ? `연맹 보스 Lv.${tile.level}` : `${tile.name.split(' ')[0]} Lv.${tile.level}`}
              </span>
            </button>
          );
        })}

        {/* Animated Real-Time Marching Unit Sprites */}
        {state.marches.map((m) => {
          const tile = WORLD_TILES.find((t) => t.id === m.tileId);
          if (!tile) return null;
          const isGoing = m.status === 'marching';
          const segStart = isGoing ? m.startAt : m.arriveAt;
          const segEnd = isGoing ? m.arriveAt : m.returnAt;
          const prog = Math.max(0, Math.min(1, (nowMs - segStart) / Math.max(1, segEnd - segStart)));
          const sx = isGoing ? 50 : tile.x;
          const sy = isGoing ? 48 : tile.y;
          const ex = isGoing ? tile.x : 50;
          const ey = isGoing ? tile.y : 48;
          const curX = sx + (ex - sx) * prog;
          const curY = sy + (ey - sy) * prog;
          const facingLeft = ex < sx;
          const isGather =
            m.tileType === 'rice' ||
            m.tileType === 'wood' ||
            m.tileType === 'stone' ||
            m.tileType === 'iron';
          const unitKey = isGather ? 'unit_infantry' : 'unit_cavalry';

          return (
            <div
              key={`sprite_${m.id}`}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 flex flex-col items-center"
              style={{ left: `${curX}%`, top: `${curY}%` }}
            >
              <div
                className="w-11 h-11 animate-villager-bob drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]"
                style={{ transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)' }}
              >
                <AssetImg assetKey={unitKey} className="w-full h-full object-contain" />
              </div>
              <span
                className={`-mt-1 px-1.5 py-0.5 rounded-full text-[8px] font-black border shadow whitespace-nowrap ${
                  isGoing
                    ? 'bg-[#3b260c]/95 border-[#ffcf54] text-[#7d3f04]'
                    : 'bg-[#12332a]/95 border-[#7fe0c5] text-[#c7fff0]'
                }`}
              >
                {isGoing ? '⚔️ 행군' : '🚩 귀환'} {m.troopsSent}
              </span>
            </div>
          );
        })}
      </div>

      {/* Tile Inspection Drawer */}
      {selectedTile && (
        <div className="absolute bottom-3 inset-x-3 z-30 ks-panel rounded-2xl p-3.5 animate-fade-up">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-xl bg-[#e7d4ad] border border-[#e6b85c]/50 p-1 flex items-center justify-center shrink-0">
                <AssetImg assetKey={getTileAsset(selectedTile)} className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-serif-kr text-sm font-black text-[#7d3f04]">{selectedTile.name}</h3>
                <p className="text-[11px] text-[#63452a]">
                  {selectedTile.type === 'capital'
                    ? `만월대 왕성 · 점령도 ${state.castleBattle.captureProgress}% · 현재: ${state.castleBattle.throneAlliance}`
                    : selectedTile.amount
                    ? `예상 채집량: ${formatNum(selectedTile.amount)}`
                    : `적 부대 전투력: ${formatNum(selectedTile.power || 3000)}`}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedTile(null)}
              className="w-7 h-7 rounded-lg bg-[#e7d4ad] flex items-center justify-center text-[#d9ccb2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedTile.type === 'capital' ? (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  sound.tap();
                  setSelectedTile(null);
                  onOpenCastleBattle();
                }}
                className="flex-1 py-2.5 rounded-xl ks-btn-red text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4 text-[#ffd966]" />
                <span>왕성 쟁탈전 · 양계 대전쟁 (KvK) 입장</span>
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  onDispatchMarch(selectedTile);
                  setSelectedTile(null);
                }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedTile.amount ? 'ks-btn-celadon' : 'ks-btn-red'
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

      {/* Auto-Pop Battle & Gather Report Modal */}
      {activeReport && (
        <div
          className="absolute inset-0 z-40 bg-[#261408]/70 flex items-center justify-center p-4"
          onClick={() => {
            setActiveReport(null);
            onMarkReportsRead();
          }}
        >
          <div
            className="w-full max-w-[330px] ks-panel rounded-2xl p-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#944d06]" />
                <h3 className="font-serif-kr text-sm font-black text-[#7d3f04]">
                  {activeReport.kind === 'gather'
                    ? '자원 채집 보고서'
                    : activeReport.kind === 'boss'
                    ? '연맹 보스 토벌 보고서'
                    : '야전 토벌 승리 보고서'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setActiveReport(null);
                  onMarkReportsRead();
                }}
                className="w-7 h-7 rounded-lg bg-[#e7d4ad] flex items-center justify-center text-[#d9ccb2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#e7d4ad] border border-[#c8a873] p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#63452a]">목표 지점</span>
                <span className="font-black text-[#2d1b0e]">{activeReport.tileName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#63452a]">파견 병력</span>
                <span className="font-bold text-[#1b6e5e]">{activeReport.troopsSent}명 (귀환 중)</span>
              </div>
              {activeReport.enemiesDefeated && (
                <div className="flex justify-between">
                  <span className="text-[#63452a]">격퇴 적군</span>
                  <span className="font-black text-[#ff978c]">{activeReport.enemiesDefeated}명</span>
                </div>
              )}

              {activeReport.heroes.length > 0 && (
                <div className="pt-1 border-t border-[#c8a873]">
                  <div className="text-[10px] text-[#63452a] mb-1">출정 지휘 영웅</div>
                  <div className="flex gap-1.5">
                    {activeReport.heroes.map((hid) => {
                      const h = HEROES[hid];
                      if (!h) return null;
                      return (
                        <div key={hid} className="flex items-center gap-1 bg-[#e7d4ad] rounded-lg px-1.5 py-0.5 border border-[#c8a873]">
                          <AssetImg assetKey={h.assetKey} className="w-5 h-5 rounded object-cover" />
                          <span className="text-[10px] font-bold text-[#7d3f04]">{h.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-1.5 border-t border-[#c8a873]">
                <div className="text-[10px] text-[#63452a] mb-1.5">획득 전리품</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(activeReport.rewards).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg ks-card border border-[#e6b85c]/45 text-[11px] font-black text-[#7d3f04]"
                    >
                      <AssetImg assetKey={`icon_${k}`} className="w-4 h-4" />
                      <span>+{formatNum(v || 0)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setActiveReport(null);
                onMarkReportsRead();
              }}
              className="w-full mt-3 py-2.5 rounded-xl ks-btn-gold text-xs cursor-pointer"
            >
              보고서 확인
            </button>
          </div>
        </div>
      )}

      {/* Reports History Drawer */}
      {showReportsDrawer && (
        <div
          className="absolute inset-0 z-40 bg-[#261408]/70 flex items-end justify-center"
          onClick={() => setShowReportsDrawer(false)}
        >
          <div
            className="w-full max-h-[70%] ks-panel rounded-t-3xl p-4 flex flex-col animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif-kr text-sm font-black text-[#7d3f04] flex items-center gap-1.5">
                <ScrollText className="w-4 h-4 text-[#944d06]" />
                최근 전투·채집 보고서
              </h3>
              <button
                onClick={() => setShowReportsDrawer(false)}
                className="w-7 h-7 rounded-lg bg-[#e7d4ad] flex items-center justify-center text-[#d9ccb2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto no-scrollbar space-y-2">
              {(!state.marchReports || state.marchReports.length === 0) ? (
                <div className="text-center text-xs text-[#63452a] py-8">
                  아직 완료된 행군 보고서가 없습니다. 월드맵 거점에 부대를 파견해 보세요!
                </div>
              ) : (
                state.marchReports.map((rep) => (
                  <button
                    key={rep.id}
                    onClick={() => {
                      setShowReportsDrawer(false);
                      setActiveReport(rep);
                    }}
                    className="w-full text-left rounded-xl bg-[#e7d4ad] border border-[#d6a954]/35 p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#7d3f04] truncate">
                        {rep.kind === 'gather' ? '🌾 채집 완료' : '⚔️ 토벌 대승'} · {rep.tileName}
                      </div>
                      <div className="text-[10px] text-[#63452a]">
                        파견 {rep.troopsSent}명 ·{' '}
                        {Object.entries(rep.rewards)
                          .map(([k, v]) => `${k === 'rice' ? '미곡' : k === 'wood' ? '목재' : k === 'stone' ? '석재' : k === 'iron' ? '철광' : '은병'} +${v}`)
                          .join(', ')}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#1b6e5e] shrink-0">상세</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
