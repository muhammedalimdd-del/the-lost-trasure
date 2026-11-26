import {
  GameSettings,
  InventoryItem,
  LocomotionState,
  MissionObjective,
  MonsterBehaviorState,
  MonsterCombatProfile,
  PuzzleGlyphId,
  SaveProgressData,
  VehicleType,
  WorldId,
} from './types';
import {
  ALL_OPEN_WORLD_CLUES,
  GAME_WORLDS,
  getWorldById,
  PLAYER_SPAWN_POS,
} from './worlds';
import {
  BOAT_INITIAL_POS,
  DEFAULT_INITIAL_WAYPOINT,
  getOpenWorldRegionAt,
  getOpenWorldTerrainHeight,
  isOpenWorldWater,
  JEEP_INITIAL_POS,
  OPEN_WORLD_LOCATIONS,
  WORLD_PLAYABLE_RADIUS,
} from './openWorld';

export const SAVE_STORAGE_KEY = 'the_lost_treasure_openworld_save_v3';
export const SETTINGS_STORAGE_KEY = 'the_lost_treasure_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  cameraSensitivity: 1.0,
  cameraSmoothness: 0.78,
  cameraAutoFollow: true,
  masterVolume: 0.7,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'high',
  customRenderScale: 1.0,
  customShadows: 'high',
  customParticles: 'high',
  customClouds: true,
  customWindSway: true,
  dayNightEnabled: true,
  weatherMode: 'auto',
  invertY: false,
  showTouchControls: false,
};

export interface CircleObstacle {
  x: number;
  z: number;
  radius: number;
  height?: number;
  id?: string;
}

export interface BoxObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  id?: string;
  active?: boolean;
}

export interface MissionProgressInput {
  hasExploredJungle: boolean;
  collectedClueIds: string[];
  hasDiscoveredTemple: boolean;
  puzzleSolved: boolean;
  hasReachedChamber: boolean;
  missionCompleted: boolean;
}

export interface MonsterAiInput {
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  patrolWaypoints: Array<{ x: number; z: number }>;
  patrolIndex: number;
  state: MonsterBehaviorState;
  stateTimer: number;
  attackCooldown: number;
  health: number;
  playerX: number;
  playerZ: number;
  playerCrouching: boolean;
  playerAlive: boolean;
  dt: number;
  profile?: MonsterCombatProfile;
}

export interface MonsterAiOutput {
  x: number;
  z: number;
  yaw: number;
  state: MonsterBehaviorState;
  stateTimer: number;
  attackCooldown: number;
  patrolIndex: number;
  didStrikePlayer: boolean;
  isMoving: boolean;
  speedRatio: number;
  telegraphProgress: number;
}

export const PUZZLE_SOLUTION: [PuzzleGlyphId, PuzzleGlyphId, PuzzleGlyphId] = [
  'sun',
  'serpent',
  'crown',
];

const VALID_WORLD_IDS: WorldId[] = GAME_WORLDS.map((w) => w.id);

/**
 * Delegates directly to the seamless 960m x 960m Open World heightfield.
 */
export function getTerrainHeight(x: number, z: number, _worldId?: WorldId): number {
  return getOpenWorldTerrainHeight(x, z);
}

export function isPointInWater(x: number, z: number): boolean {
  return isOpenWorldWater(x, z);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Resolves circle-vs-circle and circle-vs-AABB collisions with multi-pass relaxation
 * so corner wedges and overlapping obstacles always slide smoothly without snagging,
 * plus natural open-world perimeter clamping.
 */
export function resolvePlayerCollisions(
  x: number,
  z: number,
  playerRadius: number,
  circles: CircleObstacle[],
  boxes: BoxObstacle[],
  maxWorldRadius = WORLD_PLAYABLE_RADIUS
): { x: number; z: number; collided: boolean } {
  let nx = x;
  let nz = z;
  let collided = false;

  for (let pass = 0; pass < 3; pass++) {
    let passHit = false;

    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = playerRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          nx += minDist;
        }
        collided = true;
        passHit = true;
      }
    }

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.active === false) continue;
      const closestX = clamp(nx, b.minX, b.maxX);
      const closestZ = clamp(nz, b.minZ, b.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < playerRadius * playerRadius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = playerRadius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          const leftPen = Math.abs(nx - b.minX);
          const rightPen = Math.abs(b.maxX - nx);
          const topPen = Math.abs(nz - b.minZ);
          const bottomPen = Math.abs(b.maxZ - nz);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) nx = b.minX - playerRadius;
          else if (minPen === rightPen) nx = b.maxX + playerRadius;
          else if (minPen === topPen) nz = b.minZ - playerRadius;
          else nz = b.maxZ + playerRadius;
        }
        collided = true;
        passHit = true;
      }
    }

    if (!passHit) break;
  }

  const radialDist = Math.hypot(nx, nz);
  if (radialDist > maxWorldRadius) {
    const scale = maxWorldRadius / radialDist;
    nx *= scale;
    nz *= scale;
    collided = true;
  }

  return { x: nx, z: nz, collided };
}

/**
 * Computes the 6 mission objectives for the active open-world region.
 */
export function buildMissionObjectives(
  progress: MissionProgressInput,
  worldId: WorldId = 'dark_jungle'
): MissionObjective[] {
  const world = getWorldById(worldId);
  const regionClues = world.clues.filter((c) => progress.collectedClueIds.includes(c.id));
  const cluesCount = regionClues.length;
  const totalClues = world.clues.length;
  return [
    {
      id: 'explore_jungle',
      label: `Explore ${world.name}`,
      completed: progress.hasExploredJungle,
    },
    {
      id: 'find_clues',
      label: `Find ${world.name} clues`,
      completed: cluesCount >= totalClues,
      progressText: `${Math.min(cluesCount, totalClues)}/${totalClues}`,
    },
    {
      id: 'discover_temple',
      label: `Reach ${world.zoneLabels.temple}`,
      completed: progress.hasDiscoveredTemple,
    },
    {
      id: 'solve_puzzle',
      label: 'Solve the temple seal puzzle',
      completed: progress.puzzleSolved,
    },
    {
      id: 'reach_chamber',
      label: `Enter ${world.zoneLabels.chamber}`,
      completed: progress.hasReachedChamber,
    },
    {
      id: 'complete_mission',
      label: `Claim ${world.relicName}`,
      completed: progress.missionCompleted,
    },
  ];
}

export function buildInventoryItems(
  progress: MissionProgressInput,
  worldId: WorldId = 'dark_jungle',
  completedWorldIds: WorldId[] = [],
  solvedTempleIds: WorldId[] = []
): InventoryItem[] {
  const items: InventoryItem[] = [
    {
      id: 'gear_blade',
      name: 'Runic Explorer Blade',
      category: 'gear',
      description: 'An ancient forged blade that channels golden arcs against regional Guardians.',
    },
    {
      id: 'gear_compass',
      name: 'Expedition GPS Compass',
      category: 'gear',
      description: 'Tracks custom map waypoints, vehicles, remote camps, and distant temple ruins across all six regions.',
    },
    {
      id: 'gear_keys',
      name: 'Overland Jeep & Boat Keys',
      category: 'gear',
      description: 'Ignition keys for the 4x4 Expedition Jeep at Base Camp and the Motor Boat moored at Emerald Cove.',
    },
  ];

  // Show all collected clues across the entire open world
  for (const clue of ALL_OPEN_WORLD_CLUES) {
    if (progress.collectedClueIds.includes(clue.id)) {
      items.push({
        id: clue.id,
        name: clue.title,
        category: 'clue',
        description: `${clue.inscription} (${clue.hint})`,
        glyph: clue.glyph,
      });
    }
  }

  const solvedSet = new Set<WorldId>(solvedTempleIds);
  if (progress.puzzleSolved) solvedSet.add(worldId);
  for (const wId of solvedSet) {
    const w = getWorldById(wId);
    items.push({
      id: `key_${w.id}`,
      name: `${w.name} Seal Key`,
      category: 'key',
      description: `The three ancient rings aligned, unsealing ${w.zoneLabels.temple}.`,
    });
  }

  const completedSet = new Set<WorldId>(completedWorldIds);
  if (progress.missionCompleted) completedSet.add(worldId);
  for (const wId of completedSet) {
    const w = getWorldById(wId);
    items.push({
      id: `treasure_${w.id}`,
      name: w.relicName,
      category: 'treasure',
      description: `Recovered from ${w.zoneLabels.chamber} during ${w.missionName}.`,
    });
  }

  return items;
}

export function validateTemplePuzzle(
  selection: [PuzzleGlyphId, PuzzleGlyphId, PuzzleGlyphId],
  worldId: WorldId = 'dark_jungle'
): boolean {
  const solution = getWorldById(worldId).puzzleSolution;
  return (
    selection[0] === solution[0] &&
    selection[1] === solution[1] &&
    selection[2] === solution[2]
  );
}

/**
 * Pure Monster AI finite state machine supporting all 6 regional Guardians.
 */
export function stepMonsterAi(input: MonsterAiInput): MonsterAiOutput {
  let { x, z, state, stateTimer, attackCooldown, patrolIndex } = input;
  const dt = clamp(input.dt, 0, 0.05);
  attackCooldown = Math.max(0, attackCooldown - dt);

  if (input.health <= 0 || state === 'defeated') {
    return {
      x,
      z,
      yaw: 0,
      state: 'defeated',
      stateTimer: stateTimer + dt,
      attackCooldown: 0,
      patrolIndex,
      didStrikePlayer: false,
      isMoving: false,
      speedRatio: 0,
      telegraphProgress: 0,
    };
  }

  const dxPlayer = input.playerX - x;
  const dzPlayer = input.playerZ - z;
  const distPlayer = Math.hypot(dxPlayer, dzPlayer);
  const distHome = Math.hypot(x - input.homeX, z - input.homeZ);

  const baseDetect = input.profile?.detectRadius ?? 17.5;
  const detectRadius = input.playerCrouching ? baseDetect * 0.6 : baseDetect;
  const leashRadius = 36;
  const attackRange = input.profile?.attackRange ?? 3.2;
  const patrolSpeed = input.profile?.patrolSpeed ?? 2.6;
  const chaseSpeed = input.profile?.chaseSpeed ?? 4.55;
  const returnSpeed = Math.max(3.6, patrolSpeed * 1.35);
  const windupDuration = input.profile?.windupDuration ?? 0.65;

  let yaw = Math.atan2(dxPlayer, dzPlayer);
  let didStrikePlayer = false;
  let isMoving = false;
  let speedRatio = 0;
  let telegraphProgress = 0;

  if (!input.playerAlive && (state === 'chase' || state === 'alert' || state === 'windup' || state === 'attack')) {
    state = 'return';
    stateTimer = 0;
  }

  switch (state) {
    case 'idle': {
      stateTimer += dt;
      if (input.playerAlive && distPlayer < detectRadius) {
        state = 'alert';
        stateTimer = 0;
      } else if (stateTimer >= 1.8) {
        state = 'patrol';
        stateTimer = 0;
      }
      break;
    }

    case 'patrol': {
      if (input.playerAlive && distPlayer < detectRadius) {
        state = 'alert';
        stateTimer = 0;
        break;
      }
      const wp = input.patrolWaypoints[patrolIndex % input.patrolWaypoints.length];
      const wx = wp.x - x;
      const wz = wp.z - z;
      const wDist = Math.hypot(wx, wz);
      if (wDist < 1.1) {
        patrolIndex = (patrolIndex + 1) % input.patrolWaypoints.length;
        state = 'idle';
        stateTimer = 0;
      } else {
        const step = Math.min(wDist, patrolSpeed * dt);
        x += (wx / wDist) * step;
        z += (wz / wDist) * step;
        yaw = Math.atan2(wx, wz);
        isMoving = true;
        speedRatio = 0.55;
      }
      break;
    }

    case 'alert': {
      stateTimer += dt;
      yaw = Math.atan2(dxPlayer, dzPlayer);
      if (distPlayer > detectRadius * 1.45) {
        state = 'return';
        stateTimer = 0;
      } else if (stateTimer >= 0.42) {
        state = 'chase';
        stateTimer = 0;
      }
      break;
    }

    case 'chase': {
      yaw = Math.atan2(dxPlayer, dzPlayer);
      if (distPlayer > detectRadius * 1.65 || distHome > leashRadius) {
        state = 'return';
        stateTimer = 0;
        break;
      }
      if (distPlayer <= attackRange && attackCooldown <= 0) {
        state = 'windup';
        stateTimer = 0;
        break;
      }
      if (distPlayer > 1.8) {
        const step = Math.min(distPlayer - 1.6, chaseSpeed * dt);
        x += (dxPlayer / distPlayer) * step;
        z += (dzPlayer / distPlayer) * step;
        isMoving = true;
        speedRatio = 1.0;
      }
      break;
    }

    case 'windup': {
      stateTimer += dt;
      yaw = Math.atan2(dxPlayer, dzPlayer);
      telegraphProgress = clamp(stateTimer / windupDuration, 0, 1);
      if (stateTimer >= windupDuration) {
        state = 'attack';
        stateTimer = 0;
        if (distPlayer <= attackRange + 1.15 && input.playerAlive) {
          didStrikePlayer = true;
        }
      }
      break;
    }

    case 'attack': {
      stateTimer += dt;
      if (stateTimer >= 0.25) {
        state = 'recover';
        stateTimer = 0;
        attackCooldown = 1.3;
      }
      break;
    }

    case 'recover': {
      stateTimer += dt;
      if (stateTimer >= 0.52) {
        if (input.playerAlive && distPlayer < detectRadius * 1.35 && distHome < leashRadius) {
          state = 'chase';
        } else {
          state = 'return';
        }
        stateTimer = 0;
      }
      break;
    }

    case 'return': {
      if (input.playerAlive && distPlayer < detectRadius * 0.72 && distHome < leashRadius * 0.75) {
        state = 'chase';
        stateTimer = 0;
        break;
      }
      const hx = input.homeX - x;
      const hz = input.homeZ - z;
      const hDist = Math.hypot(hx, hz);
      if (hDist < 1.5) {
        state = 'patrol';
        stateTimer = 0;
      } else {
        const step = Math.min(hDist, returnSpeed * dt);
        x += (hx / hDist) * step;
        z += (hz / hDist) * step;
        yaw = Math.atan2(hx, hz);
        isMoving = true;
        speedRatio = 0.75;
      }
      break;
    }
  }

  return {
    x,
    z,
    yaw,
    state,
    stateTimer,
    attackCooldown,
    patrolIndex,
    didStrikePlayer,
    isMoving,
    speedRatio,
    telegraphProgress,
  };
}

export function isTargetInAttackCone(
  attackerX: number,
  attackerZ: number,
  attackerYaw: number,
  targetX: number,
  targetZ: number,
  maxRange = 4.4,
  minDot = 0.2
): boolean {
  const dx = targetX - attackerX;
  const dz = targetZ - attackerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > maxRange) return false;
  if (dist < 0.001) return true;
  const fwdX = Math.sin(attackerYaw);
  const fwdZ = Math.cos(attackerYaw);
  const dot = (dx / dist) * fwdX + (dz / dist) * fwdZ;
  return dot >= minDot;
}

export function getZoneName(x: number, z: number, worldId?: WorldId): string {
  // Check exact proximity to any named open-world landmark first
  for (const loc of OPEN_WORLD_LOCATIONS) {
    if (Math.hypot(x - loc.x, z - loc.z) <= loc.discoverRadius + 6) {
      return loc.name;
    }
  }
  const regionId = worldId ?? getOpenWorldRegionAt(x, z);
  const world = getWorldById(regionId);
  if (Math.hypot(x - world.chamberX, z - world.chamberZ) < 12) {
    return world.zoneLabels.chamber;
  }
  if (Math.hypot(x - world.templeX, z - world.templeZ) < 18) {
    return world.zoneLabels.temple;
  }
  return world.zoneLabels.center;
}

export function serializeSaveData(data: SaveProgressData): string {
  return JSON.stringify(data);
}

export function parseSaveData(raw: string | null): SaveProgressData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveProgressData>;
    if (
      (parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3) ||
      typeof parsed.playerX !== 'number' ||
      typeof parsed.playerZ !== 'number' ||
      typeof parsed.health !== 'number' ||
      !Array.isArray(parsed.collectedClueIds)
    ) {
      return null;
    }
    const worldId: WorldId =
      parsed.worldId && VALID_WORLD_IDS.includes(parsed.worldId)
        ? parsed.worldId
        : getOpenWorldRegionAt(parsed.playerX, parsed.playerZ);
    const completedWorldIds = Array.isArray(parsed.completedWorldIds)
      ? parsed.completedWorldIds.filter((id): id is WorldId => VALID_WORLD_IDS.includes(id))
      : [];
    const solvedTempleIds = Array.isArray(parsed.solvedTempleIds)
      ? parsed.solvedTempleIds.filter((id): id is WorldId => VALID_WORLD_IDS.includes(id))
      : [...completedWorldIds];
    const discoveredLocationIds = Array.isArray(parsed.discoveredLocationIds)
      ? parsed.discoveredLocationIds.filter((id): id is string => typeof id === 'string')
      : ['loc_jungle_camp'];

    const collectedClueIds = parsed.collectedClueIds.filter(
      (id): id is string => typeof id === 'string'
    );
    const discoveredClueIds = Array.isArray(parsed.discoveredClueIds)
      ? Array.from(
          new Set([
            ...parsed.discoveredClueIds.filter((id): id is string => typeof id === 'string'),
            ...collectedClueIds,
          ])
        )
      : [...collectedClueIds];
    const twistRevealed = Boolean(
      parsed.twistRevealed || completedWorldIds.includes('treasure_kingdom')
    );

    const unlockedAchievements = Array.isArray(parsed.unlockedAchievements)
      ? parsed.unlockedAchievements.filter(
          (id): id is SaveProgressData['unlockedAchievements'][number] => typeof id === 'string'
        )
      : [];

    // Migrate old v1/v2 level coordinates safely to open-world spawn
    const isLegacyCoord = parsed.version !== 3;
    const playerX = isLegacyCoord ? PLAYER_SPAWN_POS.x : parsed.playerX;
    const playerZ = isLegacyCoord ? PLAYER_SPAWN_POS.z : parsed.playerZ;

    return {
      version: 3,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      worldId,
      completedWorldIds,
      solvedTempleIds,
      discoveredLocationIds,
      discoveredClueIds,
      twistRevealed,
      unlockedAchievements,
      urnsBroken: typeof parsed.urnsBroken === 'number' ? Math.max(0, parsed.urnsBroken) : 0,
      sideQuestAccepted: Boolean(parsed.sideQuestAccepted),
      sideQuestCompleted: Boolean(parsed.sideQuestCompleted),
      relicGold: typeof parsed.relicGold === 'number' ? Math.max(0, parsed.relicGold) : 120,
      equippedGear:
        parsed.equippedGear === 'runic_blade' ||
        parsed.equippedGear === 'deep_rebreather' ||
        parsed.equippedGear === 'climber_rig' ||
        parsed.equippedGear === 'relic_lantern'
          ? parsed.equippedGear
          : 'runic_blade',
      ownedGear: Array.isArray(parsed.ownedGear)
        ? Array.from(new Set(['runic_blade', ...parsed.ownedGear]))
        : ['runic_blade'],
      selectedRole:
        parsed.selectedRole === 'scout' ||
        parsed.selectedRole === 'archaeologist' ||
        parsed.selectedRole === 'mountaineer' ||
        parsed.selectedRole === 'navigator' ||
        parsed.selectedRole === 'tactician' ||
        parsed.selectedRole === 'medic'
          ? parsed.selectedRole
          : 'scout',
      collectedArtifactIds: Array.isArray(parsed.collectedArtifactIds)
        ? parsed.collectedArtifactIds.filter((id): id is string => typeof id === 'string')
        : [],
      storedArtifactIds: Array.isArray(parsed.storedArtifactIds)
        ? parsed.storedArtifactIds.filter((id): id is string => typeof id === 'string')
        : [],
      solvedMysteryIds: Array.isArray(parsed.solvedMysteryIds)
        ? parsed.solvedMysteryIds.filter((id): id is string => typeof id === 'string')
        : [],
      completedVillageQuestIds: Array.isArray(parsed.completedVillageQuestIds)
        ? parsed.completedVillageQuestIds.filter((id): id is string => typeof id === 'string')
        : [],
      jeepUpgraded: Boolean(parsed.jeepUpgraded),
      boatUpgraded: Boolean(parsed.boatUpgraded),
      playerX,
      playerZ,
      playerYaw: typeof parsed.playerYaw === 'number' ? parsed.playerYaw : PLAYER_SPAWN_POS.yaw,
      jeepX: typeof parsed.jeepX === 'number' ? parsed.jeepX : JEEP_INITIAL_POS.x,
      jeepZ: typeof parsed.jeepZ === 'number' ? parsed.jeepZ : JEEP_INITIAL_POS.z,
      jeepYaw: typeof parsed.jeepYaw === 'number' ? parsed.jeepYaw : JEEP_INITIAL_POS.yaw,
      boatX: typeof parsed.boatX === 'number' ? parsed.boatX : BOAT_INITIAL_POS.x,
      boatZ: typeof parsed.boatZ === 'number' ? parsed.boatZ : BOAT_INITIAL_POS.z,
      boatYaw: typeof parsed.boatYaw === 'number' ? parsed.boatYaw : BOAT_INITIAL_POS.yaw,
      activeWaypoint:
        parsed.activeWaypoint &&
        typeof parsed.activeWaypoint.x === 'number' &&
        typeof parsed.activeWaypoint.z === 'number'
          ? parsed.activeWaypoint
          : DEFAULT_INITIAL_WAYPOINT,
      health: clamp(parsed.health, 1, 100),
      energy: typeof parsed.energy === 'number' ? clamp(parsed.energy, 0, 100) : 100,
      collectedClueIds,
      hasExploredJungle: Boolean(parsed.hasExploredJungle),
      hasDiscoveredTemple: Boolean(parsed.hasDiscoveredTemple),
      puzzleSolved: Boolean(parsed.puzzleSolved),
      hasReachedChamber: Boolean(parsed.hasReachedChamber),
      missionCompleted: Boolean(parsed.missionCompleted),
      guardiansDefeated: typeof parsed.guardiansDefeated === 'number' ? parsed.guardiansDefeated : 0,
      damageTaken: typeof parsed.damageTaken === 'number' ? parsed.damageTaken : 0,
      elapsedSeconds: typeof parsed.elapsedSeconds === 'number' ? parsed.elapsedSeconds : 0,
      monsterHealth: typeof parsed.monsterHealth === 'number' ? parsed.monsterHealth : 120,
      monsterDefeated: Boolean(parsed.monsterDefeated),
    };
  } catch {
    return null;
  }
}

export interface ClimbLedge {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  topY: number;
}

/**
 * Ancient stone ruin platforms and overlook ledges in the open world the adventurer can mantle onto.
 */
export const CLIMBABLE_LEDGES: ClimbLedge[] = [
  { id: 'camp_overlook_plinth', label: 'Camp Stone Plinth', x: -6.2, z: 204.5, radius: 2.3, topY: 3.65 },
  { id: 'jungle_watch_ruin', label: 'Jungle Watch Terrace', x: 14.5, z: 172.0, radius: 2.7, topY: 3.55 },
  { id: 'river_cliff_ledge', label: 'Emerald River Ledge', x: -15.5, z: 138.0, radius: 2.5, topY: 3.35 },
];

export function findNearbyClimbLedge(x: number, z: number, playerY: number): ClimbLedge | null {
  for (const ledge of CLIMBABLE_LEDGES) {
    const d = Math.hypot(x - ledge.x, z - ledge.z);
    if (d <= ledge.radius + 1.05 && playerY < ledge.topY - 0.35) {
      return ledge;
    }
  }
  return null;
}

export interface LocomotionStateInput {
  inWater: boolean;
  isUnderwater?: boolean;
  isFrozenWorld: boolean;
  isClimbing: boolean;
  isGrounded: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  hasMove: boolean;
  vehicle?: VehicleType;
}

export function computeCharacterLocomotionState(input: LocomotionStateInput): LocomotionState {
  if (input.vehicle === 'jeep') return 'drive_jeep';
  if (input.vehicle === 'boat') return 'sail_boat';
  if (input.isClimbing) return 'climb';
  if (input.isUnderwater && !input.isFrozenWorld) return 'dive';
  if (input.inWater && !input.isFrozenWorld) return 'swim';
  if (!input.isGrounded) return 'jump';
  if (input.isCrouching) return 'crouch';
  if (input.isSprinting && input.hasMove) return 'sprint';
  if (input.hasMove) return 'walk';
  return 'idle';
}

export function wrapAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export interface SmoothCameraOrbitInput {
  currentYaw: number;
  targetYaw: number;
  currentPitch: number;
  targetPitch: number;
  currentDist: number;
  targetDist: number;
  playerYaw: number;
  isTurningOrMoving: boolean;
  autoFollowEnabled: boolean;
  autoFollowStrength: number;
  manualLookCooldown: number;
  cameraSmoothness: number;
  keyboardTurnInput?: number;
  dt: number;
}

export interface SmoothCameraOrbitOutput {
  yaw: number;
  targetYaw: number;
  pitch: number;
  targetPitch: number;
  dist: number;
  manualLookCooldown: number;
}

/**
 * Pure, frame-rate-independent spherical camera orbit damping.
 * Glides along a true circular arc around the adventurer (avoiding Cartesian chord zoom-ins)
 * and gently aligns behind the character's turn when auto-follow is active.
 */
export function stepSmoothCameraOrbit(
  input: SmoothCameraOrbitInput
): SmoothCameraOrbitOutput {
  const dt = Math.max(0.001, Math.min(0.1, input.dt));
  const smoothness = clamp(input.cameraSmoothness, 0.2, 1.0);
  let targetYaw = input.targetYaw;
  const targetPitch = clamp(input.targetPitch, -0.08, 0.86);
  const clampedTargetDist = clamp(input.targetDist, 4.8, 12.5);
  let cooldown = Math.max(0, input.manualLookCooldown - dt);

  // Smooth keyboard camera turn (Q / R)
  const kbTurn = input.keyboardTurnInput ?? 0;
  if (Math.abs(kbTurn) > 0.01) {
    targetYaw += kbTurn * 1.95 * dt;
    cooldown = 0.85;
  }

  // Gentle auto-follow behind character / vehicle turning when player isn't actively dragging mouse
  if (input.autoFollowEnabled && cooldown <= 0 && input.isTurningOrMoving) {
    const yawError = wrapAngleRad(input.playerYaw - targetYaw);
    const followRate = Math.max(0.6, input.autoFollowStrength) * (1.28 - smoothness * 0.45);
    const followAlpha = 1 - Math.exp(-dt * followRate);
    targetYaw += yawError * followAlpha;
  }

  // Higher cameraSmoothness -> softer, silkier angular follow (stiffness 15 rad/s down to 4.8 rad/s)
  const angularStiffness = 16.5 - smoothness * 11.7;
  const yawAlpha = 1 - Math.exp(-dt * angularStiffness);
  const pitchAlpha = 1 - Math.exp(-dt * (angularStiffness * 1.08));
  const distAlpha = 1 - Math.exp(-dt * 6.5);

  const nextYaw = input.currentYaw + wrapAngleRad(targetYaw - input.currentYaw) * yawAlpha;
  const nextPitch = input.currentPitch + (targetPitch - input.currentPitch) * pitchAlpha;
  const nextDist = input.currentDist + (clampedTargetDist - input.currentDist) * distAlpha;

  return {
    yaw: wrapAngleRad(nextYaw),
    targetYaw: wrapAngleRad(targetYaw),
    pitch: clamp(nextPitch, -0.08, 0.86),
    targetPitch,
    dist: clamp(nextDist, 4.8, 12.5),
    manualLookCooldown: cooldown,
  };
}

export interface VehicleAudioParams {
  active: boolean;
  rpmFreq: number;
  harmonicFreq: number;
  filterCutoff: number;
  engineGain: number;
  lfoRate: number;
  surfaceNoiseGain: number;
  surfaceFilterFreq: number;
}

/**
 * Pure sound synthesis curve for continuous Overland 4x4 Jeep & Expedition Motor Boat engines,
 * tire gravel/skid noise, and ocean/river bow wake splash.
 */
export function computeVehicleAudioParams(
  kind: 'jeep' | 'boat',
  speedRatio: number,
  throttleAbs: number,
  steerAbs: number,
  active: boolean,
  handbrake = false
): VehicleAudioParams {
  if (!active) {
    return {
      active: false,
      rpmFreq: kind === 'jeep' ? 40 : 52,
      harmonicFreq: kind === 'jeep' ? 80 : 104,
      filterCutoff: 150,
      engineGain: 0,
      lfoRate: 8,
      surfaceNoiseGain: 0,
      surfaceFilterFreq: 600,
    };
  }
  const spd = clamp(Math.abs(speedRatio), 0, 1.25);
  const thr = clamp(Math.abs(throttleAbs), 0, 1);
  const str = clamp(Math.abs(steerAbs), 0, 1);

  if (kind === 'jeep') {
    const load = clamp(spd * 0.78 + thr * 0.32, 0, 1.15);
    const rpmFreq = 38 + load * 66;
    const harmonicFreq = rpmFreq * 2.02;
    const filterCutoff = 175 + load * 520;
    const engineGain = 0.085 + spd * 0.085 + thr * 0.045;
    const lfoRate = 8.5 + load * 19;
    const skidBoost = (str > 0.35 && spd > 0.35 ? str * spd * 0.09 : 0) + (handbrake && spd > 0.2 ? 0.12 : 0);
    const surfaceNoiseGain = clamp(spd * 0.14 + skidBoost, 0, 0.28);
    const surfaceFilterFreq = 680 + spd * 640 + (handbrake ? 420 : 0);
    return {
      active: true,
      rpmFreq,
      harmonicFreq,
      filterCutoff,
      engineGain,
      lfoRate,
      surfaceNoiseGain,
      surfaceFilterFreq,
    };
  }

  // Expedition Motor Boat: outboard motor hum + rushing hull wake water spray
  const load = clamp(spd * 0.8 + thr * 0.28, 0, 1.15);
  const rpmFreq = 52 + load * 88;
  const harmonicFreq = rpmFreq * 1.98;
  const filterCutoff = 220 + load * 620;
  const engineGain = 0.075 + spd * 0.08 + thr * 0.04;
  const lfoRate = 11 + load * 22;
  const turnSpray = str * spd * 0.065;
  const surfaceNoiseGain = clamp(0.025 + spd * 0.19 + turnSpray, 0, 0.3);
  const surfaceFilterFreq = 580 + spd * 1150;
  return {
    active: true,
    rpmFreq,
    harmonicFreq,
    filterCutoff,
    engineGain,
    lfoRate,
    surfaceNoiseGain,
    surfaceFilterFreq,
  };
}

export interface SpatialAudioMix {
  waterfallGain: number;
  campfireGain: number;
  underwaterCutoff: number;
}

/**
 * Pure spatial attenuation for nearby waterfalls, campfires, and underwater acoustic muffling.
 */
export function computeSpatialAudioMix(
  nearestWaterfallDist: number,
  nearestCampfireDist: number,
  isUnderwater: boolean
): SpatialAudioMix {
  const wfNorm = clamp(1 - nearestWaterfallDist / 58, 0, 1);
  const waterfallGain = wfNorm * wfNorm * (isUnderwater ? 0.06 : 0.24);

  const cfNorm = clamp(1 - nearestCampfireDist / 26, 0, 1);
  const campfireGain = isUnderwater ? 0 : cfNorm * cfNorm * 0.13;

  const underwaterCutoff = isUnderwater ? 260 : 18000;
  return {
    waterfallGain,
    campfireGain,
    underwaterCutoff,
  };
}

/**
 * Pure anti-stutter frame-delta smoother.
 * Rejects tab-switch / GC spikes (>120ms), clamps to a safe simulation step,
 * and gently low-pass filters jitter so motion, driving, and camera glide smoothly.
 */
export function stepSmoothedFrameDelta(prevSmoothedDt: number, rawElapsedMs: number): number {
  if (!Number.isFinite(rawElapsedMs) || rawElapsedMs <= 0) {
    return clamp(prevSmoothedDt || 1 / 60, 0.008, 0.042);
  }
  // If browser tab slept or hit a >120ms GC pause, hold a calm 1/60s step instead of teleporting!
  if (rawElapsedMs > 120) {
    return clamp(prevSmoothedDt || 1 / 60, 0.012, 0.033);
  }
  const clampedSec = clamp(rawElapsedMs / 1000, 0.006, 0.042);
  const prev = clamp(prevSmoothedDt || clampedSec, 0.006, 0.042);
  return prev * 0.72 + clampedSec * 0.28;
}


