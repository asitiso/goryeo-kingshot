import React, { useRef, useState } from 'react';
import { ArrowUp, BookOpen, Hammer, Shield, Sparkles, Star, Swords } from 'lucide-react';
import { getHeroBattleSpriteKey } from '../assets';
import { HEROES, HERO_LIST, formatNum, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface HeroesViewProps {
  state: GameState;
  onUpgradeHero: (heroId: string, action: 'level' | 'star' | 'gear') => void;
  onOpenTavern: () => void;
}

const ROLE_META: Record<'infantry' | 'cavalry' | 'archer' | 'monk', { label: string; color: string; traitName: string; traitDesc: string }> = {
  infantry: {
    label: '보병',
    color: 'bg-[#b52a20] text-[#fff5dc] border-[#ffd95e]',
    traitName: '철벽 방진',
    traitDesc: '전열 배치 시 아군 방어력 +12% 및 피격 피해 감소.',
  },
  cavalry: {
    label: '기병',
    color: 'bg-[#b86d0b] text-[#fff5dc] border-[#ffd95e]',
    traitName: '질풍 돌격',
    traitDesc: '첫 교전 시 기동력 및 치명타 확률 +15% 상승.',
  },
  archer: {
    label: '궁병',
    color: 'bg-[#1d7366] text-[#fff5dc] border-[#7bf2d8]',
    traitName: '정밀 사격',
    traitDesc: '원거리 화살 사거리 확대 및 적 방어력 10% 관통.',
  },
  monk: {
    label: '책사',
    color: 'bg-[#6b21a8] text-[#fff5dc] border-[#e9d5ff]',
    traitName: '호국 책략',
    traitDesc: '전군 분노 충전 속도 +14% 및 치유 효과 강화.',
  },
};

export const HeroesView: React.FC<HeroesViewProps> = ({ state, onUpgradeHero, onOpenTavern }) => {
  const [selectedId, setSelectedId] = useState<string>('gang_gamchan');
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2>(0);
  const [powerPop, setPowerPop] = useState<{ id: number; delta: number } | null>(null);
  const popTimerRef = useRef<number | null>(null);

  const selectedDef = HEROES[selectedId] || HERO_LIST[0];
  const selectedState = state.heroes[selectedDef.id];
  const stats = getHeroStats(selectedDef.id, state);
  const starNeed = selectedState.stars * 10;
  const gearIronCost = selectedState.gearLevel * 220;
  const role = ROLE_META[selectedDef.troopClass] || ROLE_META.infantry;
  const battleSpriteKey = getHeroBattleSpriteKey(selectedDef.id);

  const handleUpgrade = (action: 'level' | 'star' | 'gear') => {
    const canDo =
      (action === 'level' && (state.bag.xp_book || 0) >= 2) ||
      (action === 'star' && selectedState.stars < 5 && selectedState.shards >= starNeed) ||
      (action === 'gear' && state.resources.iron >= gearIronCost);
    onUpgradeHero(selectedDef.id, action);
    if (canDo) {
      const estGain =
        action === 'level'
          ? Math.max(85, Math.round(stats.power * 0.08))
          : action === 'star'
          ? Math.max(320, Math.round(stats.power * 0.22))
          : Math.max(110, Math.round(stats.power * 0.09));
      setPowerPop({ id: Date.now(), delta: estGain });
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
      popTimerRef.current = window.setTimeout(() => setPowerPop(null), 1500);
    }
  };

  const rarityBadge = (r: string) =>
    r === 'SSR'
      ? 'bg-[#f5b82e] text-[#2e1603] border border-[#784604]'
      : r === 'SR'
      ? 'bg-[#9333ea] text-white border border-[#4c1d95]'
      : 'bg-[#2563eb] text-white border border-[#1e3a8a]';

  const skillItems = [
    {
      idx: 0 as const,
      tag: '정벌',
      name: selectedDef.conquestSkill.name,
      desc: selectedDef.conquestSkill.desc,
      icon: Swords,
      accent: 'from-[#f5b82e] to-[#b56608]',
    },
    {
      idx: 1 as const,
      tag: '원정',
      name: selectedDef.expeditionSkill.name,
      desc: `${selectedDef.expeditionSkill.bonusText} — ${selectedDef.expeditionSkill.desc}`,
      icon: Shield,
      accent: 'from-[#42b3a3] to-[#1a695c]',
    },
    {
      idx: 2 as const,
      tag: role.label,
      name: role.traitName,
      desc: role.traitDesc,
      icon: BookOpen,
      accent: 'from-[#a855f7] to-[#6b21a8]',
    },
  ];
  const currentSkill = skillItems[activeSkillIdx];

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved Wood Header */}
      <div className="px-3 pt-2 pb-1.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm">
            고려 명장 도감 ({HERO_LIST.length}명)
          </h2>
          <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
            병법 서책 <strong className="text-[#7bf28a]">{state.bag.xp_book || 0}권</strong> · 철광{' '}
            <strong className="text-[#ffe478]">{formatNum(state.resources.iron)}</strong> · 모집령{' '}
            <strong className="text-[#ffd95e]">{state.bag.recruit_token || 0}장</strong>
          </p>
        </div>
        <button
          onClick={() => {
            sound.tap();
            onOpenTavern();
          }}
          className="px-3 py-1.5 rounded-xl ks-btn-gold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          객관 모집
        </button>
      </div>

      {/* ============================================================
          KINGSHOT FULL-BODY KINGDOM RUSH HERO PEDESTAL SHOWCASE
         ============================================================ */}
      <div className="px-2.5 pt-2 pb-1.5 shrink-0">
        <div className="ks-panel rounded-2xl p-2.5 relative overflow-hidden">
          {/* Instant +전투력 Floating Feedback Badge */}
          {powerPop && (
            <div
              key={powerPop.id}
              className="pointer-events-none absolute top-2 right-3 z-30 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#ffe785] to-[#e59a0c] border-2 border-[#fff8d6] text-[11px] font-black text-[#361c04] shadow-xl animate-hero-pop"
            >
              ⚡ 전투력 +{formatNum(powerPop.delta)}
            </div>
          )}

          <div className="flex gap-2.5 items-stretch">
            {/* Warm Carved-Wood & Stone Pedestal with Full-Body Chibi Battle Sprite */}
            <div className="relative w-[112px] h-[126px] rounded-2xl shrink-0 overflow-hidden border-[2.5px] border-[#8c5a30] bg-gradient-to-b from-[#4f2e14] via-[#6e421d] to-[#3a1f0b] shadow-[inset_0_3px_10px_rgba(255,224,130,0.22),0_4px_10px_rgba(0,0,0,0.35)] flex flex-col items-center justify-end pb-2">
              {/* Golden Radial Halo */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    selectedDef.rarity === 'SSR'
                      ? 'radial-gradient(circle at 50% 42%, rgba(255,217,94,0.42) 0%, rgba(255,217,94,0) 68%)'
                      : 'radial-gradient(circle at 50% 42%, rgba(168,85,247,0.35) 0%, rgba(168,85,247,0) 68%)',
                }}
              />
              {/* Rarity Badge Top-Left */}
              <span className={'absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-md text-[8.5px] font-black leading-none shadow ' + rarityBadge(selectedDef.rarity)}>
                {selectedDef.rarity}
              </span>
              {/* Level Badge Top-Right */}
              <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-[#2b1506]/90 border border-[#e6b85c] text-[#ffe478] text-[8.5px] font-black leading-none">
                Lv.{selectedState.level}
              </span>

              {/* Full-Body Kingdom Rush Battle Hero Sprite */}
              <div className="relative z-10 w-[86px] h-[86px] flex items-center justify-center animate-pedestal-float">
                <AssetImg
                  assetKey={battleSpriteKey}
                  alt={selectedDef.name}
                  className="w-full h-full object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.65)]"
                />
              </div>

              {/* Carved Stone & Wood Pedestal Base */}
              <div className="relative z-0 -mt-3 w-[84px] h-[18px] rounded-[50%] bg-gradient-to-b from-[#d8c7a3] via-[#9e8d6f] to-[#594b35] border-2 border-[#f5e6c4] shadow-[0_4px_0_#2b1506]" />
              <div className="w-[70px] h-[5px] -mt-0.5 rounded-b-lg bg-[#3e2412] border-x border-b border-[#8c5a30]" />
            </div>

            {/* Right Column: Name, Role Pill, Gleaming Golden Stars & Stats */}
            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-serif-kr text-base font-black text-[#2d1b0e] leading-none">{selectedDef.name}</h3>
                  <span className="text-[10px] font-bold text-[#785535]">{selectedDef.hanja}</span>
                  <span className={'px-1.5 py-0.5 rounded-full border text-[9px] font-black leading-none ' + role.color}>
                    {role.label}
                  </span>
                </div>
                <div className="text-[10.5px] font-black text-[#1d7366] mt-0.5 truncate">{selectedDef.title}</div>

                {/* Gleaming Golden Star-Tier Badges */}
                <div className="flex items-center gap-0.5 my-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={
                        'w-4 h-4 rounded-full flex items-center justify-center ' +
                        (i < selectedState.stars
                          ? 'bg-[#4a2b12] border border-[#ffd95e] shadow-[0_0_6px_rgba(255,217,94,0.65)]'
                          : 'bg-[#e3d1ab] border border-[#c4aa79]')
                      }
                    >
                      <Star
                        className={'w-2.5 h-2.5 ' + (i < selectedState.stars ? 'text-[#ffd95e] fill-[#ffd95e]' : 'text-[#b59c70]')}
                      />
                    </span>
                  ))}
                  <span className="ml-1 text-[9.5px] font-black text-[#63452a] tabular-nums">
                    조각 {selectedState.shards}/{starNeed}
                  </span>
                </div>
              </div>

              {/* Compact 2x2 Stats Grid */}
              <div className="grid grid-cols-2 gap-1">
                <div className="ks-card-inset rounded-lg px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-[#63452a]">공격</span>
                  <span className="text-[11px] font-black text-[#b52a20] tabular-nums">{formatNum(stats.atk)}</span>
                </div>
                <div className="ks-card-inset rounded-lg px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-[#63452a]">방어</span>
                  <span className="text-[11px] font-black text-[#1d7366] tabular-nums">{formatNum(stats.def)}</span>
                </div>
                <div className="ks-card-inset rounded-lg px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-[#63452a]">체력</span>
                  <span className="text-[11px] font-black text-[#248732] tabular-nums">{formatNum(stats.hp)}</span>
                </div>
                <div className="ks-card-inset rounded-lg px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-[#63452a]">전투력</span>
                  <span className="text-[11px] font-black text-[#8f4c06] tabular-nums">{formatNum(stats.power)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Clickable Kingshot Skill Badges */}
          <div className="mt-2 ks-card rounded-xl p-1.5">
            <div className="grid grid-cols-3 gap-1.5 mb-1.5">
              {skillItems.map((sk) => {
                const Icon = sk.icon;
                const active = activeSkillIdx === sk.idx;
                return (
                  <button
                    key={sk.idx}
                    onClick={() => {
                      sound.tap();
                      setActiveSkillIdx(sk.idx);
                    }}
                    className={
                      'flex items-center gap-1.5 p-1 rounded-lg border-2 text-left transition-all cursor-pointer ' +
                      (active
                        ? 'bg-[#fff7e2] border-[#e59a0c] shadow-sm'
                        : 'bg-[#e7d4ad] border-[#c8a873] opacity-80')
                    }
                  >
                    <div className={'w-6 h-6 rounded-md bg-gradient-to-b border border-[#fff5d1] flex items-center justify-center shrink-0 ' + sk.accent}>
                      <Icon className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[8px] font-black text-[#8f4c06] leading-none">{sk.tag}</div>
                      <div className="text-[9.5px] font-black text-[#2d1b0e] truncate mt-0.5">{sk.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="px-1 text-[10px] font-semibold text-[#4a2e16] leading-snug">
              <strong className="text-[#8f4c06]">{currentSkill.name}:</strong> {currentSkill.desc}
            </div>
          </div>

          {/* Snappy 1-Tap Upgrade Buttons (레벨업 / 승급 / 장비) */}
          {selectedState.unlocked ? (
            <div className="grid grid-cols-3 gap-1.5 mt-2">
              <button
                onClick={() => handleUpgrade('level')}
                className="py-1.5 px-2 rounded-xl ks-btn-green text-[10.5px] flex flex-col items-center cursor-pointer"
              >
                <span className="flex items-center gap-0.5"><ArrowUp className="w-3 h-3" /> 레벨업</span>
                <span className="text-[9px] opacity-95">서책 2권</span>
              </button>
              <button
                onClick={() => handleUpgrade('star')}
                disabled={selectedState.stars >= 5 || selectedState.shards < starNeed}
                className={'py-1.5 px-2 rounded-xl text-[10.5px] flex flex-col items-center cursor-pointer ' + (selectedState.stars < 5 && selectedState.shards >= starNeed ? 'ks-btn-gold' : 'bg-[#d9c49c] text-[#7a5d3b] border-2 border-[#b59763] opacity-75')}
              >
                <span className="flex items-center gap-0.5"><Star className="w-3 h-3" /> 승급</span>
                <span className="text-[9px]">{selectedState.stars >= 5 ? '최대' : '조각 ' + starNeed}</span>
              </button>
              <button
                onClick={() => handleUpgrade('gear')}
                className="py-1.5 px-2 rounded-xl ks-btn-celadon text-[10.5px] flex flex-col items-center cursor-pointer"
              >
                <span className="flex items-center gap-0.5"><Hammer className="w-3 h-3" /> 장비+{selectedState.gearLevel}</span>
                <span className="text-[9px]">철광 {formatNum(gearIronCost)}</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                sound.tap();
                onOpenTavern();
              }}
              className="w-full mt-2 py-2 rounded-xl ks-btn-gold text-xs flex items-center justify-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> 객관 모집에서 등용하기
            </button>
          )}
        </div>
      </div>

      {/* 15-Hero Portrait Roster Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-2.5 pb-2.5">
        <div className="rounded-2xl bg-[#6e4523] border-2 border-[#3e2412] p-2 shadow-[inset_0_3px_8px_rgba(25,11,2,0.5)]">
          <div className="grid grid-cols-4 gap-2">
            {HERO_LIST.map((h) => {
              const hs = state.heroes[h.id];
              const isSelected = h.id === selectedDef.id;
              return (
                <button
                  key={h.id}
                  onClick={() => {
                    sound.tap();
                    setSelectedId(h.id);
                    setActiveSkillIdx(0);
                  }}
                  className={'relative rounded-xl overflow-hidden border-[2.5px] flex flex-col bg-[#f8edd4] transition-transform active:scale-95 cursor-pointer ' + (isSelected ? 'border-[#ffd95e] ring-2 ring-[#ffd95e] scale-[1.03]' : h.rarity === 'SSR' ? 'border-[#d4880c]' : h.rarity === 'SR' ? 'border-[#9333ea]' : 'border-[#3b82f6]') + (!hs.unlocked ? ' opacity-60 grayscale-[45%]' : '')}
                >
                  <div className="relative aspect-square w-full overflow-hidden">
                    <AssetImg assetKey={h.assetKey} className="w-full h-full object-cover" />
                    <span className={'absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[8px] font-black leading-tight ' + rarityBadge(h.rarity)}>
                      {h.rarity}
                    </span>
                    {hs.unlocked && (
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#2e1809]/90 text-[8.5px] font-black text-[#ffe478]">
                        Lv.{hs.level}
                      </span>
                    )}
                  </div>
                  <div className="py-0.5 px-1 text-center bg-[#f4e4c1] border-t border-[#c8a873]">
                    <div className="text-[10px] font-black text-[#2d1b0e] truncate">{h.name}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
