import React from 'react';
import { Play, RotateCcw, Shield, Swords } from 'lucide-react';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TitleScreenProps {
  onStart: () => void;
  onResetWilderness: () => void;
  hasSave: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onResetWilderness, hasSave }) => {
  const handleStart = () => {
    sound.drum();
    onStart();
  };

  const handleReset = () => {
    sound.tap();
    onResetWilderness();
    sound.drum();
    onStart();
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between select-none bg-[#2c1a0e]">
      <AssetImg
        assetKey="title_key_art"
        alt="킹샷 고려 타이틀 키아트"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#2b1708]/65 via-transparent to-[#241307]/90" />

      {/* Top Cartoon Ribbon Header */}
      <div
        className="relative z-10 flex flex-col items-center text-center px-5 pt-7"
        style={{ paddingTop: 'calc(var(--sat) + 22px)' }}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full ks-ribbon text-[11px] font-black tracking-wide mb-3">
          <AssetImg assetKey="icon_celadon" alt="고려청자" className="w-4 h-4 object-contain" />
          <span>고려 황무지 개척 · 실시간 수성 전략</span>
        </div>

        <h1 className="font-serif-kr text-[44px] leading-none font-black tracking-tight text-[#fff5d6] game-outline drop-shadow-[0_6px_0_rgba(58,31,10,0.95)]">
          킹샷 고려
        </h1>
        <p className="mt-2 text-xs font-black tracking-[0.22em] text-[#ffe18c] game-outline-sm">
          KINGSHOT : GORYEO
        </p>
      </div>

      {/* Bottom Kingshot Feature Parchment & Start CTA */}
      <div
        className="relative z-10 px-5 pb-8 flex flex-col items-center gap-2.5"
        style={{ paddingBottom: 'calc(var(--sab) + 28px)' }}
      >
        <div className="w-full ks-panel rounded-2xl p-2.5 flex items-center justify-around text-center">
          <div className="flex flex-col items-center px-1">
            <span className="text-[#8a4508] font-black text-xs">황무지 개척</span>
            <span className="text-[10px] font-bold text-[#5c3a21]">빈 터 → 번영 고을</span>
          </div>
          <div className="w-0.5 h-7 bg-[#c8a873]" />
          <div className="flex flex-col items-center px-1">
            <span className="text-[#b8251a] font-black text-xs flex items-center gap-0.5">
              <Swords className="w-3 h-3" /> 전신 영웅전
            </span>
            <span className="text-[10px] font-bold text-[#5c3a21]">마을 통합 웨이브전</span>
          </div>
          <div className="w-0.5 h-7 bg-[#c8a873]" />
          <div className="flex flex-col items-center px-1">
            <span className="text-[#1f7568] font-black text-xs">고려 명장</span>
            <span className="text-[10px] font-bold text-[#5c3a21]">15인 전신 출격</span>
          </div>
        </div>

        <button
          onClick={handleStart}
          className="w-full py-4 rounded-2xl ks-btn-green text-lg tracking-wide flex items-center justify-center gap-2.5 animate-pulse-ring cursor-pointer"
        >
          <Play className="w-6 h-6 fill-current" />
          <span className="game-outline-sm">
            {hasSave ? '개경 성채 이어하기' : '황무지 개척 시작하기'}
          </span>
        </button>

        <button
          onClick={handleReset}
          className="w-full py-2.5 rounded-xl bg-[#4a2b14]/90 border-2 border-[#c8964e] text-[#ffe9b3] text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-transform cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#ffd95e]" />
          <span className="game-outline-sm">황무지 개척 초기화 (처음부터 새 고을 세우기)</span>
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2e1809]/75 border border-[#a87842]/60 text-[11px] font-bold text-[#fae8c0]">
          <Shield className="w-3.5 h-3.5 text-[#54c4b4]" />
          <span>관아와 성문 망루만 남은 황무지에서 고려 대고을을 세우십시오</span>
        </div>
      </div>
    </div>
  );
};
