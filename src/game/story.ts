import { WorldId } from './types';

// Exact local paths for all 6 user-provided artworks
export const ART_OPEN_WORLD_PANORAMA =
  '/assets/aistudio/cVjzm6WZe19YGW-rL24gSQq548Av3Fusdl_xh-eomeeZaGYJWwWy2vnzIBKLjDtIey97pSSp2lTWkY_bGTQ_PgBdoijR2yu-oWjaGYD5aeIhPVVzu5EP1EWknMpiM-IcYrLBLO5_GA7F2jERkyp36hCgvzc1V23zyUNWegSQLuiLKBdC0h7N9wB_qgZVNMnX_f94f37c9.jpg';

export const ART_DARK_JUNGLE =
  '/assets/aistudio/7709179f-c22c-4b4f-a2d1-37b8852a2229_a5477f38.jpg';

export const ART_CRYSTAL_RUINS =
  '/assets/aistudio/H7yV_z9CAFswHmovHuVS8ruRUw5ElaaLS5cZCeXL-Tbow7VyCeP_QZN6RG2Xri2VDQQ-sSdzhp9I5y87Wm7NvhKjb9guGKhc6b1Qc4ptGSpvS5GUNAipYhbtfFV3gypPqxZ63sTZKPNjFUwirdCreg7QBsCV5J_zdjvXoYJ-TBrERR7xDxPPbdK4SsVhGwsN_ed365c1b.jpg';

export const ART_PHARAOH_HOLOGRAMS =
  '/assets/aistudio/3ZhZRmIRZf-o5P-fLKD9oJ9XDIfSCV_A5LsTjqqO_TqkvhKgyYIcSfo7pny3NriOb3jlnulhjB_bycC3EG27rTharG6T1tYpWinjdrKUdPt9mYIIo1mvEmTHN2p2YfQ7y5SiYIhtv0U8rjxYAy0BT1TLA5cQ4bXSyAQDPpUp5RNqc4ZiS4xcjBUXYyBHKsvf_8bee6e85.jpg';

export const ART_RUNE_TEMPLE =
  '/assets/aistudio/UwkNs347oARML4pi52_MuVUVSTpKsj2x0D5IUbBOWp-cEQOooUoc9ew3aqtH4YrMzOzfRhH9RlpLyLr8THc9oszfbJseSUHBvATGKD1IdKO1GpvYNlI36p6gWz-iz37piUBGPUe_82F8hvBcbYRoNVn2Zux5D4Dhl3xGT2GABgbGyB4kXcRw6-WF9HPK7sEJ_a4da01b2.jpg';

export const ART_GOLDEN_PORTAL =
  '/assets/aistudio/9WXazdaWgdxM0dvTORwRrAs1JKQh2cyVCOmBmXKk_OKWIF3zlmEIWEjfZRX6ao4FuscsH-hn_ptocu73suo3I2gljcxSJjSX1uNNVrn2knAtgIoyeFZq2GWNZq8HxXMWwPa6giFroz9sWK-tT0aApg581ne-QK2Tp-lHA3s2nT778sm-AbawRHONL9Q1YzvL_22c00dbd.jpg';

export interface ClueLoreFragment {
  clueId: string;
  worldId: WorldId;
  order: number;
  heading: string;
  whisper: string;
  chronicleExcerpt: string;
}

export interface StoryChapter {
  worldId: WorldId;
  chapterNumber: number;
  title: string;
  eraTag: string;
  artworkPath: string;
  artworkAlt: string;
  surfaceMyth: string;
  revelationSummary: string;
  clueIds: [string, string, string];
}

export interface StoryTwistRevelation {
  headline: string;
  subheadline: string;
  artworkPath: string;
  kingQuote: string;
  paragraphs: string[];
  finalTruthBullets: string[];
}

export interface StoryChronicleSummary {
  totalCluesFound: number;
  totalCluesPossible: number;
  completionPercent: number;
  synthesisStage: 'legend' | 'traces' | 'conspiracy' | 'truth_revealed';
  synthesisLabel: string;
  synthesisInsight: string;
  twistUnlocked: boolean;
  chapters: Array<
    StoryChapter & {
      cluesFound: number;
      isWorldCompleted: boolean;
      isChapterDeciphered: boolean;
      fragments: Array<ClueLoreFragment & { discovered: boolean }>;
    }
  >;
}

export const WORLD_ARTWORK_MAP: Record<WorldId, string> = {
  dark_jungle: ART_DARK_JUNGLE,
  lost_desert: ART_PHARAOH_HOLOGRAMS,
  mystery_island: ART_OPEN_WORLD_PANORAMA,
  forgotten_city: ART_CRYSTAL_RUINS,
  frozen_mountain: ART_RUNE_TEMPLE,
  treasure_kingdom: ART_GOLDEN_PORTAL,
};

export function getWorldArtwork(worldId: WorldId): string {
  return WORLD_ARTWORK_MAP[worldId] ?? ART_OPEN_WORLD_PANORAMA;
}

export const CLUE_LORE_FRAGMENTS: ClueLoreFragment[] = [
  // Region 1 — Dark Jungle
  {
    clueId: 'dj_clue_1',
    worldId: 'dark_jungle',
    order: 1,
    heading: 'The Night Without Ashes',
    whisper: 'No siege or plague struck the Solari—their jungle cities were left intact in a single twilight hour.',
    chronicleExcerpt:
      'Year 1026 of the Solari Calendar: Every hearth in the canopy temples still held warm embers when the populace vanished. Not a single weapon was drawn.',
  },
  {
    clueId: 'dj_clue_2',
    worldId: 'dark_jungle',
    order: 2,
    heading: 'The Six Outbound Watchers',
    whisper: 'Before disappearing, the Last King sent six chosen couriers beyond the borders carrying split fragments of a living map.',
    chronicleExcerpt:
      'King Aurelian IX summoned six young archivists and bade them flee to the outer continents, swearing their descendants would feel the runes call them home after ten centuries.',
  },
  {
    clueId: 'dj_clue_3',
    worldId: 'dark_jungle',
    order: 3,
    heading: 'Glowing Stairs of the Eclipse',
    whisper: 'Golden runes ignited up every pyramid stair the night the crescent moon crossed the sun.',
    chronicleExcerpt:
      'Witnesses from neighboring tribes wrote of golden glyphs floating upward from the jungle pyramids—and by sunrise, an empire of a million souls was gone.',
  },

  // Region 2 — Lost Desert
  {
    clueId: 'ld_clue_1',
    worldId: 'lost_desert',
    order: 4,
    heading: 'The Glass Caravan Road',
    whisper: 'The Sunstone Desert Route was paved to haul gleaming solar mirrors eastward across the dunes.',
    chronicleExcerpt:
      'Solari caravan records describe twelve thousand gilded collector mirrors hauled along the desert road to harvest the sun’s zenith before the vanishing.',
  },
  {
    clueId: 'ld_clue_2',
    worldId: 'lost_desert',
    order: 5,
    heading: 'The Oasis Conduit',
    whisper: 'Beneath the buried cistern, geothermal aquifers pipe stored energy northward toward the Treasure Kingdom.',
    chronicleExcerpt:
      'Deep beneath the Lost Desert sands, ancient stone channels hum softly—linking the Sunstone Vault directly to the central citadel.',
  },
  {
    clueId: 'ld_clue_3',
    worldId: 'lost_desert',
    order: 6,
    heading: 'Not Hoarded, But Preserved',
    whisper: 'The vault inscription omits the word "gold"—the Solari word for Treasure translates literally as "Our Children."',
    chronicleExcerpt:
      'A crucial linguistic breakthrough: the ancient glyph historians translated as "Lost Treasure" actually means "The Beloved Ones Kept Safe Beyond Time."',
  },

  // Region 3 — Mystery Island
  {
    clueId: 'mi_clue_1',
    worldId: 'mystery_island',
    order: 7,
    heading: 'Log of the Shattered Galleon',
    whisper: 'An expedition vessel ran aground here a century ago after spotting impossible golden light pulsing from the northern mountains.',
    chronicleExcerpt:
      'Captain’s final log: "Our compass needles spun wild off the emerald cove. Across the mist we saw vine-wrapped domes and coastal caves singing like bells."',
  },
  {
    clueId: 'mi_clue_2',
    worldId: 'mystery_island',
    order: 8,
    heading: 'Singing Cyan Tidepools',
    whisper: 'The glowing cyan crystals inside the coastal sea-arch grotto hum with preserved human voices.',
    chronicleExcerpt:
      'Acoustic examination proves the Solari grew resonant cyan quartz along Mystery Island’s sea caves to record songs, histories, and voices for a thousand years.',
  },
  {
    clueId: 'mi_clue_3',
    worldId: 'mystery_island',
    order: 9,
    heading: 'The Ocean Departure',
    whisper: 'It was from this very island harbor that the six young Watchers sailed into the wider world.',
    chronicleExcerpt:
      'Carved into the volcanic cliff above the cove: six small vessels departed at dusk while the Last King watched from the coastal dome.',
  },

  // Region 4 — Forgotten City
  {
    clueId: 'fc_clue_1',
    worldId: 'forgotten_city',
    order: 10,
    heading: 'Holograms of the Star-Architects',
    whisper: 'Hovering cyan geometric matrices around the colossal king statues project astronomical warnings of an ancient cataclysm.',
    chronicleExcerpt:
      'The Solari astronomers predicted a century-long solar storm and winter that would shatter surface empires. Rather than perish, their Last King devised an impossible refuge.',
  },
  {
    clueId: 'fc_clue_2',
    worldId: 'forgotten_city',
    order: 11,
    heading: 'The Purpose of the Guardians',
    whisper: 'Every regional Guardian—across jungle, desert, island, city, and glacier—was crafted as a memory-warden testing visitors.',
    chronicleExcerpt:
      'Inscribed beside the giant stone kings: "Only those who show courage without cruelty, and wisdom to decipher our script, may approach the Golden Gate."',
  },
  {
    clueId: 'fc_clue_3',
    worldId: 'forgotten_city',
    order: 12,
    heading: 'The Sovereign’s Sacrifice',
    whisper: 'King Aurelian IX refused to enter the sanctuary himself, remaining outside as an eternal sentinel of light.',
    chronicleExcerpt:
      'Someone had to stay on the mortal side of the threshold to calibrate the continental anchors and guard the final door for a thousand years: the Last King chose himself.',
  },

  // Region 5 — Frozen Mountain
  {
    clueId: 'fm_clue_1',
    worldId: 'frozen_mountain',
    order: 13,
    heading: 'The Glacier Anchor',
    whisper: 'High in the frozen peaks, an ancient beacon stabilized Earth’s magnetic drift while the Solari slept outside time.',
    chronicleExcerpt:
      'The Frozen Mountain sanctuary holds the fifth harmonic anchor. Without it, the temporal seal inside the Treasure Kingdom would have collapsed centuries ago.',
  },
  {
    clueId: 'fm_clue_2',
    worldId: 'frozen_mountain',
    order: 14,
    heading: 'The Thousand-Year Countdown',
    whisper: 'The runes carved into the twilight stone count down exactly 1,000 orbits of the sun—ending today.',
    chronicleExcerpt:
      'The Solari chronometer reaches zero in the present year. That is why the ancient map suddenly flared with light in the hands of the six adventurers.',
  },
  {
    clueId: 'fm_clue_3',
    worldId: 'frozen_mountain',
    order: 15,
    heading: 'The Bloodline Resonance',
    whisper: 'No stranger can turn the final rings—the seals respond only to the lineage of the six original Watchers.',
    chronicleExcerpt:
      'A startling realization etched in frost: the six adventurers did not stumble upon the map by chance. They are the living descendants of the six Solari couriers.',
  },

  // Region 6 — Treasure Kingdom
  {
    clueId: 'tk_clue_1',
    worldId: 'treasure_kingdom',
    order: 16,
    heading: 'The Empty Treasury Halls',
    whisper: 'Every royal vault in the palace stands stripped of gold—melted down a millennium ago to forge the Golden Portal.',
    chronicleExcerpt:
      'The Last King spent the entire empire’s gold reserve not on crowns or statues, but on superconducting rings framing a single radiant gateway.',
  },
  {
    clueId: 'tk_clue_2',
    worldId: 'treasure_kingdom',
    order: 17,
    heading: 'The Echo on the Throne',
    whisper: 'The Ancient King guarding the final chamber is a luminous memory-projection of Aurelian IX conducting the final trial.',
    chronicleExcerpt:
      'Before the portal can safely reopen, the Last King’s echo must verify that the returning Watcher possesses both strength and compassion.',
  },
  {
    clueId: 'tk_clue_3',
    worldId: 'treasure_kingdom',
    order: 18,
    heading: 'Beyond the Golden Ring',
    whisper: 'Listen closely at the doorway: beyond the blinding golden swirl, thousands of voices are breathing as one.',
    chronicleExcerpt:
      'When the three final rings align, the Golden Portal opens—not onto a heap of coins, but onto a sunlit city frozen one heartbeat after the eclipse of 1,000 years ago.',
  },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    worldId: 'dark_jungle',
    chapterNumber: 1,
    title: 'Chapter I — The Silent Vanishing',
    eraTag: 'South Jungle · Canopy Observatories',
    artworkPath: ART_DARK_JUNGLE,
    artworkAlt: 'Adventurer overlooking the sunken mossy temples of the Dark Jungle',
    surfaceMyth:
      'Explorers believe the Solari Empire collapsed in a jungle cataclysm, leaving behind cursed gold inside sunken temples.',
    revelationSummary:
      'No war destroyed the Solari. On the night of an eclipse, glowing runes rose across their jungle pyramids as King Aurelian IX sent six young Watchers out into the world with a split map.',
    clueIds: ['dj_clue_1', 'dj_clue_2', 'dj_clue_3'],
  },
  {
    worldId: 'lost_desert',
    chapterNumber: 2,
    title: 'Chapter II — The Sunstone Conduits',
    eraTag: 'East Dunes · Caravan Highway & Oasis',
    artworkPath: ART_PHARAOH_HOLOGRAMS,
    artworkAlt: 'Sun-drenched monumental ancient sandstone ruins and glowing glyphs',
    surfaceMyth:
      'Caravan tales claimed the Lost Desert buried a greedy monarch’s gold vaults beneath endless shifting sand dunes.',
    revelationSummary:
      'The desert vaults are solar capacitors channeling power north—and the ancient glyph historians read as "Lost Treasure" actually translates to "Our Beloved People."',
    clueIds: ['ld_clue_1', 'ld_clue_2', 'ld_clue_3'],
  },
  {
    worldId: 'mystery_island',
    chapterNumber: 3,
    title: 'Chapter III — Harbor of the Six Watchers',
    eraTag: 'Southwest Ocean · Coastal Peaks & Cove',
    artworkPath: ART_OPEN_WORLD_PANORAMA,
    artworkAlt: 'Lush coastal mountain peaks, waterfalls, vine-draped domes, and turquoise cove of Mystery Island',
    surfaceMyth:
      'Sailors feared Mystery Island as a cursed reef that lured ships onto jagged rocks and bioluminescent sea caves.',
    revelationSummary:
      'The island’s vine-draped domes and singing cyan sea caves were the departure point where the six young Solari Watchers set sail into the outer world.',
    clueIds: ['mi_clue_1', 'mi_clue_2', 'mi_clue_3'],
  },
  {
    worldId: 'forgotten_city',
    chapterNumber: 4,
    title: 'Chapter IV — Architects of Starlight',
    eraTag: 'Northwest Metropolis · Cyan Matrices',
    artworkPath: ART_CRYSTAL_RUINS,
    artworkAlt: 'Moonlit ruins of the Forgotten City glowing with cyan crystal conduits and waterfalls',
    surfaceMyth:
      'Scholars thought the colossal statues were monuments to vanity and the Guardians were mindless stone beasts.',
    revelationSummary:
      'The floating cyan holograms warn of a millennium-old solar catastrophe. The Guardians are autonomous wardens built by King Aurelian IX, who stayed behind alone to guard his people’s refuge.',
    clueIds: ['fc_clue_1', 'fc_clue_2', 'fc_clue_3'],
  },
  {
    worldId: 'frozen_mountain',
    chapterNumber: 5,
    title: 'Chapter V — The Thousand-Year Countdown',
    eraTag: 'Northeast Peaks · Glacier Anchor',
    artworkPath: ART_RUNE_TEMPLE,
    artworkAlt: 'Ancient stone pyramid under a crescent moon with glowing golden runes rising up the steps',
    surfaceMyth:
      'Mountaineers whispered that the frost-locked temple hid a frozen crown meant for the strongest conqueror.',
    revelationSummary:
      'The runes count down exactly 1,000 years—ending today. The seals respond only to the bloodline of the six original Watchers: you and your five companions are the Solari’s own descendants.',
    clueIds: ['fm_clue_1', 'fm_clue_2', 'fm_clue_3'],
  },
  {
    worldId: 'treasure_kingdom',
    chapterNumber: 6,
    title: 'Chapter VI — The Golden Threshold',
    eraTag: 'Far North Citadel · Final Seal',
    artworkPath: ART_GOLDEN_PORTAL,
    artworkAlt: 'Adventurer facing a blazing golden concentric portal set within a carved ancient temple doorway',
    surfaceMyth:
      'Every legend promised a mountain of priceless gold hidden behind the Ancient King’s final northern citadel.',
    revelationSummary:
      'Every ounce of the kingdom’s gold was melted to build the Golden Stasis Portal—and the Ancient King waiting before it is Aurelian IX’s final echo, waiting to welcome his descendants home.',
    clueIds: ['tk_clue_1', 'tk_clue_2', 'tk_clue_3'],
  },
];

export const MAJOR_STORY_TWIST: StoryTwistRevelation = {
  headline: 'THE LOST TREASURE WAS NEVER GOLD',
  subheadline: 'The Last King’s 1,000-Year Secret Unveiled',
  artworkPath: ART_GOLDEN_PORTAL,
  kingQuote:
    '“You drove across jungles, dunes, glaciers, and sailed turquoise seas seeking a dead king’s hoard. Look beyond the Golden Ring, child of the Six Watchers—our greatest treasure was never gold. It was tomorrow.” — Echo of King Aurelian IX',
  paragraphs: [
    'As the final seal unlocks inside the northern citadel, the chamber does not spill over with coins or jewels. Instead, the blazing concentric portal opens onto a breathtaking sunlit city suspended one heartbeat beyond the eclipse of 1,000 years ago—its streets, libraries, and living citizens awakening from golden light-stasis.',
    'A millennium ago, King Aurelian IX foresaw a devastating solar cataclysm that would wipe his civilization from history. He melted down the entire empire’s gold to forge a temporal sanctuary powered by continental anchors across all six regions, sealing his people safely outside time until the skies healed.',
    'And the deepest twist of all: the six adventurers did not find the ancient map by luck. You are the direct descendants of the six young Watchers the Last King sent across Mystery Island’s ocean—and every Guardian along your open-world journey was his trial to ensure you were ready to bring your own forgotten civilization home.',
  ],
  finalTruthBullets: [
    'The "Lost Treasure" is the living Solari civilization—awakening intact after 1,000 years in golden stasis.',
    'The regional relics across all six connected lands were continental anchor keys powering the Golden Portal.',
    'The six adventurers are the living heirs of the six Solari Watchers chosen by the Last King.',
  ],
};

export function getClueLore(clueId: string): ClueLoreFragment | null {
  return CLUE_LORE_FRAGMENTS.find((f) => f.clueId === clueId) ?? null;
}

export function getStoryChapter(worldId: WorldId): StoryChapter {
  return STORY_CHAPTERS.find((c) => c.worldId === worldId) ?? STORY_CHAPTERS[0];
}

export function computeStoryProgress(
  discoveredClueIds: string[],
  completedWorldIds: WorldId[],
  twistUnlocked: boolean
): StoryChronicleSummary {
  const clueSet = new Set(discoveredClueIds);
  const completedSet = new Set(completedWorldIds);
  const totalCluesPossible = CLUE_LORE_FRAGMENTS.length;
  const validFoundCount = CLUE_LORE_FRAGMENTS.filter((f) => clueSet.has(f.clueId)).length;
  const isTwistOpen = twistUnlocked || completedSet.has('treasure_kingdom');

  const chapters = STORY_CHAPTERS.map((chapter) => {
    const fragments = chapter.clueIds
      .map((id) => getClueLore(id)!)
      .map((frag) => ({
        ...frag,
        discovered: clueSet.has(frag.clueId) || completedSet.has(chapter.worldId),
      }));
    const cluesFound = fragments.filter((f) => f.discovered).length;
    const isWorldCompleted = completedSet.has(chapter.worldId);
    const isChapterDeciphered = cluesFound >= 2 || isWorldCompleted;
    return {
      ...chapter,
      cluesFound,
      isWorldCompleted,
      isChapterDeciphered,
      fragments,
    };
  });

  const effectiveFragments = chapters.reduce((sum, ch) => sum + ch.cluesFound, 0);
  const completionPercent = Math.round((effectiveFragments / totalCluesPossible) * 100);

  let synthesisStage: StoryChronicleSummary['synthesisStage'] = 'legend';
  let synthesisLabel = 'The Surface Legend';
  let synthesisInsight =
    'All the world knows is a rumor: an ancient civilization vanished 1,000 years ago, leaving a legendary treasure hidden by their Last King. Travel across the six connected regions by foot, Jeep, and Boat to uncover the truth.';

  if (isTwistOpen) {
    synthesisStage = 'truth_revealed';
    synthesisLabel = 'The Last King’s Secret Revealed';
    synthesisInsight =
      'The true story is complete: the Lost Treasure was never gold—it is the living Solari civilization preserved inside the Golden Portal for 1,000 years, awakened by the descendants of the Six Watchers.';
  } else if (effectiveFragments >= 9) {
    synthesisStage = 'conspiracy';
    synthesisLabel = 'A Secret Deeper Than Gold';
    synthesisInsight =
      'Pieced-together inscriptions contradict every treasure legend: the "Treasure" glyph translates to "Our People," the Guardians are tests, and the 1,000-year countdown ends today. Journey north to the Treasure Kingdom to reveal the final twist!';
  } else if (effectiveFragments >= 2) {
    synthesisStage = 'traces';
    synthesisLabel = 'Traces Across the World';
    synthesisInsight =
      'The fragments prove the Solari did not fall to war—they vanished intentionally on an eclipse night, leaving sunstone conduits, singing island caves, and holographic warnings across six vast regions.';
  }

  return {
    totalCluesFound: Math.max(validFoundCount, effectiveFragments),
    totalCluesPossible,
    completionPercent,
    synthesisStage,
    synthesisLabel,
    synthesisInsight,
    twistUnlocked: isTwistOpen,
    chapters,
  };
}
