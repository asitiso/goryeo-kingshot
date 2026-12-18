import React, { useMemo, useState } from 'react';
import { Check, Shield, Sparkles, Swords, Wrench, X } from 'lucide-react';
import {
  GARRISON_FORMATIONS,
  HEROES,
  HERO_LIST,
  computeWallGarrisonPower,
  createInitialWallGarrison,
  createInitialMarchPresets,
  formatNum,
  getHeroDualSkills,
  getHeroStats,
} from '../data/gameData';
import type { GameState, GarrisonFormation } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const TROOP_LABEL: Record<string, string> = {
  infantry: '보병',
  cavalry: '기병',
  archer: '궁병',
  monk: '승병',
};

export const GarrisonModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onRepairWall: () => void;
  onSetHeroes: (heroIds: string[]) => void;
  onSetFormation: (formation: GarrisonFormation) => void;
}> = ({ state, onClose, onRepairWall, onSetHeroes, onSetFormation }) => {
  const [editingSlot, setEditingSlot] = useState<number | null>(null);

  const wallLv = state.buildings.wall?.level || 0;
  const maxDurability = 1200 + wallLv * 250;
  const wg = state.wallGarrison || createInitialWallGarrison();
  const curDurability = Math.min(maxDurability, wg.durability);
  const durPct = Math.max(0, Math.min(100, Math.round((curDurability / maxDurability) * 100)));
  const garrisonPower = computeWallGarrisonPower(state);

  const unlockedHeroes = useMemo(
    () =>
      HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked).sort(
        (a, b) => getHeroStats(b.id, state).power - getHeroStats(a.id, state).power
      ),
    [state]
  );

  const leadHeroId = wg.heroes[0] || unlockedHeroes[0]?.id || 'gang_gamchan';
  const leadHeroDef = HEROES[leadHeroId];
  const leadExpSkill = getHeroDualSkills(leadHeroId).expedition[0];

  const handlePickHero = (heroId: string) => {
    if (editingSlot === null) return;
    const next = [...wg.heroes];
    while (next.length < 3) next.push(unlockedHeroes[next.length]?.id || heroId);
    const existingIdx = next.indexOf(heroId);
    if (existingIdx !== -1 && existingIdx !== editingSlot) {
      next[existingIdx] = next[editingSlot];
    }
    next[editingSlot] = heroId;
    onSetHeroes(next);
    setEditingSlot(null);
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/72 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="garrison-modal"
    >
      <div
        className="w-full max-w-[404px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2a1608] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Shield className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                계곡 방벽 주둔
              </h2>
              <div className="text-[9.5px] font-bold text-[#ffd95e]">
                {wallLv > 0 ? '방벽 Lv.' + wallLv + ' · 수성 영웅 3인 지휘' : '방벽 미건설 · 임시 목책 수비'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="garrison-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Wall Durability Card */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#4a2b13] border-2 border-[#c88d32] flex items-center justify-center shrink-0 overflow-hidden">
                  <AssetImg
                    assetKey={wallLv >= 3 ? 'building_wall_fortress' : 'building_wall_palisade'}
                    alt="계곡 방벽"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-black text-[#2d1b0e]">성벽 내구도</div>
                  <div className="text-[12px] font-black text-[#1f7a32] tabular-nums" data-testid="wall-durability-text">
                    {durPct}% ({curDurability.toLocaleString()} / {maxDurability.toLocaleString()})
                  </div>
                </div>
              </div>
              <button
                data-testid="wall-repair-btn"
                disabled={curDurability >= maxDurability}
                onClick={onRepairWall}
                className={
                  'px-3 py-2 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer ' +
                  (curDurability < maxDurability
                    ? 'ks-btn-green'
                    : 'bg-[#cbbba0] text-[#7a6952] border border-[#a8967a] cursor-not-allowed')
                }
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{curDurability < maxDurability ? '성벽 수리' : '완충됨'}</span>
              </button>
            </div>
            <div className="h-3 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#28943c] via-[#4cd662] to-[#9cf58b] transition-all duration-300"
                style={{ width: durPct + '%' }}
              />
            </div>
          </div>

          {/* v25: 6-Slot Quick Preset Load */}
          <div className="ks-card rounded-2xl p-2 space-y-1.5" data-testid="garrison-preset-bar">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-black text-[#2d1b0e]">출정 프리셋 빠른 불러오기 (6슬롯)</span>
              <span className="text-[9px] font-bold text-[#7c562c]">1탭 주둔 영웅 적용</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {(state.marchPresets && state.marchPresets.length === 6
                ? state.marchPresets
                : createInitialMarchPresets()
              ).map((p) => (
                <button
                  key={p.slot}
                  type="button"
                  data-testid={'garrison-preset-slot-' + p.slot}
                  onClick={() => {
                    sound.tap();
                    const valid = p.heroes.filter((id) => state.heroes[id]?.unlocked);
                    const fallback = unlockedHeroes.map((h) => h.id).filter((id) => !valid.includes(id));
                    onSetHeroes([...valid, ...fallback].slice(0, 3));
                  }}
                  className="py-1 rounded-lg ks-card-inset border border-[#b98d4b] hover:bg-[#fff6dc] text-center cursor-pointer"
                >
                  <div className="text-[10.5px] font-black text-[#2d1b0e] leading-none">{p.slot}</div>
                  <div className="text-[7px] font-bold text-[#6a4420] truncate px-0.5 mt-0.5">{p.name.split(' ')[0]}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 3-Hero Garrison Slots + Lead Skill Bonus + Total Defense Power */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-black text-[#5c3615] flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-[#a65a0b]" />
                수성 영웅 3인 편성
              </span>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ks-res-pill">
                <AssetImg assetKey="icon_power" alt="수성 전투력" className="w-3.5 h-3.5 object-contain" />
                <span className="text-[11px] font-black text-[#ffe68a] tabular-nums" data-testid="garrison-defense-power">
                  수성력 {formatNum(garrisonPower.total)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const hid = wg.heroes[slotIdx];
                const hDef = hid ? HEROES[hid] : null;
                const hStat = hid ? getHeroStats(hid, state) : null;
                const isEditing = editingSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    data-testid={'garrison-hero-slot-' + slotIdx}
                    onClick={() => {
                      sound.tap();
                      setEditingSlot(isEditing ? null : slotIdx);
                    }}
                    className={
                      'rounded-xl p-1.5 border-2 flex flex-col items-center text-center transition-all cursor-pointer ' +
                      (isEditing
                        ? 'bg-[#fff3c2] border-[#d4890d] ring-2 ring-[#ffd95e]'
                        : 'bg-[#fbf1dc] border-[#c49c62]')
                    }
                  >
                    <span className="text-[8.5px] font-black text-[#8f5212] mb-0.5">
                      {slotIdx === 0 ? '수성 주장' : '수성 부장 ' + slotIdx}
                    </span>
                    {hDef ? (
                      <>
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden border-2 border-[#a87028] bg-[#3b200d]">
                          <AssetImg assetKey={hDef.assetKey} alt={hDef.name} className="w-full h-full object-cover" />
                          <span className="absolute bottom-0 right-0 px-1 bg-[#2a1506]/90 text-[7.5px] font-black text-[#ffd95e]">
                            {TROOP_LABEL[hDef.troopClass]}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-black text-[#2d1b0e] truncate w-full mt-1">
                          {hDef.name}
                        </div>
                        <div className="text-[8.5px] font-bold text-[#7d5125] tabular-nums">
                          전투력 {formatNum(hStat?.power || 0)}
                        </div>
                      </>
                    ) : (
                      <div className="w-12 h-12 rounded-xl border border-dashed border-[#a87c43] flex items-center justify-center text-[10px] font-bold text-[#8a6539]">
                        배치
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Inline Hero Picker */}
            {editingSlot !== null && (
              <div className="rounded-xl bg-[#efe0bd] border border-[#b58d52] p-2 space-y-1.5">
                <div className="text-[9.5px] font-black text-[#5c3615]">
                  {editingSlot === 0 ? '수성 주장' : '수성 부장 ' + editingSlot} 선택
                </div>
                <div className="grid grid-cols-3 gap-1.5 max-h-[120px] overflow-y-auto no-scrollbar">
                  {unlockedHeroes.map((h) => {
                    const selected = wg.heroes.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        onClick={() => handlePickHero(h.id)}
                        className={
                          'px-1.5 py-1 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer ' +
                          (selected ? 'bg-[#ffe9a8] border-[#c47c12]' : 'bg-[#fbf2dc] border-[#cbb082]')
                        }
                      >
                        <AssetImg assetKey={h.assetKey} alt={h.name} className="w-6 h-6 rounded-md object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[9.5px] font-black text-[#2d1b0e] truncate">{h.name}</div>
                          <div className="text-[8px] font-bold text-[#7d5125]">{TROOP_LABEL[h.troopClass]}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lead Hero Expedition Skill #1 Defense Bonus */}
            {leadHeroDef && leadExpSkill && (
              <div className="rounded-xl bg-[#f3e3bf] border border-[#c69d5c] p-2 flex items-start gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#3b200d] border border-[#ffd95e] flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4 text-[#ffd95e]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black text-[#6e3b09]">
                    주장 {leadHeroDef.name} 원정 1번 스킬 수성 적용 · {leadExpSkill.name}
                  </div>
                  <div className="text-[9px] font-bold text-[#5d4024] leading-snug mt-0.5">
                    {leadExpSkill.desc}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Garrison Formation Selector */}
          <div className="ks-card rounded-2xl p-2.5 space-y-2">
            <div className="text-[11.5px] font-black text-[#5c3615] flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-[#1f7a32]" />
              수성 진형 선택
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['iron_wall', 'firepower'] as GarrisonFormation[]).map((fKey) => {
                const f = GARRISON_FORMATIONS[fKey];
                const active = wg.formation === fKey;
                return (
                  <button
                    key={fKey}
                    data-testid={'garrison-formation-' + fKey}
                    onClick={() => onSetFormation(fKey)}
                    className={
                      'rounded-xl p-2.5 border-2 text-left transition-all cursor-pointer relative ' +
                      (active
                        ? 'bg-gradient-to-b from-[#fff5cc] to-[#f4d47c] border-[#c47a0e] shadow-md'
                        : 'bg-[#f8ecd4] border-[#cfb280]')
                    }
                  >
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#248732] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                      </span>
                    )}
                    <div className="text-[12px] font-black text-[#2d1b0e]">{f.name}</div>
                    <div className="text-[9.5px] font-black text-[#8f5212] mt-0.5">{f.ratioLabel}</div>
                    <div className="mt-1 inline-block px-1.5 py-0.5 rounded-md bg-[#248732]/15 text-[8.5px] font-black text-[#1d6e29]">
                      {f.bonusLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
