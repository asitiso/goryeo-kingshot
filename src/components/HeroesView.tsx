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

  return (
    <div className="w-full h-full flex flex-col bg-[#14100c] overflow-hidden">
      {/* Header */}
      <div className="px-3 pt-2.5 pb-2 border-b border-[#d6a954]/30 flex items-center justify-between">
        <div>
          <h2 className="font-serif-kr text-sm font-black text-[#ffe6a3]">고려 영웅 도감 ({HERO_LIST.length}명)</h2>
          <p className="text-[10px] text-[#cbbba0]">
            병법 서책: <strong className="text-[#8ae3c8]">{state.bag.xp_book || 0}권</strong> · 철광:{' '}
            <strong className="text-[#9ec5e6]">{formatNum(state.resources.iron)}</strong> · 모집령:{' '}
            <strong className="text-[#f0c96e]">{state.bag.recruit_token || 0}장</strong>
          </p>
        </div>
        <button
          onClick={() => {
            sound.tap();
            onOpenTavern();
          }}
          className="px-3 py-1.5 rounded-xl goryeo-btn-gold text-xs flex items-center gap-1 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          객관 모집
        </button>
      </div>

      {/* Selected Hero Detail Card */}
      <div className="p-3 border-b border-[#d6a954]/25 bg-gradient-to-b from-[#221912] to-[#15100c]">
        <div className="flex gap-3">
          <div
            className={`relative w-24 h-24 rounded-2xl overflow-hidden border-2 shrink-0 shadow-lg ${
              selectedDef.rarity === 'SSR'
                ? 'border-[#ffd873]'
                : selectedDef.rarity === 'SR'
                ? 'border-[#6bb9a4]'
                : 'border-[#9c8c78]'
            }`}
          >
            <AssetImg assetKey={selectedDef.assetKey} className="w-full h-full object-cover" />
            <span
              className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-black ${
                selectedDef.rarity === 'SSR'
                  ? 'bg-[#e6b85c] text-[#1a1004]'
                  : selectedDef.rarity === 'SR'
                  ? 'bg-[#5ca490] text-white'
                  : 'bg-[#5c5246] text-white'
              }`}
            >
              {selectedDef.rarity}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="font-serif-kr text-base font-black text-[#fff3d4] truncate">{selectedDef.name}</h3>
                <span className="text-[10px] text-[#bda98c]">{selectedDef.hanja}</span>
              </div>
              <span className="text-xs font-black text-[#f0c96e]">Lv.{selectedState.level}</span>
            </div>
            <div className="text-[11px] font-bold text-[#8ae3c8]">{selectedDef.title}</div>
            <div className="flex items-center gap-0.5 my-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < selectedState.stars ? 'text-[#ffd873] fill-[#ffd873]' : 'text-[#4f4335]'
                  }`}
                />
              ))}
              <span className="text-[10px] text-[#cbbba0] ml-1">
                조각 {selectedState.shards}/{starNeed}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] bg-black/45 rounded-lg p-1.5 text-center">
              <div>
                <div className="text-[#bda98c]">공격</div>
                <div className="font-black text-[#ffcf6e]">{stats.atk}</div>
              </div>
              <div>
                <div className="text-[#bda98c]">방어</div>
                <div className="font-black text-[#8ae3c8]">{stats.def}</div>
              </div>
              <div>
                <div className="text-[#bda98c]">전투력</div>
                <div className="font-black text-white">{formatNum(stats.power)}</div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[#cbbba0] mt-2 leading-relaxed">{selectedDef.eraNote}</p>

        {/* Skill Tabs: 정벌 스킬 vs 원정 스킬 */}
        <div className="mt-2 rounded-xl bg-black/45 border border-[#d6a954]/25 p-2">
          <div className="flex gap-1.5 mb-1.5">
            <button
              onClick={() => {
                sound.tap();
                setSkillTab('conquest');
              }}
              className={`flex-1 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                skillTab === 'conquest'
                  ? 'bg-[#e6b85c]/25 text-[#ffe6a3] border border-[#e6b85c]/60'
                  : 'text-[#9b8d77] border border-transparent'
              }`}
            >
              ⚔️ 정벌 스킬 (방어전·원정)
            </button>
            <button
              onClick={() => {
                sound.tap();
                setSkillTab('expedition');
              }}
              className={`flex-1 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                skillTab === 'expedition'
                  ? 'bg-[#5ca490]/25 text-[#9be8d2] border border-[#5ca490]/60'
                  : 'text-[#9b8d77] border border-transparent'
              }`}
            >
              🛡️ 원정 스킬 (내정·부대)
            </button>
          </div>
          {skillTab === 'conquest' ? (
            <div className="text-[11px]">
              <div className="font-black text-[#ffe6a3] flex items-center justify-between gap-1">
                <span className="flex items-center gap-1">
                  <Swords className="w-3 h-3 text-[#e85d4c]" />
                  {selectedDef.conquestSkill.name}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#9e271e]/60 text-[#ffd9d4]">
                  배율 {Math.round(selectedDef.conquestSkill.multiplier * 100)}%
                </span>
              </div>
              <p className="text-[10px] text-[#d6c7ac] mt-0.5">{selectedDef.conquestSkill.desc}</p>
            </div>
          ) : (
            <div className="text-[11px]">
              <div className="font-black text-[#9be8d2] flex items-center justify-between gap-1">
                <span className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-[#6bb9a4]" />
                  {selectedDef.expeditionSkill.name}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#1d4a3d] text-[#9be8d2]">
                  {selectedDef.expeditionSkill.bonusText}
                </span>
              </div>
              <p className="text-[10px] text-[#d6c7ac] mt-0.5">{selectedDef.expeditionSkill.desc}</p>
            </div>
          )}
        </div>

        {/* Dedicated Hero Gear Forge Strip + Upgrade Action Buttons */}
        {selectedState.unlocked ? (
          <div className="mt-2 space-y-1.5">
            <div className="rounded-xl bg-[#1e1710] border border-[#d6a954]/35 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-black text-[#ffe6a3] flex items-center gap-1">
                  <Hammer className="w-3 h-3 text-[#f0c96e]" />
                  영웅 장비 강화 · 고려 찰갑·명검 +{selectedState.gearLevel}
                </div>
                <div className="text-[9px] text-[#cbbba0]">
                  강화 시 공·방 +8% · 필요 철광 {formatNum(gearIronCost)}
                </div>
              </div>
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'gear')}
                disabled={selectedState.gearLevel >= 10}
                className="px-2.5 py-1.5 rounded-lg goryeo-btn-gold text-[10px] shrink-0 cursor-pointer disabled:opacity-50"
              >
                {selectedState.gearLevel >= 10 ? '최고 단계' : '장비 단조'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'level')}
                className="py-2 rounded-xl goryeo-btn-celadon text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                레벨업 (2서책)
              </button>
              <button
                onClick={() => onUpgradeHero(selectedDef.id, 'star')}
                className="py-2 rounded-xl goryeo-btn-gold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Star className="w-3.5 h-3.5" />
                승성 ({starNeed}조각)
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={onOpenTavern}
            className="w-full mt-2.5 py-2 rounded-xl goryeo-btn-gold text-xs cursor-pointer"
          >
            미보유 영웅 — 객관에서 등용하기
          </button>
        )}
      </div>

      {/* Hero Roster Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3">
        <div className="grid grid-cols-3 gap-2">
          {HERO_LIST.map((h) => {
            const hs = state.heroes[h.id];
            const isSel = h.id === selectedDef.id;
            return (
              <button
                key={h.id}
                onClick={() => {
                  sound.tap();
                  setSelectedId(h.id);
                }}
                className={`relative rounded-xl p-1.5 border-2 text-left transition-all cursor-pointer ${
                  isSel
                    ? 'border-[#ffe18c] bg-[#362614]'
                    : 'border-[#4a3c2c] bg-black/45'
                } ${!hs.unlocked ? 'opacity-55 grayscale-[0.6]' : ''}`}
              >
                <div className="relative aspect-square rounded-lg overflow-hidden mb-1">
                  <AssetImg assetKey={h.assetKey} className="w-full h-full object-cover" />
                  <span
                    className={`absolute top-1 left-1 px-1 rounded text-[8px] font-black ${
                      h.rarity === 'SSR'
                        ? 'bg-[#e6b85c] text-[#1a1004]'
                        : h.rarity === 'SR'
                        ? 'bg-[#5ca490] text-white'
                        : 'bg-[#5c5246] text-white'
                    }`}
                  >
                    {h.rarity}
                  </span>
                  {hs.unlocked && (
                    <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[9px] font-black text-[#ffe6a3]">
                      Lv.{hs.level}
                    </span>
                  )}
                </div>
                <div className="text-xs font-black text-white truncate">{h.name}</div>
                <div className="text-[9px] text-[#cbbba0] truncate">{h.title}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
