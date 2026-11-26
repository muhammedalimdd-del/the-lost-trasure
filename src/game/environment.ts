import {
  AchievementDefinition,
  AchievementId,
  GameSettings,
  GraphicsQualityPreset,
  ResolvedGraphicsConfig,
  WeatherType,
  WorldId,
  WorldTheme,
} from './types';
import { clamp } from './rules';

export interface DayNightLightingState {
  timeOfDay: number; // 0..24
  phaseLabel: 'Dawn' | 'Morning' | 'Midday' | 'Golden Hour' | 'Dusk' | 'Night';
  sunAngleRad: number;
  sunHeight: number; // -1..1
  sunIntensityScale: number;
  hemiIntensityScale: number;
  sunTintHex: number;
  fogTintHex: number;
  fogDensityMultiplier: number;
  starOpacity: number;
  cloudTintHex: number;
  windStrength: number;
}

export interface AchievementProgressInput {
  hasExplored: boolean;
  discoveredCluesCount: number;
  talkedToNpc: boolean;
  urnsBroken: number;
  experiencedStorm: boolean;
  guardiansDefeated: number;
  completedWorldsCount: number;
  twistRevealed: boolean;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_steps',
    title: 'First Steps of the Watchers',
    description: 'Venture beyond the overlook terrace into the ancient wilds.',
  },
  {
    id: 'first_clue',
    title: 'Whisper of the Ancients',
    description: 'Recover and decipher your first Solari clue fragment.',
  },
  {
    id: 'camp_scholar',
    title: 'Scholar of the Camp',
    description: 'Speak with Dr. Elena Vance at the abandoned village camp.',
  },
  {
    id: 'relic_breaker',
    title: 'Relic Breaker',
    description: 'Shatter 3 ancient sealed urns with your runic blade.',
  },
  {
    id: 'storm_walker',
    title: 'Storm Walker',
    description: 'Explore the wilds during live rain or a thunderstorm.',
  },
  {
    id: 'guardian_slayer',
    title: 'Guardian Challenger',
    description: 'Defeat an ancient realm Guardian in fantasy combat.',
  },
  {
    id: 'realm_conqueror',
    title: 'Realm Conqueror',
    description: 'Unseal a Temple Sanctuary and claim its chamber relic.',
  },
  {
    id: 'solari_heir',
    title: 'Heir of the Solari',
    description: 'Uncover the Last King’s 1,000-year Major Story Twist.',
  },
];

export const GRAPHICS_PRESET_CONFIGS: Record<
  Exclude<GraphicsQualityPreset, 'custom'>,
  ResolvedGraphicsConfig
> = {
  low: {
    renderScale: 0.75,
    shadowsEnabled: false,
    shadowMapSize: 512,
    particleMultiplier: 0.4,
    cloudsEnabled: false,
    windSwayEnabled: false,
    exposure: 1.05,
  },
  medium: {
    renderScale: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    particleMultiplier: 0.7,
    cloudsEnabled: true,
    windSwayEnabled: true,
    exposure: 1.08,
  },
  high: {
    renderScale: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    particleMultiplier: 1.0,
    cloudsEnabled: true,
    windSwayEnabled: true,
    exposure: 1.12,
  },
  ultra: {
    renderScale: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    particleMultiplier: 1.35,
    cloudsEnabled: true,
    windSwayEnabled: true,
    exposure: 1.16,
  },
};

export function resolveGraphicsConfig(settings: GameSettings): ResolvedGraphicsConfig {
  if (settings.graphicsQuality !== 'custom') {
    return GRAPHICS_PRESET_CONFIGS[settings.graphicsQuality];
  }
  return {
    renderScale: clamp(settings.customRenderScale, 0.65, 1.5),
    shadowsEnabled: settings.customShadows !== 'off',
    shadowMapSize: settings.customShadows === 'high' ? 2048 : 1024,
    particleMultiplier:
      settings.customParticles === 'low' ? 0.4 : settings.customParticles === 'medium' ? 0.8 : 1.25,
    cloudsEnabled: settings.customClouds,
    windSwayEnabled: settings.customWindSway,
    exposure: 1.12,
  };
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * clamp(t, 0, 1));
}

export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const k = clamp(t, 0, 1);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  return (lerpChannel(rA, rB, k) << 16) | (lerpChannel(gA, gB, k) << 8) | lerpChannel(bA, bB, k);
}

export function formatClockTime(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeDayNightLighting(
  timeOfDay: number,
  weather: WeatherType,
  baseTheme: WorldTheme,
  worldId: WorldId
): DayNightLightingState {
  const t = ((timeOfDay % 24) + 24) % 24;

  // Sun rises at 6:00 (0 rad), peaks at 12:00 (PI/2), sets at 18:00 (PI)
  const sunAngleRad = ((t - 6) / 24) * Math.PI * 2;
  const sunHeight = Math.sin(sunAngleRad); // +1 noon, 0 dawn/dusk, -1 midnight
  const daylight = clamp((sunHeight + 0.18) / 1.18, 0, 1);

  let phaseLabel: DayNightLightingState['phaseLabel'] = 'Midday';
  if (t >= 5 && t < 7.5) phaseLabel = 'Dawn';
  else if (t >= 7.5 && t < 11) phaseLabel = 'Morning';
  else if (t >= 11 && t < 15.5) phaseLabel = 'Midday';
  else if (t >= 15.5 && t < 18.2) phaseLabel = 'Golden Hour';
  else if (t >= 18.2 && t < 20) phaseLabel = 'Dusk';
  else phaseLabel = 'Night';

  const warmHorizonFactor = clamp(1 - Math.abs(sunHeight - 0.15) * 3.2, 0, 1);

  let sunTintHex = baseTheme.sunHex;
  if (sunHeight < -0.05) {
    sunTintHex = 0x8fb2e8; // cool moonlight
  } else if (warmHorizonFactor > 0.2) {
    sunTintHex = lerpHexColor(baseTheme.sunHex, 0xff9e5e, warmHorizonFactor * 0.65);
  }

  let fogTintHex = lerpHexColor(0x141d29, baseTheme.fogHex, Math.pow(daylight, 0.72));
  let fogDensityMultiplier = worldId === 'lost_desert' ? 0.85 : 1.0;
  let weatherLightDim = 1.0;
  let windStrength = worldId === 'mystery_island' ? 0.55 : 0.35;
  let cloudTintHex = lerpHexColor(0x283447, 0xf2f0e6, daylight);

  if (weather === 'mist') {
    fogDensityMultiplier *= 1.48;
    weatherLightDim = 0.86;
    windStrength += 0.15;
    fogTintHex = lerpHexColor(fogTintHex, 0x9eb2b5, 0.28);
  } else if (weather === 'rain') {
    fogDensityMultiplier *= 1.35;
    weatherLightDim = 0.68;
    windStrength += 0.6;
    fogTintHex = lerpHexColor(fogTintHex, 0x4b5c69, 0.42);
    cloudTintHex = lerpHexColor(cloudTintHex, 0x4c5966, 0.65);
  } else if (weather === 'storm') {
    fogDensityMultiplier *= 1.55;
    weatherLightDim = 0.52;
    windStrength += 1.2;
    fogTintHex = lerpHexColor(fogTintHex, 0x26313d, 0.55);
    cloudTintHex = lerpHexColor(cloudTintHex, 0x2b3440, 0.8);
  }

  const sunIntensityScale = (0.28 + daylight * 0.82) * weatherLightDim;
  const hemiIntensityScale = (0.45 + daylight * 0.62) * (weather === 'storm' ? 0.78 : 1.0);
  const starOpacity = weather === 'storm' || weather === 'rain' ? 0 : clamp(-sunHeight * 1.4, 0, 0.95);

  return {
    timeOfDay: t,
    phaseLabel,
    sunAngleRad,
    sunHeight,
    sunIntensityScale,
    hemiIntensityScale,
    sunTintHex,
    fogTintHex,
    fogDensityMultiplier,
    starOpacity,
    cloudTintHex,
    windStrength,
  };
}

export function getNextWeatherState(current: WeatherType, worldId: WorldId): WeatherType {
  if (worldId === 'lost_desert') {
    return current === 'clear' ? 'mist' : 'clear';
  }
  const order: WeatherType[] = ['clear', 'mist', 'rain', 'storm'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function evaluateAchievements(
  input: AchievementProgressInput,
  alreadyUnlocked: AchievementId[]
): { unlockedIds: AchievementId[]; newlyUnlocked: AchievementDefinition[] } {
  const set = new Set<AchievementId>(alreadyUnlocked);
  const newlyUnlocked: AchievementDefinition[] = [];

  const checks: Array<{ id: AchievementId; condition: boolean }> = [
    { id: 'first_steps', condition: input.hasExplored },
    { id: 'first_clue', condition: input.discoveredCluesCount >= 1 },
    { id: 'camp_scholar', condition: input.talkedToNpc },
    { id: 'relic_breaker', condition: input.urnsBroken >= 3 },
    { id: 'storm_walker', condition: input.experiencedStorm },
    { id: 'guardian_slayer', condition: input.guardiansDefeated >= 1 },
    { id: 'realm_conqueror', condition: input.completedWorldsCount >= 1 },
    { id: 'solari_heir', condition: input.twistRevealed },
  ];

  for (const check of checks) {
    if (check.condition && !set.has(check.id)) {
      set.add(check.id);
      const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.id === check.id);
      if (def) newlyUnlocked.push(def);
    }
  }

  return {
    unlockedIds: Array.from(set),
    newlyUnlocked,
  };
}
