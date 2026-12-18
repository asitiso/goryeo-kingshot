import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Crown,
  FastForward,
  Flag,
  Gift,
  Lock,
  Navigation,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  SWORDLAND_BUILDINGS,
  SWORDLAND_BUILDING_MAP,
  SWORDLAND_MILESTONES,
  createInitialSwordlandState,
  formatNum,
} from '../data/gameData';
import type { GameState, SwordlandBuildingId } from '../types';
import { sound } from '../engine/sound';

interface SwordlandModalProps {
  state: GameState;
  onClose: () => void;
  onAttackBuilding: (buildingId: SwordlandBuildingId, mode: 'capture' | 'garrison') => void;
  onUseTeleport: () => void;
  onUseSpeedup: () => void;
  onUnlockPhase2: () => void;
  onClaimMilestone: (pts: number) => void;
}

const ROADS: [SwordlandBuildingId, SwordlandBuildingId][] = [
  ['north_sanctum', 'north_shrine'],
  ['north_sanctum', 'east_shrine'],
  ['north_sanctum', 'hall_of_reform'],
  ['north_shrine', 'bell_tower'],
  ['east_shrine', 'royal_stables'],
  ['bell_tower', 'west_shrine'],
  ['royal_stables', 'south_shrine'],
  ['west_shrine', 'south_sanctum'],
  ['south_shrine', 'south_sanctum'],
  ['hall_of_reform', 'sword_shrine'],
  ['sword_shrine', 'mercenary_camp'],
  ['mercenary_camp', 'south_sanctum'],
  ['bell_tower', 'sword_shrine'],
  ['royal_stables', 'sword_shrine'],
];

export const SwordlandModal: React.FC<SwordlandModalProps> = ({
  state,
  onClose,
  onAttackBuilding,
  onUseTeleport,
  onUseSpeedup,
  onUnlockPhase2,
  onClaimMilestone,
}) => {
  const sw = state.swordland || createInitialSwordlandState();
  const [selectedId, setSelectedId] = useState<SwordlandBuildingId>('bell_tower');

  const selectedDef = SWORDLAND_BUILDING_MAP[selectedId] || SWORDLAND_BUILDINGS[0];
  const selectedState = sw.buildings[selectedDef.id];
  const isLocked = selectedDef.phase === 2 && sw.phase < 2;

  const allyCount = useMemo(
    () => Object.values(sw.buildings).filter((b) => b.owner === 'ally').length,
    [sw.buildings]
  );
  const enemyCount = useMemo(
    () => Object.values(sw.buildings).filter((b) => b.owner === 'enemy').length,
    [sw.buildings]
  );

  const hasBell = sw.buildings.bell_tower?.owner === 'ally';
  const hasStables = sw.buildings.royal_stables?.owner === 'ally';
  const hasReform = sw.buildings.hall_of_reform?.owner === 'ally';

  const totalAlliancePool = Math.max(1, sw.allianceRelics + sw.rivalRelics);
  const allySharePct = Math.max(12, Math.min(88, Math.round((sw.allianceRelics / totalAlliancePool) * 100)));

  const ownerBadge = (owner: 'ally' | 'enemy' | 'neutral') => {
    if (owner === 'ally') return { text: '고려 연맹 점령', cls: 'bg-[#1d7366] text-[#fff6df] border-[#7bf28a]' };
    if (owner === 'enemy') return { text: '거란 요동군 점령', cls: 'bg-[#b52a20] text-[#fff6df] border-[#ff9a8b]' };
    return { text: '중립 거점', cls: 'bg-[#6b533b] text-[#fff6df] border-[#d6b37d]' };
  };

  const badge = ownerBadge(selectedState.owner);

  return (
    <div
      className="fixed inset-0 z-[96] bg-black/74 backdrop-blur-[2px] flex items-center justify-center p-2 animate-fade-up"
      onClick={onClose}
      data-testid="swordland-modal"
    >
      <div
        className="w-full max-w-[412px] max-h-[92dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2a1608] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Swords className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                검역 대결전 · 연맹 거점 점령전
              </h2>
              <div className="text-[9.5px] font-bold text-[#ffd95e] flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span>
                  {sw.phase === 2 ? '2단계 중반 핵심 거점 개방' : '1단계 개막 거점전'} · 경과 {sw.elapsedMin}분
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="swordland-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-2.5">
          {/* Live Relic Scoreboard */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9.5px] font-black text-[#1d7366] truncate">
                  {state.alliance.name.startsWith('[') ? state.alliance.name : '[' + state.alliance.tag + '] ' + state.alliance.name} ({allyCount}거점)
                </div>
                <div
                  data-testid="swordland-alliance-relics"
                  className="text-[14px] font-black text-[#2d1b0e] tabular-nums"
                >
                  {formatNum(sw.allianceRelics)} 유물
                </div>
              </div>
              <div className="px-2 py-1 rounded-xl bg-[#4a2b13] border border-[#f5b427] text-center shrink-0">
                <div className="text-[8.5px] font-black text-[#ffd95e]">개인 유물 점수</div>
                <div
                  data-testid="swordland-personal-relics"
                  className="text-[12px] font-black text-[#fff6df] tabular-nums"
                >
                  {formatNum(sw.personalRelics)}
                </div>
              </div>
              <div className="text-right min-w-0">
                <div className="text-[9.5px] font-black text-[#b52a20] truncate">
                  거란 요동군 ({enemyCount}거점)
                </div>
                <div className="text-[14px] font-black text-[#5c231a] tabular-nums">
                  {formatNum(sw.rivalRelics)} 유물
                </div>
              </div>
            </div>

            {/* Dual Tug-of-War Progress Bar */}
            <div className="h-2.5 rounded-full bg-[#b52a20] border border-[#5a381e] overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-[#1d7366] to-[#39b575] transition-all duration-300"
                style={{ width: allySharePct + '%' }}
              />
            </div>

            <div className="flex items-center justify-between text-[9px] font-bold text-[#6a4420]">
              <span>격파 점수: 공격 10K당 +80 · 방어 +40</span>
              <div className="flex items-center gap-1">
                {hasBell && (
                  <span className="px-1.5 py-0.5 rounded bg-[#1d7366]/15 text-[#14554b] border border-[#1d7366]/40 font-black">
                    종루 -50%
                  </span>
                )}
                {hasStables && (
                  <span className="px-1.5 py-0.5 rounded bg-[#b86d0b]/15 text-[#7a4504] border border-[#b86d0b]/40 font-black">
                    마구간 -50%
                  </span>
                )}
                {hasReform && (
                  <span className="px-1.5 py-0.5 rounded bg-[#b52a20]/15 text-[#8a1e16] border border-[#b52a20]/40 font-black">
                    개혁 ±15%
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive SVG Swordland Tactical Battlefield Map */}
          <div className="ks-card rounded-2xl p-2 space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-black text-[#2d1b0e] flex items-center gap-1">
                <Flag className="w-3.5 h-3.5 text-[#8a4706]" />
                <span>검역 전장 거점 지도 (거점을 탭하여 출정)</span>
              </span>
              {sw.phase < 2 ? (
                <button
                  type="button"
                  data-testid="swordland-unlock-phase2"
                  onClick={() => {
                    sound.tap();
                    onUnlockPhase2();
                  }}
                  className="px-2 py-0.5 rounded-lg ks-btn-gold text-[9px] font-black cursor-pointer"
                >
                  중반 개방 (15분)
                </button>
              ) : (
                <span className="px-2 py-0.5 rounded-lg bg-[#1d7366] text-[#fff6df] text-[9px] font-black">
                  검의 신전 개방됨
                </span>
              )}
            </div>

            <div className="relative w-full h-[244px] rounded-xl overflow-hidden border-2 border-[#7b522c] bg-[#e9d7b1]">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {/* Warm parchment valley contours */}
                <defs>
                  <radialGradient id="swBg" cx="50%" cy="50%" r="65%">
                    <stop offset="0%" stopColor="#f5e7c4" />
                    <stop offset="65%" stopColor="#e5ce9c" />
                    <stop offset="100%" stopColor="#cfa96e" />
                  </radialGradient>
                </defs>
                <rect x="0" y="0" width="100" height="100" fill="url(#swBg)" />
                {/* Subtle river & contour rings */}
                <ellipse cx="50" cy="50" rx="44" ry="42" fill="none" stroke="#c39a5d" strokeWidth="0.6" strokeDasharray="2 2" />
                <ellipse cx="50" cy="50" rx="22" ry="22" fill="#edd9ab" fillOpacity="0.55" stroke="#b98944" strokeWidth="0.7" />
                {/* Tactical roads */}
                {ROADS.map(([a, b]) => {
                  const da = SWORDLAND_BUILDING_MAP[a];
                  const db = SWORDLAND_BUILDING_MAP[b];
                  return (
                    <line
                      key={a + '-' + b}
                      x1={da.x}
                      y1={da.y}
                      x2={db.x}
                      y2={db.y}
                      stroke="#8f6336"
                      strokeOpacity="0.55"
                      strokeWidth="1.1"
                      strokeDasharray={da.phase === 2 || db.phase === 2 ? '1.8 1.4' : undefined}
                    />
                  );
                })}
              </svg>

              {/* Interactive Building Nodes */}
              {SWORDLAND_BUILDINGS.map((def) => {
                const st = sw.buildings[def.id];
                const locked = def.phase === 2 && sw.phase < 2;
                const active = selectedId === def.id;
                const isCore = def.id === 'sword_shrine';
                const nodeBg = locked
                  ? 'bg-[#6c5a47] border-[#b49c7e]'
                  : st.owner === 'ally'
                  ? 'bg-[#1d7366] border-[#7bf28a]'
                  : st.owner === 'enemy'
                  ? 'bg-[#b52a20] border-[#ff9b8a]'
                  : isCore
                  ? 'bg-[#a86208] border-[#ffe478]'
                  : 'bg-[#5c3c20] border-[#e6c48a]';

                return (
                  <button
                    key={def.id}
                    type="button"
                    data-testid={'swordland-node-' + def.id}
                    onClick={() => {
                      sound.tap();
                      setSelectedId(def.id);
                    }}
                    style={{ left: def.x + '%', top: def.y + '%' }}
                    className={[
                      'absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform',
                      active ? 'scale-110 z-20' : 'z-10 hover:scale-105',
                    ].join(' ')}
                  >
                    <div
                      className={[
                        'rounded-full border-2 flex items-center justify-center shadow-md',
                        isCore ? 'w-8 h-8' : 'w-6.5 h-6.5',
                        nodeBg,
                        active ? 'ring-2 ring-[#ffe478] ring-offset-1 ring-offset-[#4a2b13]' : '',
                      ].join(' ')}
                    >
                      {locked ? (
                        <Lock className="w-3 h-3 text-[#f3e3c3]" />
                      ) : def.id === 'sword_shrine' ? (
                        <Crown className="w-4 h-4 text-[#ffe478]" />
                      ) : def.id === 'bell_tower' ? (
                        <Bell className="w-3.5 h-3.5 text-[#ffe478]" />
                      ) : def.id === 'royal_stables' ? (
                        <Navigation className="w-3.5 h-3.5 text-[#ffe478]" />
                      ) : def.id === 'hall_of_reform' ? (
                        <Sparkles className="w-3.5 h-3.5 text-[#ffe478]" />
                      ) : def.id === 'mercenary_camp' ? (
                        <Users className="w-3.5 h-3.5 text-[#ffe478]" />
                      ) : def.tier === 'sanctum' ? (
                        <Shield className="w-3.5 h-3.5 text-[#ffe478]" />
                      ) : (
                        <Swords className="w-3 h-3 text-[#fff4d4]" />
                      )}
                    </div>
                    <span
                      className={[
                        'mt-0.5 px-1.5 py-[1px] rounded text-[8px] font-black whitespace-nowrap shadow-sm border',
                        active
                          ? 'bg-[#3b200d] text-[#ffe478] border-[#ffd95e]'
                          : 'bg-[#fff6df]/95 text-[#2d1b0e] border-[#b48a52]',
                      ].join(' ')}
                    >
                      {def.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Free Tactical Buttons: Teleport & March Speedup */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                data-testid="swordland-teleport-btn"
                onClick={onUseTeleport}
                disabled={sw.freeTeleports <= 0}
                className="py-1.5 px-2 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>고급 순간이동 ({sw.freeTeleports})</span>
              </button>
              <button
                type="button"
                data-testid="swordland-speedup-btn"
                onClick={onUseSpeedup}
                disabled={sw.freeSpeedups <= 0}
                className="py-1.5 px-2 rounded-xl ks-btn-green text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>
                  {sw.speedupBoostActive ? '가속 적용 중 (+15%)' : '행군 가속 (' + sw.freeSpeedups + ')'}
                </span>
              </button>
            </div>
          </div>

          {/* Selected Objective Tactical Card */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2 border-2 border-[#c89649]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-[13px] font-black text-[#2d1b0e]">{selectedDef.name}</h3>
                  <span className={'px-1.5 py-0.5 rounded-md text-[8.5px] font-black border ' + badge.cls}>
                    {isLocked ? '중반 잠금 (15분 개방)' : badge.text}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-[#6a4420] mt-0.5">{selectedDef.buffLabel}</p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[8.5px] font-bold text-[#7c562c]">수비 전력</div>
                <div className="text-[11px] font-black text-[#8a4706] tabular-nums">
                  {formatNum(selectedState.garrisonPower)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="ks-card-inset rounded-lg py-1 px-1">
                <div className="text-[8px] font-bold text-[#7c562c]">최초 연맹 유물</div>
                <div className="text-[10.5px] font-black text-[#1d7366] tabular-nums">
                  +{formatNum(selectedDef.firstAllianceRelics)}
                </div>
              </div>
              <div className="ks-card-inset rounded-lg py-1 px-1">
                <div className="text-[8px] font-bold text-[#7c562c]">최초 개인 유물</div>
                <div className="text-[10.5px] font-black text-[#8a4706] tabular-nums">
                  +{formatNum(selectedDef.firstPersonalRelics)}
                </div>
              </div>
              <div className="ks-card-inset rounded-lg py-1 px-1">
                <div className="text-[8px] font-bold text-[#7c562c]">지속 유물/분</div>
                <div className="text-[10.5px] font-black text-[#2d1b0e] tabular-nums">
                  +{selectedDef.relicsPerMin}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="swordland-capture-btn"
                disabled={isLocked}
                onClick={() => onAttackBuilding(selectedDef.id, 'capture')}
                className="py-2 rounded-xl ks-btn-red text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Swords className="w-3.5 h-3.5 text-[#ffe478]" />
                <span>거점 점령 출정</span>
              </button>
              <button
                type="button"
                data-testid="swordland-garrison-btn"
                disabled={isLocked}
                onClick={() => onAttackBuilding(selectedDef.id, 'garrison')}
                className="py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Shield className="w-3.5 h-3.5 text-[#ffe478]" />
                <span>수비 주둔</span>
              </button>
            </div>
          </div>

          {/* 5 Milestone Relic Chests */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-[#2d1b0e] flex items-center gap-1">
                <Gift className="w-3.5 h-3.5 text-[#b52a20]" />
                <span>개인 유물 보상 상자 (5단계)</span>
              </span>
              <span className="text-[9.5px] font-black text-[#8a4706] tabular-nums">
                {formatNum(sw.personalRelics)} / 22,000
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {SWORDLAND_MILESTONES.map((m) => {
                const claimed = sw.claimedMilestones.includes(m.pts);
                const ready = sw.personalRelics >= m.pts && !claimed;
                return (
                  <button
                    key={m.pts}
                    type="button"
                    data-testid={'swordland-chest-' + m.pts}
                    onClick={() => ready && onClaimMilestone(m.pts)}
                    disabled={!ready}
                    className={[
                      'rounded-xl py-1.5 px-1 flex flex-col items-center gap-0.5 border transition-all',
                      claimed
                        ? 'bg-[#e6d6b5] border-[#b79a6c] text-[#7c5c34] opacity-75'
                        : ready
                        ? 'ks-btn-gold cursor-pointer animate-pulse'
                        : 'ks-card-inset border-[#c6a572] text-[#6b4d2a]',
                    ].join(' ')}
                  >
                    {claimed ? (
                      <Check className="w-3.5 h-3.5 text-[#1d7366]" />
                    ) : (
                      <Gift className="w-3.5 h-3.5 text-[#b52a20]" />
                    )}
                    <span className="text-[9px] font-black tabular-nums leading-tight">{m.label}</span>
                    <span className="text-[7.5px] font-bold opacity-90">
                      {claimed ? '수령됨' : ready ? '받기' : '잠금'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Swordland Battle Log */}
          {sw.logs.length > 0 && (
            <div className="ks-card rounded-2xl p-2.5 space-y-1">
              <div className="text-[10.5px] font-black text-[#2d1b0e] flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#b86d0b]" />
                <span>최근 검역 교전 기록 (서신함 상세 보고서 발송)</span>
              </div>
              {sw.logs.slice(0, 3).map((lg) => (
                <div
                  key={lg.id}
                  className="ks-card-inset rounded-lg px-2 py-1 flex items-center justify-between text-[9.5px] font-bold text-[#4a2b13]"
                >
                  <span className="truncate">
                    {lg.buildingName} {lg.action === 'garrison' ? '주둔' : '점령'} ·{' '}
                    <span className={lg.victory ? 'text-[#1d7366] font-black' : 'text-[#b52a20] font-black'}>
                      {lg.victory ? '승전' : '교전'}
                    </span>{' '}
                    (적 {lg.enemyKilled}명)
                  </span>
                  <span className="text-[#8a4706] font-black tabular-nums shrink-0">
                    +{formatNum(lg.relicsEarned)} 유물
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
