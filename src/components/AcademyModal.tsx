import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Lock, Sparkles, X, Zap } from 'lucide-react';
import { TECH_TREE, formatNum, formatSec } from '../data/gameData';
import type { GameState, TechDef } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface AcademyModalProps {
  state: GameState;
  onClose: () => void;
  onStartResearch: (techId: string) => void;
  onSpeedupResearch: () => void;
}

const BRANCH_TABS: { id: 'growth' | 'economy' | 'military'; label: string; badge: string }[] = [
  { id: 'growth', label: '성장', badge: '건설·연구' },
  { id: 'economy', label: '경제', badge: '자원 생산' },
  { id: 'military', label: '전투', badge: '공격·체력' },
];

// Node center positions in a 340 x 360 coordinate space (3 cols x 4 rows)
const COL_X = [60, 170, 280];
const ROW_Y = [46, 134, 222, 310];

export const AcademyModal: React.FC<AcademyModalProps> = ({
  state,
  onClose,
  onStartResearch,
  onSpeedupResearch,
}) => {
  const [branch, setBranch] = useState<'growth' | 'economy' | 'military'>('growth');
  const [selectedId, setSelectedId] = useState<string>('gro_architecture');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const branchNodes = TECH_TREE.filter((t) => t.branch === branch);
  const selectedTech: TechDef =
    branchNodes.find((t) => t.id === selectedId) || branchNodes[0];

  const handleSelectBranch = (b: 'growth' | 'economy' | 'military') => {
    sound.tap();
    setBranch(b);
    const first = TECH_TREE.find((t) => t.branch === b);
    if (first) setSelectedId(first.id);
  };

  const isNodeUnlocked = (t: TechDef) => {
    if (!t.prereq || t.prereq.length === 0) return true;
    return t.prereq.every((p) => (state.tech[p.id] || 0) >= p.level);
  };

  // Active research countdown
  const activeRes = state.activeResearch && state.activeResearch.endAt > now ? state.activeResearch : null;
  const activeResDef = activeRes ? TECH_TREE.find((t) => t.id === activeRes.techId) : null;
  const activeRemSec = activeRes ? Math.max(0, Math.ceil((activeRes.endAt - now) / 1000)) : 0;
  const activePct =
    activeRes && activeRes.totalSec > 0
      ? Math.min(100, Math.max(5, ((activeRes.totalSec - activeRemSec) / activeRes.totalSec) * 100))
      : 0;

  // Selected tech calculations
  const selLv = state.tech[selectedTech.id] || 0;
  const selMaxed = selLv >= selectedTech.maxLevel;
  const selUnlocked = isNodeUnlocked(selectedTech);
  const mult = Math.pow(1.4, selLv);
  const selCost = {
    rice: Math.round((selectedTech.baseCost.rice || 0) * mult),
    wood: Math.round((selectedTech.baseCost.wood || 0) * mult),
    stone: Math.round((selectedTech.baseCost.stone || 0) * mult),
    iron: Math.round((selectedTech.baseCost.iron || 0) * mult),
  };
  const canAffordSel =
    state.resources.rice >= selCost.rice &&
    state.resources.wood >= selCost.wood &&
    state.resources.stone >= selCost.stone &&
    state.resources.iron >= selCost.iron;

  const scholarSpeed = 1 + (state.tech.gro_scholar || 0) * 0.08;
  const estSec = Math.max(8, Math.round((selectedTech.baseSec * (1 + selLv * 0.35)) / scholarSpeed));

  const buildBuffPct = (state.tech.gro_architecture || 0) * 8;
  const prodBuffPct = (state.tech.eco_farming || 0) * 12 + (state.tech.eco_commerce || 0) * 10;
  const combatBuffPct = (state.tech.mil_infantry || 0) * 10 + (state.tech.mil_gunpowder || 0) * 12 + (state.tech.mil_command || 0) * 10;

  return (
    <div
      data-academy-modal="true"
      className="absolute inset-0 z-50 bg-[#241206]/75 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up"
    >
      <div className="w-full max-w-[430px] max-h-[90dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey="building_academy" alt="국자감" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                  국자감 · 기술 연구 트리
                </h3>
                <span className="px-1.5 py-0.5 rounded bg-[#2a1507] border border-[#e6b85c]/60 text-[9.5px] font-black text-[#ffd95e]">
                  Lv.{state.buildings.gukjagam?.level || 0}
                </span>
              </div>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                건설 +{buildBuffPct}% · 생산 +{prodBuffPct}% · 전투 +{combatBuffPct}% 적용 중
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

        {/* 3-Branch Tabs: 성장 / 경제 / 전투 */}
        <div className="px-3 pt-2 pb-1.5 bg-[#e6d1a5] border-b border-[#b98d4b] grid grid-cols-3 gap-1.5 shrink-0">
          {BRANCH_TABS.map((tb) => {
            const active = branch === tb.id;
            return (
              <button
                key={tb.id}
                data-academy-tab={tb.id}
                onClick={() => handleSelectBranch(tb.id)}
                className={`py-1.5 px-2 rounded-xl flex flex-col items-center leading-tight cursor-pointer transition-all ${
                  active ? 'ks-btn-gold text-[#381b04]' : 'ks-card text-[#5c3d1e]'
                }`}
              >
                <span className="text-[12px] font-black">{tb.label}</span>
                <span className="text-[9px] font-bold opacity-85">{tb.badge}</span>
              </button>
            );
          })}
        </div>

        {/* Active Research Countdown Banner + 1-Tap 가속 */}
        {activeRes && activeResDef && (
          <div className="mx-3 mt-2 rounded-xl border-2 border-[#c88c27] bg-gradient-to-r from-[#fff6d6] to-[#f8e1a3] p-2 flex items-center justify-between gap-2 shrink-0">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] font-black text-[#4d2405]">
                <span className="truncate flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-[#1e6346]" />
                  연구 중: {activeResDef.name} Lv.{(state.tech[activeResDef.id] || 0) + 1}
                </span>
                <span className="text-[#9a4a06] tabular-nums shrink-0">{formatSec(activeRemSec)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#d8be84] border border-[#9e7031] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2ea44f] to-[#65d46e] transition-all duration-300"
                  style={{ width: `${activePct}%` }}
                />
              </div>
            </div>
            <button
              data-research-speedup="true"
              onClick={onSpeedupResearch}
              className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              가속
            </button>
          </div>
        )}

        {/* Visual Connected Tech Node Graph */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-3 py-2 bg-gradient-to-b from-[#faf0d7] to-[#efdcb6]">
          <div className="relative mx-auto w-[340px] h-[356px] rounded-2xl border-2 border-[#c49c5e] bg-[radial-gradient(circle_at_50%_18%,#fffaf0_0%,#f1dfb8_70%,#e3ca97_100%)] shadow-inner overflow-hidden">
            {/* SVG Connecting Prerequisite Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 340 356">
              {branchNodes.map((node) =>
                (node.prereq || []).map((p) => {
                  const parent = branchNodes.find((n) => n.id === p.id);
                  if (!parent) return null;
                  const x1 = COL_X[parent.col];
                  const y1 = ROW_Y[parent.row];
                  const x2 = COL_X[node.col];
                  const y2 = ROW_Y[node.row];
                  const met = (state.tech[p.id] || 0) >= p.level;
                  const midY = (y1 + y2) / 2;
                  const d = `M ${x1} ${y1 + 26} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2 - 26}`;
                  return (
                    <g key={`${parent.id}-${node.id}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={met ? '#5c3108' : '#b89f74'}
                        strokeWidth={met ? 6 : 4}
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={met ? '#f5b82e' : '#d9c49e'}
                        strokeWidth={met ? 3 : 2}
                        strokeDasharray={met ? undefined : '5 4'}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })
              )}
            </svg>

            {/* Wooden / Gold Tech Node Cards */}
            {branchNodes.map((node) => {
              const lv = state.tech[node.id] || 0;
              const unlocked = isNodeUnlocked(node);
              const maxed = lv >= node.maxLevel;
              const isSelected = selectedTech.id === node.id;
              const isResearching = activeRes?.techId === node.id;
              const cx = COL_X[node.col];
              const cy = ROW_Y[node.row];
              return (
                <button
                  key={node.id}
                  data-tech-node={node.id}
                  onClick={() => {
                    sound.tap();
                    setSelectedId(node.id);
                  }}
                  style={{ left: cx - 52, top: cy - 34 }}
                  className={`absolute w-[104px] rounded-xl p-1.5 border-2 flex flex-col items-center text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#b56608] bg-gradient-to-b from-[#fff5cb] to-[#f4cf72] shadow-[0_0_0_3px_rgba(245,184,46,0.45),0_4px_10px_rgba(68,36,8,0.28)] scale-[1.04] z-20'
                      : maxed
                      ? 'border-[#2b7a4b] bg-gradient-to-b from-[#ecfdf5] to-[#c7f2d8] z-10'
                      : unlocked
                      ? 'border-[#8f602d] bg-gradient-to-b from-[#fffaf0] to-[#eed9ae] z-10'
                      : 'border-[#b79f78] bg-[#e5d5b5]/90 opacity-80 z-10'
                  }`}
                >
                  <div className="flex items-center justify-between w-full px-0.5">
                    <span className="text-base leading-none">{node.icon}</span>
                    {isResearching ? (
                      <span className="px-1 py-0.2 rounded bg-[#1e6346] text-[#fff8e0] text-[8px] font-black animate-pulse">
                        연구중
                      </span>
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-[#7a6042]" />
                    ) : maxed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1e6346]" />
                    ) : (
                      <span className="px-1 rounded bg-[#5c3108] text-[#ffd95e] text-[8.5px] font-black tabular-nums">
                        Lv.{lv}/{node.maxLevel}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-black text-[#2d1b0e] truncate w-full mt-0.5 leading-tight">
                    {node.name}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#d2ba88] overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-[#d97706] to-[#f5b82e]"
                      style={{ width: `${(lv / node.maxLevel) * 100}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Node Bottom Detail Drawer */}
        <div className="px-3 py-2.5 bg-[#ecd7ab] border-t-2 border-[#a87b39] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#fff8e8] border-2 border-[#b5843d] flex items-center justify-center text-lg shrink-0">
                {selectedTech.icon}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-[#381b04] truncate">{selectedTech.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#5c3108] text-[#ffd95e] text-[9.5px] font-black tabular-nums">
                    Lv.{selLv}/{selectedTech.maxLevel}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-[#63452a] truncate">{selectedTech.desc}</p>
              </div>
            </div>
            <div className="px-2 py-1 rounded-lg bg-[#fff8e8] border border-[#c89a4d] text-right shrink-0">
              <div className="text-[9px] font-bold text-[#7c532c]">{selectedTech.effectLabel}</div>
              <div className="text-[11px] font-black text-[#1e6346] tabular-nums">
                +{selLv * selectedTech.percentPerLevel}%
                {!selMaxed && (
                  <span className="text-[#b45309]"> → +{(selLv + 1) * selectedTech.percentPerLevel}%</span>
                )}
              </div>
            </div>
          </div>

          {/* Resource Cost Pills */}
          {!selMaxed && (
            <div className="flex items-center flex-wrap gap-1.5">
              {[
                { key: 'icon_rice', val: selCost.rice, have: state.resources.rice },
                { key: 'icon_wood', val: selCost.wood, have: state.resources.wood },
                { key: 'icon_stone', val: selCost.stone, have: state.resources.stone },
                { key: 'icon_iron', val: selCost.iron, have: state.resources.iron },
              ]
                .filter((r) => r.val > 0)
                .map((r) => (
                  <span
                    key={r.key}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10.5px] font-black tabular-nums ${
                      r.have >= r.val
                        ? 'bg-[#fff8e8] border-[#c8a363] text-[#2d1b0e]'
                        : 'bg-[#fde8e8] border-[#dc2626] text-[#991b1b]'
                    }`}
                  >
                    <AssetImg assetKey={r.key} alt="" className="w-3.5 h-3.5 object-contain" />
                    {formatNum(r.val)}
                  </span>
                ))}
              <span className="ml-auto inline-flex items-center gap-0.5 text-[10.5px] font-black text-[#6e3e12]">
                <Clock className="w-3 h-3" />
                {formatSec(estSec)}
              </span>
            </div>
          )}

          {/* Start Research Button */}
          {selMaxed ? (
            <div className="w-full py-2 rounded-xl bg-[#d1f2dc] border-2 border-[#2b7a4b] text-center text-xs font-black text-[#14532d] flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              최고 단계 연구 완료!
            </div>
          ) : !selUnlocked ? (
            <div className="w-full py-2 rounded-xl bg-[#dfd0b0] border-2 border-[#a88d62] text-center text-[11px] font-black text-[#6e4c23] flex items-center justify-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              선행 연구를 먼저 완료하세요
            </div>
          ) : (
            <button
              data-research-start="true"
              disabled={Boolean(activeRes) || !canAffordSel}
              onClick={() => onStartResearch(selectedTech.id)}
              className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                Boolean(activeRes) || !canAffordSel
                  ? 'bg-[#cbb894] text-[#735c3e] border-2 border-[#9e865e]'
                  : 'ks-btn-green'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {activeRes ? '다른 연구 진행 중' : `연구 시작 (Lv.${selLv + 1})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
