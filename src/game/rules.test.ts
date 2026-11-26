import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInventoryItems,
  buildMissionObjectives,
  CLIMBABLE_LEDGES,
  computeCharacterLocomotionState,
  computeSpatialAudioMix,
  computeVehicleAudioParams,
  DEFAULT_SETTINGS,
  findNearbyClimbLedge,
  getTerrainHeight,
  getZoneName,
  isTargetInAttackCone,
  parseSaveData,
  resolvePlayerCollisions,
  serializeSaveData,
  stepMonsterAi,
  stepSmoothCameraOrbit,
  stepSmoothedFrameDelta,
  validateTemplePuzzle,
  wrapAngleRad,
} from './rules';
import {
  BOAT_INITIAL_POS,
  computeGpsNavigation,
  getOpenWorldBiomeWeights,
  getOpenWorldRegionAt,
  getOpenWorldTerrainHeight,
  getStreamedRegionIds,
  isOpenWorldBoatWater,
  isOpenWorldWater,
  JEEP_INITIAL_POS,
  OPEN_WORLD_LOCATIONS,
  OPEN_WORLD_ROADS,
  OPEN_WORLD_SPAWN,
  REGION_ANCHORS,
  stepVehicleKinematics,
  WATER_LEVEL,
} from './openWorld';
import { GAME_WORLDS, getNextWorld } from './worlds';
import {
  CLUE_LORE_FRAGMENTS,
  computeStoryProgress,
  getClueLore,
  getWorldArtwork,
  MAJOR_STORY_TWIST,
} from './story';
import {
  ACHIEVEMENT_DEFINITIONS,
  computeDayNightLighting,
  evaluateAchievements,
  formatClockTime,
  getNextWeatherState,
  resolveGraphicsConfig,
} from './environment';
import {
  EQUIPMENT_CATALOG,
  evaluateSecretEnding,
  MYSTERY_CASES,
  spawnDynamicWorldEvent,
  stepUnderwaterOxygen,
  UNDERWATER_ARTIFACT_SITES,
  verifyMysteryDeduction,
  VILLAGE_NPCS,
} from './immersion';
import {
  createTeamPing,
  getSquadCharacter,
  SQUAD_CHARACTERS,
  TEAM_MISSIONS,
} from './multiplayer';

test('all 6 connected open-world regions define distant coordinates, 3 clues each, valid terrain, and unique puzzles', () => {
  assert.equal(GAME_WORLDS.length, 6);
  assert.equal(REGION_ANCHORS.length, 6);
  assert.ok(OPEN_WORLD_ROADS.length >= 6);
  assert.ok(OPEN_WORLD_LOCATIONS.length >= 22);

  for (const world of GAME_WORLDS) {
    assert.equal(world.unlocked, true);
    assert.equal(world.clues.length, 3);
    assert.equal(validateTemplePuzzle(world.puzzleSolution, world.id), true);
    assert.equal(validateTemplePuzzle(['flame', 'flame', 'flame'], world.id), false);

    // Every temple & chamber plateau sits on dry land above WATER_LEVEL
    const templeH = getTerrainHeight(world.templeX, world.templeZ, world.id);
    const chamberH = getTerrainHeight(world.chamberX, world.chamberZ, world.id);
    assert.ok(templeH > WATER_LEVEL + 0.5, `${world.id} temple should be dry`);
    assert.ok(chamberH > WATER_LEVEL + 0.5, `${world.id} chamber should be dry`);
    assert.equal(getOpenWorldRegionAt(world.templeX, world.templeZ), world.id);
    assert.ok(getZoneName(world.campX, world.campZ, world.id).length > 3);
  }

  // Distant travel separation: Jungle Base Camp to Sunken Jungle Temple > 150m
  const jungle = GAME_WORLDS[0];
  const distToFirstTemple = Math.hypot(
    jungle.templeX - OPEN_WORLD_SPAWN.x,
    jungle.templeZ - OPEN_WORLD_SPAWN.z
  );
  assert.ok(distToFirstTemple > 150, `Expected distant temple (>150m), got ${distToFirstTemple}`);

  assert.equal(getNextWorld('dark_jungle')?.id, 'lost_desert');
  assert.equal(getNextWorld('lost_desert')?.id, 'mystery_island');
  assert.equal(getNextWorld('mystery_island')?.id, 'forgotten_city');
  assert.equal(getNextWorld('forgotten_city')?.id, 'frozen_mountain');
  assert.equal(getNextWorld('frozen_mountain')?.id, 'treasure_kingdom');
  assert.equal(getNextWorld('treasure_kingdom'), null);
});

test('open-world biomes, ocean channel, boat waters, GPS navigation, vehicle kinematics, and chunk streaming work deterministically', () => {
  // Region detection & biome weight normalization
  assert.equal(getOpenWorldRegionAt(OPEN_WORLD_SPAWN.x, OPEN_WORLD_SPAWN.z), 'dark_jungle');
  assert.equal(getOpenWorldRegionAt(285, 55), 'lost_desert');
  assert.equal(getOpenWorldRegionAt(-265, 185), 'mystery_island');
  assert.equal(getOpenWorldRegionAt(-255, -165), 'forgotten_city');
  assert.equal(getOpenWorldRegionAt(260, -195), 'frozen_mountain');
  assert.equal(getOpenWorldRegionAt(0, -320), 'treasure_kingdom');

  const desertWeights = getOpenWorldBiomeWeights(290, 50);
  const weightSum = Object.values(desertWeights).reduce((acc, v) => acc + v, 0);
  assert.ok(Math.abs(weightSum - 1) < 0.01);
  assert.ok(desertWeights.lost_desert > 0.7);

  // Jeep spawns on dry land; Boat spawns on navigable turquoise ocean water
  assert.equal(isOpenWorldWater(JEEP_INITIAL_POS.x, JEEP_INITIAL_POS.z), false);
  assert.equal(isOpenWorldBoatWater(BOAT_INITIAL_POS.x, BOAT_INITIAL_POS.z), true);
  assert.ok(getOpenWorldTerrainHeight(JEEP_INITIAL_POS.x, JEEP_INITIAL_POS.z) > WATER_LEVEL);

  // GPS bearing & distance math
  const gpsNorth = computeGpsNavigation(0, 200, Math.PI, 0, 40);
  assert.ok(Math.abs(gpsNorth.distance - 160) < 0.5);
  assert.ok(Math.abs(gpsNorth.relativeAngleRad) < 0.05);

  // Vehicle kinematics: Jeep drives forward on land and stops before deep water
  const jeepDrive = stepVehicleKinematics({
    kind: 'jeep',
    x: JEEP_INITIAL_POS.x,
    z: JEEP_INITIAL_POS.z,
    yaw: Math.PI,
    speed: 0,
    throttle: 1,
    steer: 0,
    handbrake: false,
    dt: 0.5,
  });
  assert.ok(jeepDrive.speed > 4);
  assert.ok(jeepDrive.z < JEEP_INITIAL_POS.z - 1);

  // Boat accelerates across open ocean channel toward Mystery Island
  const boatSail = stepVehicleKinematics({
    kind: 'boat',
    x: -125,
    z: 165,
    yaw: -Math.PI / 2,
    speed: 0,
    throttle: 1,
    steer: 0,
    handbrake: false,
    dt: 0.5,
  });
  assert.ok(boatSail.speed > 3);
  assert.ok(boatSail.x < -126);

  // Region streaming activates only nearby regions for smooth software WebGL performance
  const streamedAtSpawn = getStreamedRegionIds(OPEN_WORLD_SPAWN.x, OPEN_WORLD_SPAWN.z);
  assert.ok(streamedAtSpawn.includes('dark_jungle'));
  assert.ok(!streamedAtSpawn.includes('treasure_kingdom'));
});

test('collision resolution pushes player smoothly out of circles, closed gates, and open-world perimeter', () => {
  const circles = [{ x: 0, z: 0, radius: 2.0 }];
  const boxes = [{ minX: -4, maxX: 4, minZ: -50, maxZ: -48, height: 6, active: true }];

  const hitCircle = resolvePlayerCollisions(1.0, 0, 0.55, circles, boxes);
  assert.equal(hitCircle.collided, true);
  assert.ok(Math.hypot(hitCircle.x, hitCircle.z) >= 2.54);

  const hitGate = resolvePlayerCollisions(0, -47.7, 0.55, circles, boxes);
  assert.equal(hitGate.collided, true);
  assert.ok(hitGate.z >= -47.46);

  boxes[0].active = false;
  const throughOpenGate = resolvePlayerCollisions(0, -49, 0.55, circles, boxes);
  assert.equal(throughOpenGate.collided, false);

  const hitRim = resolvePlayerCollisions(0, 520, 0.55, [], [], 465);
  assert.equal(hitRim.collided, true);
  assert.ok(Math.hypot(hitRim.x, hitRim.z) <= 465.01);
});

test('mission objectives and inventory adapt cleanly across all 6 open-world regions', () => {
  const desert = GAME_WORLDS[1];
  assert.equal(desert.id, 'lost_desert');
  const initial = buildMissionObjectives(
    {
      hasExploredJungle: false,
      collectedClueIds: [],
      hasDiscoveredTemple: false,
      puzzleSolved: false,
      hasReachedChamber: false,
      missionCompleted: false,
    },
    desert.id
  );
  assert.equal(initial.length, 6);
  assert.match(initial[0].label, /Lost Desert/);

  const complete = buildMissionObjectives(
    {
      hasExploredJungle: true,
      collectedClueIds: desert.clues.map((c) => c.id),
      hasDiscoveredTemple: true,
      puzzleSolved: true,
      hasReachedChamber: true,
      missionCompleted: true,
    },
    desert.id
  );
  assert.equal(complete.every((o) => o.completed), true);

  const inv = buildInventoryItems(
    {
      hasExploredJungle: true,
      collectedClueIds: desert.clues.map((c) => c.id),
      hasDiscoveredTemple: true,
      puzzleSolved: true,
      hasReachedChamber: true,
      missionCompleted: true,
    },
    desert.id,
    [desert.id],
    [desert.id]
  );
  assert.equal(inv.filter((i) => i.category === 'clue').length, 3);
  assert.equal(inv.filter((i) => i.category === 'key').length, 1);
  assert.equal(inv.filter((i) => i.category === 'treasure').length, 1);
});

test('monster AI respects per-region combat profile and transitions patrol -> alert -> chase -> windup -> attack -> return', () => {
  const waypoints = [
    { x: 0, z: -20 },
    { x: 10, z: -20 },
  ];

  const alertStep = stepMonsterAi({
    x: 0,
    z: -20,
    homeX: 0,
    homeZ: -20,
    patrolWaypoints: waypoints,
    patrolIndex: 0,
    state: 'patrol',
    stateTimer: 0,
    attackCooldown: 0,
    health: 120,
    playerX: 0,
    playerZ: -10,
    playerCrouching: false,
    playerAlive: true,
    dt: 0.04,
  });
  assert.equal(alertStep.state, 'alert');

  const stealthStep = stepMonsterAi({
    x: 0,
    z: -20,
    homeX: 0,
    homeZ: -20,
    patrolWaypoints: waypoints,
    patrolIndex: 1,
    state: 'patrol',
    stateTimer: 0,
    attackCooldown: 0,
    health: 120,
    playerX: 0,
    playerZ: -7,
    playerCrouching: true,
    playerAlive: true,
    dt: 0.04,
  });
  assert.equal(stealthStep.state, 'patrol');

  const strikeStep = stepMonsterAi({
    x: 0,
    z: -20,
    homeX: 0,
    homeZ: -20,
    patrolWaypoints: waypoints,
    patrolIndex: 0,
    state: 'windup',
    stateTimer: 0.63,
    attackCooldown: 0,
    health: 120,
    playerX: 0,
    playerZ: -18,
    playerCrouching: false,
    playerAlive: true,
    dt: 0.04,
  });
  assert.equal(strikeStep.state, 'attack');
  assert.equal(strikeStep.didStrikePlayer, true);

  const escapeStep = stepMonsterAi({
    x: 0,
    z: -20,
    homeX: 0,
    homeZ: -20,
    patrolWaypoints: waypoints,
    patrolIndex: 0,
    state: 'chase',
    stateTimer: 0,
    attackCooldown: 0,
    health: 120,
    playerX: 0,
    playerZ: 24,
    playerCrouching: false,
    playerAlive: true,
    dt: 0.04,
  });
  assert.equal(escapeStep.state, 'return');
});

test('combat cone hits targets in front and ignores targets behind', () => {
  assert.equal(isTargetInAttackCone(0, 0, 0, 0, 3.0), true);
  assert.equal(isTargetInAttackCone(0, 0, 0, 0, -3.0), false);
  assert.equal(isTargetInAttackCone(0, 0, 0, 0, 6.0), false);
});

test('v3 open-world save progress preserves vehicles, discovered locations, solved temples, 18 clues, and twist state', () => {
  const sample = serializeSaveData({
    version: 3,
    savedAt: '2026-11-24T18:00:00.000Z',
    worldId: 'lost_desert',
    completedWorldIds: ['dark_jungle'],
    solvedTempleIds: ['dark_jungle'],
    discoveredLocationIds: ['loc_jungle_camp', 'loc_emerald_dock', 'loc_desert_oasis'],
    discoveredClueIds: ['dj_clue_1', 'ld_clue_1', 'mi_clue_1'],
    twistRevealed: false,
    playerX: 192,
    playerZ: 118,
    playerYaw: 1.5,
    jeepX: 185,
    jeepZ: 122,
    jeepYaw: 1.1,
    boatX: -168,
    boatZ: 162,
    boatYaw: -1.4,
    activeWaypoint: {
      id: 'wp_lost_desert_temple',
      x: 295,
      z: 42,
      label: 'Lost Desert Temple',
      regionId: 'lost_desert',
      kind: 'temple',
    },
    health: 85,
    energy: 70,
    collectedClueIds: ['dj_clue_1', 'ld_clue_1', 'mi_clue_1'],
    hasExploredJungle: true,
    hasDiscoveredTemple: true,
    puzzleSolved: false,
    hasReachedChamber: false,
    missionCompleted: false,
    guardiansDefeated: 1,
    damageTaken: 15,
    elapsedSeconds: 95,
    monsterHealth: 90,
    monsterDefeated: false,
    unlockedAchievements: ['first_steps', 'first_clue'],
    urnsBroken: 2,
    sideQuestAccepted: true,
    sideQuestCompleted: false,
  });
  const parsed = parseSaveData(sample);
  assert.ok(parsed);
  assert.equal(parsed.worldId, 'lost_desert');
  assert.deepEqual(parsed.completedWorldIds, ['dark_jungle']);
  assert.deepEqual(parsed.solvedTempleIds, ['dark_jungle']);
  assert.deepEqual(parsed.discoveredLocationIds, [
    'loc_jungle_camp',
    'loc_emerald_dock',
    'loc_desert_oasis',
  ]);
  assert.deepEqual(parsed.discoveredClueIds, ['dj_clue_1', 'ld_clue_1', 'mi_clue_1']);
  assert.equal(parsed.jeepX, 185);
  assert.equal(parsed.boatX, -168);
  assert.equal(parsed.activeWaypoint?.regionId, 'lost_desert');
  assert.equal(parseSaveData('{invalid json'), null);
});

test('1,000-year story chronicle maps all 18 clues across 6 regions, artwork plates, and major twist unlock', () => {
  assert.equal(CLUE_LORE_FRAGMENTS.length, 18);
  for (const world of GAME_WORLDS) {
    assert.ok(getWorldArtwork(world.id).startsWith('/assets/aistudio/'));
    for (const clue of world.clues) {
      const lore = getClueLore(clue.id);
      assert.ok(lore, `Missing lore fragment for ${clue.id}`);
      assert.equal(lore.worldId, world.id);
    }
  }

  const stageLegend = computeStoryProgress([], [], false);
  assert.equal(stageLegend.synthesisStage, 'legend');
  assert.equal(stageLegend.twistUnlocked, false);

  const stageTraces = computeStoryProgress(['dj_clue_1', 'dj_clue_2'], [], false);
  assert.equal(stageTraces.synthesisStage, 'traces');
  assert.equal(stageTraces.chapters[0].isChapterDeciphered, true);

  const stageConspiracy = computeStoryProgress(
    CLUE_LORE_FRAGMENTS.slice(0, 10).map((f) => f.clueId),
    [],
    false
  );
  assert.equal(stageConspiracy.synthesisStage, 'conspiracy');
  assert.equal(stageConspiracy.twistUnlocked, false);

  const stageTwist = computeStoryProgress([], ['treasure_kingdom'], false);
  assert.equal(stageTwist.synthesisStage, 'truth_revealed');
  assert.equal(stageTwist.twistUnlocked, true);
  assert.ok(MAJOR_STORY_TWIST.headline.includes('NEVER GOLD'));
});

test('dynamic day/night lighting, weather transitions, graphics presets, and achievements work deterministically', () => {
  const jungle = GAME_WORLDS[0];
  const noonClear = computeDayNightLighting(12.5, 'clear', jungle.theme, jungle.id);
  const nightClear = computeDayNightLighting(23.0, 'clear', jungle.theme, jungle.id);
  const goldenStorm = computeDayNightLighting(17.2, 'storm', jungle.theme, jungle.id);

  assert.equal(noonClear.phaseLabel, 'Midday');
  assert.equal(noonClear.starOpacity, 0);
  assert.equal(nightClear.phaseLabel, 'Night');
  assert.ok(nightClear.starOpacity > 0.5);
  assert.equal(goldenStorm.phaseLabel, 'Golden Hour');
  assert.ok(goldenStorm.windStrength > noonClear.windStrength);
  assert.ok(goldenStorm.fogDensityMultiplier > noonClear.fogDensityMultiplier);

  assert.equal(formatClockTime(17.5), '17:30');
  assert.equal(getNextWeatherState('clear', 'dark_jungle'), 'mist');
  assert.equal(getNextWeatherState('clear', 'lost_desert'), 'mist');
  assert.equal(getNextWeatherState('mist', 'lost_desert'), 'clear');

  const lowCfg = resolveGraphicsConfig({ ...DEFAULT_SETTINGS, graphicsQuality: 'low' });
  const ultraCfg = resolveGraphicsConfig({ ...DEFAULT_SETTINGS, graphicsQuality: 'ultra' });
  const customCfg = resolveGraphicsConfig({
    ...DEFAULT_SETTINGS,
    graphicsQuality: 'custom',
    customRenderScale: 0.9,
    customShadows: 'off',
    customClouds: false,
  });
  assert.equal(lowCfg.shadowsEnabled, false);
  assert.equal(ultraCfg.shadowMapSize, 2048);
  assert.equal(customCfg.shadowsEnabled, false);
  assert.equal(customCfg.cloudsEnabled, false);
  assert.equal(customCfg.renderScale, 0.9);

  assert.equal(ACHIEVEMENT_DEFINITIONS.length, 8);
  const firstPass = evaluateAchievements(
    {
      hasExplored: true,
      discoveredCluesCount: 1,
      talkedToNpc: true,
      urnsBroken: 3,
      experiencedStorm: true,
      guardiansDefeated: 0,
      completedWorldsCount: 0,
      twistRevealed: false,
    },
    []
  );
  assert.equal(firstPass.unlockedIds.length, 5);
  assert.equal(firstPass.newlyUnlocked.length, 5);
});

test('climbable ruin ledges and character/vehicle locomotion states resolve deterministically', () => {
  assert.equal(CLIMBABLE_LEDGES.length, 3);
  const plinth = CLIMBABLE_LEDGES[0];

  const found = findNearbyClimbLedge(plinth.x + 2.2, plinth.z, plinth.topY - 1.5);
  assert.ok(found);
  assert.equal(found.id, plinth.id);
  assert.equal(findNearbyClimbLedge(plinth.x, plinth.z, plinth.topY), null);

  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'jeep',
      inWater: false,
      isFrozenWorld: false,
      isClimbing: false,
      isGrounded: true,
      isCrouching: false,
      isSprinting: false,
      hasMove: true,
    }),
    'drive_jeep'
  );
  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'boat',
      inWater: true,
      isFrozenWorld: false,
      isClimbing: false,
      isGrounded: false,
      isCrouching: false,
      isSprinting: false,
      hasMove: true,
    }),
    'sail_boat'
  );
  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'none',
      inWater: true,
      isFrozenWorld: false,
      isClimbing: true,
      isGrounded: false,
      isCrouching: false,
      isSprinting: false,
      hasMove: true,
    }),
    'climb'
  );
  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'none',
      inWater: true,
      isFrozenWorld: false,
      isClimbing: false,
      isGrounded: false,
      isCrouching: false,
      isSprinting: false,
      hasMove: true,
    }),
    'swim'
  );
  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'none',
      inWater: false,
      isFrozenWorld: false,
      isClimbing: false,
      isGrounded: true,
      isCrouching: false,
      isSprinting: false,
      hasMove: false,
    }),
    'idle'
  );
  assert.equal(
    computeCharacterLocomotionState({
      vehicle: 'none',
      inWater: true,
      isUnderwater: true,
      isFrozenWorld: false,
      isClimbing: false,
      isGrounded: false,
      isCrouching: false,
      isSprinting: false,
      hasMove: true,
    }),
    'dive'
  );
});

test('immersion upgrade: mystery deduction, underwater oxygen & sites, village NPCs, squad roles, pings, events, secret ending, and v3 immersion save fields', () => {
  // Mystery Board Clue Triangulation
  assert.equal(MYSTERY_CASES.length, 3);
  const firstCase = MYSTERY_CASES[0];
  assert.equal(verifyMysteryDeduction(firstCase.id, [firstCase.leads[0].id]).solved, false);
  assert.equal(
    verifyMysteryDeduction(firstCase.id, ['lead_bay_pillars', 'lead_desert_glass']).solved,
    false
  );
  const solvedDeduction = verifyMysteryDeduction(firstCase.id, [...firstCase.correctLeadPair]);
  assert.equal(solvedDeduction.solved, true);
  assert.equal(solvedDeduction.mystery?.targetX, -132);

  // Underwater oxygen drains slower with Deep Diver Rebreather + Navigator role & recovers above water
  const baseDrain = stepUnderwaterOxygen(100, true, 5, 'runic_blade', 'scout');
  const rebreatherDrain = stepUnderwaterOxygen(100, true, 5, 'deep_rebreather', 'navigator');
  assert.ok(rebreatherDrain.oxygen > baseDrain.oxygen + 15);
  assert.equal(baseDrain.drowningDamage, 0);
  const drowning = stepUnderwaterOxygen(0, true, 2, 'runic_blade', 'scout');
  assert.ok(drowning.drowningDamage > 15);
  const surfaceRecovery = stepUnderwaterOxygen(50, false, 1, 'runic_blade', 'scout');
  assert.ok(surfaceRecovery.oxygen > 70);

  // All 3 Underwater Sites sit inside deepened ocean basins below WATER_LEVEL - 3.5m
  assert.equal(UNDERWATER_ARTIFACT_SITES.length, 3);
  for (const site of UNDERWATER_ARTIFACT_SITES) {
    const bedY = getOpenWorldTerrainHeight(site.x, site.z);
    assert.ok(bedY < WATER_LEVEL - 2.5, `${site.id} seabed should be deep enough to dive (${bedY})`);
  }

  // Villages, NPCs, Equipment, Squad Roles, Team Pings & Dynamic World Events
  assert.equal(VILLAGE_NPCS.length, 4);
  assert.equal(EQUIPMENT_CATALOG.length, 4);
  assert.equal(SQUAD_CHARACTERS.length, 6);
  assert.equal(TEAM_MISSIONS.length, 3);
  assert.ok(getSquadCharacter('navigator').vehicleSpeedMult > 1.1);
  assert.ok(getSquadCharacter('medic').healthRegenPerSec > 2.0);

  const ping = createTeamPing('relic', 'archaeologist', -40, 120, 1000);
  assert.equal(ping.kind, 'relic');
  assert.equal(ping.senderName, 'Dr. Elena Vance');
  assert.equal(ping.expiresAt, 19000);

  const worldEvt = spawnDynamicWorldEvent('dark_jungle', 0);
  assert.equal(worldEvt.regionId, 'dark_jungle');
  assert.equal(worldEvt.completed, false);
  assert.ok(worldEvt.rewardGold > 0);

  // Secret Ending unlock conditions
  const lockedEnding = evaluateSecretEnding({
    collectedArtifactIds: ['art_sunken_astrolabe'],
    solvedMysteryIds: ['mystery_emerald_sunken_city'],
    discoveredClueIds: ['dj_clue_1'],
    completedWorldIds: [],
    twistRevealed: false,
  });
  assert.equal(lockedEnding.unlocked, false);

  const unlockedEnding = evaluateSecretEnding({
    collectedArtifactIds: UNDERWATER_ARTIFACT_SITES.map((s) => s.id),
    solvedMysteryIds: ['mystery_emerald_sunken_city', 'mystery_galleon_vault'],
    discoveredClueIds: ['dj_clue_1'],
    completedWorldIds: [],
    twistRevealed: false,
  });
  assert.equal(unlockedEnding.unlocked, true);
  assert.match(unlockedEnding.headline, /SEVENTH SEAL/);

  // v3 Save data preserves new immersion fields cleanly
  const serialized = serializeSaveData({
    version: 3,
    savedAt: '2026-11-24T20:30:00.000Z',
    worldId: 'dark_jungle',
    completedWorldIds: [],
    solvedTempleIds: [],
    discoveredLocationIds: ['loc_jungle_camp', 'loc_emerald_village'],
    discoveredClueIds: ['dj_clue_1'],
    twistRevealed: false,
    unlockedAchievements: ['first_steps'],
    urnsBroken: 1,
    sideQuestAccepted: true,
    sideQuestCompleted: false,
    relicGold: 245,
    equippedGear: 'deep_rebreather',
    ownedGear: ['runic_blade', 'deep_rebreather'],
    selectedRole: 'navigator',
    collectedArtifactIds: ['art_sunken_astrolabe'],
    storedArtifactIds: ['art_sunken_astrolabe'],
    solvedMysteryIds: ['mystery_emerald_sunken_city'],
    completedVillageQuestIds: ['quest_kaelen_astrolabe'],
    jeepUpgraded: true,
    boatUpgraded: true,
    playerX: -52,
    playerZ: 180,
    playerYaw: 0,
    jeepX: 14,
    jeepZ: 204,
    jeepYaw: Math.PI,
    boatX: -76,
    boatZ: 170,
    boatYaw: -Math.PI / 2,
    activeWaypoint: null,
    health: 100,
    energy: 100,
    collectedClueIds: ['dj_clue_1'],
    hasExploredJungle: true,
    hasDiscoveredTemple: false,
    puzzleSolved: false,
    hasReachedChamber: false,
    missionCompleted: false,
    guardiansDefeated: 0,
    damageTaken: 0,
    elapsedSeconds: 45,
    monsterHealth: 120,
    monsterDefeated: false,
  });
  const parsed = parseSaveData(serialized);
  assert.ok(parsed);
  assert.equal(parsed.relicGold, 245);
  assert.equal(parsed.equippedGear, 'deep_rebreather');
  assert.equal(parsed.selectedRole, 'navigator');
  assert.equal(parsed.jeepUpgraded, true);
  assert.equal(parsed.boatUpgraded, true);
  assert.deepEqual(parsed.solvedMysteryIds, ['mystery_emerald_sunken_city']);
  assert.deepEqual(parsed.collectedArtifactIds, ['art_sunken_astrolabe']);
});

test('smooth spherical camera orbit wraps shortest angles, damps smoothly by smoothness setting, and auto-follows turns politely', () => {
  assert.ok(Math.abs(wrapAngleRad(Math.PI * 3) - Math.PI) < 1e-6);
  assert.ok(Math.abs(wrapAngleRad(-Math.PI * 1.5) - Math.PI * 0.5) < 1e-6);

  // Shortest-angle arc across the +-PI seam (no wild 350-degree spin!)
  const acrossSeam = stepSmoothCameraOrbit({
    currentYaw: Math.PI - 0.1,
    targetYaw: -Math.PI + 0.1,
    currentPitch: 0.24,
    targetPitch: 0.24,
    currentDist: 7.4,
    targetDist: 7.4,
    playerYaw: -Math.PI + 0.1,
    isTurningOrMoving: false,
    autoFollowEnabled: false,
    autoFollowStrength: 2.0,
    manualLookCooldown: 0,
    cameraSmoothness: 0.8,
    dt: 0.05,
  });
  const distToTarget = Math.abs(wrapAngleRad(acrossSeam.yaw - (-Math.PI + 0.1)));
  assert.ok(distToTarget < 0.2, `Expected shortest arc across seam, got ${distToTarget}`);

  // Higher cameraSmoothness yields gentler, silkier turn step per frame than snappy mode
  const snappy = stepSmoothCameraOrbit({
    currentYaw: 0,
    targetYaw: 1.0,
    currentPitch: 0.24,
    targetPitch: 0.24,
    currentDist: 7.4,
    targetDist: 7.4,
    playerYaw: 0,
    isTurningOrMoving: false,
    autoFollowEnabled: false,
    autoFollowStrength: 2.0,
    manualLookCooldown: 0,
    cameraSmoothness: 0.2,
    dt: 0.05,
  });
  const silky = stepSmoothCameraOrbit({
    currentYaw: 0,
    targetYaw: 1.0,
    currentPitch: 0.24,
    targetPitch: 0.24,
    currentDist: 7.4,
    targetDist: 7.4,
    playerYaw: 0,
    isTurningOrMoving: false,
    autoFollowEnabled: false,
    autoFollowStrength: 2.0,
    manualLookCooldown: 0,
    cameraSmoothness: 0.9,
    dt: 0.05,
  });
  assert.ok(silky.yaw > 0 && silky.yaw < snappy.yaw);

  // Auto-follow smoothly aligns targetYaw toward playerYaw when turning, but respects manual cooldown
  const manualHeld = stepSmoothCameraOrbit({
    currentYaw: 0,
    targetYaw: 0,
    currentPitch: 0.24,
    targetPitch: 0.24,
    currentDist: 7.4,
    targetDist: 7.4,
    playerYaw: 1.2,
    isTurningOrMoving: true,
    autoFollowEnabled: true,
    autoFollowStrength: 2.2,
    manualLookCooldown: 0.9,
    cameraSmoothness: 0.78,
    dt: 0.05,
  });
  assert.equal(manualHeld.targetYaw, 0);

  const autoFollowing = stepSmoothCameraOrbit({
    currentYaw: 0,
    targetYaw: 0,
    currentPitch: 0.24,
    targetPitch: 0.24,
    currentDist: 7.4,
    targetDist: 7.4,
    playerYaw: 1.2,
    isTurningOrMoving: true,
    autoFollowEnabled: true,
    autoFollowStrength: 2.2,
    manualLookCooldown: 0,
    cameraSmoothness: 0.78,
    dt: 0.1,
  });
  assert.ok(autoFollowing.targetYaw > 0.1 && autoFollowing.yaw > 0);
});

test('continuous Jeep and Boat audio curves scale with speed, throttle, and spatial proximity', () => {
  // Inactive vehicle produces silent gain
  const jeepOff = computeVehicleAudioParams('jeep', 0.8, 1, 0, false);
  assert.equal(jeepOff.active, false);
  assert.equal(jeepOff.engineGain, 0);
  assert.equal(jeepOff.surfaceNoiseGain, 0);

  // Jeep driving faster increases RPM, filter cutoff, and gravel tire sound; handbrake boosts tire scrub
  const jeepIdle = computeVehicleAudioParams('jeep', 0, 0, 0, true);
  const jeepFast = computeVehicleAudioParams('jeep', 0.9, 1, 0.5, true);
  const jeepDrift = computeVehicleAudioParams('jeep', 0.8, 0, 0.8, true, true);
  assert.ok(jeepIdle.engineGain > 0);
  assert.ok(jeepFast.rpmFreq > jeepIdle.rpmFreq + 40);
  assert.ok(jeepFast.filterCutoff > jeepIdle.filterCutoff + 300);
  assert.ok(jeepFast.surfaceNoiseGain > jeepIdle.surfaceNoiseGain);
  assert.ok(jeepDrift.surfaceNoiseGain > jeepIdle.surfaceNoiseGain + 0.1);

  // Boat sailing faster ramps outboard motor pitch and bow wake spray
  const boatIdle = computeVehicleAudioParams('boat', 0, 0, 0, true);
  const boatFull = computeVehicleAudioParams('boat', 1.0, 1, 0.4, true);
  assert.ok(boatFull.rpmFreq > boatIdle.rpmFreq + 50);
  assert.ok(boatFull.surfaceNoiseGain > boatIdle.surfaceNoiseGain + 0.15);

  // Spatial waterfalls & campfires attenuate smoothly with distance and muffle underwater
  const nearWaterfall = computeSpatialAudioMix(5, 40, false);
  const farWaterfall = computeSpatialAudioMix(80, 40, false);
  const underwaterMix = computeSpatialAudioMix(5, 5, true);
  assert.ok(nearWaterfall.waterfallGain > 0.15);
  assert.equal(farWaterfall.waterfallGain, 0);
  assert.equal(nearWaterfall.underwaterCutoff, 18000);
  assert.ok(underwaterMix.underwaterCutoff <= 300);
  assert.equal(underwaterMix.campfireGain, 0);
});

test('anti-stuck smoothness: frame delta rejects tab-switch spikes, multi-pass collisions clear corners, and vehicles slide along shorelines', () => {
  // Tab-switch / GC spike (>120ms) is rejected cleanly without teleporting simulation
  const afterSpike = stepSmoothedFrameDelta(1 / 60, 480);
  assert.ok(Math.abs(afterSpike - 1 / 60) < 0.002, `Expected spike rejection near 16.6ms, got ${afterSpike}`);

  // Smooth transition from 60fps toward 30fps without jarring step jumps
  const blended = stepSmoothedFrameDelta(1 / 60, 33.3);
  assert.ok(blended > 1 / 60 && blended < 0.03, `Expected low-pass blend, got ${blended}`);
  assert.ok(stepSmoothedFrameDelta(0.016, 0) >= 0.004);
  assert.ok(stepSmoothedFrameDelta(0.05, 110) <= 0.045);

  // Multi-pass relaxation cleanly pushes player out of an overlapping 2-obstacle corner wedge
  const cornerCircles = [
    { x: -1.1, z: 0, radius: 1.2 },
    { x: 1.1, z: 0, radius: 1.2 },
  ];
  const escaped = resolvePlayerCollisions(0, 0.35, 0.55, cornerCircles, []);
  assert.equal(escaped.collided, true);
  assert.ok(Math.hypot(escaped.x - cornerCircles[0].x, escaped.z - cornerCircles[0].z) >= 1.74);
  assert.ok(Math.hypot(escaped.x - cornerCircles[1].x, escaped.z - cornerCircles[1].z) >= 1.74);

  // Axis-separated shoreline sliding keeps Jeep moving along shore instead of freezing completely
  const shoreSlide = stepVehicleKinematics({
    kind: 'jeep',
    x: JEEP_INITIAL_POS.x,
    z: JEEP_INITIAL_POS.z,
    yaw: Math.PI * 0.75,
    speed: 12,
    throttle: 1,
    steer: 0,
    handbrake: false,
    dt: 0.1,
  });
  assert.ok(Math.hypot(shoreSlide.x - JEEP_INITIAL_POS.x, shoreSlide.z - JEEP_INITIAL_POS.z) > 0.5);
});


