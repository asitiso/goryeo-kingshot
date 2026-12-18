import React, { useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { BottomNav } from './components/BottomNav';
import { TownView, type UnifiedCombatMode } from './components/TownView';
import { BuildingModal } from './components/BuildingModal';
import { ConquestView } from './components/ConquestView';
import { HeroesView } from './components/HeroesView';
import { WorldMapView } from './components/WorldMapView';
import {
  AllianceView,
  BagView,
  EventsModal,
  ShopView,
} from './components/BagShopAllianceEvents';
import { CastleBattleModal } from './components/CastleBattleModal';
import { GuidedOnboarding } from './components/GuidedOnboarding';
import { useGameState } from './engine/useGameState';
import type { BuildingId, MainTab } from './types';

export default function App() {
  const game = useGameState();
  const [started, setStarted] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('town');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);
  const [combatMode, setCombatMode] = useState<UnifiedCombatMode>('standard');
  const [eventsTab, setEventsTab] = useState<'tiger' | 'waegu' | 'login' | 'calendar' | null>(null);
  const [showCastleBattle, setShowCastleBattle] = useState(false);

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
          <TitleScreen onStart={() => setStarted(true)} hasSave={hasSave} />
        ) : (
          <>
            {/* Top Kingshot Wood HUD */}
            <TopHud
              state={game.state}
              onToggleSound={game.toggleSound}
              onOpenEdicts={() => setSelectedBuilding('gwana')}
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
                  onOpenEvents={(t) => setEventsTab(t || 'tiger')}
                  onOpenEdicts={() => setSelectedBuilding('gwana')}
                  onSpeedupBuilding={game.speedupBuilding}
                  onSwitchTab={setActiveTab}
                  onWaveVictory={game.recordWaveVictory}
                  onTigerFinish={game.attackTigerBoss}
                  onWaeguVictory={game.recordWaeguVictory}
                />
              )}

              {activeTab === 'world' && (
                <WorldMapView
                  state={game.state}
                  onDispatchMarch={game.dispatchMarch}
                  onMarkReportsRead={game.markMarchReportsRead}
                  onOpenCastleBattle={() => setShowCastleBattle(true)}
                  onExpandZone={game.expandWorldZone}
                />
              )}

              {activeTab === 'conquest' && (
                <ConquestView
                  state={game.state}
                  onToggleSquad={game.toggleSquadHero}
                  onStageWin={game.recordConquestVictory}
                  onArenaWin={game.recordArenaVictory}
                />
              )}

              {activeTab === 'heroes' && (
                <HeroesView
                  state={game.state}
                  onUpgradeHero={game.upgradeHero}
                  onOpenTavern={() => {
                    setActiveTab('town');
                    setSelectedBuilding('gaekgwan');
                  }}
                />
              )}

              {activeTab === 'bag' && (
                <BagView state={game.state} onUseItem={game.useBagItem} />
              )}

              {activeTab === 'alliance' && (
                <AllianceView
                  state={game.state}
                  onAction={game.allianceAction}
                />
              )}

              {activeTab === 'shop' && (
                <ShopView state={game.state} onBuy={game.buyShopItem} />
              )}
            </main>

            {/* Compact Guided Onboarding */}
            <GuidedOnboarding
              state={game.state}
              activeTab={activeTab}
              onSelectBuilding={setSelectedBuilding}
              onStartDefense={() => launchUnifiedBattle('boss')}
              onSwitchTab={setActiveTab}
            />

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
                onSpeedup={game.speedupBuilding}
                onAssignWorker={game.assignWorker}
                onTrainTroops={game.trainTroops}
                onPromoteTroop={game.promoteTroopTier}
                onHealAll={game.healAllTroops}
                onStartResearch={game.startResearch}
                onIssueEdict={game.issueEdict}
                onRecruit={game.recruitHeroes}
                onStartDefense={() => launchUnifiedBattle('boss')}
              />
            )}

            {/* Events Modal — launches Tiger & Waegu right onto the unified Town Gate! */}
            {eventsTab && (
              <EventsModal
                state={game.state}
                initialTab={eventsTab}
                onClose={() => setEventsTab(null)}
                onAttackTiger={game.attackTigerBoss}
                onStartTigerDefense={() => launchUnifiedBattle('tiger')}
                onStartWaeguDefense={() => launchUnifiedBattle('waegu')}
                onClaimLogin={game.claimLoginDay}
                onOpenCastleBattle={() => setShowCastleBattle(true)}
                onOpenAlliance={() => setActiveTab('alliance')}
              />
            )}

            {/* Castle Battle & KvK Modal */}
            {showCastleBattle && (
              <CastleBattleModal
                state={game.state}
                onClose={() => setShowCastleBattle(false)}
                onAttackTarget={game.attackCastleBattle}
                onClaimKvkReward={game.claimKvkReward}
              />
            )}
          </>
        )}

        {/* Kingshot Warm Wood Toast Notification */}
        {game.toast && (
          <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full ks-wood-bar border-2 border-[#ffd95e] text-xs font-black text-[#fff4d4] game-outline-sm shadow-2xl whitespace-nowrap animate-fade-up">
            {game.toast}
          </div>
        )}
      </div>
    </div>
  );
}
