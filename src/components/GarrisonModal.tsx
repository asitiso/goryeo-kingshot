import React, { useMemo, useState } from 'react';
import { Check, Crown, Shield, Sparkles, Swords, Wrench, X } from 'lucide-react';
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
  onSetHeroes: (heroIds: string[], customToast?: string) => void;
  onSetFormation: (formation: GarrisonFormation) => void;
}> = ({ state, onClose, onRepairWall, onSetHeroes, onSetFormation }) => {
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [deltaBanner, setDeltaBanner] = useState<string | null>(null);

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

  // Defense buff summary from wall + formation + garrisoned heroes
  const garrisonBuffs = useMemo(() => {
    const form = GARRISON_FORMATIONS[wg.formation] || GARRISON_FORMATIONS.iron_wall;
    const isIronWall = wg.formation === 'iron_wall';
    let infCount = 0;
    let arcCount = 0;
    let totalStars = 0;
    for (const hid of wg.heroes.slice(0, 3)) {
      const def = HEROES[hid];
      const hs = state.heroes[hid];
      if (!def || !hs?.unlocked) continue;
      if (def.troopClass === 'infantry' || def.troopClass === 'monk') infCount += 1;
      if (def.troopClass === 'archer') arcCount += 1;
      totalStars += hs.stars || 1;
    }
    const wallDefPct = (isIronWall ? 18 : 8) + wallLv * 4 + infCount * 6 + totalStars * 2;
    const rangedDmgPct = (isIronWall ? 8 : 18) + wallLv * 3 + arcCount * 7 + totalStars * 2;
    return {
      wallDefPct,
      rangedDmgPct,
      formationName: form.name,
      defMultiplier: form.defMultiplier,
    };
  }, [wg.formation, wg.heroes, wallLv, state.heroes]);

  // Optimal 3 defense heroes (prioritizing highest defense + power)
  const bestDefenseHeroIds = useMemo(() => {
    return [...unlockedHeroes]
      .sort((a, b) => {
        const sa = getHeroStats(a.id, state);
        const sb = getHeroStats(b.id, state);
        const scoreA = sa.power + sa.def * 3 + (a.troopClass === 'infantry' || a.troopClass === 'monk' ? 120 : 0);
        const scoreB = sb.power + sb.def * 3 + (b.troopClass === 'infantry' || b.troopClass === 'monk' ? 120 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 3)
      .map((h) => h.id);
  }, [unlockedHeroes, state]);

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

  const handleAutoAssignOptimal = () => {
    if (bestDefenseHeroIds.length === 0) return;
    const curHeroPower = wg.heroes.slice(0, 3).reduce((s, id) => {
      if (!state.heroes[id]?.unlocked) return s;
      return s + getHeroStats(id, state).power;
    }, 0);
    const nextHeroPower = bestDefenseHeroIds.reduce((s, id) => s + getHeroStats(id, state).power, 0);
    const delta = Math.round((nextHeroPower - curHeroPower) * garrisonBuffs.defMultiplier);

    const leadName = HEROES[bestDefenseHeroIds[0]]?.name || '최정예 명장';
    const msg =
      delta > 0
        ? `최적 수성 자동 배치 완료! (${leadName} 주장 · 수성력 +${formatNum(delta)})`
        : `최적 수성 진용 적용 완료! (${leadName} 외 최정예 3인 배치)`;

    onSetHeroes(bestDefenseHeroIds, msg);
    setEditingSlot(null);
    const k = Date.now();
    setFlashKey(k);
    setDeltaBanner(delta > 0 ? `최적 편성 적용! 수성력 +${formatNum(delta)}` : '최정예 수성 3인 배치 완료!');
    window.setTimeout(() => {
      setDeltaBanner((cur) => (cur ? null : cur));
    }, 2000);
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
                계곡 방벽 주둔 · 수성 편성
              </h2>
              <div className="text-[9.5px] font-bold text-[#ffd95e]">
                {wallLv > 0 ? '방벽 Lv.' + wallLv + ' · 주장 1인 + 부장 2인 수성 지휘' : '방벽 미건설 · 임시 목책 수비'}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="garrison-modal-close"
            className="w-8 h-8 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* Warm-Oak 3-Hero Garrison Showcase + Defense Buff Summary + 1-Tap Auto-Assign */}
          <div
            key={flashKey}
            className={[
              'rounded-2xl bg-gradient-to-b from-[#5a381e] via-[#4a2d18] to-[#3a210f] border-2 border-[#d49635] p-3 text-[#fff6df] shadow-md space-y-2.5',
              flashKey > 0 ? 'animate-ks-forge-flash' : '',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-black text-[#ffe68a] flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-[#ffd95e]" />
                <span>수성 영웅 3인 진용</span>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-[#2b1709] border border-[#c88d32] text-[10px] font-black text-[#ffd95e]">
                {garrisonBuffs.formationName}
              </span>
            </div>

            {deltaBanner && (
              <div
                data-testid="garrison-auto-assign-banner"
                className="px-2.5 py-1.5 rounded-xl bg-[#1f7a32] border border-[#8cf29b] text-[10.5px] font-black text-white flex items-center justify-center gap-1 shadow"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ffe68a]" />
                <span>{deltaBanner}</span>
              </div>
            )}

            {/* Active Defense Buff Summary Bar */}
            <div
              data-testid="garrison-buff-summary"
              className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#2b1709]/85 border border-[#8f5d24] p-2 text-center"
            >
              <div className="rounded-lg bg-[#3e2310] py-1 px-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">방벽 방어력</div>
                <div className="text-[12px] font-black text-[#7bf28a] tabular-nums">
                  +{garrisonBuffs.wallDefPct}%
                </div>
              </div>
              <div className="rounded-lg bg-[#3e2310] py-1 px-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">원거리 피해</div>
                <div className="text-[12px] font-black text-[#ffe68a] tabular-nums">
                  +{garrisonBuffs.rangedDmgPct}%
                </div>
              </div>
              <div className="rounded-lg bg-[#3e2310] py-1 px-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">수성 전투력</div>
                <div
                  className="text-[12px] font-black text-[#ffd95e] tabular-nums"
                  data-testid="garrison-defense-power"
                >
                  {formatNum(garrisonPower.total)}
                </div>
              </div>
            </div>

            {/* 3-Hero Garrison Showcase Slots */}
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const hid = wg.heroes[slotIdx];
                const hDef = hid ? HEROES[hid] : null;
                const hStat = hid ? getHeroStats(hid, state) : null;
                const hs = hid ? state.heroes[hid] : null;
                const isEditing = editingSlot === slotIdx;
                const isLead = slotIdx === 0;
                return (
                  <button
                    key={slotIdx}
                    data-testid={'garrison-hero-slot-' + slotIdx}
                    onClick={() => {
                      sound.tap();
                      setEditingSlot(isEditing ? null : slotIdx);
                    }}
                    className={[
                      'rounded-xl p-1.5 border-2 flex flex-col items-center text-center transition-all cursor-pointer relative',
                      isEditing
                        ? 'bg-[#fff3c2] border-[#ffd95e] ring-2 ring-[#ffd95e] scale-[1.03]'
                        : isLead
                          ? 'bg-gradient-to-b from-[#fbf3df] to-[#f1dcb2] border-[#e09d2c]'
                          : 'bg-gradient-to-b from-[#fbf3df] to-[#f0dfbd] border-[#b78c52]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'text-[8.5px] font-black mb-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full',
                        isLead
                          ? 'bg-[#8f4906] text-[#ffe68a]'
                          : 'bg-[#e6d0a8] text-[#5c3615]',
                      ].join(' ')}
                    >
                      {isLead && <Crown className="w-2.5 h-2.5" />}
                      <span>{isLead ? '주장' : '부장 ' + slotIdx}</span>
                    </span>
                    {hDef ? (
                      <>
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden border-2 border-[#a87028] bg-[#3b200d] shadow-inner">
                          <AssetImg assetKey={hDef.assetKey} alt={hDef.name} className="w-full h-full object-cover" />
                          <span className="absolute bottom-0 right-0 px-1 bg-[#2a1506]/90 text-[7.5px] font-black text-[#ffd95e]">
                            {TROOP_LABEL[hDef.troopClass]}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-black text-[#2d1b0e] truncate w-full mt-1 leading-tight">
                          {hDef.name}
                        </div>
                        <div className="text-[8.5px] font-black text-[#7d4912] tabular-nums">
                          Lv.{hs?.level || 1} · {formatNum(hStat?.power || 0)}
                        </div>
                      </>
                    ) : (
                      <div className="w-12 h-12 rounded-xl border-2 border-dashed border-[#b6925e] flex items-center justify-center text-[10px] font-black text-[#8f6d42]">
                        배치
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Lead Hero Expedition Skill Bonus */}
            {leadHeroDef && leadExpSkill && (
              <div className="rounded-xl bg-[#2b1709]/80 border border-[#8f5d24] px-2.5 py-1.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#ffd95e] shrink-0" />
                <div className="min-w-0 text-[9.5px] font-bold text-[#f3dfb8] leading-snug">
                  <span className="font-black text-[#ffe68a]">주장 수성 특기:</span> {leadHeroDef.name} ·{' '}
                  {leadExpSkill.name} ({leadExpSkill.desc})
                </div>
              </div>
            )}

            {/* Chunky 46px 1-Tap Optimal Garrison Auto-Assign CTA */}
            <button
              type="button"
              data-testid="garrison-auto-assign-btn"
              onClick={handleAutoAssignOptimal}
              className="w-full min-h-[46px] rounded-xl ks-btn-gold text-[12px] font-black text-[#2e1603] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" />
              <span>최적 수성 자동 배치</span>
            </button>
          </div>

          {/* Hero Picker Drawer when a slot is selected */}
          {editingSlot !== null && (
            <div className="ks-card rounded-2xl p-2.5 space-y-2 border-2 border-[#d4890d]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[#5c3615]">
                  {editingSlot === 0 ? '수성 주장' : '수성 부장 ' + editingSlot} 교체 영웅 선택
                </span>
                <button
                  onClick={() => setEditingSlot(null)}
                  className="text-[10px] font-black text-[#8f5212] underline cursor-pointer"
                >
                  닫기
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 max-h-[170px] overflow-y-auto no-scrollbar">
                {unlockedHeroes.map((h) => {
                  const st = getHeroStats(h.id, state);
                  const active = wg.heroes.includes(h.id);
                  return (
                    <button
                      key={h.id}
                      data-testid={'garrison-pick-' + h.id}
                      onClick={() => handlePickHero(h.id)}
                      className={
                        'min-h-[46px] rounded-xl p-1.5 border text-left flex items-center gap-1.5 cursor-pointer ' +
                        (active
                          ? 'bg-[#fff2c2] border-[#c47a0e]'
                          : 'bg-[#fbf3df] border-[#cfb280] hover:bg-[#fff7e2]')
                      }
                    >
                      <AssetImg
                        assetKey={h.assetKey}
                        alt={h.name}
                        className="w-8 h-8 rounded-lg object-cover border border-[#8f5a20] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[9.5px] font-black text-[#2d1b0e] truncate">{h.name}</div>
                        <div className="text-[8px] font-bold text-[#7d4912] tabular-nums">{formatNum(st.power)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
                  'min-h-[44px] px-3 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer ' +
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

          {/* 6-Slot Quick Preset Load */}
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
                  className="min-h-[42px] py-1 rounded-lg ks-card-inset border border-[#b98d4b] hover:bg-[#fff6dc] text-center cursor-pointer"
                >
                  <div className="text-[10.5px] font-black text-[#2d1b0e] leading-none">{p.slot}</div>
                  <div className="text-[7px] font-bold text-[#6a4420] truncate px-0.5 mt-0.5">{p.name.split(' ')[0]}</div>
                </button>
              ))}
            </div>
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
                      'min-h-[68px] rounded-xl p-2.5 border-2 text-left transition-all cursor-pointer relative ' +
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
