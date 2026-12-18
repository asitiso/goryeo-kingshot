import React, { useEffect, useState } from 'react';
import { Clock, KeyRound, RotateCcw, Sparkles, Star, X } from 'lucide-react';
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
        const rank = (r: GachaPullResult) => (r.rarity === 'SSR' ? 3 : r.rarity === 'SR' ? 2 : 1) + (r.kind === 'hero' ? 0.5 : 0);
        return rank(b) - rank(a);
      })[0]
    : null;

  return (
    <div
      data-tavern-modal="true"
      className="absolute inset-0 z-50 bg-[#241206]/75 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-up"
    >
      <div className="w-full max-w-[430px] max-h-[89dvh] ks-panel rounded-2xl flex flex-col overflow-hidden">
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
                고려 명장 초빙 · 중복 영입 시 조각 +10 자동 변환
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full ks-btn-wood flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 text-[#ffe8a3]" />
          </button>
        </div>

        {/* Currency Ribbon */}
        <div className="px-3 py-1.5 bg-[#e6d1a5] border-b border-[#b98d4b] flex items-center justify-between gap-2 text-[11px] font-black text-[#3b220d] shrink-0">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#fff8e8] border border-[#c79a52]">
            <span>🗝️</span>
            <span>은열쇠</span>
            <span className="text-[#8a4706] tabular-nums">{silverKeys}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#fff8e8] border border-[#c79a52]">
            <span>🏮</span>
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
          <div className="relative rounded-2xl border-[2.5px] border-[#a86a17] bg-gradient-to-b from-[#fff3cf] via-[#f7df9d] to-[#e9c16c] p-3 shadow-[0_6px_16px_rgba(68,36,8,0.22)] overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#f5b82e] to-[#b56608] border border-[#5e3104] text-[10px] font-black text-[#fff8e0] game-outline-sm">
                    SSR 명장
                  </span>
                  <h4 className="font-serif-kr text-[15px] font-black text-[#4d2405]">고급 모집</h4>
                </div>
                <p className="text-[10.5px] font-bold text-[#6e3e12] mt-0.5">
                  강감찬 · 척준경 · 윤관 · 양규 등 전설 명장 초빙
                </p>
              </div>
              <div className="w-16 h-16 -mt-1 -mr-1 rounded-xl bg-[#fff7df]/85 border-2 border-[#c98b27] p-1 flex items-center justify-center shrink-0 shadow-inner">
                <AssetImg
                  assetKey={getHeroBattleSpriteKey('gang_gamchan')}
                  alt="강감찬"
                  className="w-full h-full object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.3)]"
                />
              </div>
            </div>

            {/* Pity Counter Bar */}
            <div className="mt-2 rounded-xl bg-[#fff8e6]/90 border border-[#c99543] px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-black">
                <span className="text-[#7c3d04] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
                  10회 내 SSR 명장 확정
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
              <span className="text-[#8a4706]">보유 🏮 {goldTokens}개</span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                data-gacha-btn="advanced-1"
                onClick={() => triggerPull('advanced', 1, canFreeAdvanced)}
                className="py-2 px-2 rounded-xl ks-btn-green flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span className="text-[12px] font-black">1회 모집</span>
                <span className="text-[9.5px] font-bold opacity-95">
                  {canFreeAdvanced ? '✨ 일일 무료' : goldTokens >= 1 ? '🏮 모집령 ×1' : '은병 100'}
                </span>
              </button>
              <button
                data-gacha-btn="advanced-10"
                onClick={() => triggerPull('advanced', 10, false)}
                className="py-2 px-2 rounded-xl ks-btn-gold flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span className="text-[12px] font-black">10회 모집</span>
                <span className="text-[9.5px] font-bold">
                  {goldTokens >= 10 ? '🏮 모집령 ×10' : '은병 900 (SSR 확정!)'}
                </span>
              </button>
            </div>
          </div>

          {/* Banner 2: 일반 모집 (Silver Key Banner) */}
          <div className="relative rounded-2xl border-[2.5px] border-[#6d5030] bg-gradient-to-b from-[#fffbf0] via-[#f4e6c7] to-[#e4cf9f] p-3 shadow-[0_5px_14px_rgba(68,36,8,0.16)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#3d9970] to-[#1e6346] border border-[#113d2a] text-[10px] font-black text-[#fff8e0] game-outline-sm">
                    은열쇠
                  </span>
                  <h4 className="font-serif-kr text-[15px] font-black text-[#3a220c]">일반 모집</h4>
                </div>
                <p className="text-[10.5px] font-bold text-[#63452a] mt-0.5">
                  고려 정예 영웅 · 병법 서책 · 가속령 · 자원 상자 획득
                </p>
              </div>
              <div className="w-14 h-14 -mt-0.5 rounded-xl bg-[#fff8ea] border-2 border-[#a8824a] p-1 flex items-center justify-center shrink-0">
                <AssetImg
                  assetKey={getHeroBattleSpriteKey('seo_hee')}
                  alt="서희"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-[#5e3d1e]">
              <span className="flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-[#1e6346]" />
                {canFreeNormal ? '오늘의 일일 무료 1회 사용 가능!' : '오늘의 무료 모집 완료'}
              </span>
              <span>보유 🗝️ {silverKeys}개</span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                data-gacha-btn="normal-1"
                onClick={() => triggerPull('normal', 1, canFreeNormal)}
                className="py-2 px-2 rounded-xl ks-btn-celadon flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span className="text-[12px] font-black">1회 모집</span>
                <span className="text-[9.5px] font-bold opacity-95">
                  {canFreeNormal ? '✨ 일일 무료' : silverKeys >= 1 ? '🗝️ 은열쇠 ×1' : '은병 50'}
                </span>
              </button>
              <button
                data-gacha-btn="normal-10"
                onClick={() => triggerPull('normal', 10, false)}
                className="py-2 px-2 rounded-xl ks-btn-wood flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span className="text-[12px] font-black text-[#ffe8a3]">10회 모집</span>
                <span className="text-[9.5px] font-bold text-[#f3dfb6]">
                  {silverKeys >= 10 ? '🗝️ 은열쇠 ×10' : '은병 450'}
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
          className="absolute inset-0 z-[60] bg-[#1e0f04]/88 flex flex-col items-center justify-center p-4 overflow-hidden animate-fade-up"
        >
          {/* Rotating Golden Sunbeam Light Burst */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 w-[520px] h-[520px] rounded-full opacity-55 animate-ks-sunbeam"
            style={{
              background:
                bestResult.rarity === 'SSR'
                  ? 'repeating-conic-gradient(from 0deg, rgba(255,217,94,0.65) 0deg 14deg, transparent 14deg 30deg)'
                  : bestResult.rarity === 'SR'
                  ? 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.5) 0deg 14deg, transparent 14deg 30deg)'
                  : 'repeating-conic-gradient(from 0deg, rgba(110,203,182,0.4) 0deg 14deg, transparent 14deg 30deg)',
            }}
          />

          <div className="relative z-10 w-full max-w-[366px] ks-panel rounded-2xl p-3.5 flex flex-col items-center">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-[#d97706]" />
              <h4 className="font-serif-kr text-base font-black text-[#6e3404]">
                {revealState.banner === 'advanced' ? '황금 객관 모집 결과' : '객관 일반 모집 결과'}
              </h4>
              <Sparkles className="w-4 h-4 text-[#d97706]" />
            </div>

            {revealState.results.length === 1 ? (
              /* Single Dramatic Full-Body Kingdom Rush Chibi Reveal Card */
              (() => {
                const r = revealState.results[0];
                const hero = r.heroId ? HEROES[r.heroId] : null;
                const isSsr = r.rarity === 'SSR';
                const isSr = r.rarity === 'SR';
                return (
                  <div
                    className={`relative w-full rounded-2xl border-[3px] p-4 flex flex-col items-center text-center overflow-hidden animate-ks-gacha-flip ${
                      isSsr
                        ? 'border-[#f5b82e] bg-gradient-to-b from-[#fff7d1] via-[#fae090] to-[#eab849] animate-ks-ssr-glow'
                        : isSr
                        ? 'border-[#9333ea] bg-gradient-to-b from-[#faf5ff] via-[#ebd7ff] to-[#d8b4fe]'
                        : 'border-[#9c7544] bg-gradient-to-b from-[#fffaf0] to-[#ecdab4]'
                    }`}
                  >
                    {(isSsr || isSr) && <div className="pointer-events-none absolute inset-0 animate-shimmer opacity-60" />}
                    {hero ? (
                      <>
                        <div className="relative z-10 flex items-center gap-1.5 mb-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                              isSsr
                                ? 'bg-[#f5b82e] text-[#2e1603] border-[#784604]'
                                : isSr
                                ? 'bg-[#9333ea] text-white border-[#4c1d95]'
                                : 'bg-[#2563eb] text-white border-[#1e3a8a]'
                            }`}
                          >
                            {hero.rarity} 명장
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#3e2412] text-[#ffd95e] text-[10px] font-black">
                            {r.isNew ? 'NEW 영입!' : `중복 시 조각 +${r.shards}`}
                          </span>
                        </div>
                        <div className="relative z-10 w-36 h-36 my-1 flex items-center justify-center">
                          <AssetImg
                            assetKey={getHeroBattleSpriteKey(hero.id)}
                            alt={hero.name}
                            className="w-full h-full object-contain drop-shadow-[0_8px_12px_rgba(38,18,4,0.45)]"
                          />
                        </div>
                        <div className="relative z-10 font-serif-kr text-lg font-black text-[#3a1b04]">
                          {hero.name} <span className="text-xs font-bold text-[#7c4514]">{hero.hanja}</span>
                        </div>
                        <div className="relative z-10 text-[11px] font-bold text-[#6e3e12] mt-0.5">{hero.title}</div>
                        <div className="relative z-10 flex items-center gap-0.5 mt-1">
                          {Array.from({ length: isSsr ? 5 : isSr ? 4 : 3 }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-[#f59e0b] text-[#78350f]" />
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-5xl my-3">{r.itemIcon}</div>
                        <div className="font-serif-kr text-base font-black text-[#3a1b04]">
                          {r.itemName} ×{r.itemCount}
                        </div>
                        <div className="text-[11px] font-bold text-[#6e3e12] mt-0.5">가방에 즉시 지급되었습니다</div>
                      </>
                    )}
                  </div>
                );
              })()
            ) : (
              /* 10-Pull Grid with Full-Body Chibi Sprites & SSR Shimmer */
              <div className="w-full grid grid-cols-5 gap-1.5 my-1">
                {revealState.results.map((r, idx) => {
                  const hero = r.heroId ? HEROES[r.heroId] : null;
                  const isSsr = r.rarity === 'SSR';
                  const isSr = r.rarity === 'SR';
                  return (
                    <div
                      key={idx}
                      style={{ animationDelay: `${idx * 55}ms` }}
                      className={`relative rounded-xl border-2 p-1 text-center overflow-hidden animate-ks-gacha-flip ${
                        isSsr
                          ? 'border-[#f5b82e] bg-gradient-to-b from-[#fff7cc] to-[#f2c45a] shadow-[0_0_12px_rgba(245,184,46,0.75)]'
                          : isSr
                          ? 'border-[#9333ea] bg-gradient-to-b from-[#faf5ff] to-[#e4c4ff]'
                          : 'border-[#b58d52] bg-[#fff9ea]'
                      }`}
                    >
                      {(isSsr || isSr) && <div className="pointer-events-none absolute inset-0 animate-shimmer opacity-55" />}
                      {hero ? (
                        <>
                          <span
                            className={`relative z-10 inline-block px-1 rounded text-[7.5px] font-black ${
                              isSsr
                                ? 'bg-[#f5b82e] text-[#2e1603]'
                                : isSr
                                ? 'bg-[#9333ea] text-white'
                                : 'bg-[#2563eb] text-white'
                            }`}
                          >
                            {hero.rarity}
                          </span>
                          <div className="relative z-10 w-full aspect-square flex items-center justify-center">
                            <AssetImg
                              assetKey={getHeroBattleSpriteKey(hero.id)}
                              alt={hero.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="relative z-10 text-[9px] font-black text-[#2d1b0e] truncate leading-tight">
                            {hero.name}
                          </div>
                          <div className="relative z-10 text-[7.5px] font-bold text-[#8a4706] truncate">
                            {r.isNew ? 'NEW!' : `조각+${r.shards}`}
                          </div>
                        </>
                      ) : (
                        <div className="py-2 flex flex-col items-center justify-center">
                          <span className="text-xl">{r.itemIcon}</span>
                          <span className="text-[8.5px] font-black text-[#2d1b0e] truncate w-full mt-0.5">
                            {r.itemName}
                          </span>
                          <span className="text-[8px] font-bold text-[#8a4706]">×{r.itemCount}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Reveal Footer Buttons */}
            <div className="w-full grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={() => triggerPull(revealState.banner, revealState.times, false)}
                className="py-2.5 rounded-xl ks-btn-gold text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                다시 모집 ({revealState.times}회)
              </button>
              <button
                onClick={() => {
                  sound.tap();
                  setRevealState(null);
                }}
                className="py-2.5 rounded-xl ks-btn-green text-xs font-black cursor-pointer"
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
