import React, { useEffect, useRef, useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { BottomNav } from './components/BottomNav';
import { TownView, type UnifiedCombatMode } from './components/TownView';
import { BuildingModal } from './components/BuildingModal';
import { ConquestView } from './components/ConquestView';
import { HeroesView } from './components/HeroesView';
import { WorldMapView } from './components/WorldMapView';
import { EventsModal } from './components/EventsModal';
import { MailModal } from './components/MailModal';
import { DecreeModal } from './components/DecreeModal';
import { QuestModal } from './components/QuestModal';
import { ChatDrawer } from './components/ChatDrawer';
import { TavernModal } from './components/TavernModal';
import { TrainingModal } from './components/TrainingModal';
import { AcademyModal } from './components/AcademyModal';
import { HospitalModal } from './components/HospitalModal';
import { SurvivorsModal } from './components/SurvivorsModal';
import { AllianceView } from './components/AllianceView';
import { BackpackView } from './components/BackpackView';
import { ShopView } from './components/ShopView';
import { GovernorProfileModal, StorehouseSupplyModal, VipModal } from './components/GovernorVipModals';
import { CastleBattleModal } from './components/CastleBattleModal';
import { SwordlandModal } from './components/SwordlandModal';
import { EmbassyModal } from './components/EmbassyModal';
import { PetModal } from './components/PetModal';
import { TruegoldModal } from './components/TruegoldModal';
import { IslandModal } from './components/IslandModal';
import { GarrisonModal } from './components/GarrisonModal';
import { FacilityOverviewModal } from './components/FacilityOverviewModal';
import { RankingsModal } from './components/RankingsModal';
import { useGameState } from './engine/useGameState';
import { sound } from './engine/sound';
import { setSoundEnabled } from './utils/sound';
import { computeTotalPower, formatNum } from './data/gameData';
import { AssetImg } from './components/AssetImg';
import type { BuildingId, EventsModalTabId, MainTab, RankingTabId } from './types';

export default function App() {
  const game = useGameState();
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [powerBanner, setPowerBanner] = useState<{
    id: number;
    delta: number;
    displayDelta: number;
    total: number;
  } | null>(null);
  const [started, setStarted] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('town');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);
  const [combatMode, setCombatMode] = useState<UnifiedCombatMode>('standard');
  const [eventsTab, setEventsTab] = useState<EventsModalTabId | null>(null);
  const [showSupply, setShowSupply] = useState(false);
  const [showCastleBattle, setShowCastleBattle] = useState(false);
  const [showSwordland, setShowSwordland] = useState(false);
  const [showEmbassy, setShowEmbassy] = useState(false);
  const [showPets, setShowPets] = useState(false);
  const [showTruegold, setShowTruegold] = useState(false);
  const [showIsland, setShowIsland] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showVip, setShowVip] = useState(false);
  const [showMail, setShowMail] = useState(false);
  const [showDecrees, setShowDecrees] = useState(false);
  const [showQuests, setShowQuests] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showTavern, setShowTavern] = useState(false);
  const [trainingClass, setTrainingClass] = useState<'infantry' | 'archer' | 'cavalry' | null>(null);
  const [showAcademy, setShowAcademy] = useState(false);
  const [showHospital, setShowHospital] = useState(false);
  const [showSurvivors, setShowSurvivors] = useState(false);
  const [showGarrison, setShowGarrison] = useState(false);
  const [showFacilities, setShowFacilities] = useState(false);
  const [rankingsTab, setRankingsTab] = useState<RankingTabId | null>(null);

  useEffect(() => {
    sound.setEnabled(game.state.soundEnabled);
    setSoundEnabled(game.state.soundEnabled);
  }, [game.state.soundEnabled]);

  useEffect(() => {
    sound.setBgmEnabled(bgmEnabled);
  }, [bgmEnabled]);

  useEffect(() => {
    const unlockAudio = () => {
      if (game.state.soundEnabled && bgmEnabled) {
        sound.startBgm();
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [game.state.soundEnabled, bgmEnabled]);

  const totalPower = computeTotalPower(game.state);
  const prevPowerRef = useRef<number>(totalPower);
  const bannerTimerRef = useRef<number | null>(null);
  const rollRafRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevPowerRef.current;
    if (totalPower > prev && started) {
      const gained = totalPower - prev;
      sound.powerUp();
      setPowerBanner((cur) => {
        const nextDelta = (cur ? cur.delta : 0) + gained;
        const startFrom = cur ? cur.displayDelta : 0;
        const bannerId = Date.now();
        if (rollRafRef.current) cancelAnimationFrame(rollRafRef.current);
        const t0 = performance.now();
        const dur = 460;
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = Math.round(startFrom + (nextDelta - startFrom) * eased);
          setPowerBanner((b) => (b && b.id === bannerId ? { ...b, displayDelta: val } : b));
          if (p < 1) rollRafRef.current = requestAnimationFrame(step);
        };
        rollRafRef.current = requestAnimationFrame(step);
        return { id: bannerId, delta: nextDelta, displayDelta: startFrom, total: totalPower };
      });
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => setPowerBanner(null), 1800);
    }
    prevPowerRef.current = totalPower;
  }, [totalPower, started]);

  const hasSave =
    game.state.stats.upgradesDone > 0 ||
    game.state.defenseWave > 1 ||
    game.state.conquestStage > 0;

  const launchUnifiedBattle = (mode: UnifiedCombatMode) => {
    setEventsTab(null);
    setSelectedBuilding(null);
    setActiveTab('town');
    setCombatMode(mode);
  };

  return (
    <div className="w-full h-[100dvh] bg-[#241409] flex items-center justify-center overflow-hidden">
      {/* 9:16 Mobile Full-Screen Viewport */}
      <div className="relative w-full h-full sm:max-w-[450px] sm:h-[100dvh] sm:border-x-4 sm:border-[#5c3a21] sm:shadow-[0_0_60px_rgba(0,0,0,0.85)] bg-[#f4e6c8] flex flex-col overflow-hidden">
        {!started ? (
          <TitleScreen onStart={() => { setStarted(true); if (game.state.soundEnabled && bgmEnabled) sound.startBgm(); }} onResetWilderness={game.resetGame} hasSave={hasSave} />
        ) : (
          <>
            {/* Top Kingshot Wood HUD */}
            <TopHud
              state={game.state}
              bgmEnabled={bgmEnabled}
              onToggleSound={game.toggleSound}
              onToggleBgm={() => { setBgmEnabled((v) => !v); sound.tap(); }}
              onOpenEdicts={() => setShowSurvivors(true)}
              onOpenProfile={() => setShowProfile(true)}
              onOpenVip={() => setShowVip(true)}
              onOpenMail={() => setShowMail(true)}
              onOpenPets={() => setShowPets(true)}
              onOpenTruegold={() => setShowTruegold(true)}
              onOpenBag={() => setActiveTab('bag')}
              onFocusBuilding={(id) => {
                setActiveTab('town');
                setSelectedBuilding(id);
              }}
              onReset={game.resetGame}
            />

            {/* Main Play Area */}
            <main className="relative flex-1 overflow-hidden">
              {activeTab === 'town' && (
                <TownView
                  state={game.state}
                  combatMode={combatMode}
                  onChangeCombatMode={setCombatMode}
                  onSelectBuilding={setSelectedBuilding}
                  onCollectBuilding={game.collectBuilding}
                  onClaimQuest={game.claimQuest}
                  onOpenQuests={() => setShowQuests(true)}
                  onOpenEvents={(t) => setEventsTab(t || 'tiger')}
                  onOpenSupply={() => setShowSupply(true)}
                  onOpenEdicts={() => setShowDecrees(true)}
                  onOpenChat={() => { game.markChatRead(); setShowChat(true); }}
                  onUpgradeBuilding={game.startBuildingUpgrade}
                  onSpeedupBuilding={game.speedupBuilding}
                  onSwitchTab={setActiveTab}
                  onOpenTraining={(tc) => setTrainingClass(tc)}
                  onOpenAcademy={() => setShowAcademy(true)}
                  onOpenTavern={() => setShowTavern(true)}
                  onOpenHospital={() => setShowHospital(true)}
                  onOpenFacilities={() => setShowFacilities(true)}
                  onOpenGarrison={() => setShowGarrison(true)}
                  onOpenEmbassy={() => setShowEmbassy(true)}
                  onOpenPets={() => setShowPets(true)}
                  onOpenTruegold={() => setShowTruegold(true)}
                  onOpenIsland={() => setShowIsland(true)}
                  onWaveVictory={game.recordWaveVictory}
                  onTigerFinish={game.attackTigerBoss}
                  onWaeguVictory={game.recordWaeguVictory}
                  onChangeAtmosphere={game.setTownAtmosphere}
                  onCheerVillager={game.cheerVillager}
                  onSpeedupAllBuildings={game.speedupAllBuildings}
                  onHealAllTroops={game.healAllTroops}
                />
              )}

              {activeTab === 'world' && (
                <WorldMapView
                  state={game.state}
                  onDispatchMarch={game.dispatchMarch}
                  onSpeedupMarch={game.speedupMarch}
                  onHalveMarch={game.halveMarchTime}
                  onRecallMarch={game.recallMarch}
                  onMarkReportsRead={game.markMarchReportsRead}
                  onOpenCastleBattle={() => setShowCastleBattle(true)}
                  onOpenSwordland={() => setShowSwordland(true)}
                  onSaveMarchPreset={game.saveMarchPreset}
                  onOpenPets={() => setShowPets(true)}
                  onExpandZone={game.expandWorldZone}
                  onRefillStamina={game.refillStamina}
                  onRunIntelMission={game.runIntelMission}
                  onClaimAllIntel={game.claimAllIntelMissions}
                  onDeliverScoutReport={game.deliverScoutReport}
                  onTogglePeaceShield={game.togglePeaceShield}
                  onOpenMail={() => setShowMail(true)}
                />
              )}

              {activeTab === 'conquest' && (
                <ConquestView
                  state={game.state}
                  onToggleSquad={game.toggleSquadHero}
                  onSetSquadSlot={game.setSquadSlot}
                  onStageWin={game.recordConquestVictory}
                  onArenaWin={game.recordArenaVictory}
                  onClaimIdle={game.claimConquestIdle}
                  onRefreshArenaOpponents={game.refreshArenaOpponents}
                  onChallengeArenaOpponent={game.challengeArenaOpponent}
                  onBuyArenaShopItem={game.buyArenaShopItem}
                  onSetMysticRatio={game.setMysticRatio}
                  onChallengeMysticTrial={game.challengeMysticTrial}
                  onNavigateToHeroes={() => setActiveTab('heroes')}
                />
              )}

              {activeTab === 'heroes' && (
                <HeroesView
                  state={game.state}
                  onUpgradeHero={game.upgradeHero}
                  onUpgradeHeroMultiLevel={game.upgradeHeroMultiLevel}
                  onUpgradeHeroSkill={game.upgradeHeroSkill}
                  onUpgradeHeroGearSlot={game.upgradeHeroGearSlot}
                  onUpgradeExclusiveWeapon={game.upgradeHeroExclusiveWeapon}
                  onUpgradeStarSegment={game.upgradeHeroStarSegment}
                  onToggleDrillCamp={game.toggleDrillCampHero}
                  onResetHeroLevel={game.resetHeroLevel}
                  onOpenTavern={() => setShowTavern(true)}
                  onOpenPets={() => setShowPets(true)}
                  onBatchUpgradeGear={game.batchUpgradeHeroGear}
                  onMaxUpgradeSkills={game.maxUpgradeHeroSkills}
                />
              )}

              {activeTab === 'bag' && (
                <BackpackView state={game.state} onUseItem={game.useBagItem} onOpenAllResourceChests={game.openAllResourceChests} />
              )}

              {activeTab === 'alliance' && (
                <AllianceView
                  state={game.state}
                  onAction={game.allianceAction}
                  onDonateTech={game.donateAllianceTech}
                  onSupportBanner={game.supportAllianceBanner}
                  onSetAutoJoin={game.setAllianceAutoJoin}
                  onOpenRankings={() => setRankingsTab('alliance')}
                  onOpenEmbassy={() => setShowEmbassy(true)}
                />
              )}

              {activeTab === 'shop' && (
                <ShopView
                  state={game.state}
                  onBuy={game.buyShopItem}
                  onSpendMysteryRefresh={game.spendMysteryRefresh}
                  onShowToast={game.showToast}
                />
              )}
            </main>

            {/* Bottom 6-Button Kingshot Wood Navigation */}
            <BottomNav
              activeTab={activeTab}
              onChange={setActiveTab}
              badges={{
                world: game.state.marchReports.filter((r) => !r.read).length,
                bag: Object.values(game.state.bag).reduce((a, b) => a + b, 0) > 10 ? 1 : 0,
                heroes: Object.values(game.state.heroes).filter((h) => h.unlocked && h.shards >= h.stars * 10).length,
                alliance: game.state.alliance.helpsAvailable,
              }}
            />

            {/* Building Detail Modal */}
            {selectedBuilding && (
              <BuildingModal
                buildingId={selectedBuilding}
                state={game.state}
                onClose={() => setSelectedBuilding(null)}
                onUpgrade={game.startBuildingUpgrade}
                onTopUpResources={game.topUpResourcesFromBag}
                onSpeedup={game.speedupBuilding}
                onAssignWorker={game.assignWorker}
                onTrainTroops={game.trainTroops}
                onPromoteTroop={game.promoteTroopTier}
                onHealAll={game.healAllTroops}
                onStartResearch={game.startResearch}
                onIssueEdict={game.issueEdict}
                onOpenDecrees={() => setShowDecrees(true)}
                onRecruit={game.recruitHeroes}
                onStartDefense={() => launchUnifiedBattle('boss')}
                onOpenTraining={(tc) => {
                  setSelectedBuilding(null);
                  setTrainingClass(tc);
                }}
                onOpenAcademy={() => {
                  setSelectedBuilding(null);
                  setShowAcademy(true);
                }}
                onOpenTavern={() => {
                  setSelectedBuilding(null);
                  setShowTavern(true);
                }}
                onOpenHospital={() => {
                  setSelectedBuilding(null);
                  setShowHospital(true);
                }}
                onOpenGarrison={() => {
                  setSelectedBuilding(null);
                  setShowGarrison(true);
                }}
              />
            )}

            {/* v13 Kingshot Event Center Modal (대호 / 왜구 / 7일 성장의 길) */}
            {eventsTab && (
              <EventsModal
                state={game.state}
                initialTab={eventsTab}
                onClose={() => setEventsTab(null)}
                onLaunchBearRally={game.launchBearHuntRally}
                onClaimBearChest={game.claimBearDamageChest}
                onSetHogStage={game.setHallOfGovernorsStage}
                onClaimHogChest={game.claimHogChest}
                onStartTigerDefense={() => launchUnifiedBattle('tiger')}
                onRecordWaegu={game.recordWaeguVictory}
                onStartWaeguDefense={() => launchUnifiedBattle('waegu')}
                onClaimMilestone={game.claimEventMilestone}
                onSetKhitanDifficulty={game.setKhitanDifficulty}
                onSetKhitanStrategy={game.setKhitanStrategy}
                onDefendKhitanWaves={game.defendKhitanWaves}
                onResetKhitanRun={game.resetKhitanRun}
                onClaimKhitanMilestone={game.claimKhitanMilestone}
                onAcceptMobilizationTask={game.acceptMobilizationTask}
                onRefreshMobilizationTask={game.refreshMobilizationTask}
                onCompleteMobilizationTask={game.completeMobilizationTask}
                onClaimMobilizationMilestone={game.claimMobilizationMilestone}
                onSpinRoulette={game.spinHeroRoulette}
                onClaimRouletteChest={game.claimRouletteBonusChest}
                onOpenCastleBattle={() => {
                  setEventsTab(null);
                  setShowCastleBattle(true);
                }}
                onOpenSwordland={() => {
                  setEventsTab(null);
                  setShowSwordland(true);
                }}
              />
            )}

            {/* v13 Kingshot Mail & Battle Reports Drawer (서신함 · 전투 보고서) */}
            {/* Kingshot 5 Governor Decrees Modal (영지 교서) */}
            {showDecrees && (
              <DecreeModal
                state={game.state}
                onClose={() => setShowDecrees(false)}
                onIssueEdict={game.issueEdict}
              />
            )}

            {/* Kingshot 3-Tab Quest Ledger Modal (임무 장부) */}
            {showQuests && (
              <QuestModal
                state={game.state}
                onClose={() => setShowQuests(false)}
                onClaimChapterQuest={game.claimQuest}
                onClaimChapterChest={game.claimChapterChest}
                onClaimDailyTask={game.claimDailyTask}
                onClaimDailyActivityChest={game.claimDailyActivityChest}
                onClaimGrowthQuest={game.claimGrowthQuest}
                onClaimAllGrowthQuests={game.claimAllGrowthQuests}
                onNavigate={(target) => {
                  setShowQuests(false);
                  if (target.openModal === 'tavern') {
                    setActiveTab('town');
                    setShowTavern(true);
                  } else if (target.openModal === 'training') {
                    setActiveTab('town');
                    setTrainingClass('infantry');
                  } else if (target.openModal === 'academy') {
                    setActiveTab('town');
                    setShowAcademy(true);
                  } else if (target.openModal === 'intel') {
                    setActiveTab('world');
                  } else if (target.focusTab) {
                    setActiveTab(target.focusTab);
                  } else if (target.focusBuilding) {
                    setActiveTab('town');
                    setSelectedBuilding(target.focusBuilding);
                  }
                }}
              />
            )}

            {showMail && (
              <MailModal
                state={game.state}
                onClose={() => setShowMail(false)}
                onMarkRead={game.markMailRead}
                onClaimMail={game.claimMail}
                onMarkAllRead={game.markAllMailsRead}
                onClaimAll={game.claimAllMails}
              />
            )}

            {/* v14 Kingshot Hero Tavern Gacha Modal (객관 모집) */}
            {showTavern && (
              <TavernModal
                state={game.state}
                onClose={() => setShowTavern(false)}
                onRecruit={game.recruitHeroes}
              />
            )}

            {/* v14 Kingshot Troop Training Modal (병사 훈련 T1~T5) */}
            {trainingClass && (
              <TrainingModal
                state={game.state}
                initialClass={trainingClass}
                onClose={() => setTrainingClass(null)}
                onTrain={game.trainTroops}
                onSpeedupTraining={game.speedupTraining}
              />
            )}

            {/* v14 Kingshot Academy 3-Tree Visual Tech Graph (국자감 연구) */}
            {showAcademy && (
              <AcademyModal
                state={game.state}
                onClose={() => setShowAcademy(false)}
                onStartResearch={game.startResearch}
                onSpeedupResearch={game.speedupResearch}
              />
            )}

            {/* v15 Kingshot Survivors & Cookhouse Modal (영지 백성 관리 & 취사장) */}
            {showSurvivors && (
              <SurvivorsModal
                state={game.state}
                onClose={() => setShowSurvivors(false)}
                onSetMealTier={game.setMealTier}
                onAssignWorker={game.assignWorker}
                onAutoAssign={game.autoAssignWorkers}
                onTreatSick={game.treatSickVillagers}
                onOpenEdicts={() => setShowDecrees(true)}
                onOpenHospital={() => setShowHospital(true)}
              />
            )}

            {/* v14 Kingshot Hospital Healing Modal (혜민국 치료) */}
            {showHospital && (
              <HospitalModal
                state={game.state}
                onClose={() => setShowHospital(false)}
                onHealTroops={game.healAllTroops}
                onRequestAllianceHelp={game.requestAllianceHealHelp}
              />
            )}

            {/* v13 Kingshot Non-Intrusive Collapsible World/Alliance Chat (대화창) */}
            {showChat && (
              <ChatDrawer
                state={game.state}
                onClose={() => setShowChat(false)}
                onSendMessage={game.sendChatMessage}
                onJoinRally={game.joinChatRally}
              />
            )}

            {/* Castle Battle & KvK Modal */}
            {showSwordland && (
              <SwordlandModal
                state={game.state}
                onClose={() => setShowSwordland(false)}
                onAttackBuilding={game.attackSwordlandBuilding}
                onUseTeleport={game.useSwordlandTeleport}
                onUseSpeedup={game.useSwordlandSpeedup}
                onUnlockPhase2={game.unlockSwordlandPhase2}
                onClaimMilestone={game.claimSwordlandMilestone}
              />
            )}

            {showCastleBattle && (
              <CastleBattleModal
                state={game.state}
                onClose={() => setShowCastleBattle(false)}
                onAttackTarget={game.attackCastleBattle}
                onAttackSanctuary={game.attackSanctuary}
                onClaimRoyalOffice={game.claimRoyalOffice}
                onClaimCastleChest={game.claimCastleChest}
                onClaimKvkReward={game.claimKvkReward}
                onJumpToManwoldae={() => {
                  setShowCastleBattle(false);
                  setActiveTab('world');
                  window.setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('goryeo:world-jump-manwoldae'));
                  }, 60);
                }}
              />
            )}

            {/* v24 Truegold Crucible & 5-Segment Upgrade Modal (진금 승급 · 도가니) */}
            {showTruegold && (
              <TruegoldModal
                state={game.state}
                onClose={() => setShowTruegold(false)}
                onRefineTruegold={game.refineTruegold}
                onUpgradeSegment={game.upgradeTruegoldSegment}
              />
            )}

            {/* v24 Goryeo Island Garden Modal (고려 별서 · 정원 꾸미기) */}
            {showIsland && (
              <IslandModal
                state={game.state}
                onClose={() => setShowIsland(false)}
                onHarvestEssence={game.harvestIslandEssence}
                onPlaceOrUpgradeDeco={game.placeOrUpgradeIslandDeco}
                onClaimProsperityChest={game.claimIslandProsperityChest}
              />
            )}

            {/* v23 Royal Hunting Grounds & Spirit Beasts Modal (왕실 수렵장 · 영수) */}
            {showPets && (
              <PetModal
                state={game.state}
                onClose={() => setShowPets(false)}
                onFeedPet={game.feedPet}
                onBreakthroughPet={game.breakthroughPet}
                onRollRefine={game.rollPetRefine}
                onResolveRefine={game.resolvePetRefine}
                onActivateSkill={game.activatePetSkill}
              />
            )}

            {/* v22 Embassy Modal (사신관 · 연맹 도움 · 지원군 주둔) */}
            {showEmbassy && (
              <EmbassyModal
                state={game.state}
                onClose={() => setShowEmbassy(false)}
                onHelpAll={game.embassyHelpAll}
                onHelpOne={game.embassyHelpOne}
                onRequestReinforcement={game.embassyRequestReinforcement}
                onSendBackReinforcement={game.embassySendBackReinforcement}
              />
            )}

            {/* Governor Profile Modal (성주 프로필) */}
            {showProfile && (
              <GovernorProfileModal
                state={game.state}
                onClose={() => setShowProfile(false)}
                onUpgradeGear={game.upgradeGovernorGear}
                onUpgradeCharm={game.upgradeGovernorCharm}
                onOpenVip={() => {
                  setShowProfile(false);
                  setShowVip(true);
                }}
                onOpenRankings={() => {
                  setShowProfile(false);
                  setRankingsTab('power');
                }}
                onOpenTruegold={() => {
                  setShowProfile(false);
                  setShowTruegold(true);
                }}
                onClaimDailySupply={game.claimVipDailyChest}
                onUnlockOrEquipCastleSkin={game.unlockOrEquipCastleSkin}
              />
            )}

            {/* v18 Wall Garrison Modal (방벽 주둔) */}
            {showGarrison && (
              <GarrisonModal
                state={game.state}
                onClose={() => setShowGarrison(false)}
                onRepairWall={game.repairWall}
                onSetHeroes={game.setWallGarrisonHeroes}
                onSetFormation={game.setWallGarrisonFormation}
              />
            )}

            {/* v18 Facility Overview & Builder Queue Modal (영지 시설 일람) */}
            {showFacilities && (
              <FacilityOverviewModal
                state={game.state}
                onClose={() => setShowFacilities(false)}
                onUpgradeBuilding={game.startBuildingUpgrade}
                onSpeedupBuilding={game.speedupBuilding}
                onOpenBuilding={(bid) => setSelectedBuilding(bid)}
                onOpenGarrison={() => setShowGarrison(true)}
                onOpenEmbassy={() => {
                  setShowFacilities(false);
                  setShowEmbassy(true);
                }}
                onOpenPets={() => {
                  setShowFacilities(false);
                  setShowPets(true);
                }}
                onOpenTruegold={() => {
                  setShowFacilities(false);
                  setShowTruegold(true);
                }}
              />
            )}

            {/* v18 4-Tab Rankings Modal (개경 순위표) */}
            {rankingsTab && (
              <RankingsModal
                state={game.state}
                initialTab={rankingsTab}
                onClose={() => setRankingsTab(null)}
              />
            )}

            {/* VIP 1~12 Modal */}
            {showSupply && (
              <StorehouseSupplyModal
                state={game.state}
                onClose={() => setShowSupply(false)}
                onClaimSupply={game.claimStorehouseSupply}
              />
            )}

            {showVip && (
              <VipModal
                state={game.state}
                onClose={() => setShowVip(false)}
                onClaimDailyChest={game.claimVipDailyChest}
                onClaimVipPoints={game.claimVipPoints}
              />
            )}
          </>
        )}

        {/* Kingshot Signature Animated +전투력 (Power-Up) Banner — Compact Safe Top Offset */}
        {powerBanner && (
          <div
            key={powerBanner.id}
            className="pointer-events-none absolute top-[6px] left-1/2 z-[65] animate-power-banner"
          >
            <div className="relative overflow-hidden flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-b from-[#6e3a0f] via-[#4a2308] to-[#2e1404] border-2 border-[#ffd95e] shadow-[0_4px_14px_rgba(0,0,0,0.55)]">
              <div className="pointer-events-none absolute inset-0 animate-shimmer opacity-50" />
              <AssetImg
                assetKey="icon_power"
                alt="전투력 상승"
                className="relative z-10 w-5 h-5 object-contain shrink-0"
              />
              <span className="relative z-10 text-[10.5px] font-black text-[#ffe7a3] game-outline-sm whitespace-nowrap">
                전투력 상승
              </span>
              <span className="relative z-10 text-[12.5px] font-black text-[#7bf28a] game-outline-sm tabular-nums whitespace-nowrap">
                +{formatNum(powerBanner.displayDelta)}
              </span>
              <span className="relative z-10 text-[9.5px] font-bold text-[#ffd95e]/90 game-outline-sm tabular-nums whitespace-nowrap">
                ({formatNum(powerBanner.total)})
              </span>
            </div>
          </div>
        )}

        {/* Kingshot Warm Wood Toast Notification — Safe Offset, Never Overlaps Power Banner or Modal Headers */}
        {game.toast && (
          <div
            className={[
              'pointer-events-none absolute left-1/2 -translate-x-1/2 z-[65] px-3.5 py-1.5 rounded-full ks-wood-bar border-2 border-[#ffd95e] text-[11px] font-black text-[#fff4d4] game-outline-sm shadow-xl whitespace-nowrap max-w-[90%] truncate animate-fade-up transition-all',
              activeTab === 'world' ? 'bottom-[264px]' : activeTab === 'town' ? 'bottom-[196px]' : 'bottom-[86px]',
            ].join(' ')}
          >
            {game.toast}
          </div>
        )}
      </div>
    </div>
  );
}
