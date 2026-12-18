import React, { useEffect, useState } from 'react';
import { ChevronRight, Compass, X } from 'lucide-react';
import type { BuildingId, GameState, MainTab } from '../types';
import { sound } from '../engine/sound';

const ONBOARDING_STORAGE_KEY = 'goryeo_kingshot_onboarding_v3';

interface OnboardingStep {
  id: string;
  stepNum: number;
  title: string;
  desc: string;
  cta: string;
  isDone: (state: GameState) => boolean;
}

const STEPS: OnboardingStep[] = [
  {
    id: 'collect',
    stepNum: 1,
    title: '자원 수확하기',
    desc: '영지의 농장·제재소 수확 버블을 눌러 미곡과 목재를 수확하세요.',
    cta: '영지 수확',
    isDone: (s) => (s.stats.collectionsDone || 0) >= 1,
  },
  {
    id: 'upgrade_gwana',
    stepNum: 2,
    title: '황성 관아 증축',
    desc: '황성 관아를 눌러 Lv.2로 증축하고 영지 발전을 시작하세요.',
    cta: '관아 열기',
    isDone: (s) => s.buildings.gwana.level >= 2 || s.buildings.gwana.upgradeEndAt !== null || s.stats.upgradesDone >= 1,
  },
  {
    id: 'gate_defense',
    stepNum: 3,
    title: '성문 웨이브 방어전',
    desc: '성문 방어전에 출전해 성주를 조작하고 거란군 1웨이브를 격퇴하세요.',
    cta: '방어전 출전',
    isDone: (s) => s.stats.wavesCleared >= 1,
  },
  {
    id: 'recruit_hero',
    stepNum: 4,
    title: '객관 영웅 모집',
    desc: '영웅 탭이나 객관에서 고려 명장을 1회 모집해 부대를 강화하세요.',
    cta: '영웅 모집',
    isDone: (s) => s.stats.recruitsDone >= 1,
  },
  {
    id: 'world_march',
    stepNum: 5,
    title: '월드맵 부대 행군',
    desc: '4X 월드맵에서 채집지나 거란·몽골 적군에게 부대를 출병하세요.',
    cta: '월드맵 이동',
    isDone: (s) => s.marches.length > 0 || (s.marchReports?.length || 0) > 0,
  },
];

interface GuidedOnboardingProps {
  state: GameState;
  onNavigateTab: (tab: MainTab) => void;
  onOpenBuilding: (id: BuildingId) => void;
  onStartDefense: () => void;
}

export const GuidedOnboarding: React.FC<GuidedOnboardingProps> = ({
  state,
  onNavigateTab,
  onOpenBuilding,
  onStartDefense,
}) => {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ONBOARDING_STORAGE_KEY) || '{}');
      return Boolean(saved.dismissed);
    } catch {
      return false;
    }
  });

  const completedIds = STEPS.filter((st) => st.isDone(state)).map((st) => st.id);
  const currentStep = STEPS.find((st) => !st.isDone(state)) || null;

  useEffect(() => {
    try {
      localStorage.setItem(
        ONBOARDING_STORAGE_KEY,
        JSON.stringify({ dismissed, completedIds, updatedAt: Date.now() })
      );
    } catch {
      // ignore storage quota
    }
  }, [dismissed, completedIds.join(',')]);

  if (dismissed || !currentStep) return null;

  const handleGo = () => {
    sound.tap();
    if (currentStep.id === 'collect') {
      onNavigateTab('town');
    } else if (currentStep.id === 'upgrade_gwana') {
      onNavigateTab('town');
      onOpenBuilding('gwana');
    } else if (currentStep.id === 'gate_defense') {
      onStartDefense();
    } else if (currentStep.id === 'recruit_hero') {
      onNavigateTab('heroes');
    } else if (currentStep.id === 'world_march') {
      onNavigateTab('world');
    }
  };

  const handleSkip = () => {
    sound.tap();
    setDismissed(true);
  };

  return (
    <div className="px-2.5 pb-1.5 z-30 shrink-0">
      <div className="rounded-xl bg-gradient-to-r from-[#241b11]/95 via-[#1a221d]/95 to-[#162722]/95 border border-[#f0c96e]/65 shadow-[0_6px_18px_rgba(0,0,0,0.65)] px-2.5 py-2 flex items-center gap-2">
        <div className="relative w-7 h-7 rounded-lg bg-[#3a2810] border border-[#f0c96e]/60 flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4 text-[#ffe18c]" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#68d3b4] animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#68d3b4]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-[#f0c96e]/20 text-[#ffe6a3] border border-[#f0c96e]/40 shrink-0">
              가이드 {currentStep.stepNum}/{STEPS.length}
            </span>
            <span className="text-[11px] font-black text-white truncate">{currentStep.title}</span>
          </div>
          <div className="text-[10px] text-[#cbbba0] truncate mt-0.5">{currentStep.desc}</div>
        </div>
        <button
          onClick={handleGo}
          className="px-2.5 py-1.5 rounded-lg goryeo-btn-gold text-[10px] font-black flex items-center gap-0.5 shrink-0 cursor-pointer active:scale-95"
        >
          <span>{currentStep.cta}</span>
          <ChevronRight className="w-3 h-3" />
        </button>
        <button
          onClick={handleSkip}
          title="가이드 건너뛰기"
          className="px-1.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[9px] font-bold text-[#9e9484] flex items-center gap-0.5 shrink-0 cursor-pointer"
        >
          <span>건너뛰기</span>
          <X className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>
  );
};
