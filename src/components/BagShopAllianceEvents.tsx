import React, { useState } from 'react';
import {
  Flame,
  Gift,
  HandHelping,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { BAG_ITEM_DEFS, FOUR_WEEK_EVENT_CYCLE, computeTotalPower, formatNum } from '../data/gameData';
import type { GameState } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

/* ================= BAG VIEW ================= */
export const BagView: React.FC<{ state: GameState; onUseItem: (id: string) => void }> = ({
  state,
  onUseItem,
}) => {
  const entries = Object.entries(BAG_ITEM_DEFS).filter(([id]) => (state.bag[id] || 0) > 0);
  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#c8a873]">
        <div className="flex items-center gap-1.5"><AssetImg assetKey="icon_chest" alt="보물함" className="w-5 h-5 object-contain shrink-0" /><h2 className="font-serif-kr text-sm font-black text-[#7d3f04]">보물 창고 (가방)</h2></div>
        <p className="text-[10px] text-[#63452a]">가속령, 자원 상자, 병법 서책 및 고려청자 보물함</p>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
        {entries.length === 0 ? (
          <div className="text-center text-xs text-[#9b8d77] py-12">보유 중인 아이템이 없습니다.</div>
        ) : (
          entries.map(([id, def]) => (
            <div
              key={id}
              className="ks-panel rounded-xl p-3 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#e7d4ad] border border-[#e6b85c]/40 flex items-center justify-center text-xl shrink-0">
                  {id === 'celadon_box' ? (
                    <AssetImg assetKey="icon_celadon" className="w-8 h-8 object-contain" />
                  ) : (
                    def.icon
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-[#2d1b0e] truncate">{def.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#e6b85c]/20 text-[#944d06] text-[10px] font-black">
                      x{state.bag[id]}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#63452a] mt-0.5">{def.desc}</p>
                </div>
              </div>
              {def.category === 'resource' || def.category === 'special' ? (
                <button
                  onClick={() => onUseItem(id)}
                  className="px-3 py-1.5 rounded-lg ks-btn-gold text-xs shrink-0 cursor-pointer"
                >
                  사용
                </button>
              ) : (
                <span className="text-[10px] font-bold text-[#1b6e5e] shrink-0">자동 연동</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ================= SHOP VIEW ================= */
const SHOP_OFFERS = [
  { id: 'recruit_token', name: '조정 모집령 x1', desc: '객관 고려 명장 등용권', cost: 100, qty: 1, iconKey: 'icon_celadon' },
  { id: 'speedup_1m', name: '파발 가속령 x5', desc: '건설·연구 시간 단축', cost: 80, qty: 5, iconKey: 'icon_eunbyeong' },
  { id: 'xp_book', name: '병법 서책 x10', desc: '영웅 레벨업 경험치 서책', cost: 90, qty: 10, iconKey: 'icon_celadon' },
  { id: 'chest_rice', name: '개경 군량미 상자 x2', desc: '미곡 2,000 즉시 보급', cost: 70, qty: 2, iconKey: 'icon_rice' },
  { id: 'chest_iron', name: '고려 철광 상자 x2', desc: '철광 1,600 즉시 보급', cost: 85, qty: 2, iconKey: 'icon_iron' },
  { id: 'celadon_box', name: '고려 나전칠기 보물함 x1', desc: '은병 + 미곡 + 철광 대보상', cost: 120, qty: 1, iconKey: 'icon_chest' },
];

export const ShopView: React.FC<{
  state: GameState;
  onBuy: (itemId: string, cost: number, qty: number) => void;
}> = ({ state, onBuy }) => {
  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#c8a873] flex items-center justify-between">
        <div>
          <h2 className="font-serif-kr text-sm font-black text-[#7d3f04]">개경 시전 상점</h2>
          <p className="text-[10px] text-[#63452a]">고려 은병(활구)으로 병법서와 보급품을 거래합니다</p>
        </div>
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 border border-[#6bb9a4]/50 text-xs font-black text-[#1b6e5e]">
          <AssetImg assetKey="icon_eunbyeong" className="w-4 h-4" />
          <span>{formatNum(state.resources.eunbyeong)}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-3 grid grid-cols-2 gap-2.5 content-start">
        {SHOP_OFFERS.map((offer) => (
          <div key={offer.id} className="ks-panel rounded-xl p-3 flex flex-col justify-between gap-2">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-[#e7d4ad] border border-[#e6b85c]/40 p-1.5 flex items-center justify-center mb-1.5">
                <AssetImg assetKey={offer.iconKey} className="w-full h-full object-contain" />
              </div>
              <div className="text-xs font-black text-[#2d1b0e]">{offer.name}</div>
              <div className="text-[10px] text-[#63452a] mt-0.5">{offer.desc}</div>
            </div>
            <button
              onClick={() => onBuy(offer.id, offer.cost, offer.qty)}
              className="w-full py-2 rounded-lg ks-btn-gold text-xs flex items-center justify-center gap-1 cursor-pointer"
            >
              <AssetImg assetKey="icon_eunbyeong" className="w-3.5 h-3.5" />
              <span>{offer.cost}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ================= ALLIANCE VIEW ================= */
export const AllianceView: React.FC<{
  state: GameState;
  onAction: (action: 'help' | 'gift' | 'rally', rallyId?: string) => void;
}> = ({ state, onAction }) => {
  const al = state.alliance;
  return (
    <div className="w-full h-full flex flex-col ks-parchment-bg overflow-hidden">
      <div className="px-3.5 py-3 border-b border-[#c8a873] bg-gradient-to-r from-[#1d2e28] to-[#17120d]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl ks-res-pill text-[#ffe478] border border-[#8ae3c8] flex items-center justify-center font-serif-kr font-black text-sm text-[#a9eedb]">
              {al.tag}
            </div>
            <div>
              <div className="text-sm font-black text-[#7d3f04]">
                {al.name} <span className="text-[10px] text-[#1b6e5e]">Lv.{al.level}</span>
              </div>
              <div className="text-[10px] text-[#63452a]">
                맹원 {al.members}/{al.maxMembers} · 연맹 점수 {formatNum(al.points)}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-2 px-2.5 py-1 rounded-lg bg-[#e7d4ad] border border-[#5ca490]/35 text-[10px] font-bold text-[#9be8d2] flex items-center gap-1">
          <Shield className="w-3 h-3" />
          영토 버프: {al.territoryBuff}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onAction('help')}
            className="p-3 rounded-xl ks-btn-celadon flex flex-col items-center gap-1 cursor-pointer"
          >
            <HandHelping className="w-5 h-5" />
            <span className="text-xs font-black">연맹 지원 ({al.helpsAvailable})</span>
            <span className="text-[9px] opacity-90">은병 +30 · 점수 +100</span>
          </button>
          <button
            onClick={() => onAction('gift')}
            className="p-3 rounded-xl ks-btn-gold flex flex-col items-center gap-1 cursor-pointer"
          >
            <AssetImg assetKey="icon_chest" alt="연맹 선물" className="w-6 h-6 object-contain drop-shadow" />
            <span className="text-xs font-black">연맹 선물 ({al.giftsAvailable})</span>
            <span className="text-[9px] opacity-90">자원 + 가속령 수령</span>
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black text-[#7d3f04] flex items-center gap-1">
            <Users className="w-4 h-4 text-[#944d06]" />
            진행 중인 연맹 집결 (Rally)
          </h3>
          {al.rallies.map((r) => (
            <div key={r.id} className="ks-panel rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-black text-[#2d1b0e] truncate">{r.target}</div>
                <div className="text-[10px] text-[#63452a]">
                  집결장: {r.leader} · 총 전투력 {formatNum(r.power)}
                </div>
              </div>
              <button
                disabled={r.joined}
                onClick={() => onAction('rally', r.id)}
                className={`px-3 py-2 rounded-lg text-xs font-black shrink-0 cursor-pointer ${
                  r.joined ? 'bg-[#2a4a3d] text-[#a9eedb]' : 'ks-btn-red'
                }`}
              >
                {r.joined ? '참전 완료' : '집결 합류'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ================= EVENTS MODAL ================= */
export const EventsModal: React.FC<{
  state: GameState;
  initialTab: 'tiger' | 'waegu' | 'login' | 'calendar';
  onClose: () => void;
  onAttackTiger: (dmg: number) => void;
  onStartTigerDefense: () => void;
  onStartWaeguDefense: () => void;
  onClaimLogin: (day: number) => void;
  onOpenCastleBattle: () => void;
  onOpenAlliance: () => void;
}> = ({ state, initialTab, onClose, onAttackTiger, onStartTigerDefense, onStartWaeguDefense, onClaimLogin, onOpenCastleBattle, onOpenAlliance }) => {
  const [tab, setTab] = useState<'tiger' | 'waegu' | 'login' | 'calendar'>(initialTab);
  const power = computeTotalPower(state);

  return (
    <div className="absolute inset-0 z-50 bg-[#261408]/75 flex items-center justify-center p-3 animate-fade-up">
      <div className="w-full max-w-[400px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[82dvh]">
        <div className="px-4 py-3 bg-[#e7d4ad] border-b border-[#e6b85c]/40 flex items-center justify-between">
          <div className="flex items-center gap-2 font-serif-kr text-base font-black text-[#7d3f04]">
            <AssetImg assetKey="ui_event_castle" alt="이벤트" className="w-6 h-6 object-contain" />
            <span>고려 특별 이벤트</span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#e7d4ad] flex items-center justify-center text-[#d9ccb2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 p-2 bg-[#f0e0be] border-b border-[#c8a873]">
          {[
            { id: 'tiger', label: '호랑이', icon: 'ui_event_tiger' },
            { id: 'waegu', label: '왜구', icon: 'ui_event_waegu' },
            { id: 'calendar', label: '4주 일정', icon: 'ui_event_castle' },
            { id: 'login', label: '7일 출석', icon: 'icon_chest' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                sound.tap();
                setTab(t.id as 'tiger' | 'waegu' | 'login' | 'calendar');
              }}
              className={`py-1.5 px-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                tab === t.id ? 'ks-btn-gold' : 'bg-[#e7d4ad] text-[#6e4d2e]'
              }`}
            >
              <AssetImg assetKey={t.icon} alt={t.label} className="w-4 h-4 object-contain shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4 overflow-y-auto no-scrollbar space-y-3">
          {tab === 'tiger' && (
            <div className="text-center space-y-3">
              <div className="w-28 h-28 mx-auto rounded-2xl bg-[#361611] border-2 border-[#ff8966] p-1.5 flex items-center justify-center shadow-[0_0_20px_rgba(255,123,84,0.35)]">
                <AssetImg assetKey="unit_boss_tiger" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-serif-kr text-base font-black text-[#7d3f04]">백두산 대호 토벌전</h3>
                <p className="text-xs text-[#63452a] mt-1">
                  킹샷의 &apos;곰 사냥(Bear Hunt)&apos; 고려 버전! 전군 화력으로 누적 피해 보상을 획득하세요.
                </p>
              </div>
              <div className="rounded-xl bg-[#e7d4ad] border border-[#c8a873] p-3 flex justify-around text-xs">
                <div>
                  <div className="text-[#6e4d2e]">누적 피해</div>
                  <div className="font-black text-[#ffcf6e]">{formatNum(state.events.tigerBossDamage)}</div>
                </div>
                <div>
                  <div className="text-[#6e4d2e]">남은 도전</div>
                  <div className="font-black text-[#1b6e5e]">{state.events.tigerAttemptsLeft} / 3</div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  disabled={state.events.tigerAttemptsLeft < 1}
                  onClick={() => {
                    sound.drum();
                    onClose();
                    onStartTigerDefense();
                  }}
                  className="w-full py-3 rounded-xl ks-btn-red text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Swords className="w-4 h-4" />
                  <span>백두산 대호 실시간 사냥 출격! (30초 보스전)</span>
                </button>
                <button
                  disabled={state.events.tigerAttemptsLeft < 1}
                  onClick={() => onAttackTiger(Math.round(power * (0.9 + Math.random() * 0.35)))}
                  className="w-full py-2 rounded-xl ks-card border border-[#e6b85c]/45 text-[11px] font-bold text-[#7d3f04] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Flame className="w-3.5 h-3.5 text-[#ff7b54]" />
                  <span>빠른 일제 사격 (은병 +80, 미곡 +800)</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'waegu' && (
            <div className="text-center space-y-3">
              <div className="w-28 h-28 mx-auto rounded-2xl bg-[#2a1714] border-2 border-[#e85d4c] p-1.5 flex items-center justify-center shadow-[0_0_20px_rgba(232,93,76,0.35)]">
                <AssetImg assetKey="unit_enemy_waegu" className="w-full h-full object-contain" />
              </div>
              <h3 className="font-serif-kr text-base font-black text-[#7d3f04]">왜구의 보복 (성채 방어)</h3>
              <p className="text-xs text-[#63452a]">
                킹샷의 &apos;바이킹의 복수&apos; 고려 버전! 남해에서 쳐들어온 왜구 약탈대를 성문에서 격퇴하세요.
              </p>
              <button
                onClick={() => {
                  sound.drum();
                  onClose();
                  onStartWaeguDefense();
                }}
                className="w-full py-3 rounded-xl ks-btn-gold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>왜구 격퇴 방어전 즉시 출격!</span>
              </button>
            </div>
          )}

          {tab === 'calendar' && (
            <div className="space-y-2.5">
              <div className="text-center">
                <h3 className="font-serif-kr text-sm font-black text-[#7d3f04]">고려 4주 순환 이벤트 캘린더</h3>
                <p className="text-[11px] text-[#63452a] mt-0.5">
                  킹샷 4주 사이클 1:1 반영 · 매주 새로운 연맹·서버 대항전이 열립니다.
                </p>
              </div>
              {FOUR_WEEK_EVENT_CYCLE.map((evItem) => (
                <div
                  key={evItem.week}
                  className={`rounded-xl p-2.5 border space-y-1.5 ${
                    evItem.active
                      ? 'bg-gradient-to-br from-[#351a14] via-[#211b14] to-[#132922] border-[#f0c96e]/75 shadow-lg'
                      : 'bg-[#ecdbb7] border-[#c8a873]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${
                          evItem.active
                            ? 'bg-[#f0c96e] text-[#2a1905]'
                            : 'bg-[#dec697] text-[#7d3f04]'
                        }`}
                      >
                        {evItem.badge}
                      </span>
                      <span className="text-xs font-black text-white truncate">{evItem.title}</span>
                    </div>
                    <span className="text-[9px] text-[#1b6e5e] font-bold shrink-0">{evItem.days}</span>
                  </div>
                  <div className="text-[10px] text-[#63452a] leading-relaxed">{evItem.desc}</div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap gap-1">
                      {evItem.rewards.map((rw) => (
                        <span
                          key={rw}
                          className="px-1.5 py-0.5 rounded bg-[#e7d4ad] border border-[#c8a873] text-[9px] text-[#7d3f04] font-bold"
                        >
                          {rw}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        sound.tap();
                        if (evItem.actionKey === 'tiger') setTab('tiger');
                        else if (evItem.actionKey === 'waegu') setTab('waegu');
                        else if (evItem.actionKey === 'alliance') {
                          onClose();
                          onOpenAlliance();
                        } else if (evItem.actionKey === 'castle') {
                          onClose();
                          onOpenCastleBattle();
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 cursor-pointer ${
                        evItem.active ? 'ks-btn-red' : 'ks-btn-gold'
                      }`}
                    >
                      {evItem.actionLabel}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'login' && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#63452a] text-center mb-2">
                매일 개경 성채에 출석하고 고려청자·은병·모집령을 받으세요!
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const claimed = state.events.loginDayClaimed >= day;
                  const canClaim = state.events.loginDayClaimed + 1 === day;
                  return (
                    <button
                      key={day}
                      disabled={!canClaim}
                      onClick={() => onClaimLogin(day)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        claimed
                          ? 'bg-[#192b24] border-[#5ca490]/50 opacity-70'
                          : canClaim
                          ? 'ks-btn-gold'
                          : 'bg-[#e7d4ad] border-[#45392a] opacity-65'
                      } ${day === 7 ? 'col-span-2 text-center' : ''}`}
                    >
                      <div className="text-xs font-black">
                        {day}일차 {claimed ? '✓ 수령 완료' : canClaim ? '🎁 지금 수령!' : ''}
                      </div>
                      <div className="text-[10px] opacity-90">은병 +{day * 80} · 모집령 +1</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
