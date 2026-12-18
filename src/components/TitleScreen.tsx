import React from 'react';
import { Play, Shield, Sparkles } from 'lucide-react';
import { AssetImg } from './AssetImg';
import { sound } from '../engine/sound';

interface TitleScreenProps {
  onStart: () => void;
  hasSave: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, hasSave }) => {
  const handleStart = () => {
    sound.drum();
    onStart();
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#0c0907]">
      {/* Full-bleed Goryeo Key Art */}
      <AssetImg
        assetKey="title_key_art"
        alt="고려 킹샷 타이틀"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />

      {/* Atmospheric vignette gradients */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/95 pointer-events-none" />

      {/* Top Emblem & Era Badge */}
      <div
        className="relative z-10 flex flex-col items-center text-center px-5"
        style={{ paddingTop: 'calc(var(--sat) + 28px)' }}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 border border-[#e6b85c]/50 text-[#f3d48c] text-[11px] font-bold tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#5ca490]" />
          <span>高麗 918–1392 · 역사 고증 9:16 모바일 전략</span>
        </div>

        <h1 className="font-serif-kr text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fff5d6] via-[#f2c86b] to-[#b57820] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
          고려 킹샷
        </h1>
        <p className="font-serif-kr text-sm text-[#e8dcc2] tracking-[0.25em] mt-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          개경 수성전 · GORYEO KINGSHOT
        </p>
      </div>

      {/* Bottom CTA Area */}
      <div
        className="relative z-10 px-6 flex flex-col items-center gap-3"
        style={{ paddingBottom: 'calc(var(--sab) + 34px)' }}
      >
        <div className="w-full goryeo-glass rounded-xl p-3 flex items-center justify-around text-center text-[11px] text-[#e5d8bd]">
          <div className="flex flex-col items-center">
            <span className="text-[#f0c96e] font-bold text-xs">성채 경영</span>
            <span className="text-[10px] opacity-80">개경 13종 건물</span>
          </div>
          <div className="w-px h-6 bg-[#e6b85c]/30" />
          <div className="flex flex-col items-center">
            <span className="text-[#6bb9a4] font-bold text-xs">실시간 수성</span>
            <span className="text-[10px] opacity-80">성문 웨이브 방어</span>
          </div>
          <div className="w-px h-6 bg-[#e6b85c]/30" />
          <div className="flex flex-col items-center">
            <span className="text-[#e87c6e] font-bold text-xs">고려 명장</span>
            <span className="text-[10px] opacity-80">강감찬·척준경·최무선</span>
          </div>
        </div>

        <button
          onClick={handleStart}
          className="w-full py-4 rounded-2xl goryeo-btn-gold text-base tracking-wide flex items-center justify-center gap-2.5 animate-pulse-ring cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{hasSave ? '개경 성채 이어하기' : '개경 수성전 시작하기'}</span>
        </button>

        <div className="flex items-center gap-1.5 text-[11px] text-[#cbbba0]/85">
          <Shield className="w-3.5 h-3.5 text-[#5ca490]" />
          <span>별무반과 함께 거란·여진의 침입을 막아내십시오</span>
        </div>
      </div>
    </div>
  );
};
