import React, { useEffect, useState } from 'react';
import { Clock, Crown, Gift, KeyRound, RotateCcw, ScrollText, Sparkles, Star, X } from 'lucide-react';
import { getHeroBattleSpriteKey } from '../assets';
import { HEROES, formatNum, formatSec } from '../data/gameData';
import type { GachaPullResult, GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';
import { playFanfare } from '../utils/sound';

interface TavernModalProps {
  state: GameState;
  onClose: () => void;
  onRecruit: (banner: 'normal' | 'advanced', times: 1 | 10, useFree?: boolean) => GachaPullResult[];
}

function getRarityLabel(rarity: 'SSR' | 'SR' | 'R'): string {
  if (rarity === 'SSR') return 'SSR 전설';
  if (rarity === 'SR') return 'SR 영웅';
  return 'R 정예';
}

function getRarityFrameClass(rarity: 'SSR' | 'SR' | 'R'): string {
  if (rarity === 'SSR') {
    return 'ks-rarity-ssr-glow bg-gradient-to-b from-[#fff7cc] via-[#fae29c] to-[#edc053]';
  }
  if (rarity === 'SR') {
    return 'ks-rarity-sr-glow bg-gradient-to-b from-[#faf5ff] via-[#eedbff] to-[#dfc0ff]';
  }
  return 'ks-rarity-r-glow bg-gradient-to-b from-[#f1fcf9] via-[#dbf5ef] to-[#c4ebe2]';
}

function getRarityBadgeClass(rarity: 'SSR' | 'SR' | 'R'): string {
  if (rarity === 'SSR') return 'bg-gradient-to-b from-[#f5b82e] to-[#b56608] text-[#fff8e0] border border-[#5e3104]';
  if (rarity === 'SR') return 'bg-gradient-to-b from-[#9333ea] to-[#6b21a8] text-[#faf5ff] border border-[#4c1d95]';
  return 'bg-gradient-to-b from-[#1f8a7a] to-[#135c51] text-[#e6fffb] border border-[#0f453d]';
}

function renderItemAsset(itemName?: string) {
  const n = itemName || '';
  if (n.includes('은병')) return <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-7 h-7 object-contain" />;
  if (n.includes('미곡')) return <AssetImg assetKey="icon_rice" alt="미곡" className="w-7 h-7 object-contain" />;
  if (n.includes('목재')) return <AssetImg assetKey="icon_wood" alt="목재" className="w-7 h-7 object-contain" />;
  if (n.includes('석재')) return <AssetImg assetKey="icon_stone" alt="석재" className="w-7 h-7 object-contain" />;
  if (n.includes('철광')) return <AssetImg assetKey="icon_iron" alt="철광" className="w-7 h-7 object-contain" />;
  if (n.includes('가속')) return <AssetImg assetKey="icon_speedup" alt="가속령" className="w-7 h-7 object-contain" />;
  if (n.includes('모집령') || n.includes('열쇠')) {
    return (
      <div className="w-7 h-7 rounded-lg bg-[#5b3414] border border-[#ffd95e] flex items-center justify-center">
        <KeyRound className="w-4 h-4 text-[#ffe478]" />
      </div>
    );
  }
  return (
    <div className="w-7 h-7 rounded-lg bg-[#5b3414] border border-[#ffd95e] flex items-center justify-center">
      <Gift className="w-4 h-4 text-[#ffe478]" />
    </div>
  );
}

export const TavernModal: React.FC<TavernModalProps> = ({ state, onClose, onRecruit }) => {
  const [now, setNow] = useState(() => Date.now());
  const [revealState, setRevealState] = useState<{
    banner: 'normal' | 'advanced';
    times: 1 | 10;
    results: GachaPullResult[];
    key: number;
  } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const tavern = state.tavern || {
    normalFreeUsed: false,
    advancedFreeAt: 0,
    pityCount: 0,
    totalNormalPulls: 0,
    totalAdvancedPulls: 0,
  };

  const silverKeys = state.bag.silver_key || 0;
  const goldTokens = state.bag.recruit_token || 0;
  const canFreeNormal = !tavern.normalFreeUsed;
  const advFreeRemSec = Math.max(0, Math.ceil((tavern.advancedFreeAt - now) / 1000));
  const canFreeAdvanced = advFreeRemSec === 0;
  const pityRemaining = Math.max(1, 10 - tavern.pityCount);

  const triggerPull = (banner: 'normal' | 'advanced', times: 1 | 10, useFree = false) => {
    const res = onRecruit(banner, times, useFree);
    if (res.length > 0) {
      sound.victory();
      playFanfare();
      setRevealState({ banner, times, results: res, key: Date.now() });
    }
  };

  const bestResult = revealState
    ? [...revealState.results].sort((a, b) => {
        const rank = (r: GachaPullResult) =>
          (r.rarity === 'SSR' ? 3 : r.rarity === 'SR' ? 2 : 1) + (r.kind === 'hero' ? 0.5 : 0);
        return rank(b) - rank(a);
      })[0]
    : null;

  const revealSummary = revealState
    ? revealState.results.reduce(
        (acc, r) => {
          if (r.rarity === 'SSR') acc.ssr += 1;
          else if (r.rarity === 'SR') acc.sr += 1;
          else acc.r += 1;
          if (r.kind === 'hero' && r.isNew) acc.newHeroes += 1;
          if (r.kind === 'hero' && !r.isNew && r.shards) acc.dupShards += r.shards;
          return acc;
        },
        { ssr: 0, sr: 0, r: 0, newHeroes: 0, dupShards: 0 }
      )
    : null;

  return (
    <div
      data-tavern-modal="true"
      data-testid="recruit-modal"
      className="absolute inset-0 z-50 bg-[#241206]/78 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up"
    >
      <div className="w-full max-w-[430px] max-h-[89dvh] ks-panel rounded-2xl flex flex-col overflow-hidden border-2 border-[#b5813c] shadow-[0_14px_40px_rgba(20,8,2,0.65)]">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-header flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3c220f] border-2 border-[#ffd95e] p-1 flex items-center justify-center shrink-0">
              <AssetImg assetKey="building_tavern" alt="객관" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr text-sm font-black text-[#ffe478] game-outline-sm truncate">
                개경 객관 · 영웅 모집
              </h3>
              <p className="text-[10px] font-bold text-[#f5e2bf] truncate">
                고려 명장 초빙 · 보유 명장 중복 시 전용 조각 +10 자동 변환
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="recruit-close-btn"
            aria-label="닫기"
            className="min-w-[40px] min-h-[40px] rounded-xl ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4 text-[#ffe8a3]" />
          </button>
        </div>

        {/* Currency Ribbon (Zero Raw OS Emojis) */}
        <div className="px-3 py-1.5 bg-[#e6d1a5] border-b border-[#b98d4b] flex items-center justify-between gap-1.5 text-[10.5px] font-black text-[#3b220d] shrink-0">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff8e8] border border-[#c79a52]">
            <KeyRound className="w-3.5 h-3.5 text-[#5c7080]" />
            <span>은열쇠</span>
            <span className="text-[#8a4706] tabular-nums">{silverKeys}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff8e8] border border-[#c79a52]">
            <ScrollText className="w-3.5 h-3.5 text-[#b56608]" />
            <span>황금 모집령</span>
            <span className="text-[#8a4706] tabular-nums">{goldTokens}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff8e8] border border-[#c79a52]">
            <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
            <span className="text-[#8a4706] tabular-nums">{formatNum(state.resources.eunbyeong)}</span>
          </div>
        </div>

        {/* Twin Recruitment Banners */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3 bg-gradient-to-b from-[#faf0d7] to-[#efdcb6]">
          {/* Banner 1: 고급 모집 (Golden SSR Banner) */}
          <div className="relative rounded-2xl border-[2.5px] ks-rarity-ssr-glow bg-gradient-to-b from-[#fff5d6] via-[#f7df9d] to-[#e9c16c] p-3 overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#f5b82e] to-[#b56608] border border-[#5e3104] text-[9.5px] font-black text-[#fff8e0] game-outline-sm inline-flex items-center gap-1">
                    <Crown className="w-3 h-3 text-[#fff3b0]" />
                    <span>SSR 전설 광채</span>
                  </span>
                  <h4 className="font-serif-kr text-[15px] font-black text-[#4d2405]">고급 모집</h4>
                </div>
                <p className="text-[10.5px] font-bold text-[#6e3e12] mt-0.5">
                  강감찬 · 척준경 · 윤관 · 양규 등 전설 명장 초빙
                </p>
              </div>
              <div className="w-16 h-16 -mt-1 -mr-1 rounded-xl bg-[#fff7df]/90 border-2 border-[#d9971e] p-1 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(245,184,46,0.55)]">
                <AssetImg
                  assetKey={getHeroBattleSpriteKey('gang_gamchan')}
                  alt="강감찬"
                  className="w-full h-full object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.3)]"
                />
              </div>
            </div>

            {/* Rarity Showcase Strip (SSR / SR / R Glow Preview) */}
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <div className="rounded-lg border px-2 py-1 text-center ks-rarity-ssr-glow bg-[#fff9df]">
                <div className="text-[9px] font-black text-[#8f4c04]">SSR 전설</div>
                <div className="text-[8.5px] font-bold text-[#6e4516]">황금 광채</div>
              </div>
              <div className="rounded-lg border px-2 py-1 text-center ks-rarity-sr-glow bg-[#faf4ff]">
                <div className="text-[9px] font-black text-[#6b21a8]">SR 영웅</div>
                <div className="text-[8.5px] font-bold text-[#58337a]">자수정 광채</div>
              </div>
              <div className="rounded-lg border px-2 py-1 text-center ks-rarity-r-glow bg-[#effcf9]">
                <div className="text-[9px] font-black text-[#135c51]">R 정예</div>
                <div className="text-[8.5px] font-bold text-[#2b6b61]">청자 광채</div>
              </div>
            </div>

            {/* Pity Counter Bar */}
            <div className="mt-2 rounded-xl bg-[#fff8e6]/95 border border-[#c99543] px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-black">
                <span className="text-[#7c3d04] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
                  10회 내 SSR 전설 명장 확정
                </span>
                <span className="text-[#b45309] tabular-nums">
                  {tavern.pityCount}/10 ({pityRemaining}회 남음)
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#dcc28b] border border-[#a87b39] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] transition-all duration-300"
                  style={{ width: `${Math.min(100, (tavern.pityCount / 10) * 100)}%` }}
                />
              </div>
            </div>

            {/* Daily Free Timer */}
            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-[#63370f]">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#8a4706]" />
                {canFreeAdvanced ? '일일 무료 고급 모집 가능!' : `다음 무료 모집까지 ${formatSec(advFreeRemSec)}`}
              </span>
              <span className="tabular-nums">누적 {tavern.totalAdvancedPulls}회</span>
            </div>

            {/* 44px+ Pull Buttons */}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-gacha-btn="advanced-1"
                data-testid="recruit-1x-btn"
                onClick={() => triggerPull('advanced', 1, canFreeAdvanced)}
                className="min-h-[48px] py-2 px-2 rounded-xl ks-btn-green flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-[0.98]"
              >
                <span className="text-[12px] font-black text-white game-outline-sm">
                  {canFreeAdvanced ? '무료 1회 모집' : '1회 모집'}
                </span>
                <span className="text-[9.5px] font-black text-[#e6ffea] inline-flex items-center gap-0.5 mt-0.5">
                  {canFreeAdvanced ? (
                    <>
                      <Sparkles className="w-3 h-3 text-[#ffe478]" />
                      <span>일일 무료</span>
                    </>
                  ) : goldTokens >= 1 ? (
                    <>
                      <ScrollText className="w-3 h-3 text-[#ffe478]" />
                      <span>모집령 ×1</span>
                    </>
                  ) : (
                    <span>은병 100</span>
                  )}
                </span>
              </button>
              <button
                type="button"
                data-gacha-btn="advanced-10"
                data-testid="recruit-10x-btn"
                onClick={() => triggerPull('advanced', 10, false)}
                className="min-h-[48px] py-2 px-2 rounded-xl ks-btn-gold flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-[0.98]"
              >
                <span className="text-[12px] font-black text-[#3b1c03]">10회 연속 모집</span>
                <span className="text-[9.5px] font-black text-[#6b3405] inline-flex items-center gap-0.5 mt-0.5">
                  {goldTokens >= 10 ? (
                    <>
                      <ScrollText className="w-3 h-3 text-[#7a3b04]" />
                      <span>모집령 ×10 · SSR 확정</span>
                    </>
                  ) : (
                    <span>은병 900 · SSR 확정</span>
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Banner 2: 일반 모집 (Silver Key Banner) */}
          <div className="relative rounded-2xl border-2 border-[#a8824d] bg-gradient-to-b from-[#fffbf0] via-[#f6e8cb] to-[#e9d2a6] p-3 shadow-sm overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#1f8a7a] to-[#135c51] border border-[#0d3f38] text-[9.5px] font-black text-[#e6fffb]">
                    일일 무료
                  </span>
                  <h4 className="font-serif-kr text-[14.5px] font-black text-[#3b220d]">일반 모집</h4>
                </div>
                <p className="text-[10.5px] font-bold text-[#6e4a23] mt-0.5">
                  고려 정예 무장 조각 · 가속령 · 영지 보급품 획득
                </p>
              </div>
              <div className="w-14 h-14 -mt-0.5 rounded-xl bg-[#fff8e6] border-2 border-[#b98d4b] p-1 flex items-center justify-center shrink-0">
                <KeyRound className="w-7 h-7 text-[#8a5d29]" />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-[#6e4a23]">
              <span>{canFreeNormal ? '일일 무료 1회 모집 가능!' : '일일 무료 모집 완료'}</span>
              <span className="tabular-nums">누적 {tavern.totalNormalPulls}회</span>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-gacha-btn="normal-1"
                onClick={() => triggerPull('normal', 1, canFreeNormal)}
                className="min-h-[46px] py-2 px-2 rounded-xl ks-btn-green flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-[0.98]"
              >
                <span className="text-[12px] font-black text-white game-outline-sm">
                  {canFreeNormal ? '무료 1회 모집' : '1회 모집'}
                </span>
                <span className="text-[9.5px] font-black text-[#e6ffea] inline-flex items-center gap-0.5 mt-0.5">
                  {canFreeNormal ? (
                    <>
                      <Sparkles className="w-3 h-3 text-[#ffe478]" />
                      <span>일일 무료</span>
                    </>
                  ) : silverKeys >= 1 ? (
                    <>
                      <KeyRound className="w-3 h-3 text-[#ffe478]" />
                      <span>은열쇠 ×1</span>
                    </>
                  ) : (
                    <span>은병 50</span>
                  )}
                </span>
              </button>
              <button
                type="button"
                data-gacha-btn="normal-10"
                onClick={() => triggerPull('normal', 10, false)}
                className="min-h-[46px] py-2 px-2 rounded-xl ks-btn-wood flex flex-col items-center justify-center leading-tight cursor-pointer active:scale-[0.98]"
              >
                <span className="text-[12px] font-black text-[#ffe8a3]">10회 연속 모집</span>
                <span className="text-[9.5px] font-bold text-[#f3dfb6] inline-flex items-center gap-0.5 mt-0.5">
                  {silverKeys >= 10 ? (
                    <>
                      <KeyRound className="w-3 h-3 text-[#ffe478]" />
                      <span>은열쇠 ×10</span>
                    </>
                  ) : (
                    <span>은병 450</span>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dramatic Kingshot Gacha Reveal Overlay */}
      {revealState && bestResult && (
        <div
          key={revealState.key}
          data-gacha-reveal="true"
          data-testid="recruit-reveal-overlay"
          className="fixed inset-0 z-[70] bg-[#160a03]/92 flex items-center justify-center p-3 overflow-hidden"
        >
          {/* Golden Summon Reveal Burst Ring */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 w-[360px] h-[360px] rounded-full bg-[radial-gradient(circle,rgba(255,228,120,0.92)_0%,rgba(245,158,11,0.45)_45%,transparent_72%)] animate-ks-summon-burst" />

          {/* Spinning Golden Sunbeam Backdrop */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 w-[560px] h-[560px] rounded-full opacity-45 animate-ks-sunbeam"
            style={{
              background:
                bestResult.rarity === 'SSR'
                  ? 'repeating-conic-gradient(from 0deg, rgba(255,220,90,0.85) 0deg 14deg, transparent 14deg 30deg)'
                  : bestResult.rarity === 'SR'
                  ? 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.75) 0deg 14deg, transparent 14deg 30deg)'
                  : 'repeating-conic-gradient(from 0deg, rgba(45,180,160,0.65) 0deg 14deg, transparent 14deg 30deg)',
            }}
          />

          <div className="relative z-10 w-full max-w-[388px] ks-panel rounded-2xl p-3.5 border-2 border-[#ffd95e] flex flex-col items-center shadow-[0_0_45px_rgba(255,204,70,0.45)]">
            {/* Reveal Header */}
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
              <h4 className="font-serif-kr text-[16px] font-black text-[#4d2405]">
                {revealState.banner === 'advanced' ? '고급 모집 결과' : '일반 모집 결과'}
              </h4>
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
            </div>

            {/* 10-Pull Summary Pill Strip */}
            {revealState.results.length > 1 && revealSummary && (
              <div className="w-full mb-2.5 px-2.5 py-1.5 rounded-xl bg-[#f3e1bc] border border-[#c89b52] flex items-center justify-center gap-2 flex-wrap text-[10px] font-black">
                {revealSummary.ssr > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#f5b82e] to-[#b56608] text-[#fff8e0]">
                    SSR 전설 ×{revealSummary.ssr}
                  </span>
                )}
                {revealSummary.sr > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#7e22ce] text-[#faf5ff]">
                    SR 영웅 ×{revealSummary.sr}
                  </span>
                )}
                {revealSummary.newHeroes > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1f7a38] text-[#f2fff5]">
                    신규 영입 {revealSummary.newHeroes}명
                  </span>
                )}
                {revealSummary.dupShards > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#fff7dc] border border-[#d6a347] text-[#6e3906]">
                    보유 명장 중복 · 전용 조각 +{revealSummary.dupShards}
                  </span>
                )}
              </div>
            )}

            {/* Single Pull Showcase vs 10-Pull Grid */}
            {revealState.results.length === 1 ? (
              (() => {
                const r = revealState.results[0];
                const hero = r.heroId ? HEROES[r.heroId] : null;
                return (
                  <div
                    className={`w-full rounded-2xl border-[3px] p-4 flex flex-col items-center animate-ks-gacha-flip ${getRarityFrameClass(r.rarity)} ${
                      r.rarity === 'SSR' ? 'animate-ks-ssr-pulse' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${getRarityBadgeClass(r.rarity)}`}>
                        {getRarityLabel(r.rarity)}
                      </span>
                      {Array.from({ length: r.rarity === 'SSR' ? 5 : r.rarity === 'SR' ? 4 : 3 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 text-[#f59e0b] fill-[#f59e0b]" />
                      ))}
                    </div>
                    {hero ? (
                      <>
                        <div className="w-32 h-32 my-1 flex items-center justify-center">
                          <AssetImg
                            assetKey={getHeroBattleSpriteKey(hero.id)}
                            alt={hero.name}
                            className="w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
                          />
                        </div>
                        <div className="font-serif-kr text-xl font-black text-[#3b1c03]">
                          {hero.name} <span className="text-xs font-bold text-[#7c4d18]">({hero.hanja})</span>
                        </div>
                        <div className="text-[11px] font-bold text-[#6e3e12] mt-0.5">{hero.title}</div>
                        <div
                          className={`mt-2 px-3 py-1 rounded-full text-[11px] font-black border ${
                            r.isNew
                              ? 'bg-[#1f7a38] border-[#7ce395] text-[#f4fff6]'
                              : 'bg-[#fff7dc] border-[#d49c3d] text-[#6e3906]'
                          }`}
                        >
                          {r.isNew ? '신규 명장 영입!' : `보유 명장 · 전용 조각 +${r.shards}`}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="my-3">{renderItemAsset(r.itemName)}</div>
                        <div className="font-serif-kr text-base font-black text-[#3b1c03]">
                          {r.itemName} ×{r.itemCount}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="w-full grid grid-cols-5 gap-1.5 max-h-[54dvh] overflow-y-auto no-scrollbar p-1">
                {revealState.results.map((r, idx) => {
                  const hero = r.heroId ? HEROES[r.heroId] : null;
                  const isSsr = r.rarity === 'SSR';
                  const isSr = r.rarity === 'SR';
                  return (
                    <div
                      key={idx}
                      data-testid={`recruit-card-${idx}`}
                      style={{ animationDelay: `${idx * 50}ms` }}
                      className={`relative rounded-xl border-2 p-1 text-center overflow-hidden animate-ks-gacha-flip ${getRarityFrameClass(
                        r.rarity
                      )}`}
                    >
                      {(isSsr || isSr) && (
                        <div className="pointer-events-none absolute inset-0 animate-shimmer opacity-55" />
                      )}
                      {hero ? (
                        <>
                          <span
                            className={`relative z-10 inline-block px-1 py-0.5 rounded text-[7.5px] font-black leading-none ${getRarityBadgeClass(
                              r.rarity
                            )}`}
                          >
                            {hero.rarity}
                          </span>
                          <div className="relative z-10 w-full aspect-square flex items-center justify-center my-0.5">
                            <AssetImg
                              assetKey={getHeroBattleSpriteKey(hero.id)}
                              alt={hero.name}
                              className="w-full h-full object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
                            />
                          </div>
                          <div className="relative z-10 text-[9px] font-black text-[#2d1b0e] truncate leading-tight">
                            {hero.name}
                          </div>
                          <div
                            className={`relative z-10 mt-0.5 px-1 py-0.5 rounded text-[7.5px] font-black truncate ${
                              r.isNew
                                ? 'bg-[#1f7a38] text-[#f2fff5]'
                                : 'bg-[#fff6dc]/90 text-[#7c3d04] border border-[#d6a347]'
                            }`}
                          >
                            {r.isNew ? '신규!' : `조각 +${r.shards}`}
                          </div>
                        </>
                      ) : (
                        <div className="py-1.5 flex flex-col items-center justify-center">
                          <span
                            className={`inline-block px-1 py-0.5 rounded text-[7px] font-black leading-none mb-1 ${getRarityBadgeClass(
                              r.rarity
                            )}`}
                          >
                            {r.rarity}
                          </span>
                          {renderItemAsset(r.itemName)}
                          <span className="text-[8px] font-black text-[#2d1b0e] truncate w-full mt-1">
                            {r.itemName}
                          </span>
                          <span className="text-[7.5px] font-bold text-[#8a4706]">×{r.itemCount}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 44px+ Reveal Footer Buttons */}
            <div className="w-full grid grid-cols-2 gap-2 mt-3">
              <button
                type="button"
                onClick={() => triggerPull(revealState.banner, revealState.times, false)}
                className="min-h-[46px] py-2 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>다시 모집 ({revealState.times}회)</span>
              </button>
              <button
                type="button"
                data-testid="recruit-reveal-confirm-btn"
                onClick={() => {
                  sound.tap();
                  setRevealState(null);
                }}
                className="min-h-[46px] py-2 rounded-xl ks-btn-green text-xs font-black cursor-pointer active:scale-[0.98]"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
