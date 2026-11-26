import React, { useState } from 'react';
import { BookOpen, Check, Compass, Lock, Sparkles, X } from 'lucide-react';
import {
  computeStoryProgress,
  MAJOR_STORY_TWIST,
} from '../game/story';
import { evaluateSecretEnding } from '../game/immersion';
import { WorldId } from '../game/types';
import { getWorldById } from '../game/worlds';

interface StoryChronicleModalProps {
  discoveredClueIds: string[];
  completedWorldIds: WorldId[];
  twistUnlocked: boolean;
  collectedArtifactIds?: string[];
  solvedMysteryIds?: string[];
  onUnlockTwistBySynthesis: () => void;
  onTrackRegion: (worldId: WorldId) => void;
  onOpenBaseCampMysteries?: () => void;
  onClose: () => void;
}

type ChronicleTab = WorldId | 'secret' | 'seventh_seal';

export const StoryChronicleModal: React.FC<StoryChronicleModalProps> = ({
  discoveredClueIds,
  completedWorldIds,
  twistUnlocked,
  collectedArtifactIds = [],
  solvedMysteryIds = [],
  onUnlockTwistBySynthesis,
  onTrackRegion,
  onOpenBaseCampMysteries,
  onClose,
}) => {
  const summary = computeStoryProgress(discoveredClueIds, completedWorldIds, twistUnlocked);
  const secretEnding = evaluateSecretEnding({
    collectedArtifactIds,
    solvedMysteryIds,
    discoveredClueIds,
    completedWorldIds,
    twistRevealed: summary.twistUnlocked,
  });
  const [activeTab, setActiveTab] = useState<ChronicleTab>(
    secretEnding.unlocked ? 'seventh_seal' : summary.twistUnlocked ? 'secret' : 'dark_jungle'
  );

  const selectedChapter =
    activeTab === 'secret' || activeTab === 'seventh_seal'
      ? null
      : summary.chapters.find((c) => c.worldId === activeTab) ?? summary.chapters[0];

  const canSynthesizeTwist = !summary.twistUnlocked && summary.totalCluesFound >= 9;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chronicle-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4"
    >
      <div className="stone-panel flex max-h-[92vh] w-full max-w-5xl flex-col rounded-lg p-5 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              1,000-Year Mystery · The Vanished Solari Civilization
            </div>
            <h2 id="chronicle-title" className="font-display text-2xl font-bold text-[#f7ecd5]">
              Ancient Chronicle &amp; Clue Board
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ancient Chronicle"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Global Clue Synthesis Strip */}
        <div className="mt-4 rounded-md bg-[#111913] border border-[#c89e4c]/28 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#e6c478]" />
              <span className="font-display text-sm font-bold text-[#f7ebd0]">
                {summary.synthesisLabel}
              </span>
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#e6c478]">
              {summary.totalCluesFound} / {summary.totalCluesPossible} Open-World Clues Pieced Together ({summary.completionPercent}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-xs bg-[#1c241d] border border-[#c89e4c]/25">
            <div
              className="h-full bg-[#d4a546] transition-all duration-300"
              style={{ width: `${Math.max(4, summary.completionPercent)}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-[#cfc6b0]">{summary.synthesisInsight}</p>
        </div>

        {/* Chapter Navigation Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {summary.chapters.map((ch) => {
            const world = getWorldById(ch.worldId);
            const active = activeTab === ch.worldId;
            return (
              <button
                key={ch.worldId}
                type="button"
                data-chronicle-tab={ch.worldId}
                onClick={() => setActiveTab(ch.worldId)}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'gold-btn'
                    : 'stone-btn text-[#d7ceb8]'
                }`}
              >
                {ch.chapterNumber}. {world.name}{' '}
                <span className="font-mono-num opacity-85">({ch.cluesFound}/3)</span>
              </button>
            );
          })}
          <button
            type="button"
            data-chronicle-tab="secret"
            onClick={() => setActiveTab('secret')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'secret'
                ? 'gold-btn'
                : summary.twistUnlocked
                ? 'stone-btn border-[#e6c478]/65 text-[#f7e2a8]'
                : 'stone-btn text-[#c8bea6]'
            }`}
          >
            {summary.twistUnlocked ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            The Last King’s Secret
          </button>
          <button
            type="button"
            data-chronicle-tab="seventh_seal"
            onClick={() => setActiveTab('seventh_seal')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'seventh_seal'
                ? 'gold-btn'
                : secretEnding.unlocked
                ? 'stone-btn border-[#5eead4]/65 text-[#a7f3d0]'
                : 'stone-btn text-[#c8bea6]'
            }`}
          >
            {secretEnding.unlocked ? (
              <Sparkles className="h-3.5 w-3.5 text-[#5eead4]" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            Secret Ending: Seventh Seal
          </button>
        </div>

        {/* Scrollable Chapter / Twist / Secret Ending Body */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {activeTab === 'seventh_seal' ? (
            secretEnding.unlocked ? (
              <div className="space-y-5">
                <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-md border border-[#5eead4]/55">
                  <img
                    src={secretEnding.artworkPath}
                    alt="The Seventh Seal — Awakening of New Solari"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(8,12,10,0.12) 0%, rgba(8,12,10,0.92) 100%)',
                    }}
                  />
                  <div className="absolute bottom-4 left-5 right-5 space-y-1">
                    <div className="text-xs font-semibold tracking-widest text-[#5eead4] uppercase">
                      {secretEnding.subheadline}
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                      {secretEnding.headline}
                    </h3>
                  </div>
                </div>
                <div className="space-y-3 text-sm leading-relaxed text-[#dfd6c0]">
                  {secretEnding.epilogueParagraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                <div className="rounded-md bg-[#111812] border border-[#5eead4]/35 p-4 space-y-2">
                  <div className="font-display text-xs font-bold tracking-wider text-[#5eead4] uppercase">
                    New Solari Continuity Restored
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#efe5cd]">
                    {secretEnding.legacyBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#58c483]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="rounded-md bg-[#111712] border border-[#5eead4]/30 p-6 sm:p-8 text-center space-y-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#5eead4]/55 bg-[#15231e]">
                  <Lock className="h-6 w-6 text-[#5eead4]" />
                </div>
                <div className="space-y-2 max-w-xl mx-auto">
                  <div className="text-xs font-semibold tracking-widest text-[#5eead4] uppercase">
                    Hidden Secret Ending · Seventh Seal
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#f7ecd5]">
                    {secretEnding.headline}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#cfc6b0]">
                    Beyond the six temple relics lies a deeper underwater heritage. Dive beneath Emerald Bay &amp; Mystery Island to collect all <strong>3 Underwater Artifacts</strong> ({secretEnding.artifactsCollected}/{secretEnding.artifactsRequired}) and triangulate at least <strong>2 Mystery Board cases</strong> ({secretEnding.mysteriesSolved}/{secretEnding.mysteriesRequired}) at Expedition Base Camp.
                  </p>
                </div>
                {onOpenBaseCampMysteries && (
                  <button
                    type="button"
                    onClick={onOpenBaseCampMysteries}
                    className="gold-btn inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                  >
                    <Compass className="h-4 w-4" />
                    Open Base Camp Mystery Board
                  </button>
                )}
              </div>
            )
          ) : activeTab === 'secret' ? (
            summary.twistUnlocked ? (
              <div className="space-y-5">
                <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-md border border-[#e2bc6b]/55">
                  <img
                    src={MAJOR_STORY_TWIST.artworkPath}
                    alt="The blazing Golden Portal of the Solari civilization"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,14,11,0.12) 0%, rgba(10,14,11,0.88) 100%)',
                    }}
                  />
                  <div className="absolute bottom-4 left-5 right-5 space-y-1">
                    <div className="text-xs font-semibold tracking-widest text-[#f0cf80] uppercase">
                      {MAJOR_STORY_TWIST.subheadline}
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                      {MAJOR_STORY_TWIST.headline}
                    </h3>
                  </div>
                </div>

                <blockquote className="rounded-md bg-[#182116] border-l-4 border-[#e2bc6b] px-4 py-3 text-sm italic leading-relaxed text-[#f5e7c2]">
                  {MAJOR_STORY_TWIST.kingQuote}
                </blockquote>

                <div className="space-y-3 text-sm leading-relaxed text-[#dfd6c0]">
                  {MAJOR_STORY_TWIST.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>

                <div className="rounded-md bg-[#111812] border border-[#e2bc6b]/35 p-4 space-y-2">
                  <div className="font-display text-xs font-bold tracking-wider text-[#e6c478] uppercase">
                    The True Story Pieced Together
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#efe5cd]">
                    {MAJOR_STORY_TWIST.finalTruthBullets.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#58c483]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="rounded-md bg-[#111712] border border-[#c89e4c]/30 p-6 sm:p-8 text-center space-y-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#d4a546]/55 bg-[#192317]">
                  <Lock className="h-6 w-6 text-[#e6c478]" />
                </div>
                <div className="space-y-2 max-w-xl mx-auto">
                  <div className="text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
                    Sealed Chapter VII · Major Story Twist
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#f7ecd5]">
                    The Secret Hidden by the Last King
                  </h3>
                  <p className="text-sm leading-relaxed text-[#cfc6b0]">
                    Something about the six connected regions does not match the treasure legends. Drive north to unseal the final palace in the <strong>Treasure Kingdom</strong>—or piece together at least <strong>9 of 18 clues</strong> across the open world—to uncover the true nature of the Lost Treasure.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {canSynthesizeTwist ? (
                    <button
                      type="button"
                      onClick={onUnlockTwistBySynthesis}
                      className="gold-btn flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                    >
                      <Sparkles className="h-4 w-4" />
                      Synthesize the Last King’s Secret
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTrackRegion('treasure_kingdom')}
                      className="gold-btn flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                    >
                      <Compass className="h-4 w-4" />
                      Set GPS Waypoint to Treasure Kingdom
                    </button>
                  )}
                </div>
              </div>
            )
          ) : (
            selectedChapter && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left Artwork Plate */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="overflow-hidden rounded-md border border-[#c89e4c]/40 bg-[#0d130e]">
                    <img
                      src={selectedChapter.artworkPath}
                      alt={selectedChapter.artworkAlt}
                      referrerPolicy="no-referrer"
                      className="h-52 w-full object-cover object-center"
                    />
                  </div>
                  <div className="rounded-md bg-[#111812] border border-[#c89e4c]/22 p-3.5 space-y-2">
                    <div className="text-[11px] font-semibold tracking-wider text-[#d4ad5b] uppercase">
                      What Legends Claimed
                    </div>
                    <p className="text-xs leading-relaxed text-[#bcb39d]">
                      {selectedChapter.surfaceMyth}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTrackRegion(selectedChapter.worldId)}
                    className="gold-btn flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Set GPS Waypoint to {getWorldById(selectedChapter.worldId).name}
                  </button>
                </div>

                {/* Right Pieced-Together Fragments */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-[#d4ad5b] uppercase">
                      {selectedChapter.eraTag}
                    </div>
                    <h3 className="font-display mt-0.5 text-xl font-bold text-[#f7ecd5]">
                      {selectedChapter.title}
                    </h3>
                  </div>

                  {/* Deciphered Chapter Synthesis Box */}
                  <div
                    className={`rounded-md border p-3.5 ${
                      selectedChapter.isChapterDeciphered
                        ? 'bg-[#172318] border-[#e2bc6b]/55'
                        : 'bg-[#101511] border-[#c89e4c]/20'
                    }`}
                  >
                    <div className="text-[11px] font-semibold tracking-wider text-[#e2bc6b] uppercase mb-1">
                      {selectedChapter.isChapterDeciphered
                        ? 'Deciphered Historical Truth'
                        : 'Chapter Truth Locked (Find 2 Clues or Clear World)'}
                    </div>
                    <p className="text-xs leading-relaxed text-[#e9dfc8]">
                      {selectedChapter.isChapterDeciphered
                        ? selectedChapter.revelationSummary
                        : 'Collect clues in this realm to contradict the surface legends and reconstruct what truly happened 1,000 years ago.'}
                    </p>
                  </div>

                  {/* 3 Individual Clue Fragments */}
                  <div className="space-y-2.5">
                    {selectedChapter.fragments.map((frag) => (
                      <div
                        key={frag.clueId}
                        className={`rounded-md border p-3.5 ${
                          frag.discovered
                            ? 'bg-[#141e16] border-[#c89e4c]/35'
                            : 'bg-[#0f1410] border-[#c89e4c]/15 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#f5e7c2]">
                            {frag.discovered
                              ? `Fragment #${frag.order} — ${frag.heading}`
                              : `Undiscovered Fragment #${frag.order}`}
                          </span>
                          {frag.discovered ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6be29b]">
                              <Check className="h-3 w-3" />
                              Deciphered
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#9c9480]">
                              <Lock className="h-3 w-3" />
                              Hidden in Realm
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#cfc6b0]">
                          {frag.discovered
                            ? frag.chronicleExcerpt
                            : 'Follow the glowing rune pillars inside this world to recover this ancient inscription.'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </div>

        <div className="mt-5 flex justify-end border-t border-[#c89e4c]/25 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="stone-btn rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            Close Chronicle
          </button>
        </div>
      </div>
    </div>
  );
};
