import React from 'react';
import { Play, Shield, Sparkles, Swords } from 'lucide-react';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TitleScreenProps {
  onStart: () => void;
  hasSave: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, hasSave }) => {
  const handleStart = () => {
    sound.victory();
    onStart();
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#2b1a0d]">
      {/* Fullscreen Sunlit Kingdom Rush Goryeo Key Art */}
      <AssetImg
        assetKey="title_key_art"
        alt="고려 킹샷 타이틀"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />

      {/* Warm sunlit vignette — bright in the middle, warm amber/wood shadow at top & bottom */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#2b1506]/65 via-transparent to-[#241205]/92" />

      {/* Top Emblem & Cartoon Logo */}
      <div
        className="relative z-10 px-5 pt-8 flex flex-col items-center text-center"
        style={{ paddingTop: 'calc(var(--sat) + 28px)' }}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full ks-wood-bar mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#ffd95e]" />
          <span className="text-[11px] font-black tracking-wider text-[#fff4d4] game-outline-sm">
            고려시대 고증 · 킹샷 스타일 모바일 전략
          </span>
        </div>

        <h1 className="font-serif-kr text-[44px] leading-none font-black tracking-tight text-[#ffe27a] game-outline drop-shadow-[0_6px_0_#4a2308]">
          고려 킹샷
        </h1>
        <div className="mt-2 px-4 py-1 rounded-full ks-ribbon text-[11px] font-black tracking-[0.18em]">
          개경 수성전 · GORYEO KINGSHOT
        </div>
      </div>

      {/* Bottom CTA Area */}
      <div
        className="relative z-10 px-5 flex flex-col items-center gap-3"
        style={{ paddingBottom: 'calc(var(--sab) + 32px)' }}
      >
        <div className="w-full ks-panel rounded-2xl p-2.5 flex items-center justify-around text-center">
          <div className="flex flex-col items-center px-1">
            <span className="text-[#8a4508] font-black text-xs">성채 경영</span>
            <span className="text-[10px] font-bold text-[#5c3a21]">개경 13종 건물</span>
          </div>
          <div className="w-0.5 h-7 bg-[#c8a873]" />
          <div className="flex flex-col items-center px-1">
            <span className="text-[#b8251a] font-black text-xs flex items-center gap-0.5">
              <Swords className="w-3 h-3" /> 실시간 수성
            </span>
            <span className="text-[10px] font-bold text-[#5c3a21]">마을 통합 웨이브전</span>
          </div>
          <div className="w-0.5 h-7 bg-[#c8a873]" />
          <div className="flex flex-col items-center px-1">
            <span className="text-[#1f7568] font-black text-xs">고려 명장</span>
            <span className="text-[10px] font-bold text-[#5c3a21]">강감찬·척준경·최무선</span>
          </div>
        </div>

        <button
          onClick={handleStart}
          className="w-full py-4 rounded-2xl ks-btn-green text-lg tracking-wide flex items-center justify-center gap-2.5 animate-pulse-ring cursor-pointer"
        >
          <Play className="w-6 h-6 fill-current" />
          <span className="game-outline-sm">
            {hasSave ? '개경 성채 이어하기' : '개경 수성전 시작하기'}
          </span>
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2e1809]/75 border border-[#a87842]/60 text-[11px] font-bold text-[#fae8c0]">
          <Shield className="w-3.5 h-3.5 text-[#54c4b4]" />
          <span>영웅들과 성문 밖으로 출격해 거란·여진을 격퇴하십시오</span>
        </div>
      </div>
    </div>
  );
};
