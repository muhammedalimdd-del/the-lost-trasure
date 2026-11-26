import {
  GpsWaypoint,
  LocomotionState,
  SquadRoleId,
  TeamMapPing,
  TeamPingKind,
  VehicleType,
  WeatherType,
  WorldId,
} from './types';

/**
 * 6-Player Cooperative Expedition Architecture & Active Squad Role System.
 *
 * Online networking is intentionally NOT faked — it only activates when a real backend
 * transport adapter is connected. Meanwhile, all 6 adventurer roles, passive/active
 * character abilities, team missions, quick-comms map pings, and vehicle crew schemas
 * work live right now in single-player and are ready for synchronized co-op play.
 */

export const MAX_COOP_PLAYERS = 6;
export const JEEP_SEAT_CAPACITY = 4;
export const BOAT_SEAT_CAPACITY = 6;

export type AdventurerRoleId = SquadRoleId;

export interface SquadCharacterSpec {
  id: SquadRoleId;
  name: string;
  roleTitle: string;
  specialty: string;
  abilityName: string;
  abilityDescription: string;
  coopSynergy: string;
  accentHex: string;
  moveSpeedMult: number;
  vehicleSpeedMult: number;
  attackDamageMult: number;
  oxygenDrainMult: number;
  healthRegenPerSec: number;
  clueDetectBonusM: number;
  goldBonusMult: number;
}

export const SQUAD_CHARACTERS: SquadCharacterSpec[] = [
  {
    id: 'scout',
    name: 'Aarav Sen',
    roleTitle: 'Pathfinder Scout',
    specialty: 'Long-Range Recon & Sprinting',
    abilityName: 'Trailblazer Stride',
    abilityDescription: '+16% walking & sprinting speed across jungle, sand, and mountain trails.',
    coopSynergy: 'Marks distant hidden ruins and dynamic events for all 6 squadmates.',
    accentHex: '#67e8a2',
    moveSpeedMult: 1.16,
    vehicleSpeedMult: 1.0,
    attackDamageMult: 1.0,
    oxygenDrainMult: 1.0,
    healthRegenPerSec: 0,
    clueDetectBonusM: 4,
    goldBonusMult: 1.0,
  },
  {
    id: 'archaeologist',
    name: 'Dr. Elena Vance',
    roleTitle: 'Lead Archaeologist',
    specialty: 'Solari Inscriptions & Relic Synthesis',
    abilityName: 'Scholar’s Insight',
    abilityDescription: '+40% Relic Gold from artifacts & urns, plus extended clue shrine sense.',
    coopSynergy: 'Deciphers cooperative 3-ring temple seals and shares mystery deductions.',
    accentHex: '#f6cf74',
    moveSpeedMult: 1.0,
    vehicleSpeedMult: 1.0,
    attackDamageMult: 1.0,
    oxygenDrainMult: 1.0,
    healthRegenPerSec: 0,
    clueDetectBonusM: 8,
    goldBonusMult: 1.4,
  },
  {
    id: 'navigator',
    name: 'Capt. Mateo Cruz',
    roleTitle: 'Deep-Sea & Overland Navigator',
    specialty: '4x4 Jeep, Boat & Underwater Diving',
    abilityName: 'Tide & Torque Mastery',
    abilityDescription: '+20% Jeep & Boat speed and -35% underwater oxygen consumption.',
    coopSynergy: 'Pilots the 4-seat Overland Jeep or 6-seat Expedition Boat across ocean channels.',
    accentHex: '#38bdf8',
    moveSpeedMult: 1.04,
    vehicleSpeedMult: 1.2,
    attackDamageMult: 1.0,
    oxygenDrainMult: 0.65,
    healthRegenPerSec: 0,
    clueDetectBonusM: 2,
    goldBonusMult: 1.1,
  },
  {
    id: 'mountaineer',
    name: 'Nadia Volkov',
    roleTitle: 'Alpine Mountaineer',
    specialty: 'Ruin Climbing & Extreme Biomes',
    abilityName: 'Iron Grip Ascent',
    abilityDescription: '+10% movement speed and boosted stamina recovery while climbing or swimming.',
    coopSynergy: 'Anchors grappling routes up Frozen Mountain passes and cliff shortcuts.',
    accentHex: '#bae6fd',
    moveSpeedMult: 1.1,
    vehicleSpeedMult: 1.05,
    attackDamageMult: 1.1,
    oxygenDrainMult: 0.85,
    healthRegenPerSec: 0.5,
    clueDetectBonusM: 0,
    goldBonusMult: 1.0,
  },
  {
    id: 'tactician',
    name: 'Marcus Thorne',
    roleTitle: 'Guardian Tactician',
    specialty: 'Runic Blade Combat & Boss Encounters',
    abilityName: 'Solari Edge Mastery',
    abilityDescription: '+35% Runic Blade damage against Guardians and ancient sealed urns.',
    coopSynergy: 'Draws Guardian aggro while teammates unseal cooperative puzzle chambers.',
    accentHex: '#f59e0b',
    moveSpeedMult: 1.02,
    vehicleSpeedMult: 1.0,
    attackDamageMult: 1.35,
    oxygenDrainMult: 1.0,
    healthRegenPerSec: 0,
    clueDetectBonusM: 0,
    goldBonusMult: 1.15,
  },
  {
    id: 'medic',
    name: 'Dr. Mei Lin',
    roleTitle: 'Expedition Field Medic',
    specialty: 'Vitality & Team Survival',
    abilityName: 'Botanical Recovery',
    abilityDescription: 'Steady passive health regeneration (+2.4 HP/sec) during exploration.',
    coopSynergy: 'Revives downed teammates and shares restoration auras at remote camps.',
    accentHex: '#2dd4bf',
    moveSpeedMult: 1.02,
    vehicleSpeedMult: 1.0,
    attackDamageMult: 1.0,
    oxygenDrainMult: 0.85,
    healthRegenPerSec: 2.4,
    clueDetectBonusM: 0,
    goldBonusMult: 1.0,
  },
];

export function getSquadCharacter(roleId: SquadRoleId): SquadCharacterSpec {
  return SQUAD_CHARACTERS.find((c) => c.id === roleId) ?? SQUAD_CHARACTERS[0];
}

export interface TeamMissionSpec {
  id: string;
  title: string;
  objective: string;
  coopMechanism: string;
  rewardGold: number;
}

export const TEAM_MISSIONS: TeamMissionSpec[] = [
  {
    id: 'tm_sunken_convoy',
    title: 'Convoy to the Sunstone Oasis',
    objective: 'Load up to 4 explorers in the Overland Jeep and traverse the Jungle-Desert highway.',
    coopMechanism: 'Shared 4-seat vehicle sync + passenger GPS spotting',
    rewardGold: 150,
  },
  {
    id: 'tm_mystery_voyage',
    title: 'Mystery Island Deep-Dive',
    objective: 'Sail the 6-seat Expedition Boat across Emerald Bay and dive for sunken relics.',
    coopMechanism: 'Boat helm + simultaneous underwater ruin exploration',
    rewardGold: 220,
  },
  {
    id: 'tm_triple_seal',
    title: 'Synchronized Temple Resonance',
    objective: 'Coordinate all 3 ancient glyph rings while defending against the Regional Guardian.',
    coopMechanism: 'Tactician aggro hold + Archaeologist glyph alignment',
    rewardGold: 300,
  },
];

export const TEAM_PING_PRESETS: Record<
  TeamPingKind,
  { keyLabel: string; label: string; color: string }
> = {
  regroup: { keyLabel: '1', label: 'Regroup Here', color: '#67e8a2' },
  relic: { keyLabel: '2', label: 'Relic / Clue Spotted', color: '#f6cf74' },
  danger: { keyLabel: '3', label: 'Guardian Ahead', color: '#f87171' },
  vehicle: { keyLabel: '4', label: 'Need Jeep / Boat', color: '#38bdf8' },
};

export function createTeamPing(
  kind: TeamPingKind,
  roleId: SquadRoleId,
  x: number,
  z: number,
  nowMs: number
): TeamMapPing {
  const role = getSquadCharacter(roleId);
  const preset = TEAM_PING_PRESETS[kind];
  return {
    id: `ping_${kind}_${Math.round(nowMs)}`,
    kind,
    label: preset.label,
    senderName: role.name,
    x,
    z,
    expiresAt: nowMs + 18_000,
  };
}

export interface CoopPlayerState {
  playerId: string;
  displayName: string;
  role: AdventurerRoleId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  locomotion: LocomotionState;
  vehicle: VehicleType;
  vehicleId: string | null;
  seatIndex: number;
  health: number;
  maxHealth: number;
  currentRegionId: WorldId;
  pingMs: number;
}

export interface CoopVehicleSyncState {
  vehicleId: string;
  kind: Exclude<VehicleType, 'none'>;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  driverPlayerId: string | null;
  passengerIds: string[];
  capacity: number;
}

export interface CoopSharedWorldState {
  sessionId: string;
  hostPlayerId: string;
  timeOfDay: number;
  weather: WeatherType;
  players: CoopPlayerState[];
  vehicles: CoopVehicleSyncState[];
  discoveredLocationIds: string[];
  discoveredClueIds: string[];
  solvedTempleIds: WorldId[];
  completedRegionIds: WorldId[];
  sharedWaypoint: GpsWaypoint | null;
  activePings: TeamMapPing[];
}

export interface CoopTransportAdapter {
  readonly isConnected: boolean;
  connect(sessionCode: string, localPlayerName: string): Promise<void>;
  disconnect(): void;
  sendPlayerSnapshot(state: CoopPlayerState): void;
  sendVehicleUpdate(vehicle: CoopVehicleSyncState): void;
  sendSharedWaypoint(waypoint: GpsWaypoint | null): void;
  sendTeamPing(ping: TeamMapPing): void;
  onWorldState(handler: (state: CoopSharedWorldState) => void): () => void;
}

export const COOP_ARCHITECTURE_MILESTONES: Array<{ title: string; detail: string }> = [
  {
    title: '6 Playable Adventurer Roles & Active Abilities (Live Now)',
    detail:
      'Switch between Scout, Archaeologist, Navigator, Mountaineer, Tactician, and Medic to gain real gameplay boosts in speed, diving oxygen, combat, and relic gold.',
  },
  {
    title: 'Shared Team Map Pings & Communication Indicators (Live Now)',
    detail:
      'Press 1–4 during exploration to drop timed Regroup, Relic Spotted, Guardian Danger, or Vehicle Pickup markers onto your compass and Open-World Map.',
  },
  {
    title: 'Multi-Seat Vehicles & Cooperative Puzzles (Backend-Ready)',
    detail:
      '4-seat Overland Jeep, 6-seat Expedition Boat, and synchronized 3-ring temple seal contracts await a real-time multiplayer backend server.',
  },
  {
    title: 'Honest Online Sync Policy',
    detail:
      'No fake bots or simulated network latency—live online rooms enable automatically only when a real WebSocket/Firebase co-op backend is connected.',
  },
];
