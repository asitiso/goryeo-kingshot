import React from 'react';
import { Heart, Minus, Plus, ScrollText, Smile, Sparkles, Stethoscope, Users, X } from 'lucide-react';
import { BUILDINGS, MEAL_TIERS } from '../data/gameData';
import type { BuildingId, GameState, MealTier } from '../types';
import { AssetImg } from './AssetImg';
import { CookhousePotSvg, MealTierSvg } from './KingshotIcons';
import { sound } from '../engine/sound';

interface SurvivorsModalProps {
  state: GameState;
  onClose: () => void;
  onSetMealTier: (tier: MealTier) => void;
  onAssignWorker: (id: BuildingId, delta: number) => void;
  onAutoAssign: () => void;
  onTreatSick: () => void;
  onOpenEdicts: () => void;
  onOpenHospital: () => void;
}

const WORKPLACE_IDS: { id: BuildingId; label: string; sub: string; assetKey: string }[] = [
  { id: 'farm', label: '취사장 · 방앗간', sub: '미곡 생산 & 식단 배급', assetKey: 'icon_rice' },
  { id: 'sawmill', label: '제재소', sub: '송악 목재 벌목', assetKey: 'icon_wood' },
  { id: 'quarry', label: '채석장', sub: '화강암 석재 채굴', assetKey: 'icon_stone' },
  { id: 'mine', label: '철광산', sub: '고려 철광 제련', assetKey: 'icon_iron' },
];

export const SurvivorsModal: React.FC<SurvivorsModalProps> = ({
  state,
  onClose,
  onSetMealTier,
  onAssignWorker,
  onAutoAssign,
  onTreatSick,
  onOpenEdicts,
  onOpenHospital,
}) => {
  const currentMeal: MealTier = state.mealTier || 'standard';
  const sickCount = state.sickVillagers || 0;
  const assignedTotal = WORKPLACE_IDS.reduce((sum, w) => sum + (state.buildings[w.id]?.workers || 0), 0);
  const idleVillagers = Math.max(0, state.totalVillagers - assignedTotal);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-2.5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] max-h-[89dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Smile className="w-5 h-5 text-[#7bf28a]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                영지 백성 현황 & 취사장 관리
              </h3>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                취사장 3단계 식단 · 작업장 배치 · 민심 & 건강도 관리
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

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Top 3 Gauges: 민심 / 건강도 / 총 백성 수 */}
          <div className="grid grid-cols-3 gap-2">
            <div className="ks-card rounded-xl p-2 border border-[#c8a873] text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-black text-[#5c3a1e]">
                <Smile className="w-3.5 h-3.5 text-[#248732]" />
                <span>민심</span>
              </div>
              <div className="text-[16px] font-black text-[#248732] tabular-nums mt-0.5">
                {Math.round(state.morale)}%
              </div>
              <div className="h-1.5 rounded-full ks-card-inset overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#52d664] to-[#248732]"
                  style={{ width: `${Math.min(100, Math.round(state.morale))}%` }}
                />
              </div>
            </div>

            <div className="ks-card rounded-xl p-2 border border-[#c8a873] text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-black text-[#5c3a1e]">
                <Heart className="w-3.5 h-3.5 text-[#d9382b]" />
                <span>건강도</span>
              </div>
              <div className="text-[16px] font-black text-[#b52a20] tabular-nums mt-0.5">
                {Math.round(state.health)}%
              </div>
              <div className="h-1.5 rounded-full ks-card-inset overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#f56256] to-[#d9382b]"
                  style={{ width: `${Math.min(100, Math.round(state.health))}%` }}
                />
              </div>
            </div>

            <div className="ks-card rounded-xl p-2 border border-[#c8a873] text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-black text-[#5c3a1e]">
                <Users className="w-3.5 h-3.5 text-[#8a4706]" />
                <span>백성 가동</span>
              </div>
              <div className="text-[16px] font-black text-[#8a4706] tabular-nums mt-0.5">
                {assignedTotal}/{state.totalVillagers}
              </div>
              <div className="text-[9px] font-bold text-[#63452a] mt-0.5">대기 {idleVillagers}명</div>
            </div>
          </div>

          {/* 3-Tier Cookhouse Meal Settings (취사장 식단 설정) */}
          <div className="ks-card rounded-xl p-2.5 border border-[#c8a873] space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-serif-kr text-[12px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                <CookhousePotSvg className="w-4 h-4 shrink-0" />
                <span>취사장 식단 설정 (실시간 민심·생산 반영)</span>
              </h4>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['gruel', 'standard', 'feast'] as MealTier[]).map((tier) => {
                const m = MEAL_TIERS[tier];
                const active = currentMeal === tier;
                return (
                  <button
                    key={tier}
                    data-testid={`meal-tier-${tier}`}
                    onClick={() => onSetMealTier(tier)}
                    className={[
                      'rounded-xl p-2 flex flex-col items-center text-center border-2 cursor-pointer transition-all',
                      active
                        ? 'bg-[#fff6dc] border-[#f5b427] shadow-md scale-[1.02]'
                        : 'ks-card-inset border-[#b98d4b]',
                    ].join(' ')}
                  >
                    <MealTierSvg tier={tier} className="w-9 h-9 drop-shadow-sm" />
                    <span className="text-[10.5px] font-black text-[#2d1b0e] mt-1 leading-tight">{m.name}</span>
                    <span className="text-[8.5px] font-bold text-[#63452a] mt-0.5">{m.riceNote}</span>
                    <span
                      className={[
                        'mt-1 px-1.5 py-0.5 rounded text-[8.5px] font-black',
                        m.moraleBonus > 0
                          ? 'bg-[#248732] text-white'
                          : m.moraleBonus < 0
                          ? 'bg-[#b52a20] text-white'
                          : 'bg-[#6e4d2e] text-[#fff5dc]',
                      ].join(' ')}
                    >
                      민심 {m.moraleBonus > 0 ? `+${m.moraleBonus}%` : `${m.moraleBonus}%`}
                    </span>
                    {m.prodMult > 1 && (
                      <span className="text-[8.5px] font-black text-[#1d7366] mt-0.5">
                        생산 +{Math.round((m.prodMult - 1) * 100)}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workplace Villager Assignment (작업장 백성 배치) */}
          <div className="ks-card rounded-xl p-2.5 border border-[#c8a873] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif-kr text-[12px] font-black text-[#2d1b0e]">
                작업장 백성 배치 (대기 {idleVillagers}명)
              </h4>
              <button
                onClick={onAutoAssign}
                className="px-2.5 py-1 rounded-lg ks-btn-gold text-[10px] font-black flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>자동 배치</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {WORKPLACE_IDS.map((wp) => {
                const bs = state.buildings[wp.id];
                const def = BUILDINGS[wp.id];
                const maxW = def.maxWorkers || 4;
                return (
                  <div
                    key={wp.id}
                    className="rounded-xl ks-card-inset px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#fff5dc] border border-[#b58246] p-1 flex items-center justify-center shrink-0"><AssetImg assetKey={wp.assetKey} alt={wp.label} className="w-full h-full object-contain" /></div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-black text-[#2d1b0e] truncate">
                          {wp.label} <span className="text-[9.5px] text-[#7d4908]">Lv.{bs.level}</span>
                        </div>
                        <div className="text-[9px] font-bold text-[#63452a] truncate">{wp.sub}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        disabled={bs.workers <= 0}
                        onClick={() => onAssignWorker(wp.id, -1)}
                        className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5 text-[#ffe478]" />
                      </button>
                      <span className="w-9 text-center text-[11px] font-black text-[#2d1b0e] tabular-nums">
                        {bs.workers}/{maxW}
                      </span>
                      <button
                        disabled={bs.workers >= maxW || idleVillagers <= 0}
                        onClick={() => onAssignWorker(wp.id, 1)}
                        className="w-7 h-7 rounded-lg ks-btn-green flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hospital Sick Villagers & Royal Edicts Shortcuts */}
          <div className="ks-card rounded-xl p-2.5 border border-[#c8a873] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#4a2c14] border border-[#d9a441] p-1 flex items-center justify-center shrink-0">
                <AssetImg assetKey="building_infirmary" alt="혜민국" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-[#2d1b0e]">
                  혜민국 · 병든 백성 {sickCount}명
                </div>
                <div className="text-[9.5px] font-bold text-[#63452a]">
                  {sickCount > 0 ? '즉시 치료 시 건강도·민심 상승!' : '모든 백성이 건강합니다.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {sickCount > 0 ? (
                <button
                  onClick={onTreatSick}
                  className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>치료</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onOpenHospital();
                  }}
                  className="px-2.5 py-1.5 rounded-xl ks-btn-celadon text-[10px] font-black cursor-pointer"
                >
                  혜민국 이동
                </button>
              )}
              <button
                onClick={() => {
                  onClose();
                  onOpenEdicts();
                }}
                className="px-2.5 py-1.5 rounded-xl ks-btn-wood text-[10px] font-black text-[#ffe478] flex items-center gap-1 cursor-pointer"
              >
                <ScrollText className="w-3 h-3" />
                <span>교서</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
