import React from 'react';
import { ArrowRight, BookOpen, Check, Home, RotateCcw, Skull, Sparkles, Trophy } from 'lucide-react';
import { getStoryChapter, MAJOR_STORY_TWIST } from '../game/story';
import { RunOutcomeSnapshot, WorldId } from '../game/types';

interface OutcomeModalProps {
  outcome: RunOutcomeSnapshot;
  onContinueExploring: () => void;
  onOpenChronicle: () => void;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  outcome,
  onContinueExploring,
  onOpenChronicle,
  onPlayAgain,
  onMainMenu,
}) => {
  const isVictory = outcome.result === 'victory';
  const isFinaleTwist = isVictory && outcome.worldId === 'treasure_kingdom';
  const hasNextRegion = isVictory && Boolean(outcome.nextWorldId && outcome.nextWorldName);
  const chapter = getStoryChapter(outcome.worldId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
    >
      <div
        className={`stone-panel flex max-h-[92vh] w-full flex-col overflow-y-auto rounded-lg p-6 sm:p-8 ${
          isFinaleTwist ? 'max-w-2xl text-left' : 'max-w-xl text-center'
        } space-y-5`}
      >
        {isFinaleTwist ? (
          <>
            {/* MAJOR STORY TWIST CINEMATIC FINALE */}
            <div className="relative h-52 sm:h-60 w-full overflow-hidden rounded-md border border-[#e6c478]/65">
              <img
                src={MAJOR_STORY_TWIST.artworkPath}
                alt="The Golden Portal awakening the vanished Solari civilization"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,14,11,0.15) 0%, rgba(10,14,11,0.9) 100%)',
                }}
              />
              <div className="absolute bottom-4 left-5 right-5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-[#f3d182] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {MAJOR_STORY_TWIST.subheadline}
                </div>
                <h2
                  id="outcome-title"
                  className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]"
                >
                  {MAJOR_STORY_TWIST.headline}
                </h2>
              </div>
            </div>

            <blockquote className="rounded-md bg-[#182216] border-l-4 border-[#e2bc6b] px-4 py-3 text-sm italic leading-relaxed text-[#f6e8c3]">
              {MAJOR_STORY_TWIST.kingQuote}
            </blockquote>

            <div className="space-y-2.5 text-sm leading-relaxed text-[#dcd3bc]">
              {MAJOR_STORY_TWIST.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="rounded-md bg-[#111812] border border-[#e2bc6b]/35 p-4 space-y-2">
              <div className="font-display text-xs font-bold tracking-wider text-[#e6c478] uppercase">
                The 1,000-Year Mystery Solved
              </div>
              <ul className="space-y-1.5 text-xs text-[#efe5cd]">
                {MAJOR_STORY_TWIST.finalTruthBullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#58c483]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#d4a546]/55 bg-[#192317]">
              {isVictory ? (
                <Trophy className="h-7 w-7 text-[#f1ca6e]" />
              ) : (
                <Skull className="h-7 w-7 text-[#e07063]" />
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
                {isVictory
                  ? `Regional Treasure Claimed — ${outcome.worldName}`
                  : `Expedition Fallen — ${outcome.worldName}`}
              </div>
              <h2 id="outcome-title" className="font-display text-3xl font-bold text-[#faf0d8]">
                {isVictory ? `${outcome.missionName} Complete` : `Defeated in ${outcome.worldName}`}
              </h2>
            </div>

            {isVictory ? (
              <div className="rounded-md border border-[#c89e4c]/35 bg-[#121a14] overflow-hidden text-left">
                <div className="h-32 w-full overflow-hidden border-b border-[#c89e4c]/25">
                  <img
                    src={chapter.artworkPath}
                    alt={chapter.artworkAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold tracking-wider text-[#e2bc6b] uppercase">
                    {chapter.title} · Next Distant Coordinates Decoded
                  </div>
                  <p className="text-xs leading-relaxed text-[#ded5be]">
                    {chapter.revelationSummary}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#cfc6b0]">
                The regional guardian proved too fierce. Rest at remote camps to recover full health, use stealth (C), or engage with timed fantasy blade strikes.
              </p>
            )}
          </>
        )}

        {/* Immutable Run Metrics */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/22 py-3 px-2">
            <div className="text-[11px] text-[#b4aa93]">Expedition Time</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-[#f6e8c3]">
              {formatDuration(outcome.elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/22 py-3 px-2">
            <div className="text-[11px] text-[#b4aa93]">Objectives</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-[#f6e8c3]">
              {outcome.objectivesCompleted}/{outcome.totalObjectives}
            </div>
          </div>
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/22 py-3 px-2">
            <div className="text-[11px] text-[#b4aa93]">Chronicle Clues</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-[#f6e8c3]">
              {outcome.discoveredClueIds.length}/18
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {isVictory && (
            <button
              type="button"
              data-start="true"
              onClick={onContinueExploring}
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold whitespace-nowrap"
            >
              {hasNextRegion && outcome.nextWorldName
                ? `Continue Exploring — GPS Set to ${outcome.nextWorldName}`
                : 'Continue Exploring the Open World'}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={onOpenChronicle}
              className="stone-btn flex w-full items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              Open Full Ancient Chronicle
            </button>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            {!isVictory && (
              <button
                type="button"
                data-start="true"
                onClick={onPlayAgain}
                className="gold-btn flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Return to Base Camp
              </button>
            )}
            <button
              type="button"
              onClick={onMainMenu}
              className="stone-btn flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold whitespace-nowrap"
            >
              <Home className="h-4 w-4" />
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
