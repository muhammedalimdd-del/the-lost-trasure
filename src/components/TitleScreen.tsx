import React from 'react';
import {
  BookOpen,
  Compass,
  Globe2,
  Play,
  Power,
  Settings,
  Trophy,
  Users,
} from 'lucide-react';
import { ART_OPEN_WORLD_PANORAMA } from '../game/story';
import { SaveProgressData } from '../game/types';
import { getWorldById } from '../game/worlds';

interface TitleScreenProps {
  savedGame: SaveProgressData | null;
  discoveredCluesCount: number;
  achievementsCount: number;
  twistUnlocked: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenWorldMap: () => void;
  onOpenChronicle: () => void;
  onOpenAchievements: () => void;
  onOpenMultiplayer: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
  modalOpen: boolean;
}

export const KEY_ART_PATH = ART_OPEN_WORLD_PANORAMA;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGame,
  discoveredCluesCount,
  achievementsCount,
  twistUnlocked,
  onNewGame,
  onContinue,
  onOpenWorldMap,
  onOpenChronicle,
  onOpenAchievements,
  onOpenMultiplayer,
  onOpenSettings,
  onExit,
  modalOpen,
}) => {
  const savedWorld = savedGame ? getWorldById(savedGame.worldId) : null;

  return (
    <main className="fixed inset-0 z-20 flex overflow-hidden bg-[#0a100b]">
      {/* Full-bleed Open-World Coastal Mountains, Waterfalls & Vine-Draped Dome Panorama */}
      <img
        src={KEY_ART_PATH}
        alt="Vast connected open-world coastal mountains, waterfalls, vine-draped ancient dome, and turquoise bay of The Lost Treasure"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
      />

      {/* Directional cinematic scrim preserving full artwork visibility on right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(8,14,10,0.92) 0%, rgba(10,17,12,0.72) 40%, rgba(10,16,12,0.22) 72%, rgba(8,13,10,0.45) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
        style={{
          background: 'linear-gradient(180deg, rgba(8,14,10,0) 0%, rgba(8,13,9,0.88) 100%)',
        }}
      />

      {/* Left-aligned Editorial Title & Open-World Menu Stack */}
      <div
        className={`relative z-10 flex h-full w-full max-w-2xl flex-col justify-between px-7 py-8 sm:px-14 sm:py-11 transition-opacity duration-200 ${
          modalOpen ? 'opacity-20 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs tracking-[0.26em] text-[#dfba6d] uppercase font-semibold">
          <Compass className="h-4 w-4 text-[#e2bc6b]" />
          <span>Seamless 3D Open-World Adventure</span>
        </div>

        <div className="my-auto space-y-7">
          <div className="space-y-3">
            <h1 className="font-display text-stroke-dark text-5xl sm:text-6xl lg:text-7xl font-bold tracking-[0.06em] text-[#f9f0db] leading-[1.02]">
              THE LOST
              <span className="block text-[#e2b963]">TREASURE</span>
            </h1>
            <p className="max-w-md text-sm sm:text-base text-[#dcd3be] leading-relaxed text-stroke-dark">
              One vast connected world spanning six distant regions—from dense jungle roads and golden desert dunes to Mystery Island’s turquoise ocean. Drive the 4x4 Jeep, sail across open waters, and uncover the Last King’s 1,000-year secret.
            </p>
          </div>

          <nav aria-label="Main Menu" className="flex flex-col gap-2.5 w-full max-w-xs">
            <button
              type="button"
              onClick={onNewGame}
              className="gold-btn flex items-center justify-between rounded-md px-5 py-3.5 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Play className="h-4 w-4 fill-current" />
                Enter Open World
              </span>
              <span className="text-[11px] font-semibold opacity-80">6 Regions</span>
            </button>

            {savedGame && savedWorld && (
              <button
                type="button"
                onClick={onContinue}
                className="stone-btn flex items-center justify-between rounded-md px-5 py-3 text-sm font-semibold whitespace-nowrap"
              >
                <span>Continue Expedition</span>
                <span className="font-mono-num text-xs text-[#e0bc70]">
                  {savedWorld.name} · {savedGame.discoveredLocationIds.length}/17
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWorldMap}
              className="stone-btn flex items-center justify-between rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Globe2 className="h-4 w-4 text-[#d8b164]" />
                Open-World Map
              </span>
              <span className="text-xs text-[#b5aa91]">6 Regions</span>
            </button>

            <button
              type="button"
              onClick={onOpenChronicle}
              className="stone-btn flex items-center justify-between rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-[#d8b164]" />
                Ancient Chronicle
              </span>
              <span className="font-mono-num text-xs text-[#e2bc6b]">
                {twistUnlocked ? 'Secret Unveiled' : `${discoveredCluesCount}/18 Clues`}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenAchievements}
                className="stone-btn flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Trophy className="h-4 w-4 text-[#d8b164]" />
                Trophies ({achievementsCount}/8)
              </button>

              <button
                type="button"
                onClick={onOpenMultiplayer}
                className="stone-btn flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Users className="h-4 w-4 text-[#d8b164]" />
                Co-op 6P
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenSettings}
                className="stone-btn flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Settings className="h-4 w-4 text-[#d8b164]" />
                Settings
              </button>

              <button
                type="button"
                onClick={onExit}
                className="stone-btn flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold text-[#d2c3b4] whitespace-nowrap"
              >
                <Power className="h-4 w-4" />
                Exit
              </button>
            </div>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#c7bea6] text-stroke-dark">
          <span>WASD Walk / Drive / Sail</span>
          <span>·</span>
          <span>E Board Jeep & Boat</span>
          <span>·</span>
          <span>M Open-World GPS Map</span>
        </div>
      </div>
    </main>
  );
};
