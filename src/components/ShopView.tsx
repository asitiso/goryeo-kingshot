import React, { useEffect, useState } from 'react';
import { Check, Crown, RefreshCw, Sparkles, Tag, Trophy } from 'lucide-react';
import { BAG_ITEM_DEFS, formatNum } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { BagItemIcon, RARITY_FRAME_STYLE } from './KingshotIcons';
import { sound } from '../engine/sound';
import { playCoinChime } from '../utils/sound';

type ShopTab = 'mystery' | 'alliance' | 'arena' | 'eunbyeong';
type ShopCurrency = 'eunbyeong' | 'rice' | 'wood' | 'alliance' | 'arena';

interface ShopOffer {
  uid: string;
  itemId: string;
  name: string;
  desc: string;
  qty: number;
  cost: number;
  origCost?: number;
  currency: ShopCurrency;
  ribbon?: string;
}

const MYSTERY_DEAL_POOL: Omit<ShopOffer, 'uid'>[] = [
  { itemId: 'speedup_15m', name: '15분 가속령 ×2', desc: '건설·연구 30분 단축', qty: 2, cost: 36, origCost: 120, currency: 'eunbyeong', ribbon: '70% 할인' },
  { itemId: 'silk', name: '성주 비단 ×10', desc: '성주 장비 승급 직물', qty: 10, cost: 400, origCost: 2000, currency: 'rice', ribbon: '80% 특가' },
  { itemId: 'alloy', name: '공예 합금 ×60', desc: '성주 장비 단조 합금', qty: 60, cost: 450, origCost: 1500, currency: 'wood', ribbon: '70% 할인' },
  { itemId: 'recruit_token', name: '황금 모집령 ×1', desc: '객관 전설 명장 등용권', qty: 1, cost: 60, origCost: 120, currency: 'eunbyeong', ribbon: '50% 할인' },
  { itemId: 'forgehammer', name: '단조 망치 ×8', desc: '영웅 장비 마스터리 재료', qty: 8, cost: 48, origCost: 160, currency: 'eunbyeong', ribbon: '70% 할인' },
  { itemId: 'charm_design', name: '보석 도면 ×6', desc: '성주 보석 강화 도면', qty: 6, cost: 500, origCost: 1000, currency: 'rice', ribbon: '50% 할인' },
  { itemId: 'charm_guide', name: '보석 안내서 ×6', desc: '성주 보석 강화 안내서', qty: 6, cost: 480, origCost: 1600, currency: 'wood', ribbon: '70% 할인' },
  { itemId: 'speedup_60m', name: '1시간 가속령 ×1', desc: '건설·연구 60분 즉시 단축', qty: 1, cost: 44, origCost: 220, currency: 'eunbyeong', ribbon: '80% 특가' },
  { itemId: 'stamina_tonic', name: '체력 회복약 ×2', desc: '성주 체력 +100 회복', qty: 2, cost: 350, origCost: 700, currency: 'rice', ribbon: '50% 할인' },
  { itemId: 'universal_shard', name: '만능 명장 조각 ×3', desc: '핵심 명장 성급 승급용', qty: 3, cost: 54, origCost: 180, currency: 'eunbyeong', ribbon: '일일 한정' },
  { itemId: 'expedition_manual', name: '원정 교본 ×6', desc: '월드맵·집결 스킬 교본', qty: 6, cost: 420, origCost: 1400, currency: 'wood', ribbon: '70% 할인' },
  { itemId: 'chest_eunbyeong', name: '은병 보물 상자 ×2', desc: '은병 200 즉시 획득', qty: 2, cost: 600, origCost: 3000, currency: 'rice', ribbon: '80% 특가' },
];

const STATIC_SHOPS: Record<Exclude<ShopTab, 'mystery'>, ShopOffer[]> = {
  alliance: [
    { uid: 'al1', itemId: 'relocate_scroll', name: '영지 이전령 ×1', desc: '연맹 영토 내 원하는 좌표 이동', qty: 1, cost: 400, origCost: 600, currency: 'alliance', ribbon: '33% 할인' },
    { uid: 'al2', itemId: 'peace_shield_8h', name: '8시간 평화 보호막 ×1', desc: '8시간 동안 영지 약탈 방어', qty: 1, cost: 300, currency: 'alliance', ribbon: '필수' },
    { uid: 'al3', itemId: 'speedup_15m', name: '15분 가속령 ×3', desc: '연맹원 건설·연구 45분 단축', qty: 3, cost: 280, origCost: 420, currency: 'alliance', ribbon: '33% 할인' },
    { uid: 'al4', itemId: 'forgehammer', name: '단조 망치 ×10', desc: '영웅 장비 마스터리 강화', qty: 10, cost: 360, currency: 'alliance', ribbon: '인기' },
    { uid: 'al5', itemId: 'silk', name: '성주 비단 ×12', desc: '성주 장비 승급 재료', qty: 12, cost: 320, currency: 'alliance', ribbon: '일일 한정' },
    { uid: 'al6', itemId: 'alloy', name: '공예 합금 ×80', desc: '성주 장비 단조 재료', qty: 80, cost: 320, currency: 'alliance' },
  ],
  arena: [
    { uid: 'ar1', itemId: 'mythic_gear_chest', name: '신화 영웅 장비 상자 ×1', desc: '단조 망치·부품·만능 조각 대보상', qty: 1, cost: 280, origCost: 400, currency: 'arena', ribbon: '신화 한정' },
    { uid: 'ar2', itemId: 'forgehammer', name: '단조 망치 ×12', desc: '영웅 장비 망치 마스터리용', qty: 12, cost: 160, currency: 'arena', ribbon: '인기' },
    { uid: 'ar3', itemId: 'universal_shard', name: '만능 전설 조각 ×4', desc: '전설 명장 6칸 성급 승급', qty: 4, cost: 200, origCost: 300, currency: 'arena', ribbon: '33% 할인' },
    { uid: 'ar4', itemId: 'expedition_manual', name: '원정 교본 ×8', desc: '집결·월드맵 원정 스킬 강화', qty: 8, cost: 140, currency: 'arena' },
    { uid: 'ar5', itemId: 'charm_design', name: '보석 도면 ×8', desc: '성주 보석 강화 도면', qty: 8, cost: 150, currency: 'arena' },
    { uid: 'ar6', itemId: 'charm_guide', name: '보석 안내서 ×8', desc: '성주 보석 강화 안내서', qty: 8, cost: 150, currency: 'arena' },
  ],
  eunbyeong: [
    { uid: 'eb1', itemId: 'recruit_token', name: '황금 모집령 ×2', desc: '객관 전설 명장 고급 모집', qty: 2, cost: 140, origCost: 240, currency: 'eunbyeong', ribbon: '42% 할인' },
    { uid: 'eb2', itemId: 'stamina_tonic', name: '성주 체력 회복약 ×3', desc: '즉시 체력 +150 보충', qty: 3, cost: 90, origCost: 150, currency: 'eunbyeong', ribbon: '40% 할인' },
    { uid: 'eb3', itemId: 'vip_points_200', name: '왕실 공훈 (+200) ×2', desc: '왕실 특전 등급 400점 상승', qty: 2, cost: 120, currency: 'eunbyeong', ribbon: '추천' },
    { uid: 'eb4', itemId: 'celadon_box', name: '고려청자 자원 상자 ×2', desc: '은병·미곡·철광 종합 보급', qty: 2, cost: 160, origCost: 260, currency: 'eunbyeong', ribbon: '38% 할인' },
    { uid: 'eb5', itemId: 'peace_shield_8h', name: '8시간 평화 보호막 ×2', desc: '안전한 영지 보호막 2개', qty: 2, cost: 110, currency: 'eunbyeong', ribbon: '일일 한정' },
    { uid: 'eb6', itemId: 'speedup_60m', name: '1시간 가속령 ×2', desc: '건설·연구 2시간 단축', qty: 2, cost: 130, origCost: 220, currency: 'eunbyeong', ribbon: '41% 할인' },
  ],
};

function pickMysteryBatch(seedOffset: number): ShopOffer[] {
  const out: ShopOffer[] = [];
  for (let i = 0; i < 6; i++) {
    const src = MYSTERY_DEAL_POOL[(seedOffset + i * 2) % MYSTERY_DEAL_POOL.length];
    out.push({ ...src, uid: `mys-${seedOffset}-${i}` });
  }
  return out;
}

export const ShopView: React.FC<{
  state: GameState;
  onBuy: (itemId: string, cost: number, qty: number, currency: ShopCurrency) => boolean;
  onSpendMysteryRefresh: (cost: number) => boolean;
  onShowToast?: (msg: string) => void;
}> = ({ state, onBuy, onSpendMysteryRefresh, onShowToast }) => {
  const [tab, setTab] = useState<ShopTab>('mystery');
  const [mysterySeed, setMysterySeed] = useState(0);
  const [mysteryOffers, setMysteryOffers] = useState<ShopOffer[]>(() => pickMysteryBatch(0));
  const [soldMap, setSoldMap] = useState<Record<string, boolean>>({});
  const [flashingUid, setFlashingUid] = useState<string | null>(null);
  const [lastPurchased, setLastPurchased] = useState<{ name: string; id: number } | null>(null);
  const [remainSec, setRemainSec] = useState(5 * 3600 + 18 * 60 + 42);
  const [freeRefreshes, setFreeRefreshes] = useState(1);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainSec((s) => (s > 0 ? s - 1 : 6 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hh = String(Math.floor(remainSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((remainSec % 3600) / 60)).padStart(2, '0');
  const ss = String(remainSec % 60).padStart(2, '0');

  const arenaCoins = state.arenaCoins ?? 360;

  const getBalance = (cur: ShopCurrency) => {
    if (cur === 'alliance') return state.alliance.points;
    if (cur === 'arena') return arenaCoins;
    if (cur === 'rice') return state.resources.rice;
    if (cur === 'wood') return state.resources.wood;
    return state.resources.eunbyeong;
  };

  const handleMysteryRefresh = () => {
    if (freeRefreshes > 0) {
      sound.upgrade();
      const nextSeed = mysterySeed + 3;
      setMysterySeed(nextSeed);
      setMysteryOffers(pickMysteryBatch(nextSeed));
      setSoldMap({});
      setFreeRefreshes((n) => n - 1);
      onShowToast?.('신비 상인 할인 품목 6종을 무료로 갱신했습니다!');
      return;
    }
    const ok = onSpendMysteryRefresh(50);
    if (ok) {
      const nextSeed = mysterySeed + 3;
      setMysterySeed(nextSeed);
      setMysteryOffers(pickMysteryBatch(nextSeed));
      setSoldMap({});
    }
  };

  const offers = tab === 'mystery' ? mysteryOffers : STATIC_SHOPS[tab];

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Kingshot Striped Merchant Awning + Carved Wood Signboard */}
      <div className="shrink-0">
        <div className="h-3.5 w-full flex overflow-hidden border-b-2 border-[#4d1c10]">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className={[
                'flex-1 h-full rounded-b-md shadow-sm',
                i % 2 === 0
                  ? 'bg-gradient-to-b from-[#d93f32] to-[#a82218]'
                  : 'bg-gradient-to-b from-[#fff5dc] to-[#e6cfa3]',
              ].join(' ')}
            />
          ))}
        </div>

        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-serif-kr text-[14.5px] font-black text-[#fff6df] game-outline-sm leading-tight">
              개경 교환소 · 일일 상점
            </h2>
            <p className="text-[10px] font-bold text-[#e6cfa3] truncate mt-0.5">
              {tab === 'mystery'
                ? '최대 80% 특가! 은병·미곡·목재로 희귀 보급품 교환'
                : tab === 'alliance'
                ? '연맹 공헌 주화로 이전령·보호막·가속령 교환'
                : tab === 'arena'
                ? '경기장 주화로 신화 장비 상자·단조 망치 교환'
                : '은병으로 황금 모집령·체력 회복약·가속령 구매'}
            </p>
          </div>

          {/* Active Currency Balance Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl ks-res-pill border border-[#ffd95e]/70 shrink-0 shadow">
            {tab === 'alliance' ? (
              <Crown className="w-3.5 h-3.5 text-[#ffd95e]" />
            ) : tab === 'arena' ? (
              <Trophy className="w-3.5 h-3.5 text-[#ffd95e]" />
            ) : (
              <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-4 h-4 object-contain" />
            )}
            <div className="flex flex-col leading-none">
              <span className="text-[8px] font-bold text-[#e8d2b0]">
                {tab === 'alliance' ? '연맹 주화' : tab === 'arena' ? '경기장 주화' : '보유 은병'}
              </span>
              <span className="text-[12px] font-black text-[#ffe68a] game-outline-sm tabular-nums" data-testid="shop-balance">
                {formatNum(
                  tab === 'alliance'
                    ? state.alliance.points
                    : tab === 'arena'
                    ? arenaCoins
                    : state.resources.eunbyeong
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Chunky 44px Warm-Oak Category Tabs */}
      <div className="px-3 pt-2 pb-1.5 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#4a2b13] border-2 border-[#7d5125] shadow-inner">
          {(
            [
              { id: 'mystery', label: '일일 할인' },
              { id: 'alliance', label: '연맹 상점' },
              { id: 'arena', label: '경기장' },
              { id: 'eunbyeong', label: '은병 상점' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`shop-tab-${t.id}`}
              onClick={() => {
                sound.tap();
                setTab(t.id);
              }}
              className={[
                'min-h-[44px] px-1 rounded-xl text-[10.5px] font-black transition-all cursor-pointer flex items-center justify-center text-center leading-tight active:scale-95',
                tab === t.id
                  ? 'ks-btn-gold text-[#361c04] shadow'
                  : 'text-[#f3dfb8] hover:bg-[#5e3819]/80',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Currency & Refresh Bar */}
      <div className="px-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-extrabold text-[#5c3a1e]">
          <Sparkles className="w-3.5 h-3.5 text-[#b56a0e] shrink-0" />
          <span>입고 갱신</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#e7d4ad] border border-[#c8a873] text-[#7d3f04] font-black tabular-nums">
            {hh}:{mm}:{ss}
          </span>
        </div>
        {tab === 'mystery' && (
          <button
            type="button"
            data-testid="mystery-refresh-btn"
            onClick={handleMysteryRefresh}
            className={[
              'min-h-[38px] px-3 py-1 rounded-xl text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95',
              freeRefreshes > 0 ? 'ks-btn-green' : 'ks-btn-wood text-[#ffe68a]',
            ].join(' ')}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{freeRefreshes > 0 ? `무료 갱신 (${freeRefreshes})` : '갱신 (은병 50)'}</span>
          </button>
        )}
      </div>

      {/* Instant Purchase Confirmation Pill */}
      {lastPurchased && (
        <div
          key={lastPurchased.id}
          data-testid="shop-purchase-feedback"
          className="mx-3 mb-2 px-3 py-2 rounded-xl bg-gradient-to-r from-[#248732] to-[#1b6b27] border-2 border-[#a8f5b2] text-[#fffdf5] text-[11px] font-black flex items-center justify-between gap-2 shadow-md animate-ks-forge-flash shrink-0"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Check className="w-4 h-4 text-[#ffe68a] shrink-0" />
            <span className="truncate">{lastPurchased.name} 구매 완료! 가방에 지급됨</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-[#134d1c] text-[#ffe68a] text-[9.5px] shrink-0">
            지급 완료
          </span>
        </div>
      )}

      {/* Wooden Merchant Shelf 2-Column Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4">
        <div className="grid grid-cols-2 gap-2.5">
          {offers.map((offer, idx) => {
            const isSold = !!soldMap[offer.uid];
            const isFlashing = flashingUid === offer.uid;
            const itemDef = BAG_ITEM_DEFS[offer.itemId];
            const rf = RARITY_FRAME_STYLE[itemDef?.rarity || 'rare'];
            const bal = getBalance(offer.currency);
            const canAfford = bal >= offer.cost;
            return (
              <div
                key={offer.uid}
                data-testid={`shop-offer-${idx}`}
                className={[
                  'relative ks-card rounded-2xl p-2.5 flex flex-col justify-between gap-2 overflow-hidden border-2 transition-all',
                  isFlashing
                    ? 'animate-ks-forge-flash border-[#ffd95e] ring-2 ring-[#ffe478]'
                    : isSold
                    ? 'border-[#b99b6b] opacity-90'
                    : 'border-[#c8a873]',
                ].join(' ')}
              >
                {/* Iconic Kingshot Discount / Value Ribbon Badge */}
                {offer.ribbon && (
                  <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md ks-ribbon text-[9px] font-black leading-none z-10 shadow flex items-center gap-0.5">
                    <Tag className="w-2.5 h-2.5" />
                    <span>{offer.ribbon}</span>
                  </div>
                )}

                {isSold && (
                  <div
                    data-testid={`shop-sold-badge-${idx}`}
                    className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#248732] border border-[#a8f5b2] text-[8.5px] font-black text-white leading-none z-10 shadow"
                  >
                    구매 완료
                  </div>
                )}

                <div className="flex flex-col items-center text-center pt-4">
                  <div
                    className={`w-13 h-13 rounded-xl border-2 bg-gradient-to-b p-1.5 flex items-center justify-center mb-1.5 ${rf.border} ${rf.bg} ${rf.glow}`}
                  >
                    <BagItemIcon itemId={offer.itemId} alt={offer.name} className="w-9 h-9" />
                  </div>
                  <div className="text-[11.5px] font-black text-[#2d1b0e] leading-tight">{offer.name}</div>
                  <div className="text-[9.5px] font-semibold text-[#63452a] mt-0.5 leading-snug">{offer.desc}</div>
                </div>

                <button
                  type="button"
                  data-testid={`shop-buy-btn-${idx}`}
                  disabled={isSold}
                  onClick={() => {
                    if (!canAfford) {
                      onBuy(offer.itemId, offer.cost, offer.qty, offer.currency);
                      return;
                    }
                    onBuy(offer.itemId, offer.cost, offer.qty, offer.currency);
                    playCoinChime();
                    setSoldMap((prev) => ({ ...prev, [offer.uid]: true }));
                    setFlashingUid(offer.uid);
                    setLastPurchased({ name: offer.name, id: Date.now() });
                    window.setTimeout(() => {
                      setFlashingUid((cur) => (cur === offer.uid ? null : cur));
                    }, 750);
                  }}
                  className={[
                    'w-full min-h-[44px] px-2 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform',
                    isSold
                      ? 'ks-card-inset text-[#5c7848] border border-[#96b882]'
                      : canAfford
                      ? 'ks-btn-green'
                      : 'ks-btn-wood text-[#ffd9c9]',
                  ].join(' ')}
                >
                  {isSold ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#248732]" />
                      <span>구매 완료</span>
                    </>
                  ) : (
                    <>
                      <span>구매</span>
                      <span className="opacity-60">·</span>
                      {offer.currency === 'eunbyeong' && (
                        <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain shrink-0" />
                      )}
                      {offer.currency === 'rice' && (
                        <AssetImg assetKey="icon_rice" alt="미곡" className="w-3.5 h-3.5 object-contain shrink-0" />
                      )}
                      {offer.currency === 'wood' && (
                        <AssetImg assetKey="icon_wood" alt="목재" className="w-3.5 h-3.5 object-contain shrink-0" />
                      )}
                      {offer.currency === 'alliance' && <Crown className="w-3.5 h-3.5 text-[#ffe68a] shrink-0" />}
                      {offer.currency === 'arena' && <Trophy className="w-3.5 h-3.5 text-[#ffe68a] shrink-0" />}
                      <span className="tabular-nums">{formatNum(offer.cost)}</span>
                      {offer.origCost && (
                        <span className="text-[9px] line-through opacity-75 ml-0.5 tabular-nums">
                          {formatNum(offer.origCost)}
                        </span>
                      )}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
