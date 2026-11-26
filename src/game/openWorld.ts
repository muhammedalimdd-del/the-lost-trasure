import { DiscoverableLocation, GpsWaypoint, WorldId } from './types';

/**
 * Pure, deterministic spatial kernel for THE LOST TREASURE — True Seamless Open World.
 *
 * One continuous 960m x 960m map connecting all 6 major distant regions:
 *  1. DARK JUNGLE      (South-Central, Start Camp at (0, 210), Temple at (0, 42))
 *  2. LOST DESERT      (East Dunes & Oasis, Center (255, 85), Temple at (295, 42))
 *  3. MYSTERY ISLAND   (Southwest Turquoise Ocean & Shipwreck, Center (-245, 165), Temple at (-278, 198))
 *  4. FORGOTTEN CITY   (Northwest Colossal Ruins, Center (-235, -140), Temple at (-265, -182))
 *  5. FROZEN MOUNTAIN  (Northeast Alpine Peaks & Glacier, Center (240, -175), Temple at (272, -218))
 *  6. TREASURE KINGDOM (Far North Golden Citadel, Center (0, -295), Temple at (0, -342))
 */

export const WORLD_HALF_SIZE = 480;
export const WORLD_PLAYABLE_RADIUS = 445;
export const WATER_LEVEL = -0.35;
export const REGION_STREAM_RADIUS = 255;

export const OPEN_WORLD_SPAWN = { x: 0, z: 212, yaw: Math.PI };
export const JEEP_INITIAL_POS = { x: 6.8, z: 204.5, yaw: Math.PI * 0.96 };
export const BOAT_INITIAL_POS = { x: -79.5, z: 168.5, yaw: -Math.PI * 0.54 };
export const ISLAND_BOAT_POS = { x: -176, z: 162, yaw: Math.PI * 0.48 };
export const ELENA_CAMP_POS = { x: 11.5, z: 215 };

export interface RegionAnchor {
  id: WorldId;
  x: number;
  z: number;
  radius: number;
  templeX: number;
  templeZ: number;
  campX: number;
  campZ: number;
}

export const REGION_ANCHORS: RegionAnchor[] = [
  {
    id: 'dark_jungle',
    x: 0,
    z: 120,
    radius: 175,
    templeX: 0,
    templeZ: 42,
    campX: 11.5,
    campZ: 215,
  },
  {
    id: 'lost_desert',
    x: 255,
    z: 85,
    radius: 180,
    templeX: 295,
    templeZ: 42,
    campX: 185,
    campZ: 128,
  },
  {
    id: 'mystery_island',
    x: -245,
    z: 165,
    radius: 165,
    templeX: -278,
    templeZ: 198,
    campX: -195,
    campZ: 158,
  },
  {
    id: 'forgotten_city',
    x: -235,
    z: -140,
    radius: 175,
    templeX: -265,
    templeZ: -182,
    campX: -158,
    campZ: -86,
  },
  {
    id: 'frozen_mountain',
    x: 240,
    z: -175,
    radius: 175,
    templeX: 272,
    templeZ: -218,
    campX: 162,
    campZ: -102,
  },
  {
    id: 'treasure_kingdom',
    x: 0,
    z: -295,
    radius: 175,
    templeX: 0,
    templeZ: -342,
    campX: 16,
    campZ: -222,
  },
];

export interface RoadPolyline {
  id: string;
  name: string;
  width: number;
  points: Array<[number, number]>;
}

/**
 * Connected road, pass, and coastal trail network spanning the entire open world.
 * Players can walk or drive the Jeep seamlessly between distant regions along these routes.
 */
export const OPEN_WORLD_ROADS: RoadPolyline[] = [
  {
    id: 'jungle_main_road',
    name: 'Ancient Jungle Road',
    width: 7.5,
    points: [
      [0, 222],
      [2, 182],
      [-5, 140],
      [4, 96],
      [0, 56],
    ],
  },
  {
    id: 'coastal_dock_road',
    name: 'Emerald Coastal Trail',
    width: 6.5,
    points: [
      [0, 206],
      [-24, 198],
      [-48, 184],
      [-70, 172],
    ],
  },
  {
    id: 'desert_caravan_route',
    name: 'Sunstone Desert Route',
    width: 7.8,
    points: [
      [2, 172],
      [58, 162],
      [118, 146],
      [182, 126],
      [242, 92],
      [290, 54],
    ],
  },
  {
    id: 'mountain_pass_road',
    name: 'High Glacier Pass',
    width: 7.2,
    points: [
      [182, 126],
      [176, 48],
      [164, -26],
      [166, -104],
      [212, -158],
      [268, -206],
    ],
  },
  {
    id: 'forgotten_avenue',
    name: 'Solari Western Causeway',
    width: 7.5,
    points: [
      [0, 96],
      [-58, 62],
      [-104, 10],
      [-146, -42],
      [-182, -96],
      [-232, -144],
      [-262, -172],
    ],
  },
  {
    id: 'royal_kingdom_highway',
    name: 'Royal Northern Causeway',
    width: 8.0,
    points: [
      [0, 32],
      [10, -35],
      [-8, -110],
      [6, -185],
      [0, -255],
      [0, -328],
    ],
  },
  {
    id: 'northern_ridge_link',
    name: 'Ancient Mountain Shortcut',
    width: 6.5,
    points: [
      [-158, -86],
      [-92, -142],
      [6, -185],
      [96, -145],
      [166, -104],
    ],
  },
];

/**
 * 17 Organic Discoverable Locations across the 6 regions (discoverable before any mission!).
 */
export const OPEN_WORLD_LOCATIONS: DiscoverableLocation[] = [
  {
    id: 'loc_jungle_camp',
    name: 'Jungle Base Camp',
    regionId: 'dark_jungle',
    kind: 'camp',
    x: 11.5,
    z: 215,
    discoverRadius: 24,
    description: 'Starting expedition camp with Dr. Elena Vance, campfire hearth, and Overland Jeep.',
  },
  {
    id: 'loc_emerald_village',
    name: 'Emerald Cove Village',
    regionId: 'dark_jungle',
    kind: 'village',
    x: -55,
    z: 178,
    discoverRadius: 24,
    description: 'Coastal fishing & boatwright village along Emerald Trail. Home to Kaelen the Boatwright.',
  },
  {
    id: 'loc_emerald_dock',
    name: 'Emerald Cove Boat Dock',
    regionId: 'dark_jungle',
    kind: 'dock',
    x: -74,
    z: 170,
    discoverRadius: 22,
    description: 'Turquoise coastal pier where the Expedition Motor Boat is moored for ocean voyages.',
  },
  {
    id: 'loc_submerged_ruins',
    name: 'Submerged Colonnade Ruins',
    regionId: 'dark_jungle',
    kind: 'underwater',
    x: -132,
    z: 168,
    discoverRadius: 26,
    description: 'Sunken Solari columns resting beneath Emerald Bay. Dive with F to explore the seabed.',
  },
  {
    id: 'loc_jungle_waterfall',
    name: 'Emerald Cascade Falls',
    regionId: 'dark_jungle',
    kind: 'waterfall',
    x: -29,
    z: 98,
    discoverRadius: 24,
    description: 'Thundering twin-tier jungle waterfall feeding the Emerald River valley.',
  },
  {
    id: 'loc_jungle_cave',
    name: 'Whispering Canopy Cave',
    regionId: 'dark_jungle',
    kind: 'cave',
    x: 56,
    z: 118,
    discoverRadius: 20,
    description: 'Moss-draped subterranean cavern hiding ancient Solari wall carvings.',
  },
  {
    id: 'loc_jungle_temple',
    name: 'Sunken Jungle Temple',
    regionId: 'dark_jungle',
    kind: 'temple',
    x: 0,
    z: 42,
    discoverRadius: 26,
    description: 'Distant overgrown temple pyramid sealing the First Solari Anchor.',
  },
  {
    id: 'loc_desert_oasis',
    name: 'Sunstone Oasis Village',
    regionId: 'lost_desert',
    kind: 'village',
    x: 182,
    z: 132,
    discoverRadius: 25,
    description: 'Palm-shaded caravan village along the desert route. Home to Sura the Dune Merchant.',
  },
  {
    id: 'loc_desert_ruins',
    name: 'Buried Dune Cistern',
    regionId: 'lost_desert',
    kind: 'ruin',
    x: 245,
    z: 152,
    discoverRadius: 22,
    description: 'Half-buried sandstone colonnade protruding from golden dunes.',
  },
  {
    id: 'loc_desert_temple',
    name: 'Vault of the Golden Sands',
    regionId: 'lost_desert',
    kind: 'temple',
    x: 295,
    z: 42,
    discoverRadius: 26,
    description: 'Monumental sandstone pyramid guarding the Second Solari Anchor.',
  },
  {
    id: 'loc_island_shipwreck',
    name: 'Shattered Galleon Underwater Vault',
    regionId: 'mystery_island',
    kind: 'underwater',
    x: -201,
    z: 118,
    discoverRadius: 26,
    description: 'Weathered explorer shipwreck stranded on turquoise coral shoals with a flooded captain vault.',
  },
  {
    id: 'loc_coral_cavern',
    name: 'Bioluminescent Coral Cavern',
    regionId: 'mystery_island',
    kind: 'underwater',
    x: -178,
    z: 196,
    discoverRadius: 25,
    description: 'Submerged limestone reef arch glowing with turquoise coral off Mystery Island.',
  },
  {
    id: 'loc_island_camp',
    name: 'Coral Beach Landing',
    regionId: 'mystery_island',
    kind: 'camp',
    x: -195,
    z: 158,
    discoverRadius: 22,
    description: 'Sheltered white-sand cove with a spare expedition boat.',
  },
  {
    id: 'loc_island_cave',
    name: 'Tidal Sea-Arch Grotto',
    regionId: 'mystery_island',
    kind: 'cave',
    x: -288,
    z: 136,
    discoverRadius: 22,
    description: 'Secret coastal cave flooded with bioluminescent tidepools.',
  },
  {
    id: 'loc_island_temple',
    name: 'Tidecaller Island Shrine',
    regionId: 'mystery_island',
    kind: 'temple',
    x: -278,
    z: 198,
    discoverRadius: 26,
    description: 'Volcanic coastal sanctuary overlooking the endless ocean.',
  },
  {
    id: 'loc_highland_village',
    name: 'Highland Sanctuary Village',
    regionId: 'forgotten_city',
    kind: 'village',
    x: -188,
    z: -112,
    discoverRadius: 26,
    description: 'Lantern-lit cliffside village of Solari chroniclers. Home to Elder Taro.',
  },
  {
    id: 'loc_city_camp',
    name: 'Avenue Watch Camp',
    regionId: 'forgotten_city',
    kind: 'camp',
    x: -158,
    z: -86,
    discoverRadius: 22,
    description: 'Forward archaeological camp at the gates of the vanished metropolis.',
  },
  {
    id: 'loc_city_temple',
    name: 'Citadel of the Star-Kings',
    regionId: 'forgotten_city',
    kind: 'temple',
    x: -265,
    z: -182,
    discoverRadius: 28,
    description: 'Colossal plaza flanked by hovering cyan holographic star-matrices.',
  },
  {
    id: 'loc_mountain_camp',
    name: 'Frostwind Pass Shelter',
    regionId: 'frozen_mountain',
    kind: 'camp',
    x: 162,
    z: -102,
    discoverRadius: 22,
    description: 'Timber alpine refuge warming travelers climbing toward the snowline.',
  },
  {
    id: 'loc_mountain_temple',
    name: 'Glacier Spire Sanctuary',
    regionId: 'frozen_mountain',
    kind: 'temple',
    x: 272,
    z: -218,
    discoverRadius: 26,
    description: 'High-altitude frost sanctuary housing the Solari chronometer.',
  },
  {
    id: 'loc_kingdom_camp',
    name: 'Causeway Vanguard Camp',
    regionId: 'treasure_kingdom',
    kind: 'camp',
    x: 16,
    z: -222,
    discoverRadius: 22,
    description: 'Final staging camp beneath the golden spires of the Last King.',
  },
  {
    id: 'loc_kingdom_temple',
    name: 'Palace of the Golden Portal',
    regionId: 'treasure_kingdom',
    kind: 'temple',
    x: 0,
    z: -342,
    discoverRadius: 30,
    description: 'The legendary final citadel hiding the 1,000-year secret of the Solari.',
  },
];

export const DEFAULT_INITIAL_WAYPOINT: GpsWaypoint = {
  id: 'wp_dark_jungle_temple',
  label: 'Sunken Jungle Temple',
  regionId: 'dark_jungle',
  x: 0,
  z: 42,
  kind: 'temple',
};

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clampVal((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function distToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return wx * wx + wz * wz;
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) {
    const dx = px - bx;
    const dz = pz - bz;
    return dx * dx + dz * dz;
  }
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  const dx = px - projX;
  const dz = pz - projZ;
  return dx * dx + dz * dz;
}

/**
 * Returns shortest horizontal distance from (x, z) to any connected open-world road,
 * plus a smooth [0..1] roadMask where 1 = center of road.
 */
export function getRoadInfluence(x: number, z: number): { distance: number; mask: number } {
  let minSq = Infinity;
  let matchedHalfWidth = 3.8;
  for (let r = 0; r < OPEN_WORLD_ROADS.length; r++) {
    const road = OPEN_WORLD_ROADS[r];
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const dSq = distToSegmentSq(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (dSq < minSq) {
        minSq = dSq;
        matchedHalfWidth = road.width * 0.5;
      }
    }
  }
  const dist = Math.sqrt(minSq);
  const mask = 1 - smoothstep(matchedHalfWidth * 0.55, matchedHalfWidth + 4.5, dist);
  return { distance: dist, mask };
}

/**
 * Smooth normalized biome influence weights across all 6 regions for seamless terrain & atmosphere blending.
 */
export function getOpenWorldBiomeWeights(x: number, z: number): Record<WorldId, number> {
  const raw: Record<WorldId, number> = {
    dark_jungle: 0,
    lost_desert: 0,
    frozen_mountain: 0,
    mystery_island: 0,
    forgotten_city: 0,
    treasure_kingdom: 0,
  };
  let sum = 0;
  for (const anchor of REGION_ANCHORS) {
    const d = Math.hypot(x - anchor.x, z - anchor.z);
    // Inverse power falloff gives clear biome identity with smooth 40-60m border transitions
    const w = 1 / Math.pow(Math.max(18, d) / 65, 3.2);
    raw[anchor.id] = w;
    sum += w;
  }
  if (sum <= 0) {
    raw.dark_jungle = 1;
    return raw;
  }
  for (const anchor of REGION_ANCHORS) {
    raw[anchor.id] /= sum;
  }
  return raw;
}

/**
 * Determines the primary open-world region containing world coordinates (x, z).
 */
export function getOpenWorldRegionAt(x: number, z: number): WorldId {
  let bestId: WorldId = 'dark_jungle';
  let bestDist = Infinity;
  for (const anchor of REGION_ANCHORS) {
    const d = Math.hypot(x - anchor.x, z - anchor.z) / anchor.radius;
    if (d < bestDist) {
      bestDist = d;
      bestId = anchor.id;
    }
  }
  return bestId;
}

/**
 * Emerald River winding through the Dark Jungle & draining into the Turquoise Southwest Ocean Bay.
 */
export function getRiverCenterX(z: number): number {
  return -32 + Math.sin(z * 0.025) * 14 - smoothstep(140, 220, z) * 44;
}

/**
 * True if (x, z) lies inside the Southwest Turquoise Ocean Bay (surrounding Mystery Island)
 * or the Jungle Emerald River channel.
 */
export function isOpenWorldOceanChannel(x: number, z: number): boolean {
  // Southwest ocean basin: x < -70, z > 55
  if (x < -68 && z > 48) {
    const distIsland = Math.hypot((x + 245) * 0.92, (z - 168) * 1.05);
    // Mystery Island itself rises out of the turquoise ocean
    if (distIsland > 82) {
      return true;
    }
  }
  return false;
}

export function isOpenWorldWater(x: number, z: number): boolean {
  // 1. Southwest Turquoise Ocean surrounding Mystery Island
  if (isOpenWorldOceanChannel(x, z)) return true;

  // 2. Emerald River running from Northern Jungle Falls (-30, 30) down to Emerald Cove Dock (-76, 175)
  if (z >= 15 && z <= 230) {
    const rx = getRiverCenterX(z);
    const halfWidth = z > 155 ? 16 : 9.5;
    if (Math.abs(x - rx) < halfWidth) return true;
  }

  // 3. Frozen Mountain Glacial Lake (solid ice in terrain height, not swim water)
  return false;
}

export function isOpenWorldBoatWater(x: number, z: number): boolean {
  // Deep navigable ocean channel + Emerald Cove + lower wide river
  if (isOpenWorldOceanChannel(x, z)) return true;
  if (z >= 105 && z <= 235) {
    const rx = getRiverCenterX(z);
    if (Math.abs(x - rx) < 15) return true;
  }
  return false;
}

/**
 * Continuous 960m x 960m seamless open-world heightfield!
 * Guarantees flat drivable roads, elevated temple plazas, coastal turquoise cove,
 * Mystery Island volcanic ridge, rolling desert dunes, and alpine peaks.
 */
export function getOpenWorldTerrainHeight(x: number, z: number): number {
  const weights = getOpenWorldBiomeWeights(x, z);

  // Biome-specific base relief
  const jungleRelief =
    1.1 +
    Math.sin(x * 0.028) * Math.cos(z * 0.024) * 3.1 +
    Math.sin(x * 0.06 + z * 0.05) * 0.95;

  const desertRelief =
    1.8 +
    Math.sin(x * 0.032 + z * 0.014) * 4.2 +
    Math.cos(x * 0.018 - z * 0.035) * 2.4;

  const mountainRelief =
    6.8 +
    Math.abs(Math.sin(x * 0.022 + z * 0.02)) * 9.5 +
    Math.cos(x * 0.045 - z * 0.038) * 3.2;

  const cityRelief =
    2.6 +
    Math.sin(x * 0.02) * Math.cos(z * 0.02) * 1.4;

  const kingdomRelief =
    4.2 +
    Math.sin(x * 0.025) * Math.cos(z * 0.025) * 2.2;

  const islandDist = Math.hypot((x + 245) * 0.92, (z - 168) * 1.05);
  let islandRelief = -3.4;
  if (islandDist < 96) {
    const rise = 1 - smoothstep(56, 94, islandDist);
    const peak = (1 - smoothstep(0, 48, islandDist)) * 6.5;
    islandRelief = -3.2 + rise * 5.2 + peak + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 0.9;
  }

  let h =
    jungleRelief * weights.dark_jungle +
    desertRelief * weights.lost_desert +
    mountainRelief * weights.frozen_mountain +
    islandRelief * weights.mystery_island +
    cityRelief * weights.forgotten_city +
    kingdomRelief * weights.treasure_kingdom;

  // Carve Southwest Turquoise Ocean basin cleanly around Mystery Island
  if (x < -56 && z > 42) {
    const coastFadeX = smoothstep(-58, -92, x);
    const coastFadeZ = smoothstep(42, 84, z);
    const oceanMask = coastFadeX * coastFadeZ;
    if (oceanMask > 0.001) {
      const islandLandMask = 1 - smoothstep(64, 92, islandDist);
      const targetSeaFloor = islandLandMask > 0.01
        ? islandRelief * islandLandMask + -3.8 * (1 - islandLandMask)
        : -3.8;
      h = h * (1 - oceanMask) + targetSeaFloor * oceanMask;
    }
  }

  // Deepen the 3 Underwater Exploration Dive Basins so diving beneath the waves feels spacious
  const diveBasins: Array<[number, number, number]> = [
    [-132, 168, -4.65],
    [-201, 118, -4.75],
    [-178, 196, -4.65],
  ];
  for (let i = 0; i < diveBasins.length; i++) {
    const [bx, bz, bDepth] = diveBasins[i];
    const bd = Math.hypot(x - bx, z - bz);
    if (bd < 24) {
      const basinMask = 1 - smoothstep(10, 24, bd);
      h = h * (1 - basinMask) + bDepth * basinMask;
    }
  }

  // Carve Jungle Emerald River channel from z = 15 to z = 230
  if (z >= 10 && z <= 235) {
    const rx = getRiverCenterX(z);
    const distRiver = Math.abs(x - rx);
    const riverW = z > 155 ? 16 : 9.5;
    const riverCarve = 1 - smoothstep(riverW * 0.45, riverW + 7, distRiver);
    if (riverCarve > 0.001) {
      h = h * (1 - riverCarve) + -1.85 * riverCarve;
    }
  }

  // Smooth drivable road grading (keeps Jeep & walking roads gently contoured and navigable!)
  const road = getRoadInfluence(x, z);
  if (road.mask > 0.001) {
    const roadTarget =
      weights.frozen_mountain > 0.4
        ? 4.6
        : weights.treasure_kingdom > 0.4
        ? 4.0
        : weights.forgotten_city > 0.4
        ? 2.6
        : 1.5;
    // Bridges span cleanly across the river along the coastal & western roads
    const roadH = Math.max(1.1, roadTarget);
    h = h * (1 - road.mask * 0.78) + roadH * (road.mask * 0.78);
  }

  // Flatten temple courtyards & treasure chambers across all 6 regions
  for (const anchor of REGION_ANCHORS) {
    const dTemple = Math.hypot(x - anchor.templeX, z - (anchor.templeZ - 8));
    if (dTemple < 28) {
      const flatT = 1 - smoothstep(14, 28, dTemple);
      const templePadY =
        anchor.id === 'frozen_mountain'
          ? 6.2
          : anchor.id === 'treasure_kingdom'
          ? 5.0
          : anchor.id === 'mystery_island'
          ? 3.2
          : 2.6;
      h = h * (1 - flatT) + templePadY * flatT;
    }

    const dCamp = Math.hypot(x - anchor.campX, z - anchor.campZ);
    if (dCamp < 20) {
      const flatC = 1 - smoothstep(9, 20, dCamp);
      const campPadY =
        anchor.id === 'frozen_mountain'
          ? 4.4
          : anchor.id === 'treasure_kingdom'
          ? 3.8
          : anchor.id === 'mystery_island'
          ? 1.8
          : 1.6;
      h = h * (1 - flatC) + campPadY * flatC;
    }
  }

  // Flatten clearings for the 3 Living Villages so huts & NPCs rest naturally on level earth
  const villagePads: Array<[number, number, number]> = [
    [-55, 178, 1.55],
    [182, 132, 1.75],
    [-188, -112, 2.7],
  ];
  for (let i = 0; i < villagePads.length; i++) {
    const [vx, vz, vy] = villagePads[i];
    const vd = Math.hypot(x - vx, z - vz);
    if (vd < 22) {
      const flatV = 1 - smoothstep(11, 22, vd);
      h = h * (1 - flatV) + vy * flatV;
    }
  }

  // Starting Base Camp & Jeep Courtyard flat pad (0, 212)
  const dSpawn = Math.hypot(x - OPEN_WORLD_SPAWN.x, z - OPEN_WORLD_SPAWN.z);
  if (dSpawn < 24) {
    const flatS = 1 - smoothstep(12, 24, dSpawn);
    h = h * (1 - flatS) + 1.8 * flatS;
  }

  // Outer world dramatic coastal/mountain perimeter beyond radius 425m
  const distOrigin = Math.hypot(x, z);
  if (distOrigin > 425 && !(x < -68 && z > 48)) {
    const rim = Math.min(34, Math.pow((distOrigin - 425) / 28, 1.45) * 14);
    const organic = 0.75 + 0.25 * Math.sin(x * 0.03 + z * 0.022);
    h += rim * organic;
  }

  return h;
}

export interface GpsNavOutput {
  distance: number;
  bearingRad: number;
  relativeAngleRad: number;
  cardinal: string;
}

/**
 * Computes live GPS bearing, distance, and relative compass angle toward a target waypoint.
 */
export function computeGpsNavigation(
  playerX: number,
  playerZ: number,
  cameraYaw: number,
  targetX: number,
  targetZ: number
): GpsNavOutput {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const distance = Math.hypot(dx, dz);
  // World yaw convention: yaw = Math.PI faces North (-Z), yaw = 0 faces South (+Z),
  // yaw = +PI/2 faces East (+X), yaw = -PI/2 faces West (-X).
  const bearingRad = Math.atan2(dx, dz);
  let relativeAngleRad = bearingRad - cameraYaw;
  while (relativeAngleRad > Math.PI) relativeAngleRad -= Math.PI * 2;
  while (relativeAngleRad < -Math.PI) relativeAngleRad += Math.PI * 2;

  // Convert compass heading (0 = North/-Z, 90 = East/+X, 180 = South/+Z, 270 = West/-X)
  const northHeading = Math.atan2(dx, -dz);
  const deg = ((northHeading * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(deg / 45) % 8];

  return { distance, bearingRad, relativeAngleRad, cardinal };
}

export interface VehiclePhysicsInput {
  kind: 'jeep' | 'boat';
  x: number;
  z: number;
  yaw: number;
  speed: number;
  throttle: number; // -1..1
  steer: number; // -1..1 (positive = right)
  handbrake: boolean;
  dt: number;
  speedMultiplier?: number;
}

export interface VehiclePhysicsOutput {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  blocked: boolean;
}

/**
 * Pure deterministic vehicle kinematics for the Overland Jeep and Expedition Boat.
 */
export function stepVehicleKinematics(input: VehiclePhysicsInput): VehiclePhysicsOutput {
  const isJeep = input.kind === 'jeep';
  const mult = input.speedMultiplier ?? 1.0;
  const maxFwd = (isJeep ? 24.5 : 19.5) * mult;
  const maxRev = (isJeep ? -9.5 : -7.0) * mult;
  const accel = (isJeep ? 16.0 : 10.5) * mult;
  const drag = input.handbrake ? 14.0 : isJeep ? 4.2 : 2.8;

  let speed = input.speed;
  if (Math.abs(input.throttle) > 0.05 && !input.handbrake) {
    speed += input.throttle * accel * input.dt;
  } else {
    const sign = Math.sign(speed);
    const mag = Math.max(0, Math.abs(speed) - drag * input.dt);
    speed = sign * mag;
  }
  speed = clampVal(speed, maxRev, maxFwd);

  // Speed-sensitive steering (boat can also pivot slowly at low speed with outboard rudder)
  const steerFactor = isJeep
    ? clampVal(Math.abs(speed) / 3.5, 0, 1) * (speed >= -0.1 ? 1 : -1)
    : Math.max(0.35, clampVal(Math.abs(speed) / 4.0, 0, 1)) * (speed >= -0.1 ? 1 : -1);
  const turnRate = isJeep ? 1.85 : 1.55;
  const yaw = input.yaw - input.steer * turnRate * steerFactor * input.dt;

  const nextX = input.x + Math.sin(yaw) * speed * input.dt;
  const nextZ = input.z + Math.cos(yaw) * speed * input.dt;

  let blocked = false;
  let finalX = nextX;
  let finalZ = nextZ;

  // Enforce world boundary
  const distFromCenter = Math.hypot(nextX, nextZ);
  if (distFromCenter > WORLD_PLAYABLE_RADIUS - 8) {
    blocked = true;
    const scale = (WORLD_PLAYABLE_RADIUS - 8) / distFromCenter;
    finalX = nextX * scale;
    finalZ = nextZ * scale;
    speed *= 0.3;
  }

  // Terrain / water domain rules with smooth axis-separated sliding so vehicles never get stuck on shores!
  if (isJeep) {
    const isJeepValid = (qx: number, qz: number) =>
      !isOpenWorldOceanChannel(qx, qz) && getOpenWorldTerrainHeight(qx, qz) >= WATER_LEVEL - 0.85;

    if (!isJeepValid(finalX, finalZ)) {
      blocked = true;
      if (isJeepValid(finalX, input.z)) {
        finalZ = input.z;
        speed *= 0.82;
      } else if (isJeepValid(input.x, finalZ)) {
        finalX = input.x;
        speed *= 0.82;
      } else if (!isJeepValid(input.x, input.z)) {
        // Emergency escape if Jeep ever landed in shallow surf: allow moving toward higher terrain
        const curH = getOpenWorldTerrainHeight(input.x, input.z);
        const nxtH = getOpenWorldTerrainHeight(finalX, finalZ);
        if (nxtH <= curH) {
          finalX = input.x;
          finalZ = input.z;
          speed = -speed * 0.2;
        }
      } else {
        finalX = input.x;
        finalZ = input.z;
        speed = -speed * 0.22;
      }
    }
  } else {
    if (!isOpenWorldBoatWater(finalX, finalZ)) {
      blocked = true;
      if (isOpenWorldBoatWater(finalX, input.z)) {
        finalZ = input.z;
        speed *= 0.82;
      } else if (isOpenWorldBoatWater(input.x, finalZ)) {
        finalX = input.x;
        speed *= 0.82;
      } else if (!isOpenWorldBoatWater(input.x, input.z)) {
        // Emergency escape if Boat ever nudged onto beach: allow moving toward deeper water
        const curH = getOpenWorldTerrainHeight(input.x, input.z);
        const nxtH = getOpenWorldTerrainHeight(finalX, finalZ);
        if (nxtH >= curH) {
          finalX = input.x;
          finalZ = input.z;
          speed = -speed * 0.2;
        }
      } else {
        finalX = input.x;
        finalZ = input.z;
        speed = -speed * 0.2;
      }
    }
  }

  return { x: finalX, z: finalZ, yaw, speed, blocked };
}

/**
 * Returns which regions should have their high-detail meshes/AI actively streamed near (x, z).
 */
export function getStreamedRegionIds(x: number, z: number, radius = REGION_STREAM_RADIUS): WorldId[] {
  const active: WorldId[] = [];
  for (const anchor of REGION_ANCHORS) {
    const d = Math.hypot(x - anchor.x, z - anchor.z);
    if (d <= radius + anchor.radius * 0.45) {
      active.push(anchor.id);
    }
  }
  if (active.length === 0) {
    active.push(getOpenWorldRegionAt(x, z));
  }
  return active;
}
