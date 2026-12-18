import React, { useMemo, useState } from 'react';
import { Clock, Flag, Shield, Swords, Users, X, Zap } from 'lucide-react';
import {
  HEROES,
  HERO_LIST,
  TROOP_RATIO_PRESETS,
  createInitialMarchPresets,
  formatNum,
  getHeroDualSkills,
  getHeroStats,
} from '../data/gameData';
import type { GameState, WorldTile } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playWoodClick } from '../utils/sound';

interface WorldMarchModalProps {
  state: GameState;
  tile: WorldTile;
  initialRally?: boolean;
  onClose: () => void;
  onSavePreset?: (
    slot: 1 | 2 | 3 | 4 | 5 | 6,
    payload: { name?: string; heroes: string[]; infPct: number; cavPct: number; arcPct: number }
  ) => void;
  onConfirmMarch: (config: {
    heroes: string[];
    troopMix: { infantry: number; cavalry: number; archer: number };
    ratioLabel: string;
    isRally?: boolean;
  }) => void;
}

export const WorldMarchModal: React.FC<WorldMarchModalProps> = ({
  state,
  tile,
  initialRally = false,
  onClose,
  onSavePreset,
  onConfirmMarch,
}) => {
  const unlocked = useMemo(() => HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked), [state.heroes]);
  const [selectedHeroes, setSelectedHeroes] = useState<string[]>(() => {
    const initial = state.squad.slice(0, 3);
    return initial.length > 0 ? initial : unlocked.slice(0, 3).map((h) => h.id);
  });
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>('balanced');
  const savedPresets = useMemo(
    () => (state.marchPresets && state.marchPresets.length === 6 ? state.marchPresets : createInitialMarchPresets()),
    [state.marchPresets]
  );
  const [activeSlot, setActiveSlot] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  const maxInf = Math.max(10, state.troops.infantry.count);
  const maxCav = Math.max(10, state.troops.cavalry.count);
  const maxArc = Math.max(10, state.troops.archer.count);
  const marchCap = Math.min(maxInf + maxCav + maxArc, 80 + selectedHeroes.length * 40);

  const computeFromRatio = (infPct: number, cavPct: number, arcPct: number) => {
    const inf = Math.min(maxInf, Math.round((marchCap * infPct) / 100));
    const cav = Math.min(maxCav, Math.round((marchCap * cavPct) / 100));
    const arc = Math.min(maxArc, Math.round((marchCap * arcPct) / 100));
    return { infantry: inf, cavalry: cav, archer: arc };
  };

  const [troopMix, setTroopMix] = useState(() => computeFromRatio(50, 20, 30));

  const loadSavedSlot = (slotNum: 1 | 2 | 3 | 4 | 5 | 6) => {
    const slotDef = savedPresets.find((p) => p.slot === slotNum);
    if (!slotDef) return;
    sound.tap();
    setActiveSlot(slotNum);
    setActivePresetId('custom_slot_' + slotNum);
    const validHeroes = slotDef.heroes.filter((id) => state.heroes[id]?.unlocked);
    const fallbackHeroes = unlocked.map((h) => h.id).filter((id) => !validHeroes.includes(id));
    const mergedHeroes = [...validHeroes, ...fallbackHeroes].slice(0, 3);
    setSelectedHeroes(mergedHeroes);
    setTroopMix(computeFromRatio(slotDef.infPct, slotDef.cavPct, slotDef.arcPct));
  };

  const handleSaveCurrentSlot = () => {
    if (!onSavePreset) return;
    const sum = Math.max(1, troopMix.infantry + troopMix.cavalry + troopMix.archer);
    const infPct = Math.round((troopMix.infantry / sum) * 100);
    const cavPct = Math.round((troopMix.cavalry / sum) * 100);
    const arcPct = Math.max(0, 100 - infPct - cavPct);
    const curSlot = savedPresets.find((p) => p.slot === activeSlot);
    onSavePreset(activeSlot, {
      name: curSlot?.name,
      heroes: selectedHeroes.slice(0, 3),
      infPct,
      cavPct,
      arcPct,
    });
  };

  const QUICK_RATIO_PRESETS = [
    { id: 'balanced', name: '균형', ratioText: '5:2:3', inf: 50, cav: 20, arc: 30 },
    { id: 'wall', name: '방벽', ratioText: '6:2:2', inf: 60, cav: 20, arc: 20 },
    { id: 'charge', name: '돌격', ratioText: '3:4:3', inf: 30, cav: 40, arc: 30 },
    { id: 'firepower', name: '화력', ratioText: '3:2:5', inf: 30, cav: 20, arc: 50 },
  ] as const;

  const applyQuickRatio = (preset: (typeof QUICK_RATIO_PRESETS)[number]) => {
    sound.tap();
    setActivePresetId(preset.id);
    setTroopMix(computeFromRatio(preset.inf, preset.cav, preset.arc));
  };

  const totalSent = troopMix.infantry + troopMix.cavalry + troopMix.archer;
  const safeTotal = Math.max(1, totalSent);
  const infPct = Math.round((troopMix.infantry / safeTotal) * 100);
  const cavPct = Math.round((troopMix.cavalry / safeTotal) * 100);
  const arcPct = Math.max(0, 100 - infPct - cavPct);

  const counterAdvice = useMemo(() => {
    if (tile.type === 'rice' || tile.type === 'wood' || tile.type === 'stone' || tile.type === 'iron') {
      return {
        label: '채집 적재 +10%',
        detail: '자원 채집 최적화',
        tone: 'good' as const,
      };
    }
    if (tile.type === 'khitan') {
      // 거란 기마대 -> 보병 방벽 우위
      if (infPct >= 50) return { label: '상성 유리 +15%', detail: '보병 방벽이 거란 기병 제압', tone: 'good' as const };
      if (infPct >= 38) return { label: '상성 균형 +5%', detail: '보병 비중을 높이면 더 유리', tone: 'mid' as const };
      return { label: '상성 주의 -5%', detail: '기병 상대로 보병 50%+ 권장', tone: 'warn' as const };
    }
    if (tile.type === 'bandit') {
      // 도적단(보병 위주) -> 궁병 화력 우위
      if (arcPct >= 40) return { label: '상성 유리 +15%', detail: '궁병 집중 사격으로 도적단 제압', tone: 'good' as const };
      if (arcPct >= 28) return { label: '상성 균형 +8%', detail: '안정적인 균형 토벌 편성', tone: 'mid' as const };
      return { label: '상성 주의 -5%', detail: '도적단 상대로 궁병 30%+ 권장', tone: 'warn' as const };
    }
    if (tile.type === 'mongol' || tile.type === 'boss') {
      // 몽골/보스 -> 기병 돌격 또는 화력 집중
      if (cavPct >= 35 || arcPct >= 45) return { label: '상성 유리 +15%', detail: '강적 돌파 화력 최적화', tone: 'good' as const };
      if (infPct >= 45) return { label: '상성 균형 +8%', detail: '견고한 방어 유지 편성', tone: 'mid' as const };
      return { label: '상성 균형 +5%', detail: '돌격·화력 프리셋 추천', tone: 'mid' as const };
    }
    // 성채/왕성 등
    if (infPct >= 45 && arcPct >= 25) return { label: '상성 유리 +12%', detail: '공성 정석 균형 편성', tone: 'good' as const };
    return { label: '상성 균형 +6%', detail: '다목적 출정 편성', tone: 'mid' as const };
  }, [tile.type, infPct, cavPct, arcPct]);
  const captainId = selectedHeroes[0] || 'gang_gamchan';
  const captainDef = HEROES[captainId];
  const captainJoiner = getHeroDualSkills(captainId).expedition[0];
  const isGather = tile.type === 'rice' || tile.type === 'wood' || tile.type === 'stone' || tile.type === 'iron';
  const staminaCost = isGather ? 5 : 10;

  const marchPower = useMemo(() => {
    const heroPow = selectedHeroes.reduce((acc, id) => acc + getHeroStats(id, state).power, 0);
    return heroPow + totalSent * 55;
  }, [selectedHeroes, state, totalSent]);

  const activePreset = QUICK_RATIO_PRESETS.find((p) => p.id === activePresetId) || TROOP_RATIO_PRESETS.find((p) => p.id === activePresetId);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] max-h-[90dvh] ks-panel rounded-2xl flex flex-col overflow-hidden animate-ks-sheet-up">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm flex items-center gap-1.5 truncate">
              {isGather ? <Flag className="w-4 h-4 text-[#7bf28a]" /> : <Swords className="w-4 h-4 text-[#ffd95e]" />}
              <span>부대 출정 편성 · {tile.name}</span>
            </h3>
            <p className="text-[10px] font-bold text-[#f5e2bf]">
              3영웅 편성 (주장 1 + 부장 2) · 병종 비율 프리셋 선택
            </p>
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

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {/* v25: 6-Slot Saved March Formation Presets */}
          <div className="ks-card rounded-xl p-2 border-2 border-[#c89649] space-y-1.5" data-testid="march-presets-bar">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-black text-[#2d1b0e] truncate">
                부대 출정 프리셋 · {activeSlot}번 {savedPresets.find((p) => p.slot === activeSlot)?.name}
              </span>
              {onSavePreset && (
                <button
                  type="button"
                  data-testid="march-preset-save-btn"
                  onClick={handleSaveCurrentSlot}
                  className="px-2 py-0.5 rounded-lg ks-btn-green text-[9.5px] font-black cursor-pointer shrink-0"
                >
                  현재 편성 저장
                </button>
              )}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {savedPresets.map((p) => {
                const isSel = activeSlot === p.slot;
                return (
                  <button
                    key={p.slot}
                    type="button"
                    data-testid={'march-preset-slot-' + p.slot}
                    onClick={() => loadSavedSlot(p.slot)}
                    className={[
                      'py-1 rounded-lg text-center cursor-pointer transition-all',
                      isSel
                        ? 'ks-btn-gold text-[#2b1504]'
                        : 'ks-card-inset text-[#4a2b13] border border-[#b98d4b]',
                    ].join(' ')}
                  >
                    <div className="text-[11px] font-black leading-none">{p.slot}</div>
                    <div className="text-[7.5px] font-bold truncate px-0.5 mt-0.5 opacity-90">
                      {p.name.split(' ')[0]}
                    </div>
                  </button>
                );
              })}
            </div>
            {(() => {
              const cur = savedPresets.find((p) => p.slot === activeSlot);
              if (!cur) return null;
              return (
                <div className="text-[9px] font-bold text-[#6a4420] flex items-center justify-between px-0.5">
                  <span>저장 비율: 보 {cur.infPct}% · 기 {cur.cavPct}% · 궁 {cur.arcPct}%</span>
                  <span>1탭 불러오기</span>
                </div>
              );
            })()}
          </div>

          {/* 3-Hero Formation */}
          <div className="ks-card rounded-xl p-2.5 border border-[#c8a873]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black text-[#2d1b0e] flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-[#1d7366]" />
                <span>출정 영웅 (탭하여 교체)</span>
              </span>
              <span className="text-[10px] font-black text-[#8a4706]">출정 전투력 {formatNum(marchPower)}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const hid = selectedHeroes[slotIdx];
                const hDef = hid ? HEROES[hid] : null;
                const isCaptain = slotIdx === 0;
                return (
                  <button
                    key={slotIdx}
                    onClick={() => {
                      sound.tap();
                      setPickingSlot(pickingSlot === slotIdx ? null : slotIdx);
                    }}
                    className={[
                      'rounded-xl p-1.5 flex flex-col items-center border-2 cursor-pointer transition-all',
                      pickingSlot === slotIdx
                        ? 'bg-[#fff6dc] border-[#e04338]'
                        : isCaptain
                        ? 'bg-[#fff7e0] border-[#f5b427]'
                        : 'ks-card-inset border-[#b98d4b]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'px-1.5 py-0.5 rounded text-[8.5px] font-black mb-1',
                        isCaptain ? 'bg-[#b52a20] text-[#fff5dc]' : 'bg-[#4a2c14] text-[#ffe478]',
                      ].join(' ')}
                    >
                      {isCaptain ? '★ 주장 (1스킬)' : `부장 ${slotIdx}`}
                    </span>
                    {hDef ? (
                      <>
                        <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#6e4520]">
                          <AssetImg assetKey={hDef.assetKey} alt={hDef.name} className="w-full h-full object-cover" />
                        </div>
                        <span className="text-[10px] font-black text-[#2d1b0e] mt-1 truncate w-full text-center">
                          {hDef.name}
                        </span>
                      </>
                    ) : (
                      <div className="w-11 h-11 rounded-lg border border-dashed border-[#8f6439] flex items-center justify-center text-[10px] text-[#7a5b39]">
                        +선택
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Captain Joiner Skill Banner */}
            {captainDef && (
              <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#1d7366]/15 border border-[#1d7366]/40 text-[9.5px] font-black text-[#14574d]">
                ★ 주장 [{captainDef.name}] 원정 1스킬 적용: {captainJoiner.joinerBadge}
              </div>
            )}

            {/* Inline Hero Picker */}
            {pickingSlot !== null && (
              <div className="mt-2 pt-2 border-t border-[#d6ba86]">
                <div className="text-[9.5px] font-black text-[#63452a] mb-1">
                  {pickingSlot === 0 ? '주장' : `부장 ${pickingSlot}`} 영웅 선택:
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {unlocked.map((h) => {
                    const already = selectedHeroes.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        onClick={() => {
                          sound.tap();
                          setSelectedHeroes((prev) => {
                            const next = [...prev];
                            const existingIdx = next.indexOf(h.id);
                            if (existingIdx >= 0 && existingIdx !== pickingSlot) {
                              const tmp = next[pickingSlot];
                              next[pickingSlot] = h.id;
                              if (tmp) next[existingIdx] = tmp;
                            } else {
                              next[pickingSlot] = h.id;
                            }
                            return next;
                          });
                          setPickingSlot(null);
                        }}
                        className={[
                          'px-2 py-1 rounded-lg text-[9.5px] font-black shrink-0 border cursor-pointer',
                          already
                            ? 'bg-[#f5b82e]/30 border-[#b87b14] text-[#5c3a1e]'
                            : 'bg-[#fffaf0] border-[#c8a873] text-[#2d1b0e]',
                        ].join(' ')}
                      >
                        {h.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Kingshot Troop Ratio Presets */}
          <div className="ks-card rounded-xl p-2.5 border border-[#c8a873] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-[#2d1b0e] flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#8a4706]" />
                <span>병종 비율 프리셋 (보병/기병/궁병)</span>
              </span>
              <span className="text-[10px] font-black text-[#1d7366] tabular-nums">
                출정 규모 {totalSent} / {marchCap}
              </span>
            </div>

            {/* v32 Live 3-Color Troop Composition Bar + Counter Advantage Badge */}
            <div className="space-y-1.5" data-testid="march-ratio-bar">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 text-[9.5px] font-black tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#146e3a]">
                    <span className="w-2 h-2 rounded-full bg-[#2eb866]" />
                    보병 {infPct}% ({troopMix.infantry})
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#995c06]">
                    <span className="w-2 h-2 rounded-full bg-[#e6a119]" />
                    기병 {cavPct}% ({troopMix.cavalry})
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#146b60]">
                    <span className="w-2 h-2 rounded-full bg-[#26a69a]" />
                    궁병 {arcPct}% ({troopMix.archer})
                  </span>
                </div>
              </div>
              <div className="w-full h-3.5 rounded-full bg-[#3b210e] p-0.5 border border-[#a87b3c] shadow-inner flex overflow-hidden gap-0.5">
                {infPct > 0 && (
                  <div
                    className="h-full rounded-l-full bg-gradient-to-b from-[#4be086] to-[#1d8f4c] transition-all duration-200"
                    style={{ width: infPct + '%' }}
                  />
                )}
                {cavPct > 0 && (
                  <div
                    className="h-full bg-gradient-to-b from-[#ffe066] to-[#cc8008] transition-all duration-200"
                    style={{ width: cavPct + '%' }}
                  />
                )}
                {arcPct > 0 && (
                  <div
                    className="h-full rounded-r-full bg-gradient-to-b from-[#5ae0cf] to-[#167d70] transition-all duration-200"
                    style={{ width: arcPct + '%' }}
                  />
                )}
              </div>
            </div>

            {/* v32 44px+ 1-Tap 4-Preset Troop Ratio Buttons */}
            <div className="grid grid-cols-4 gap-1" data-testid="march-quick-ratio-bar">
              {QUICK_RATIO_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`ratio-preset-${p.id}`}
                    onClick={() => applyQuickRatio(p)}
                    className={[
                      'min-h-[46px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all',
                      active
                        ? 'ks-btn-gold text-[#2b1504] shadow-md ring-2 ring-[#fff2b2]'
                        : 'ks-card-inset text-[#4a2b13] border border-[#b98d4b]',
                    ].join(' ')}
                  >
                    <span className="text-[11px] font-black leading-tight">{p.name}</span>
                    <span className="text-[9.5px] font-black opacity-90 tabular-nums mt-0.5">
                      {p.ratioText}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* v32 Inline Counter Triangle + Live Target Advantage Badge */}
            <div
              data-testid="march-counter-triangle"
              className="px-2.5 py-1.5 rounded-xl bg-[#efe0bf] border border-[#cfa86a] flex items-center justify-between gap-1.5 text-[9.5px] font-black text-[#4a280d]"
            >
              <div className="min-w-0 flex flex-col gap-0.5">
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#1f9e55]/15 text-[#146e3a] border border-[#1f9e55]/35">보병</span>
                  <span className="text-[#8a5312]">▶</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#d98a0c]/15 text-[#8a4d04] border border-[#d98a0c]/40">기병</span>
                  <span className="text-[#8a5312]">▶</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#1d7366]/15 text-[#14574d] border border-[#1d7366]/35">궁병</span>
                  <span className="text-[#8a5312]">▶</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#1f9e55]/15 text-[#146e3a] border border-[#1f9e55]/35">보병</span>
                </div>
                <span className="text-[8.5px] font-bold text-[#6e461d] truncate">{counterAdvice.detail}</span>
              </div>
              <span
                data-testid="march-counter-badge"
                className={[
                  'px-2 py-1 rounded-full text-[9.5px] font-black shrink-0 border shadow-sm',
                  counterAdvice.tone === 'good'
                    ? 'bg-gradient-to-b from-[#2ca352] to-[#1b6e35] text-[#fffbe6] border-[#9ff5b8]'
                    : counterAdvice.tone === 'mid'
                    ? 'bg-[#4a2c14] text-[#ffe478] border-[#d6a34f]'
                    : 'bg-gradient-to-b from-[#c73c2e] to-[#8f2218] text-[#fff4f0] border-[#ffaba3]',
                ].join(' ')}
              >
                {counterAdvice.label}
              </span>
            </div>

            {/* Live Sliders */}
            <div className="space-y-1.5 pt-1">
              {(
                [
                  { key: 'infantry' as const, label: '신보군 (보병)', max: maxInf, color: 'accent-[#1f9e55]' },
                  { key: 'cavalry' as const, label: '신기군 (기병)', max: maxCav, color: 'accent-[#d98a0c]' },
                  { key: 'archer' as const, label: '궁병대 (궁병)', max: maxArc, color: 'accent-[#1d7366]' },
                ] as const
              ).map((row) => (
                <div key={row.key} className="flex items-center gap-2 text-[10px] font-black text-[#2d1b0e]">
                  <span className="w-24 shrink-0">{row.label}</span>
                  <input
                    type="range"
                    min={0}
                    max={row.max}
                    value={troopMix[row.key]}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setTroopMix((prev) => ({ ...prev, [row.key]: Number(e.target.value) }));
                    }}
                    className={`flex-1 h-2 rounded-lg ${row.color} cursor-pointer`}
                  />
                  <span className="w-10 text-right tabular-nums text-[#8a4706]">{troopMix[row.key]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Summary & March CTA */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl ks-card-inset text-[10.5px] font-black text-[#3b2412]">
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#8a4706]" />행군 시간: {tile.type === 'boss' ? '18초' : '14초'}</span>
            <span className="flex items-center gap-1"><Flag className="w-3.5 h-3.5 text-[#b52a20]" />행군 대열: {state.marches.length}/4</span>
            <span className="flex items-center gap-0.5 text-[#8a4706]">
              <Zap className="w-3.5 h-3.5 text-[#248732]" />
              체력 -{staminaCost}
            </span>
          </div>

          {isGather ? (
            <button
              data-testid="confirm-march-btn"
              onClick={() => {
                playWoodClick();
                onConfirmMarch({
                  heroes: selectedHeroes,
                  troopMix,
                  ratioLabel: activePreset ? `${activePreset.name} ${activePreset.ratioText}` : '수동 편성',
                  isRally: false,
                });
                onClose();
              }}
              className="w-full py-3 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              <span>채집 부대 출정</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                data-testid="confirm-march-btn"
                onClick={() => {
                  playWoodClick();
                  onConfirmMarch({
                    heroes: selectedHeroes,
                    troopMix,
                    ratioLabel: activePreset ? `${activePreset.name} ${activePreset.ratioText}` : '수동 편성',
                    isRally: tile.type === 'boss',
                  });
                  onClose();
                }}
                className="py-3 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>{tile.type === 'boss' ? '연맹 집결 발사' : '토벌 부대 출정'}</span>
              </button>
              <button
                data-testid="confirm-rally-btn"
                onClick={() => {
                  playWoodClick();
                  onConfirmMarch({
                    heroes: selectedHeroes,
                    troopMix,
                    ratioLabel: activePreset ? `${activePreset.name} ${activePreset.ratioText}` : '집결 편성',
                    isRally: true,
                  });
                  onClose();
                }}
                className="py-3 rounded-xl ks-btn-red text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>{initialRally ? '연맹 집결 즉시 발사 (4인)' : '연맹 집결 (4인)'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
