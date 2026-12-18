import React, { useState } from 'react';
import { Clock, HandHelping, HeartPulse, Minus, Plus, X, Zap } from 'lucide-react';
import { formatNum, getIslandBonuses, getTruegoldBonuses } from '../data/gameData';
import type { GameState, TroopClass } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface HospitalModalProps {
  state: GameState;
  onClose: () => void;
  onHealTroops: (count?: number) => void;
  onRequestAllianceHelp: () => void;
}

const UNIT_ASSETS: Record<TroopClass, string> = {
  infantry: 'unit_infantry',
  archer: 'unit_archer',
  cavalry: 'unit_cavalry',
  monk: 'unit_monk',
};

export const HospitalModal: React.FC<HospitalModalProps> = ({
  state,
  onClose,
  onHealTroops,
  onRequestAllianceHelp,
}) => {
  const troopsList = Object.values(state.troops);
  const totalWounded = troopsList.reduce((acc, t) => acc + t.injured, 0);
  const hospitalLv = state.buildings.hyeminguk?.level || 0;
  const tgHospitalCap = getTruegoldBonuses(state).hospitalCap;
  const islandHealPct = getIslandBonuses(state).healSpeedPct;
  const capacity = 500 + hospitalLv * 150 + (state.tech.gro_medicine || 0) * 60 + tgHospitalCap;
  const fillPct = Math.min(100, (totalWounded / Math.max(1, capacity)) * 100);

  const [healQty, setHealQty] = useState<number>(Math.max(1, totalWounded));
  const effectiveQty = totalWounded > 0 ? Math.min(Math.max(1, healQty), totalWounded) : 0;

  const medDiscount = Math.max(0.4, 1 - (state.tech.gro_medicine || 0) * 0.08 - (islandHealPct / 100) * 0.4);
  const riceCost = effectiveQty > 0 ? Math.max(1, Math.round(effectiveQty * 5 * medDiscount)) : 0;
  const canAfford = state.resources.rice >= riceCost;

  return (
    <div
      data-hospital-modal="true"
      className="absolute inset-0 z-50 bg-[#241206]/75 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up"
    >
      <div className="w-full max-w-[430px] max-h-[88dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey="building_infirmary" alt="혜민국" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                혜민국 · 부상병 치료
              </h3>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                부상병을 신속히 치료해 영지 전투력을 즉시 복구하세요
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 text-[#ffe8a3]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3 bg-gradient-to-b from-[#faf0d7] to-[#efdcb6]">
          {/* Capacity Bar */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#4d2809] flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-[#dc2626]" />
                혜민국 수용 현황
              </span>
              <span className="text-[#9a3412] tabular-nums">
                부상병 {formatNum(totalWounded)} / {formatNum(capacity)}
              </span>
            </div>
            <div className="mt-2 h-3 rounded-full bg-[#dfd0b0] border border-[#a87b39] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  fillPct > 75
                    ? 'bg-gradient-to-r from-[#dc2626] to-[#f87171]'
                    : 'bg-gradient-to-r from-[#16a34a] to-[#4ade80]'
                }`}
                style={{ width: `${Math.max(totalWounded > 0 ? 4 : 0, fillPct)}%` }}
              />
            </div>
          </div>

          {/* Wounded Soldier List */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3 space-y-2">
            <div className="text-[11px] font-black text-[#5c3513]">부상 병종 목록</div>
            {troopsList.map((tg) => (
              <div
                key={tg.type}
                className="rounded-xl bg-[#f7ebd0] border border-[#cfa96a] px-2.5 py-2 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#fff8e8] border border-[#b89154] p-1 flex items-center justify-center shrink-0">
                    <AssetImg assetKey={UNIT_ASSETS[tg.type]} alt={tg.name} className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[#2d1b0e] truncate">
                      {tg.name} <span className="text-[10px] text-[#8a4706]">T{tg.tier}</span>
                    </div>
                    <div className="text-[10px] font-bold text-[#6e4924]">현역 {formatNum(tg.count)}명</div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-black tabular-nums ${
                    tg.injured > 0
                      ? 'bg-[#fee2e2] border border-[#dc2626]/50 text-[#b91c1c]'
                      : 'bg-[#dcfce7] border border-[#16a34a]/40 text-[#15803d]'
                  }`}
                >
                  부상 {tg.injured}명
                </span>
              </div>
            ))}
          </div>

          {/* Slider + Alliance Help + Batch Heal */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#4d2809]">치료 수량 선택</span>
              <span className="text-[#1e6346] tabular-nums">{effectiveQty}명</span>
            </div>
            {/* v35 44px+ 1-Tap Heal Presets (25% · 50% · 최대) */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: '25', label: '25%', val: totalWounded > 0 ? Math.max(1, Math.floor(totalWounded * 0.25)) : 0 },
                { id: '50', label: '50%', val: totalWounded > 0 ? Math.max(1, Math.floor(totalWounded * 0.5)) : 0 },
                { id: 'max', label: '최대', val: totalWounded },
              ].map((preset) => {
                const active = totalWounded > 0 && effectiveQty === preset.val;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={'heal-preset-' + preset.id}
                    disabled={totalWounded === 0}
                    onClick={() => {
                      sound.tap();
                      setHealQty(preset.val);
                    }}
                    className={
                      'min-h-[44px] rounded-xl text-[11.5px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform ' +
                      (totalWounded === 0
                        ? 'bg-[#d5c3a1] text-[#856c4b] cursor-not-allowed'
                        : active
                        ? 'ks-btn-gold ring-2 ring-[#7a4105]'
                        : 'ks-btn-wood text-[#ffe8a3]')
                    }
                  >
                    <span>{preset.label}</span>
                    <span className="text-[9.5px] opacity-85 tabular-nums">{preset.val}명</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={totalWounded === 0}
                onClick={() => setHealQty(Math.max(1, effectiveQty - 5))}
                className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Minus className="w-4 h-4 text-[#ffe8a3]" />
              </button>
              <input
                type="range"
                min={totalWounded > 0 ? 1 : 0}
                max={Math.max(1, totalWounded)}
                disabled={totalWounded === 0}
                value={effectiveQty}
                onChange={(e) => setHealQty(Number(e.target.value))}
                className="ks-slider flex-1"
              />
              <button
                type="button"
                disabled={totalWounded === 0}
                onClick={() => setHealQty(Math.min(totalWounded, effectiveQty + 5))}
                className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#ffe8a3]" />
              </button>
            </div>

            {/* Live Heal Summary Strip: Rice Cost, Instant Duration & Expected Power Recovery */}
            <div
              data-testid="heal-summary-strip"
              className="rounded-xl bg-[#f3e3be] border border-[#c59a55] px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px] font-black"
            >
              <span className={`inline-flex items-center gap-1 tabular-nums ${canAfford ? 'text-[#2d1b0e]' : 'text-[#b91c1c]'}`}>
                <AssetImg assetKey="icon_rice" alt="미곡" className="w-3.5 h-3.5 object-contain" />
                {formatNum(riceCost)}
              </span>
              <span className="text-[#5c3513] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#8a4706]" />
                즉시 치료
              </span>
              <span className="text-[#166534] inline-flex items-center gap-1 tabular-nums">
                <Zap className="w-3.5 h-3.5 text-[#16a34a]" />
                전투력 +{formatNum(effectiveQty * 35)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-hospital-help="true"
                disabled={totalWounded === 0}
                onClick={onRequestAllianceHelp}
                className={`min-h-[46px] py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
                  totalWounded === 0 ? 'bg-[#cbb894] text-[#735c3e]' : 'ks-btn-celadon'
                }`}
              >
                <HandHelping className="w-4 h-4" />
                연맹 도움 요청
              </button>
              <button
                type="button"
                data-hospital-heal="true"
                disabled={totalWounded === 0 || !canAfford}
                onClick={() => onHealTroops(effectiveQty)}
                className={`min-h-[46px] py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
                  totalWounded === 0 || !canAfford ? 'bg-[#cbb894] text-[#735c3e]' : 'ks-btn-green'
                }`}
              >
                <HeartPulse className="w-4 h-4" />
                {effectiveQty === totalWounded ? '일괄 치료' : `${effectiveQty}명 치료`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
