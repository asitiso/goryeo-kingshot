import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Mail,
  Navigation,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  ROYAL_OFFICE_DEFS,
  computeTotalPower,
  createInitialSanctuaries,
  formatNum,
  getActiveRoyalOffice,
} from '../data/gameData';
import type { GameState, RoyalOfficeId } from '../types';
import { sound } from '../engine/sound';
import { AssetImg } from './AssetImg';

export interface CastleAttackResult {
  victory: boolean;
  targetName: string;
  myPower: number;
  enemyPower: number;
  kvkPoints: number;
  progressGain: number;
  eunReward: number;
  troopsInjured: number;
  enemiesKilled?: number;
  totalRounds?: number;
  hostileTurretPenalty?: number;
}

interface CastleBattleModalProps {
  state: GameState;
  onClose: () => void;
  onAttackTarget: (
    target: 'throne' | 'east' | 'west' | 'south' | 'north',
    mode?: 'rally' | 'garrison'
  ) => CastleAttackResult;
  onAttackSanctuary: (sanctuaryId: string) => void;
  onClaimRoyalOffice: (officeId: RoyalOfficeId) => void;
  onClaimCastleChest: (kind: 'participation' | 'ruler', threshold?: number) => void;
  onClaimKvkReward: (milestone: number) => void;
  onJumpToManwoldae?: () => void;
}

const PARTICIPATION_CHESTS = [
  { threshold: 400, label: '전선 참전 보물함 I', reward: '은병 +180 · 연맹 주화 +300' },
  { threshold: 1000, label: '전선 참전 보물함 II', reward: '은병 +180 · 연맹 주화 +300' },
  { threshold: 2000, label: '개경 수호 보물함 III', reward: '은병 +180 · 연맹 주화 +300' },
];

export const CastleBattleModal: React.FC<CastleBattleModalProps> = ({
  state,
  onClose,
  onAttackTarget,
  onAttackSanctuary,
  onClaimRoyalOffice,
  onClaimCastleChest,
  onJumpToManwoldae,
}) => {
  const [subTab, setSubTab] = useState<'castle' | 'sanctuary' | 'offices'>('castle');
  const [selectedTarget, setSelectedTarget] = useState<'throne' | 'east' | 'west' | 'south' | 'north'>('throne');
  const [selectedMode, setSelectedMode] = useState<'rally' | 'garrison'>('rally');
  const [battling, setBattling] = useState(false);
  const [battleProgress, setBattleProgress] = useState(0);
  const [lastResult, setLastResult] = useState<CastleAttackResult | null>(null);

  const cb = state.castleBattle;
  const myPower = computeTotalPower(state);
  const sanctuaries = cb.sanctuaries || createInitialSanctuaries();
  const activeOffice = getActiveRoyalOffice(state);

  const hostileTurrets = cb.turrets.filter((t) => !t.captured);
  const capturedCount = cb.turrets.length - hostileTurrets.length;
  const targetHoldMin = cb.targetHoldMinutes || 150;
  const holdMin = cb.holdMinutes ?? Math.round((cb.captureProgress / 100) * targetHoldMin);
  const holdHours = Math.floor(holdMin / 60);
  const holdRemMin = holdMin % 60;
  const claimedPartChests = cb.claimedParticipationChests || [];

  useEffect(() => {
    if (!battling) return;
    let p = 0;
    const id = window.setInterval(() => {
      p += 20;
      setBattleProgress(Math.min(100, p));
      if (p >= 100) {
        window.clearInterval(id);
        const res = onAttackTarget(selectedTarget, selectedMode);
        setLastResult(res);
        setBattling(false);
      }
    }, 95);
    return () => window.clearInterval(id);
  }, [battling, onAttackTarget, selectedTarget, selectedMode]);

  const launchAction = (
    target: 'throne' | 'east' | 'west' | 'south' | 'north',
    mode: 'rally' | 'garrison'
  ) => {
    if (battling) return;
    sound.drum();
    setSelectedTarget(target);
    setSelectedMode(mode);
    setLastResult(null);
    setBattleProgress(0);
    setBattling(true);
  };

  const northT = cb.turrets.find((t) => t.id === 'north')!;
  const southT = cb.turrets.find((t) => t.id === 'south')!;
  const eastT = cb.turrets.find((t) => t.id === 'east')!;
  const westT = cb.turrets.find((t) => t.id === 'west')!;

  const renderTurretNode = (t: typeof northT) => {
    const isSel = selectedTarget === t.id;
    return (
      <button
        key={t.id}
        onClick={() => {
          sound.tap();
          setSelectedTarget(t.id);
        }}
        className={[
          'px-2 py-1.5 rounded-xl border-2 text-center transition-all cursor-pointer w-[112px]',
          t.captured
            ? 'bg-[#e7f6e1] border-[#4ca13d] text-[#1d5e24]'
            : 'bg-[#fceae6] border-[#cc3b2f] text-[#7c1912]',
          isSel ? 'ring-2 ring-[#ffd95e] scale-[1.03] shadow-md' : '',
        ].join(' ')}
      >
        <div className="text-[10px] font-black leading-tight truncate">{t.name.split(' ')[0]}</div>
        <div className="text-[8.5px] font-bold opacity-85 tabular-nums mt-0.5">
          {t.captured ? '아군 점령' : `적 포격 · ${formatNum(t.garrisonPower)}`}
        </div>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/76 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="castle-battle-modal"
    >
      <div
        data-testid="kingcastle-modal"
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Wood Header (100% readable cream-on-oak) */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#e0a236] to-[#7d4708] border-2 border-[#ffd95e] flex items-center justify-center shrink-0 shadow">
              <Crown className="w-4.5 h-4.5 text-[#fff6df]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                만월대 왕성전 · 4대 포탑 현황
              </h2>
              <div className="text-[9.5px] font-bold text-[#f3dfb8] truncate">
                만월대 옥좌 2시간 30분 점령 · 고려 4대 관직 임명
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="castle-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* 3 Carved Sub-Tabs */}
        <div className="px-2.5 pt-2 pb-1.5 bg-[#ead8b0] border-b border-[#c8a873] grid grid-cols-3 gap-1.5 shrink-0">
          {[
            { id: 'castle' as const, label: '황성 · 4대 포탑', icon: Crown },
            { id: 'sanctuary' as const, label: '성역 쟁탈', icon: Shield },
            { id: 'offices' as const, label: '국왕 관직 · 보상', icon: Trophy },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                data-testid={`castle-tab-${t.id}`}
                onClick={() => {
                  sound.tap();
                  setSubTab(t.id);
                }}
                className={[
                  'min-h-[44px] py-1.5 px-1.5 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95',
                  active
                    ? 'ks-btn-gold text-[#2d1604]'
                    : 'bg-[#f6ead0] border border-[#c8a873] text-[#5c3a1e]',
                ].join(' ')}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 ks-parchment-bg">
          {/* =====================================================
              TAB 1: 개경 황성 & 4대 포탑 (동·서·남·북 망루)
             ===================================================== */}
          {subTab === 'castle' && (
            <>
              {/* Continuous Occupation Gauge Card */}
              <div className="ks-card rounded-2xl p-3 border-2 border-[#c8a873] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-[#63452a]">현재 개경 황성 점령군</div>
                    <div className="text-[12.5px] font-black text-[#2d1b0e] truncate">
                      {cb.throneHolder} ({cb.throneAlliance})
                    </div>
                  </div>
                  <div className="px-2 py-1 rounded-xl bg-[#4a2b13] border border-[#ffd95e] text-right shrink-0">
                    <div className="text-[8.5px] font-bold text-[#f3dfb8]">연속 점령</div>
                    <div className="text-[11px] font-black text-[#ffe478] tabular-nums">
                      {holdHours}시간 {holdRemMin}분 / 2시간 30분
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-3 rounded-full bg-[#3a2210] border border-[#7c4c1b] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f5b427] via-[#f7cf54] to-[#5bd948] transition-all"
                      style={{ width: `${cb.captureProgress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9.5px] font-bold text-[#5c3a1e]">
                    <span>연맹 점령률 {cb.captureProgress}% · 포탑 {capturedCount}/4기</span>
                    <span>내 공헌 {formatNum(cb.myContribution)}점</span>
                  </div>
                </div>

                {/* v38 4대 포탑 상태 요약 칩 */}
                <div className="grid grid-cols-4 gap-1 pt-0.5">
                  {cb.turrets.map((turret) => (
                    <div
                      key={turret.id}
                      className={[
                        'rounded-lg px-1.5 py-1 border text-center',
                        turret.captured
                          ? 'bg-[#e6f5e0] border-[#4ca13d] text-[#1c5924]'
                          : 'bg-[#fceae6] border-[#d6493d] text-[#8f1b13]',
                      ].join(' ')}
                    >
                      <div className="text-[9px] font-black truncate">{turret.name.replace(' 망루', '')}</div>
                      <div className="text-[8.5px] font-extrabold leading-tight">
                        {turret.captured ? '아군 점령' : '적군 점령'}
                      </div>
                    </div>
                  ))}
                </div>

                {hostileTurrets.length > 0 && (
                  <div className="rounded-xl bg-[#fceae6] border border-[#d6493d] px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] font-black text-[#8f1b13]">
                    <AlertTriangle className="w-4 h-4 text-[#d6493d] shrink-0" />
                    <span>
                      적군 포탑 {hostileTurrets.length}기 가동 중! 황성 주둔군에 주기적 지원 포격 경고
                    </span>
                  </div>
                )}
              </div>

              {/* Interactive Diamond Tactical Map: Castle + 4 Turrets */}
              <div className="ks-panel rounded-2xl p-3 relative overflow-hidden">
                <div className="text-[10.5px] font-black text-[#4a2b13] mb-2 flex items-center justify-between">
                  <span>만월대 황성 · 4대 포탑 전술 배치</span>
                  <span className="text-[9.5px] text-[#755336]">목표 클릭 후 출정</span>
                </div>

                <div className="relative py-1">
                  {/* SVG Tactical Firing Lines */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 340 190"
                    preserveAspectRatio="none"
                  >
                    <line
                      x1="170" y1="36" x2="170" y2="95"
                      stroke={northT.captured ? '#4ca13d' : '#d6493d'}
                      strokeWidth="2.5"
                      strokeDasharray={northT.captured ? '0' : '5 4'}
                    />
                    <line
                      x1="170" y1="154" x2="170" y2="95"
                      stroke={southT.captured ? '#4ca13d' : '#d6493d'}
                      strokeWidth="2.5"
                      strokeDasharray={southT.captured ? '0' : '5 4'}
                    />
                    <line
                      x1="70" y1="95" x2="170" y2="95"
                      stroke={westT.captured ? '#4ca13d' : '#d6493d'}
                      strokeWidth="2.5"
                      strokeDasharray={westT.captured ? '0' : '5 4'}
                    />
                    <line
                      x1="270" y1="95" x2="170" y2="95"
                      stroke={eastT.captured ? '#4ca13d' : '#d6493d'}
                      strokeWidth="2.5"
                      strokeDasharray={eastT.captured ? '0' : '5 4'}
                    />
                  </svg>

                  <div className="relative z-10 flex flex-col items-center gap-2.5">
                    {/* North Turret */}
                    {renderTurretNode(northT)}

                    {/* West - Center Castle - East */}
                    <div className="w-full flex items-center justify-between gap-1.5">
                      {renderTurretNode(westT)}

                      <button
                        data-testid="castle-center-throne"
                        onClick={() => {
                          sound.tap();
                          setSelectedTarget('throne');
                        }}
                        className={[
                          'w-[106px] py-2 px-1.5 rounded-2xl bg-gradient-to-b from-[#6e3f16] to-[#3f2008] border-2 border-[#ffd95e] text-center shadow-lg cursor-pointer transition-all shrink-0',
                          selectedTarget === 'throne' ? 'ring-2 ring-[#fff2b2] scale-105' : '',
                        ].join(' ')}
                      >
                        <div className="w-9 h-9 mx-auto mb-0.5 rounded-xl bg-[#2a1506] border border-[#ffd95e] p-1 flex items-center justify-center">
                          <AssetImg assetKey="building_royal_palace" alt="개경 황성" className="w-full h-full object-contain" />
                        </div>
                        <div className="text-[10.5px] font-black text-[#fff5dc] game-outline-sm leading-tight">
                          개경 황성
                        </div>
                        <div className="text-[8.5px] font-bold text-[#ffe478] tabular-nums">
                          수비 {formatNum(cb.garrisonPower)}
                        </div>
                      </button>

                      {renderTurretNode(eastT)}
                    </div>

                    {/* South Turret */}
                    {renderTurretNode(southT)}
                  </div>
                </div>
              </div>

              {/* Action Controls: Rally Attack & Garrison Support */}
              <div className="ks-card rounded-2xl p-3 border-2 border-[#c8a873] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black text-[#2d1b0e]">
                  <span>
                    선택 거점:{' '}
                    <span className="text-[#9a5c18]">
                      {selectedTarget === 'throne'
                        ? '개경 만월대 황성 옥좌'
                        : cb.turrets.find((t) => t.id === selectedTarget)?.name}
                    </span>
                  </span>
                  <span className="text-[10px] text-[#63452a] tabular-nums">
                    내 전투력 {formatNum(myPower)}
                  </span>
                </div>

                {battling ? (
                  <div className="space-y-1.5 py-1">
                    <div className="flex items-center justify-between text-[10.5px] font-black text-[#9a2a1e]">
                      <span className="flex items-center gap-1">
                        <Flame className="w-4 h-4 animate-pulse" />
                        {selectedMode === 'rally' ? '연맹 집결군 돌격 중...' : '황성 주둔 지원군 진입 중...'}
                      </span>
                      <span className="tabular-nums">{battleProgress}%</span>
                    </div>
                    <div className="h-2.5 rounded-full ks-card-inset overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#e04338] to-[#f5b427] transition-all"
                        style={{ width: `${battleProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="kingcastle-jump-btn"
                        onClick={() => {
                          sound.tap();
                          onJumpToManwoldae?.();
                        }}
                        className="min-h-[44px] py-2 px-2.5 rounded-xl ks-btn-gold text-[#361c04] text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                      >
                        <Navigation className="w-4 h-4 shrink-0" />
                        <span>만월대로 이동</span>
                      </button>
                      <button
                        type="button"
                        data-testid="castle-rally-attack-btn"
                        onClick={() => launchAction(selectedTarget, 'rally')}
                        className="min-h-[44px] py-2 px-2.5 rounded-xl ks-btn-red text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                      >
                        <Swords className="w-4 h-4 shrink-0" />
                        <span>왕성 집결 출정</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      data-testid="castle-garrison-btn"
                      onClick={() => launchAction(selectedTarget, 'garrison')}
                      className="w-full min-h-[44px] py-2 px-3 rounded-xl ks-btn-green text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      <span>만월대 주둔 지원군 파견</span>
                    </button>
                  </div>
                )}

                {lastResult && (
                  <div
                    data-testid="castle-battle-result"
                    className={[
                      'rounded-xl p-2.5 border text-[10.5px] space-y-1',
                      lastResult.victory
                        ? 'bg-[#e8f6e1] border-[#4ca13d] text-[#1c5924]'
                        : 'bg-[#fceae6] border-[#d6493d] text-[#851a12]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between font-black">
                      <span>
                        {lastResult.victory ? '승전' : '분전'} · {lastResult.targetName}
                      </span>
                      <span>공헌 +{lastResult.kvkPoints}점</span>
                    </div>
                    <div className="text-[9.5px] font-bold flex flex-wrap gap-x-2.5 gap-y-0.5">
                      <span>{lastResult.totalRounds || 4}라운드 교전</span>
                      <span>적 격파 {lastResult.enemiesKilled || 0}명</span>
                      <span>중상자 {lastResult.troopsInjured}명 (혜민국 이송)</span>
                      <span>은병 +{lastResult.eunReward}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[9px] font-black opacity-90">
                      <Mail className="w-3 h-3" />
                      <span>서신함에 전투 공식 상세 보고서가 발송되었습니다.</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* =====================================================
              TAB 2: 성역 쟁탈전 (30분 연속 점령 목표)
             ===================================================== */}
          {subTab === 'sanctuary' && (
            <div className="space-y-2">
              <div className="ks-card-inset rounded-xl p-2.5 text-[10.5px] font-bold text-[#5c3a1e]">
                고려 3대 성역을 <span className="font-black text-[#9a5c18]">30분 연속 점령</span>하면 연맹 전체에 강력한 영구 전투·성장 버프가 부여됩니다.
              </div>
              {sanctuaries.map((sc) => {
                const pct = Math.min(100, Math.round((sc.holdMinutes / Math.max(1, sc.targetMinutes)) * 100));
                return (
                  <div key={sc.id} className="ks-panel rounded-2xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12.5px] font-black text-[#2d1b0e]">{sc.name}</span>
                          <span
                            className={[
                              'px-1.5 py-0.5 rounded-md text-[8.5px] font-black',
                              sc.captured
                                ? 'bg-[#e8f6e1] border border-[#4ca13d] text-[#1c5924]'
                                : 'bg-[#fceae6] border border-[#d6493d] text-[#8f1b13]',
                            ].join(' ')}
                          >
                            {sc.captured ? '고려 연맹 점령' : `[${sc.allianceTag}] 점령 중`}
                          </span>
                        </div>
                        <div className="text-[9.5px] font-bold text-[#63452a] mt-0.5">
                          점령군: {sc.occupier} · 수비 전투력 {formatNum(sc.garrisonPower)}
                        </div>
                        <div className="text-[10px] font-black text-[#248732] mt-0.5 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>점령 효과: {sc.buffLabel}</span>
                        </div>
                      </div>
                      <button
                        data-testid={`sanctuary-attack-${sc.id}`}
                        onClick={() => onAttackSanctuary(sc.id)}
                        className={[
                          'px-3 py-2 rounded-xl text-[10.5px] font-black shrink-0 cursor-pointer',
                          sc.captured ? 'ks-btn-green' : 'ks-btn-red',
                        ].join(' ')}
                      >
                        {sc.captured ? '주둔 강화' : '집결 공략'}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[9.5px] font-bold text-[#5c3a1e]">
                        <span>성역 연속 점령 게이지</span>
                        <span className="font-black tabular-nums">
                          {sc.holdMinutes}분 / {sc.targetMinutes}분 ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full ks-card-inset overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f5b427] to-[#4ca13d] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* =====================================================
              TAB 3: 국왕 관직 임명 (4대 고려 관직) & 보물함
             ===================================================== */}
          {subTab === 'offices' && (
            <div className="space-y-3">
              {/* Royal Offices */}
              <div className="ks-panel rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-[#b56a08]" />
                    <span className="text-[12px] font-black text-[#2d1b0e]">고려 국왕 관직 임명</span>
                  </div>
                  {activeOffice && (
                    <span className="px-2 py-0.5 rounded-md bg-[#e8f6e1] border border-[#4ca13d] text-[9px] font-black text-[#1d5e24]">
                      적용 중: {activeOffice.name}
                    </span>
                  )}
                </div>
                <div className="text-[9.5px] font-bold text-[#63452a]">
                  왕성 점령 보상으로 고려 조정 4대 관직 중 하나를 선택해 즉시 왕국 버프를 적용할 수 있습니다.
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {ROYAL_OFFICE_DEFS.map((office) => {
                    const isEquipped = activeOffice?.id === office.id;
                    return (
                      <div
                        key={office.id}
                        className={[
                          'ks-card rounded-xl p-2.5 border-2 flex flex-col justify-between gap-2',
                          isEquipped ? 'border-[#4ca13d] bg-[#effae9]' : 'border-[#c8a873]',
                        ].join(' ')}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[12px] font-black text-[#2d1b0e]">{office.name}</span>
                            <span className="text-[9px] font-bold text-[#8c6438]">{office.hanja}</span>
                          </div>
                          <div className="text-[9px] font-bold text-[#63452a] mt-0.5">{office.title}</div>
                          <div className="mt-1 px-1.5 py-0.5 rounded-md bg-[#f5e3b8] border border-[#d6a244] text-[9.5px] font-black text-[#7d4708] w-fit">
                            {office.buffLabel}
                          </div>
                        </div>

                        <button
                          data-testid={`royal-office-${office.id}`}
                          onClick={() => onClaimRoyalOffice(office.id)}
                          className={[
                            'w-full py-1.5 rounded-lg text-[10px] font-black cursor-pointer flex items-center justify-center gap-1',
                            isEquipped ? 'ks-btn-green' : 'ks-btn-gold',
                          ].join(' ')}
                        >
                          {isEquipped ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>임명 적용 중</span>
                            </>
                          ) : (
                            <span>관직 임명</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Participation & Ruler Chests */}
              <div className="ks-panel rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[12px] font-black text-[#2d1b0e]">
                    <Gift className="w-4 h-4 text-[#b56a08]" />
                    <span>참여 · 통치 보물함</span>
                  </div>
                  <span className="text-[10px] font-black text-[#9a5c18] tabular-nums">
                    내 공헌 {formatNum(cb.myContribution)}점
                  </span>
                </div>

                {/* Ruler Chest */}
                <div className="ks-card rounded-xl p-2.5 border-2 border-[#d6a244] bg-[#fdf5de] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-black text-[#7d4708]">국왕 통치 보물함</div>
                    <div className="text-[9.5px] font-bold text-[#63452a]">
                      황성 점령 또는 2승 달성 · 은병 +400 · 만능 조각 ×5 · 15분 가속 ×3
                    </div>
                  </div>
                  <button
                    disabled={cb.rulerChestClaimed || (cb.captureProgress < 100 && cb.battlesWon < 2)}
                    onClick={() => onClaimCastleChest('ruler')}
                    className="px-2.5 py-1.5 rounded-xl ks-btn-gold text-[10px] font-black shrink-0 cursor-pointer disabled:opacity-45"
                  >
                    {cb.rulerChestClaimed ? '수령 완료' : '수령'}
                  </button>
                </div>

                {/* Participation Chests */}
                {PARTICIPATION_CHESTS.map((ch) => {
                  const claimed = claimedPartChests.includes(ch.threshold);
                  const ready = cb.myContribution >= ch.threshold;
                  return (
                    <div
                      key={ch.threshold}
                      className="ks-card rounded-xl p-2.5 border border-[#c8a873] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-black text-[#2d1b0e]">
                          {ch.label} ({ch.threshold}점)
                        </div>
                        <div className="text-[9.5px] font-bold text-[#63452a]">{ch.reward}</div>
                      </div>
                      <button
                        disabled={claimed || !ready}
                        onClick={() => onClaimCastleChest('participation', ch.threshold)}
                        className="px-2.5 py-1.5 rounded-xl ks-btn-green text-[10px] font-black shrink-0 cursor-pointer disabled:opacity-45"
                      >
                        {claimed ? '완료' : '수령'}
                      </button>
                    </div>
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
