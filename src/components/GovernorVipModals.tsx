import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, Crown, Gift, HeartPulse, KeyRound, Landmark, Lock, Package, Shield, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import {
  CASTLE_SKINS,
  GOVERNOR_GEAR_DEFS,
  VIP_TIERS,
  STOREHOUSE_SUPPLY_MILESTONES,
  formatSec,
  computePowerBreakdown,
  formatNum,
  getBuiltCount,
  getGovernorCharmCost,
  getGovernorGearTierInfo,
  getTotalPetPower,
} from '../data/gameData';
import type { CastleSkinId, GameState, GovernorGearSlot } from '../types';
import { AssetImg } from './AssetImg';
import { BagItemIcon, CharmGemSvg, GovernorGearSvg, RARITY_FRAME_STYLE } from './KingshotIcons';
import { sound } from '../engine/sound';
import { playWoodClick } from '../utils/sound';

const TROOP_BADGE_STYLE: Record<'infantry' | 'cavalry' | 'archer', string> = {
  infantry: 'bg-[#2c6cb0] text-[#eef7ff]',
  cavalry: 'bg-[#b8521c] text-[#fff4ea]',
  archer: 'bg-[#248732] text-[#effff2]',
};

/* ================= GOVERNOR PROFILE MODAL ================= */
export const GovernorProfileModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onUpgradeGear: (slot: GovernorGearSlot) => void;
  onUpgradeCharm: (slot: GovernorGearSlot, charmIndex: 0 | 1 | 2) => void;
  onOpenVip: () => void;
  onOpenRankings: () => void;
  onOpenTruegold?: () => void;
  onClaimDailySupply?: () => void;
  onUnlockOrEquipCastleSkin: (skinId: CastleSkinId) => void;
}> = ({ state, onClose, onUpgradeGear, onUpgradeCharm, onOpenVip, onOpenRankings, onOpenTruegold, onClaimDailySupply, onUnlockOrEquipCastleSkin }) => {
  const [supplyFlashKey, setSupplyFlashKey] = useState(0);
  const [supplyClaimedLocal, setSupplyClaimedLocal] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'gear' | 'skins'>('gear');
  const [selectedSlot, setSelectedSlot] = useState<GovernorGearSlot>('armor');
  const unlockedSkins = state.unlockedCastleSkins || ['manwoldae'];
  const activeSkinId = state.activeCastleSkin || 'manwoldae';
  const pb = computePowerBreakdown(state);
  const petPower = getTotalPetPower(state);
  const curVipTier = VIP_TIERS.find((t) => t.level === state.vipLevel) || VIP_TIERS[0];
  const isSupplyClaimed = !!state.vipDailyChestClaimed || supplyClaimedLocal;
  const powerPillars = [
    { id: 'buildings', label: '건물', value: pb.buildings, color: 'from-[#e69a28] to-[#f7cf54]', dot: 'bg-[#f5b427]' },
    { id: 'heroes', label: '영웅', value: pb.heroes, color: 'from-[#d94538] to-[#f5785e]', dot: 'bg-[#e64c3c]' },
    { id: 'troops', label: '병력', value: pb.troops, color: 'from-[#2c75c4] to-[#5ea8f5]', dot: 'bg-[#3b8ce0]' },
    { id: 'tech', label: '연맹 과학', value: pb.tech, color: 'from-[#248732] to-[#5bd96e]', dot: 'bg-[#34ad45]' },
    { id: 'pets', label: '고려 영수', value: petPower > 0 ? petPower : pb.gear, color: 'from-[#7d3cb5] to-[#b573eb]', dot: 'bg-[#934cd1]' },
  ];
  const maxBar = Math.max(1, ...powerPillars.map((p) => p.value));
  const gearMap = state.governorGear || { helm: 2, necklace: 1, ring: 1, sword: 2, armor: 3, belt: 1 };
  const charmsMap = state.governorCharms || {
    helm: [1, 1, 1],
    necklace: [1, 1, 1],
    ring: [1, 1, 1],
    sword: [1, 1, 1],
    armor: [2, 1, 1],
    belt: [1, 1, 1],
  };
  const builtCount = getBuiltCount(state);

  const selectedDef = GOVERNOR_GEAR_DEFS.find((g) => g.slot === selectedSlot) || GOVERNOR_GEAR_DEFS[0];
  const selectedLv = gearMap[selectedDef.slot] || 1;
  const selectedTier = getGovernorGearTierInfo(selectedLv);
  const nextTier = selectedLv < 10 ? getGovernorGearTierInfo(selectedLv + 1) : null;
  const selectedRarity = RARITY_FRAME_STYLE[selectedTier.rarity];
  const selectedCharms: [number, number, number] = charmsMap[selectedDef.slot] || [1, 1, 1];

  const silkOwned = state.bag.silk || 0;
  const alloyOwned = state.bag.alloy || 0;
  const designOwned = state.bag.charm_design || 0;
  const guideOwned = state.bag.charm_guide || 0;
  const canUpgradeSelectedGear =
    selectedLv < 10 && silkOwned >= selectedTier.silkCost && alloyOwned >= selectedTier.alloyCost;

  return (
    <div
      className="absolute inset-0 z-50 bg-[#261408]/75 flex items-center justify-center p-2.5 animate-fade-up"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="governor-profile-modal"
        className="w-full max-w-[388px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[89dvh]"
      >
        {/* Carved Oak Modal Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#ffd95e]" />
            <span className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm">
              성주 프로필 · 종합 전투력 상세
            </span>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Governor Portrait + Identity Card */}
          <div className="ks-card rounded-2xl p-2.5 flex items-center gap-3">
            <div className="relative w-15 h-15 rounded-2xl overflow-hidden border-2 border-[#d4890d] bg-[#4a2b13] shadow-md shrink-0">
              <AssetImg assetKey="hero_gang_gamchan" alt="개경 성주" className="w-full h-full object-cover" />
              <span className="absolute bottom-0 right-0 px-1.5 py-0.5 bg-[#3a1d08] text-[8.5px] font-black text-[#ffe078] rounded-tl-md border-t border-l border-[#ffd95e]">
                관아 Lv.{state.buildings.gwana.level}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-serif-kr text-[14.5px] font-black text-[#2d1b0e] truncate">
                  {state.lordName}
                </span>
                <button
                  onClick={() => {
                    sound.tap();
                    onOpenVip();
                  }}
                  className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[9.5px] font-black text-[#2e1603] cursor-pointer"
                >
                  VIP {state.vipLevel}
                </button>
              </div>
              <div className="text-[10px] font-bold text-[#7d5125] mt-0.5 truncate">
                {state.alliance.name} · 영지 시설 {builtCount}개 가동
              </div>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ks-res-pill">
                  <AssetImg assetKey="icon_power" alt="총 전투력" className="w-3.5 h-3.5 object-contain" />
                  <span className="text-[11.5px] font-black text-[#ffe68a] game-outline-sm tabular-nums" data-testid="governor-total-power">
                    총 전투력 {formatNum(pb.total)}
                  </span>
                </div>
                <button
                  data-testid="governor-open-rankings"
                  onClick={() => {
                    sound.tap();
                    onOpenRankings();
                  }}
                  className="px-2 py-0.5 rounded-lg ks-btn-gold text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trophy className="w-3 h-3 text-[#4a2604]" />
                  <span>순위표</span>
                </button>
                {onOpenTruegold && (
                  <button
                    data-testid="governor-open-truegold"
                    onClick={() => {
                      sound.tap();
                      onOpenTruegold();
                    }}
                    className="px-2 py-0.5 rounded-lg bg-gradient-to-b from-[#fff09a] to-[#d4890d] border border-[#6e3f04] text-[#2e1603] text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#5c3004]" />
                    <span>진금 승급</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* v38 5-Pillar Combat Power Breakdown Card */}
          <div data-testid="governor-power-breakdown" className="ks-card rounded-2xl p-3 space-y-2 border-2 border-[#c8a873]">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11.5px] font-black text-[#7d3f04] flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-[#b56a0e]" />
                <span>종합 전투력 5대 구성</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#4a2b13] text-[#ffe478] text-[10px] font-black tabular-nums">
                총 {formatNum(pb.total)}
              </span>
            </div>

            <div className="space-y-1.5">
              {powerPillars.map((row) => {
                const pct = pb.total > 0 ? Math.round((row.value / pb.total) * 100) : 0;
                return (
                  <div key={row.id} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-[#4a2b13]">
                      <span className="flex items-center gap-1.5">
                        <span className={'w-2 h-2 rounded-full ' + row.dot} />
                        <span>{row.label}</span>
                      </span>
                      <span className="tabular-nums">
                        {formatNum(row.value)}{' '}
                        <span className="text-[9px] font-bold text-[#7d5125]">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full ks-card-inset overflow-hidden p-[1px]">
                      <div
                        className={'h-full rounded-full bg-gradient-to-r transition-all duration-300 ' + row.color}
                        style={{ width: Math.max(8, Math.round((row.value / maxBar) * 100)) + '%' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* v38 Active Lord Benefit Summary + 1-Tap 44px+ Daily Supply */}
          <div
            key={supplyFlashKey}
            data-testid="governor-daily-supply-card"
            className={[
              'ks-card rounded-2xl p-3 border-2 space-y-2 transition-all',
              supplyFlashKey > 0 ? 'animate-ks-forge-flash border-[#ffd95e] ring-2 ring-[#ffe478]' : 'border-[#c8a873]',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#ffd95e] to-[#c47a0b] border-2 border-[#fff3bd] flex items-center justify-center shrink-0 shadow">
                  <Crown className="w-4.5 h-4.5 text-[#3a1d06]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-black text-[#2d1b0e] truncate">
                    왕실 성주 특전 · VIP {state.vipLevel}
                  </div>
                  <div className="text-[9.5px] font-bold text-[#63452a] truncate">
                    건설 가속 +{curVipTier.buildSpeedPct}% · 부대 공격 +{curVipTier.combatAtkPct}% · 일일 왕실 보급
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  onOpenVip();
                }}
                className="px-2 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black text-[#ffe478] shrink-0 cursor-pointer"
              >
                특전 상세
              </button>
            </div>

            <button
              type="button"
              data-testid="governor-daily-supply-btn"
              disabled={isSupplyClaimed}
              onClick={() => {
                if (isSupplyClaimed) return;
                sound.upgrade();
                onClaimDailySupply?.();
                setSupplyClaimedLocal(true);
                setSupplyFlashKey((k) => k + 1);
              }}
              className={[
                'w-full min-h-[44px] px-3 py-2 rounded-xl text-[12px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform',
                isSupplyClaimed
                  ? 'ks-card-inset text-[#248732] border border-[#88c990]'
                  : 'ks-btn-gold text-[#361c04]',
              ].join(' ')}
            >
              {isSupplyClaimed ? (
                <>
                  <Check className="w-4 h-4 text-[#248732] shrink-0" />
                  <span>오늘의 일일 성주 보급 수령 완료!</span>
                </>
              ) : (
                <>
                  <Gift className="w-4 h-4 text-[#4a2604] shrink-0" />
                  <span>일일 성주 보급 수령 (은병 · 가속령 · 자원)</span>
                </>
              )}
            </button>
          </div>

          {/* v20 2-Tab Switch: 성주 장비 | 성채 외형 */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#4a2b13] border-2 border-[#7d5125]">
            <button
              data-testid="gov-tab-gear"
              onClick={() => {
                playWoodClick();
                setActiveSubTab('gear');
              }}
              className={[
                'py-1.5 rounded-lg text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all',
                activeSubTab === 'gear'
                  ? 'ks-btn-gold text-[#361c04]'
                  : 'text-[#f2ddb6] hover:bg-[#5e3819]',
              ].join(' ')}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>성주 장비</span>
            </button>
            <button
              data-testid="gov-tab-skins"
              onClick={() => {
                playWoodClick();
                setActiveSubTab('skins');
              }}
              className={[
                'py-1.5 rounded-lg text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all',
                activeSubTab === 'skins'
                  ? 'ks-btn-gold text-[#361c04]'
                  : 'text-[#f2ddb6] hover:bg-[#5e3819]',
              ].join(' ')}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>성채 외형</span>
            </button>
          </div>

          {activeSubTab === 'skins' ? (
            <div className="space-y-2.5" data-testid="castle-skins-panel">
              <div className="ks-card rounded-2xl p-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[11.5px] font-black text-[#7d3f04] flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-[#b56a0e]" />
                    <span>개경 성채 외형 (관아 스킨)</span>
                  </div>
                  <div className="text-[9.5px] font-bold text-[#63452a] mt-0.5">
                    성채 외형 장착 시 영지 관아에 광휘 링과 부대 전투력 버프가 즉시 적용됩니다.
                  </div>
                </div>
                <div className="px-2 py-1 rounded-lg ks-res-pill flex items-center gap-1 shrink-0">
                  <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
                  <span className="text-[10.5px] font-black text-[#ffe68a] tabular-nums">
                    {formatNum(state.resources.eunbyeong)}
                  </span>
                </div>
              </div>

              {CASTLE_SKINS.map((skin) => {
                const isUnlocked = unlockedSkins.includes(skin.id);
                const isActive = activeSkinId === skin.id;
                const canAfford = state.resources.eunbyeong >= skin.costEunbyeong;
                return (
                  <div
                    key={skin.id}
                    data-testid={'castle-skin-card-' + skin.id}
                    className={[
                      'ks-card rounded-2xl p-3 border-2 transition-all',
                      isActive ? 'border-[#d4890d] ring-2 ring-[#ffe078]/80' : 'border-[#c8a873]',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-3">
                      {/* Visual Castle Preview with Aura Ring */}
                      <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-b from-[#3d2511] to-[#241307] border-2 border-[#b58246] flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                        {skin.buffPercent > 0 && (
                          <div
                            className="absolute left-1/2 top-1/2 w-14 h-10 rounded-full animate-ks-skin-aura"
                            style={{
                              background: `radial-gradient(ellipse at center, ${skin.auraColor} 0%, rgba(0,0,0,0) 72%)`,
                              border: `2px solid ${skin.ringColor}`,
                              boxShadow: `0 0 12px ${skin.auraColor}`,
                            }}
                          />
                        )}
                        <AssetImg
                          assetKey="building_town_center"
                          alt={skin.name}
                          className="relative z-10 w-13 h-13 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-serif-kr text-[13px] font-black text-[#2d1b0e]">
                            {skin.name}
                          </span>
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#248732] text-white text-[8.5px] font-black inline-flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" />
                              장착 중
                            </span>
                          )}
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#fff1c9] border border-[#d4890d]/70 text-[9.5px] font-black text-[#8a4706]">
                          <Sparkles className="w-3 h-3 text-[#c87b0b]" />
                          <span>{skin.buffLabel}</span>
                        </div>
                        <p className="text-[9.5px] font-bold text-[#63452a] mt-1 leading-snug">
                          {skin.desc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-[#d9be8d] flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-black text-[#7d5125]">
                        {isUnlocked ? '보유 중인 성채 외형' : `은병 ${skin.costEunbyeong}으로 영구 해금`}
                      </span>
                      <button
                        data-testid={'castle-skin-btn-' + skin.id}
                        disabled={isActive || (!isUnlocked && !canAfford)}
                        onClick={() => onUnlockOrEquipCastleSkin(skin.id)}
                        className={[
                          'px-3 py-1.5 rounded-xl text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0',
                          isActive
                            ? 'bg-[#dfd0b2] text-[#7a6345] border border-[#b09468]'
                            : isUnlocked
                            ? 'ks-btn-green'
                            : canAfford
                            ? 'ks-btn-gold text-[#361c04]'
                            : 'bg-[#dfd0b2] text-[#856d4f] border border-[#b09468]',
                        ].join(' ')}
                      >
                        {isActive ? (
                          <span>장착 중</span>
                        ) : isUnlocked ? (
                          <span>외형 장착</span>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>은병 {skin.costEunbyeong} 해금</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
          {/* 6-Slot Kingshot Governor Gear Grid (관모 · 호부 · 반지 · 시계 · 도포 · 바지) */}
          <div className="ks-card rounded-2xl p-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[11.5px] font-black text-[#7d3f04] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#b56a0e]" />
                <span>성주 장비 6부위 (부위 탭하여 승급·보석)</span>
              </div>
              <span className="text-[9.5px] font-black text-[#248732] tabular-nums">
                장비 전투력 {formatNum(pb.gear)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {GOVERNOR_GEAR_DEFS.map((g) => {
                const lv = gearMap[g.slot] || 1;
                const tier = getGovernorGearTierInfo(lv);
                const rf = RARITY_FRAME_STYLE[tier.rarity];
                const charms = charmsMap[g.slot] || [1, 1, 1];
                const isSelected = selectedSlot === g.slot;
                return (
                  <button
                    key={g.slot}
                    data-testid={`gov-gear-slot-${g.slot}`}
                    onClick={() => {
                      sound.tap();
                      setSelectedSlot(g.slot);
                    }}
                    className={[
                      'relative rounded-xl p-1.5 flex flex-col items-center border-2 bg-gradient-to-b transition-all cursor-pointer',
                      rf.border,
                      rf.bg,
                      rf.glow,
                      isSelected ? 'ring-2 ring-[#ffe078] scale-[1.03] z-10' : 'opacity-95 hover:opacity-100',
                    ].join(' ')}
                  >
                    <div className="w-full flex items-center justify-between gap-0.5 mb-0.5">
                      <span className={`px-1 py-0.5 rounded text-[8px] font-black leading-none ${TROOP_BADGE_STYLE[g.troopType]}`}>
                        {g.troopLabel}
                      </span>
                      <span className={`px-1 py-0.5 rounded text-[8px] font-black leading-none ${rf.badgeBg} ${rf.badgeText}`}>
                        {tier.tierLabel}
                      </span>
                    </div>

                    <GovernorGearSvg slot={g.slot} className="w-9 h-9 drop-shadow-sm my-0.5" />

                    <div className="text-[10.5px] font-black text-[#2d1b0e] leading-tight">
                      {g.subtitle}
                    </div>

                    {/* 3 Mini Charm Gem Indicators */}
                    <div className="mt-1 flex items-center gap-1">
                      {charms.map((cLv, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#3a1f0b]/85 text-[7.5px] font-black text-[#ffe68a] leading-none tabular-nums"
                        >
                          <CharmGemSvg level={cLv} className="w-2.5 h-2.5" />
                          {cLv}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Selected Gear Detail Card: Track 1 (승급) + Track 2 (보석 3칸) */}
          <div className="ks-card rounded-2xl p-3 border-2 border-[#b58246] space-y-2.5" data-testid="gov-gear-detail">
            {/* Selected Piece Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#d9be8d]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-xl border-2 bg-gradient-to-b flex items-center justify-center shrink-0 ${selectedRarity.border} ${selectedRarity.bg} ${selectedRarity.glow}`}
                >
                  <GovernorGearSvg slot={selectedDef.slot} className="w-9 h-9 drop-shadow" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-serif-kr text-[13.5px] font-black text-[#2d1b0e]">
                      {selectedDef.name}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${selectedRarity.badgeBg} ${selectedRarity.badgeText}`}>
                      {selectedTier.tierLabel}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${TROOP_BADGE_STYLE[selectedDef.troopType]}`}>
                      {selectedDef.troopLabel} 전용
                    </span>
                  </div>
                  <div className="text-[10.5px] font-extrabold text-[#248732] mt-0.5">
                    {selectedDef.troopLabel} 공격력 +{selectedTier.atkDefPct}% · 방어력 +{selectedTier.atkDefPct}%
                  </div>
                </div>
              </div>
            </div>

            {/* Track 1: 성주 장비 승급 (비단 · 공예 합금) */}
            <div className="ks-card-inset rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[#7d3f04]">
                  1. 성주 장비 승급
                </span>
                {nextTier ? (
                  <span className="text-[10px] font-black text-[#248732]">
                    {selectedTier.tierLabel} → {nextTier.tierLabel} (공·방 +{nextTier.atkDefPct}%)
                  </span>
                ) : (
                  <span className="text-[10px] font-black text-[#b52a20]">최고 등급 달성</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#fff5dc] border border-[#c8a873]">
                    <BagItemIcon itemId="silk" alt="비단" className="w-4 h-4" />
                    <span className={`text-[10px] font-black tabular-nums ${silkOwned >= selectedTier.silkCost ? 'text-[#2d1b0e]' : 'text-[#b52a20]'}`}>
                      비단 {silkOwned}/{selectedTier.silkCost}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#fff5dc] border border-[#c8a873]">
                    <BagItemIcon itemId="alloy" alt="공예 합금" className="w-4 h-4" />
                    <span className={`text-[10px] font-black tabular-nums ${alloyOwned >= selectedTier.alloyCost ? 'text-[#2d1b0e]' : 'text-[#b52a20]'}`}>
                      합금 {alloyOwned}/{selectedTier.alloyCost}
                    </span>
                  </div>
                </div>

                <button
                  data-testid="gov-gear-upgrade-btn"
                  disabled={!canUpgradeSelectedGear}
                  onClick={() => onUpgradeGear(selectedDef.slot)}
                  className={[
                    'px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 cursor-pointer',
                    canUpgradeSelectedGear ? 'ks-btn-green' : 'bg-[#d4c09b] text-[#7a6345] border border-[#b09468]',
                  ].join(' ')}
                >
                  {selectedLv >= 10 ? '최고 등급' : '장비 승급'}
                </button>
              </div>
            </div>

            {/* Track 2: 성주 보석 3칸 (Lv.1~5, 보석 도면 · 보석 안내서) */}
            <div className="ks-card-inset rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-[#7d3f04]">
                  2. 성주 보석 3칸 ({selectedDef.troopLabel} 파괴력·체력)
                </span>
                <div className="flex items-center gap-1.5 text-[9.5px] font-black text-[#5c3a1e] tabular-nums">
                  <span>도면 {designOwned}</span>
                  <span>·</span>
                  <span>안내서 {guideOwned}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {selectedCharms.map((cLv, idx) => {
                  const charmIdx = idx as 0 | 1 | 2;
                  const info = getGovernorCharmCost(cLv);
                  const canUp = cLv < 5 && designOwned >= info.design && guideOwned >= info.guide;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#fff8e8] border border-[#c8a873] p-1.5 flex flex-col items-center text-center gap-1"
                    >
                      <div className="flex items-center gap-1">
                        <CharmGemSvg level={cLv} className="w-5 h-5" />
                        <span className="text-[10px] font-black text-[#2d1b0e]">Lv.{cLv}</span>
                      </div>
                      <div className="text-[8.5px] font-extrabold text-[#248732] leading-tight">
                        파괴·체력 +{info.lethalityPct}%
                      </div>
                      <div className="text-[8px] font-bold text-[#63452a] tabular-nums">
                        {cLv >= 5 ? '최대' : `도면${info.design}·안내${info.guide}`}
                      </div>
                      <button
                        data-testid={`gov-charm-upgrade-${idx}`}
                        disabled={!canUp}
                        onClick={() => onUpgradeCharm(selectedDef.slot, charmIdx)}
                        className={[
                          'w-full py-1 rounded-lg text-[9.5px] font-black cursor-pointer',
                          canUp ? 'ks-btn-gold text-[#361c04]' : 'bg-[#dfd0b2] text-[#856d4f]',
                        ].join(' ')}
                      >
                        {cLv >= 5 ? '최고' : '보석 강화'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

            </>
          )}
        </div>
      </div>
    </div>
  );
};
/* ================= VIP 1~12 MODAL ================= */
interface VipModalProps {
  state: GameState;
  onClose: () => void;
  onClaimDailyChest: () => void;
  onClaimVipPoints: (mode: 'free' | 'eunbyeong') => void;
}

export const VipModal: React.FC<VipModalProps> = ({
  state,
  onClose,
  onClaimDailyChest,
  onClaimVipPoints,
}) => {
  const [viewLevel, setViewLevel] = useState(state.vipLevel);
  const curTier = VIP_TIERS.find((t) => t.level === state.vipLevel) || VIP_TIERS[0];
  const nextTier = VIP_TIERS.find((t) => t.level === state.vipLevel + 1);
  const viewTier = VIP_TIERS.find((t) => t.level === viewLevel) || VIP_TIERS[0];
  const vipPts = state.vipPoints ?? 650;
  const nextReq = nextTier ? nextTier.reqPoints : curTier.reqPoints;
  const curReq = curTier.reqPoints;
  const pct = nextTier
    ? Math.min(100, Math.max(0, Math.round(((vipPts - curReq) / Math.max(1, nextReq - curReq)) * 100)))
    : 100;

  return (
    <div
      className="absolute inset-0 z-50 bg-[#261408]/75 flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak & Royal Gold Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#ffd95e]" />
            <span className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm">
              왕실 VIP 특전 (1~12)
            </span>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Current VIP Crest & Progress Bar */}
          <div className="ks-card rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#ffd95e] via-[#e8a01c] to-[#9e5b07] border-2 border-[#fff3bd] shadow-md flex flex-col items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 text-[#3a1d06]" />
                  <span className="text-[11px] font-black text-[#2d1402] leading-none">VIP {state.vipLevel}</span>
                </div>
                <div>
                  <div className="text-[12.5px] font-black text-[#2d1b0e]">현재 등급: VIP {state.vipLevel}</div>
                  <div className="text-[10px] font-bold text-[#63452a] tabular-nums">
                    {nextTier
                      ? '다음 VIP ' + nextTier.level + '까지 ' + Math.max(0, nextReq - vipPts).toLocaleString() + '점'
                      : '최고 VIP 등급 달성!'}
                  </div>
                </div>
              </div>
              <span className="text-[10.5px] font-black text-[#944d06] tabular-nums">
                {vipPts.toLocaleString()} / {nextReq.toLocaleString()}
              </span>
            </div>

            <div className="mt-2.5 h-3 rounded-full ks-card-inset overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#f5b427] to-[#ffd95e] transition-all duration-300"
                style={{ width: Math.max(8, pct) + '%' }}
              />
            </div>

            {/* Daily Free VIP Points (+100) + Eunbyeong Boost */}
            <div className="mt-2.5 grid grid-cols-1 gap-1.5">
              <button
                data-testid="vip-claim-free-points"
                disabled={!!state.vipDailyPointsClaimed}
                onClick={() => onClaimVipPoints('free')}
                className={[
                  'w-full py-2 px-2.5 rounded-xl text-[11.5px] flex items-center justify-center gap-1.5 cursor-pointer',
                  state.vipDailyPointsClaimed ? 'ks-card-inset text-[#8c7253] font-bold' : 'ks-btn-gold',
                ].join(' ')}
              >
                {state.vipDailyPointsClaimed ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>일일 VIP 점수 수령 완료</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>일일 VIP 점수 무료 수령 (+100)</span>
                  </>
                )}
              </button>
              <button
                data-testid="vip-buy-points"
                onClick={() => onClaimVipPoints('eunbyeong')}
                className="w-full py-1.5 px-2.5 rounded-xl ks-btn-wood text-[10.5px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
                <span>VIP 점수 +200 추가 구매 (은병 150)</span>
              </button>
            </div>
          </div>

          {/* Daily Free VIP Perk Chest */}
          <div className="ks-card rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-xl ks-card-inset flex items-center justify-center shrink-0">
                  <AssetImg assetKey="icon_chest" alt="VIP 특전 상자" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-black text-[#2d1b0e] flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-[#d9382b]" />
                    <span>VIP {state.vipLevel} 일일 특전 상자</span>
                  </div>
                  <div className="text-[9.5px] font-bold text-[#63452a] leading-snug">{curTier.dailyChestDesc}</div>
                </div>
              </div>
            </div>
            <button
              data-testid="vip-claim-daily-chest"
              disabled={!!state.vipDailyChestClaimed}
              onClick={onClaimDailyChest}
              className={[
                'w-full py-2 rounded-xl text-[11.5px] flex items-center justify-center gap-1.5 cursor-pointer',
                state.vipDailyChestClaimed ? 'ks-card-inset text-[#8c7253] font-bold' : 'ks-btn-green',
              ].join(' ')}
            >
              {state.vipDailyChestClaimed ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>오늘 특전 상자 수령 완료</span>
                </>
              ) : (
                <>
                  <Gift className="w-3.5 h-3.5" />
                  <span>VIP 일일 특전 상자 수령</span>
                </>
              )}
            </button>
          </div>

          {/* VIP 1~12 Tier Buff Preview Table (< VIP X >) */}
          <div className="ks-card rounded-2xl p-3">
            <div className="flex items-center justify-between mb-2">
              <button
                data-testid="vip-prev-tier"
                onClick={() => {
                  sound.tap();
                  setViewLevel((v) => Math.max(1, v - 1));
                }}
                disabled={viewLevel <= 1}
                className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer disabled:opacity-45"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-center">
                <div className="text-[13px] font-black text-[#7d3f04]">VIP {viewTier.level} 특전 버프</div>
                <div className="text-[9.5px] font-bold text-[#63452a]">
                  {viewTier.level <= state.vipLevel
                    ? '현재 영지에 실시간 적용 중'
                    : '누적 ' + viewTier.reqPoints.toLocaleString() + '점 달성 시 해금'}
                </div>
              </div>
              <button
                data-testid="vip-next-tier"
                onClick={() => {
                  sound.tap();
                  setViewLevel((v) => Math.min(12, v + 1));
                }}
                disabled={viewLevel >= 12}
                className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer disabled:opacity-45"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {[
                { label: '건설 속도', val: '+' + viewTier.buildSpeedPct + '%', highlight: false },
                { label: '자원 생산', val: '+' + viewTier.prodPct + '%', highlight: false },
                { label: '훈련 속도', val: '+' + viewTier.trainSpeedPct + '%', highlight: false },
                {
                  label: '행군 대열',
                  val: viewTier.marchSlots > 2 ? viewTier.marchSlots + '부대 (+' + (viewTier.marchSlots - 2) + ')' : viewTier.marchSlots + '부대',
                  highlight: viewTier.marchSlots >= 3,
                },
                { label: '전투 공격력', val: '+' + viewTier.combatAtkPct + '%', highlight: false },
                {
                  label: '매일 SSR 명장 조각',
                  val: viewTier.dailySsrShards > 0 ? '매일 ×' + viewTier.dailySsrShards + ' 지급!' : 'VIP 7부터 해금',
                  highlight: viewTier.dailySsrShards > 0,
                },
              ].map((b) => (
                <div
                  key={b.label}
                  className={[
                    'flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11px]',
                    b.highlight
                      ? 'bg-gradient-to-r from-[#fff3c4] to-[#fde18d] border border-[#d4890d] font-black text-[#7d3f04]'
                      : 'ks-card-inset font-bold text-[#4a2b13]',
                  ].join(' ')}
                >
                  <span>{b.label}</span>
                  <span className={b.highlight ? 'text-[#b52a20] font-black' : 'text-[#248732] font-black'}>
                    {b.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StorehouseSupplyModalProps {
  state: GameState;
  onClose: () => void;
  onClaimSupply: (index: number) => void;
}

export const StorehouseSupplyModal: React.FC<StorehouseSupplyModalProps> = ({
  state,
  onClose,
  onClaimSupply,
}) => {
  const [now, setNow] = useState(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sup = state.storehouseSupply || { sessionStartedAt: now, claimedIndices: [] };
  const elapsedSec = Math.max(0, Math.floor((now - sup.sessionStartedAt) / 1000));
  const claimedCount = sup.claimedIndices.length;

  return (
    <div
      className="fixed inset-0 z-[95] bg-[#261408]/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
    >
      <div
        data-testid="storehouse-supply-modal"
        className="w-full max-w-[370px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[84dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#ffd95e]" />
            <span className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm">
              개경 창고 보급
            </span>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Online Timer Banner */}
          <div className="ks-card rounded-2xl p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#ffe27a] to-[#d4890d] border-2 border-[#fff4c4] flex items-center justify-center shadow">
                <AssetImg assetKey="icon_chest" alt="창고 보급" className="w-7 h-7 object-contain" />
              </div>
              <div>
                <div className="text-[12px] font-black text-[#2d1b0e]">접속 보급 상자 ({claimedCount}/5)</div>
                <div className="text-[10px] font-bold text-[#63452a] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#944d06]" />
                  <span>현재 접속 시간: {formatSec(elapsedSec)}</span>
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#fff2c2] border border-[#d4890d] text-[9.5px] font-black text-[#7d3f04]">
              매일 보급
            </span>
          </div>

          {/* 5 Online Supply Milestones */}
          <div className="space-y-2">
            {STOREHOUSE_SUPPLY_MILESTONES.map((m) => {
              const claimed = sup.claimedIndices.includes(m.index);
              const remaining = Math.max(0, m.delaySec - elapsedSec);
              const ready = !claimed && remaining === 0;
              return (
                <div
                  key={m.index}
                  className={[
                    'rounded-2xl p-2.5 flex items-center justify-between gap-2 border-2 transition-all',
                    ready
                      ? 'bg-gradient-to-r from-[#fff8dc] to-[#fde8a6] border-[#d4890d] shadow-sm'
                      : 'ks-card border-[#c9a870]',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={[
                        'w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 border',
                        claimed
                          ? 'bg-[#d8c4a0] border-[#a88e64] text-[#6d583c]'
                          : ready
                          ? 'bg-gradient-to-b from-[#ffd95e] to-[#d98c16] border-[#fff3bd] text-[#3a1d06]'
                          : 'ks-card-inset text-[#63452a]',
                      ].join(' ')}
                    >
                      {m.rewards.stamina ? (
                        <HeartPulse className="w-4 h-4" />
                      ) : m.rewards.silver_key ? (
                        <KeyRound className="w-4 h-4" />
                      ) : m.rewards.speedup_5m ? (
                        <Zap className="w-4 h-4" />
                      ) : (
                        <AssetImg assetKey="icon_rice" alt="보급" className="w-5 h-5 object-contain" />
                      )}
                      <span className="text-[8.5px] font-black leading-none mt-0.5">{m.label}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-black text-[#2d1b0e] truncate">{m.title}</div>
                      <div className="text-[9.5px] font-bold text-[#63452a] truncate">{m.rewardText}</div>
                    </div>
                  </div>

                  <button
                    data-testid={'supply-claim-' + m.index}
                    disabled={!ready}
                    onClick={() => onClaimSupply(m.index)}
                    className={[
                      'px-3 py-1.5 rounded-xl text-[10.5px] font-black shrink-0 cursor-pointer tabular-nums',
                      claimed
                        ? 'ks-card-inset text-[#8c7253]'
                        : ready
                        ? 'ks-btn-green'
                        : 'bg-[#e3cfa8] border border-[#b59460] text-[#7a5b35]',
                    ].join(' ')}
                  >
                    {claimed ? '완료' : ready ? '수령' : formatSec(remaining)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
