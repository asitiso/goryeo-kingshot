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
  Clock,
  Compass,
  Hammer,
  HeartPulse,
  Landmark,
  Star,
  Users,
  Wheat,
  Wind,
  Zap,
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
import type { AllianceTechBranch, GameState } from '../types';
import type { AllianceTechDef } from '../data/gameData';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type AllianceSubTab = 'main' | 'territory' | 'tech' | 'members';

const ALLIANCE_CHEST_ITEMS = [
  { id: 'c1', title: '거란 요새 토벌 보물함', from: '강감찬 장군', reward: '은병 ×45 · 가속령 ×1 · 미곡 650' },
  { id: 'c2', title: '개경 의병 보급 상자', from: '윤관 장군', reward: '은병 ×45 · 가속령 ×1 · 목재 650' },
  { id: 'c3', title: '연맹원 황금 패키지 선물', from: '서희 공신', reward: '은병 ×45 · 가속령 ×1 · 자원 보급' },
];

export interface DonateTechOutcome {
  multiplier: 1 | 2 | 5;
  progressGain: number;
  coinGain: number;
  leveledUp: boolean;
  newLevel: number;
  donatedCount?: number;
}

function formatTechNextBuff(effectPerLv: string, curLv: number, maxLv: number): { curText: string; nextText: string } {
  const clean = effectPerLv.replace('/레벨', '').trim();
  const scale = (lv: number) =>
    clean.replace(/\+(\d+)/g, (_, numStr) => '+' + String(Number(numStr) * lv));
  if (curLv >= maxLv) {
    return { curText: scale(curLv), nextText: '최고 레벨 달성' };
  }
  return {
    curText: curLv === 0 ? '미적용 (0)' : scale(curLv),
    nextText: scale(curLv + 1),
  };
}

const renderTechIcon = (iconType: AllianceTechDef['iconType'], cls = 'w-4 h-4') => {
  switch (iconType) {
    case 'users': return <Users className={cls} />;
    case 'handshake': return <HandHelping className={cls} />;
    case 'hammer': return <Hammer className={cls} />;
    case 'heart': return <HeartPulse className={cls} />;
    case 'flag': return <Flag className={cls} />;
    case 'wheat': return <Wheat className={cls} />;
    case 'compass': return <Compass className={cls} />;
    case 'wind': return <Wind className={cls} />;
    case 'crown': return <Crown className={cls} />;
    case 'shield': return <Shield className={cls} />;
    case 'zap': return <Zap className={cls} />;
    case 'swords':
    default:
      return <Swords className={cls} />;
  }
};

export const AllianceView: React.FC<{
  state: GameState;
  onAction: (action: 'help' | 'help_all' | 'gift' | 'gift_all' | 'rally', rallyId?: string) => void;
  onDonateTech: (techId: string, mode: 'resource' | 'eunbyeong', count?: number) => DonateTechOutcome | null;
  onSupportBanner: () => void;
  onSetAutoJoin: (enabled: boolean, heroId?: string) => void;
  onOpenRankings: () => void;
  onOpenEmbassy: () => void;
}> = ({ state, onAction, onDonateTech, onSupportBanner, onSetAutoJoin, onOpenRankings, onOpenEmbassy }) => {
  const al = state.alliance;
  const [subTab, setSubTab] = useState<AllianceSubTab>('main');
  const [techBranch, setTechBranch] = useState<AllianceTechBranch>('growth');
  const [selectedTechId, setSelectedTechId] = useState<string>(al.recommendedTechId || 'al_coop');
  const [critPopup, setCritPopup] = useState<{ id: number; multiplier: 1 | 2 | 5; progressGain: number; coinGain: number; donatedCount: number } | null>(null);
  const [techFlashKey, setTechFlashKey] = useState<number>(0);
  const [tickSec, setTickSec] = useState(0);
  const [helpFlash, setHelpFlash] = useState<{ count: number; coins: number } | null>(null);

  const handleHelpAll = () => {
    const cnt = al.helpsAvailable;
    if (cnt <= 0) {
      onAction('help_all');
      return;
    }
    onAction('help_all');
    setHelpFlash({ count: cnt, coins: cnt * 200 });
    window.setTimeout(() => setHelpFlash(null), 1800);
  };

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
              { id: 'members' as const, label: '연맹원', icon: Users },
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
            {/* v36 44px+ 1-Tap 모두 지원 (+연맹 주화) Hero Action Card */}
            <div
              className={[
                'ks-panel rounded-2xl p-2.5 border-2 transition-all space-y-2',
                helpFlash
                  ? 'border-[#f5b427] animate-ks-forge-flash bg-gradient-to-b from-[#fff8dc] to-[#f7e5b2]'
                  : 'border-[#c89b52]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#2f8f46] to-[#1d5e2d] border-2 border-[#a7f3b8] flex items-center justify-center shrink-0 shadow">
                    <HandHelping className="w-5 h-5 text-[#fff6cf]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-black text-[#2d1b0e] truncate">
                      연맹원 원탭 지원 · 주화 획득
                    </div>
                    <div className="text-[9.5px] font-bold text-[#63452a] truncate">
                      {al.helpsAvailable > 0
                        ? `대기 요청 ${al.helpsAvailable}건 · 모두 지원 시 연맹 주화 +${formatNum(al.helpsAvailable * 200)}`
                        : '모든 연맹원 지원 완료 · 새 요청을 기다리는 중'}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#4a2b13] border border-[#ffd95e] text-[9.5px] font-black text-[#ffe478] shrink-0 tabular-nums">
                  보유 {formatNum(al.points)}
                </span>
              </div>

              {helpFlash && (
                <div
                  data-testid="alliance-help-feedback"
                  className="px-2.5 py-1.5 rounded-xl bg-[#ddf7e2] border border-[#4ca85a] text-[10.5px] font-black text-[#175e2b] flex items-center justify-between"
                >
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#1f8a3e]" />
                    연맹원 {helpFlash.count}명 지원 완료!
                  </span>
                  <span className="text-[#8a4706]">연맹 주화 +{formatNum(helpFlash.coins)}</span>
                </div>
              )}

              <button
                type="button"
                data-testid="alliance-help-all-btn"
                disabled={al.helpsAvailable <= 0}
                onClick={handleHelpAll}
                className={[
                  'w-full min-h-[48px] px-3 py-2 rounded-xl text-[12.5px] font-black flex items-center justify-center gap-1.5 transition-all',
                  al.helpsAvailable > 0
                    ? 'ks-btn-green cursor-pointer active:scale-[0.98]'
                    : 'ks-card-inset text-[#8a6a45] cursor-not-allowed',
                ].join(' ')}
              >
                <HandHelping className="w-4 h-4 shrink-0" />
                <span>
                  {al.helpsAvailable > 0
                    ? `모두 지원 (+연맹 주화 ${formatNum(al.helpsAvailable * 200)})`
                    : '모두 지원 완료'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="alliance-open-embassy-btn"
                  onClick={() => {
                    sound.tap();
                    onOpenEmbassy();
                  }}
                  className="min-h-[44px] py-2 px-2 rounded-xl ks-btn-wood text-[11px] font-black text-[#ffe8a3] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                >
                  <Landmark className="w-4 h-4 shrink-0" />
                  <span>사신관 ({al.helpsAvailable})</span>
                </button>
                <button
                  type="button"
                  disabled={al.giftsAvailable <= 0}
                  onClick={() => onAction('gift_all')}
                  className={[
                    'min-h-[44px] py-2 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all',
                    al.giftsAvailable > 0
                      ? 'ks-btn-gold cursor-pointer active:scale-[0.98]'
                      : 'ks-card-inset text-[#8a6a45] cursor-not-allowed',
                  ].join(' ')}
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>보물 일괄 수령 ({al.giftsAvailable})</span>
                </button>
              </div>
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
                  type="button"
                  data-testid="alliance-autojoin-toggle"
                  onClick={() => onSetAutoJoin(!autoJoinOn, autoHeroDef.id)}
                  className={[
                    'min-h-[38px] px-3 py-1.5 rounded-xl text-[10.5px] font-black shrink-0 cursor-pointer',
                    autoJoinOn ? 'ks-btn-green' : 'ks-btn-wood text-[#f3dfb8]',
                  ].join(' ')}
                >
                  {autoJoinOn ? '자동 참여 중' : '꺼짐'}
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
                        type="button"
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

            {/* v36 Polished Alliance War & Active Rallies Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <div className="text-[11.5px] font-black text-[#4a290f] flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5 text-[#b52a20]" />
                  <span>연맹 전쟁 · 진행 중인 집결</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#5c1a12] border border-[#e05b4d] text-[9.5px] font-black text-[#ffe68a] tabular-nums">
                  집결 {al.rallies.length}건
                </span>
              </div>
              {al.rallies.map((r) => {
                const remain = Math.max(15, r.endsInSec - tickSec);
                const pct = r.joined ? 82 : 62;
                return (
                  <div
                    key={r.id}
                    className="ks-panel rounded-2xl p-3 border-2 border-[#b98542] bg-gradient-to-b from-[#fffaf0] to-[#f4e3c0] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#c73428] to-[#871b13] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow">
                          <Swords className="w-5 h-5 text-[#ffe478]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-black text-[#2d1b0e] truncate">{r.target}</div>
                          <div className="text-[10px] font-bold text-[#63452a] mt-0.5">
                            집결장 <strong className="text-[#4a2608]">{r.leader}</strong> · 전투력{' '}
                            <strong className="text-[#9e2a1c] tabular-nums">{formatNum(r.power)}</strong>
                          </div>
                        </div>
                      </div>
                      <div className="px-2 py-1 rounded-lg bg-[#59120c] border border-[#e04a3d] text-[10px] font-black text-[#ffe68a] tabular-nums shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#ffb4a2]" />
                        <span>{formatSec(remain)}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[9.5px] font-black text-[#5c3a1e]">
                        <span>집결 병력 현황</span>
                        <span className="tabular-nums">
                          {r.joined ? '4/5 부대 합류 (82%)' : '3/5 부대 대기 (62%)'}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#dcc69c] border border-[#b48a4f] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f5b427] via-[#e87a24] to-[#d9382b] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={r.joined}
                      onClick={() => onAction('rally', r.id)}
                      className={[
                        'w-full min-h-[44px] px-3.5 py-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1.5 transition-all',
                        r.joined
                          ? 'ks-card-inset text-[#248732] cursor-default'
                          : 'ks-btn-green cursor-pointer active:scale-[0.98]',
                      ].join(' ')}
                    >
                      <Swords className="w-4 h-4 shrink-0" />
                      <span>{r.joined ? '집결 합류 완료' : '즉시 집결 참여'}</span>
                    </button>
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
                    <div className="text-[11.5px] font-black text-[#2d1b0e] truncate flex items-center gap-1"><Gift className="w-3.5 h-3.5 text-[#b56a08] shrink-0" /><span>{c.title}</span></div>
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
                  <AssetImg assetKey="building_town_center" alt="연맹 본부" className="w-full h-full object-contain" />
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
                    : '깃발 건설 지원 (목재 250 · 석재 150 → 연맹 주화 +180)'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: 연맹 과학 (3-Tree Interactive SVG Donation Screen)
           ============================================================ */}
        {subTab === 'tech' && (() => {
          const branchNodes = ALLIANCE_TECH_DEFS.filter((n) => n.branch === techBranch);
          const recommendedId = al.recommendedTechId || 'al_coop';
          const activeNode =
            ALLIANCE_TECH_DEFS.find((n) => n.id === selectedTechId) || branchNodes[0];
          const activeSt = techs[activeNode.id] || { level: 0, progress: 0 };

          // Compute donation chances (20/20 + 20-min regen countdown)
          const nowMs = Date.now() + tickSec * 0;
          const prevChances = al.donationChances ?? 20;
          const lastAt = al.donationUpdatedAt ?? nowMs;
          const regen = prevChances < 20 ? Math.floor((nowMs - lastAt) / (20 * 60 * 1000)) : 0;
          const chances = Math.min(20, prevChances + regen);
          const nextRegenSec =
            chances < 20
              ? Math.max(1, Math.ceil((20 * 60 * 1000 - ((nowMs - lastAt) % (20 * 60 * 1000))) / 1000))
              : 0;

          const handleDonate = (mode: 'resource' | 'eunbyeong', count = 1) => {
            const res = onDonateTech(activeNode.id, mode, count);
            if (res) {
              const popId = Date.now();
              setTechFlashKey(popId);
              setCritPopup({
                id: popId,
                multiplier: res.multiplier,
                progressGain: res.progressGain,
                coinGain: res.coinGain,
                donatedCount: res.donatedCount ?? 1,
              });
              window.setTimeout(() => {
                setCritPopup((cur) => (cur && cur.id === popId ? null : cur));
              }, 1800);
            }
          };
          const nextBuff = formatTechNextBuff(activeNode.effectPerLv, activeSt.level, activeNode.maxLevel);
          const isActiveRecommended = activeNode.id === recommendedId;
          const recNodeDef = ALLIANCE_TECH_DEFS.find((n) => n.id === recommendedId);

          const nodeCenter = (row: number, col: number) => ({
            x: col === 0 ? 72 : col === 1 ? 170 : 268,
            y: row === 0 ? 34 : row === 1 ? 106 : 178,
          });

          const donationLeaderboard = [
            { name: '강감찬 장군', rank: '맹주', donations: 38, coins: 4820, isSelf: false },
            { name: '윤관 별무반장', rank: '부맹주', donations: 31, coins: 3960, isSelf: false },
            { name: '서희 공신', rank: '부맹주', donations: 24, coins: 2890, isSelf: false },
            {
              name: `${state.lordName} (나)`,
              rank: '간부',
              donations: al.myDonations ?? 14,
              coins: al.myDonationCoins ?? al.points,
              isSelf: true,
            },
          ].sort((a, b) => b.coins - a.coins);

          return (
            <div className="space-y-2.5" data-testid="alliance-tech-screen">
              {/* 3 Tech Tree Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'growth' as const, label: '성장', sub: '건설·협력' },
                    { id: 'territory' as const, label: '영토', sub: '깃발·성역' },
                    { id: 'battle' as const, label: '전투', sub: '집결·병종' },
                  ] as const
                ).map((b) => {
                  const active = techBranch === b.id;
                  const hasRec = ALLIANCE_TECH_DEFS.some((n) => n.branch === b.id && n.id === recommendedId);
                  return (
                    <button
                      key={b.id}
                      data-testid={`alliance-tech-branch-${b.id}`}
                      onClick={() => {
                        sound.tap();
                        setTechBranch(b.id);
                        const firstInBranch = ALLIANCE_TECH_DEFS.find((n) => n.branch === b.id);
                        if (firstInBranch) setSelectedTechId(firstInBranch.id);
                      }}
                      className={[
                        'relative py-1.5 px-2 rounded-xl text-center cursor-pointer transition-all',
                        active
                          ? 'ks-btn-gold text-[#2e1603]'
                          : 'ks-card border border-[#c8a873] text-[#5c3a1e]',
                      ].join(' ')}
                    >
                      {hasRec && (
                        <span className="absolute -top-1.5 -right-1 px-1 py-0.2 rounded bg-[#b52a20] border border-[#ffd95e] text-[7.5px] font-black text-[#ffe68a] flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-[#ffd95e] text-[#ffd95e]" />
                          추천
                        </span>
                      )}
                      <div className="text-[11.5px] font-black leading-tight">{b.label}</div>
                      <div className="text-[8.5px] font-bold opacity-80">{b.sub}</div>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Connected SVG Node Tree */}
              <div className="ks-panel rounded-2xl p-2.5 relative overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-black text-[#5c3a1e] mb-1.5 px-0.5">
                  <span>연맹 과학 연구 계통도</span>
                  <span className="flex items-center gap-1 text-[#9a5c18]">
                    <Star className="w-3 h-3 fill-[#f5b427] text-[#b56a08]" />
                    간부 추천 연구
                  </span>
                </div>

                <div className="relative h-[214px] w-full">
                  {/* SVG Connector Lines */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 340 214"
                    preserveAspectRatio="none"
                  >
                    {branchNodes.map((node) => {
                      if (!node.prereqId) return null;
                      const parent = branchNodes.find((p) => p.id === node.prereqId);
                      if (!parent) return null;
                      const p1 = nodeCenter(parent.row, parent.col);
                      const p2 = nodeCenter(node.row, node.col);
                      const unlocked = (techs[parent.id]?.level || 0) >= 1;
                      return (
                        <line
                          key={`${parent.id}-${node.id}`}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke={unlocked ? '#d4890d' : '#a9916d'}
                          strokeWidth="3.5"
                          strokeDasharray={unlocked ? '0' : '5 4'}
                        />
                      );
                    })}
                  </svg>

                  {/* Node Cards Positioned Over SVG */}
                  {branchNodes.map((node) => {
                    const st = techs[node.id] || { level: 0, progress: 0 };
                    const isRec = node.id === recommendedId;
                    const isSelected = node.id === activeNode.id;
                    const c = nodeCenter(node.row, node.col);
                    return (
                      <button
                        key={node.id}
                        data-testid={`alliance-tech-node-${node.id}`}
                        onClick={() => {
                          sound.tap();
                          setSelectedTechId(node.id);
                        }}
                        style={{
                          left: `${(c.x / 340) * 100}%`,
                          top: `${(c.y / 214) * 100}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className={[
                          'absolute w-[112px] rounded-xl p-1.5 text-left transition-all cursor-pointer border-2 shadow-md',
                          isSelected
                            ? 'bg-[#fff7df] border-[#d4890d] ring-2 ring-[#ffd95e] shadow-[0_0_16px_rgba(255,217,94,0.75)] z-20 scale-[1.04]'
                            : isRec
                              ? 'bg-[#fff6dc] border-[#e09d2c] ring-2 ring-[#ffd95e]/80 shadow-[0_0_12px_rgba(255,217,94,0.55)] z-15'
                              : 'bg-[#f6ead0] border-[#9a7446] z-10',
                        ].join(' ')}
                      >
                        {isRec && (
                          <span className="absolute -top-2 -right-1.5 px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[7.5px] font-black text-[#2e1603] flex items-center gap-0.5 shadow">
                            <Star className="w-2.5 h-2.5 fill-[#2e1603]" />
                            추천 연구
                          </span>
                        )}
                        <div className="flex items-center gap-1.5">
                          <div className="w-7 h-7 rounded-lg bg-[#4a2b13] border border-[#ffd95e] text-[#ffd95e] flex items-center justify-center shrink-0">
                            {renderTechIcon(node.iconType, 'w-3.5 h-3.5')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[9.5px] font-black text-[#2d1b0e] truncate leading-tight">
                              {node.name}
                            </div>
                            <div className="text-[8.5px] font-black text-[#8a4706] tabular-nums">
                              Lv.{st.level}/{node.maxLevel}
                            </div>
                          </div>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#3a2210] mt-1 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5bd948] to-[#248732]"
                            style={{ width: `${Math.min(100, st.progress)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Donation Detail Panel (v37 Polished) */}
              <div
                key={techFlashKey}
                className={[
                  'ks-panel rounded-2xl p-3 space-y-2.5 border-2 relative transition-all',
                  isActiveRecommended
                    ? 'border-[#e09d2c] ring-2 ring-[#ffd95e]/75 shadow-[0_0_18px_rgba(255,217,94,0.45)]'
                    : 'border-[#c49246]',
                  techFlashKey > 0 ? 'animate-ks-forge-flash' : '',
                ].join(' ')}
              >
                {critPopup && (
                  <div
                    data-testid="alliance-crit-popup"
                    className="absolute -top-3 right-3 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#ffd95e] to-[#e07a0b] border-2 border-[#5c2c04] text-[10.5px] font-black text-[#2e1603] shadow-lg animate-bounce z-30"
                  >
                    {critPopup.donatedCount > 1
                      ? `연속 ${critPopup.donatedCount}회 기부! +${critPopup.progressGain}% · 주화 +${critPopup.coinGain}`
                      : critPopup.multiplier > 1
                        ? `대성공 기부 ×${critPopup.multiplier}! +${critPopup.progressGain}% · 주화 +${critPopup.coinGain}`
                        : `기부 완료! +${critPopup.progressGain}% · 주화 +${critPopup.coinGain}`}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#4a2b13] border-2 border-[#ffd95e] text-[#ffd95e] flex items-center justify-center shrink-0 shadow-inner">
                      {renderTechIcon(activeNode.iconType, 'w-5 h-5')}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-black text-[#2d1b0e] truncate">
                          {activeNode.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#4a2b13] text-[9px] font-black text-[#ffe478] shrink-0 tabular-nums">
                          Lv.{activeSt.level}/{activeNode.maxLevel}
                        </span>
                        {isActiveRecommended && (
                          <span
                            data-testid="alliance-recommended-badge"
                            className="px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#ffd95e] to-[#d4890d] border border-[#6e3f04] text-[8.5px] font-black text-[#2e1603] flex items-center gap-0.5 shrink-0"
                          >
                            <Star className="w-2.5 h-2.5 fill-[#2e1603]" />
                            추천 연구
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] font-bold text-[#63452a] leading-snug mt-0.5">
                        {activeNode.desc}
                      </div>
                    </div>
                  </div>
                  {!isActiveRecommended && recNodeDef && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        setTechBranch(recNodeDef.branch);
                        setSelectedTechId(recNodeDef.id);
                      }}
                      className="min-h-[36px] px-2 py-1 rounded-lg ks-btn-gold text-[9px] font-black text-[#2e1603] shrink-0 cursor-pointer flex items-center gap-0.5"
                    >
                      <Star className="w-3 h-3 fill-[#2e1603]" />
                      <span>추천 이동</span>
                    </button>
                  )}
                </div>

                {/* Next-Level Buff Preview Strip */}
                <div
                  data-testid="alliance-tech-buff-preview"
                  className="rounded-xl bg-[#4a2d18] border border-[#c88d32] px-2.5 py-2 text-[#fff6df] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[8.5px] font-bold text-[#dec59a]">현재 효과 (Lv.{activeSt.level})</div>
                    <div className="text-[10.5px] font-black text-[#fff5dc] truncate">{nextBuff.curText}</div>
                  </div>
                  <div className="text-[#ffd95e] font-black text-[12px] shrink-0">→</div>
                  <div className="min-w-0 text-right">
                    <div className="text-[8.5px] font-bold text-[#ffe68a]">
                      {activeSt.level < activeNode.maxLevel ? `다음 단계 (Lv.${activeSt.level + 1})` : '최종 단계'}
                    </div>
                    <div className="text-[10.5px] font-black text-[#7bf28a] truncate">{nextBuff.nextText}</div>
                  </div>
                </div>

                {/* Progress Bar + Live Coins & Contribution Feedback */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#5c3a1e]">
                    <span>연구 진행도</span>
                    <span className="font-black text-[#8f4906] tabular-nums" data-testid="alliance-tech-progress-pct">
                      {Math.min(100, activeSt.progress)}% ({Math.min(100, activeSt.progress)} / 100)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-[#3a2210] border border-[#7c4c1b] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f5b427] via-[#ffd95e] to-[#5bd948] transition-all duration-300"
                      style={{ width: `${Math.min(100, activeSt.progress)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold text-[#63452a]">
                    <span className="font-black text-[#4a2b13] tabular-nums">
                      기부 횟수 {chances}/20 · 연맹 주화 {formatNum(al.points)} · 내 기여 {al.myDonations ?? 14}회
                    </span>
                    <span className="flex items-center gap-0.5 tabular-nums shrink-0">
                      <Clock className="w-3 h-3 text-[#9a5c18]" />
                      {chances < 20 ? formatSec(nextRegenSec) : '최대'}
                    </span>
                  </div>
                </div>

                {/* Chunky 46px 1-Tap Donate, Continuous Donate (x5), & Eunbyeong Donate */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    data-testid="alliance-tech-donate-btn"
                    disabled={activeSt.level >= activeNode.maxLevel}
                    onClick={() => handleDonate('resource', 1)}
                    className="min-h-[46px] px-2.5 py-1.5 rounded-xl ks-btn-green text-[11px] font-black flex flex-col items-center justify-center leading-tight cursor-pointer disabled:opacity-45 active:scale-95"
                  >
                    <span>자원 기부</span>
                    <span className="text-[9px] font-bold opacity-90">미곡·목재 300</span>
                  </button>
                  <button
                    data-testid="alliance-tech-batch-donate-btn"
                    disabled={activeSt.level >= activeNode.maxLevel}
                    onClick={() => handleDonate('resource', 5)}
                    className="min-h-[46px] px-2.5 py-1.5 rounded-xl ks-btn-gold text-[11px] font-black text-[#2e1603] flex flex-col items-center justify-center leading-tight cursor-pointer disabled:opacity-45 active:scale-95"
                  >
                    <span>연속 기부 (×5)</span>
                    <span className="text-[9px] font-bold text-[#5c2c04]">최대 5회 즉시 기여</span>
                  </button>
                </div>
                <button
                  data-testid="alliance-donate-eunbyeong-btn"
                  disabled={activeSt.level >= activeNode.maxLevel}
                  onClick={() => handleDonate('eunbyeong', 1)}
                  className="w-full min-h-[44px] px-3 py-1.5 rounded-xl ks-btn-wood text-[10.5px] font-black text-[#ffe68a] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd95e]" />
                  <span>은병 특별 기부 (은병 20 · 대성공 ×5 확률 대폭 상승)</span>
                </button>
              </div>

              {/* Live Contribution Leaderboard */}
              <div className="ks-panel rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-black text-[#2d1b0e] flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-[#b56a08]" />
                    <span>주간 연맹 과학 기여도 순위</span>
                  </span>
                  <span className="text-[9.5px] font-bold text-[#63452a]">실시간 반영</span>
                </div>
                {donationLeaderboard.map((entry, idx) => (
                  <div
                    key={entry.name}
                    className={[
                      'rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[10.5px] border',
                      entry.isSelf
                        ? 'bg-[#fff6dc] border-[#d4890d] font-black text-[#2d1b0e]'
                        : 'bg-[#f6ead0] border-[#c8a873] font-bold text-[#4a2b13]',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-[#4a2b13] text-[#ffe478] text-[9.5px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{entry.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums text-[9.5px]">
                      <span className="text-[#63452a]">{entry.donations}회</span>
                      <span className="font-black text-[#9a5c18]">{entry.coins.toLocaleString()} 주화</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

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
