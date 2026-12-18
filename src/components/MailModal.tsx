import React, { useState } from 'react';
import {
  CheckCheck,
  Gift,
  Mail,
  MailOpen,
  ShieldCheck,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { HEROES, formatNum } from '../data/gameData';
import type { GameState, MailCategory, MailEntry, MailReward } from '../types';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

function formatRelativeTime(ts: number): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  return `${Math.floor(diffHr / 24)}일 전`;
}

function renderRewardPills(rw?: MailReward) {
  if (!rw) return null;
  const items: { key: string; icon?: string; label: string }[] = [];
  if (rw.eunbyeong) items.push({ key: 'eun', icon: 'icon_eunbyeong', label: `은병 ${formatNum(rw.eunbyeong)}` });
  if (rw.rice) items.push({ key: 'rice', icon: 'icon_rice', label: `미곡 ${formatNum(rw.rice)}` });
  if (rw.wood) items.push({ key: 'wood', icon: 'icon_wood', label: `목재 ${formatNum(rw.wood)}` });
  if (rw.stone) items.push({ key: 'stone', icon: 'icon_stone', label: `석재 ${formatNum(rw.stone)}` });
  if (rw.iron) items.push({ key: 'iron', icon: 'icon_iron', label: `철광 ${formatNum(rw.iron)}` });
  if (rw.speedups) items.push({ key: 'spd', label: `⚡가속령 x${rw.speedups}` });
  if (rw.xpBooks) items.push({ key: 'xp', label: `📜서책 x${rw.xpBooks}` });
  if (rw.recruitTokens) items.push({ key: 'rec', label: `🎖️모집령 x${rw.recruitTokens}` });
  if (rw.vipPoints) items.push({ key: 'vip', label: `👑VIP +${rw.vipPoints}` });
  if (rw.alliancePoints) items.push({ key: 'ally', label: `🛡️연맹주화 +${rw.alliancePoints}` });

  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {items.map((it) => (
        <span
          key={it.key}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#ead6ad] border border-[#c8a368] text-[9.5px] font-black text-[#4a290f]"
        >
          {it.icon && <AssetImg assetKey={it.icon} alt={it.label} className="w-3 h-3 object-contain" />}
          <span>{it.label}</span>
        </span>
      ))}
    </div>
  );
}

export const MailModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onMarkRead: (mailId: string) => void;
  onClaimMail: (mailId: string) => void;
  onClaimAll: () => void;
}> = ({ state, onClose, onMarkRead, onClaimMail, onClaimAll }) => {
  const [tab, setTab] = useState<MailCategory>('battle');
  const mails: MailEntry[] = state.mails || [];

  const filtered = mails.filter((m) => m.category === tab);
  const countUnread = (cat: MailCategory) =>
    mails.filter((m) => m.category === cat && (!m.read || (!m.claimed && m.rewards))).length;
  const totalClaimable = mails.filter((m) => !m.claimed && m.rewards).length;

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/75 flex items-center justify-center p-2.5 animate-fade-up"
      data-testid="mail-modal"
    >
      <div className="w-full max-w-[376px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[85dvh] border-2 border-[#a87539]">
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#6b3c14] border border-[#ffd95e] flex items-center justify-center shadow">
              <Mail className="w-4 h-4 text-[#ffd95e]" />
            </div>
            <div>
              <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm leading-tight">
                서신함 · 전투 보고서
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5">
                미수령 첨부 보상 {totalClaimable}건
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="mail-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Mail Tabs: 시스템 / 전투 보고서 / 연맹 서신 */}
        <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#ebd6ad] border-b-2 border-[#c8a368]">
          {[
            { id: 'system' as const, label: '시스템', icon: Gift },
            { id: 'battle' as const, label: '전투 보고서', icon: Swords },
            { id: 'alliance' as const, label: '연맹 서신', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            const badge = countUnread(t.id);
            return (
              <button
                key={t.id}
                onClick={() => {
                  sound.tap();
                  setTab(t.id);
                }}
                data-testid={`mail-tab-${t.id}`}
                className={`relative py-2 px-1.5 rounded-xl flex items-center justify-center gap-1 text-[11px] font-black cursor-pointer transition-all active:scale-95 ${
                  active
                    ? 'ks-btn-gold shadow-md'
                    : 'bg-[#f6ead0] border border-[#c8a368] text-[#5c3a1e]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
                {badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#e0382e] text-white text-[9px] font-black leading-tight">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mail List */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-2 ks-parchment-bg">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs font-bold text-[#8c7051]">
              도착한 서신이 없습니다.
            </div>
          ) : (
            filtered.map((m) => {
              const canClaim = !m.claimed && Boolean(m.rewards);
              return (
                <div
                  key={m.id}
                  onClick={() => !m.read && onMarkRead(m.id)}
                  className={`rounded-2xl p-2.5 border-2 transition-all ${
                    !m.read || canClaim
                      ? 'bg-[#fff7e2] border-[#d49c46] shadow-sm'
                      : 'bg-[#f2e4c6] border-[#cfb07a] opacity-90'
                  }`}
                >
                  {/* Battle Report Win/Loss Banner */}
                  {m.battle && (
                    <div
                      className={`mb-2 px-2.5 py-1.5 rounded-xl flex items-center justify-between border ${
                        m.battle.result === 'victory'
                          ? 'bg-gradient-to-r from-[#1d5e31] via-[#277a40] to-[#1a522a] border-[#79e08c] text-white'
                          : 'bg-gradient-to-r from-[#6e1c1c] to-[#4a1111] border-[#ff867c] text-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#ffd95e]" />
                        <span className="text-[11px] font-black game-outline-sm">
                          {m.battle.result === 'victory' ? '전투 승리!' : '방어 패배'}
                        </span>
                        {m.battle.waveOrStage && (
                          <span className="px-1.5 py-0.2 rounded bg-black/35 text-[9px] font-bold text-[#ffe699]">
                            {m.battle.waveOrStage}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-black text-[#ffe699]">
                        적 처치 {m.battle.enemiesKilled}명
                      </span>
                    </div>
                  )}

                  {/* Title & Meta */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        {m.read ? (
                          <MailOpen className="w-4 h-4 text-[#8f6c44]" />
                        ) : (
                          <Mail className="w-4 h-4 text-[#c9590e]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-black text-[#3b200a] leading-snug">
                          {m.title}
                        </div>
                        <div className="text-[9.5px] font-bold text-[#85623d] mt-0.5">
                          {m.sender} · {formatRelativeTime(m.createdAt)}
                        </div>
                      </div>
                    </div>

                    {canClaim ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onClaimMail(m.id);
                        }}
                        className="px-2.5 py-1 rounded-lg ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer active:scale-95"
                      >
                        수령
                      </button>
                    ) : m.rewards ? (
                      <span className="px-2 py-0.5 rounded-md bg-[#dcead1] text-[#287035] text-[9px] font-black shrink-0">
                        수령 완료
                      </span>
                    ) : null}
                  </div>

                  {/* Body */}
                  <p className="text-[10.5px] text-[#593a1e] leading-relaxed mt-1.5">
                    {m.body}
                  </p>

                  {/* Participating Hero Portraits for Battle Reports */}
                  {m.battle && m.battle.heroes.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-[#dec494]">
                      <span className="text-[9.5px] font-black text-[#7a542e]">출전 영웅:</span>
                      <div className="flex items-center gap-1">
                        {m.battle.heroes.slice(0, 4).map((hid) => {
                          const def = HEROES[hid];
                          if (!def) return null;
                          return (
                            <div
                              key={hid}
                              className="w-6 h-6 rounded-full overflow-hidden border border-[#a87539] bg-[#3b200a]"
                              title={def.name}
                            >
                              <AssetImg assetKey={def.assetKey} alt={def.name} className="w-full h-full object-cover" />
                            </div>
                          );
                        })}
                      </div>
                      <span className="ml-auto text-[9px] font-bold text-[#85623d]">
                        {m.battle.location}
                      </span>
                    </div>
                  )}

                  {/* Reward Pills */}
                  {renderRewardPills(m.rewards)}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Sticky Chunky Emerald Claim-All Bar */}
        <div className="p-2.5 bg-[#ebd6ad] border-t-2 border-[#c8a368]">
          <button
            onClick={onClaimAll}
            data-testid="mail-claim-all-btn"
            className="w-full py-2.5 rounded-xl ks-btn-green text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <CheckCheck className="w-4 h-4" />
            <span>
              모두 읽기 · 일괄 수령{totalClaimable > 0 ? ` (${totalClaimable}건)` : ''}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
