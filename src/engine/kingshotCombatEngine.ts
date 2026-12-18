import { CASTLE_SKINS, HEROES, TECH_TREE, getAllianceTechBonuses, getHeroStats, getIslandBonuses, getPetCombatBonuses, getTruegoldBonuses, getHeroBondBonuses } from '../data/gameData';
import type { GameState, GovernorGearSlot, HeroGearSlot, RallyJoiner } from '../types';

export type ExpeditionTroopType = 'infantry' | 'cavalry' | 'archer';

export interface ExpeditionTroopMix {
  infantry: number;
  cavalry: number;
  archer: number;
}

export interface ExpeditionAccountStats {
  atkPct: number;
  lethalityPct: number;
  defPct: number;
  hpPct: number;
}

export interface ExpeditionBattleInput {
  state: GameState;
  allyHeroes: string[];
  allyTroops: ExpeditionTroopMix;
  enemyTroops: ExpeditionTroopMix;
  enemyTier?: number;
  enemyStatMult?: number;
  isRally?: boolean;
  rallyJoiners?: RallyJoiner[];
  isBearHunt?: boolean;
  seed?: number;
}

export interface ExpeditionBattleResult {
  result: 'victory' | 'defeat';
  totalRounds: number;
  skillMod: number;
  damageUp: number;
  oppDefDown: number;
  oppDmgDown: number;
  defUp: number;
  counterTriggers: number;
  cavalryFlanks: number;
  allyStartTroops: number;
  allySurviving: number;
  allyLightWounded: number;
  allyHeavyWounded: number;
  allyWoundedByType: ExpeditionTroopMix;
  enemyStartTroops: number;
  enemyKilled: number;
  enemyLightWounded: number;
  enemyHeavyWounded: number;
  totalDamageDealt: number;
  heroDamages: Record<string, number>;
  joinerSkillsApplied: string[];
  roundLogs: string[];
  troopStatSummary: {
    atkPct: number;
    lethalityPct: number;
    defPct: number;
    hpPct: number;
  };
}

function createRng(seed: number): () => number {
  let s = (seed | 0) || 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

const BASE_TROOP_RATIOS: Record<ExpeditionTroopType, { atk: number; hp: number; lethality: number; def: number; label: string }> = {
  infantry: { atk: 1.0, hp: 3.0, lethality: 10, def: 10, label: '신보군' },
  cavalry: { atk: 3.0, hp: 1.0, lethality: 10, def: 10, label: '신기군' },
  archer: { atk: 4.0, hp: 0.75, lethality: 10, def: 10, label: '궁병대' },
};

function getCounterMod(attacker: ExpeditionTroopType, defender: ExpeditionTroopType): { mod: number; triggered: boolean } {
  if (
    (attacker === 'infantry' && defender === 'cavalry') ||
    (attacker === 'cavalry' && defender === 'archer') ||
    (attacker === 'archer' && defender === 'infantry')
  ) {
    return { mod: 1.1, triggered: true };
  }
  return { mod: 1.0, triggered: false };
}

export function computeExpeditionAccountStats(state: GameState, heroIds: string[]): ExpeditionAccountStats {
  let atkBonus = 0;
  let lethalityBonus = 0;
  let defBonus = 0;
  let hpBonus = 0;

  const slots: HeroGearSlot[] = ['helm', 'armor', 'gloves', 'boots'];
  for (const hid of heroIds.slice(0, 3)) {
    const hs = state.heroes[hid];
    if (!hs?.unlocked) continue;
    const st = getHeroStats(hid, state);
    atkBonus += Math.min(0.18, st.atk / 2200);
    defBonus += Math.min(0.15, st.def / 1800);
    hpBonus += Math.min(0.15, st.hp / 16000);
    if (hs.gearSlots) {
      for (const sl of slots) {
        const g = hs.gearSlots[sl];
        if (!g) continue;
        const enh = g.enhLevel * 0.0025;
        const mast = g.masteryLevel * 0.014;
        if (sl === 'helm' || sl === 'boots') {
          atkBonus += enh;
          lethalityBonus += mast;
        } else {
          defBonus += enh;
          hpBonus += mast;
        }
      }
    }
    if (hs.exclusiveWeaponLevel && hs.exclusiveWeaponLevel > 0) {
      lethalityBonus += hs.exclusiveWeaponLevel * 0.02;
      atkBonus += hs.exclusiveWeaponLevel * 0.015;
    }
  }

  const govSlots: GovernorGearSlot[] = ['helm', 'armor', 'sword', 'belt', 'necklace', 'ring'];
  if (state.governorGear) {
    for (const sl of govSlots) {
      const lv = state.governorGear[sl] || 0;
      atkBonus += lv * 0.016;
      defBonus += lv * 0.016;
    }
  }
  if (state.governorCharms) {
    for (const sl of govSlots) {
      const charms = state.governorCharms[sl] || [0, 0, 0];
      for (const clv of charms) {
        lethalityBonus += clv * 0.012;
        hpBonus += clv * 0.012;
      }
    }
  }

  for (const t of TECH_TREE) {
    const lv = state.tech[t.id] || 0;
    if (lv <= 0) continue;
    if (t.branch === 'military') {
      const pct = (lv * t.percentPerLevel) / 100;
      atkBonus += pct * 0.65;
      lethalityBonus += pct * 0.45;
      defBonus += pct * 0.55;
      hpBonus += pct * 0.45;
    }
  }

  // v23: Royal Spirit Beasts (영수) permanent refinement + active skill buffs
  const petBonuses = getPetCombatBonuses(state);
  atkBonus += petBonuses.atkPct / 100;
  lethalityBonus += petBonuses.lethalityPct / 100;
  defBonus += petBonuses.defPct / 100;
  hpBonus += petBonuses.hpPct / 100;

  // v24: Truegold (진금 승급) + Goryeo Island (고려 별서) permanent combat buffs
  const tgBonuses = getTruegoldBonuses(state);
  atkBonus += tgBonuses.atkPct / 100;
  lethalityBonus += tgBonuses.lethalityPct / 100;
  defBonus += tgBonuses.defPct / 100;
  hpBonus += tgBonuses.hpPct / 100;

  const islandBonuses = getIslandBonuses(state);
  atkBonus += islandBonuses.atkPct / 100;
  lethalityBonus += islandBonuses.lethalityPct / 100;
  hpBonus += islandBonuses.hpPct / 100;

  // v22: Alliance Tech combat bonuses + captured Sanctuary buffs
  const alTech = getAllianceTechBonuses(state);
  atkBonus += alTech.atkPct / 100;
  lethalityBonus += alTech.lethalityPct / 100;
  defBonus += alTech.defPct / 100;
  hpBonus += alTech.hpPct / 100;

  if (state.castleBattle?.sanctuaries) {
    for (const sc of state.castleBattle.sanctuaries) {
      if (!sc.captured) continue;
      if (sc.id === 'sanc_songak') {
        atkBonus += 0.05;
      } else if (sc.id === 'sanc_seogyeong') {
        defBonus += 0.06;
        hpBonus += 0.06;
      }
    }
  }

  const vip = state.vipLevel || 1;
  atkBonus += vip * 0.018;
  lethalityBonus += vip * 0.012;
  defBonus += vip * 0.015;
  hpBonus += vip * 0.015;

  const activeSkin = CASTLE_SKINS.find((s) => s.id === (state.activeCastleSkin || 'manwoldae'));
  if (activeSkin && activeSkin.buffPercent > 0) {
    if (activeSkin.buffType === 'atk') {
      atkBonus += activeSkin.buffPercent / 100;
      lethalityBonus += (activeSkin.buffPercent * 0.5) / 100;
    } else if (activeSkin.buffType === 'def') {
      defBonus += activeSkin.buffPercent / 100;
      hpBonus += (activeSkin.buffPercent * 0.5) / 100;
    }
  }

  const now = Date.now();
  if (state.activeBuffs) {
    if ((state.activeBuffs.mobilization || 0) > now || (state.activeBuffs.combat || 0) > now) {
      atkBonus += 0.12;
      lethalityBonus += 0.1;
    }
    if ((state.activeBuffs.defense || 0) > now) {
      defBonus += 0.12;
      hpBonus += 0.1;
    }
  }

  // v25: Hero Codex & Historical Bonds passive bonuses
  const bondBonuses = getHeroBondBonuses(state);
  atkBonus += bondBonuses.atkPct / 100;
  defBonus += bondBonuses.defPct / 100;
  lethalityBonus += bondBonuses.lethalityPct / 100;
  hpBonus += bondBonuses.hpPct / 100;

  return {
    atkPct: Number((1 + atkBonus).toFixed(2)),
    lethalityPct: Number((1 + lethalityBonus).toFixed(2)),
    defPct: Number((1 + defBonus).toFixed(2)),
    hpPct: Number((1 + hpBonus).toFixed(2)),
  };
}

type JoinerSkillKind = 'damageUp' | 'oppDefDown' | 'oppDmgDown' | 'defUp';

interface HeroExpeditionEffect {
  kind: JoinerSkillKind;
  baseVal: number;
  label: string;
}

function getHeroFirstExpeditionEffect(heroId: string, skillLevel = 1): HeroExpeditionEffect {
  const lvMult = 1 + Math.max(0, skillLevel - 1) * 0.2;
  switch (heroId) {
    case 'gang_gamchan':
      return { kind: 'damageUp', baseVal: 0.12 * lvMult, label: '강감찬 · 흥화진 수공 (피해량 증가)' };
    case 'cheok_jungyeong':
      return { kind: 'damageUp', baseVal: 0.14 * lvMult, label: '척준경 · 소드 마스터 돌파 (피해량 증가)' };
    case 'choe_museon':
      return { kind: 'oppDefDown', baseVal: 0.12 * lvMult, label: '최무선 · 화약 병기 혁신 (적 방어력 감소)' };
    case 'yun_gwan':
      return { kind: 'oppDefDown', baseVal: 0.11 * lvMult, label: '윤관 · 동북 9성 개척 (적 방어력 감소)' };
    case 'yang_gyu':
      return { kind: 'damageUp', baseVal: 0.15 * lvMult, label: '양규 · 곽주 탈환 기습 (피해량 증가)' };
    case 'wang_geon':
      return { kind: 'damageUp', baseVal: 0.15 * lvMult, label: '태조 왕건 · 고려 개국 군주 (피해량 증가)' };
    case 'choe_yeong':
      return { kind: 'defUp', baseVal: 0.12 * lvMult, label: '최영 · 백전불패 충절 (아군 방어 강화)' };
    case 'bae_jungson':
      return { kind: 'defUp', baseVal: 0.11 * lvMult, label: '배중손 · 용장성 결사 항전 (아군 방어 강화)' };
    case 'seo_hee':
      return { kind: 'oppDmgDown', baseVal: 0.1 * lvMult, label: '서희 · 명재상의 치세 (적 피해량 감소)' };
    case 'kim_yunhu':
    default:
      return { kind: 'oppDmgDown', baseVal: 0.1 * lvMult, label: '김윤후 · 항마군 의병 결집 (적 피해량 감소)' };
  }
}

const DEFAULT_JOINER_HERO_POOL = ['gang_gamchan', 'yang_gyu', 'choe_museon', 'cheok_jungyeong'];

export function simulateKingshotExpeditionBattle(input: ExpeditionBattleInput): ExpeditionBattleResult {
  const { state, isRally = false, isBearHunt = false } = input;
  const heroes = (input.allyHeroes.length > 0 ? input.allyHeroes : ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu']).slice(0, 3);
  const rng = createRng(
    input.seed ??
      Math.floor(
        (input.allyTroops.infantry * 31 +
          input.allyTroops.cavalry * 17 +
          input.allyTroops.archer * 13 +
          input.enemyTroops.infantry * 7 +
          Date.now()) %
          100000000
      )
  );

  const accountStats = computeExpeditionAccountStats(state, heroes);

  let allyDamageUpAdd = 0;
  let allyOppDefDownAdd = 0;
  let allyOppDmgDownAdd = 0;
  let allyDefUpAdd = 0;

  for (const hid of heroes) {
    const lv = state.heroes[hid]?.expeditionSkillLevels?.[0] ?? 1;
    const eff = getHeroFirstExpeditionEffect(hid, lv);
    if (eff.kind === 'damageUp') allyDamageUpAdd += eff.baseVal;
    else if (eff.kind === 'oppDefDown') allyOppDefDownAdd += eff.baseVal;
    else if (eff.kind === 'oppDmgDown') allyOppDmgDownAdd += eff.baseVal;
    else if (eff.kind === 'defUp') allyDefUpAdd += eff.baseVal;
  }

  const joinerSkillsApplied: string[] = [];
  if (isRally && input.rallyJoiners && input.rallyJoiners.length > 0) {
    const top4 = input.rallyJoiners.slice(0, 4);
    top4.forEach((j, idx) => {
      const joinHeroId = j.heroId || DEFAULT_JOINER_HERO_POOL[idx % DEFAULT_JOINER_HERO_POOL.length];
      const eff = getHeroFirstExpeditionEffect(joinHeroId, 2);
      if (eff.kind === 'damageUp') allyDamageUpAdd += eff.baseVal * 0.7;
      else if (eff.kind === 'oppDefDown') allyOppDefDownAdd += eff.baseVal * 0.7;
      else if (eff.kind === 'oppDmgDown') allyOppDmgDownAdd += eff.baseVal * 0.7;
      else if (eff.kind === 'defUp') allyDefUpAdd += eff.baseVal * 0.7;
      joinerSkillsApplied.push(j.name + '(' + (HEROES[joinHeroId]?.name || '명장') + ' 1스킬)');
    });
  }

  const damageUp = Number((1 + allyDamageUpAdd).toFixed(2));
  const oppDefDown = Number((1 + allyOppDefDownAdd).toFixed(2));
  const oppDmgDown = Number((1 + allyOppDmgDownAdd).toFixed(2));
  const defUp = Number((1 + allyDefUpAdd).toFixed(2));

  const allySkillMod = Number((damageUp * oppDefDown).toFixed(2));
  const enemySkillMod = Number((1 / (oppDmgDown * defUp)).toFixed(2));

  const allyTierScale: Record<ExpeditionTroopType, number> = {
    infantry: 1 + ((state.troops.infantry?.tier || 1) - 1) * 0.28,
    cavalry: 1 + ((state.troops.cavalry?.tier || 1) - 1) * 0.28,
    archer: 1 + ((state.troops.archer?.tier || 1) - 1) * 0.28,
  };
  const enemyTierScale = 1 + (Math.max(1, input.enemyTier ?? 1) - 1) * 0.24;
  const enemyMult = input.enemyStatMult ?? 0.92;

  const ally: ExpeditionTroopMix = {
    infantry: Math.max(0, Math.round(input.allyTroops.infantry)),
    cavalry: Math.max(0, Math.round(input.allyTroops.cavalry)),
    archer: Math.max(0, Math.round(input.allyTroops.archer)),
  };
  const enemy: ExpeditionTroopMix = {
    infantry: Math.max(0, Math.round(input.enemyTroops.infantry)),
    cavalry: Math.max(0, Math.round(input.enemyTroops.cavalry)),
    archer: Math.max(0, Math.round(input.enemyTroops.archer)),
  };

  const allyStartTroops = Math.max(1, ally.infantry + ally.cavalry + ally.archer);
  const enemyStartTroops = Math.max(1, enemy.infantry + enemy.cavalry + enemy.archer);

  const allyLost: ExpeditionTroopMix = { infantry: 0, cavalry: 0, archer: 0 };
  let enemyKilledTotal = 0;
  let totalDamageDealt = 0;
  let counterTriggers = 0;
  let cavalryFlanks = 0;
  const roundLogs: string[] = [];

  const troopOrder: ExpeditionTroopType[] = ['infantry', 'cavalry', 'archer'];
  const maxRounds = isBearHunt ? 10 : 12;

  const pickTarget = (
    pool: ExpeditionTroopMix,
    attacker: ExpeditionTroopType,
    isAllyAttacker: boolean
  ): { target: ExpeditionTroopType | null; flanked: boolean } => {
    if (attacker === 'cavalry' && pool.infantry > 0 && pool.archer > 0 && rng() < 0.2) {
      if (isAllyAttacker) cavalryFlanks += 1;
      return { target: 'archer', flanked: true };
    }
    if (pool.infantry > 0) return { target: 'infantry', flanked: false };
    if (pool.cavalry > 0) return { target: 'cavalry', flanked: false };
    if (pool.archer > 0) return { target: 'archer', flanked: false };
    return { target: null, flanked: false };
  };

  let roundsRun = 0;

  for (let r = 1; r <= maxRounds; r++) {
    const allyAlive = ally.infantry + ally.cavalry + ally.archer;
    const enemyAlive = enemy.infantry + enemy.cavalry + enemy.archer;
    if (allyAlive <= 0 || (!isBearHunt && enemyAlive <= 0)) break;

    roundsRun = r;
    const roundHighlights: string[] = [];
    let roundEnemyKills = 0;

    const pendingEnemyLosses: ExpeditionTroopMix = { infantry: 0, cavalry: 0, archer: 0 };
    for (const attType of troopOrder) {
      const count = ally[attType];
      if (count <= 0) continue;

      const { target, flanked } = pickTarget(enemy, attType, true);
      if (!target) continue;

      const attBase = BASE_TROOP_RATIOS[attType];
      const defBase = BASE_TROOP_RATIOS[target];

      const attackStat = attBase.atk * 10 * allyTierScale[attType] * accountStats.atkPct;
      const lethalityStat = attBase.lethality * accountStats.lethalityPct;
      const enemyDefStat = defBase.def * enemyMult;
      const enemyHpStat = defBase.hp * 10 * enemyTierScale * enemyMult;

      const { mod: counterMod, triggered: counterHit } = getCounterMod(attType, target);
      if (counterHit) counterTriggers += 1;

      const rawKills =
        Math.sqrt(count) *
        ((attackStat * lethalityStat) / Math.max(1, enemyDefStat * enemyHpStat)) *
        allySkillMod *
        counterMod *
        2.35;

      const kills = isBearHunt
        ? Math.max(1, Math.round(rawKills))
        : Math.min(enemy[target] - pendingEnemyLosses[target], Math.max(1, Math.round(rawKills)));

      if (kills > 0) {
        if (!isBearHunt) {
          pendingEnemyLosses[target] += kills;
        }
        roundEnemyKills += kills;
        totalDamageDealt += Math.round(rawKills * (isBearHunt ? 1480 : 120));

        if (flanked) {
          roundHighlights.push('신기군 후열 돌파 발동! 적 ' + BASE_TROOP_RATIOS[target].label + ' ' + kills + ' 격파');
        } else if (counterHit && roundHighlights.length < 2) {
          roundHighlights.push(attBase.label + ' 상성(+10%) -> 적 ' + BASE_TROOP_RATIOS[target].label + ' ' + kills + ' 타격');
        }
      }
    }

    const pendingAllyLosses: ExpeditionTroopMix = { infantry: 0, cavalry: 0, archer: 0 };
    if (!isBearHunt) {
      for (const attType of troopOrder) {
        const count = enemy[attType];
        if (count <= 0) continue;

        const { target } = pickTarget(ally, attType, false);
        if (!target) continue;

        const attBase = BASE_TROOP_RATIOS[attType];
        const defBase = BASE_TROOP_RATIOS[target];

        const attackStat = attBase.atk * 10 * enemyTierScale * enemyMult;
        const lethalityStat = attBase.lethality * enemyMult;
        const allyDefStat = defBase.def * accountStats.defPct;
        const allyHpStat = defBase.hp * 10 * allyTierScale[target] * accountStats.hpPct;

        const { mod: counterMod } = getCounterMod(attType, target);

        const rawKills =
          Math.sqrt(count) *
          ((attackStat * lethalityStat) / Math.max(1, allyDefStat * allyHpStat)) *
          enemySkillMod *
          counterMod *
          1.35;

        const losses = Math.min(ally[target] - pendingAllyLosses[target], Math.max(0, Math.round(rawKills)));
        pendingAllyLosses[target] += losses;
      }
    }

    for (const t of troopOrder) {
      if (!isBearHunt) {
        enemy[t] = Math.max(0, enemy[t] - pendingEnemyLosses[t]);
        enemyKilledTotal += pendingEnemyLosses[t];
      } else {
        enemyKilledTotal += roundEnemyKills;
      }
      ally[t] = Math.max(0, ally[t] - pendingAllyLosses[t]);
      allyLost[t] += pendingAllyLosses[t];
    }

    if (roundHighlights.length === 0) {
      roundHighlights.push(
        isBearHunt
          ? '궁병대 집중 사격 · 대호 피해 +' + Math.round(roundEnemyKills * 1480).toLocaleString()
          : '신보군 전열 교전 · 적군 ' + roundEnemyKills + '명 격파'
      );
    }
    if (roundLogs.length < 6) {
      roundLogs.push(r + 'R: ' + roundHighlights.slice(0, 2).join(' · '));
    }
  }

  const allySurviving = ally.infantry + ally.cavalry + ally.archer;
  const enemyRemaining = enemy.infantry + enemy.cavalry + enemy.archer;
  const totalAllyLoss = allyLost.infantry + allyLost.cavalry + allyLost.archer;

  const allyHeavyWounded = isBearHunt ? 0 : Math.floor(totalAllyLoss * 0.28);
  const allyLightWounded = isBearHunt ? 0 : Math.max(0, totalAllyLoss - allyHeavyWounded);

  const allyWoundedByType: ExpeditionTroopMix = isBearHunt
    ? { infantry: 0, cavalry: 0, archer: 0 }
    : {
        infantry: Math.floor(allyLost.infantry * 0.28),
        cavalry: Math.floor(allyLost.cavalry * 0.28),
        archer: Math.floor(allyLost.archer * 0.28),
      };

  const result: 'victory' | 'defeat' =
    isBearHunt || enemyRemaining <= 0 || allySurviving >= enemyRemaining ? 'victory' : 'defeat';

  const heroDamages: Record<string, number> = {};
  const heroPowers = heroes.map((hid) => Math.max(100, getHeroStats(hid, state).power));
  const totalHeroPower = heroPowers.reduce((a, b) => a + b, 0) || 1;
  const displayTotalDmg = Math.max(isBearHunt ? 38000 : 12000, totalDamageDealt);
  heroes.forEach((hid, i) => {
    heroDamages[hid] = Math.round(displayTotalDmg * (heroPowers[i] / totalHeroPower));
  });

  const enemyHeavyWounded = isBearHunt ? 0 : Math.round(enemyKilledTotal * 0.72);
  const enemyLightWounded = isBearHunt ? 0 : Math.max(0, enemyKilledTotal - enemyHeavyWounded);

  return {
    result,
    totalRounds: Math.max(1, roundsRun),
    skillMod: allySkillMod,
    damageUp,
    oppDefDown,
    oppDmgDown,
    defUp,
    counterTriggers,
    cavalryFlanks,
    allyStartTroops,
    allySurviving,
    allyLightWounded,
    allyHeavyWounded,
    allyWoundedByType,
    enemyStartTroops,
    enemyKilled: isBearHunt ? 1 : enemyKilledTotal,
    enemyLightWounded,
    enemyHeavyWounded,
    totalDamageDealt: displayTotalDmg,
    heroDamages,
    joinerSkillsApplied,
    roundLogs,
    troopStatSummary: {
      atkPct: Math.round(accountStats.atkPct * 100),
      lethalityPct: Math.round(accountStats.lethalityPct * 100),
      defPct: Math.round(accountStats.defPct * 100),
      hpPct: Math.round(accountStats.hpPct * 100),
    },
  };
}
