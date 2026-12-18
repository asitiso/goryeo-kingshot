import React, { useEffect, useRef, useState } from 'react';
import { Backpack, Building2, Mail, Music, RotateCcw, Shield, Smile, TrendingUp, Volume2, VolumeX, X } from 'lucide-react';
import { BUILDING_LIST, formatNum, computeTotalPower, getActivePetSkill, getActiveRoyalOffice, getTruegoldBonuses } from '../data/gameData';
import type { BuildingId, GameState, ResourceType } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TopHudProps {
  state: GameState;
  bgmEnabled: boolean;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onOpenEdicts: () => void;
  onOpenProfile: () => void;
  onOpenVip: () => void;
  onOpenMail: () => void;
  onOpenPets?: () => void;
  onOpenTruegold?: () => void;
  onOpenBag?: () => void;
  onFocusBuilding?: (id: BuildingId) => void;
  onReset: () => void;
}

const RESOURCE_META: Record<
  ResourceType,
  { label: string; assetKey: string; buildingId: BuildingId; buildingName: string; desc: string; baseProtected: number }
> = {
  rice: {
    label: '미곡',
    assetKey: 'icon_rice',
    buildingId: 'farm',
    buildingName: '농장',
    desc: '병사 훈련과 백성 식량에 쓰이는 핵심 군량',
    baseProtected: 18000,
  },
  wood: {
    label: '목재',
    assetKey: 'icon_wood',
    buildingId: 'sawmill',
    buildingName: '벌목장',
    desc: '관아·성벽 증축과 공성 병기 제작에 사용',
    baseProtected: 18000,
  },
  stone: {
    label: '석재',
    assetKey: 'icon_stone',
    buildingId: 'quarry',
    buildingName: '채석장',
    desc: '고려 성곽과 방어 시설 강화에 필수 자원',
    baseProtected: 14000,
  },
  iron: {
    label: '철광',
    assetKey: 'icon_iron',
    buildingId: 'mine',
    buildingName: '철광산',
    desc: '정예 병종 무장과 영웅 장비 단조에 사용',
    baseProtected: 12000,
  },
  eunbyeong: {
    label: '은병',
    assetKey: 'icon_eunbyeong',
    buildingId: 'gwana',
    buildingName: '관아',
    desc: '고려 왕실 화폐 · 상점·가속·영입에 사용',
    baseProtected: 999999,
  },
};

export const TopHud: React.FC<TopHudProps> = ({
  state,
  bgmEnabled,
  onToggleSound,
  onToggleBgm,
  onOpenEdicts,
  onOpenProfile,
  onOpenVip,
  onOpenMail,
  onOpenPets,
  onOpenTruegold,
  onOpenBag,
  onFocusBuilding,
  onReset,
}) => {
  const [now, setNow] = useState(Date.now());
  const [poppedRes, setPoppedRes] = useState<Record<string, number>>({});
  const [activeResKey, setActiveResKey] = useState<ResourceType | null>(null);
  const prevResRef = useRef({
    rice: state.resources.rice,
    wood: state.resources.wood,
    stone: state.resources.stone,
    iron: state.resources.iron,
    eunbyeong: state.resources.eunbyeong,
  });

  useEffect(() => {
    const prev = prevResRef.current;
    const keys = ['rice', 'wood', 'stone', 'iron', 'eunbyeong'] as const;
    const bumped: string[] = [];
    for (const k of keys) {
      if (state.resources[k] > prev[k]) bumped.push(k);
      prev[k] = state.resources[k];
    }
    if (bumped.length > 0) {
      const ts = Date.now();
      setPoppedRes((cur) => {
        const next = { ...cur };
        for (const k of bumped) next[k] = ts;
        return next;
      });
    }
  }, [state.resources.rice, state.resources.wood, state.resources.stone, state.resources.iron, state.resources.eunbyeong]);

  useEffect(() => {
    const onPop = (ev: Event) => {
      const detail = (ev as CustomEvent<{ resources?: string[] }>).detail;
      const list = detail?.resources || ['rice', 'wood', 'stone', 'iron'];
      const ts = Date.now();
      setPoppedRes((cur) => {
        const next = { ...cur };
        for (const k of list) next[k] = ts;
        return next;
      });
    };
    window.addEventListener('goryeo:resource-pop', onPop);
    return () => window.removeEventListener('goryeo:resource-pop', onPop);
  }, []);

  useEffect(() => {
    if (!state.pets?.activeSkill) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [state.pets?.activeSkill]);
  const activePet = getActivePetSkill(state, now);
  const petCountdown = activePet
    ? String(Math.floor(activePet.remainingSec / 3600)).padStart(2, '0') +
      ':' +
      String(Math.floor((activePet.remainingSec % 3600) / 60)).padStart(2, '0') +
      ':' +
      String(activePet.remainingSec % 60).padStart(2, '0')
    : '';
  const gwanaLv = state.buildings.gwana.level;
  const truegoldTier = getTruegoldBonuses(state).gwanaTier;
  const activeOffice = getActiveRoyalOffice(state);
  const unreadMailCount = (state.mails || []).filter((m) => !m.read || (!m.claimed && m.rewards)).length;
  const moraleColor =
    state.morale >= 75 ? 'text-[#7bf28a]' : state.morale >= 45 ? 'text-[#ffd95e]' : 'text-[#ff786e]';

  // Compute real hourly production & warehouse protection for resource popover
  const getResourceStats = (key: ResourceType) => {
    const meta = RESOURCE_META[key];
    const current = state.resources[key] || 0;
    const protectedCap =
      key === 'eunbyeong'
        ? current
        : Math.round(meta.baseProtected * (1 + (gwanaLv - 1) * 0.45));
    if (key === 'eunbyeong') {
      return { current, hourlyProd: 0, protectedCap, buildingLv: gwanaLv, isEun: true };
    }
    const bDef = BUILDING_LIST.find((b) => b.id === meta.buildingId);
    const bs = state.buildings[meta.buildingId];
    const bLv = bs?.level || 0;
    const basePerSec = bDef?.baseProdPerSec || 3.2;
    const workerMul = 1 + (bs?.workers || 0) * 0.25;
    const moraleMul = 0.75 + (state.morale / 100) * 0.4;
    const perSec = bLv > 0 ? basePerSec * (1 + (bLv - 1) * 0.38) * workerMul * moraleMul : 0;
    return {
      current,
      hourlyProd: Math.round(perSec * 3600),
      protectedCap,
      buildingLv: bLv,
      isEun: false,
    };
  };

  const activeMeta = activeResKey ? RESOURCE_META[activeResKey] : null;
  const activeStats = activeResKey ? getResourceStats(activeResKey) : null;

  return (
    <header
      className="relative z-50 w-full ks-wood-bar rounded-none border-x-0 border-t-0 px-1.5 pb-1"
      style={{ paddingTop: 'calc(var(--sat) + 3px)' }}
    >
      {/* Row 1: Lord Avatar + Combat Power + Morale + Controls */}
      <div className="flex items-center justify-between gap-1 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            onClick={() => {
              sound.tap();
              onOpenProfile();
            }}
            data-testid="governor-profile-btn"
            className="relative w-9 h-9 rounded-xl overflow-hidden border-2 border-[#ffd95e] shadow-[0_2px_0_#3a1c06] shrink-0 active:scale-95 bg-[#4a2b13] cursor-pointer"
            title="성주 프로필 & 성주 장비"
          >
            <AssetImg assetKey="hero_gang_gamchan" alt="성주" className="w-full h-full object-cover" />
            <span className="absolute -bottom-0.5 right-0 px-1 py-0 bg-[#3a1d08] text-[9px] font-black text-[#ffe078] rounded-tl-md border-t border-l border-[#ffd95e]">
              Lv.{gwanaLv}
            </span>
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  sound.tap();
                  onOpenProfile();
                }}
                className="text-[11px] font-black text-[#fff5dc] game-outline-sm truncate active:scale-95 cursor-pointer"
                title="성주 프로필 열기"
              >
                {state.lordName}
              </button>
              <button
                onClick={() => {
                  sound.tap();
                  onOpenVip();
                }}
                data-testid="vip-badge-btn"
                className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[9px] font-black text-[#2e1603] leading-none shadow-sm active:scale-95 cursor-pointer"
                title="VIP 특권 & 일일 보물상자"
              >
                VIP {state.vipLevel}
              </button>
              {truegoldTier > 0 && (
                <button
                  type="button"
                  data-testid="tophud-truegold-badge"
                  onClick={() => {
                    sound.tap();
                    onOpenTruegold?.();
                  }}
                  className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#fff2a6] via-[#f5b82e] to-[#b8660a] border border-[#5c2e04] text-[9px] font-black text-[#2e1603] leading-none shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
                  title="개경 관아 진금 승급"
                >
                  진금 {truegoldTier}단
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-md ks-res-pill w-fit">
              <AssetImg assetKey="icon_power" alt="전투력" className="w-3.5 h-3.5 object-contain shrink-0 drop-shadow" />
              <span className="text-[11px] font-black text-[#ffe68a] game-outline-sm leading-none">
                {formatNum(computeTotalPower(state))}
              </span>
              {activeOffice && (
                <span
                  data-testid="tophud-royal-office-pill"
                  className="ml-1 px-1.5 py-0.5 rounded bg-[#248732] border border-[#ffd95e] text-[8.5px] font-black text-[#fff6df] leading-none whitespace-nowrap"
                >
                  {activeOffice.name} +{activeOffice.buffPct}%
                </span>
              )}
              {activePet && (
                <button
                  type="button"
                  data-testid="tophud-pet-buff-pill"
                  onClick={() => {
                    sound.tap();
                    onOpenPets?.();
                  }}
                  className="ml-1 px-1.5 py-0.5 rounded bg-[#92400e] border border-[#ffd95e] text-[8.5px] font-black text-[#fff6df] leading-none whitespace-nowrap cursor-pointer tabular-nums"
                  title={activePet.def.name + ' · ' + activePet.def.skillDesc}
                >
                  {activePet.def.skillName} {petCountdown}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              sound.tap();
              onOpenEdicts();
            }}
            data-testid="tophud-morale-btn"
            className="flex items-center gap-1 px-1.5 py-1 rounded-lg ks-res-pill active:scale-95 cursor-pointer"
            title="백성 생존 & 민심 현황"
          >
            <Smile className={`w-3.5 h-3.5 ${moraleColor}`} />
            <span className={`text-[10px] font-black leading-none ${moraleColor}`}>{state.morale}%</span>
          </button>

          <button
            onClick={() => {
              sound.tap();
              onOpenMail();
            }}
            data-testid="tophud-mail-btn"
            className="relative w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
            title="서신함 (전투 보고서 & 시스템 보상)"
          >
            <Mail className="w-3.5 h-3.5 text-[#ffe478]" />
            {unreadMailCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-1 rounded-full bg-[#e6392e] border border-[#fff2d6] text-[8px] font-black text-white flex items-center justify-center">
                {unreadMailCount > 9 ? '9+' : unreadMailCount}
              </span>
            )}
          </button>

          <button
            onClick={onToggleBgm}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
            title="고려 풍류 배경음악 켜기/끄기"
          >
            <Music className={`w-3.5 h-3.5 ${bgmEnabled ? 'text-[#ffd95e]' : 'text-[#9e8970]'}`} />
          </button>

          <button
            onClick={onToggleSound}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
            title="효과음 켜기/끄기"
          >
            {state.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#ffd95e]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#c7b399]" />
            )}
          </button>

          <button
            onClick={() => {
              if (window.confirm('저장된 영지 데이터를 초기화하시겠습니까?')) {
                onReset();
              }
            }}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
            title="게임 초기화"
          >
            <RotateCcw className="w-3 h-3 text-[#e8d2b0]" />
          </button>
        </div>
      </div>

      {/* Row 2: 5 Tappable Kingshot Resource Pills (min-h 36px thumb-friendly) */}
      <div className="grid grid-cols-5 gap-1">
        {(['rice', 'wood', 'stone', 'iron', 'eunbyeong'] as const).map((key) => (
          <ResourcePill
            key={key}
            resKey={key}
            assetKey={RESOURCE_META[key].assetKey}
            value={state.resources[key]}
            label={RESOURCE_META[key].label}
            highlight={key === 'eunbyeong'}
            active={activeResKey === key}
            popKey={poppedRes[key]}
            onClick={() => {
              sound.tap();
              setActiveResKey((cur) => (cur === key ? null : key));
            }}
          />
        ))}
      </div>

      {/* v30 1-Tap Resource Production & Warehouse Popover */}
      {activeResKey && activeMeta && activeStats && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setActiveResKey(null)}
          />
          <div
            data-testid="tophud-resource-popover"
            className="absolute left-2 right-2 top-full mt-1.5 z-50 ks-panel rounded-2xl p-3 shadow-2xl animate-ks-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#4a2b13] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow">
                  <AssetImg assetKey={activeMeta.assetKey} alt={activeMeta.label} className="w-6 h-6 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[13px] font-black text-[#2d1b0e]">{activeMeta.label} 현황</h4>
                    <span className="px-1.5 py-0.5 rounded-full bg-[#4a2b13] text-[#ffe478] text-[9px] font-black">
                      관아 Lv.{gwanaLv} 창고
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-[#6e4d2e] truncate">{activeMeta.desc}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => {
                  sound.tap();
                  setActiveResKey(null);
                }}
                className="w-8 h-8 rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4 text-[#ffe478]" />
              </button>
            </div>

            {/* 3 Clear Stat Cards */}
            <div className="grid grid-cols-3 gap-1.5 mb-2.5 text-center">
              <div className="ks-card-inset rounded-xl py-1.5 px-1.5">
                <div className="text-[9px] font-bold text-[#6e4d2e]">현재 보유량</div>
                <div className="text-[12.5px] font-black text-[#2d1b0e] tabular-nums mt-0.5">
                  {formatNum(activeStats.current)}
                </div>
              </div>
              <div className="ks-card-inset rounded-xl py-1.5 px-1.5">
                <div className="text-[9px] font-bold text-[#1d6b58] flex items-center justify-center gap-0.5">
                  <TrendingUp className="w-2.5 h-2.5" />
                  <span>시간당 생산</span>
                </div>
                <div className="text-[12px] font-black text-[#1d6b58] tabular-nums mt-0.5">
                  {activeStats.isEun
                    ? '전투 · 임무'
                    : activeStats.hourlyProd > 0
                    ? '+' + formatNum(activeStats.hourlyProd) + '/시'
                    : '미건설'}
                </div>
              </div>
              <div className="ks-card-inset rounded-xl py-1.5 px-1.5">
                <div className="text-[9px] font-bold text-[#8a4706] flex items-center justify-center gap-0.5">
                  <Shield className="w-2.5 h-2.5" />
                  <span>창고 보호량</span>
                </div>
                <div className="text-[12px] font-black text-[#8a4706] tabular-nums mt-0.5">
                  {activeStats.isEun ? '전액 보호' : formatNum(activeStats.protectedCap)}
                </div>
              </div>
            </div>

            {/* 44px+ 1-Tap QoL Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="res-popover-bag-btn"
                onClick={() => {
                  sound.tap();
                  setActiveResKey(null);
                  onOpenBag?.();
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl ks-btn-gold text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Backpack className="w-4 h-4 shrink-0" />
                <span>가방 상자 열기</span>
              </button>
              <button
                type="button"
                data-testid="res-popover-facility-btn"
                onClick={() => {
                  sound.tap();
                  setActiveResKey(null);
                  onFocusBuilding?.(activeMeta.buildingId);
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>
                  {activeMeta.buildingName} {activeStats.buildingLv > 0 ? `Lv.${activeStats.buildingLv} 이동` : '건설 이동'}
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </header>
  );
};

const ResourcePill: React.FC<{
  resKey: ResourceType;
  assetKey: string;
  value: number;
  label: string;
  highlight?: boolean;
  active?: boolean;
  popKey?: number;
  onClick: () => void;
}> = ({ resKey, assetKey, value, label, highlight, active, popKey, onClick }) => (
  <button
    type="button"
    key={popKey || 0}
    data-testid={`res-pill-${resKey}`}
    onClick={onClick}
    className={`min-h-[36px] flex items-center gap-1 px-1.5 py-1 rounded-lg ks-res-pill cursor-pointer active:scale-95 transition-transform ${
      active ? 'ring-2 ring-[#ffe478] border-[#ffe478] bg-[#663e18]' : highlight ? 'border-[#ffd95e]' : ''
    } ${popKey ? 'animate-ks-res-pop' : ''}`}
    title={`${label} 생산·창고 현황 보기`}
  >
    <AssetImg assetKey={assetKey} alt={label} className="w-4 h-4 object-contain shrink-0 drop-shadow" />
    <span
      className={`text-[10px] font-black truncate leading-tight game-outline-sm ${
        highlight ? 'text-[#ffe478]' : 'text-[#fff7e2]'
      }`}
    >
      {formatNum(value)}
    </span>
  </button>
);
