import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { computeTotalPower, formatNum } from '../data/gameData';
import type { EventCenterId, GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const MILESTONES = [
  { pts: 100, label: '100', rewardHint: '은병 80 · 가속령 2' },
  { pts: 300, label: '300', rewardHint: '은병 140 · 양규 조각 5' },
  { pts: 600, label: '600', rewardHint: '은병 220 · 척준경 조각 8' },
  { pts: 1000, label: '1000', rewardHint: '은병 400 · 강감찬 조각 12' },
];

const GROWTH_MISSIONS = [
  { id: 'gm_1', day: '1일차', title: '관아 및 생산 시설 증축', desc: '개경 황무지 개척 임무 완료', pts: 160, eun: 90, rice: 1200 },
  { id: 'gm_2', day: '2일차', title: '고려 영웅 육성 및 편성', desc: '전투 부대 영웅 전력 강화', pts: 180, eun: 110, rice: 1500 },
  { id: 'gm_3', day: '3일차', title: '신보군 · 신기군 병력 훈련', desc: '영지 수비 병력 증강 달성', pts: 200, eun: 140, rice: 1800 },
  { id: 'gm_4', day: '4일차', title: '맹약 도움 & 요새 집결 참여', desc: '개경 의병단 연맹 활동 달성', pts: 220, eun: 160, rice: 2200 },
];

function formatCountdown(sec: number) {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days}일 ${pad(hours)}:${pad(mins)}:${pad(s)}`;
}

export const EventsModal: React.FC<{
  state: GameState;
  initialTab: EventCenterId;
  onClose: () => void;
  onAttackTiger: (dmg: number) => void;
  onStartTigerDefense: () => void;
  onRecordWaegu: (kills: number, bonusRice?: number, bonusEun?: number) => void;
  onStartWaeguDefense: () => void;
  onClaimMilestone: (eventId: EventCenterId, milestone: number) => void;
  onClaimGrowthMission: (missionId: string, pts: number, eun: number, rice: number) => void;
}> = ({
  state,
  initialTab,
  onClose,
  onAttackTiger,
  onStartTigerDefense,
  onRecordWaegu,
  onStartWaeguDefense,
  onClaimMilestone,
  onClaimGrowthMission,
}) => {
  const [tab, setTab] = useState<EventCenterId>(initialTab);
  const [secondsLeft, setSecondsLeft] = useState(2 * 86400 + 14 * 3600 + 23 * 60 + 18);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const power = computeTotalPower(state);
  const scores = state.events.eventScores || { tiger: 340, waegu: 220, growth: 380 };
  const claimedMap = state.events.claimedMilestones || { tiger: [], waegu: [], growth: [] };
  const curScore = scores[tab] || 0;
  const curClaimed = claimedMap[tab] || [];
  const pct = Math.min(100, Math.round((curScore / 1000) * 100));

  const hasClaimableFor = (id: EventCenterId) => {
    const sc = scores[id] || 0;
    const cl = claimedMap[id] || [];
    return MILESTONES.some((m) => sc >= m.pts && !cl.includes(m.pts));
  };

  // Dynamic server leaderboard (1위 강감찬, 2위 윤관, 3위 개경 성주, 4위 서희)
  const baseBoard =
    tab === 'tiger'
      ? [
          { name: '강감찬', tag: '고려', score: 1280, avatar: 'hero_gang_gamchan', isMe: false },
          { name: '윤관', tag: '고려', score: 940, avatar: 'hero_yun_gwan', isMe: false },
          { name: state.lordName, tag: state.alliance.tag, score: curScore, avatar: 'hero_cheok_jungyeong', isMe: true },
          { name: '서희', tag: '서경', score: 290, avatar: 'hero_seo_hee', isMe: false },
        ]
      : tab === 'waegu'
      ? [
          { name: '강감찬', tag: '고려', score: 1350, avatar: 'hero_gang_gamchan', isMe: false },
          { name: '윤관', tag: '고려', score: 980, avatar: 'hero_yun_gwan', isMe: false },
          { name: state.lordName, tag: state.alliance.tag, score: curScore, avatar: 'hero_cheok_jungyeong', isMe: true },
          { name: '양규', tag: '흥화', score: 190, avatar: 'hero_yang_gyu', isMe: false },
        ]
      : [
          { name: '강감찬', tag: '고려', score: 1180, avatar: 'hero_gang_gamchan', isMe: false },
          { name: '윤관', tag: '고려', score: 890, avatar: 'hero_yun_gwan', isMe: false },
          { name: state.lordName, tag: state.alliance.tag, score: curScore, avatar: 'hero_cheok_jungyeong', isMe: true },
          { name: '박서', tag: '귀주', score: 310, avatar: 'hero_bak_seo', isMe: false },
        ];
  const leaderboard = [...baseBoard].sort((a, b) => b.score - a.score);

  const bannerMeta =
    tab === 'tiger'
      ? {
          title: '백두산 대호 사냥',
          subtitle: '연맹 곰사냥 · 전군 화력 집결 토벌',
          heroImg: 'unit_boss_tiger',
          badge: `남은 도전 ${state.events.tigerAttemptsLeft}/3`,
          accent: 'from-[#6b2615] via-[#4a180d] to-[#2e0e07]',
        }
      : tab === 'waegu'
      ? {
          title: '왜구 토벌 (바이킹 20웨이브)',
          subtitle: `현재 격퇴 ${state.events.waeguWaveCleared}/20 웨이브 · 해안 방어전`,
          heroImg: 'ui_event_waegu',
          badge: `Wave ${state.events.waeguWaveCleared}/20`,
          accent: 'from-[#1f435a] via-[#173042] to-[#0f1f2b]',
        }
      : {
          title: '7일 성장의 길 (Path of Growth)',
          subtitle: '개경 성주 육성 마일스톤 · 매일 대보상',
          heroImg: 'icon_chest',
          badge: `달성 ${(state.events.growthMissionsClaimed || []).length}/${GROWTH_MISSIONS.length}`,
          accent: 'from-[#5a3b14] via-[#3e260c] to-[#281606]',
        };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/75 flex items-center justify-center p-2.5 animate-fade-up"
      data-testid="events-modal"
    >
      <div className="w-full max-w-[376px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[85dvh] border-2 border-[#a87539]">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AssetImg assetKey="ui_event_castle" alt="이벤트" className="w-6 h-6 object-contain drop-shadow" />
            <div>
              <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm leading-tight">
                고려 이벤트 센터
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5">
                Kingshot Live-Ops · 기간 한정 보상
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="events-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Event Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#ebd6ad] border-b-2 border-[#c8a368]">
          {[
            { id: 'tiger' as const, label: '대호 사냥', sub: '연맹 곰사냥', icon: 'ui_event_tiger' },
            { id: 'waegu' as const, label: '왜구 토벌', sub: '20웨이브', icon: 'ui_event_waegu' },
            { id: 'growth' as const, label: '7일 성장의 길', sub: '성주 육성', icon: 'icon_chest' },
          ].map((t) => {
            const active = tab === t.id;
            const redDot = hasClaimableFor(t.id);
            return (
              <button
                key={t.id}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                }}
                data-testid={`event-tab-${t.id}`}
                className={`relative py-1.5 px-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 ${
                  active
                    ? 'ks-btn-gold shadow-md'
                    : 'bg-[#f6ead0] border border-[#c8a368] text-[#5c3a1e]'
                }`}
              >
                <AssetImg assetKey={t.icon} alt={t.label} className="w-6 h-6 object-contain shrink-0 drop-shadow" />
                <div className="text-left min-w-0">
                  <div className={`text-[10.5px] font-black leading-tight truncate ${active ? 'text-[#3b1c03]' : 'text-[#4e2f14]'}`}>
                    {t.label}
                  </div>
                  <div className={`text-[8.5px] font-bold truncate ${active ? 'text-[#6e3a07]' : 'text-[#876442]'}`}>
                    {t.sub}
                  </div>
                </div>
                {redDot && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-[#fff5dc] shadow" />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3 ks-parchment-bg">
          {/* Event Banner + Live Countdown */}
          <div className={`relative rounded-2xl p-3 bg-gradient-to-br ${bannerMeta.accent} border-2 border-[#d9a650] shadow-md overflow-hidden`}>
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-[#2a1509]/70 border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0 shadow-inner">
                <AssetImg assetKey={bannerMeta.heroImg} alt={bannerMeta.title} className="w-full h-full object-contain drop-shadow" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#ffd95e] text-[#3a1b03] text-[9px] font-black">
                    {bannerMeta.badge}
                  </span>
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/45 border border-[#ffd95e]/40 text-[9.5px] font-black text-[#ffe7a3] tabular-nums">
                    <Clock className="w-2.5 h-2.5 text-[#ffd95e]" />
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>
                <h3 className="font-serif-kr text-[14px] font-black text-[#fff5dc] game-outline-sm mt-1 truncate">
                  {bannerMeta.title}
                </h3>
                <p className="text-[10px] font-bold text-[#f2d7a7] mt-0.5">{bannerMeta.subtitle}</p>
              </div>
            </div>
          </div>

          {/* Personal Score Progress Bar (0 -> 1000점) + 4 Clickable Milestone Chests */}
          <div className="ks-panel rounded-2xl p-3 bg-[#f7ebd1] border border-[#c8a368]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#b35c0a]" />
                <span className="text-xs font-black text-[#4a290f]">개인 점수 마일스톤 보상</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#4a290f] text-[#ffd95e] text-[10.5px] font-black tabular-nums">
                {formatNum(curScore)} / 1,000점
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2.5 rounded-full bg-[#d8c096] border border-[#a98249] overflow-hidden mb-2.5">
              <div
                className="h-full bg-gradient-to-r from-[#e38b18] via-[#ffb72b] to-[#ffe169] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* 4 Clickable Milestone Chest Nodes */}
            <div className="grid grid-cols-4 gap-1.5">
              {MILESTONES.map((m) => {
                const reached = curScore >= m.pts;
                const claimed = curClaimed.includes(m.pts);
                const claimable = reached && !claimed;
                return (
                  <button
                    key={m.pts}
                    onClick={() => {
                      if (claimable) {
                        onClaimMilestone(tab, m.pts);
                      } else {
                        sound.tap();
                      }
                    }}
                    data-testid={`milestone-chest-${m.pts}`}
                    className={`relative flex flex-col items-center p-1.5 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                      claimed
                        ? 'bg-[#e3efd9] border-[#52a65b] opacity-85'
                        : claimable
                        ? 'bg-gradient-to-b from-[#fff5cf] to-[#f4d482] border-[#d9840c] shadow-[0_0_12px_rgba(255,193,59,0.55)]'
                        : 'bg-[#ead8b4] border-[#c29f68] opacity-75'
                    }`}
                    title={m.rewardHint}
                  >
                    {claimable && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ff3b30] border border-white animate-pulse" />
                    )}
                    <div className={`relative w-8 h-8 flex items-center justify-center ${claimable ? 'animate-bounce' : ''}`}>
                      <AssetImg assetKey="icon_chest" alt={`${m.pts}점 상자`} className="w-7 h-7 object-contain drop-shadow" />
                      {claimed && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#2ea840] text-white flex items-center justify-center border border-white">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-black text-[#4a290f] mt-0.5 tabular-nums">{m.label}점</span>
                    <span className={`text-[8.5px] font-black ${claimed ? 'text-[#247a32]' : claimable ? 'text-[#b84c00]' : 'text-[#876442]'}`}>
                      {claimed ? '수령 완료' : claimable ? '수령!' : '잠김'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Action Area per Tab */}
          {tab === 'tiger' && (
            <div className="ks-panel rounded-2xl p-3 bg-[#f9eed7] border border-[#c8a368] space-y-2.5">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-[#ebd6ad] border border-[#c8a368] py-1.5 px-2">
                  <div className="text-[9.5px] font-bold text-[#755130]">누적 대호 피해</div>
                  <div className="text-xs font-black text-[#8f3204] tabular-nums">
                    {formatNum(state.events.tigerBossDamage)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#ebd6ad] border border-[#c8a368] py-1.5 px-2">
                  <div className="text-[9.5px] font-bold text-[#755130]">아군 예상 화력</div>
                  <div className="text-xs font-black text-[#1d6b38] tabular-nums">
                    {formatNum(Math.round(power * 1.45))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const dmg = Math.round(power * (1.2 + Math.random() * 0.4));
                    onAttackTiger(dmg);
                  }}
                  data-testid="event-action-btn"
                  className="py-2.5 px-2 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>대호 집결 출정</span>
                </button>
                <button
                  onClick={() => {
                    sound.tap();
                    onStartTigerDefense();
                  }}
                  className="py-2.5 px-2 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>전장 직접 토벌</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'waegu' && (
            <div className="ks-panel rounded-2xl p-3 bg-[#f9eed7] border border-[#c8a368] space-y-2.5">
              <div className="flex items-center justify-between text-[11px] bg-[#ebd6ad] rounded-xl px-3 py-2 border border-[#c8a368]">
                <span className="font-bold text-[#5c3a1e]">다음 왜구 약탈선 공습</span>
                <span className="font-black text-[#9e3112]">제 {state.events.waeguWaveCleared + 1} 웨이브 · +250점</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onRecordWaegu(18, 250, 40);
                  }}
                  data-testid="event-action-btn"
                  className="py-2.5 px-2 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>왜구 방어전 개시</span>
                </button>
                <button
                  onClick={() => {
                    sound.tap();
                    onStartWaeguDefense();
                  }}
                  className="py-2.5 px-2 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>실전 관문 수비</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'growth' && (
            <div className="space-y-1.5">
              {GROWTH_MISSIONS.map((gm) => {
                const done = (state.events.growthMissionsClaimed || []).includes(gm.id);
                return (
                  <div
                    key={gm.id}
                    className="ks-panel rounded-xl px-2.5 py-2 bg-[#f9eed7] border border-[#c8a368] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#6b3c14] text-[#ffe599] text-[8.5px] font-black">
                          {gm.day}
                        </span>
                        <span className="text-[11px] font-black text-[#3b200a] truncate">{gm.title}</span>
                      </div>
                      <div className="text-[9.5px] text-[#755130] mt-0.5">
                        +{gm.pts}점 · 은병 +{gm.eun} · 미곡 +{gm.rice}
                      </div>
                    </div>
                    <button
                      onClick={() => !done && onClaimGrowthMission(gm.id, gm.pts, gm.eun, gm.rice)}
                      disabled={done}
                      data-testid={gm.id === 'gm_1' ? 'event-action-btn' : undefined}
                      className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer active:scale-95 ${
                        done ? 'bg-[#d9ccb2] text-[#7a6852] cursor-default' : 'ks-btn-green'
                      }`}
                    >
                      {done ? '완료' : '임무 수령'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Mini Server Leaderboard */}
          <div className="ks-panel rounded-2xl p-2.5 bg-[#f7ebd1] border border-[#c8a368]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#c97a08]" />
                <span className="text-[11.5px] font-black text-[#4a290f]">고려 서버 실시간 순위</span>
              </div>
              <span className="text-[9.5px] font-bold text-[#876442] flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-[#c97a08]" />
                상위 보상 지급
              </span>
            </div>
            <div className="space-y-1">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.name}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl border ${
                    row.isMe
                      ? 'bg-[#fff3c4] border-[#d9931c] shadow-sm'
                      : 'bg-[#efe0be] border-[#d4b682]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                        idx === 0
                          ? 'bg-[#f5b82e] text-[#3d1f02]'
                          : idx === 1
                          ? 'bg-[#c5ced6] text-[#2a333c]'
                          : idx === 2
                          ? 'bg-[#d48b53] text-[#3b1c05]'
                          : 'bg-[#c4aa82] text-[#4e341c]'
                      }`}
                    >
                      {idx === 0 ? <Crown className="w-3 h-3" /> : idx + 1}
                    </span>
                    <div className="w-6 h-6 rounded-full overflow-hidden border border-[#8f5d2b] shrink-0 bg-[#3a200c]">
                      <AssetImg assetKey={row.avatar} alt={row.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="truncate text-[11px] font-black text-[#3b200a]">
                      <span className="text-[#945314] mr-1">[{row.tag}]</span>
                      {row.name}
                      {row.isMe && <span className="ml-1 text-[9px] text-[#207a32]">(나)</span>}
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-[#8f3d04] tabular-nums shrink-0">
                    {formatNum(row.score)}점
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
