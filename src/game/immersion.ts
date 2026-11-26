import {
  DynamicWorldEvent,
  EquipmentId,
  NpcId,
  SquadRoleId,
  WorldId,
} from './types';
import { ART_CRYSTAL_RUINS, ART_GOLDEN_PORTAL, ART_OPEN_WORLD_PANORAMA } from './story';

/**
 * Pure, deterministic game systems for the Ultra Realistic Open World Immersion Upgrade:
 * - C. Expedition Base Camp (Equipment, Vehicle Prep, Artifact Vault)
 * - D. Mystery-Driven Clue Deduction & Ancient Diaries (Connect clues to triangulate hidden treasures!)
 * - E. Underwater Ruins, Shipwrecks, Caves & Collectible Submerged Artifacts + Oxygen math
 * - F. Living Villages, 4 Interactive NPCs, Side Missions & Relic Trading
 * - H. Dynamic Open-World Exploration Events
 * - I. Hidden Secret Ending ("The Seventh Seal — Awakening of New Solari")
 */

export const BASE_CAMP_TABLE_POS = { x: 8.5, z: 211.5 };

export interface EquipmentDefinition {
  id: EquipmentId;
  name: string;
  tagline: string;
  costGold: number;
  description: string;
  oxygenMult: number;
  swimSpeedMult: number;
  attackBonus: number;
  sprintCostMult: number;
  nightLightBoost: number;
}

export const EQUIPMENT_CATALOG: EquipmentDefinition[] = [
  {
    id: 'runic_blade',
    name: 'Solari Runic Blade',
    tagline: 'Balanced Explorer Kit',
    costGold: 0,
    description:
      'Forged expedition sword resonant with Solari seals. Reliable in combat and shattering ancient urns.',
    oxygenMult: 1.0,
    swimSpeedMult: 1.0,
    attackBonus: 1.0,
    sprintCostMult: 1.0,
    nightLightBoost: 1.0,
  },
  {
    id: 'deep_rebreather',
    name: 'Deep Diver Rebreather',
    tagline: 'Underwater Exploration Gear',
    costGold: 60,
    description:
      'Brass-and-glass diving rebreather that more than doubles underwater oxygen capacity (+120%) and boosts swim/dive speed (+30%).',
    oxygenMult: 2.2,
    swimSpeedMult: 1.3,
    attackBonus: 1.0,
    sprintCostMult: 1.0,
    nightLightBoost: 1.15,
  },
  {
    id: 'climber_rig',
    name: 'Alpine Grapple Rig',
    tagline: 'Endurance & Mountain Gear',
    costGold: 75,
    description:
      'Lightweight expedition harness that cuts sprint stamina drain by 40% and increases strike impact by 15%.',
    oxygenMult: 1.1,
    swimSpeedMult: 1.05,
    attackBonus: 1.15,
    sprintCostMult: 0.6,
    nightLightBoost: 1.0,
  },
  {
    id: 'relic_lantern',
    name: 'Solari Sun-Lens Lantern',
    tagline: 'Night & Cave Relic Scanner',
    costGold: 90,
    description:
      'Casts warm golden illumination in storms, caves, and night cycles while amplifying blade energy by 25%.',
    oxygenMult: 1.2,
    swimSpeedMult: 1.05,
    attackBonus: 1.25,
    sprintCostMult: 0.85,
    nightLightBoost: 1.85,
  },
];

export function getEquipmentSpec(id: EquipmentId): EquipmentDefinition {
  return EQUIPMENT_CATALOG.find((e) => e.id === id) ?? EQUIPMENT_CATALOG[0];
}

// ============================================================================
// E. UNDERWATER SITES & COLLECTIBLE SUBMERGED ARTIFACTS
// ============================================================================

export interface UnderwaterArtifactSite {
  id: string;
  name: string;
  siteTitle: string;
  siteKind: 'submerged_ruins' | 'shipwreck' | 'underwater_cave';
  regionId: WorldId;
  x: number;
  z: number;
  depthY: number;
  rewardGold: number;
  loreNote: string;
}

export const UNDERWATER_ARTIFACT_SITES: UnderwaterArtifactSite[] = [
  {
    id: 'art_sunken_astrolabe',
    name: 'Sunken Solari Astrolabe',
    siteTitle: 'Submerged Colonnade Ruins',
    siteKind: 'submerged_ruins',
    regionId: 'dark_jungle',
    x: -132,
    z: 168,
    depthY: -3.2,
    rewardGold: 95,
    loreNote:
      'Brass star-wheel recovered beneath Emerald Bay’s sunken temple pillars. Its dial aligns directly with the Treasure Kingdom.',
  },
  {
    id: 'art_galleon_compass',
    name: 'Navigator’s Abyssal Compass',
    siteTitle: 'Shattered Galleon Hull',
    siteKind: 'shipwreck',
    regionId: 'mystery_island',
    x: -201,
    z: 118,
    depthY: -3.4,
    rewardGold: 110,
    loreNote:
      'Found inside the flooded captain’s cabin of the wrecked 16th-century galleon. Its needle ignores magnetic north and points to the Seventh Seal.',
  },
  {
    id: 'art_coral_diadem',
    name: 'Tidal Reef Diadem',
    siteTitle: 'Bioluminescent Coral Cavern',
    siteKind: 'underwater_cave',
    regionId: 'mystery_island',
    x: -178,
    z: 196,
    depthY: -3.3,
    rewardGold: 125,
    loreNote:
      'A crystalline tiara preserved inside an underwater coral arch, pulsing with the same frequency as the Last King’s Crown.',
  },
];

// ============================================================================
// D. MYSTERY-DRIVEN TREASURE DISCOVERY (CLUE TRIANGULATION BOARD)
// ============================================================================

export interface MysteryLead {
  id: string;
  sourceLabel: string;
  excerpt: string;
}

export interface MysteryCase {
  id: string;
  title: string;
  subtitle: string;
  diaryExcerpt: string;
  ancientInscription: string;
  leads: MysteryLead[];
  /** Correct pair of lead IDs that connect to triangulate the hidden site */
  correctLeadPair: [string, string];
  unlockedLocationName: string;
  targetRegionId: WorldId;
  targetX: number;
  targetZ: number;
  targetKind: 'underwater' | 'temple' | 'landmark';
  rewardGold: number;
  revelationText: string;
}

export const MYSTERY_CASES: MysteryCase[] = [
  {
    id: 'mystery_emerald_sunken_city',
    title: 'The Drowned Harbor of Emerald Bay',
    subtitle: 'Connect ancient tide charts with the shipwreck log to locate the Submerged Ruins.',
    diaryExcerpt:
      'Expedition Diary #14: "At low mist, Kaelen swears stone arches glint beneath the turquoise channel halfway between Emerald Cove Pier and Mystery Island."',
    ancientInscription:
      '"Where the western river meets the bay, count fifty paces seaward beneath the jade tide — the Astrolabe sleeps between fallen pillars."',
    leads: [
      {
        id: 'lead_bay_pillars',
        sourceLabel: 'Emerald Pier Inscription',
        excerpt: 'Mentions sunken Solari temple pillars submerged west of Emerald Cove Dock.',
      },
      {
        id: 'lead_desert_glass',
        sourceLabel: 'Caravan Tax Tally',
        excerpt: 'Lists copper and sunstone shipments sent east toward the Lost Desert.',
      },
      {
        id: 'lead_tide_channel',
        sourceLabel: 'Shipwreck Captain’s Log',
        excerpt: 'Charts a 4-meter deep turquoise channel at (-132, 168) hiding a glowing brass wheel.',
      },
    ],
    correctLeadPair: ['lead_bay_pillars', 'lead_tide_channel'],
    unlockedLocationName: 'Submerged Colonnade Ruins (Dive with F)',
    targetRegionId: 'dark_jungle',
    targetX: -132,
    targetZ: 168,
    targetKind: 'underwater',
    rewardGold: 85,
    revelationText:
      'Triangulation complete! Sail or swim into Emerald Bay at (-132, 168) and press F to dive down to the Submerged Colonnade Ruins.',
  },
  {
    id: 'mystery_galleon_vault',
    title: 'The Captain’s Forbidden Bearing',
    subtitle: 'Piece together the wrecked galleon’s secret cargo and the reef cave symbol.',
    diaryExcerpt:
      'Dr. Elena Vance’s Margin Note: "The galleon did not sink by storm — its hull was pulled toward Mystery Island’s northern shoals by a Solari magnetic relic."',
    ancientInscription:
      '"North of the vine-crowned dome, broken timber guards the compass that bends toward the King’s Sleeping Gate."',
    leads: [
      {
        id: 'lead_galleon_shoal',
        sourceLabel: 'Torn Sailcloth Map',
        excerpt: 'Shows the Shattered Galleon resting on Mystery Island’s north coral shoal.',
      },
      {
        id: 'lead_glacier_wind',
        sourceLabel: 'Alpine Weather Almanac',
        excerpt: 'Notes freezing winds descending from the northeastern snow peaks.',
      },
      {
        id: 'lead_magnetic_hull',
        sourceLabel: 'Solari Resonance Rubbing',
        excerpt: 'Links a submerged brass compass inside the flooded wreck to the Seventh Seal.',
      },
    ],
    correctLeadPair: ['lead_galleon_shoal', 'lead_magnetic_hull'],
    unlockedLocationName: 'Shattered Galleon Underwater Vault',
    targetRegionId: 'mystery_island',
    targetX: -201,
    targetZ: 118,
    targetKind: 'underwater',
    rewardGold: 100,
    revelationText:
      'Coordinates decoded! Dive beneath the Shattered Galleon hull at Mystery Island’s northern shoal (-201, 118) to claim the Abyssal Compass.',
  },
  {
    id: 'mystery_seventh_seal',
    title: 'The Seventh Seal of New Solari',
    subtitle: 'Cross-reference the Last King’s decree with the Highland Sanctuary stone.',
    diaryExcerpt:
      'Elder Taro’s Scroll: "Six temples guard the continent, yet King Aurelian forged a Seventh Seal — meant only for those who unite sea, sand, stone, and sky."',
    ancientInscription:
      '"Bring the submerged relics and twelve voices of the chronicle before the Golden Citadel, and the Sleeper’s Sanctuary shall open without war."',
    leads: [
      {
        id: 'lead_six_couriers',
        sourceLabel: 'Royal Departure Ledger',
        excerpt: 'Confirms six chosen couriers carried split keys away from the Treasure Kingdom.',
      },
      {
        id: 'lead_seventh_awakening',
        sourceLabel: 'Elder Taro’s Hidden Tablet',
        excerpt: 'States that recovering the sunken relics + 12 clues unlocks the True Secret Ending.',
      },
      {
        id: 'lead_camp_ration',
        sourceLabel: 'Camp Provision List',
        excerpt: 'Standard expedition inventory of rope, lanterns, and compass oil.',
      },
    ],
    correctLeadPair: ['lead_six_couriers', 'lead_seventh_awakening'],
    unlockedLocationName: 'Golden Citadel — Seventh Seal Sanctuary',
    targetRegionId: 'treasure_kingdom',
    targetX: 0,
    targetZ: -342,
    targetKind: 'temple',
    rewardGold: 140,
    revelationText:
      'The Secret Ending pathway is revealed! Recover all 3 Underwater Artifacts, solve the mysteries, and enter the Secret Ending archive from Base Camp or the Chronicle.',
  },
];

export function verifyMysteryDeduction(
  caseId: string,
  selectedLeadIds: string[]
): { solved: boolean; mystery: MysteryCase | null; feedback: string } {
  const mystery = MYSTERY_CASES.find((c) => c.id === caseId) ?? null;
  if (!mystery) {
    return { solved: false, mystery: null, feedback: 'Unknown mystery dossier.' };
  }
  if (selectedLeadIds.length !== 2) {
    return {
      solved: false,
      mystery,
      feedback: 'Select exactly 2 matching clues/inscriptions to triangulate the coordinates.',
    };
  }
  const [a, b] = mystery.correctLeadPair;
  const matched = selectedLeadIds.includes(a) && selectedLeadIds.includes(b);
  if (matched) {
    return { solved: true, mystery, feedback: mystery.revelationText };
  }
  return {
    solved: false,
    mystery,
    feedback:
      'Those two records do not align geographically. Re-read the diary excerpt and ancient inscription carefully.',
  };
}

// ============================================================================
// F. LIVING VILLAGES, 4 INTERACTIVE NPCS, SIDE MISSIONS & TRADING
// ============================================================================

export interface VillageTradeOffer {
  id: string;
  name: string;
  description: string;
  costGold: number;
  kind: 'equipment' | 'clue_unlock' | 'heal_elixir' | 'vehicle_upgrade';
  equipmentId?: EquipmentId;
  clueId?: string;
  vehicleKind?: 'jeep' | 'boat';
}

export interface VillageNpcDefinition {
  id: NpcId;
  name: string;
  role: string;
  villageName: string;
  regionId: WorldId;
  x: number;
  z: number;
  accentHex: string;
  greeting: string;
  loreDialogue: string;
  sideMissionId: string;
  sideMissionTitle: string;
  sideMissionSummary: string;
  sideMissionRewardGold: number;
  trades: VillageTradeOffer[];
}

export const VILLAGE_NPCS: VillageNpcDefinition[] = [
  {
    id: 'elena_vance',
    name: 'Dr. Elena Vance',
    role: 'Lead Expedition Archaeologist',
    villageName: 'Jungle Base Camp',
    regionId: 'dark_jungle',
    x: 11.5,
    z: 215,
    accentHex: '#f6cf74',
    greeting:
      'Our Base Camp Command Table is set up right beside the campfire. Check the Clue Deduction Board, prepare the 4x4 Jeep, or equip diving gear before heading out.',
    loreDialogue:
      'Every temple across all six regions shares the exact same harmonic architecture—and the submerged colonnade out in Emerald Bay predates even the jungle pyramids.',
    sideMissionId: 'quest_elena_urns',
    sideMissionTitle: 'Lost Relics of the Camp',
    sideMissionSummary: 'Shatter 3 sealed terracotta urns along the Jungle Road to study their Solari cores.',
    sideMissionRewardGold: 90,
    trades: [
      {
        id: 'trade_elena_lantern',
        name: 'Solari Sun-Lens Lantern',
        description: 'Illuminates storms/night and boosts Runic Blade impact by +25%.',
        costGold: 90,
        kind: 'equipment',
        equipmentId: 'relic_lantern',
      },
      {
        id: 'trade_elena_elixir',
        name: 'Camp Restoration Tonic',
        description: 'Instantly restores 100% Health, Energy, and Oxygen.',
        costGold: 25,
        kind: 'heal_elixir',
      },
    ],
  },
  {
    id: 'kaelen_boatwright',
    name: 'Kaelen the Boatwright',
    role: 'Coastal Village Craftsman & Diver',
    villageName: 'Emerald Cove Village',
    regionId: 'dark_jungle',
    x: -55,
    z: 178,
    accentHex: '#38bdf8',
    greeting:
      'Welcome to Emerald Cove Village! My expedition boat is moored right at the pier. If you plan to dive down to the sunken ruins or shipwreck, grab my brass rebreather first.',
    loreDialogue:
      'When the water turns glassy at midday, you can spot ancient Solari arches fifty meters off the dock—and a wrecked galleon resting near Mystery Island’s northern reef.',
    sideMissionId: 'quest_kaelen_astrolabe',
    sideMissionTitle: 'Sunken Heritage of Emerald Bay',
    sideMissionSummary: 'Dive underwater (F) in Emerald Bay and recover the Sunken Solari Astrolabe.',
    sideMissionRewardGold: 130,
    trades: [
      {
        id: 'trade_kaelen_rebreather',
        name: 'Deep Diver Rebreather',
        description: '+120% underwater oxygen capacity and +30% swimming/diving speed.',
        costGold: 60,
        kind: 'equipment',
        equipmentId: 'deep_rebreather',
      },
      {
        id: 'trade_kaelen_boat_tune',
        name: 'Twin-Prop Outboard Upgrade',
        description: 'Permanently increases Expedition Boat top speed by +25%.',
        costGold: 80,
        kind: 'vehicle_upgrade',
        vehicleKind: 'boat',
      },
      {
        id: 'trade_kaelen_clue',
        name: 'Weathered Sea-Chart Fragment',
        description: 'Unlocks a Mystery Island Ancient Chronicle clue directly.',
        costGold: 55,
        kind: 'clue_unlock',
        clueId: 'mi_clue_1',
      },
    ],
  },
  {
    id: 'sura_merchant',
    name: 'Sura the Dune Merchant',
    role: 'Caravan Quartermaster',
    villageName: 'Sunstone Oasis Village',
    regionId: 'lost_desert',
    x: 182,
    z: 132,
    accentHex: '#f59e0b',
    greeting:
      'Few travelers make the long drive across the Sunstone Desert Route anymore. Rest by our oasis palms, tune your 4x4 Jeep, or trade ancient shards for mountain gear.',
    loreDialogue:
      'My ancestors guarded the desert road for generations. They said the Solari did not bury gold in the sands—they buried light-mirrors to guide ships home across the dunes.',
    sideMissionId: 'quest_sura_oasis',
    sideMissionTitle: 'Echoes of the Sunstone Route',
    sideMissionSummary: 'Discover the Lost Desert Oasis & recover at least 1 Lost Desert ancient clue.',
    sideMissionRewardGold: 120,
    trades: [
      {
        id: 'trade_sura_climber',
        name: 'Alpine Grapple Rig',
        description: '-40% sprint stamina cost and +15% Runic Blade damage.',
        costGold: 75,
        kind: 'equipment',
        equipmentId: 'climber_rig',
      },
      {
        id: 'trade_sura_jeep_tune',
        name: 'Overland 4x4 Turbo Tune',
        description: 'Permanently boosts Overland 4x4 Jeep top speed & hill torque by +25%.',
        costGold: 85,
        kind: 'vehicle_upgrade',
        vehicleKind: 'jeep',
      },
      {
        id: 'trade_sura_clue',
        name: 'Caravan Cipher Parchment',
        description: 'Unlocks a Lost Desert Ancient Chronicle clue directly.',
        costGold: 55,
        kind: 'clue_unlock',
        clueId: 'ld_clue_2',
      },
    ],
  },
  {
    id: 'elder_taro',
    name: 'Elder Taro',
    role: 'Keeper of the Highland Sanctuary',
    villageName: 'Highland Sanctuary Village',
    regionId: 'forgotten_city',
    x: -188,
    z: -112,
    accentHex: '#a78bfa',
    greeting:
      'So the descendants of the six watchers have finally crossed the old roads. Our highland village has kept the Solari lanterns lit for a thousand winters.',
    loreDialogue:
      'Gold rusts and empires fall, yet memory endures. Gather the three sunken relics from the bay and solve the mystery board—then you will behold the Seventh Seal.',
    sideMissionId: 'quest_taro_mysteries',
    sideMissionTitle: 'The Seventh Seal Awakening',
    sideMissionSummary: 'Solve at least 2 cases on the Clue Deduction Board to awaken Elder Taro’s archive.',
    sideMissionRewardGold: 160,
    trades: [
      {
        id: 'trade_taro_clue',
        name: 'Forbidden Chronicle Rubbing',
        description: 'Unlocks a Forgotten City Ancient Chronicle clue directly.',
        costGold: 60,
        kind: 'clue_unlock',
        clueId: 'fc_clue_1',
      },
      {
        id: 'trade_taro_elixir',
        name: 'Highland Spring Draught',
        description: 'Instantly restores 100% Health, Energy, and Oxygen.',
        costGold: 25,
        kind: 'heal_elixir',
      },
    ],
  },
];

export function getVillageNpc(id: NpcId): VillageNpcDefinition {
  return VILLAGE_NPCS.find((n) => n.id === id) ?? VILLAGE_NPCS[0];
}

// ============================================================================
// H. DYNAMIC OPEN-WORLD EXPLORATION EVENTS
// ============================================================================

interface EventTemplate {
  id: string;
  title: string;
  description: string;
  kind: DynamicWorldEvent['kind'];
  regionId: WorldId;
  x: number;
  z: number;
  rewardGold: number;
}

export const DYNAMIC_EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: 'evt_jungle_sunbeam',
    title: 'Golden Sunbeam Relic Surge',
    description: 'A shaft of golden sunlight broke through the canopy, revealing a shimmering Solari cache along the river road.',
    kind: 'relic_surge',
    regionId: 'dark_jungle',
    x: -14,
    z: 158,
    rewardGold: 70,
  },
  {
    id: 'evt_coastal_wreckage',
    title: 'Drifting Coastal Relic Chest',
    description: 'Tidal currents washed an ancient sealed reliquary onto the Emerald Cove shoreline.',
    kind: 'coastal_cache',
    regionId: 'dark_jungle',
    x: -64,
    z: 186,
    rewardGold: 65,
  },
  {
    id: 'evt_desert_mirage',
    title: 'Solari Mirror Signal',
    description: 'Buried desert sun-mirrors just ignited a golden beam over the Sunstone Caravan Route!',
    kind: 'solari_beacon',
    regionId: 'lost_desert',
    x: 205,
    z: 112,
    rewardGold: 85,
  },
  {
    id: 'evt_island_tides',
    title: 'Mystery Island Starlight Cache',
    description: 'Bioluminescent mist unveiled a hidden sailor’s chest near the vine-draped dome.',
    kind: 'relic_surge',
    regionId: 'mystery_island',
    x: -232,
    z: 154,
    rewardGold: 95,
  },
];

export function spawnDynamicWorldEvent(
  nearRegionId: WorldId,
  seedIndex: number
): DynamicWorldEvent {
  const regional = DYNAMIC_EVENT_TEMPLATES.filter((e) => e.regionId === nearRegionId);
  const pool = regional.length > 0 ? regional : DYNAMIC_EVENT_TEMPLATES;
  const tpl = pool[Math.abs(seedIndex) % pool.length];
  return {
    ...tpl,
    remainingSec: 120,
    completed: false,
  };
}

// ============================================================================
// E. UNDERWATER OXYGEN MATH & I. SECRET ENDING EVALUATION
// ============================================================================

export function stepUnderwaterOxygen(
  currentOxygen: number,
  isUnderwater: boolean,
  dt: number,
  equipmentId: EquipmentId,
  roleId: SquadRoleId
): { oxygen: number; drowningDamage: number } {
  if (!isUnderwater) {
    return {
      oxygen: Math.min(100, currentOxygen + dt * 26),
      drowningDamage: 0,
    };
  }
  const gear = getEquipmentSpec(equipmentId);
  const roleDrain = roleId === 'navigator' ? 0.65 : roleId === 'mountaineer' || roleId === 'medic' ? 0.85 : 1.0;
  const drainRate = (7.2 / gear.oxygenMult) * roleDrain;
  const nextOxygen = Math.max(0, currentOxygen - dt * drainRate);
  const drowningDamage = nextOxygen <= 0 ? dt * 11 : 0;
  return { oxygen: nextOxygen, drowningDamage };
}

export interface SecretEndingProgress {
  artifactsCollected: number;
  artifactsRequired: number;
  mysteriesSolved: number;
  mysteriesRequired: number;
  cluesFound: number;
  cluesRequired: number;
  unlocked: boolean;
  headline: string;
  subheadline: string;
  artworkPath: string;
  epilogueParagraphs: string[];
  legacyBullets: string[];
}

export function evaluateSecretEnding(params: {
  collectedArtifactIds: string[];
  solvedMysteryIds: string[];
  discoveredClueIds: string[];
  completedWorldIds: WorldId[];
  twistRevealed: boolean;
}): SecretEndingProgress {
  const artifactsRequired = 3;
  const mysteriesRequired = 2;
  const cluesRequired = 9;

  const artifactsCollected = params.collectedArtifactIds.length;
  const mysteriesSolved = params.solvedMysteryIds.length;
  const cluesFound = params.discoveredClueIds.length;

  const unlocked =
    (artifactsCollected >= artifactsRequired && mysteriesSolved >= mysteriesRequired) ||
    (params.twistRevealed && artifactsCollected >= 2 && cluesFound >= cluesRequired) ||
    (params.completedWorldIds.length >= 6 && artifactsCollected >= artifactsRequired);

  return {
    artifactsCollected,
    artifactsRequired,
    mysteriesSolved,
    mysteriesRequired,
    cluesFound,
    cluesRequired,
    unlocked,
    headline: 'THE SEVENTH SEAL — AWAKENING OF NEW SOLARI',
    subheadline: 'Hidden Secret Ending · True Continuity Restored',
    artworkPath: unlocked ? ART_GOLDEN_PORTAL : ART_CRYSTAL_RUINS || ART_OPEN_WORLD_PANORAMA,
    epilogueParagraphs: [
      'When the Sunken Astrolabe, the Abyssal Compass, and the Tidal Reef Diadem are placed together inside the Expedition Base Camp vault, their harmonics lock onto the Golden Citadel far to the north.',
      'Across all six regions—from Emerald Cove Village to the Highland Sanctuary—ancient sun-mirrors ignite in a quiet cascade of golden light. Beneath the turquoise bay and the mountain glaciers, the hidden Solari resonance domes stir awake after a thousand years of slumber.',
      'No army marches forth and no vaults of gold spill open. Instead, King Aurelian IX’s holographic archive opens to the six descendants and the village elders, sharing centuries of clean solar architecture, ocean navigation, and healing botany with a world ready to inherit wisdom rather than conquest.',
    ],
    legacyBullets: [
      'All three Submerged Solari Artifacts reunited in the Base Camp Vault.',
      'Ancient maps, diaries, and inscriptions triangulated without relying on blind markers.',
      'The villages of Emerald Cove, Sunstone Oasis, and Highland Sanctuary united in New Solari.',
      'The 1,000-year promise of the Six Watchers fulfilled in peace.',
    ],
  };
}
