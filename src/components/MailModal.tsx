import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  ChevronRight,
  Eye,
  Gift,
  Mail,
  MailOpen,
  ShieldCheck,
  Swords,
  Trophy,
  Flag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { HEROES, formatNum } from '../data/gameData';
import type { GameState, MailEntry, MailReward } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

function formatRelativeTime(ts: number): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  return `${Math.floor(diffHr / 24)}일 전`;
}

function getRewardEntries(rw?: MailReward): { key: string; icon: string; label: string; amount: string }[] {
  if (!rw) return [];
  const items: { key: string; icon: string; label: string; amount: string }[] = [];
  if (rw.eunbyeong) items.push({ key: 'eun', icon: 'icon_eunbyeong', label: '은병', amount: formatNum(rw.eunbyeong) });
  if (rw.rice) items.push({ key: 'rice', icon: 'icon_rice', label: '미곡', amount: formatNum(rw.rice) });
  if (rw.wood) items.push({ key: 'wood', icon: 'icon_wood', label: '목재', amount: formatNum(rw.wood) });
  if (rw.stone) items.push({ key: 'stone', icon: 'icon_stone', label: '석재', amount: formatNum(rw.stone) });
  if (rw.iron) items.push({ key: 'iron', icon: 'icon_iron', label: '철광', amount: formatNum(rw.iron) });
  if (rw.speedups) items.push({ key: 'spd', icon: 'ui_builder_hammer', label: '가속령', amount: `x${rw.speedups}` });
  if (rw.xpBooks) items.push({ key: 'xp', icon: 'icon_scroll', label: '병법 서책', amount: `x${rw.xpBooks}` });
  if (rw.recruitTokens) items.push({ key: 'rec', icon: 'icon_chest', label: '모집령', amount: `x${rw.recruitTokens}` });
  if (rw.vipPoints) items.push({ key: 'vip', icon: 'icon_celadon', label: '귀족 점수', amount: `+${rw.vipPoints}` });
  if (rw.alliancePoints) items.push({ key: 'ally', icon: 'ui_nav_alliance', label: '연맹 주화', amount: `+${rw.alliancePoints}` });
  return items;
}

function renderRewardPills(rw?: MailReward) {
  const items = getRewardEntries(rw);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {items.map((it) => (
        <span
          key={it.key}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#ead6ad] border border-[#c8a368] text-[9.5px] font-black text-[#4a290f]"
        >
          <AssetImg assetKey={it.icon} alt={it.label} className="w-3 h-3 object-contain" />
          <span>{it.label} {it.amount}</span>
        </span>
      ))}
    </div>
  );
}

type MailFilterTab = 'all' | 'battle' | 'scout' | 'rally';

function matchesMailFilter(m: MailEntry, f: MailFilterTab): boolean {
  if (f === 'all') return true;
  if (f === 'scout') return Boolean(m.scout) || m.title.includes('정찰');
  if (f === 'rally') {
    return (
      m.category === 'alliance' ||
      m.title.includes('집결') ||
      m.title.includes('연맹') ||
      m.title.includes('대호')
    );
  }
  return Boolean(m.battle) || m.category === 'battle';
}

export const MailModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onMarkRead: (mailId: string) => void;
  onMarkAllRead?: () => void;
  onClaimMail: (mailId: string) => void;
  onClaimAll: () => void;
}> = ({ state, onClose, onMarkRead, onMarkAllRead, onClaimMail, onClaimAll }) => {
  const [tab, setTab] = useState<MailFilterTab>('all');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [claimSparkle, setClaimSparkle] = useState(false);
  const mails: MailEntry[] = state.mails || [];

  const filtered = mails.filter((m) => matchesMailFilter(m, tab));
  const countUnread = (f: MailFilterTab) =>
    mails.filter((m) => matchesMailFilter(m, f) && (!m.read || (!m.claimed && m.rewards))).length;
  const totalClaimable = mails.filter((m) => !m.claimed && m.rewards).length;
  const totalUnread = mails.filter((m) => !m.read).length;

  const handleClaimAllWithFx = () => {
    if (totalClaimable > 0) {
      setClaimSparkle(true);
      window.setTimeout(() => setClaimSparkle(false), 950);
    }
    onClaimAll();
  };

  const selectedReport = selectedReportId
    ? mails.find((m) => m.id === selectedReportId && (m.battle || m.scout)) || null
    : null;

  // Compute detailed metrics for battle report detail card (with safe fallbacks for legacy saves)
  const renderBattleReportDetail = (mail: MailEntry) => {
    const b = mail.battle!;
    const isVictory = b.result === 'victory';
    const allyTotal = b.allyTroops ?? 110;
    const enemyTotal = b.enemyTroops ?? Math.max(40, b.enemiesKilled * 3);
    const allyKills = b.enemiesKilled;
    const allyLight = b.allyLightWounded ?? Math.max(4, Math.round(allyTotal * 0.12));
    const allyHeavy = b.allyHeavyWounded ?? Math.max(1, Math.round(allyTotal * 0.04));
    const enemyKills = Math.max(3, allyLight + allyHeavy);
    const enemyLight = b.enemyLightWounded ?? Math.max(8, Math.round(enemyTotal * 0.22));
    const enemyHeavy = b.enemyHeavyWounded ?? Math.max(10, Math.round(enemyTotal * 0.48));

    const deployedHeroes = (b.heroes || []).slice(0, 3);
    const heroDmgPairs = deployedHeroes.map((hid, idx) => {
      const fallbackDmg = Math.max(1200, Math.round((b.enemiesKilled * 210) * (1 - idx * 0.18)));
      return {
        heroId: hid,
        hero: HEROES[hid],
        dmg: b.heroDamages?.[hid] ?? fallbackDmg,
      };
    });
    const maxDmg = Math.max(1, ...heroDmgPairs.map((h) => h.dmg));
    const lootItems = getRewardEntries(mail.rewards);

    const compareRows = [
      { label: '출전 병력', ally: allyTotal, enemy: enemyTotal },
      { label: '격파 수', ally: allyKills, enemy: enemyKills },
      { label: '경상', ally: allyLight, enemy: enemyLight },
      { label: '중상', ally: allyHeavy, enemy: enemyHeavy },
    ];

    const allyRemaining = Math.max(0, allyTotal - allyLight - allyHeavy);
    const enemyLosses = Math.min(enemyTotal, Math.max(allyKills, enemyLight + enemyHeavy));
    const allySurvivePct = Math.round((allyRemaining / Math.max(1, allyTotal)) * 100);
    const enemyLossPct = Math.round((enemyLosses / Math.max(1, enemyTotal)) * 100);
    const compareBarTotal = Math.max(1, allyRemaining + enemyLosses);
    const allyRemShare = Math.min(84, Math.max(16, Math.round((allyRemaining / compareBarTotal) * 100)));

    return (
      <div className="p-2.5 overflow-y-auto space-y-2.5 flex-1 bg-[#f7ebd2]" data-testid="battle-report-detail">
        {/* v31 Dramatic Golden 대승 / Crimson 패배 Ribbon Header */}
        <div
          data-testid="mail-battle-ribbon"
          className={`rounded-2xl p-3 border-2 shadow-md text-center relative overflow-hidden ${
            isVictory
              ? 'bg-gradient-to-b from-[#6b4112] via-[#4d2c09] to-[#341c05] border-[#ffd95e]'
              : 'bg-gradient-to-b from-[#8f241b] via-[#6e1710] to-[#470d08] border-[#f4a28c]'
          }`}
        >
          {/* Decorative Starburst Halo SVG */}
          <svg
            viewBox="0 0 200 100"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
            aria-hidden="true"
          >
            <g transform="translate(100 50)">
              {[0, 30, 60, 90, 120, 150].map((deg) => (
                <rect
                  key={deg}
                  x="-3"
                  y="-95"
                  width="6"
                  height="190"
                  fill={isVictory ? '#ffe588' : '#ff8e7a'}
                  transform={`rotate(${deg})`}
                />
              ))}
            </g>
          </svg>

          <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/35 border border-[#ffd95e]/55 text-[10px] font-black text-[#fff3c4]">
            <Trophy className="w-3 h-3 text-[#ffd95e]" />
            <span>{b.location}</span>
            {b.waveOrStage && <span>· {b.waveOrStage}</span>}
          </div>

          {/* Sculpted Ribbon Title */}
          <div className="relative z-10 mt-1.5 flex items-center justify-center">
            <div
              className={`relative inline-flex items-center gap-2 px-7 py-1 rounded-xl border-2 shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${
                isVictory
                  ? 'bg-gradient-to-b from-[#ffe26e] via-[#e8a81c] to-[#b56d07] border-[#fff7cf]'
                  : 'bg-gradient-to-b from-[#f05648] via-[#c42a1e] to-[#87170e] border-[#ffd0c4]'
              }`}
            >
              <span
                className={`font-serif-kr text-[22px] font-black tracking-widest leading-none ${
                  isVictory ? 'text-[#331603]' : 'text-[#fff7f0] game-outline-sm'
                }`}
              >
                {isVictory ? '대승' : '패배'}
              </span>
            </div>
          </div>

          {/* 1-Second Outcome Pills */}
          <div className="relative z-10 mt-2 flex items-center justify-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full bg-[#195729]/85 border border-[#7bf296]/70 text-[9.5px] font-black text-[#e6ffec]">
              아군 잔존 {allySurvivePct}%
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#8f1f16]/85 border border-[#ffb0a6]/70 text-[9.5px] font-black text-[#ffece8]">
              적군 손실 {enemyLossPct}%
            </span>
          </div>

          <p className="relative z-10 text-[10.5px] font-bold text-[#f6e8c8] mt-1.5 leading-snug">
            {mail.body}
          </p>
        </div>

        {/* v31 Side-by-Side 아군 잔여 병력 vs 적군 손실 비교 막대 */}
        <div
          data-testid="mail-troop-compare-bar"
          className="rounded-2xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2ea84e] border border-[#145927] shrink-0" />
              <span className="text-[11px] font-black text-[#1d5e31] truncate">아군 잔여 병력</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#ead6ad] border border-[#c8a368] text-[9.5px] font-black text-[#5c320d] shrink-0">
              전과 비교
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-black text-[#9e261c] truncate">적군 손실</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#d63e30] border border-[#731810] shrink-0" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl px-2.5 py-1.5 bg-[#e8f7ec] border border-[#7cc991]">
              <div className="text-[9.5px] font-bold text-[#1f6934]">아군 · {state.lordName}</div>
              <div className="flex items-baseline justify-between mt-0.5">
                <span className="text-[15px] font-black text-[#155928] tabular-nums">{formatNum(allyRemaining)}명</span>
                <span className="text-[9.5px] font-black text-[#267d3d]">{allySurvivePct}% 잔존</span>
              </div>
            </div>
            <div className="rounded-xl px-2.5 py-1.5 bg-[#fcebe8] border border-[#e39188]">
              <div className="text-[9.5px] font-bold text-[#8c231a] text-right">적군 손실 병력</div>
              <div className="flex items-baseline justify-between mt-0.5">
                <span className="text-[9.5px] font-black text-[#b52a1e]">{enemyLossPct}% 타격</span>
                <span className="text-[15px] font-black text-[#8f1c13] tabular-nums">{formatNum(enemyLosses)}명</span>
              </div>
            </div>
          </div>

          <div className="h-3.5 rounded-full bg-[#e4d0a8] border-2 border-[#b88d4c] overflow-hidden flex shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-[#1f8a3c] via-[#34b856] to-[#6be082] transition-all duration-300"
              style={{ width: `${allyRemShare}%` }}
            />
            <div className="w-[2px] h-full bg-[#fff7dc] shrink-0" />
            <div
              className="h-full bg-gradient-to-r from-[#f06456] via-[#d63629] to-[#9c1d13] transition-all duration-300"
              style={{ width: `${100 - allyRemShare}%` }}
            />
          </div>

          <div className="space-y-2">
            {compareRows.map((row) => {
              const total = Math.max(1, row.ally + row.enemy);
              const allyPct = Math.round((row.ally / total) * 100);
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[10px] font-black mb-0.5">
                    <span className="text-[#1d6e3a]">{formatNum(row.ally)}</span>
                    <span className="text-[#6a4826]">{row.label}</span>
                    <span className="text-[#a8291e]">{formatNum(row.enemy)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#e4d0a8] border border-[#c29b5b] overflow-hidden flex">
                    <div
                      className="h-full bg-gradient-to-r from-[#2ea84e] to-[#56c96a]"
                      style={{ width: `${allyPct}%` }}
                    />
                    <div
                      className="h-full bg-gradient-to-r from-[#e05245] to-[#b52b20]"
                      style={{ width: `${100 - allyPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Deployed Heroes & Damage Bars */}
        <div className="rounded-2xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black text-[#3b200a]">출전 영웅 3인 · 피해량 보고</span>
            <span className="text-[9.5px] font-bold text-[#876442]">총 격파 {b.enemiesKilled}명</span>
          </div>
          <div className="space-y-2">
            {heroDmgPairs.map(({ heroId, hero, dmg }) => {
              const pct = Math.max(18, Math.round((dmg / maxDmg) * 100));
              const rarityStyle =
                hero?.rarity === 'SSR'
                  ? 'border-[#e69f17] bg-[#fff1c2]'
                  : hero?.rarity === 'SR'
                  ? 'border-[#8e54c7] bg-[#f3e8ff]'
                  : 'border-[#4a89c7] bg-[#e6f2ff]';
              return (
                <div key={heroId} className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-xl border-2 overflow-hidden shrink-0 shadow-sm ${rarityStyle}`}>
                    {hero && (
                      <AssetImg
                        assetKey={hero.assetKey}
                        alt={hero.name}
                        className="w-full h-full object-cover object-top"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 text-[10.5px] font-black">
                      <span className="text-[#3b200a] truncate">{hero?.name || heroId}</span>
                      <span className="text-[#a3570a] shrink-0">피해 {formatNum(dmg)}</span>
                    </div>
                    <div className="mt-1 h-2.5 rounded-full bg-[#e8d5ae] border border-[#c8a368] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#e89c1e] to-[#ffd452]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* v21: Kingshot Expedition Formula & Round Analysis */}
        {b.formulaAnalysis && (
          <div
            data-testid="battle-report-formula-analysis"
            className="rounded-2xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[#3b200a]">전투 공식 · 라운드 분석</span>
              <span className="px-2 py-0.5 rounded-full bg-[#3b200a] text-[#ffd966] text-[9.5px] font-black">
                {b.formulaAnalysis.totalRounds}라운드 종료
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-xl p-1.5 bg-[#f5e7c8] border border-[#cfa868] text-center">
                <div className="text-[9px] font-bold text-[#7c5c39]">적용 스킬 계수</div>
                <div className="text-[12px] font-black text-[#8f4c06] mt-0.5">×{b.formulaAnalysis.skillMod.toFixed(2)}</div>
              </div>
              <div className="rounded-xl p-1.5 bg-[#e6f5ea] border border-[#8ac48f] text-center">
                <div className="text-[9px] font-bold text-[#27663b]">상성 추가 피해</div>
                <div className="text-[11px] font-black text-[#1d6e3a] mt-0.5">+10% · {b.formulaAnalysis.counterTriggers}회</div>
              </div>
              <div className="rounded-xl p-1.5 bg-[#fff0d4] border border-[#e09d36] text-center">
                <div className="text-[9px] font-bold text-[#8a4f0a]">기병 후열 돌파</div>
                <div className="text-[11px] font-black text-[#b54708] mt-0.5">발동 {b.formulaAnalysis.cavalryFlanks}회</div>
              </div>
            </div>

            {b.formulaAnalysis.troopStatSummary && (
              <div className="grid grid-cols-4 gap-1 text-center rounded-xl bg-[#f7ebd1] border border-[#d6b67c] p-1.5">
                <div>
                  <div className="text-[8.5px] font-bold text-[#7c5c39]">공격력</div>
                  <div className="text-[10px] font-black text-[#3b200a]">{b.formulaAnalysis.troopStatSummary.atkPct}%</div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-[#7c5c39]">살상력</div>
                  <div className="text-[10px] font-black text-[#a8291e]">{b.formulaAnalysis.troopStatSummary.lethalityPct}%</div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-[#7c5c39]">방어력</div>
                  <div className="text-[10px] font-black text-[#1d6e3a]">{b.formulaAnalysis.troopStatSummary.defPct}%</div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-[#7c5c39]">체력</div>
                  <div className="text-[10px] font-black text-[#26588c]">{b.formulaAnalysis.troopStatSummary.hpPct}%</div>
                </div>
              </div>
            )}

            {b.formulaAnalysis.joinerSkillsApplied && b.formulaAnalysis.joinerSkillsApplied.length > 0 && (
              <div className="rounded-xl px-2 py-1.5 bg-[#f2e2be] border border-[#cfa868] text-[9.5px] font-bold text-[#5c3614]">
                <span className="font-black text-[#8f4c06]">합류자 1스킬 적용: </span>
                {b.formulaAnalysis.joinerSkillsApplied.join(', ')}
              </div>
            )}

            {b.formulaAnalysis.roundLogs.length > 0 && (
              <div className="space-y-1 pt-0.5">
                <div className="text-[9.5px] font-black text-[#6a4826]">라운드별 교전 기록</div>
                <div className="space-y-1">
                  {b.formulaAnalysis.roundLogs.map((log, i) => (
                    <div
                      key={i}
                      className="text-[9.5px] font-bold text-[#4a2b0f] bg-[#f7ebd1] border border-[#dcc089] rounded-lg px-2 py-1 leading-snug"
                    >
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Loot Icon Grid + Claim Button */}
        <div className="rounded-2xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black text-[#3b200a]">획득 전리품</span>
            <span className="text-[9.5px] font-bold text-[#876442]">
              {mail.claimed ? '수령 완료' : '미수령 보상'}
            </span>
          </div>

          {lootItems.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {lootItems.map((it) => (
                <div
                  key={it.key}
                  className="rounded-xl p-2 bg-[#f5e7c8] border border-[#cfa868] flex flex-col items-center text-center"
                >
                  <AssetImg assetKey={it.icon} alt={it.label} className="w-7 h-7 object-contain drop-shadow" />
                  <span className="text-[9.5px] font-black text-[#5c3614] mt-1 leading-tight">{it.label}</span>
                  <span className="text-[10.5px] font-black text-[#2a1506]">{it.amount}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[10.5px] font-bold text-[#7c5c39] text-center py-2">
              첨부된 전리품이 없습니다.
            </div>
          )}

          <div className="mt-2.5">
            {mail.rewards && !mail.claimed ? (
              <button
                onClick={() => onClaimMail(mail.id)}
                data-testid="battle-report-claim-btn"
                className="w-full py-2 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Gift className="w-4 h-4" />
                <span>보상 수령</span>
              </button>
            ) : (
              <div className="w-full py-1.5 rounded-xl bg-[#e3f2de] border border-[#8ac48f] text-[11px] font-black text-[#1d6e3a] text-center">
                보상 수령 완료
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };


  const renderScoutReportDetail = (mail: MailEntry) => {
    const sc = mail.scout!;
    const total = Math.max(1, sc.infantry + sc.cavalry + sc.archer);
    const infPct = Math.round((sc.infantry / total) * 100);
    const cavPct = Math.round((sc.cavalry / total) * 100);
    const arcPct = Math.max(0, 100 - infPct - cavPct);
    return (
      <div className="p-3 overflow-y-auto space-y-2.5 flex-1 bg-[#f7ebd2]" data-testid="scout-report-detail">
        <div className="rounded-2xl p-3 border-2 border-[#7af7e6] shadow-md text-center bg-gradient-to-b from-[#1a7a78] via-[#135f5e] to-[#0d4545]">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/25 border border-[#8cfaf0]/50 text-[10px] font-black text-[#d6fffb]">
            <Eye className="w-3.5 h-3.5 text-[#7af7e6]" />
            <span>개경 척후대 정찰 보고 · {sc.location}</span>
          </div>
          <div className="font-serif-kr text-xl font-black text-[#fff9e8] game-outline mt-1">
            {sc.tileName}
          </div>
          <div className="text-[11px] font-black text-[#b8fff5] mt-0.5">
            적 추정 전투력 {formatNum(sc.enemyPower)} · 총 병력 {formatNum(total)}명
          </div>
        </div>

        <div className="rounded-2xl p-2.5 bg-[#fff9eb] border-2 border-[#c8a368] shadow-sm space-y-2">
          <div className="text-[11px] font-black text-[#3b200a]">적 병종 구성 파악</div>
          {[
            { label: '신보군 (보병)', count: sc.infantry, pct: infPct, color: 'from-[#3688d6] to-[#1e5999]' },
            { label: '신기군 (기병)', count: sc.cavalry, pct: cavPct, color: 'from-[#d64536] to-[#992218]' },
            { label: '궁병대 (궁병)', count: sc.archer, pct: arcPct, color: 'from-[#32a852] to-[#1c6e32]' },
          ].map((row) => (
            <div key={row.label} className="space-y-0.5">
              <div className="flex items-center justify-between text-[10.5px] font-black text-[#4a2b0f]">
                <span>{row.label}</span>
                <span className="tabular-nums">{formatNum(row.count)}명 ({row.pct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e8d5ae] border border-[#c8a368] overflow-hidden">
                <div className={'h-full bg-gradient-to-r ' + row.color} style={{ width: Math.max(8, row.pct) + '%' }} />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl p-2.5 bg-[#e6f7f4] border-2 border-[#4bb5a8] shadow-sm space-y-1.5">
          <div className="text-[11px] font-black text-[#0f524a]">추천 상성 편성 비율</div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#13695f] text-[11px] font-black text-[#fff8dc] text-center shadow-sm">
            {sc.recommendedRatio}
          </div>
          <p className="text-[10.5px] font-bold text-[#1a5951] leading-snug">{sc.counterTip}</p>
          <div className="text-[10px] font-black text-[#5c3614] pt-1 border-t border-[#9adbd3]">
            예상 약탈 전리품: {sc.estimatedLoot}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2"
      data-testid="mail-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.tap();
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-[384px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh] border-2 border-[#a87539] animate-ks-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {claimSparkle && (
          <div
            data-testid="mail-claim-sparkle"
            className="pointer-events-none absolute inset-x-4 top-14 z-30 flex items-center justify-center"
          >
            <div className="px-4 py-1.5 rounded-full bg-gradient-to-b from-[#2fa842] to-[#1a6e2a] border-2 border-[#ffe26a] text-[11.5px] font-black text-[#fff8dc] shadow-[0_6px_18px_rgba(255,217,94,0.65)] animate-fade-up inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#ffe478]" />
              <span>전리품 일괄 수령 완료!</span>
            </div>
          </div>
        )}
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {selectedReport ? (
              <button
                onClick={() => {
                  sound.tap();
                  setSelectedReportId(null);
                }}
                data-testid="battle-report-back-btn"
                className="px-2 py-1 rounded-lg ks-btn-wood text-[10.5px] font-black text-[#fff3d1] inline-flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>목록</span>
              </button>
            ) : (
              <div className="w-7 h-7 rounded-lg bg-[#6b3c14] border border-[#ffd95e] flex items-center justify-center shadow shrink-0">
                <Mail className="w-4 h-4 text-[#ffd95e]" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm leading-tight truncate">
                {selectedReport ? '전투 상세 보고서' : '서신함 · 전투 보고서'}
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5 truncate">
                {selectedReport ? selectedReport.title : '고려 조정 공지 · 전장 기록 · 맹약 서신'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="mail-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Detail View vs List View */}
        {selectedReport ? (
          selectedReport.scout ? renderScoutReportDetail(selectedReport) : renderBattleReportDetail(selectedReport)
        ) : (
          <>
            {/* v29 44px+ Category Filter Pills: 전체 · 전투 · 정찰 · 집결 */}
            <div className="grid grid-cols-4 gap-1.5 p-2 bg-[#ebd6ad] border-b-2 border-[#c8a368]" data-testid="mail-filter-pills">
              {[
                { id: 'all' as const, label: '전체', icon: Mail },
                { id: 'battle' as const, label: '전투', icon: Swords },
                { id: 'scout' as const, label: '정찰', icon: Eye },
                { id: 'rally' as const, label: '집결', icon: Flag },
              ].map((t) => {
                const active = tab === t.id;
                const badge = countUnread(t.id);
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sound.tap();
                      setTab(t.id);
                    }}
                    data-testid={`mail-tab-${t.id}`}
                    className={`relative min-h-[44px] px-1.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                      active
                        ? 'ks-btn-gold shadow-md text-[#3b1c03]'
                        : 'bg-[#f6ead0] border-2 border-[#c8a368] text-[#5c3a1e]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11.5px] font-black">{t.label}</span>
                    {badge > 0 && (
                      <span className="absolute -top-1.5 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e53935] border border-white text-[9px] font-black text-white flex items-center justify-center shadow">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Mail List */}
            <div className="p-2.5 overflow-y-auto space-y-2 flex-1 bg-[#f7ebd2]">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs font-bold text-[#8c6b43]">
                  도착한 서신이 없습니다.
                </div>
              ) : (
                filtered.map((mail) => {
                  const hasUnclaimed = Boolean(mail.rewards && !mail.claimed);
                  const isBattle = Boolean(mail.battle);
                  const isScout = Boolean(mail.scout);
                  return (
                    <div
                      key={mail.id}
                      data-testid={`mail-item-${mail.id}`}
                      onClick={() => {
                        sound.tap();
                        if (!mail.read) onMarkRead(mail.id);
                        if (isBattle || isScout) setSelectedReportId(mail.id);
                      }}
                      className={`rounded-xl p-2.5 border-2 transition-all cursor-pointer active:scale-[0.99] ${
                        hasUnclaimed
                          ? 'bg-[#fff9eb] border-[#d99b38] shadow-sm'
                          : 'bg-[#f3e5c7] border-[#cbb082]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                              mail.battle
                                ? mail.battle.result === 'victory'
                                  ? 'bg-[#e3f5e6] border-[#4ca85a] text-[#1d6e3a]'
                                  : 'bg-[#fde8e6] border-[#d9534f] text-[#9e261c]'
                                : hasUnclaimed
                                ? 'bg-[#fff0c4] border-[#d99b38] text-[#945308]'
                                : 'bg-[#ead9b7] border-[#c4a472] text-[#7c5c36]'
                            }`}
                          >
                            {mail.scout ? (
                              <Eye className="w-4 h-4 text-[#146e66]" />
                            ) : mail.battle ? (
                              <Swords className="w-4 h-4" />
                            ) : mail.read ? (
                              <MailOpen className="w-4 h-4" />
                            ) : (
                              <Mail className="w-4 h-4" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {!mail.read && (
                                <span className="px-1.5 py-0.5 rounded bg-[#e53935] text-[8.5px] font-black text-white">
                                  신규
                                </span>
                              )}
                              {mail.scout && (
                                <span className="px-1.5 py-0.5 rounded bg-[#147a70] text-[8.5px] font-black text-[#e8fffc]">
                                  정찰 보고
                                </span>
                              )}
                              {mail.battle && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[8.5px] font-black text-white ${
                                    mail.battle.result === 'victory' ? 'bg-[#2ea84e]' : 'bg-[#c93a2b]'
                                  }`}
                                >
                                  {mail.battle.result === 'victory' ? '대승' : '패배'}
                                </span>
                              )}
                              <h3 className="text-xs font-black text-[#3b200a] leading-tight truncate">
                                {mail.title}
                              </h3>
                            </div>
                            <div className="text-[9.5px] font-bold text-[#8c6b43] mt-0.5">
                              {mail.sender} · {formatRelativeTime(mail.createdAt)}
                            </div>
                          </div>
                        </div>

                        {(isBattle || isScout) && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-[#ead6ad] border border-[#c8a368] text-[9.5px] font-black text-[#5c320d] shrink-0">
                            <span>상세</span>
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <p className="text-[10.5px] font-bold text-[#5e3d1d] leading-snug mt-1.5">
                        {mail.body}
                      </p>

                      {/* Compact Battle Preview */}
                      {mail.battle && (
                        <div className="mt-2 p-2 rounded-lg bg-[#efe0be] border border-[#d2b076] flex items-center justify-between gap-2">
                          <div className="flex items-center -space-x-1.5">
                            {mail.battle.heroes.slice(0, 3).map((hid) => {
                              const h = HEROES[hid];
                              if (!h) return null;
                              return (
                                <div
                                  key={hid}
                                  className="w-7 h-7 rounded-full border-2 border-[#fff7e2] overflow-hidden bg-[#d8be90] shadow"
                                >
                                  <AssetImg
                                    assetKey={h.assetKey}
                                    alt={h.name}
                                    className="w-full h-full object-cover object-top"
                                  />
                                </div>
                              );
                            })}
                          </div>
                          <div className="text-[10px] font-black text-[#4d2c10] text-right">
                            <div>{mail.battle.location}</div>
                            <div className="text-[9px] text-[#7c562c]">
                              적군 {mail.battle.enemiesKilled}명 격파 · 눌러서 상세 보고서 보기
                            </div>
                          </div>
                        </div>
                      )}

                      {renderRewardPills(mail.rewards)}

                      {/* Claim Button */}
                      {mail.rewards && (
                        <div className="mt-2 flex justify-end">
                          {mail.claimed ? (
                            <span className="px-2.5 py-1 rounded-lg bg-[#e2d1ae] text-[10px] font-black text-[#7d5e37]">
                              보상 수령 완료
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onClaimMail(mail.id);
                              }}
                              data-testid={`mail-claim-${mail.id}`}
                              className="px-3 py-1 rounded-xl ks-btn-green text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer active:scale-95"
                            >
                              <Gift className="w-3 h-3" />
                              <span>보상 수령</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* v29 Footer 44px+ 1-Tap War Report QoL Actions */}
            <div className="p-2.5 bg-[#ebd6ad] border-t-2 border-[#c8a368] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  if (onMarkAllRead) {
                    onMarkAllRead();
                  } else {
                    mails.forEach((m) => {
                      if (!m.read) onMarkRead(m.id);
                    });
                  }
                }}
                data-testid="mail-mark-all-read-btn"
                className="min-h-[44px] px-3 rounded-xl ks-btn-wood text-[11.5px] font-black text-[#fff3d1] inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <CheckCheck className="w-4 h-4 text-[#ffd95e] shrink-0" />
                <span>모두 읽음{totalUnread > 0 ? ` (${totalUnread})` : ''}</span>
              </button>
              <button
                type="button"
                onClick={handleClaimAllWithFx}
                data-testid="mail-claim-all-btn"
                className="min-h-[44px] px-3 rounded-xl ks-btn-green text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>전리품 일괄 수령{totalClaimable > 0 ? ` (${totalClaimable})` : ''}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
