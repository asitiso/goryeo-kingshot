import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Zap,
  Flame,
  Gem,
  Hammer,
  Wrench,
  RotateCcw,
  Shield,
  Crown, Sparkles,
  Star,
  Swords,
  Users,
} from 'lucide-react';
import { getHeroBattleSpriteKey } from '../assets';
import {
  HEROES,
  HERO_GEAR_SLOT_META,
  HERO_LIST,
  createDefaultHeroGearSlots,
  formatNum,
  getDrillCampInfo,
  getEffectiveHeroLevel,
  getHeroDualSkills,
  getHeroExclusiveWeapon,
  getHeroStats,
  HERO_GENERATIONS,
  HERO_BONDS,
  getHeroBondBonuses,
} from '../data/gameData';
import type { GameState, HeroGearSlot } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playAnvilClang } from '../utils/sound';

interface HeroesViewProps {
  state: GameState;
  onUpgradeHero: (heroId: string, action: 'level' | 'star' | 'gear') => void;
  onUpgradeHeroMultiLevel?: (heroId: string, maxLevels?: number) => void;
  onUpgradeHeroSkill: (heroId: string, track: 'conquest' | 'expedition', skillIdx: 0 | 1 | 2) => void;
  onUpgradeHeroGearSlot: (heroId: string, slot: HeroGearSlot, mode: 'enhance' | 'mastery') => void;
  onUpgradeExclusiveWeapon: (heroId: string) => void;
  onUpgradeStarSegment: (heroId: string, useUniversal?: boolean) => void;
  onToggleDrillCamp: (heroId: string) => void;
  onResetHeroLevel: (heroId: string) => void;
  onOpenTavern: () => void;
  onOpenPets?: () => void;
  onBatchUpgradeGear?: (heroId: string) => number;
  onMaxUpgradeSkills?: (heroId: string, track: 'conquest' | 'expedition') => number;
}

type TopSubTab = 'roster' | 'drill' | 'codex';
type InnerTab = 'skills' | 'gear' | 'star';

const ROLE_META: Record<
  'infantry' | 'cavalry' | 'archer' | 'monk',
  { label: string; color: string; gearTip: string }
> = {
  infantry: {
    label: '보병',
    color: 'bg-[#b52a20] text-[#fff5dc] border-[#ffd95e]',
    gearTip: '보병 추천: 갑옷 · 장갑 (체력 최우선)',
  },
  cavalry: {
    label: '기병',
    color: 'bg-[#b86d0b] text-[#fff5dc] border-[#ffd95e]',
    gearTip: '기병 추천: 투구 · 장화 (파괴력 최우선)',
  },
  archer: {
    label: '궁병',
    color: 'bg-[#1d7366] text-[#fff5dc] border-[#7bf2d8]',
    gearTip: '궁병 추천: 투구 · 장화 (파괴력 최우선)',
  },
  monk: {
    label: '책사',
    color: 'bg-[#6b21a8] text-[#fff5dc] border-[#e9d5ff]',
    gearTip: '책사 추천: 투구 · 갑옷 균형 강화',
  },
};

const GEAR_SLOTS: HeroGearSlot[] = ['helm', 'armor', 'gloves', 'boots'];

const GearSlotIcon: React.FC<{ slot: HeroGearSlot; className?: string }> = ({ slot, className = 'w-5 h-5' }) => {
  if (slot === 'helm') return <Crown className={className + ' text-[#b5740a]'} />;
  if (slot === 'armor') return <Shield className={className + ' text-[#27689e]'} />;
  if (slot === 'gloves') return <Swords className={className + ' text-[#a83226]'} />;
  return <Zap className={className + ' text-[#1f7d6e]'} />;
};

export const HeroesView: React.FC<HeroesViewProps> = ({
  state,
  onUpgradeHero,
  onUpgradeHeroMultiLevel,
  onUpgradeHeroSkill,
  onUpgradeHeroGearSlot,
  onUpgradeExclusiveWeapon,
  onUpgradeStarSegment,
  onToggleDrillCamp,
  onResetHeroLevel,
  onOpenTavern,
  onOpenPets,
  onBatchUpgradeGear,
  onMaxUpgradeSkills,
}) => {
  const [topTab, setTopTab] = useState<TopSubTab>('roster');
  const [selectedId, setSelectedId] = useState<string>('gang_gamchan');
  const [classFilter, setClassFilter] = useState<'all' | 'infantry' | 'cavalry' | 'archer'>('all');
  const [sortBy, setSortBy] = useState<'power' | 'level'>('power');
  const [innerTab, setInnerTab] = useState<InnerTab>('skills');
  const [skillTrack, setSkillTrack] = useState<'conquest' | 'expedition'>('expedition');
  const [selectedGearSlot, setSelectedGearSlot] = useState<HeroGearSlot>('helm');
  const [starRingPulse, setStarRingPulse] = useState(0);
  const [powerPop, setPowerPop] = useState<{ id: number; delta: number } | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const [forgeFlash, setForgeFlash] = useState<{ id: number; slots: HeroGearSlot[]; powerDelta: number } | null>(null);
  const forgeTimerRef = useRef<number | null>(null);
  const [skillFlash, setSkillFlash] = useState<{ id: number; indices: number[]; gainedLevels: number; powerDelta: number } | null>(null);
  const skillFlashTimerRef = useRef<number | null>(null);

  const selectedDef = HEROES[selectedId] || HERO_LIST[0];
  const selectedState = state.heroes[selectedDef.id];
  const stats = getHeroStats(selectedDef.id, state);
  const [displayedPower, setDisplayedPower] = useState<number>(stats.power);
  const prevHeroPowerRef = useRef<{ id: string; power: number }>({ id: selectedDef.id, power: stats.power });

  useEffect(() => {
    const prev = prevHeroPowerRef.current;
    if (prev.id !== selectedDef.id || prev.power === stats.power) {
      prevHeroPowerRef.current = { id: selectedDef.id, power: stats.power };
      setDisplayedPower(stats.power);
      return;
    }
    const from = prev.power;
    const to = stats.power;
    prevHeroPowerRef.current = { id: selectedDef.id, power: to };
    const startTs = performance.now();
    const dur = 480;
    let rafId = 0;
    const step = (nowTs: number) => {
      const t = Math.min(1, (nowTs - startTs) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayedPower(Math.round(from + (to - from) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedDef.id, stats.power]);
  const effLevel = getEffectiveHeroLevel(selectedDef.id, state);
  const drillInfo = getDrillCampInfo(state);
  const isInstructor = drillInfo.instructors.some((i) => i.id === selectedDef.id);
  const isSyncedInDrill = drillInfo.slots.includes(selectedDef.id);
  const role = ROLE_META[selectedDef.troopClass] || ROLE_META.infantry;
  const battleSpriteKey = getHeroBattleSpriteKey(selectedDef.id);

  const dualSkills = getHeroDualSkills(selectedDef.id);
  const conquestLvs = selectedState.conquestSkillLevels || [1, 1, 1];
  const expeditionLvs = selectedState.expeditionSkillLevels || [1, 1, 1];
  const gearSlots = selectedState.gearSlots || createDefaultHeroGearSlots(selectedState.gearLevel || 1);
  const activeSlotState = gearSlots[selectedGearSlot];
  const exclusiveWeapon = getHeroExclusiveWeapon(selectedDef.id);
  const exclusiveLv = selectedState.exclusiveWeaponLevel || 0;
  const starSeg = selectedState.starSegments || 0;
  const segShardNeed = Math.max(2, selectedState.stars * 2);

  const filteredSortedHeroes = useMemo(() => {
    const rarityRank: Record<string, number> = { SSR: 3, SR: 2, R: 1 };
    const filtered = HERO_LIST.filter((h) => classFilter === 'all' || h.troopClass === classFilter);
    return [...filtered].sort((a, b) => {
      const ua = state.heroes[a.id]?.unlocked ? 1 : 0;
      const ub = state.heroes[b.id]?.unlocked ? 1 : 0;
      if (ub !== ua) return ub - ua;
      if (sortBy === 'level') {
        const la = getEffectiveHeroLevel(a.id, state);
        const lb = getEffectiveHeroLevel(b.id, state);
        if (lb !== la) return lb - la;
      } else {
        const pa = getHeroStats(a.id, state).power;
        const pb = getHeroStats(b.id, state).power;
        if (pb !== pa) return pb - pa;
      }
      return (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
    });
  }, [classFilter, sortBy, state]);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const navList = filteredSortedHeroes.length > 0 ? filteredSortedHeroes : HERO_LIST;
  const currentHeroIdx = Math.max(0, navList.findIndex((h) => h.id === selectedDef.id));
  const stepHero = (dir: -1 | 1) => {
    const nextIdx = (currentHeroIdx + dir + navList.length) % navList.length;
    sound.tap();
    setSwipeOffsetX(0);
    setSelectedId(navList[nextIdx].id);
  };
  const onStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const onStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      setSwipeOffsetX(Math.max(-52, Math.min(52, dx * 0.45)));
    }
  };
  const onStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setSwipeOffsetX(0);
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      stepHero(dx < 0 ? 1 : -1);
    }
  };

  const triggerPowerPop = (estGain: number) => {
    setPowerPop({ id: Date.now(), delta: estGain });
    if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => setPowerPop(null), 1450);
  };

  const rarityBadge = (r: string) =>
    r === 'SSR'
      ? 'bg-[#f5b82e] text-[#2e1603] border border-[#784604]'
      : r === 'SR'
      ? 'bg-[#9333ea] text-white border border-[#4c1d95]'
      : 'bg-[#2563eb] text-white border border-[#1e3a8a]';

  const unlockedHeroes = HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked);
  const drillCandidates = unlockedHeroes.filter(
    (h) => !drillInfo.instructors.some((i) => i.id === h.id)
  );

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved Oak Header + Top Sub-tabs: 명장 도감 | 훈련소 (Drill Camp) */}
      <div className="ks-wood-header px-3 pt-2 pb-2 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h2 className="font-serif-kr text-[13.5px] font-black text-[#ffe478] game-outline-sm flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-[#ffd95e] shrink-0" />
              <span>고려 명장 · 킹샷 영웅 육성</span>
            </h2>
            <p className="text-[9.5px] font-bold text-[#f3dfb8] truncate">
              정벌/원정 이중 스킬 · 4부위 망치 마스터리 · 훈련소 무료 레벨 동기화
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenPets && (
              <button
                data-testid="heroes-open-pets"
                onClick={() => {
                  sound.tap();
                  onOpenPets();
                }}
                className="px-2 py-1.5 rounded-xl ks-btn-green text-[10.5px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Crown className="w-3 h-3" />
                <span>영수</span>
              </button>
            )}
            <button
              onClick={() => {
                sound.tap();
                onOpenTavern();
              }}
              className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>객관 모집</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => {
              sound.tap();
              setTopTab('roster');
            }}
            data-testid="heroes-tab-roster"
            className={[
              'py-1.5 px-1 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap',
              topTab === 'roster'
                ? 'ks-btn-gold'
                : 'bg-[#3e2412]/80 border border-[#8f6439] text-[#f3dfb8]',
            ].join(' ')}
          >
            <Swords className="w-3 h-3 shrink-0" />
            <span>명장 육성 ({unlockedHeroes.length}/{HERO_LIST.length})</span>
          </button>
          <button
            onClick={() => {
              sound.tap();
              setTopTab('drill');
            }}
            data-testid="heroes-tab-drill"
            className={[
              'py-1.5 px-1 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap',
              topTab === 'drill'
                ? 'ks-btn-celadon'
                : 'bg-[#3e2412]/80 border border-[#8f6439] text-[#f3dfb8]',
            ].join(' ')}
          >
            <Users className="w-3 h-3 shrink-0" />
            <span>훈련소 Lv.{drillInfo.syncLevel}</span>
          </button>
          <button
            onClick={() => {
              sound.tap();
              setTopTab('codex');
            }}
            data-testid="heroes-tab-codex"
            className={[
              'py-1.5 px-1 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap',
              topTab === 'codex'
                ? 'ks-btn-gold'
                : 'bg-[#3e2412]/80 border border-[#8f6439] text-[#f3dfb8]',
            ].join(' ')}
          >
            <BookOpen className="w-3 h-3 shrink-0" />
            <span>도감 · 인연</span>
          </button>
        </div>
      </div>

      {/* ============================================================
          TAB 1: 명장 도감 (Hero Roster + Authentic Kingshot 3 Inner Tabs)
         ============================================================ */}
      {topTab === 'roster' && (
        <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2 pb-4">
          {/* v28 1-Tap Class Filter Chips + Power/Level Sort Toggle */}
          <div className="flex items-center justify-between gap-1.5" data-testid="hero-filter-bar">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all' as const, label: '전체' },
                  { id: 'infantry' as const, label: '보병' },
                  { id: 'cavalry' as const, label: '기병' },
                  { id: 'archer' as const, label: '궁병' },
                ] as const
              ).map((chip) => {
                const active = classFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    data-testid={'hero-filter-' + chip.id}
                    onClick={() => {
                      sound.tap();
                      setClassFilter(chip.id);
                      const list = HERO_LIST.filter((hh) => chip.id === 'all' || hh.troopClass === chip.id);
                      if (list.length > 0 && !list.some((hh) => hh.id === selectedId)) {
                        const firstUnlocked = list.find((hh) => state.heroes[hh.id]?.unlocked) || list[0];
                        setSelectedId(firstUnlocked.id);
                      }
                    }}
                    className={[
                      'min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-black shrink-0 cursor-pointer active:scale-95 transition-all',
                      active
                        ? 'ks-btn-gold text-[#2b1504] shadow-sm'
                        : 'ks-card-inset text-[#5c3b1a] border border-[#b98d4b]',
                    ].join(' ')}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              data-testid="hero-sort-toggle"
              onClick={() => {
                sound.tap();
                setSortBy((prev) => (prev === 'power' ? 'level' : 'power'));
              }}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl ks-btn-wood border border-[#c99546] text-[10.5px] font-black text-[#ffe478] flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all"
              title="명장 정렬 기준 전환"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#ffd95e]" />
              <span>{sortBy === 'power' ? '전투력순' : '레벨순'}</span>
            </button>
          </div>

          {/* Compact Horizontal Hero Selector Ribbon */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filteredSortedHeroes.map((h) => {
              const hs = state.heroes[h.id];
              const isSel = h.id === selectedDef.id;
              const hEffLv = getEffectiveHeroLevel(h.id, state);
              const synced = drillInfo.slots.includes(h.id);
              const inConquest = (state.squad || []).includes(h.id);
              const inGarrison = (state.wallGarrison?.heroes || []).includes(h.id);
              return (
                <button
                  key={h.id}
                  data-testid={`hero-roster-card-${h.id}`}
                  onClick={() => {
                    sound.tap();
                    setSelectedId(h.id);
                  }}
                  className={[
                    'relative w-[58px] shrink-0 rounded-xl p-1 flex flex-col items-center transition-all cursor-pointer border-2',
                    isSel
                      ? 'bg-[#fff6dc] border-[#f5b427] shadow-[0_2px_8px_rgba(245,180,39,0.5)] scale-[1.03]'
                      : hs.unlocked
                      ? 'bg-[#f3e3c2] border-[#b98d4b]'
                      : 'bg-[#d8c49e] border-[#967346] opacity-55',
                  ].join(' ')}
                >
                  <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#6e4520] bg-[#4a2c14]">
                    <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover" />
                    <span
                      className={[
                        'absolute top-0 left-0 px-1 text-[7px] font-black leading-tight rounded-br',
                        rarityBadge(h.rarity),
                      ].join(' ')}
                    >
                      {h.rarity}
                    </span>
                    {/* v29 Deployment Status Badges: 정벌 / 주둔 / 동기 */}
                    {hs.unlocked && (inConquest || inGarrison || synced) && (
                      <div className="absolute top-0 right-0 flex flex-col items-end gap-[1px]">
                        {inConquest && (
                          <span
                            data-testid={`hero-badge-conquest-${h.id}`}
                            className="px-1 py-[0.5px] rounded-bl bg-[#d9840c]/95 text-[6.5px] font-black text-[#fff8dc] leading-none shadow"
                          >
                            정벌
                          </span>
                        )}
                        {inGarrison && (
                          <span
                            data-testid={`hero-badge-garrison-${h.id}`}
                            className="px-1 py-[0.5px] rounded-bl bg-[#b52a24]/95 text-[6.5px] font-black text-[#fff4e6] leading-none shadow"
                          >
                            주둔
                          </span>
                        )}
                        {synced && !inConquest && !inGarrison && (
                          <span
                            data-testid={`hero-badge-sync-${h.id}`}
                            className="px-1 py-[0.5px] rounded-bl bg-[#1d7366]/95 text-[6.5px] font-black text-[#d6fff5] leading-none shadow"
                          >
                            동기
                          </span>
                        )}
                      </div>
                    )}
                    {hs.unlocked && (
                      <span
                        className={[
                          'absolute bottom-0 right-0 px-1 text-[7.5px] font-black leading-tight rounded-tl',
                          synced ? 'bg-[#1d7366] text-[#d6fff5]' : 'bg-[#3a1d08]/90 text-[#ffe478]',
                        ].join(' ')}
                      >
                        {synced ? `동기 Lv.${hEffLv}` : `Lv.${hEffLv}`}
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5 text-[9px] font-black text-[#2d1b0e] truncate w-full text-center leading-tight">
                    {h.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* v26 Hero Detail Stage with One-Hand Swipe, 44x44 Chevrons & Golden Starburst VFX */}
          <div
            key={selectedDef.id}
            data-testid="hero-detail-stage"
            onTouchStart={onStageTouchStart}
            onTouchMove={onStageTouchMove}
            onTouchEnd={onStageTouchEnd}
            style={{
              transform: swipeOffsetX !== 0 ? `translateX(${swipeOffsetX}px)` : undefined,
              transition: swipeOffsetX === 0 ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            }}
            className="relative ks-panel rounded-2xl p-2.5 overflow-hidden touch-pan-y animate-ks-hero-enter"
          >
            {/* Floating +전투력 Burst VFX (cleanly below swipe header bar) */}
            {powerPop && (
              <div
                key={powerPop.id}
                data-testid="hero-power-burst"
                className="pointer-events-none absolute top-[62px] right-2.5 z-20 px-3 py-1 rounded-full bg-gradient-to-b from-[#2fa842] to-[#1e6e2c] border-2 border-[#ffe26a] text-[11px] font-black text-[#fff8dc] shadow-[0_4px_14px_rgba(255,217,94,0.65)] animate-fade-up flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ffe478]" />
                <span>전투력 +{formatNum(powerPop.delta)}!</span>
              </div>
            )}

            {/* Quick Swipe Navigation Header Bar (44x44 touch chevrons + hero index) */}
            <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-[#d4b37e]/70">
              <button
                type="button"
                data-testid="hero-prev-btn"
                onClick={() => stepHero(-1)}
                className="w-[44px] h-[44px] rounded-xl bg-[#4a2b13] border-2 border-[#d4a254] text-[#ffe478] flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-sm shrink-0"
                title="이전 영웅"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex flex-col items-center min-w-0">
                <div className="text-[10px] font-black text-[#6e441c] leading-none">
                  좌우 스와이프로 명장 전환 ({currentHeroIdx + 1}/{navList.length})
                </div>
                <div className="text-[13px] font-black text-[#2d1b0e] truncate mt-0.5">
                  {selectedDef.name} · {selectedDef.title}
                </div>
              </div>
              <button
                type="button"
                data-testid="hero-next-btn"
                onClick={() => stepHero(1)}
                className="w-[44px] h-[44px] rounded-xl bg-[#4a2b13] border-2 border-[#d4a254] text-[#ffe478] flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-sm shrink-0"
                title="다음 영웅"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Full-body 2D Cartoon Sprite Pedestal with v27 Rarity Stage Aura & Centered Golden Starburst VFX */}
              <div
                className={
                  'relative w-[86px] h-[96px] rounded-xl border-2 flex items-center justify-center shrink-0 overflow-hidden shadow-inner ' +
                  (selectedDef.rarity === 'SSR'
                    ? 'bg-gradient-to-b from-[#7a4b14] via-[#4d2a0c] to-[#2b1506] border-[#ffe066] shadow-[0_0_16px_rgba(255,212,72,0.45)]'
                    : selectedDef.rarity === 'SR'
                    ? 'bg-gradient-to-b from-[#55267a] via-[#361652] to-[#1f0b33] border-[#d39cff] shadow-[0_0_14px_rgba(182,115,255,0.4)]'
                    : 'bg-gradient-to-b from-[#1e665c] via-[#134740] to-[#0b2b26] border-[#78f0dc] shadow-[0_0_14px_rgba(100,235,210,0.38)]')
                }
              >
                {/* v27 Animated Rarity Aura Backdrop */}
                <div
                  data-testid="hero-rarity-aura"
                  data-rarity={selectedDef.rarity}
                  className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                >
                  {selectedDef.rarity === 'SSR' ? (
                    <>
                      <svg
                        viewBox="0 0 120 120"
                        className="absolute left-1/2 top-1/2 w-[136px] h-[136px] animate-ks-rarity-spin opacity-55"
                      >
                        {Array.from({ length: 12 }).map((_, i) => (
                          <polygon
                            key={i}
                            points="60,4 66,56 60,60 54,56"
                            fill="#ffe270"
                            transform={`rotate(${i * 30} 60 60)`}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-1 rounded-full bg-radial from-[#ffe885]/50 via-[#f5a623]/20 to-transparent animate-pulse" />
                    </>
                  ) : selectedDef.rarity === 'SR' ? (
                    <div className="absolute inset-0 bg-radial from-[#d199ff]/55 via-[#8838db]/25 to-transparent animate-pulse" />
                  ) : (
                    <div className="absolute inset-0 bg-radial from-[#7ff5e0]/50 via-[#1f9e8a]/25 to-transparent animate-pulse" />
                  )}
                </div>
                {powerPop && (
                  <svg
                    key={'star-' + powerPop.id}
                    data-testid="hero-starburst-vfx"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-0 w-[108px] h-[108px] animate-ks-starburst"
                    viewBox="0 0 120 120"
                  >
                    <g fill="#ffe266" opacity="0.92">
                      <polygon points="60,2 68,44 114,42 74,64 96,108 60,78 24,108 46,64 6,42 52,44" />
                    </g>
                    <circle cx="60" cy="60" r="24" fill="#fff9d6" opacity="0.72" />
                  </svg>
                )}
                <AssetImg
                  assetKey={battleSpriteKey}
                  alt={selectedDef.name}
                  className={
                    'relative z-10 w-[76px] h-[76px] object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)] transition-transform ' +
                    (powerPop ? 'scale-110' : 'scale-100')
                  }
                />
                <span
                  className={[
                    'absolute top-1 left-1 px-1.5 py-0.5 rounded text-[8.5px] font-black leading-none',
                    rarityBadge(selectedDef.rarity),
                  ].join(' ')}
                >
                  {selectedDef.rarity}
                </span>
                <span
                  data-testid="hero-role-badge"
                  className="absolute bottom-1 right-1 z-20 px-1.5 py-0.5 rounded-md bg-[#2b1506]/95 border border-[#ffd95e] text-[9px] font-black text-[#ffe899] leading-none shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                >
                  {role.label}
                </span>
              </div>

              {/* Hero Core Stats & Quick Level-Up */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-serif-kr text-[15px] font-black text-[#2d1b0e] truncate">
                    {selectedDef.name}{' '}
                    <span className="text-[11px] font-bold text-[#7d5226]">({selectedDef.hanja})</span>
                  </h3>
                  <span
                    className={[
                      'px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0',
                      isSyncedInDrill
                        ? 'bg-[#1d7366] text-[#d6fff5] border border-[#7bf2d8]'
                        : 'bg-[#4a2c14] text-[#ffe478] border border-[#b98d4b]',
                    ].join(' ')}
                  >
                    {isSyncedInDrill ? `동기화 Lv.${effLevel}` : `Lv.${effLevel}`}
                  </span>
                </div>

                {/* Stars + 6-Segment Mini Bar */}
                <div className="flex items-center gap-1 mt-0.5">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={[
                          'w-3.5 h-3.5',
                          i < selectedState.stars
                            ? 'text-[#e89d0c] fill-[#f5b82e]'
                            : 'text-[#c4a878] fill-[#e5d4b0]',
                        ].join(' ')}
                      />
                    ))}
                  </div>
                  <span className="text-[9.5px] font-black text-[#7d4908] ml-1">
                    {selectedState.stars >= 5 ? 'MAX' : `${starSeg}/6칸`}
                  </span>
                  {isInstructor && (
                    <span className="ml-auto px-1.5 py-0.5 rounded bg-[#f5b82e]/30 border border-[#b87b14] text-[8.5px] font-black text-[#6b3c04]">
                      훈련 교관
                    </span>
                  )}
                </div>

                {/* Power + ATK/DEF/HP pills */}
                <div className="mt-1.5 grid grid-cols-3 gap-1 text-center">
                  <div className="rounded-lg ks-card-inset py-1 px-1">
                    <div className="text-[8px] font-bold text-[#6e4d2e]">공격력</div>
                    <div className="text-[10.5px] font-black text-[#8f1d15] tabular-nums">{formatNum(stats.atk)}</div>
                  </div>
                  <div className="rounded-lg ks-card-inset py-1 px-1">
                    <div className="text-[8px] font-bold text-[#6e4d2e]">방어력</div>
                    <div className="text-[10.5px] font-black text-[#1d5e54] tabular-nums">{formatNum(stats.def)}</div>
                  </div>
                  <div className="rounded-lg ks-card-inset py-1 px-1">
                    <div className="text-[8px] font-bold text-[#6e4d2e]">전투력</div>
                    <div
                      data-testid="hero-power-counter"
                      className="text-[10.5px] font-black text-[#8a4706] tabular-nums"
                    >
                      {formatNum(displayedPower)}
                    </div>
                  </div>
                </div>

                {/* v30 44px+ Quick Level Up (+1 레벨 & +5 레벨 Fast-Level) */}
                {selectedState.unlocked ? (() => {
                  const xpBooks = state.bag.xp_book || 0;
                  const maxAffordable = Math.min(5, Math.floor(xpBooks / 2));
                  const fastLabel = maxAffordable > 0 && maxAffordable < 5 ? `+${maxAffordable} 레벨` : '+5 레벨';
                  return (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="hero-levelup-btn"
                        onClick={() => {
                          onUpgradeHero(selectedDef.id, 'level');
                          if (xpBooks >= 2) triggerPowerPop(Math.max(110, Math.round(stats.power * 0.08)));
                        }}
                        className="flex-1 min-h-[44px] px-2 py-1 rounded-xl ks-btn-green text-[10px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform"
                      >
                        <span className="flex items-center gap-0.5">
                          <ArrowUp className="w-3 h-3 shrink-0" />
                          <span>+1 레벨</span>
                        </span>
                        <span className="text-[8.5px] opacity-90 tabular-nums">서책 2 · 보유 {xpBooks}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="hero-fast-level-btn"
                        onClick={() => {
                          const steps = Math.min(5, Math.floor(xpBooks / 2));
                          if (onUpgradeHeroMultiLevel) {
                            onUpgradeHeroMultiLevel(selectedDef.id, 5);
                          } else {
                            for (let k = 0; k < steps; k += 1) onUpgradeHero(selectedDef.id, 'level');
                          }
                          if (steps > 0) {
                            triggerPowerPop(Math.max(110 * steps, Math.round(stats.power * 0.08 * steps)));
                          }
                        }}
                        className="flex-1 min-h-[44px] px-2 py-1 rounded-xl ks-btn-gold text-[10px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform shadow-md"
                        title="병법 서책으로 한 번에 최대 +5 레벨 고속 승급"
                      >
                        <span className="flex items-center gap-0.5">
                          <Zap className="w-3 h-3 text-[#4a2604] shrink-0" />
                          <span>{fastLabel}</span>
                        </span>
                        <span className="text-[8.5px] opacity-90 tabular-nums">
                          {maxAffordable > 0 ? `서책 ${maxAffordable * 2} 소모` : '서책 10 필요'}
                        </span>
                      </button>
                      {!isInstructor && selectedState.level > 1 && (
                        <button
                          type="button"
                          onClick={() => onResetHeroLevel(selectedDef.id)}
                          className="min-h-[44px] px-2 py-1.5 rounded-xl ks-btn-wood text-[9.5px] font-black flex items-center gap-0.5 cursor-pointer shrink-0 active:scale-95 transition-transform"
                          title="레벨 초기화 (경험치 100% 반환)"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#ffe478]" />
                        </button>
                      )}
                    </div>
                  );
                })() : (
                  <div className="mt-1.5 px-2.5 py-1 rounded-xl ks-card-inset text-[10px] font-black text-[#7d4908] text-center">
                    미보유 명장 · 객관 모집으로 영입하세요
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3 Authentic Kingshot Inner Tabs: 스킬 | 장비 | 승급 */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'skills' as const, label: '스킬 (정벌/원정)', icon: BookOpen },
                { id: 'gear' as const, label: '장비 · 마스터리', icon: Hammer },
                { id: 'star' as const, label: '성급 승급 (6칸)', icon: Star },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = innerTab === t.id;
              return (
                <button
                  key={t.id}
                  data-testid={`heroes-inner-${t.id}`}
                  onClick={() => {
                    sound.tap();
                    setInnerTab(t.id);
                  }}
                  className={[
                    'py-2 px-1.5 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all',
                    active
                      ? 'ks-btn-gold'
                      : 'ks-card text-[#5c3a1e] border border-[#c8a873]',
                  ].join(' ')}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* ============================================================
              INNER TAB 1: 이중 스킬 (정벌 스킬 vs 원정 스킬)
             ============================================================ */}
          {innerTab === 'skills' && (
            <div className="ks-panel rounded-2xl p-2.5 space-y-2">
              {/* Dual Track Toggle + Manual Currency Ribbon */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1 bg-[#e5d2aa] p-1 rounded-xl border border-[#b98d4b] flex-1">
                  <button
                    onClick={() => {
                      sound.tap();
                      setSkillTrack('conquest');
                    }}
                    data-testid="skill-track-conquest"
                    className={[
                      'flex-1 py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer transition-all',
                      skillTrack === 'conquest'
                        ? 'ks-btn-red'
                        : 'text-[#5c3a1e]',
                    ].join(' ')}
                  >
                    정벌 스킬 (5v5)
                  </button>
                  <button
                    onClick={() => {
                      sound.tap();
                      setSkillTrack('expedition');
                    }}
                    data-testid="skill-track-expedition"
                    className={[
                      'flex-1 py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer transition-all',
                      skillTrack === 'expedition'
                        ? 'ks-btn-celadon'
                        : 'text-[#5c3a1e]',
                    ].join(' ')}
                  >
                    원정 스킬 (월드·집결)
                  </button>
                </div>
              </div>

              {/* v33 Skill Currency Ribbon + 1-Tap 44px+ 스킬 일괄 강화 */}
              {(() => {
                const ownedManuals =
                  skillTrack === 'conquest'
                    ? state.bag.conquest_manual || 0
                    : state.bag.expedition_manual || 0;
                const baseLevels = (skillTrack === 'conquest' ? conquestLvs : expeditionLvs).slice() as [number, number, number];
                let simManuals = ownedManuals;
                const simLevels = [...baseLevels] as [number, number, number];
                const touchedSet = new Set<number>();
                let simGained = 0;
                for (let iter = 0; iter < 15; iter++) {
                  let bestIdx = -1;
                  let bestLv = 99;
                  for (let i = 0; i < 3; i++) {
                    const lv = simLevels[i];
                    if (lv < 5 && lv < bestLv && simManuals >= lv * 2) {
                      bestLv = lv;
                      bestIdx = i;
                    }
                  }
                  if (bestIdx === -1) break;
                  simManuals -= simLevels[bestIdx] * 2;
                  simLevels[bestIdx] += 1;
                  touchedSet.add(bestIdx);
                  simGained += 1;
                }
                const estPowerGain = simGained * 180;
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#4a2c14] border border-[#b98d4b] text-[10px] font-black text-[#ffe478]">
                      <span className="flex items-center gap-1 min-w-0 truncate">
                        <BookOpen className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
                        <span className="truncate">
                          {skillTrack === 'conquest'
                            ? '5v5 정벌·경기장 교본'
                            : '월드맵·집결·주둔 교본'}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-[#fff5cc]">
                        보유 {ownedManuals}권
                      </span>
                    </div>

                    {onMaxUpgradeSkills && (
                      <button
                        type="button"
                        data-testid="hero-skill-batch-btn"
                        disabled={!selectedState.unlocked}
                        onClick={() => {
                          const gained = onMaxUpgradeSkills(selectedDef.id, skillTrack);
                          if (gained > 0) {
                            const delta = gained * 180;
                            triggerPowerPop(delta);
                            setSkillFlash({
                              id: Date.now(),
                              indices: Array.from(touchedSet),
                              gainedLevels: gained,
                              powerDelta: delta,
                            });
                            if (skillFlashTimerRef.current) window.clearTimeout(skillFlashTimerRef.current);
                            skillFlashTimerRef.current = window.setTimeout(() => setSkillFlash(null), 2800);
                          }
                        }}
                        className={[
                          'w-full min-h-[44px] py-2 px-3 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all',
                          simGained > 0 && selectedState.unlocked
                            ? 'ks-btn-gold text-[#331a04] shadow-md'
                            : 'bg-[#dfd0b1] text-[#7a5b39] border border-[#bfa06e]',
                        ].join(' ')}
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>
                          스킬 일괄 강화
                          {simGained > 0
                            ? ` (+${simGained}레벨 · 전투력 +${formatNum(estPowerGain)})`
                            : ` (교본 ${ownedManuals}권 보유)`}
                        </span>
                      </button>
                    )}

                    {skillFlash && (
                      <div
                        key={'skill-delta-' + skillFlash.id}
                        data-testid="hero-skill-power-delta"
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#59330b] via-[#7a470e] to-[#59330b] border-2 border-[#ffe270] shadow-md flex items-center justify-between text-[10.5px] font-black text-[#fff5cc] animate-ks-modal-pop"
                      >
                        <span className="flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-[#ffe45e]" />
                          <span>스킬 일괄 강화 완료! (+{skillFlash.gainedLevels}레벨)</span>
                        </span>
                        <span className="text-[#7bf28a] tabular-nums">전투력 +{formatNum(skillFlash.powerDelta)}</span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 3 Skills List with v33 Before → After Scaling Preview */}
              <div className="space-y-2">
                {(skillTrack === 'conquest' ? dualSkills.conquest : dualSkills.expedition).map((sk, idx) => {
                  const sIdx = idx as 0 | 1 | 2;
                  const lv = skillTrack === 'conquest' ? conquestLvs[sIdx] : expeditionLvs[sIdx];
                  const cost = lv * 2;
                  const owned =
                    skillTrack === 'conquest'
                      ? state.bag.conquest_manual || 0
                      : state.bag.expedition_manual || 0;
                  const isMax = lv >= 5;
                  const isFlashing = Boolean(skillFlash && skillFlash.indices.includes(idx));
                  const preview = (() => {
                    if (skillTrack === 'conquest') {
                      if (idx === 0) {
                        const cur = 180 + (lv - 1) * 35;
                        const nxt = 180 + lv * 35;
                        return { label: '피해 계수', cur: `${cur}%`, nxt: `${nxt}%`, delta: '+35%' };
                      }
                      if (idx === 1) {
                        const cur = 100 + (lv - 1) * 18;
                        const nxt = 100 + lv * 18;
                        return { label: '전술 효과', cur: `${cur}%`, nxt: `${nxt}%`, delta: '+18%' };
                      }
                      const cur = 8 + (lv - 1) * 8;
                      const nxt = 8 + lv * 8;
                      return { label: '영웅 능력치', cur: `+${cur}%`, nxt: `+${nxt}%`, delta: '+8%' };
                    } else {
                      if (idx === 0) {
                        const cur = lv * 5;
                        const nxt = (lv + 1) * 5;
                        return { label: '집결 합류', cur: `+${cur}%`, nxt: `+${nxt}%`, delta: '+5%' };
                      }
                      if (idx === 1) {
                        const cur = 6 + (lv - 1) * 6;
                        const nxt = 6 + lv * 6;
                        return { label: '원정 버프', cur: `+${cur}%`, nxt: `+${nxt}%`, delta: '+6%' };
                      }
                      const cur = 5 + (lv - 1) * 5;
                      const nxt = 5 + lv * 5;
                      return { label: '부대 지휘', cur: `+${cur}%`, nxt: `+${nxt}%`, delta: '+5%' };
                    }
                  })();
                  return (
                    <div
                      key={`${skillTrack}_${idx}_${isFlashing ? skillFlash?.id : 'idle'}`}
                      className={[
                        'ks-card rounded-xl p-2.5 border transition-all',
                        sk.isJoiner ? 'border-[#d99b26] ring-1 ring-[#f5b82e]/50' : 'border-[#d6ba86]',
                        isFlashing ? 'animate-ks-forge-flash ring-2 ring-[#ffe066]' : '',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-[#4a2c14] text-[#ffe478] text-[9px] font-black">
                              {idx + 1}스킬 · Lv.{lv}/5
                            </span>
                            <span className="text-[12px] font-black text-[#2d1b0e]">{sk.name}</span>
                            {sk.isJoiner && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#b52a20] border border-[#ffd95e] text-[8.5px] font-black text-[#fff5dc]">
                                ★ 집결 합류 시 적용
                              </span>
                            )}
                          </div>
                          {sk.joinerBadge && (
                            <div className="mt-1 inline-block px-2 py-0.5 rounded-md bg-[#1d7366]/15 border border-[#1d7366]/40 text-[9.5px] font-black text-[#14574d]">
                              합류 효과: {sk.joinerBadge} (현재 +{lv * 5}%)
                            </div>
                          )}
                          {/* v33 Before → After Skill Effect Preview Pill */}
                          <div
                            data-testid={'hero-skill-preview-' + idx}
                            className="mt-1.5 px-2 py-1 rounded-lg bg-[#f2e2be] border border-[#cfb07a] flex items-center flex-wrap gap-1 text-[9.5px] font-black"
                          >
                            {isMax ? (
                              <span className="text-[#196e35]">
                                {preview.label} {preview.cur} · 최고 단계 달성 (Lv.5)
                              </span>
                            ) : (
                              <>
                                <span className="text-[#5a3b1f]">{preview.label}</span>
                                <span className="text-[#3b2412] tabular-nums">{preview.cur}</span>
                                <span className="text-[#a86408]">→</span>
                                <span className="text-[#196e35] tabular-nums">{preview.nxt}</span>
                                <span className="px-1 py-0.2 rounded bg-[#196e35]/15 text-[#145e2c] tabular-nums">
                                  ({preview.delta})
                                </span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] font-bold text-[#63452a] leading-snug">{sk.desc}</p>
                        </div>

                        <button
                          disabled={!selectedState.unlocked || isMax}
                          onClick={() => {
                            onUpgradeHeroSkill(selectedDef.id, skillTrack, sIdx);
                            if (owned >= cost && !isMax) {
                              triggerPowerPop(180);
                              setSkillFlash({ id: Date.now(), indices: [idx], gainedLevels: 1, powerDelta: 180 });
                              if (skillFlashTimerRef.current) window.clearTimeout(skillFlashTimerRef.current);
                              skillFlashTimerRef.current = window.setTimeout(() => setSkillFlash(null), 1800);
                            }
                          }}
                          className={[
                            'min-h-[44px] px-3 py-2 rounded-xl text-[10px] font-black shrink-0 cursor-pointer active:scale-95',
                            isMax
                              ? 'ks-card-inset text-[#248732]'
                              : owned >= cost && selectedState.unlocked
                              ? 'ks-btn-green'
                              : 'bg-[#d8c49e] text-[#7a5b39] border border-[#b98d4b]',
                          ].join(' ')}
                        >
                          {isMax ? '최대' : `강화 (${cost}권)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================
              INNER TAB 2: 4부위 영웅 장비 (일반 강화 + 망치 마스터리) + SSR 전용무기
             ============================================================ */}
          {innerTab === 'gear' && (
            <div className="space-y-2">
              <div className="ks-panel rounded-2xl p-2.5 space-y-2">
                {/* Troop Gear Priority Tip + v27 1-Tap 4-Slot Batch Enhance */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#4a2c14] border border-[#b98d4b] text-[10px] font-black text-[#ffe478]">
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Shield className="w-3.5 h-3.5 text-[#ffe478] shrink-0" />
                    <span className="truncate">{role.gearTip}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[#f5e2bf] tabular-nums shrink-0">
                    <span className="inline-flex items-center gap-0.5"><Wrench className="w-3 h-3 text-[#ffe478]" />{state.bag.gear_parts || 0}</span>
                    <span className="inline-flex items-center gap-0.5"><Hammer className="w-3 h-3 text-[#f5b427]" />{state.bag.forgehammer || 0}</span>
                  </span>
                </div>

                {onBatchUpgradeGear && (() => {
                  let simParts = state.bag.gear_parts || 0;
                  const affordableSlots: HeroGearSlot[] = [];
                  const simSlots = { ...gearSlots };
                  for (const sl of GEAR_SLOTS) {
                    const cur = { ...simSlots[sl] };
                    if (cur.enhLevel >= 100) continue;
                    const cost = 2 + Math.floor(cur.enhLevel / 10);
                    if (simParts >= cost) {
                      simParts -= cost;
                      cur.enhLevel += 1;
                      simSlots[sl] = cur;
                      affordableSlots.push(sl);
                    }
                  }
                  const canBatch = selectedState.unlocked && affordableSlots.length > 0;
                  return (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        data-testid="hero-gear-batch-btn"
                        disabled={!selectedState.unlocked}
                        onClick={() => {
                          playAnvilClang();
                          const nextPreviewState: GameState = {
                            ...state,
                            heroes: {
                              ...state.heroes,
                              [selectedDef.id]: { ...selectedState, gearSlots: simSlots },
                            },
                          };
                          const realDelta = Math.max(
                            0,
                            getHeroStats(selectedDef.id, nextPreviewState).power - stats.power
                          );
                          onBatchUpgradeGear(selectedDef.id);
                          if (affordableSlots.length > 0) {
                            const displayDelta = realDelta > 0 ? realDelta : affordableSlots.length * 140;
                            triggerPowerPop(displayDelta);
                            setForgeFlash({ id: Date.now(), slots: affordableSlots, powerDelta: displayDelta });
                            if (forgeTimerRef.current) window.clearTimeout(forgeTimerRef.current);
                            forgeTimerRef.current = window.setTimeout(() => setForgeFlash(null), 3200);
                          }
                        }}
                        className={[
                          'w-full min-h-[46px] py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-md transition-all',
                          canBatch ? 'ks-btn-gold text-[#2b1504]' : 'ks-btn-green text-[#fffbe8] opacity-85',
                        ].join(' ')}
                      >
                        <Hammer className="w-4 h-4 shrink-0" />
                        <span>
                          4부위 일괄 강화
                          {affordableSlots.length > 0
                            ? ` (${affordableSlots.length}부위 가능 · 부품 ${state.bag.gear_parts || 0}개)`
                            : ` (부품 ${state.bag.gear_parts || 0}개)`}
                        </span>
                      </button>

                      {forgeFlash && (
                        <div
                          key={'forge-delta-' + forgeFlash.id}
                          data-testid="hero-gear-power-delta"
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#59330b] via-[#7a470e] to-[#59330b] border-2 border-[#ffe270] shadow-md flex items-center justify-between text-[11px] font-black text-[#fff5cc] animate-ks-modal-pop"
                        >
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#ffe45e]" />
                            <span>대장간 {forgeFlash.slots.length}부위 일괄 단조 완료!</span>
                          </span>
                          <span className="text-[#ffe45e] tabular-nums game-outline-sm">
                            전투력 +{formatNum(forgeFlash.powerDelta)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 4 Gear Slots Grid (v32 Golden Forge Starburst Flash) */}
                <div className="grid grid-cols-4 gap-1.5">
                  {GEAR_SLOTS.map((slot) => {
                    const meta = HERO_GEAR_SLOT_META[slot];
                    const st = gearSlots[slot];
                    const isSel = selectedGearSlot === slot;
                    const isFlashing = Boolean(forgeFlash && forgeFlash.slots.includes(slot));
                    return (
                      <button
                        key={slot + (isFlashing ? '-' + forgeFlash!.id : '')}
                        data-testid={'hero-gear-slot-' + slot}
                        onClick={() => {
                          sound.tap();
                          setSelectedGearSlot(slot);
                        }}
                        className={[
                          'relative rounded-xl p-1.5 flex flex-col items-center border-2 cursor-pointer transition-all overflow-hidden',
                          isFlashing
                            ? 'bg-[#fff5cc] border-[#ffd43b] animate-ks-forge-flash'
                            : isSel
                            ? 'bg-[#fff7e0] border-[#f5b427] shadow-md scale-[1.03]'
                            : 'ks-card border-[#c8a873]',
                        ].join(' ')}
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#e8d5ad] border border-[#c8a368] flex items-center justify-center"><GearSlotIcon slot={slot} className="w-4 h-4" /></div>
                        <span className="text-[10px] font-black text-[#2d1b0e] mt-1">{meta.name}</span>
                        <span className="text-[8.5px] font-black text-[#248732] tabular-nums">
                          강화 +{st.enhLevel}
                        </span>
                        <span className="text-[8.5px] font-black text-[#b52a20] tabular-nums">
                          단조 Lv.{st.masteryLevel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Slot Dual Upgrade Tracks */}
                <div className="ks-card rounded-xl p-2.5 border border-[#c8a873] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-6 h-6 rounded-md bg-[#e8d5ad] border border-[#c8a368] flex items-center justify-center"><GearSlotIcon slot={selectedGearSlot} className="w-3.5 h-3.5" /></div>
                      <div>
                        <div className="text-[12px] font-black text-[#2d1b0e]">
                          {HERO_GEAR_SLOT_META[selectedGearSlot].name} · {HERO_GEAR_SLOT_META[selectedGearSlot].statLabel}
                        </div>
                        <div className="text-[9.5px] font-bold text-[#7d4908]">
                          {HERO_GEAR_SLOT_META[selectedGearSlot].priorityFor}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Track A: 일반 강화 (+0 -> +100) */}
                  <div className="rounded-xl ks-card-inset p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-black text-[#2d1b0e]">
                        일반 강화 (경험치) · +{activeSlotState.enhLevel} / 100
                      </div>
                      <div className="text-[9.5px] font-bold text-[#63452a]">
                        정벌 + 원정 기본 능력치 +{(activeSlotState.enhLevel * 1.5).toFixed(1)}%
                      </div>
                    </div>
                    <button
                      disabled={!selectedState.unlocked || activeSlotState.enhLevel >= 100}
                      onClick={() => {
                        (playAnvilClang(), onUpgradeHeroGearSlot(selectedDef.id, selectedGearSlot, 'enhance'));
                        triggerPowerPop(120);
                      }}
                      className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black shrink-0 cursor-pointer"
                    >
                      강화 (부품 {2 + Math.floor(activeSlotState.enhLevel / 10)})
                    </button>
                  </div>

                  {/* Track B: 망치 마스터리 (Lv.0 -> Lv.20) */}
                  <div className="rounded-xl bg-[#fff4d4] border border-[#d99b26] p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-black text-[#7d2e08] flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-[#d9382b]" />
                        <span>망치 마스터리 · Lv.{activeSlotState.masteryLevel} / 20</span>
                      </div>
                      <div className="text-[9.5px] font-bold text-[#63452a]">
                        장비 능력치 배율 증폭: <strong className="text-[#b52a20]">+{activeSlotState.masteryLevel * 10}%</strong>
                      </div>
                    </div>
                    <button
                      disabled={!selectedState.unlocked || activeSlotState.masteryLevel >= 20}
                      onClick={() => {
                        (playAnvilClang(), onUpgradeHeroGearSlot(selectedDef.id, selectedGearSlot, 'mastery'));
                        triggerPowerPop(290);
                      }}
                      className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer"
                    >
                      단조 (망치 {(activeSlotState.masteryLevel + 1) * 10})
                    </button>
                  </div>
                </div>
              </div>

              {/* SSR Exclusive Weapon (전용 무기 / 위젯) */}
              {exclusiveWeapon && (
                <div className="ks-panel rounded-2xl p-2.5 border-2 border-[#d9a441]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#b52a20] text-[#fff5dc] text-[8.5px] font-black">
                          SSR 전용무기
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#1d7366] text-[#d6fff5] text-[8.5px] font-black">
                          {exclusiveWeapon.mode}
                        </span>
                      </div>
                      <div className="text-[12px] font-black text-[#2d1b0e] mt-1 flex items-center gap-1">
                        <Gem className="w-3.5 h-3.5 text-[#b52a20] shrink-0" />
                        <span>{exclusiveWeapon.name} (Lv.{exclusiveLv}/10)</span>
                      </div>
                      <div className="text-[10px] font-bold text-[#7d4908]">
                        {exclusiveWeapon.effectDesc}{' '}
                        <strong className="text-[#b52a20]">+{exclusiveLv * exclusiveWeapon.perLevelPct}%</strong>{' '}
                        (보유 석재 {state.bag.exclusive_stone || 0})
                      </div>
                    </div>
                    <button
                      disabled={!selectedState.unlocked || exclusiveLv >= 10}
                      onClick={() => {
                        (playAnvilClang(), onUpgradeExclusiveWeapon(selectedDef.id));
                        triggerPowerPop(340);
                      }}
                      className="px-3 py-2 rounded-xl ks-btn-red text-[10px] font-black shrink-0 cursor-pointer"
                    >
                      {exclusiveLv >= 10 ? '최대' : `강화 (${exclusiveLv + 2}개)`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              INNER TAB 3: 6칸 성급 승급 (★ 1/6 ~ 6/6) + 만능 명장 조각
             ============================================================ */}
          {innerTab === 'star' && (
            <div className="ks-panel rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[12.5px] font-black text-[#2d1b0e]">
                    성급 승급 · 6단계 조각 돌파 ({selectedState.stars}성 → {Math.min(5, selectedState.stars + 1)}성)
                  </div>
                  <div className="text-[10px] font-bold text-[#63452a]">
                    6칸을 모두 채우면 다음 별 등급으로 승급하며 스킬 상한과 능력치가 대폭 상승합니다.
                  </div>
                </div>
              </div>

              {/* v27 6-Segment Golden Ring Breakthrough Visual */}
              <div className="ks-card-inset rounded-xl p-3 flex items-center gap-3">
                <div
                  key={'ring-' + starRingPulse}
                  data-testid="hero-star-ring-vfx"
                  className={'relative w-20 h-20 shrink-0 flex items-center justify-center ' + (starRingPulse > 0 ? 'animate-ks-ring-pulse' : '')}
                >
                  <svg viewBox="0 0 100 100" className="w-20 h-20 -rotate-90">
                    {[0, 1, 2, 3, 4, 5].map((segIdx) => {
                      const filled = selectedState.stars >= 5 || segIdx < starSeg;
                      const circumference = 2 * Math.PI * 38;
                      const segLen = circumference / 6 - 5;
                      const offset = -(segIdx * (circumference / 6));
                      return (
                        <circle
                          key={segIdx}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={filled ? '#f5b427' : '#d2bc93'}
                          strokeWidth={filled ? '8.5' : '6.5'}
                          strokeDasharray={`${segLen} ${circumference - segLen}`}
                          strokeDashoffset={offset}
                          strokeLinecap="round"
                          className="transition-all duration-300"
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Star className="w-6 h-6 text-[#e59a0c] fill-[#ffd95e] drop-shadow" />
                    <span className="text-[10px] font-black text-[#4a2606] leading-none mt-0.5 tabular-nums">
                      {selectedState.stars >= 5 ? '5성' : `${starSeg}/6`}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[10px] font-black text-[#3b2412] mb-1.5">
                  <span>현재 진행도</span>
                  <span className="text-[#8a4706]">
                    {selectedState.stars >= 5 ? '최고 성급 달성 (★★★★★)' : `${starSeg} / 6 칸 완료`}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((segIdx) => {
                    const filled = selectedState.stars >= 5 || segIdx < starSeg;
                    return (
                      <div
                        key={segIdx}
                        className={[
                          'h-6 rounded-lg border-2 flex items-center justify-center text-[9.5px] font-black transition-all',
                          filled
                            ? 'bg-gradient-to-b from-[#ffe270] to-[#d98a0c] border-[#784604] text-[#2e1603] shadow-sm'
                            : 'bg-[#e5d2aa] border-[#b98d4b] text-[#8c6b45]',
                        ].join(' ')}
                      >
                        {filled ? '★' : `${segIdx + 1}/6`}
                      </div>
                    );
                  })}
                </div>
                </div>
              </div>

              {/* Shard Inventory */}
              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-black">
                <div className="ks-card rounded-xl p-2 flex items-center justify-between">
                  <span className="text-[#5c3a1e]">전용 조각</span>
                  <span className="text-[#8a4706] tabular-nums">{selectedState.shards}개</span>
                </div>
                <div className="ks-card rounded-xl p-2 flex items-center justify-between">
                  <span className="text-[#5c3a1e]">만능 조각</span>
                  <span className="text-[#1d7366] tabular-nums">{state.bag.universal_shard || 0}개</span>
                </div>
              </div>

              {/* v31 성급 승급 전→후 능력치 실시간 비교 카드 */}
              {(() => {
                const isMaxStar = selectedState.stars >= 5;
                const nextSeg = starSeg >= 5 ? 0 : starSeg + 1;
                const nextStars = starSeg >= 5 ? Math.min(5, selectedState.stars + 1) : selectedState.stars;
                const nextStateSim = {
                  ...state,
                  heroes: {
                    ...state.heroes,
                    [selectedDef.id]: {
                      ...selectedState,
                      stars: nextStars,
                      starSegments: nextSeg,
                    },
                  },
                };
                const nextStats = isMaxStar ? stats : getHeroStats(selectedDef.id, nextStateSim);
                const dAtk = Math.max(0, nextStats.atk - stats.atk);
                const dDef = Math.max(0, nextStats.def - stats.def);
                const dHp = Math.max(0, nextStats.hp - stats.hp);
                const dPower = Math.max(0, nextStats.power - stats.power);
                const fullNextStarState = {
                  ...state,
                  heroes: {
                    ...state.heroes,
                    [selectedDef.id]: {
                      ...selectedState,
                      stars: Math.min(5, selectedState.stars + 1),
                      starSegments: 0,
                    },
                  },
                };
                const fullNextStarPower = isMaxStar
                  ? stats.power
                  : getHeroStats(selectedDef.id, fullNextStarState).power;
                const fullStarDelta = Math.max(0, fullNextStarPower - stats.power);
                return (
                  <div
                    data-testid="hero-star-stat-preview"
                    className="rounded-xl p-2.5 bg-[#fff8e6] border-2 border-[#c89d58] shadow-inner space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black text-[#4a260a]">
                        {isMaxStar
                          ? '최고 성급 능력치 (★★★★★)'
                          : `돌파 전 → 돌파 후 능력치 (${selectedState.stars}성 ${starSeg}/6 → ${
                              starSeg >= 5 ? `${nextStars}성 달성` : `${nextStars}성 ${nextSeg}/6`
                            })`}
                      </span>
                      {!isMaxStar && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1f7d38] text-[9.5px] font-black text-[#eaffef] shrink-0">
                          전투력 +{formatNum(dPower)}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-lg px-2 py-1.5 bg-[#f7ebd0] border border-[#d6b782]">
                        <div className="text-[9.5px] font-bold text-[#75502c]">공격력</div>
                        <div className="text-[11px] font-black text-[#2e1606] tabular-nums flex items-center gap-1 flex-wrap">
                          <span>{formatNum(stats.atk)}</span>
                          {!isMaxStar && (
                            <>
                              <span className="text-[#9e6c30]">→</span>
                              <span className="text-[#1a7532]">{formatNum(nextStats.atk)}</span>
                              <span className="text-[9.5px] text-[#1a7532]">(+{formatNum(dAtk)})</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg px-2 py-1.5 bg-[#f7ebd0] border border-[#d6b782]">
                        <div className="text-[9.5px] font-bold text-[#75502c]">방어력</div>
                        <div className="text-[11px] font-black text-[#2e1606] tabular-nums flex items-center gap-1 flex-wrap">
                          <span>{formatNum(stats.def)}</span>
                          {!isMaxStar && (
                            <>
                              <span className="text-[#9e6c30]">→</span>
                              <span className="text-[#1a7532]">{formatNum(nextStats.def)}</span>
                              <span className="text-[9.5px] text-[#1a7532]">(+{formatNum(dDef)})</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg px-2 py-1.5 bg-[#f7ebd0] border border-[#d6b782]">
                        <div className="text-[9.5px] font-bold text-[#75502c]">체력</div>
                        <div className="text-[11px] font-black text-[#2e1606] tabular-nums flex items-center gap-1 flex-wrap">
                          <span>{formatNum(stats.hp)}</span>
                          {!isMaxStar && (
                            <>
                              <span className="text-[#9e6c30]">→</span>
                              <span className="text-[#1a7532]">{formatNum(nextStats.hp)}</span>
                              <span className="text-[9.5px] text-[#1a7532]">(+{formatNum(dHp)})</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg px-2 py-1.5 bg-[#fff1c9] border border-[#d99d30]">
                        <div className="text-[9.5px] font-bold text-[#7a4b0b]">총 전투력</div>
                        <div className="text-[11px] font-black text-[#3b1c04] tabular-nums flex items-center gap-1 flex-wrap">
                          <span>{formatNum(stats.power)}</span>
                          {!isMaxStar && (
                            <>
                              <span className="text-[#a86a0e]">→</span>
                              <span className="text-[#b55e06]">{formatNum(nextStats.power)}</span>
                              <span className="text-[9.5px] text-[#1a7532]">(+{formatNum(dPower)})</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isMaxStar && starSeg < 5 && (
                      <div className="text-[9.5px] font-bold text-[#75502c] text-right">
                        {selectedState.stars + 1}성 완전 승급 시 누적 전투력 +{formatNum(fullStarDelta)}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex gap-2">
                <button
                  disabled={!selectedState.unlocked || selectedState.stars >= 5}
                  onClick={() => {
                    onUpgradeStarSegment(selectedDef.id, false);
                    setStarRingPulse((n) => n + 1);
                    triggerPowerPop(240);
                  }}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl ks-btn-gold text-[11px] font-black cursor-pointer"
                >
                  {selectedState.stars >= 5 ? '최고 성급 달성' : `전용 조각 돌파 (${segShardNeed}개)`}
                </button>
                <button
                  disabled={!selectedState.unlocked || selectedState.stars >= 5}
                  onClick={() => {
                    onUpgradeStarSegment(selectedDef.id, true);
                    setStarRingPulse((n) => n + 1);
                    triggerPowerPop(240);
                  }}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl ks-btn-celadon text-[11px] font-black cursor-pointer"
                >
                  만능 조각 합산 돌파
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: 훈련소 (DRILL CAMP — Top 5 Instructors + Free Level Sync)
         ============================================================ */}
      {/* ============================================================
          v25 TAB 3: 영웅 세대 도감 & 고려 역사 인연 버프
         ============================================================ */}
      {topTab === 'codex' && (() => {
        const bondInfo = getHeroBondBonuses(state);
        const collectRatio = Math.round((bondInfo.totalUnlockedHeroes / bondInfo.totalHeroes) * 100);
        return (
          <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2.5 pb-4" data-testid="heroes-codex-panel">
            {/* Collection Progress & Passive Stat Summary */}
            <div className="ks-card rounded-2xl p-3 space-y-2 border-2 border-[#c89649]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[#8a4706]" />
                    <span>고려 명장 도감 수집률</span>
                  </h3>
                  <p className="text-[9.5px] font-bold text-[#6a4420]">
                    보유 명장 및 활성화된 역사 인연 버프가 모든 원정 전투에 자동 적용됩니다
                  </p>
                </div>
                <div className="px-2.5 py-1 rounded-xl bg-[#4a2b13] border border-[#f5b427] text-center shrink-0">
                  <div className="text-[12px] font-black text-[#ffe478] tabular-nums">
                    {bondInfo.totalUnlockedHeroes}/{bondInfo.totalHeroes}
                  </div>
                  <div className="text-[8px] font-bold text-[#f5e2bf]">{collectRatio}%</div>
                </div>
              </div>

              <div className="h-2.5 rounded-full bg-[#4a2b13]/25 border border-[#a97d42] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#d88919] to-[#ffd95e] transition-all"
                  style={{ width: collectRatio + '%' }}
                />
              </div>

              <div className="grid grid-cols-5 gap-1 text-center pt-0.5">
                <div className="ks-card-inset rounded-lg py-1 px-0.5">
                  <div className="text-[8px] font-bold text-[#7c562c]">공격력</div>
                  <div className="text-[10px] font-black text-[#b52a20] tabular-nums">+{bondInfo.atkPct}%</div>
                </div>
                <div className="ks-card-inset rounded-lg py-1 px-0.5">
                  <div className="text-[8px] font-bold text-[#7c562c]">방어력</div>
                  <div className="text-[10px] font-black text-[#1d7366] tabular-nums">+{bondInfo.defPct}%</div>
                </div>
                <div className="ks-card-inset rounded-lg py-1 px-0.5">
                  <div className="text-[8px] font-bold text-[#7c562c]">살상력</div>
                  <div className="text-[10px] font-black text-[#8a4706] tabular-nums">+{bondInfo.lethalityPct}%</div>
                </div>
                <div className="ks-card-inset rounded-lg py-1 px-0.5">
                  <div className="text-[8px] font-bold text-[#7c562c]">체력</div>
                  <div className="text-[10px] font-black text-[#2e6b35] tabular-nums">+{bondInfo.hpPct}%</div>
                </div>
                <div className="ks-card-inset rounded-lg py-1 px-0.5">
                  <div className="text-[8px] font-bold text-[#7c562c]">행군속도</div>
                  <div className="text-[10px] font-black text-[#5c3c92] tabular-nums">+{bondInfo.marchSpeedPct}%</div>
                </div>
              </div>
            </div>

            {/* 5 Historical Goryeo Hero Bonds */}
            <div className="ks-card rounded-2xl p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#b86d0b]" />
                  <span>고려 역사 인연 ({bondInfo.unlockedBondIds.length}/{HERO_BONDS.length} 활성)</span>
                </span>
                <span className="text-[9px] font-bold text-[#7c562c]">영웅 전원 보유 시 자동 활성화</span>
              </div>

              <div className="space-y-1.5">
                {HERO_BONDS.map((bond) => {
                  const ownedCount = bond.heroIds.filter((id) => state.heroes[id]?.unlocked).length;
                  const active = ownedCount === bond.heroIds.length;
                  const statPills: { label: string; cls: string }[] = [];
                  if (bond.bonuses.atkPct) statPills.push({ label: '공격력 +' + bond.bonuses.atkPct + '%', cls: 'bg-[#b52a20]/15 border-[#c94a3c]/60 text-[#9c1f16]' });
                  if (bond.bonuses.defPct) statPills.push({ label: '방어력 +' + bond.bonuses.defPct + '%', cls: 'bg-[#1d7366]/15 border-[#2c8c7d]/60 text-[#14594e]' });
                  if (bond.bonuses.lethalityPct) statPills.push({ label: '치명 피해 +' + bond.bonuses.lethalityPct + '%', cls: 'bg-[#9a5508]/15 border-[#c77c1e]/60 text-[#7d4204]' });
                  if (bond.bonuses.hpPct) statPills.push({ label: '체력 +' + bond.bonuses.hpPct + '%', cls: 'bg-[#267a3e]/15 border-[#3aa357]/60 text-[#1a5c2d]' });
                  if (bond.bonuses.marchSpeedPct) statPills.push({ label: '행군 속도 +' + bond.bonuses.marchSpeedPct + '%', cls: 'bg-[#5c3c92]/15 border-[#825ec2]/60 text-[#482c78]' });
                  if (statPills.length === 0) statPills.push({ label: bond.effectText, cls: 'bg-[#e6d3ad] border-[#b89b6a] text-[#5c3a1d]' });

                  return (
                    <div
                      key={bond.id}
                      data-testid={'hero-bond-' + bond.id}
                      className={[
                        'rounded-2xl p-2.5 border-2 transition-all space-y-2',
                        active
                          ? 'bg-gradient-to-br from-[#fff9e3] via-[#fff2c6] to-[#ffe8a3] border-[#e69d17] shadow-[0_0_16px_rgba(245,180,39,0.42)]'
                          : 'bg-[#f6ebd3] border-[#c6a572]',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[12px] font-black text-[#2d1b0e]">{bond.name}</span>
                            <span
                              data-testid={'hero-bond-status-' + bond.id}
                              className={[
                                'px-2 py-0.5 rounded-full text-[8.5px] font-black shrink-0 inline-flex items-center gap-0.5',
                                active
                                  ? 'bg-gradient-to-r from-[#d48208] to-[#f0b429] text-[#2b1202] border border-[#fff2b2] shadow-[0_0_8px_rgba(240,180,41,0.75)]'
                                  : 'bg-[#e6d5b3] text-[#6a4420] border border-[#bfa06a]',
                              ].join(' ')}
                            >
                              {active ? (
                                <>
                                  <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                  <span>발동 중</span>
                                </>
                              ) : (
                                <span>미달성 ({ownedCount}/{bond.heroIds.length})</span>
                              )}
                            </span>
                          </div>
                          <p className="text-[9.5px] font-bold text-[#664322] mt-0.5 leading-snug">
                            {bond.desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {statPills.map((sp) => (
                          <span
                            key={sp.label}
                            className={[
                              'px-2 py-0.5 rounded-lg border text-[9.5px] font-black',
                              active ? sp.cls : 'bg-[#ead9b7] border-[#c4a673] text-[#6e4c2a]',
                            ].join(' ')}
                          >
                            {sp.label}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {bond.heroIds.map((hid) => {
                          const hDef = HEROES[hid];
                          if (!hDef) return null;
                          const owned = Boolean(state.heroes[hid]?.unlocked);
                          return (
                            <button
                              key={hid}
                              type="button"
                              data-testid={'hero-bond-portrait-' + bond.id + '-' + hid}
                              onClick={() => {
                                sound.tap();
                                setSelectedId(hid);
                                setTopTab('roster');
                              }}
                              className={[
                                'min-h-[44px] flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-xl border-2 cursor-pointer transition-all active:scale-95',
                                owned
                                  ? 'bg-[#fff9ea] border-[#d69c36] shadow-sm hover:border-[#b8760b]'
                                  : 'bg-[#e3d3b3]/75 border-[#b89b6a] opacity-65 grayscale',
                              ].join(' ')}
                            >
                              <div className="relative w-8 h-8 shrink-0">
                                <AssetImg
                                  assetKey={hDef.assetKey}
                                  alt={hDef.name}
                                  className="w-full h-full rounded-lg object-cover object-top border border-[#7b522c]"
                                />
                                {owned && (
                                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#1e8549] border border-[#fffdf5] flex items-center justify-center shadow">
                                    <Check className="w-2.5 h-2.5 text-[#fffdf5] stroke-[3]" />
                                  </span>
                                )}
                              </div>
                              <div className="text-left leading-tight">
                                <div className="text-[10px] font-black text-[#2d1b0e]">{hDef.name}</div>
                                <div className={owned ? 'text-[8px] font-black text-[#1d7a46]' : 'text-[8px] font-bold text-[#7c5c34]'}>
                                  {owned ? '성장 이동' : '미보유'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3-Generation Hero Codex */}
            {HERO_GENERATIONS.map((gen) => {
              const genOwned = gen.heroIds.filter((id) => state.heroes[id]?.unlocked).length;
              return (
                <div key={gen.id} className="ks-card rounded-2xl p-2.5 space-y-2" data-testid={'hero-gen-' + gen.id}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-[#b86d0b] shrink-0" />
                        <span>{gen.name}</span>
                      </div>
                      <div className="text-[9px] font-bold text-[#6a4420] truncate">{gen.subtitle}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#4a2b13] text-[#ffe478] text-[9.5px] font-black shrink-0 tabular-nums">
                      {genOwned}/{gen.heroIds.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {gen.heroIds.map((hid) => {
                      const hDef = HEROES[hid];
                      if (!hDef) return null;
                      const owned = Boolean(state.heroes[hid]?.unlocked);
                      const rarityCls =
                        hDef.rarity === 'SSR'
                          ? 'border-[#f5b427] bg-[#fff5d4]'
                          : hDef.rarity === 'SR'
                          ? 'border-[#9b59b6] bg-[#f5e8ff]'
                          : 'border-[#4a90e2] bg-[#e8f2ff]';
                      return (
                        <button
                          key={hid}
                          type="button"
                          onClick={() => {
                            sound.tap();
                            setSelectedId(hid);
                            setTopTab('roster');
                          }}
                          className={[
                            'rounded-xl p-1 border-2 flex flex-col items-center cursor-pointer transition-transform hover:scale-105',
                            rarityCls,
                            owned ? '' : 'opacity-55 grayscale',
                          ].join(' ')}
                        >
                          <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#5a381e]">
                            <AssetImg
                              assetKey={hDef.assetKey}
                              alt={hDef.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-0 left-0 px-1 rounded-br bg-[#3a1f0b]/90 text-[7px] font-black text-[#ffe478]">
                              {hDef.rarity}
                            </span>
                          </div>
                          <span className="mt-1 text-[8.5px] font-black text-[#2d1b0e] truncate w-full text-center">
                            {hDef.name.replace(' 장군', '').replace('태조 ', '')}
                          </span>
                          <span className="text-[7.5px] font-bold text-[#6a4420]">
                            {owned ? 'Lv.' + (state.heroes[hid]?.level || 1) : '미보유'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {topTab === 'drill' && (() => {
        const lowestInstructorIdx = drillInfo.instructors.reduce(
          (minIdx, cur, idx, arr) => (cur.level <= arr[minIdx].level ? idx : minIdx),
          0
        );
        const unsyncedCandidates = drillCandidates.filter((h) => !drillInfo.slots.includes(h.id));
        const freeSlotsCount = Math.max(0, drillInfo.maxSlots - drillInfo.slots.length);
        const canAutoRegister = freeSlotsCount > 0 && unsyncedCandidates.length > 0;
        const handleAutoRegister = () => {
          if (!canAutoRegister) return;
          sound.victory();
          unsyncedCandidates.slice(0, freeSlotsCount).forEach((h) => {
            onToggleDrillCamp(h.id);
          });
        };
        return (
          <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2.5 pb-4" data-testid="hero-drill-camp-view">
            {/* v35 Warm-Gold 핵심 교관 5인 Showcase */}
            <div className="ks-panel rounded-2xl p-3 border-2 border-[#d49b38] bg-gradient-to-b from-[#fff7e0] to-[#f4e2bc] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-serif-kr text-[13px] font-black text-[#3a1d06] flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-[#c97a0c] shrink-0" />
                    <span className="truncate">핵심 교관 5인 (최저 교관 = 동기화 기준)</span>
                  </h3>
                  <p className="text-[10px] font-bold text-[#6e4924] mt-0.5">
                    교관 5명 중 가장 낮은 레벨이 모든 슬롯 영웅에게 무료 적용됩니다.
                  </p>
                </div>
                <div
                  data-testid="drill-sync-benchmark-badge"
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#1e7c6d] to-[#125248] border-2 border-[#8ef7e1] text-center shrink-0 shadow-md"
                >
                  <div className="text-[8.5px] font-bold text-[#d6fff5] leading-none">동기화 기준</div>
                  <div className="text-[14px] font-black text-[#ffe478] leading-tight mt-0.5 tabular-nums">
                    Lv.{drillInfo.syncLevel}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {drillInfo.instructors.map((inst, idx) => {
                  const def = HEROES[inst.id];
                  if (!def) return null;
                  const isBenchmark = idx === lowestInstructorIdx;
                  return (
                    <div
                      key={inst.id}
                      data-testid={isBenchmark ? 'drill-benchmark-instructor' : undefined}
                      className={
                        'relative rounded-xl p-1 pt-2 flex flex-col items-center border-2 transition-all ' +
                        (isBenchmark
                          ? 'bg-gradient-to-b from-[#d9fbf2] to-[#b5efe1] border-[#1d8a78] ring-2 ring-[#ffe478] shadow-[0_0_12px_rgba(32,168,145,0.45)]'
                          : 'bg-gradient-to-b from-[#fff9eb] to-[#efd9ab] border-[#d49b38]')
                      }
                    >
                      <span
                        className={
                          'absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full text-[7.5px] font-black whitespace-nowrap flex items-center gap-0.5 shadow-sm ' +
                          (isBenchmark
                            ? 'bg-[#125b4f] text-[#ffe478] border border-[#8ef7e1]'
                            : 'bg-[#5c300a] text-[#ffe478] border border-[#ffd95e]')
                        }
                      >
                        <Crown className="w-2.5 h-2.5" />
                        {isBenchmark ? '기준' : `${idx + 1}위`}
                      </span>
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden border-2 border-[#6e4520] mt-0.5">
                        <AssetImg assetKey={def.assetKey} alt={def.name} className="w-full h-full object-cover object-top" />
                        <span className="absolute bottom-0 right-0 px-1 bg-[#3a1d08]/95 text-[8px] font-black text-[#ffe478] rounded-tl tabular-nums">
                          Lv.{inst.level}
                        </span>
                      </div>
                      <span className="text-[8.5px] font-black text-[#2d1b0e] truncate w-full text-center mt-0.5">
                        {def.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* v35 Celadon Synced Slots + 44px+ 1-Tap 자동 등록 / 슬롯 해제 */}
            <div className="ks-panel rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-serif-kr text-[12.5px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#1d7366] shrink-0" />
                    <span>동기화 슬롯 ({drillInfo.slots.length} / {drillInfo.maxSlots})</span>
                  </h4>
                  <p className="text-[9.5px] font-bold text-[#63452a]">
                    경험치 0 · 배치 즉시 Lv.{drillInfo.syncLevel} 동기화 적용
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="drill-auto-register-btn"
                  disabled={!canAutoRegister}
                  onClick={handleAutoRegister}
                  className={
                    'min-h-[44px] px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 flex items-center gap-1 cursor-pointer active:scale-95 transition-transform ' +
                    (canAutoRegister ? 'ks-btn-celadon' : 'bg-[#d5c3a1] text-[#7c6343] cursor-not-allowed')
                  }
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{canAutoRegister ? '자동 등록' : drillInfo.slots.length >= drillInfo.maxSlots ? '슬롯 만석' : '등록 완료'}</span>
                </button>
              </div>

              {drillCandidates.length === 0 ? (
                <div className="ks-card-inset rounded-xl p-3.5 text-center text-[10.5px] font-bold text-[#63452a]">
                  추가 영웅을 객관에서 모집하면 무료로 Lv.{drillInfo.syncLevel}까지 즉시 동기화할 수 있습니다.
                </div>
              ) : (
                <div className="space-y-2">
                  {drillCandidates.map((h) => {
                    const hs = state.heroes[h.id];
                    const inDrill = drillInfo.slots.includes(h.id);
                    const effLv = getEffectiveHeroLevel(h.id, state);
                    const levelGain = Math.max(0, drillInfo.syncLevel - hs.level);
                    return (
                      <div
                        key={h.id}
                        data-testid={'drill-slot-card-' + h.id}
                        className={
                          'rounded-2xl p-2.5 flex items-center justify-between gap-2 border-2 transition-all ' +
                          (inDrill
                            ? 'bg-gradient-to-r from-[#e3faf4] to-[#f4fdfb] border-[#269381] shadow-[0_0_12px_rgba(38,147,129,0.28)]'
                            : 'ks-card border-[#c8a873]')
                        }
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={
                              'w-11 h-11 rounded-xl overflow-hidden border-2 shrink-0 ' +
                              (inDrill ? 'border-[#1d8a78]' : 'border-[#6e4520]')
                            }
                          >
                            <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover object-top" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12px] font-black text-[#2d1b0e] flex items-center gap-1.5 flex-wrap">
                              <span>{h.name}</span>
                              {inDrill && (
                                <span
                                  data-testid={'drill-synced-badge-' + h.id}
                                  className="px-2 py-0.5 rounded-full bg-[#166e60] border border-[#7bf2d8] text-[#e6fff9] text-[9px] font-black"
                                >
                                  Lv.{effLv} 동기화 적용 중
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold text-[#63452a] mt-0.5 tabular-nums">
                              고유 Lv.{hs.level} → Lv.{drillInfo.syncLevel}
                              {levelGain > 0 && (
                                <span className="text-[#166e60] font-black ml-1">(+{levelGain} 무료 상승)</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {hs.level > 1 && (
                            <button
                              type="button"
                              onClick={() => onResetHeroLevel(h.id)}
                              className="min-h-[44px] px-2.5 py-1.5 rounded-xl ks-btn-wood text-[10px] font-black text-[#ffe478] cursor-pointer"
                              title="경험치 서책 100% 반환"
                            >
                              초기화
                            </button>
                          )}
                          <button
                            type="button"
                            data-testid={'drill-toggle-btn-' + h.id}
                            onClick={() => onToggleDrillCamp(h.id)}
                            className={[
                              'min-h-[44px] px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer active:scale-95 transition-transform',
                              inDrill ? 'ks-btn-red' : 'ks-btn-green',
                            ].join(' ')}
                          >
                            {inDrill ? '슬롯 해제' : '자동 등록'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
