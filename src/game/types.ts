export type GameScreen =
  | 'title'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover'
  | 'exited';

export type ActiveModal =
  | 'none'
  | 'inventory'
  | 'worldmap'
  | 'chronicle'
  | 'achievements'
  | 'npc_dialogue'
  | 'basecamp'
  | 'mystery_board'
  | 'multiplayer'
  | 'settings'
  | 'puzzle';

export type WeatherType = 'clear' | 'mist' | 'rain' | 'storm';
export type WeatherMode = 'auto' | WeatherType;
export type GraphicsQualityPreset = 'low' | 'medium' | 'high' | 'ultra' | 'custom';
export type FootstepSurface = 'soil' | 'stone' | 'water' | 'snow' | 'sand';
export type LocomotionState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'crouch'
  | 'jump'
  | 'swim'
  | 'dive'
  | 'climb'
  | 'drive_jeep'
  | 'sail_boat';

export type VehicleType = 'none' | 'jeep' | 'boat';

export type EquipmentId =
  | 'runic_blade'
  | 'deep_rebreather'
  | 'climber_rig'
  | 'relic_lantern';

export type SquadRoleId =
  | 'scout'
  | 'archaeologist'
  | 'mountaineer'
  | 'navigator'
  | 'tactician'
  | 'medic';

export type NpcId = 'elena_vance' | 'kaelen_boatwright' | 'sura_merchant' | 'elder_taro';

export type TeamPingKind = 'regroup' | 'relic' | 'danger' | 'vehicle';

export interface TeamMapPing {
  id: string;
  kind: TeamPingKind;
  label: string;
  senderName: string;
  x: number;
  z: number;
  expiresAt: number;
}

export interface DynamicWorldEvent {
  id: string;
  title: string;
  description: string;
  kind: 'relic_surge' | 'solari_beacon' | 'coastal_cache' | 'monsoon_front';
  regionId: WorldId;
  x: number;
  z: number;
  rewardGold: number;
  remainingSec: number;
  completed: boolean;
}

export interface ResolvedGraphicsConfig {
  renderScale: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  particleMultiplier: number;
  cloudsEnabled: boolean;
  windSwayEnabled: boolean;
  exposure: number;
}

export type AchievementId =
  | 'first_steps'
  | 'first_clue'
  | 'camp_scholar'
  | 'relic_breaker'
  | 'storm_walker'
  | 'guardian_slayer'
  | 'realm_conqueror'
  | 'solari_heir';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
}

export interface SideQuestState {
  accepted: boolean;
  urnsBroken: number;
  targetUrns: number;
  completed: boolean;
}

/**
 * Six connected open-world regions on one seamless continuous map.
 */
export type WorldId =
  | 'dark_jungle'
  | 'lost_desert'
  | 'frozen_mountain'
  | 'mystery_island'
  | 'forgotten_city'
  | 'treasure_kingdom';

export type MonsterId =
  | 'jungle_guardian'
  | 'sand_sentinel'
  | 'ice_beast'
  | 'reef_stalker'
  | 'stone_guardian'
  | 'ancient_king';

export type MonsterBehaviorState =
  | 'idle'
  | 'patrol'
  | 'alert'
  | 'chase'
  | 'windup'
  | 'attack'
  | 'recover'
  | 'return'
  | 'defeated';

export type PuzzleGlyphId = 'sun' | 'serpent' | 'crown' | 'lotus' | 'moon' | 'flame';

export interface ClueDefinition {
  id: string;
  regionId: WorldId;
  title: string;
  locationName: string;
  x: number;
  z: number;
  glyph: PuzzleGlyphId;
  slotIndex: number;
  inscription: string;
  hint: string;
}

export interface MonsterCombatProfile {
  maxHealth: number;
  patrolSpeed: number;
  chaseSpeed: number;
  damage: number;
  attackRange: number;
  detectRadius: number;
  windupDuration: number;
  scale: number;
}

export interface WorldTheme {
  fogHex: number;
  fogDensity: number;
  skyStops: [string, string, string, string, string];
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimHex: number;
  groundTintHex: number;
  pathTintHex: number;
  cliffTintHex: number;
  stoneTintHex: number;
  accentTintHex: number;
  waterHex: number;
  waterEmissiveHex: number;
  ambientParticleHex: number;
  ambientParticleMode: 'firefly' | 'spores' | 'embers' | 'snow' | 'gold' | 'dust';
}

export interface WorldDefinition {
  id: WorldId;
  order: number;
  name: string;
  subtitle: string;
  unlocked: boolean;
  centerX: number;
  centerZ: number;
  radius: number;
  templeX: number;
  templeZ: number;
  chamberX: number;
  chamberZ: number;
  campX: number;
  campZ: number;
  guardianX: number;
  guardianZ: number;
  environmentSummary: string;
  highlights: string[];
  monsterId: MonsterId;
  monsterName: string;
  monsterRole: string;
  monsterProfile: MonsterCombatProfile;
  missionName: string;
  relicName: string;
  puzzleSolution: [PuzzleGlyphId, PuzzleGlyphId, PuzzleGlyphId];
  clues: ClueDefinition[];
  theme: WorldTheme;
  zoneLabels: {
    spawn: string;
    center: string;
    west: string;
    east: string;
    temple: string;
    chamber: string;
  };
}

export interface GpsWaypoint {
  id: string;
  label: string;
  regionId: WorldId;
  x: number;
  z: number;
  kind: 'temple' | 'clue' | 'camp' | 'vehicle' | 'landmark' | 'custom' | 'underwater' | 'village' | 'event';
}

export interface DiscoverableLocation {
  id: string;
  name: string;
  regionId: WorldId;
  kind: 'camp' | 'temple' | 'cave' | 'shipwreck' | 'dock' | 'ruin' | 'waterfall' | 'village' | 'underwater';
  x: number;
  z: number;
  discoverRadius: number;
  description: string;
}

export interface MissionObjective {
  id:
    | 'explore_jungle'
    | 'find_clues'
    | 'discover_temple'
    | 'solve_puzzle'
    | 'reach_chamber'
    | 'complete_mission';
  label: string;
  completed: boolean;
  progressText?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'clue' | 'key' | 'treasure' | 'gear';
  description: string;
  glyph?: PuzzleGlyphId;
}

export interface GameSettings {
  cameraSensitivity: number;
  cameraSmoothness: number;
  cameraAutoFollow: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQualityPreset;
  customRenderScale: number;
  customShadows: 'off' | 'medium' | 'high';
  customParticles: 'low' | 'medium' | 'high';
  customClouds: boolean;
  customWindSway: boolean;
  dayNightEnabled: boolean;
  weatherMode: WeatherMode;
  invertY: boolean;
  showTouchControls: boolean;
}

export interface InteractionPrompt {
  id: string;
  type:
    | 'clue'
    | 'temple_puzzle'
    | 'treasure_chest'
    | 'shrine_heal'
    | 'npc_talk'
    | 'board_jeep'
    | 'board_boat'
    | 'camp_rest'
    | 'base_camp_table'
    | 'underwater_artifact'
    | 'world_event';
  label: string;
  sublabel?: string;
  regionId?: WorldId;
  npcId?: NpcId;
}

export interface MinimapEntity {
  id: string;
  x: number;
  z: number;
  kind:
    | 'clue'
    | 'temple'
    | 'treasure'
    | 'monster'
    | 'shrine'
    | 'npc'
    | 'jeep'
    | 'boat'
    | 'camp'
    | 'village'
    | 'underwater'
    | 'event'
    | 'ping';
  active: boolean;
  label?: string;
}

export interface HudSnapshot {
  worldId: WorldId;
  worldOrder: number;
  worldName: string;
  missionName: string;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  oxygen: number;
  maxOxygen: number;
  isUnderwater: boolean;
  waterDepth: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  isSprinting: boolean;
  isCrouching: boolean;
  isAttacking: boolean;
  isInWater: boolean;
  isSwimming: boolean;
  isClimbing: boolean;
  locomotion: LocomotionState;
  vehicle: VehicleType;
  vehicleSpeedKmh: number;
  jeepPos: { x: number; z: number };
  boatPos: { x: number; z: number };
  jeepUpgraded: boolean;
  boatUpgraded: boolean;
  activeWaypoint: GpsWaypoint | null;
  waypointDistance: number;
  waypointBearingRad: number;
  discoveredLocationIds: string[];
  completedWorldIds: WorldId[];
  solvedTempleIds: WorldId[];
  relicGold: number;
  equippedGear: EquipmentId;
  ownedGear: EquipmentId[];
  selectedRole: SquadRoleId;
  collectedArtifactIds: string[];
  storedArtifactIds: string[];
  solvedMysteryIds: string[];
  completedVillageQuestIds: string[];
  secretEndingUnlocked: boolean;
  activeWorldEvent: DynamicWorldEvent | null;
  activeTeamPing: TeamMapPing | null;
  cinemaMode: boolean;
  zoneName: string;
  timeOfDay: number;
  timePhase: string;
  weather: WeatherType;
  collectedClueIds: string[];
  discoveredClueIds: string[];
  twistRevealed: boolean;
  sideQuest: SideQuestState;
  unlockedAchievements: AchievementId[];
  achievementToast: AchievementDefinition | null;
  hasExploredJungle: boolean;
  hasDiscoveredTemple: boolean;
  puzzleSolved: boolean;
  hasReachedChamber: boolean;
  missionCompleted: boolean;
  objectives: MissionObjective[];
  inventory: InventoryItem[];
  prompt: InteractionPrompt | null;
  monsterName: string;
  monsterHealth: number;
  monsterMaxHealth: number;
  monsterState: MonsterBehaviorState;
  monsterDistance: number;
  monsterVisible: boolean;
  guardiansDefeated: number;
  damageTaken: number;
  elapsedSeconds: number;
  minimapEntities: MinimapEntity[];
  statusBanner: string | null;
}

export interface RunOutcomeSnapshot {
  result: 'victory' | 'defeat';
  worldId: WorldId;
  worldName: string;
  missionName: string;
  nextWorldId: WorldId | null;
  nextWorldName: string | null;
  twistRevealed: boolean;
  discoveredClueIds: string[];
  elapsedSeconds: number;
  cluesFound: number;
  totalClues: number;
  guardiansDefeated: number;
  damageTaken: number;
  healthRemaining: number;
  objectivesCompleted: number;
  totalObjectives: number;
}

export interface SaveProgressData {
  version: number;
  savedAt: string;
  worldId: WorldId;
  completedWorldIds: WorldId[];
  solvedTempleIds: WorldId[];
  discoveredLocationIds: string[];
  discoveredClueIds: string[];
  twistRevealed: boolean;
  unlockedAchievements: AchievementId[];
  urnsBroken: number;
  sideQuestAccepted: boolean;
  sideQuestCompleted: boolean;
  relicGold?: number;
  equippedGear?: EquipmentId;
  ownedGear?: EquipmentId[];
  selectedRole?: SquadRoleId;
  collectedArtifactIds?: string[];
  storedArtifactIds?: string[];
  solvedMysteryIds?: string[];
  completedVillageQuestIds?: string[];
  jeepUpgraded?: boolean;
  boatUpgraded?: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  jeepX: number;
  jeepZ: number;
  jeepYaw: number;
  boatX: number;
  boatZ: number;
  boatYaw: number;
  activeWaypoint: GpsWaypoint | null;
  health: number;
  energy: number;
  collectedClueIds: string[];
  hasExploredJungle: boolean;
  hasDiscoveredTemple: boolean;
  puzzleSolved: boolean;
  hasReachedChamber: boolean;
  missionCompleted: boolean;
  guardiansDefeated: number;
  damageTaken: number;
  elapsedSeconds: number;
  monsterHealth: number;
  monsterDefeated: boolean;
}
