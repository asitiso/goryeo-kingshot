import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, ScrollText, ShieldCheck, Sparkles, Stamp, X } from 'lucide-react';
import { EDICTS } from '../data/gameData';
import type { GameState } from '../types';
import { DecreeEmblemSvg } from './KingshotIcons';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const DecreeModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onIssueEdict: (edictId: string) => void;
}> = ({ state, onClose, onIssueEdict }) => {
  const [now, setNow] = useState(() => Date.now());
  const [stampedId, setStampedId] = useState<string | null>(null);
  const stampTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(t);
      if (stampTimerRef.current) window.clearTimeout(stampTimerRef.current);
    };
  }, []);

  const activeBuffCount = EDICTS.filter(
    (ed) => ed.durationSec > 0 && (state.activeBuffs[ed.buffType] || 0) > now
  ).length;
  const readyCount = EDICTS.filter((ed) => (state.edictCooldowns[ed.id] || 0) <= now).length;

  const handleEnact = (edictId: string) => {
    sound.upgrade();
    onIssueEdict(edictId);
    setStampedId(edictId);
    if (stampTimerRef.current) window.clearTimeout(stampTimerRef.current);
    stampTimerRef.current = window.setTimeout(() => {
      setStampedId(null);
    }, 1150);
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/78 flex items-center justify-center p-2.5 animate-fade-up"
      data-testid="decree-modal"
      onClick={() => {
        sound.tap();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[380px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[88dvh] border-2 border-[#b5813c] shadow-[0_14px_38px_rgba(24,10,2,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#7a4518] to-[#4e290b] border-2 border-[#ffd95e] flex items-center justify-center shadow shrink-0">
              <AssetImg assetKey="ui_edict" alt="영지 교서" className="w-6 h-6 object-contain" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14.5px] font-black text-[#fff3d1] game-outline-sm leading-tight truncate">
                영지 교서 · 5대 칙령
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5 truncate">
                국왕 옥새로 개경 영지 5대 칙령을 즉시 발령하세요
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="decree-close-btn"
            aria-label="닫기"
            className="min-w-[40px] min-h-[40px] rounded-xl ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Summary Strip */}
        <div className="px-3 py-2 bg-gradient-to-r from-[#edd9b1] via-[#f4e5c6] to-[#edd9b1] border-b-2 border-[#c8a368] flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#fff9eb] border border-[#c8a368] text-[10px] font-black text-[#4a290f]">
              <ScrollText className="w-3 h-3 text-[#b56c18]" />
              <span>민심 {Math.round(state.morale)}%</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#fff9eb] border border-[#c8a368] text-[10px] font-black text-[#1d6e3a]">
              <ShieldCheck className="w-3 h-3 text-[#2ea84e]" />
              <span>건강 {Math.round(state.health)}%</span>
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2f753e] border border-[#77d68d] text-[9.5px] font-black text-[#fff7e2] shadow-sm">
              <Sparkles className="w-3 h-3 text-[#ffe27a]" />
              <span>발령 중 {activeBuffCount}종</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5c3614] border border-[#d6a954] text-[9.5px] font-black text-[#ffe7a3] shadow-sm">
              <span>가능 {readyCount}/5</span>
            </span>
          </div>
        </div>

        {/* 5 Kingshot Governor Decree Cards */}
        <div className="p-2.5 overflow-y-auto space-y-2.5 flex-1 bg-gradient-to-b from-[#f8edd5] to-[#edd8b1] no-scrollbar">
          {EDICTS.map((ed, idx) => {
            const buffUntil = ed.durationSec > 0 ? state.activeBuffs[ed.buffType] || 0 : 0;
            const buffLeftSec = Math.max(0, Math.ceil((buffUntil - now) / 1000));
            const isBuffActive = buffLeftSec > 0;

            const cdUntil = state.edictCooldowns[ed.id] || 0;
            const cdLeftSec = Math.max(0, Math.ceil((cdUntil - now) / 1000));
            const onCooldown = cdLeftSec > 0;
            const isStamped = stampedId === ed.id;

            const durationChip =
              ed.durationSec > 0 ? `지속 ${Math.round(ed.durationSec / 60)}분` : '즉시 발효';
            const moraleChip =
              ed.moraleDelta > 0
                ? `민심 +${ed.moraleDelta}%`
                : ed.moraleDelta < 0
                ? `민심 ${ed.moraleDelta}%`
                : null;

            return (
              <div
                key={ed.id}
                data-testid={`decree-card-${ed.id}`}
                className={[
                  'relative rounded-2xl p-2.5 border-2 shadow-sm transition-all overflow-hidden',
                  isBuffActive
                    ? 'bg-gradient-to-br from-[#eefae8] via-[#e4f6dc] to-[#d6efd0] border-[#3d9c52]'
                    : 'bg-gradient-to-b from-[#fffbf0] to-[#f6e8cb] border-[#c8a368]',
                  isStamped ? 'animate-ks-forge-flash border-[#f5b427]' : '',
                ].join(' ')}
              >
                {/* Golden Royal Seal Stamp Overlay on Enact */}
                {isStamped && (
                  <div
                    data-testid="decree-seal-flash"
                    className="pointer-events-none absolute bottom-[58px] right-3 z-20 px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#c92a1d] to-[#8a150c] border-2 border-[#ffe27a] text-[#fff6cf] text-[10px] font-black shadow-[0_4px_14px_rgba(180,30,15,0.65)] flex items-center gap-1 animate-ks-seal-stamp"
                  >
                    <Stamp className="w-3.5 h-3.5 text-[#ffe478]" />
                    <span>옥새 발령!</span>
                  </div>
                )}

                <div className="flex items-start gap-2.5">
                  <div
                    className={[
                      'w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 shadow-inner',
                      isBuffActive
                        ? 'bg-[#d8f3d1] border-[#4ca85a]'
                        : 'bg-[#f4e4c2] border-[#c89b55]',
                    ].join(' ')}
                  >
                    <DecreeEmblemSvg decreeId={ed.id} className="w-8 h-8" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Title + Status Pill */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-baseline gap-1 min-w-0">
                        <h3 className="font-serif-kr text-[13.5px] font-black text-[#381d08] truncate">
                          {ed.name}
                        </h3>
                        <span className="text-[9.5px] font-bold text-[#8a653f] shrink-0">
                          {ed.hanja}
                        </span>
                      </div>

                      {isBuffActive ? (
                        <span
                          data-testid={`decree-status-${ed.id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1f7a38] border border-[#7ce395] text-[9.5px] font-black text-[#f4fff6] shrink-0 tabular-nums shadow-sm"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#b8ffca]" />
                          발령 중 · {formatTimer(buffLeftSec)}
                        </span>
                      ) : onCooldown ? (
                        <span
                          data-testid={`decree-status-${ed.id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e6d1aa] border border-[#b5915b] text-[9.5px] font-black text-[#6d4f2b] shrink-0 tabular-nums"
                        >
                          <Clock className="w-3 h-3" />
                          대기 · {formatTimer(cdLeftSec)}
                        </span>
                      ) : (
                        <span
                          data-testid={`decree-status-${ed.id}`}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#ddf5d7] border border-[#5cb86b] text-[9.5px] font-black text-[#1a6b33] shrink-0"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-[#238a40]" />
                          발령 가능
                        </span>
                      )}
                    </div>

                    <p className="text-[10.5px] font-bold text-[#5e3f21] leading-snug mt-1">
                      {ed.desc}
                    </p>

                    {/* Highlighted Effect Chips */}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-gradient-to-b from-[#fff2c7] to-[#f2d68d] border border-[#cfa047] text-[9.5px] font-black text-[#592e07] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
                        {ed.effectBadge}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-lg bg-[#efe1c2] border border-[#c8a56e] text-[9px] font-black text-[#5e3e1e]">
                        {durationChip}
                      </span>
                      {moraleChip && (
                        <span
                          className={[
                            'px-1.5 py-0.5 rounded-lg border text-[9px] font-black',
                            ed.moraleDelta > 0
                              ? 'bg-[#ddf5e3] border-[#69c281] text-[#176632]'
                              : 'bg-[#fbe3de] border-[#dc887a] text-[#9c2b1d]',
                          ].join(' ')}
                        >
                          {moraleChip}
                        </span>
                      )}
                      <span className="text-[9px] font-bold text-[#876542] ml-auto tabular-nums">
                        재발령 {Math.round(ed.cooldownSec / 60)}분
                      </span>
                    </div>

                    {/* 44px+ Chunky Enact CTA */}
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => handleEnact(ed.id)}
                        disabled={onCooldown}
                        data-testid={`decree-enact-btn-${idx}`}
                        data-edict-id={ed.id}
                        className={[
                          'w-full min-h-[44px] px-3 py-2 rounded-xl text-[12px] font-black flex items-center justify-center gap-1.5 transition-all',
                          onCooldown
                            ? 'bg-[#d9c7a6] border-2 border-[#b59769] text-[#735839] cursor-not-allowed'
                            : 'ks-btn-green cursor-pointer active:scale-[0.98]',
                        ].join(' ')}
                      >
                        <Stamp className="w-4 h-4 shrink-0" />
                        <span>
                          {onCooldown
                            ? `재발령 대기 (${formatTimer(cdLeftSec)})`
                            : `즉시 발령 · ${ed.name}`}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
