import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCheck, Crown, ScrollText, Sparkles, Trophy, X } from 'lucide-react';
import {
  CHAPTER_QUESTS,
  CHAPTER_TITLES,
  DAILY_ACTIVITY_CHESTS,
  DAILY_TASKS,
  GROWTH_QUESTS,
  formatNum,
} from '../data/gameData';
import type { BuildingId, GameState, MainTab } from '../types';
import { AssetImg } from './AssetImg';
import { TreasureChestSvg } from './KingshotIcons';
import { sound } from '../engine/sound';

type QuestTab = 'chapter' | 'daily' | 'growth';

export interface QuestNavigationTarget {
  focusBuilding?: BuildingId;
  focusTab?: MainTab;
  openModal?: 'tavern' | 'training' | 'academy' | 'intel';
}

function renderSmallRewards(rw: {
  rice?: number;
  wood?: number;
  stone?: number;
  iron?: number;
  eunbyeong?: number;
  xpBooks?: number;
  speedups?: number;
  speedups5m?: number;
  hammers?: number;
  recruitTokens?: number;
  universalShards?: number;
}) {
  const pills: { key: string; icon?: string; label: string }[] = [];
  if (rw.eunbyeong) pills.push({ key: 'eun', icon: 'icon_eunbyeong', label: `은병 ${formatNum(rw.eunbyeong)}` });
  if (rw.rice) pills.push({ key: 'rice', icon: 'icon_rice', label: `미곡 ${formatNum(rw.rice)}` });
  if (rw.wood) pills.push({ key: 'wood', icon: 'icon_wood', label: `목재 ${formatNum(rw.wood)}` });
  if (rw.stone) pills.push({ key: 'stone', icon: 'icon_stone', label: `석재 ${formatNum(rw.stone)}` });
  if (rw.iron) pills.push({ key: 'iron', icon: 'icon_iron', label: `철광 ${formatNum(rw.iron)}` });
  if (rw.recruitTokens) pills.push({ key: 'rec', icon: 'icon_chest', label: `황금 모집령 x${rw.recruitTokens}` });
  if (rw.universalShards) pills.push({ key: 'ushard', icon: 'icon_scroll', label: `만능 조각 x${rw.universalShards}` });
  if (rw.hammers) pills.push({ key: 'ham', icon: 'icon_iron', label: `단조 망치 x${rw.hammers}` });
  if (rw.speedups5m) pills.push({ key: 'sp5', icon: 'ui_builder_hammer', label: `가속 5분 x${rw.speedups5m}` });
  if (rw.speedups) pills.push({ key: 'sp1', icon: 'ui_builder_hammer', label: `가속령 x${rw.speedups}` });
  if (rw.xpBooks) pills.push({ key: 'xp', icon: 'icon_scroll', label: `병법 서책 x${rw.xpBooks}` });
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {pills.map((p) => (
        <span
          key={p.key}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#efe0bc] border border-[#cfa868] text-[9.5px] font-black text-[#4e2c0f]"
        >
          {p.icon && <AssetImg assetKey={p.icon} alt={p.label} className="w-3 h-3 object-contain" />}
          <span>{p.label}</span>
        </span>
      ))}
    </div>
  );
}

export const QuestModal: React.FC<{
  state: GameState;
  initialTab?: QuestTab;
  onClose: () => void;
  onClaimChapterQuest: (questId: string) => void;
  onClaimChapterChest: (chapter: number) => void;
  onClaimDailyTask: (taskId: string) => void;
  onClaimDailyActivityChest: (points: number) => void;
  onClaimGrowthQuest: (questId: string) => void;
  onClaimAllGrowthQuests: () => void;
  onNavigate: (target: QuestNavigationTarget) => void;
}> = ({
  state,
  initialTab = 'chapter',
  onClose,
  onClaimChapterQuest,
  onClaimChapterChest,
  onClaimDailyTask,
  onClaimDailyActivityChest,
  onClaimGrowthQuest,
  onClaimAllGrowthQuests,
  onNavigate,
}) => {
  const [tab, setTab] = useState<QuestTab>(initialTab);
  const [inspectedChest, setInspectedChest] = useState<number | null>(null);

  // Determine active chapter (first chapter with incomplete quests or unclaimed chest, fallback to 3)
  const currentChapter = useMemo(() => {
    for (const ch of [1, 2, 3]) {
      const quests = CHAPTER_QUESTS.filter((q) => q.chapter === ch);
      const allDone = quests.every((q) => state.completedQuests.includes(q.id));
      const chestClaimed = (state.claimedChapterChests || []).includes(ch);
      if (!allDone || !chestClaimed) return ch;
    }
    return 3;
  }, [state.completedQuests, state.claimedChapterChests]);

  const chapterQuests = useMemo(
    () => CHAPTER_QUESTS.filter((q) => q.chapter === currentChapter),
    [currentChapter]
  );
  const chapterDoneCount = chapterQuests.filter((q) => state.completedQuests.includes(q.id)).length;
  const chapterChestReady =
    chapterQuests.length > 0 &&
    chapterDoneCount === chapterQuests.length &&
    !(state.claimedChapterChests || []).includes(currentChapter);
  const chapterChestClaimed = (state.claimedChapterChests || []).includes(currentChapter);

  // Daily activity metrics
  const activityPoints = state.dailyActivityPoints || 0;
  const dailyClaimed = state.events.dailyQuestsClaimed || [];
  const chestsClaimed = state.dailyActivityChestsClaimed || [];
  const dailyReadyCount =
    DAILY_TASKS.filter(
      (t) => !dailyClaimed.includes(t.id) && (state.dailyProgress?.[t.key] || 0) >= t.target
    ).length +
    DAILY_ACTIVITY_CHESTS.filter(
      (c) => activityPoints >= c.points && !chestsClaimed.includes(c.points)
    ).length;

  // Chapter ready badge
  const chapterReadyCount =
    chapterQuests.filter((q) => !state.completedQuests.includes(q.id) && q.check(state)).length +
    (chapterChestReady ? 1 : 0);

  // Growth ready badge
  const growthClaimed = state.growthQuestsClaimed || [];
  const growthReadyCount = GROWTH_QUESTS.filter(
    (q) => !growthClaimed.includes(q.id) && q.check(state)
  ).length;

  const chapterMeta = CHAPTER_TITLES[currentChapter] || CHAPTER_TITLES[1];

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/75 flex items-center justify-center p-2.5 animate-fade-up"
      data-testid="quest-modal"
      onClick={() => {
        sound.tap();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[378px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh] border-2 border-[#a87539]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#6b3c14] border border-[#ffd95e] flex items-center justify-center shadow">
              <AssetImg assetKey="ui_quest_scroll" alt="임무 장부" className="w-6 h-6 object-contain" />
            </div>
            <div>
              <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm leading-tight">
                개경 임무 장부
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5">
                챕터 · 일일 활약도 보물상자 · 성장 마일스톤
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="quest-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Warm Parchment Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#ebd6ad] border-b-2 border-[#c8a368]">
          {[
            { id: 'chapter' as const, label: '챕터 임무', badge: chapterReadyCount, icon: ScrollText },
            { id: 'daily' as const, label: '일일 임무', badge: dailyReadyCount, icon: Sparkles },
            { id: 'growth' as const, label: '성장 임무', badge: growthReadyCount, icon: Trophy },
          ].map((t) => {
            const active = tab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                }}
                data-testid={`quest-tab-${t.id}`}
                className={`relative py-1.5 px-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                  active
                    ? 'ks-btn-gold shadow-md text-[#3b1c03]'
                    : 'bg-[#f6ead0] border border-[#c8a368] text-[#5c3a1e]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] font-black">{t.label}</span>
                {t.badge > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#e53935] border border-white text-[9px] font-black text-white flex items-center justify-center shadow">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-2.5 overflow-y-auto space-y-2.5 flex-1 bg-[#f7ebd2]">
          {/* TAB 1: CHAPTER QUESTS */}
          {tab === 'chapter' && (
            <>
              <div className="rounded-2xl p-3 bg-gradient-to-br from-[#6e3f19] via-[#542e10] to-[#3c1f0a] border-2 border-[#d4a348] text-[#fff8e6] shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#d4a348]/25 border border-[#ffd95e]/60 text-[9.5px] font-black text-[#ffe478]">
                      <Crown className="w-3 h-3" />
                      <span>진행 중인 챕터</span>
                    </div>
                    <h3 className="text-sm font-black text-[#fff7e2] game-outline-sm mt-1">
                      {chapterMeta.title}
                    </h3>
                    <p className="text-[10px] font-bold text-[#ebd3a6] mt-0.5">
                      {chapterMeta.subtitle}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-[#ffd95e]">
                      {chapterDoneCount}/{chapterQuests.length} 완료
                    </div>
                  </div>
                </div>

                {/* Chapter Progress Bar */}
                <div className="mt-2.5 h-3 rounded-full bg-[#2a1406] border border-[#b88635] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f3b62d] to-[#ffe478] transition-all"
                    style={{
                      width: `${Math.round((chapterDoneCount / Math.max(1, chapterQuests.length)) * 100)}%`,
                    }}
                  />
                </div>

                {/* Grand Chapter Chest */}
                <div className="mt-2.5 pt-2 border-t border-[#9a6b33]/50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TreasureChestSvg
                      state={chapterChestClaimed ? 'claimed' : chapterChestReady ? 'claimable' : 'locked'}
                      className={`w-9 h-9 shrink-0 ${chapterChestReady ? 'animate-bounce' : ''}`}
                    />
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-black text-[#ffe478]">챕터 완료 대보상</div>
                      <div className="text-[9.5px] font-bold text-[#f3dfba] truncate">
                        황금 모집령 x2 · 만능 명장 조각 x5
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onClaimChapterChest(currentChapter)}
                    disabled={!chapterChestReady}
                    data-testid="chapter-chest-btn"
                    className={`px-3 py-1.5 rounded-xl text-[10.5px] font-black shrink-0 ${
                      chapterChestClaimed
                        ? 'bg-[#3d6e47] text-[#d5f5da] cursor-default'
                        : chapterChestReady
                        ? 'ks-btn-green cursor-pointer active:scale-95'
                        : 'bg-[#66462b] border border-[#916944] text-[#cbb293] cursor-not-allowed'
                    }`}
                  >
                    {chapterChestClaimed ? '수령 완료' : chapterChestReady ? '대보상 수령' : '진행 중'}
                  </button>
                </div>
              </div>

              {/* Chapter Tasks */}
              <div className="space-y-2">
                {chapterQuests.map((q) => {
                  const done = state.completedQuests.includes(q.id);
                  const ready = !done && q.check(state);
                  const prog = q.progress ? q.progress(state) : { current: done || ready ? 1 : 0, target: 1 };
                  const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl p-2.5 border-2 shadow-sm ${
                        done
                          ? 'bg-[#efe4cc] border-[#cab183] opacity-80'
                          : ready
                          ? 'bg-[#eefae8] border-[#4ca85a]'
                          : 'bg-[#fff9eb] border-[#c8a368]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[#3b200a] leading-tight">
                              {q.title}
                            </span>
                            <span className="text-[9.5px] font-black text-[#8a5d28]">
                              {prog.current}/{prog.target}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#6e4e2d] mt-0.5">{q.desc}</p>
                          <div className="mt-1.5 h-2 rounded-full bg-[#e3cfa6] overflow-hidden border border-[#c8a368]">
                            <div
                              className={`h-full rounded-full ${ready || done ? 'bg-[#2ea84e]' : 'bg-[#d98a1c]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {renderSmallRewards(q.reward)}
                        </div>

                        <div className="shrink-0 pt-1">
                          {done ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#dcead6] border border-[#8cc591] text-[10px] font-black text-[#1d6e3a]">
                              <Check className="w-3 h-3" />
                              완료
                            </span>
                          ) : ready ? (
                            <button
                              onClick={() => onClaimChapterQuest(q.id)}
                              data-testid={`chapter-claim-${q.id}`}
                              className="px-3 py-1.5 rounded-xl ks-btn-green text-[11px] font-black cursor-pointer active:scale-95"
                            >
                              수령
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                sound.tap();
                                onNavigate({ focusBuilding: q.focusBuilding, focusTab: q.focusTab });
                              }}
                              className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer active:scale-95"
                            >
                              <span>바로 이동</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: DAILY QUESTS + 200-PT ACTIVITY CHEST BAR */}
          {tab === 'daily' && (
            <>
              <div className="rounded-2xl p-3 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black text-[#3b200a]">일일 활약도 게이지</div>
                    <div className="text-[9.5px] font-bold text-[#7c5933]">
                      일일 임무를 완료해 보물상자 5종을 모두 여세요
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-[#6e3f19] border border-[#ffd95e] text-xs font-black text-[#ffe478] shadow-sm">
                    <span data-testid="daily-activity-score">{activityPoints}</span> / 200점
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-2.5 relative">
                  <div className="h-3.5 rounded-full bg-[#e4d0a8] border-2 border-[#b89154] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2ea84e] via-[#58c95e] to-[#ffd95e] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.round((activityPoints / 200) * 100))}%` }}
                    />
                  </div>
                </div>

                {/* 5 Clickable Treasure Chests at 40 · 80 · 120 · 160 · 200 */}
                <div className="grid grid-cols-5 gap-1.5 mt-2.5">
                  {DAILY_ACTIVITY_CHESTS.map((chest) => {
                    const isClaimed = chestsClaimed.includes(chest.points);
                    const isClaimable = !isClaimed && activityPoints >= chest.points;
                    const chestState = isClaimed ? 'claimed' : isClaimable ? 'claimable' : 'locked';

                    return (
                      <button
                        key={chest.points}
                        data-testid={`daily-chest-${chest.points}`}
                        onClick={() => {
                          if (isClaimable) {
                            onClaimDailyActivityChest(chest.points);
                          } else {
                            sound.tap();
                            setInspectedChest(inspectedChest === chest.points ? null : chest.points);
                          }
                        }}
                        className={`relative flex flex-col items-center p-1.5 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                          isClaimable
                            ? 'bg-[#fff3c4] border-[#e6a119] shadow-md'
                            : isClaimed
                            ? 'bg-[#e8f4e2] border-[#78b880]'
                            : 'bg-[#f4e5c3] border-[#cbb07d]'
                        }`}
                      >
                        {isClaimable && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#e53935] border border-white animate-ping" />
                        )}
                        {isClaimable && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#e53935] border border-white" />
                        )}
                        <TreasureChestSvg
                          state={chestState}
                          className={`w-9 h-9 ${isClaimable ? 'animate-bounce' : ''}`}
                        />
                        <span
                          className={`text-[9.5px] font-black mt-0.5 ${
                            isClaimable ? 'text-[#9e4f05]' : isClaimed ? 'text-[#1d6e3a]' : 'text-[#6c4b27]'
                          }`}
                        >
                          {chest.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Chest Preview Strip */}
                {(() => {
                  const previewPt =
                    inspectedChest ??
                    DAILY_ACTIVITY_CHESTS.find((c) => !chestsClaimed.includes(c.points))?.points ??
                    200;
                  const chestDef = DAILY_ACTIVITY_CHESTS.find((c) => c.points === previewPt);
                  if (!chestDef) return null;
                  return (
                    <div className="mt-2 pt-2 border-t border-[#e0c898] flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[9.5px] font-black text-[#6a4116]">
                        {chestDef.points}점 상자 보상:
                      </span>
                      <div className="flex-1">{renderSmallRewards(chestDef.rewards)}</div>
                    </div>
                  );
                })()}
              </div>

              {/* 7 Daily Tasks */}
              <div className="space-y-2">
                {DAILY_TASKS.map((task) => {
                  const isClaimed = dailyClaimed.includes(task.id);
                  const cur = Math.min(task.target, state.dailyProgress?.[task.key] || 0);
                  const isReady = !isClaimed && cur >= task.target;

                  return (
                    <div
                      key={task.id}
                      data-testid={`daily-task-${task.id}`}
                      className={`rounded-xl p-2.5 border-2 shadow-sm ${
                        isClaimed
                          ? 'bg-[#efe4cc] border-[#cab183] opacity-80'
                          : isReady
                          ? 'bg-[#eefae8] border-[#4ca85a]'
                          : 'bg-[#fff9eb] border-[#c8a368]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-[#3b200a]">{task.title}</span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#ffe699] border border-[#d69e2e] text-[9px] font-black text-[#6b3b06]">
                              +{task.points}점
                            </span>
                            <span className="text-[9.5px] font-black text-[#8a5d28]">
                              {cur}/{task.target}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#6e4e2d] mt-0.5">{task.desc}</p>
                          {renderSmallRewards(task.reward)}
                        </div>

                        <div className="shrink-0 pt-1">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#dcead6] border border-[#8cc591] text-[10px] font-black text-[#1d6e3a]">
                              <Check className="w-3 h-3" />
                              완료
                            </span>
                          ) : isReady ? (
                            <button
                              onClick={() => onClaimDailyTask(task.id)}
                              data-testid={`daily-claim-${task.id}`}
                              className="px-3 py-1.5 rounded-xl ks-btn-green text-[11px] font-black cursor-pointer active:scale-95"
                            >
                              수령
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                sound.tap();
                                onNavigate({
                                  focusBuilding: task.focusBuilding,
                                  focusTab: task.focusTab,
                                  openModal: task.openModal,
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer active:scale-95"
                            >
                              <span>바로 이동</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 3: GROWTH QUESTS WITH BULK CLAIM */}
          {tab === 'growth' && (
            <>
              <div className="rounded-xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-[#3b200a]">성주 성장 마일스톤</div>
                  <div className="text-[9.5px] font-bold text-[#7c5933]">
                    완료 {growthClaimed.length}/{GROWTH_QUESTS.length} · 수령 가능 {growthReadyCount}건
                  </div>
                </div>
                <button
                  onClick={onClaimAllGrowthQuests}
                  disabled={growthReadyCount === 0}
                  data-testid="growth-claim-all-btn"
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 shrink-0 ${
                    growthReadyCount > 0
                      ? 'ks-btn-green cursor-pointer active:scale-95'
                      : 'bg-[#d8c4a0] border border-[#b59769] text-[#7c6142] cursor-not-allowed'
                  }`}
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>일괄 수령</span>
                </button>
              </div>

              <div className="space-y-2">
                {GROWTH_QUESTS.map((gq) => {
                  const isClaimed = growthClaimed.includes(gq.id);
                  const isReady = !isClaimed && gq.check(state);
                  const prog = gq.progress(state);
                  const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

                  return (
                    <div
                      key={gq.id}
                      className={`rounded-xl p-2.5 border-2 shadow-sm ${
                        isClaimed
                          ? 'bg-[#efe4cc] border-[#cab183] opacity-80'
                          : isReady
                          ? 'bg-[#eefae8] border-[#4ca85a]'
                          : 'bg-[#fff9eb] border-[#c8a368]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[#3b200a]">{gq.title}</span>
                            <span className="text-[9.5px] font-black text-[#8a5d28]">
                              {prog.current}/{prog.target}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#6e4e2d] mt-0.5">{gq.desc}</p>
                          <div className="mt-1.5 h-2 rounded-full bg-[#e3cfa6] overflow-hidden border border-[#c8a368]">
                            <div
                              className={`h-full rounded-full ${isReady || isClaimed ? 'bg-[#2ea84e]' : 'bg-[#d98a1c]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {renderSmallRewards(gq.reward)}
                        </div>

                        <div className="shrink-0 pt-1">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#dcead6] border border-[#8cc591] text-[10px] font-black text-[#1d6e3a]">
                              <Check className="w-3 h-3" />
                              완료
                            </span>
                          ) : isReady ? (
                            <button
                              onClick={() => onClaimGrowthQuest(gq.id)}
                              className="px-3 py-1.5 rounded-xl ks-btn-green text-[11px] font-black cursor-pointer active:scale-95"
                            >
                              수령
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                sound.tap();
                                onNavigate({ focusBuilding: gq.focusBuilding, focusTab: gq.focusTab });
                              }}
                              className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer active:scale-95"
                            >
                              <span>바로 이동</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
