import React, { useEffect, useState } from 'react';
import {
  Crown,
  Flame,
  Gift,
  HandHelping,
  Shield,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import { ALLIANCE_TECH_DEFS, formatNum, formatSec } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type AllianceSubTab = 'chest' | 'tech' | 'rally';

const ALLIANCE_CHEST_ITEMS = [
  { id: 'c1', title: '거란 요새 토벌 보물함', from: '강감찬 장군', reward: '은병 ×45 · 가속령 ×1 · 미곡 650' },
  { id: 'c2', title: '개경 의병 보급 상자', from: '윤관 장군', reward: '은병 ×45 · 가속령 ×1 · 목재 650' },
  { id: 'c3', title: '연맹원 황금 패키지 선물', from: '서희 공신', reward: '은병 ×45 · 가속령 ×1 · 자원 보급' },
];

export const AllianceView: React.FC<{
  state: GameState;
  onAction: (action: 'help' | 'help_all' | 'gift' | 'gift_all' | 'rally', rallyId?: string) => void;
  onDonateTech: (techId: string, mode: 'resource' | 'eunbyeong') => void;
}> = ({ state, onAction, onDonateTech }) => {
  const al = state.alliance;
  const [subTab, setSubTab] = useState<AllianceSubTab>('chest');
  const [tickSec, setTickSec] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTickSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const alliancePower = al.power ?? 1284500;
  const allianceRank = al.rank ?? 3;
  const techs = al.techs || {};

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Kingshot Carved-Oak & Cream-Parchment Alliance Header */}
      <div className="ks-wood-header px-3 pt-2.5 pb-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Carved Shield Crest */}
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-b from-[#d99b38] via-[#a86a19] to-[#6b3c08] border-2 border-[#ffe38f] shadow-[0_3px_0_#2b1506] flex flex-col items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#fff6dc] drop-shadow" />
              <span className="text-[9.5px] font-black text-[#fff8e0] game-outline-sm leading-none mt-0.5">
                {al.tag}
              </span>
              <span className="absolute -bottom-1 -right-1 px-1 py-0.5 rounded-md bg-[#3a1d08] border border-[#ffd95e] text-[8.5px] font-black text-[#ffe078] leading-none">
                Lv.{al.level}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                  {al.name}
                </h2>
                <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[9px] font-black text-[#2e1603] leading-none shrink-0">
                  순위 #{allianceRank}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 text-[10.5px] font-bold text-[#f3dfb8]">
                <span className="flex items-center gap-0.5">
                  <Users className="w-3 h-3 text-[#ffd95e]" />
                  {al.members}/{al.maxMembers}
                </span>
                <span className="flex items-center gap-0.5">
                  <AssetImg assetKey="icon_power" alt="전투력" className="w-3.5 h-3.5 object-contain" />
                  <span className="text-[#ffe68a] font-black">{formatNum(alliancePower)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Alliance Coins Pill */}
          <div className="flex flex-col items-end shrink-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full ks-res-pill">
              <Crown className="w-3.5 h-3.5 text-[#ffd95e]" />
              <span className="text-[11px] font-black text-[#ffe68a] game-outline-sm tabular-nums">
                {formatNum(al.points)}
              </span>
            </div>
            <span className="text-[9px] font-bold text-[#e6cfa3] mt-0.5">연맹 주화</span>
          </div>
        </div>

        {/* Territory Buff Parchment Strip */}
        <div className="mt-2 px-2.5 py-1 rounded-lg bg-[#f6ecd6]/95 border border-[#c8a873] text-[10px] font-extrabold text-[#5c3614] flex items-center justify-between gap-1.5 shadow-inner">
          <div className="flex items-center gap-1 min-w-0 truncate">
            <Sparkles className="w-3.5 h-3.5 text-[#b56a0e] shrink-0" />
            <span className="truncate">영토 버프: {al.territoryBuff}</span>
          </div>
          <span className="text-[9.5px] font-black text-[#248732] shrink-0">적용 중</span>
        </div>
      </div>

      {/* Big Chunky Emerald Help All Banner */}
      <div className="px-3 pt-2.5 pb-1.5 shrink-0">
        <button
          onClick={() => onAction('help_all')}
          className="relative w-full py-2.5 px-3.5 rounded-2xl ks-btn-green flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1a6b26]/70 border border-[#a8f5b2]/60 flex items-center justify-center shrink-0">
              <HandHelping className="w-5 h-5 text-white" />
            </div>
            <div className="text-left leading-tight">
              <div className="text-[13px] font-black text-white">전체 도움 (Help All)</div>
              <div className="text-[10px] font-bold text-[#dfffe4]">
                연맹원 건설·연구 즉시 가속 · 연맹 주화 +200/명
              </div>
            </div>
          </div>

          <span
            className={[
              'min-w-[28px] h-[28px] px-1.5 rounded-full flex items-center justify-center text-[12px] font-black border-2 shadow-sm shrink-0',
              al.helpsAvailable > 0
                ? 'bg-[#e04338] border-[#fff5dc] text-white animate-pulse'
                : 'bg-[#2a6e34] border-[#7ed98b] text-[#d6ffdc]',
            ].join(' ')}
          >
            {al.helpsAvailable}
          </span>
        </button>
      </div>

      {/* Kingshot Sub-Tabs: 보물상자 | 기술 기부 | 전쟁 / 집결 */}
      <div className="px-3 pb-2 shrink-0">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl ks-card-inset">
          {(
            [
              { id: 'chest', label: '보물상자', badge: al.giftsAvailable, icon: Gift },
              { id: 'tech', label: '기술 기부', badge: 0, icon: Sparkles },
              { id: 'rally', label: '전쟁 / 집결', badge: al.rallies.filter((r) => !r.joined).length, icon: Swords },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  sound.tap();
                  setSubTab(tab.id);
                }}
                className={[
                  'relative py-2 px-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer',
                  active ? 'ks-btn-gold text-[#361c04]' : 'text-[#63452a] hover:bg-[#f6ecd6]/60',
                ].join(' ')}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#e04338] border border-[#fff5dc] text-[9px] font-black text-white flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Sub-Tab Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4 space-y-2.5">
        {subTab === 'chest' && (
          <>
            <div className="ks-card rounded-2xl p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-xl ks-card-inset flex items-center justify-center shrink-0">
                  <AssetImg assetKey="icon_chest" alt="연맹 보물상자" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-black text-[#2d1b0e]">
                    연맹 선물 보물상자 ({al.giftsAvailable}개 대기)
                  </div>
                  <div className="text-[10px] font-semibold text-[#63452a]">
                    은병 · 파발 가속령 · 미곡/목재 즉시 지급
                  </div>
                </div>
              </div>
              <button
                onClick={() => onAction('gift_all')}
                disabled={al.giftsAvailable < 1}
                className={[
                  'px-3.5 py-2 rounded-xl text-[11.5px] shrink-0 cursor-pointer',
                  al.giftsAvailable > 0 ? 'ks-btn-green' : 'ks-card-inset text-[#8c7253] font-bold',
                ].join(' ')}
              >
                일괄 수령
              </button>
            </div>

            {al.giftsAvailable > 0 ? (
              ALLIANCE_CHEST_ITEMS.slice(0, Math.max(1, al.giftsAvailable)).map((chest) => (
                <div key={chest.id} className="ks-card rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#f5e3be] border border-[#c8a873] flex items-center justify-center shrink-0">
                      <AssetImg assetKey="icon_celadon" alt="보물" className="w-7 h-7 object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-black text-[#2d1b0e] truncate">{chest.title}</div>
                      <div className="text-[10px] text-[#7d5125] font-bold">보낸 맹원: {chest.from}</div>
                      <div className="text-[9.5px] text-[#248732] font-extrabold mt-0.5">{chest.reward}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => onAction('gift')}
                    className="px-3 py-1.5 rounded-lg ks-btn-gold text-[11px] shrink-0 cursor-pointer"
                  >
                    수령
                  </button>
                </div>
              ))
            ) : (
              <div className="ks-card-inset rounded-2xl p-6 text-center">
                <div className="text-[12px] font-black text-[#63452a]">모든 연맹 보물상자를 수령했습니다!</div>
                <div className="text-[10px] text-[#856747] mt-1">연맹원들이 요새를 토벌하면 새 상자가 도착합니다.</div>
              </div>
            )}
          </>
        )}

        {subTab === 'tech' && (
          <div className="space-y-2.5">
            {ALLIANCE_TECH_DEFS.map((t) => {
              const ts = techs[t.id] || { level: 1, progress: 30 };
              return (
                <div key={t.id} className="ks-card rounded-2xl p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl ks-card-inset flex items-center justify-center text-xl shrink-0">
                        {t.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12.5px] font-black text-[#2d1b0e]">{t.name}</span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#7d4f29] text-[#ffe68a] text-[9.5px] font-black leading-none">
                            Lv.{ts.level}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-[#248732] mt-0.5">{t.effectPerLv}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-[#7d5125] tabular-nums shrink-0">
                      {ts.progress}/100
                    </span>
                  </div>

                  <div className="mt-2 h-2.5 rounded-full ks-card-inset overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#38b849] to-[#6be078] transition-all duration-300"
                      style={{ width: Math.min(100, ts.progress) + '%' }}
                    />
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onDonateTech(t.id, 'resource')}
                      className="py-1.5 px-2 rounded-xl ks-btn-green text-[10.5px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>자원 기부</span>
                      <span className="text-[9.5px] opacity-90">(곡·목 300)</span>
                    </button>
                    <button
                      onClick={() => onDonateTech(t.id, 'eunbyeong')}
                      className="py-1.5 px-2 rounded-xl ks-btn-gold text-[10.5px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
                      <span>은병 기부 (20)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subTab === 'rally' && (
          <div className="space-y-2.5">
            {al.rallies.map((r) => {
              const remain = Math.max(15, r.endsInSec - (tickSec % Math.max(30, r.endsInSec)));
              return (
                <div key={r.id} className="ks-card rounded-2xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#d94538] to-[#991f16] border-2 border-[#59120c] flex items-center justify-center shrink-0">
                        <Flame className="w-5 h-5 text-[#ffe68a]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-black text-[#2d1b0e] truncate">{r.target}</div>
                        <div className="text-[10px] font-bold text-[#63452a]">
                          집결장: {r.leader} · 총 전투력 {formatNum(r.power)}
                        </div>
                      </div>
                    </div>
                    <div className="px-2 py-1 rounded-lg bg-[#59120c] border border-[#e04a3d] text-[10px] font-black text-[#ffe68a] tabular-nums shrink-0">
                      {formatSec(remain)}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex justify-between text-[9.5px] font-bold text-[#63452a] mb-0.5">
                        <span>집결 병력 현황</span>
                        <span>{r.joined ? '4/5 부대 합류' : '3/5 부대 대기'}</span>
                      </div>
                      <div className="h-2 rounded-full ks-card-inset overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f5b427] to-[#e04338] transition-all"
                          style={{ width: r.joined ? '82%' : '62%' }}
                        />
                      </div>
                    </div>
                    <button
                      disabled={r.joined}
                      onClick={() => onAction('rally', r.id)}
                      className={[
                        'px-3.5 py-2 rounded-xl text-[11px] shrink-0 cursor-pointer',
                        r.joined ? 'ks-card-inset text-[#248732] font-black' : 'ks-btn-green',
                      ].join(' ')}
                    >
                      {r.joined ? '참여 완료' : '집결 참여'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};