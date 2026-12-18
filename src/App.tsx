import React, { useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { BottomNav } from './components/BottomNav';
import { TownView } from './components/TownView';
import { BuildingModal } from './components/BuildingModal';
import { WaveDefenseCanvas, type DefenseMode } from './components/WaveDefenseCanvas';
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
  const [defenseMode, setDefenseMode] = useState<DefenseMode | null>(null);
  const [eventsTab, setEventsTab] = useState<'tiger' | 'waegu' | 'login' | 'calendar' | null>(null);
  const [showCastleBattle, setShowCastleBattle] = useState(false);

  const hasSave =
    game.state.stats.upgradesDone > 0 ||
    game.state.defenseWave > 1 ||
    game.state.conquestStage > 0;

  return (
    <div className="w-full h-[100dvh] bg-[#080605] flex items-center justify-center overflow-hidden">
      {/* 9:16 Mobile Full-Screen Viewport (Edge-to-edge on phone, sleek centered mobile frame on desktop) */}
      <div className="relative w-full h-full sm:max-w-[450px] sm:h-[100dvh] sm:border-x sm:border-[#d6a954]/30 sm:shadow-[0_0_60px_rgba(0,0,0,0.95)] bg-[#110e0b] flex flex-col overflow-hidden">
        {!started ? (
          <TitleScreen onStart={() => setStarted(true)} hasSave={hasSave} />
        ) : (
          <>
            {/* Top Kingshot HUD */}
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
                  onSelectBuilding={setSelectedBuilding}
                  onCollectBuilding={game.collectBuilding}
                  onStartDefense={() => setDefenseMode('standard')}
                  onClaimQuest={game.claimQuest}
                  onOpenEvents={(t) => setEventsTab(t || 'tiger')}
                  onOpenEdicts={() => setSelectedBuilding('gwana')}
                  onSpeedupBuilding={game.speedupBuilding}
                  onSwitchTab={setActiveTab}
                />
              )}

              {activeTab === 'world' && (
                <WorldMapView
                  state={game.state}
                  onDispatchMarch={game.dispatchMarch}
                  onMarkReportsRead={game.markMarchReportsRead}
                  onOpenCastleBattle={() => setShowCastleBattle(true)}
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

              {activeTab === 'shop' && (
                <ShopView state={game.state} onBuy={game.buyShopItem} />
              )}

              {activeTab === 'alliance' && (
                <AllianceView state={game.state} onAction={game.allianceAction} />
              )}
            </main>

            {/* Kingshot-Style Guided Onboarding Banner */}
            <GuidedOnboarding
              state={game.state}
              onNavigateTab={(t) => setActiveTab(t)}
              onOpenBuilding={(id) => setSelectedBuilding(id)}
              onStartDefense={() => setDefenseMode('standard')}
            />

            {/* Bottom 6-Button Kingshot Navigation */}
            <BottomNav
              activeTab={activeTab}
              onSelectTab={(tab) => {
                setSelectedBuilding(null);
                setActiveTab(tab);
              }}
              state={game.state}
            />

            {/* Building Detail / Edicts / Training / Tech / Gacha Modal */}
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
                onStartDefense={() => setDefenseMode('standard')}
              />
            )}

            {/* Real-Time 60fps Town Wall Wave Defense / Tiger Hunt / Waegu Defense Canvas */}
            {defenseMode && (
              <WaveDefenseCanvas
                state={game.state}
                mode={defenseMode}
                onClose={() => setDefenseMode(null)}
                onVictory={game.recordWaveVictory}
                onTigerFinish={game.attackTigerBoss}
                onWaeguVictory={game.recordWaeguVictory}
              />
            )}

            {/* Events Modal (호랑이 사냥 / 왜구의 보복 / 7일 출석) */}
            {eventsTab && (
              <EventsModal
                state={game.state}
                initialTab={eventsTab}
                onClose={() => setEventsTab(null)}
                onAttackTiger={game.attackTigerBoss}
                onStartTigerDefense={() => setDefenseMode('tiger')}
                onStartWaeguDefense={() => setDefenseMode('waegu')}
                onClaimLogin={game.claimLoginDay}
                onOpenCastleBattle={() => setShowCastleBattle(true)}
                onOpenAlliance={() => setActiveTab('alliance')}
              />
            )}

            {/* Castle Battle (개경 왕성 쟁탈전) & KvK (양계 대전쟁) Modal */}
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

        {/* Toast Notification */}
        {game.toast && (
          <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-black/90 border border-[#f0c96e] text-xs font-extrabold text-[#ffe6a3] shadow-2xl whitespace-nowrap animate-fade-up">
            {game.toast}
          </div>
        )}
      </div>
    </div>
  );
}
