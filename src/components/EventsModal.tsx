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
  RefreshCw,
  RotateCcw,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BEAR_DAMAGE_CHESTS,
  HEROES,
  HERO_LIST,
  HOG_RANK_REWARDS,
  HOG_STAGES,
  HERO_ROULETTE_SECTORS,
  HERO_ROULETTE_BONUS_CHESTS,
  computeTotalPower,
  KHITAN_DIFFICULTIES,
  KHITAN_HQ_WAVES,
  KHITAN_MILESTONES,
  KHITAN_ONLINE_WAVES,
  MOBILIZATION_MILESTONES,
  createInitialAllianceMobilization,
  createInitialHallOfGovernors,
  createInitialKhitanVengeance,
  getMobilizationTier,
  formatNum,
  getHeroStats,
} from '../data/gameData';
import type { EventCenterId, EventsModalTabId, GameState, KhitanDefenseStrategy } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playFanfare, playWheelTick } from '../utils/sound';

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
  initialTab: EventsModalTabId;
  onClose: () => void;
  onSpinRoulette: (mode: 'free' | 'single' | 'five') => number[] | null;
  onClaimRouletteChest: (spins: number) => void;
  onLaunchBearRally: (heroIds: string[]) => { damage: number; crit: boolean; archerBonusPct: number } | null;
  onClaimBearChest: (threshold: number) => void;
  onSetHogStage: (stage: number) => void;
  onClaimHogChest: (stage: number, threshold: number) => void;
  onStartTigerDefense: () => void;
  onRecordWaegu: (kills: number, bonusRice?: number, bonusEun?: number) => void;
  onStartWaeguDefense: () => void;
  onClaimMilestone: (eventId: EventCenterId, milestone: number) => void;
  onOpenCastleBattle?: () => void;
  onOpenSwordland?: () => void;
  onSetKhitanDifficulty?: (level: number) => void;
  onSetKhitanStrategy?: (strategy: KhitanDefenseStrategy) => void;
  onDefendKhitanWaves?: (count: 1 | 5) => void;
  onResetKhitanRun?: () => void;
  onClaimKhitanMilestone?: (pts: number) => void;
  onAcceptMobilizationTask?: (taskId: string) => void;
  onRefreshMobilizationTask?: (taskId: string) => void;
  onCompleteMobilizationTask?: (taskId: string) => void;
  onClaimMobilizationMilestone?: (pts: number) => void;
}> = ({
  state,
  initialTab,
  onClose,
  onSpinRoulette,
  onClaimRouletteChest,
  onLaunchBearRally,
  onClaimBearChest,
  onSetHogStage,
  onClaimHogChest,
  onStartTigerDefense,
  onRecordWaegu,
  onStartWaeguDefense,
  onClaimMilestone,
  onOpenCastleBattle,
  onOpenSwordland,
  onSetKhitanDifficulty,
  onSetKhitanStrategy,
  onDefendKhitanWaves,
  onResetKhitanRun,
  onClaimKhitanMilestone,
  onAcceptMobilizationTask,
  onRefreshMobilizationTask,
  onCompleteMobilizationTask,
  onClaimMobilizationMilestone,
}) => {
  const [tab, setTab] = useState<EventsModalTabId>(initialTab);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState<number[] | null>(null);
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

  const rouletteState = state.events.heroRoulette || {
    freeSpinUsed: false,
    totalSpins: 0,
    claimedBonusChests: [],
  };
  const rouletteHasClaimable =
    !rouletteState.freeSpinUsed ||
    HERO_ROULETTE_BONUS_CHESTS.some(
      (c) => rouletteState.totalSpins >= c.spins && !rouletteState.claimedBonusChests.includes(c.spins)
    );

  const handleSpinWheel = (mode: 'free' | 'single' | 'five') => {
    if (isSpinning) return;
    const rolled = onSpinRoulette(mode);
    if (rolled && rolled.length > 0) {
      [0, 120, 260, 420, 620, 860, 1150].forEach((ms) => window.setTimeout(() => playWheelTick(), ms));
    }
    if (!rolled || rolled.length === 0) return;
    const landingIdx = rolled[rolled.length - 1];
    const desiredMod = (360 - landingIdx * 45) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    const delta = ((desiredMod - currentMod) + 360) % 360;
    const nextRot = wheelRotation + 5 * 360 + delta;
    setIsSpinning(true);
    setRouletteResult(null);
    setWheelRotation(nextRot);
    window.setTimeout(() => {
      setIsSpinning(false);
      setRouletteResult(rolled);
      sound.victory();
    }, 1480);
  };

  const archerCount = state.troops.archer?.count || 0;
  const khitan = state.events.khitanVengeance || createInitialKhitanVengeance();
  const khitanHasClaimable = KHITAN_MILESTONES.some(
    (m) => khitan.personalPoints >= m.pts && !khitan.claimedMilestones.includes(m.pts)
  );
  const mobilization = state.events.allianceMobilization || createInitialAllianceMobilization();
  const mobilizationHasClaimable = MOBILIZATION_MILESTONES.some(
    (m) => mobilization.alliancePoints >= m.pts && !mobilization.claimedMilestones.includes(m.pts)
  );
  const mobilizationTier = getMobilizationTier(mobilization.alliancePoints);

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

        {/* v22 King's Castle & v25 Swordland Showdown Banners */}
        {(onOpenCastleBattle || onOpenSwordland) && (
          <div className="px-2.5 pt-2 bg-[#e6d0a6] shrink-0 grid grid-cols-2 gap-1.5">
            {onOpenCastleBattle && (
              <button
                data-testid="events-open-castle-battle"
                onClick={() => {
                  sound.tap();
                  onOpenCastleBattle();
                }}
                className="px-2 py-1.5 rounded-xl ks-btn-red text-[10px] font-black flex items-center justify-between gap-1 cursor-pointer"
              >
                <span className="truncate">황성 쟁탈전 ({state.castleBattle.captureProgress}%)</span>
                <span className="px-1 py-0.5 rounded bg-[#4a100c] text-[#ffe478] text-[8.5px] shrink-0">출정</span>
              </button>
            )}
            {onOpenSwordland && (
              <button
                data-testid="events-open-swordland"
                onClick={() => {
                  sound.tap();
                  onOpenSwordland();
                }}
                className="px-2 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black flex items-center justify-between gap-1 cursor-pointer"
              >
                <span className="truncate">검역 대결전</span>
                <span className="px-1 py-0.5 rounded bg-[#4a2b13] text-[#ffe478] text-[8.5px] shrink-0">거점전</span>
              </button>
            )}
          </div>
        )}

        {/* 6 Real Kingshot Event Tabs (3x2 grid for crisp 390px mobile fit) */}
        <div className="grid grid-cols-3 gap-1 px-2.5 pt-2 pb-1.5 bg-[#e6d0a6] border-b-2 border-[#c69f63] shrink-0">
          {(
            [
              { id: 'tiger' as const, label: '대호 사냥', dot: bearHasClaimable },
              { id: 'growth' as const, label: '최강 성주', dot: hogHasClaimable },
              { id: 'khitan' as const, label: '거란의 복수', dot: khitanHasClaimable },
              { id: 'mobilization' as const, label: '연맹 총동원', dot: mobilizationHasClaimable },
              { id: 'waegu' as const, label: '왜구 토벌', dot: waeguHasClaimable },
              { id: 'roulette' as const, label: '명장 룰렛', dot: rouletteHasClaimable },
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
                  'relative py-1.5 px-1 rounded-xl text-[10.5px] font-black transition-all cursor-pointer whitespace-nowrap ' +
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

          {/* =====================================================
              TAB 4: 명장 룰렛 (행운의 돌림판 · 8칸 SVG Wheel)
             ===================================================== */}
          {tab === 'roulette' && (
            <>
              {/* Featured SSR Hero Banner */}
              <div className="rounded-2xl overflow-hidden border-2 border-[#8a5218] bg-gradient-to-br from-[#522b0e] via-[#6e3a14] to-[#3a1d07] p-2.5 flex items-center justify-between gap-2 shadow-md">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-[#ffe27a] to-[#b56a0e] border-2 border-[#fff4c4] overflow-hidden shrink-0 flex items-center justify-center shadow">
                    <AssetImg assetKey="hero_wang_geon" alt="태조 왕건" className="w-11 h-11 object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-[#d9382b] text-[8.5px] font-black text-[#fff6df]">
                        SSR 대박
                      </span>
                      <span className="text-[12.5px] font-black text-[#ffe478] game-outline-sm truncate">
                        행운의 돌림판 · 태조 왕건
                      </span>
                    </div>
                    <div className="text-[9.5px] font-bold text-[#f3dfb8] mt-0.5">
                      보유 태조 왕건 조각: {state.heroes.wang_geon?.shards ?? 0}개 · 보유 은병: {state.resources.eunbyeong.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* 8-Sector Animated Wooden-Gold SVG Wheel */}
              <div className="ks-card rounded-2xl p-3 flex flex-col items-center relative">
                <div className="relative w-[248px] h-[248px] flex items-center justify-center my-1">
                  {/* Top Crimson-Gold Pointer Arrow (12 o'clock) */}
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_3px_4px_rgba(0,0,0,0.55)]">
                    <svg width="30" height="34" viewBox="0 0 30 34" fill="none">
                      <path
                        d="M15 32L3 9C1.8 6.8 3.4 4 6 4H24C26.6 4 28.2 6.8 27 9L15 32Z"
                        fill="url(#ptrGrad)"
                        stroke="#3a1c06"
                        strokeWidth="2.5"
                      />
                      <circle cx="15" cy="11" r="4" fill="#fff2b2" stroke="#5a2e0b" strokeWidth="1.5" />
                      <defs>
                        <linearGradient id="ptrGrad" x1="15" y1="4" x2="15" y2="32" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#ff6554" />
                          <stop offset="1" stopColor="#a81d14" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  {/* Rotating 8-Sector Wooden-Gold Wheel */}
                  <div
                    data-testid="hero-roulette-wheel"
                    className="w-[242px] h-[242px] rounded-full drop-shadow-[0_8px_14px_rgba(45,22,6,0.45)]"
                    style={{
                      transform: 'rotate(' + wheelRotation + 'deg)',
                      transition: isSpinning
                        ? 'transform 1.45s cubic-bezier(0.16, 0.88, 0.22, 1)'
                        : 'none',
                    }}
                  >
                    <svg viewBox="0 0 260 260" className="w-full h-full">
                      {/* Carved Dark Oak Outer Rim */}
                      <circle cx="130" cy="130" r="126" fill="#4f2a0f" stroke="#2c1405" strokeWidth="4" />
                      <circle cx="130" cy="130" r="118" fill="#7a441a" stroke="#ffd95e" strokeWidth="3" />

                      {/* 8 Sectors (Sector i centered at i*45 deg clockwise from 12 o'clock) */}
                      {HERO_ROULETTE_SECTORS.map((sec, i) => {
                        const startDeg = i * 45 - 22.5 - 90;
                        const endDeg = i * 45 + 22.5 - 90;
                        const rad1 = (startDeg * Math.PI) / 180;
                        const rad2 = (endDeg * Math.PI) / 180;
                        const r = 113;
                        const x1 = 130 + r * Math.cos(rad1);
                        const y1 = 130 + r * Math.sin(rad1);
                        const x2 = 130 + r * Math.cos(rad2);
                        const y2 = 130 + r * Math.sin(rad2);
                        const midDeg = i * 45;
                        return (
                          <g key={sec.index}>
                            <path
                              d={`M 130 130 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
                              fill={sec.color}
                              stroke="#ffe28a"
                              strokeWidth="2"
                            />
                            <g transform={`rotate(${midDeg} 130 130)`}>
                              {sec.badge && (
                                <rect
                                  x="108"
                                  y="24"
                                  width="44"
                                  height="14"
                                  rx="7"
                                  fill="#d9382b"
                                  stroke="#fff2b2"
                                  strokeWidth="1.2"
                                />
                              )}
                              {sec.badge && (
                                <text
                                  x="130"
                                  y="34"
                                  textAnchor="middle"
                                  fill="#fff6df"
                                  fontSize="8.5"
                                  fontWeight="900"
                                >
                                  {sec.badge}
                                </text>
                              )}
                              <text
                                x="130"
                                y={sec.badge ? '54' : '46'}
                                textAnchor="middle"
                                fill="#fffaf0"
                                stroke="#2d1504"
                                strokeWidth="2.4"
                                paintOrder="stroke"
                                fontSize="10.2"
                                fontWeight="900"
                              >
                                {sec.shortLabel}
                              </text>
                              <circle cx="130" cy="68" r="3" fill={sec.accent} />
                            </g>
                          </g>
                        );
                      })}

                      {/* 16 Gold Rim Studs */}
                      {Array.from({ length: 16 }).map((_, idx) => {
                        const a = ((idx * 22.5 - 90) * Math.PI) / 180;
                        const sx = 130 + 121 * Math.cos(a);
                        const sy = 130 + 121 * Math.sin(a);
                        return (
                          <circle
                            key={idx}
                            cx={sx}
                            cy={sy}
                            r="2.8"
                            fill={idx % 2 === 0 ? '#ffe478' : '#fff7d6'}
                            stroke="#4a2408"
                            strokeWidth="1"
                          />
                        );
                      })}

                      {/* Center Gold Medallion */}
                      <circle cx="130" cy="130" r="27" fill="#5e3210" stroke="#ffd95e" strokeWidth="3.5" />
                      <circle cx="130" cy="130" r="20" fill="#e6a11c" stroke="#fff3c4" strokeWidth="1.5" />
                      <text
                        x="130"
                        y="134"
                        textAnchor="middle"
                        fill="#3a1c05"
                        fontSize="12"
                        fontWeight="900"
                      >
                        행운
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Spin Buttons: Daily Free + 1x (60) + 5x (270 -10%) */}
                <div className="w-full mt-2 space-y-1.5">
                  {!rouletteState.freeSpinUsed && (
                    <button
                      data-testid="roulette-spin-free"
                      disabled={isSpinning}
                      onClick={() => handleSpinWheel('free')}
                      className="w-full py-2.5 rounded-xl ks-btn-gold text-[12.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isSpinning ? '돌림판 회전 중...' : '무료 돌리기 (오늘 1회)'}</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      data-testid="roulette-spin-1"
                      disabled={isSpinning}
                      onClick={() => handleSpinWheel('single')}
                      className="py-2 px-2 rounded-xl ks-btn-green text-[11px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer disabled:opacity-60"
                    >
                      <span>1회 돌리기</span>
                      <span className="text-[9.5px] text-[#eaffea] flex items-center gap-0.5 mt-0.5">
                        <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3 h-3 object-contain" />
                        은병 60
                      </span>
                    </button>
                    <button
                      data-testid="roulette-spin-5"
                      disabled={isSpinning}
                      onClick={() => handleSpinWheel('five')}
                      className="relative py-2 px-2 rounded-xl ks-btn-gold text-[11px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer disabled:opacity-60"
                    >
                      <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-[#d9382b] border border-[#fff2c4] text-[8px] font-black text-white">
                        -10%
                      </span>
                      <span>5회 연속</span>
                      <span className="text-[9.5px] text-[#4a2305] flex items-center gap-0.5 mt-0.5">
                        <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3 h-3 object-contain" />
                        은병 270
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Cumulative Spin Bonus Chests (5 / 10 / 20 spins) */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#5c3615] flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-[#c93424]" />
                    <span>누적 회전 보너스 상자</span>
                  </span>
                  <span className="text-[10.5px] font-black text-[#8f5212] tabular-nums">
                    누적 {rouletteState.totalSpins}회 / 20회
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-[#e69a28] to-[#ffd95e] transition-all duration-300"
                    style={{ width: Math.min(100, Math.round((rouletteState.totalSpins / 20) * 100)) + '%' }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {HERO_ROULETTE_BONUS_CHESTS.map((chest) => {
                    const reached = rouletteState.totalSpins >= chest.spins;
                    const claimed = rouletteState.claimedBonusChests.includes(chest.spins);
                    return (
                      <button
                        key={chest.spins}
                        data-testid={'roulette-bonus-' + chest.spins}
                        onClick={() => onClaimRouletteChest(chest.spins)}
                        className={[
                          'rounded-xl p-2 border-2 flex flex-col items-center text-center cursor-pointer transition-all',
                          claimed
                            ? 'bg-[#e2d4b7] border-[#b79d70] opacity-75'
                            : reached
                            ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#b56a0e] shadow-sm animate-pulse'
                            : 'bg-[#f8ecd4] border-[#cfb280]',
                        ].join(' ')}
                      >
                        <AssetImg assetKey="icon_chest" alt={chest.label} className="w-7 h-7 object-contain" />
                        <span className="text-[10.5px] font-black text-[#2d1b0e] mt-0.5">{chest.label} 달성</span>
                        <span className="text-[8.5px] font-bold text-[#6e4720] leading-tight mt-0.5 line-clamp-2">
                          왕건 조각 ×{chest.wangGeonShards}
                        </span>
                        {claimed && (
                          <span className="mt-0.5 text-[8.5px] font-black text-[#248732] flex items-center gap-0.5">
                            <Check className="w-2.5 h-2.5" /> 완료
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crisp Parchment 룰렛 당첨 결과 Popup */}
              {rouletteResult && (
                <div
                  data-testid="roulette-result-popup"
                  className="fixed inset-0 z-[105] bg-[#1e0f04]/72 flex items-center justify-center p-4 animate-fade-up"
                  onClick={() => setRouletteResult(null)}
                >
                  <div
                    className="w-full max-w-[320px] ks-panel rounded-2xl overflow-hidden shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-[#ffd95e]" />
                        <span className="font-serif-kr text-[13.5px] font-black text-[#fff6df] game-outline-sm">
                          룰렛 당첨 결과
                        </span>
                      </div>
                      <button
                        onClick={() => setRouletteResult(null)}
                        className="w-6 h-6 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 text-[#fff5dc]" />
                      </button>
                    </div>
                    <div className="p-3.5 space-y-2.5 bg-[#f7ebd1]">
                      <div className="space-y-1.5 max-h-[210px] overflow-y-auto no-scrollbar">
                        {rouletteResult.map((secIdx, i) => {
                          const sec = HERO_ROULETTE_SECTORS[secIdx];
                          return (
                            <div
                              key={i}
                              className={[
                                'rounded-xl px-3 py-2 border-2 flex items-center justify-between',
                                sec.rarity === 'SSR'
                                  ? 'bg-gradient-to-r from-[#fff3c4] to-[#fde082] border-[#d4890d]'
                                  : sec.rarity === 'SR'
                                  ? 'bg-[#fff9e8] border-[#c49654]'
                                  : 'bg-[#f4e4c2] border-[#c4a472]',
                              ].join(' ')}
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={[
                                    'px-1.5 py-0.5 rounded text-[8.5px] font-black text-white',
                                    sec.rarity === 'SSR'
                                      ? 'bg-[#d9382b]'
                                      : sec.rarity === 'SR'
                                      ? 'bg-[#9c5a1e]'
                                      : 'bg-[#4b7a2c]',
                                  ].join(' ')}
                                >
                                  {sec.rarity}
                                </span>
                                <span className="text-[12px] font-black text-[#2d1b0e]">{sec.fullLabel}</span>
                              </div>
                              {sec.badge && (
                                <span className="text-[10px] font-black text-[#b52a20]">{sec.badge}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        data-testid="roulette-result-confirm"
                        onClick={() => {
                          sound.tap();
                          setRouletteResult(null);
                        }}
                        className="w-full py-2 rounded-xl ks-btn-green text-[12px] font-black cursor-pointer"
                      >
                        보상 확인
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* =====================================================
              TAB 5: 거란의 복수 (20웨이브 연맹 방어전)
             ===================================================== */}
          {tab === 'khitan' && (
            <div className="space-y-2.5" data-testid="khitan-vengeance-panel">
              {/* Top Banner */}
              <div className="rounded-2xl overflow-hidden border-2 border-[#8a3a18] bg-gradient-to-br from-[#5a1f10] via-[#4a1c0f] to-[#2e1008] p-3 text-[#fff6df] shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-[#ffd95e] shrink-0" />
                      <h3 className="font-serif-kr text-[13.5px] font-black text-[#ffe478] truncate">
                        거란의 복수 · 20웨이브 연맹 방어전
                      </h3>
                    </div>
                    <p className="text-[9.5px] font-bold text-[#f3d9b5] mt-0.5">
                      성채 방어 2회 실패 시 탈락 · 7·14·17 공습 / 10·20 연맹 본부 총공격
                    </p>
                  </div>
                  <div
                    data-testid="khitan-failure-badge"
                    className={
                      'px-2 py-1 rounded-xl border text-[10px] font-black shrink-0 tabular-nums ' +
                      (khitan.eliminated
                        ? 'bg-[#7f1d1d] border-[#fca5a5] text-[#fecaca]'
                        : khitan.failures === 1
                        ? 'bg-[#92400e] border-[#fcd34d] text-[#fef08a]'
                        : 'bg-[#14532d] border-[#86efac] text-[#dcfce7]')
                    }
                  >
                    방어 실패 {khitan.failures}/2
                  </div>
                </div>

                {/* Difficulty Selector 1..5 */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[9.5px] font-black text-[#f5d59c] mb-1">
                    <span>난이도 선택 (1~5단계)</span>
                    <span>
                      {(KHITAN_DIFFICULTIES.find((d) => d.level === khitan.difficulty) || KHITAN_DIFFICULTIES[1]).name}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {KHITAN_DIFFICULTIES.map((d) => {
                      const active = khitan.difficulty === d.level;
                      return (
                        <button
                          key={d.level}
                          data-testid={'khitan-diff-' + d.level}
                          onClick={() => onSetKhitanDifficulty?.(d.level)}
                          className={
                            'py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ' +
                            (active
                              ? 'bg-[#ffd95e] text-[#3a1a05] border-[#fff4c2] shadow'
                              : 'bg-[#3b190d] text-[#e7cba0] border-[#784326]')
                          }
                        >
                          {d.level}단계
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Defense Strategy Toggle: 본성 수성 vs 연맹원 주둔 지원 파견 */}
              <div className="ks-card rounded-2xl p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-[#4b290e]">방어 전략 선택</span>
                  <span className="text-[9.5px] font-bold text-[#8c5218]">
                    {khitan.strategy === 'reinforce' ? '주둔 지원 격파 점수 +35%' : '본성 방벽 수성 집중'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    data-testid="khitan-strategy-home"
                    onClick={() => onSetKhitanStrategy?.('home')}
                    className={
                      'py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer ' +
                      (khitan.strategy === 'home'
                        ? 'ks-btn-green'
                        : 'bg-[#f4e5c3] text-[#5e3818] border border-[#c09b62]')
                    }
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>본성 수성</span>
                  </button>
                  <button
                    data-testid="khitan-strategy-reinforce"
                    onClick={() => onSetKhitanStrategy?.('reinforce')}
                    className={
                      'py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer ' +
                      (khitan.strategy === 'reinforce'
                        ? 'ks-btn-gold'
                        : 'bg-[#f4e5c3] text-[#5e3818] border border-[#c09b62]')
                    }
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>연맹원 주둔 지원 파견</span>
                  </button>
                </div>
              </div>

              {/* 20-Wave Progress Track */}
              <div className="ks-card rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-[#4b290e]">
                    20웨이브 방어 트랙 ({khitan.currentWave}/20)
                  </span>
                  <div className="flex items-center gap-1.5 text-[8.5px] font-black">
                    <span className="px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#b45309] border border-[#f59e0b]">
                      7·14·17 집중 공습
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#fee2e2] text-[#b91c1c] border border-[#ef4444]">
                      10·20 본부 총공격
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((w) => {
                    const isOnline = KHITAN_ONLINE_WAVES.includes(w);
                    const isHq = KHITAN_HQ_WAVES.includes(w);
                    const res = khitan.waveResults[w];
                    const isNext = w === khitan.currentWave + 1 && !khitan.eliminated;
                    let cls = 'bg-[#f5e7c6] text-[#6d451e] border-[#caa76e]';
                    if (res === 'victory') {
                      cls = 'bg-[#16a34a] text-white border-[#14532d]';
                    } else if (res === 'defeat') {
                      cls = 'bg-[#dc2626] text-white border-[#7f1d1d]';
                    } else if (isHq) {
                      cls = 'bg-[#fee2e2] text-[#991b1b] border-[#ef4444]';
                    } else if (isOnline) {
                      cls = 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]';
                    }
                    return (
                      <div
                        key={w}
                        className={
                          'h-7 rounded-lg border text-[9.5px] font-black flex flex-col items-center justify-center leading-none tabular-nums ' +
                          cls +
                          (isNext ? ' ring-2 ring-[#d97706] scale-105' : '')
                        }
                        title={
                          isHq
                            ? w + '웨이브: 연맹 본부 총공격'
                            : isOnline
                            ? w + '웨이브: 접속 성주 집중 공습'
                            : w + '웨이브 일반 공습'
                        }
                      >
                        <span>{w}</span>
                        {(isHq || isOnline) && (
                          <span className="text-[7px] leading-none mt-0.5">
                            {isHq ? '본부' : '집중'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {khitan.eliminated || khitan.currentWave >= 20 ? (
                    <button
                      data-testid="khitan-reset-btn"
                      onClick={() => onResetKhitanRun?.()}
                      className="col-span-2 py-2.5 rounded-xl ks-btn-gold text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {khitan.eliminated ? '방어 탈락 · 새 방어전 재도전' : '20웨이브 완수 · 새 방어전 재도전'}
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        data-testid="khitan-defend-1"
                        onClick={() => onDefendKhitanWaves?.(1)}
                        className="py-2 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>다음 웨이브 방어</span>
                      </button>
                      <button
                        data-testid="khitan-defend-5"
                        onClick={() => onDefendKhitanWaves?.(5)}
                        className="py-2 rounded-xl ks-btn-red text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>연속 방어 (5웨이브)</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Latest Wave Result Banner */}
                {khitan.lastLog && (
                  <div
                    data-testid="khitan-last-log"
                    className={
                      'rounded-xl px-2.5 py-2 border text-[10px] font-bold flex items-center justify-between gap-2 ' +
                      (khitan.lastLog.result === 'victory'
                        ? 'bg-[#ecfdf5] border-[#6ee7b7] text-[#065f46]'
                        : 'bg-[#fef2f2] border-[#fca5a5] text-[#991b1b]')
                    }
                  >
                    <div className="min-w-0">
                      <div className="font-black">
                        {khitan.lastLog.wave}웨이브{' '}
                        {khitan.lastLog.result === 'victory' ? '방어 성공' : '방어 실패'} · 거란군{' '}
                        {khitan.lastLog.enemyKilled.toLocaleString()}명 격파
                      </div>
                      <div className="text-[9.5px] opacity-90">
                        중상자 {khitan.lastLog.heavyWounded}명 혜민국 이송 · 서신함 전투 보고서 발송
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#fef3c7] border border-[#f59e0b] text-[#92400e] font-black shrink-0 tabular-nums">
                      +{khitan.lastLog.pointsEarned.toLocaleString()}점
                    </span>
                  </div>
                )}
              </div>

              {/* Personal & Alliance Points + 5 Milestone Chests */}
              <div className="ks-card rounded-2xl p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#f3e3c0] border border-[#c8a369] px-2.5 py-1.5">
                    <div className="text-[9px] font-bold text-[#7c5024]">개인 방어 점수</div>
                    <div data-testid="khitan-personal-pts" className="text-[13px] font-black text-[#3a1d07] tabular-nums">
                      {khitan.personalPoints.toLocaleString()}점
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#f3e3c0] border border-[#c8a369] px-2.5 py-1.5">
                    <div className="text-[9px] font-bold text-[#7c5024]">연맹 누적 방어 점수</div>
                    <div className="text-[13px] font-black text-[#1d5e24] tabular-nums">
                      {khitan.alliancePoints.toLocaleString()}점
                    </div>
                  </div>
                </div>

                <div className="h-2.5 rounded-full bg-[#d9be8e] border border-[#a87c43] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#d97706] to-[#facc15] transition-all"
                    style={{ width: Math.min(100, Math.round((khitan.personalPoints / 12000) * 100)) + '%' }}
                  />
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {KHITAN_MILESTONES.map((m) => {
                    const reached = khitan.personalPoints >= m.pts;
                    const claimed = khitan.claimedMilestones.includes(m.pts);
                    return (
                      <button
                        key={m.pts}
                        data-testid={'khitan-chest-' + m.pts}
                        onClick={() => onClaimKhitanMilestone?.(m.pts)}
                        className={
                          'rounded-xl p-1.5 border flex flex-col items-center text-center cursor-pointer transition-all ' +
                          (claimed
                            ? 'bg-[#e2d4b7] border-[#b79d70] opacity-70'
                            : reached
                            ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#b56a0e] shadow'
                            : 'bg-[#f8ecd4] border-[#cfb280]')
                        }
                        title={m.rewardText}
                      >
                        <AssetImg assetKey="icon_chest" alt={m.label} className="w-5 h-5 object-contain" />
                        <span className="text-[8.5px] font-black text-[#2d1b0e] mt-0.5 tabular-nums">
                          {m.label}
                        </span>
                        <span className="text-[7.5px] font-black text-[#7c4711]">
                          {claimed ? '수령됨' : reached ? '수령' : '잠김'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================
              TAB 6: 연맹 총동원 (6칸 임무 게시판 · 5단계 보물함)
             ===================================================== */}
          {tab === 'mobilization' && (
            <div className="space-y-2.5" data-testid="alliance-mobilization-panel">
              {/* Top Alliance Tier & Attempts Banner */}
              <div className="rounded-2xl overflow-hidden border-2 border-[#785124] bg-gradient-to-br from-[#3e2812] via-[#543418] to-[#2e1b0a] p-3 text-[#fff6df] shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      data-testid="mobilization-tier-badge"
                      className="px-2 py-1 rounded-xl border-2 text-[10.5px] font-black shrink-0"
                      style={{
                        backgroundColor: mobilizationTier.badgeBg,
                        color: mobilizationTier.badgeText,
                        borderColor: mobilizationTier.border,
                      }}
                    >
                      {mobilizationTier.name}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-serif-kr text-[13.5px] font-black text-[#ffe478] truncate">
                        고려 연맹 총동원
                      </h3>
                      <p className="text-[9.5px] font-bold text-[#e9d1a6] truncate">
                        등급 진급: 청동 → 백은 → 황금 → 청자
                      </p>
                    </div>
                  </div>
                  <div
                    data-testid="mobilization-attempts"
                    className="px-2 py-1 rounded-xl bg-[#271507] border border-[#d49b3b] text-[10px] font-black text-[#ffe478] shrink-0 tabular-nums"
                  >
                    도전 횟수 {mobilization.attemptsLeft}/{mobilization.maxAttempts}
                  </div>
                </div>

                {/* Cumulative Alliance Points & 5 Milestones */}
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-black">
                    <span className="text-[#f5dfb8]">
                      연맹 총동원 누적 점수: {mobilization.alliancePoints.toLocaleString()} / 15,000
                    </span>
                    <span className="text-[#7bf28a] tabular-nums">
                      내 기여: {mobilization.personalPoints.toLocaleString()}점
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#241205] border border-[#8e6231] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#16a34a] via-[#eab308] to-[#2dd4bf] transition-all"
                      style={{ width: Math.min(100, Math.round((mobilization.alliancePoints / 15000) * 100)) + '%' }}
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1 pt-0.5">
                    {MOBILIZATION_MILESTONES.map((m) => {
                      const reached = mobilization.alliancePoints >= m.pts;
                      const claimed = mobilization.claimedMilestones.includes(m.pts);
                      return (
                        <button
                          key={m.pts}
                          data-testid={'mob-chest-' + m.pts}
                          onClick={() => onClaimMobilizationMilestone?.(m.pts)}
                          className={
                            'rounded-xl p-1 border flex flex-col items-center text-center cursor-pointer transition-all ' +
                            (claimed
                              ? 'bg-[#3d2917] border-[#785432] opacity-70 text-[#d8c19e]'
                              : reached
                              ? 'bg-gradient-to-b from-[#fff3b0] to-[#f4be44] border-[#ffd95e] text-[#3a1a05] shadow'
                              : 'bg-[#2c190a] border-[#6b4420] text-[#e2c9a0]')
                          }
                          title={m.rewardText}
                        >
                          <AssetImg assetKey="icon_chest" alt={m.label} className="w-5 h-5 object-contain" />
                          <span className="text-[8.5px] font-black mt-0.5 tabular-nums">{m.label}</span>
                          <span className="text-[7.5px] font-black">
                            {claimed ? '완료' : reached ? '수령' : '잠김'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 6-Slot Mission Board: 개인 임무 3칸 + 연맹 공동 임무 3칸 */}
              {(['personal', 'alliance'] as const).map((slotGroup) => {
                const groupTasks = mobilization.tasks.filter((t) => t.slotType === slotGroup);
                return (
                  <div key={slotGroup} className="ks-card rounded-2xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-black text-[#47250a] flex items-center gap-1.5">
                        {slotGroup === 'personal' ? (
                          <Target className="w-3.5 h-3.5 text-[#b45309]" />
                        ) : (
                          <Users className="w-3.5 h-3.5 text-[#15803d]" />
                        )}
                        <span>
                          {slotGroup === 'personal' ? '개인 임무 (3칸)' : '연맹 공동 임무 (3칸)'}
                        </span>
                      </span>
                      <span className="text-[9px] font-bold text-[#7c5024]">
                        수락 · 새로고침 · 조건 달성 시 즉시 완료
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {groupTasks.map((task) => {
                        const isAccepted = task.status === 'accepted';
                        const isReady = isAccepted && task.progress >= task.target;
                        return (
                          <div
                            key={task.id}
                            data-testid={'mob-task-' + task.kind}
                            className={
                              'rounded-xl p-2 border-2 flex flex-col gap-1.5 ' +
                              (isAccepted
                                ? 'bg-[#fff9e6] border-[#d97706] shadow-sm'
                                : 'bg-[#f6e8c8] border-[#c9a56b]')
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={
                                      'px-1.5 py-0.5 rounded text-[8.5px] font-black ' +
                                      (task.rarity === 'epic'
                                        ? 'bg-[#7e22ce] text-white'
                                        : task.rarity === 'rare'
                                        ? 'bg-[#2563eb] text-white'
                                        : 'bg-[#6b7280] text-white')
                                    }
                                  >
                                    {task.rarity === 'epic' ? '영웅' : task.rarity === 'rare' ? '희귀' : '일반'}
                                  </span>
                                  <span className="text-[11px] font-black text-[#3a1d07] truncate">
                                    {task.title}
                                  </span>
                                </div>
                                <div className="text-[9.5px] font-bold text-[#6e4621] mt-0.5">
                                  {task.desc}
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-lg bg-[#fef3c7] border border-[#d97706] text-[10px] font-black text-[#92400e] shrink-0 tabular-nums">
                                +{task.points}점
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between text-[9px] font-black text-[#6e4621] mb-0.5">
                                  <span>{isAccepted ? '진행 중' : '수락 대기'}</span>
                                  <span className="tabular-nums">
                                    {task.progress} / {task.target}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-[#dec69b] overflow-hidden">
                                  <div
                                    className={
                                      'h-full transition-all ' +
                                      (isReady ? 'bg-[#16a34a]' : 'bg-[#d97706]')
                                    }
                                    style={{
                                      width:
                                        Math.min(100, Math.round((task.progress / Math.max(1, task.target)) * 100)) +
                                        '%',
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  data-testid={'mob-refresh-' + task.kind}
                                  onClick={() => onRefreshMobilizationTask?.(task.id)}
                                  className="px-2 py-1 rounded-lg ks-btn-wood text-[9.5px] font-black text-[#fff5dc] flex items-center gap-0.5 cursor-pointer"
                                  title="임무 새로고침"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>새로고침</span>
                                </button>
                                {!isAccepted ? (
                                  <button
                                    data-testid={'mob-accept-' + task.kind}
                                    onClick={() => onAcceptMobilizationTask?.(task.id)}
                                    className="px-2.5 py-1 rounded-lg ks-btn-gold text-[9.5px] font-black cursor-pointer"
                                  >
                                    수락
                                  </button>
                                ) : isReady ? (
                                  <button
                                    data-testid={'mob-complete-' + task.kind}
                                    onClick={() => onCompleteMobilizationTask?.(task.id)}
                                    className="px-2.5 py-1 rounded-lg ks-btn-green text-[9.5px] font-black flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>즉시 완료</span>
                                  </button>
                                ) : (
                                  <span className="px-2 py-1 rounded-lg bg-[#e8d5b0] border border-[#c39e62] text-[9.5px] font-black text-[#7c5024]">
                                    진행 중
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
