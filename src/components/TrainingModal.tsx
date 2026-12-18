import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Heart, Lock, Minus, Plus, Shield, Swords, X, Zap } from 'lucide-react';
import { TROOP_TIERS, formatNum, formatSec } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type TrainableClass = 'infantry' | 'archer' | 'cavalry';

interface TrainingModalProps {
  state: GameState;
  initialClass?: TrainableClass;
  onClose: () => void;
  onTrain: (type: TrainableClass, count: number, selectedTier: number) => void;
  onSpeedupTraining: (type: TrainableClass) => void;
}

const CLASS_META: Record<
  TrainableClass,
  { label: string; buildingName: string; buildingId: 'barracks' | 'archery' | 'stables'; unitAsset: string; counterText: string }
> = {
  infantry: {
    label: '신보군',
    buildingName: '신보군 병영',
    buildingId: 'barracks',
    unitAsset: 'unit_infantry',
    counterText: '상성 우위: 기병에게 +15% 추가 피해',
  },
  archer: {
    label: '궁병대',
    buildingName: '고려 궁병대',
    buildingId: 'archery',
    unitAsset: 'unit_archer',
    counterText: '상성 우위: 보병에게 +15% 추가 피해',
  },
  cavalry: {
    label: '신기군',
    buildingName: '신기군 마구간',
    buildingId: 'stables',
    unitAsset: 'unit_cavalry',
    counterText: '상성 우위: 궁병에게 +15% 추가 피해',
  },
};

export const TrainingModal: React.FC<TrainingModalProps> = ({
  state,
  initialClass = 'infantry',
  onClose,
  onTrain,
  onSpeedupTraining,
}) => {
  const [activeClass, setActiveClass] = useState<TrainableClass>(initialClass);
  const [selectedTier, setSelectedTier] = useState<number>(1);
  const [qty, setQty] = useState<number>(20);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const meta = CLASS_META[activeClass];
  const buildingLv = state.buildings[meta.buildingId]?.level || 0;
  const tg = state.troops[activeClass];
  const tiers = TROOP_TIERS[activeClass];
  const tierDef = tiers.find((t) => t.tier === selectedTier) || tiers[0];

  const isTierUnlocked = (t: number, reqLv: number) => t === 1 || buildingLv >= reqLv || tg.tier >= t;
  const currentUnlocked = isTierUnlocked(tierDef.tier, tierDef.unlockBuildingLevel);

  const maxAffordable = useMemo(() => {
    const byRice = Math.floor(state.resources.rice / Math.max(1, tierDef.cost.rice));
    const byWood = Math.floor(state.resources.wood / Math.max(1, tierDef.cost.wood));
    const byIron = Math.floor(state.resources.iron / Math.max(1, tierDef.cost.iron));
    const cap = 100 + buildingLv * 40;
    return Math.max(1, Math.min(cap, Math.max(1, Math.min(byRice, byWood, byIron))));
  }, [state.resources.rice, state.resources.wood, state.resources.iron, tierDef, buildingLv]);

  const effectiveQty = Math.min(Math.max(1, qty), Math.max(1, maxAffordable));
  const totalRice = effectiveQty * tierDef.cost.rice;
  const totalWood = effectiveQty * tierDef.cost.wood;
  const totalIron = effectiveQty * tierDef.cost.iron;
  const canAfford =
    state.resources.rice >= totalRice &&
    state.resources.wood >= totalWood &&
    state.resources.iron >= totalIron;

  const logisticsMult = 1 + (state.tech.gro_logistics || 0) * 0.1;
  const estSec = Math.max(6, Math.round((effectiveQty * tierDef.secPerUnit) / logisticsMult));

  const isTraining = Boolean(tg.trainingEndAt && tg.trainingEndAt > now);
  const remSec = isTraining && tg.trainingEndAt ? Math.max(0, Math.ceil((tg.trainingEndAt - now) / 1000)) : 0;
  const trainPct =
    isTraining && tg.trainingTotalSec > 0
      ? Math.min(100, Math.max(4, ((tg.trainingTotalSec - remSec) / tg.trainingTotalSec) * 100))
      : 0;

  return (
    <div
      data-training-modal="true"
      className="absolute inset-0 z-50 bg-[#241206]/75 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up"
    >
      <div className="w-full max-w-[430px] max-h-[89dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey={meta.unitAsset} alt={meta.label} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                  {meta.buildingName} · 병사 훈련
                </h3>
                <span className="px-1.5 py-0.5 rounded bg-[#2a1507] border border-[#e6b85c]/60 text-[9.5px] font-black text-[#ffd95e]">
                  Lv.{buildingLv}
                </span>
              </div>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">{meta.counterText}</p>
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

        {/* 3 Barracks Class Tabs */}
        <div className="px-3 pt-2 pb-1.5 bg-[#e6d1a5] border-b border-[#b98d4b] grid grid-cols-3 gap-1.5 shrink-0">
          {(['infantry', 'archer', 'cavalry'] as TrainableClass[]).map((tc) => {
            const cm = CLASS_META[tc];
            const active = activeClass === tc;
            const busy = Boolean(state.troops[tc].trainingEndAt && state.troops[tc].trainingEndAt! > now);
            return (
              <button
                key={tc}
                onClick={() => {
                  sound.tap();
                  setActiveClass(tc);
                  setSelectedTier(Math.min(5, Math.max(1, state.troops[tc].tier)));
                }}
                className={`relative py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  active ? 'ks-btn-gold text-[#381b04]' : 'ks-card text-[#5c3d1e]'
                }`}
              >
                <AssetImg assetKey={cm.unitAsset} alt="" className="w-4 h-4 object-contain" />
                <span>{cm.label}</span>
                {busy && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-[#14532d] animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5 bg-gradient-to-b from-[#faf0d7] to-[#efdcb6]">
          {/* Active Training Countdown Bar with 1-tap 가속 */}
          {isTraining && (
            <div className="rounded-xl border-2 border-[#c88c27] bg-gradient-to-r from-[#fff6d6] to-[#f8e1a3] p-2.5 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] font-black text-[#4d2405]">
                  <span className="truncate">
                    훈련 중: {tg.name} {tg.trainingCount}명
                  </span>
                  <span className="text-[#9a4a06] tabular-nums shrink-0">{formatSec(remSec)}</span>
                </div>
                <div className="mt-1 h-2.5 rounded-full bg-[#d8be84] border border-[#9e7031] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#2ea44f] to-[#65d46e] transition-all duration-300"
                    style={{ width: `${trainPct}%` }}
                  />
                </div>
              </div>
              <button
                data-training-speedup="true"
                onClick={() => onSpeedupTraining(activeClass)}
                className="px-3 py-2 rounded-xl ks-btn-gold text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                가속
              </button>
            </div>
          )}

          {/* T1 ~ T5 Troop Tier Selector Ribbon */}
          <div>
            <div className="flex items-center justify-between mb-1 px-0.5">
              <span className="text-[11px] font-black text-[#5c3513]">병종 단계 선택 (T1 ~ T5)</span>
              <span className="text-[10px] font-bold text-[#7c532c]">
                현재 보유: <strong className="text-[#2d1b0e]">{formatNum(tg.count)}명</strong>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {tiers.map((t) => {
                const unlocked = isTierUnlocked(t.tier, t.unlockBuildingLevel);
                const selected = selectedTier === t.tier;
                return (
                  <button
                    key={t.tier}
                    data-tier-btn={`T${t.tier}`}
                    onClick={() => {
                      sound.tap();
                      setSelectedTier(t.tier);
                    }}
                    className={`relative rounded-xl p-1.5 border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? 'border-[#b56608] bg-gradient-to-b from-[#fff5cb] to-[#f4cf72] shadow-[0_3px_8px_rgba(148,77,6,0.3)] -translate-y-0.5'
                        : unlocked
                        ? 'border-[#b89154] bg-[#fff9ec]'
                        : 'border-[#bfa680] bg-[#e7d8bc] opacity-80'
                    }`}
                  >
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                        selected ? 'bg-[#5c2c06] text-[#ffd95e]' : 'bg-[#7d5a34] text-[#fff6e0]'
                      }`}
                    >
                      T{t.tier}
                    </span>
                    <div className="relative w-9 h-9 my-0.5 flex items-center justify-center">
                      <AssetImg assetKey={meta.unitAsset} alt={t.name} className="w-full h-full object-contain" />
                      {!unlocked && (
                        <div className="absolute inset-0 rounded-lg bg-[#2d1b0e]/45 flex items-center justify-center">
                          <Lock className="w-3.5 h-3.5 text-[#ffe8a3]" />
                        </div>
                      )}
                    </div>
                    <span className="text-[8.5px] font-black text-[#3b220d] truncate w-full text-center leading-tight">
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Troop Showcase & 4-Stat Card */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3">
            <div className="flex items-center gap-3">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-[#efe0ba] to-[#dfc48a] border-2 border-[#a87b39] p-1.5 flex items-center justify-center shrink-0 shadow-inner">
                <AssetImg
                  assetKey={meta.unitAsset}
                  alt={tierDef.name}
                  className="w-full h-full object-contain drop-shadow-[0_4px_6px_rgba(38,18,4,0.35)]"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-[#5c2c06] text-[#ffd95e] text-[10px] font-black">
                    T{tierDef.tier}
                  </span>
                  <h4 className="font-serif-kr text-base font-black text-[#381b04] truncate">{tierDef.name}</h4>
                  <span className="text-[10px] font-bold text-[#8a653d]">{tierDef.hanja}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  <div className="rounded-lg bg-[#f6e8c8] border border-[#cfa96a] px-2 py-1 flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-[#6e4924] flex items-center gap-1">
                      <Swords className="w-3 h-3 text-[#b52a20]" /> 공격
                    </span>
                    <strong className="font-black text-[#2d1b0e] tabular-nums">{tierDef.atk}</strong>
                  </div>
                  <div className="rounded-lg bg-[#f6e8c8] border border-[#cfa96a] px-2 py-1 flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-[#6e4924] flex items-center gap-1">
                      <Shield className="w-3 h-3 text-[#1d7366]" /> 방어
                    </span>
                    <strong className="font-black text-[#2d1b0e] tabular-nums">{tierDef.def}</strong>
                  </div>
                  <div className="rounded-lg bg-[#f6e8c8] border border-[#cfa96a] px-2 py-1 flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-[#6e4924] flex items-center gap-1">
                      <Heart className="w-3 h-3 text-[#c2410c]" /> 체력
                    </span>
                    <strong className="font-black text-[#2d1b0e] tabular-nums">{tierDef.hp}</strong>
                  </div>
                  <div className="rounded-lg bg-[#f6e8c8] border border-[#cfa96a] px-2 py-1 flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-[#6e4924] flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[#b45309]" /> 전투력
                    </span>
                    <strong className="font-black text-[#8a4706] tabular-nums">{tierDef.power}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quantity Slider + MAX Button + Live Cost & Time */}
          <div className="rounded-2xl ks-card border-2 border-[#b98d4b] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#4d2809]">훈련 수량</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-[#8a4706] tabular-nums">
                  {effectiveQty}명
                </span>
                <span className="text-[10px] font-bold text-[#1e6346] tabular-nums">
                  (+전투력 {formatNum(effectiveQty * tierDef.power)})
                </span>
              </div>
            </div>

            {/* v35 44px+ 1-Tap Quantity Presets (25% · 50% · 최대) */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: '25', label: '25%', val: Math.max(1, Math.floor(maxAffordable * 0.25)) },
                { id: '50', label: '50%', val: Math.max(1, Math.floor(maxAffordable * 0.5)) },
                { id: 'max', label: '최대', val: Math.max(1, maxAffordable) },
              ].map((preset) => {
                const active = effectiveQty === preset.val;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={'train-preset-' + preset.id}
                    data-training-max={preset.id === 'max' ? 'true' : undefined}
                    onClick={() => {
                      sound.tap();
                      setQty(preset.val);
                    }}
                    className={
                      'min-h-[44px] rounded-xl text-[11.5px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform ' +
                      (active ? 'ks-btn-gold ring-2 ring-[#7a4105]' : 'ks-btn-wood text-[#ffe8a3]')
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
                onClick={() => setQty(Math.max(1, effectiveQty - 5))}
                className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Minus className="w-4 h-4 text-[#ffe8a3]" />
              </button>
              <input
                type="range"
                min={1}
                max={Math.max(1, maxAffordable)}
                value={effectiveQty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="ks-slider flex-1"
              />
              <button
                type="button"
                onClick={() => setQty(Math.min(maxAffordable, effectiveQty + 5))}
                className="w-10 h-10 rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#ffe8a3]" />
              </button>
            </div>

            {/* Live Training Summary Strip: Duration & Expected Combat Power Gain */}
            <div
              data-testid="train-summary-strip"
              className="rounded-xl bg-[#f3e3be] border border-[#c59a55] px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px] font-black"
            >
              <span className="text-[#5c3513] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#8a4706]" />
                소요 {formatSec(estSec)}
              </span>
              <span className="text-[#166534] inline-flex items-center gap-1 tabular-nums">
                <Zap className="w-3.5 h-3.5 text-[#16a34a]" />
                예상 전투력 +{formatNum(effectiveQty * tierDef.power)}
              </span>
            </div>

            {/* Resource Costs */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { key: 'icon_rice', label: '미곡', need: totalRice, have: state.resources.rice },
                { key: 'icon_wood', label: '목재', need: totalWood, have: state.resources.wood },
                { key: 'icon_iron', label: '철광', need: totalIron, have: state.resources.iron },
              ].map((r) => {
                const ok = r.have >= r.need;
                return (
                  <div
                    key={r.label}
                    className={`rounded-lg border px-2 py-1 flex items-center justify-between text-[10.5px] font-black ${
                      ok ? 'bg-[#f8edd3] border-[#c8a363] text-[#2d1b0e]' : 'bg-[#fde8e8] border-[#dc2626] text-[#991b1b]'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <AssetImg assetKey={r.key} alt={r.label} className="w-3.5 h-3.5 object-contain" />
                      {r.label}
                    </span>
                    <span className="tabular-nums">{formatNum(r.need)}</span>
                  </div>
                );
              })}
            </div>

            {/* Train Button */}
            {currentUnlocked ? (
              <button
                data-training-start="true"
                disabled={isTraining || !canAfford}
                onClick={() => onTrain(activeClass, effectiveQty, tierDef.tier)}
                className={`w-full min-h-[46px] py-2.5 rounded-xl text-sm font-black flex items-center justify-center gap-2 cursor-pointer ${
                  isTraining || !canAfford ? 'bg-[#cbb894] text-[#735c3e] border-2 border-[#9e865e]' : 'ks-btn-green'
                }`}
              >
                <span>훈련 시작</span>
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-black/20 text-[10.5px] font-bold">
                  <Clock className="w-3 h-3" />
                  {formatSec(estSec)}
                </span>
              </button>
            ) : (
              <div className="w-full py-2.5 rounded-xl bg-[#e4d2ad] border-2 border-[#b58d52] text-center text-xs font-black text-[#7a4b16] flex items-center justify-center gap-1.5">
                <Lock className="w-4 h-4" />
                {meta.buildingName} Lv.{tierDef.unlockBuildingLevel} 달성 시 T{tierDef.tier} 해금
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
