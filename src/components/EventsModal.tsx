import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  Hammer,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  BEAR_DAMAGE_CHESTS,
  HEROES,
  HERO_LIST,
  HOG_RANK_REWARDS,
  HOG_STAGES,
  computeTotalPower,
  createInitialHallOfGovernors,
  formatNum,
  getHeroStats,
} from '../data/gameData';
import type { EventCenterId, GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

const WAEGU_MILESTONES = [
  { pts: 100, label: '100', rewardHint: '은병 80 · 가속령 2' },
  { pts: 300, label: '300', rewardHint: '은병 140 · 양규 조각 5' },
  { pts: 600, label: '600', rewardHint: '은병 220 · 척준경 조각 8' },
  { pts: 1000, label: '1000', rewardHint: '은병 400 · 강감찬 조각 12' },
];

const TROOP_LABEL: Record<string, string> = {
  infantry: '보병',
  cavalry: '기병',
  archer: '궁병',
  monk: '승병',
};

function formatCountdown(sec: number) {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return days + '일 ' + pad(hours) + ':' + pad(mins) + ':' + pad(s);
}

export const EventsModal: React.FC<{
  state: GameState;
  initialTab: EventCenterId;
  onClose: () => void;
  onLaunchBearRally: (heroIds: string[]) => { damage: number; crit: boolean; archerBonusPct: number } | null;
  onClaimBearChest: (threshold: number) => void;
  onSetHogStage: (stage: number) => void;
  onClaimHogChest: (stage: number, threshold: number) => void;
  onStartTigerDefense: () => void;
  onRecordWaegu: (kills: number, bonusRice?: number, bonusEun?: number) => void;
  onStartWaeguDefense: () => void;
  onClaimMilestone: (eventId: EventCenterId, milestone: number) => void;
}> = ({
  state,
  initialTab,
  onClose,
  onLaunchBearRally,
  onClaimBearChest,
  onSetHogStage,
  onClaimHogChest,
  onStartTigerDefense,
  onRecordWaegu,
  onStartWaeguDefense,
  onClaimMilestone,
}) => {
  const [tab, setTab] = useState<EventCenterId>(initialTab);
  const [secondsLeft, setSecondsLeft] = useState(2 * 86400 + 14 * 3600 + 23 * 60 + 18);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [hitBurst, setHitBurst] = useState<{ id: number; damage: number; crit: boolean; bonusPct: number } | null>(null);
  const [shaking, setShaking] = useState(false);

  // Auto-fill best archer/attack owned heroes for Bear Hunt 3-Hero Rally
  const unlockedHeroes = useMemo(
    () =>
      HERO_LIST.filter((h) => state.heroes[h.id]?.unlocked).sort((a, b) => {
        const aScore = getHeroStats(a.id, state).power + (a.troopClass === 'archer' ? 5000 : 0);
        const bScore = getHeroStats(b.id, state).power + (b.troopClass === 'archer' ? 5000 : 0);
        return bScore - aScore;
      }),
    [state]
  );

  const [rallyHeroes, setRallyHeroes] = useState<string[]>(() => {
    const saved = state.events.bearRallyHeroes?.filter((id) => state.heroes[id]?.unlocked) || [];
    if (saved.length === 3) return saved;
    return unlockedHeroes.slice(0, 3).map((h) => h.id);
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const power = computeTotalPower(state);
  const bearDamage = state.events.tigerBossDamage || 0;
  const bearClaimed = state.events.bearDamageChestsClaimed || [];
  const bearPct = Math.min(100, Math.round((bearDamage / 1200000) * 100));

  const hog = state.events.hallOfGovernors || createInitialHallOfGovernors();
  const activeHogStage = HOG_STAGES.find((s) => s.stage === hog.activeStage) || HOG_STAGES[0];
  const curHogPoints = hog.stagePoints[activeHogStage.stage - 1] || 0;
  const curHogClaimed = hog.claimedChests[activeHogStage.stage] || [];
  const hogPct = Math.min(100, Math.round((curHogPoints / activeHogStage.maxPoints) * 100));

  const waeguScore = state.events.eventScores?.waegu ?? 220;
  const waeguClaimed = state.events.claimedMilestones?.waegu || [];
  const waeguPct = Math.min(100, Math.round((waeguScore / 1000) * 100));

  const bearHasClaimable = BEAR_DAMAGE_CHESTS.some(
    (c) => bearDamage >= c.threshold && !bearClaimed.includes(c.threshold)
  );
  const hogHasClaimable = HOG_STAGES.some((st) => {
    const pts = hog.stagePoints[st.stage - 1] || 0;
    const cl = hog.claimedChests[st.stage] || [];
    return st.chests.some((c) => pts >= c.threshold && !cl.includes(c.threshold));
  });
  const waeguHasClaimable = WAEGU_MILESTONES.some(
    (m) => waeguScore >= m.pts && !waeguClaimed.includes(m.pts)
  );

  // Live Alliance Bear Hunt Damage Leaderboard
  const bearLeaderboard = useMemo(() => {
    const list = [
      { name: '서경 대도독', tag: state.alliance.tag, dmg: 845000, avatar: 'hero_gang_gamchan', isMe: false },
      { name: '흥화진 진장', tag: state.alliance.tag, dmg: 520000, avatar: 'hero_yang_gyu', isMe: false },
      { name: '동북면 원수', tag: state.alliance.tag, dmg: 285000, avatar: 'hero_yun_gwan', isMe: false },
      { name: state.lordName, tag: state.alliance.tag, dmg: bearDamage, avatar: 'hero_cheok_jungyeong', isMe: true },
      { name: '송악 도령', tag: state.alliance.tag, dmg: 92000, avatar: 'hero_seo_hee', isMe: false },
    ];
    return list.sort((a, b) => b.dmg - a.dmg);
  }, [bearDamage, state.alliance.tag, state.lordName]);

  const handleLaunchBear = () => {
    if (state.events.tigerAttemptsLeft <= 0) return;
    const res = onLaunchBearRally(rallyHeroes);
    if (!res) return;
    setShaking(true);
    setHitBurst({ id: Date.now(), damage: res.damage, crit: res.crit, bonusPct: res.archerBonusPct });
    window.setTimeout(() => setShaking(false), 450);
    window.setTimeout(() => setHitBurst(null), 1150);
  };

  const handleSelectHeroForSlot = (heroId: string) => {
    if (editingSlot === null) return;
    sound.tap();
    setRallyHeroes((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(heroId);
      if (existingIdx !== -1 && existingIdx !== editingSlot) {
        next[existingIdx] = next[editingSlot];
      }
      next[editingSlot] = heroId;
      return next;
    });
    setEditingSlot(null);
  };

  const archerCount = state.troops.archer?.count || 0;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/72 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="events-modal"
    >
      <div
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Wood Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2d1607] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow-inner">
              <Trophy className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                개경 이벤트 전당
              </h2>
              <div className="flex items-center gap-1 text-[9.5px] font-bold text-[#ffd95e]">
                <Clock className="w-3 h-3" />
                <span className="tabular-nums">종료까지 {formatCountdown(secondsLeft)}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="events-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* 3 Real Kingshot Event Tabs */}
        <div className="grid grid-cols-3 gap-1.5 px-3 pt-2.5 pb-1.5 bg-[#e6d0a6] border-b-2 border-[#c69f63] shrink-0">
          {(
            [
              { id: 'tiger' as const, label: '대호 사냥', dot: bearHasClaimable },
              { id: 'growth' as const, label: '최강 성주', dot: hogHasClaimable },
              { id: 'waegu' as const, label: '왜구 토벌', dot: waeguHasClaimable },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                data-testid={'events-tab-' + t.id}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                  setEditingSlot(null);
                }}
                className={
                  'relative py-1.5 px-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ' +
                  (active
                    ? 'ks-btn-gold text-[#2b1504] shadow-md'
                    : 'bg-[#f4e5c3] text-[#6a4420] border border-[#b58d52]')
                }
              >
                {t.label}
                {t.dot && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#e03e32] border border-[#fff5dc] animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5">
          {/* =====================================================
              TAB 1: 산군 대호 토벌 (Interactive Bear Hunt Rally)
             ===================================================== */}
          {tab === 'tiger' && (
            <>
              {/* Boss Banner with 1-sec Hit Burst Animation */}
              <div
                className={
                  'relative rounded-2xl overflow-hidden border-2 border-[#b57a2a] bg-gradient-to-br from-[#4d2111] via-[#34160a] to-[#1d0b04] p-3 text-[#fff6df] shadow-lg transition-transform ' +
                  (shaking ? 'scale-[0.985] translate-x-0.5' : '')
                }
              >
                <div className="flex items-center gap-3">
                  <div className="relative w-18 h-18 rounded-2xl bg-[#2a1208] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                    <AssetImg
                      assetKey="unit_boss_tiger"
                      alt="산군 대호"
                      className={'w-16 h-16 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)] transition-transform ' + (shaking ? 'scale-110' : '')}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e03e32]/90 border border-[#ffd95e]/70 text-[9px] font-black text-[#fff8e0] mb-1">
                      <Flame className="w-3 h-3 text-[#ffe066]" />
                      <span>무손실 협동 집결</span>
                    </div>
                    <h3 className="font-serif-kr text-[15px] font-black text-[#ffe68a] game-outline-sm leading-tight">
                      산군 대호 토벌
                    </h3>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[9px] font-bold text-[#e5cfa8]">내 누적 피해량</div>
                        <div
                          className="text-[16px] font-black text-[#7dff8f] tabular-nums game-outline-sm leading-tight"
                          data-testid="bear-total-damage"
                        >
                          {bearDamage.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[9px] font-bold text-[#e5cfa8]">일일 무료 집결</div>
                        <div className="text-[13px] font-black text-[#ffd95e] tabular-nums">
                          {state.events.tigerAttemptsLeft} / 5회
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1-Second Hit Burst Overlay */}
                {hitBurst && (
                  <div
                    key={hitBurst.id}
                    data-testid="bear-hit-burst"
                    className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#ff9b26]/20 animate-fade-up"
                  >
                    <div className="px-3.5 py-1.5 rounded-2xl bg-gradient-to-b from-[#ff5a36] to-[#b51f10] border-2 border-[#ffe68a] shadow-[0_0_24px_rgba(255,217,94,0.9)] text-center">
                      <div className="text-[10px] font-black text-[#ffe68a]">
                        {hitBurst.crit ? '치명타 적중! 궁병 화력 +' + hitBurst.bonusPct + '%' : '집결 타격 성공!'}
                      </div>
                      <div className="text-[20px] font-black text-white game-outline-sm tabular-nums leading-tight">
                        +{hitBurst.damage.toLocaleString()}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 Milestone Damage Chests (5만 · 15만 · 35만 · 70만 · 120만) */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-[#c7740a]" />
                    피해량 보상 상자 (단조 망치 · 모집령 · 은병)
                  </span>
                  <span className="text-[10px] font-black text-[#8f5212] tabular-nums">{bearPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff9800] via-[#ffd036] to-[#46c957] transition-all duration-300"
                    style={{ width: bearPct + '%' }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {BEAR_DAMAGE_CHESTS.map((c) => {
                    const reached = bearDamage >= c.threshold;
                    const claimed = bearClaimed.includes(c.threshold);
                    const canClaim = reached && !claimed;
                    return (
                      <button
                        key={c.threshold}
                        data-testid={'bear-chest-' + c.threshold}
                        onClick={() => onClaimBearChest(c.threshold)}
                        className={
                          'rounded-xl p-1.5 border flex flex-col items-center justify-center transition-all cursor-pointer ' +
                          (claimed
                            ? 'bg-[#e2d4b7] border-[#b79d70] opacity-75'
                            : canClaim
                            ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#b56a0e] shadow-[0_0_10px_rgba(244,190,68,0.75)] animate-pulse'
                            : 'bg-[#f7ebd1] border-[#cfb280]')
                        }
                      >
                        <div className="relative">
                          <AssetImg assetKey="icon_chest" alt={c.label} className="w-6 h-6 object-contain" />
                          {claimed && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#248732] flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="text-[9.5px] font-black text-[#3a200b] mt-0.5 leading-none">
                          {c.label}
                        </span>
                        <span className="text-[8px] font-bold text-[#7a4b1b] leading-tight mt-0.5">
                          망치 {c.hammers}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3-Hero Rally Selector + Recommended 10/10/80 Ratio */}
              <div className="ks-card rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-[#b53020]" />
                    대호 집결 3영웅 편성 (탭하여 교체)
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#2f6f3b] text-[#f2ffef] text-[8.5px] font-black">
                    보유 궁병 {archerCount}명
                  </span>
                </div>

                <div className="px-2.5 py-1.5 rounded-xl bg-[#f2e2bf] border border-[#c59b5c] flex items-center justify-between text-[9.5px] font-black text-[#5a3513]">
                  <span>추천 비율: 보 10% / 기 10% / 궁 80%</span>
                  <span className="text-[#1f7a32]">궁병 화력 보너스 적용</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((slotIdx) => {
                    const hid = rallyHeroes[slotIdx];
                    const hDef = HEROES[hid];
                    const hStat = hid ? getHeroStats(hid, state) : null;
                    const isEditing = editingSlot === slotIdx;
                    return (
                      <button
                        key={slotIdx}
                        data-testid={'bear-hero-slot-' + slotIdx}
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
                          {slotIdx === 0 ? '집결 주장' : '부장 ' + slotIdx}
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
                            선택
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
                      {editingSlot === 0 ? '집결 주장' : '부장 ' + editingSlot}으로 출전할 명장 선택
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 max-h-[120px] overflow-y-auto no-scrollbar">
                      {unlockedHeroes.map((h) => {
                        const selected = rallyHeroes.includes(h.id);
                        return (
                          <button
                            key={h.id}
                            onClick={() => handleSelectHeroForSlot(h.id)}
                            className={
                              'px-1.5 py-1 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer ' +
                              (selected
                                ? 'bg-[#ffe9a8] border-[#c47c12]'
                                : 'bg-[#fbf2dc] border-[#cbb082]')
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

                {/* Launch Rally CTA */}
                <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                  <button
                    data-testid="bear-rally-launch-btn"
                    disabled={state.events.tigerAttemptsLeft <= 0}
                    onClick={handleLaunchBear}
                    className={
                      'col-span-3 py-2.5 px-3 rounded-xl text-[12px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ' +
                      (state.events.tigerAttemptsLeft > 0
                        ? 'ks-btn-red text-white shadow-md'
                        : 'bg-[#b5a38a] text-[#f5ebd9] border-2 border-[#8c785c] cursor-not-allowed')
                    }
                  >
                    <Swords className="w-4 h-4" />
                    <span>대호 집결 출정 ({state.events.tigerAttemptsLeft}/5)</span>
                  </button>
                  <button
                    onClick={() => {
                      sound.tap();
                      onClose();
                      onStartTigerDefense();
                    }}
                    className="col-span-2 py-2.5 px-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>계곡 토벌전</span>
                  </button>
                </div>
              </div>

              {/* Live Alliance Bear Damage Leaderboard */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-[#c7740a]" />
                    연맹 대호 피해 순위표
                  </span>
                  <span className="text-[9px] font-bold text-[#7d5125]">실시간 반영</span>
                </div>
                <div className="space-y-1">
                  {bearLeaderboard.map((row, idx) => (
                    <div
                      key={row.name}
                      className={
                        'px-2 py-1.5 rounded-xl border flex items-center justify-between gap-2 ' +
                        (row.isMe
                          ? 'bg-[#fff2be] border-[#d4890d] shadow-sm'
                          : 'bg-[#f8edd5] border-[#d4bc90]')
                      }
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={
                            'w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ' +
                            (idx === 0
                              ? 'bg-[#f4b824] text-[#301602]'
                              : idx === 1
                              ? 'bg-[#c9d2db] text-[#222b33]'
                              : idx === 2
                              ? 'bg-[#d4874b] text-[#2b1204]'
                              : 'bg-[#e3cfa8] text-[#5e3a18]')
                          }
                        >
                          {idx + 1}
                        </span>
                        <AssetImg assetKey={row.avatar} alt={row.name} className="w-6 h-6 rounded-lg object-cover border border-[#a87c43] shrink-0" />
                        <span className="text-[10.5px] font-black text-[#2d1b0e] truncate">
                          [{row.tag}] {row.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-black text-[#8f3f06] tabular-nums shrink-0">
                        {row.dmg.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* =====================================================
              TAB 2: 최강 성주 5일 단계전 (5-Day Hall of Governors)
             ===================================================== */}
          {tab === 'growth' && (
            <>
              {/* 5-Stage Day Bar */}
              <div className="grid grid-cols-5 gap-1">
                {HOG_STAGES.map((st) => {
                  const active = hog.activeStage === st.stage;
                  const pts = hog.stagePoints[st.stage - 1] || 0;
                  const cl = hog.claimedChests[st.stage] || [];
                  const hasReady = st.chests.some((c) => pts >= c.threshold && !cl.includes(c.threshold));
                  return (
                    <button
                      key={st.stage}
                      data-testid={'hog-stage-' + st.stage}
                      onClick={() => {
                        sound.tap();
                        onSetHogStage(st.stage);
                      }}
                      className={
                        'relative rounded-xl py-1.5 px-1 border-2 flex flex-col items-center transition-all cursor-pointer ' +
                        (active
                          ? 'bg-gradient-to-b from-[#ffe484] to-[#e09c1e] border-[#784205] text-[#2b1504] shadow-md'
                          : 'bg-[#f6e8c8] border-[#c5a16a] text-[#6b4621]')
                      }
                    >
                      <span className="text-[8.5px] font-black leading-none">{st.dayLabel}</span>
                      <span className="text-[10.5px] font-black leading-tight mt-0.5">{st.shortLabel}</span>
                      {hasReady && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#e03e32] border border-[#fff5dc]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Hero Banner */}
              <div className="rounded-2xl border-2 border-[#b57a2a] bg-gradient-to-br from-[#3f2510] via-[#2b1709] to-[#1b0e05] p-3 text-[#fff6df] shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#d4890d]/90 text-[9px] font-black text-[#241102] mb-1">
                      <Crown className="w-3 h-3" />
                      <span>최강 성주 · {activeHogStage.dayLabel}</span>
                    </div>
                    <h3 className="font-serif-kr text-[15px] font-black text-[#ffe68a] game-outline-sm">
                      {activeHogStage.title}
                    </h3>
                    <p className="text-[10px] font-bold text-[#e5cfa8] mt-0.5">{activeHogStage.desc}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[9px] font-bold text-[#e5cfa8]">단계 점수</div>
                    <div
                      className="text-[16px] font-black text-[#7dff8f] tabular-nums game-outline-sm"
                      data-testid="hog-stage-points"
                    >
                      {curHogPoints.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-black/35 border border-[#a87540]/60 text-[9.5px] font-bold text-[#ffd95e] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeHogStage.howToEarn}</span>
                </div>
              </div>

              {/* 3 Stage Reward Chests */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#c7740a]" />
                    단계 보상 상자 (SSR 명장 조각 · 가속령 · 비단)
                  </span>
                  <span className="text-[10px] font-black text-[#8f5212] tabular-nums">
                    {curHogPoints} / {activeHogStage.maxPoints}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden mb-2.5">
                  <div
                    className="h-full bg-gradient-to-r from-[#2e9c46] to-[#74e26c] transition-all duration-300"
                    style={{ width: hogPct + '%' }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {activeHogStage.chests.map((ch) => {
                    const reached = curHogPoints >= ch.threshold;
                    const claimed = curHogClaimed.includes(ch.threshold);
                    const canClaim = reached && !claimed;
                    return (
                      <button
                        key={ch.threshold}
                        data-testid={'hog-chest-' + activeHogStage.stage + '-' + ch.threshold}
                        onClick={() => onClaimHogChest(activeHogStage.stage, ch.threshold)}
                        className={
                          'rounded-xl p-2 border-2 flex flex-col items-center text-center transition-all cursor-pointer ' +
                          (claimed
                            ? 'bg-[#e3d4b6] border-[#b79d70] opacity-75'
                            : canClaim
                            ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#b56a0e] shadow-md'
                            : 'bg-[#f8ecd4] border-[#cfb280]')
                        }
                      >
                        <div className="relative">
                          <AssetImg assetKey="icon_chest" alt={ch.label} className="w-7 h-7 object-contain" />
                          {claimed && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#248732] flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] font-black text-[#2d1b0e] mt-1">{ch.label}점</span>
                        <span className="text-[8.5px] font-bold text-[#6e441c] leading-tight mt-0.5">
                          조각 {ch.shards} · 가속 {ch.speedups5m} · 비단 {ch.silk}
                        </span>
                        <span
                          className={
                            'mt-1 px-2 py-0.5 rounded-full text-[8.5px] font-black ' +
                            (claimed
                              ? 'bg-[#9d8864] text-white'
                              : canClaim
                              ? 'bg-[#248732] text-white'
                              : 'bg-[#dfd0b1] text-[#7a5a32]')
                          }
                        >
                          {claimed ? '수령 완료' : canClaim ? '수령하기' : '진행 중'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 성주 순위 보상 Preview */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-[#c7740a]" />
                    성주 순위 보상 미리보기
                  </span>
                  <span className="text-[9.5px] font-black text-[#248732]">
                    내 종합 전투력 {formatNum(power)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {HOG_RANK_REWARDS.map((rr, idx) => (
                    <div
                      key={rr.rankLabel}
                      className="px-2.5 py-1.5 rounded-xl bg-[#f8edd5] border border-[#d4bc90] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={
                            'px-1.5 py-0.5 rounded-md text-[9.5px] font-black shrink-0 ' +
                            (idx === 0
                              ? 'bg-[#f4b824] text-[#2e1502]'
                              : idx === 1
                              ? 'bg-[#c9d2db] text-[#1e262e]'
                              : 'bg-[#d4874b] text-[#2b1204]')
                          }
                        >
                          {rr.rankLabel}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-black text-[#2d1b0e] truncate">{rr.title}</div>
                          <div className="text-[9px] font-bold text-[#7d5125] truncate">{rr.reward}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* =====================================================
              TAB 3: 왜구 토벌 (Waegu Naval Defense)
             ===================================================== */}
          {tab === 'waegu' && (
            <>
              <div className="rounded-2xl border-2 border-[#326b7a] bg-gradient-to-br from-[#163b47] via-[#102b36] to-[#0a1c24] p-3 text-[#fff6df] shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#0c242e] border-2 border-[#7bdff2] flex items-center justify-center shrink-0">
                    <AssetImg assetKey="ui_event_waegu" alt="왜구 토벌" className="w-13 h-13 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#24879a] text-[9px] font-black text-[#e6fcff] mb-1">
                      <Shield className="w-3 h-3" />
                      <span>예성강 연안 방어</span>
                    </div>
                    <h3 className="font-serif-kr text-[15px] font-black text-[#ffe68a] game-outline-sm">
                      왜구의 보복 격퇴전
                    </h3>
                    <div className="text-[10px] font-bold text-[#c7eef7] mt-0.5">
                      격퇴 웨이브 {state.events.waeguWaveCleared}회 · 이벤트 점수 {waeguScore}점
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  <button
                    onClick={() => {
                      sound.tap();
                      onRecordWaegu(18, 250, 40);
                    }}
                    className="py-2 rounded-xl ks-btn-gold text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>즉시 함대 소탕</span>
                  </button>
                  <button
                    onClick={() => {
                      sound.tap();
                      onClose();
                      onStartWaeguDefense();
                    }}
                    className="py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>계곡 실전 방어</span>
                  </button>
                </div>
              </div>

              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615]">토벌 점수 보상</span>
                  <span className="text-[10px] font-black text-[#8f5212] tabular-nums">{waeguScore} / 1000</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-[#2890a8] to-[#56e0c2]"
                    style={{ width: waeguPct + '%' }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {WAEGU_MILESTONES.map((m) => {
                    const reached = waeguScore >= m.pts;
                    const claimed = waeguClaimed.includes(m.pts);
                    return (
                      <button
                        key={m.pts}
                        onClick={() => onClaimMilestone('waegu', m.pts)}
                        className={
                          'rounded-xl p-1.5 border flex flex-col items-center text-center cursor-pointer ' +
                          (claimed
                            ? 'bg-[#e2d4b7] border-[#b79d70] opacity-75'
                            : reached
                            ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#b56a0e]'
                            : 'bg-[#f8ecd4] border-[#cfb280]')
                        }
                      >
                        <AssetImg assetKey="icon_chest" alt={m.label} className="w-6 h-6 object-contain" />
                        <span className="text-[9.5px] font-black text-[#2d1b0e] mt-0.5">{m.label}점</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
