import React, { useEffect, useRef, useState } from 'react';
import { Mail, Music, RotateCcw, Smile, Volume2, VolumeX } from 'lucide-react';
import { formatNum, computeTotalPower, getActivePetSkill, getActiveRoyalOffice, getTruegoldBonuses } from '../data/gameData';
import type { GameState } from '../types';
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
  onReset: () => void;
}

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
  onReset,
}) => {
  const [now, setNow] = useState(Date.now());
  const [poppedRes, setPoppedRes] = useState<Record<string, number>>({});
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

  return (
    <header
      className="relative z-30 w-full ks-wood-bar rounded-none border-x-0 border-t-0 px-1.5 pb-1"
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
            data-testid="morale-survivors-btn"
            className="flex items-center gap-1 px-1.5 py-1 rounded-lg ks-res-pill active:scale-95 cursor-pointer"
            title="백성 현황 & 취사장 관리"
          >
            <Smile className={`w-3.5 h-3.5 ${moraleColor}`} />
            <span className={`text-[10.5px] font-black game-outline-sm ${moraleColor}`}>
              {Math.round(state.morale)}%
            </span>
          </button>

          <button
            onClick={() => {
              sound.tap();
              onOpenMail();
            }}
            data-testid="mail-btn"
            className="relative w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer active:scale-95"
            title="서신함 · 전투 보고서"
          >
            <Mail className="w-3.5 h-3.5 text-[#ffd95e]" />
            {unreadMailCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] text-[8.5px] font-black text-white flex items-center justify-center leading-none shadow">
                {unreadMailCount > 9 ? '9+' : unreadMailCount}
              </span>
            )}
          </button>

          <button
            onClick={onToggleBgm}
            className={`relative w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer ${
              bgmEnabled && state.soundEnabled ? 'border-[#ffd95e]' : 'opacity-70'
            }`}
            title={bgmEnabled ? '고려 배경음악 끄기' : '고려 배경음악 켜기'}
          >
            <Music className={`w-3.5 h-3.5 ${bgmEnabled && state.soundEnabled ? 'text-[#7bf28a]' : 'text-[#c7b399]'}`} />
            {(!bgmEnabled || !state.soundEnabled) && (
              <span className="absolute w-4 h-0.5 bg-[#ff786e] rotate-45 rounded-full" />
            )}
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

      {/* Row 2: 5 Kingshot Resource Pills */}
      <div className="grid grid-cols-5 gap-1">
        <ResourcePill assetKey="icon_rice" value={state.resources.rice} label="미곡" popKey={poppedRes.rice} />
        <ResourcePill assetKey="icon_wood" value={state.resources.wood} label="목재" popKey={poppedRes.wood} />
        <ResourcePill assetKey="icon_stone" value={state.resources.stone} label="석재" popKey={poppedRes.stone} />
        <ResourcePill assetKey="icon_iron" value={state.resources.iron} label="철광" popKey={poppedRes.iron} />
        <ResourcePill assetKey="icon_eunbyeong" value={state.resources.eunbyeong} label="은병" highlight popKey={poppedRes.eunbyeong} />
      </div>
    </header>
  );
};

const ResourcePill: React.FC<{
  assetKey: string;
  value: number;
  label: string;
  highlight?: boolean;
  popKey?: number;
}> = ({ assetKey, value, label, highlight, popKey }) => (
  <div
    key={popKey || 0}
    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg ks-res-pill ${
      highlight ? 'border-[#ffd95e]' : ''
    } ${popKey ? 'animate-ks-res-pop' : ''}`}
    title={label}
  >
    <AssetImg assetKey={assetKey} alt={label} className="w-4 h-4 object-contain shrink-0 drop-shadow" />
    <span
      className={`text-[10px] font-black truncate leading-tight game-outline-sm ${
        highlight ? 'text-[#ffe478]' : 'text-[#fff7e2]'
      }`}
    >
      {formatNum(value)}
    </span>
  </div>
);
