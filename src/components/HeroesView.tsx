import React, { useState } from 'react';
import { ArrowUp, Hammer, Shield, Sparkles, Star, Swords } from 'lucide-react';
import { HEROES, HERO_LIST, formatNum, getHeroStats } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface HeroesViewProps {
  state: GameState;
  onUpgradeHero: (heroId: string, action: 'level' | 'star' | 'gear') => void;
  onOpenTavern: () => void;
}

export const HeroesView: React.FC<HeroesViewProps> = ({ state, onUpgradeHero, onOpenTavern }) => {
  const [selectedId, setSelectedId] = useState<string>('gang_gamchan');
  const [skillTab, setSkillTab] = useState<'conquest' | 'expedition'>('conquest');

  const selectedDef = HEROES[selectedId] || HERO_LIST[0];
  const selectedState = state.heroes[selectedDef.id];
  const stats = getHeroStats(selectedDef.id, state);
  const starNeed = selectedState.stars * 10;
  const gearIronCost = selectedState.gearLevel * 220;

  const rarityFrame = (r: string) =>
    r === 'SSR'
      ? 'border-[#f5b82e] bg-gradient-to-b from-[#ffe999] to-[#d4880c]'
      : r === 'SR'
      ? 'border-[#a855f7] bg-gradient-to-b from-[#e9d5ff] to-[#7e22ce]'
      : 'border-[#3b82f6] bg-gradient-to-b from-[#dbeafe] to-[#1d4ed8]';

  const rarityBadge = (r: string) =>
    r === 'SSR'
      ? 'bg-[#f5b82e] text-[#2e1603] border border-[#784604]'
      : r === 'SR'
      ? 'bg-[#9333ea] text-white border border-[#4c1d95]'
      : 'bg-[#2563eb] text-white border border-[#1e3a8a]';

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved Wood Header */}
      <div className="px-3 pt-2.5 pb-2 ks-wood-header flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm">
            고려 명장 도감 ({HERO_LIST.length}명)
          </h2>
          <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
            병법 서책 <strong className="text-[#7bf28a]">{state.bag.xp_book || 0}권</strong> · 철광{' '}
            <strong className="text-[#ffe478]">{formatNum(state.resources.iron)}</strong> · 모집령{' '}
            <strong className="text-[#ffd95e]">{state.bag.recruit_token || 0}장</strong>
          </p>
        </div>
        <button
          onClick={() => {
            sound.tap();
            onOpenTavern();
          }}
          className="px-3 py-1.5 rounded-xl ks-btn-gold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          객관 모집
        </button>
      </div>

      {/* Selected Hero Parchment Detail Card */}
      <div className="p-2.5 shrink-0">
        <div className="ks-panel rounded-2xl p-2.5">
          <div className="flex gap-2.5">
            <div className={'relative w-24 h-24 rounded-2xl overflow-hidden border-[3px] shrink-0 shadow-md p-0.5 ' + rarityFrame(selectedDef.rarity)}>
              <AssetImg assetKey={selectedDef.assetKey} className="w-full h-full object-cover rounded-xl" />
              <span className={'absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[9px] font-black leading-none shadow ' + rarityBadge(selectedDef.rarity)}>
                {selectedDef.rarity}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-serif-kr text-base font-black text-[#2d1b0e] truncate">{selectedDef.name}</h3>
                  <span className="text-[10px] font-bold text-[#785535]">{selectedDef.hanja}</span>
                </div>
                <span className="px-1.5 py-0.5 rounded-md bg-[#5c381c] text-[#ffe478] text-[10px] font-black">
                  Lv.{selectedState.level}
                </span>
              </div>
              <div className="text-[11px] font-black text-[#1d7366]">{selectedDef.title}</div>
              <div className="flex items-center gap-0.5 my-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={'w-3.5 h-3.5 ' + (i < selectedState.stars ? 'text-[#e59a0c] fill-[#ffd95e]' : 'text-[#cbb68d]')}
                  />
                ))}
                <span className="ml-1 text-[10px] font-bold text-[#63452a]">조각 {selectedState.shards}/{starNeed}</span>
              </div>
              <p className="text-[10px] font-semibold text-[#5c3a21] line-clamp-2 leading-snug">{selectedDef.eraNote}</p>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-4 gap-1.5 mt-2">
            <div className="ks-card-inset rounded-xl py-1 text-center">
              <div className="text-[9px] font-bold text-[#63452a]">공격</div>
              <div className="text-xs font-black text-[#b52a20]">{formatNum(stats.atk)}</div>
            </div>
            <div className="ks-card-inset rounded-xl py-1 text-center">
              <div className="text-[9px] font-bold text-[#63452a]">방어</div>
              <div className="text-xs font-black text-[#1d7366]">{formatNum(stats.def)}</div>
            </div>
            <div className="ks-card-inset rounded-xl py-1 text-center">
              <div className="text-[9px] font-bold text-[#63452a]">체력</div>
              <div className="text-xs font-black text-[#248732]">{formatNum(stats.hp)}</div>
            </div>
            <div className="ks-card-inset rounded-xl py-1 text-center">
              <div className="text-[9px] font-bold text-[#63452a]">전투력</div>
              <div className="text-xs font-black text-[#8f4c06]">{formatNum(stats.power)}</div>
            </div>
          </div>

          {/* Skill Tabs */}
          <div className="mt-2 ks-card rounded-xl p-2">
            <div className="flex gap-1.5 mb-1.5">
              <button
                onClick={() => setSkillTab('conquest')}
                className={'flex-1 py-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer ' + (skillTab === 'conquest' ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#5c3a21] border border-[#c8a873]')}
              >
                <Swords className="w-3 h-3" /> 정벌 · 성문 스킬
              </button>
              <button
                onClick={() => setSkillTab('expedition')}
                className={'flex-1 py-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer ' + (skillTab === 'expedition' ? 'ks-btn-celadon' : 'bg-[#e7d4ad] text-[#5c3a21] border border-[#c8a873]')}
              >
                <Shield className="w-3 h-3" /> 원정 · 내정 스킬
              </button>
            </div>
            {skillTab === 'conquest' ? (
              <div>
                <div className="text-xs font-black text-[#8f4c06]">{selectedDef.conquestSkill.name}</div>
                <div className="text-[10.5px] font-semibold text-[#4a2e16] mt-0.5">{selectedDef.conquestSkill.desc}</div>
              </div>
            ) : (
              <div>
                <div className="text-xs font-black text-[#1d7366]">
                  {selectedDef.expeditionSkill.name} ({selectedDef.expeditionSkill.bonusText})
                </div>
                <div className="text-[10.5px] font-semibold text-[#4a2e16] mt-0.5">{selectedDef.expeditionSkill.desc}</div>
              </div>
            )}
          </div>

          {/* Chunky 3D Upgrade Buttons */}
          {selectedState.unlocked ? (
            <div className="grid grid-cols-3 gap-1.5 mt-2">
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'level')}
                className="py-1.5 px-2 rounded-xl ks-btn-green text-[10.5px] flex flex-col items-center cursor-pointer"
              >
                <span className="flex items-center gap-0.5"><ArrowUp className="w-3 h-3" /> 레벨업</span>
                <span className="text-[9px] opacity-95">서책 1권</span>
              </button>
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'star')}
                disabled={selectedState.stars >= 5 || selectedState.shards < starNeed}
                className={'py-1.5 px-2 rounded-xl text-[10.5px] flex flex-col items-center cursor-pointer ' + (selectedState.stars < 5 && selectedState.shards >= starNeed ? 'ks-btn-gold' : 'bg-[#d9c49c] text-[#7a5d3b] border-2 border-[#b59763] opacity-75')}
              >
                <span className="flex items-center gap-0.5"><Star className="w-3 h-3" /> 승급</span>
                <span className="text-[9px]">{selectedState.stars >= 5 ? '최대' : '조각 ' + starNeed}</span>
              </button>
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'gear')}
                className="py-1.5 px-2 rounded-xl ks-btn-celadon text-[10.5px] flex flex-col items-center cursor-pointer"
              >
                <span className="flex items-center gap-0.5"><Hammer className="w-3 h-3" /> 장비+{selectedState.gearLevel}</span>
                <span className="text-[9px]">철광 {formatNum(gearIronCost)}</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenTavern}
              className="w-full mt-2 py-2.5 rounded-xl ks-btn-gold text-xs cursor-pointer"
            >
              미보유 영웅 — 객관에서 등용하기
            </button>
          )}
        </div>
      </div>

      {/* Warm Wooden Hero Gallery Shelves */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-2.5 pb-4">
        <div className="rounded-2xl bg-[#6e4523] border-2 border-[#3e2412] p-2 shadow-[inset_0_3px_8px_rgba(25,11,2,0.5)]">
          <div className="grid grid-cols-4 gap-2">
            {HERO_LIST.map((h) => {
              const hs = state.heroes[h.id];
              const isSelected = h.id === selectedDef.id;
              return (
                <button
                  key={h.id}
                  onClick={() => {
                    sound.tap();
                    setSelectedId(h.id);
                  }}
                  className={'relative rounded-xl overflow-hidden border-[2.5px] flex flex-col bg-[#f8edd4] transition-transform active:scale-95 cursor-pointer ' + (isSelected ? 'border-[#ffd95e] ring-2 ring-[#ffd95e] scale-[1.03]' : h.rarity === 'SSR' ? 'border-[#d4880c]' : h.rarity === 'SR' ? 'border-[#9333ea]' : 'border-[#3b82f6]') + (!hs.unlocked ? ' opacity-60 grayscale-[45%]' : '')}
                >
                  <div className="relative aspect-square w-full overflow-hidden">
                    <AssetImg assetKey={h.assetKey} className="w-full h-full object-cover" />
                    <span className={'absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[8px] font-black leading-tight ' + rarityBadge(h.rarity)}>
                      {h.rarity}
                    </span>
                    {hs.unlocked && (
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#2e1809]/90 text-[8.5px] font-black text-[#ffe478]">
                        Lv.{hs.level}
                      </span>
                    )}
                  </div>
                  <div className="py-0.5 px-1 text-center bg-[#f4e4c1] border-t border-[#c8a873]">
                    <div className="text-[10px] font-black text-[#2d1b0e] truncate">{h.name}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
