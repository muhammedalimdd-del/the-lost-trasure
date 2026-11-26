import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AdventureAudio, SfxPreviewKind } from './audio';
import {
  AdventurerRig,
  BoatRig,
  createAbandonedVillageOutpost,
  createAdventurerModel,
  createAncientStupa,
  createBaseCampCommandTable,
  createBoatModel,
  createCaveEntranceModel,
  createClueShrine,
  createCrystalSpireCluster,
  createCyanHoloMatrix,
  createDestructibleUrn,
  createDynamicEventBeacon,
  createHeroJungleTree,
  createJeepModel,
  createMonumentObelisk,
  createNpcExplorerModel,
  createPalmTree,
  createShipwreckModel,
  createSnowPineTree,
  createTempleSanctuary,
  createUnderwaterRuinsSite,
  createVillageCluster,
  createVillageNpcModel,
  createVolumetricSunbeam,
  createWaterfallRig,
  createWildlifeBird,
  createWildlifeDeer,
  createWorldMonsterModel,
  GuardianRig,
  JeepRig,
  NpcRig,
  TempleGateRig,
} from './models';
import {
  computeDayNightLighting,
  evaluateAchievements,
  getNextWeatherState,
  lerpHexColor,
  resolveGraphicsConfig,
} from './environment';
import { getClueLore } from './story';
import {
  BASE_CAMP_TABLE_POS,
  evaluateSecretEnding,
  getEquipmentSpec,
  getVillageNpc,
  MYSTERY_CASES,
  spawnDynamicWorldEvent,
  stepUnderwaterOxygen,
  UNDERWATER_ARTIFACT_SITES,
  VILLAGE_NPCS,
} from './immersion';
import { createTeamPing, getSquadCharacter } from './multiplayer';
import {
  BoxObstacle,
  buildInventoryItems,
  buildMissionObjectives,
  CircleObstacle,
  clamp,
  CLIMBABLE_LEDGES,
  computeCharacterLocomotionState,
  computeSpatialAudioMix,
  findNearbyClimbLedge,
  getTerrainHeight,
  getZoneName,
  isPointInWater,
  isTargetInAttackCone,
  resolvePlayerCollisions,
  stepMonsterAi,
  stepSmoothCameraOrbit,
  stepSmoothedFrameDelta,
  wrapAngleRad,
} from './rules';
import {
  BOAT_INITIAL_POS,
  computeGpsNavigation,
  DEFAULT_INITIAL_WAYPOINT,
  ELENA_CAMP_POS,
  getOpenWorldBiomeWeights,
  getOpenWorldRegionAt,
  getOpenWorldTerrainHeight,
  getRoadInfluence,
  getStreamedRegionIds,
  ISLAND_BOAT_POS,
  isOpenWorldBoatWater,
  isOpenWorldOceanChannel,
  JEEP_INITIAL_POS,
  OPEN_WORLD_LOCATIONS,
  OPEN_WORLD_ROADS,
  OPEN_WORLD_SPAWN,
  REGION_ANCHORS,
  stepVehicleKinematics,
  WATER_LEVEL,
  WORLD_PLAYABLE_RADIUS,
} from './openWorld';
import { createProceduralTexturePack, ProceduralTexturePack } from './textures';
import {
  AchievementDefinition,
  AchievementId,
  DynamicWorldEvent,
  EquipmentId,
  FootstepSurface,
  GameSettings,
  GpsWaypoint,
  HudSnapshot,
  InteractionPrompt,
  LocomotionState,
  MinimapEntity,
  MonsterBehaviorState,
  NpcId,
  ResolvedGraphicsConfig,
  RunOutcomeSnapshot,
  SaveProgressData,
  SquadRoleId,
  TeamMapPing,
  TeamPingKind,
  VehicleType,
  WeatherType,
  WorldDefinition,
  WorldId,
} from './types';
import {
  ALL_OPEN_WORLD_CLUES,
  DESTRUCTIBLE_URN_COORDS,
  GAME_WORLDS,
  getNextWorld,
  getWorldById,
  HEALING_SHRINE_POS,
} from './worlds';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenPuzzle: (regionId: WorldId) => void;
  onOpenNpcDialogue: (npcId: NpcId) => void;
  onOpenBaseCamp: () => void;
  onVictory: (outcome: RunOutcomeSnapshot) => void;
  onGameOver: (outcome: RunOutcomeSnapshot) => void;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface AmbientMote {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  scale: number;
}

interface RegionRuntime {
  world: WorldDefinition;
  chunkGroup: THREE.Group;
  templeRig: TempleGateRig;
  doorOpenProgress: number;
  doorBlockers: BoxObstacle[];
  localCircles: CircleObstacle[];
  localBoxes: BoxObstacle[];
  guardianRig: GuardianRig;
  guardianX: number;
  guardianZ: number;
  guardianYaw: number;
  guardianHealth: number;
  guardianMaxHealth: number;
  guardianState: MonsterBehaviorState;
  guardianStateTimer: number;
  guardianCooldown: number;
  guardianPatrolIndex: number;
  guardianPatrolWaypoints: Array<{ x: number; z: number }>;
  guardianHitFlash: number;
  campFireFlame: THREE.Mesh;
  campFireLight: THREE.PointLight;
  streamedActive: boolean;
}

interface BoatInstance {
  id: string;
  rig: BoatRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
}

const PARTICLE_COUNT = 120;
const AMBIENT_MOTE_COUNT = 75;
const RAIN_DROP_COUNT = 200;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _colorTmp = new THREE.Color();
const _blendedFog = new THREE.Color();
const _blendedSun = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class DarkJungleEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;
  private isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTexturePack;
  public audio: AdventureAudio;

  // Lighting & Sky
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private skyDome!: THREE.Mesh;
  private worldGroup!: THREE.Group;
  private starField!: THREE.Points;
  private cloudGroup!: THREE.Group;
  private cloudMaterials: THREE.MeshLambertMaterial[] = [];
  private rainMesh!: THREE.InstancedMesh;
  private rainDrops: Array<{ x: number; y: number; z: number; speed: number }> = [];
  private graphicsConfig: ResolvedGraphicsConfig;

  // Player & Open-World Entities
  private playerRig!: AdventurerRig;
  private regions: Map<WorldId, RegionRuntime> = new Map();
  private clueShrines: Map<string, { group: THREE.Group; tablet: THREE.Group; beacon: THREE.Mesh }> =
    new Map();
  private holoMatrices: THREE.Group[] = [];
  private npcRig: NpcRig | null = null;
  private villageNpcs: Map<NpcId, { rig: NpcRig; x: number; z: number }> = new Map();
  private baseCampTableRing: THREE.Mesh | null = null;
  private waterfalls: Array<{
    x: number;
    z: number;
    curtain: THREE.Mesh;
    foamRing: THREE.Mesh;
    mistGroup: THREE.Group;
  }> = [];
  private underwaterSites: Map<
    string,
    { group: THREE.Group; artifactMesh: THREE.Group; beaconMesh: THREE.Mesh }
  > = new Map();
  private sunbeams: THREE.Mesh[] = [];
  private eventBeaconRig: { group: THREE.Group; chestMesh: THREE.Group; beamMesh: THREE.Mesh } | null = null;
  private underwaterLight!: THREE.PointLight;
  private playerLanternLight!: THREE.PointLight;
  private heroFoliageMeshes: THREE.Object3D[] = [];
  private terrainMatRef: THREE.MeshStandardMaterial | null = null;
  private stoneMatRef: THREE.MeshStandardMaterial | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private wetnessLevel = 0;

  // Vehicles (Interactive Overland 4x4 Jeep & Expedition Motor Boats)
  private jeepRig!: JeepRig;
  private jeepX = JEEP_INITIAL_POS.x;
  private jeepZ = JEEP_INITIAL_POS.z;
  private jeepYaw = JEEP_INITIAL_POS.yaw;
  private jeepSpeed = 0;
  private jeepSteerAngle = 0;
  private jeepThrottleAbs = 0;
  private jeepSteerAbs = 0;
  private jeepHandbrake = false;
  private vehicleBumpCooldown = 0;

  private boats: BoatInstance[] = [];
  private activeBoatIndex = 0;
  private boatThrottleAbs = 0;
  private boatSteerAbs = 0;
  private boatHandbrake = false;
  private wasUnderwater = false;

  private activeVehicle: VehicleType = 'none';
  private engineSoundTimer = 0;
  private wakeParticleTimer = 0;

  // Wildlife
  private birds: Array<{
    rig: { root: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh };
    cx: number;
    cz: number;
    radius: number;
    altitude: number;
    angle: number;
    speed: number;
    phase: number;
  }> = [];
  private deer: Array<{
    mesh: THREE.Group;
    homeX: number;
    homeZ: number;
    angle: number;
    speed: number;
    radius: number;
  }> = [];

  // Destructible Urns
  private destructibleUrns: Array<{
    id: string;
    x: number;
    z: number;
    mesh: THREE.Group;
    broken: boolean;
  }> = [];

  // Particles
  private particleMesh!: THREE.InstancedMesh;
  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private ambientMoteMesh!: THREE.InstancedMesh;
  private ambientMotes: AmbientMote[] = [];

  // Atmosphere & Progression State
  private currentRegionId: WorldId = 'dark_jungle';
  private activePuzzleRegionId: WorldId = 'dark_jungle';
  private completedWorldIds: Set<WorldId> = new Set();
  private solvedTempleIds: Set<WorldId> = new Set();
  private discoveredLocationIds: Set<string> = new Set(['loc_jungle_camp']);
  private collectedClueIds: Set<string> = new Set();
  private discoveredClueIds: Set<string> = new Set();
  private twistRevealed = false;
  private activeWaypoint: GpsWaypoint | null = DEFAULT_INITIAL_WAYPOINT;

  private timeOfDay = 10.4;
  private timePhase = 'Morning';
  private weather: WeatherType = 'clear';
  private weatherTimer = 50;
  private lightningTimer = 7.0;
  private lightningFlash = 0;
  private currentWindStrength = 0.35;
  private birdCallTimer = 8.0;
  private npcBlinkTimer = 2.8;

  private sideQuestAccepted = false;
  private sideQuestCompleted = false;
  private urnsBroken = 0;
  private talkedToNpc = false;
  private experiencedStorm = false;
  private unlockedAchievements: Set<AchievementId> = new Set();
  private achievementToast: AchievementDefinition | null = null;
  private achievementToastTimer = 0;

  // Player Physics & Locomotion
  private playerX = OPEN_WORLD_SPAWN.x;
  private playerY = 2;
  private playerZ = OPEN_WORLD_SPAWN.z;
  private playerVy = 0;
  private playerYaw = OPEN_WORLD_SPAWN.yaw;
  private playerGrounded = true;
  private playerHealth = 100;
  private playerEnergy = 100;
  private playerOxygen = 100;
  private isUnderwater = false;
  private waterDepth = 0;
  private targetDiveDepth = 0;
  private bubbleTimer = 0;
  private relicGold = 120;
  private equippedGear: EquipmentId = 'runic_blade';
  private ownedGear: Set<EquipmentId> = new Set(['runic_blade']);
  private selectedRole: SquadRoleId = 'scout';
  private collectedArtifactIds: Set<string> = new Set();
  private storedArtifactIds: Set<string> = new Set();
  private solvedMysteryIds: Set<string> = new Set();
  private completedVillageQuestIds: Set<string> = new Set();
  private jeepUpgraded = false;
  private boatUpgraded = false;
  private activeWorldEvent: DynamicWorldEvent | null = null;
  private nextEventTimer = 14;
  private eventSeedCounter = 0;
  private activeTeamPing: TeamMapPing | null = null;
  private isCrouching = false;
  private isSprinting = false;
  private isInWater = false;
  private isSwimming = false;
  private isClimbing = false;
  private climbTimer = 0;
  private climbStartPos = new THREE.Vector3();
  private climbTargetPos = new THREE.Vector3();
  private swimStrokeTimer = 0;
  private locomotion: LocomotionState = 'idle';
  private cinemaMode = false;
  private walkCycle = 0;
  private footstepTimer = 0;
  private attackTimer = 0;
  private attackCooldown = 0;
  private attackHitDone = false;
  private playerHitFlash = 0;

  private hasExploredJungle = false;
  private guardiansDefeated = 0;
  private damageTaken = 0;
  private elapsedSeconds = 0;
  private outcomeTriggered = false;
  private streamCheckTimer = 0;

  // Camera & Visual Comfort Feel (Spherical Spring-Damped Orbit)
  private camYaw = Math.PI;
  private camTargetYaw = Math.PI;
  private camPitch = 0.24;
  private camTargetPitch = 0.24;
  private camDist = 7.4;
  private camZoomOffset = 0;
  private camManualCooldown = 0;
  private camCurrentFov = 58;
  private camGroundLift = 0;
  private camAnchorPos = new THREE.Vector3(0, 3.6, 206);
  private camCurrentPos = new THREE.Vector3(0, 7, 220);
  private camCurrentLook = new THREE.Vector3(0, 2.5, 206);
  private playerIsTurningOrMoving = false;
  private cameraShake = 0;
  private hitstopTimer = 0;

  // Banner & Prompt
  private activePrompt: InteractionPrompt | null = null;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;

  // Input
  private keys: Set<string> = new Set();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private isPointerDown = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;

  // Loop & Stability
  private paused = true;
  private disposed = false;
  private contextLost = false;
  private rafId: number | null = null;
  private loopTimer: number | null = null;
  private needsRender = true;
  private lastTimestamp = 0;
  private smoothedDt = 1 / 60;
  private hudEmitAccum = 0;
  private globalTime = 0;
  private worldBuilt = false;
  private cachedActiveCircles: CircleObstacle[] = [];
  private cachedActiveBoxes: BoxObstacle[] = [];

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = { ...settings };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.graphicsConfig = resolveGraphicsConfig(this.settings);
    this.audio = new AdventureAudio();
    this.audio.configure(
      this.settings.masterVolume,
      this.settings.muted,
      this.settings.musicVolume,
      this.settings.sfxVolume
    );

    this.initRendererAndScene();
    this.textures = createProceduralTexturePack(this.renderer);
    this.buildSkyAndLights();
    this.buildSeamlessOpenWorld();
    this.buildPlayer();
    this.buildParticlesAndAtmosphere();
    this.resetExpeditionState(null);
    this.bindEvents();

    // Pre-compile WebGL shaders once on hardware GPUs to eliminate first-look camera stutters
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTimestamp = performance.now();
    this.renderSingleFrame();
  }

  private initRendererAndScene(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    const baseDpr = this.isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 0.65 : Math.min(2, baseDpr * this.graphicsConfig.renderScale)
    );
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.graphicsConfig.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphicsConfig.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7c9077);
    this.scene.fog = new THREE.FogExp2(0x7c9077, 0.0034);

    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.25, 640);
  }

  private createSkyTexture(stops: [string, string, string, string, string]): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, stops[0]);
    grad.addColorStop(0.32, stops[1]);
    grad.addColorStop(0.54, stops[2]);
    grad.addColorStop(0.75, stops[3]);
    grad.addColorStop(1.0, stops[4]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildSkyAndLights(): void {
    const theme = getWorldById('dark_jungle').theme;
    const skyGeo = new THREE.SphereGeometry(540, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.createSkyTexture(theme.skyStops),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight(
      theme.hemiSkyHex,
      theme.hemiGroundHex,
      theme.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(theme.sunHex, theme.sunIntensity);
    this.sunLight.position.set(80, 120, 60);
    if (!this.isSoftwareGl && this.graphicsConfig.shadowsEnabled) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(
        this.graphicsConfig.shadowMapSize,
        this.graphicsConfig.shadowMapSize
      );
      this.sunLight.shadow.camera.near = 5;
      this.sunLight.shadow.camera.far = 260;
      const d = 85;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(theme.rimHex, 0.72);
    this.rimLight.position.set(-70, 50, -80);
    this.scene.add(this.rimLight);

    this.underwaterLight = new THREE.PointLight(0x38f2ff, 0, 26, 1.3);
    this.scene.add(this.underwaterLight);

    this.playerLanternLight = new THREE.PointLight(0xffcf70, 0, 24, 1.5);
    this.scene.add(this.playerLanternLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
  }

  /**
   * Builds the ENTIRE 960m x 960m seamless connected open world once!
   * Includes multi-biome vertex-colored terrain, continuous turquoise ocean/river,
   * distant horizon landmarks, 6 streamed region detail chunks, vehicles, and wildlife.
   */
  private buildSeamlessOpenWorld(): void {
    if (this.worldBuilt) return;
    this.worldBuilt = true;

    const rand = makeSeededRandom(20261124);

    // Shared photorealistic PBR materials
    const groundMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.groundMap,
      bumpMap: this.textures.groundBump,
      bumpScale: 0.12,
      roughness: 0.9,
      metalness: 0.03,
    });
    this.textures.groundMap.repeat.set(175, 175);
    this.textures.groundBump.repeat.set(175, 175);
    this.terrainMatRef = groundMat;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd0,
      map: this.textures.stoneMap,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.09,
      roughness: 0.84,
      metalness: 0.06,
    });
    this.stoneMatRef = stoneMat;

    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x6f5946,
      map: this.textures.barkMap,
      bumpMap: this.textures.barkBump,
      bumpScale: 0.07,
      roughness: 0.92,
      metalness: 0.02,
    });

    const leafCardMat = new THREE.MeshStandardMaterial({
      map: this.textures.leafClusterMap,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.76,
      metalness: 0.02,
    });

    // 1. Continuous 1040m x 1040m Seamless Multi-Biome Terrain
    const segs = this.isSoftwareGl ? 96 : 156;
    const terrainGeo = new THREE.PlaneGeometry(1040, 1040, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);

    const cJungle = new THREE.Color(0x5c7c41);
    const cDesert = new THREE.Color(0xdcb474);
    const cMountain = new THREE.Color(0xdeebf5);
    const cIsland = new THREE.Color(0x5f8f4d);
    const cCity = new THREE.Color(0xbf9f77);
    const cKingdom = new THREE.Color(0xcfb17a);
    const cRoad = new THREE.Color(0xb8a382);
    const cBeach = new THREE.Color(0xe3d1a5);
    const cRock = new THREE.Color(0x63665d);
    const cWork = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getOpenWorldTerrainHeight(vx, vz);
      posAttr.setY(i, vy);

      const w = getOpenWorldBiomeWeights(vx, vz);
      cWork.setRGB(0, 0, 0);
      cWork.r +=
        cJungle.r * w.dark_jungle +
        cDesert.r * w.lost_desert +
        cMountain.r * w.frozen_mountain +
        cIsland.r * w.mystery_island +
        cCity.r * w.forgotten_city +
        cKingdom.r * w.treasure_kingdom;
      cWork.g +=
        cJungle.g * w.dark_jungle +
        cDesert.g * w.lost_desert +
        cMountain.g * w.frozen_mountain +
        cIsland.g * w.mystery_island +
        cCity.g * w.forgotten_city +
        cKingdom.g * w.treasure_kingdom;
      cWork.b +=
        cJungle.b * w.dark_jungle +
        cDesert.b * w.lost_desert +
        cMountain.b * w.frozen_mountain +
        cIsland.b * w.mystery_island +
        cCity.b * w.forgotten_city +
        cKingdom.b * w.treasure_kingdom;

      // Sandy coastline near water level
      if (vy < WATER_LEVEL + 1.35 && vy > WATER_LEVEL - 2.2) {
        const beachMix = clamp(1 - Math.abs(vy - (WATER_LEVEL + 0.35)) / 1.35, 0, 1);
        cWork.lerp(cBeach, beachMix * 0.72);
      }
      // Steep cliffs / alpine granite
      if (vy > 11.5 && w.frozen_mountain < 0.45) {
        cWork.lerp(cRock, clamp((vy - 11.5) / 10, 0, 0.78));
      }
      // Carved road strips clearly legible across the entire continent
      const road = getRoadInfluence(vx, vz);
      if (road.mask > 0.01) {
        cWork.lerp(cRoad, road.mask * 0.85);
      }

      colors[i * 3] = cWork.r;
      colors[i * 3 + 1] = cWork.g;
      colors[i * 3 + 2] = cWork.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(terrainGeo, groundMat);
    terrainMesh.receiveShadow = true;
    this.worldGroup.add(terrainMesh);

    // 2. Continuous Reflective Turquoise Ocean & Emerald River Plane
    const waterGeo = new THREE.PlaneGeometry(1020, 1020, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    this.textures.waterMap.repeat.set(42, 42);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x22959c,
      emissive: 0x0b3a44,
      emissiveIntensity: 0.25,
      map: this.textures.waterMap,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 0.75,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = WATER_LEVEL;
    this.waterMesh.receiveShadow = true;
    this.worldGroup.add(this.waterMesh);

    // 3. Connected Bridges & Road Signposts across the Open World
    this.buildWorldBridgesAndSignposts(stoneMat, barkMat);

    // 4. Always-Visible Distant Horizon Landmarks (Low-Poly LOD silhouettes)
    this.buildDistantHorizonLandmarks(stoneMat);

    // 5. Build All 6 Streamed Region Detail Chunks
    for (const world of GAME_WORLDS) {
      const runtime = this.buildRegionChunk(world, stoneMat, barkMat, leafCardMat, rand);
      this.regions.set(world.id, runtime);
      this.worldGroup.add(runtime.chunkGroup);
    }

    // 6. Interactive Transportation: Overland 4x4 Jeep + 2 Expedition Boats
    this.jeepRig = createJeepModel(this.textures);
    this.worldGroup.add(this.jeepRig.root);

    const primaryBoat = createBoatModel(this.textures);
    this.worldGroup.add(primaryBoat.root);
    const islandBoat = createBoatModel(this.textures);
    this.worldGroup.add(islandBoat.root);

    this.boats = [
      {
        id: 'boat_emerald_cove',
        rig: primaryBoat,
        x: BOAT_INITIAL_POS.x,
        z: BOAT_INITIAL_POS.z,
        yaw: BOAT_INITIAL_POS.yaw,
        speed: 0,
      },
      {
        id: 'boat_mystery_island',
        rig: islandBoat,
        x: ISLAND_BOAT_POS.x,
        z: ISLAND_BOAT_POS.z,
        yaw: ISLAND_BOAT_POS.yaw,
        speed: 0,
      },
    ];

    // 7. Living Open-World Wildlife (Soaring Birds & Grazing Deer)
    this.buildWildlife();

    // 8. Immersion Upgrade Landmarks: Base Camp Table, Living Villages & NPCs, Waterfalls, Underwater Ruins, Volumetric Sunbeams, Dynamic Event Beacon
    this.buildImmersionLandmarks(stoneMat, barkMat);
  }

  private buildImmersionLandmarks(stoneMat: THREE.Material, barkMat: THREE.Material): void {
    // A. Base Camp Command Table at (8.5, 211.5)
    const tableY = getOpenWorldTerrainHeight(BASE_CAMP_TABLE_POS.x, BASE_CAMP_TABLE_POS.z);
    const tableRig = createBaseCampCommandTable(stoneMat, barkMat);
    tableRig.group.position.set(BASE_CAMP_TABLE_POS.x, tableY, BASE_CAMP_TABLE_POS.z);
    tableRig.group.rotation.y = -0.35;
    this.worldGroup.add(tableRig.group);
    this.baseCampTableRing = tableRig.ring;

    // B. 3 Discoverable Living Villages + Distinct Village NPCs
    const villageConfigs: Array<{
      npcId: NpcId;
      x: number;
      z: number;
      accentHex: number;
      rotY: number;
      palette: { jacketHex: number; scarfHex: number; skinHex: number; hairHex: number; beaconHex: number };
    }> = [
      {
        npcId: 'kaelen_boatwright',
        x: -55,
        z: 178,
        accentHex: 0x0ea5e9,
        rotY: 0.5,
        palette: { jacketHex: 0x2b556e, scarfHex: 0x38bdf8, skinHex: 0xc28f6b, hairHex: 0x2a1f1a, beaconHex: 0x38bdf8 },
      },
      {
        npcId: 'sura_merchant',
        x: 182,
        z: 132,
        accentHex: 0xd97706,
        rotY: -0.7,
        palette: { jacketHex: 0x8f5b28, scarfHex: 0xf59e0b, skinHex: 0xb67e58, hairHex: 0x1a1514, beaconHex: 0xf59e0b },
      },
      {
        npcId: 'elder_taro',
        x: -188,
        z: -112,
        accentHex: 0x7c3aed,
        rotY: 0.8,
        palette: { jacketHex: 0x4b3b66, scarfHex: 0xc4b5fd, skinHex: 0xc89a78, hairHex: 0xd6d3d1, beaconHex: 0xa78bfa },
      },
    ];
    for (const vc of villageConfigs) {
      const vy = getOpenWorldTerrainHeight(vc.x, vc.z);
      const village = createVillageCluster(barkMat, stoneMat, vc.accentHex);
      village.position.set(vc.x, vy, vc.z);
      village.rotation.y = vc.rotY;
      this.worldGroup.add(village);

      const npcRig = createVillageNpcModel(this.textures, vc.palette);
      const nx = vc.x + 1.8;
      const nz = vc.z + 2.2;
      npcRig.root.position.set(nx, getOpenWorldTerrainHeight(nx, nz), nz);
      npcRig.root.rotation.y = vc.rotY;
      this.worldGroup.add(npcRig.root);
      this.villageNpcs.set(vc.npcId, { rig: npcRig, x: nx, z: nz });
    }

    // C. Cascading 3D Jungle Waterfalls
    const wfConfigs: Array<{ x: number; z: number; yaw: number; h: number; w: number }> = [
      { x: -29, z: 98, yaw: 0.45, h: 12, w: 6.4 },
      { x: -25, z: 48, yaw: 0.15, h: 10, w: 5.2 },
    ];
    for (const wf of wfConfigs) {
      const rig = createWaterfallRig(stoneMat, wf.h, wf.w);
      rig.group.position.set(wf.x, WATER_LEVEL - 0.1, wf.z);
      rig.group.rotation.y = wf.yaw;
      this.worldGroup.add(rig.group);
      this.waterfalls.push({
        x: wf.x,
        z: wf.z,
        curtain: rig.curtain,
        foamRing: rig.foamRing,
        mistGroup: rig.mistGroup,
      });
    }

    // D. 3 Underwater Ruins / Shipwreck / Coral Cavern Artifact Sites on the ocean seabed
    for (const site of UNDERWATER_ARTIFACT_SITES) {
      const sy = getOpenWorldTerrainHeight(site.x, site.z);
      const uRig = createUnderwaterRuinsSite(site.siteKind, stoneMat, barkMat);
      uRig.group.position.set(site.x, sy, site.z);
      this.worldGroup.add(uRig.group);
      this.underwaterSites.set(site.id, uRig);
    }

    // E. Soft Volumetric God-Ray Sunbeams filtering through Jungle Canopy & Temple Plazas
    const beamCoords: Array<[number, number, number, number]> = [
      [4, 206, 26, 0xffe4a1],
      [-6, 152, 24, 0xffe4a1],
      [0, 50, 28, 0xffd773],
      [288, 52, 28, 0xffd27d],
      [0, -328, 34, 0xffdf80],
    ];
    for (const [bx, bz, bh, hex] of beamCoords) {
      const by = getOpenWorldTerrainHeight(bx, bz);
      const beam = createVolumetricSunbeam(bh, 4.4, hex);
      beam.position.set(bx, by + bh * 0.45, bz);
      this.worldGroup.add(beam);
      this.sunbeams.push(beam);
    }

    // F. Dynamic World Event Relic Beacon (positioned dynamically when an event spawns)
    this.eventBeaconRig = createDynamicEventBeacon(0xfbbf24);
    this.eventBeaconRig.group.visible = false;
    this.worldGroup.add(this.eventBeaconRig.group);
  }

  private buildWorldBridgesAndSignposts(stoneMat: THREE.Material, barkMat: THREE.Material): void {
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      color: 0x7d5d3f,
      map: this.textures.barkMap,
      roughness: 0.86,
    });
    const bridgeConfigs = [
      { x: -46, z: 185, yaw: 0.45, length: 22 }, // Coastal Trail River Bridge
      { x: -34, z: 76, yaw: 0.55, length: 20 }, // Western Causeway River Bridge
    ];
    for (const br of bridgeConfigs) {
      const bg = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, br.length), bridgeDeckMat);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bg.add(deck);
      for (const sx of [-3.3, 3.3]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, br.length), barkMat);
        rail.position.set(sx, 0.72, 0);
        bg.add(rail);
      }
      bg.position.set(br.x, Math.max(WATER_LEVEL + 1.35, getOpenWorldTerrainHeight(br.x, br.z)), br.z);
      bg.rotation.y = br.yaw;
      this.worldGroup.add(bg);
    }

    // Wooden Emerald Cove Boat Dock Pier at (-74, 170)
    const dockGroup = new THREE.Group();
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 5.2), bridgeDeckMat);
    pierDeck.position.set(0, 0.95, 0);
    pierDeck.castShadow = true;
    pierDeck.receiveShadow = true;
    dockGroup.add(pierDeck);
    for (const px of [-4.8, 0, 4.8]) {
      for (const pz of [-2.2, 2.2]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.4, 7), barkMat);
        piling.position.set(px, -0.4, pz);
        dockGroup.add(piling);
      }
    }
    const dockLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd773 })
    );
    dockLantern.position.set(-5.2, 2.5, -2.0);
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 6), barkMat);
    lanternPost.position.set(-5.2, 1.3, -2.0);
    dockGroup.add(dockLantern, lanternPost);
    dockGroup.position.set(-71.5, WATER_LEVEL + 0.15, 170.5);
    this.worldGroup.add(dockGroup);

    // Ancient road milestone cairns along main highways so routes feel navigable and readable
    const torchMat = new THREE.MeshBasicMaterial({ color: 0xffcb66 });
    for (const road of OPEN_WORLD_ROADS) {
      for (let i = 1; i < road.points.length - 1; i++) {
        const [rx, rz] = road.points[i];
        const ry = getOpenWorldTerrainHeight(rx + 5.2, rz);
        if (ry < WATER_LEVEL + 0.3) continue;
        const cairn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 2.4, 6), stoneMat);
        cairn.position.set(rx + 5.2, ry + 1.15, rz);
        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), torchMat);
        ember.position.set(rx + 5.2, ry + 2.55, rz);
        this.worldGroup.add(cairn, ember);
      }
    }
  }

  /**
   * Low-poly macro horizon silhouettes visible from 400m+ away so the open world feels truly huge.
   */
  private buildDistantHorizonLandmarks(stoneMat: THREE.Material): void {
    const desertPyMat = new THREE.MeshStandardMaterial({ color: 0xd9b377, roughness: 0.86 });
    const snowPeakMat = new THREE.MeshStandardMaterial({ color: 0xe6f2fa, roughness: 0.78 });
    const goldSpireMat = new THREE.MeshStandardMaterial({
      color: 0xe8bc54,
      emissive: 0x855912,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.8,
    });
    const volcanoMat = new THREE.MeshStandardMaterial({ color: 0x3b593c, roughness: 0.9 });

    // Distant Lost Desert Great Pyramid backdrop behind Desert Temple
    const desertPyramid = new THREE.Mesh(new THREE.ConeGeometry(34, 42, 4), desertPyMat);
    desertPyramid.position.set(325, 18, 12);
    desertPyramid.rotation.y = Math.PI / 4;
    this.worldGroup.add(desertPyramid);

    // Distant Frozen Mountain Twin Alpine Peaks
    const peak1 = new THREE.Mesh(new THREE.ConeGeometry(46, 76, 6), snowPeakMat);
    peak1.position.set(290, 32, -265);
    const peak2 = new THREE.Mesh(new THREE.ConeGeometry(38, 60, 6), snowPeakMat);
    peak2.position.set(225, 25, -255);
    this.worldGroup.add(peak1, peak2);

    // Distant Treasure Kingdom Golden Citadel Tower (visible far north down the main road!)
    const citadelBase = new THREE.Mesh(new THREE.CylinderGeometry(14, 22, 44, 8), stoneMat);
    citadelBase.position.set(0, 22, -378);
    const citadelSpire = new THREE.Mesh(new THREE.ConeGeometry(13, 38, 8), goldSpireMat);
    citadelSpire.position.set(0, 62, -378);
    this.worldGroup.add(citadelBase, citadelSpire);

    // Mystery Island Towering Emerald Peak (matching user's coastal mountain panorama!)
    const islandPeak = new THREE.Mesh(new THREE.ConeGeometry(38, 52, 7), volcanoMat);
    islandPeak.position.set(-290, 22, 215);
    this.worldGroup.add(islandPeak);

    // Forgotten City Colossal Spire
    const cityTower = new THREE.Mesh(new THREE.BoxGeometry(16, 48, 16), stoneMat);
    cityTower.position.set(-295, 24, -212);
    this.worldGroup.add(cityTower);
  }

  private buildRegionChunk(
    world: WorldDefinition,
    sharedStoneMat: THREE.Material,
    barkMat: THREE.Material,
    leafCardMat: THREE.Material,
    rand: () => number
  ): RegionRuntime {
    const chunkGroup = new THREE.Group();
    const localCircles: CircleObstacle[] = [];
    const localBoxes: BoxObstacle[] = [];

    const regionStoneMat = new THREE.MeshStandardMaterial({
      color: world.theme.stoneTintHex,
      map: this.textures.stoneMap,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.08,
      roughness: 0.84,
      metalness: world.id === 'treasure_kingdom' ? 0.25 : 0.06,
    });
    const regionAccentMat = new THREE.MeshStandardMaterial({
      color: world.theme.accentTintHex,
      roughness: world.id === 'treasure_kingdom' ? 0.34 : 0.8,
      metalness: world.id === 'treasure_kingdom' ? 0.55 : 0.08,
    });

    // 1. Temple Sanctuary + Door Colliders
    const templeY = getOpenWorldTerrainHeight(world.templeX, world.templeZ);
    const templeRig = createTempleSanctuary(regionStoneMat, regionAccentMat, world.id);
    templeRig.group.position.set(world.templeX, templeY, world.templeZ);
    chunkGroup.add(templeRig.group);

    const doorBox: BoxObstacle = {
      id: `door_${world.id}`,
      minX: world.templeX - 3.0,
      maxX: world.templeX + 3.0,
      minZ: world.templeZ - 1.2,
      maxZ: world.templeZ + 1.2,
      height: 8,
      active: true,
    };
    const doorBlockers = [doorBox];
    localBoxes.push(
      doorBox,
      {
        minX: world.templeX - 11.4,
        maxX: world.templeX - 2.9,
        minZ: world.templeZ - 2.2,
        maxZ: world.templeZ + 2.2,
        height: 10,
      },
      {
        minX: world.templeX + 2.9,
        maxX: world.templeX + 11.4,
        minZ: world.templeZ - 2.2,
        maxZ: world.templeZ + 2.2,
        height: 10,
      },
      {
        minX: world.templeX - 11.5,
        maxX: world.templeX - 9.0,
        minZ: world.templeZ - 21.0,
        maxZ: world.templeZ - 1.0,
        height: 10,
      },
      {
        minX: world.templeX + 9.0,
        maxX: world.templeX + 11.5,
        minZ: world.templeZ - 21.0,
        maxZ: world.templeZ - 1.0,
        height: 10,
      },
      {
        minX: world.templeX - 11.5,
        maxX: world.templeX + 11.5,
        minZ: world.templeZ - 22.0,
        maxZ: world.templeZ - 19.2,
        height: 10,
      }
    );

    // 2. Remote Expedition Camp (warm hearth + shelter + rest to heal!)
    const campY = getOpenWorldTerrainHeight(world.campX, world.campZ);
    const camp = createAbandonedVillageOutpost(regionStoneMat, barkMat, regionAccentMat);
    camp.group.position.set(world.campX, campY, world.campZ);
    chunkGroup.add(camp.group);
    localCircles.push({ x: world.campX + 2.4, z: world.campZ - 2.2, radius: 2.3 });

    // Place Dr. Elena Vance & Base Camp props in Dark Jungle
    if (world.id === 'dark_jungle') {
      this.npcRig = createNpcExplorerModel(this.textures);
      const ny = getOpenWorldTerrainHeight(ELENA_CAMP_POS.x - 2.2, ELENA_CAMP_POS.z + 2.2);
      this.npcRig.root.position.set(ELENA_CAMP_POS.x - 2.2, ny, ELENA_CAMP_POS.z + 2.2);
      this.npcRig.root.rotation.y = -Math.PI * 0.65;
      chunkGroup.add(this.npcRig.root);

      // Healing Restoration Shrine near Jungle Base Camp
      const hy = getOpenWorldTerrainHeight(HEALING_SHRINE_POS.x, HEALING_SHRINE_POS.z);
      const shrine = createClueShrine(regionStoneMat, 0x67e8a2);
      shrine.group.position.set(HEALING_SHRINE_POS.x, hy, HEALING_SHRINE_POS.z);
      chunkGroup.add(shrine.group);
      localCircles.push({ x: HEALING_SHRINE_POS.x, z: HEALING_SHRINE_POS.z, radius: 1.0 });

      // Climbable Stone Ruin Ledges near Dark Jungle Road
      for (const ledge of CLIMBABLE_LEDGES) {
        const ly = getOpenWorldTerrainHeight(ledge.x, ledge.z);
        const h = Math.max(1.2, ledge.topY - ly);
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(ledge.radius * 1.9, h, ledge.radius * 1.9),
          regionStoneMat
        );
        block.position.set(ledge.x, ly + h * 0.5, ledge.z);
        block.castShadow = true;
        block.receiveShadow = true;
        chunkGroup.add(block);
      }

      // Destructible Solari Urns along Ancient Jungle Road
      this.destructibleUrns = [];
      for (const u of DESTRUCTIBLE_URN_COORDS) {
        const uy = getOpenWorldTerrainHeight(u.x, u.z);
        const urn = createDestructibleUrn(regionStoneMat);
        urn.position.set(u.x, uy, u.z);
        chunkGroup.add(urn);
        this.destructibleUrns.push({ id: u.id, x: u.x, z: u.z, mesh: urn, broken: false });
      }
    }

    // 3. Three Regional Clue Shrines
    const beaconHex =
      world.id === 'mystery_island'
        ? 0x5eead4
        : world.id === 'frozen_mountain'
        ? 0x93c5fd
        : 0xf2ca6d;
    for (const clue of world.clues) {
      const cy = getOpenWorldTerrainHeight(clue.x, clue.z);
      const shrine = createClueShrine(regionStoneMat, beaconHex);
      shrine.group.position.set(clue.x, cy, clue.z);
      chunkGroup.add(shrine.group);
      this.clueShrines.set(clue.id, shrine);
      localCircles.push({ x: clue.x, z: clue.z, radius: 1.05 });
    }

    // 4. Regional Guardian Boss + Patrol Waypoints
    const guardianRig = createWorldMonsterModel(
      world.monsterId,
      this.textures,
      world.monsterProfile.scale
    );
    const gy = getOpenWorldTerrainHeight(world.guardianX, world.guardianZ);
    guardianRig.root.position.set(world.guardianX, gy, world.guardianZ);
    chunkGroup.add(guardianRig.root);

    const patrolWaypoints = [
      { x: world.guardianX - 11, z: world.guardianZ + 8 },
      { x: world.guardianX + 11, z: world.guardianZ + 4 },
      { x: world.guardianX + 8, z: world.guardianZ - 10 },
      { x: world.guardianX - 10, z: world.guardianZ - 8 },
    ];

    // 5. Biome-Distinct Props, Caves, Shipwreck, Foliage & Landmarks
    this.populateRegionEnvironment(
      world,
      chunkGroup,
      regionStoneMat,
      regionAccentMat,
      sharedStoneMat,
      barkMat,
      leafCardMat,
      localCircles,
      rand
    );

    return {
      world,
      chunkGroup,
      templeRig,
      doorOpenProgress: 0,
      doorBlockers,
      localCircles,
      localBoxes,
      guardianRig,
      guardianX: world.guardianX,
      guardianZ: world.guardianZ,
      guardianYaw: 0,
      guardianHealth: world.monsterProfile.maxHealth,
      guardianMaxHealth: world.monsterProfile.maxHealth,
      guardianState: 'patrol',
      guardianStateTimer: 0,
      guardianCooldown: 0,
      guardianPatrolIndex: 0,
      guardianPatrolWaypoints: patrolWaypoints,
      guardianHitFlash: 0,
      campFireFlame: camp.fireFlame,
      campFireLight: camp.fireLight,
      streamedActive: world.id === 'dark_jungle',
    };
  }

  private populateRegionEnvironment(
    world: WorldDefinition,
    chunkGroup: THREE.Group,
    stoneMat: THREE.Material,
    accentMat: THREE.Material,
    sharedStoneMat: THREE.Material,
    barkMat: THREE.Material,
    leafCardMat: THREE.Material,
    localCircles: CircleObstacle[],
    rand: () => number
  ): void {
    const isClearForProp = (px: number, pz: number): boolean => {
      if (getRoadInfluence(px, pz).distance < 10.5) return false;
      if (Math.hypot(px - world.templeX, pz - world.templeZ) < 28) return false;
      if (Math.hypot(px - world.campX, pz - world.campZ) < 16) return false;
      if (Math.hypot(px - OPEN_WORLD_SPAWN.x, pz - OPEN_WORLD_SPAWN.z) < 20) return false;
      if (Math.hypot(px - JEEP_INITIAL_POS.x, pz - JEEP_INITIAL_POS.z) < 12) return false;
      if (isPointInWater(px, pz)) return false;
      if (getOpenWorldTerrainHeight(px, pz) < WATER_LEVEL + 0.5) return false;
      for (const c of world.clues) {
        if (Math.hypot(px - c.x, pz - c.z) < 9) return false;
      }
      return true;
    };

    if (world.id === 'dark_jungle') {
      // Iconic foreground gnarled Banyan trees flanking Base Camp & Jungle Road
      const heroSpots: Array<[number, number, number]> = [
        [-14, 198, 1.15],
        [20, 192, 1.2],
        [-16, 162, 1.1],
        [18, 146, 1.15],
        [19, 108, 1.1],
      ];
      for (const [hx, hz, hs] of heroSpots) {
        const hy = getOpenWorldTerrainHeight(hx, hz);
        const tree = createHeroJungleTree(barkMat, leafCardMat, hs);
        tree.position.set(hx, hy - 0.25, hz);
        tree.rotation.y = rand() * Math.PI * 2;
        chunkGroup.add(tree);
        this.heroFoliageMeshes.push(tree);
        localCircles.push({ x: hx, z: hz, radius: 1.25 * hs });
      }

      // Whispering Canopy Cave at (56, 118)
      const caveY = getOpenWorldTerrainHeight(56, 118);
      const cave = createCaveEntranceModel(sharedStoneMat, 0x67e8a2);
      cave.position.set(56, caveY - 0.3, 118);
      cave.rotation.y = -Math.PI * 0.45;
      chunkGroup.add(cave);

      // Ancient Khmer Stupas along the Sunken Jungle Temple avenue
      for (const [sx, sz, sc] of [
        [-18, 96, 1.15],
        [20, 74, 1.25],
        [-22, 54, 1.1],
      ]) {
        const sy = getOpenWorldTerrainHeight(sx, sz);
        const stupa = createAncientStupa(stoneMat, accentMat, sc);
        stupa.position.set(sx, sy - 0.1, sz);
        chunkGroup.add(stupa);
        localCircles.push({ x: sx, z: sz, radius: 2.4 * sc });
      }

      // Instanced dense tropical canopy forest
      const treePts: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];
      for (let i = 0; i < 160 && treePts.length < 75; i++) {
        const a = rand() * Math.PI * 2;
        const r = 24 + rand() * 125;
        const tx = world.centerX + Math.cos(a) * r;
        const tz = world.centerZ + Math.sin(a) * r;
        if (!isClearForProp(tx, tz)) continue;
        treePts.push({
          x: tx,
          y: getOpenWorldTerrainHeight(tx, tz),
          z: tz,
          s: 0.9 + rand() * 0.7,
          rot: rand() * Math.PI * 2,
        });
      }
      if (treePts.length > 0) {
        const trunkGeo = new THREE.CylinderGeometry(0.4, 0.72, 7.2, 7);
        trunkGeo.translate(0, 3.6, 0);
        const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treePts.length);
        const cardGeo = new THREE.PlaneGeometry(7.2, 5.6);
        const canopyInst = new THREE.InstancedMesh(cardGeo, leafCardMat, treePts.length * 3);
        let cIdx = 0;
        treePts.forEach((t, idx) => {
          _dummyObj.position.set(t.x, t.y - 0.3, t.z);
          _dummyObj.rotation.set(0, t.rot, 0);
          _dummyObj.scale.set(t.s, t.s, t.s);
          _dummyObj.updateMatrix();
          trunkInst.setMatrixAt(idx, _dummyObj.matrix);
          for (let k = 0; k < 3; k++) {
            const oa = (k / 3) * Math.PI * 2 + t.rot;
            _dummyObj.position.set(t.x + Math.cos(oa) * 1.1, t.y + 6.6 * t.s, t.z + Math.sin(oa) * 1.1);
            _dummyObj.rotation.set(0.32, oa, 0.12);
            _dummyObj.scale.set(t.s, t.s, 1);
            _dummyObj.updateMatrix();
            canopyInst.setMatrixAt(cIdx++, _dummyObj.matrix);
          }
          localCircles.push({ x: t.x, z: t.z, radius: 0.75 * t.s });
        });
        trunkInst.computeBoundingSphere();
        canopyInst.computeBoundingSphere();
        chunkGroup.add(trunkInst, canopyInst);
      }
    } else if (world.id === 'lost_desert') {
      // Sunstone Oasis Palm Grove at (185, 128)
      const oasisPalms: Array<[number, number]> = [
        [178, 120],
        [192, 122],
        [188, 138],
        [176, 134],
        [198, 129],
      ];
      for (const [px, pz] of oasisPalms) {
        const py = getOpenWorldTerrainHeight(px, pz);
        const palm = createPalmTree(barkMat, leafCardMat, 1.05 + rand() * 0.3);
        palm.position.set(px, py - 0.2, pz);
        palm.rotation.y = rand() * Math.PI * 2;
        chunkGroup.add(palm);
        localCircles.push({ x: px, z: pz, radius: 0.65 });
      }
      // Buried Sandstone Ruins & Obelisks at (245, 152) and approach
      for (const [ox, oz, sc] of [
        [245, 152, 1.25],
        [258, 142, 1.0],
        [272, 92, 1.15],
        [308, 72, 1.2],
      ]) {
        const oy = getOpenWorldTerrainHeight(ox, oz);
        const ob = createMonumentObelisk(stoneMat, accentMat, false, sc);
        ob.position.set(ox, oy - 0.5, oz);
        ob.rotation.z = (rand() - 0.5) * 0.16;
        chunkGroup.add(ob);
        localCircles.push({ x: ox, z: oz, radius: 1.5 * sc });
      }
    } else if (world.id === 'mystery_island') {
      // Shattered Galleon Shipwreck on Coral Shoals (-206, 112)
      const ship = createShipwreckModel(barkMat, sharedStoneMat);
      ship.position.set(-206, WATER_LEVEL - 0.3, 112);
      ship.rotation.y = 0.65;
      chunkGroup.add(ship);

      // Tidal Sea-Arch Grotto coastal cave (-288, 136)
      const grottoY = getOpenWorldTerrainHeight(-288, 136);
      const grotto = createCaveEntranceModel(sharedStoneMat, 0x38e8ff);
      grotto.position.set(-288, Math.max(WATER_LEVEL + 0.1, grottoY - 0.3), 136);
      grotto.rotation.y = Math.PI * 0.38;
      chunkGroup.add(grotto);

      // Vine-Draped Coastal Observation Dome (directly honoring user's uploaded key art!)
      const domeY = getOpenWorldTerrainHeight(-240, 162);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(5.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        stoneMat
      );
      dome.position.set(-240, domeY, 162);
      const domeTrim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.28, 8, 24), accentMat);
      domeTrim.rotation.x = Math.PI / 2;
      domeTrim.position.set(-240, domeY + 4.8, 162);
      chunkGroup.add(dome, domeTrim);
      localCircles.push({ x: -240, z: 162, radius: 5.4 });

      // Lush tropical palms across Mystery Island
      for (let i = 0; i < 36; i++) {
        const a = rand() * Math.PI * 2;
        const r = 14 + rand() * 56;
        const px = world.centerX + Math.cos(a) * r;
        const pz = world.centerZ + Math.sin(a) * r;
        if (!isClearForProp(px, pz)) continue;
        const py = getOpenWorldTerrainHeight(px, pz);
        const palm = createPalmTree(barkMat, leafCardMat, 0.95 + rand() * 0.45);
        palm.position.set(px, py - 0.2, pz);
        palm.rotation.y = rand() * Math.PI * 2;
        chunkGroup.add(palm);
        localCircles.push({ x: px, z: pz, radius: 0.65 });
      }
    } else if (world.id === 'forgotten_city') {
      // Colossal Carved Statues, Obelisks & Hovering Cyan Hologram Star-Matrices!
      for (const [cx, cz] of [
        [-210, -135],
        [-235, -162],
        [-255, -148],
        [-195, -118],
      ]) {
        const cy = getOpenWorldTerrainHeight(cx, cz);
        const ob = createMonumentObelisk(stoneMat, accentMat, false, 1.35);
        ob.position.set(cx, cy - 0.2, cz);
        chunkGroup.add(ob);
        localCircles.push({ x: cx, z: cz, radius: 1.8 });

        const holo = createCyanHoloMatrix(1.45);
        holo.position.set(cx, cy + 7.5, cz);
        chunkGroup.add(holo);
        this.holoMatrices.push(holo);
      }
    } else if (world.id === 'frozen_mountain') {
      // Hero Snow Pines & Translucent Ice Crystal Spires
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const r = 18 + rand() * 98;
        const px = world.centerX + Math.cos(a) * r;
        const pz = world.centerZ + Math.sin(a) * r;
        if (!isClearForProp(px, pz)) continue;
        const py = getOpenWorldTerrainHeight(px, pz);
        if (i % 5 === 0) {
          const ice = createCrystalSpireCluster(0xbae6fd, 0x0284c7, 1.0 + rand() * 0.7);
          ice.position.set(px, py - 0.2, pz);
          chunkGroup.add(ice);
          localCircles.push({ x: px, z: pz, radius: 1.5 });
        } else {
          const pine = createSnowPineTree(barkMat, 0.9 + rand() * 0.55);
          pine.position.set(px, py - 0.2, pz);
          pine.rotation.y = rand() * Math.PI * 2;
          chunkGroup.add(pine);
          localCircles.push({ x: px, z: pz, radius: 0.9 });
        }
      }
    } else if (world.id === 'treasure_kingdom') {
      // Royal Gilded Obelisks, Crimson Banners & Ceremonial Fire Braziers lining the Northern Causeway
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
      for (let z = -238; z >= -326; z -= 22) {
        for (const side of [-11.5, 11.5]) {
          const y = getOpenWorldTerrainHeight(side, z);
          const ob = createMonumentObelisk(stoneMat, accentMat, true, 1.15);
          ob.position.set(side, y - 0.2, z);
          chunkGroup.add(ob);
          localCircles.push({ x: side, z, radius: 1.5 });

          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), flameMat);
          flame.position.set(side * 0.65, y + 2.4, z);
          chunkGroup.add(flame);
        }
      }
    }
  }

  private buildWildlife(): void {
    // 8 Soaring Birds over Dark Jungle & Emerald Cove
    const birdAnchors: Array<[number, number, number]> = [
      [0, 165, 22],
      [-55, 168, 19],
      [-180, 155, 24],
      [18, 110, 25],
      [210, 105, 28],
      [-160, -100, 26],
      [205, -145, 30],
      [0, -270, 28],
    ];
    birdAnchors.forEach(([cx, cz, alt], idx) => {
      const rig = createWildlifeBird();
      this.worldGroup.add(rig.root);
      this.birds.push({
        rig,
        cx,
        cz,
        radius: 18 + (idx % 3) * 10,
        altitude: alt,
        angle: idx * 0.9,
        speed: 0.35 + (idx % 3) * 0.1,
        phase: idx * 1.4,
      });
    });

    // 5 Grazing Deer in peaceful clearings
    const deerSpots: Array<[number, number]> = [
      [-18, 182],
      [28, 162],
      [-14, 128],
      [42, 152],
      [-218, 168],
    ];
    deerSpots.forEach(([hx, hz], idx) => {
      const mesh = createWildlifeDeer();
      const y = getOpenWorldTerrainHeight(hx, hz);
      mesh.position.set(hx, y, hz);
      this.worldGroup.add(mesh);
      this.deer.push({
        mesh,
        homeX: hx,
        homeZ: hz,
        angle: idx * 1.3,
        speed: 0.25 + (idx % 2) * 0.1,
        radius: 4.5,
      });
    });
  }

  private buildPlayer(): void {
    this.playerRig = createAdventurerModel(this.textures);
    this.scene.add(this.playerRig.root);
  }

  private buildParticlesAndAtmosphere(): void {
    const pGeo = new THREE.OctahedronGeometry(0.16, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    this.particleMesh.frustumCulled = false;
    this.particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.1,
        color: new THREE.Color(0xffd773),
      });
      _dummyObj.position.set(0, -100, 0);
      _dummyObj.scale.set(0, 0, 0);
      _dummyObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    this.scene.add(this.particleMesh);

    const mGeo = new THREE.OctahedronGeometry(0.08, 0);
    const mMat = new THREE.MeshBasicMaterial({ color: 0xffe799, transparent: true, opacity: 0.72 });
    this.ambientMoteMesh = new THREE.InstancedMesh(mGeo, mMat, AMBIENT_MOTE_COUNT);
    this.ambientMoteMesh.frustumCulled = false;
    for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
      this.ambientMotes.push({
        x: (Math.random() - 0.5) * 44,
        y: 1 + Math.random() * 8,
        z: (Math.random() - 0.5) * 44,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.8,
        scale: 0.6 + Math.random() * 0.8,
      });
    }
    this.scene.add(this.ambientMoteMesh);

    // Night Starfield
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.2 + Math.random() * 0.8);
      const r = 460;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe6f0ff,
      size: 2.2,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    // Volumetric Sky Clouds
    this.cloudGroup = new THREE.Group();
    this.cloudMaterials = [];
    const puffGeo = new THREE.SphereGeometry(1, 8, 6);
    for (let c = 0; c < 14; c++) {
      const cg = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({
        color: 0xf0eee4,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      this.cloudMaterials.push(mat);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(puffGeo, mat);
        puff.position.set((p - 1) * 18, p === 1 ? 4 : 0, (p % 2) * 8);
        puff.scale.set(22, 8.5, 16);
        cg.add(puff);
      }
      const a = (c / 14) * Math.PI * 2;
      const rad = 110 + (c % 3) * 115;
      cg.position.set(Math.cos(a) * rad, 95 + (c % 3) * 16, Math.sin(a) * rad);
      this.cloudGroup.add(cg);
    }
    this.cloudGroup.visible = this.graphicsConfig.cloudsEnabled;
    this.scene.add(this.cloudGroup);

    // Rain Streak InstancedMesh
    const rainGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.35, 3);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xbcd4e6,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_DROP_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    for (let i = 0; i < RAIN_DROP_COUNT; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 44,
        y: Math.random() * 24,
        z: (Math.random() - 0.5) * 44,
        speed: 24 + Math.random() * 10,
      });
    }
    this.scene.add(this.rainMesh);
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    hex: number,
    count: number,
    speed = 4.5,
    size = 0.22
  ): void {
    const scaledCount = Math.max(1, Math.round(count * this.graphicsConfig.particleMultiplier));
    for (let i = 0; i < scaledCount; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_COUNT;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.6 + Math.random() * speed * 0.75;
      p.vz = Math.sin(a) * spd;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.size = size * (0.7 + Math.random() * 0.6);
      p.color.setHex(hex);
    }
  }

  /**
   * Resets or restores seamless open-world expedition state (NO level reloading!).
   */
  public loadWorld(_worldId: WorldId, saveData: SaveProgressData | null): void {
    this.resetExpeditionState(saveData);
  }

  private resetExpeditionState(save: SaveProgressData | null): void {
    this.activeVehicle = 'none';
    this.jeepSpeed = 0;
    this.jeepSteerAngle = 0;
    this.outcomeTriggered = false;
    this.isClimbing = false;
    this.isCrouching = false;
    this.isSprinting = false;
    this.attackTimer = 0;
    this.attackCooldown = 0;

    if (save) {
      this.playerX = save.playerX;
      this.playerZ = save.playerZ;
      this.playerYaw = save.playerYaw;
      this.jeepX = save.jeepX;
      this.jeepZ = save.jeepZ;
      this.jeepYaw = save.jeepYaw;
      this.boats[0].x = save.boatX;
      this.boats[0].z = save.boatZ;
      this.boats[0].yaw = save.boatYaw;
      this.playerHealth = save.health;
      this.playerEnergy = save.energy;
      this.completedWorldIds = new Set(save.completedWorldIds);
      this.solvedTempleIds = new Set(save.solvedTempleIds);
      this.discoveredLocationIds = new Set(save.discoveredLocationIds);
      this.collectedClueIds = new Set(save.collectedClueIds);
      this.discoveredClueIds = new Set(save.discoveredClueIds);
      this.twistRevealed = save.twistRevealed;
      this.unlockedAchievements = new Set(save.unlockedAchievements);
      this.urnsBroken = save.urnsBroken;
      this.sideQuestAccepted = save.sideQuestAccepted;
      this.sideQuestCompleted = save.sideQuestCompleted;
      this.hasExploredJungle = save.hasExploredJungle;
      this.guardiansDefeated = save.guardiansDefeated;
      this.damageTaken = save.damageTaken;
      this.elapsedSeconds = save.elapsedSeconds;
      this.activeWaypoint = save.activeWaypoint ?? DEFAULT_INITIAL_WAYPOINT;
      this.relicGold = save.relicGold ?? 120;
      this.equippedGear = save.equippedGear ?? 'runic_blade';
      this.ownedGear = new Set(save.ownedGear ?? ['runic_blade']);
      this.selectedRole = save.selectedRole ?? 'scout';
      this.collectedArtifactIds = new Set(save.collectedArtifactIds ?? []);
      this.storedArtifactIds = new Set(save.storedArtifactIds ?? []);
      this.solvedMysteryIds = new Set(save.solvedMysteryIds ?? []);
      this.completedVillageQuestIds = new Set(save.completedVillageQuestIds ?? []);
      this.jeepUpgraded = Boolean(save.jeepUpgraded);
      this.boatUpgraded = Boolean(save.boatUpgraded);
    } else {
      this.playerX = OPEN_WORLD_SPAWN.x;
      this.playerZ = OPEN_WORLD_SPAWN.z;
      this.playerYaw = OPEN_WORLD_SPAWN.yaw;
      this.jeepX = JEEP_INITIAL_POS.x;
      this.jeepZ = JEEP_INITIAL_POS.z;
      this.jeepYaw = JEEP_INITIAL_POS.yaw;
      this.boats[0].x = BOAT_INITIAL_POS.x;
      this.boats[0].z = BOAT_INITIAL_POS.z;
      this.boats[0].yaw = BOAT_INITIAL_POS.yaw;
      this.boats[1].x = ISLAND_BOAT_POS.x;
      this.boats[1].z = ISLAND_BOAT_POS.z;
      this.boats[1].yaw = ISLAND_BOAT_POS.yaw;
      this.playerHealth = 100;
      this.playerEnergy = 100;
      this.completedWorldIds.clear();
      this.solvedTempleIds.clear();
      this.discoveredLocationIds = new Set(['loc_jungle_camp']);
      this.collectedClueIds.clear();
      this.discoveredClueIds.clear();
      this.twistRevealed = false;
      this.unlockedAchievements.clear();
      this.urnsBroken = 0;
      this.sideQuestAccepted = false;
      this.sideQuestCompleted = false;
      this.hasExploredJungle = false;
      this.guardiansDefeated = 0;
      this.damageTaken = 0;
      this.elapsedSeconds = 0;
      this.activeWaypoint = DEFAULT_INITIAL_WAYPOINT;
      this.relicGold = 120;
      this.equippedGear = 'runic_blade';
      this.ownedGear = new Set(['runic_blade']);
      this.selectedRole = 'scout';
      this.collectedArtifactIds.clear();
      this.storedArtifactIds.clear();
      this.solvedMysteryIds.clear();
      this.completedVillageQuestIds.clear();
      this.jeepUpgraded = false;
      this.boatUpgraded = false;
    }

    this.playerOxygen = 100;
    this.isUnderwater = false;
    this.waterDepth = 0;
    this.targetDiveDepth = 0;
    this.activeWorldEvent = null;
    this.nextEventTimer = 14;
    this.activeTeamPing = null;
    if (this.eventBeaconRig) this.eventBeaconRig.group.visible = false;

    this.playerY = getOpenWorldTerrainHeight(this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerGrounded = true;
    this.camYaw = this.playerYaw;
    this.camTargetYaw = this.playerYaw;
    this.camPitch = 0.24;
    this.camTargetPitch = 0.24;
    this.camManualCooldown = 0;
    this.currentRegionId = getOpenWorldRegionAt(this.playerX, this.playerZ);

    // Sync all 6 region runtimes (doors, clues, guardians)
    for (const [regionId, rt] of this.regions) {
      const solved = this.solvedTempleIds.has(regionId);
      rt.doorOpenProgress = solved ? 1 : 0;
      rt.doorBlockers.forEach((b) => (b.active = !solved));
      rt.templeRig.leftDoor.position.x = -1.42 - rt.doorOpenProgress * 2.55;
      rt.templeRig.rightDoor.position.x = 1.42 + rt.doorOpenProgress * 2.55;
      rt.templeRig.sealRing.visible = !solved;
      rt.templeRig.treasureRelic.visible = !this.completedWorldIds.has(regionId);

      rt.guardianX = rt.world.guardianX;
      rt.guardianZ = rt.world.guardianZ;
      rt.guardianHealth = rt.world.monsterProfile.maxHealth;
      rt.guardianState = 'patrol';
      rt.guardianRig.root.visible = true;
      rt.guardianRig.root.position.set(
        rt.guardianX,
        getOpenWorldTerrainHeight(rt.guardianX, rt.guardianZ),
        rt.guardianZ
      );
    }

    for (const [clueId, shrine] of this.clueShrines) {
      const found = this.collectedClueIds.has(clueId);
      shrine.tablet.visible = !found;
      shrine.beacon.visible = !found;
    }

    for (const [artId, siteRig] of this.underwaterSites) {
      const collected = this.collectedArtifactIds.has(artId);
      siteRig.artifactMesh.visible = !collected;
      siteRig.beaconMesh.visible = !collected;
    }

    this.destructibleUrns.forEach((u, idx) => {
      u.broken = idx < this.urnsBroken;
      u.mesh.visible = !u.broken;
    });

    this.syncVehicleTransforms(0);
    this.updateRegionStreaming(true);
    this.snapCameraImmediate();
    this.showBanner('Welcome to the Open World — Visit Base Camp (B), Drive the Jeep, or Dive Emerald Bay', 4.5);
    this.emitHud();
  }

  /**
   * Developer / automated test helper via URL query ?spawn=camp|dock|desert|mountain|island|city|kingdom.
   */
  public applyDevSpawnPreset(preset: string): void {
    const map: Record<string, { x: number; z: number; yaw: number }> = {
      camp: OPEN_WORLD_SPAWN,
      jeep: { x: 4.5, z: 205.5, yaw: Math.PI * 0.85 },
      village: { x: -51.8, z: 180.5, yaw: -Math.PI * 0.65 },
      underwater: { x: -132, z: 168, yaw: Math.PI },
      dock: { x: -66, z: 171, yaw: -Math.PI * 0.5 },
      desert: { x: 215, z: 108, yaw: Math.PI * 0.72 },
      island: { x: -214, z: 158, yaw: -Math.PI * 0.65 },
      city: { x: -195, z: -115, yaw: -Math.PI * 0.72 },
      mountain: { x: 196, z: -135, yaw: Math.PI * 0.72 },
      kingdom: { x: 0, z: -245, yaw: Math.PI },
    };
    const target = map[preset];
    if (!target) return;
    this.activeVehicle = 'none';
    this.playerX = target.x;
    this.playerZ = target.z;
    this.playerYaw = target.yaw;
    this.camYaw = target.yaw;
    this.camTargetYaw = target.yaw;
    this.camTargetPitch = 0.24;
    this.camPitch = 0.24;
    this.camManualCooldown = 0;
    this.camTargetYaw = target.yaw;
    this.camTargetPitch = 0.24;
    this.camPitch = 0.24;
    this.camManualCooldown = 0;
    const terrainH = getOpenWorldTerrainHeight(target.x, target.z);
    if (preset === 'underwater') {
      this.playerY = WATER_LEVEL - 0.85;
      this.isInWater = true;
      this.isSwimming = true;
      this.isUnderwater = false;
      this.targetDiveDepth = 0;
    } else {
      this.playerY = terrainH;
      this.isUnderwater = false;
      this.targetDiveDepth = 0;
    }
    this.currentRegionId = getOpenWorldRegionAt(this.playerX, this.playerZ);
    this.updateRegionStreaming(true);
    this.evaluateInteractionPrompt();
    this.snapCameraImmediate();
    this.emitHud();
  }

  public buyOrEquipGear(gearId: EquipmentId): { ok: boolean; message: string } {
    const spec = getEquipmentSpec(gearId);
    let boughtNew = false;
    if (!this.ownedGear.has(gearId)) {
      if (this.relicGold < spec.costGold) {
        const msg = `Need ${spec.costGold} Relic Gold to unlock ${spec.name}.`;
        this.showBanner(msg, 2.6);
        return { ok: false, message: msg };
      }
      this.relicGold -= spec.costGold;
      this.ownedGear.add(gearId);
      boughtNew = true;
    }
    this.equippedGear = gearId;
    this.audio.playGearEquip();
    if (boughtNew) this.audio.playGoldCoin();
    const msg = `Equipped ${spec.name} (${spec.tagline}).`;
    this.showBanner(msg, 2.8);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public selectSquadRole(roleId: SquadRoleId): void {
    this.selectedRole = roleId;
    const role = getSquadCharacter(roleId);
    this.audio.playGearEquip();
    this.showBanner(`Active Role: ${role.name} (${role.roleTitle}) — ${role.abilityName}`, 3.4);
    this.emitHud();
  }

  public storeCollectedArtifacts(): { stored: number; goldEarned: number } {
    let added = 0;
    for (const id of this.collectedArtifactIds) {
      if (!this.storedArtifactIds.has(id)) {
        this.storedArtifactIds.add(id);
        added++;
      }
    }
    const goldEarned = added * 35;
    if (added > 0) {
      this.relicGold += goldEarned;
      this.audio.playGoldCoin();
      this.audio.playVictoryFanfare();
      this.showBanner(`Stored ${added} Artifact${added > 1 ? 's' : ''} in Base Camp Vault (+${goldEarned} Gold)`, 3.4);
      this.emitHud();
    }
    return { stored: added, goldEarned };
  }

  public upgradeVehicle(kind: 'jeep' | 'boat'): { ok: boolean; message: string } {
    const cost = kind === 'jeep' ? 85 : 80;
    if ((kind === 'jeep' && this.jeepUpgraded) || (kind === 'boat' && this.boatUpgraded)) {
      return { ok: true, message: 'Upgrade already installed.' };
    }
    if (this.relicGold < cost) {
      const msg = `Need ${cost} Relic Gold for ${kind === 'jeep' ? 'Jeep Turbo Tune' : 'Twin-Prop Boat'}.`;
      this.showBanner(msg, 2.8);
      return { ok: false, message: msg };
    }
    this.relicGold -= cost;
    if (kind === 'jeep') this.jeepUpgraded = true;
    else this.boatUpgraded = true;
    this.audio.playVehicleUpgrade();
    const msg =
      kind === 'jeep'
        ? 'Overland 4x4 Jeep Upgraded (+25% Top Speed & Torque)!'
        : 'Expedition Motor Boat Upgraded (+25% Ocean Speed)!';
    this.showBanner(msg, 3.4);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public recallVehiclesToCamp(): void {
    if (this.activeVehicle === 'none') {
      this.jeepX = JEEP_INITIAL_POS.x;
      this.jeepZ = JEEP_INITIAL_POS.z;
      this.jeepYaw = JEEP_INITIAL_POS.yaw;
      this.jeepSpeed = 0;
      this.boats[0].x = BOAT_INITIAL_POS.x;
      this.boats[0].z = BOAT_INITIAL_POS.z;
      this.boats[0].yaw = BOAT_INITIAL_POS.yaw;
      this.boats[0].speed = 0;
      this.syncVehicleTransforms(0);
      this.audio.playJeepHorn();
      this.showBanner('Overland Jeep & Emerald Cove Boat prepped at staging bays', 3.0);
      this.emitHud();
    }
  }

  public solveMysteryCase(caseId: string): { ok: boolean; message: string } {
    const mystery = MYSTERY_CASES.find((c) => c.id === caseId);
    if (!mystery) return { ok: false, message: 'Mystery dossier not found.' };
    const isNew = !this.solvedMysteryIds.has(caseId);
    let reward = 0;
    if (isNew) {
      this.solvedMysteryIds.add(caseId);
      const roleMult = getSquadCharacter(this.selectedRole).goldBonusMult;
      reward = Math.round(mystery.rewardGold * roleMult);
      this.relicGold += reward;
      this.audio.playClueChime();
      this.audio.playVictoryFanfare();
      this.showBanner(`Mystery Solved: ${mystery.unlockedLocationName} (+${reward} Gold)`, 4.0);
    } else {
      this.audio.playWaypointPing();
    }
    this.activeWaypoint = {
      id: `wp_mystery_${mystery.id}`,
      label: mystery.unlockedLocationName,
      regionId: mystery.targetRegionId,
      x: mystery.targetX,
      z: mystery.targetZ,
      kind: mystery.targetKind,
    };
    this.emitHud();
    return {
      ok: true,
      message: isNew
        ? `Coordinates decoded! GPS locked to ${mystery.unlockedLocationName} (+${reward}g).`
        : `GPS locked to ${mystery.unlockedLocationName}.`,
    };
  }

  public completeTradeOffer(npcId: NpcId, offerId: string): { ok: boolean; message: string } {
    const npc = getVillageNpc(npcId);
    const offer = npc.trades.find((t) => t.id === offerId);
    if (!offer) return { ok: false, message: 'Offer not found.' };
    if (offer.kind === 'equipment' && offer.equipmentId && this.ownedGear.has(offer.equipmentId)) {
      this.equippedGear = offer.equipmentId;
      this.emitHud();
      return { ok: true, message: `${offer.name} is already owned — equipped now!` };
    }
    if (offer.kind === 'vehicle_upgrade' && offer.vehicleKind) {
      if ((offer.vehicleKind === 'jeep' && this.jeepUpgraded) || (offer.vehicleKind === 'boat' && this.boatUpgraded)) {
        return { ok: false, message: 'Upgrade already installed.' };
      }
    }
    if (offer.kind === 'clue_unlock' && offer.clueId && this.discoveredClueIds.has(offer.clueId)) {
      return { ok: false, message: 'This chronicle clue is already deciphered.' };
    }
    if (this.relicGold < offer.costGold) {
      return { ok: false, message: `Insufficient Relic Gold (${offer.costGold} required).` };
    }
    this.relicGold -= offer.costGold;
    if (offer.kind === 'equipment' && offer.equipmentId) {
      this.ownedGear.add(offer.equipmentId);
      this.equippedGear = offer.equipmentId;
      this.audio.playGearEquip();
    } else if (offer.kind === 'vehicle_upgrade' && offer.vehicleKind) {
      if (offer.vehicleKind === 'jeep') this.jeepUpgraded = true;
      else this.boatUpgraded = true;
      this.audio.playVehicleUpgrade();
    } else if (offer.kind === 'clue_unlock' && offer.clueId) {
      this.discoveredClueIds.add(offer.clueId);
      this.collectedClueIds.add(offer.clueId);
      const shrine = this.clueShrines.get(offer.clueId);
      if (shrine) {
        shrine.tablet.visible = false;
        shrine.beacon.visible = false;
      }
      this.audio.playClueChime();
    } else if (offer.kind === 'heal_elixir') {
      this.playerHealth = 100;
      this.playerEnergy = 100;
      this.playerOxygen = 100;
      this.audio.playHealRestore();
    }
    this.audio.playGoldCoin();
    this.showBanner(`Traded with ${npc.name}: ${offer.name}`, 3.0);
    this.checkAchievements();
    this.emitHud();
    return { ok: true, message: `Acquired ${offer.name}!` };
  }

  public claimVillageQuest(npcId: NpcId): { ok: boolean; message: string } {
    const npc = getVillageNpc(npcId);
    if (this.completedVillageQuestIds.has(npc.sideMissionId)) {
      return { ok: false, message: 'Mission reward already claimed.' };
    }
    let ready = false;
    if (npcId === 'elena_vance') {
      ready = this.urnsBroken >= 3;
    } else if (npcId === 'kaelen_boatwright') {
      ready = this.collectedArtifactIds.has('art_sunken_astrolabe');
    } else if (npcId === 'sura_merchant') {
      ready =
        this.discoveredLocationIds.has('loc_desert_oasis') &&
        Array.from(this.discoveredClueIds).some((id) => id.startsWith('ld_'));
    } else if (npcId === 'elder_taro') {
      ready = this.solvedMysteryIds.size >= 2;
    }
    if (!ready) {
      return { ok: false, message: 'Mission objective not yet met.' };
    }
    this.completedVillageQuestIds.add(npc.sideMissionId);
    if (npcId === 'elena_vance') this.sideQuestCompleted = true;
    const roleMult = getSquadCharacter(this.selectedRole).goldBonusMult;
    const gold = Math.round(npc.sideMissionRewardGold * roleMult);
    this.relicGold += gold;
    this.playerHealth = 100;
    this.playerEnergy = 100;
    this.audio.playGoldCoin();
    this.audio.playVictoryFanfare();
    this.showBanner(`${npc.sideMissionTitle} Completed! +${gold} Relic Gold`, 3.6);
    this.checkAchievements();
    this.emitHud();
    return { ok: true, message: `Mission complete! Earned +${gold} Relic Gold.` };
  }

  public triggerTeamPing(kind: TeamPingKind): void {
    const role = getSquadCharacter(this.selectedRole);
    this.activeTeamPing = createTeamPing(
      kind,
      this.selectedRole,
      this.playerX,
      this.playerZ,
      Date.now()
    );
    this.audio.playTeamPing();
    this.showBanner(`Team Comms Ping: ${this.activeTeamPing.label} (${role.name})`, 2.6);
    this.emitHud();
  }

  public setGpsWaypoint(wp: GpsWaypoint | null): void {
    this.activeWaypoint = wp;
    if (wp) {
      this.audio.playWaypointPing();
      this.showBanner(`GPS Waypoint Set: ${wp.label}`, 2.8);
    } else {
      this.showBanner('GPS Waypoint Cleared', 2.0);
    }
    this.emitHud();
  }

  public playPuzzleRingSound(): void {
    this.audio.unlockFromUserGesture();
    this.audio.playPuzzleRingTurn();
  }

  public playPuzzleWrongSound(): void {
    this.audio.unlockFromUserGesture();
    this.audio.playPuzzleWrong();
  }

  public playSfxPreview(kind: SfxPreviewKind): void {
    this.audio.playSfxPreview(kind);
  }

  public unlockAudio(): void {
    this.audio.unlockFromUserGesture();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.audio.pauseAmbience(paused);
    if (paused) {
      this.clearStuckInputs();
      this.stopLoop();
      if (this.needsRender && !this.contextLost) {
        this.renderSingleFrame();
      }
    } else {
      this.smoothedDt = 1 / 60;
      this.lastTimestamp = performance.now();
      this.scheduleNextFrame();
    }
  }

  public unstuckToSafeCamp(): void {
    this.clearStuckInputs();
    this.isClimbing = false;
    this.climbTimer = 0;
    this.isCrouching = false;
    this.isUnderwater = false;
    this.playerVy = 0;
    this.playerGrounded = true;

    // Pick nearest open regional camp clearing
    let nearest = REGION_ANCHORS[0];
    let bestDist = Infinity;
    for (const anchor of REGION_ANCHORS) {
      const d = Math.hypot(this.playerX - anchor.campX, this.playerZ - anchor.campZ);
      if (d < bestDist) {
        bestDist = d;
        nearest = anchor;
      }
    }

    if (this.activeVehicle === 'boat') {
      const boat = this.boats[this.activeBoatIndex];
      boat.x = BOAT_INITIAL_POS.x;
      boat.z = BOAT_INITIAL_POS.z;
      boat.yaw = -Math.PI / 2;
      boat.speed = 0;
      this.boatThrottleAbs = 0;
      this.boatSteerAbs = 0;
      this.boatHandbrake = false;
      this.playerX = boat.x;
      this.playerZ = boat.z;
      this.playerY = WATER_LEVEL + 0.52;
      this.playerYaw = boat.yaw;
      this.showBanner('Unstuck: Boat returned to open bay channel', 2.8);
    } else {
      const isJungleBase = nearest.id === 'dark_jungle';
      const rawSafeX = isJungleBase ? OPEN_WORLD_SPAWN.x : nearest.campX - 7.5;
      const rawSafeZ = isJungleBase ? OPEN_WORLD_SPAWN.z : nearest.campZ + 2.5;
      this.currentRegionId = nearest.id;
      this.updateRegionStreaming(true);
      const { circles, boxes } = this.getActiveCollisions();
      const colRadius = this.activeVehicle === 'jeep' ? 1.65 : 0.6;
      const resolved = resolvePlayerCollisions(rawSafeX, rawSafeZ, colRadius, circles, boxes);
      const safeX = resolved.x;
      const safeZ = resolved.z;
      const safeY = getOpenWorldTerrainHeight(safeX, safeZ);
      const faceYaw = isJungleBase
        ? OPEN_WORLD_SPAWN.yaw
        : Math.atan2(nearest.templeX - safeX, nearest.templeZ - safeZ);

      this.playerX = safeX;
      this.playerZ = safeZ;
      this.playerY = safeY;
      this.playerYaw = faceYaw;
      if (this.activeVehicle === 'jeep') {
        this.jeepX = safeX;
        this.jeepZ = safeZ;
        this.jeepYaw = faceYaw;
        this.jeepSpeed = 0;
        this.jeepThrottleAbs = 0;
        this.jeepSteerAbs = 0;
        this.jeepHandbrake = false;
        this.playerY = safeY + 0.72;
      }
      const world = getWorldById(nearest.id);
      this.showBanner(`Unstuck: Returned safely to ${world.zoneLabels.spawn}`, 2.8);
    }

    this.currentRegionId = getOpenWorldRegionAt(this.playerX, this.playerZ);
    this.updateRegionStreaming(true);
    this.camYaw = this.playerYaw;
    this.camPitch = 0.24;
    this.snapCameraImmediate();
    this.syncVehicleTransforms(0);
    this.emitHud();
  }

  public applySettings(next: GameSettings): void {
    this.settings = { ...next };
    this.graphicsConfig = resolveGraphicsConfig(this.settings);
    this.audio.configure(
      this.settings.masterVolume,
      this.settings.muted,
      this.settings.musicVolume,
      this.settings.sfxVolume
    );
    const baseDpr = this.isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 0.65 : Math.min(2, baseDpr * this.graphicsConfig.renderScale)
    );
    this.renderer.toneMappingExposure = this.graphicsConfig.exposure;
    this.cloudGroup.visible = this.graphicsConfig.cloudsEnabled;
    if (this.settings.weatherMode !== 'auto') {
      this.weather = this.settings.weatherMode;
      this.audio.setWeatherAmbience(this.weather);
    }
  }

  public setEnvironmentOverrides(weather: WeatherType | null, timeOfDay: number | null): void {
    if (weather) {
      this.weather = weather;
      this.settings.weatherMode = weather;
      this.audio.setWeatherAmbience(weather);
    }
    if (timeOfDay !== null && Number.isFinite(timeOfDay)) {
      this.timeOfDay = ((timeOfDay % 24) + 24) % 24;
    }
    this.updateAtmosphere(0);
    this.emitHud();
  }

  public toggleCinemaMode(): void {
    this.cinemaMode = !this.cinemaMode;
    this.showBanner(
      this.cinemaMode ? 'Cinematic Exploration Mode Enabled (Press H to restore HUD)' : 'Expedition HUD Restored',
      2.2
    );
    this.emitHud();
  }

  public setCinemaMode(enabled: boolean): void {
    this.cinemaMode = enabled;
    this.emitHud();
  }

  public setTouchMove(x: number, y: number, sprint: boolean): void {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveY = clamp(y, -1, 1);
    this.touchSprint = sprint;
  }

  public acceptSideQuest(): void {
    this.talkedToNpc = true;
    this.sideQuestAccepted = true;
    this.audio.playNpcGreet();
    this.showBanner('Side Quest Accepted: Shatter 3 Ancient Sealed Urns along the Jungle Road', 3.4);
    this.checkAchievements();
    this.emitHud();
  }

  public completeSideQuest(): void {
    if (!this.sideQuestAccepted || this.urnsBroken < 3 || this.sideQuestCompleted) return;
    this.sideQuestCompleted = true;
    this.playerHealth = 100;
    this.playerEnergy = 100;
    this.audio.playVictoryFanfare();
    this.showBanner('Dr. Elena Vance blessed your expedition — Full Health & Energy restored!', 3.8);
    this.checkAchievements();
    this.emitHud();
  }

  public triggerJump(): void {
    if (this.paused || this.outcomeTriggered) return;
    if (this.activeVehicle !== 'none') return; // Handbrake handled continuously
    if (this.isClimbing) return;

    const ledge = findNearbyClimbLedge(this.playerX, this.playerZ, this.playerY);
    if (ledge) {
      this.isClimbing = true;
      this.climbTimer = 0;
      this.climbStartPos.set(this.playerX, this.playerY, this.playerZ);
      const dx = ledge.x - this.playerX;
      const dz = ledge.z - this.playerZ;
      const d = Math.hypot(dx, dz) || 1;
      this.climbTargetPos.set(
        ledge.x - (dx / d) * Math.min(0.6, ledge.radius * 0.3),
        ledge.topY,
        ledge.z - (dz / d) * Math.min(0.6, ledge.radius * 0.3)
      );
      this.playerYaw = Math.atan2(dx, dz);
      this.playerGrounded = false;
      this.audio.playClimbGrip();
      return;
    }

    if (this.playerGrounded && !this.isSwimming) {
      this.playerVy = 8.4;
      this.playerGrounded = false;
      this.audio.playJump();
    }
  }

  public triggerFantasyAttack(): void {
    if (this.paused || this.outcomeTriggered || this.activeVehicle !== 'none') return;
    // When swimming in deep water, pressing F dives beneath the waves!
    if (this.isSwimming || this.isUnderwater) {
      this.targetDiveDepth = Math.min(3.8, Math.max(2.3, this.targetDiveDepth + 1.2));
      this.isUnderwater = true;
      this.showBanner('Diving Underwater — Hold F deeper, Space to surface, E to recover relics', 2.4);
      this.audio.playSwimStroke();
      this.emitHud();
      return;
    }
    if (this.attackCooldown > 0 || this.playerEnergy < 12 || this.isClimbing) return;

    this.attackTimer = 0.38;
    this.attackCooldown = 0.56;
    this.attackHitDone = false;
    this.playerEnergy = Math.max(0, this.playerEnergy - 12);
    this.audio.playFantasyAttack();
    this.spawnParticleBurst(
      this.playerX + Math.sin(this.playerYaw) * 1.4,
      this.playerY + 1.25,
      this.playerZ + Math.cos(this.playerYaw) * 1.4,
      0xffd773,
      10,
      3.8,
      0.18
    );
  }

  public triggerInteract(): void {
    if (this.paused || this.outcomeTriggered) return;

    // If inside Jeep or Boat, pressing E exits cleanly!
    if (this.activeVehicle === 'jeep') {
      this.exitJeep();
      return;
    }
    if (this.activeVehicle === 'boat') {
      this.exitBoat();
      return;
    }

    if (!this.activePrompt) return;
    const prompt = this.activePrompt;

    if (prompt.type === 'board_jeep') {
      this.activeVehicle = 'jeep';
      this.jeepSpeed = 0;
      this.showBanner('Driving Overland 4x4 Jeep — W/S Drive, A/D Steer, G Horn, Space Brake, E Exit', 3.6);
      this.audio.playJeepIgnition();
      this.emitHud();
      return;
    }

    if (prompt.type === 'board_boat') {
      const idx = this.boats.findIndex((b) => b.id === prompt.id);
      this.activeBoatIndex = idx >= 0 ? idx : 0;
      this.activeVehicle = 'boat';
      this.boats[this.activeBoatIndex].speed = 0;
      this.showBanner('Sailing Expedition Boat — W/S Throttle, A/D Rudder, E Disembark', 3.4);
      this.audio.playBoatStart();
      this.emitHud();
      return;
    }

    if (prompt.type === 'clue') {
      if (!this.collectedClueIds.has(prompt.id)) {
        this.collectedClueIds.add(prompt.id);
        this.discoveredClueIds.add(prompt.id);
        const shrine = this.clueShrines.get(prompt.id);
        if (shrine) {
          shrine.tablet.visible = false;
          shrine.beacon.visible = false;
        }
        const clue = ALL_OPEN_WORLD_CLUES.find((c) => c.id === prompt.id);
        const lore = getClueLore(prompt.id);
        this.audio.playClueChime();
        this.spawnParticleBurst(this.playerX, this.playerY + 1.8, this.playerZ, 0xffd773, 18, 5, 0.22);
        this.showBanner(
          lore ? `Clue Found: ${lore.heading} — ${clue?.hint ?? ''}` : `Clue Collected: ${clue?.title ?? ''}`,
          4.2
        );
        this.checkAchievements();
        this.emitHud();
      }
      return;
    }

    if (prompt.type === 'temple_puzzle' && prompt.regionId) {
      this.activePuzzleRegionId = prompt.regionId;
      this.audio.playTempleLocked();
      this.callbacks.onOpenPuzzle(prompt.regionId);
      return;
    }

    if (prompt.type === 'treasure_chest' && prompt.regionId) {
      this.claimRegionTreasure(prompt.regionId);
      return;
    }

    if (prompt.type === 'shrine_heal' || prompt.type === 'camp_rest') {
      this.playerHealth = 100;
      this.playerEnergy = 100;
      this.audio.playHealRestore();
      this.spawnParticleBurst(this.playerX, this.playerY + 1.2, this.playerZ, 0x67e8a2, 16, 4.2, 0.2);
      this.showBanner('Rested at Expedition Hearth — Health & Energy Fully Restored', 2.8);
      this.emitHud();
      return;
    }

    if (prompt.type === 'npc_talk') {
      this.talkedToNpc = true;
      this.audio.playNpcGreet();
      this.checkAchievements();
      this.callbacks.onOpenNpcDialogue(prompt.npcId ?? 'elena_vance');
      this.emitHud();
      return;
    }

    if (prompt.type === 'base_camp_table') {
      this.audio.playGearEquip();
      this.callbacks.onOpenBaseCamp();
      return;
    }

    if (prompt.type === 'underwater_artifact') {
      const site = UNDERWATER_ARTIFACT_SITES.find((s) => s.id === prompt.id);
      if (site && !this.collectedArtifactIds.has(site.id)) {
        this.collectedArtifactIds.add(site.id);
        const roleMult = getSquadCharacter(this.selectedRole).goldBonusMult;
        const gold = Math.round(site.rewardGold * roleMult);
        this.relicGold += gold;
        const rig = this.underwaterSites.get(site.id);
        if (rig) {
          rig.artifactMesh.visible = false;
          rig.beaconMesh.visible = false;
        }
        this.audio.playUnderwaterArtifact();
        this.spawnParticleBurst(site.x, this.playerY + 0.6, site.z, 0x5eead4, 22, 4.5, 0.22);
        this.showBanner(`Submerged Artifact Recovered: ${site.name} (+${gold} Relic Gold)`, 4.2);
        this.emitHud();
      }
      return;
    }

    if (prompt.type === 'world_event' && this.activeWorldEvent && !this.activeWorldEvent.completed) {
      const roleMult = getSquadCharacter(this.selectedRole).goldBonusMult;
      const gold = Math.round(this.activeWorldEvent.rewardGold * roleMult);
      this.relicGold += gold;
      this.activeWorldEvent.completed = true;
      if (this.eventBeaconRig) this.eventBeaconRig.group.visible = false;
      this.audio.playTreasureChestOpen();
      this.spawnParticleBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0xfbbf24, 24, 5.5, 0.24);
      this.showBanner(`World Event Claimed: ${this.activeWorldEvent.title} (+${gold} Relic Gold)`, 4.0);
      this.activeWorldEvent = null;
      this.nextEventTimer = 55;
      this.emitHud();
    }
  }

  private exitJeep(): void {
    this.activeVehicle = 'none';
    this.jeepSpeed = 0;
    this.jeepThrottleAbs = 0;
    this.jeepSteerAbs = 0;
    this.jeepHandbrake = false;
    this.audio.playVehicleExit('jeep');

    // Pick a collision-free exit spot beside driver side, passenger side, or rear
    const { circles, boxes } = this.getActiveCollisions();
    const candidates = [
      { x: this.jeepX + Math.cos(this.jeepYaw) * 2.6, z: this.jeepZ - Math.sin(this.jeepYaw) * 2.6 },
      { x: this.jeepX - Math.cos(this.jeepYaw) * 2.6, z: this.jeepZ + Math.sin(this.jeepYaw) * 2.6 },
      { x: this.jeepX - Math.sin(this.jeepYaw) * 3.4, z: this.jeepZ - Math.cos(this.jeepYaw) * 3.4 },
    ];
    let exitX = candidates[0].x;
    let exitZ = candidates[0].z;
    for (const c of candidates) {
      const check = resolvePlayerCollisions(c.x, c.z, 0.55, circles, boxes);
      if (!check.collided && getOpenWorldTerrainHeight(check.x, check.z) > WATER_LEVEL - 0.5) {
        exitX = check.x;
        exitZ = check.z;
        break;
      }
      exitX = check.x;
      exitZ = check.z;
    }

    this.playerX = exitX;
    this.playerZ = exitZ;
    this.playerY = getOpenWorldTerrainHeight(this.playerX, this.playerZ);
    this.playerGrounded = true;
    this.showBanner('Exited Overland Jeep', 1.8);
    this.emitHud();
  }

  private exitBoat(): void {
    const boat = this.boats[this.activeBoatIndex];
    this.activeVehicle = 'none';
    boat.speed = 0;
    this.boatThrottleAbs = 0;
    this.boatSteerAbs = 0;
    this.boatHandbrake = false;
    this.audio.playVehicleExit('boat');
    // Look for nearest dry shoreline within 9m so disembarking near docks/beaches lands on dry ground!
    let bestX = boat.x + 2.6;
    let bestZ = boat.z;
    let foundDry = false;
    for (let angle = 0; angle < Math.PI * 2 && !foundDry; angle += Math.PI / 6) {
      for (const dist of [3.5, 6.0, 8.5]) {
        const tx = boat.x + Math.cos(angle) * dist;
        const tz = boat.z + Math.sin(angle) * dist;
        if (!isOpenWorldBoatWater(tx, tz) && getOpenWorldTerrainHeight(tx, tz) > WATER_LEVEL + 0.15) {
          bestX = tx;
          bestZ = tz;
          foundDry = true;
          break;
        }
      }
    }
    const { circles, boxes } = this.getActiveCollisions();
    const resolved = resolvePlayerCollisions(bestX, bestZ, 0.55, circles, boxes);
    this.playerX = resolved.x;
    this.playerZ = resolved.z;
    this.playerY = Math.max(WATER_LEVEL - 0.1, getOpenWorldTerrainHeight(this.playerX, this.playerZ));
    this.showBanner('Disembarked Expedition Boat', 1.8);
    this.emitHud();
  }

  public onPuzzleSolved(regionId?: WorldId): void {
    const targetRegion = regionId ?? this.activePuzzleRegionId;
    if (this.solvedTempleIds.has(targetRegion)) return;
    this.solvedTempleIds.add(targetRegion);
    const rt = this.regions.get(targetRegion);
    if (rt) {
      rt.doorBlockers.forEach((b) => (b.active = false));
      rt.templeRig.sealRing.visible = false;
      this.spawnParticleBurst(
        rt.world.templeX,
        getOpenWorldTerrainHeight(rt.world.templeX, rt.world.templeZ) + 4,
        rt.world.templeZ,
        0xffd773,
        24,
        6,
        0.24
      );
    }
    this.audio.playStoneGateOpen();
    this.cameraShake = 0.55;
    this.showBanner(`${getWorldById(targetRegion).zoneLabels.temple} Unsealed — Enter the Chamber!`, 4.0);
    this.emitHud();
  }

  private claimRegionTreasure(regionId: WorldId): void {
    const world = getWorldById(regionId);
    const rt = this.regions.get(regionId);
    this.completedWorldIds.add(regionId);
    if (rt) {
      rt.templeRig.treasureRelic.visible = false;
    }
    for (const c of world.clues) {
      this.discoveredClueIds.add(c.id);
    }
    if (regionId === 'treasure_kingdom') {
      this.twistRevealed = true;
    }
    this.audio.playTreasureChestOpen();
    this.checkAchievements();

    const next = getNextWorld(regionId);
    // Automatically point the open-world GPS compass to the next distant region's temple!
    if (next) {
      this.activeWaypoint = {
        id: `wp_${next.id}_temple`,
        label: `${next.name}: ${next.zoneLabels.temple}`,
        regionId: next.id,
        x: next.templeX,
        z: next.templeZ,
        kind: 'temple',
      };
    }

    const regionCluesFound = world.clues.filter((c) => this.collectedClueIds.has(c.id)).length;
    const outcome: RunOutcomeSnapshot = {
      result: 'victory',
      worldId: world.id,
      worldName: world.name,
      missionName: world.missionName,
      nextWorldId: next?.id ?? null,
      nextWorldName: next?.name ?? null,
      twistRevealed: this.twistRevealed,
      discoveredClueIds: Array.from(this.discoveredClueIds),
      elapsedSeconds: this.elapsedSeconds,
      cluesFound: regionCluesFound,
      totalClues: world.clues.length,
      guardiansDefeated: this.guardiansDefeated,
      damageTaken: Math.round(this.damageTaken),
      healthRemaining: Math.round(this.playerHealth),
      objectivesCompleted: 6,
      totalObjectives: 6,
    };
    this.emitHud();
    this.callbacks.onVictory(outcome);
  }

  public getSaveData(): SaveProgressData {
    const rt = this.regions.get(this.currentRegionId);
    return {
      version: 3,
      savedAt: new Date().toISOString(),
      worldId: this.currentRegionId,
      completedWorldIds: Array.from(this.completedWorldIds),
      solvedTempleIds: Array.from(this.solvedTempleIds),
      discoveredLocationIds: Array.from(this.discoveredLocationIds),
      discoveredClueIds: Array.from(this.discoveredClueIds),
      twistRevealed: this.twistRevealed,
      unlockedAchievements: Array.from(this.unlockedAchievements),
      urnsBroken: this.urnsBroken,
      sideQuestAccepted: this.sideQuestAccepted,
      sideQuestCompleted: this.sideQuestCompleted,
      relicGold: this.relicGold,
      equippedGear: this.equippedGear,
      ownedGear: Array.from(this.ownedGear),
      selectedRole: this.selectedRole,
      collectedArtifactIds: Array.from(this.collectedArtifactIds),
      storedArtifactIds: Array.from(this.storedArtifactIds),
      solvedMysteryIds: Array.from(this.solvedMysteryIds),
      completedVillageQuestIds: Array.from(this.completedVillageQuestIds),
      jeepUpgraded: this.jeepUpgraded,
      boatUpgraded: this.boatUpgraded,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      jeepX: this.jeepX,
      jeepZ: this.jeepZ,
      jeepYaw: this.jeepYaw,
      boatX: this.boats[0].x,
      boatZ: this.boats[0].z,
      boatYaw: this.boats[0].yaw,
      activeWaypoint: this.activeWaypoint,
      health: this.playerHealth,
      energy: this.playerEnergy,
      collectedClueIds: Array.from(this.collectedClueIds),
      hasExploredJungle: this.hasExploredJungle,
      hasDiscoveredTemple: this.discoveredLocationIds.has(`loc_${this.currentRegionId}_temple`),
      puzzleSolved: this.solvedTempleIds.has(this.currentRegionId),
      hasReachedChamber: this.completedWorldIds.has(this.currentRegionId),
      missionCompleted: this.completedWorldIds.has(this.currentRegionId),
      guardiansDefeated: this.guardiansDefeated,
      damageTaken: this.damageTaken,
      elapsedSeconds: this.elapsedSeconds,
      monsterHealth: rt?.guardianHealth ?? 120,
      monsterDefeated: rt ? rt.guardianState === 'defeated' : false,
    };
  }

  private showBanner(msg: string, duration = 3.0): void {
    this.statusBanner = msg;
    this.statusBannerTimer = duration;
  }

  private checkAchievements(): void {
    const res = evaluateAchievements(
      {
        hasExplored: this.hasExploredJungle,
        discoveredCluesCount: this.discoveredClueIds.size,
        talkedToNpc: this.talkedToNpc,
        urnsBroken: this.urnsBroken,
        experiencedStorm: this.experiencedStorm,
        guardiansDefeated: this.guardiansDefeated,
        completedWorldsCount: this.completedWorldIds.size,
        twistRevealed: this.twistRevealed,
      },
      Array.from(this.unlockedAchievements)
    );
    this.unlockedAchievements = new Set(res.unlockedIds);
    if (res.newlyUnlocked.length > 0) {
      this.achievementToast = res.newlyUnlocked[0];
      this.achievementToastTimer = 4.2;
      this.audio.playAchievementUnlock();
    }
  }

  private rebuildActiveCollisions(): void {
    this.cachedActiveCircles.length = 0;
    this.cachedActiveBoxes.length = 0;
    for (const rt of this.regions.values()) {
      if (!rt.streamedActive) continue;
      for (let i = 0; i < rt.localCircles.length; i++) {
        this.cachedActiveCircles.push(rt.localCircles[i]);
      }
      for (let i = 0; i < rt.localBoxes.length; i++) {
        this.cachedActiveBoxes.push(rt.localBoxes[i]);
      }
    }
  }

  private updateRegionStreaming(force = false): void {
    const activeIds = new Set(getStreamedRegionIds(this.playerX, this.playerZ));
    let changed = force;
    for (const [id, rt] of this.regions) {
      const shouldShow = activeIds.has(id);
      if (force || rt.streamedActive !== shouldShow) {
        rt.streamedActive = shouldShow;
        rt.chunkGroup.visible = shouldShow;
        changed = true;
      }
    }
    if (changed) {
      this.rebuildActiveCollisions();
    }
  }

  private clearStuckInputs(): void {
    this.keys.clear();
    this.isPointerDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.jeepThrottleAbs = 0;
    this.jeepSteerAbs = 0;
    this.jeepHandbrake = false;
    this.boatThrottleAbs = 0;
    this.boatSteerAbs = 0;
    this.boatHandbrake = false;
  }

  private onWindowBlur = (): void => {
    this.clearStuckInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearStuckInputs();
    } else {
      this.smoothedDt = 1 / 60;
      this.lastTimestamp = performance.now();
    }
  };

  private onPointerCancel = (): void => {
    this.isPointerDown = false;
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.clearStuckInputs();
    this.stopLoop();
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    this.smoothedDt = 1 / 60;
    this.lastTimestamp = performance.now();
    this.needsRender = true;
    if (!this.paused && !this.disposed) {
      this.scheduleNextFrame();
    } else if (!this.disposed) {
      this.renderSingleFrame();
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('webglcontextlost', this.onContextLost, false);
    el.addEventListener('webglcontextrestored', this.onContextRestored, false);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlockFromUserGesture();
    if (this.paused) return;
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (code === 'Space' && !e.repeat) {
      this.triggerJump();
    } else if (code === 'KeyE' && !e.repeat) {
      this.triggerInteract();
    } else if (code === 'KeyC' && !e.repeat && this.activeVehicle === 'none') {
      this.isCrouching = !this.isCrouching;
      this.audio.playCrouchRustle();
    } else if (code === 'KeyG' && !e.repeat && this.activeVehicle === 'jeep') {
      this.audio.playJeepHorn();
    } else if (code === 'KeyF' && !e.repeat) {
      this.triggerFantasyAttack();
    } else if (code === 'KeyH' && !e.repeat) {
      this.toggleCinemaMode();
    } else if (code === 'KeyV' && !e.repeat) {
      // Smoothly re-center camera behind the player's facing direction
      this.camTargetYaw = this.playerYaw;
      this.camTargetPitch = 0.24;
      this.camManualCooldown = 0;
    } else if (code === 'Digit1' && !e.repeat) {
      this.triggerTeamPing('regroup');
    } else if (code === 'Digit2' && !e.repeat) {
      this.triggerTeamPing('relic');
    } else if (code === 'Digit3' && !e.repeat) {
      this.triggerTeamPing('danger');
    } else if (code === 'Digit4' && !e.repeat) {
      this.triggerTeamPing('vehicle');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlockFromUserGesture();
    if (this.paused) return;
    this.isPointerDown = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isPointerDown || this.paused) return;
    // Clamp sudden mouse/trackpad spikes so turning always glides smoothly
    const dx = clamp(e.clientX - this.lastPointerX, -65, 65);
    const dy = clamp(e.clientY - this.lastPointerY, -65, 65);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist += Math.hypot(dx, dy);

    const sens = 0.0034 * this.settings.cameraSensitivity;
    this.camTargetYaw = wrapAngleRad(this.camTargetYaw - dx * sens);
    const ySign = this.settings.invertY ? -1 : 1;
    this.camTargetPitch = clamp(this.camTargetPitch + dy * sens * ySign, -0.08, 0.86);
    this.camManualCooldown = 1.15;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.paused) return;
    e.preventDefault();
    const step = Math.sign(e.deltaY) * 0.55;
    this.camZoomOffset = clamp(this.camZoomOffset + step, -1.8, 3.8);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    if (!this.paused && e.button === 0 && this.pointerMovedDist < 7 && this.activeVehicle === 'none') {
      this.triggerFantasyAttack();
    }
  };

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private renderSingleFrame(): void {
    if (this.disposed || this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
    this.needsRender = false;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!this.isSoftwareGl || typeof gl.fenceSync !== 'function') {
      this.rafId = requestAnimationFrame(() => cb());
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      this.loopTimer = window.setTimeout(() => {
        this.loopTimer = null;
        cb();
      }, 90);
      return;
    }
    let polls = 0;
    const maxPolls = 25;
    const poll = () => {
      if (this.disposed || this.paused || this.contextLost) {
        gl.deleteSync(sync);
        return;
      }
      polls++;
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED && polls < maxPolls) {
        this.loopTimer = window.setTimeout(() => {
          this.loopTimer = null;
          poll();
        }, 16);
      } else {
        gl.deleteSync(sync);
        this.loopTimer = window.setTimeout(() => {
          this.loopTimer = null;
          cb();
        }, 85);
      }
    };
    this.loopTimer = window.setTimeout(() => {
      this.loopTimer = null;
      poll();
    }, 16);
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.paused || this.contextLost) return;
    if (this.rafId !== null || this.loopTimer !== null) return;
    this.afterDraw(() => {
      this.rafId = null;
      if (!this.disposed && !this.paused && !this.contextLost) {
        this.loop(performance.now());
      }
    });
  }

  private loop = (timestamp: number): void => {
    this.rafId = null;
    if (this.disposed || this.paused || this.contextLost) return;

    const elapsedMs = Math.max(0, timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;
    this.smoothedDt = stepSmoothedFrameDelta(this.smoothedDt, elapsedMs);
    const dt = this.smoothedDt;

    if (!this.outcomeTriggered) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.stepSimulation(dt);
      }
    } else {
      this.updateCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.needsRender = false;
    this.scheduleNextFrame();
  };

  private stepSimulation(dt: number): void {
    this.globalTime += dt;
    this.elapsedSeconds += dt;

    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }
    if (this.achievementToastTimer > 0) {
      this.achievementToastTimer -= dt;
      if (this.achievementToastTimer <= 0) this.achievementToast = null;
    }

    // 1. Step Player or Active Vehicle
    if (this.activeVehicle === 'jeep') {
      this.stepJeepDriving(dt);
    } else if (this.activeVehicle === 'boat') {
      this.stepBoatSailing(dt);
    } else {
      this.stepPlayerOnFoot(dt);
    }

    // 2. Track active region & organic location discoveries
    const prevRegion = this.currentRegionId;
    this.currentRegionId = getOpenWorldRegionAt(this.playerX, this.playerZ);
    if (this.currentRegionId !== prevRegion) {
      const nextWorld = getWorldById(this.currentRegionId);
      this.audio.playRegionEnter();
      this.showBanner(`Entering ${nextWorld.name} — ${nextWorld.subtitle}`, 3.5);
    }

    // Continuous Vehicle Engine/Wake Audio & Spatial Waterfall/Campfire/Underwater Mix
    if (this.activeVehicle === 'jeep') {
      this.audio.updateContinuousVehicleSound(
        'jeep',
        Math.abs(this.jeepSpeed) / 24.5,
        this.jeepThrottleAbs,
        this.jeepSteerAbs,
        this.jeepHandbrake
      );
    } else if (this.activeVehicle === 'boat') {
      const activeBoat = this.boats[this.activeBoatIndex];
      this.audio.updateContinuousVehicleSound(
        'boat',
        Math.abs(activeBoat?.speed ?? 0) / 19.5,
        this.boatThrottleAbs,
        this.boatSteerAbs,
        this.boatHandbrake
      );
    } else {
      this.audio.updateContinuousVehicleSound('none', 0, 0, 0, false);
    }

    let nearestWaterfall = 999;
    for (const wf of this.waterfalls) {
      const d = Math.hypot(this.playerX - wf.x, this.playerZ - wf.z);
      if (d < nearestWaterfall) nearestWaterfall = d;
    }
    let nearestCampfire = Math.hypot(this.playerX - ELENA_CAMP_POS.x, this.playerZ - ELENA_CAMP_POS.z);
    for (const rt of this.regions.values()) {
      const d = Math.hypot(this.playerX - rt.world.campX, this.playerZ - rt.world.campZ);
      if (d < nearestCampfire) nearestCampfire = d;
    }
    const spatialMix = computeSpatialAudioMix(nearestWaterfall, nearestCampfire, this.isUnderwater);
    this.audio.updateSpatialEnvironment(
      this.currentRegionId,
      spatialMix.waterfallGain,
      spatialMix.campfireGain,
      spatialMix.underwaterCutoff,
      this.isUnderwater
    );

    if (!this.hasExploredJungle && Math.hypot(this.playerX - OPEN_WORLD_SPAWN.x, this.playerZ - OPEN_WORLD_SPAWN.z) > 14) {
      this.hasExploredJungle = true;
      this.checkAchievements();
    }

    for (const loc of OPEN_WORLD_LOCATIONS) {
      if (
        !this.discoveredLocationIds.has(loc.id) &&
        Math.hypot(this.playerX - loc.x, this.playerZ - loc.z) <= loc.discoverRadius
      ) {
        this.discoveredLocationIds.add(loc.id);
        this.audio.playLocationDiscovered();
        this.showBanner(`Discovered: ${loc.name}`, 3.4);
      }
    }

    // 3. Stream high-detail region chunks around the player
    this.streamCheckTimer += dt;
    if (this.streamCheckTimer >= 0.25) {
      this.streamCheckTimer = 0;
      this.updateRegionStreaming(false);
    }

    // 4. Step streamed regional Guardians, Temple doors, & Animations
    this.stepStreamedRegions(dt);

    // 5. Animate vehicles, wildlife, immersion landmarks, dynamic events, particles, atmosphere, & camera
    this.syncVehicleTransforms(dt);
    this.updateWildlife(dt);
    this.updateImmersionSystems(dt);
    this.updateParticles(dt);
    this.updateAtmosphere(dt);
    this.evaluateInteractionPrompt();
    this.updateCamera(dt);

    // 6. Emit throttled HUD snapshot (10 Hz) to keep React reconciliation lightweight
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateImmersionSystems(dt: number): void {
    const t = this.globalTime;

    // Role passive healing (Medic regenerates HP smoothly!)
    const role = getSquadCharacter(this.selectedRole);
    if (role.healthRegenPerSec > 0 && this.playerHealth > 0 && this.playerHealth < 100 && !this.isUnderwater) {
      this.playerHealth = Math.min(100, this.playerHealth + role.healthRegenPerSec * dt);
    }

    // Animate Base Camp Command Table ring
    if (this.baseCampTableRing) {
      this.baseCampTableRing.rotation.z = t * 1.1;
      this.baseCampTableRing.position.y = 2.08 + Math.sin(t * 2.2) * 0.08;
    }

    // Animate Village NPCs
    for (const v of this.villageNpcs.values()) {
      v.rig.beacon.position.y = 2.26 + Math.sin(t * 2.3) * 0.08;
      v.rig.beacon.rotation.z = t * 1.1;
    }

    // Animate Cascading 3D Waterfalls
    for (let i = 0; i < this.waterfalls.length; i++) {
      const wf = this.waterfalls[i];
      const mat = wf.curtain.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.68 + Math.sin(t * 6.5 + i) * 0.1;
      const pulse = 0.92 + Math.sin(t * 4.2 + i) * 0.12;
      wf.foamRing.scale.set(pulse, pulse, 1);
      wf.mistGroup.position.y = Math.sin(t * 2.5 + i) * 0.25;
    }

    // Animate Underwater Artifact Sites
    for (const siteRig of this.underwaterSites.values()) {
      if (siteRig.artifactMesh.visible) {
        siteRig.artifactMesh.rotation.y = t * 1.3;
        siteRig.artifactMesh.position.y = 1.55 + Math.sin(t * 2.2) * 0.16;
      }
    }

    // Expire timed Team Map Ping
    if (this.activeTeamPing && Date.now() > this.activeTeamPing.expiresAt) {
      this.activeTeamPing = null;
    }

    // Dynamic World Exploration Events Spawner & Countdown
    if (!this.activeWorldEvent) {
      this.nextEventTimer -= dt;
      if (this.nextEventTimer <= 0) {
        this.activeWorldEvent = spawnDynamicWorldEvent(this.currentRegionId, this.eventSeedCounter++);
        if (this.eventBeaconRig) {
          const ey = getOpenWorldTerrainHeight(this.activeWorldEvent.x, this.activeWorldEvent.z);
          this.eventBeaconRig.group.position.set(this.activeWorldEvent.x, ey, this.activeWorldEvent.z);
          this.eventBeaconRig.group.visible = true;
        }
        this.audio.playWorldEventSpawn();
        this.showBanner(`Dynamic Event: ${this.activeWorldEvent.title} — Follow the Golden Sky-Beam!`, 4.2);
      }
    } else {
      this.activeWorldEvent.remainingSec = Math.max(0, this.activeWorldEvent.remainingSec - dt);
      if (this.eventBeaconRig) {
        this.eventBeaconRig.chestMesh.rotation.y = t * 1.5;
        this.eventBeaconRig.chestMesh.position.y = 1.15 + Math.sin(t * 2.4) * 0.18;
      }
      if (this.activeWorldEvent.remainingSec <= 0) {
        this.activeWorldEvent = null;
        if (this.eventBeaconRig) this.eventBeaconRig.group.visible = false;
        this.nextEventTimer = 45;
      }
    }
  }

  private getActiveCollisions(): { circles: CircleObstacle[]; boxes: BoxObstacle[] } {
    return { circles: this.cachedActiveCircles, boxes: this.cachedActiveBoxes };
  }

  private stepJeepDriving(dt: number): void {
    const throttle =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMoveY;
    const steer =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;
    const handbrake = this.keys.has('Space');

    const role = getSquadCharacter(this.selectedRole);
    const jeepSpeedMult = role.vehicleSpeedMult * (this.jeepUpgraded ? 1.25 : 1.0);
    const res = stepVehicleKinematics({
      kind: 'jeep',
      x: this.jeepX,
      z: this.jeepZ,
      yaw: this.jeepYaw,
      speed: this.jeepSpeed,
      throttle: clamp(throttle, -1, 1),
      steer: clamp(steer, -1, 1),
      handbrake,
      dt,
      speedMultiplier: jeepSpeedMult,
    });

    // Resolve against solid obstacles (trees, temple walls)
    const { circles, boxes } = this.getActiveCollisions();
    const col = resolvePlayerCollisions(res.x, res.z, 1.55, circles, boxes, WORLD_PLAYABLE_RADIUS - 10);
    this.jeepX = col.x;
    this.jeepZ = col.z;
    this.jeepYaw = res.yaw;
    this.vehicleBumpCooldown = Math.max(0, this.vehicleBumpCooldown - dt);
    if (col.collided && Math.abs(res.speed) > 4.2 && this.vehicleBumpCooldown <= 0) {
      this.vehicleBumpCooldown = 0.45;
      this.audio.playVehicleBump(Math.min(1, Math.abs(res.speed) / 18));
      this.cameraShake = Math.max(this.cameraShake, 0.22);
    }
    this.jeepSpeed = col.collided ? res.speed * 0.35 : res.speed;
    this.jeepSteerAngle = THREE.MathUtils.lerp(this.jeepSteerAngle, -clamp(steer, -1, 1) * 0.42, dt * 10);
    this.jeepThrottleAbs = Math.abs(clamp(throttle, -1, 1));
    this.jeepSteerAbs = Math.abs(clamp(steer, -1, 1));
    this.jeepHandbrake = handbrake;

    // Sync player seated inside Jeep
    this.playerX = this.jeepX;
    this.playerZ = this.jeepZ;
    this.playerY = getOpenWorldTerrainHeight(this.jeepX, this.jeepZ) + 0.72;
    this.playerYaw = this.jeepYaw;
    this.locomotion = 'drive_jeep';
    this.isInWater = false;
    this.isSwimming = false;
    this.playerEnergy = Math.min(100, this.playerEnergy + 18 * dt);

    // Flag smooth auto-follow camera alignment behind Jeep while driving
    this.playerIsTurningOrMoving = !this.isPointerDown && Math.abs(this.jeepSpeed) > 1.0;

    // Dust kick-up (continuous engine & gravel tire audio runs every frame in stepSimulation)
    const speedRatio = Math.abs(this.jeepSpeed) / 24.5;
    this.wakeParticleTimer -= dt;
    if (this.wakeParticleTimer <= 0 && speedRatio > 0.25) {
      this.wakeParticleTimer = 0.11;
      const rearX = this.jeepX - Math.sin(this.jeepYaw) * 2.1;
      const rearZ = this.jeepZ - Math.cos(this.jeepYaw) * 2.1;
      this.spawnParticleBurst(
        rearX,
        getOpenWorldTerrainHeight(rearX, rearZ) + 0.25,
        rearZ,
        this.currentRegionId === 'frozen_mountain' ? 0xe6f2fa : 0xc2ab85,
        3,
        2.2,
        0.24
      );
    }
  }

  private stepBoatSailing(dt: number): void {
    const boat = this.boats[this.activeBoatIndex];
    const throttle =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMoveY;
    const steer =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;
    const handbrake = this.keys.has('Space');

    const role = getSquadCharacter(this.selectedRole);
    const boatSpeedMult = role.vehicleSpeedMult * (this.boatUpgraded ? 1.25 : 1.0);
    const res = stepVehicleKinematics({
      kind: 'boat',
      x: boat.x,
      z: boat.z,
      yaw: boat.yaw,
      speed: boat.speed,
      throttle: clamp(throttle, -1, 1),
      steer: clamp(steer, -1, 1),
      handbrake,
      dt,
      speedMultiplier: boatSpeedMult,
    });
    boat.x = res.x;
    boat.z = res.z;
    boat.yaw = res.yaw;
    boat.speed = res.speed;
    this.boatThrottleAbs = Math.abs(clamp(throttle, -1, 1));
    this.boatSteerAbs = Math.abs(clamp(steer, -1, 1));
    this.boatHandbrake = handbrake;

    this.playerX = boat.x;
    this.playerZ = boat.z;
    this.playerY = WATER_LEVEL + 0.65;
    this.playerYaw = boat.yaw;
    this.locomotion = 'sail_boat';
    this.isInWater = true;
    this.isSwimming = false;
    this.playerEnergy = Math.min(100, this.playerEnergy + 18 * dt);

    this.playerIsTurningOrMoving = !this.isPointerDown && Math.abs(boat.speed) > 0.9;

    // Wake spray particles (continuous outboard motor & bow wake audio runs every frame in stepSimulation)
    const speedRatio = Math.abs(boat.speed) / 19.5;
    this.wakeParticleTimer -= dt;
    if (this.wakeParticleTimer <= 0 && speedRatio > 0.18) {
      this.wakeParticleTimer = 0.09;
      const sternX = boat.x - Math.sin(boat.yaw) * 2.8;
      const sternZ = boat.z - Math.cos(boat.yaw) * 2.8;
      this.spawnParticleBurst(sternX, WATER_LEVEL + 0.15, sternZ, 0xd8f8ff, 4, 2.8, 0.22);
    }
  }

  private stepPlayerOnFoot(dt: number): void {
    // Handle climbing mantle animation
    if (this.isClimbing) {
      this.climbTimer += dt / 0.48;
      const t = clamp(this.climbTimer, 0, 1);
      const ease = t * t * (3 - 2 * t);
      this.playerX = THREE.MathUtils.lerp(this.climbStartPos.x, this.climbTargetPos.x, ease);
      this.playerZ = THREE.MathUtils.lerp(this.climbStartPos.z, this.climbTargetPos.z, ease);
      this.playerY = THREE.MathUtils.lerp(this.climbStartPos.y, this.climbTargetPos.y, ease) + Math.sin(t * Math.PI) * 0.35;
      this.locomotion = 'climb';
      if (t >= 1) {
        this.isClimbing = false;
        this.playerGrounded = true;
        this.playerVy = 0;
      }
      this.animateAdventurer(dt, false);
      return;
    }

    const fwdInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMoveY;
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;

    const hasMove = Math.abs(fwdInput) > 0.05 || Math.abs(strafeInput) > 0.05;
    // Gently auto-follow camera when turning/moving forward or diagonally (avoid fighting pure backwards backing up)
    this.playerIsTurningOrMoving =
      !this.isPointerDown &&
      hasMove &&
      (Math.abs(strafeInput) > 0.08 || fwdInput > 0.08);
    const wantSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) &&
      hasMove &&
      !this.isCrouching &&
      this.playerEnergy > 5;
    this.isSprinting = wantSprint;

    const gear = getEquipmentSpec(this.equippedGear);
    const role = getSquadCharacter(this.selectedRole);

    if (wantSprint) {
      this.playerEnergy = Math.max(0, this.playerEnergy - 22 * gear.sprintCostMult * dt);
    } else {
      this.playerEnergy = Math.min(100, this.playerEnergy + 18 * dt);
    }

    const terrainHere = getOpenWorldTerrainHeight(this.playerX, this.playerZ);
    this.isInWater = isPointInWater(this.playerX, this.playerZ) && terrainHere < WATER_LEVEL - 0.1;
    this.isSwimming = this.isInWater && terrainHere < WATER_LEVEL - 0.55;
    if (!this.isSwimming) {
      this.isUnderwater = false;
      this.targetDiveDepth = 0;
      this.waterDepth = 0;
    }

    let moveSpeed = this.isSwimming
      ? 4.6 * gear.swimSpeedMult * role.moveSpeedMult
      : this.isCrouching
      ? 3.1 * role.moveSpeedMult
      : wantSprint
      ? 9.8 * role.moveSpeedMult
      : 6.1 * role.moveSpeedMult;
    if (this.attackTimer > 0) moveSpeed *= 0.45;

    if (hasMove) {
      const fwdX = Math.sin(this.camYaw);
      const fwdZ = Math.cos(this.camYaw);
      const rightX = -Math.cos(this.camYaw);
      const rightZ = Math.sin(this.camYaw);
      let mx = fwdX * fwdInput + rightX * strafeInput;
      let mz = fwdZ * fwdInput + rightZ * strafeInput;
      const mag = Math.hypot(mx, mz) || 1;
      mx /= mag;
      mz /= mag;

      const targetYaw = Math.atan2(mx, mz);
      const yawDiff = wrapAngleRad(targetYaw - this.playerYaw);
      this.playerYaw = wrapAngleRad(this.playerYaw + yawDiff * (1 - Math.exp(-dt * 9.5)));

      const nextX = this.playerX + mx * moveSpeed * dt;
      const nextZ = this.playerZ + mz * moveSpeed * dt;
      const { circles, boxes } = this.getActiveCollisions();
      const resolved = resolvePlayerCollisions(nextX, nextZ, 0.52, circles, boxes, WORLD_PLAYABLE_RADIUS);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      if (this.isSwimming) {
        this.swimStrokeTimer -= dt;
        if (this.swimStrokeTimer <= 0) {
          this.swimStrokeTimer = 0.62;
          this.audio.playSwimStroke();
          this.spawnParticleBurst(
            this.playerX,
            this.isUnderwater ? this.playerY + 1.0 : WATER_LEVEL + 0.08,
            this.playerZ,
            0xc8f4ff,
            4,
            1.8,
            0.15
          );
        }
      } else if (this.playerGrounded) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = wantSprint ? 0.3 : this.isCrouching ? 0.62 : 0.44;
          const surf: FootstepSurface = this.isInWater
            ? 'water'
            : this.currentRegionId === 'frozen_mountain'
            ? 'snow'
            : this.currentRegionId === 'lost_desert'
            ? 'sand'
            : getRoadInfluence(this.playerX, this.playerZ).mask > 0.35
            ? 'stone'
            : 'soil';
          this.audio.playFootstep(surf, wantSprint);
        }
      }
    }

    // Vertical gravity, ledge support, & Real 3D Underwater Diving
    let floorY = getOpenWorldTerrainHeight(this.playerX, this.playerZ);
    for (const ledge of CLIMBABLE_LEDGES) {
      if (Math.hypot(this.playerX - ledge.x, this.playerZ - ledge.z) <= ledge.radius) {
        if (this.playerY >= ledge.topY - 0.6) {
          floorY = Math.max(floorY, ledge.topY);
        }
      }
    }
    if (this.isSwimming) {
      const maxDiveDepth = Math.max(0, WATER_LEVEL - 0.85 - (floorY + 0.55));
      if (this.keys.has('KeyF') || this.keys.has('ControlLeft')) {
        this.targetDiveDepth = clamp(this.targetDiveDepth + dt * 2.8, 0, maxDiveDepth);
      } else if (this.keys.has('Space')) {
        this.targetDiveDepth = Math.max(0, this.targetDiveDepth - dt * 3.4);
      } else {
        this.targetDiveDepth = Math.min(this.targetDiveDepth, maxDiveDepth);
      }
      const desiredSwimY = Math.max(floorY + 0.55, WATER_LEVEL - 0.85 - this.targetDiveDepth);
      this.playerY = THREE.MathUtils.lerp(this.playerY, desiredSwimY, dt * 6.5);
      this.playerVy = 0;
      this.playerGrounded = true;
      this.waterDepth = Math.max(0, WATER_LEVEL - this.playerY);
      this.isUnderwater = this.targetDiveDepth > 0.45 || this.playerY < WATER_LEVEL - 1.35;

      // Underwater dive/surface sound transitions + bubbles
      if (this.isUnderwater && !this.wasUnderwater) {
        this.audio.playWaterDive();
      } else if (!this.isUnderwater && this.wasUnderwater) {
        this.audio.playWaterSurface();
      }
      this.wasUnderwater = this.isUnderwater;

      if (this.isUnderwater) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          this.bubbleTimer = 0.72;
          this.audio.playUnderwaterBubbles();
          this.spawnParticleBurst(this.playerX, this.playerY + 1.35, this.playerZ, 0xbef8ff, 3, 1.4, 0.12);
        }
      }
    } else {
      if (this.wasUnderwater) {
        this.wasUnderwater = false;
        this.audio.playWaterSurface();
      }
      this.playerVy -= 22.0 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= floorY) {
        if (!this.playerGrounded && this.playerVy < -5.5) {
          this.audio.playLand();
        }
        this.playerY = floorY;
        this.playerVy = 0;
        this.playerGrounded = true;
      } else if (this.playerY > floorY + 0.25) {
        this.playerGrounded = false;
      }
    }

    // Underwater Oxygen simulation
    const oxy = stepUnderwaterOxygen(
      this.playerOxygen,
      this.isUnderwater,
      dt,
      this.equippedGear,
      this.selectedRole
    );
    this.playerOxygen = oxy.oxygen;
    if (oxy.drowningDamage > 0) {
      this.playerHealth = Math.max(0, this.playerHealth - oxy.drowningDamage);
      this.damageTaken += oxy.drowningDamage;
      if (this.playerHealth <= 0) {
        this.triggerGameOver(getWorldById(this.currentRegionId));
      }
    }

    // Combat blade strike evaluation
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      if (!this.attackHitDone && this.attackTimer < 0.25) {
        this.attackHitDone = true;
        this.resolvePlayerBladeHit();
      }
    }

    if (this.playerHitFlash > 0) {
      this.playerHitFlash = Math.max(0, this.playerHitFlash - dt * 3);
    }

    this.locomotion = computeCharacterLocomotionState({
      inWater: this.isSwimming,
      isUnderwater: this.isUnderwater,
      isFrozenWorld: this.currentRegionId === 'frozen_mountain',
      isClimbing: this.isClimbing,
      isGrounded: this.playerGrounded,
      isCrouching: this.isCrouching,
      isSprinting: wantSprint,
      hasMove,
      vehicle: 'none',
    });

    this.animateAdventurer(dt, hasMove);
  }

  private resolvePlayerBladeHit(): void {
    // 1. Check destructible Solari urns
    for (const urn of this.destructibleUrns) {
      if (urn.broken) continue;
      if (isTargetInAttackCone(this.playerX, this.playerZ, this.playerYaw, urn.x, urn.z, 3.6, 0.1)) {
        urn.broken = true;
        urn.mesh.visible = false;
        this.urnsBroken++;
        this.audio.playUrnShatter();
        this.spawnParticleBurst(urn.x, getOpenWorldTerrainHeight(urn.x, urn.z) + 0.8, urn.z, 0xe8b954, 16, 4.8, 0.18);
        this.showBanner(`Ancient Sealed Urn Shattered (${this.urnsBroken}/3)`, 2.5);
        this.checkAchievements();
      }
    }

    // 2. Check streamed regional Guardians
    for (const rt of this.regions.values()) {
      if (!rt.streamedActive || rt.guardianState === 'defeated') continue;
      if (
        isTargetInAttackCone(
          this.playerX,
          this.playerZ,
          this.playerYaw,
          rt.guardianX,
          rt.guardianZ,
          4.5,
          0.15
        )
      ) {
        const gear = getEquipmentSpec(this.equippedGear);
        const role = getSquadCharacter(this.selectedRole);
        const dmg = Math.round(28 * gear.attackBonus * role.attackDamageMult);
        rt.guardianHealth = Math.max(0, rt.guardianHealth - dmg);
        rt.guardianHitFlash = 1.0;
        this.cameraShake = 0.28;
        this.hitstopTimer = 0.04;
        this.audio.playHitImpact(true);
        this.spawnParticleBurst(
          rt.guardianX,
          getOpenWorldTerrainHeight(rt.guardianX, rt.guardianZ) + 1.8,
          rt.guardianZ,
          0xffd773,
          14,
          5.2,
          0.2
        );
        if (rt.guardianHealth <= 0) {
          rt.guardianState = 'defeated';
          rt.guardianRig.root.visible = false;
          this.guardiansDefeated++;
          const goldBonus = Math.round(65 * role.goldBonusMult);
          this.relicGold += goldBonus;
          this.audio.playGuardianDefeat();
          this.showBanner(`${rt.world.monsterName} Defeated! (+${goldBonus} Relic Gold)`, 3.4);
          this.checkAchievements();
        }
      }
    }
  }

  private animateAdventurer(dt: number, hasMove: boolean): void {
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    const isMounted = this.activeVehicle !== 'none';
    this.playerRig.backSword.visible = this.attackTimer <= 0;
    this.playerRig.handSword.visible = this.attackTimer > 0 && !isMounted;
    const slashMat = this.playerRig.slashArc.material as THREE.MeshBasicMaterial;
    slashMat.opacity = this.attackTimer > 0 && !isMounted ? clamp(this.attackTimer / 0.28, 0, 0.85) : 0;

    if (isMounted) {
      // Seated driving / piloting posture
      this.playerRig.bodyGroup.position.y = -0.35;
      this.playerRig.bodyGroup.rotation.x = 0.06;
      this.playerRig.leftLeg.rotation.x = -1.3;
      this.playerRig.rightLeg.rotation.x = -1.3;
      this.playerRig.leftShin.rotation.x = 1.15;
      this.playerRig.rightShin.rotation.x = 1.15;
      this.playerRig.leftArm.rotation.x = -0.95;
      this.playerRig.rightArm.rotation.x = -0.95;
      return;
    }

    if (this.isSwimming) {
      this.walkCycle += dt * 6.5;
      this.playerRig.bodyGroup.position.y = 0.2;
      this.playerRig.bodyGroup.rotation.x = 1.05;
      this.playerRig.leftArm.rotation.x = Math.sin(this.walkCycle) * 1.1 - 1.2;
      this.playerRig.rightArm.rotation.x = -Math.sin(this.walkCycle) * 1.1 - 1.2;
      this.playerRig.leftLeg.rotation.x = Math.sin(this.walkCycle * 1.5) * 0.45;
      this.playerRig.rightLeg.rotation.x = -Math.sin(this.walkCycle * 1.5) * 0.45;
      return;
    }

    this.playerRig.bodyGroup.rotation.x = this.isCrouching ? 0.25 : this.isSprinting ? 0.14 : 0;
    this.playerRig.bodyGroup.position.y = this.isCrouching ? -0.22 : 0;

    if (hasMove && this.playerGrounded) {
      this.walkCycle += dt * (this.isSprinting ? 12.5 : this.isCrouching ? 5.8 : 8.6);
      const amp = this.isSprinting ? 0.82 : 0.55;
      this.playerRig.leftLeg.rotation.x = Math.sin(this.walkCycle) * amp;
      this.playerRig.rightLeg.rotation.x = -Math.sin(this.walkCycle) * amp;
      this.playerRig.leftShin.rotation.x = Math.max(0, -Math.cos(this.walkCycle) * 0.6);
      this.playerRig.rightShin.rotation.x = Math.max(0, Math.cos(this.walkCycle) * 0.6);
      this.playerRig.leftArm.rotation.x = -Math.sin(this.walkCycle) * amp * 0.8;
      this.playerRig.rightArm.rotation.x =
        this.attackTimer > 0 ? -1.4 + (0.38 - this.attackTimer) * 5.2 : Math.sin(this.walkCycle) * amp * 0.8;
    } else {
      this.playerRig.leftLeg.rotation.x *= 0.85;
      this.playerRig.rightLeg.rotation.x *= 0.85;
      this.playerRig.leftShin.rotation.x *= 0.85;
      this.playerRig.rightShin.rotation.x *= 0.85;
      this.playerRig.leftArm.rotation.x *= 0.85;
      this.playerRig.rightArm.rotation.x =
        this.attackTimer > 0 ? -1.4 + (0.38 - this.attackTimer) * 5.2 : this.playerRig.rightArm.rotation.x * 0.85;
    }

    // Hit flash tint
    for (const mat of this.playerRig.hitFlashMaterials) {
      mat.emissive.setHex(this.playerHitFlash > 0 ? 0x991b1b : 0x000000);
      mat.emissiveIntensity = this.playerHitFlash * 0.7;
    }
  }

  private stepStreamedRegions(dt: number): void {
    const t = this.globalTime;

    for (const [regionId, rt] of this.regions) {
      if (!rt.streamedActive) continue;

      // Animate Temple Doors opening smoothly
      if (this.solvedTempleIds.has(regionId) && rt.doorOpenProgress < 1) {
        rt.doorOpenProgress = Math.min(1, rt.doorOpenProgress + dt * 0.85);
        rt.templeRig.leftDoor.position.x = -1.42 - rt.doorOpenProgress * 2.55;
        rt.templeRig.rightDoor.position.x = 1.42 + rt.doorOpenProgress * 2.55;
      }

      // Animate Temple Portal, Floating Runes & Relic
      rt.templeRig.portalGroup.rotation.z = t * 0.35;
      rt.templeRig.treasureRelic.rotation.y = t * 0.9;
      rt.templeRig.floatingRunes.children.forEach((child) => {
        const ud = child.userData as { baseY?: number; phase?: number };
        if (ud.baseY !== undefined) {
          child.position.y = ud.baseY + Math.sin(t * 2.1 + (ud.phase ?? 0)) * 0.22;
        }
      });

      // Animate Campfire Flame
      rt.campFireFlame.scale.y = 0.85 + Math.sin(t * 14 + rt.world.order) * 0.22;
      rt.campFireLight.intensity = 5.5 + Math.sin(t * 11 + rt.world.order) * 1.1;

      // Animate Clue Tablets
      for (const clue of rt.world.clues) {
        const shrine = this.clueShrines.get(clue.id);
        if (shrine && shrine.tablet.visible) {
          shrine.tablet.rotation.y = t * 1.4;
          shrine.tablet.position.y = 2.45 + Math.sin(t * 2.5) * 0.14;
        }
      }

      // Tick Regional Guardian AI
      if (rt.guardianState !== 'defeated') {
        const prevState = rt.guardianState;
        const ai = stepMonsterAi({
          x: rt.guardianX,
          z: rt.guardianZ,
          homeX: rt.world.guardianX,
          homeZ: rt.world.guardianZ,
          patrolWaypoints: rt.guardianPatrolWaypoints,
          patrolIndex: rt.guardianPatrolIndex,
          state: rt.guardianState,
          stateTimer: rt.guardianStateTimer,
          attackCooldown: rt.guardianCooldown,
          health: rt.guardianHealth,
          playerX: this.playerX,
          playerZ: this.playerZ,
          playerCrouching: this.isCrouching,
          playerAlive: this.playerHealth > 0,
          dt,
          profile: rt.world.monsterProfile,
        });
        rt.guardianX = ai.x;
        rt.guardianZ = ai.z;
        rt.guardianYaw = ai.yaw;
        rt.guardianState = ai.state;
        rt.guardianStateTimer = ai.stateTimer;
        rt.guardianCooldown = ai.attackCooldown;
        rt.guardianPatrolIndex = ai.patrolIndex;

        if (prevState !== 'windup' && ai.state === 'windup') {
          this.audio.playMonsterTelegraph();
        }
        if (ai.didStrikePlayer && this.activeVehicle === 'none') {
          const dmg = rt.world.monsterProfile.damage;
          this.playerHealth = Math.max(0, this.playerHealth - dmg);
          this.damageTaken += dmg;
          this.playerHitFlash = 1.0;
          this.cameraShake = 0.4;
          this.audio.playPlayerHurt();
          if (this.playerHealth <= 0) {
            this.triggerGameOver(rt.world);
          }
        }

        const gy = getOpenWorldTerrainHeight(rt.guardianX, rt.guardianZ);
        rt.guardianRig.root.position.set(rt.guardianX, gy, rt.guardianZ);
        rt.guardianRig.root.rotation.y = rt.guardianYaw;

        // Telegraph ring & gait animation
        const tMat = rt.guardianRig.telegraphRing.material as THREE.MeshBasicMaterial;
        tMat.opacity = ai.telegraphProgress > 0 ? 0.45 + ai.telegraphProgress * 0.45 : 0;
        const stride = ai.isMoving ? Math.sin(t * 7.5 * ai.speedRatio) * 0.45 : 0;
        rt.guardianRig.leftLeg.rotation.x = stride;
        rt.guardianRig.rightLeg.rotation.x = -stride;
        rt.guardianRig.leftArm.rotation.x = -stride * 0.8 - ai.telegraphProgress * 1.4;
        rt.guardianRig.rightArm.rotation.x = stride * 0.8 - ai.telegraphProgress * 1.4;
        rt.guardianRig.coreMesh.rotation.y = t * 2.2;

        if (rt.guardianHitFlash > 0) {
          rt.guardianHitFlash = Math.max(0, rt.guardianHitFlash - dt * 3.5);
          for (const mat of rt.guardianRig.hitFlashMaterials) {
            mat.emissive.setHex(rt.guardianHitFlash > 0 ? 0xf59e0b : 0x000000);
            mat.emissiveIntensity = rt.guardianHitFlash * 0.8;
          }
        }
      }
    }

    // Animate Hologram Star-Matrices
    for (const holo of this.holoMatrices) {
      holo.rotation.y = t * 0.65;
      holo.rotation.x = Math.sin(t * 0.8) * 0.25;
    }

    // Animate Dr. Elena Vance subtle idle & blink
    if (this.npcRig) {
      this.npcRig.beacon.position.y = 2.26 + Math.sin(t * 2.4) * 0.08;
      this.npcRig.beacon.rotation.y = t * 1.2;
      this.npcBlinkTimer -= dt;
      if (this.npcBlinkTimer <= 0) {
        this.npcBlinkTimer = 2.6 + Math.random() * 2.2;
      }
      const blinking = this.npcBlinkTimer < 0.1;
      this.npcRig.leftEye.scale.y = blinking ? 0.15 : 1;
      this.npcRig.rightEye.scale.y = blinking ? 0.15 : 1;
    }
  }

  private syncVehicleTransforms(dt: number): void {
    // 1. Overland 4x4 Jeep terrain alignment + wheel spin
    const jy = getOpenWorldTerrainHeight(this.jeepX, this.jeepZ);
    const fwdX = Math.sin(this.jeepYaw);
    const fwdZ = Math.cos(this.jeepYaw);
    const rgtX = Math.cos(this.jeepYaw);
    const rgtZ = -Math.sin(this.jeepYaw);
    const hFront = getOpenWorldTerrainHeight(this.jeepX + fwdX * 1.6, this.jeepZ + fwdZ * 1.6);
    const hBack = getOpenWorldTerrainHeight(this.jeepX - fwdX * 1.6, this.jeepZ - fwdZ * 1.6);
    const hRight = getOpenWorldTerrainHeight(this.jeepX + rgtX * 1.1, this.jeepZ + rgtZ * 1.1);
    const hLeft = getOpenWorldTerrainHeight(this.jeepX - rgtX * 1.1, this.jeepZ - rgtZ * 1.1);

    this.jeepRig.root.position.set(this.jeepX, jy, this.jeepZ);
    this.jeepRig.root.rotation.order = 'YXZ';
    this.jeepRig.root.rotation.y = this.jeepYaw;
    this.jeepRig.root.rotation.x = clamp(-Math.atan2(hFront - hBack, 3.2), -0.35, 0.35);
    this.jeepRig.root.rotation.z = clamp(Math.atan2(hRight - hLeft, 2.2), -0.3, 0.3);

    for (const fg of this.jeepRig.frontSteerGroups) {
      fg.rotation.y = this.jeepSteerAngle;
    }
    const wheelDelta = (this.jeepSpeed * dt) / 0.54;
    for (const wm of this.jeepRig.wheelMeshes) {
      wm.rotation.x += wheelDelta;
    }

    if (this.activeVehicle === 'jeep') {
      // Attach adventurer inside Jeep driver seat
      this.playerRig.root.position.set(
        this.jeepX - rgtX * 0.45 - fwdX * 0.25,
        jy + 0.85,
        this.jeepZ - rgtZ * 0.45 - fwdZ * 0.25
      );
      this.playerRig.root.rotation.y = this.jeepYaw;
      this.animateAdventurer(dt, false);
    }

    // 2. Expedition Boats gentle ocean buoyancy + propeller spin
    for (let i = 0; i < this.boats.length; i++) {
      const b = this.boats[i];
      const bob = Math.sin(this.globalTime * 2.3 + i * 1.7) * 0.1;
      b.rig.root.position.set(b.x, WATER_LEVEL + 0.15 + bob, b.z);
      b.rig.root.rotation.order = 'YXZ';
      b.rig.root.rotation.y = b.yaw;
      b.rig.root.rotation.x = -clamp(b.speed / 28, -0.1, 0.18) + Math.sin(this.globalTime * 1.9 + i) * 0.03;
      b.rig.root.rotation.z = Math.cos(this.globalTime * 1.6 + i) * 0.04;
      b.rig.propellerMesh.rotation.z += dt * (4 + Math.abs(b.speed) * 2.5);

      if (this.activeVehicle === 'boat' && i === this.activeBoatIndex) {
        const bFwdX = Math.sin(b.yaw);
        const bFwdZ = Math.cos(b.yaw);
        this.playerRig.root.position.set(
          b.x - bFwdX * 0.55,
          WATER_LEVEL + 0.85 + bob,
          b.z - bFwdZ * 0.55
        );
        this.playerRig.root.rotation.y = b.yaw;
        this.animateAdventurer(dt, false);
      }
    }
  }

  private updateWildlife(dt: number): void {
    const t = this.globalTime;
    for (const b of this.birds) {
      b.angle += b.speed * dt;
      const nx = b.cx + Math.cos(b.angle) * b.radius;
      const nz = b.cz + Math.sin(b.angle) * b.radius;
      b.rig.root.position.set(nx, b.altitude + Math.sin(t * 1.5 + b.phase) * 1.8, nz);
      b.rig.root.rotation.y = -b.angle;
      const flap = Math.sin(t * 9.5 + b.phase) * 0.52;
      b.rig.leftWing.rotation.z = flap;
      b.rig.rightWing.rotation.z = -flap;
    }

    for (const d of this.deer) {
      d.angle += d.speed * dt;
      const nx = d.homeX + Math.cos(d.angle) * d.radius;
      const nz = d.homeZ + Math.sin(d.angle) * d.radius;
      const ny = getOpenWorldTerrainHeight(nx, nz);
      d.mesh.position.set(nx, ny, nz);
      d.mesh.rotation.y = -d.angle;
    }

    // Occasional distant jungle/coastal bird song
    this.birdCallTimer -= dt;
    if (this.birdCallTimer <= 0) {
      this.birdCallTimer = 9 + Math.random() * 8;
      if (this.currentRegionId === 'dark_jungle' || this.currentRegionId === 'mystery_island') {
        this.audio.playAmbientBirdCall();
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyParticleChanged = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummyObj.position.set(0, -100, 0);
        _dummyObj.scale.set(0, 0, 0);
        _dummyObj.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (1 - p.life / p.maxLife);
      _dummyObj.position.set(p.x, p.y, p.z);
      _dummyObj.scale.setScalar(s);
      _dummyObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyParticleChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    // Ambient regional fireflies / dust / snow drifting around player
    const t = this.globalTime;
    const theme = getWorldById(this.currentRegionId).theme;
    (this.ambientMoteMesh.material as THREE.MeshBasicMaterial).color.setHex(theme.ambientParticleHex);
    for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
      const m = this.ambientMotes[i];
      const wx = this.playerX + m.x + Math.sin(t * m.speed + m.phase) * 1.8;
      const wz = this.playerZ + m.z + Math.cos(t * m.speed + m.phase) * 1.8;
      const wy =
        theme.ambientParticleMode === 'snow'
          ? this.playerY + 1 + ((m.y - t * 2.2 + 24) % 14)
          : this.playerY + 1.2 + Math.abs(Math.sin(t * 0.8 + m.phase)) * 5.2;
      _dummyObj.position.set(wx, wy, wz);
      _dummyObj.scale.setScalar(m.scale);
      _dummyObj.updateMatrix();
      this.ambientMoteMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    this.ambientMoteMesh.instanceMatrix.needsUpdate = true;
  }

  private updateAtmosphere(dt: number): void {
    if (this.settings.dayNightEnabled && dt > 0) {
      this.timeOfDay = (this.timeOfDay + dt * 0.055) % 24;
    }

    if (this.settings.weatherMode === 'auto' && dt > 0) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 42 + Math.random() * 28;
        this.weather = getNextWeatherState(this.weather, this.currentRegionId);
        this.audio.setWeatherAmbience(this.weather);
        if (this.weather === 'rain' || this.weather === 'storm') {
          this.experiencedStorm = true;
          this.checkAchievements();
        }
      }
    }

    // Smoothly blend biome fog & sunlight colors across all 6 regions (zero GC allocations)
    const weights = getOpenWorldBiomeWeights(this.playerX, this.playerZ);
    const primaryWorld = getWorldById(this.currentRegionId);
    _blendedFog.setRGB(0, 0, 0);
    _blendedSun.setRGB(0, 0, 0);
    let blendedDensity = 0;
    for (const w of GAME_WORLDS) {
      const wt = weights[w.id];
      _colorTmp.setHex(w.theme.fogHex);
      _blendedFog.r += _colorTmp.r * wt;
      _blendedFog.g += _colorTmp.g * wt;
      _blendedFog.b += _colorTmp.b * wt;
      _colorTmp.setHex(w.theme.sunHex);
      _blendedSun.r += _colorTmp.r * wt;
      _blendedSun.g += _colorTmp.g * wt;
      _blendedSun.b += _colorTmp.b * wt;
      blendedDensity += w.theme.fogDensity * wt;
    }

    const dynamicTheme = {
      ...primaryWorld.theme,
      fogHex: _blendedFog.getHex(),
      sunHex: _blendedSun.getHex(),
      fogDensity: blendedDensity,
    };

    const lighting = computeDayNightLighting(
      this.timeOfDay,
      this.weather,
      dynamicTheme,
      this.currentRegionId
    );
    this.timePhase = lighting.phaseLabel;
    this.currentWindStrength = lighting.windStrength;

    // Lightning flashes during storms
    if (this.weather === 'storm' && dt > 0) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7 + Math.random() * 9;
        this.lightningFlash = 1.0;
        this.audio.playThunderCrack();
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    const fog = this.scene.fog as THREE.FogExp2;
    if (this.isUnderwater) {
      fog.color.setHex(0x0b485b);
      fog.density = 0.025;
      (this.scene.background as THREE.Color).setHex(0x0b485b);
      this.underwaterLight.position.set(this.playerX, this.playerY + 2.4, this.playerZ);
      this.underwaterLight.intensity = 9.5 + Math.sin(this.globalTime * 4.2) * 1.8;
    } else {
      fog.color.setHex(lerpHexColor(lighting.fogTintHex, 0xdbeafe, this.lightningFlash * 0.45));
      fog.density = dynamicTheme.fogDensity * lighting.fogDensityMultiplier;
      (this.scene.background as THREE.Color).copy(fog.color);
      this.underwaterLight.intensity = 0;
    }

    // Solari Sun-Lens Lantern dynamic illumination around player in night/storm/underwater
    const gear = getEquipmentSpec(this.equippedGear);
    const lanternBoost =
      this.equippedGear === 'relic_lantern'
        ? (this.timePhase === 'Night' || this.weather === 'storm' ? 8.5 : 3.2) * gear.nightLightBoost
        : this.timePhase === 'Night'
        ? 2.6
        : 0;
    this.playerLanternLight.position.set(this.playerX, this.playerY + 2.2, this.playerZ);
    this.playerLanternLight.intensity = lanternBoost;

    // Volumetric sunbeam opacity scales with sun elevation & clear/mist weather
    const beamOpacity =
      this.isUnderwater || this.weather === 'storm' || this.timePhase === 'Night'
        ? 0.0
        : this.weather === 'rain'
        ? 0.03
        : 0.085;
    for (const beam of this.sunbeams) {
      (beam.material as THREE.MeshBasicMaterial).opacity = beamOpacity;
      beam.visible = beamOpacity > 0.005;
    }

    // Snap sun light anchor to 1.5m grid so shadows stay rock-steady without per-frame texel shimmer
    const snapX = Math.round(this.playerX / 1.5) * 1.5;
    const snapY = Math.round(this.playerY / 1.5) * 1.5;
    const snapZ = Math.round(this.playerZ / 1.5) * 1.5;
    const sunRadius = 110;
    const sunX = snapX + Math.cos(lighting.sunAngleRad) * sunRadius;
    const sunY = Math.max(24, Math.sin(lighting.sunAngleRad) * sunRadius);
    const sunZ = snapZ + 48;
    this.sunLight.position.set(sunX, sunY, sunZ);
    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.color.setHex(lighting.sunTintHex);
    this.sunLight.intensity =
      dynamicTheme.sunIntensity * lighting.sunIntensityScale + this.lightningFlash * 2.2;
    this.hemiLight.intensity = dynamicTheme.hemiIntensity * lighting.hemiIntensityScale;

    this.skyDome.position.set(this.playerX, 0, this.playerZ);
    this.starField.position.set(this.playerX, 0, this.playerZ);
    (this.starField.material as THREE.PointsMaterial).opacity = lighting.starOpacity;

    // Rain visibility & streaks
    const raining = (this.weather === 'rain' || this.weather === 'storm') && !this.isUnderwater;
    this.rainMesh.visible = raining;
    if (raining) {
      for (let i = 0; i < RAIN_DROP_COUNT; i++) {
        const rd = this.rainDrops[i];
        rd.y -= rd.speed * dt;
        if (rd.y < 0) {
          rd.y = 22;
          rd.x = (Math.random() - 0.5) * 44;
          rd.z = (Math.random() - 0.5) * 44;
        }
        _dummyObj.position.set(this.playerX + rd.x, this.playerY + rd.y, this.playerZ + rd.z);
        _dummyObj.rotation.set(0, 0, 0.12 * this.currentWindStrength);
        _dummyObj.scale.set(1, 1, 1);
        _dummyObj.updateMatrix();
        this.rainMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Rain wetness gloss
    const targetWet = raining ? 1 : 0;
    this.wetnessLevel = THREE.MathUtils.lerp(this.wetnessLevel, targetWet, dt * 0.6);
    if (this.terrainMatRef) this.terrainMatRef.roughness = 0.9 - this.wetnessLevel * 0.32;
    if (this.stoneMatRef) this.stoneMatRef.roughness = 0.84 - this.wetnessLevel * 0.35;

    // Gentle foliage wind sway (distance-culled to nearby trees within 115m for smooth frame pacing)
    if (this.graphicsConfig.windSwayEnabled) {
      const sway = Math.sin(this.globalTime * 1.8) * 0.025 * this.currentWindStrength;
      const px = this.playerX;
      const pz = this.playerZ;
      for (let i = 0; i < this.heroFoliageMeshes.length; i++) {
        const f = this.heroFoliageMeshes[i];
        const dx = f.position.x - px;
        const dz = f.position.z - pz;
        if (dx * dx + dz * dz < 13225) {
          f.rotation.z = sway;
        }
      }
    }

    // Drift sky clouds
    if (this.cloudGroup.visible) {
      this.cloudGroup.position.set(this.playerX, 0, this.playerZ);
      this.cloudGroup.rotation.y += dt * 0.004;
      for (const cm of this.cloudMaterials) {
        cm.color.setHex(lighting.cloudTintHex);
      }
    }
  }

  private evaluateInteractionPrompt(): void {
    if (this.activeVehicle === 'jeep') {
      this.activePrompt = {
        id: 'exit_jeep',
        type: 'board_jeep',
        label: 'Exit Overland Jeep',
        sublabel: 'Press E to step out',
      };
      return;
    }
    if (this.activeVehicle === 'boat') {
      this.activePrompt = {
        id: 'exit_boat',
        type: 'board_boat',
        label: 'Disembark Boat',
        sublabel: 'Press E near shore to step out',
      };
      return;
    }

    // 1. Board Overland 4x4 Jeep
    if (Math.hypot(this.playerX - this.jeepX, this.playerZ - this.jeepZ) <= 6.0) {
      this.activePrompt = {
        id: 'vehicle_jeep',
        type: 'board_jeep',
        label: 'Drive Overland 4x4 Jeep',
        sublabel: 'Travel swiftly across all regions',
      };
      return;
    }

    // 2. Board Expedition Motor Boat
    for (const boat of this.boats) {
      if (Math.hypot(this.playerX - boat.x, this.playerZ - boat.z) <= 7.5) {
        this.activePrompt = {
          id: boat.id,
          type: 'board_boat',
          label: 'Pilot Expedition Motor Boat',
          sublabel: 'Sail across the ocean to Mystery Island',
        };
        return;
      }
    }

    // 3. Collect nearby Ancient Clue
    for (const clue of ALL_OPEN_WORLD_CLUES) {
      if (this.collectedClueIds.has(clue.id)) continue;
      if (Math.hypot(this.playerX - clue.x, this.playerZ - clue.z) <= 3.6) {
        this.activePrompt = {
          id: clue.id,
          type: 'clue',
          label: `Inspect ${clue.title}`,
          sublabel: clue.locationName,
          regionId: clue.regionId,
        };
        return;
      }
    }

    // 4. Streamed Region Temples, Treasures & Camps
    for (const [regionId, rt] of this.regions) {
      if (!rt.streamedActive) continue;

      // Temple Puzzle Gate
      if (
        !this.solvedTempleIds.has(regionId) &&
        Math.hypot(this.playerX - rt.world.templeX, this.playerZ - (rt.world.templeZ + 3.2)) <= 5.4
      ) {
        this.activePrompt = {
          id: `temple_${regionId}`,
          type: 'temple_puzzle',
          label: `Unlock ${rt.world.zoneLabels.temple}`,
          sublabel: 'Align the three ancient rings',
          regionId,
        };
        return;
      }

      // Inner Treasure Chamber Chest
      if (
        this.solvedTempleIds.has(regionId) &&
        !this.completedWorldIds.has(regionId) &&
        Math.hypot(this.playerX - rt.world.chamberX, this.playerZ - rt.world.chamberZ) <= 4.4
      ) {
        this.activePrompt = {
          id: `chest_${regionId}`,
          type: 'treasure_chest',
          label: `Claim ${rt.world.relicName}`,
          sublabel: 'Unlocks GPS clue to the next distant region',
          regionId,
        };
        return;
      }

      // Remote Camp Rest
      if (
        regionId !== 'dark_jungle' &&
        Math.hypot(this.playerX - rt.world.campX, this.playerZ - rt.world.campZ) <= 4.6
      ) {
        this.activePrompt = {
          id: `camp_${regionId}`,
          type: 'camp_rest',
          label: `Rest at ${rt.world.zoneLabels.spawn}`,
          sublabel: 'Restore full Health & Energy',
          regionId,
        };
        return;
      }
    }

    // 4b. Submerged Underwater Artifacts (collectible while diving underwater!)
    for (const site of UNDERWATER_ARTIFACT_SITES) {
      if (this.collectedArtifactIds.has(site.id)) continue;
      if (Math.hypot(this.playerX - site.x, this.playerZ - site.z) <= 6.2 && this.isUnderwater) {
        this.activePrompt = {
          id: site.id,
          type: 'underwater_artifact',
          label: `Recover ${site.name}`,
          sublabel: `${site.siteTitle} (+${site.rewardGold} Relic Gold)`,
          regionId: site.regionId,
        };
        return;
      }
    }

    // 4c. Dynamic Open-World Event Cache
    if (
      this.activeWorldEvent &&
      !this.activeWorldEvent.completed &&
      Math.hypot(this.playerX - this.activeWorldEvent.x, this.playerZ - this.activeWorldEvent.z) <= 5.2
    ) {
      this.activePrompt = {
        id: this.activeWorldEvent.id,
        type: 'world_event',
        label: `Claim ${this.activeWorldEvent.title}`,
        sublabel: `Dynamic Event (+${this.activeWorldEvent.rewardGold} Relic Gold)`,
        regionId: this.activeWorldEvent.regionId,
      };
      return;
    }

    // 5. Base Camp Command Table at (8.5, 211.5)
    if (Math.hypot(this.playerX - BASE_CAMP_TABLE_POS.x, this.playerZ - BASE_CAMP_TABLE_POS.z) <= 4.0) {
      this.activePrompt = {
        id: 'base_camp_table',
        type: 'base_camp_table',
        label: 'Open Expedition Base Camp HQ',
        sublabel: 'Equipment, Artifact Vault, Mystery Board & Vehicle Prep',
      };
      return;
    }

    // 5b. Dr. Elena Vance at Jungle Base Camp
    if (
      Math.hypot(this.playerX - (ELENA_CAMP_POS.x - 2.2), this.playerZ - (ELENA_CAMP_POS.z + 2.2)) <=
      4.2
    ) {
      this.activePrompt = {
        id: 'npc_elena',
        type: 'npc_talk',
        label: 'Speak with Dr. Elena Vance',
        sublabel: 'Expedition Archaeologist · Quests & Relic Trade',
        npcId: 'elena_vance',
      };
      return;
    }

    // 5c. Living Village NPCs (Kaelen, Sura, Elder Taro)
    for (const [npcId, entry] of this.villageNpcs) {
      if (Math.hypot(this.playerX - entry.x, this.playerZ - entry.z) <= 5.2) {
        const def = getVillageNpc(npcId);
        this.activePrompt = {
          id: `npc_${npcId}`,
          type: 'npc_talk',
          label: `Speak with ${def.name}`,
          sublabel: `${def.villageName} · Quests & Relic Trade`,
          npcId,
        };
        return;
      }
    }

    // 6. Restoration Shrine
    if (Math.hypot(this.playerX - HEALING_SHRINE_POS.x, this.playerZ - HEALING_SHRINE_POS.z) <= 3.8) {
      this.activePrompt = {
        id: 'shrine_heal',
        type: 'shrine_heal',
        label: 'Drink from Restoration Shrine',
        sublabel: 'Restore Health & Energy',
      };
      return;
    }

    this.activePrompt = null;
  }

  private triggerGameOver(world: WorldDefinition): void {
    this.outcomeTriggered = true;
    this.audio.updateContinuousVehicleSound('none', 0, 0, 0, false);
    this.audio.playDefeatChord();
    const regionCluesFound = world.clues.filter((c) => this.collectedClueIds.has(c.id)).length;
    this.callbacks.onGameOver({
      result: 'defeat',
      worldId: world.id,
      worldName: world.name,
      missionName: world.missionName,
      nextWorldId: null,
      nextWorldName: null,
      twistRevealed: this.twistRevealed,
      discoveredClueIds: Array.from(this.discoveredClueIds),
      elapsedSeconds: this.elapsedSeconds,
      cluesFound: regionCluesFound,
      totalClues: world.clues.length,
      guardiansDefeated: this.guardiansDefeated,
      damageTaken: Math.round(this.damageTaken),
      healthRemaining: 0,
      objectivesCompleted: this.solvedTempleIds.has(world.id) ? 4 : 2,
      totalObjectives: 6,
    });
  }

  private snapCameraImmediate(): void {
    const baseDist =
      this.activeVehicle === 'boat'
        ? 11.2
        : this.activeVehicle === 'jeep'
        ? 9.6
        : this.isUnderwater
        ? 6.2
        : 7.4;
    this.camDist = clamp(baseDist + this.camZoomOffset, 4.8, 12.5);
    this.camTargetYaw = this.camYaw;
    this.camTargetPitch = this.camPitch;
    this.camGroundLift = 0;

    const pivotY = this.playerY + (this.activeVehicle !== 'none' ? 1.85 : this.isUnderwater ? 1.2 : 1.72);
    this.camAnchorPos.set(this.playerX, pivotY, this.playerZ);

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = this.isUnderwater
      ? 0.95 + Math.sin(this.camPitch) * 2.2
      : Math.sin(this.camPitch) * this.camDist + 0.65;
    this.camCurrentPos.set(
      this.camAnchorPos.x - Math.sin(this.camYaw) * horiz,
      this.camAnchorPos.y + vert,
      this.camAnchorPos.z - Math.cos(this.camYaw) * horiz
    );
    this.camCurrentLook.set(
      this.camAnchorPos.x + Math.sin(this.camYaw) * 0.75,
      this.camAnchorPos.y + 0.15,
      this.camAnchorPos.z + Math.cos(this.camYaw) * 0.75
    );
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updateCamera(dt: number): void {
    const baseDist =
      this.activeVehicle === 'boat'
        ? 11.2
        : this.activeVehicle === 'jeep'
        ? 9.6
        : this.isUnderwater
        ? 6.2
        : this.isSprinting
        ? 7.9
        : 7.4;
    const targetDist = clamp(baseDist + this.camZoomOffset, 4.8, 12.5);

    const kbTurn = (this.keys.has('KeyQ') ? 1 : 0) - (this.keys.has('KeyR') ? 1 : 0);
    const autoFollowStrength =
      this.activeVehicle === 'jeep'
        ? 3.1
        : this.activeVehicle === 'boat'
        ? 2.7
        : 2.05;

    const orbit = stepSmoothCameraOrbit({
      currentYaw: this.camYaw,
      targetYaw: this.camTargetYaw,
      currentPitch: this.camPitch,
      targetPitch: this.camTargetPitch,
      currentDist: this.camDist,
      targetDist,
      playerYaw: this.playerYaw,
      isTurningOrMoving: this.playerIsTurningOrMoving,
      autoFollowEnabled: this.settings.cameraAutoFollow ?? true,
      autoFollowStrength,
      manualLookCooldown: this.camManualCooldown,
      cameraSmoothness: this.settings.cameraSmoothness ?? 0.78,
      keyboardTurnInput: kbTurn,
      dt,
    });

    this.camYaw = orbit.yaw;
    this.camTargetYaw = orbit.targetYaw;
    this.camPitch = orbit.pitch;
    this.camTargetPitch = orbit.targetPitch;
    this.camDist = orbit.dist;
    this.camManualCooldown = orbit.manualLookCooldown;

    // Gently damped pivot around the adventurer (softer vertical spring absorbs rough slopes/steps)
    const smoothness = clamp(this.settings.cameraSmoothness ?? 0.78, 0.2, 1.0);
    const horizAnchorAlpha = 1 - Math.exp(-dt * (12.5 - smoothness * 4.0));
    const vertAnchorAlpha = 1 - Math.exp(-dt * (8.5 - smoothness * 3.0));
    const targetPivotY =
      this.playerY + (this.activeVehicle !== 'none' ? 1.85 : this.isUnderwater ? 1.2 : 1.72);
    this.camAnchorPos.x += (this.playerX - this.camAnchorPos.x) * horizAnchorAlpha;
    this.camAnchorPos.z += (this.playerZ - this.camAnchorPos.z) * horizAnchorAlpha;
    this.camAnchorPos.y += (targetPivotY - this.camAnchorPos.y) * vertAnchorAlpha;

    // Compute camera position on a true circular spherical arc (zero chord zoom-in while turning!)
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = this.isUnderwater
      ? 0.95 + Math.sin(this.camPitch) * 2.2
      : Math.sin(this.camPitch) * this.camDist + 0.65;

    const desiredX = this.camAnchorPos.x - Math.sin(this.camYaw) * horiz;
    const desiredZ = this.camAnchorPos.z - Math.cos(this.camYaw) * horiz;
    const baseCamY = this.camAnchorPos.y + vert;

    // Smoothly lift camera over terrain slopes without sudden vertical popping
    const groundAtCam = getOpenWorldTerrainHeight(desiredX, desiredZ);
    const minCamY = this.isUnderwater ? groundAtCam + 0.6 : groundAtCam + 1.45;
    const neededLift = Math.max(0, minCamY - baseCamY);
    const liftAlpha = 1 - Math.exp(-dt * (neededLift > this.camGroundLift ? 12 : 5));
    this.camGroundLift += (neededLift - this.camGroundLift) * liftAlpha;

    const desiredY = this.isUnderwater
      ? Math.min(WATER_LEVEL - 0.35, baseCamY + this.camGroundLift)
      : baseCamY + this.camGroundLift;

    this.camCurrentPos.set(desiredX, desiredY, desiredZ);

    // Comfortable forward look-ahead slightly ahead of the adventurer for easy visual clarity
    const leadDist = this.activeVehicle !== 'none' ? 1.8 : 0.85;
    _vec3B.set(
      this.camAnchorPos.x + Math.sin(this.camYaw) * leadDist,
      this.camAnchorPos.y + (this.activeVehicle !== 'none' ? 0.25 : 0.14),
      this.camAnchorPos.z + Math.cos(this.camYaw) * leadDist
    );
    const lookAlpha = 1 - Math.exp(-dt * (11.5 - smoothness * 3.5));
    this.camCurrentLook.lerp(_vec3B, lookAlpha);

    // Gentle dynamic FOV for visual ease (wider while moving fast, calm while exploring)
    const targetFov = this.isUnderwater
      ? 55
      : this.activeVehicle !== 'none'
      ? 63
      : this.isSprinting
      ? 61.5
      : 58;
    if (Math.abs(this.camCurrentFov - targetFov) > 0.02) {
      this.camCurrentFov += (targetFov - this.camCurrentFov) * (1 - Math.exp(-dt * 4.2));
      this.camera.fov = this.camCurrentFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.cameraShake > 0.001) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.0);
      _vec3C.set(
        (Math.random() - 0.5) * this.cameraShake * 0.45,
        (Math.random() - 0.5) * this.cameraShake * 0.45,
        0
      );
      this.camera.position.copy(this.camCurrentPos).add(_vec3C);
    } else {
      this.camera.position.copy(this.camCurrentPos);
    }
    this.camera.lookAt(this.camCurrentLook);
  }

  private emitHud(): void {
    const world = getWorldById(this.currentRegionId);
    const rt = this.regions.get(this.currentRegionId);

    // Build minimap entities within 165m around player (plus Jeep & Boats)
    const minimapEntities: MinimapEntity[] = [
      { id: 'jeep', x: this.jeepX, z: this.jeepZ, kind: 'jeep', active: true, label: 'Jeep' },
      ...this.boats.map((b) => ({
        id: b.id,
        x: b.x,
        z: b.z,
        kind: 'boat' as const,
        active: true,
        label: 'Boat',
      })),
      {
        id: 'elena_camp',
        x: ELENA_CAMP_POS.x,
        z: ELENA_CAMP_POS.z,
        kind: 'npc',
        active: true,
        label: 'Dr. Elena',
      },
    ];

    for (const anchor of REGION_ANCHORS) {
      const rWorld = getWorldById(anchor.id);
      const rRt = this.regions.get(anchor.id);
      minimapEntities.push({
        id: `temple_${anchor.id}`,
        x: anchor.templeX,
        z: anchor.templeZ,
        kind: 'temple',
        active: !this.completedWorldIds.has(anchor.id),
        label: rWorld.zoneLabels.temple,
      });
      minimapEntities.push({
        id: `camp_${anchor.id}`,
        x: anchor.campX,
        z: anchor.campZ,
        kind: 'camp',
        active: true,
        label: rWorld.zoneLabels.spawn,
      });
      if (rRt && rRt.guardianState !== 'defeated') {
        minimapEntities.push({
          id: `monster_${anchor.id}`,
          x: rRt.guardianX,
          z: rRt.guardianZ,
          kind: 'monster',
          active: true,
        });
      }
      for (const clue of rWorld.clues) {
        if (!this.collectedClueIds.has(clue.id)) {
          minimapEntities.push({
            id: clue.id,
            x: clue.x,
            z: clue.z,
            kind: 'clue',
            active: true,
          });
        }
      }
    }

    // Living Villages, Underwater Dive Sites, Active World Event, & Team Map Ping on Minimap
    for (const npc of VILLAGE_NPCS) {
      if (npc.id === 'elena_vance') continue;
      minimapEntities.push({
        id: `village_${npc.id}`,
        x: npc.x,
        z: npc.z,
        kind: 'village',
        active: true,
        label: npc.villageName,
      });
    }
    for (const site of UNDERWATER_ARTIFACT_SITES) {
      minimapEntities.push({
        id: site.id,
        x: site.x,
        z: site.z,
        kind: 'underwater',
        active: !this.collectedArtifactIds.has(site.id),
        label: site.siteTitle,
      });
    }
    if (this.activeWorldEvent && !this.activeWorldEvent.completed) {
      minimapEntities.push({
        id: this.activeWorldEvent.id,
        x: this.activeWorldEvent.x,
        z: this.activeWorldEvent.z,
        kind: 'event',
        active: true,
        label: this.activeWorldEvent.title,
      });
    }
    if (this.activeTeamPing) {
      minimapEntities.push({
        id: this.activeTeamPing.id,
        x: this.activeTeamPing.x,
        z: this.activeTeamPing.z,
        kind: 'ping',
        active: true,
        label: this.activeTeamPing.label,
      });
    }

    // Live GPS Waypoint Distance & Bearing
    let waypointDistance = 0;
    let waypointBearingRad = 0;
    if (this.activeWaypoint) {
      const nav = computeGpsNavigation(
        this.playerX,
        this.playerZ,
        this.camYaw,
        this.activeWaypoint.x,
        this.activeWaypoint.z
      );
      waypointDistance = nav.distance;
      waypointBearingRad = nav.relativeAngleRad;
    }

    const monsterDist = rt
      ? Math.hypot(this.playerX - rt.guardianX, this.playerZ - rt.guardianZ)
      : 999;

    const progressInput = {
      hasExploredJungle: this.hasExploredJungle,
      collectedClueIds: Array.from(this.collectedClueIds),
      hasDiscoveredTemple:
        this.discoveredLocationIds.has(`loc_${world.id}_temple`) ||
        Math.hypot(this.playerX - world.templeX, this.playerZ - world.templeZ) < 28,
      puzzleSolved: this.solvedTempleIds.has(world.id),
      hasReachedChamber:
        this.completedWorldIds.has(world.id) ||
        Math.hypot(this.playerX - world.chamberX, this.playerZ - world.chamberZ) < 11,
      missionCompleted: this.completedWorldIds.has(world.id),
    };

    const rawSpeed =
      this.activeVehicle === 'jeep'
        ? Math.abs(this.jeepSpeed)
        : this.activeVehicle === 'boat'
        ? Math.abs(this.boats[this.activeBoatIndex].speed)
        : 0;

    const secretEnding = evaluateSecretEnding({
      collectedArtifactIds: Array.from(this.collectedArtifactIds),
      solvedMysteryIds: Array.from(this.solvedMysteryIds),
      discoveredClueIds: Array.from(this.discoveredClueIds),
      completedWorldIds: Array.from(this.completedWorldIds),
      twistRevealed: this.twistRevealed,
    });

    const snapshot: HudSnapshot = {
      worldId: world.id,
      worldOrder: world.order,
      worldName: world.name,
      missionName: world.missionName,
      health: Math.round(this.playerHealth),
      maxHealth: 100,
      energy: Math.round(this.playerEnergy),
      maxEnergy: 100,
      oxygen: Math.round(this.playerOxygen),
      maxOxygen: 100,
      isUnderwater: this.isUnderwater,
      waterDepth: Number(this.waterDepth.toFixed(1)),
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      playerYaw: this.camYaw,
      isSprinting: this.isSprinting,
      isCrouching: this.isCrouching,
      isAttacking: this.attackTimer > 0,
      isInWater: this.isInWater,
      isSwimming: this.isSwimming,
      isClimbing: this.isClimbing,
      locomotion: this.locomotion,
      vehicle: this.activeVehicle,
      vehicleSpeedKmh: Math.round(rawSpeed * 3.6),
      jeepPos: { x: this.jeepX, z: this.jeepZ },
      boatPos: { x: this.boats[0].x, z: this.boats[0].z },
      jeepUpgraded: this.jeepUpgraded,
      boatUpgraded: this.boatUpgraded,
      activeWaypoint: this.activeWaypoint,
      waypointDistance: Math.round(waypointDistance),
      waypointBearingRad,
      discoveredLocationIds: Array.from(this.discoveredLocationIds),
      completedWorldIds: Array.from(this.completedWorldIds),
      solvedTempleIds: Array.from(this.solvedTempleIds),
      relicGold: this.relicGold,
      equippedGear: this.equippedGear,
      ownedGear: Array.from(this.ownedGear),
      selectedRole: this.selectedRole,
      collectedArtifactIds: Array.from(this.collectedArtifactIds),
      storedArtifactIds: Array.from(this.storedArtifactIds),
      solvedMysteryIds: Array.from(this.solvedMysteryIds),
      completedVillageQuestIds: Array.from(this.completedVillageQuestIds),
      secretEndingUnlocked: secretEnding.unlocked,
      activeWorldEvent: this.activeWorldEvent ? { ...this.activeWorldEvent } : null,
      activeTeamPing: this.activeTeamPing ? { ...this.activeTeamPing } : null,
      cinemaMode: this.cinemaMode,
      zoneName: getZoneName(this.playerX, this.playerZ, world.id),
      timeOfDay: this.timeOfDay,
      timePhase: this.timePhase,
      weather: this.weather,
      collectedClueIds: Array.from(this.collectedClueIds),
      discoveredClueIds: Array.from(this.discoveredClueIds),
      twistRevealed: this.twistRevealed,
      sideQuest: {
        accepted: this.sideQuestAccepted,
        urnsBroken: this.urnsBroken,
        targetUrns: 3,
        completed: this.sideQuestCompleted,
      },
      unlockedAchievements: Array.from(this.unlockedAchievements),
      achievementToast: this.achievementToast,
      hasExploredJungle: progressInput.hasExploredJungle,
      hasDiscoveredTemple: progressInput.hasDiscoveredTemple,
      puzzleSolved: progressInput.puzzleSolved,
      hasReachedChamber: progressInput.hasReachedChamber,
      missionCompleted: progressInput.missionCompleted,
      objectives: buildMissionObjectives(progressInput, world.id),
      inventory: buildInventoryItems(
        progressInput,
        world.id,
        Array.from(this.completedWorldIds),
        Array.from(this.solvedTempleIds)
      ),
      prompt: this.activePrompt,
      monsterName: world.monsterName,
      monsterHealth: rt ? Math.round(rt.guardianHealth) : 0,
      monsterMaxHealth: rt ? rt.guardianMaxHealth : 120,
      monsterState: rt ? rt.guardianState : 'defeated',
      monsterDistance: Math.round(monsterDist),
      monsterVisible: Boolean(rt && rt.guardianState !== 'defeated' && monsterDist < 28),
      guardiansDefeated: this.guardiansDefeated,
      damageTaken: Math.round(this.damageTaken),
      elapsedSeconds: this.elapsedSeconds,
      minimapEntities,
      statusBanner: this.statusBanner,
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.audio.dispose();
    this.renderer.dispose();
  }
}
