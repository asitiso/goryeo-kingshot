import React, { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  HeartPulse,
  Minus,
  Plus,
  ScrollText,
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
  onSpeedup: (id: BuildingId, mode: 'item1m' | 'eunbyeong' | 'alliance') => void;
  onAssignWorker: (id: BuildingId, delta: number) => void;
  onTrainTroops: (type: TroopClass, count: number) => void;
  onPromoteTroop: (type: TroopClass) => void;
  onHealAll: () => void;
  onStartResearch: (techId: string) => void;
  onIssueEdict: (edictId: string) => void;
  onRecruit: (times: 1 | 10) => { heroId: string; isNew: boolean; shards: number }[];
  onStartDefense: () => void;
}

export const BuildingModal: React.FC<BuildingModalProps> = ({
  buildingId,
  state,
  onClose,
  onUpgrade,
  onSpeedup,
  onAssignWorker,
  onTrainTroops,
  onPromoteTroop,
  onHealAll,
  onStartResearch,
  onIssueEdict,
  onRecruit,
  onStartDefense,
}) => {
  const def = BUILDINGS[buildingId];
  const bs = state.buildings[buildingId];
  const now = Date.now();
  const isUpgrading = Boolean(bs.upgradeEndAt && bs.upgradeEndAt > now);
  const remSec = isUpgrading && bs.upgradeEndAt ? Math.ceil((bs.upgradeEndAt - now) / 1000) : 0;
  const cost = getBuildingUpgradeCost(buildingId, bs.level);

  const [techBranch, setTechBranch] = useState<'economy' | 'growth' | 'military'>('economy');
  const [gachaResults, setGachaResults] = useState<{ heroId: string; isNew: boolean; shards: number }[] | null>(null);
  const [revealKey, setRevealKey] = useState(0);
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
    const res = onRecruit(times);
    if (res.length > 0) {
      setGachaResults(res);
    }
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/75 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up">
      <div className="w-full max-w-[430px] max-h-[86dvh] goryeo-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d6a954]/35 bg-black/35">
          <div className="flex items-center gap-2.5">
            <div className="w-12 h-12 rounded-xl bg-[#271e16] border border-[#e6b85c]/50 p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey={def.assetKey} className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif-kr text-base font-black text-[#ffe6a3]">{def.name}</h3>
                <span className="px-1.5 py-0.5 rounded bg-[#e6b85c]/20 border border-[#e6b85c]/50 text-[10px] font-black text-[#f0c96e]">
                  Lv.{bs.level}
                </span>
              </div>
              <p className="text-[11px] text-[#cbbba0]">{def.role}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-black/50 border border-[#d6a954]/35 flex items-center justify-center text-[#e5d7be] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3.5">
          <p className="text-xs text-[#d8cab0] leading-relaxed">{def.description}</p>

          {/* Watchtower Defense Quick Launch */}
          {buildingId === 'watchtower' && (
            <button
              onClick={() => {
                sound.drum();
                onClose();
                onStartDefense();
              }}
              className="w-full py-3 rounded-xl goryeo-btn-crimson text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>실시간 성문 웨이브 방어전 출격 (Wave {state.defenseWave})</span>
            </button>
          )}

          {/* Upgrade Section */}
          <div className="rounded-xl bg-black/40 border border-[#d6a954]/30 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-[#ffe6a3] flex items-center gap-1">
                <ArrowUpCircle className="w-4 h-4 text-[#f0c96e]" />
                Lv.{bs.level + 1} 증축
              </span>
              {isUpgrading && (
                <span className="text-xs font-black text-[#8ae3c8] tabular-nums">남은 시간 {formatSec(remSec)}</span>
              )}
            </div>

            {isUpgrading ? (
              <div className="flex gap-2">
                <button
                  onClick={() => onSpeedup(buildingId, 'item1m')}
                  className="flex-1 py-2 rounded-lg goryeo-btn-gold text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  가속령 ({state.bag.speedup_1m || 0})
                </button>
                <button
                  onClick={() => onSpeedup(buildingId, 'alliance')}
                  className="flex-1 py-2 rounded-lg goryeo-btn-celadon text-xs cursor-pointer"
                >
                  연맹 지원 (-30초)
                </button>
                <button
                  onClick={() => onSpeedup(buildingId, 'eunbyeong')}
                  className="px-3 py-2 rounded-lg bg-[#2a2017] border border-[#e6b85c]/50 text-[11px] font-bold text-[#ffe6a3] cursor-pointer"
                >
                  은병 20
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mb-2.5 text-[11px] font-bold">
                  {(['rice', 'wood', 'stone', 'iron'] as const).map((rk) =>
                    cost[rk] > 0 ? (
                      <div
                        key={rk}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 border ${
                          state.resources[rk] >= cost[rk]
                            ? 'border-[#5ca490]/40 text-[#e8dcc2]'
                            : 'border-[#ef4444]/60 text-[#ff8f8f]'
                        }`}
                      >
                        <AssetImg assetKey={`icon_${rk}`} className="w-3.5 h-3.5" />
                        <span>{formatNum(cost[rk])}</span>
                      </div>
                    ) : null
                  )}
                </div>
                <button
                  onClick={() => onUpgrade(buildingId)}
                  className="w-full py-2.5 rounded-xl goryeo-btn-gold text-xs cursor-pointer"
                >
                  {def.name} Lv.{bs.level + 1} 증축 시작
                </button>
              </>
            )}
          </div>

          {/* Villager Assignment for Resource Buildings */}
          {def.produces && def.maxWorkers && (
            <div className="rounded-xl bg-black/40 border border-[#5ca490]/40 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#9be8d2] flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  배치 주민 ({bs.workers} / {def.maxWorkers})
                </span>
                <span className="text-[11px] text-[#cbbba0]">여유 백성: {freeVillagers}명</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => onAssignWorker(buildingId, -1)}
                  className="w-10 h-9 rounded-lg bg-[#2a2017] border border-[#d6a954]/40 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 text-center text-xs font-bold text-[#ffe6a3]">
                  생산 보너스 +{Math.round(bs.workers * 35)}%
                </div>
                <button
                  onClick={() => onAssignWorker(buildingId, 1)}
                  className="w-10 h-9 rounded-lg goryeo-btn-celadon flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* GWANA: 6 Governor Edicts (조정 교서) */}
          {buildingId === 'gwana' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-[#ffe6a3] flex items-center gap-1">
                  <ScrollText className="w-4 h-4 text-[#f0c96e]" />
                  조정 교서 (6종 발령)
                </h4>
                <span className="text-[10px] text-[#9be8d2]">
                  민심 {state.morale}% · 건강 {state.health}%
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {EDICTS.map((ed) => {
                  const cdEnd = state.edictCooldowns[ed.id] || 0;
                  const onCd = cdEnd > now;
                  const activeEnd = state.activeBuffs[ed.buffType] || 0;
                  const isActive = activeEnd > now;
                  return (
                    <div
                      key={ed.id}
                      className="rounded-xl bg-black/45 border border-[#d6a954]/30 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-[#fff3d4]">{ed.name}</span>
                          <span className="text-[10px] text-[#b9a585]">{ed.hanja}</span>
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded bg-[#5ca490]/30 text-[#8ae3c8] text-[9px] font-bold">
                              적용 중
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[#cbbba0] mt-0.5">{ed.desc}</p>
                      </div>
                      <button
                        onClick={() => onIssueEdict(ed.id)}
                        disabled={onCd}
                        className={`px-3 py-2 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${
                          onCd
                            ? 'bg-black/50 text-[#7d705c] border border-[#524636]'
                            : 'goryeo-btn-celadon'
                        }`}
                      >
                        {onCd ? formatSec((cdEnd - now) / 1000) : '발령'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BARRACKS / ARCHERY / STABLES: Troop Training & Tier Promotion */}
          {troopClassForBuilding && (
            <div className="space-y-2.5">
              {/* Counter Triangle Banner */}
              <div className="rounded-xl bg-[#182622] border border-[#5ca490]/45 p-2 text-center text-[11px] font-bold text-[#a9eedb]">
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
                      className="rounded-xl bg-black/45 border border-[#d6a954]/35 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <AssetImg assetKey={unitAsset} className="w-12 h-12 object-contain" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-black text-[#ffe6a3]">{tg.name}</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#e6b85c]/25 text-[#f0c96e] text-[10px] font-black">
                                T{tg.tier}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#cbbba0]">
                              보유: <strong className="text-white">{tg.count}명</strong> · 부상: {tg.injured}명
                            </div>
                          </div>
                        </div>
                        {tg.tier < 10 && (
                          <button
                            onClick={() => onPromoteTroop(tc)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#2f2318] border border-[#e6b85c]/60 text-[10px] font-black text-[#ffe6a3] cursor-pointer"
                          >
                            T{tg.tier + 1} 승급
                          </button>
                        )}
                      </div>

                      {isTraining && tg.trainingEndAt ? (
                        <div className="py-2 text-center rounded-lg bg-black/50 text-xs font-bold text-[#8ae3c8]">
                          훈련 중 ({tg.trainingCount}명) · 남은 시간 {formatSec((tg.trainingEndAt - now) / 1000)}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => onTrainTroops(tc, 15)}
                            className="py-2 rounded-lg goryeo-btn-celadon text-xs cursor-pointer"
                          >
                            15명 훈련
                          </button>
                          <button
                            onClick={() => onTrainTroops(tc, 35)}
                            className="py-2 rounded-lg goryeo-btn-gold text-xs cursor-pointer"
                          >
                            35명 대량 훈련
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* GUKJAGAM: 3-Branch Tech Tree */}
          {buildingId === 'gukjagam' && (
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
                        ? 'goryeo-btn-celadon'
                        : 'bg-black/45 text-[#bda98c] border border-[#d6a954]/25'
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
                      className="rounded-xl bg-black/45 border border-[#d6a954]/30 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#6bb9a4] shrink-0" />
                          <span className="text-xs font-black text-[#fff3d4]">{t.name}</span>
                          <span className="text-[10px] font-bold text-[#f0c96e]">
                            Lv.{lv}/{t.maxLevel}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#cbbba0] mt-0.5">{t.effectPerLevel}</p>
                      </div>
                      <button
                        onClick={() => onStartResearch(t.id)}
                        disabled={Boolean(state.activeResearch) || lv >= t.maxLevel}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${
                          researchingThis
                            ? 'bg-[#2a5c4a] text-[#a9eedb]'
                            : state.activeResearch || lv >= t.maxLevel
                            ? 'bg-black/50 text-[#6e6251]'
                            : 'goryeo-btn-gold'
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

          {/* HYEMINGUK: Infirmary Healing */}
          {buildingId === 'hyeminguk' && (
            <div className="rounded-xl bg-black/45 border border-[#5ca490]/45 p-3 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-[#9be8d2]">
                <HeartPulse className="w-4 h-4" />
                <span>부상병 치료 및 백성 구호</span>
              </div>
              <div className="text-xs text-[#d6c7ac]">
                현재 총 부상병:{' '}
                <strong className="text-[#ff8f8f]">
                  {Object.values(state.troops).reduce((a, t) => a + t.injured, 0)}명
                </strong>
              </div>
              <button
                onClick={onHealAll}
                className="w-full py-2.5 rounded-xl goryeo-btn-celadon text-xs cursor-pointer"
              >
                전원 즉시 치료하기
              </button>
            </div>
          )}

          {/* GAEKGWAN: Tavern Hero Gacha */}
          {buildingId === 'gaekgwan' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-b from-[#2b1f14] to-[#17110c] border border-[#e6b85c]/55 p-3 text-center">
                <div className="flex items-center justify-center gap-1.5 text-sm font-black text-[#ffe6a3] mb-1">
                  <Sparkles className="w-4 h-4 text-[#f0c96e]" />
                  <span>고려 명장 등용 (객관 모집)</span>
                </div>
                <p className="text-[11px] text-[#d6c7ac] mb-3">
                  보유 모집령: <strong className="text-[#8ae3c8]">{state.bag.recruit_token || 0}장</strong> · 은병:{' '}
                  <strong className="text-[#f0c96e]">{formatNum(state.resources.eunbyeong)}</strong>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleRecruit(1)}
                    className="py-2.5 rounded-xl goryeo-btn-celadon text-xs cursor-pointer"
                  >
                    1회 모집 (1장 / 은병 100)
                  </button>
                  <button
                    onClick={() => handleRecruit(10)}
                    className="py-2.5 rounded-xl goryeo-btn-gold text-xs cursor-pointer"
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
                    <span className={revealTier === 'SSR' ? 'text-[#ffe6a3]' : 'text-[#9be8d2]'}>
                      {revealTier === 'SSR'
                        ? '👑 황금 대길! 고려 전설 명장 출현!'
                        : revealTier === 'SR'
                        ? '🏺 비색 청자 광채! 정예 장수 등용!'
                        : '✨ 객관 모집 결과'}
                    </span>
                    <span className="text-[10px] text-[#cbbba0]">({gachaResults.length}명)</span>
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
                              ? 'border-[#ffd873] bg-[#4a3210]/90 shadow-[0_0_12px_rgba(255,216,115,0.5)]'
                              : h.rarity === 'SR'
                              ? 'border-[#6bb9a4] bg-[#193b32]/90 shadow-[0_0_10px_rgba(107,185,164,0.4)]'
                              : 'border-[#8a7a66] bg-[#241e18]/85'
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
                          <div className="text-[8px] font-bold text-[#ffe6a3]">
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
