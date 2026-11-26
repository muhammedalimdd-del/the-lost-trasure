import React, { useState } from 'react';
import { BookOpen, Check, Compass, Globe2, Home, Play, RotateCcw, Save, Settings, Trophy } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onUnstuck?: () => void;
  onOpenChronicle: () => void;
  onOpenAchievements: () => void;
  onOpenWorldMap: () => void;
  onOpenSettings: () => void;
  onSaveProgress: () => void;
  onRestartMission: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onUnstuck,
  onOpenChronicle,
  onOpenAchievements,
  onOpenWorldMap,
  onOpenSettings,
  onSaveProgress,
  onRestartMission,
  onMainMenu,
}) => {
  const [saved, setSaved] = useState(false);
  const completedCount = hud.objectives.filter((o) => o.completed).length;

  const handleSave = () => {
    onSaveProgress();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4"
    >
      <div className="stone-panel w-full max-w-md rounded-lg p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1">
          <div className="text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
            Region 0{hud.worldOrder} · {hud.worldName}
          </div>
          <h2 id="pause-title" className="font-display text-3xl font-bold text-[#f7ecd5]">
            Expedition Paused
          </h2>
        </div>

        {/* Tabular-nums progress summary */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 py-2.5 px-2">
            <div className="text-[11px] text-[#b4aa93]">Chronicle</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#f4e5c0]">
              {hud.discoveredClueIds.length}/18
            </div>
          </div>
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 py-2.5 px-2">
            <div className="text-[11px] text-[#b4aa93]">Objectives</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#f4e5c0]">
              {completedCount}/{hud.objectives.length}
            </div>
          </div>
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 py-2.5 px-2">
            <div className="text-[11px] text-[#b4aa93]">Health</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#f4e5c0]">
              {hud.health}%
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="gold-btn flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>

          <button
            type="button"
            onClick={onOpenChronicle}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-[#d8b164]" />
            Ancient Chronicle ({hud.discoveredClueIds.length}/18 Clues)
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-[#d8b164]" />
            Achievements ({hud.unlockedAchievements.length}/8 Unlocked)
          </button>

          <button
            type="button"
            onClick={onOpenWorldMap}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <Globe2 className="h-4 w-4 text-[#d8b164]" />
            Open-World Map &amp; GPS (M)
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4 text-[#58c483]" />
                Progress Saved to Browser
              </>
            ) : (
              <>
                <Save className="h-4 w-4 text-[#d8b164]" />
                Save Progress
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <Settings className="h-4 w-4 text-[#d8b164]" />
            Settings
          </button>

          {onUnstuck && (
            <button
              type="button"
              onClick={onUnstuck}
              className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <Compass className="h-4 w-4 text-[#58c483]" />
              Unstuck to Nearest Camp
            </button>
          )}

          <button
            type="button"
            onClick={onRestartMission}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 text-[#d8b164]" />
            Reset Open-World Expedition
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="stone-btn flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-[#d7c2b0] whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
