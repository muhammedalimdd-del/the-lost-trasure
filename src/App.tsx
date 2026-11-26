/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { BaseCampModal } from './components/BaseCampModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MultiplayerModal } from './components/MultiplayerModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { OutcomeModal } from './components/OutcomeModal';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryChronicleModal } from './components/StoryChronicleModal';
import { KEY_ART_PATH, TitleScreen } from './components/TitleScreen';
import { TemplePuzzleModal } from './components/TemplePuzzleModal';
import { WorldMapModal } from './components/WorldMapModal';
import { DarkJungleEngine } from './game/DarkJungleEngine';
import {
  BOAT_INITIAL_POS,
  DEFAULT_INITIAL_WAYPOINT,
  JEEP_INITIAL_POS,
  OPEN_WORLD_SPAWN,
} from './game/openWorld';
import {
  buildInventoryItems,
  buildMissionObjectives,
  DEFAULT_SETTINGS,
  getTerrainHeight,
  parseSaveData,
  SAVE_STORAGE_KEY,
  serializeSaveData,
  SETTINGS_STORAGE_KEY,
} from './game/rules';
import {
  AchievementId,
  ActiveModal,
  GameScreen,
  GameSettings,
  GpsWaypoint,
  HudSnapshot,
  NpcId,
  RunOutcomeSnapshot,
  SaveProgressData,
  SquadRoleId,
  WeatherType,
  WorldId,
} from './game/types';
import { getWorldById } from './game/worlds';

const LOADING_TIPS = [
  'Tip: Board the Overland 4x4 Jeep at Base Camp (press E) to travel long roads between Dark Jungle, Lost Desert, Forgotten City, and Frozen Mountain.',
  'Tip: Head west to Emerald Cove Dock and board the Expedition Boat (E) to cross the turquoise ocean to Mystery Island.',
  'Tip: Press M at any time to open the full Open-World Map and place a live GPS Waypoint anywhere across the six connected regions.',
  'Tip: Piece together 18 Ancient Clues (press J) across all six regions to uncover the Last King’s secret inside the Treasure Kingdom.',
];

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const isTouch =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(pointer: coarse)').matches;
      return { ...DEFAULT_SETTINGS, showTouchControls: Boolean(isTouch) };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function loadSavedProgress(): SaveProgressData | null {
  try {
    return parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function createInitialHud(
  worldId: WorldId = 'dark_jungle',
  discoveredClueIds: string[] = [],
  twistRevealed = false,
  unlockedAchievements: AchievementId[] = []
): HudSnapshot {
  const world = getWorldById(worldId);
  const initialProgress = {
    hasExploredJungle: false,
    collectedClueIds: [],
    hasDiscoveredTemple: false,
    puzzleSolved: false,
    hasReachedChamber: false,
    missionCompleted: false,
  };
  return {
    worldId: world.id,
    worldOrder: world.order,
    worldName: world.name,
    missionName: world.missionName,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    oxygen: 100,
    maxOxygen: 100,
    isUnderwater: false,
    waterDepth: 0,
    playerX: OPEN_WORLD_SPAWN.x,
    playerY: getTerrainHeight(OPEN_WORLD_SPAWN.x, OPEN_WORLD_SPAWN.z, world.id),
    playerZ: OPEN_WORLD_SPAWN.z,
    playerYaw: OPEN_WORLD_SPAWN.yaw,
    isSprinting: false,
    isCrouching: false,
    isAttacking: false,
    isInWater: false,
    isSwimming: false,
    isClimbing: false,
    locomotion: 'idle',
    vehicle: 'none',
    vehicleSpeedKmh: 0,
    jeepPos: { x: JEEP_INITIAL_POS.x, z: JEEP_INITIAL_POS.z },
    boatPos: { x: BOAT_INITIAL_POS.x, z: BOAT_INITIAL_POS.z },
    jeepUpgraded: false,
    boatUpgraded: false,
    activeWaypoint: DEFAULT_INITIAL_WAYPOINT,
    waypointDistance: 170,
    waypointBearingRad: 0,
    discoveredLocationIds: ['loc_jungle_camp'],
    completedWorldIds: [],
    solvedTempleIds: [],
    relicGold: 120,
    equippedGear: 'runic_blade',
    ownedGear: ['runic_blade'],
    selectedRole: 'scout',
    collectedArtifactIds: [],
    storedArtifactIds: [],
    solvedMysteryIds: [],
    completedVillageQuestIds: [],
    secretEndingUnlocked: false,
    activeWorldEvent: null,
    activeTeamPing: null,
    cinemaMode: false,
    zoneName: world.zoneLabels.spawn,
    collectedClueIds: [],
    discoveredClueIds,
    twistRevealed,
    hasExploredJungle: false,
    hasDiscoveredTemple: false,
    puzzleSolved: false,
    hasReachedChamber: false,
    missionCompleted: false,
    objectives: buildMissionObjectives(initialProgress, world.id),
    inventory: buildInventoryItems(initialProgress, world.id),
    prompt: null,
    monsterName: world.monsterName,
    monsterHealth: world.monsterProfile.maxHealth,
    monsterMaxHealth: world.monsterProfile.maxHealth,
    monsterState: 'patrol',
    monsterDistance: 145,
    monsterVisible: false,
    guardiansDefeated: 0,
    damageTaken: 0,
    elapsedSeconds: 0,
    minimapEntities: [],
    statusBanner: null,
    timeOfDay: 10.4,
    timePhase: 'Morning',
    weather: 'clear',
    sideQuest: {
      accepted: false,
      completed: false,
      urnsBroken: 0,
      targetUrns: 3,
    },
    unlockedAchievements,
    achievementToast: null,
  };
}

export default function App() {
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const autostart = searchParams?.get('autostart') === '1';

  const initialSave = loadSavedProgress();

  const [screen, setScreen] = useState<GameScreen>(autostart ? 'playing' : 'title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [activePuzzleRegionId, setActivePuzzleRegionId] = useState<WorldId>('dark_jungle');
  const [activeNpcId, setActiveNpcId] = useState<NpcId>('elena_vance');
  const [selectedRole, setSelectedRole] = useState<SquadRoleId>(
    () => initialSave?.selectedRole ?? 'scout'
  );
  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [savedGame, setSavedGame] = useState<SaveProgressData | null>(() => initialSave);
  const [completedWorldIds, setCompletedWorldIds] = useState<WorldId[]>(
    () => initialSave?.completedWorldIds ?? []
  );
  const [discoveredClueIds, setDiscoveredClueIds] = useState<string[]>(
    () => initialSave?.discoveredClueIds ?? []
  );
  const [twistUnlocked, setTwistUnlocked] = useState<boolean>(
    () => Boolean(initialSave?.twistRevealed)
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<AchievementId[]>(
    () => initialSave?.unlockedAchievements ?? []
  );
  const [hud, setHud] = useState<HudSnapshot>(() =>
    createInitialHud(
      'dark_jungle',
      initialSave?.discoveredClueIds ?? [],
      Boolean(initialSave?.twistRevealed),
      initialSave?.unlockedAchievements ?? []
    )
  );
  const [outcome, setOutcome] = useState<RunOutcomeSnapshot | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingTip, setLoadingTip] = useState(LOADING_TIPS[0]);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DarkJungleEngine | null>(null);
  const loadingTimerRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Keep latest callbacks in refs so the Three.js engine mounts exactly ONCE
  const callbacksRef = useRef({
    onHudUpdate: (snap: HudSnapshot) => {
      setHud(snap);
      if (snap.discoveredClueIds.length > 0) {
        setDiscoveredClueIds((prev) =>
          snap.discoveredClueIds.length > prev.length ? snap.discoveredClueIds : prev
        );
      }
      if (snap.completedWorldIds.length > 0) {
        setCompletedWorldIds((prev) =>
          snap.completedWorldIds.length > prev.length ? snap.completedWorldIds : prev
        );
      }
      if (snap.unlockedAchievements.length > 0) {
        setUnlockedAchievements((prev) =>
          snap.unlockedAchievements.length > prev.length
            ? snap.unlockedAchievements
            : prev
        );
      }
      if (snap.twistRevealed) {
        setTwistUnlocked(true);
      }
    },
    onOpenPuzzle: (regionId: WorldId) => {
      setActivePuzzleRegionId(regionId);
      setActiveModal('puzzle');
    },
    onOpenNpcDialogue: (npcId: NpcId) => {
      setActiveNpcId(npcId);
      setActiveModal('npc_dialogue');
    },
    onOpenBaseCamp: () => setActiveModal('basecamp'),
    onVictory: (res: RunOutcomeSnapshot) => {
      setOutcome(res);
      setActiveModal('none');
      setScreen('victory');
      setCompletedWorldIds((prev) =>
        prev.includes(res.worldId) ? prev : [...prev, res.worldId]
      );
      setDiscoveredClueIds((prev) =>
        Array.from(new Set([...prev, ...res.discoveredClueIds]))
      );
      if (res.twistRevealed || res.worldId === 'treasure_kingdom') {
        setTwistUnlocked(true);
      }
      try {
        const engine = engineRef.current;
        if (engine) {
          const data = engine.getSaveData();
          localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveData(data));
          setSavedGame(data);
        }
      } catch {
        // ignore storage quota issues
      }
    },
    onGameOver: (res: RunOutcomeSnapshot) => {
      setOutcome(res);
      setActiveModal('none');
      setScreen('gameover');
    },
  });

  // Sync game state to document.body.dataset.state for crisp accessibility & testing
  useEffect(() => {
    const bodyState =
      screen === 'victory' || screen === 'gameover'
        ? 'gameover'
        : screen === 'paused'
        ? 'paused'
        : screen === 'playing'
        ? 'playing'
        : 'title';
    document.body.dataset.state = bodyState;
  }, [screen]);

  // Mount Three.js seamless open-world engine ONCE for the full lifetime of the app
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new DarkJungleEngine(mount, settingsRef.current, {
      onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
      onOpenPuzzle: (regionId) => callbacksRef.current.onOpenPuzzle(regionId),
      onOpenNpcDialogue: (npcId) => callbacksRef.current.onOpenNpcDialogue(npcId),
      onOpenBaseCamp: () => callbacksRef.current.onOpenBaseCamp(),
      onVictory: (r) => callbacksRef.current.onVictory(r),
      onGameOver: (r) => callbacksRef.current.onGameOver(r),
    });
    engineRef.current = engine;

    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const weatherParam = params?.get('weather');
    const validWeather: WeatherType | null =
      weatherParam === 'clear' ||
      weatherParam === 'mist' ||
      weatherParam === 'rain' ||
      weatherParam === 'storm'
        ? weatherParam
        : null;
    const timeParamRaw = params?.get('time');
    const validTime = typeof timeParamRaw === 'string' ? parseFloat(timeParamRaw) : null;
    const cinemaParam = params?.get('cinema') === '1';
    const spawnParam = params?.get('spawn');

    if (autostart) {
      engine.loadWorld('dark_jungle', null);
      if (spawnParam) {
        engine.applyDevSpawnPreset(spawnParam);
      }
      if (validWeather || (validTime !== null && Number.isFinite(validTime))) {
        engine.setEnvironmentOverrides(validWeather, validTime);
      }
      if (cinemaParam) {
        engine.setCinemaMode(true);
      }
      engine.setPaused(false);
    } else {
      if (validWeather || (validTime !== null && Number.isFinite(validTime))) {
        engine.setEnvironmentOverrides(validWeather, validTime);
      }
      if (cinemaParam) {
        engine.setCinemaMode(true);
      }
      engine.setPaused(true);
    }

    return () => {
      if (loadingTimerRef.current !== null) {
        window.clearInterval(loadingTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [autostart]);

  // Pause/unpause engine cleanly whenever screen or modal changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const shouldSimulate = screen === 'playing' && activeModal === 'none';
    engine.setPaused(!shouldSimulate);
  }, [screen, activeModal]);

  const persistProgress = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      const data = engine.getSaveData();
      const merged: SaveProgressData = {
        ...data,
        discoveredClueIds: Array.from(new Set([...discoveredClueIds, ...data.discoveredClueIds])),
        twistRevealed: twistUnlocked || data.twistRevealed,
      };
      localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveData(merged));
      setSavedGame(merged);
      setCompletedWorldIds(merged.completedWorldIds);
      setDiscoveredClueIds(merged.discoveredClueIds);
    } catch {
      // ignore storage errors
    }
  }, [discoveredClueIds, twistUnlocked]);

  const beginExpedition = useCallback(
    (saveToLoad: SaveProgressData | null, skipLoading = false, initialWaypoint?: GpsWaypoint) => {
      if (loadingTimerRef.current !== null) {
        window.clearInterval(loadingTimerRef.current);
        loadingTimerRef.current = null;
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setActiveModal('none');
      setOutcome(null);
      engineRef.current?.loadWorld('dark_jungle', saveToLoad);
      if (initialWaypoint) {
        engineRef.current?.setGpsWaypoint(initialWaypoint);
      }

      if (skipLoading) {
        document.body.dataset.state = 'playing';
        setScreen('playing');
        engineRef.current?.setPaused(false);
        return;
      }

      // Brief cinematic open-world streaming transition
      setLoadingTip(LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)]);
      setLoadingProgress(20);
      setScreen('loading');

      let pct = 20;
      loadingTimerRef.current = window.setInterval(() => {
        pct += 28;
        if (pct >= 100) {
          if (loadingTimerRef.current !== null) {
            window.clearInterval(loadingTimerRef.current);
            loadingTimerRef.current = null;
          }
          setLoadingProgress(100);
          document.body.dataset.state = 'playing';
          setScreen('playing');
          engineRef.current?.setPaused(false);
        } else {
          setLoadingProgress(pct);
        }
      }, 140);
    },
    []
  );

  const handleNewGame = useCallback(() => {
    beginExpedition(null, false);
  }, [beginExpedition]);

  const handleContinue = useCallback(() => {
    if (!savedGame) return;
    beginExpedition(savedGame, false);
  }, [beginExpedition, savedGame]);

  const handleSetWaypoint = useCallback((wp: GpsWaypoint | null) => {
    engineRef.current?.setGpsWaypoint(wp);
    setHud((prev) => ({ ...prev, activeWaypoint: wp }));
  }, []);

  const handleTrackRegion = useCallback(
    (worldId: WorldId) => {
      const target = getWorldById(worldId);
      const wp: GpsWaypoint = {
        id: `wp_${target.id}_temple`,
        x: target.templeX,
        z: target.templeZ,
        label: `${target.name} · ${target.zoneLabels.temple}`,
        regionId: target.id,
        kind: 'temple',
      };
      if (screen === 'playing' || screen === 'paused') {
        engineRef.current?.setGpsWaypoint(wp);
        setActiveModal('none');
        setScreen('playing');
      } else {
        beginExpedition(savedGame, false, wp);
      }
    },
    [beginExpedition, savedGame, screen]
  );

  const handleRestartMission = useCallback(() => {
    beginExpedition(null, true);
  }, [beginExpedition]);

  const handleContinueExploring = useCallback(() => {
    setOutcome(null);
    setActiveModal('none');
    setScreen('playing');
    engineRef.current?.setPaused(false);
  }, []);

  const handleMainMenu = useCallback(() => {
    persistProgress();
    setActiveModal('none');
    setOutcome(null);
    setScreen('title');
  }, [persistProgress]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleClearSave = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSavedGame(null);
    setCompletedWorldIds([]);
    setDiscoveredClueIds([]);
    setUnlockedAchievements([]);
    setTwistUnlocked(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !settings.muted;
    if (!nextMuted) engineRef.current?.unlockAudio();
    handleUpdateSettings({ ...settings, muted: nextMuted });
  }, [settings, handleUpdateSettings]);

  // Global keyboard shortcuts (Esc / P pause, I inventory, J chronicle, K achievements, M open-world map)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (activeModal !== 'none') {
          e.preventDefault();
          setActiveModal('none');
          return;
        }
        if (screen === 'playing') {
          e.preventDefault();
          setScreen('paused');
        } else if (screen === 'paused') {
          e.preventDefault();
          setScreen('playing');
        }
      } else if (e.code === 'KeyP') {
        if (activeModal === 'none' && screen === 'playing') {
          e.preventDefault();
          setScreen('paused');
        } else if (activeModal === 'none' && screen === 'paused') {
          e.preventDefault();
          setScreen('playing');
        }
      } else if (e.code === 'KeyI' && screen === 'playing') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === 'KeyJ' && (screen === 'playing' || screen === 'title')) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'chronicle' ? 'none' : 'chronicle'));
      } else if (e.code === 'KeyK' && (screen === 'playing' || screen === 'title')) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'achievements' ? 'none' : 'achievements'));
      } else if (e.code === 'KeyM' && (screen === 'playing' || screen === 'title')) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'worldmap' ? 'none' : 'worldmap'));
      } else if (e.code === 'KeyB' && screen === 'playing') {
        e.preventDefault();
        setActiveModal((prev) =>
          prev === 'basecamp' || prev === 'mystery_board' ? 'none' : 'basecamp'
        );
      } else if (e.code === 'KeyU' && (screen === 'playing' || screen === 'title')) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'multiplayer' ? 'none' : 'multiplayer'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeModal]);

  const currentWorldMeta = getWorldById(hud.worldId);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0c120d]">
      {/* Isolated WebGL canvas mount container (never re-created by React HUD updates) */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-0 h-full w-full"
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* MAIN MENU */}
      {screen === 'title' && (
        <TitleScreen
          savedGame={savedGame}
          discoveredCluesCount={discoveredClueIds.length}
          achievementsCount={unlockedAchievements.length}
          twistUnlocked={twistUnlocked}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenWorldMap={() => setActiveModal('worldmap')}
          onOpenChronicle={() => setActiveModal('chronicle')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onOpenMultiplayer={() => setActiveModal('multiplayer')}
          onOpenSettings={() => setActiveModal('settings')}
          onExit={() => {
            setActiveModal('none');
            setScreen('exited');
          }}
          modalOpen={activeModal !== 'none'}
        />
      )}

      {/* CINEMATIC OPEN-WORLD LOADING SCREEN */}
      {screen === 'loading' && (
        <LoadingScreen
          worldId={currentWorldMeta.id}
          worldOrder={currentWorldMeta.order}
          worldName={currentWorldMeta.name}
          missionName={currentWorldMeta.missionName}
          progress={loadingProgress}
          tip={loadingTip}
        />
      )}

      {/* IN-GAME HUD */}
      {(screen === 'playing' || screen === 'paused') && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          showTouchControls={settings.showTouchControls}
          onOpenInventory={() => setActiveModal('inventory')}
          onOpenChronicle={() => setActiveModal('chronicle')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onOpenWorldMap={() => setActiveModal('worldmap')}
          onOpenBaseCamp={() => setActiveModal('basecamp')}
          onOpenSquad={() => setActiveModal('multiplayer')}
          onTrackWaypoint={handleSetWaypoint}
          onToggleCinemaMode={() => engineRef.current?.toggleCinemaMode()}
          onToggleMute={handleToggleMute}
          onPause={() => setScreen('paused')}
          onTouchMove={(x, y, sprint) => engineRef.current?.setTouchMove(x, y, sprint)}
          onTouchJump={() => engineRef.current?.triggerJump()}
          onTouchAttack={() => engineRef.current?.triggerFantasyAttack()}
          onTouchInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* PAUSE MENU */}
      {screen === 'paused' && activeModal === 'none' && (
        <PauseModal
          hud={hud}
          onResume={() => setScreen('playing')}
          onUnstuck={() => {
            engineRef.current?.unstuckToSafeCamp();
            setActiveModal('none');
            setScreen('playing');
          }}
          onOpenChronicle={() => setActiveModal('chronicle')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onOpenWorldMap={() => setActiveModal('worldmap')}
          onOpenSettings={() => setActiveModal('settings')}
          onSaveProgress={persistProgress}
          onRestartMission={handleRestartMission}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* VICTORY / GAME OVER MODAL (Seamless Open-World Continuation + Major Story Twist Finale!) */}
      {(screen === 'victory' || screen === 'gameover') && outcome && activeModal === 'none' && (
        <OutcomeModal
          outcome={outcome}
          onContinueExploring={handleContinueExploring}
          onOpenChronicle={() => setActiveModal('chronicle')}
          onPlayAgain={handleRestartMission}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* CLEAN EXIT SCREEN (iframe-safe alternative to window.close) */}
      {screen === 'exited' && (
        <main className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100c] p-6">
          <img
            src={KEY_ART_PATH}
            alt="The Lost Treasure open-world mountain valley and coastal bay"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="stone-panel relative z-10 w-full max-w-md rounded-lg p-8 text-center space-y-5">
            <h1 className="font-display text-2xl font-bold text-[#f7ecd5]">
              Expedition Suspended
            </h1>
            <p className="text-sm text-[#cfc6b0]">
              The seamless 6-region open world and the 1,000-year secret of the vanished Solari dynasty await whenever you return.
            </p>
            <button
              type="button"
              onClick={() => setScreen('title')}
              className="gold-btn w-full rounded-md px-5 py-3 text-sm font-bold"
            >
              Return to Title Screen
            </button>
          </div>
        </main>
      )}

      {/* OVERLAY MODALS */}
      {activeModal === 'inventory' && (
        <InventoryModal
          hud={hud}
          onSaveProgress={persistProgress}
          onClose={() => setActiveModal('none')}
        />
      )}

      {(activeModal === 'basecamp' || activeModal === 'mystery_board') && (
        <BaseCampModal
          hud={hud}
          initialTab={activeModal === 'mystery_board' ? 'mysteries' : 'overview'}
          onBuyOrEquipGear={(gearId) => {
            const res = engineRef.current?.buyOrEquipGear(gearId) ?? {
              ok: false,
              message: 'Expedition engine unavailable.',
            };
            if (res.ok) persistProgress();
            return res;
          }}
          onStoreArtifacts={() => {
            const res = engineRef.current?.storeCollectedArtifacts() ?? {
              stored: 0,
              goldEarned: 0,
            };
            if (res.stored > 0) persistProgress();
            return res;
          }}
          onUpgradeVehicle={(kind) => {
            const res = engineRef.current?.upgradeVehicle(kind) ?? {
              ok: false,
              message: 'Expedition engine unavailable.',
            };
            if (res.ok) persistProgress();
            return res;
          }}
          onRecallVehicles={() => {
            engineRef.current?.recallVehiclesToCamp();
            persistProgress();
          }}
          onSolveMystery={(caseId) => {
            const res = engineRef.current?.solveMysteryCase(caseId) ?? {
              ok: false,
              message: 'Expedition engine unavailable.',
            };
            if (res.ok) persistProgress();
            return res;
          }}
          onTrackWaypoint={handleSetWaypoint}
          onOpenWorldMap={() => setActiveModal('worldmap')}
          onOpenChronicle={() => setActiveModal('chronicle')}
          onOpenSquad={() => setActiveModal('multiplayer')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'chronicle' && (
        <StoryChronicleModal
          discoveredClueIds={discoveredClueIds}
          completedWorldIds={completedWorldIds}
          twistUnlocked={twistUnlocked}
          collectedArtifactIds={hud.collectedArtifactIds}
          solvedMysteryIds={hud.solvedMysteryIds}
          onUnlockTwistBySynthesis={() => {
            setTwistUnlocked(true);
            persistProgress();
          }}
          onTrackRegion={handleTrackRegion}
          onOpenBaseCampMysteries={() => setActiveModal('mystery_board')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'worldmap' && (
        <WorldMapModal
          currentWorldId={hud.worldId}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          jeepPos={hud.jeepPos}
          boatPos={hud.boatPos}
          activeWaypoint={hud.activeWaypoint}
          activeWorldEvent={hud.activeWorldEvent}
          activeTeamPing={hud.activeTeamPing}
          discoveredLocationIds={hud.discoveredLocationIds}
          completedWorldIds={completedWorldIds}
          discoveredClueIds={discoveredClueIds}
          isInGame={screen === 'playing' || screen === 'paused'}
          onSetWaypoint={handleSetWaypoint}
          onStartOpenWorld={() => {
            setActiveModal('none');
            beginExpedition(savedGame, false, hud.activeWaypoint ?? undefined);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'multiplayer' && (
        <MultiplayerModal
          selectedRole={hud.selectedRole ?? selectedRole}
          isInGame={screen === 'playing' || screen === 'paused'}
          onSelectRole={(roleId) => {
            setSelectedRole(roleId);
            engineRef.current?.selectSquadRole(roleId);
            setHud((prev) => ({ ...prev, selectedRole: roleId }));
            persistProgress();
          }}
          onTriggerPing={(kind) => {
            engineRef.current?.triggerTeamPing(kind);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          hasSavedGame={Boolean(savedGame)}
          onChange={handleUpdateSettings}
          onPreviewSfx={(kind) => engineRef.current?.playSfxPreview(kind)}
          onClearSave={handleClearSave}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'puzzle' && (
        <TemplePuzzleModal
          worldId={activePuzzleRegionId}
          collectedClueIds={hud.collectedClueIds}
          onRingTurn={() => engineRef.current?.playPuzzleRingSound()}
          onWrongAttempt={() => engineRef.current?.playPuzzleWrongSound()}
          onSolved={() => {
            setActiveModal('none');
            engineRef.current?.onPuzzleSolved(activePuzzleRegionId);
            persistProgress();
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'npc_dialogue' && (
        <NpcDialogueModal
          npcId={activeNpcId}
          hud={hud}
          worldName={hud.worldName}
          discoveredCluesCount={discoveredClueIds.length}
          sideQuest={hud.sideQuest}
          onAcceptSideQuest={() => {
            engineRef.current?.acceptSideQuest();
            persistProgress();
          }}
          onCompleteSideQuest={() => {
            engineRef.current?.completeSideQuest();
            persistProgress();
          }}
          onCompleteTrade={(npcId, offerId) => {
            const res = engineRef.current?.completeTradeOffer(npcId, offerId) ?? {
              ok: false,
              message: 'Trade unavailable.',
            };
            if (res.ok) persistProgress();
            return res;
          }}
          onClaimVillageQuest={(npcId) => {
            const res = engineRef.current?.claimVillageQuest(npcId) ?? {
              ok: false,
              message: 'Mission check unavailable.',
            };
            if (res.ok) persistProgress();
            return res;
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'achievements' && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}
