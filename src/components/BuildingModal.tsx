import React, { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  HeartPulse,
  Minus,
  Plus,
  ScrollText,
  Package,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  EDICTS,
  HEROES,
  TECH_TREE,
  computeTotalPower,
  formatNum,
  formatSec,
  getBuildingUpgradeCost,
} from '../data/gameData';
import type { BuildingId, GameState, TroopClass } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface BuildingModalProps {
  buildingId: BuildingId;
  state: GameState;
  onClose: () => void;
  onUpgrade: (id: BuildingId) => void;
  onTopUpResources?: (shortfalls: Partial<Record<'rice' | 'wood' | 'stone' | 'iron', number>>) => void;
  onSpeedup: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance') => void;
  onAssignWorker: (id: BuildingId, delta: number) => void;
  onTrainTroops: (type: TroopClass, count: number) => void;
  onPromoteTroop: (type: TroopClass) => void;
  onHealAll: (count?: number) => void;
  onStartResearch: (techId: string) => void;
  onIssueEdict: (edictId: string) => void;
  onOpenDecrees?: () => void;
  onRecruit: (banner: 'normal' | 'advanced', times: 1 | 10, useFree?: boolean) => import('../types').GachaPullResult[];
  onStartDefense: () => void;
  onOpenTraining: (tc: 'infantry' | 'archer' | 'cavalry') => void;
  onOpenAcademy: () => void;
  onOpenTavern: () => void;
  onOpenHospital: () => void;
  onOpenGarrison?: () => void;
}

export const BuildingModal: React.FC<BuildingModalProps> = ({
  buildingId,
  state,
  onClose,
  onUpgrade,
  onTopUpResources,
  onSpeedup,
  onAssignWorker,
  onTrainTroops,
  onPromoteTroop,
  onHealAll,
  onStartResearch,
  onIssueEdict,
  onOpenDecrees,
  onRecruit,
  onStartDefense,
  onOpenTraining,
  onOpenAcademy,
  onOpenTavern,
  onOpenHospital,
  onOpenGarrison,
}) => {
  const def = BUILDINGS[buildingId];
  const bs = state.buildings[buildingId];
  const displayAssetKey =
    buildingId === 'wall' && bs.level >= 3
      ? 'building_wall_fortress'
      : def.assetKey;
  const now = Date.now();
  const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
  const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
  const cost = getBuildingUpgradeCost(buildingId, bs.level);

  const [techBranch, setTechBranch] = useState<'economy' | 'growth' | 'military'>('economy');
  const [gachaResults, setGachaResults] = useState<{ heroId: string; isNew: boolean; shards: number }[] | null>(null);
  const [revealKey, setRevealKey] = useState(0);
  const [trainPresetByClass, setTrainPresetByClass] = useState<Record<string, '25' | '50' | 'max'>>({});
  const [healPreset, setHealPreset] = useState<'25' | '50' | 'max'>('max');
  const [revealTier, setRevealTier] = useState<'SSR' | 'SR' | 'R'>('R');

  const assignedTotal = Object.values(state.buildings).reduce((a, b) => a + b.workers, 0);
  const freeVillagers = Math.max(0, state.totalVillagers - assignedTotal);

  const troopClassForBuilding: TroopClass | null =
    buildingId === 'barracks'
      ? 'infantry'
      : buildingId === 'archery'
      ? 'archer'
      : buildingId === 'stables'
      ? 'cavalry'
      : buildingId === 'hyeminguk'
      ? null
      : null;

  const handleRecruit = (times: 1 | 10) => {
    const res = onRecruit('advanced', times, false);
    const mapped = res
      .filter((r) => r.kind === 'hero' && r.heroId)
      .map((r) => ({ heroId: r.heroId!, isNew: Boolean(r.isNew), shards: r.shards || 10 }));
    if (mapped.length > 0) {
      setGachaResults(mapped);
    }
  };

  const shortfalls: Partial<Record<'rice' | 'wood' | 'stone' | 'iron', number>> = {};
  let hasShortfall = false;
  let matchingChests = 0;
  const chestKeys: Record<'rice' | 'wood' | 'stone' | 'iron', string> = {
    rice: 'chest_rice',
    wood: 'chest_wood',
    stone: 'chest_stone',
    iron: 'chest_iron',
  };
  (['rice', 'wood', 'stone', 'iron'] as const).forEach((rk) => {
    if (cost[rk] > state.resources[rk]) {
      shortfalls[rk] = cost[rk] - state.resources[rk];
      hasShortfall = true;
      matchingChests += state.bag[chestKeys[rk]] || 0;
    }
  });
  if ((shortfalls.rice || shortfalls.iron) && (state.bag.celadon_box || 0) > 0) {
    matchingChests += state.bag.celadon_box || 0;
  }

  return (
    <div
      className="absolute inset-0 z-40 bg-[#261408]/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2 sm:p-4"
      data-testid="building-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.tap();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-[430px] max-h-[86dvh] ks-panel rounded-2xl flex flex-col overflow-hidden animate-ks-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d6a954]/35 bg-[#ecdbb7]">
          <div className="flex items-center gap-2.5">
            <div className="w-12 h-12 rounded-xl bg-[#5a361a] border border-[#e6b85c]/50 p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey={displayAssetKey} className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif-kr text-base font-black text-[#7d3f04]">{def.name}</h3>
                <span className={`px-1.5 py-0.5 rounded border text-[10px] font-black ${
                  bs.level === 0
                    ? 'bg-[#2a5c3d]/15 border-[#2a5c3d]/50 text-[#1d5e37]'
                    : 'bg-[#e6b85c]/20 border-[#e6b85c]/50 text-[#944d06]'
                }`}>
                  {bs.level === 0 ? '황무지 부지' : `Lv.${bs.level}`}
                </span>
              </div>
              <p className="text-[11px] font-bold text-[#63452a]">{def.role}</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="building-modal-close-btn"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-[#e7d4ad] border-2 border-[#b58a4a] flex items-center justify-center text-[#5c3a21] cursor-pointer active:scale-95 transition-transform shrink-0"
            title="건물 창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3.5">
          <p className="text-xs font-medium text-[#4a2e16] leading-relaxed">{def.description}</p>

          {/* Wall Progression Info Card */}
          {buildingId === 'wall' && (
            <div className="rounded-xl bg-[#f7ebd1] border-2 border-[#c8a873] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#7d3f04] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#944d06]" />
                  <span>계곡 방어선 단계별 외형 진화</span>
                </span>
                <span className="text-[10.5px] font-black text-[#1d5e37]">
                  {bs.level === 0
                    ? '무방비 황무지'
                    : bs.level < 3
                    ? '목책 방벽 (적 감속)'
                    : '개경 석축 성벽'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className={`rounded-lg p-1.5 border ${bs.level === 0 ? 'bg-[#ffe9a8] border-[#c48216]' : 'bg-[#ecdbb7] border-[#c8a873]/60 opacity-75'}`}>
                  <div className="text-[10px] font-black text-[#5c3a21]">Lv.0 개방</div>
                  <div className="text-[9.5px] font-bold text-[#75502f]">방벽 없음</div>
                </div>
                <div className={`rounded-lg p-1.5 border ${bs.level >= 1 && bs.level <= 2 ? 'bg-[#ffe9a8] border-[#c48216]' : 'bg-[#ecdbb7] border-[#c8a873]/60 opacity-85'}`}>
                  <div className="text-[10px] font-black text-[#5c3a21]">Lv.1~2 목책</div>
                  <div className="text-[9.5px] font-bold text-[#1d5e37]">내구 +450/Lv</div>
                </div>
                <div className={`rounded-lg p-1.5 border ${bs.level >= 3 ? 'bg-[#ffe9a8] border-[#c48216]' : 'bg-[#ecdbb7] border-[#c8a873]/60 opacity-85'}`}>
                  <div className="text-[10px] font-black text-[#5c3a21]">Lv.3+ 석축</div>
                  <div className="text-[9.5px] font-bold text-[#8a3c0c]">강화 성벽</div>
                </div>
              </div>
            </div>
          )}

          {/* Watchtower Defense Quick Launch */}
          {buildingId === 'watchtower' && (
            <button
              onClick={() => {
                sound.drum();
                onClose();
                onStartDefense();
              }}
              className="w-full py-3 rounded-xl ks-btn-red text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>실시간 성문 웨이브 방어전 출격 (Wave {state.defenseWave})</span>
            </button>
          )}

          {/* Wilderness Construction or Upgrade Section */}
          <div className="rounded-xl bg-[#ecdbb7] border-2 border-[#c8a873] p-3">
            {bs.level === 0 && !isUpgrading && (
              <div className="flex items-center gap-3 mb-3 p-2.5 rounded-xl bg-[#f7ebd1] border border-[#c8a873]">
                <div className="w-16 h-16 rounded-xl bg-[#3c2411]/12 border border-[#c8a873] p-1 flex items-center justify-center shrink-0">
                  <AssetImg assetKey={def.assetKey} alt={def.name} className="w-full h-full object-contain drop-shadow" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-[#1d5e37] flex items-center gap-1">
                    <AssetImg assetKey="ui_plot_signpost" alt="개간" className="w-4 h-4 object-contain" />
                    <span>황무지 개간 및 신축</span>
                  </div>
                  <p className="text-[11px] font-bold text-[#5c3a21] mt-0.5 leading-snug">
                    빈 황무지 터를 개간해 {def.name}을(를) 세우면 고을 번영도와 전투력이 크게 상승합니다.
                  </p>
                  <div className="mt-1 text-[10px] font-black text-[#8f4c06]">
                    예상 건설 시간: 약 {def.initialBuildSec || 4}초
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-2 gap-1.5">
              <span className="text-xs font-black text-[#7d3f04] flex items-center gap-1">
                <ArrowUpCircle className="w-4 h-4 text-[#944d06]" />
                {bs.level === 0 ? `${def.name} 신축 (Lv.1)` : `Lv.${bs.level} → Lv.${bs.level + 1} 증축`}
              </span>
              {isUpgrading ? (
                <span className="text-xs font-black text-[#1b6e5e] tabular-nums">남은 시간 {formatSec(remSec)}</span>
              ) : (
                <span
                  data-testid="building-upgrade-preview"
                  className="px-2 py-0.5 rounded-full bg-[#2a6b3f]/15 border border-[#2a6b3f]/45 text-[10px] font-black text-[#1b5e34] tabular-nums"
                >
                  전투력 +{formatNum(Math.round(120 + (bs.level + 1) * 95))}
                </span>
              )}
            </div>

            {isUpgrading ? (
              <div className="flex gap-2">
                <button
                  onClick={() => onSpeedup(buildingId, 'item1m')}
                  className="flex-1 py-2 rounded-lg ks-btn-gold text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  가속령 ({state.bag.speedup_1m || 0})
                </button>
                <button
                  onClick={() => onSpeedup(buildingId, 'alliance')}
                  className="flex-1 py-2 rounded-lg ks-btn-celadon text-xs cursor-pointer"
                >
                  연맹 지원 (-30초)
                </button>
                <button
                  onClick={() => onSpeedup(buildingId, 'eunbyeong')}
                  className="px-3 py-2 rounded-lg ks-card border border-[#e6b85c]/50 text-[11px] font-bold text-[#7d3f04] cursor-pointer"
                >
                  은병 20
                </button>
              </div>
            ) : bs.level === 0 && state.buildings.gwana.level < def.unlockTownLevel ? (
              <div className="rounded-xl bg-[#4a2e16]/10 border border-[#b58a4a] p-3 text-center space-y-1">
                <div className="text-xs font-black text-[#9e2b20]">
                  관아 Lv.{def.unlockTownLevel} 달성 시 개척 해금!
                </div>
                <div className="text-[11px] font-bold text-[#5c3a21]">
                  현재 관아 Lv.{state.buildings.gwana.level} — 관아를 먼저 증축해 고을을 확장하세요.
                </div>
              </div>
            ) : (
              <>
                {/* v34 Side-by-Side Before→After Stat Delta Card (Lv.N → Lv.N+1) */}
                {(() => {
                  const curLv = bs.level;
                  const nxtLv = curLv + 1;
                  const powerGain = Math.round(120 + nxtLv * 95);
                  type DeltaRow = { label: string; before: string; after: string; delta: string };
                  const rows: DeltaRow[] = [];

                  if (def.produces) {
                    const resName =
                      def.produces === 'rice' ? '미곡' : def.produces === 'wood' ? '목재' : def.produces === 'stone' ? '석재' : '철광';
                    const basePerSec = def.baseProdPerSec || 1.2;
                    const workerMult = 1 + Math.max(1, bs.workers) * 0.25;
                    const curPerHr = curLv === 0 ? 0 : Math.round(basePerSec * curLv * workerMult * 3600);
                    const nxtPerHr = Math.round(basePerSec * nxtLv * workerMult * 3600);
                    rows.push({
                      label: '시간당 ' + resName + ' 생산',
                      before: formatNum(curPerHr) + '/시',
                      after: formatNum(nxtPerHr) + '/시',
                      delta: '+' + formatNum(nxtPerHr - curPerHr) + '/시',
                    });
                    if (def.maxWorkers) {
                      const curCap = curLv === 0 ? 0 : Math.min(def.maxWorkers, 2 + curLv);
                      const nxtCap = Math.min(def.maxWorkers, 2 + nxtLv);
                      rows.push({
                        label: '작업 효율 보너스',
                        before: '+' + (curLv * 8) + '%',
                        after: '+' + (nxtLv * 8) + '%',
                        delta: '+8%',
                      });
                      if (nxtCap > curCap) {
                        rows.push({
                          label: '배치 주민 상한',
                          before: curCap + '명',
                          after: nxtCap + '명',
                          delta: '+' + (nxtCap - curCap) + '명',
                        });
                      }
                    }
                  } else if (buildingId === 'gwana') {
                    rows.push({
                      label: '건물 최대 승급 상한',
                      before: 'Lv.' + curLv,
                      after: 'Lv.' + nxtLv,
                      delta: '+1단계',
                    });
                    rows.push({
                      label: '고을 주민 수용 상한',
                      before: (12 + curLv * 4) + '명',
                      after: (12 + nxtLv * 4) + '명',
                      delta: '+4명',
                    });
                  } else if (buildingId === 'barracks' || buildingId === 'archery' || buildingId === 'stables') {
                    const curCap = curLv === 0 ? 0 : 80 + curLv * 45;
                    const nxtCap = 80 + nxtLv * 45;
                    rows.push({
                      label: '병력 훈련 수용량',
                      before: formatNum(curCap) + '명',
                      after: formatNum(nxtCap) + '명',
                      delta: '+' + formatNum(nxtCap - curCap) + '명',
                    });
                    rows.push({
                      label: '훈련 속도 보너스',
                      before: '+' + (curLv * 4) + '%',
                      after: '+' + (nxtLv * 4) + '%',
                      delta: '+4%',
                    });
                  } else if (buildingId === 'hyeminguk') {
                    const curCap = curLv === 0 ? 0 : 120 + curLv * 80;
                    const nxtCap = 120 + nxtLv * 80;
                    rows.push({
                      label: '부상병 치료 수용량',
                      before: formatNum(curCap) + '명',
                      after: formatNum(nxtCap) + '명',
                      delta: '+' + formatNum(nxtCap - curCap) + '명',
                    });
                    rows.push({
                      label: '치료 속도 보너스',
                      before: '+' + (curLv * 5) + '%',
                      after: '+' + (nxtLv * 5) + '%',
                      delta: '+5%',
                    });
                  } else if (buildingId === 'wall' || buildingId === 'watchtower') {
                    const curHp = curLv === 0 ? 0 : 1200 + curLv * 420;
                    const nxtHp = 1200 + nxtLv * 420;
                    rows.push({
                      label: '방벽 최대 내구도',
                      before: formatNum(curHp),
                      after: formatNum(nxtHp),
                      delta: '+' + formatNum(nxtHp - curHp),
                    });
                    rows.push({
                      label: '수성전 방어 화력',
                      before: '+' + (curLv * 6) + '%',
                      after: '+' + (nxtLv * 6) + '%',
                      delta: '+6%',
                    });
                  } else if (buildingId === 'gukjagam') {
                    rows.push({
                      label: '학문 연구 속도',
                      before: '+' + (curLv * 5) + '%',
                      after: '+' + (nxtLv * 5) + '%',
                      delta: '+5%',
                    });
                  } else if (buildingId === 'houses') {
                    rows.push({
                      label: '거주 백성 수용',
                      before: (curLv * 3) + '명',
                      after: (nxtLv * 3) + '명',
                      delta: '+3명',
                    });
                    rows.push({
                      label: '고을 민심 회복',
                      before: '+' + (curLv * 4) + '%',
                      after: '+' + (nxtLv * 4) + '%',
                      delta: '+4%',
                    });
                  } else {
                    rows.push({
                      label: '시설 운영 효율',
                      before: '+' + (curLv * 6) + '%',
                      after: '+' + (nxtLv * 6) + '%',
                      delta: '+6%',
                    });
                  }

                  const curTotalPower = computeTotalPower(state);
                  rows.push({
                    label: '성주 총 전투력',
                    before: formatNum(curTotalPower),
                    after: formatNum(curTotalPower + powerGain),
                    delta: '+' + formatNum(powerGain),
                  });

                  return (
                    <div
                      data-testid="town-building-delta-card"
                      className="mb-2.5 rounded-xl bg-[#fbf3df] border-2 border-[#c8a363] p-2.5 shadow-inner"
                    >
                      <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-[#dcc392]">
                        <span className="text-[10.5px] font-black text-[#4a2b13] flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-[#c7770a]" />
                          <span>승급 효과 미리보기</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#4a2b13] text-[#ffe478] text-[9.5px] font-black tabular-nums">
                          {curLv === 0 ? '신축 → Lv.1' : 'Lv.' + curLv + ' → Lv.' + nxtLv}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {rows.map((r) => (
                          <div
                            key={r.label}
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#f3e5c5]/80 text-[10.5px]"
                          >
                            <span className="font-bold text-[#5c3a1d] truncate">{r.label}</span>
                            <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                              <span className="font-bold text-[#7c5c34]">{r.before}</span>
                              <span className="text-[#9e743c] font-black">→</span>
                              <span className="font-black text-[#2d1b0e]">{r.after}</span>
                              <span className="px-1.5 py-0.5 rounded-md bg-[#1d7a46] text-[#ecfff4] text-[9.5px] font-black">
                                {r.delta}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap gap-2 mb-2.5 text-[11px] font-bold">
                  {(['rice', 'wood', 'stone', 'iron'] as const).map((rk) =>
                    cost[rk] > 0 ? (
                      <div
                        key={rk}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded bg-[#f7ebd1] border ${
                          state.resources[rk] >= cost[rk]
                            ? 'border-[#36998b] text-[#2d1b0e]'
                            : 'border-[#ef4444]/80 text-[#b8251a]'
                        }`}
                      >
                        <AssetImg assetKey={`icon_${rk}`} className="w-3.5 h-3.5" />
                        <span>{formatNum(cost[rk])}</span>
                      </div>
                    ) : null
                  )}
                </div>
                <div className="space-y-2">
                  {hasShortfall && onTopUpResources && (
                    <button
                      type="button"
                      data-testid="building-topup-btn"
                      onClick={() => onTopUpResources(shortfalls)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-b from-[#ffb830] via-[#e88a12] to-[#c46306] border-2 border-[#fff2b2] shadow-[0_3px_0_#7d3902] text-[#2b1202] text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px]"
                    >
                      <Package className="w-4 h-4 shrink-0" />
                      <span>
                        {matchingChests > 0
                          ? `부족 자원 가방에서 즉시 보충 (상자 ${matchingChests}개 보유)`
                          : '부족 자원 가방에서 즉시 보충 (관아 긴급 보급)'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="building-upgrade-btn"
                    onClick={() => {
                      onUpgrade(buildingId);
                      if (bs.level === 0) onClose();
                    }}
                    className={`w-full min-h-[44px] py-2.5 rounded-xl text-xs cursor-pointer ${
                      bs.level === 0 ? 'ks-btn-green' : 'ks-btn-gold'
                    }`}
                  >
                    {bs.level === 0
                      ? `황무지 개간 · ${def.name} 신축 시작 (${def.initialBuildSec || 4}초)`
                      : `${def.name} Lv.${bs.level + 1} 증축 시작`}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Villager Assignment for Resource Buildings */}
          {bs.level > 0 && def.produces && def.maxWorkers && (
            <div className="rounded-xl bg-[#ecdbb7] border border-[#36998b] p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#1b6e5e] flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  배치 주민 ({bs.workers} / {def.maxWorkers})
                </span>
                <span className="text-[11px] text-[#63452a]">여유 백성: {freeVillagers}명</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => onAssignWorker(buildingId, -1)}
                  className="w-10 h-9 rounded-lg ks-card border border-[#b58a4a] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 text-center text-xs font-bold text-[#7d3f04]">
                  생산 보너스 +{Math.round(bs.workers * 35)}%
                </div>
                <button
                  onClick={() => onAssignWorker(buildingId, 1)}
                  className="w-10 h-9 rounded-lg ks-btn-celadon flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* GWANA: 5 Governor Decrees Shortcut */}
          {buildingId === 'gwana' && bs.level > 0 && (
            <div className="p-3 rounded-xl bg-[#fff8e8] border-2 border-[#c8a368] shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AssetImg assetKey="ui_edict" alt="영지 교서" className="w-8 h-8 object-contain shrink-0 drop-shadow" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[#3b200a]">영지 교서 · 5대 칙령</div>
                    <div className="text-[10px] font-bold text-[#6e4c2a] leading-snug">
                      긴급 동원 · 건설 박차 · 개경 축제 · 풍년 선포 · 별무반 총동원
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (onOpenDecrees) {
                      onClose();
                      onOpenDecrees();
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl ks-btn-green text-[11px] font-black shrink-0 cursor-pointer active:scale-95"
                >
                  교서 열기
                </button>
              </div>
            </div>
          )}

          {/* BARRACKS / ARCHERY / STABLES: Troop Training & Tier Promotion */}
          {bs.level > 0 && troopClassForBuilding && (
            <div className="space-y-2.5">
              {/* Counter Triangle Banner */}
              <div className="rounded-xl bg-[#f3e1bc] border-2 border-[#b98d4b] p-2 text-center text-[11px] font-black text-[#4d2809]">
                병종 상성: 신보군(보병) &gt; 신기군(기병) &gt; 고려 궁병 &gt; 신보군(보병)
              </div>

              {([troopClassForBuilding, ...(buildingId === 'barracks' ? (['monk'] as TroopClass[]) : [])]).map(
                (tc) => {
                  const tg = state.troops[tc];
                  const isTraining = Boolean(tg.trainingEndAt && tg.trainingEndAt > now);
                  const unitAsset =
                    tc === 'infantry'
                      ? 'unit_infantry'
                      : tc === 'archer'
                      ? 'unit_archer'
                      : tc === 'cavalry'
                      ? 'unit_cavalry'
                      : 'unit_monk';
                  return (
                    <div
                      key={tc}
                      className="rounded-xl bg-[#e7d4ad] border border-[#d6a954]/35 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <AssetImg assetKey={unitAsset} className="w-12 h-12 object-contain" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-black text-[#7d3f04]">{tg.name}</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#e6b85c]/25 text-[#944d06] text-[10px] font-black">
                                T{tg.tier}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#63452a]">
                              보유: <strong className="text-white">{tg.count}명</strong> · 부상: {tg.injured}명
                            </div>
                          </div>
                        </div>
                        {tg.tier < 10 && (
                          <button
                            onClick={() => onPromoteTroop(tc)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#5a3212] border border-[#ffd95e]/70 text-[10px] font-black text-[#7d3f04] cursor-pointer"
                          >
                            T{tg.tier + 1} 승급
                          </button>
                        )}
                      </div>

                      {isTraining && tg.trainingEndAt ? (
                        <div className="py-2 text-center rounded-lg bg-[#e7d4ad] text-xs font-bold text-[#1b6e5e]">
                          훈련 중 ({tg.trainingCount}명) · 남은 시간 {formatSec((tg.trainingEndAt - now) / 1000)}
                        </div>
                      ) : (() => {
                        const unitRice = 8 + tg.tier * 4;
                        const unitWood = 5 + tg.tier * 2;
                        const unitIron = 4 + tg.tier * 3;
                        const maxBatch = Math.min(
                          200,
                          Math.max(
                            1,
                            Math.min(
                              Math.floor(state.resources.rice / unitRice),
                              Math.floor(state.resources.wood / unitWood),
                              Math.floor(state.resources.iron / unitIron)
                            )
                          )
                        );
                        const presetKey = trainPresetByClass[tc] || 'max';
                        const qty25 = Math.max(1, Math.floor(maxBatch * 0.25));
                        const qty50 = Math.max(1, Math.floor(maxBatch * 0.5));
                        const selQty = presetKey === '25' ? qty25 : presetKey === '50' ? qty50 : maxBatch;
                        const estSec = Math.max(5, Math.round(selQty * 0.6));
                        const powerGain = selQty * (22 + tg.tier * 14);
                        const canTrain =
                          state.resources.rice >= selQty * unitRice &&
                          state.resources.wood >= selQty * unitWood &&
                          state.resources.iron >= selQty * unitIron;
                        return (
                          <div className="space-y-2">
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: '25', label: '25%', qty: qty25 },
                                  { id: '50', label: '50%', qty: qty50 },
                                  { id: 'max', label: '최대', qty: maxBatch },
                                ] as const
                              ).map((pr) => (
                                <button
                                  key={pr.id}
                                  type="button"
                                  data-testid={tc === troopClassForBuilding ? 'train-preset-' + pr.id : undefined}
                                  onClick={() => {
                                    sound.tap();
                                    setTrainPresetByClass((prev) => ({ ...prev, [tc]: pr.id }));
                                  }}
                                  className={
                                    'min-h-[44px] rounded-xl text-[11px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform ' +
                                    (presetKey === pr.id ? 'ks-btn-gold ring-2 ring-[#7a4105]' : 'ks-btn-wood text-[#ffe8a3]')
                                  }
                                >
                                  <span>{pr.label}</span>
                                  <span className="text-[9px] opacity-85 tabular-nums">{pr.qty}명</span>
                                </button>
                              ))}
                            </div>
                            <div className="rounded-xl bg-[#f7ead0] border border-[#c8a363] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] font-black">
                              <span className="text-[#5c3513] tabular-nums">
                                미곡 {formatNum(selQty * unitRice)} · 목재 {formatNum(selQty * unitWood)} · 철 {formatNum(selQty * unitIron)}
                              </span>
                              <span className="text-[#166534] shrink-0 tabular-nums">
                                {formatSec(estSec)} · +{formatNum(powerGain)}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={!canTrain}
                              onClick={() => onTrainTroops(tc, selQty)}
                              className={
                                'w-full min-h-[44px] py-2 rounded-xl text-xs font-black cursor-pointer ' +
                                (canTrain ? 'ks-btn-green' : 'bg-[#cbb894] text-[#735c3e] cursor-not-allowed')
                              }
                            >
                              {selQty}명 훈련 시작 (전투력 +{formatNum(powerGain)})
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* GUKJAGAM: 3-Branch Tech Tree */}
          {bs.level > 0 && buildingId === 'gukjagam' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {(['economy', 'growth', 'military'] as const).map((br) => (
                  <button
                    key={br}
                    onClick={() => {
                      sound.tap();
                      setTechBranch(br);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                      techBranch === br
                        ? 'ks-btn-celadon'
                        : 'bg-[#e7d4ad] text-[#6e4d2e] border border-[#c8a873]'
                    }`}
                  >
                    {br === 'economy' ? '경제' : br === 'growth' ? '성장' : '군사'}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {TECH_TREE.filter((t) => t.branch === techBranch).map((t) => {
                  const lv = state.tech[t.id] || 0;
                  const researchingThis = state.activeResearch?.techId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="rounded-xl bg-[#e7d4ad] border border-[#c8a873] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#1b6e5e] shrink-0" />
                          <span className="text-xs font-black text-[#2d1b0e]">{t.name}</span>
                          <span className="text-[10px] font-bold text-[#944d06]">
                            Lv.{lv}/{t.maxLevel}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#63452a] mt-0.5">{t.effectPerLevel}</p>
                      </div>
                      <button
                        onClick={() => onStartResearch(t.id)}
                        disabled={Boolean(state.activeResearch) || lv >= t.maxLevel}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${
                          researchingThis
                            ? 'bg-[#2ea84e] text-[#fff8e8]'
                            : state.activeResearch || lv >= t.maxLevel
                            ? 'bg-[#e7d4ad] text-[#6e6251]'
                            : 'ks-btn-gold'
                        }`}
                      >
                        {researchingThis ? '연구 중' : lv >= t.maxLevel ? '완료' : '연구'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WALL / WATCHTOWER: Wall Garrison 3-Hero Setup */}
          {(buildingId === 'wall' || buildingId === 'watchtower') && onOpenGarrison && (
            <div className="rounded-xl bg-[#f3e4c2] border-2 border-[#c69c58] p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#5c3615]">
                <Shield className="w-4 h-4 text-[#b56a0e]" />
                <span>계곡 방벽 수성 영웅 주둔</span>
              </div>
              <p className="text-[11px] font-bold text-[#6e4c2a]">
                성벽 내구도 보수, 수성 영웅 3인 편성 및 철벽 방어·화력 요격 진형을 지휘합니다.
              </p>
              <button
                data-testid="building-open-garrison"
                onClick={() => {
                  sound.tap();
                  onOpenGarrison();
                }}
                className="w-full py-2.5 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>방벽 주둔 편성 열기</span>
              </button>
            </div>
          )}

          {/* HYEMINGUK: Infirmary Healing with v35 44px+ 25% · 50% · 최대 Presets */}
          {bs.level > 0 && buildingId === 'hyeminguk' && (() => {
            const totalInjured = Object.values(state.troops).reduce((a, t) => a + t.injured, 0);
            const q25 = totalInjured > 0 ? Math.max(1, Math.floor(totalInjured * 0.25)) : 0;
            const q50 = totalInjured > 0 ? Math.max(1, Math.floor(totalInjured * 0.5)) : 0;
            const selHeal = healPreset === '25' ? q25 : healPreset === '50' ? q50 : totalInjured;
            const riceNeed = selHeal > 0 ? Math.max(1, Math.round(selHeal * 5)) : 0;
            const powerBack = selHeal * 35;
            return (
              <div className="rounded-xl bg-[#e7d4ad] border-2 border-[#5ca490]/60 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-black text-[#1b6e5e]">
                  <span className="flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4" />
                    <span>부상병 치료 및 백성 구호</span>
                  </span>
                  <span className="text-[#b91c1c] tabular-nums">총 부상병 {totalInjured}명</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: '25', label: '25%', qty: q25 },
                      { id: '50', label: '50%', qty: q50 },
                      { id: 'max', label: '최대', qty: totalInjured },
                    ] as const
                  ).map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      data-testid={'heal-preset-' + pr.id}
                      disabled={totalInjured === 0}
                      onClick={() => {
                        sound.tap();
                        setHealPreset(pr.id);
                      }}
                      className={
                        'min-h-[44px] rounded-xl text-[11px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-95 transition-transform ' +
                        (totalInjured === 0
                          ? 'bg-[#cbb894] text-[#735c3e] cursor-not-allowed'
                          : healPreset === pr.id
                          ? 'ks-btn-gold ring-2 ring-[#7a4105]'
                          : 'ks-btn-wood text-[#ffe8a3]')
                      }
                    >
                      <span>{pr.label}</span>
                      <span className="text-[9px] opacity-85 tabular-nums">{pr.qty}명</span>
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-[#f7ead0] border border-[#c8a363] px-2.5 py-1.5 flex items-center justify-between text-[10.5px] font-black">
                  <span className="text-[#5c3513] tabular-nums">미곡 {formatNum(riceNeed)} · 즉시 치료</span>
                  <span className="text-[#166534] tabular-nums">전투력 +{formatNum(powerBack)}</span>
                </div>
                <button
                  type="button"
                  disabled={totalInjured === 0}
                  onClick={() => onHealAll(selHeal)}
                  className={
                    'w-full min-h-[44px] py-2.5 rounded-xl text-xs font-black cursor-pointer ' +
                    (totalInjured === 0 ? 'bg-[#cbb894] text-[#735c3e] cursor-not-allowed' : 'ks-btn-celadon')
                  }
                >
                  {selHeal === totalInjured ? '전원 즉시 치료하기' : `${selHeal}명 즉시 치료하기`}
                </button>
              </div>
            );
          })()}

          {/* GAEKGWAN: Tavern Hero Gacha */}
          {bs.level > 0 && buildingId === 'gaekgwan' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-b from-[#2b1f14] to-[#17110c] border border-[#e6b85c]/55 p-3 text-center">
                <div className="flex items-center justify-center gap-1.5 text-sm font-black text-[#7d3f04] mb-1">
                  <Sparkles className="w-4 h-4 text-[#944d06]" />
                  <span>고려 명장 등용 (객관 모집)</span>
                </div>
                <p className="text-[11px] text-[#d6c7ac] mb-3">
                  보유 모집령: <strong className="text-[#1b6e5e]">{state.bag.recruit_token || 0}장</strong> · 은병:{' '}
                  <strong className="text-[#944d06]">{formatNum(state.resources.eunbyeong)}</strong>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleRecruit(1)}
                    className="py-2.5 rounded-xl ks-btn-celadon text-xs cursor-pointer"
                  >
                    1회 모집 (1장 / 은병 100)
                  </button>
                  <button
                    onClick={() => handleRecruit(10)}
                    className="py-2.5 rounded-xl ks-btn-gold text-xs cursor-pointer"
                  >
                    10회 대모집 (은병 900)
                  </button>
                </div>
              </div>

              {gachaResults && (
                <div
                  key={revealKey}
                  className={`relative overflow-hidden rounded-xl p-3 border-2 ${
                    revealTier === 'SSR'
                      ? 'bg-gradient-to-b from-[#3d290a]/95 to-[#171006]/95 border-[#ffe18c] shadow-[0_0_24px_rgba(240,201,110,0.45)]'
                      : revealTier === 'SR'
                      ? 'bg-gradient-to-b from-[#13332b]/95 to-[#0b1b17]/95 border-[#7fe0c5] shadow-[0_0_20px_rgba(107,185,164,0.35)]'
                      : 'bg-black/65 border-[#d6a954]/60'
                  }`}
                >
                  {/* Celadon / Gold Reveal Burst Ring */}
                  <div
                    className={`pointer-events-none absolute inset-0 rounded-full mx-auto my-auto w-48 h-48 animate-celadon-burst ${
                      revealTier === 'SSR'
                        ? 'bg-[radial-gradient(circle,rgba(255,225,140,0.8)_0%,rgba(230,184,92,0)_70%)]'
                        : 'bg-[radial-gradient(circle,rgba(127,224,197,0.75)_0%,rgba(92,164,144,0)_70%)]'
                    }`}
                  />
                  <div className="relative z-10 text-xs font-black text-center mb-2 flex items-center justify-center gap-1.5">
                    <span className={revealTier === 'SSR' ? 'text-[#7d3f04]' : 'text-[#1b6e5e]'}>
                      {revealTier === 'SSR'
                        ? '황금 대길! 고려 전설 명장 출현!'
                        : revealTier === 'SR'
                        ? '비색 청자 광채! 정예 장수 등용!'
                        : '객관 모집 결과'}
                    </span>
                    <span className="text-[10px] text-[#63452a]">({gachaResults.length}명)</span>
                  </div>
                  <div
                    className={`relative z-10 grid gap-1.5 ${
                      gachaResults.length === 1 ? 'grid-cols-1 max-w-[110px] mx-auto' : 'grid-cols-5'
                    }`}
                  >
                    {gachaResults.map((r, idx) => {
                      const h = HEROES[r.heroId];
                      return (
                        <div
                          key={idx}
                          style={{ animationDelay: `${idx * 70}ms` }}
                          className={`relative overflow-hidden rounded-lg p-1 text-center border animate-card-reveal ${
                            h.rarity === 'SSR'
                              ? 'border-[#ffd873] bg-[#fae090] shadow-[0_0_12px_rgba(255,216,115,0.5)]'
                              : h.rarity === 'SR'
                              ? 'border-[#6bb9a4] bg-[#e7d4ff] shadow-[0_0_10px_rgba(107,185,164,0.4)]'
                              : 'border-[#8a7a66] bg-[#efe0be]'
                          }`}
                        >
                          {h.rarity !== 'R' && (
                            <div className="pointer-events-none absolute inset-0 animate-shimmer" />
                          )}
                          <div className="relative">
                            <AssetImg assetKey={h.assetKey} className="w-full aspect-square object-cover rounded" />
                            <span
                              className={`absolute top-0.5 left-0.5 px-1 rounded text-[7px] font-black ${
                                h.rarity === 'SSR'
                                  ? 'bg-[#ffe18c] text-[#1a1004]'
                                  : h.rarity === 'SR'
                                  ? 'bg-[#6bb9a4] text-[#091c16]'
                                  : 'bg-[#5c5246] text-white'
                              }`}
                            >
                              {h.rarity}
                            </span>
                          </div>
                          <div className="text-[9px] font-black text-white truncate mt-0.5">{h.name}</div>
                          <div className="text-[8px] font-bold text-[#7d3f04]">
                            {r.isNew ? 'NEW!' : `+${r.shards}조각`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
