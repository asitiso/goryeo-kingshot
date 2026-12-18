import React, { useEffect, useState } from 'react';
import { Crown, RefreshCw, Shield, Trophy } from 'lucide-react';
import { formatNum } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

type ShopTab = 'daily' | 'alliance' | 'arena' | 'vip';
type ShopCurrency = 'eunbyeong' | 'alliance' | 'arena';

interface ShopOffer {
  uid: string;
  itemId: string;
  name: string;
  desc: string;
  qty: number;
  cost: number;
  origCost?: number;
  currency: ShopCurrency;
  iconKey: string;
  ribbon?: string;
  minVip?: number;
}

const SHOP_CATALOG: Record<ShopTab, ShopOffer[]> = {
  daily: [
    { uid: 'd1', itemId: 'recruit_token', name: '조정 모집령 ×1', desc: '객관 고려 명장 등용권', qty: 1, cost: 60, origCost: 120, currency: 'eunbyeong', iconKey: 'icon_chest', ribbon: '-50%' },
    { uid: 'd2', itemId: 'speedup_5m', name: '금패 가속령(5분) ×2', desc: '건설·연구 10분 단축', qty: 2, cost: 75, origCost: 110, currency: 'eunbyeong', iconKey: 'icon_eunbyeong', ribbon: '인기' },
    { uid: 'd3', itemId: 'xp_book', name: '병법 서책 ×10', desc: '영웅 경험치 대량 주입', qty: 10, cost: 65, origCost: 100, currency: 'eunbyeong', iconKey: 'icon_celadon', ribbon: '-35%' },
    { uid: 'd4', itemId: 'chest_rice', name: '군량미 상자 ×2', desc: '미곡 2,000 즉시 보급', qty: 2, cost: 50, origCost: 80, currency: 'eunbyeong', iconKey: 'icon_rice', ribbon: '-38%' },
    { uid: 'd5', itemId: 'chest_iron', name: '고려 철광 상자 ×2', desc: '철광 1,600 즉시 보급', qty: 2, cost: 60, origCost: 90, currency: 'eunbyeong', iconKey: 'icon_iron' },
    { uid: 'd6', itemId: 'celadon_box', name: '고려청자 보물함 ×1', desc: '은병+미곡+철광 대보상', qty: 1, cost: 110, origCost: 160, currency: 'eunbyeong', iconKey: 'icon_celadon', ribbon: '특가' },
  ],
  alliance: [
    { uid: 'a1', itemId: 'speedup_1m', name: '파발 가속령 ×5', desc: '연맹원 건설 가속 지원', qty: 5, cost: 300, origCost: 500, currency: 'alliance', iconKey: 'icon_eunbyeong', ribbon: '-40%' },
    { uid: 'a2', itemId: 'recruit_token', name: '조정 모집령 ×2', desc: '연맹 공훈 명장 등용', qty: 2, cost: 600, currency: 'alliance', iconKey: 'icon_chest', ribbon: '인기' },
    { uid: 'a3', itemId: 'chest_wood', name: '송악 목재 상자 ×3', desc: '목재 3,000 즉시 보급', qty: 3, cost: 350, currency: 'alliance', iconKey: 'icon_wood' },
    { uid: 'a4', itemId: 'chest_stone', name: '화강암 석재 상자 ×3', desc: '석재 2,400 즉시 보급', qty: 3, cost: 350, currency: 'alliance', iconKey: 'icon_stone' },
  ],
  arena: [
    { uid: 'ar1', itemId: 'xp_book', name: '병법 서책 ×15', desc: '정예 영웅 특훈 서책', qty: 15, cost: 250, origCost: 400, currency: 'arena', iconKey: 'icon_celadon', ribbon: '-38%' },
    { uid: 'ar2', itemId: 'celadon_box', name: '고려청자 보물함 ×1', desc: '경기장 명예 보상함', qty: 1, cost: 400, currency: 'arena', iconKey: 'icon_celadon', ribbon: '인기' },
    { uid: 'ar3', itemId: 'speedup_5m', name: '금패 가속령(5분) ×3', desc: '훈련·건설 15분 단축', qty: 3, cost: 320, currency: 'arena', iconKey: 'icon_eunbyeong' },
    { uid: 'ar4', itemId: 'chest_iron', name: '고려 철광 상자 ×3', desc: '철광 2,400 즉시 보급', qty: 3, cost: 280, currency: 'arena', iconKey: 'icon_iron' },
  ],
  vip: [
    { uid: 'v1', itemId: 'recruit_token', name: '조정 모집령 ×3', desc: 'VIP 전용 대할인 모집령', qty: 3, cost: 140, origCost: 300, currency: 'eunbyeong', iconKey: 'icon_chest', ribbon: '-53%', minVip: 1 },
    { uid: 'v2', itemId: 'speedup_5m', name: '금패 가속령(5분) ×5', desc: 'VIP 2+ 초고속 건설팩', qty: 5, cost: 120, origCost: 250, currency: 'eunbyeong', iconKey: 'icon_eunbyeong', ribbon: '-52%', minVip: 2 },
    { uid: 'v3', itemId: 'celadon_box', name: '고려청자 보물함 ×2', desc: 'VIP 3+ 왕실 보물함', qty: 2, cost: 180, origCost: 360, currency: 'eunbyeong', iconKey: 'icon_celadon', ribbon: '-50%', minVip: 3 },
    { uid: 'v4', itemId: 'xp_book', name: '병법 서책 ×25', desc: 'VIP 2+ 명장 육성 패키지', qty: 25, cost: 130, origCost: 260, currency: 'eunbyeong', iconKey: 'icon_celadon', ribbon: '-50%', minVip: 2 },
  ],
};

export const ShopView: React.FC<{
  state: GameState;
  onBuy: (itemId: string, cost: number, qty: number, currency: ShopCurrency) => void;
  onShowToast?: (msg: string) => void;
}> = ({ state, onBuy, onShowToast }) => {
  const [tab, setTab] = useState<ShopTab>('daily');
  const [soldMap, setSoldMap] = useState<Record<string, boolean>>({});
  const [remainSec, setRemainSec] = useState(5 * 3600 + 42 * 60 + 18);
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

  const activeCurrency: ShopCurrency =
    tab === 'alliance' ? 'alliance' : tab === 'arena' ? 'arena' : 'eunbyeong';

  const activeBalance =
    activeCurrency === 'alliance'
      ? state.alliance.points
      : activeCurrency === 'arena'
      ? state.arenaPoints
      : state.resources.eunbyeong;

  const handleRefresh = () => {
    sound.upgrade();
    setSoldMap({});
    if (freeRefreshes > 0) {
      setFreeRefreshes((n) => n - 1);
      onShowToast?.('시전 상점 진열 상품을 무료로 갱신했습니다!');
    } else {
      onShowToast?.('상점 상품이 새로 진열되었습니다!');
    }
  };

  const offers = SHOP_CATALOG[tab];

  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      {/* Kingshot Striped Merchant Awning + Carved Wood Signboard */}
      <div className="shrink-0">
        {/* Scalloped Red & Cream Awning Stripes */}
        <div className="h-3.5 w-full flex overflow-hidden border-b-2 border-[#4d1c10]">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className={[
                'flex-1 h-full rounded-b-md shadow-sm',
                i % 2 === 0 ? 'bg-gradient-to-b from-[#d93f32] to-[#a82218]' : 'bg-gradient-to-b from-[#fff5dc] to-[#e6cfa3]',
              ].join(' ')}
            />
          ))}
        </div>

        <div className="ks-wood-header px-3.5 py-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm leading-tight">
              개경 시전 상점
            </h2>
            <p className="text-[10px] font-bold text-[#e6cfa3]">은병 · 연맹 주화 · 경기장 훈장 특가 거래소</p>
          </div>

          {/* Active Currency Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full ks-res-pill shrink-0">
            {activeCurrency === 'eunbyeong' && (
              <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-4 h-4 object-contain" />
            )}
            {activeCurrency === 'alliance' && <Crown className="w-3.5 h-3.5 text-[#ffd95e]" />}
            {activeCurrency === 'arena' && <Trophy className="w-3.5 h-3.5 text-[#ffd95e]" />}
            <span className="text-[11.5px] font-black text-[#ffe68a] game-outline-sm tabular-nums">
              {formatNum(activeBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Shop Tabs */}
      <div className="px-3 pt-2 pb-1.5 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl ks-card-inset">
          {(
            [
              { id: 'daily', label: '일일 상점' },
              { id: 'alliance', label: '맹약 상점' },
              { id: 'arena', label: '경기장' },
              { id: 'vip', label: 'VIP 상점' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                sound.tap();
                setTab(t.id);
              }}
              className={[
                'py-1.5 px-1 rounded-lg text-[10.5px] font-black transition-all cursor-pointer truncate',
                tab === t.id ? 'ks-btn-gold text-[#361c04]' : 'text-[#63452a] hover:bg-[#f6ecd6]/60',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Refresh Countdown + Free Refresh Bar */}
      <div className="px-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#63452a]">
          <span>상품 갱신까지</span>
          <span className="px-1.5 py-0.5 rounded bg-[#e7d4ad] border border-[#c8a873] text-[#7d3f04] font-black tabular-nums">
            {hh}:{mm}:{ss}
          </span>
        </div>
        <button
          onClick={handleRefresh}
          className="px-2.5 py-1 rounded-lg ks-btn-wood text-[10.5px] flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>{freeRefreshes > 0 ? '무료 갱신 (1)' : '즉시 갱신'}</span>
        </button>
      </div>

      {/* Wooden Merchant Shelf 2-Column Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4">
        <div className="grid grid-cols-2 gap-2.5">
          {offers.map((offer) => {
            const isSold = !!soldMap[offer.uid];
            const vipLocked = offer.minVip !== undefined && state.vipLevel < offer.minVip;
            return (
              <div
                key={offer.uid}
                className="relative ks-card rounded-2xl p-2.5 flex flex-col justify-between gap-2 overflow-hidden"
              >
                {/* Discount Ribbon Tag */}
                {offer.ribbon && (
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md ks-ribbon text-[9px] font-black leading-none z-10">
                    {offer.ribbon}
                  </div>
                )}
                {offer.minVip && (
                  <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#4a2b13] border border-[#ffd95e] text-[8.5px] font-black text-[#ffe078] leading-none z-10">
                    VIP {offer.minVip}+
                  </div>
                )}

                <div className="flex flex-col items-center text-center pt-3">
                  <div className="w-13 h-13 rounded-xl bg-gradient-to-b from-[#fff5dc] to-[#e6cfa3] border-2 border-[#b58246] p-1.5 flex items-center justify-center mb-1.5 shadow-inner">
                    <AssetImg assetKey={offer.iconKey} alt={offer.name} className="w-9 h-9 object-contain drop-shadow" />
                  </div>
                  <div className="text-[11.5px] font-black text-[#2d1b0e] leading-tight">{offer.name}</div>
                  <div className="text-[9.5px] font-semibold text-[#63452a] mt-0.5 leading-snug">{offer.desc}</div>
                </div>

                <button
                  disabled={isSold || vipLocked}
                  onClick={() => {
                    if (activeBalance >= offer.cost) {
                      setSoldMap((prev) => ({ ...prev, [offer.uid]: true }));
                    }
                    onBuy(offer.itemId, offer.cost, offer.qty, offer.currency);
                  }}
                  className={[
                    'w-full py-1.5 rounded-xl text-[11.5px] flex items-center justify-center gap-1 cursor-pointer',
                    isSold || vipLocked ? 'ks-card-inset text-[#8c7253] font-bold' : 'ks-btn-green',
                  ].join(' ')}
                >
                  {isSold ? (
                    <span>구매 완료</span>
                  ) : vipLocked ? (
                    <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> VIP {offer.minVip} 필요</span>
                  ) : (
                    <>
                      {offer.currency === 'eunbyeong' && (
                        <AssetImg assetKey="icon_eunbyeong" alt="은병" className="w-3.5 h-3.5 object-contain" />
                      )}
                      {offer.currency === 'alliance' && <Crown className="w-3.5 h-3.5 text-[#ffe68a]" />}
                      {offer.currency === 'arena' && <Trophy className="w-3.5 h-3.5 text-[#ffe68a]" />}
                      <span>{offer.cost}</span>
                      {offer.origCost && (
                        <span className="text-[9.5px] line-through opacity-75 ml-0.5">{offer.origCost}</span>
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