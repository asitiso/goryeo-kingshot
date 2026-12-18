import React, { useEffect, useState } from 'react';
import {
  Crown,
  Flag,
  Flame,
  Gift,
  HandHelping,
  MapPin,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ALLIANCE_ROSTER_MEMBERS,
  ALLIANCE_TECH_DEFS,
  HEROES,
  HERO_LIST,
  formatNum,
  formatSec,
  getHeroDualSkills,
} from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type AllianceSubTab = 'main' | 'territory' | 'tech' | 'members';

const ALLIANCE_CHEST_ITEMS = [
  { id: 'c1', title: '거란 요새 토벌 보물함', from: '강감찬 장군', reward: '은병 ×45 · 가속령 ×1 · 미곡 650' },
  { id: 'c2', title: '개경 의병 보급 상자', from: '윤관 장군', reward: '은병 ×45 · 가속령 ×1 · 목재 650' },
  { id: 'c3', title: '연맹원 황금 패키지 선물', from: '서희 공신', reward: '은병 ×45 · 가속령 ×1 · 자원 보급' },
];

export const AllianceView: React.FC<{
  state: GameState;
  onAction: (action: 'help' | 'help_all' | 'gift' | 'gift_all' | 'rally', rallyId?: string) => void;
  onDonateTech: (techId: string, mode: 'resource' | 'eunbyeong') => void;
  onSupportBanner: () => void;
  onSetAutoJoin: (enabled: boolean, heroId?: string) => void;
  onOpenRankings: () => void;
}> = ({ state, onAction, onDonateTech, onSupportBanner, onSetAutoJoin, onOpenRankings }) => {
  const al = state.alliance;
  const [subTab, setSubTab] = useState<AllianceSubTab>('main');
  const [tickSec, setTickSec] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTickSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const alliancePower = al.power ?? 1284500;
  const allianceRank = al.rank ?? 3;
  const techs = al.techs || {};
  const bannersBuilt = al.bannersBuilt ?? 14;
  const bannersMax = al.bannersMax ?? 20;
  const autoJoinOn = al.autoJoinEnabled ?? true;
  const autoHeroId = al.autoJoinHeroId || 'gang_gamchan';
  const autoHeroDef = HEROES[autoHeroId] || HERO_LIST[0];
  const autoHeroJoiner = getHeroDualSkills(autoHeroDef.id).expedition[0];
  const unlockedHeroes = HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked);

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Carved-Oak Alliance Header */}
      <div className="ks-wood-header px-3 pt-2.5 pb-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-b from-[#d99b38] via-[#a86a19] to-[#6b3c08] border-2 border-[#ffe38f] shadow-[0_3px_0_#2b1506] flex flex-col items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-[#fff6dc] drop-shadow" />
              <span className="text-[9px] font-black text-[#fff8e0] game-outline-sm leading-none mt-0.5">
                {al.tag}
              </span>
              <span className="absolute -bottom-1 -right-1 px-1 py-0.5 rounded-md bg-[#3a1d08] border border-[#ffd95e] text-[8px] font-black text-[#ffe078] leading-none">
                Lv.{al.level}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-serif-kr text-[13.5px] font-black text-[#fff6df] game-outline-sm truncate">
                  {al.name}
                </h2>
                <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[9px] font-black text-[#2e1603] leading-none shrink-0">
                  #{allianceRank}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold text-[#f3dfb8]">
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

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="px-2 py-0.5 rounded-xl ks-res-pill flex items-center gap-1">
              <AssetImg assetKey="icon_eunbyeong" alt="연맹 주화" className="w-3.5 h-3.5 object-contain" />
              <span className="text-[11px] font-black text-[#ffe68a] tabular-nums">{formatNum(al.points)}</span>
            </div>
            <button
              data-testid="alliance-open-rankings"
              onClick={() => {
                sound.tap();
                onOpenRankings();
              }}
              className="px-2 py-0.5 rounded-lg ks-btn-gold text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3 h-3 text-[#4a2604]" />
              <span>순위표</span>
            </button>
          </div>
        </div>

        {/* 4 Authentic Kingshot Alliance Sub-tabs */}
        <div className="grid grid-cols-4 gap-1 mt-2.5">
          {(
            [
              { id: 'main' as const, label: '보물·집결', icon: Swords },
              { id: 'territory' as const, label: '연맹 영토', icon: Flag },
              { id: 'tech' as const, label: '연맹 과학', icon: Sparkles },
              { id: 'members' as const, label: '맹원 R1~5', icon: Users },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                data-testid={`alliance-tab-${tab.id}`}
                onClick={() => {
                  sound.tap();
                  setSubTab(tab.id);
                }}
                className={[
                  'py-1.5 px-1 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all',
                  active
                    ? 'ks-btn-gold'
                    : 'bg-[#3e2412]/80 border border-[#8f6439] text-[#f3dfb8]',
                ].join(' ')}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 pb-4">
        {/* ============================================================
            TAB 1: 보물 · 집결 · 자동 집결 참여
           ============================================================ */}
        {subTab === 'main' && (
          <>
            {/* Quick Help All + Gift All */}
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={al.helpsAvailable <= 0}
                onClick={() => onAction('help_all')}
                className={[
                  'py-2.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer',
                  al.helpsAvailable > 0 ? 'ks-btn-green' : 'ks-card-inset text-[#8a6a45]',
                ].join(' ')}
              >
                <HandHelping className="w-4 h-4" />
                <span>전체 도움 ({al.helpsAvailable})</span>
              </button>
              <button
                disabled={al.giftsAvailable <= 0}
                onClick={() => onAction('gift_all')}
                className={[
                  'py-2.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer',
                  al.giftsAvailable > 0 ? 'ks-btn-gold' : 'ks-card-inset text-[#8a6a45]',
                ].join(' ')}
              >
                <Gift className="w-4 h-4" />
                <span>보물 일괄 수령 ({al.giftsAvailable})</span>
              </button>
            </div>

            {/* Authentic Kingshot Auto-Join Rally Card (자동 집결 참여) */}
            <div className="ks-panel rounded-2xl p-3 space-y-2 border-2 border-[#d9a441]">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-[#d9382b]" />
                    <span>자동 집결 참여</span>
                  </div>
                  <p className="text-[9.5px] font-bold text-[#63452a]">
                    오프라인 상태에서도 연맹 집결에 1번 주장 영웅으로 자동 합류합니다.
                  </p>
                </div>
                <button
                  data-testid="alliance-autojoin-toggle"
                  onClick={() => onSetAutoJoin(!autoJoinOn, autoHeroDef.id)}
                  className={[
                    'px-3 py-1.5 rounded-xl text-[10.5px] font-black shrink-0 cursor-pointer',
                    autoJoinOn ? 'ks-btn-green' : 'ks-btn-wood text-[#f3dfb8]',
                  ].join(' ')}
                >
                  {autoJoinOn ? 'ON 활성화' : 'OFF 꺼짐'}
                </button>
              </div>

              {/* Selectable Joiner Captain Hero */}
              <div className="ks-card-inset rounded-xl p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-black text-[#3b2412]">
                  <span>합류 주장 영웅 (원정 1스킬 적용):</span>
                  <span className="text-[#1d7366]">{autoHeroJoiner.joinerBadge}</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {unlockedHeroes.map((h) => {
                    const isSel = h.id === autoHeroDef.id;
                    return (
                      <button
                        key={h.id}
                        onClick={() => onSetAutoJoin(autoJoinOn, h.id)}
                        className={[
                          'px-2 py-1 rounded-lg text-[9.5px] font-black shrink-0 flex items-center gap-1 border cursor-pointer',
                          isSel
                            ? 'bg-[#fff6dc] border-[#f5b427] text-[#2d1b0e]'
                            : 'bg-[#f3e3c2] border-[#b98d4b] text-[#63452a]',
                        ].join(' ')}
                      >
                        <div className="w-4 h-4 rounded overflow-hidden">
                          <AssetImg assetKey={h.assetKey} alt={h.name} className="w-full h-full object-cover" />
                        </div>
                        <span>{h.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Active Rallies */}
            <div className="space-y-2">
              <div className="text-[11px] font-black text-[#5c3a1e] px-0.5">진행 중인 연맹 집결</div>
              {al.rallies.map((r) => {
                const remain = Math.max(15, r.endsInSec - tickSec);
                return (
                  <div key={r.id} className="ks-panel rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#b52a20] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
                          <Swords className="w-4 h-4 text-[#ffe478]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-black text-[#2d1b0e] truncate">{r.target}</div>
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

            {/* Alliance Chests */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-black text-[#5c3a1e] px-0.5">연맹 보물함</div>
              {ALLIANCE_CHEST_ITEMS.map((c) => (
                <div key={c.id} className="ks-card rounded-xl p-2.5 flex items-center justify-between gap-2 border border-[#c8a873]">
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-black text-[#2d1b0e] truncate">🎁 {c.title}</div>
                    <div className="text-[9.5px] font-bold text-[#63452a]">
                      {c.from} · {c.reward}
                    </div>
                  </div>
                  <button
                    disabled={al.giftsAvailable <= 0}
                    onClick={() => onAction('gift')}
                    className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer disabled:opacity-45"
                  >
                    수령
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ============================================================
            TAB 2: 연맹 영토 · 깃발 확장 (Territory & Banners)
           ============================================================ */}
        {subTab === 'territory' && (
          <div className="space-y-2.5">
            {/* Alliance HQ Card */}
            <div className="ks-panel rounded-2xl p-3 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 rounded-xl bg-[#4a2c14] border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0">
                  <AssetImg assetKey="building_gwana" alt="연맹 본부" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-[#1d7366] text-[#d6fff5] text-[8.5px] font-black">
                      연맹 본부
                    </span>
                    <h3 className="font-serif-kr text-[13px] font-black text-[#2d1b0e] truncate">
                      개경 맹약청 (X:512 Y:498)
                    </h3>
                  </div>
                  <p className="text-[10px] font-bold text-[#63452a] mt-0.5">
                    영토 반경 내 모든 맹원에게 연맹 자원지 채집 및 전투 버프가 상시 적용됩니다.
                  </p>
                </div>
              </div>

              {/* Active Territory Buffs */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="ks-card-inset rounded-xl p-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#248732] shrink-0" />
                  <div>
                    <div className="text-[9px] font-bold text-[#63452a]">영토 채집 가속</div>
                    <div className="text-[11px] font-black text-[#248732]">자원 채집 +15%</div>
                  </div>
                </div>
                <div className="ks-card-inset rounded-xl p-2 flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-[#b52a20] shrink-0" />
                  <div>
                    <div className="text-[9px] font-bold text-[#63452a]">영토 수호 버프</div>
                    <div className="text-[11px] font-black text-[#b52a20]">부대 공격력 +10%</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Alliance Banner Expansion Progress */}
            <div className="ks-panel rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-[#b52a20]" />
                  <span className="font-serif-kr text-[12.5px] font-black text-[#2d1b0e]">
                    연맹 깃발 확장 ({bannersBuilt} / {bannersMax})
                  </span>
                </div>
                <span className="text-[10.5px] font-black text-[#8a4706] tabular-nums">
                  {Math.round((bannersBuilt / bannersMax) * 100)}%
                </span>
              </div>

              <div className="h-3 rounded-full ks-card-inset overflow-hidden border border-[#b98d4b]">
                <div
                  className="h-full bg-gradient-to-r from-[#52d664] via-[#f5b427] to-[#e04338] transition-all"
                  style={{ width: `${Math.min(100, (bannersBuilt / bannersMax) * 100)}%` }}
                />
              </div>

              <div className="text-[10px] font-bold text-[#63452a]">
                깃발을 확장해 만월대 왕성 인근 고급 철광맥과 미곡 평야를 연맹 영토에 편입하세요!
              </div>

              <button
                disabled={bannersBuilt >= bannersMax}
                onClick={onSupportBanner}
                data-testid="alliance-banner-support-btn"
                className="w-full py-2.5 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Flag className="w-4 h-4" />
                <span>
                  {bannersBuilt >= bannersMax
                    ? '연맹 깃발 최대 확장 완료'
                    : '깃발 건설 지원 (🪵250 · 🪨150 → 연맹주화 +180)'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: 연맹 과학 (Alliance Tech Donation)
           ============================================================ */}
        {subTab === 'tech' && (
          <div className="space-y-2">
            {ALLIANCE_TECH_DEFS.map((t) => {
              const st = techs[t.id] || { level: 1, progress: 0 };
              return (
                <div key={t.id} className="ks-panel rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-black text-[#2d1b0e]">
                        {t.icon} {t.name}{' '}
                        <span className="text-[#8a4706]">Lv.{st.level}/10</span>
                      </div>
                      <div className="text-[10px] font-bold text-[#63452a]">{t.desc}</div>
                    </div>
                  </div>
                  <div className="h-2 rounded-full ks-card-inset overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#57c9b9] to-[#227065]"
                      style={{ width: `${Math.min(100, st.progress)}%` }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onDonateTech(t.id, 'resource')}
                      className="flex-1 py-1.5 rounded-xl ks-btn-green text-[10.5px] font-black cursor-pointer"
                    >
                      자원 기부 (미곡 200)
                    </button>
                    <button
                      onClick={() => onDonateTech(t.id, 'eunbyeong')}
                      className="flex-1 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black cursor-pointer"
                    >
                      은병 기부 (은병 20)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ============================================================
            TAB 4: 맹원 계급표 (R1~R5 Roster)
           ============================================================ */}
        {subTab === 'members' && (
          <div className="space-y-1.5">
            {ALLIANCE_ROSTER_MEMBERS.map((m) => (
              <div
                key={m.id}
                className="ks-panel rounded-xl p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-10 h-10 rounded-xl overflow-hidden border-2 border-[#b98d4b] bg-[#3a1d08] shrink-0">
                    <AssetImg assetKey={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                    <span
                      className={[
                        'absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-[#2d1b0e]',
                        m.online ? 'bg-[#52d664]' : 'bg-[#9a8770]',
                      ].join(' ')}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={[
                          'px-1.5 py-0.5 rounded text-[8.5px] font-black',
                          m.rank === 'R5'
                            ? 'bg-[#b52a20] text-[#ffe478]'
                            : m.rank === 'R4'
                            ? 'bg-[#d4890d] text-[#2e1603]'
                            : 'bg-[#5c3a1e] text-[#fff5dc]',
                        ].join(' ')}
                      >
                        {m.rank} {m.roleName}
                      </span>
                      <span className="text-[12px] font-black text-[#2d1b0e] truncate">{m.name}</span>
                      {m.rank === 'R5' && <Crown className="w-3.5 h-3.5 text-[#d4890d] shrink-0" />}
                    </div>
                    <div className="text-[9.5px] font-bold text-[#63452a] mt-0.5">
                      전투력 {formatNum(m.power)} · 주간 공헌 {formatNum(m.weeklyContrib)}
                    </div>
                  </div>
                </div>
                <span className="text-[9.5px] font-black text-[#1d7366] shrink-0">
                  {m.online ? '접속 중' : '오프라인'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
