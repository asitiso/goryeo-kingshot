import React, { useEffect, useState } from 'react';
import { ArrowUp, Hammer, Landmark, Shield, Swords, Wheat, X, Zap } from 'lucide-react';
import {
  BUILDINGS,
  BUILDING_LIST,
  formatNum,
  formatSec,
  getBuildingUpgradeCost,
  getBuiltCount,
  getTruegoldBonuses,
} from '../data/gameData';
import type { BuildingId, GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const FACILITY_CATEGORIES: {
  id: 'core' | 'military' | 'production';
  label: string;
  icon: typeof Landmark;
  ids: BuildingId[];
}[] = [
  {
    id: 'core',
    label: '핵심',
    icon: Landmark,
    ids: ['gwana', 'wall', 'watchtower', 'gukjagam', 'hyeminguk', 'gaekgwan'],
  },
  {
    id: 'military',
    label: '군사',
    icon: Swords,
    ids: ['barracks', 'archery', 'stables'],
  },
  {
    id: 'production',
    label: '생산',
    icon: Wheat,
    ids: ['farm', 'sawmill', 'quarry', 'mine', 'houses'],
  },
];

export const FacilityOverviewModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onUpgradeBuilding: (id: BuildingId) => void;
  onSpeedupBuilding: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance') => void;
  onOpenBuilding: (id: BuildingId) => void;
  onOpenGarrison: () => void;
  onOpenEmbassy: () => void;
  onOpenPets?: () => void;
  onOpenTruegold?: () => void;
}> = ({
  state,
  onClose,
  onUpgradeBuilding,
  onSpeedupBuilding,
  onOpenBuilding,
  onOpenGarrison,
  onOpenEmbassy,
  onOpenPets,
  onOpenTruegold,
}) => {
  const [cat, setCat] = useState<'core' | 'military' | 'production'>('core');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  const builtCount = getBuiltCount(state);
  const activeUpgrades = BUILDING_LIST.filter((b) => {
    const bs = state.buildings[b.id];
    return Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
  });

  const activeCategory = FACILITY_CATEGORIES.find((c) => c.id === cat) || FACILITY_CATEGORIES[0];

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/72 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="facility-overview-modal"
    >
      <div
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Wood Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2a1608] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Hammer className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                개경 영지 시설 일람
              </h2>
              <div className="text-[9.5px] font-bold text-[#ffd95e]">
                개척 현황 {builtCount} / {BUILDING_LIST.length} · 건설 대열 {activeUpgrades.length}/2 가동
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="facility-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Top 2 Builder Queues Bar */}
        <div className="px-3 pt-2.5 pb-2 bg-[#e8d3ab] border-b-2 border-[#c69f63] grid grid-cols-2 gap-2 shrink-0">
          {[0, 1].map((slotIdx) => {
            const b = activeUpgrades[slotIdx];
            const bs = b ? state.buildings[b.id] : null;
            const leftSec = bs?.upgradeEndAt ? Math.max(0, Math.ceil((bs.upgradeEndAt - now) / 1000)) : 0;
            return (
              <div
                key={slotIdx}
                data-testid={'builder-queue-' + (slotIdx + 1)}
                className={
                  'rounded-xl px-2.5 py-1.5 border-2 flex items-center justify-between gap-1.5 ' +
                  (b
                    ? 'bg-[#3c220f] border-[#ffd95e] text-[#fff6df]'
                    : 'bg-[#f6e8c8] border-[#c5a16a] text-[#5e3a18]')
                }
              >
                <div className="min-w-0">
                  <div className={'text-[8.5px] font-black ' + (b ? 'text-[#ffd95e]' : 'text-[#8c5d2b]')}>
                    대열 {slotIdx + 1}
                  </div>
                  <div className="text-[10.5px] font-black truncate">
                    {b ? b.name + ' · ' + formatSec(leftSec) : '대기 중'}
                  </div>
                </div>
                {b ? (
                  <button
                    onClick={() => {
                      sound.tap();
                      onSpeedupBuilding(b.id, 'item1m');
                    }}
                    className="px-2 py-1 rounded-lg ks-btn-gold text-[9px] font-black flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <Zap className="w-3 h-3" />
                    <span>가속</span>
                  </button>
                ) : (
                  <AssetImg assetKey="ui_builder_hammer" alt="대기" className="w-5 h-5 object-contain opacity-65 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* v22/v23/v24 Truegold, Royal Pets & Embassy Quick Strip */}
        <div className="px-3 pt-2 bg-[#efe0be] shrink-0 space-y-1.5">
          {onOpenTruegold && (
            <button
              data-testid="facility-open-truegold"
              onClick={() => {
                sound.tap();
                onOpenTruegold();
              }}
              className="w-full px-3 py-2 rounded-xl bg-gradient-to-b from-[#fff09a] via-[#f0b429] to-[#c4760a] border-2 border-[#6e3f04] text-[#2e1603] text-[11px] font-black flex items-center justify-between cursor-pointer shadow-sm"
            >
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#6e3f04]" />
                <span>진금 승급 · 진금 도가니 정련</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#4a2605] text-[#ffe478] text-[9.5px]">
                {getTruegoldBonuses(state).gwanaTier > 0
                  ? `관아 진금 ${getTruegoldBonuses(state).gwanaTier}단`
                  : '5분할 승급'}
              </span>
            </button>
          )}
          {onOpenPets && (
            <button
              data-testid="facility-open-pets"
              onClick={() => {
                sound.tap();
                onOpenPets();
              }}
              className="w-full px-3 py-2 rounded-xl ks-btn-gold text-[11px] font-black flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>왕실 수렵장 · 영수 육성 및 세련</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#5e3408] text-[#ffe478] text-[9.5px]">
                4종 영수
              </span>
            </button>
          )}
          <button
            data-testid="facility-open-embassy"
            onClick={() => {
              sound.tap();
              onOpenEmbassy();
            }}
            className="w-full px-3 py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Landmark className="w-4 h-4" />
              <span>사신관 · 연맹 도움 및 지원군 주둔</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#1d5e24] text-[#ffe478] text-[9.5px]">
              도움 {state.alliance.helpsAvailable}건
            </span>
          </button>
        </div>

        {/* Category Tabs: 핵심 · 군사 · 생산 */}
        <div className="grid grid-cols-3 gap-1.5 px-3 pt-2 pb-1.5 bg-[#efe0be] border-b border-[#d0b07a] shrink-0">
          {FACILITY_CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = cat === c.id;
            return (
              <button
                key={c.id}
                data-testid={'facility-cat-' + c.id}
                onClick={() => {
                  sound.tap();
                  setCat(c.id);
                }}
                className={
                  'py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ' +
                  (active
                    ? 'ks-btn-gold text-[#2b1504] shadow-sm'
                    : 'bg-[#f9eed6] text-[#6b4621] border border-[#c5a16a]')
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Facility Parchment Rows */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
          {activeCategory.ids.map((bid) => {
            const b = BUILDINGS[bid];
            const bs = state.buildings[bid];
            if (!b || !bs) return null;
            const isUnbuilt = bs.level === 0;
            const isMax = bs.level >= b.maxLevel;
            const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
            const leftSec = isUpgrading && bs.upgradeEndAt ? Math.max(0, Math.ceil((bs.upgradeEndAt - now) / 1000)) : 0;
            const cost = getBuildingUpgradeCost(bid, bs.level);
            const canAfford =
              state.resources.rice >= cost.rice &&
              state.resources.wood >= cost.wood &&
              state.resources.stone >= cost.stone &&
              state.resources.iron >= cost.iron;
            const displayName = bid === 'farm' ? '농장 · 취사장' : b.name;

            return (
              <div
                key={bid}
                data-testid={'facility-row-' + bid}
                className="ks-card rounded-2xl p-2.5 flex items-center gap-2.5"
              >
                <div className="w-12 h-12 rounded-xl bg-[#492b13] border-2 border-[#c8913a] flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                  <AssetImg assetKey={b.assetKey} alt={displayName} className="w-10 h-10 object-contain" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-black text-[#2d1b0e] truncate">{displayName}</span>
                    <span
                      className={
                        'px-1.5 py-0.5 rounded-md text-[8.5px] font-black leading-none ' +
                        (isUpgrading
                          ? 'bg-[#d97706] text-white'
                          : isUnbuilt
                          ? 'bg-[#a68c65] text-white'
                          : 'bg-[#248732] text-white')
                      }
                    >
                      {isUpgrading ? '증축 중 ' + formatSec(leftSec) : isUnbuilt ? '미건설' : 'Lv.' + bs.level}
                    </span>
                  </div>
                  <div className="text-[9.5px] font-bold text-[#754f27] truncate mt-0.5">{b.role}</div>
                  {!isMax && !isUpgrading && (
                    <div className="flex items-center gap-1.5 mt-1 text-[8.5px] font-black text-[#613e1a] flex-wrap">
                      {cost.wood > 0 && <span>목재 {formatNum(cost.wood)}</span>}
                      {cost.rice > 0 && <span>미곡 {formatNum(cost.rice)}</span>}
                      {cost.stone > 0 && <span>석재 {formatNum(cost.stone)}</span>}
                      {cost.iron > 0 && <span>철광 {formatNum(cost.iron)}</span>}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1 shrink-0">
                  {isUpgrading ? (
                    <button
                      onClick={() => {
                        sound.tap();
                        onSpeedupBuilding(bid, 'item1m');
                      }}
                      className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>가속</span>
                    </button>
                  ) : !isMax ? (
                    <button
                      data-testid={'facility-upgrade-' + bid}
                      onClick={() => {
                        sound.tap();
                        onUpgradeBuilding(bid);
                      }}
                      className={
                        'px-2.5 py-1.5 rounded-xl text-[10px] font-black flex items-center justify-center gap-0.5 cursor-pointer ' +
                        (canAfford ? 'ks-btn-green' : 'ks-btn-gold opacity-85')
                      }
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span>{isUnbuilt ? '건설' : '증축'}</span>
                    </button>
                  ) : (
                    <span className="px-2 py-1 rounded-lg bg-[#d9c7a4] text-[9px] font-black text-[#6c5231] text-center">
                      최고
                    </span>
                  )}

                  {bid === 'wall' ? (
                    <button
                      onClick={() => {
                        sound.tap();
                        onClose();
                        onOpenGarrison();
                      }}
                      className="px-2.5 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Shield className="w-3 h-3 text-[#ffd95e]" />
                      <span>주둔</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        sound.tap();
                        onClose();
                        onOpenBuilding(bid);
                      }}
                      className="px-2.5 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black cursor-pointer"
                    >
                      열기
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};