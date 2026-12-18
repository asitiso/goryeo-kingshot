import { useCallback, useEffect, useRef, useState } from 'react';
import { simulateKingshotExpeditionBattle, type ExpeditionBattleResult } from './kingshotCombatEngine';
import {
  BUILDINGS,
  BUILDING_LIST,
  CHAPTER_QUESTS,
  DAILY_TASKS,
  DAILY_ACTIVITY_CHESTS,
  GROWTH_QUESTS,
  EDICTS,
  HERO_LIST,
  ALLIANCE_TECH_DEFS,
  ROYAL_OFFICE_DEFS,
  createInitialEmbassyState,
  createInitialSanctuaries,
  getAllianceTechBonuses,
  getActiveRoyalOffice,
  GOVERNOR_GEAR_DEFS,
  KVK_REWARD_MILESTONES,
  ALLIANCE_RALLY_JOINERS_POOL,
  CASTLE_SKINS,
  VIP_TIERS,
  getVipTier,
  STOREHOUSE_SUPPLY_MILESTONES,
  HERO_ROULETTE_SECTORS,
  HERO_ROULETTE_BONUS_CHESTS,
  computeTotalPower,
  TECH_TREE,
  TROOP_TIERS,
  ARENA_SHOP_ITEMS,
  HEROES,
  formatNum,
  MEAL_TIERS,
  createDefaultHeroGearSlots,
  BEAR_DAMAGE_CHESTS,
  GARRISON_FORMATIONS,
  HOG_STAGES,
  createInitialGameState,
  createInitialHallOfGovernors,
  createInitialWallGarrison,
  createInitialIntelMissions,
  generateArenaOpponents,
  getBuildingUpgradeCost,
  getDrillCampInfo,
  getGovernorCharmCost,
  getGovernorGearTierInfo,
  getHeroStats,
  PET_DEFS,
  KHITAN_DIFFICULTIES,
  KHITAN_HQ_WAVES,
  KHITAN_MILESTONES,
  KHITAN_ONLINE_WAVES,
  MOBILIZATION_MILESTONES,
  createInitialAllianceMobilization,
  createInitialKhitanVengeance,
  createInitialMobilizationTasks,
  createInitialPetsState,
  getPetCombatBonuses,
  getPetFeedCost,
  getPetStarCost,
  rollPetRefinement,
  TRUEGOLD_BUILDINGS,
  TRUEGOLD_DAILY_REFINE_LIMIT,
  TRUEGOLD_MAX_TIER,
  TRUEGOLD_SEGMENTS_PER_TIER,
  createInitialTruegoldState,
  getTruegoldRefineCost,
  getTruegoldSegmentCost,
  ISLAND_DECOS,
  ISLAND_PROSPERITY_LEVELS,
  createInitialIslandState,
  getIslandDecoCost,
  getIslandBonuses,
  MYSTIC_TRIAL_RATIOS,
  MYSTIC_TRIAL_STAGES,
  createInitialMysticTrialState,
  SWORDLAND_BUILDINGS,
  SWORDLAND_BUILDING_MAP,
  SWORDLAND_MILESTONES,
  createInitialSwordlandState,
  createInitialMarchPresets,
  getHeroBondBonuses,
} from '../data/gameData';
import type {
  TruegoldBuildingId,
  IslandDecoId,
  MysticRatioId,
  MysticTrialStageId,
  SwordlandBuildingId,
  MarchPresetSlot,
  KhitanDefenseStrategy,
  MobilizationTask,
  MobilizationTaskKind,
  PetId,
  RoyalOfficeId,
  ActiveMarch,
  RallyJoiner,
  CastleSkinId,
  TownAtmosphere, BuildingId, ChatChannel, EventCenterId, GameState, GarrisonFormation, GovernorGearSlot, HeroGearSlot, MailEntry, MailReward, MarchReport, MealTier, Resources, TroopClass, WorldTile } from '../types';
import type { GachaPullResult } from '../types';
import { sound } from './sound';
import { playAnvilClang, playCoinChime, playFanfare, playWoodClick } from '../utils/sound';

const STORAGE_KEY = 'goryeo_kingshot_save_v7';

function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const initial = createInitialGameState();
    const mergedHeroes: GameState['heroes'] = { ...initial.heroes };
    if (parsed.heroes) {
      for (const [hid, hval] of Object.entries(parsed.heroes)) {
        const base = initial.heroes[hid];
        if (!base) continue;
        mergedHeroes[hid] = {
          ...base,
          ...hval,
          starSegments: typeof hval.starSegments === 'number' ? hval.starSegments : (base.starSegments ?? 0),
          conquestSkillLevels: Array.isArray(hval.conquestSkillLevels) && hval.conquestSkillLevels.length === 3
            ? hval.conquestSkillLevels
            : base.conquestSkillLevels || [1, 1, 1],
          expeditionSkillLevels: Array.isArray(hval.expeditionSkillLevels) && hval.expeditionSkillLevels.length === 3
            ? hval.expeditionSkillLevels
            : base.expeditionSkillLevels || [1, 1, 1],
          gearSlots: hval.gearSlots
            ? {
                helm: { enhLevel: hval.gearSlots.helm?.enhLevel ?? 0, masteryLevel: hval.gearSlots.helm?.masteryLevel ?? 0 },
                armor: { enhLevel: hval.gearSlots.armor?.enhLevel ?? 0, masteryLevel: hval.gearSlots.armor?.masteryLevel ?? 0 },
                gloves: { enhLevel: hval.gearSlots.gloves?.enhLevel ?? 0, masteryLevel: hval.gearSlots.gloves?.masteryLevel ?? 0 },
                boots: { enhLevel: hval.gearSlots.boots?.enhLevel ?? 0, masteryLevel: hval.gearSlots.boots?.masteryLevel ?? 0 },
              }
            : createDefaultHeroGearSlots(hval.gearLevel || 1),
          exclusiveWeaponLevel: typeof hval.exclusiveWeaponLevel === 'number' ? hval.exclusiveWeaponLevel : (base.exclusiveWeaponLevel ?? 0),
        };
      }
    }
    return {
      ...initial,
      ...parsed,
      resources: { ...initial.resources, ...(parsed.resources || {}) },
      buildings: { ...initial.buildings, ...(parsed.buildings || {}) },
      heroes: mergedHeroes,
      drillCampSlots: Array.isArray(parsed.drillCampSlots) ? parsed.drillCampSlots : initial.drillCampSlots,
      stamina: typeof parsed.stamina === 'number' ? parsed.stamina : initial.stamina,
      staminaUpdatedAt: typeof parsed.staminaUpdatedAt === 'number' ? parsed.staminaUpdatedAt : Date.now(),
      intelMissions: Array.isArray(parsed.intelMissions) && parsed.intelMissions.length > 0 ? parsed.intelMissions : initial.intelMissions,
      intelResetAt: typeof parsed.intelResetAt === 'number' ? parsed.intelResetAt : Date.now() + 8 * 3600 * 1000,
      arenaAttemptsLeft: typeof parsed.arenaAttemptsLeft === 'number' ? parsed.arenaAttemptsLeft : initial.arenaAttemptsLeft,
      arenaCoins: typeof parsed.arenaCoins === 'number' ? parsed.arenaCoins : initial.arenaCoins,
      arenaOpponents: Array.isArray(parsed.arenaOpponents) && parsed.arenaOpponents.length === 3 ? parsed.arenaOpponents : initial.arenaOpponents,
      mealTier: parsed.mealTier || initial.mealTier,
      sickVillagers: typeof parsed.sickVillagers === 'number' ? parsed.sickVillagers : initial.sickVillagers,
      troops: { ...initial.troops, ...(parsed.troops || {}) },
      alliance: {
        ...initial.alliance,
        ...(parsed.alliance || {}),
        techs: { ...(initial.alliance.techs || {}), ...(parsed.alliance?.techs || {}) },
      },
      governorGear: {
        ...(initial.governorGear || { helm: 2, necklace: 1, ring: 1, sword: 2, armor: 3, belt: 1 }),
        ...(parsed.governorGear || {}),
      },
      governorCharms: {
        ...(initial.governorCharms || {
          helm: [1, 1, 1],
          necklace: [1, 1, 1],
          ring: [1, 1, 1],
          sword: [1, 1, 1],
          armor: [2, 1, 1],
          belt: [1, 1, 1],
        }),
        ...(parsed.governorCharms || {}),
      },
      vipPoints: typeof parsed.vipPoints === 'number' ? parsed.vipPoints : initial.vipPoints,
      vipDailyChestClaimed: parsed.vipDailyChestClaimed ?? false,
      vipDailyPointsClaimed: parsed.vipDailyPointsClaimed ?? false,
      bag: {
        ...initial.bag,
        ...(parsed.bag || {}),
        pet_food: typeof parsed.bag?.pet_food === 'number' ? parsed.bag.pet_food : initial.bag.pet_food,
        pet_seal: typeof parsed.bag?.pet_seal === 'number' ? parsed.bag.pet_seal : initial.bag.pet_seal,
        pet_refine_stone: typeof parsed.bag?.pet_refine_stone === 'number' ? parsed.bag.pet_refine_stone : initial.bag.pet_refine_stone,
      },
      pets: parsed.pets?.pets
        ? {
            ...createInitialPetsState(),
            ...parsed.pets,
            pets: {
              ...createInitialPetsState().pets,
              ...parsed.pets.pets,
            },
          }
        : createInitialPetsState(),
      embassy: parsed.embassy
        ? {
            ...createInitialEmbassyState(),
            ...parsed.embassy,
            helpRequests: Array.isArray(parsed.embassy.helpRequests) && parsed.embassy.helpRequests.length > 0
              ? parsed.embassy.helpRequests
              : createInitialEmbassyState().helpRequests,
            reinforcements: Array.isArray(parsed.embassy.reinforcements)
              ? parsed.embassy.reinforcements
              : createInitialEmbassyState().reinforcements,
          }
        : createInitialEmbassyState(),
      castleBattle: {
        ...initial.castleBattle,
        ...(parsed.castleBattle || {}),
        turrets: parsed.castleBattle?.turrets?.length === 4 ? parsed.castleBattle.turrets : initial.castleBattle.turrets,
        sanctuaries:
          Array.isArray(parsed.castleBattle?.sanctuaries) && parsed.castleBattle.sanctuaries.length > 0
            ? parsed.castleBattle.sanctuaries
            : createInitialSanctuaries(),
        claimedRewards: Array.isArray(parsed.castleBattle?.claimedRewards) ? parsed.castleBattle.claimedRewards : [],
        claimedParticipationChests: Array.isArray(parsed.castleBattle?.claimedParticipationChests)
          ? parsed.castleBattle.claimedParticipationChests
          : [],
      },
      events: {
        khitanVengeance: parsed.events?.khitanVengeance
          ? { ...createInitialKhitanVengeance(), ...parsed.events.khitanVengeance }
          : createInitialKhitanVengeance(),
        allianceMobilization: parsed.events?.allianceMobilization
          ? {
              ...createInitialAllianceMobilization(),
              ...parsed.events.allianceMobilization,
              tasks:
                Array.isArray(parsed.events.allianceMobilization.tasks) &&
                parsed.events.allianceMobilization.tasks.length === 6
                  ? parsed.events.allianceMobilization.tasks
                  : createInitialMobilizationTasks(1),
            }
          : createInitialAllianceMobilization(),
        ...initial.events,
        ...(parsed.events || {}),
        eventScores: {
          ...(initial.events.eventScores || { tiger: 340, waegu: 220, growth: 380 }),
          ...(parsed.events?.eventScores || {}),
        },
        claimedMilestones: {
          ...(initial.events.claimedMilestones || { tiger: [], waegu: [], growth: [] }),
          ...(parsed.events?.claimedMilestones || {}),
        },
        growthMissionsClaimed: Array.isArray(parsed.events?.growthMissionsClaimed)
          ? parsed.events.growthMissionsClaimed
          : initial.events.growthMissionsClaimed || [],
        bearDamageChestsClaimed: Array.isArray(parsed.events?.bearDamageChestsClaimed)
          ? parsed.events.bearDamageChestsClaimed
          : [],
        bearRallyHeroes: Array.isArray(parsed.events?.bearRallyHeroes) && parsed.events.bearRallyHeroes.length === 3
          ? parsed.events.bearRallyHeroes
          : ['yang_gyu', 'gang_gamchan', 'cheok_jungyeong'],
        hallOfGovernors: parsed.events?.hallOfGovernors
          ? {
              activeStage: parsed.events.hallOfGovernors.activeStage || 1,
              stagePoints:
                Array.isArray(parsed.events.hallOfGovernors.stagePoints) &&
                parsed.events.hallOfGovernors.stagePoints.length === 5
                  ? parsed.events.hallOfGovernors.stagePoints
                  : createInitialHallOfGovernors().stagePoints,
              claimedChests: {
                ...createInitialHallOfGovernors().claimedChests,
                ...(parsed.events.hallOfGovernors.claimedChests || {}),
              },
            }
          : createInitialHallOfGovernors(),
        heroRoulette: parsed.events?.heroRoulette
          ? {
              freeSpinUsed: Boolean(parsed.events.heroRoulette.freeSpinUsed),
              totalSpins: typeof parsed.events.heroRoulette.totalSpins === 'number' ? parsed.events.heroRoulette.totalSpins : 0,
              claimedBonusChests: Array.isArray(parsed.events.heroRoulette.claimedBonusChests)
                ? parsed.events.heroRoulette.claimedBonusChests
                : [],
            }
          : { freeSpinUsed: false, totalSpins: 0, claimedBonusChests: [] },
      },
      storehouseSupply: parsed.storehouseSupply
        ? {
            sessionStartedAt:
              typeof parsed.storehouseSupply.sessionStartedAt === 'number'
                ? parsed.storehouseSupply.sessionStartedAt
                : Date.now(),
            claimedIndices: Array.isArray(parsed.storehouseSupply.claimedIndices)
              ? parsed.storehouseSupply.claimedIndices
              : [],
          }
        : { sessionStartedAt: Date.now(), claimedIndices: [] },
      truegold: parsed.truegold
        ? {
            ...createInitialTruegoldState(),
            ...parsed.truegold,
            buildings: {
              ...createInitialTruegoldState().buildings,
              ...(parsed.truegold.buildings || {}),
            },
          }
        : createInitialTruegoldState(),
      island: parsed.island
        ? {
            ...createInitialIslandState(),
            ...parsed.island,
            slots:
              Array.isArray(parsed.island.slots) && parsed.island.slots.length === 12
                ? parsed.island.slots
                : createInitialIslandState().slots,
            claimedProsperityLevels: Array.isArray(parsed.island.claimedProsperityLevels)
              ? parsed.island.claimedProsperityLevels
              : [],
          }
        : createInitialIslandState(),
      mysticTrial: parsed.mysticTrial
        ? {
            ...createInitialMysticTrialState(),
            ...parsed.mysticTrial,
            clearedStages: {
              ...createInitialMysticTrialState().clearedStages,
              ...(parsed.mysticTrial.clearedStages || {}),
            },
          }
        : createInitialMysticTrialState(),
      swordland: parsed.swordland
        ? {
            ...createInitialSwordlandState(),
            ...parsed.swordland,
            buildings: {
              ...createInitialSwordlandState().buildings,
              ...(parsed.swordland.buildings || {}),
            },
            claimedMilestones: Array.isArray(parsed.swordland.claimedMilestones)
              ? parsed.swordland.claimedMilestones
              : [],
            logs: Array.isArray(parsed.swordland.logs) ? parsed.swordland.logs : [],
          }
        : createInitialSwordlandState(),
      marchPresets:
        Array.isArray(parsed.marchPresets) && parsed.marchPresets.length === 6
          ? parsed.marchPresets
          : createInitialMarchPresets(),
      wallGarrison: parsed.wallGarrison
        ? {
            ...createInitialWallGarrison(),
            ...parsed.wallGarrison,
            heroes:
              Array.isArray(parsed.wallGarrison.heroes) && parsed.wallGarrison.heroes.length > 0
                ? parsed.wallGarrison.heroes.slice(0, 3)
                : createInitialWallGarrison().heroes,
          }
        : createInitialWallGarrison(),
      mails: Array.isArray(parsed.mails) && parsed.mails.length > 0 ? parsed.mails : initial.mails,
      chatMessages: Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0 ? parsed.chatMessages : initial.chatMessages,
      chatUnread: typeof parsed.chatUnread === 'number' ? parsed.chatUnread : initial.chatUnread ?? 2,
      claimedChapterChests: Array.isArray(parsed.claimedChapterChests) ? parsed.claimedChapterChests : [],
      dailyProgress: {
        ...(initial.dailyProgress || { collect: 1, recruit: 0, train: 1, research: 0, intel: 0, arena: 0, help: 1 }),
        ...(parsed.dailyProgress || {}),
      },
      dailyActivityPoints: typeof parsed.dailyActivityPoints === 'number' ? parsed.dailyActivityPoints : 0,
      dailyActivityChestsClaimed: Array.isArray(parsed.dailyActivityChestsClaimed) ? parsed.dailyActivityChestsClaimed : [],
      growthQuestsClaimed: Array.isArray(parsed.growthQuestsClaimed) ? parsed.growthQuestsClaimed : [],
      townAtmosphere: parsed.townAtmosphere === 'dusk' || parsed.townAtmosphere === 'night' ? parsed.townAtmosphere : 'day',
      unlockedCastleSkins:
        Array.isArray(parsed.unlockedCastleSkins) && parsed.unlockedCastleSkins.length > 0
          ? parsed.unlockedCastleSkins
          : ['manwoldae'],
      activeCastleSkin: parsed.activeCastleSkin || 'manwoldae',
      stats: { ...initial.stats, ...(parsed.stats || {}) },
      marchReports: Array.isArray(parsed.marchReports) ? parsed.marchReports : [],
    };
  } catch {
    return createInitialGameState();
  }
}

function buildWorldBattleReportMail(
  prev: GameState,
  m: ActiveMarch,
  rewards: Partial<Resources>,
  defeated: number | undefined,
  now: number
): { mail: MailEntry; sim: ExpeditionBattleResult | null } {
  const isGather =
    m.tileType === 'rice' || m.tileType === 'wood' || m.tileType === 'stone' || m.tileType === 'iron';
  const heroes = (m.heroes && m.heroes.length > 0 ? m.heroes : ['gang_gamchan', 'cheok_jungyeong', 'yang_gyu']).slice(0, 3);
  const activeJoiners = (m.rallyJoiners || []).filter((j) => j.joinedAt <= now);
  const joinerTroops = activeJoiners.reduce((acc, j) => acc + j.troops, 0);
  const allyTroopsTotal = Math.max(30, m.troopsSent + joinerTroops);

  if (isGather) {
    return {
      sim: null,
      mail: {
        id: 'mail_march_' + m.id,
        category: 'battle',
        title: '[채집 완료] ' + m.tileName + ' 자원 수송 귀환',
        sender: '개경 병마사',
        body:
          m.tileName +
          ' 채집 임무를 성공적으로 마치고 아군 ' +
          allyTroopsTotal +
          '명이 안전하게 귀환했습니다. 채집한 자원은 영지 창고에 즉시 입고되었습니다.',
        createdAt: now,
        read: false,
        claimed: true,
        rewards,
      },
    };
  }

  const mix = m.troopMix || {
    infantry: Math.round(allyTroopsTotal * 0.5),
    cavalry: Math.round(allyTroopsTotal * 0.2),
    archer: Math.max(10, allyTroopsTotal - Math.round(allyTroopsTotal * 0.7)),
  };
  // Add joiner troops proportionally into rally army
  const allyMix = m.troopMix
    ? {
        infantry: mix.infantry + Math.round(joinerTroops * 0.45),
        cavalry: mix.cavalry + Math.round(joinerTroops * 0.25),
        archer: mix.archer + Math.round(joinerTroops * 0.3),
      }
    : mix;

  const enemyTotal = Math.max(60, Math.round(allyTroopsTotal * (m.tileType === 'boss' ? 0.92 : 0.74)));
  const enemyMix = {
    infantry: Math.round(enemyTotal * 0.45),
    cavalry: Math.round(enemyTotal * 0.25),
    archer: Math.max(10, enemyTotal - Math.round(enemyTotal * 0.7)),
  };

  const sim = simulateKingshotExpeditionBattle({
    state: prev,
    allyHeroes: heroes,
    allyTroops: allyMix,
    enemyTroops: enemyMix,
    enemyTier: m.tileType === 'boss' ? 3 : 2,
    enemyStatMult: m.tileType === 'boss' ? 1.02 : 0.88,
    isRally: Boolean(m.isRally),
    rallyJoiners: activeJoiners,
  });

  const joinerNames = activeJoiners.map((j) => '[' + j.allianceTag + '] ' + j.name);
  const rallyNote =
    m.isRally && joinerNames.length > 0
      ? ' 연맹 합류 부대(' + joinerNames.join(', ') + ')의 1번 원정 스킬이 합산·곱연산 적용되어 대승을 거두었습니다.'
      : ' 출전 3영웅의 정교한 병종 편성과 원정 전투 공식에 따라 적군을 격파했습니다.';

  return {
    sim,
    mail: {
      id: 'mail_battle_' + m.id,
      category: 'battle',
      title: (m.isRally ? '[집결 ' : '[토벌 ') + (sim.result === 'victory' ? '대승] ' : '고전] ') + m.tileName + ' 격파 보고서',
      sender: '개경 군기감',
      body: m.tileName + ' 토벌 작전이 ' + sim.totalRounds + '라운드 끝에 종료되었습니다.' + rallyNote + ' 중상병은 혜민국으로 이송되었습니다.',
      createdAt: now,
      read: false,
      claimed: true,
      rewards,
      battle: {
        result: sim.result,
        location: m.tileName,
        enemiesKilled: Math.max(defeated ?? 0, sim.enemyKilled),
        heroes,
        waveOrStage: (m.isRally ? '연맹 집결 토벌' : '월드맵 원정 토벌') + ' · ' + sim.totalRounds + 'R',
        allyTroops: sim.allyStartTroops,
        enemyTroops: sim.enemyStartTroops,
        allyLightWounded: sim.allyLightWounded,
        allyHeavyWounded: sim.allyHeavyWounded,
        enemyLightWounded: sim.enemyLightWounded,
        enemyHeavyWounded: sim.enemyHeavyWounded,
        heroDamages: sim.heroDamages,
        formulaAnalysis: {
          totalRounds: sim.totalRounds,
          skillMod: sim.skillMod,
          counterTriggers: sim.counterTriggers,
          cavalryFlanks: sim.cavalryFlanks,
          joinerSkillsApplied: sim.joinerSkillsApplied,
          roundLogs: sim.roundLogs,
          troopStatSummary: sim.troopStatSummary,
        },
      },
    },
  };
}
function withHogPoints(prev: GameState, dayIndex: 0 | 1 | 2 | 3, pts: number): GameState['events'] {
  const hog = prev.events.hallOfGovernors || createInitialHallOfGovernors();
  const nextPts: [number, number, number, number, number] = [...hog.stagePoints] as [
    number,
    number,
    number,
    number,
    number,
  ];
  nextPts[dayIndex] += pts;
  nextPts[4] += Math.round(pts * 0.65);
  return {
    ...prev.events,
    hallOfGovernors: {
      ...hog,
      stagePoints: nextPts,
    },
  };
}

export function useGameState() {
  const [state, setState] = useState<GameState>(loadSavedState);
  const [toast, setToast] = useState<string | null>(null);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync sound toggle
  useEffect(() => {
    sound.enabled = state.soundEnabled;
  }, [state.soundEnabled]);

  // Auto-save every 4 seconds & on unload
  useEffect(() => {
    const save = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
      } catch {
        // ignore quota
      }
    };
    const id = setInterval(save, 4000);
    window.addEventListener('beforeunload', save);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', save);
    };
  }, [state]);

  // 1-second simulation tick: production, construction, research, training, marches
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setState((prev) => {
        let changed = false;
        const nextResources = { ...prev.resources };
        const nextBuildings = { ...prev.buildings };
        let nextTroops = { ...prev.troops };
        let nextTech = prev.tech;
        let nextResearch = prev.activeResearch;
        let nextMarches = prev.marches;
        let nextReports = prev.marchReports || [];
        let nextMails = prev.mails || [];
        const nextStats = { ...prev.stats };

        // Buff multipliers
        const prodBoost = (prev.activeBuffs.prod_boost || 0) > now ? 2.0 : 1.0;
        const mealMult = MEAL_TIERS[prev.mealTier || 'standard']?.prodMult ?? 1.0;
        const moraleMult = (0.65 + (prev.morale / 100) * 0.55) * mealMult;
        const seoBonus = prev.heroes.seo_hee?.unlocked ? 1.15 : 1.0;
        const vipProdMult = 1 + getVipTier(prev.vipLevel).prodPct / 100;

        // 1. Resource production & building upgrade completion
        const prevBuiltCount = BUILDING_LIST.filter((b) => nextBuildings[b.id].level > 0).length;
        let newlyBuiltNames: string[] = [];
        for (const def of BUILDING_LIST) {
          const bs = nextBuildings[def.id];
          if (def.produces && def.baseProdPerSec && bs.level > 0) {
            const techId =
              def.produces === 'rice'
                ? 'eco_farming'
                : def.produces === 'wood'
                ? 'eco_logging'
                : def.produces === 'stone'
                ? 'eco_masonry'
                : 'eco_smelting';
            const techMult = 1 + (prev.tech[techId] || 0) * 0.12 + (prev.tech.eco_commerce || 0) * 0.1;
            const workerMult = 0.5 + bs.workers * 0.35;
            const rate = def.baseProdPerSec * (1 + (bs.level - 1) * 0.45) * workerMult * prodBoost * moraleMult * techMult * seoBonus * vipProdMult;
            nextResources[def.produces] += rate;
            nextBuildings[def.id] = {
              ...bs,
              pendingCollect: Math.min(bs.level * 600, bs.pendingCollect + rate * 0.45),
            };
            changed = true;
          }

          if (bs.upgradeEndAt && now >= bs.upgradeEndAt) {
            const wasUnbuilt = bs.level === 0;
            const assignedNow = Object.values(nextBuildings).reduce((a, b) => a + b.workers, 0);
            const freeNow = Math.max(0, prev.totalVillagers - assignedNow);
            nextBuildings[def.id] = {
              ...nextBuildings[def.id],
              level: bs.level + 1,
              workers: wasUnbuilt && def.produces ? Math.min(2, freeNow) : bs.workers,
              pendingCollect: wasUnbuilt && def.produces ? 60 : nextBuildings[def.id].pendingCollect,
              upgradeEndAt: null,
              upgradeTotalSec: 0,
            };
            if (wasUnbuilt) newlyBuiltNames.push(def.name);
            nextStats.upgradesDone += 1;
            changed = true;
          }
        }
        if (newlyBuiltNames.length > 0) {
          const nextBuiltCount = BUILDING_LIST.filter((b) => nextBuildings[b.id].level > 0).length;
          if (prevBuiltCount < 6 && nextBuiltCount >= 6) {
            setTimeout(() => showToast('고을 번영 달성! 황무지가 번화한 개경 고을로 탈바꿈했습니다!'), 0);
          } else {
            const lastName = newlyBuiltNames[newlyBuiltNames.length - 1];
            setTimeout(() => showToast(`${lastName} 신축 완료! 고을이 성장하고 있습니다!`), 0);
          }
        }

        // 2. Troop training completion
        (Object.keys(nextTroops) as TroopClass[]).forEach((tc) => {
          const tg = nextTroops[tc];
          if (tg.trainingEndAt && now >= tg.trainingEndAt) {
            nextTroops[tc] = {
              ...tg,
              count: tg.count + tg.trainingCount,
              trainingEndAt: null,
              trainingCount: 0,
              trainingTotalSec: 0,
            };
            changed = true;
          }
        });

        // 3. Research completion
        if (nextResearch && now >= nextResearch.endAt) {
          nextTech = {
            ...prev.tech,
            [nextResearch.techId]: (prev.tech[nextResearch.techId] || 0) + 1,
          };
          nextResearch = null;
          changed = true;
        }

        // 4. World map marches
        if (prev.marches.length > 0) {
          const updatedMarches: typeof prev.marches = [];
          const addedReports: MarchReport[] = [];
          const addedMails: MailEntry[] = [];
          for (const m of prev.marches) {
            if (m.status === 'marching' && now >= m.arriveAt) {
              const rewards: Partial<Resources> = {};
              let kind: MarchReport['kind'] = 'gather';
              let defeated: number | undefined;
              if (m.tileType === 'rice') {
                nextResources.rice += 1200;
                rewards.rice = 1200;
              } else if (m.tileType === 'wood') {
                nextResources.wood += 1200;
                rewards.wood = 1200;
              } else if (m.tileType === 'stone') {
                nextResources.stone += 900;
                rewards.stone = 900;
              } else if (m.tileType === 'iron') {
                nextResources.iron += 850;
                rewards.iron = 850;
              } else {
                kind = m.tileType === 'boss' ? 'boss' : 'battle';
                const eun = m.tileType === 'boss' ? 180 : 65;
                nextResources.rice += 900;
                nextResources.iron += 500;
                nextResources.eunbyeong += eun;
                rewards.rice = 900;
                rewards.iron = 500;
                rewards.eunbyeong = eun;
                defeated = m.tileType === 'boss' ? 25 : 10;
                nextStats.enemiesDefeated += defeated;
              }
              addedReports.push({
                id: 'rep_' + m.id,
                tileName: m.tileName,
                tileType: m.tileType,
                kind,
                troopsSent: m.troopsSent,
                heroes: m.heroes,
                rewards,
                enemiesDefeated: defeated,
                completedAt: now,
                read: false,
              });
              const { mail: bMail, sim: bSim } = buildWorldBattleReportMail(prev, m, rewards, defeated, now);
              addedMails.push(bMail);
              if (bSim && bSim.allyHeavyWounded > 0) {
                nextTroops = {
                  ...nextTroops,
                  infantry: { ...nextTroops.infantry, injured: nextTroops.infantry.injured + bSim.allyWoundedByType.infantry },
                  cavalry: { ...nextTroops.cavalry, injured: nextTroops.cavalry.injured + bSim.allyWoundedByType.cavalry },
                  archer: { ...nextTroops.archer, injured: nextTroops.archer.injured + bSim.allyWoundedByType.archer },
                };
              }
              updatedMarches.push({ ...m, status: 'returning', rewardClaimed: true });
              changed = true;
            } else if (m.status === 'returning' && now >= m.returnAt) {
              changed = true; // march finished
            } else {
              updatedMarches.push(m);
            }
          }
          if (addedReports.length > 0) {
            nextReports = [...addedReports, ...nextReports].slice(0, 12);
          }
          if (addedMails.length > 0) {
            nextMails = [...addedMails, ...nextMails].slice(0, 40);
            playFanfare();
          }
          if (updatedMarches.length !== prev.marches.length || changed) {
            nextMarches = updatedMarches;
          }
        }

        if (!changed) return prev;
        return {
          ...prev,
          resources: nextResources,
          buildings: nextBuildings,
          troops: nextTroops,
          tech: nextTech,
          activeResearch: nextResearch,
          marches: nextMarches,
          marchReports: nextReports,
          mails: nextMails,
          stats: nextStats,
          totalVillagers: 12 + nextBuildings.houses.level * 4,
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const canAfford = useCallback(
    (cost: Partial<Resources>) => {
      return (
        state.resources.rice >= (cost.rice || 0) &&
        state.resources.wood >= (cost.wood || 0) &&
        state.resources.stone >= (cost.stone || 0) &&
        state.resources.iron >= (cost.iron || 0) &&
        state.resources.eunbyeong >= (cost.eunbyeong || 0)
      );
    },
    [state.resources]
  );

  const collectBuilding = useCallback((id: BuildingId) => {
    setState((prev) => {
      const def = BUILDINGS[id];
      const bs = prev.buildings[id];
      if (!def.produces || bs.pendingCollect < 1) return prev;
      const amt = Math.floor(bs.pendingCollect);
      sound.coin();
      showToast(`${def.name}에서 ${amt.toLocaleString()} 수확!`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          [def.produces]: prev.resources[def.produces] + amt,
        },
        buildings: {
          ...prev.buildings,
          [id]: { ...bs, pendingCollect: 0 },
        },
        dailyProgress: {
          ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }),
          collect: (prev.dailyProgress?.collect || 0) + 1,
        },
        stats: {
          ...prev.stats,
          collectionsDone: (prev.stats.collectionsDone || 0) + 1,
        },
      };
    });
  }, [showToast]);

  const startBuildingUpgrade = useCallback(
    (id: BuildingId) => {
      const bs = state.buildings[id];
      const def = BUILDINGS[id];
      if (bs.upgradeEndAt) {
        showToast('이미 증축이 진행 중입니다.');
        return;
      }
      if (bs.level === 0 && state.buildings.gwana.level < def.unlockTownLevel) {
        showToast(`관아 Lv.${def.unlockTownLevel} 달성 시 황무지를 개간할 수 있습니다.`);
        return;
      }
      if (bs.level >= def.maxLevel) {
        showToast('최고 등급에 도달했습니다.');
        return;
      }
      const cost = getBuildingUpgradeCost(id, bs.level);
      if (!canAfford(cost)) {
        showToast('자원이 부족합니다! 채집하거나 상자를 사용해 보세요.');
        return;
      }
      const now = Date.now();
      const buildTimeMult = (state.activeBuffs.build_speed || 0) > now ? 0.8 : 1.0;
      const vipBuildMult = 1 + getVipTier(state.vipLevel).buildSpeedPct / 100;
      const islandBuildMult = 1 + getIslandBonuses(state).buildSpeedPct / 100;
      const techSpeed = (1 + (state.tech.gro_architecture || 0) * 0.08) * vipBuildMult * islandBuildMult;
      const sec =
        bs.level === 0
          ? Math.max(3, Math.round((def.initialBuildSec || 4) * buildTimeMult))
          : Math.max(6, Math.round(((def.baseBuildSec * Math.pow(1.28, bs.level - 1)) / techSpeed) * buildTimeMult));
      sound.upgrade();
      setState((prev) => ({
        ...prev,
        resources: {
          rice: prev.resources.rice - cost.rice,
          wood: prev.resources.wood - cost.wood,
          stone: prev.resources.stone - cost.stone,
          iron: prev.resources.iron - cost.iron,
          eunbyeong: prev.resources.eunbyeong - cost.eunbyeong,
        },
        buildings: {
          ...prev.buildings,
          [id]: {
            ...prev.buildings[id],
            upgradeEndAt: now + sec * 1000,
            upgradeTotalSec: sec,
          },
        },
      }));
      showToast(
        bs.level === 0
          ? `${def.name} 황무지 개간 · 신축 시작! (${sec}초)`
          : `${def.name} Lv.${bs.level + 1} 증축 시작! (${sec}초)`
      );
    },
    [state, canAfford, showToast]
  );

  const speedupBuilding = useCallback((id: BuildingId, freeOrItem: 'item1m' | 'eunbyeong' | 'alliance' | 'free') => {
    setState((prev) => {
      const bs = prev.buildings[id];
      if (!bs.upgradeEndAt) return prev;
      const now = Date.now();
      let reduceMs = 60_000;
      const nextBag = { ...prev.bag };
      const nextRes = { ...prev.resources };
      let nextAlliance = prev.alliance;

      if (freeOrItem === 'item1m') {
        if ((nextBag.speedup_1m || 0) < 1) {
          showToast('가속령이 부족합니다.');
          return prev;
        }
        nextBag.speedup_1m -= 1;
      } else if (freeOrItem === 'eunbyeong') {
        if (nextRes.eunbyeong < 20) {
          showToast('은병이 부족합니다.');
          return prev;
        }
        nextRes.eunbyeong -= 20;
        reduceMs = 600_000;
      } else if (freeOrItem === 'free') {
        const remMs = bs.upgradeEndAt - now;
        if (remMs > 300_000) {
          showToast('무료 완료는 남은 시간 5분 이하일 때 사용할 수 있습니다.');
          return prev;
        }
        reduceMs = remMs + 1000;
      } else if (freeOrItem === 'alliance') {
        reduceMs = 30_000;
        nextAlliance = { ...prev.alliance, points: prev.alliance.points + 20 };
      }
      sound.upgrade();
      const newEnd = bs.upgradeEndAt - reduceMs;
      if (newEnd <= now) {
        const def = BUILDINGS[id];
        const wasUnbuilt = bs.level === 0;
        const prevBuilt = BUILDING_LIST.filter((b) => prev.buildings[b.id].level > 0).length;
        const assignedNow = Object.values(prev.buildings).reduce((a, b) => a + b.workers, 0);
        const freeNow = Math.max(0, prev.totalVillagers - assignedNow);
        const nextBuilt = wasUnbuilt ? prevBuilt + 1 : prevBuilt;
        if (wasUnbuilt && prevBuilt < 6 && nextBuilt >= 6) {
          showToast('고을 번영 달성! 황무지가 번화한 개경 고을로 탈바꿈했습니다!');
        } else {
          showToast(
            freeOrItem === 'free'
              ? (wasUnbuilt ? `${def.name} 무료 신축 완료!` : `${def.name} 무료 즉시 완료!`)
              : (wasUnbuilt ? `${def.name} 황무지 신축 즉시 완료!` : `${def.name} 증축 즉시 완료!`)
          );
        }
        return {
          ...prev,
          bag: nextBag,
          resources: nextRes,
          alliance: nextAlliance,
          buildings: {
            ...prev.buildings,
            [id]: {
              ...bs,
              level: bs.level + 1,
              workers: wasUnbuilt && def.produces ? Math.min(2, freeNow) : bs.workers,
              pendingCollect: wasUnbuilt && def.produces ? 60 : bs.pendingCollect,
              upgradeEndAt: null,
              upgradeTotalSec: 0,
            },
          },
          events: withHogPoints(prev, 0, 140),
          stats: { ...prev.stats, upgradesDone: prev.stats.upgradesDone + 1 },
        };
      }
      showToast('건설 시간이 단축되었습니다!');
      return {
        ...prev,
        bag: nextBag,
        resources: nextRes,
        alliance: nextAlliance,
        buildings: {
          ...prev.buildings,
          [id]: { ...bs, upgradeEndAt: newEnd },
        },
      };
    });
  }, [showToast]);

  const assignWorker = useCallback((id: BuildingId, delta: number) => {
    setState((prev) => {
      const def = BUILDINGS[id];
      const bs = prev.buildings[id];
      if (!def.maxWorkers) return prev;
      const assignedTotal = Object.values(prev.buildings).reduce((acc, b) => acc + b.workers, 0);
      const nextWorkers = bs.workers + delta;
      if (nextWorkers < 0 || nextWorkers > def.maxWorkers) return prev;
      if (delta > 0 && assignedTotal >= prev.totalVillagers) {
        showToast('여유 백성이 없습니다. 개경 민가를 증축하세요!');
        return prev;
      }
      sound.tap();
      return {
        ...prev,
        buildings: {
          ...prev.buildings,
          [id]: { ...bs, workers: nextWorkers },
        },
      };
    });
  }, [showToast]);

  const trainTroops = useCallback((type: TroopClass, count: number, selectedTier?: number) => {
    setState((prev) => {
      const tg = prev.troops[type];
      if (tg.trainingEndAt) {
        showToast('이미 병사를 훈련 중입니다.');
        return prev;
      }
      const safeCount = Math.max(1, Math.floor(count));
      const tierList = type !== 'monk' ? TROOP_TIERS[type] : null;
      const useTier = selectedTier || tg.tier || 1;
      const tierDef = tierList ? tierList.find((t) => t.tier === useTier) || tierList[0] : null;
      const riceCost = tierDef ? safeCount * tierDef.cost.rice : safeCount * (8 + useTier * 4);
      const woodCost = tierDef ? safeCount * tierDef.cost.wood : safeCount * (5 + useTier * 2);
      const ironCost = tierDef ? safeCount * tierDef.cost.iron : safeCount * (4 + useTier * 3);
      if (prev.resources.rice < riceCost || prev.resources.wood < woodCost || prev.resources.iron < ironCost) {
        showToast('훈련 자원이 부족합니다!');
        return prev;
      }
      const vipTrainMult = 1 + getVipTier(prev.vipLevel).trainSpeedPct / 100;
      const islandTrainMult = 1 + getIslandBonuses(prev).trainSpeedPct / 100;
      const logisticsMult = (1 + (prev.tech.gro_logistics || 0) * 0.1) * vipTrainMult * islandTrainMult;
      const decreeTrainMult = (prev.activeBuffs.train_speed || 0) > Date.now() || (prev.activeBuffs.atk_boost || 0) > Date.now() ? 1.25 : 1.0;
      const baseSec = tierDef ? safeCount * tierDef.secPerUnit : safeCount * 0.6;
      const sec = Math.max(5, Math.round(baseSec / (logisticsMult * decreeTrainMult)));
      const unitLabel = tierDef ? `T${tierDef.tier} ${tierDef.name}` : tg.name;
      sound.drum();
      showToast(`${unitLabel} ${safeCount}명 훈련 시작! (${sec}초)`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice - riceCost,
          wood: prev.resources.wood - woodCost,
          iron: prev.resources.iron - ironCost,
        },
        dailyProgress: {
          ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }),
          train: (prev.dailyProgress?.train || 0) + 1,
        },
        events: withHogPoints(prev, 2, 130),
        troops: {
          ...prev.troops,
          [type]: {
            ...tg,
            tier: Math.max(tg.tier, useTier),
            trainingCount: safeCount,
            trainingEndAt: Date.now() + sec * 1000,
            trainingTotalSec: sec,
          },
        },
      };
    });
  }, [showToast]);

  const speedupTraining = useCallback((type: TroopClass) => {
    setState((prev) => {
      const tg = prev.troops[type];
      if (!tg.trainingEndAt || tg.trainingEndAt <= Date.now()) {
        showToast('진행 중인 병사 훈련이 없습니다.');
        return prev;
      }
      const s1 = prev.bag.speedup_1m || 0;
      const s5 = prev.bag.speedup_5m || 0;
      let nextBag = prev.bag;
      let nextRes = prev.resources;
      let reduceMs = 60_000;
      let label = '파발 가속령(1분)';
      if (s1 > 0) {
        nextBag = { ...prev.bag, speedup_1m: s1 - 1 };
      } else if (s5 > 0) {
        nextBag = { ...prev.bag, speedup_5m: s5 - 1 };
        reduceMs = 300_000;
        label = '금패 가속령(5분)';
      } else if (prev.resources.eunbyeong >= 20) {
        nextRes = { ...prev.resources, eunbyeong: prev.resources.eunbyeong - 20 };
        reduceMs = 300_000;
        label = '은병 20 즉시 가속';
      } else {
        showToast('가속령 또는 은병(20)이 부족합니다.');
        return prev;
      }
      const nextEnd = tg.trainingEndAt - reduceMs;
      const doneNow = nextEnd <= Date.now();
      sound.upgrade();
      showToast(doneNow ? `${tg.name} ${tg.trainingCount}명 즉시 훈련 완료!` : `${label} 적용!`);
      return {
        ...prev,
        bag: nextBag,
        resources: nextRes,
        troops: {
          ...prev.troops,
          [type]: doneNow
            ? { ...tg, count: tg.count + tg.trainingCount, trainingCount: 0, trainingEndAt: null, trainingTotalSec: 0 }
            : { ...tg, trainingEndAt: nextEnd },
        },
      };
    });
  }, [showToast]);

  const promoteTroopTier = useCallback((type: TroopClass) => {
    setState((prev) => {
      const tg = prev.troops[type];
      if (tg.tier >= 5) return prev;
      const costIron = tg.tier * 350;
      const costRice = tg.tier * 400;
      if (prev.resources.iron < costIron || prev.resources.rice < costRice) {
        showToast(`승급 자원 부족 (미곡 ${costRice}, 철광 ${costIron})`);
        return prev;
      }
      sound.upgrade();
      showToast(`${tg.name} T${tg.tier + 1} 정예 병종 승급 완료!`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice - costRice,
          iron: prev.resources.iron - costIron,
        },
        troops: {
          ...prev.troops,
          [type]: { ...tg, tier: tg.tier + 1 },
        },
      };
    });
  }, [showToast]);

  const healAllTroops = useCallback((requestedCount?: number) => {
    setState((prev) => {
      const totalAvailable = (Object.keys(prev.troops) as TroopClass[]).reduce(
        (acc, tc) => acc + prev.troops[tc].injured,
        0
      );
      if (totalAvailable === 0) {
        showToast('치료할 부상병이 없습니다.');
        return prev;
      }
      const targetHeal = requestedCount ? Math.min(totalAvailable, Math.max(1, Math.floor(requestedCount))) : totalAvailable;
      const islandHealBonus = getIslandBonuses(prev).healSpeedPct / 100;
      const medDiscount = Math.max(0.4, 1 - (prev.tech.gro_medicine || 0) * 0.08 - islandHealBonus * 0.4);
      const cost = Math.max(1, Math.round(targetHeal * 5 * medDiscount));
      if (prev.resources.rice < cost) {
        showToast(`치료 미곡이 부족합니다 (${cost} 필요)`);
        return prev;
      }
      let remaining = targetHeal;
      const nextTroops = { ...prev.troops };
      (Object.keys(nextTroops) as TroopClass[]).forEach((tc) => {
        if (remaining <= 0) return;
        const healHere = Math.min(nextTroops[tc].injured, remaining);
        if (healHere > 0) {
          nextTroops[tc] = {
            ...nextTroops[tc],
            count: nextTroops[tc].count + healHere,
            injured: nextTroops[tc].injured - healHere,
          };
          remaining -= healHere;
        }
      });
      sound.upgrade();
      showToast(`혜민국에서 부상병 ${targetHeal}명을 치료해 전투력이 복구되었습니다!`);
      return {
        ...prev,
        resources: { ...prev.resources, rice: prev.resources.rice - cost },
        troops: nextTroops,
      };
    });
  }, [showToast]);

  const requestAllianceHealHelp = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const totalAvailable = (Object.keys(prev.troops) as TroopClass[]).reduce(
        (acc, tc) => acc + prev.troops[tc].injured,
        0
      );
      if (totalAvailable === 0) {
        showToast('도움을 요청할 부상병이 없습니다.');
        return prev;
      }
      if (prev.hospitalHelpUsedAt && now - prev.hospitalHelpUsedAt < 60_000) {
        const waitSec = Math.ceil((60_000 - (now - prev.hospitalHelpUsedAt)) / 1000);
        showToast(`연맹 치료 도움 재요청까지 ${waitSec}초 남았습니다.`);
        return prev;
      }
      const bonusHeal = Math.min(totalAvailable, 12);
      let remaining = bonusHeal;
      const nextTroops = { ...prev.troops };
      (Object.keys(nextTroops) as TroopClass[]).forEach((tc) => {
        if (remaining <= 0) return;
        const healHere = Math.min(nextTroops[tc].injured, remaining);
        if (healHere > 0) {
          nextTroops[tc] = {
            ...nextTroops[tc],
            count: nextTroops[tc].count + healHere,
            injured: nextTroops[tc].injured - healHere,
          };
          remaining -= healHere;
        }
      });
      sound.skill();
      showToast(`[고려] 개경 의병단 연맹 도움 도착! 부상병 ${bonusHeal}명 무료 즉시 치료!`);
      return {
        ...prev,
        hospitalHelpUsedAt: now,
        troops: nextTroops,
        alliance: {
          ...prev.alliance,
          points: prev.alliance.points + 30,
        },
      };
    });
  }, [showToast]);

  const startResearch = useCallback((techId: string) => {
    setState((prev) => {
      if (prev.activeResearch) {
        showToast('이미 국자감 연구가 진행 중입니다.');
        return prev;
      }
      const def = TECH_TREE.find((t) => t.id === techId);
      if (!def) return prev;
      const lv = prev.tech[techId] || 0;
      if (lv >= def.maxLevel) return prev;
      if (def.prereq && def.prereq.length > 0) {
        const unmet = def.prereq.find((p) => (prev.tech[p.id] || 0) < p.level);
        if (unmet) {
          const preDef = TECH_TREE.find((t) => t.id === unmet.id);
          showToast(`선행 연구 필요: ${preDef?.name || unmet.id} Lv.${unmet.level}`);
          return prev;
        }
      }
      const mult = Math.pow(1.4, lv);
      const cost = {
        rice: Math.round((def.baseCost.rice || 0) * mult),
        wood: Math.round((def.baseCost.wood || 0) * mult),
        stone: Math.round((def.baseCost.stone || 0) * mult),
        iron: Math.round((def.baseCost.iron || 0) * mult),
      };
      if (
        prev.resources.rice < cost.rice ||
        prev.resources.wood < cost.wood ||
        prev.resources.stone < cost.stone ||
        prev.resources.iron < cost.iron
      ) {
        showToast('연구 자원이 부족합니다!');
        return prev;
      }
      const islandResearchMult = 1 + getIslandBonuses(prev).researchSpeedPct / 100;
      const scholarSpeed = (1 + (prev.tech.gro_scholar || 0) * 0.08) * islandResearchMult;
      const sec = Math.max(8, Math.round((def.baseSec * (1 + lv * 0.35)) / scholarSpeed));
      sound.upgrade();
      showToast(`국자감 연구 시작: ${def.name} Lv.${lv + 1}`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice - cost.rice,
          wood: prev.resources.wood - cost.wood,
          stone: prev.resources.stone - cost.stone,
          iron: prev.resources.iron - cost.iron,
        },
        dailyProgress: {
          ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }),
          research: (prev.dailyProgress?.research || 0) + 1,
        },
        activeResearch: { techId, endAt: Date.now() + sec * 1000, totalSec: sec },
      };
    });
  }, [showToast]);

  const speedupResearch = useCallback(() => {
    setState((prev) => {
      if (!prev.activeResearch || prev.activeResearch.endAt <= Date.now()) {
        showToast('진행 중인 연구가 없습니다.');
        return prev;
      }
      const s1 = prev.bag.speedup_1m || 0;
      const s5 = prev.bag.speedup_5m || 0;
      let nextBag = prev.bag;
      let nextRes = prev.resources;
      let reduceMs = 60_000;
      let label = '파발 가속령(1분)';
      if (s1 > 0) {
        nextBag = { ...prev.bag, speedup_1m: s1 - 1 };
      } else if (s5 > 0) {
        nextBag = { ...prev.bag, speedup_5m: s5 - 1 };
        reduceMs = 300_000;
        label = '금패 가속령(5분)';
      } else if (prev.resources.eunbyeong >= 20) {
        nextRes = { ...prev.resources, eunbyeong: prev.resources.eunbyeong - 20 };
        reduceMs = 300_000;
        label = '은병 20 즉시 가속';
      } else {
        showToast('가속령 또는 은병(20)이 부족합니다.');
        return prev;
      }
      const nextEnd = prev.activeResearch.endAt - reduceMs;
      const doneNow = nextEnd <= Date.now();
      const def = TECH_TREE.find((t) => t.id === prev.activeResearch?.techId);
      sound.upgrade();
      if (doneNow) {
        const nextLv = (prev.tech[prev.activeResearch.techId] || 0) + 1;
        showToast(`연구 완료: ${def?.name || '국자감 기술'} Lv.${nextLv}!`);
        return {
          ...prev,
          bag: nextBag,
          resources: nextRes,
          tech: { ...prev.tech, [prev.activeResearch.techId]: nextLv },
          activeResearch: null,
        };
      }
      showToast(`${label} 적용!`);
      return {
        ...prev,
        bag: nextBag,
        resources: nextRes,
        activeResearch: { ...prev.activeResearch, endAt: nextEnd },
      };
    });
  }, [showToast]);

  const issueEdict = useCallback((edictId: string) => {
    setState((prev) => {
      const ed = EDICTS.find((e) => e.id === edictId);
      if (!ed) return prev;
      const now = Date.now();
      if ((prev.edictCooldowns[edictId] || 0) > now) {
        showToast('아직 교서 재발령 대기 중입니다.');
        return prev;
      }
      if (ed.riceCost && prev.resources.rice < ed.riceCost) {
        showToast(`미곡 ${ed.riceCost}이 필요합니다.`);
        return prev;
      }
      const nextRes = { ...prev.resources };
      if (ed.riceCost) nextRes.rice -= ed.riceCost;
      if (ed.buffType === 'instant_tax') {
        nextRes.rice += 1200;
        nextRes.wood += 1000;
        nextRes.stone += 600;
        nextRes.iron += 400;
      }
      const nextBuffs = { ...prev.activeBuffs };
      if (ed.durationSec > 0) {
        nextBuffs[ed.buffType] = now + ed.durationSec * 1000;
        if (ed.buffType === 'atk_boost') {
          nextBuffs.train_speed = now + ed.durationSec * 1000;
        }
      }
      sound.skill();
      showToast(`영지 교서 발포: ${ed.name}!`);
      return {
        ...prev,
        resources: nextRes,
        morale: Math.max(10, Math.min(100, prev.morale + ed.moraleDelta)),
        health: Math.max(10, Math.min(100, prev.health + (ed.healthDelta || 0))),
        edictCooldowns: { ...prev.edictCooldowns, [edictId]: now + ed.cooldownSec * 1000 },
        activeBuffs: nextBuffs,
      };
    });
  }, [showToast]);

  const recruitHeroes = useCallback(
    (banner: 'normal' | 'advanced' = 'advanced', times: 1 | 10 = 1, useFree = false): GachaPullResult[] => {
      const prev = stateRef.current;
      const now = Date.now();
      const prevTavern = prev.tavern || {
        normalFreeUsed: false,
        advancedFreeAt: 0,
        pityCount: 0,
        totalNormalPulls: 0,
        totalAdvancedPulls: 0,
      };

      const canFreeNormal = banner === 'normal' && times === 1 && !prevTavern.normalFreeUsed;
      const canFreeAdvanced = banner === 'advanced' && times === 1 && prevTavern.advancedFreeAt <= now;
      const isFree = useFree && (canFreeNormal || canFreeAdvanced);

      const silverKeys = prev.bag.silver_key || 0;
      const goldTokens = prev.bag.recruit_token || 0;
      const eunCost = banner === 'normal' ? (times === 10 ? 450 : 50) : times === 10 ? 900 : 100;

      const payWithKey = !isFree && banner === 'normal' && silverKeys >= times;
      const payWithToken = !isFree && banner === 'advanced' && goldTokens >= times;

      if (!isFree && !payWithKey && !payWithToken && prev.resources.eunbyeong < eunCost) {
        showToast(
          banner === 'normal'
            ? `은열쇠 또는 은병(${eunCost})이 부족합니다!`
            : `황금 모집령 또는 은병(${eunCost})이 부족합니다!`
        );
        return [];
      }

      const results: GachaPullResult[] = [];
      const nextHeroes = { ...prev.heroes };
      const nextBag = { ...prev.bag };
      let nextPity = prevTavern.pityCount;

      const itemBundles = [
        { itemId: 'xp_book', itemName: '병법 서책', itemIcon: '📜', itemCount: 3 },
        { itemId: 'speedup_1m', itemName: '파발 가속령(1분)', itemIcon: '⚡', itemCount: 2 },
        { itemId: 'chest_rice', itemName: '개경 군량미 상자', itemIcon: '🌾', itemCount: 1 },
        { itemId: 'chest_wood', itemName: '송악 목재 상자', itemIcon: '🪵', itemCount: 1 },
      ];

      for (let i = 0; i < times; i++) {
        if (banner === 'normal') {
          const roll = Math.random();
          if (roll < 0.36) {
            const bundle = itemBundles[Math.floor(Math.random() * itemBundles.length)];
            nextBag[bundle.itemId] = (nextBag[bundle.itemId] || 0) + bundle.itemCount;
            results.push({
              kind: 'item',
              itemId: bundle.itemId,
              itemName: bundle.itemName,
              itemIcon: bundle.itemIcon,
              itemCount: bundle.itemCount,
              rarity: 'R',
            });
          } else {
            const pool =
              roll < 0.42
                ? HERO_LIST.filter((h) => h.rarity === 'SSR')
                : roll < 0.72
                ? HERO_LIST.filter((h) => h.rarity === 'SR')
                : HERO_LIST.filter((h) => h.rarity === 'R');
            const picked = pool[Math.floor(Math.random() * pool.length)];
            const cur = nextHeroes[picked.id];
            const isNew = !cur.unlocked;
            const shards = 10;
            nextHeroes[picked.id] = { ...cur, unlocked: true, shards: cur.shards + shards };
            results.push({ kind: 'hero', heroId: picked.id, isNew, shards, rarity: picked.rarity });
          }
        } else {
          // Advanced banner with 10-pull SSR pity guarantee!
          nextPity += 1;
          const guaranteedSsr = nextPity >= 10;
          const roll = Math.random();
          const isSsr = guaranteedSsr || roll < 0.24;
          const isSr = !isSsr && roll < 0.70;
          if (isSsr) nextPity = 0;

          if (!isSsr && !isSr && roll > 0.88) {
            const bundle = itemBundles[Math.floor(Math.random() * itemBundles.length)];
            nextBag[bundle.itemId] = (nextBag[bundle.itemId] || 0) + bundle.itemCount * 2;
            results.push({
              kind: 'item',
              itemId: bundle.itemId,
              itemName: bundle.itemName,
              itemIcon: bundle.itemIcon,
              itemCount: bundle.itemCount * 2,
              rarity: 'R',
            });
          } else {
            const pool = isSsr
              ? HERO_LIST.filter((h) => h.rarity === 'SSR')
              : isSr
              ? HERO_LIST.filter((h) => h.rarity === 'SR')
              : HERO_LIST.filter((h) => h.rarity === 'R');
            const picked = pool[Math.floor(Math.random() * pool.length)];
            const cur = nextHeroes[picked.id];
            const isNew = !cur.unlocked;
            const shards = 10;
            nextHeroes[picked.id] = { ...cur, unlocked: true, shards: cur.shards + shards };
            results.push({ kind: 'hero', heroId: picked.id, isNew, shards, rarity: picked.rarity });
          }
        }
      }

      if (payWithKey) nextBag.silver_key = silverKeys - times;
      if (payWithToken) nextBag.recruit_token = goldTokens - times;

      const nextResources =
        isFree || payWithKey || payWithToken
          ? prev.resources
          : { ...prev.resources, eunbyeong: prev.resources.eunbyeong - eunCost };

      const nextTavern = {
        normalFreeUsed: prevTavern.normalFreeUsed || (isFree && banner === 'normal'),
        advancedFreeAt: isFree && banner === 'advanced' ? now + 24 * 60 * 60 * 1000 : prevTavern.advancedFreeAt,
        pityCount: nextPity,
        totalNormalPulls: prevTavern.totalNormalPulls + (banner === 'normal' ? times : 0),
        totalAdvancedPulls: prevTavern.totalAdvancedPulls + (banner === 'advanced' ? times : 0),
      };

      sound.victory();
      setState((curr) => ({
        ...curr,
        bag: nextBag,
        resources: nextResources,
        heroes: nextHeroes,
        tavern: nextTavern,
        dailyProgress: { ...(curr.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }), recruit: (curr.dailyProgress?.recruit || 0) + times },
        events: withHogPoints(curr, 1, 120 * times),
          stats: { ...curr.stats, recruitsDone: curr.stats.recruitsDone + times },
      }));

      return results;
    },
    [showToast]
  );

  const upgradeHero = useCallback((heroId: string, action: 'level' | 'star' | 'gear') => {
    setState((prev) => {
      const hs = prev.heroes[heroId];
      if (!hs || !hs.unlocked) return prev;
      if (action === 'level') {
        const books = prev.bag.xp_book || 0;
        if (books < 2) {
          showToast('병법 서책이 2권 필요합니다.');
          return prev;
        }
        sound.upgrade();
        return {
          ...prev,
          bag: { ...prev.bag, xp_book: books - 2 },
          heroes: { ...prev.heroes, [heroId]: { ...hs, level: hs.level + 1 } },
        };
      }
      if (action === 'star') {
        const need = hs.stars * 10;
        if (hs.stars >= 5 || hs.shards < need) {
          showToast(`승성에 영웅 조각 ${need}개가 필요합니다.`);
          return prev;
        }
        sound.victory();
        showToast('영웅 성급 승급 성공!');
        return {
          ...prev,
          heroes: {
            ...prev.heroes,
            [heroId]: { ...hs, stars: hs.stars + 1, shards: hs.shards - need },
          },
        };
      }
      if (action === 'gear') {
        const ironCost = hs.gearLevel * 220;
        if (prev.resources.iron < ironCost) {
          showToast(`장비 강화에 철광 ${ironCost}이 필요합니다.`);
          return prev;
        }
        sound.sword();
        return {
          ...prev,
          resources: { ...prev.resources, iron: prev.resources.iron - ironCost },
          heroes: { ...prev.heroes, [heroId]: { ...hs, gearLevel: hs.gearLevel + 1 } },
        };
      }
      return prev;
    });
  }, [showToast]);

  const upgradeHeroMultiLevel = useCallback((heroId: string, maxLevels = 5) => {
    setState((prev) => {
      const hs = prev.heroes[heroId];
      if (!hs || !hs.unlocked) return prev;
      const books = prev.bag.xp_book || 0;
      const affordable = Math.min(maxLevels, Math.floor(books / 2));
      if (affordable <= 0) {
        showToast('병법 서책이 최소 2권 필요합니다.');
        return prev;
      }
      sound.victory();
      showToast('명장 고속 승급! +' + affordable + ' 레벨 달성 (서책 ' + (affordable * 2) + '권 사용)');
      return {
        ...prev,
        bag: { ...prev.bag, xp_book: books - affordable * 2 },
        heroes: { ...prev.heroes, [heroId]: { ...hs, level: hs.level + affordable } },
      };
    });
  }, [showToast]);

  const toggleSquadHero = useCallback((heroId: string) => {
    setState((prev) => {
      if (!prev.heroes[heroId]?.unlocked) return prev;
      const inSquad = prev.squad.includes(heroId);
      if (inSquad) {
        if (prev.squad.length <= 1) {
          showToast('최소 1명의 영웅은 출전해야 합니다.');
          return prev;
        }
        sound.tap();
        return { ...prev, squad: prev.squad.filter((id) => id !== heroId) };
      }
      if (prev.squad.length >= 5) {
        showToast('출전 부대는 최대 5명입니다. 기존 영웅을 먼저 해제하세요.');
        return prev;
      }
      sound.tap();
      return { ...prev, squad: [...prev.squad, heroId] };
    });
  }, [showToast]);

  const setSquadSlot = useCallback((slotIndex: number, heroId: string) => {
    if (slotIndex < 0 || slotIndex > 4) return;
    setState((prev) => {
      if (!prev.heroes[heroId]?.unlocked) return prev;
      const next = [...prev.squad];
      while (next.length <= slotIndex) next.push('');
      const existingIdx = next.indexOf(heroId);
      const displaced = next[slotIndex] || '';
      if (existingIdx !== -1 && existingIdx !== slotIndex) {
        next[existingIdx] = displaced;
      }
      next[slotIndex] = heroId;
      const cleaned = next.filter(Boolean).slice(0, 5);
      sound.tap();
      return { ...prev, squad: cleaned };
    });
  }, []);

  const claimQuest = useCallback((questId: string) => {
    const q = CHAPTER_QUESTS.find((x) => x.id === questId);
    if (!q) return;
    setState((prev) => {
      if (prev.completedQuests.includes(questId) || !q.check(prev)) return prev;
      sound.victory();
      showToast(`임무 완료 보상 수령: ${q.title}`);
      return {
        ...prev,
        completedQuests: [...prev.completedQuests, questId],
        resources: {
          rice: prev.resources.rice + (q.reward.rice || 0),
          wood: prev.resources.wood + (q.reward.wood || 0),
          stone: prev.resources.stone + (q.reward.stone || 0),
          iron: prev.resources.iron + (q.reward.iron || 0),
          eunbyeong: prev.resources.eunbyeong + (q.reward.eunbyeong || 0),
        },
        bag: {
          ...prev.bag,
          xp_book: (prev.bag.xp_book || 0) + (q.reward.xpBooks || 0),
          speedup_1m: (prev.bag.speedup_1m || 0) + (q.reward.speedups || 0),
          recruit_token: (prev.bag.recruit_token || 0) + (q.reward.recruitTokens || 0),
        },
      };
    });
  }, [showToast]);

  const claimChapterChest = useCallback((chapter: number) => {
    setState((prev) => {
      const claimed = prev.claimedChapterChests || [];
      if (claimed.includes(chapter)) return prev;
      const chapterQuests = CHAPTER_QUESTS.filter((q) => q.chapter === chapter);
      if (chapterQuests.length === 0) return prev;
      const allDone = chapterQuests.every((q) => prev.completedQuests.includes(q.id));
      if (!allDone) {
        showToast('해당 챕터의 모든 임무를 먼저 완료해 주세요.');
        return prev;
      }
      sound.victory();
      showToast(`제${chapter}장 완료 대보상 수령! 황금 모집령 x2 · 만능 명장 조각 x5`);
      return {
        ...prev,
        claimedChapterChests: [...claimed, chapter],
        bag: {
          ...prev.bag,
          recruit_token: (prev.bag.recruit_token || 0) + 2,
          universal_shard: (prev.bag.universal_shard || 0) + 5,
        },
      };
    });
  }, [showToast]);

  const claimDailyTask = useCallback((taskId: string) => {
    const task = DAILY_TASKS.find((t) => t.id === taskId);
    if (!task) return;
    setState((prev) => {
      const claimed = prev.events.dailyQuestsClaimed || [];
      if (claimed.includes(taskId)) return prev;
      const cur = prev.dailyProgress?.[task.key] || 0;
      if (cur < task.target) {
        showToast('아직 일일 임무 목표를 달성하지 못했습니다.');
        return prev;
      }
      sound.victory();
      const nextPts = Math.min(200, (prev.dailyActivityPoints || 0) + task.points);
      showToast(`일일 임무 완료! 활약도 +${task.points}점 (${nextPts}/200)`);
      return {
        ...prev,
        dailyActivityPoints: nextPts,
        events: {
          ...prev.events,
          dailyQuestsClaimed: [...claimed, taskId],
        },
        resources: {
          rice: prev.resources.rice + (task.reward.rice || 0),
          wood: prev.resources.wood + (task.reward.wood || 0),
          stone: prev.resources.stone + (task.reward.stone || 0),
          iron: prev.resources.iron + (task.reward.iron || 0),
          eunbyeong: prev.resources.eunbyeong + (task.reward.eunbyeong || 0),
        },
        bag: {
          ...prev.bag,
          speedup_1m: (prev.bag.speedup_1m || 0) + (task.reward.speedups || 0),
          forgehammer: (prev.bag.forgehammer || 0) + (task.reward.hammers || 0),
          recruit_token: (prev.bag.recruit_token || 0) + (task.reward.recruitTokens || 0),
          xp_book: (prev.bag.xp_book || 0) + (task.reward.xpBooks || 0),
        },
      };
    });
  }, [showToast]);

  const claimDailyActivityChest = useCallback((points: number) => {
    const chest = DAILY_ACTIVITY_CHESTS.find((c) => c.points === points);
    if (!chest) return;
    setState((prev) => {
      const curPts = prev.dailyActivityPoints || 0;
      const claimed = prev.dailyActivityChestsClaimed || [];
      if (claimed.includes(points)) return prev;
      if (curPts < points) {
        showToast(`활약도 ${points}점 달성 시 수령할 수 있습니다.`);
        return prev;
      }
      sound.victory();
      showToast(`일일 활약도 ${points}점 보물상자 수령 완료!`);
      return {
        ...prev,
        dailyActivityChestsClaimed: [...claimed, points],
        resources: {
          rice: prev.resources.rice + (chest.rewards.rice || 0),
          wood: prev.resources.wood + (chest.rewards.wood || 0),
          stone: prev.resources.stone + (chest.rewards.stone || 0),
          iron: prev.resources.iron + (chest.rewards.iron || 0),
          eunbyeong: prev.resources.eunbyeong + (chest.rewards.eunbyeong || 0),
        },
        bag: {
          ...prev.bag,
          speedup_5m: (prev.bag.speedup_5m || 0) + (chest.rewards.speedups5m || 0),
          forgehammer: (prev.bag.forgehammer || 0) + (chest.rewards.hammers || 0),
          recruit_token: (prev.bag.recruit_token || 0) + (chest.rewards.recruitTokens || 0),
        },
      };
    });
  }, [showToast]);

  const claimGrowthQuest = useCallback((questId: string) => {
    const gq = GROWTH_QUESTS.find((q) => q.id === questId);
    if (!gq) return;
    setState((prev) => {
      const claimed = prev.growthQuestsClaimed || [];
      if (claimed.includes(questId) || !gq.check(prev)) return prev;
      sound.victory();
      showToast(`성장 임무 달성 보상 수령: ${gq.title}`);
      return {
        ...prev,
        growthQuestsClaimed: [...claimed, questId],
        resources: {
          rice: prev.resources.rice + (gq.reward.rice || 0),
          wood: prev.resources.wood + (gq.reward.wood || 0),
          stone: prev.resources.stone + (gq.reward.stone || 0),
          iron: prev.resources.iron + (gq.reward.iron || 0),
          eunbyeong: prev.resources.eunbyeong + (gq.reward.eunbyeong || 0),
        },
        bag: {
          ...prev.bag,
          speedup_1m: (prev.bag.speedup_1m || 0) + (gq.reward.speedups || 0),
          forgehammer: (prev.bag.forgehammer || 0) + (gq.reward.hammers || 0),
          recruit_token: (prev.bag.recruit_token || 0) + (gq.reward.recruitTokens || 0),
          universal_shard: (prev.bag.universal_shard || 0) + (gq.reward.universalShards || 0),
        },
      };
    });
  }, [showToast]);

  const claimAllGrowthQuests = useCallback(() => {
    setState((prev) => {
      const claimed = prev.growthQuestsClaimed || [];
      const claimables = GROWTH_QUESTS.filter((q) => !claimed.includes(q.id) && q.check(prev));
      if (claimables.length === 0) {
        showToast('수령할 완료된 성장 임무가 없습니다.');
        return prev;
      }
      const nextRes = { ...prev.resources };
      const nextBag = { ...prev.bag };
      for (const gq of claimables) {
        nextRes.rice += gq.reward.rice || 0;
        nextRes.wood += gq.reward.wood || 0;
        nextRes.stone += gq.reward.stone || 0;
        nextRes.iron += gq.reward.iron || 0;
        nextRes.eunbyeong += gq.reward.eunbyeong || 0;
        nextBag.speedup_1m = (nextBag.speedup_1m || 0) + (gq.reward.speedups || 0);
        nextBag.forgehammer = (nextBag.forgehammer || 0) + (gq.reward.hammers || 0);
        nextBag.recruit_token = (nextBag.recruit_token || 0) + (gq.reward.recruitTokens || 0);
        nextBag.universal_shard = (nextBag.universal_shard || 0) + (gq.reward.universalShards || 0);
      }
      sound.victory();
      showToast(`성장 임무 ${claimables.length}건 일괄 수령 완료!`);
      return {
        ...prev,
        growthQuestsClaimed: [...claimed, ...claimables.map((q) => q.id)],
        resources: nextRes,
        bag: nextBag,
      };
    });
  }, [showToast]);

  const recordWaveVictory = useCallback((waveNum: number, kills: number, bonusRice = 0, bonusEun = 0) => {
    setState((prev) => {
      const rice = 450 + waveNum * 180 + bonusRice;
      const wood = 350 + waveNum * 140;
      const iron = 200 + waveNum * 90;
      const eun = 50 + waveNum * 15 + bonusEun;
      return {
        ...prev,
        defenseWave: Math.max(prev.defenseWave, waveNum + 1),
        resources: {
          ...prev.resources,
          rice: prev.resources.rice + rice,
          wood: prev.resources.wood + wood,
          iron: prev.resources.iron + iron,
          eunbyeong: prev.resources.eunbyeong + eun,
        },
        bag: {
          ...prev.bag,
          xp_book: (prev.bag.xp_book || 0) + 3,
        },
        mails: [
          {
            id: `mail_wave_${Date.now()}`,
            category: 'battle' as const,
            title: `개경 계곡 침공 ${waveNum}파 격퇴!`,
            sender: '선봉장 척준경',
            body: `개경 남쪽 계곡으로 진격한 적군 ${kills}명을 섬멸하고 전리품을 확보했습니다.`,
            createdAt: Date.now(),
            read: false,
            claimed: true,
            rewards: { rice, wood, iron, eunbyeong: eun, xpBooks: 3 },
            battle: {
              result: 'victory' as const,
              location: '개경 계곡 관문',
              enemiesKilled: kills,
              heroes: prev.squad.slice(0, 4),
              waveOrStage: `침공 ${waveNum}파`,
            },
          },
          ...(prev.mails || []),
        ].slice(0, 30),
        events: withHogPoints(prev, 3, 160),
        stats: {
          ...prev.stats,
          enemiesDefeated: prev.stats.enemiesDefeated + kills,
          wavesCleared: prev.stats.wavesCleared + 1,
        },
      };
    });
  }, []);

  const recordConquestVictory = useCallback((stageId: number, rewardRice: number, rewardXp: number, rewardEun: number) => {
    setState((prev) => ({
      ...prev,
      conquestStage: Math.max(prev.conquestStage, stageId),
      resources: {
        ...prev.resources,
        rice: prev.resources.rice + rewardRice,
        eunbyeong: prev.resources.eunbyeong + rewardEun,
      },
      bag: {
        ...prev.bag,
        xp_book: (prev.bag.xp_book || 0) + rewardXp,
      },
      mails: [
        {
          id: `mail_conq_${Date.now()}`,
          category: 'battle' as const,
          title: `정벌 ${stageId}관문 승리 보고`,
          sender: '원수 강감찬',
          body: `정벌 계곡 ${stageId}관문에서 적 정예 부대를 격파했습니다. 전리품이 창고에 입고되었습니다.`,
          createdAt: Date.now(),
          read: false,
          claimed: true,
          rewards: { rice: rewardRice, xpBooks: rewardXp, eunbyeong: rewardEun },
          battle: {
            result: 'victory' as const,
            location: `정벌 계곡 ${stageId}관문`,
            enemiesKilled: 8,
            heroes: prev.squad.slice(0, 4),
            waveOrStage: `정벌 ${stageId}장`,
          },
        },
        ...(prev.mails || []),
      ].slice(0, 30),
      stats: { ...prev.stats, enemiesDefeated: prev.stats.enemiesDefeated + 8 },
    }));
  }, []);

  const claimConquestIdle = useCallback((rice: number, wood: number, xpBooks: number, eunbyeong: number) => {
    setState((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        rice: prev.resources.rice + rice,
        wood: prev.resources.wood + wood,
        eunbyeong: prev.resources.eunbyeong + eunbyeong,
      },
      bag: {
        ...prev.bag,
        xp_book: (prev.bag.xp_book || 0) + xpBooks,
      },
    }));
    sound.coin();
    showToast(`방치 보상 수령! 미곡 +${rice} · 서책 +${xpBooks} · 은병 +${eunbyeong}`);
  }, [showToast]);

  const recordArenaVictory = useCallback((newRank: number, rewardEun: number, points: number) => {
    setState((prev) => ({
      ...prev,
      arenaRank: Math.min(prev.arenaRank, newRank),
      arenaPoints: prev.arenaPoints + points,
      resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + rewardEun },
    }));
  }, []);

  const useBagItem = useCallback((itemId: string, rawQty = 1) => {
    setState((prev) => {
      const owned = prev.bag[itemId] || 0;
      const qty = Math.max(1, Math.min(owned, Math.floor(rawQty)));
      if (owned < 1) {
        showToast('보유한 아이템이 없습니다.');
        return prev;
      }

      const nextBag = { ...prev.bag, [itemId]: owned - qty };
      const nextRes = { ...prev.resources };

      // 1. Resource chests
      if (itemId === 'chest_rice') {
        const gain = 1000 * qty;
        nextRes.rice += gain;
        sound.coin();
        showToast(`개경 군량미 상자 ×${qty} 사용! 미곡 +${gain.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }
      if (itemId === 'chest_wood') {
        const gain = 1000 * qty;
        nextRes.wood += gain;
        sound.coin();
        showToast(`송악 목재 상자 ×${qty} 사용! 목재 +${gain.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }
      if (itemId === 'chest_stone') {
        const gain = 800 * qty;
        nextRes.stone += gain;
        sound.coin();
        showToast(`화강암 석재 상자 ×${qty} 사용! 석재 +${gain.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }
      if (itemId === 'chest_iron') {
        const gain = 800 * qty;
        nextRes.iron += gain;
        sound.coin();
        showToast(`고려 철광 상자 ×${qty} 사용! 철광 +${gain.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }
      if (itemId === 'chest_eunbyeong') {
        const gain = 100 * qty;
        nextRes.eunbyeong += gain;
        sound.coin();
        showToast(`은병 보물 상자 ×${qty} 사용! 은병 +${gain.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }

      // 1b. Special celadon treasure box
      if (itemId === 'celadon_box') {
        const eun = 150 * qty;
        const rice = 800 * qty;
        const iron = 500 * qty;
        nextRes.eunbyeong += eun;
        nextRes.rice += rice;
        nextRes.iron += iron;
        sound.victory();
        showToast(`고려청자 보물함 ×${qty} 개봉! 은병 +${eun} · 미곡 +${rice.toLocaleString()} · 철광 +${iron.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }

      // 2. Speedups (1m / 5m / 15m / 60m)
      if (itemId === 'speedup_1m' || itemId === 'speedup_5m' || itemId === 'speedup_15m' || itemId === 'speedup_60m') {
        const unitMin = itemId === 'speedup_60m' ? 60 : itemId === 'speedup_15m' ? 15 : itemId === 'speedup_5m' ? 5 : 1;
        const reduceMin = unitMin * qty;
        const reduceMs = reduceMin * 60 * 1000;
        const activeBld = Object.values(prev.buildings).find((b) => b.upgradeEndAt !== null);
        if (activeBld && activeBld.upgradeEndAt) {
          sound.upgrade();
          showToast(`${BUILDINGS[activeBld.id].name} 건설 가속 -${reduceMin}분 적용!`);
          return {
            ...prev,
            bag: nextBag,
            buildings: {
              ...prev.buildings,
              [activeBld.id]: {
                ...activeBld,
                upgradeEndAt: Math.max(Date.now() + 500, activeBld.upgradeEndAt - reduceMs),
              },
            },
          };
        }
        if (prev.activeResearch) {
          sound.upgrade();
          showToast(`국자감 연구 가속 -${reduceMin}분 적용!`);
          return {
            ...prev,
            bag: nextBag,
            activeResearch: {
              ...prev.activeResearch,
              endAt: Math.max(Date.now() + 500, prev.activeResearch.endAt - reduceMs),
            },
          };
        }
        const burst = unitMin * 120 * qty;
        nextRes.rice += burst;
        nextRes.wood += burst;
        sound.upgrade();
        showToast(`영지 생산 가속 ×${qty} (${reduceMin}분)! 미곡·목재 각 +${burst.toLocaleString()}`);
        return { ...prev, bag: nextBag, resources: nextRes };
      }

      // 3. Combat consumables
      if (itemId === 'stamina_tonic') {
        const curStam = typeof prev.stamina === 'number' ? prev.stamina : 120;
        const nextStam = Math.min(300, curStam + 50 * qty);
        sound.coin();
        showToast(`성주 체력 회복약 ×${qty} 복용! 성주 체력 ${nextStam}/120`);
        return { ...prev, bag: nextBag, stamina: nextStam, staminaUpdatedAt: Date.now() };
      }
      if (itemId === 'peace_shield_8h') {
        const hours = 8 * qty;
        const base = Math.max(Date.now(), prev.activeBuffs.peace_shield || 0);
        sound.upgrade();
        showToast(`평화 보호막 활성화! ${hours}시간 동안 개경 영지 보호`);
        return {
          ...prev,
          bag: nextBag,
          activeBuffs: { ...prev.activeBuffs, peace_shield: base + hours * 3600 * 1000 },
        };
      }
      if (itemId === 'atk_scroll_10') {
        const hours = 2 * qty;
        const base = Math.max(Date.now(), prev.activeBuffs.atk_boost || 0);
        sound.upgrade();
        showToast(`공격력 +10% 군령 발동! (${hours}시간 지속)`);
        return {
          ...prev,
          bag: nextBag,
          activeBuffs: { ...prev.activeBuffs, atk_boost: base + hours * 3600 * 1000 },
        };
      }
      if (itemId === 'def_scroll_10') {
        const hours = 2 * qty;
        const base = Math.max(Date.now(), prev.activeBuffs.def_boost || 0);
        sound.upgrade();
        showToast(`방어력 +10% 군령 발동! (${hours}시간 지속)`);
        return {
          ...prev,
          bag: nextBag,
          activeBuffs: { ...prev.activeBuffs, def_boost: base + hours * 3600 * 1000 },
        };
      }
      if (itemId === 'relocate_scroll') {
        sound.upgrade();
        showToast('영지 이전령 사용! 연맹 영토 중심부로 영지 좌표를 정렬했습니다.');
        return { ...prev, bag: nextBag, morale: Math.min(100, prev.morale + 3) };
      }

      // 4. Hero & VIP & Misc chests
      if (itemId === 'xp_book') {
        const booksToUse = qty >= 2 ? qty - (qty % 2) : Math.min(owned, 2);
        const levelsGained = Math.max(1, Math.floor(booksToUse / 2));
        if (owned < 2) {
          showToast('병법 서책은 2권당 영웅 Lv.+1에 사용됩니다.');
          return prev;
        }
        const unlockedSquad = prev.squad.filter((id) => prev.heroes[id]?.unlocked);
        const targetId =
          unlockedSquad.sort((a, b) => prev.heroes[a].level - prev.heroes[b].level)[0] ||
          Object.values(prev.heroes).find((h) => h.unlocked)?.id;
        if (!targetId) return prev;
        const heroDef = HERO_LIST.find((h) => h.id === targetId);
        sound.upgrade();
        showToast(`${heroDef?.name || '영웅'} 경험치 주입! Lv.+${levelsGained} 상승`);
        return {
          ...prev,
          bag: { ...prev.bag, xp_book: owned - levelsGained * 2 },
          heroes: {
            ...prev.heroes,
            [targetId]: {
              ...prev.heroes[targetId],
              level: prev.heroes[targetId].level + levelsGained,
            },
          },
        };
      }

      if (itemId === 'universal_shard') {
        const targetId =
          prev.squad.find((id) => prev.heroes[id]?.unlocked && HEROES[id]?.rarity === 'SSR') ||
          prev.squad.find((id) => prev.heroes[id]?.unlocked) ||
          'gang_gamchan';
        const curHero = prev.heroes[targetId];
        if (!curHero) return prev;
        const heroDef = HEROES[targetId];
        sound.victory();
        showToast(`만능 명장 조각 ×${qty} → [${heroDef?.name || '명장'}] 조각으로 변환 완료!`);
        return {
          ...prev,
          bag: nextBag,
          heroes: {
            ...prev.heroes,
            [targetId]: { ...curHero, shards: curHero.shards + qty },
          },
        };
      }

      if (itemId === 'vip_points_200') {
        const gain = 200 * qty;
        const nextPts = (prev.vipPoints || 0) + gain;
        let nextVip = prev.vipLevel;
        for (const t of VIP_TIERS) {
          if (nextPts >= t.reqPoints) nextVip = t.level;
        }
        sound.victory();
        showToast(`VIP 점수 +${gain.toLocaleString()} 획득! (현재 VIP ${nextVip})`);
        return { ...prev, bag: nextBag, vipPoints: nextPts, vipLevel: nextVip };
      }

      if (itemId === 'mythic_gear_chest') {
        const hammers = 15 * qty;
        const parts = 20 * qty;
        const shards = 4 * qty;
        nextBag.forgehammer = (nextBag.forgehammer || 0) + hammers;
        nextBag.gear_parts = (nextBag.gear_parts || 0) + parts;
        nextBag.universal_shard = (nextBag.universal_shard || 0) + shards;
        sound.victory();
        showToast(`신화 영웅 장비 상자 ×${qty} 개봉! 단조 망치 +${hammers} · 부품 +${parts} · 만능 조각 +${shards}`);
        return { ...prev, bag: nextBag };
      }

      if (itemId === 'silver_key' || itemId === 'recruit_token') {
        const isGold = itemId === 'recruit_token';
        const nextHeroes = { ...prev.heroes };
        let lastPickedName = '';
        let totalShards = 0;
        for (let i = 0; i < qty; i++) {
          const roll = Math.random();
          const pool = isGold
            ? roll < 0.35
              ? HERO_LIST.filter((h) => h.rarity === 'SSR')
              : roll < 0.75
              ? HERO_LIST.filter((h) => h.rarity === 'SR')
              : HERO_LIST.filter((h) => h.rarity === 'R')
            : roll < 0.1
            ? HERO_LIST.filter((h) => h.rarity === 'SSR')
            : roll < 0.45
            ? HERO_LIST.filter((h) => h.rarity === 'SR')
            : HERO_LIST.filter((h) => h.rarity === 'R');
          const picked = pool[Math.floor(Math.random() * pool.length)];
          const cur = nextHeroes[picked.id];
          const shards = !cur.unlocked ? 10 : picked.rarity === 'SSR' ? 10 : 8;
          nextHeroes[picked.id] = { ...cur, unlocked: true, shards: cur.shards + shards };
          lastPickedName = picked.name;
          totalShards += shards;
        }
        sound.victory();
        showToast(`${isGold ? '황금 모집령' : '은열쇠'} ×${qty} 사용! ${lastPickedName} 등 조각 +${totalShards}`);
        return {
          ...prev,
          bag: nextBag,
          heroes: nextHeroes,
          stats: { ...prev.stats, recruitsDone: prev.stats.recruitsDone + qty },
        };
      }

      showToast('강화·승급 전용 재료입니다. 영웅 또는 성주 장비 창에서 사용하세요.');
      return prev;
    });
  }, [showToast]);

  const openAllResourceChests = useCallback(() => {
    setState((prev) => {
      const riceChests = prev.bag.chest_rice || 0;
      const woodChests = prev.bag.chest_wood || 0;
      const stoneChests = prev.bag.chest_stone || 0;
      const ironChests = prev.bag.chest_iron || 0;
      const eunChests = prev.bag.chest_eunbyeong || 0;
      const celadonChests = prev.bag.celadon_box || 0;
      const totalChests =
        riceChests + woodChests + stoneChests + ironChests + eunChests + celadonChests;
      if (totalChests <= 0) {
        showToast('개봉할 자원 상자가 없습니다.');
        return prev;
      }

      const addRice = riceChests * 1000 + celadonChests * 800;
      const addWood = woodChests * 1000;
      const addStone = stoneChests * 800;
      const addIron = ironChests * 800 + celadonChests * 500;
      const addEun = eunChests * 100 + celadonChests * 150;

      const gains: string[] = [];
      if (addRice > 0) gains.push(`미곡 +${addRice.toLocaleString()}`);
      if (addWood > 0) gains.push(`목재 +${addWood.toLocaleString()}`);
      if (addStone > 0) gains.push(`석재 +${addStone.toLocaleString()}`);
      if (addIron > 0) gains.push(`철광 +${addIron.toLocaleString()}`);
      if (addEun > 0) gains.push(`은병 +${addEun.toLocaleString()}`);

      sound.victory();
      showToast(`자원 상자 ${totalChests}개 일괄 개봉! ${gains.join(' · ')}`);

      return {
        ...prev,
        bag: {
          ...prev.bag,
          chest_rice: 0,
          chest_wood: 0,
          chest_stone: 0,
          chest_iron: 0,
          chest_eunbyeong: 0,
          celadon_box: 0,
        },
        resources: {
          ...prev.resources,
          rice: prev.resources.rice + addRice,
          wood: prev.resources.wood + addWood,
          stone: prev.resources.stone + addStone,
          iron: prev.resources.iron + addIron,
          eunbyeong: prev.resources.eunbyeong + addEun,
        },
      };
    });
  }, [showToast]);

  const buyShopItem = useCallback(
    (itemId: string, cost: number, qty: number, currency: 'eunbyeong' | 'rice' | 'wood' | 'alliance' | 'arena' = 'eunbyeong'): boolean => {
      let ok = false;
      setState((prev) => {
        if (currency === 'eunbyeong') {
          if (prev.resources.eunbyeong < cost) {
            showToast('은병이 부족합니다!');
            return prev;
          }
          ok = true;
          sound.coin();
          showToast(`상점 구매 완료! (은병 -${cost.toLocaleString()})`);
          return {
            ...prev,
            resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong - cost },
            bag: { ...prev.bag, [itemId]: (prev.bag[itemId] || 0) + qty },
          };
        }
        if (currency === 'rice') {
          if (prev.resources.rice < cost) {
            showToast('미곡이 부족합니다!');
            return prev;
          }
          ok = true;
          sound.coin();
          showToast(`신비 상인 특가 구매 완료! (미곡 -${cost.toLocaleString()})`);
          return {
            ...prev,
            resources: { ...prev.resources, rice: prev.resources.rice - cost },
            bag: { ...prev.bag, [itemId]: (prev.bag[itemId] || 0) + qty },
          };
        }
        if (currency === 'wood') {
          if (prev.resources.wood < cost) {
            showToast('목재가 부족합니다!');
            return prev;
          }
          ok = true;
          sound.coin();
          showToast(`신비 상인 특가 구매 완료! (목재 -${cost.toLocaleString()})`);
          return {
            ...prev,
            resources: { ...prev.resources, wood: prev.resources.wood - cost },
            bag: { ...prev.bag, [itemId]: (prev.bag[itemId] || 0) + qty },
          };
        }
        if (currency === 'alliance') {
          if (prev.alliance.points < cost) {
            showToast('연맹 공헌 주화가 부족합니다! 연맹 도움·기부로 획득하세요.');
            return prev;
          }
          ok = true;
          sound.coin();
          showToast(`연맹 상점 교환 완료! (연맹 주화 -${cost.toLocaleString()})`);
          return {
            ...prev,
            alliance: { ...prev.alliance, points: prev.alliance.points - cost },
            bag: { ...prev.bag, [itemId]: (prev.bag[itemId] || 0) + qty },
          };
        }
        if (currency === 'arena') {
          const coins = prev.arenaCoins ?? 360;
          if (coins < cost) {
            showToast('경기장 주화가 부족합니다! 정벌 경기장에서 획득하세요.');
            return prev;
          }
          ok = true;
          sound.coin();
          showToast(`경기장 상점 교환 완료! (경기장 주화 -${cost.toLocaleString()})`);
          return {
            ...prev,
            arenaCoins: coins - cost,
            bag: { ...prev.bag, [itemId]: (prev.bag[itemId] || 0) + qty },
          };
        }
        return prev;
      });
      return ok;
    },
    [showToast]
  );

  const spendMysteryRefresh = useCallback(
    (cost: number): boolean => {
      if (stateRef.current.resources.eunbyeong < cost) {
        showToast(`은병이 부족합니다! (갱신 비용: 은병 ${cost})`);
        return false;
      }
      setState((prev) => ({
        ...prev,
        resources: { ...prev.resources, eunbyeong: Math.max(0, prev.resources.eunbyeong - cost) },
      }));
      sound.upgrade();
      showToast(`신비 상인 진열 품목 갱신! (은병 -${cost})`);
      return true;
    },
    [showToast]
  );

  const dispatchMarch = useCallback(
    (
      tile: WorldTile,
      config?: {
        heroes?: string[];
        troopMix?: { infantry: number; cavalry: number; archer: number };
        ratioLabel?: string;
        isRally?: boolean;
      }
    ) => {
      setState((prev) => {
        const maxMarches = getVipTier(prev.vipLevel).marchSlots;
        if (prev.marches.length >= maxMarches) {
          showToast(`현재 VIP ${prev.vipLevel} 최대 행군 대열은 ${maxMarches}부대입니다.`);
          return prev;
        }
        const curStamina = typeof prev.stamina === 'number' ? prev.stamina : 120;
        const staminaCost = tile.type === 'rice' || tile.type === 'wood' || tile.type === 'stone' || tile.type === 'iron' ? 5 : 10;
        if (curStamina < staminaCost) {
          showToast(`성주 체력이 부족합니다 (필요: ${staminaCost}). 인삼탕으로 보충하세요!`);
          return prev;
        }
        const totalTroops = Object.values(prev.troops).reduce((a, b) => a + b.count, 0);
        if (totalTroops < 10) {
          showToast('출병할 병력이 부족합니다.');
          return prev;
        }
        const sentCount = config?.troopMix
          ? Math.max(10, config.troopMix.infantry + config.troopMix.cavalry + config.troopMix.archer)
          : Math.min(totalTroops, 80);
        const now = Date.now();
        const isGather =
          tile.type === 'rice' || tile.type === 'wood' || tile.type === 'stone' || tile.type === 'iron';
        const isRally = Boolean(config?.isRally || tile.type === 'boss');
        const petBonuses = getPetCombatBonuses(prev);
        const bondBonuses = getHeroBondBonuses(prev);
        const totalMarchSpeedPct = (petBonuses.marchSpeedPct || 0) + (bondBonuses.marchSpeedPct || 0);
        const marchSec = Math.max(6, Math.round((isRally ? 18 : 14) / (1 + totalMarchSpeedPct / 100)));
        const rallyJoiners = !isGather
          ? ALLIANCE_RALLY_JOINERS_POOL.slice(0, 3).map((j, idx) => ({
              ...j,
              joinedAt: now + (idx === 0 ? 500 : idx === 1 ? 2400 : 5200),
            }))
          : undefined;
        sound.drum();
        playFanfare();
        showToast(
          isRally
            ? `${tile.name} 연맹 집결 발사! 연맹원 합류 대기 중 (체력 -${staminaCost})`
            : `${tile.name}(으)로 부대 출정! (${config?.ratioLabel || '균형 편성'} · 체력 -${staminaCost})`
        );
        return {
          ...prev,
          stamina: Math.max(0, curStamina - staminaCost),
          staminaUpdatedAt: now,
          marches: [
            ...prev.marches,
            {
              id: 'm_' + now,
              tileId: tile.id,
              tileName: tile.name,
              tileType: tile.type,
              startAt: now,
              arriveAt: now + marchSec * 1000,
              returnAt: now + marchSec * 2 * 1000,
              troopsSent: sentCount,
              heroes: config?.heroes?.length ? config.heroes.slice(0, 3) : prev.squad.slice(0, 3),
              troopMix: config?.troopMix,
              ratioLabel: config?.ratioLabel,
              status: 'marching',
              isRally,
              rallyMaxMembers: isRally ? 4 : undefined,
              rallyJoiners,
            },
          ],
        };
      });
    },
    [showToast]
  );

  const allianceAction = useCallback(
    (action: 'help' | 'help_all' | 'gift' | 'gift_all' | 'rally', rallyId?: string) => {
      setState((prev) => {
        if (action === 'help' || action === 'help_all') {
          const count = action === 'help_all' ? prev.alliance.helpsAvailable : Math.min(1, prev.alliance.helpsAvailable);
          if (count < 1) {
            showToast('현재 대기 중인 연맹원 도움 요청이 없습니다.');
            return prev;
          }
          const coinGain = count * 200;
          const eunGain = count * 25;
          sound.upgrade();
          showToast(`연맹원 ${count}명 전체 도움 완료! 연맹 주화 +${coinGain.toLocaleString()} · 건설 가속 적용!`);
          return {
            ...prev,
            dailyProgress: { ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }), help: (prev.dailyProgress?.help || 0) + count },
                        resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + eunGain },
            alliance: {
              ...prev.alliance,
              helpsAvailable: prev.alliance.helpsAvailable - count,
              points: prev.alliance.points + coinGain,
            },
          };
        }
        if (action === 'gift' || action === 'gift_all') {
          const count = action === 'gift_all' ? prev.alliance.giftsAvailable : Math.min(1, prev.alliance.giftsAvailable);
          if (count < 1) {
            showToast('수령할 연맹 보물상자가 없습니다.');
            return prev;
          }
          const riceGain = count * 650;
          const woodGain = count * 650;
          const eunGain = count * 45;
          sound.victory();
          showToast(`연맹 보물상자 ×${count} 일괄 수령! 은병 +${eunGain} · 가속령 ×${count} · 미곡/목재 +${riceGain.toLocaleString()}`);
          return {
            ...prev,
            resources: {
              ...prev.resources,
              rice: prev.resources.rice + riceGain,
              wood: prev.resources.wood + woodGain,
              eunbyeong: prev.resources.eunbyeong + eunGain,
            },
            bag: { ...prev.bag, speedup_1m: (prev.bag.speedup_1m || 0) + count },
            alliance: { ...prev.alliance, giftsAvailable: prev.alliance.giftsAvailable - count },
          };
        }
        if (action === 'rally' && rallyId) {
          sound.drum();
          showToast('연맹 집결에 참전했습니다! 연맹 주화 +300 · 은병 +60');
          return {
            ...prev,
            resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + 60, iron: prev.resources.iron + 300 },
            alliance: {
              ...prev.alliance,
              points: prev.alliance.points + 300,
              rallies: prev.alliance.rallies.map((r) =>
                r.id === rallyId ? { ...r, joined: true, power: r.power + 4200 } : r
              ),
            },
          };
        }
        return prev;
      });
    },
    [showToast]
  );

  const donateAllianceTech = useCallback(
    (
      techId: string,
      mode: 'resource' | 'eunbyeong',
      rawCount = 1
    ): {
      multiplier: 1 | 2 | 5;
      progressGain: number;
      coinGain: number;
      leveledUp: boolean;
      newLevel: number;
      donatedCount: number;
    } | null => {
      let result: {
        multiplier: 1 | 2 | 5;
        progressGain: number;
        coinGain: number;
        leveledUp: boolean;
        newLevel: number;
        donatedCount: number;
      } | null = null;

      const count = Math.max(1, Math.min(10, Math.floor(rawCount)));

      setState((prev) => {
        const def = ALLIANCE_TECH_DEFS.find((t) => t.id === techId);
        if (!def) return prev;
        const curTechs = prev.alliance.techs || {};
        const cur = curTechs[techId] || { level: 0, progress: 0 };
        if (cur.level >= def.maxLevel) {
          showToast(`${def.name} 연구가 최고 레벨(Lv.${def.maxLevel})에 도달했습니다.`);
          return prev;
        }
        if (def.prereqId) {
          const preLv = curTechs[def.prereqId]?.level || 0;
          if (preLv < 1) {
            const preDef = ALLIANCE_TECH_DEFS.find((t) => t.id === def.prereqId);
            showToast(`선행 연구 '${preDef?.name || '선행 기술'}' Lv.1 이상이 필요합니다.`);
            return prev;
          }
        }

        const now = Date.now();
        const prevChances = prev.alliance.donationChances ?? 20;
        const lastAt = prev.alliance.donationUpdatedAt ?? now;
        const regen = prevChances < 20 ? Math.floor((now - lastAt) / (20 * 60 * 1000)) : 0;
        let availChances = Math.min(20, prevChances + regen);

        let remRice = prev.resources.rice;
        let remWood = prev.resources.wood;
        let remEun = prev.resources.eunbyeong;
        let nextLv = cur.level;
        let nextProg = cur.progress;
        let totalProgGain = 0;
        let totalCoinGain = 0;
        let maxMult: 1 | 2 | 5 = 1;
        let leveledUp = false;
        let donatedCount = 0;

        for (let i = 0; i < count; i++) {
          if (nextLv >= def.maxLevel) break;
          if (mode === 'resource') {
            if (availChances <= 0) break;
            if (remRice < 300 || remWood < 300) break;
            remRice -= 300;
            remWood -= 300;
            availChances -= 1;
          } else {
            if (remEun < 20) break;
            remEun -= 20;
          }

          const roll = Math.random();
          const mult: 1 | 2 | 5 =
            mode === 'eunbyeong'
              ? roll < 0.22
                ? 5
                : roll < 0.62
                  ? 2
                  : 1
              : roll < 0.1
                ? 5
                : roll < 0.42
                  ? 2
                  : 1;
          if (mult > maxMult) maxMult = mult;

          const baseProg = mode === 'eunbyeong' ? 28 : 16;
          const baseCoin = mode === 'eunbyeong' ? 140 : 80;
          const pGain = baseProg * mult;
          const cGain = baseCoin * mult;
          totalProgGain += pGain;
          totalCoinGain += cGain;
          nextProg += pGain;
          donatedCount += 1;

          while (nextProg >= 100 && nextLv < def.maxLevel) {
            nextProg -= 100;
            nextLv += 1;
            leveledUp = true;
          }
          if (nextLv >= def.maxLevel) {
            nextProg = 100;
          }
        }

        if (donatedCount === 0) {
          if (mode === 'resource') {
            if (availChances <= 0) {
              showToast('자원 기부 횟수를 모두 사용했습니다. 회복 대기 중이거나 은병 기부를 이용하세요.');
            } else {
              showToast('자원 기부에 미곡 300 · 목재 300이 필요합니다.');
            }
          } else {
            showToast('은병 기부에 은병 20이 필요합니다.');
          }
          return prev;
        }

        result = {
          multiplier: maxMult,
          progressGain: totalProgGain,
          coinGain: totalCoinGain,
          leveledUp,
          newLevel: nextLv,
          donatedCount,
        };

        if (leveledUp) {
          sound.victory();
          showToast(
            `${def.name} Lv.${nextLv} 달성!${donatedCount > 1 ? ` (연속 ${donatedCount}회)` : ''}${maxMult > 1 ? ` · 대성공 ×${maxMult}` : ''} · 연맹 주화 +${totalCoinGain}`
          );
        } else if (donatedCount > 1) {
          sound.victory();
          showToast(
            `${def.name} 연속 기부 ${donatedCount}회 완료! 진행도 +${totalProgGain}% · 연맹 주화 +${totalCoinGain}`
          );
        } else if (maxMult > 1) {
          sound.victory();
          showToast(`대성공 기부 ×${maxMult}! ${def.name} +${totalProgGain}% · 연맹 주화 +${totalCoinGain}`);
        } else {
          sound.coin();
          showToast(`${def.name} 기부 완료! 진행도 +${totalProgGain}% · 연맹 주화 +${totalCoinGain}`);
        }

        return {
          ...prev,
          resources: {
            ...prev.resources,
            rice: remRice,
            wood: remWood,
            eunbyeong: remEun,
          },
          alliance: {
            ...prev.alliance,
            points: prev.alliance.points + totalCoinGain,
            donationChances: mode === 'resource' ? Math.max(0, availChances) : availChances,
            donationUpdatedAt:
              mode === 'resource'
                ? prevChances === 20
                  ? now
                  : lastAt + regen * 20 * 60 * 1000
                : lastAt,
            myDonations: (prev.alliance.myDonations || 14) + donatedCount,
            myDonationCoins: (prev.alliance.myDonationCoins || 1450) + totalCoinGain,
            techs: {
              ...curTechs,
              [techId]: { level: nextLv, progress: nextProg },
            },
          },
        };
      });

      return result;
    },
    [showToast]
  );

  // v22: 사신관 (Embassy) — 연맹원 일괄 도움 · 개별 도움 · 지원군 주둔
  const embassyHelpAll = useCallback(() => {
    setState((prev) => {
      const emb = prev.embassy || createInitialEmbassyState();
      const pending = emb.helpRequests.filter((r) => !r.helpedByMe && r.currentHelps < r.maxHelps);
      if (pending.length === 0) {
        showToast('현재 대기 중인 연맹원 도움 요청이 없습니다.');
        return prev;
      }
      const coinGain = Math.min(10000 - emb.dailyHelpCoins, pending.length * 200);
      const actualCoins = Math.max(0, coinGain);
      const bonuses = getAllianceTechBonuses(prev);
      const embLv = Math.max(emb.level, prev.buildings.gwana.level);
      const helpSec = 60 + embLv * 15 + bonuses.helpSecBonus;

      // Also gently accelerate player's active upgrades/research by 1 help tick as mutual aid
      const now = Date.now();
      const nextBuildings = { ...prev.buildings };
      for (const bid of Object.keys(nextBuildings) as BuildingId[]) {
        const b = nextBuildings[bid];
        if (b.upgradeEndAt && b.upgradeEndAt > now) {
          nextBuildings[bid] = { ...b, upgradeEndAt: Math.max(now + 1000, b.upgradeEndAt - helpSec * 1000) };
        }
      }

      sound.upgrade();
      showToast(
        `사신관 일괄 도움 완료! 연맹원 ${pending.length}명 지원 · 연맹 주화 +${actualCoins.toLocaleString()} (회당 ${helpSec}초 단축)`
      );
      return {
        ...prev,
        buildings: nextBuildings,
        dailyProgress: {
          ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }),
          help: (prev.dailyProgress?.help || 0) + pending.length,
        },
        alliance: {
          ...prev.alliance,
          helpsAvailable: 0,
          points: prev.alliance.points + actualCoins,
        },
        embassy: {
          ...emb,
          level: embLv,
          dailyHelpCoins: Math.min(10000, emb.dailyHelpCoins + actualCoins),
          helpRequests: emb.helpRequests.map((r) =>
            !r.helpedByMe && r.currentHelps < r.maxHelps
              ? { ...r, helpedByMe: true, currentHelps: Math.min(r.maxHelps, r.currentHelps + 1) }
              : r
          ),
        },
      };
    });
  }, [showToast]);

  const embassyHelpOne = useCallback(
    (reqId: string) => {
      setState((prev) => {
        const emb = prev.embassy || createInitialEmbassyState();
        const target = emb.helpRequests.find((r) => r.id === reqId);
        if (!target || target.helpedByMe || target.currentHelps >= target.maxHelps) return prev;
        const coinGain = Math.max(0, Math.min(10000 - emb.dailyHelpCoins, 200));
        sound.coin();
        showToast(`${target.lordName}의 '${target.taskName}' 도움 완료! 연맹 주화 +${coinGain}`);
        return {
          ...prev,
          dailyProgress: {
            ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }),
            help: (prev.dailyProgress?.help || 0) + 1,
          },
          alliance: {
            ...prev.alliance,
            helpsAvailable: Math.max(0, prev.alliance.helpsAvailable - 1),
            points: prev.alliance.points + coinGain,
          },
          embassy: {
            ...emb,
            dailyHelpCoins: Math.min(10000, emb.dailyHelpCoins + coinGain),
            helpRequests: emb.helpRequests.map((r) =>
              r.id === reqId ? { ...r, helpedByMe: true, currentHelps: Math.min(r.maxHelps, r.currentHelps + 1) } : r
            ),
          },
        };
      });
    },
    [showToast]
  );

  const embassyRequestReinforcement = useCallback(() => {
    setState((prev) => {
      const emb = prev.embassy || createInitialEmbassyState();
      const embLv = Math.max(emb.level, prev.buildings.gwana.level);
      const maxCap = 2500 + embLv * 1200;
      const currentTroops = emb.reinforcements.reduce((s, r) => s + r.infantry + r.cavalry + r.archer, 0);
      if (emb.reinforcements.length >= 4 || currentTroops >= maxCap) {
        showToast('사신관 주둔 지원군 수용량이 가득 찼습니다.');
        return prev;
      }
      const candidates = [
        { lordName: '윤관 별무반장', heroId: 'yun_gwan', infantry: 420, cavalry: 360, archer: 220, totalPower: 13400 },
        { lordName: '양규 방어사', heroId: 'yang_gyu', infantry: 350, cavalry: 250, archer: 450, totalPower: 12900 },
        { lordName: '서희 공신', heroId: 'seo_hee', infantry: 500, cavalry: 180, archer: 320, totalPower: 11800 },
        { lordName: '최영 장군', heroId: 'choe_yeong', infantry: 560, cavalry: 280, archer: 260, totalPower: 14100 },
      ];
      const existingNames = new Set(emb.reinforcements.map((r) => r.lordName));
      const pick = candidates.find((c) => !existingNames.has(c.lordName)) || candidates[0];
      sound.drum();
      showToast(`${pick.lordName}의 고려 지원 부대가 개경 사신관에 주둔했습니다!`);
      return {
        ...prev,
        embassy: {
          ...emb,
          level: embLv,
          reinforcements: [
            ...emb.reinforcements,
            {
              id: `reinf_${Date.now()}`,
              lordName: pick.lordName,
              allianceTag: prev.alliance.tag,
              heroId: pick.heroId,
              infantry: pick.infantry,
              cavalry: pick.cavalry,
              archer: pick.archer,
              totalPower: pick.totalPower,
              arrivedAt: Date.now(),
            },
          ],
        },
      };
    });
  }, [showToast]);

  const embassySendBackReinforcement = useCallback(
    (reinfId: string) => {
      setState((prev) => {
        const emb = prev.embassy || createInitialEmbassyState();
        const target = emb.reinforcements.find((r) => r.id === reinfId);
        if (!target) return prev;
        sound.tap();
        showToast(`${target.lordName}의 지원 부대를 본영으로 복귀시켰습니다.`);
        return {
          ...prev,
          embassy: {
            ...emb,
            reinforcements: emb.reinforcements.filter((r) => r.id !== reinfId),
          },
        };
      });
    },
    [showToast]
  );

  const upgradeGovernorGear = useCallback(
    (slot: GovernorGearSlot) => {
      setState((prev) => {
        const def = GOVERNOR_GEAR_DEFS.find((g) => g.slot === slot);
        if (!def) return prev;
        const gearMap = prev.governorGear || { helm: 2, necklace: 1, ring: 1, sword: 2, armor: 3, belt: 1 };
        const curLv = gearMap[slot] || 1;
        if (curLv >= 10) {
          showToast(`${def.name}이(가) 최고 등급(신화 ★2)에 도달했습니다!`);
          return prev;
        }
        const info = getGovernorGearTierInfo(curLv);
        const nextInfo = getGovernorGearTierInfo(curLv + 1);
        const silkOwned = prev.bag.silk || 0;
        const alloyOwned = prev.bag.alloy || 0;
        if (silkOwned < info.silkCost || alloyOwned < info.alloyCost) {
          showToast(`승급 재료 부족! 비단 ${info.silkCost} · 공예 합금 ${info.alloyCost} 필요`);
          return prev;
        }
        sound.upgrade();
        showToast(`[${def.name}] ${nextInfo.tierLabel} 승급 성공! ${def.troopLabel} 공·방 +${nextInfo.atkDefPct}%`);
        return {
          ...prev,
          bag: {
            ...prev.bag,
            silk: silkOwned - info.silkCost,
            alloy: alloyOwned - info.alloyCost,
          },
          governorGear: {
            ...gearMap,
            [slot]: curLv + 1,
          },
        };
      });
    },
    [showToast]
  );

  const upgradeGovernorCharm = useCallback(
    (slot: GovernorGearSlot, charmIndex: 0 | 1 | 2) => {
      setState((prev) => {
        const def = GOVERNOR_GEAR_DEFS.find((g) => g.slot === slot);
        if (!def) return prev;
        const charmsMap = prev.governorCharms || {
          helm: [1, 1, 1],
          necklace: [1, 1, 1],
          ring: [1, 1, 1],
          sword: [1, 1, 1],
          armor: [2, 1, 1],
          belt: [1, 1, 1],
        };
        const trio: [number, number, number] = [...(charmsMap[slot] || [1, 1, 1])] as [number, number, number];
        const curLv = trio[charmIndex] || 1;
        if (curLv >= 5) {
          showToast(`${def.subtitle} 보석 ${charmIndex + 1}이(가) 최고 레벨(Lv.5)입니다!`);
          return prev;
        }
        const cost = getGovernorCharmCost(curLv);
        const designOwned = prev.bag.charm_design || 0;
        const guideOwned = prev.bag.charm_guide || 0;
        if (designOwned < cost.design || guideOwned < cost.guide) {
          showToast(`보석 재료 부족! 보석 도면 ${cost.design} · 보석 안내서 ${cost.guide} 필요`);
          return prev;
        }
        trio[charmIndex] = curLv + 1;
        const nextBonus = getGovernorCharmCost(curLv + 1);
        sound.upgrade();
        showToast(`[${def.subtitle}] 보석 ${charmIndex + 1} Lv.${curLv + 1} 강화! ${def.troopLabel} 파괴력·체력 +${nextBonus.lethalityPct}%`);
        return {
          ...prev,
          bag: {
            ...prev.bag,
            charm_design: designOwned - cost.design,
            charm_guide: guideOwned - cost.guide,
          },
          governorCharms: {
            ...charmsMap,
            [slot]: trio,
          },
        };
      });
    },
    [showToast]
  );

  const claimVipDailyChest = useCallback(() => {
    setState((prev) => {
      if (prev.vipDailyChestClaimed) {
        showToast('오늘 VIP 일일 특전 상자를 이미 수령했습니다.');
        return prev;
      }
      const tier = getVipTier(prev.vipLevel);
      const eunGain = 60 + prev.vipLevel * 40;
      const speedup5mGain = Math.max(1, Math.min(8, Math.ceil(prev.vipLevel * 0.65)));
      const hammerGain = Math.min(16, prev.vipLevel + 1);
      const recruitGain = prev.vipLevel >= 11 ? 3 : prev.vipLevel >= 6 ? 2 : 1;
      const ssrShards = tier.dailySsrShards;
      sound.victory();
      showToast(
        `VIP ${prev.vipLevel} 일일 특전 상자 수령! 황금 모집령 ×${recruitGain} · 5분 가속 ×${speedup5mGain} · 망치 ×${hammerGain} · 은병 +${eunGain}${
          ssrShards > 0 ? ` · SSR 조각 ×${ssrShards}` : ''
        }`
      );
      const nextHeroes = { ...prev.heroes };
      if (ssrShards > 0 && nextHeroes.gang_gamchan) {
        nextHeroes.gang_gamchan = {
          ...nextHeroes.gang_gamchan,
          shards: nextHeroes.gang_gamchan.shards + ssrShards,
        };
      }
      return {
        ...prev,
        vipDailyChestClaimed: true,
        resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + eunGain },
        bag: {
          ...prev.bag,
          recruit_token: (prev.bag.recruit_token || 0) + recruitGain,
          speedup_5m: (prev.bag.speedup_5m || 0) + speedup5mGain,
          forgehammer: (prev.bag.forgehammer || 0) + hammerGain,
        },
        heroes: nextHeroes,
      };
    });
  }, [showToast]);

  const claimVipPoints = useCallback(
    (mode: 'free' | 'eunbyeong') => {
      setState((prev) => {
        if (mode === 'free' && prev.vipDailyPointsClaimed) {
          showToast('오늘 일일 VIP 점수를 이미 수령했습니다.');
          return prev;
        }
        if (mode === 'eunbyeong' && prev.resources.eunbyeong < 150) {
          showToast('VIP 점수 구매에 은병 150이 필요합니다.');
          return prev;
        }
        const gain = mode === 'free' ? 100 : 200;
        const curPts = prev.vipPoints ?? 650;
        const nextPts = curPts + gain;
        let nextVip = prev.vipLevel;
        for (const t of VIP_TIERS) {
          if (nextPts >= t.reqPoints) nextVip = Math.max(nextVip, t.level);
        }
        if (nextVip > prev.vipLevel) {
          sound.victory();
          showToast(`VIP ${nextVip} 승급 달성! (+${gain} VIP 점수)`);
        } else {
          sound.coin();
          showToast(`일일 VIP 점수 +${gain} 획득! (누적 ${nextPts.toLocaleString()})`);
        }
        return {
          ...prev,
          vipLevel: nextVip,
          vipPoints: nextPts,
          vipDailyPointsClaimed: mode === 'free' ? true : prev.vipDailyPointsClaimed,
          resources:
            mode === 'eunbyeong'
              ? { ...prev.resources, eunbyeong: prev.resources.eunbyeong - 150 }
              : prev.resources,
        };
      });
    },
    [showToast]
  );

  const claimStorehouseSupply = useCallback(
    (index: number) => {
      const milestone = STOREHOUSE_SUPPLY_MILESTONES.find((m) => m.index === index);
      if (!milestone) return;
      setState((prev) => {
        const sup = prev.storehouseSupply || { sessionStartedAt: Date.now(), claimedIndices: [] };
        if (sup.claimedIndices.includes(index)) {
          showToast('이미 수령한 창고 보급입니다.');
          return prev;
        }
        const elapsedSec = Math.floor((Date.now() - sup.sessionStartedAt) / 1000);
        if (elapsedSec < milestone.delaySec) {
          showToast(`${milestone.delaySec - elapsedSec}초 후 수령할 수 있습니다.`);
          return prev;
        }
        const rw = milestone.rewards;
        sound.victory();
        showToast(`창고 접속 보급 수령! ${milestone.rewardText}`);
        return {
          ...prev,
          stamina: (prev.stamina ?? 120) + (rw.stamina || 0),
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + (rw.eunbyeong || 0),
          },
          bag: {
            ...prev.bag,
            chest_rice: (prev.bag.chest_rice || 0) + (rw.chest_rice || 0),
            chest_wood: (prev.bag.chest_wood || 0) + (rw.chest_wood || 0),
            speedup_5m: (prev.bag.speedup_5m || 0) + (rw.speedup_5m || 0),
            silver_key: (prev.bag.silver_key || 0) + (rw.silver_key || 0),
          },
          storehouseSupply: {
            ...sup,
            claimedIndices: [...sup.claimedIndices, index],
          },
        };
      });
    },
    [showToast]
  );

  const spinHeroRoulette = useCallback(
    (mode: 'free' | 'single' | 'five'): number[] | null => {
      const curRoulette = state.events.heroRoulette || { freeSpinUsed: false, totalSpins: 0, claimedBonusChests: [] };
      if (mode === 'free' && curRoulette.freeSpinUsed) {
        showToast('오늘 무료 룰렛을 이미 사용했습니다.');
        return null;
      }
      const cost = mode === 'free' ? 0 : mode === 'single' ? 60 : 270;
      if (cost > 0 && state.resources.eunbyeong < cost) {
        showToast(`은병 ${cost}이 필요합니다.`);
        return null;
      }
      const spinCount = mode === 'five' ? 5 : 1;
      const totalWeight = HERO_ROULETTE_SECTORS.reduce((a, s) => a + s.weight, 0);
      const rolled: number[] = [];
      for (let i = 0; i < spinCount; i++) {
        let r = Math.random() * totalWeight;
        let picked = 0;
        for (const s of HERO_ROULETTE_SECTORS) {
          r -= s.weight;
          if (r <= 0) {
            picked = s.index;
            break;
          }
        }
        rolled.push(picked);
      }

      sound.tap();
      setState((prev) => {
        const rl = prev.events.heroRoulette || { freeSpinUsed: false, totalSpins: 0, claimedBonusChests: [] };
        if (mode === 'free' && rl.freeSpinUsed) return prev;
        if (cost > 0 && prev.resources.eunbyeong < cost) return prev;

        const nextBag = { ...prev.bag };
        const nextHeroes = { ...prev.heroes };
        let eunDelta = -cost;

        for (const idx of rolled) {
          const sec = HERO_ROULETTE_SECTORS[idx];
          const rw = sec.reward;
          if (rw.heroId && rw.heroShards && nextHeroes[rw.heroId]) {
            const h = nextHeroes[rw.heroId];
            const nextShards = h.shards + rw.heroShards;
            nextHeroes[rw.heroId] = {
              ...h,
              shards: nextShards,
              unlocked: h.unlocked || nextShards >= 10,
            };
          }
          if (rw.universal_shard) nextBag.universal_shard = (nextBag.universal_shard || 0) + rw.universal_shard;
          if (rw.recruit_token) nextBag.recruit_token = (nextBag.recruit_token || 0) + rw.recruit_token;
          if (rw.forgehammer) nextBag.forgehammer = (nextBag.forgehammer || 0) + rw.forgehammer;
          if (rw.speedup_15m) nextBag.speedup_15m = (nextBag.speedup_15m || 0) + rw.speedup_15m;
          if (rw.expedition_manual) nextBag.expedition_manual = (nextBag.expedition_manual || 0) + rw.expedition_manual;
          if (rw.eunbyeong) eunDelta += rw.eunbyeong;
          if (rw.resourceBoxes) {
            nextBag.chest_rice = (nextBag.chest_rice || 0) + 1;
            nextBag.chest_wood = (nextBag.chest_wood || 0) + 1;
            nextBag.chest_iron = (nextBag.chest_iron || 0) + 1;
          }
        }

        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: Math.max(0, prev.resources.eunbyeong + eunDelta),
          },
          bag: nextBag,
          heroes: nextHeroes,
          events: {
            ...withHogPoints(prev, 1, spinCount * 120),
            heroRoulette: {
              ...rl,
              freeSpinUsed: mode === 'free' ? true : rl.freeSpinUsed,
              totalSpins: rl.totalSpins + spinCount,
            },
          },
        };
      });

      return rolled;
    },
    [state.events.heroRoulette, state.resources.eunbyeong, showToast]
  );

  const claimRouletteBonusChest = useCallback(
    (spins: number) => {
      const chest = HERO_ROULETTE_BONUS_CHESTS.find((c) => c.spins === spins);
      if (!chest) return;
      setState((prev) => {
        const rl = prev.events.heroRoulette || { freeSpinUsed: false, totalSpins: 0, claimedBonusChests: [] };
        if (rl.totalSpins < spins) {
          showToast(`누적 ${spins}회 회전 시 수령 가능합니다.`);
          return prev;
        }
        if (rl.claimedBonusChests.includes(spins)) {
          showToast('이미 수령한 누적 회전 보너스입니다.');
          return prev;
        }
        const nextHeroes = { ...prev.heroes };
        if (nextHeroes.wang_geon) {
          const wg = nextHeroes.wang_geon;
          const nextShards = wg.shards + chest.wangGeonShards;
          nextHeroes.wang_geon = { ...wg, shards: nextShards, unlocked: wg.unlocked || nextShards >= 10 };
        }
        sound.victory();
        showToast(`명장 룰렛 ${spins}회 누적 보너스 수령! ${chest.desc}`);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + (chest.eunbyeong || 0),
          },
          heroes: nextHeroes,
          bag: {
            ...prev.bag,
            forgehammer: (prev.bag.forgehammer || 0) + (chest.hammers || 0),
            recruit_token: (prev.bag.recruit_token || 0) + (chest.recruitTokens || 0),
            universal_shard: (prev.bag.universal_shard || 0) + (chest.universalShards || 0),
          },
          events: {
            ...prev.events,
            heroRoulette: {
              ...rl,
              claimedBonusChests: [...rl.claimedBonusChests, spins],
            },
          },
        };
      });
    },
    [showToast]
  );

  const attackTigerBoss = useCallback((damage: number) => {
    setState((prev) => {
      if (prev.events.tigerAttemptsLeft < 1) {
        showToast('오늘 호랑이 사냥 도전 횟수를 모두 소진했습니다.');
        return prev;
      }
      sound.cannon();
      showToast(`백두산 대호에 ${damage.toLocaleString()} 피해! 은병 +80, 미곡 +800`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice + 800,
          eunbyeong: prev.resources.eunbyeong + 80,
        },
        events: {
          ...prev.events,
          tigerBossDamage: prev.events.tigerBossDamage + damage,
          tigerAttemptsLeft: prev.events.tigerAttemptsLeft - 1,
          eventScores: {
            tiger: (prev.events.eventScores?.tiger ?? 340) + 220,
            waegu: prev.events.eventScores?.waegu ?? 220,
            growth: prev.events.eventScores?.growth ?? 380,
          },
        },
        mails: [
          {
            id: `mail_tiger_${Date.now()}`,
            category: 'battle' as const,
            title: '백두산 대호 집결 토벌 보고',
            sender: '사냥대장 양규',
            body: `백두산 대호에게 ${damage.toLocaleString()}의 강력한 피해를 입히고 이벤트 점수 +220점을 획득했습니다!`,
            createdAt: Date.now(),
            read: false,
            claimed: true,
            rewards: { rice: 800, eunbyeong: 80 },
            battle: {
              result: 'victory' as const,
              location: '백두산 대호 서식지',
              enemiesKilled: 1,
              heroes: prev.squad.slice(0, 4),
              waveOrStage: '대호 집결',
            },
          },
          ...(prev.mails || []),
        ].slice(0, 30),
      };
    });
  }, [showToast]);

  const recordWaeguVictory = useCallback((kills: number, bonusRice = 0, bonusEun = 0) => {
    setState((prev) => {
      const rice = 750 + bonusRice;
      const iron = 420;
      const eun = 110 + bonusEun;
      sound.victory();
      showToast(`왜구 약탈선 격퇴! 은병 +${eun}, 미곡 +${rice}, 철광 +${iron}`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice + rice,
          iron: prev.resources.iron + iron,
          eunbyeong: prev.resources.eunbyeong + eun,
        },
        events: {
          ...prev.events,
          waeguWaveCleared: prev.events.waeguWaveCleared + 1,
          eventScores: {
            tiger: prev.events.eventScores?.tiger ?? 340,
            waegu: (prev.events.eventScores?.waegu ?? 220) + 250,
            growth: prev.events.eventScores?.growth ?? 380,
          },
        },
        mails: [
          {
            id: `mail_waegu_${Date.now()}`,
            category: 'battle' as const,
            title: `왜구 토벌 ${prev.events.waeguWaveCleared + 1}웨이브 방어 성공`,
            sender: '수군 도통사',
            body: `왜구 약탈선 ${kills}명을 격퇴하여 해안을 수호하고 이벤트 점수 +250점을 얻었습니다.`,
            createdAt: Date.now(),
            read: false,
            claimed: true,
            rewards: { rice, iron, eunbyeong: eun },
            battle: {
              result: 'victory' as const,
              location: '예성강 연안 방어선',
              enemiesKilled: kills,
              heroes: prev.squad.slice(0, 4),
              waveOrStage: `왜구 ${prev.events.waeguWaveCleared + 1}파`,
            },
          },
          ...(prev.mails || []),
        ].slice(0, 30),
        stats: {
          ...prev.stats,
          enemiesDefeated: prev.stats.enemiesDefeated + kills,
        },
      };
    });
  }, [showToast]);

  const markMarchReportsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      marchReports: (prev.marchReports || []).map((r) => ({ ...r, read: true })),
    }));
  }, []);

  const attackCastleBattle = useCallback(
    (target: 'throne' | 'east' | 'west' | 'south' | 'north', mode: 'rally' | 'garrison' = 'rally') => {
      let outcome = {
        victory: false,
        targetName: '',
        myPower: 0,
        enemyPower: 0,
        kvkPoints: 0,
        progressGain: 0,
        eunReward: 0,
        troopsInjured: 0,
        enemiesKilled: 0,
        totalRounds: 1,
        hostileTurretPenalty: 0,
      };

      setState((prev) => {
        const cb = prev.castleBattle;
        const myPower = computeTotalPower(prev);
        const alTech = getAllianceTechBonuses(prev);
        const hostileTurrets = cb.turrets.filter((t) => !t.captured).length;
        const capturedTurrets = cb.turrets.length - hostileTurrets;

        const turret = target === 'throne' ? null : cb.turrets.find((t) => t.id === target) || null;
        const enemyPower = turret ? turret.garrisonPower : cb.garrisonPower;
        const targetName = turret ? turret.name : '개경 만월대 황성 옥좌';

        // Build real Kingshot Expedition battle using player's troops + alliance rally boost
        const rallyBonusTroops = mode === 'rally' ? 180 + Math.floor(alTech.rallyCapBonus / 10) : 90;
        const allyMix = {
          infantry: Math.max(40, prev.troops.infantry.count) + Math.round(rallyBonusTroops * 0.5),
          cavalry: Math.max(20, prev.troops.cavalry.count) + Math.round(rallyBonusTroops * 0.2),
          archer: Math.max(30, prev.troops.archer.count) + Math.round(rallyBonusTroops * 0.3),
        };
        const enemyTotal = Math.max(120, Math.round(enemyPower / 68));
        const enemyMix = {
          infantry: Math.round(enemyTotal * 0.48),
          cavalry: Math.round(enemyTotal * 0.22),
          archer: Math.max(20, enemyTotal - Math.round(enemyTotal * 0.7)),
        };

        const allyHeroes = prev.squad.slice(0, 3);
        const sim = simulateKingshotExpeditionBattle({
          state: prev,
          allyTroops: allyMix,
          enemyTroops: enemyMix,
          allyHeroes,
          isRally: mode === 'rally',
          enemyStatMult: target === 'throne' ? 1.05 + hostileTurrets * 0.04 : 0.92,
        });

        const hostileTurretPenalty = target === 'throne' && hostileTurrets > 0 ? hostileTurrets * 4 : 0;
        const victory = (sim.result === 'victory');
        const kvkPoints = victory ? (turret ? 420 : 680) : 180;
        const holdGain = victory ? (turret ? 18 : 32) : 8;
        const targetHold = cb.targetHoldMinutes || 150;
        const nextHold = Math.min(targetHold, (cb.holdMinutes ?? Math.round((cb.captureProgress / 100) * targetHold)) + holdGain);
        const nextProgress = Math.min(100, Math.round((nextHold / targetHold) * 100));
        const progressGain = Math.max(1, nextProgress - cb.captureProgress);
        const eunReward = victory ? (turret ? 140 : 240) : 55;

        const heavyInf = Math.min(Math.max(0, prev.troops.infantry.count - 5), Math.max(2, Math.round(sim.allyHeavyWounded * 0.55) + hostileTurretPenalty));
        const heavyCav = Math.min(Math.max(0, prev.troops.cavalry.count - 2), Math.round(sim.allyHeavyWounded * 0.2));
        const heavyArc = Math.min(Math.max(0, prev.troops.archer.count - 3), Math.round(sim.allyHeavyWounded * 0.25));
        const troopsInjured = heavyInf + heavyCav + heavyArc;

        const effectivePower = Math.round(myPower * (1 + capturedTurrets * 0.1));
        outcome = {
          victory,
          targetName,
          myPower: effectivePower,
          enemyPower,
          kvkPoints,
          progressGain,
          eunReward,
          troopsInjured,
          enemiesKilled: sim.enemyKilled,
          totalRounds: sim.totalRounds,
          hostileTurretPenalty,
        };

        const nextTurrets = cb.turrets.map((t) =>
          turret && t.id === turret.id && victory
            ? { ...t, captured: true, ownerAlliance: prev.alliance.name, garrisonPower: Math.max(8500, Math.round(effectivePower * 0.85)) }
            : t
        );
        const tookThrone = nextProgress >= 100;

        // Generate detailed v21 MailModal Battle Report with formulaAnalysis
        const battleMail: MailEntry = {
          id: `mail_castle_${Date.now()}`,
          category: 'battle',
          title: `[황성전] ${targetName} ${mode === 'rally' ? '집결 공격' : '주둔 지원'} ${victory ? '승전보' : '교전 보고'}`,
          sender: '개경 황성 전선 사령부',
          body: `${targetName}에서 ${sim.totalRounds}라운드 교전을 치렀습니다. 적 ${sim.enemyKilled}명 격파, 아군 중상자 ${troopsInjured}명은 혜민국으로 이송되었습니다.${hostileTurretPenalty > 0 ? ` (적 포탑 ${hostileTurrets}기 지원 포격 피해 반영)` : ''}`,
          createdAt: Date.now(),
          read: false,
          claimed: true,
          battle: {
            result: victory ? 'victory' : 'defeat',
            location: targetName,
            enemiesKilled: sim.enemyKilled,
            heroes: allyHeroes,
            waveOrStage: mode === 'rally' ? '황성 연맹 집결' : '황성 주둔 방어',
            allyTroops: allyMix.infantry + allyMix.cavalry + allyMix.archer,
            enemyTroops: enemyMix.infantry + enemyMix.cavalry + enemyMix.archer,
            allyLightWounded: sim.allyLightWounded,
            allyHeavyWounded: troopsInjured,
            enemyLightWounded: sim.enemyLightWounded,
            enemyHeavyWounded: sim.enemyHeavyWounded,
            heroDamages: sim.heroDamages,
            formulaAnalysis: {
              totalRounds: sim.totalRounds,
              skillMod: sim.skillMod,
              counterTriggers: sim.counterTriggers,
              cavalryFlanks: sim.cavalryFlanks,
              joinerSkillsApplied: sim.joinerSkillsApplied,
              roundLogs: sim.roundLogs.slice(0, 6),
              troopStatSummary: sim.troopStatSummary,
            },
          },
        };

        if (victory) {
          sound.victory();
          showToast(
            tookThrone
              ? '개경 만월대 황성 점령 완료! 국왕 관직 임명이 개방되었습니다!'
              : `${targetName} ${mode === 'rally' ? '집결' : '주둔'} 승전! 공헌 +${kvkPoints} · 연속 점령 +${holdGain}분`
          );
        } else {
          sound.sword();
          showToast(`${targetName} 교전 완료! 공헌 +${kvkPoints} · 중상자 ${troopsInjured}명 혜민국 이송`);
        }

        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + eunReward,
            rice: prev.resources.rice + (victory ? 450 : 140),
            iron: prev.resources.iron + (victory ? 250 : 90),
          },
          troops: {
            ...prev.troops,
            infantry: {
              ...prev.troops.infantry,
              count: Math.max(5, prev.troops.infantry.count - heavyInf),
              injured: prev.troops.infantry.injured + heavyInf,
            },
            cavalry: {
              ...prev.troops.cavalry,
              count: Math.max(2, prev.troops.cavalry.count - heavyCav),
              injured: prev.troops.cavalry.injured + heavyCav,
            },
            archer: {
              ...prev.troops.archer,
              count: Math.max(3, prev.troops.archer.count - heavyArc),
              injured: prev.troops.archer.injured + heavyArc,
            },
          },
          mails: [battleMail, ...(prev.mails || [])].slice(0, 35),
          castleBattle: {
            ...cb,
            throneHolder: tookThrone ? prev.lordName : cb.throneHolder,
            throneAlliance: tookThrone ? prev.alliance.name : cb.throneAlliance,
            garrisonPower: tookThrone
              ? Math.max(cb.garrisonPower, effectivePower)
              : Math.max(12000, cb.garrisonPower - (victory && !turret ? 2200 : 600)),
            holdMinutes: nextHold,
            targetHoldMinutes: targetHold,
            captureProgress: nextProgress,
            turrets: nextTurrets,
            kvkScoreMyServer: cb.kvkScoreMyServer + kvkPoints,
            myContribution: cb.myContribution + kvkPoints,
            battlesWon: cb.battlesWon + (victory ? 1 : 0),
          },
          stats: {
            ...prev.stats,
            enemiesDefeated: prev.stats.enemiesDefeated + sim.enemyKilled,
          },
        };
      });

      return outcome;
    },
    [showToast]
  );

  const attackSanctuary = useCallback(
    (sanctuaryId: string) => {
      setState((prev) => {
        const cb = prev.castleBattle;
        const list = cb.sanctuaries || createInitialSanctuaries();
        const sc = list.find((s) => s.id === sanctuaryId);
        if (!sc) return prev;

        const allyMix = {
          infantry: Math.max(40, prev.troops.infantry.count) + 120,
          cavalry: Math.max(20, prev.troops.cavalry.count) + 50,
          archer: Math.max(30, prev.troops.archer.count) + 70,
        };
        const enemyTotal = Math.max(100, Math.round(sc.garrisonPower / 72));
        const enemyMix = {
          infantry: Math.round(enemyTotal * 0.5),
          cavalry: Math.round(enemyTotal * 0.2),
          archer: Math.max(15, enemyTotal - Math.round(enemyTotal * 0.7)),
        };
        const allyHeroes = prev.squad.slice(0, 3);
        const sim = simulateKingshotExpeditionBattle({
          state: prev,
          allyTroops: allyMix,
          enemyTroops: enemyMix,
          allyHeroes,
          isRally: true,
          enemyStatMult: 0.9,
        });

        const holdGain = (sim.result === 'victory') ? 12 : 4;
        const nextHold = Math.min(sc.targetMinutes, sc.holdMinutes + holdGain);
        const nowCaptured = nextHold >= sc.targetMinutes;
        const heavyInf = Math.min(Math.max(0, prev.troops.infantry.count - 5), Math.max(2, Math.round(sim.allyHeavyWounded * 0.6)));
        const pts = (sim.result === 'victory') ? 360 : 120;

        const battleMail: MailEntry = {
          id: `mail_sanc_${Date.now()}`,
          category: 'battle',
          title: `[성역전] ${sc.name} 집결 ${(sim.result === 'victory') ? '승전보' : '교전 보고'}`,
          sender: '고려 성역 원정 사령부',
          body: `${sc.name}에서 ${sim.totalRounds}라운드 교전 끝에 적 ${sim.enemyKilled}명을 격파했습니다. 연속 점령 ${nextHold}/${sc.targetMinutes}분.`,
          createdAt: Date.now(),
          read: false,
          claimed: true,
          battle: {
            result: (sim.result === 'victory') ? 'victory' : 'defeat',
            location: sc.name,
            enemiesKilled: sim.enemyKilled,
            heroes: allyHeroes,
            waveOrStage: '성역 30분 쟁탈전',
            allyTroops: allyMix.infantry + allyMix.cavalry + allyMix.archer,
            enemyTroops: enemyMix.infantry + enemyMix.cavalry + enemyMix.archer,
            allyLightWounded: sim.allyLightWounded,
            allyHeavyWounded: heavyInf,
            enemyLightWounded: sim.enemyLightWounded,
            enemyHeavyWounded: sim.enemyHeavyWounded,
            heroDamages: sim.heroDamages,
            formulaAnalysis: {
              totalRounds: sim.totalRounds,
              skillMod: sim.skillMod,
              counterTriggers: sim.counterTriggers,
              cavalryFlanks: sim.cavalryFlanks,
              joinerSkillsApplied: sim.joinerSkillsApplied,
              roundLogs: sim.roundLogs.slice(0, 6),
              troopStatSummary: sim.troopStatSummary,
            },
          },
        };

        if (nowCaptured) {
          sound.victory();
          showToast(`${sc.name} 완전 점령! 연맹 버프(${sc.buffLabel}) 발동!`);
        } else {
          sound.drum();
          showToast(`${sc.name} 교전 완료! 연속 점령 ${nextHold}/${sc.targetMinutes}분 · 공헌 +${pts}`);
        }

        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + ((sim.result === 'victory') ? 120 : 40),
          },
          troops: {
            ...prev.troops,
            infantry: {
              ...prev.troops.infantry,
              count: Math.max(5, prev.troops.infantry.count - heavyInf),
              injured: prev.troops.infantry.injured + heavyInf,
            },
          },
          mails: [battleMail, ...(prev.mails || [])].slice(0, 35),
          castleBattle: {
            ...cb,
            sanctuaries: list.map((s) =>
              s.id === sanctuaryId
                ? {
                    ...s,
                    holdMinutes: nextHold,
                    captured: nowCaptured || s.captured,
                    occupier: nowCaptured ? prev.alliance.name : s.occupier,
                    allianceTag: nowCaptured ? prev.alliance.tag : s.allianceTag,
                  }
                : s
            ),
            myContribution: cb.myContribution + pts,
            kvkScoreMyServer: cb.kvkScoreMyServer + pts,
          },
        };
      });
    },
    [showToast]
  );

  const claimRoyalOffice = useCallback(
    (officeId: RoyalOfficeId) => {
      setState((prev) => {
        const def = ROYAL_OFFICE_DEFS.find((o) => o.id === officeId);
        if (!def) return prev;
        sound.victory();
        showToast(`고려 관직 '${def.name}(${def.hanja})' 임명 완료! ${def.buffLabel} (2시간 적용)`);
        return {
          ...prev,
          castleBattle: {
            ...prev.castleBattle,
            activeRoyalOffice: officeId,
            royalOfficeExpiresAt: Date.now() + 2 * 60 * 60 * 1000,
          },
        };
      });
    },
    [showToast]
  );

  const claimCastleChest = useCallback(
    (kind: 'participation' | 'ruler', threshold?: number) => {
      setState((prev) => {
        const cb = prev.castleBattle;
        if (kind === 'ruler') {
          if (cb.rulerChestClaimed) return prev;
          if (cb.captureProgress < 100 && cb.battlesWon < 2) {
            showToast('황성 점령 또는 황성전 2승 달성 시 국왕 통치 보물함을 수령할 수 있습니다.');
            return prev;
          }
          sound.victory();
          showToast('국왕 통치 보물함 수령! 은병 +400 · 만능 조각 ×5 · 가속령 ×3');
          return {
            ...prev,
            resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + 400 },
            bag: {
              ...prev.bag,
              universal_shard: (prev.bag.universal_shard || 0) + 5,
              speedup_15m: (prev.bag.speedup_15m || 0) + 3,
            },
            castleBattle: { ...cb, rulerChestClaimed: true },
          };
        }
        const req = threshold || 400;
        const claimed = cb.claimedParticipationChests || [];
        if (claimed.includes(req)) return prev;
        if (cb.myContribution < req) {
          showToast(`참여 보물함 수령에 공헌 점수 ${req}점이 필요합니다.`);
          return prev;
        }
        sound.victory();
        showToast(`황성전 참여 보물함(${req}점) 수령! 은병 +180 · 연맹 주화 +300`);
        return {
          ...prev,
          resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + 180 },
          alliance: { ...prev.alliance, points: prev.alliance.points + 300 },
          castleBattle: {
            ...cb,
            claimedParticipationChests: [...claimed, req],
          },
        };
      });
    },
    [showToast]
  );

  const claimKvkReward = useCallback(
    (scoreMilestone: number) => {
      setState((prev) => {
        const reward = KVK_REWARD_MILESTONES.find((m) => m.score === scoreMilestone);
        if (!reward) return prev;
        if (prev.castleBattle.myContribution < scoreMilestone) {
          showToast('KvK 기여도 점수가 부족합니다.');
          return prev;
        }
        if (prev.castleBattle.claimedRewards.includes(scoreMilestone)) return prev;
        sound.victory();
        showToast(`🏆 ${reward.label} 수령! 은병 +${reward.eunbyeong}, 태조 왕건 조각 +${reward.wangGeonShards}`);
        const wg = prev.heroes.wang_geon;
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + reward.eunbyeong,
          },
          bag: {
            ...prev.bag,
            recruit_token: (prev.bag.recruit_token || 0) + reward.tokens,
          },
          heroes: wg
            ? {
                ...prev.heroes,
                wang_geon: {
                  ...wg,
                  unlocked: true,
                  shards: wg.shards + reward.wangGeonShards,
                },
              }
            : prev.heroes,
          castleBattle: {
            ...prev.castleBattle,
            claimedRewards: [...prev.castleBattle.claimedRewards, scoreMilestone],
          },
        };
      });
    },
    [showToast]
  );

  const claimLoginDay = useCallback((day: number) => {
    setState((prev) => {
      if (day !== prev.events.loginDayClaimed + 1) return prev;
      sound.victory();
      showToast(`${day}일차 출석 보상 수령! 은병 +${day * 80}, 모집령 +1`);
      return {
        ...prev,
        resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + day * 80 },
        bag: { ...prev.bag, recruit_token: (prev.bag.recruit_token || 0) + 1 },
        events: { ...prev.events, loginDayClaimed: day },
      };
    });
  }, [showToast]);


  const expandWorldZone = useCallback(() => {
    setState((prev) => {
      const cur = prev.worldUnlockedZone || 1;
      if (cur >= 5) return prev;
      const nextZone = cur + 1;
      const costRice = nextZone * 300;
      const costWood = nextZone * 300;
      const freeUnlock =
        prev.buildings.gwana.level >= nextZone * 2 - 2 ||
        prev.defenseWave >= nextZone * 2 - 2;
      if (!freeUnlock && (prev.resources.rice < costRice || prev.resources.wood < costWood)) {
        showToast(`척후 개척 자원 부족! 미곡 ${costRice} · 목재 ${costWood} 필요`);
        return prev;
      }
      sound.victory();
      showToast(`제 ${nextZone}구역 안개 개척 완료! 새로운 영토와 자원이 드러났습니다!`);
      return {
        ...prev,
        worldUnlockedZone: nextZone,
        resources: freeUnlock
          ? prev.resources
          : {
              ...prev.resources,
              rice: prev.resources.rice - costRice,
              wood: prev.resources.wood - costWood,
            },
      };
    });
  }, [showToast]);


  const applyMailReward = (prev: GameState, rw: MailReward): GameState => {
    const nextHeroes = { ...prev.heroes };
    if (rw.heroShards && nextHeroes[rw.heroShards.heroId]) {
      const h = nextHeroes[rw.heroShards.heroId];
      nextHeroes[rw.heroShards.heroId] = { ...h, shards: h.shards + rw.heroShards.count };
    }
    const nextVipPts = (prev.vipPoints || 0) + (rw.vipPoints || 0);
    let nextVipLv = prev.vipLevel;
    for (const t of VIP_TIERS) {
      if (nextVipPts >= t.reqPoints && t.level > nextVipLv) nextVipLv = t.level;
    }
    return {
      ...prev,
      vipLevel: nextVipLv,
      vipPoints: nextVipPts,
      heroes: nextHeroes,
      resources: {
        rice: prev.resources.rice + (rw.rice || 0),
        wood: prev.resources.wood + (rw.wood || 0),
        stone: prev.resources.stone + (rw.stone || 0),
        iron: prev.resources.iron + (rw.iron || 0),
        eunbyeong: prev.resources.eunbyeong + (rw.eunbyeong || 0),
      },
      bag: {
        ...prev.bag,
        speedup_1m: (prev.bag.speedup_1m || 0) + (rw.speedups || 0),
        xp_book: (prev.bag.xp_book || 0) + (rw.xpBooks || 0),
        recruit_token: (prev.bag.recruit_token || 0) + (rw.recruitTokens || 0),
      },
      alliance: {
        ...prev.alliance,
        points: prev.alliance.points + (rw.alliancePoints || 0),
      },
    };
  };

  const claimEventMilestone = useCallback((eventId: EventCenterId, milestone: number) => {
    setState((prev) => {
      const scores = prev.events.eventScores || { tiger: 340, waegu: 220, growth: 380 };
      const claimedMap = prev.events.claimedMilestones || { tiger: [], waegu: [], growth: [] };
      const curScore = scores[eventId] || 0;
      const already = claimedMap[eventId] || [];
      if (curScore < milestone || already.includes(milestone)) return prev;

      const rewardTable: Record<number, MailReward> = {
        100: { rice: 1200, wood: 1000, eunbyeong: 80, speedups: 2 },
        300: { stone: 1000, iron: 900, eunbyeong: 140, speedups: 4, heroShards: { heroId: 'yang_gyu', count: 5 } },
        600: { rice: 2400, iron: 1400, eunbyeong: 220, speedups: 6, heroShards: { heroId: 'cheok_jungyeong', count: 8 } },
        1000: { rice: 4000, wood: 3500, eunbyeong: 400, recruitTokens: 3, heroShards: { heroId: 'gang_gamchan', count: 12 } },
      };
      const rw = rewardTable[milestone] || rewardTable[100];
      const next = applyMailReward(prev, rw);
      sound.victory();
      showToast(`${milestone}점 보물상자 수령! 은병 +${rw.eunbyeong || 0}${rw.heroShards ? ` · 영웅 조각 +${rw.heroShards.count}` : ''}`);
      return {
        ...next,
        events: {
          ...next.events,
          claimedMilestones: {
            ...claimedMap,
            [eventId]: [...already, milestone],
          },
        },
      };
    });
  }, [showToast]);

  const claimGrowthMission = useCallback((missionId: string, points: number, eun: number, rice: number) => {
    setState((prev) => {
      const done = prev.events.growthMissionsClaimed || [];
      if (done.includes(missionId)) return prev;
      const scores = prev.events.eventScores || { tiger: 340, waegu: 220, growth: 380 };
      sound.coin();
      showToast(`성장의 길 임무 수령! +${points}점 · 은병 +${eun} · 미곡 +${rice}`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice + rice,
          eunbyeong: prev.resources.eunbyeong + eun,
        },
        bag: {
          ...prev.bag,
          speedup_1m: (prev.bag.speedup_1m || 0) + 2,
        },
        events: {
          ...prev.events,
          eventScores: {
            ...scores,
            growth: (scores.growth || 0) + points,
          },
          growthMissionsClaimed: [...done, missionId],
        },
      };
    });
  }, [showToast]);

  const markMailRead = useCallback((mailId: string) => {
    setState((prev) => ({
      ...prev,
      mails: (prev.mails || []).map((m) => (m.id === mailId ? { ...m, read: true } : m)),
    }));
  }, []);

  const claimMail = useCallback((mailId: string) => {
    setState((prev) => {
      const mails = prev.mails || [];
      const target = mails.find((m) => m.id === mailId);
      if (!target || target.claimed || !target.rewards) return prev;
      const next = applyMailReward(prev, target.rewards);
      sound.coin();
      showToast(`서신 보상 수령 완료! (${target.title})`);
      return {
        ...next,
        mails: mails.map((m) => (m.id === mailId ? { ...m, read: true, claimed: true } : m)),
      };
    });
  }, [showToast]);

  const markAllMailsRead = useCallback(() => {
    setState((prev) => {
      const mails = prev.mails || [];
      const unreadCount = mails.filter((m) => !m.read).length;
      if (unreadCount === 0) {
        showToast('읽지 않은 서신이 없습니다.');
        return prev;
      }
      sound.tap();
      showToast(`서신 ${unreadCount}건을 모두 읽음 처리했습니다.`);
      return { ...prev, mails: mails.map((m) => ({ ...m, read: true })) };
    });
  }, [showToast]);

  const topUpResourcesFromBag = useCallback(
    (shortfalls: Partial<Record<'rice' | 'wood' | 'stone' | 'iron', number>>) => {
      setState((prev) => {
        const nextBag = { ...prev.bag };
        const nextRes = { ...prev.resources };
        const chestMeta: {
          res: 'rice' | 'wood' | 'stone' | 'iron';
          itemId: string;
          yieldPer: number;
          label: string;
        }[] = [
          { res: 'rice', itemId: 'chest_rice', yieldPer: 1000, label: '미곡' },
          { res: 'wood', itemId: 'chest_wood', yieldPer: 1000, label: '목재' },
          { res: 'stone', itemId: 'chest_stone', yieldPer: 800, label: '석재' },
          { res: 'iron', itemId: 'chest_iron', yieldPer: 800, label: '철광' },
        ];

        let chestsUsed = 0;
        const gains: string[] = [];
        const remaining: Record<'rice' | 'wood' | 'stone' | 'iron', number> = {
          rice: Math.max(0, Math.ceil(shortfalls.rice || 0)),
          wood: Math.max(0, Math.ceil(shortfalls.wood || 0)),
          stone: Math.max(0, Math.ceil(shortfalls.stone || 0)),
          iron: Math.max(0, Math.ceil(shortfalls.iron || 0)),
        };

        for (const cm of chestMeta) {
          const need = remaining[cm.res];
          if (need <= 0) continue;
          const owned = nextBag[cm.itemId] || 0;
          if (owned <= 0) continue;
          const useQty = Math.min(owned, Math.ceil(need / cm.yieldPer));
          if (useQty > 0) {
            nextBag[cm.itemId] = owned - useQty;
            const gained = useQty * cm.yieldPer;
            nextRes[cm.res] += gained;
            remaining[cm.res] = Math.max(0, need - gained);
            chestsUsed += useQty;
            gains.push(`${cm.label} +${gained.toLocaleString()}`);
          }
        }

        // Also check celadon_box if rice or iron still short
        if ((remaining.rice > 0 || remaining.iron > 0) && (nextBag.celadon_box || 0) > 0) {
          const owned = nextBag.celadon_box || 0;
          const needBoxes = Math.max(
            remaining.rice > 0 ? Math.ceil(remaining.rice / 800) : 0,
            remaining.iron > 0 ? Math.ceil(remaining.iron / 500) : 0
          );
          const useQty = Math.min(owned, Math.max(1, needBoxes));
          nextBag.celadon_box = owned - useQty;
          nextRes.rice += 800 * useQty;
          nextRes.iron += 500 * useQty;
          nextRes.eunbyeong += 150 * useQty;
          remaining.rice = Math.max(0, remaining.rice - 800 * useQty);
          remaining.iron = Math.max(0, remaining.iron - 500 * useQty);
          chestsUsed += useQty;
          gains.push(`청자함 ×${useQty}`);
        }

        // If any shortfall still remains after bag chests, provide royal emergency supply
        const stillMissing = (['rice', 'wood', 'stone', 'iron'] as const).filter((k) => remaining[k] > 0);
        if (stillMissing.length > 0) {
          const eunCost = nextRes.eunbyeong >= 10 ? 10 : 0;
          if (eunCost > 0) nextRes.eunbyeong -= eunCost;
          for (const k of stillMissing) {
            const addAmt = remaining[k];
            nextRes[k] += addAmt;
            const lbl = k === 'rice' ? '미곡' : k === 'wood' ? '목재' : k === 'stone' ? '석재' : '철광';
            gains.push(`${lbl} +${addAmt.toLocaleString()}`);
          }
          sound.coin();
          showToast(
            chestsUsed > 0
              ? `가방 상자 ${chestsUsed}개 + 관아 보급 완료! (${gains.slice(0, 3).join(' · ')})`
              : `관아 긴급 보급 완료!${eunCost > 0 ? ` (은병 -${eunCost})` : ''} ${gains.slice(0, 3).join(' · ')}`
          );
          return { ...prev, bag: nextBag, resources: nextRes };
        }

        if (chestsUsed > 0) {
          sound.coin();
          showToast(`가방 자원 상자 ${chestsUsed}개 즉시 보충! (${gains.join(' · ')})`);
          return { ...prev, bag: nextBag, resources: nextRes };
        }
        return prev;
      });
    },
    [showToast]
  );

  const claimAllMails = useCallback(() => {
    setState((prev) => {
      const mails = prev.mails || [];
      const claimables = mails.filter((m) => !m.claimed && m.rewards);
      if (claimables.length === 0) {
        const hasUnread = mails.some((m) => !m.read);
        if (hasUnread) {
          sound.tap();
          showToast('모든 서신을 읽음 처리했습니다.');
          return { ...prev, mails: mails.map((m) => ({ ...m, read: true })) };
        }
        showToast('수령할 서신 보상이 없습니다.');
        return prev;
      }
      let next = prev;
      let totalEun = 0;
      for (const m of claimables) {
        if (m.rewards) {
          next = applyMailReward(next, m.rewards);
          totalEun += m.rewards.eunbyeong || 0;
        }
      }
      sound.victory();
      showToast(`서신 ${claimables.length}건 일괄 수령 완료!${totalEun > 0 ? ` (은병 +${totalEun})` : ''}`);
      return {
        ...next,
        mails: mails.map((m) => ({ ...m, read: true, claimed: m.rewards ? true : m.claimed })),
      };
    });
  }, [showToast]);

  const sendChatMessage = useCallback((channel: ChatChannel, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      sound.tap();
      const myMsg = {
        id: `chat_me_${Date.now()}`,
        channel,
        sender: prev.lordName,
        allianceTag: prev.alliance.tag,
        avatarKey: 'hero_gang_gamchan',
        isSelf: true,
        text: clean,
        timestamp: Date.now(),
      };
      return {
        ...prev,
        chatUnread: 0,
        chatMessages: [...(prev.chatMessages || []), myMsg].slice(-40),
      };
    });
  }, []);

  const joinChatRally = useCallback((messageId: string) => {
    setState((prev) => {
      const msgs = prev.chatMessages || [];
      const target = msgs.find((m) => m.id === messageId && m.rally);
      if (!target || !target.rally) return prev;
      if (target.rally.joined) {
        showToast('이미 참여 중인 집결입니다.');
        return prev;
      }
      sound.victory();
      showToast(`${target.rally.target} 집결 합류 완료! 연맹 주화 +100 · 은병 +40`);
      return {
        ...prev,
        resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong + 40 },
        alliance: { ...prev.alliance, points: prev.alliance.points + 100 },
        chatMessages: msgs.map((m) =>
          m.id === messageId && m.rally
            ? {
                ...m,
                rally: {
                  ...m.rally,
                  joined: true,
                  currentMembers: Math.min(m.rally.maxMembers, m.rally.currentMembers + 1),
                },
              }
            : m
        ),
      };
    });
  }, [showToast]);

  const markChatRead = useCallback(() => {
    setState((prev) => (prev.chatUnread ? { ...prev, chatUnread: 0 } : prev));
  }, []);


  // ============================================================
  // v15 AUTHENTIC KINGSHOT SLG ACTIONS
  // ============================================================

  const upgradeHeroSkill = useCallback(
    (heroId: string, track: 'conquest' | 'expedition', skillIdx: 0 | 1 | 2) => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        const levels: [number, number, number] =
          track === 'conquest'
            ? [...(hs.conquestSkillLevels || [1, 1, 1])] as [number, number, number]
            : [...(hs.expeditionSkillLevels || [1, 1, 1])] as [number, number, number];
        const curLv = levels[skillIdx];
        if (curLv >= 5) {
          showToast('이미 최고 스킬 레벨(Lv.5)입니다.');
          return prev;
        }
        const manualKey = track === 'conquest' ? 'conquest_manual' : 'expedition_manual';
        const cost = curLv * 2;
        const owned = prev.bag[manualKey] || 0;
        if (owned < cost) {
          showToast(`${track === 'conquest' ? '정벌 교본' : '원정 교본'} ${cost}권이 필요합니다.`);
          return prev;
        }
        levels[skillIdx] = curLv + 1;
        sound.upgrade();
        showToast(`${HEROES[heroId]?.name || '영웅'} ${track === 'conquest' ? '정벌' : '원정'} 스킬 Lv.${curLv + 1} 강화!`);
        return {
          ...prev,
          bag: { ...prev.bag, [manualKey]: owned - cost },
          heroes: {
            ...prev.heroes,
            [heroId]: {
              ...hs,
              ...(track === 'conquest' ? { conquestSkillLevels: levels } : { expeditionSkillLevels: levels }),
            },
          },
        };
      });
    },
    [showToast]
  );

  const upgradeHeroGearSlot = useCallback(
    (heroId: string, slot: HeroGearSlot, mode: 'enhance' | 'mastery') => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        const slots = hs.gearSlots ? { ...hs.gearSlots } : createDefaultHeroGearSlots(hs.gearLevel || 1);
        const cur = { ...slots[slot] };
        if (mode === 'enhance') {
          if (cur.enhLevel >= 100) {
            showToast('일반 강화 최고 단계(+100)에 도달했습니다.');
            return prev;
          }
          const partCost = 2 + Math.floor(cur.enhLevel / 10);
          const owned = prev.bag.gear_parts || 0;
          if (owned < partCost) {
            showToast(`장비 강화 부품 ${partCost}개가 필요합니다.`);
            return prev;
          }
          cur.enhLevel += 1;
          slots[slot] = cur;
          sound.sword();
          showToast(`장비 일반 강화 +${cur.enhLevel} 달성!`);
          return {
            ...prev,
            bag: { ...prev.bag, gear_parts: owned - partCost },
            heroes: { ...prev.heroes, [heroId]: { ...hs, gearSlots: slots } },
          };
        } else {
          if (cur.masteryLevel >= 20) {
            showToast('망치 마스터리 최고 단계(Lv.20)에 도달했습니다.');
            return prev;
          }
          const hammerCost = (cur.masteryLevel + 1) * 10;
          const owned = prev.bag.forgehammer || 0;
          if (owned < hammerCost) {
            showToast(`단조 망치 ${hammerCost}개가 필요합니다.`);
            return prev;
          }
          cur.masteryLevel += 1;
          slots[slot] = cur;
          sound.victory();
          showToast(`망치 마스터리 Lv.${cur.masteryLevel} 달성! (+ ${cur.masteryLevel * 10}% 배율)`);
          return {
            ...prev,
            bag: { ...prev.bag, forgehammer: owned - hammerCost },
            heroes: { ...prev.heroes, [heroId]: { ...hs, gearSlots: slots } },
          };
        }
      });
    },
    [showToast]
  );

  const upgradeHeroExclusiveWeapon = useCallback(
    (heroId: string) => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked || HEROES[heroId]?.rarity !== 'SSR') return prev;
        const curLv = hs.exclusiveWeaponLevel || 0;
        if (curLv >= 10) {
          showToast('전용 무기 최고 단계(Lv.10)입니다.');
          return prev;
        }
        const stoneCost = curLv + 2;
        const owned = prev.bag.exclusive_stone || 0;
        if (owned < stoneCost) {
          showToast(`명장 전용 강화석 ${stoneCost}개가 필요합니다.`);
          return prev;
        }
        sound.victory();
        showToast(`${HEROES[heroId].name} 전용 무기 Lv.${curLv + 1} 강화!`);
        return {
          ...prev,
          bag: { ...prev.bag, exclusive_stone: owned - stoneCost },
          heroes: { ...prev.heroes, [heroId]: { ...hs, exclusiveWeaponLevel: curLv + 1 } },
        };
      });
    },
    [showToast]
  );

  const upgradeHeroStarSegment = useCallback(
    (heroId: string, useUniversal = false) => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        if (hs.stars >= 5) {
          showToast('이미 최고 성급(★★★★★)입니다.');
          return prev;
        }
        const seg = hs.starSegments || 0;
        const shardNeed = Math.max(2, hs.stars * 2);
        let heroShards = hs.shards;
        let uniShards = prev.bag.universal_shard || 0;
        if (heroShards >= shardNeed) {
          heroShards -= shardNeed;
        } else if (useUniversal && heroShards + uniShards >= shardNeed) {
          const deficit = shardNeed - heroShards;
          heroShards = 0;
          uniShards -= deficit;
        } else {
          showToast(`승급 칸 돌파에 조각 ${shardNeed}개가 필요합니다.`);
          return prev;
        }
        const nextSeg = seg + 1;
        const starUp = nextSeg >= 6;
        sound.victory();
        showToast(
          starUp
            ? `${HEROES[heroId]?.name || '영웅'} ★${hs.stars + 1} 성급 승급 완료!`
            : `${HEROES[heroId]?.name || '영웅'} 성급 조각 ${nextSeg}/6 완료!`
        );
        return {
          ...prev,
          bag: { ...prev.bag, universal_shard: uniShards },
          heroes: {
            ...prev.heroes,
            [heroId]: {
              ...hs,
              shards: heroShards,
              stars: starUp ? hs.stars + 1 : hs.stars,
              starSegments: starUp ? 0 : nextSeg,
            },
          },
        };
      });
    },
    [showToast]
  );

  const toggleDrillCampHero = useCallback(
    (heroId: string) => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        const info = getDrillCampInfo(prev);
        if (info.instructors.some((i) => i.id === heroId)) {
          showToast('상위 5인 훈련 교관은 자동으로 기준 레벨이 됩니다.');
          return prev;
        }
        const curSlots = [...info.slots];
        if (curSlots.includes(heroId)) {
          sound.tap();
          showToast(`${HEROES[heroId]?.name} 훈련소 배치 해제`);
          return { ...prev, drillCampSlots: curSlots.filter((id) => id !== heroId) };
        }
        if (curSlots.length >= info.maxSlots) {
          showToast(`훈련소 슬롯(최대 ${info.maxSlots}칸)이 가득 찼습니다.`);
          return prev;
        }
        sound.upgrade();
        showToast(`${HEROES[heroId]?.name} 훈련소 배치! 무료로 Lv.${info.syncLevel} 동기화!`);
        return { ...prev, drillCampSlots: [...curSlots, heroId] };
      });
    },
    [showToast]
  );

  const resetHeroLevel = useCallback(
    (heroId: string) => {
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked || hs.level <= 1) {
          showToast('이미 Lv.1 영웅입니다.');
          return prev;
        }
        const refundBooks = (hs.level - 1) * 2;
        sound.coin();
        showToast(`${HEROES[heroId]?.name} 레벨 초기화! 병법 서책 +${refundBooks}권 100% 반환!`);
        return {
          ...prev,
          bag: { ...prev.bag, xp_book: (prev.bag.xp_book || 0) + refundBooks },
          heroes: { ...prev.heroes, [heroId]: { ...hs, level: 1 } },
        };
      });
    },
    [showToast]
  );

  const refillStamina = useCallback(
    (mode: 'item' | 'eunbyeong') => {
      setState((prev) => {
        const cur = typeof prev.stamina === 'number' ? prev.stamina : 120;
        if (cur >= 120) {
          showToast('성주 체력이 이미 가득 찼습니다 (120/120).');
          return prev;
        }
        if (mode === 'item') {
          const tonics = prev.bag.stamina_tonic || 0;
          if (tonics < 1) {
            showToast('개경 인삼탕이 부족합니다.');
            return prev;
          }
          const next = Math.min(120, cur + 50);
          sound.coin();
          showToast(`개경 인삼탕 복용! 성주 체력 ${next}/120`);
          return {
            ...prev,
            stamina: next,
            staminaUpdatedAt: Date.now(),
            bag: { ...prev.bag, stamina_tonic: tonics - 1 },
          };
        } else {
          if (prev.resources.eunbyeong < 30) {
            showToast('은병 30이 필요합니다.');
            return prev;
          }
          const next = Math.min(120, cur + 50);
          sound.coin();
          showToast(`은병으로 체력 +50 보충! (${next}/120)`);
          return {
            ...prev,
            stamina: next,
            staminaUpdatedAt: Date.now(),
            resources: { ...prev.resources, eunbyeong: prev.resources.eunbyeong - 30 },
          };
        }
      });
    },
    [showToast]
  );

  const runIntelMission = useCallback(
    (missionId: string) => {
      setState((prev) => {
        const missions = prev.intelMissions || createInitialIntelMissions();
        const target = missions.find((m) => m.id === missionId);
        if (!target || target.status === 'claimed') return prev;
        if (target.status === 'available') {
          const curStam = typeof prev.stamina === 'number' ? prev.stamina : 120;
          if (curStam < target.staminaCost) {
            showToast(`성주 체력이 ${target.staminaCost} 필요합니다.`);
            return prev;
          }
          sound.drum();
          showToast(`정찰탑 첩보 [${target.title}] 토벌 완료! 보상을 수령하세요.`);
          return {
            ...prev,
            stamina: curStam - target.staminaCost,
            staminaUpdatedAt: Date.now(),
            dailyProgress: { ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }), intel: (prev.dailyProgress?.intel || 0) + 1 },
            events: withHogPoints(prev, 3, 160),
          intelMissions: missions.map((m) => (m.id === missionId ? { ...m, status: 'completed' as const } : m)),
          };
        }
        // Claim completed
        const nextBag = { ...prev.bag };
        const nextRes = { ...prev.resources };
        const nextHeroes = { ...prev.heroes };
        if (target.rewards.hammers) nextBag.forgehammer = (nextBag.forgehammer || 0) + target.rewards.hammers;
        if (target.rewards.speedups) nextBag.speedup_1m = (nextBag.speedup_1m || 0) + target.rewards.speedups;
        if (target.rewards.rice) nextRes.rice += target.rewards.rice;
        if (target.rewards.iron) nextRes.iron += target.rewards.iron;
        if (target.rewards.shards && target.rewards.heroId && nextHeroes[target.rewards.heroId]) {
          const h = nextHeroes[target.rewards.heroId];
          nextHeroes[target.rewards.heroId] = { ...h, shards: h.shards + target.rewards.shards };
        }
        sound.victory();
        showToast(`첩보 보상 수령 완료! [${target.title}]`);
        return {
          ...prev,
          bag: nextBag,
          resources: nextRes,
          heroes: nextHeroes,
          intelMissions: missions.map((m) => (m.id === missionId ? { ...m, status: 'claimed' as const } : m)),
        };
      });
    },
    [showToast]
  );

  const claimAllIntelMissions = useCallback(() => {
    setState((prev) => {
      const missions = prev.intelMissions || createInitialIntelMissions();
      const ready = missions.filter((m) => m.status === 'completed');
      if (ready.length === 0) {
        showToast('수령할 완료된 첩보 임무가 없습니다.');
        return prev;
      }
      const nextBag = { ...prev.bag };
      const nextRes = { ...prev.resources };
      const nextHeroes = { ...prev.heroes };
      for (const t of ready) {
        if (t.rewards.hammers) nextBag.forgehammer = (nextBag.forgehammer || 0) + t.rewards.hammers;
        if (t.rewards.speedups) nextBag.speedup_1m = (nextBag.speedup_1m || 0) + t.rewards.speedups;
        if (t.rewards.rice) nextRes.rice += t.rewards.rice;
        if (t.rewards.iron) nextRes.iron += t.rewards.iron;
        if (t.rewards.shards && t.rewards.heroId && nextHeroes[t.rewards.heroId]) {
          const h = nextHeroes[t.rewards.heroId];
          nextHeroes[t.rewards.heroId] = { ...h, shards: h.shards + t.rewards.shards };
        }
      }
      sound.victory();
      showToast(`완료된 첩보 ${ready.length}건 보상 일괄 수령!`);
      return {
        ...prev,
        bag: nextBag,
        resources: nextRes,
        heroes: nextHeroes,
        intelMissions: missions.map((m) => (m.status === 'completed' ? { ...m, status: 'claimed' as const } : m)),
      };
    });
  }, [showToast]);

  const refreshArenaOpponents = useCallback(() => {
    setState((prev) => {
      const squadPower = prev.squad.reduce((sum, id) => sum + getHeroStats(id, prev).power, 0);
      sound.tap();
      showToast('경기장 대결 상대를 무료 갱신했습니다!');
      return {
        ...prev,
        arenaOpponents: generateArenaOpponents(squadPower, prev.arenaRank),
      };
    });
  }, [showToast]);

  const challengeArenaOpponent = useCallback(
    (opponentId: string, forcedWon?: boolean): { won: boolean; opponentName: string; coins: number; points: number; newRank: number } | null => {
      let result: { won: boolean; opponentName: string; coins: number; points: number; newRank: number } | null = null;
      setState((prev) => {
        const attempts = typeof prev.arenaAttemptsLeft === 'number' ? prev.arenaAttemptsLeft : 5;
        if (attempts <= 0) {
          showToast('오늘의 무료 경기장 도전 횟수(5/5)를 모두 사용했습니다.');
          return prev;
        }
        const opps = prev.arenaOpponents || generateArenaOpponents(12000, prev.arenaRank);
        const opp = opps.find((o) => o.id === opponentId);
        if (!opp) return prev;
        const squadPower = prev.squad.reduce((sum, id) => sum + getHeroStats(id, prev).power, 0);
        const won = typeof forcedWon === 'boolean' ? forcedWon : squadPower * 1.08 >= opp.power;
        const newRank = won ? Math.min(prev.arenaRank, opp.rank) : prev.arenaRank;
        const coinsGain = won ? opp.rewardCoins : Math.round(opp.rewardCoins * 0.4);
        const ptsGain = won ? opp.rewardPoints : 5;
        result = { won, opponentName: opp.name, coins: coinsGain, points: ptsGain, newRank };
        if (won) sound.victory();
        else sound.drum();
        return {
          ...prev,
          dailyProgress: { ...(prev.dailyProgress || { collect: 0, recruit: 0, train: 0, research: 0, intel: 0, arena: 0, help: 0 }), arena: (prev.dailyProgress?.arena || 0) + 1 },
          arenaAttemptsLeft: attempts - 1,
          arenaRank: newRank,
          arenaPoints: prev.arenaPoints + ptsGain,
          arenaCoins: (prev.arenaCoins || 0) + coinsGain,
          arenaOpponents: generateArenaOpponents(squadPower, newRank),
        };
      });
      return result;
    },
    [showToast]
  );

  const buyArenaShopItem = useCallback(
    (itemId: string) => {
      setState((prev) => {
        const item = ARENA_SHOP_ITEMS.find((i) => i.id === itemId);
        if (!item) return prev;
        const coins = prev.arenaCoins || 0;
        if (coins < item.cost) {
          showToast(`경기장 주화가 ${item.cost}개 필요합니다.`);
          return prev;
        }
        const nextBag = { ...prev.bag };
        if (itemId === 'arena_mythic_gear') {
          nextBag.gear_parts = (nextBag.gear_parts || 0) + 10;
          nextBag.forgehammer = (nextBag.forgehammer || 0) + 10;
        } else if (itemId === 'arena_forgehammers') {
          nextBag.forgehammer = (nextBag.forgehammer || 0) + 15;
        } else if (itemId === 'arena_ssr_shards') {
          nextBag.universal_shard = (nextBag.universal_shard || 0) + 5;
        }
        sound.coin();
        showToast(`[${item.name}] 교환 완료!`);
        return {
          ...prev,
          arenaCoins: coins - item.cost,
          bag: nextBag,
        };
      });
    },
    [showToast]
  );

  const supportAllianceBanner = useCallback(() => {
    setState((prev) => {
      const built = prev.alliance.bannersBuilt ?? 14;
      const max = prev.alliance.bannersMax ?? 20;
      if (built >= max) {
        showToast('연맹 깃발이 이미 최대 확장에 도달했습니다!');
        return prev;
      }
      if (prev.resources.wood < 250 || prev.resources.stone < 150) {
        showToast('깃발 건설 지원에 목재 250 · 석재 150이 필요합니다.');
        return prev;
      }
      sound.upgrade();
      showToast(`연맹 깃발 건설 지원 완료! (${built + 1}/${max}) · 연맹 주화 +180`);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          wood: prev.resources.wood - 250,
          stone: prev.resources.stone - 150,
        },
        alliance: {
          ...prev.alliance,
          bannersBuilt: built + 1,
          points: prev.alliance.points + 180,
          power: (prev.alliance.power || 1284500) + 8500,
        },
      };
    });
  }, [showToast]);

  const setAllianceAutoJoin = useCallback(
    (enabled: boolean, heroId?: string) => {
      setState((prev) => {
        sound.tap();
        const nextHero = heroId || prev.alliance.autoJoinHeroId || 'gang_gamchan';
        showToast(
          enabled
            ? `자동 집결 참여 ON (합류 주장: ${HEROES[nextHero]?.name || '강감찬'})`
            : '자동 집결 참여 OFF'
        );
        return {
          ...prev,
          alliance: {
            ...prev.alliance,
            autoJoinEnabled: enabled,
            autoJoinHeroId: nextHero,
          },
        };
      });
    },
    [showToast]
  );

  const setMealTier = useCallback(
    (tier: MealTier) => {
      setState((prev) => {
        const prevTier = prev.mealTier || 'standard';
        if (prevTier === tier) return prev;
        const prevBonus = MEAL_TIERS[prevTier].moraleBonus;
        const nextBonus = MEAL_TIERS[tier].moraleBonus;
        const nextMorale = Math.max(25, Math.min(100, prev.morale - prevBonus + nextBonus));
        const nextHealth = Math.max(40, Math.min(100, prev.health - MEAL_TIERS[prevTier].healthBonus + MEAL_TIERS[tier].healthBonus));
        sound.upgrade();
        showToast(`취사장 식단 변경: [${MEAL_TIERS[tier].name}] · 민심 ${Math.round(nextMorale)}%`);
        return {
          ...prev,
          mealTier: tier,
          morale: nextMorale,
          health: nextHealth,
        };
      });
    },
    [showToast]
  );

  const autoAssignWorkers = useCallback(() => {
    setState((prev) => {
      const workIds: BuildingId[] = ['farm', 'sawmill', 'quarry', 'mine'];
      let remaining = prev.totalVillagers;
      const nextBuildings = { ...prev.buildings };
      // Reset first
      for (const id of workIds) {
        nextBuildings[id] = { ...nextBuildings[id], workers: 0 };
      }
      // Distribute evenly across built resource buildings (or up to 4 each)
      let assignedTotal = 0;
      for (let round = 0; round < 4 && remaining > 0; round++) {
        for (const id of workIds) {
          if (remaining <= 0) break;
          const b = nextBuildings[id];
          const maxW = BUILDINGS[id].maxWorkers || 4;
          if (b.workers < maxW) {
            nextBuildings[id] = { ...b, workers: b.workers + 1 };
            remaining--;
            assignedTotal++;
          }
        }
      }
      sound.upgrade();
      showToast(`백성 ${assignedTotal}명 작업장 자동 배치 완료!`);
      return { ...prev, buildings: nextBuildings };
    });
  }, [showToast]);

  const treatSickVillagers = useCallback(() => {
    setState((prev) => {
      const sick = prev.sickVillagers || 0;
      if (sick <= 0) {
        showToast('현재 치료가 필요한 병든 백성이 없습니다.');
        return prev;
      }
      const riceCost = sick * 60;
      if (prev.resources.rice < riceCost) {
        showToast(`혜민국 약재비(미곡 ${riceCost})가 부족합니다.`);
        return prev;
      }
      sound.victory();
      showToast(`혜민국에서 병든 백성 ${sick}명 완치! 건강도 +6% · 민심 +4%`);
      return {
        ...prev,
        sickVillagers: 0,
        resources: { ...prev.resources, rice: prev.resources.rice - riceCost },
        health: Math.min(100, prev.health + 6),
        morale: Math.min(100, prev.morale + 4),
      };
    });
  }, [showToast]);

  // ============================================================
  // v18 ACTIONS: BEAR HUNT RALLY, HALL OF GOVERNORS & WALL GARRISON
  // ============================================================

  const launchBearHuntRally = useCallback(
    (heroIds: string[]): { damage: number; crit: boolean; archerBonusPct: number } | null => {
      let result: { damage: number; crit: boolean; archerBonusPct: number } | null = null;
      setState((prev) => {
        if (prev.events.tigerAttemptsLeft < 1) {
          showToast('오늘의 무료 대호 집결 횟수(5/5)를 모두 사용했습니다.');
          return prev;
        }
        const validHeroes = heroIds.filter((id) => prev.heroes[id]?.unlocked).slice(0, 3);
        const usedHeroes = validHeroes.length > 0 ? validHeroes : ['yang_gyu', 'gang_gamchan', 'cheok_jungyeong'];
        const archerHeroCount = usedHeroes.filter((id) => HEROES[id]?.troopClass === 'archer').length;
        const archerCount = prev.troops.archer?.count || 0;
        const totalTroops = Math.max(120, Object.values(prev.troops).reduce((sum, t) => sum + t.count, 0));
        const bearJoiners: RallyJoiner[] = [
          { name: '서경 별장', allianceTag: prev.alliance.tag, troops: 45, heroId: 'yang_gyu', joinedAt: Date.now() - 1000 },
          { name: '개경 도령', allianceTag: prev.alliance.tag, troops: 40, heroId: 'choe_museon', joinedAt: Date.now() - 1000 },
          { name: '청주 지휘', allianceTag: prev.alliance.tag, troops: 35, heroId: 'gang_gamchan', joinedAt: Date.now() - 1000 },
          { name: '해주 낭장', allianceTag: prev.alliance.tag, troops: 30, heroId: 'cheok_jungyeong', joinedAt: Date.now() - 1000 },
        ];
        const sim = simulateKingshotExpeditionBattle({
          state: prev,
          allyHeroes: usedHeroes,
          allyTroops: {
            infantry: Math.max(12, Math.round(totalTroops * 0.1)),
            cavalry: Math.max(12, Math.round(totalTroops * 0.1)),
            archer: Math.max(96, Math.round(totalTroops * 0.8) + archerCount),
          },
          enemyTroops: { infantry: 400, cavalry: 120, archer: 80 },
          enemyTier: 2,
          enemyStatMult: 0.78,
          isRally: true,
          rallyJoiners: bearJoiners,
          isBearHunt: true,
        });
        const archerBonusPct = 28 + archerHeroCount * 14 + Math.min(24, Math.floor(archerCount / 10));
        const crit = archerHeroCount >= 1 || sim.cavalryFlanks > 0;
        const damage = Math.round(sim.totalDamageDealt * (1 + archerBonusPct / 180));
        result = { damage, crit, archerBonusPct };
        sound.cannon();
        showToast('산군 대호 집결 명중! 피해 ' + damage.toLocaleString() + ' (스킬 계수 ×' + sim.skillMod + ') · 은병 +90');
        const nextEvents = withHogPoints(prev, 3, 180);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            rice: prev.resources.rice + 900,
            eunbyeong: prev.resources.eunbyeong + 90,
          },
          events: {
            ...nextEvents,
            tigerBossDamage: prev.events.tigerBossDamage + damage,
            tigerAttemptsLeft: prev.events.tigerAttemptsLeft - 1,
            bearRallyHeroes: usedHeroes,
            eventScores: {
              tiger: (prev.events.eventScores?.tiger ?? 340) + 220,
              waegu: prev.events.eventScores?.waegu ?? 220,
              growth: (prev.events.eventScores?.growth ?? 380) + 80,
            },
          },
          mails: [
            {
              id: 'mail_bear_' + Date.now(),
              category: 'battle' as const,
              title: '[대호 집결] 산군 대호 협동 집결 피해 보고',
              sender: '사냥대장 양규',
              body: '궁병 80% 집중 진형과 상위 4합류자 1스킬(계수 ×' + sim.skillMod + ')로 산군 대호에게 ' + damage.toLocaleString() + '의 무손실 피해를 가했습니다!',
              createdAt: Date.now(),
              read: false,
              claimed: true,
              rewards: { rice: 900, eunbyeong: 90 },
              battle: {
                result: 'victory' as const,
                location: '송악산 산군 대호 서식지',
                enemiesKilled: 1,
                heroes: usedHeroes,
                waveOrStage: '대호 집결 · ' + sim.totalRounds + 'R 무손실',
                allyTroops: sim.allyStartTroops,
                enemyTroops: 1,
                allyLightWounded: 0,
                allyHeavyWounded: 0,
                heroDamages: sim.heroDamages,
                formulaAnalysis: {
                  totalRounds: sim.totalRounds,
                  skillMod: sim.skillMod,
                  counterTriggers: sim.counterTriggers,
                  cavalryFlanks: sim.cavalryFlanks,
                  joinerSkillsApplied: sim.joinerSkillsApplied,
                  roundLogs: sim.roundLogs,
                  troopStatSummary: sim.troopStatSummary,
                },
              },
            },
            ...(prev.mails || []),
          ].slice(0, 30),
        };
      });
      return result;
    },
    [showToast]
  );
  const claimBearDamageChest = useCallback(
    (threshold: number) => {
      setState((prev) => {
        const chest = BEAR_DAMAGE_CHESTS.find((c) => c.threshold === threshold);
        if (!chest) return prev;
        const claimed = prev.events.bearDamageChestsClaimed || [];
        if (claimed.includes(threshold)) return prev;
        if (prev.events.tigerBossDamage < threshold) {
          showToast('누적 피해량 ' + chest.label + ' 달성 후 수령할 수 있습니다.');
          return prev;
        }
        sound.victory();
        showToast('대호 ' + chest.label + ' 피해 상자 수령! 단조 망치 +' + chest.hammers + ' · 황금 모집령 +' + chest.recruitTokens + ' · 은병 +' + chest.eunbyeong);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + chest.eunbyeong,
          },
          bag: {
            ...prev.bag,
            forgehammer: (prev.bag.forgehammer || 0) + chest.hammers,
            recruit_token: (prev.bag.recruit_token || 0) + chest.recruitTokens,
          },
          events: {
            ...prev.events,
            bearDamageChestsClaimed: [...claimed, threshold],
          },
        };
      });
    },
    [showToast]
  );

  const setHallOfGovernorsStage = useCallback((stage: number) => {
    setState((prev) => {
      const hog = prev.events.hallOfGovernors || createInitialHallOfGovernors();
      return {
        ...prev,
        events: {
          ...prev.events,
          hallOfGovernors: { ...hog, activeStage: Math.max(1, Math.min(5, stage)) },
        },
      };
    });
  }, []);

  const claimHogChest = useCallback(
    (stage: number, threshold: number) => {
      setState((prev) => {
        const stageDef = HOG_STAGES.find((s) => s.stage === stage);
        const chest = stageDef?.chests.find((c) => c.threshold === threshold);
        if (!stageDef || !chest) return prev;
        const hog = prev.events.hallOfGovernors || createInitialHallOfGovernors();
        const pts = hog.stagePoints[stage - 1] || 0;
        const claimedForStage = hog.claimedChests[stage] || [];
        if (claimedForStage.includes(threshold)) return prev;
        if (pts < threshold) {
          showToast(stageDef.dayLabel + ' 점수 ' + chest.label + '점 달성 후 수령 가능합니다.');
          return prev;
        }
        sound.victory();
        showToast('최강 성주 ' + stageDef.dayLabel + ' 상자 수령! 명장 조각 +' + chest.shards + ' · 가속령 +' + chest.speedups5m + ' · 비단 +' + chest.silk);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + chest.eunbyeong,
          },
          bag: {
            ...prev.bag,
            universal_shard: (prev.bag.universal_shard || 0) + chest.shards,
            speedup_5m: (prev.bag.speedup_5m || 0) + chest.speedups5m,
            silk: (prev.bag.silk || 0) + chest.silk,
          },
          events: {
            ...prev.events,
            hallOfGovernors: {
              ...hog,
              claimedChests: {
                ...hog.claimedChests,
                [stage]: [...claimedForStage, threshold],
              },
            },
          },
        };
      });
    },
    [showToast]
  );

  const repairWall = useCallback(() => {
    setState((prev) => {
      const wallLv = prev.buildings.wall?.level || 0;
      const maxDur = 1200 + wallLv * 250;
      const wg = prev.wallGarrison || createInitialWallGarrison();
      if (wg.durability >= maxDur) {
        showToast('성벽 내구도가 이미 100% 완충 상태입니다.');
        return prev;
      }
      const stoneCost = 80;
      if (prev.resources.stone < stoneCost) {
        showToast('성벽 보수에 석재 80이 필요합니다.');
        return prev;
      }
      sound.upgrade();
      showToast('계곡 방벽 긴급 수리 완료! 내구도 100% (' + maxDur.toLocaleString() + ')');
      return {
        ...prev,
        resources: { ...prev.resources, stone: prev.resources.stone - stoneCost },
        wallGarrison: {
          ...wg,
          durability: maxDur,
          maxDurability: maxDur,
        },
      };
    });
  }, [showToast]);

  const setWallGarrisonHeroes = useCallback(
    (heroIds: string[], customToast?: string) => {
      setState((prev) => {
        const valid = heroIds.filter((id) => prev.heroes[id]?.unlocked).slice(0, 3);
        if (valid.length === 0) return prev;
        const wg = prev.wallGarrison || createInitialWallGarrison();
        if (customToast) {
          sound.victory();
          showToast(customToast);
        } else {
          sound.tap();
          showToast('방벽 수성 영웅 편성이 저장되었습니다.');
        }
        return {
          ...prev,
          wallGarrison: { ...wg, heroes: valid },
        };
      });
    },
    [showToast]
  );

  const setWallGarrisonFormation = useCallback(
    (formation: GarrisonFormation) => {
      setState((prev) => {
        const wg = prev.wallGarrison || createInitialWallGarrison();
        sound.tap();
        showToast('수성 진형 변경: ' + GARRISON_FORMATIONS[formation].name);
        return {
          ...prev,
          wallGarrison: { ...wg, formation },
        };
      });
    },
    [showToast]
  );

  const speedupMarch = useCallback(
    (marchId: string) => {
      setState((prev) => {
        const m = prev.marches.find((x) => x.id === marchId);
        if (!m) return prev;
        const now = Date.now();
        const nextResources = { ...prev.resources };
        const nextStats = { ...prev.stats };
        let nextReports = prev.marchReports;
        let nextMails = prev.mails || [];

        let nextTroops = { ...prev.troops };
        // Ensure all rally joiners count as joined when sped up!
        const resolvedMarch: ActiveMarch = m.rallyJoiners
          ? {
              ...m,
              rallyJoiners: m.rallyJoiners.map((j) => ({ ...j, joinedAt: Math.min(j.joinedAt, now) })),
            }
          : m;

        if (!m.rewardClaimed) {
          const rewards: Partial<Resources> = {};
          let kind: MarchReport['kind'] = 'gather';
          let defeated: number | undefined;
          if (m.tileType === 'rice') {
            nextResources.rice += 1200;
            rewards.rice = 1200;
          } else if (m.tileType === 'wood') {
            nextResources.wood += 1200;
            rewards.wood = 1200;
          } else if (m.tileType === 'stone') {
            nextResources.stone += 900;
            rewards.stone = 900;
          } else if (m.tileType === 'iron') {
            nextResources.iron += 850;
            rewards.iron = 850;
          } else {
            kind = m.tileType === 'boss' ? 'boss' : 'battle';
            const eun = m.tileType === 'boss' ? 180 : 65;
            nextResources.rice += 900;
            nextResources.iron += 500;
            nextResources.eunbyeong += eun;
            rewards.rice = 900;
            rewards.iron = 500;
            rewards.eunbyeong = eun;
            defeated = m.tileType === 'boss' ? 25 : 10;
            nextStats.enemiesDefeated += defeated;
          }
          const report: MarchReport = {
            id: 'rep_' + m.id,
            tileName: m.tileName,
            tileType: m.tileType,
            kind,
            troopsSent: m.troopsSent,
            heroes: m.heroes,
            rewards,
            enemiesDefeated: defeated,
            completedAt: now,
            read: false,
          };
          const { mail: battleMail, sim: bSim } = buildWorldBattleReportMail(prev, resolvedMarch, rewards, defeated, now);
          if (bSim && bSim.allyHeavyWounded > 0) {
            nextTroops = {
              ...nextTroops,
              infantry: { ...nextTroops.infantry, injured: nextTroops.infantry.injured + bSim.allyWoundedByType.infantry },
              cavalry: { ...nextTroops.cavalry, injured: nextTroops.cavalry.injured + bSim.allyWoundedByType.cavalry },
              archer: { ...nextTroops.archer, injured: nextTroops.archer.injured + bSim.allyWoundedByType.archer },
            };
          }
          nextReports = [report, ...nextReports].slice(0, 12);
          nextMails = [battleMail, ...nextMails].slice(0, 40);
        }

        playFanfare();
        showToast(
          (m.isRally ? '[집결 대승] ' : '[행군 완료] ') +
            m.tileName +
            ' 즉시 도착! 상세 전투 보고서가 서신함에 도착했습니다.'
        );

        return {
          ...prev,
          resources: nextResources,
          troops: nextTroops,
          stats: nextStats,
          marches: prev.marches.filter((x) => x.id !== marchId),
          marchReports: nextReports,
          mails: nextMails,
          raidedTiles:
            m.tileType === 'khitan' || m.tileType === 'bandit' || m.tileType === 'mongol' || m.tileType === 'boss'
              ? { ...(prev.raidedTiles || {}), [m.tileId]: Date.now() }
              : prev.raidedTiles,
        };
      });
    },
    [showToast]
  );

  const halveMarchTime = useCallback(
    (marchId: string) => {
      setState((prev) => {
        const idx = prev.marches.findIndex((x) => x.id === marchId);
        if (idx === -1) return prev;
        const m = prev.marches[idx];
        const now = Date.now();
        let updated: ActiveMarch;
        if (m.status === 'marching') {
          const rem = Math.max(0, m.arriveAt - now);
          if (rem <= 1500) {
            showToast('이미 목표 지점에 거의 도착했습니다.');
            return prev;
          }
          const saved = Math.floor(rem / 2);
          updated = {
            ...m,
            arriveAt: Math.max(now + 1200, m.arriveAt - saved),
            returnAt: Math.max(now + 5200, m.returnAt - saved),
          };
        } else {
          const rem = Math.max(0, m.returnAt - now);
          if (rem <= 1500) {
            showToast('곧 개경 성채에 귀환합니다.');
            return prev;
          }
          const saved = Math.floor(rem / 2);
          updated = {
            ...m,
            returnAt: Math.max(now + 1200, m.returnAt - saved),
          };
        }
        sound.upgrade();
        showToast(m.tileName + ' 행군 가속 발동! 남은 시간 50% 단축');
        const nextMarches = [...prev.marches];
        nextMarches[idx] = updated;
        return { ...prev, marches: nextMarches };
      });
    },
    [showToast]
  );

  const recallMarch = useCallback(
    (marchId: string) => {
      setState((prev) => {
        const idx = prev.marches.findIndex((x) => x.id === marchId);
        if (idx === -1) return prev;
        const m = prev.marches[idx];
        if (m.status === 'returning') {
          showToast('이미 개경 성채로 귀환 중인 부대입니다.');
          return prev;
        }
        const now = Date.now();
        const totalOut = Math.max(1000, m.arriveAt - m.startAt);
        const elapsed = Math.max(1500, Math.min(totalOut, now - m.startAt));
        const returnDur = Math.max(6000, elapsed);
        const updated: ActiveMarch = {
          ...m,
          status: 'returning',
          rewardClaimed: true,
          arriveAt: now,
          returnAt: now + returnDur,
        };
        sound.tap();
        const nextStamina = Math.min(120, (prev.stamina ?? 100) + 10);
        showToast(m.tileName + ' 부대 회군! 행동력 10 반환 · 개경 성채로 귀환 중');
        const nextMarches = [...prev.marches];
        nextMarches[idx] = updated;
        return { ...prev, stamina: nextStamina, marches: nextMarches };
      });
    },
    [showToast]
  );

  const setTownAtmosphere = useCallback((mode: TownAtmosphere) => {
    playWoodClick();
    setState((prev) => ({ ...prev, townAtmosphere: mode }));
  }, []);

  const unlockOrEquipCastleSkin = useCallback(
    (skinId: CastleSkinId) => {
      setState((prev) => {
        const skin = CASTLE_SKINS.find((s) => s.id === skinId);
        if (!skin) return prev;
        const unlocked = prev.unlockedCastleSkins || ['manwoldae'];
        const alreadyUnlocked = unlocked.includes(skinId);
        if (alreadyUnlocked) {
          if ((prev.activeCastleSkin || 'manwoldae') === skinId) {
            showToast(skin.name + ' 외형을 이미 장착 중입니다.');
            return prev;
          }
          playFanfare();
          showToast(skin.name + ' 성채 외형 장착 완료! (' + skin.buffLabel + ')');
          return {
            ...prev,
            activeCastleSkin: skinId,
          };
        }
        if (prev.resources.eunbyeong < skin.costEunbyeong) {
          showToast('은병이 부족합니다 (필요: ' + skin.costEunbyeong + ' 은병).');
          return prev;
        }
        playFanfare();
        showToast(skin.name + ' 해금 및 즉시 장착! (' + skin.buffLabel + ')');
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong - skin.costEunbyeong,
          },
          unlockedCastleSkins: [...unlocked, skinId],
          activeCastleSkin: skinId,
        };
      });
    },
    [showToast]
  );


  // v23: Helper to advance an accepted Alliance Mobilization task when matching gameplay action occurs
  const applyMobilizationProgress = (
    prev: GameState,
    kind: MobilizationTaskKind,
    amount: number
  ): GameState['events']['allianceMobilization'] => {
    const mob = prev.events.allianceMobilization || createInitialAllianceMobilization();
    if (!mob.activeTaskId) return mob;
    const tasks = mob.tasks.map((t) => {
      if (t.id !== mob.activeTaskId || t.kind !== kind || t.status !== 'accepted') return t;
      const nextProg = Math.min(t.target, t.progress + amount);
      return { ...t, progress: nextProg };
    });
    return { ...mob, tasks };
  };

  // v23: Royal Hunting Grounds & Spirit Beasts (왕실 수렵장 · 영수)
  const feedPet = useCallback(
    (petId: PetId, times: 1 | 5) => {
      setState((prev) => {
        const petsState = prev.pets || createInitialPetsState();
        const pet = petsState.pets[petId];
        if (!pet) return prev;
        if (pet.level >= 50) {
          showToast(PET_DEFS[petId].name + '은(는) 이미 최고 레벨(Lv.50)입니다.');
          return prev;
        }
        let food = prev.bag.pet_food || 0;
        let curLv = pet.level;
        let gained = 0;
        let spent = 0;
        for (let i = 0; i < times && curLv < 50; i++) {
          const cost = getPetFeedCost(curLv);
          if (food < cost) break;
          food -= cost;
          spent += cost;
          curLv += 1;
          gained += 1;
        }
        if (gained === 0) {
          showToast('영수 사료가 부족합니다! (필요: ' + getPetFeedCost(pet.level) + '개)');
          return prev;
        }
        playCoinChime();
        showToast(
          PET_DEFS[petId].name +
            ' 사료 급여 완료! Lv.' +
            curLv +
            ' (+' +
            gained +
            '레벨 · 사료 -' +
            spent +
            ')'
        );
        const nextMob = applyMobilizationProgress(prev, 'pet_feed', gained);
        return {
          ...prev,
          bag: { ...prev.bag, pet_food: food },
          pets: {
            ...petsState,
            totalFeeds: (petsState.totalFeeds || 0) + gained,
            pets: {
              ...petsState.pets,
              [petId]: { ...pet, level: curLv },
            },
          },
          events: {
            ...prev.events,
            allianceMobilization: nextMob,
          },
        };
      });
    },
    [showToast]
  );

  const breakthroughPet = useCallback(
    (petId: PetId) => {
      setState((prev) => {
        const petsState = prev.pets || createInitialPetsState();
        const pet = petsState.pets[petId];
        if (!pet) return prev;
        if (pet.stars >= 5) {
          showToast(PET_DEFS[petId].name + '은(는) 이미 5성 최고 돌파 상태입니다.');
          return prev;
        }
        const cost = getPetStarCost(pet.stars);
        const seals = prev.bag.pet_seal || 0;
        if (seals < cost) {
          showToast('영수 인장이 부족합니다! (필요: ' + cost + '개)');
          return prev;
        }
        playFanfare();
        const nextStars = pet.stars + 1;
        showToast(PET_DEFS[petId].name + ' ' + nextStars + '성 돌파 성공! 패시브·세련 상한 대폭 상승!');
        return {
          ...prev,
          bag: { ...prev.bag, pet_seal: seals - cost },
          pets: {
            ...petsState,
            pets: {
              ...petsState.pets,
              [petId]: { ...pet, stars: nextStars },
            },
          },
        };
      });
    },
    [showToast]
  );

  const rollPetRefine = useCallback(
    (petId: PetId) => {
      setState((prev) => {
        const petsState = prev.pets || createInitialPetsState();
        const pet = petsState.pets[petId];
        if (!pet) return prev;
        const stones = prev.bag.pet_refine_stone || 0;
        if (stones < 1) {
          showToast('영수 세련석이 부족합니다! (거란의 복수·연맹 총동원 보상으로 획득)');
          return prev;
        }
        playAnvilClang();
        const rolled = rollPetRefinement(pet.stars, pet.level);
        showToast(PET_DEFS[petId].name + ' 세련 완료! 아래에서 유지 또는 적용을 선택하세요.');
        return {
          ...prev,
          bag: { ...prev.bag, pet_refine_stone: stones - 1 },
          pets: {
            ...petsState,
            pets: {
              ...petsState.pets,
              [petId]: { ...pet, pendingRefinement: rolled },
            },
          },
        };
      });
    },
    [showToast]
  );

  const resolvePetRefine = useCallback(
    (petId: PetId, action: 'keep' | 'apply') => {
      setState((prev) => {
        const petsState = prev.pets || createInitialPetsState();
        const pet = petsState.pets[petId];
        if (!pet || !pet.pendingRefinement) return prev;
        if (action === 'apply') {
          sound.upgrade();
          showToast(PET_DEFS[petId].name + ' 신규 세련 능력치를 영구 적용했습니다!');
          return {
            ...prev,
            pets: {
              ...petsState,
              pets: {
                ...petsState.pets,
                [petId]: {
                  ...pet,
                  refinement: pet.pendingRefinement,
                  pendingRefinement: null,
                },
              },
            },
          };
        }
        playWoodClick();
        showToast('기존 세련 능력치를 유지했습니다.');
        return {
          ...prev,
          pets: {
            ...petsState,
            pets: {
              ...petsState.pets,
              [petId]: {
                ...pet,
                pendingRefinement: null,
              },
            },
          },
        };
      });
    },
    [showToast]
  );

  const activatePetSkill = useCallback(
    (petId: PetId) => {
      setState((prev) => {
        const petsState = prev.pets || createInitialPetsState();
        const def = PET_DEFS[petId];
        if (!def) return prev;
        const now = Date.now();
        playFanfare();
        showToast(def.name + ' 액티브 스킬 [' + def.skillName + '] 발동! (' + def.skillDesc + ')');
        return {
          ...prev,
          pets: {
            ...petsState,
            activeSkill: {
              petId,
              activatedAt: now,
              expiresAt: now + def.skillDurationSec * 1000,
            },
          },
        };
      });
    },
    [showToast]
  );

  // v23: Khitan Vengeance (거란의 복수 — 20웨이브 연맹 방어전)
  const setKhitanDifficulty = useCallback(
    (level: number) => {
      setState((prev) => {
        const kv = prev.events.khitanVengeance || createInitialKhitanVengeance();
        const clamped = Math.max(1, Math.min(5, level));
        playWoodClick();
        return {
          ...prev,
          events: {
            ...prev.events,
            khitanVengeance: {
              ...kv,
              difficulty: clamped,
            },
          },
        };
      });
    },
    []
  );

  const setKhitanStrategy = useCallback(
    (strategy: KhitanDefenseStrategy) => {
      setState((prev) => {
        const kv = prev.events.khitanVengeance || createInitialKhitanVengeance();
        playWoodClick();
        showToast(
          strategy === 'reinforce'
            ? '연맹원 주둔 지원 파견 전환! 격파 점수 +35% 보너스 적용'
            : '본성 수성 진형 전환! 방벽 수비 집중'
        );
        return {
          ...prev,
          events: {
            ...prev.events,
            khitanVengeance: {
              ...kv,
              strategy,
            },
          },
        };
      });
    },
    [showToast]
  );

  const resetKhitanRun = useCallback(() => {
    setState((prev) => {
      const kv = prev.events.khitanVengeance || createInitialKhitanVengeance();
      sound.tap();
      showToast('거란의 복수 20웨이브 방어전을 1웨이브부터 새로 시작합니다!');
      return {
        ...prev,
        events: {
          ...prev.events,
          khitanVengeance: {
            ...kv,
            currentWave: 0,
            failures: 0,
            eliminated: false,
            waveResults: {},
            lastLog: null,
          },
        },
      };
    });
  }, [showToast]);

  const defendKhitanWaves = useCallback(
    (wavesToRun: 1 | 5) => {
      setState((prev) => {
        const kv = prev.events.khitanVengeance || createInitialKhitanVengeance();
        if (kv.eliminated) {
          showToast('성채 방어 2회 실패로 탈락했습니다. 재도전을 눌러 새로 시작하세요.');
          return prev;
        }
        if (kv.currentWave >= 20) {
          showToast('이미 20웨이브 거란의 복수를 모두 완수했습니다! 재도전으로 추가 점수를 얻을 수 있습니다.');
          return prev;
        }

        const diffDef =
          KHITAN_DIFFICULTIES.find((d) => d.level === kv.difficulty) || KHITAN_DIFFICULTIES[1];
        const garrisonHeroes =
          prev.wallGarrison?.heroes?.filter((hid) => prev.heroes[hid]?.unlocked).slice(0, 3) || [];
        const usedHeroes =
          garrisonHeroes.length > 0
            ? garrisonHeroes
            : prev.squad.filter((hid) => prev.heroes[hid]?.unlocked).slice(0, 3);

        let curWave = kv.currentWave;
        let failures = kv.failures;
        let eliminated: boolean = kv.eliminated;
        let personalPoints = kv.personalPoints;
        let alliancePoints = kv.alliancePoints;
        const waveResults = { ...kv.waveResults };
        let lastLog = kv.lastLog;

        let totalWoundedInf = 0;
        let totalWoundedCav = 0;
        let totalWoundedArc = 0;
        let totalKilledAll = 0;
        let totalPtsEarned = 0;
        let wavesDone = 0;
        let lastSim: ExpeditionBattleResult | null = null;
        let lastSpecialTag: 'online_raid' | 'hq_assault' | undefined;

        const baseAllyInf = Math.max(80, prev.troops.infantry?.count || 0);
        const baseAllyCav = Math.max(60, prev.troops.cavalry?.count || 0);
        const baseAllyArc = Math.max(80, prev.troops.archer?.count || 0);

        for (let step = 0; step < wavesToRun; step++) {
          if (curWave >= 20 || eliminated) break;
          const nextWave = curWave + 1;
          const isOnline = KHITAN_ONLINE_WAVES.includes(nextWave);
          const isHq = KHITAN_HQ_WAVES.includes(nextWave);
          const specialTag: 'online_raid' | 'hq_assault' | undefined = isHq
            ? 'hq_assault'
            : isOnline
            ? 'online_raid'
            : undefined;
          lastSpecialTag = specialTag;

          // Scale enemy force smoothly by wave & difficulty; home defense gets a home-wall advantage
          const waveScale = (0.34 + nextWave * 0.042) * diffDef.enemyScale * (isHq ? 1.24 : isOnline ? 1.14 : 1.0);
          const totalAlly = baseAllyInf + baseAllyCav + baseAllyArc;
          const enemyTotal = Math.max(60, Math.round(totalAlly * waveScale));
          const enemyTroops = {
            infantry: Math.round(enemyTotal * 0.35),
            cavalry: Math.round(enemyTotal * 0.4),
            archer: Math.max(10, enemyTotal - Math.round(enemyTotal * 0.75)),
          };

          const stratMult = kv.strategy === 'home' ? 0.92 : 1.04;
          const sim = simulateKingshotExpeditionBattle({
            state: prev,
            allyHeroes: usedHeroes,
            allyTroops: {
              infantry: baseAllyInf,
              cavalry: baseAllyCav,
              archer: baseAllyArc,
            },
            enemyTroops,
            enemyTier: Math.min(5, Math.max(1, Math.ceil(nextWave / 5))),
            enemyStatMult: (0.72 + kv.difficulty * 0.07) * stratMult,
            isRally: isHq,
            seed: Date.now() + nextWave * 137 + step * 31,
          });
          lastSim = sim;

          const win = sim.result === 'victory';
          waveResults[nextWave] = win ? 'victory' : 'defeat';
          curWave = nextWave;
          wavesDone += 1;

          const reinforceBonus = kv.strategy === 'reinforce' ? 1.35 : 1.0;
          const specialBonus = isHq ? 1.6 : isOnline ? 1.3 : 1.0;
          const earned = Math.round(
            (win ? 420 : 160) * diffDef.mult * reinforceBonus * specialBonus + sim.enemyKilled * 0.8
          );
          const allyEarned = Math.round(earned * 1.45);
          personalPoints += earned;
          alliancePoints += allyEarned;
          totalPtsEarned += earned;
          totalKilledAll += sim.enemyKilled;

          // Route seriously wounded to Hyeminguk (혜민국)
          const hwInf = Math.min(Math.max(0, (prev.troops.infantry?.count || 0) - totalWoundedInf), Math.max(1, Math.round(sim.allyWoundedByType.infantry * 0.35)));
          const hwCav = Math.min(Math.max(0, (prev.troops.cavalry?.count || 0) - totalWoundedCav), Math.max(1, Math.round(sim.allyWoundedByType.cavalry * 0.35)));
          const hwArc = Math.min(Math.max(0, (prev.troops.archer?.count || 0) - totalWoundedArc), Math.max(1, Math.round(sim.allyWoundedByType.archer * 0.35)));
          totalWoundedInf += hwInf;
          totalWoundedCav += hwCav;
          totalWoundedArc += hwArc;

          if (!win) {
            failures += 1;
            if (failures >= 2) {
              eliminated = true;
            }
          }

          lastLog = {
            wave: nextWave,
            result: win ? 'victory' : 'defeat',
            specialTag,
            enemyKilled: sim.enemyKilled,
            heavyWounded: hwInf + hwCav + hwArc,
            pointsEarned: earned,
            alliancePointsEarned: allyEarned,
            strategy: kv.strategy,
            timestamp: Date.now(),
          };
        }

        const totalHeavyWounded = totalWoundedInf + totalWoundedCav + totalWoundedArc;
        const nextTroops = {
          ...prev.troops,
          infantry: {
            ...prev.troops.infantry,
            count: Math.max(20, (prev.troops.infantry?.count || 0) - totalWoundedInf),
            injured: (prev.troops.infantry?.injured || 0) + totalWoundedInf,
          },
          cavalry: {
            ...prev.troops.cavalry,
            count: Math.max(20, (prev.troops.cavalry?.count || 0) - totalWoundedCav),
            injured: (prev.troops.cavalry?.injured || 0) + totalWoundedCav,
          },
          archer: {
            ...prev.troops.archer,
            count: Math.max(20, (prev.troops.archer?.count || 0) - totalWoundedArc),
            injured: (prev.troops.archer?.injured || 0) + totalWoundedArc,
          },
        };

        const reportMail: MailEntry | null = lastSim
          ? {
              id: 'khitan_' + Date.now(),
              category: 'battle',
              title:
                '거란의 복수 ' +
                curWave +
                '웨이브 ' +
                (lastLog?.result === 'victory' ? '방어 성공' : '방어 실패'),
              sender: '연맹 방위사령부',
              body:
                diffDef.name +
                ' · ' +
                (kv.strategy === 'reinforce' ? '연맹원 주둔 지원(+35% 점수)' : '본성 수성') +
                '으로 ' +
                wavesDone +
                '웨이브 방어 완료! 거란군 ' +
                totalKilledAll.toLocaleString() +
                '명 격파, 중상자 ' +
                totalHeavyWounded +
                '명 혜민국 이송, 방어 점수 +' +
                totalPtsEarned.toLocaleString() +
                '점 획득.',
              createdAt: Date.now(),
              read: false,
              claimed: true,
              rewards: { eunbyeong: wavesDone * 25, rice: wavesDone * 350 },
              battle: {
                result: lastLog?.result || 'victory',
                location:
                  lastSpecialTag === 'hq_assault'
                    ? '개경 연맹 본부 총공격 방어선'
                    : lastSpecialTag === 'online_raid'
                    ? '접속 성주 집중 공습 방어선'
                    : '고려 북방 성채 방어선',
                enemiesKilled: totalKilledAll,
                heroes: usedHeroes,
                waveOrStage: '거란의 복수 ' + curWave + '/20 웨이브',
                allyTroops: lastSim.allyStartTroops,
                enemyTroops: lastSim.enemyStartTroops,
                allyLightWounded: lastSim.allyLightWounded,
                allyHeavyWounded: totalHeavyWounded,
                enemyLightWounded: lastSim.enemyLightWounded,
                enemyHeavyWounded: lastSim.enemyHeavyWounded,
                heroDamages: lastSim.heroDamages,
                formulaAnalysis: {
                  totalRounds: lastSim.totalRounds,
                  skillMod: lastSim.skillMod,
                  counterTriggers: lastSim.counterTriggers,
                  cavalryFlanks: lastSim.cavalryFlanks,
                  joinerSkillsApplied: lastSim.joinerSkillsApplied,
                  roundLogs: lastSim.roundLogs,
                  troopStatSummary: lastSim.troopStatSummary,
                },
              },
            }
          : null;

        if (eliminated) {
          sound.drum();
          showToast('성채 방어 2회 실패로 방어전 탈락! 중상자는 혜민국으로 이송되었습니다.');
        } else {
          sound.victory();
          showToast(
            '거란의 복수 ' +
              curWave +
              '웨이브 방어 완료! 점수 +' +
              totalPtsEarned.toLocaleString() +
              ' (혜민국 중상 ' +
              totalHeavyWounded +
              '명)'
          );
        }

        const nextMob = applyMobilizationProgress(prev, 'khitan', wavesDone);

        return {
          ...prev,
          resources: {
            ...prev.resources,
            rice: prev.resources.rice + wavesDone * 350,
            eunbyeong: prev.resources.eunbyeong + wavesDone * 25,
          },
          troops: nextTroops,
          events: {
            ...prev.events,
            khitanVengeance: {
              ...kv,
              currentWave: curWave,
              failures,
              eliminated,
              personalPoints,
              alliancePoints,
              waveResults,
              lastLog,
            },
            allianceMobilization: nextMob,
          },
          mails: reportMail ? [reportMail, ...(prev.mails || [])].slice(0, 30) : prev.mails,
        };
      });
    },
    [showToast]
  );

  const claimKhitanMilestone = useCallback(
    (pts: number) => {
      setState((prev) => {
        const kv = prev.events.khitanVengeance || createInitialKhitanVengeance();
        const ms = KHITAN_MILESTONES.find((m) => m.pts === pts);
        if (!ms) return prev;
        if (kv.claimedMilestones.includes(pts)) return prev;
        if (kv.personalPoints < pts) {
          showToast('개인 방어 점수 ' + ms.label + '점 달성 후 수령할 수 있습니다.');
          return prev;
        }
        playFanfare();
        showToast('거란의 복수 ' + ms.label + '점 보물함 수령! (' + ms.rewardText + ')');
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + ms.eunbyeong,
          },
          bag: {
            ...prev.bag,
            pet_food: (prev.bag.pet_food || 0) + ms.petFood,
            pet_seal: (prev.bag.pet_seal || 0) + ms.petSeal,
            pet_refine_stone: (prev.bag.pet_refine_stone || 0) + ms.refineStone,
            universal_shard: (prev.bag.universal_shard || 0) + ms.shards,
          },
          events: {
            ...prev.events,
            khitanVengeance: {
              ...kv,
              claimedMilestones: [...kv.claimedMilestones, pts],
            },
          },
        };
      });
    },
    [showToast]
  );

  // v23: Alliance Mobilization (연맹 총동원 — 6칸 임무 게시판)
  const acceptMobilizationTask = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const mob = prev.events.allianceMobilization || createInitialAllianceMobilization();
        if (mob.attemptsLeft <= 0) {
          showToast('남은 도전 횟수가 없습니다 (0/' + mob.maxAttempts + ').');
          return prev;
        }
        const targetTask = mob.tasks.find((t) => t.id === taskId);
        if (!targetTask) return prev;

        // Reflect any already-completed session actions smoothly so players who just fed a pet or defended Khitan see real progress
        let initialProg = targetTask.progress;
        if (targetTask.kind === 'pet_feed' && (prev.pets?.totalFeeds || 0) > 0) {
          initialProg = Math.min(targetTask.target, Math.max(initialProg, prev.pets?.totalFeeds || 0));
        } else if (targetTask.kind === 'khitan' && (prev.events.khitanVengeance?.currentWave || 0) > 0) {
          initialProg = Math.min(targetTask.target, Math.max(initialProg, prev.events.khitanVengeance?.currentWave || 0));
        } else if (targetTask.kind === 'donate' && (prev.alliance.myDonations || 0) > 14) {
          initialProg = Math.min(targetTask.target, Math.max(initialProg, (prev.alliance.myDonations || 0) - 14));
        }

        const tasks: MobilizationTask[] = mob.tasks.map((t) => {
          if (t.id === taskId) {
            return { ...t, status: 'accepted', progress: initialProg };
          }
          if (t.status === 'accepted') {
            return { ...t, status: 'open' };
          }
          return t;
        });
        sound.tap();
        showToast('연맹 총동원 임무 [' + targetTask.title + '] 수락! 조건 달성 후 즉시 완료하세요.');
        return {
          ...prev,
          events: {
            ...prev.events,
            allianceMobilization: {
              ...mob,
              tasks,
              activeTaskId: taskId,
            },
          },
        };
      });
    },
    [showToast]
  );

  const refreshMobilizationTask = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const mob = prev.events.allianceMobilization || createInitialAllianceMobilization();
        const freshPool = createInitialMobilizationTasks(Date.now() % 10000);
        const targetIdx = mob.tasks.findIndex((t) => t.id === taskId);
        if (targetIdx === -1) return prev;
        const old = mob.tasks[targetIdx];
        const candidates = freshPool.filter((f) => f.slotType === old.slotType);
        const pick = candidates[(mob.completedCount + targetIdx + Math.floor(Math.random() * candidates.length)) % candidates.length] || freshPool[targetIdx];
        const bonusPts = Math.round(pick.points * (0.95 + Math.random() * 0.3));
        const nextTask: MobilizationTask = {
          ...pick,
          id: pick.id + '_' + targetIdx + '_' + (Date.now() % 999),
          points: bonusPts,
          status: 'open',
          progress: 0,
        };
        const nextTasks = [...mob.tasks];
        nextTasks[targetIdx] = nextTask;
        playWoodClick();
        showToast('임무 게시판 슬롯을 새로고침했습니다! (' + nextTask.title + ' · ' + nextTask.points + '점)');
        return {
          ...prev,
          events: {
            ...prev.events,
            allianceMobilization: {
              ...mob,
              tasks: nextTasks,
              activeTaskId: mob.activeTaskId === taskId ? null : mob.activeTaskId,
            },
          },
        };
      });
    },
    [showToast]
  );

  const completeMobilizationTask = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const mob = prev.events.allianceMobilization || createInitialAllianceMobilization();
        const idx = mob.tasks.findIndex((t) => t.id === taskId);
        if (idx === -1) return prev;
        const task = mob.tasks[idx];
        if (task.status !== 'accepted') {
          showToast('먼저 임무를 수락해 주세요.');
          return prev;
        }
        if (task.progress < task.target) {
          showToast('임무 조건(' + task.progress + '/' + task.target + ')을 먼저 달성해 주세요.');
          return prev;
        }
        if (mob.attemptsLeft <= 0) {
          showToast('남은 도전 횟수가 없습니다.');
          return prev;
        }

        const freshPool = createInitialMobilizationTasks((Date.now() % 9000) + 11);
        const replacement = freshPool[idx] || freshPool[0];
        const nextTasks = [...mob.tasks];
        nextTasks[idx] = {
          ...replacement,
          id: replacement.id + '_r' + (mob.completedCount + 1),
          points: Math.round(replacement.points * 1.08),
          status: 'open',
          progress: 0,
        };

        playFanfare();
        showToast(
          '연맹 총동원 [' +
            task.title +
            '] 완수! 개인·연맹 점수 +' +
            task.points +
            '점 (남은 도전 ' +
            (mob.attemptsLeft - 1) +
            '/' +
            mob.maxAttempts +
            ')'
        );

        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + 60,
          },
          events: {
            ...prev.events,
            allianceMobilization: {
              ...mob,
              attemptsLeft: Math.max(0, mob.attemptsLeft - 1),
              personalPoints: mob.personalPoints + task.points,
              alliancePoints: mob.alliancePoints + task.points * 2,
              completedCount: mob.completedCount + 1,
              tasks: nextTasks,
              activeTaskId: null,
            },
          },
        };
      });
    },
    [showToast]
  );

  const claimMobilizationMilestone = useCallback(
    (pts: number) => {
      setState((prev) => {
        const mob = prev.events.allianceMobilization || createInitialAllianceMobilization();
        const ms = MOBILIZATION_MILESTONES.find((m) => m.pts === pts);
        if (!ms) return prev;
        if (mob.claimedMilestones.includes(pts)) return prev;
        if (mob.alliancePoints < pts) {
          showToast('연맹 누적 점수 ' + ms.label + '점 달성 후 수령할 수 있습니다.');
          return prev;
        }
        playFanfare();
        showToast('연맹 총동원 ' + ms.label + '점 보물함 수령! (' + ms.rewardText + ')');
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + ms.eunbyeong,
          },
          bag: {
            ...prev.bag,
            pet_food: (prev.bag.pet_food || 0) + ms.petFood,
            pet_seal: (prev.bag.pet_seal || 0) + ms.petSeal,
            pet_refine_stone: (prev.bag.pet_refine_stone || 0) + ms.refineStone,
            speedup_5m: (prev.bag.speedup_5m || 0) + ms.speedups,
          },
          events: {
            ...prev.events,
            allianceMobilization: {
              ...mob,
              claimedMilestones: [...mob.claimedMilestones, pts],
            },
          },
        };
      });
    },
    [showToast]
  );

  // =========================================================================
  // v24: 진금 승급 (Truegold Crucible & 5-Segment Upgrade)
  // =========================================================================
  const refineTruegold = useCallback(() => {
    setState((prev) => {
      const tg = prev.truegold || createInitialTruegoldState();
      if (tg.dailyRefinesUsed >= TRUEGOLD_DAILY_REFINE_LIMIT) {
        showToast('오늘의 진금 도가니 정련 횟수(5/5)를 모두 사용했습니다.');
        return prev;
      }
      const cost = getTruegoldRefineCost(tg.dailyRefinesUsed);
      if (
        prev.resources.rice < cost.rice ||
        prev.resources.wood < cost.wood ||
        prev.resources.stone < cost.stone ||
        prev.resources.iron < cost.iron
      ) {
        showToast('진금 정련에 필요한 자원이 부족합니다.');
        return prev;
      }
      const roll = Math.random();
      const mult: 1 | 2 | 3 = roll < 0.14 ? 3 : roll < 0.46 ? 2 : 1;
      const baseYield = 6 + Math.floor(Math.random() * 5);
      const amount = baseYield * mult;
      if (mult >= 2) {
        playFanfare();
      } else {
        playAnvilClang();
      }
      showToast(
        mult >= 2
          ? `진금 도가니 대성공 ×${mult}! 진금 결정 +${amount} 획득!`
          : `진금 도가니 정련 완료! 진금 결정 +${amount} 획득`
      );
      return {
        ...prev,
        resources: {
          ...prev.resources,
          rice: prev.resources.rice - cost.rice,
          wood: prev.resources.wood - cost.wood,
          stone: prev.resources.stone - cost.stone,
          iron: prev.resources.iron - cost.iron,
        },
        bag: {
          ...prev.bag,
          truegold_crystal: (prev.bag.truegold_crystal || 0) + amount,
        },
        truegold: {
          ...tg,
          dailyRefinesUsed: tg.dailyRefinesUsed + 1,
          totalRefines: tg.totalRefines + 1,
          lastRefinePopup: { amount, mult, timestamp: Date.now() },
        },
      };
    });
  }, [showToast]);

  const upgradeTruegoldSegment = useCallback(
    (buildingId: TruegoldBuildingId) => {
      setState((prev) => {
        const tg = prev.truegold || createInitialTruegoldState();
        const cur = tg.buildings[buildingId] || { tier: 0, segment: 0 };
        const def = TRUEGOLD_BUILDINGS.find((b) => b.id === buildingId);
        if (!def) return prev;
        if (cur.tier >= TRUEGOLD_MAX_TIER) {
          showToast(`${def.name}은(는) 이미 최고 진금 ${TRUEGOLD_MAX_TIER}단입니다.`);
          return prev;
        }
        const cost = getTruegoldSegmentCost(cur.tier, cur.segment);
        const haveCrystals = prev.bag.truegold_crystal || 0;
        if (haveCrystals < cost.crystals) {
          showToast(`진금 결정이 부족합니다 (${cost.crystals}개 필요)`);
          return prev;
        }
        if (
          prev.resources.rice < cost.rice ||
          prev.resources.wood < cost.wood ||
          prev.resources.iron < cost.iron
        ) {
          showToast('진금 승급 자원이 부족합니다.');
          return prev;
        }
        const nextSeg = cur.segment + 1;
        const leveledUp = nextSeg >= TRUEGOLD_SEGMENTS_PER_TIER;
        const nextState = leveledUp
          ? { tier: cur.tier + 1, segment: 0 }
          : { tier: cur.tier, segment: nextSeg };

        if (leveledUp) {
          playFanfare();
          showToast(`${def.name} 진금 ${nextState.tier}단 승급 달성! 황금 휘장이 빛납니다!`);
        } else {
          playAnvilClang();
          showToast(`${def.name} 진금 제련 (${nextState.segment}/${TRUEGOLD_SEGMENTS_PER_TIER})`);
        }

        return {
          ...prev,
          resources: {
            ...prev.resources,
            rice: prev.resources.rice - cost.rice,
            wood: prev.resources.wood - cost.wood,
            iron: prev.resources.iron - cost.iron,
          },
          bag: {
            ...prev.bag,
            truegold_crystal: haveCrystals - cost.crystals,
          },
          truegold: {
            ...tg,
            buildings: {
              ...tg.buildings,
              [buildingId]: nextState,
            },
          },
        };
      });
    },
    [showToast]
  );

  // =========================================================================
  // v24: 고려 별서 — 정원 꾸미기 (Goryeo Island Garden)
  // =========================================================================
  const harvestIslandEssence = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const island = prev.island || createInitialIslandState();
      const bonus = getIslandBonuses(prev, now);
      if (bonus.liveEssence <= 0) {
        showToast('수확할 생명의 정수가 아직 모이지 않았습니다.');
        return prev;
      }
      playCoinChime();
      showToast(`생명의 샘에서 생명의 정수 +${bonus.liveEssence} 수확!`);
      return {
        ...prev,
        bag: {
          ...prev.bag,
          life_essence: (prev.bag.life_essence || 0) + bonus.liveEssence,
        },
        island: {
          ...island,
          storedEssence: 0,
          lastHarvestAt: now,
        },
      };
    });
  }, [showToast]);

  const placeOrUpgradeIslandDeco = useCallback(
    (slotIndex: number, decoId?: IslandDecoId) => {
      setState((prev) => {
        if (slotIndex < 0 || slotIndex >= 12) return prev;
        const island = prev.island || createInitialIslandState();
        const slots = [...island.slots];
        const existing = slots[slotIndex];
        const targetDecoId = existing ? existing.decoId : decoId;
        if (!targetDecoId) return prev;
        const def = ISLAND_DECOS[targetDecoId];
        if (!def) return prev;

        const nextLevel = existing ? existing.level + 1 : 1;
        if (nextLevel > def.maxLevel) {
          showToast(`${def.name}은(는) 이미 최고 레벨(Lv.${def.maxLevel})입니다.`);
          return prev;
        }
        const cost = getIslandDecoCost(targetDecoId, nextLevel);
        const haveEssence = prev.bag.life_essence || 0;
        if (haveEssence < cost) {
          showToast(`생명의 정수가 부족합니다 (${cost} 필요)`);
          return prev;
        }

        slots[slotIndex] = { slotIndex, decoId: targetDecoId, level: nextLevel };
        playWoodClick();
        showToast(
          existing
            ? `${def.name} Lv.${nextLevel} 강화 완료! (${def.buffLabel} +${def.buffPerLevel * nextLevel}%)`
            : `${def.name} 배치 완료! (${def.buffLabel} +${def.buffPerLevel}%)`
        );
        return {
          ...prev,
          bag: {
            ...prev.bag,
            life_essence: haveEssence - cost,
          },
          island: {
            ...island,
            slots,
          },
        };
      });
    },
    [showToast]
  );

  const claimIslandProsperityChest = useCallback(
    (level: number) => {
      setState((prev) => {
        const island = prev.island || createInitialIslandState();
        const bonus = getIslandBonuses(prev);
        const ms = ISLAND_PROSPERITY_LEVELS.find((m) => m.level === level);
        if (!ms) return prev;
        if (bonus.prosperityLevel < level) {
          showToast(`별서 번영도 Lv.${level} 달성 후 수령할 수 있습니다.`);
          return prev;
        }
        if (island.claimedProsperityLevels.includes(level)) {
          return prev;
        }
        playFanfare();
        showToast(`별서 번영도 Lv.${level} 보상 수령! 은병 +${ms.eunbyeong} · 진금 +${ms.truegold}`);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + ms.eunbyeong,
          },
          bag: {
            ...prev.bag,
            life_essence: (prev.bag.life_essence || 0) + ms.lifeEssence,
            truegold_crystal: (prev.bag.truegold_crystal || 0) + ms.truegold,
          },
          island: {
            ...island,
            claimedProsperityLevels: [...island.claimedProsperityLevels, level],
          },
        };
      });
    },
    [showToast]
  );

  // =========================================================================
  // v24: 신비의 시련 (Mystic Trial — 3rd Tab in ConquestView)
  // =========================================================================
  const setMysticRatio = useCallback((ratioId: MysticRatioId) => {
    setState((prev) => {
      const mt = prev.mysticTrial || createInitialMysticTrialState();
      return {
        ...prev,
        mysticTrial: {
          ...mt,
          selectedRatio: ratioId,
        },
      };
    });
  }, []);

  const challengeMysticTrial = useCallback(
    (stageId: MysticTrialStageId, ratioId: MysticRatioId) => {
      setState((prev) => {
        const mt = prev.mysticTrial || createInitialMysticTrialState();
        const stage = MYSTIC_TRIAL_STAGES.find((s) => s.id === stageId);
        const ratio = MYSTIC_TRIAL_RATIOS.find((r) => r.id === ratioId) || MYSTIC_TRIAL_RATIOS[0];
        if (!stage) return prev;
        if (mt.attemptsLeft <= 0) {
          showToast('오늘의 신비의 시련 도전 횟수를 모두 사용했습니다.');
          return prev;
        }

        const livingTotal =
          (prev.troops.infantry?.count || 0) +
          (prev.troops.cavalry?.count || 0) +
          (prev.troops.archer?.count || 0);
        const trialPool = Math.max(280, livingTotal);
        const infCount = Math.round(trialPool * ratio.infantry);
        const cavCount = Math.round(trialPool * ratio.cavalry);
        const arcCount = Math.max(10, trialPool - infCount - cavCount);

        const sim = simulateKingshotExpeditionBattle({
          state: prev,
          allyHeroes: prev.squad.slice(0, 3),
          allyTroops: { infantry: infCount, cavalry: cavCount, archer: arcCount },
          enemyTroops: stage.enemyTroops,
          enemyStatMult: stage.enemyStatMult,
          seed: Date.now() & 0xffff,
        });

        const victory = sim.result === 'victory';
        const enemyRemaining = Math.max(0, sim.enemyStartTroops - sim.enemyKilled);

        if (victory) {
          playFanfare();
          showToast(
            `신비의 시련 [${stage.name}] 돌파! 영수 사료 +${stage.rewards.petFood} · 진금 +${stage.rewards.truegold}`
          );
        } else {
          sound.drum();
          showToast(`[${stage.name}] 시련 실패 — 병종 비율이나 진금·영수를 강화해 보세요!`);
        }

        return {
          ...prev,
          bag: victory
            ? {
                ...prev.bag,
                pet_food: (prev.bag.pet_food || 0) + stage.rewards.petFood,
                pet_seal: (prev.bag.pet_seal || 0) + stage.rewards.petSeal,
                truegold_crystal: (prev.bag.truegold_crystal || 0) + stage.rewards.truegold,
                life_essence: (prev.bag.life_essence || 0) + stage.rewards.lifeEssence,
              }
            : prev.bag,
          mysticTrial: {
            ...mt,
            selectedRatio: ratioId,
            attemptsLeft: Math.max(0, mt.attemptsLeft - 1),
            clearedStages: {
              ...mt.clearedStages,
              [stageId]: victory ? (mt.clearedStages[stageId] || 0) + 1 : mt.clearedStages[stageId] || 0,
            },
            lastBattle: {
              stageId,
              stageName: stage.name,
              ratioId,
              victory,
              totalRounds: sim.totalRounds,
              allyStart: sim.allyStartTroops,
              allySurviving: sim.allySurviving,
              enemyStart: sim.enemyStartTroops,
              enemyRemaining,
              enemyKilled: sim.enemyKilled,
              cavalryFlanks: sim.cavalryFlanks,
              counterTriggers: sim.counterTriggers,
              roundLogs: sim.roundLogs,
              rewards: victory ? stage.rewards : undefined,
              timestamp: Date.now(),
            },
          },
        };
      });
    },
    [showToast]
  );


  // v25: Swordland Showdown (검역 대결전) & 6-Slot March Presets
  const attackSwordlandBuilding = useCallback(
    (buildingId: SwordlandBuildingId, mode: 'capture' | 'garrison') => {
      setState((prev) => {
        const sw = prev.swordland || createInitialSwordlandState();
        const def = SWORDLAND_BUILDING_MAP[buildingId];
        if (!def) return prev;
        if (def.phase === 2 && sw.phase < 2) {
          showToast(def.name + '은(는) 15분 중반 개방 후 출정할 수 있습니다!');
          return prev;
        }
        const curB = sw.buildings[buildingId];
        const heroes = prev.squad.filter((id) => prev.heroes[id]?.unlocked).slice(0, 3);
        const allyMix = {
          infantry: Math.max(40, Math.round(prev.troops.infantry.count * 0.5)),
          cavalry: Math.max(25, Math.round(prev.troops.cavalry.count * 0.5)),
          archer: Math.max(40, Math.round(prev.troops.archer.count * 0.5)),
        };
        const allyTotal = allyMix.infantry + allyMix.cavalry + allyMix.archer;
        const hasReform = sw.buildings.hall_of_reform?.owner === 'ally';
        const hasBell = sw.buildings.bell_tower?.owner === 'ally';
        const scaleMult =
          def.enemyScale *
          (mode === 'garrison' ? 0.75 : 1.0) *
          (hasReform ? 0.85 : 1.0) *
          (sw.speedupBoostActive ? 0.88 : 1.0);
        const enemyTotal = Math.max(50, Math.round(allyTotal * scaleMult));
        const enemyMix = {
          infantry: Math.round(enemyTotal * 0.45),
          cavalry: Math.round(enemyTotal * 0.25),
          archer: Math.max(10, enemyTotal - Math.round(enemyTotal * 0.7)),
        };
        const sim = simulateKingshotExpeditionBattle({
          state: prev,
          allyHeroes: heroes,
          allyTroops: allyMix,
          enemyTroops: enemyMix,
          enemyTier: Math.max(1, (prev.troops.infantry.tier || 1) + (def.tier === 'core' ? 1 : 0)),
          enemyStatMult: hasReform ? 0.85 : 0.96,
          isRally: mode === 'capture' && def.tier === 'core',
          seed: Date.now() ^ (buildingId.length * 1337),
        });
        const victory = sim.result === 'victory';
        const now = Date.now();
        const killScoreRate = mode === 'capture' ? 80 : 40;
        const killRelics = Math.max(
          mode === 'capture' ? 240 : 160,
          Math.round((sim.enemyKilled / 100) * killScoreRate)
        );
        const isFirstAllyCapture = victory && mode === 'capture' && curB.firstCapturedBy !== 'ally';
        const mercBonus = victory && buildingId === 'mercenary_camp' ? 1200 : 0;
        const personalEarned =
          killRelics +
          (isFirstAllyCapture ? def.firstPersonalRelics : victory ? Math.round(def.relicsPerMin * 2.5) : 90) +
          Math.round(mercBonus * 0.5);
        const allianceEarned =
          killRelics * 2 +
          (isFirstAllyCapture ? def.firstAllianceRelics : victory ? Math.round(def.relicsPerMin * 4) : 140) +
          mercBonus;
        const enemyHeldIncome = SWORDLAND_BUILDINGS.reduce(
          (sum, b) => sum + (sw.buildings[b.id]?.owner === 'enemy' ? b.relicsPerMin : 0),
          0
        );
        const rivalGain = Math.max(180, Math.round(enemyHeldIncome * 2.2));
        const nextBuildings = { ...sw.buildings };
        const progressStep = hasBell ? 100 : victory ? 100 : 40;
        const nextProgress = Math.min(100, (curB.owner === 'ally' ? 100 : curB.captureProgress) + progressStep);
        const nowAllyOwned = victory || nextProgress >= 100 || curB.owner === 'ally';
        nextBuildings[buildingId] = {
          ...curB,
          owner: nowAllyOwned ? 'ally' : curB.owner,
          firstCapturedBy: isFirstAllyCapture ? 'ally' : curB.firstCapturedBy,
          captureProgress: nowAllyOwned ? 100 : nextProgress,
          garrisonedByMe: nowAllyOwned ? true : curB.garrisonedByMe,
          garrisonPower: nowAllyOwned
            ? Math.max(curB.garrisonPower, Math.round(allyTotal * 85))
            : Math.max(4000, curB.garrisonPower - Math.round(sim.enemyKilled * 18)),
        };
        const nextElapsed = Math.min(60, sw.elapsedMin + 5);
        const allyOwnedCount = Object.values(nextBuildings).filter((b) => b.owner === 'ally').length;
        const nextPhase: 1 | 2 = sw.phase === 2 || nextElapsed >= 15 || allyOwnedCount >= 3 ? 2 : 1;
        const heavyInf = Math.min(Math.max(0, prev.troops.infantry.count - 10), Math.round(sim.allyWoundedByType.infantry * 0.25));
        const heavyCav = Math.min(Math.max(0, prev.troops.cavalry.count - 6), Math.round(sim.allyWoundedByType.cavalry * 0.25));
        const heavyArc = Math.min(Math.max(0, prev.troops.archer.count - 10), Math.round(sim.allyWoundedByType.archer * 0.25));
        const troopsInjured = heavyInf + heavyCav + heavyArc;
        const battleMail: MailEntry = {
          id: 'mail_swordland_' + now,
          category: 'battle',
          title: '[검역 대결전] ' + def.name + (mode === 'capture' ? ' 거점 점령 ' : ' 수비 주둔 ') + (victory ? '승전' : '교전'),
          sender: '검역 전장 사령부',
          body:
            def.name + ' 교전 결과: 적 ' + sim.enemyKilled + '명 격파 · 개인 유물 +' + personalEarned + ' · 연맹 유물 +' + allianceEarned + (isFirstAllyCapture ? ' (최초 점령 보너스 적용!)' : ''),
          createdAt: now,
          read: false,
          claimed: true,
          battle: {
            result: victory ? 'victory' : 'defeat',
            location: '검역 · ' + def.name,
            enemiesKilled: sim.enemyKilled,
            heroes,
            waveOrStage: def.phase === 2 ? '검역 중반 핵심 거점' : '검역 개막 거점',
            allyTroops: allyTotal,
            enemyTroops: enemyTotal,
            allyLightWounded: sim.allyLightWounded,
            allyHeavyWounded: troopsInjured,
            enemyLightWounded: sim.enemyLightWounded,
            enemyHeavyWounded: sim.enemyHeavyWounded,
            heroDamages: sim.heroDamages,
            formulaAnalysis: {
              totalRounds: sim.totalRounds,
              skillMod: sim.skillMod,
              counterTriggers: sim.counterTriggers,
              cavalryFlanks: sim.cavalryFlanks,
              joinerSkillsApplied: sim.joinerSkillsApplied,
              roundLogs: sim.roundLogs.slice(0, 6),
              troopStatSummary: sim.troopStatSummary,
            },
          },
        };
        const newLog = {
          id: 'swlog_' + now,
          buildingId,
          buildingName: def.name,
          action: buildingId === 'mercenary_camp' && victory ? ('mercenary' as const) : mode,
          victory,
          relicsEarned: personalEarned,
          enemyKilled: sim.enemyKilled,
          timestamp: now,
        };
        if (victory) {
          sound.victory();
          showToast(
            isFirstAllyCapture
              ? def.name + ' 최초 점령 성공! 개인 유물 +' + personalEarned + ' · 연맹 +' + allianceEarned
              : def.name + (mode === 'garrison' ? ' 수비 주둔 성공!' : ' 점령 승전!') + ' 유물 +' + personalEarned
          );
        } else {
          sound.sword();
          showToast(def.name + ' 교전 완료! 개인 유물 +' + personalEarned + ' · 서신함 전투 보고서 도착');
        }
        return {
          ...prev,
          troops: {
            ...prev.troops,
            infantry: {
              ...prev.troops.infantry,
              count: Math.max(10, prev.troops.infantry.count - heavyInf),
              injured: prev.troops.infantry.injured + heavyInf,
            },
            cavalry: {
              ...prev.troops.cavalry,
              count: Math.max(6, prev.troops.cavalry.count - heavyCav),
              injured: prev.troops.cavalry.injured + heavyCav,
            },
            archer: {
              ...prev.troops.archer,
              count: Math.max(10, prev.troops.archer.count - heavyArc),
              injured: prev.troops.archer.injured + heavyArc,
            },
          },
          mails: [battleMail, ...(prev.mails || [])].slice(0, 35),
          swordland: {
            ...sw,
            phase: nextPhase,
            elapsedMin: nextElapsed,
            personalRelics: sw.personalRelics + personalEarned,
            allianceRelics: sw.allianceRelics + allianceEarned,
            rivalRelics: sw.rivalRelics + rivalGain,
            speedupBoostActive: false,
            teleportCooldownSec: Math.max(0, sw.teleportCooldownSec - 60),
            buildings: nextBuildings,
            logs: [newLog, ...sw.logs].slice(0, 8),
          },
        };
      });
    },
    [showToast]
  );

  const useSwordlandTeleport = useCallback(() => {
    setState((prev) => {
      const sw = prev.swordland || createInitialSwordlandState();
      if (sw.freeTeleports <= 0) {
        showToast('무료 고급 순간이동 횟수를 모두 사용했습니다.');
        return prev;
      }
      const hasStables = sw.buildings.royal_stables?.owner === 'ally';
      const cdSec = hasStables ? 150 : 300;
      sound.tap();
      showToast('고급 순간이동 완료! 전장 유리 고지로 재배치되었습니다.' + (hasStables ? ' (왕실 마구간 쿨타임 -50% 적용)' : ''));
      return {
        ...prev,
        swordland: {
          ...sw,
          freeTeleports: sw.freeTeleports - 1,
          teleportCooldownSec: cdSec,
          personalRelics: sw.personalRelics + 150,
          allianceRelics: sw.allianceRelics + 300,
        },
      };
    });
  }, [showToast]);

  const useSwordlandSpeedup = useCallback(() => {
    setState((prev) => {
      const sw = prev.swordland || createInitialSwordlandState();
      if (sw.freeSpeedups <= 0) {
        showToast('무료 행군 가속 횟수를 모두 사용했습니다.');
        return prev;
      }
      sound.tap();
      showToast('행군 가속 발동! 다음 검역 거점 출정 시 공격 효율 +15% 및 즉시 도착!');
      return {
        ...prev,
        swordland: {
          ...sw,
          freeSpeedups: sw.freeSpeedups - 1,
          speedupBoostActive: true,
        },
      };
    });
  }, [showToast]);

  const unlockSwordlandPhase2 = useCallback(() => {
    setState((prev) => {
      const sw = prev.swordland || createInitialSwordlandState();
      if (sw.phase >= 2) return prev;
      sound.victory();
      showToast('중반 핵심 거점(검의 신전 · 개혁의 전당 · 용병 진영)이 개방되었습니다!');
      return {
        ...prev,
        swordland: {
          ...sw,
          phase: 2,
          elapsedMin: Math.max(15, sw.elapsedMin),
        },
      };
    });
  }, [showToast]);

  const claimSwordlandMilestone = useCallback(
    (pts: number) => {
      setState((prev) => {
        const sw = prev.swordland || createInitialSwordlandState();
        const def = SWORDLAND_MILESTONES.find((m) => m.pts === pts);
        if (!def) return prev;
        if (sw.personalRelics < pts) {
          showToast('개인 유물 점수가 부족합니다.');
          return prev;
        }
        if (sw.claimedMilestones.includes(pts)) return prev;
        const nextBag = { ...prev.bag };
        if (def.speedups > 0) nextBag.speedup_5m = (nextBag.speedup_5m || 0) + def.speedups;
        if (def.hammers > 0) nextBag.forgehammer = (nextBag.forgehammer || 0) + def.hammers;
        if (def.truegold > 0) nextBag.truegold = (nextBag.truegold || 0) + def.truegold;
        const nextHeroes = { ...prev.heroes };
        if (def.shards > 0 && nextHeroes.gang_gamchan) {
          nextHeroes.gang_gamchan = {
            ...nextHeroes.gang_gamchan,
            shards: nextHeroes.gang_gamchan.shards + def.shards,
          };
        }
        sound.victory();
        showToast('검역 유물 ' + def.label + '점 보상 수령: ' + def.rewardLabel);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            eunbyeong: prev.resources.eunbyeong + def.eunbyeong,
          },
          bag: nextBag,
          heroes: nextHeroes,
          swordland: {
            ...sw,
            claimedMilestones: [...sw.claimedMilestones, pts],
          },
        };
      });
    },
    [showToast]
  );

  const saveMarchPreset = useCallback(
    (
      slot: 1 | 2 | 3 | 4 | 5 | 6,
      payload: { name?: string; heroes: string[]; infPct: number; cavPct: number; arcPct: number }
    ) => {
      setState((prev) => {
        const presets: MarchPresetSlot[] =
          prev.marchPresets && prev.marchPresets.length === 6
            ? [...prev.marchPresets]
            : createInitialMarchPresets();
        const idx = presets.findIndex((p) => p.slot === slot);
        if (idx === -1) return prev;
        presets[idx] = {
          ...presets[idx],
          name: payload.name || presets[idx].name,
          heroes: payload.heroes.slice(0, 3),
          infPct: payload.infPct,
          cavPct: payload.cavPct,
          arcPct: payload.arcPct,
        };
        sound.tap();
        showToast(slot + '번 부대 프리셋(' + presets[idx].name + ' · ' + payload.infPct + '/' + payload.cavPct + '/' + payload.arcPct + ') 저장 완료!');
        return {
          ...prev,
          marchPresets: presets,
        };
      });
    },
    [showToast]
  );
  // ============================================================
  // v27 UI, VISUAL POLISH & 1-TAP GAMEPLAY QoL ACTIONS
  // ============================================================
  const cheerVillager = useCallback(() => {
    setState((prev) => ({
      ...prev,
      morale: Math.min(100, Math.round((prev.morale + 1) * 10) / 10),
    }));
  }, []);

  const speedupAllBuildings = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const activeIds = BUILDING_LIST.map((b) => b.id).filter((id) => {
        const end = prev.buildings[id]?.upgradeEndAt;
        return typeof end === 'number' && end > now;
      });
      if (activeIds.length === 0) return prev;

      const nextBag = { ...prev.bag };
      const nextBuildings = { ...prev.buildings };
      let nextAlliance = prev.alliance;
      let completedCount = 0;
      let spedCount = 0;
      let nextUpgradesDone = prev.stats.upgradesDone;

      for (const id of activeIds) {
        const bs = nextBuildings[id];
        if (!bs || !bs.upgradeEndAt) continue;
        let reduceMs = 30_000;
        if ((nextBag.speedup_1m || 0) > 0) {
          nextBag.speedup_1m -= 1;
          reduceMs = 60_000;
        } else {
          nextAlliance = { ...nextAlliance, points: nextAlliance.points + 20 };
        }
        spedCount += 1;
        const newEnd = bs.upgradeEndAt - reduceMs;
        if (newEnd <= now) {
          const def = BUILDINGS[id];
          const wasUnbuilt = bs.level === 0;
          const assignedNow = Object.values(nextBuildings).reduce((a, b) => a + b.workers, 0);
          const freeNow = Math.max(0, prev.totalVillagers - assignedNow);
          nextBuildings[id] = {
            ...bs,
            level: bs.level + 1,
            workers: wasUnbuilt && def.produces ? Math.min(2, freeNow) : bs.workers,
            pendingCollect: wasUnbuilt && def.produces ? 60 : bs.pendingCollect,
            upgradeEndAt: null,
            upgradeTotalSec: 0,
          };
          completedCount += 1;
          nextUpgradesDone += 1;
        } else {
          nextBuildings[id] = { ...bs, upgradeEndAt: newEnd };
        }
      }

      if (completedCount > 0) {
        playFanfare();
        showToast(`일괄 가속 완료! 시설 ${completedCount}곳 완공!`);
      } else {
        sound.upgrade();
        showToast(`일괄 가속 적용! 진행 중 공사 ${spedCount}곳 단축!`);
      }

      return {
        ...prev,
        bag: nextBag,
        alliance: nextAlliance,
        buildings: nextBuildings,
        events: completedCount > 0 ? withHogPoints(prev, 0, completedCount * 140) : prev.events,
        stats: { ...prev.stats, upgradesDone: nextUpgradesDone },
      };
    });
  }, [showToast]);

  const deliverScoutReport = useCallback(
    (tile: WorldTile) => {
      const power = Math.max(1200, tile.power || 2500);
      const totalTroops = Math.max(120, Math.round(power / 18));
      let infRatio = 0.45;
      let cavRatio = 0.25;
      let arcRatio = 0.30;
      let recommendedRatio = '신보군 50% · 신기군 20% · 궁병대 30%';
      let counterTip = '균형 편성으로 적 전열을 버티며 궁병 화력을 집중하십시오.';

      if (tile.type === 'khitan' || tile.type === 'mongol') {
        infRatio = 0.28;
        cavRatio = 0.52;
        arcRatio = 0.20;
        recommendedRatio = '신보군 60% · 신기군 15% · 궁병대 25%';
        counterTip = '적 기병 비중이 높습니다! 신보군(방패벽)을 두텁게 세워 기병 돌파를 차단하십시오.';
      } else if (tile.type === 'bandit') {
        infRatio = 0.50;
        cavRatio = 0.18;
        arcRatio = 0.32;
        recommendedRatio = '신보군 40% · 신기군 35% · 궁병대 25%';
        counterTip = '적 궁병 후열이 취약합니다! 신기군 비중을 높여 후열 돌파를 노리십시오.';
      } else if (tile.type === 'boss' || tile.type === 'capital') {
        infRatio = 0.40;
        cavRatio = 0.30;
        arcRatio = 0.30;
        recommendedRatio = '신보군 50% · 신기군 20% · 궁병대 30%';
        counterTip = '강력한 정예 수비대입니다! 연맹 집결(50/20/30 표준 비율)로 합동 공략을 권장합니다.';
      }

      const infantry = Math.round(totalTroops * infRatio);
      const cavalry = Math.round(totalTroops * cavRatio);
      const archer = Math.max(20, totalTroops - infantry - cavalry);
      const estRice = Math.round(power * 0.45);
      const estWood = Math.round(power * 0.35);

      const scoutMail: MailEntry = {
        id: 'scout_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        category: 'battle',
        title: `[정찰 보고] ${tile.name} 병력 파악 완료`,
        sender: '개경 척후대',
        body: `척후병이 ${tile.name} (X:${tile.x * 10} Y:${tile.y * 10}) 내부 방비와 병종 구성을 정밀 파악했습니다.`,
        createdAt: Date.now(),
        read: false,
        claimed: true,
        scout: {
          tileId: tile.id,
          tileName: tile.name,
          tileType: tile.type,
          location: `X:${tile.x * 10} Y:${tile.y * 10}`,
          enemyPower: power,
          infantry,
          cavalry,
          archer,
          recommendedRatio,
          counterTip,
          estimatedLoot: `미곡 ${formatNum(estRice)} · 목재 ${formatNum(estWood)}`,
        },
      };

      setState((prev) => ({
        ...prev,
        mails: [scoutMail, ...(prev.mails || [])].slice(0, 45),
      }));
      sound.tap();
      showToast(`정찰 완료! 서신함에 [${tile.name}] 정찰 보고서가 도착했습니다.`);
    },
    [showToast]
  );

  const togglePeaceShield = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const active = (prev.peaceShieldUntil || 0) > now;
      if (active) {
        sound.tap();
        showToast('개경 성채 평화의 방패를 해제했습니다.');
        return { ...prev, peaceShieldUntil: 0 };
      }
      playFanfare();
      showToast('평화의 방패 발동! 8시간 동안 개경 성채가 청자빛 보호막으로 보호됩니다.');
      return { ...prev, peaceShieldUntil: now + 8 * 3600 * 1000 };
    });
  }, [showToast]);

  const batchUpgradeHeroGear = useCallback(
    (heroId: string) => {
      let upgradedCount = 0;
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        const slots = hs.gearSlots ? { ...hs.gearSlots } : createDefaultHeroGearSlots(hs.gearLevel || 1);
        let parts = prev.bag.gear_parts || 0;
        const slotOrder: HeroGearSlot[] = ['helm', 'armor', 'gloves', 'boots'];

        for (const sl of slotOrder) {
          const cur = { ...slots[sl] };
          if (cur.enhLevel >= 100) continue;
          const cost = 2 + Math.floor(cur.enhLevel / 10);
          if (parts >= cost) {
            parts -= cost;
            cur.enhLevel += 1;
            slots[sl] = cur;
            upgradedCount += 1;
          }
        }

        if (upgradedCount === 0) {
          showToast('강화 부품이 부족하거나 모든 장비가 최대치입니다.');
          return prev;
        }
        const nextState: GameState = {
          ...prev,
          bag: { ...prev.bag, gear_parts: parts },
          heroes: { ...prev.heroes, [heroId]: { ...hs, gearSlots: slots } },
        };
        const powerDelta = Math.max(0, getHeroStats(heroId, nextState).power - getHeroStats(heroId, prev).power);
        sound.victory();
        showToast(
          `${HEROES[heroId]?.name || '명장'} 4부위 일괄 강화 (+${upgradedCount}부위) · 전투력 +${formatNum(powerDelta)}!`
        );
        return nextState;
      });
      return upgradedCount;
    },
    [showToast]
  );

  const maxUpgradeHeroSkills = useCallback(
    (heroId: string, track: 'conquest' | 'expedition') => {
      let upgradedCount = 0;
      setState((prev) => {
        const hs = prev.heroes[heroId];
        if (!hs || !hs.unlocked) return prev;
        const levels: [number, number, number] =
          track === 'conquest'
            ? ([...(hs.conquestSkillLevels || [1, 1, 1])] as [number, number, number])
            : ([...(hs.expeditionSkillLevels || [1, 1, 1])] as [number, number, number]);
        const manualKey = track === 'conquest' ? 'conquest_manual' : 'expedition_manual';
        let owned = prev.bag[manualKey] || 0;

        // Upgrade lowest-level affordable skill repeatedly until max or out of manuals
        for (let iter = 0; iter < 15; iter++) {
          let bestIdx: 0 | 1 | 2 | -1 = -1;
          let bestLv = 99;
          for (let i = 0; i < 3; i++) {
            const lv = levels[i];
            if (lv < 5 && lv < bestLv && owned >= lv * 2) {
              bestLv = lv;
              bestIdx = i as 0 | 1 | 2;
            }
          }
          if (bestIdx === -1) break;
          owned -= levels[bestIdx] * 2;
          levels[bestIdx] += 1;
          upgradedCount += 1;
        }

        if (upgradedCount === 0) {
          showToast(`${track === 'conquest' ? '정벌 교본' : '원정 교본'}이 부족하거나 모든 스킬이 최대치입니다.`);
          return prev;
        }
        sound.victory();
        showToast(`${HEROES[heroId]?.name || '명장'} ${track === 'conquest' ? '정벌' : '원정'} 스킬 최대 강화 (+${upgradedCount}레벨)!`);
        return {
          ...prev,
          bag: { ...prev.bag, [manualKey]: owned },
          heroes: {
            ...prev.heroes,
            [heroId]: {
              ...hs,
              ...(track === 'conquest' ? { conquestSkillLevels: levels } : { expeditionSkillLevels: levels }),
            },
          },
        };
      });
      return upgradedCount;
    },
    [showToast]
  );

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const resetGame = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialGameState());
    showToast('게임 데이터가 초기화되었습니다.');
  }, [showToast]);

  return {
    state,
    toast,
    showToast,
    collectBuilding,
    startBuildingUpgrade,
    speedupBuilding,
    assignWorker,
    trainTroops,
    speedupTraining,
    promoteTroopTier,
    healAllTroops,
    requestAllianceHealHelp,
    startResearch,
    speedupResearch,
    issueEdict,
    recruitHeroes,
    upgradeHero,
    toggleSquadHero,
    setSquadSlot,
    claimQuest,
    claimChapterChest,
    claimDailyTask,
    claimDailyActivityChest,
    claimGrowthQuest,
    claimAllGrowthQuests,
    recordWaveVictory,
    recordConquestVictory,
    claimConquestIdle,
    recordArenaVictory,
    useBagItem,
    openAllResourceChests,
    buyShopItem,
    dispatchMarch,
    speedupMarch,
    setTownAtmosphere,
    unlockOrEquipCastleSkin,
    allianceAction,
    donateAllianceTech,
    upgradeGovernorGear,
    upgradeGovernorCharm,
    spendMysteryRefresh,
    claimVipDailyChest,
    claimVipPoints,
    claimStorehouseSupply,
    spinHeroRoulette,
    claimRouletteBonusChest,
    attackTigerBoss,
    recordWaeguVictory,
    markMarchReportsRead,
    embassyHelpAll,
    embassyHelpOne,
    embassyRequestReinforcement,
    embassySendBackReinforcement,
    attackCastleBattle,
    attackSanctuary,
    claimRoyalOffice,
    claimCastleChest,
    claimKvkReward,
    claimLoginDay,
    claimEventMilestone,
    claimGrowthMission,
    markMailRead,
    claimMail,
    markAllMailsRead,
    topUpResourcesFromBag,
    claimAllMails,
    sendChatMessage,
    joinChatRally,
    markChatRead,
    expandWorldZone,
    upgradeHeroSkill,
    upgradeHeroGearSlot,
    upgradeHeroExclusiveWeapon,
    upgradeHeroStarSegment,
    toggleDrillCampHero,
    resetHeroLevel,
    refillStamina,
    runIntelMission,
    claimAllIntelMissions,
    refreshArenaOpponents,
    challengeArenaOpponent,
    buyArenaShopItem,
    supportAllianceBanner,
    setAllianceAutoJoin,
    setMealTier,
    autoAssignWorkers,
    treatSickVillagers,
    launchBearHuntRally,
    claimBearDamageChest,
    setHallOfGovernorsStage,
    claimHogChest,
    repairWall,
    setWallGarrisonHeroes,
    setWallGarrisonFormation,
    feedPet,
    breakthroughPet,
    rollPetRefine,
    resolvePetRefine,
    activatePetSkill,
    setKhitanDifficulty,
    setKhitanStrategy,
    resetKhitanRun,
    defendKhitanWaves,
    claimKhitanMilestone,
    acceptMobilizationTask,
    refreshMobilizationTask,
    completeMobilizationTask,
    claimMobilizationMilestone,
    refineTruegold,
    upgradeTruegoldSegment,
    harvestIslandEssence,
    placeOrUpgradeIslandDeco,
    claimIslandProsperityChest,
    setMysticRatio,
    challengeMysticTrial,
    attackSwordlandBuilding,
    useSwordlandTeleport,
    useSwordlandSpeedup,
    unlockSwordlandPhase2,
    claimSwordlandMilestone,
    saveMarchPreset,
    cheerVillager,
    speedupAllBuildings,
    deliverScoutReport,
    togglePeaceShield,
    batchUpgradeHeroGear,
    maxUpgradeHeroSkills,
    upgradeHeroMultiLevel,
    halveMarchTime,
    recallMarch,
    toggleSound,
    resetGame,
  };
}
