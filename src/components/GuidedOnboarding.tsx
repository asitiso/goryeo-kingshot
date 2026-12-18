import React, { useMemo, useState } from 'react';
import { ChevronRight, Compass, X } from 'lucide-react';
import type { BuildingId, GameState, MainTab } from '../types';
import { sound } from '../engine/sound';

interface GuidedOnboardingProps {
  state: GameState;
  activeTab: MainTab;
  onSelectBuilding: (id: BuildingId) => void;
  onStartDefense: () => void;
  onSwitchTab: (tab: MainTab) => void;
}

interface GuideStep {
  id: string;
  stepNum: number;
  title: string;
  desc: string;
  cta: string;
  done: (s: GameState) => boolean;
  action: 'collect_farm' | 'upgrade_gwana' | 'defense' | 'recruit' | 'world';
}

const STEPS: GuideStep[] = [
  {
    id: 'step_harvest',
    stepNum: 1,
    title: '영지 자원 수확하기',
    desc: '농장·제재소 위 자원 버블을 눌러 미곡과 목재를 거두세요.',
    cta: '농장 보기',
    done: (s) =>
      s.completedQuests.includes('q_collect') ||
      s.resources.rice >= 1650 ||
      s.buildings.farm.pendingCollect === 0 && s.stats.upgradesDone > 0,
    action: 'collect_farm',
  },
  {
    id: 'step_gwana',
    stepNum: 2,
    title: '황성 관아 증축하기',
    desc: '관아를 Lv.2 이상으로 올려 개경 성채와 전투력을 강화하세요.',
    cta: '관아 증축',
    done: (s) => s.buildings.gwana.level >= 2 || s.buildings.gwana.upgradeEndAt !== null,
    action: 'upgrade_gwana',
  },
  {
    id: 'step_defense',
    stepNum: 3,
    title: '성문 실시간 방어전 승리',
    desc: '성문 아래 전장에서 영웅과 함께 1파도 거란군을 격퇴하세요!',
    cta: '보스 도전',
    done: (s) => s.defenseWave >= 2,
    action: 'defense',
  },
  {
    id: 'step_recruit',
    stepNum: 4,
    title: '객관에서 고려 명장 등용',
    desc: '모집령으로 새 고려 명장을 영입해 성문 출격 부대를 늘리세요.',
    cta: '객관 이동',
    done: (s) => s.stats.recruitsDone >= 1,
    action: 'recruit',
  },
  {
    id: 'step_world',
    stepNum: 5,
    title: '고려 5도 양계 출정',
    desc: '월드맵에서 부대를 출정시키거나 만월대 왕성 쟁탈전을 확인하세요.',
    cta: '월드맵',
    done: (s) => s.marches.length > 0 || s.marchReports.length > 0,
    action: 'world',
  },
];

export const GuidedOnboarding: React.FC<GuidedOnboardingProps> = ({
  state,
  activeTab,
  onSelectBuilding,
  onStartDefense,
  onSwitchTab,
}) => {
  const [dismissed, setDismissed] = useState(false);

  const currentStep = useMemo(() => {
    return STEPS.find((st) => !st.done(state)) || null;
  }, [state]);

  if (dismissed || !currentStep) return null;
  if (activeTab !== 'town' && activeTab !== 'world') return null;

  const handleGo = () => {
    sound.tap();
    if (currentStep.action === 'collect_farm') {
      onSwitchTab('town');
      onSelectBuilding('farm');
    } else if (currentStep.action === 'upgrade_gwana') {
      onSwitchTab('town');
      onSelectBuilding('gwana');
    } else if (currentStep.action === 'defense') {
      onSwitchTab('town');
      onStartDefense();
    } else if (currentStep.action === 'recruit') {
      onSwitchTab('town');
      onSelectBuilding('gaekgwan');
    } else if (currentStep.action === 'world') {
      onSwitchTab('world');
    }
  };

  return (
    <div className="px-2 pb-1 z-30 shrink-0 bg-[#4a2c14]">
      <div className="rounded-xl ks-card px-2 py-1.5 flex items-center gap-2 border-2 border-[#784a21]">
        <div className="relative w-7 h-7 rounded-lg ks-btn-gold flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4 text-[#361c04]" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#38b849] border border-white animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#38b849] border border-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#5c381c] text-[#ffe17d] shrink-0 leading-none">
              가이드 {currentStep.stepNum}/{STEPS.length}
            </span>
            <span className="text-[11px] font-black text-[#2d1b0e] truncate">{currentStep.title}</span>
          </div>
          <div className="text-[10px] font-semibold text-[#63452a] truncate mt-0.5">{currentStep.desc}</div>
        </div>
        <button
          onClick={handleGo}
          className="px-2.5 py-1 rounded-lg ks-btn-green text-[10px] font-black flex items-center gap-0.5 shrink-0 cursor-pointer"
        >
          <span>{currentStep.cta}</span>
          <ChevronRight className="w-3 h-3" />
        </button>
        <button
          onClick={() => {
            sound.tap();
            setDismissed(true);
          }}
          title="가이드 건너뛰기"
          className="w-6 h-6 rounded-md bg-[#e3cea3] border border-[#b5945e] text-[#5c3a21] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
