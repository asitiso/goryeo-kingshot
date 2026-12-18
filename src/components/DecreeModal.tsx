import React, { useEffect, useState } from 'react';
import { Clock, ScrollText, ShieldCheck, Sparkles, X } from 'lucide-react';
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

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const activeBuffCount = EDICTS.filter(
    (ed) => ed.durationSec > 0 && (state.activeBuffs[ed.buffType] || 0) > now
  ).length;

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1f1006]/75 flex items-center justify-center p-2.5 animate-fade-up"
      data-testid="decree-modal"
      onClick={() => {
        sound.tap();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[376px] ks-panel rounded-2xl overflow-hidden flex flex-col max-h-[86dvh] border-2 border-[#a87539]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="px-3.5 py-2.5 ks-wood-bar rounded-none border-x-0 border-t-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#6b3c14] border border-[#ffd95e] flex items-center justify-center shadow">
              <AssetImg assetKey="ui_edict" alt="영지 교서" className="w-6 h-6 object-contain" />
            </div>
            <div>
              <h2 className="font-serif-kr text-sm font-black text-[#fff3d1] game-outline-sm leading-tight">
                영지 교서 · 5대 칙령
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] leading-none mt-0.5">
                성주의 칙령으로 개경 영지를 즉각 통솔하세요
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="decree-close-btn"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center text-[#fff3d1] cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Summary Strip */}
        <div className="px-3 py-2 bg-[#ebd6ad] border-b-2 border-[#c8a368] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#fff8e8] border border-[#c8a368] text-[10px] font-black text-[#4a290f]">
              <ScrollText className="w-3 h-3 text-[#b56c18]" />
              <span>민심 {Math.round(state.morale)}%</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#fff8e8] border border-[#c8a368] text-[10px] font-black text-[#1d6e3a]">
              <ShieldCheck className="w-3 h-3 text-[#2ea84e]" />
              <span>건강 {Math.round(state.health)}%</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3a7c45] text-[9.5px] font-black text-[#fff7e2] shadow-sm">
            <Sparkles className="w-3 h-3 text-[#ffe27a]" />
            <span>적용 중 {activeBuffCount}종</span>
          </span>
        </div>

        {/* 5 Kingshot Governor Decree Cards */}
        <div className="p-2.5 overflow-y-auto space-y-2 flex-1 bg-[#f7ebd2]">
          {EDICTS.map((ed) => {
            const buffUntil = ed.durationSec > 0 ? state.activeBuffs[ed.buffType] || 0 : 0;
            const buffLeftSec = Math.max(0, Math.ceil((buffUntil - now) / 1000));
            const isBuffActive = buffLeftSec > 0;

            const cdUntil = state.edictCooldowns[ed.id] || 0;
            const cdLeftSec = Math.max(0, Math.ceil((cdUntil - now) / 1000));
            const onCooldown = cdLeftSec > 0;

            return (
              <div
                key={ed.id}
                data-testid={`decree-card-${ed.id}`}
                className={`rounded-2xl p-2.5 border-2 shadow-sm transition-all ${
                  isBuffActive
                    ? 'bg-gradient-to-br from-[#eefae8] to-[#dff3d6] border-[#4ca85a]'
                    : 'bg-[#fff9eb] border-[#c8a368]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="shrink-0 drop-shadow">
                    <DecreeEmblemSvg decreeId={ed.id} className="w-12 h-12" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="text-[13px] font-black text-[#3b200a] leading-tight truncate">
                          {ed.name}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded-md bg-[#ead6ad] border border-[#c8a368] text-[9px] font-black text-[#6e4014] shrink-0">
                          {ed.subtitle}
                        </span>
                      </div>
                      {isBuffActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2ea84e] text-[9.5px] font-black text-white shadow-sm shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>적용 중 · {formatTimer(buffLeftSec)}</span>
                        </span>
                      ) : onCooldown ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#d98a1c] text-[9.5px] font-black text-white shadow-sm shrink-0">
                          <Clock className="w-2.5 h-2.5" />
                          <span>대기 · {formatTimer(cdLeftSec)}</span>
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#e3f4df] border border-[#84c98b] text-[9px] font-black text-[#1d6e3a] shrink-0">
                          발포 가능
                        </span>
                      )}
                    </div>

                    <p className="text-[10.5px] font-bold text-[#614225] leading-snug mt-1">
                      {ed.desc}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-lg bg-[#f3e2bc] border border-[#d4ae6d] text-[9.5px] font-black text-[#5c320d]">
                          {ed.effectBadge}
                        </span>
                        <span className="text-[9px] font-bold text-[#876542]">
                          재발포 {Math.round(ed.cooldownSec / 60)}분
                        </span>
                      </div>

                      <button
                        onClick={() => onIssueEdict(ed.id)}
                        disabled={onCooldown}
                        data-testid={`decree-issue-${ed.id}`}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 transition-all ${
                          onCooldown
                            ? 'bg-[#d8c4a0] border border-[#b59769] text-[#7c6142] cursor-not-allowed'
                            : 'ks-btn-green cursor-pointer active:scale-95'
                        }`}
                      >
                        {onCooldown ? `대기 ${formatTimer(cdLeftSec)}` : '교서 발포'}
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
