import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Star,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  PET_DEFS,
  PET_GRADE_META,
  PET_LIST,
  createInitialPetsState,
  formatNum,
  getActivePetSkill,
  getPetCombatBonuses,
  getPetFeedCost,
  getPetPower,
  getPetStarCost,
} from '../data/gameData';
import type { GameState, PetId, PetRefinementSet } from '../types';
import { sound } from '../engine/sound';

function formatRemainHms(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(h) + ':' + pad(m) + ':' + pad(s);
}

/** Custom 2D cartoon vector-ink SVG illustrations for the 4 Goryeo Spirit Beasts */
export const PetIllustrationSvg: React.FC<{ petId: PetId; className?: string }> = ({
  petId,
  className = 'w-16 h-16',
}) => {
  if (petId === 'baekdu_tiger') {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-label="백두산 백호">
        <defs>
          <radialGradient id="bgTiger" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#fff7d6" />
            <stop offset="70%" stopColor="#e9c47b" />
            <stop offset="100%" stopColor="#9c5a18" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="48" r="44" fill="url(#bgTiger)" stroke="#4a280e" strokeWidth="4" />
        {/* Mountain halo */}
        <path d="M16 64 L34 38 L48 52 L62 34 L80 64 Z" fill="#d9a653" opacity="0.45" />
        {/* Ears */}
        <path d="M24 34 L19 18 L35 25 Z" fill="#f8f5ef" stroke="#2d1b0e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M72 34 L77 18 L61 25 Z" fill="#f8f5ef" stroke="#2d1b0e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M25 30 L23 22 L31 26 Z" fill="#e59a7a" />
        <path d="M71 30 L73 22 L65 26 Z" fill="#e59a7a" />
        {/* Head */}
        <ellipse cx="48" cy="52" rx="27" ry="24" fill="#fbfaf7" stroke="#2d1b0e" strokeWidth="3.5" />
        {/* Cheek fur */}
        <path d="M21 53 L15 58 L23 61 M75 53 L81 58 L73 61" stroke="#2d1b0e" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* King (王) forehead stripes */}
        <path d="M40 34 H56 M42 40 H54 M48 31 V43" stroke="#2d1b0e" strokeWidth="3" strokeLinecap="round" />
        {/* Side stripes */}
        <path d="M24 44 L31 46 M23 51 L30 52 M72 44 L65 46 M73 51 L66 52" stroke="#2d1b0e" strokeWidth="3" strokeLinecap="round" />
        {/* Golden eyes */}
        <ellipse cx="37" cy="49" rx="4.5" ry="3.5" fill="#f59e0b" stroke="#2d1b0e" strokeWidth="2" />
        <ellipse cx="59" cy="49" rx="4.5" ry="3.5" fill="#f59e0b" stroke="#2d1b0e" strokeWidth="2" />
        <circle cx="37" cy="49" r="1.8" fill="#1e1208" />
        <circle cx="59" cy="49" r="1.8" fill="#1e1208" />
        {/* Muzzle & nose */}
        <ellipse cx="48" cy="61" rx="11" ry="8" fill="#fff3e0" stroke="#2d1b0e" strokeWidth="2.5" />
        <path d="M44 57 L52 57 L48 62 Z" fill="#c2410c" stroke="#2d1b0e" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M48 62 V66 M43 66 Q48 69 53 66" stroke="#2d1b0e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (petId === 'gaema_wolf') {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-label="개마고원 청랑">
        <defs>
          <radialGradient id="bgWolf" cx="50%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#dbeafe" />
            <stop offset="65%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="48" r="44" fill="url(#bgWolf)" stroke="#312010" strokeWidth="4" />
        {/* Crescent moon */}
        <path d="M67 20 A11 11 0 1 0 78 31 A8 8 0 1 1 67 20 Z" fill="#fef08a" opacity="0.9" />
        {/* Tall pointed ears */}
        <path d="M26 38 L22 14 L40 28 Z" fill="#475569" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />
        <path d="M70 38 L74 14 L56 28 Z" fill="#475569" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />
        <path d="M27 33 L25 20 L36 29 Z" fill="#93c5fd" />
        <path d="M69 33 L71 20 L60 29 Z" fill="#93c5fd" />
        {/* Wolf head */}
        <path d="M22 46 Q24 28 48 28 Q72 28 74 46 L68 62 L48 76 L28 62 Z" fill="#64748b" stroke="#1e293b" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Silver face mask */}
        <path d="M29 52 L41 48 L48 56 L55 48 L67 52 L61 65 L48 74 L35 65 Z" fill="#e2e8f0" />
        {/* Sharp cyan eyes */}
        <path d="M32 47 L42 50 L36 53 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M64 47 L54 50 L60 53 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Nose & snout */}
        <path d="M43 60 L53 60 L48 66 Z" fill="#0f172a" />
        <path d="M44 68 Q48 71 52 68" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (petId === 'jiri_bear') {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-label="지리산 흑곰">
        <defs>
          <radialGradient id="bgBear" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="65%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="48" r="44" fill="url(#bgBear)" stroke="#3b2310" strokeWidth="4" />
        {/* Round bear ears */}
        <circle cx="25" cy="30" r="10" fill="#292524" stroke="#1c1917" strokeWidth="3" />
        <circle cx="71" cy="30" r="10" fill="#292524" stroke="#1c1917" strokeWidth="3" />
        <circle cx="25" cy="30" r="5" fill="#78716c" />
        <circle cx="71" cy="30" r="5" fill="#78716c" />
        {/* Shoulders + crescent chest mark (반달가슴곰) */}
        <path d="M18 82 Q22 64 48 64 Q74 64 78 82 Z" fill="#292524" stroke="#1c1917" strokeWidth="3" />
        <path d="M36 74 Q48 82 60 74 Q48 77 36 74 Z" fill="#fef3c7" />
        {/* Head */}
        <ellipse cx="48" cy="50" rx="26" ry="23" fill="#3a332f" stroke="#1c1917" strokeWidth="3.5" />
        {/* Muzzle */}
        <ellipse cx="48" cy="58" rx="12" ry="9" fill="#d6c2a5" stroke="#1c1917" strokeWidth="2.5" />
        {/* Eyes */}
        <circle cx="37" cy="46" r="3.6" fill="#fef08a" stroke="#1c1917" strokeWidth="2" />
        <circle cx="59" cy="46" r="3.6" fill="#fef08a" stroke="#1c1917" strokeWidth="2" />
        <circle cx="37" cy="46" r="1.5" fill="#1c1917" />
        <circle cx="59" cy="46" r="1.5" fill="#1c1917" />
        {/* Nose */}
        <ellipse cx="48" cy="54" rx="5" ry="3.5" fill="#1c1917" />
        <path d="M48 57.5 V62 M43 62 Q48 65 53 62" stroke="#1c1917" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 96" className={className} aria-label="송악산 황매">
      <defs>
        <radialGradient id="bgHawk" cx="50%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="65%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
      </defs>
      <circle cx="48" cy="48" r="44" fill="url(#bgHawk)" stroke="#452109" strokeWidth="4" />
      {/* Spread wings */}
      <path d="M12 46 Q24 26 42 42 L34 62 Q20 58 12 46 Z" fill="#b45309" stroke="#3b1b07" strokeWidth="3" strokeLinejoin="round" />
      <path d="M84 46 Q72 26 54 42 L62 62 Q76 58 84 46 Z" fill="#b45309" stroke="#3b1b07" strokeWidth="3" strokeLinejoin="round" />
      {/* Crest & head */}
      <path d="M36 32 L48 18 L60 32 L64 56 L48 72 L32 56 Z" fill="#f59e0b" stroke="#3b1b07" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M38 40 L48 34 L58 40 L55 58 L48 64 L41 58 Z" fill="#fef3c7" />
      {/* Fierce eyes */}
      <path d="M36 43 L44 46 L39 48 Z" fill="#1e1b18" />
      <path d="M60 43 L52 46 L57 48 Z" fill="#1e1b18" />
      {/* Hooked beak */}
      <path d="M43 49 L53 49 L48 61 Z" fill="#ea580c" stroke="#3b1b07" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
};

const STAT_ROWS: { key: keyof PetRefinementSet; label: string }[] = [
  { key: 'atk', label: '부대 공격력' },
  { key: 'lethality', label: '부대 살상력' },
  { key: 'def', label: '부대 방어력' },
  { key: 'hp', label: '부대 체력' },
];

const RARITY_BADGE: Record<string, string> = {
  SSR: 'bg-gradient-to-b from-[#ffdf6e] to-[#d97706] text-[#3a1803] border-[#78350f]',
  SR: 'bg-gradient-to-b from-[#d8b4fe] to-[#7e22ce] text-white border-[#4c1d95]',
  R: 'bg-gradient-to-b from-[#93c5fd] to-[#2563eb] text-white border-[#1e3a8a]',
};

const RARITY_LABEL_KR: Record<string, string> = {
  SSR: '전설',
  SR: '영웅',
  R: '희귀',
};

export const PetModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onFeedPet: (petId: PetId, times: 1 | 5) => void;
  onBreakthroughPet: (petId: PetId) => void;
  onRollRefine: (petId: PetId) => void;
  onResolveRefine: (petId: PetId, action: 'keep' | 'apply') => void;
  onActivateSkill: (petId: PetId) => void;
}> = ({
  state,
  onClose,
  onFeedPet,
  onBreakthroughPet,
  onRollRefine,
  onResolveRefine,
  onActivateSkill,
}) => {
  const [selectedId, setSelectedId] = useState<PetId>('baekdu_tiger');
  const [now, setNow] = useState(Date.now());
  const [feedFlashKey, setFeedFlashKey] = useState<number>(0);
  const [feedDeltaPill, setFeedDeltaPill] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const petsState = state.pets || createInitialPetsState();
  const pet = petsState.pets[selectedId] || createInitialPetsState().pets[selectedId];
  const def = PET_DEFS[selectedId];
  const activeSkill = getActivePetSkill(state, now);
  const bonuses = getPetCombatBonuses(state, now);

  const foodCount = state.bag.pet_food || 0;
  const sealCount = state.bag.pet_seal || 0;
  const refineCount = state.bag.pet_refine_stone || 0;

  const feedCost1 = getPetFeedCost(pet.level);
  const starCost = getPetStarCost(pet.stars);
  const petPower = getPetPower(pet);
  const nextLvPower = pet.level < 50 ? getPetPower({ ...pet, level: pet.level + 1 }) : petPower;
  const nextPowerDelta = Math.max(0, nextLvPower - petPower);
  const isThisSkillActive = activeSkill?.def.id === selectedId;

  const handleFeedWithVfx = (times: 1 | 5) => {
    const beforeLv = pet.level;
    const beforePower = petPower;
    if (beforeLv >= 50 || foodCount < feedCost1) {
      onFeedPet(def.id, times);
      return;
    }
    let simFood = foodCount;
    let simLv = beforeLv;
    let gained = 0;
    for (let i = 0; i < times && simLv < 50; i++) {
      const c = getPetFeedCost(simLv);
      if (simFood < c) break;
      simFood -= c;
      simLv += 1;
      gained += 1;
    }
    onFeedPet(def.id, times);
    if (gained > 0) {
      const afterPower = getPetPower({ ...pet, level: simLv });
      const pDelta = Math.max(0, afterPower - beforePower);
      const k = Date.now();
      setFeedFlashKey(k);
      setFeedDeltaPill(`Lv.+${gained} 승급! 전투력 +${formatNum(pDelta)}`);
      window.setTimeout(() => {
        setFeedDeltaPill((cur) => (cur ? null : cur));
      }, 1900);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[96] bg-black/72 backdrop-blur-[2px] flex items-center justify-center p-2.5 animate-fade-up"
      onClick={onClose}
      data-testid="pet-modal"
    >
      <div
        className="w-full max-w-[408px] max-h-[90dvh] ks-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carved Oak Header */}
        <div className="ks-wood-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#2d1607] border-2 border-[#ffd95e] flex items-center justify-center shrink-0">
              <Crown className="w-4.5 h-4.5 text-[#ffd95e]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-kr text-[14px] font-black text-[#fff6df] game-outline-sm truncate">
                왕실 수렵장 · 고려 영수
              </h2>
              <p className="text-[9.5px] font-bold text-[#ffd95e] truncate">
                사료 급여 · 성급 돌파 · 4대 능력치 세련 · 액티브 출정 버프
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.tap();
              onClose();
            }}
            data-testid="pet-modal-close"
            className="w-7 h-7 rounded-lg ks-btn-wood flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#fff5dc]" />
          </button>
        </div>

        {/* Resource Strip */}
        <div className="px-3 py-1.5 bg-[#e6d0a6] border-b-2 border-[#c69f63] grid grid-cols-3 gap-1.5 shrink-0">
          <div className="rounded-lg bg-[#fbf3df] border border-[#c5a16a] px-2 py-1 flex items-center justify-between">
            <span className="text-[9.5px] font-black text-[#6b421c]">영수 사료</span>
            <span data-testid="pet-food-count" className="text-[11px] font-black text-[#2e1605] tabular-nums">
              {formatNum(foodCount)}
            </span>
          </div>
          <div className="rounded-lg bg-[#fbf3df] border border-[#c5a16a] px-2 py-1 flex items-center justify-between">
            <span className="text-[9.5px] font-black text-[#6b421c]">영수 인장</span>
            <span data-testid="pet-seal-count" className="text-[11px] font-black text-[#2e1605] tabular-nums">
              {formatNum(sealCount)}
            </span>
          </div>
          <div className="rounded-lg bg-[#fbf3df] border border-[#c5a16a] px-2 py-1 flex items-center justify-between">
            <span className="text-[9.5px] font-black text-[#6b421c]">세련석</span>
            <span data-testid="pet-refine-count" className="text-[11px] font-black text-[#2e1605] tabular-nums">
              {formatNum(refineCount)}
            </span>
          </div>
        </div>

        {/* 4 Goryeo Spirit Beasts Selector */}
        <div className="px-2.5 pt-2 pb-1.5 bg-[#efe0be] border-b border-[#d0b07a] grid grid-cols-4 gap-1.5 shrink-0">
          {PET_LIST.map((p) => {
            const st = petsState.pets[p.id];
            const selected = p.id === selectedId;
            const isActive = activeSkill?.def.id === p.id;
            return (
              <button
                key={p.id}
                data-testid={'pet-select-' + p.id}
                onClick={() => {
                  sound.tap();
                  setSelectedId(p.id);
                }}
                className={
                  'relative rounded-xl p-1.5 border-2 flex flex-col items-center gap-0.5 cursor-pointer transition-all ' +
                  (selected
                    ? 'bg-[#fff8e6] border-[#d97706] shadow-[0_3px_0_#92400e]'
                    : 'bg-[#f4e5c3] border-[#bfa06a] opacity-90')
                }
              >
                <span
                  className={
                    'absolute top-1 left-1 px-1 rounded text-[7.5px] font-black border leading-tight ' +
                    RARITY_BADGE[p.rarity]
                  }
                >
                  {RARITY_LABEL_KR[p.rarity] || p.rarity}
                </span>
                {isActive && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#16a34a] border border-white animate-pulse" />
                )}
                <PetIllustrationSvg petId={p.id} className="w-11 h-11 mt-1" />
                <div className="text-[9.5px] font-black text-[#3a1f0a] leading-tight text-center truncate w-full">
                  {p.name.split(' ')[1] || p.name}
                </div>
                <div className="text-[8.5px] font-bold text-[#7c5024] tabular-nums">
                  Lv.{st?.level || 1} · {st?.stars || 1}성
                </div>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5 bg-[#f7ebd1]">
          {/* Selected Pet Hero Card (v37 Warm-Oak + Golden Aura Flash) */}
          <div
            key={feedFlashKey}
            className={[
              'rounded-2xl bg-gradient-to-b from-[#5a381e] via-[#4a2d18] to-[#361e0c] border-2 border-[#d49b3b] p-3 text-[#fff6df] shadow-md relative',
              feedFlashKey > 0 ? 'animate-ks-forge-flash' : '',
            ].join(' ')}
          >
            {feedDeltaPill && (
              <div
                data-testid="pet-feed-delta-pill"
                className="mb-2 px-2.5 py-1 rounded-xl bg-[#1f7a32] border border-[#8cf29b] text-[10.5px] font-black text-white flex items-center justify-center gap-1 shadow"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ffe68a]" />
                <span>{feedDeltaPill}</span>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <PetIllustrationSvg petId={def.id} className="w-16 h-16 drop-shadow-md" />
                <span
                  className={
                    'absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md text-[8.5px] font-black border whitespace-nowrap ' +
                    RARITY_BADGE[def.rarity]
                  }
                >
                  {def.roleLabel}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="font-serif-kr text-[14.5px] font-black text-[#ffe68a] truncate">
                      {def.name}
                    </h3>
                    <span className="text-[9.5px] font-bold text-[#dec59a] shrink-0">{def.hanja}</span>
                  </div>
                  <span className="text-[10.5px] font-black text-[#7bf28a] tabular-nums shrink-0">
                    전투력 {formatNum(petPower)}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={
                        'w-3.5 h-3.5 ' +
                        (s <= pet.stars ? 'text-[#ffd95e] fill-[#ffd95e]' : 'text-[#6e4b2b]')
                      }
                    />
                  ))}
                  <span className="ml-1 text-[10px] font-black text-[#f5dfb8] tabular-nums">
                    Lv.{pet.level}/50
                  </span>
                  <span className="ml-auto text-[9px] font-bold text-[#d4b684] truncate">
                    {def.habitat}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-[#f3dfb8] mt-1 leading-snug">
                  {def.desc}
                </p>
              </div>
            </div>

            {/* Active Pet Skill Strip */}
            <div className="mt-2.5 pt-2.5 border-t border-[#7a5028] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] font-black text-[#ffe078]">
                  {def.skillEffect === 'lethality' ? (
                    <Flame className="w-3.5 h-3.5 text-[#ff8b42]" />
                  ) : def.skillEffect === 'defense_hp' ? (
                    <Shield className="w-3.5 h-3.5 text-[#7bf28a]" />
                  ) : def.skillEffect === 'gather' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  ) : (
                    <Wind className="w-3.5 h-3.5 text-[#fde047]" />
                  )}
                  <span>액티브 스킬 · {def.skillName}</span>
                </div>
                <div className="text-[10px] font-bold text-[#f6e3bf] mt-0.5">{def.skillDesc}</div>
              </div>
              <button
                data-testid={'pet-activate-skill-' + def.id}
                onClick={() => onActivateSkill(def.id)}
                className={
                  'min-h-[44px] px-3 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer ' +
                  (isThisSkillActive ? 'ks-btn-green' : 'ks-btn-gold text-[#2e1603]')
                }
              >
                {isThisSkillActive ? (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{formatRemainHms(activeSkill.remainingSec)}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>발동</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Elevated Combat Buff Summary Strip (공격력 · 살상력 · 방어력 · 체력) */}
          <div
            data-testid="pet-combat-buff-summary"
            className="rounded-2xl bg-[#4a2d18] border-2 border-[#b9833a] px-3 py-2 text-[#fff5dc] shadow-sm"
          >
            <div className="flex items-center justify-between text-[10px] font-black text-[#ffd95e] mb-1.5">
              <span className="flex items-center gap-1">
                <Swords className="w-3.5 h-3.5" />
                <span>고려 영수 전투 버프 합계</span>
              </span>
              {activeSkill ? (
                <span className="px-1.5 py-0.5 rounded bg-[#166534] text-[#bbf7d0] text-[8.5px]">
                  {activeSkill.def.skillName} 활성
                </span>
              ) : (
                <span className="text-[8.5px] font-bold text-[#dec59a]">전군 상시 적용</span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-lg bg-[#2b1709] border border-[#734a20] py-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">공격력</div>
                <div className="text-[11px] font-black text-[#ffe68a] tabular-nums">+{bonuses.atkPct}%</div>
              </div>
              <div className="rounded-lg bg-[#2b1709] border border-[#734a20] py-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">살상력</div>
                <div className="text-[11px] font-black text-[#ff9f59] tabular-nums">+{bonuses.lethalityPct}%</div>
              </div>
              <div className="rounded-lg bg-[#2b1709] border border-[#734a20] py-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">방어력</div>
                <div className="text-[11px] font-black text-[#7bf28a] tabular-nums">+{bonuses.defPct}%</div>
              </div>
              <div className="rounded-lg bg-[#2b1709] border border-[#734a20] py-1">
                <div className="text-[8.5px] font-bold text-[#dec59a]">체력</div>
                <div className="text-[11px] font-black text-[#7dd3fc] tabular-nums">+{bonuses.hpPct}%</div>
              </div>
            </div>
          </div>

          {/* 1. Feed (먹이 주기 · 승급) & Live Stat Delta Preview */}
          <div className="rounded-2xl bg-[#fbf3df] border-2 border-[#c8a369] p-3 space-y-2 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-black text-[#45240b]">영수 먹이 주기 (레벨 승급)</div>
                <div className="text-[9.5px] font-bold text-[#6e4621] mt-0.5 tabular-nums">
                  {pet.level >= 50
                    ? '최고 레벨(Lv.50) 달성 완료'
                    : `Lv.${pet.level} → Lv.${pet.level + 1} · 필요 사료 ${feedCost1}개 · 예상 전투력 +${formatNum(nextPowerDelta)}`}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#4a2d18] text-[10px] font-black text-[#ffd95e] tabular-nums shrink-0">
                Lv.{pet.level}/50
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                data-testid="pet-feed-btn"
                disabled={pet.level >= 50}
                onClick={() => handleFeedWithVfx(1)}
                className="min-h-[46px] px-2.5 rounded-xl ks-btn-green text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 active:scale-95"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>먹이 주기 (승급)</span>
              </button>
              <button
                data-testid="pet-feed-batch-btn"
                disabled={pet.level >= 50}
                onClick={() => handleFeedWithVfx(5)}
                className="min-h-[46px] px-2.5 rounded-xl ks-btn-gold text-[11.5px] font-black text-[#2e1603] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 active:scale-95"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>일괄 먹이 주기 (×5)</span>
              </button>
            </div>
          </div>

          {/* 2. Breakthrough (영수 성급 돌파) */}
          <div className="rounded-2xl bg-[#fbf3df] border-2 border-[#c8a369] p-2.5 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11.5px] font-black text-[#45240b]">영수 성급 돌파</span>
                <span className="text-[10px] font-black text-[#b45309] tabular-nums">{pet.stars}/5성</span>
              </div>
              <div className="text-[9.5px] font-bold text-[#6e4621] mt-0.5">
                {pet.stars >= 5 ? '5성 최고 돌파 완료' : `필요 인장 ${starCost}개 · 돌파 시 전 능력치 대폭 상승`}
              </div>
            </div>
            <button
              data-testid="pet-breakthrough-btn"
              disabled={pet.stars >= 5}
              onClick={() => onBreakthroughPet(def.id)}
              className="min-h-[44px] px-3.5 rounded-xl ks-btn-gold text-[11px] font-black text-[#2e1603] shrink-0 cursor-pointer disabled:opacity-45 active:scale-95"
            >
              {pet.stars >= 5 ? '5성 완료' : '성급 돌파'}
            </button>
          </div>

          {/* 3. 영수 세련 (Refinement — 4 Permanent Combat Stats + Keep/Apply Comparison) */}
          <div className="rounded-xl bg-[#fbf3df] border-2 border-[#c8a369] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11.5px] font-black text-[#45240b] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#b45309]" />
                  <span>영수 세련 · 4대 전투 능력치</span>
                </div>
                <div className="text-[9.5px] font-bold text-[#7c5024]">
                  등급: 일반 · 희귀 · 영웅 · 전설 (원정 전투 공식 즉시 반영)
                </div>
              </div>
              <button
                data-testid="pet-refine-roll"
                onClick={() => onRollRefine(def.id)}
                className="px-3 py-1.5 rounded-xl ks-btn-gold text-[10.5px] font-black shrink-0 cursor-pointer"
              >
                세련 (1석)
              </button>
            </div>

            <div className="space-y-1.5">
              {STAT_ROWS.map(({ key, label }) => {
                const cur = pet.refinement[key];
                const curMeta = PET_GRADE_META[cur.grade];
                const pend = pet.pendingRefinement ? pet.pendingRefinement[key] : null;
                const pendMeta = pend ? PET_GRADE_META[pend.grade] : null;
                const diff = pend ? Math.round((pend.value - cur.value) * 10) / 10 : 0;

                return (
                  <div
                    key={key}
                    className="rounded-lg bg-[#f2e3c0] border border-[#d1b078] px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-[10.5px] font-black text-[#3e220c]">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-0.5 rounded text-[9px] font-black border"
                        style={{
                          backgroundColor: curMeta.bg,
                          color: curMeta.text,
                          borderColor: curMeta.border,
                        }}
                      >
                        {curMeta.label} +{cur.value.toFixed(1)}%
                      </span>

                      {pend && pendMeta && (
                        <>
                          <ArrowRight className="w-3 h-3 text-[#784b1e] shrink-0" />
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-black border"
                            style={{
                              backgroundColor: pendMeta.bg,
                              color: pendMeta.text,
                              borderColor: pendMeta.border,
                            }}
                          >
                            {pendMeta.label} +{pend.value.toFixed(1)}%
                          </span>
                          <span
                            className={
                              'text-[9px] font-black tabular-nums ' +
                              (diff >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]')
                            }
                          >
                            {diff >= 0 ? '+' + diff.toFixed(1) : diff.toFixed(1)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {pet.pendingRefinement && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  data-testid="pet-refine-keep"
                  onClick={() => onResolveRefine(def.id, 'keep')}
                  className="py-1.5 rounded-xl ks-btn-wood text-[11px] font-black text-[#fff5dc] cursor-pointer"
                >
                  세련 유지
                </button>
                <button
                  data-testid="pet-refine-apply"
                  onClick={() => onResolveRefine(def.id, 'apply')}
                  className="py-1.5 rounded-xl ks-btn-green text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>세련 적용</span>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
