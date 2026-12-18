import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  GOVERNOR_GEAR_DEFS,
  VIP_TIERS,
  computePowerBreakdown,
  formatNum,
  getBuiltCount,
} from '../data/gameData';
import type { GameState, GovernorGearSlot } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

/* ================= GOVERNOR PROFILE MODAL ================= */
export const GovernorProfileModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onUpgradeGear: (slot: GovernorGearSlot) => void;
  onOpenVip: () => void;
}> = ({ state, onClose, onUpgradeGear, onOpenVip }) => {
  const pb = computePowerBreakdown(state);
  const maxBar = Math.max(1, pb.buildings, pb.heroes, pb.troops, pb.tech, pb.gear);
  const gearMap = state.governorGear || { helm: 1, armor: 1, sword: 2, belt: 1, necklace: 1, ring: 1 };
  const builtCount = getBuiltCount(state);

  return (
    <div className="absolute inset-0 z-50 bg-[#261408]/75 flex items-center justify-center p-2.5 animate-fade-up">
      <div className="w-full max-w-[380px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh]">
        {/* Carved Oak Modal Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#ffd95e]" />
            <span className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm">
              성주 프로필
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

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3">
          {/* Governor Portrait + Identity Card */}
          <div className="ks-card rounded-2xl p-3 flex items-center gap-3">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#d4890d] bg-[#4a2b13] shadow-md shrink-0">
              <AssetImg assetKey="hero_gang_gamchan" alt="개경 성주" className="w-full h-full object-cover" />
              <span className="absolute bottom-0 right-0 px-1.5 py-0.5 bg-[#3a1d08] text-[9px] font-black text-[#ffe078] rounded-tl-md border-t border-l border-[#ffd95e]">
                관아 Lv.{state.buildings.gwana.level}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-serif-kr text-[15px] font-black text-[#2d1b0e] truncate">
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
              <div className="text-[10.5px] font-bold text-[#7d5125] mt-0.5 truncate">
                {state.alliance.name} · 맹주 대리
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ks-res-pill">
                <AssetImg assetKey="icon_power" alt="총 전투력" className="w-3.5 h-3.5 object-contain" />
                <span className="text-[12px] font-black text-[#ffe68a] game-outline-sm tabular-nums">
                  총 전투력 {formatNum(pb.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Total Power Breakdown Bars */}
          <div className="ks-card rounded-2xl p-3 space-y-2">
            <div className="text-[11.5px] font-black text-[#7d3f04] flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-[#b56a0e]" />
              <span>전투력 상세 구성</span>
            </div>
            {[
              { label: '건설 전투력', value: pb.buildings, color: 'from-[#e69a28] to-[#f5c84c]' },
              { label: '영웅 전투력', value: pb.heroes, color: 'from-[#d94538] to-[#f5785e]' },
              { label: '병력 전투력', value: pb.troops, color: 'from-[#34ad45] to-[#6be078]' },
              { label: '연구 전투력', value: pb.tech, color: 'from-[#36998b] to-[#63d4c4]' },
              { label: '성주 장비', value: pb.gear, color: 'from-[#944d06] to-[#d4890d]' },
            ].map((row) => (
              <div key={row.label} className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-extrabold text-[#4a2b13]">
                  <span>{row.label}</span>
                  <span className="tabular-nums">{formatNum(row.value)}</span>
                </div>
                <div className="h-2 rounded-full ks-card-inset overflow-hidden">
                  <div
                    className={'h-full rounded-full bg-gradient-to-r ' + row.color}
                    style={{ width: Math.max(6, Math.round((row.value / maxBar) * 100)) + '%' }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 6 Governor Gear Slots (성주 장비) */}
          <div className="ks-card rounded-2xl p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[11.5px] font-black text-[#7d3f04] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#b56a0e]" />
                <span>성주 장비 (6부위)</span>
              </div>
              <span className="text-[9.5px] font-bold text-[#63452a]">강화 시 전투력 +165</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {GOVERNOR_GEAR_DEFS.map((g) => {
                const lv = gearMap[g.slot] || 1;
                const ironCost = Math.round(g.baseIron * Math.pow(1.25, lv - 1));
                return (
                  <div key={g.slot} className="ks-card-inset rounded-xl p-2 flex flex-col justify-between gap-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-lg bg-[#fbf1db] border border-[#b58246] flex items-center justify-center text-lg shrink-0">
                        {g.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-black text-[#2d1b0e] truncate">{g.subtitle}</span>
                          <span className="px-1 py-0.5 rounded bg-[#7d4f29] text-[#ffe68a] text-[8.5px] font-black leading-none">
                            Lv.{lv}
                          </span>
                        </div>
                        <div className="text-[9.5px] font-bold text-[#248732]">
                          {g.statLabel} +{lv * 4}%
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeGear(g.slot)}
                      disabled={lv >= 10}
                      className={[
                        'w-full py-1 rounded-lg text-[10.5px] flex items-center justify-center gap-1 cursor-pointer',
                        lv >= 10 ? 'bg-[#d9c5a0] text-[#7d6245] font-bold' : 'ks-btn-green',
                      ].join(' ')}
                    >
                      <span>{lv >= 10 ? '최고 등급' : '강화'}</span>
                      {lv < 10 && <span className="text-[9px] opacity-90">(철 {ironCost})</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Battle Stats */}
          <div className="ks-card rounded-2xl p-3">
            <div className="text-[11.5px] font-black text-[#7d3f04] mb-2">개경 통치 및 전투 전적</div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {[
                { label: '돌파 웨이브', value: state.stats.wavesCleared },
                { label: '처치 적군', value: state.stats.enemiesDefeated },
                { label: '건설 건물', value: builtCount },
                { label: '정벌 단계', value: state.conquestStage },
              ].map((st) => (
                <div key={st.label} className="ks-card-inset rounded-xl py-2 px-1">
                  <div className="text-[13px] font-black text-[#7d3f04] tabular-nums">{formatNum(st.value)}</div>
                  <div className="text-[9px] font-bold text-[#63452a] mt-0.5">{st.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= VIP 1~12 MODAL ================= */
export const VipModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onClaimDailyChest: () => void;
  onClaimVipPoints: (mode: 'free' | 'eunbyeong') => void;
}> = ({ state, onClose, onClaimDailyChest, onClaimVipPoints }) => {
  const [viewLevel, setViewLevel] = useState<number>(state.vipLevel);
  const vipPts = state.vipPoints ?? 650;
  const curTier = VIP_TIERS.find((t) => t.level === state.vipLevel) || VIP_TIERS[0];
  const nextTier = VIP_TIERS.find((t) => t.level === state.vipLevel + 1);
  const viewTier = VIP_TIERS.find((t) => t.level === viewLevel) || curTier;

  const nextReq = nextTier ? nextTier.reqPoints : curTier.reqPoints;
  const pct = nextTier
    ? Math.min(100, Math.round(((vipPts - curTier.reqPoints) / Math.max(1, nextReq - curTier.reqPoints)) * 100))
    : 100;

  return (
    <div className="absolute inset-0 z-50 bg-[#261408]/75 flex items-center justify-center p-2.5 animate-fade-up">
      <div className="w-full max-w-[380px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh]">
        {/* Carved Oak & Royal Gold Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#ffd95e]" />
            <span className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm">
              왕실 VIP 특권 (1~12)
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

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3">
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
                      ? '다음 VIP ' + nextTier.level + '까지 ' + Math.max(0, nextReq - vipPts).toLocaleString() + ' 포인트'
                      : '최고 VIP 등급 달성!'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-black text-[#944d06] tabular-nums">
                {vipPts.toLocaleString()} / {nextReq.toLocaleString()}
              </span>
            </div>

            <div className="mt-2.5 h-3 rounded-full ks-card-inset overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#f5b427] to-[#ffd95e] transition-all duration-300"
                style={{ width: Math.max(8, pct) + '%' }}
              />
            </div>

            {/* VIP Points +200 Claimable Bonus */}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                disabled={!!state.vipDailyPointsClaimed}
                onClick={() => onClaimVipPoints('free')}
                className={[
                  'py-2 px-2 rounded-xl text-[11px] flex items-center justify-center gap-1 cursor-pointer',
                  state.vipDailyPointsClaimed ? 'ks-card-inset text-[#8c7253] font-bold' : 'ks-btn-gold',
                ].join(' ')}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{state.vipDailyPointsClaimed ? '오늘 수령 완료' : 'VIP 포인트 +200'}</span>
              </button>
              <button
                onClick={() => onClaimVipPoints('eunbyeong')}
                className="py-2 px-2 rounded-xl ks-btn-wood text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
                <span>+200P (은병 150)</span>
              </button>
            </div>
          </div>

          {/* Daily Free VIP Treasure Chest */}
          <div className="ks-card rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-xl ks-card-inset flex items-center justify-center shrink-0">
                <AssetImg assetKey="icon_chest" alt="VIP 보물상자" className="w-8 h-8 object-contain" />
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-black text-[#2d1b0e] flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-[#d9382b]" />
                  <span>VIP 일일 보물상자</span>
                </div>
                <div className="text-[10px] font-bold text-[#63452a] truncate">{curTier.dailyChestDesc}</div>
              </div>
            </div>
            <button
              disabled={!!state.vipDailyChestClaimed}
              onClick={onClaimDailyChest}
              className={[
                'px-3.5 py-2 rounded-xl text-[11.5px] shrink-0 cursor-pointer',
                state.vipDailyChestClaimed ? 'ks-card-inset text-[#8c7253] font-bold' : 'ks-btn-green',
              ].join(' ')}
            >
              {state.vipDailyChestClaimed ? '수령 완료' : '수령'}
            </button>
          </div>

          {/* VIP 1~12 Tier Buff Preview Table */}
          <div className="ks-card rounded-2xl p-3">
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => {
                  sound.tap();
                  setViewLevel((v) => Math.max(1, v - 1));
                }}
                className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-center">
                <div className="text-[13px] font-black text-[#7d3f04]">VIP {viewTier.level} 특권 버프</div>
                <div className="text-[9.5px] font-bold text-[#63452a]">
                  {viewTier.level <= state.vipLevel ? '활성화됨' : '누적 ' + viewTier.reqPoints.toLocaleString() + 'P 해금'}
                </div>
              </div>
              <button
                onClick={() => {
                  sound.tap();
                  setViewLevel((v) => Math.min(12, v + 1));
                }}
                className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {[
                { label: '건설 속도 가속', val: '+' + viewTier.buildSpeedPct + '%', highlight: false },
                { label: '영지 자원 생산량', val: '+' + viewTier.prodPct + '%', highlight: false },
                { label: '최대 행군 대열', val: viewTier.marchSlots + '부대', highlight: false },
                {
                  label: '매일 SSR 영웅 조각',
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
                  <span className={b.highlight ? "text-[#b52a20] font-black" : "text-[#248732] font-black"}>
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