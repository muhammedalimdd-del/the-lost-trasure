import React from 'react';
import { Check, Lock, Trophy, X } from 'lucide-react';
import { ACHIEVEMENT_DEFINITIONS } from '../game/environment';
import { AchievementId } from '../game/types';

interface AchievementsModalProps {
  unlockedIds: AchievementId[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  unlockedIds,
  onClose,
}) => {
  const total = ACHIEVEMENT_DEFINITIONS.length;
  const count = unlockedIds.length;
  const pct = Math.round((count / total) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4"
    >
      <div className="stone-panel flex max-h-[88vh] w-full max-w-2xl flex-col rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
              <Trophy className="h-3.5 w-3.5" />
              Expedition Milestones
            </div>
            <h2 id="achievements-title" className="font-display text-2xl font-bold text-[#f7ecd5]">
              Achievements & Honors
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Achievements"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Completion Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#cfc6b0]">Expedition Completion</span>
            <span className="font-mono-num font-bold text-[#e2bc6b]">
              {count} / {total} Unlocked ({pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-xs bg-[#141c15] border border-[#c89e4c]/25">
            <div
              className="h-full bg-[#d4a546] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Achievement List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {ACHIEVEMENT_DEFINITIONS.map((ach) => {
            const unlocked = unlockedIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-md border p-4 flex items-start gap-3 transition-colors ${
                  unlocked
                    ? 'bg-[#1a261c] border-[#d4a546]/55'
                    : 'bg-[#111712] border-[#c89e4c]/18 opacity-80'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                    unlocked
                      ? 'bg-[#c8983c] border-[#f2d084] text-[#111610]'
                      : 'bg-[#171f18] border-[#c89e4c]/25 text-[#8a8272]'
                  }`}
                >
                  {unlocked ? <Check className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                </div>
                <div className="space-y-1 min-w-0">
                  <div
                    className={`text-sm font-bold leading-snug ${
                      unlocked ? 'text-[#f8edd4]' : 'text-[#b6ad9a]'
                    }`}
                  >
                    {ach.title}
                  </div>
                  <p className="text-xs leading-relaxed text-[#a8a08e]">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-[#c89e4c]/20 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="gold-btn rounded-md px-6 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
