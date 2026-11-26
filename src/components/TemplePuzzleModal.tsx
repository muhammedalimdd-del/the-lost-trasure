import React, { useState } from 'react';
import { Check, LockOpen, RotateCw, X } from 'lucide-react';
import { PuzzleGlyphId, WorldId } from '../game/types';
import { getWorldById } from '../game/worlds';
import { validateTemplePuzzle } from '../game/rules';

interface TemplePuzzleModalProps {
  worldId: WorldId;
  collectedClueIds: string[];
  onRingTurn?: () => void;
  onWrongAttempt?: () => void;
  onSolved: () => void;
  onClose: () => void;
}

const GLYPHS: Array<{ id: PuzzleGlyphId; label: string }> = [
  { id: 'sun', label: 'Golden Sun' },
  { id: 'serpent', label: 'Jungle Serpent' },
  { id: 'crown', label: 'Sovereign Crown' },
  { id: 'lotus', label: 'Sacred Lotus' },
  { id: 'moon', label: 'Crescent Moon' },
  { id: 'flame', label: 'Temple Flame' },
];

const GlyphIcon: React.FC<{ id: PuzzleGlyphId; className?: string }> = ({ id, className = 'h-7 w-7' }) => {
  switch (id) {
    case 'sun':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="6" fill="#e6be6a" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="16"
              y1="4"
              x2="16"
              y2="8"
              stroke="#e6be6a"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${deg} 16 16)`}
            />
          ))}
        </svg>
      );
    case 'serpent':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M8 25 C8 19, 24 19, 24 13 C24 8, 12 7, 13 12 C14 15, 20 14, 21 9"
            fill="none"
            stroke="#7be0a7"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="21.5" cy="8.5" r="2.2" fill="#7be0a7" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 23 L7 10 L13 16 L16 8 L19 16 L25 10 L27 23 Z"
            fill="#e6be6a"
            stroke="#593f10"
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 6 C12 12, 12 20, 16 24 C20 20, 20 12, 16 6 Z" fill="#d9a5c7" />
          <path d="M16 24 C10 22, 6 16, 7 11 C11 13, 14 18, 16 24 Z" fill="#c28ab0" />
          <path d="M16 24 C22 22, 26 16, 25 11 C21 13, 18 18, 16 24 Z" fill="#c28ab0" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M21 7 A10 10 0 1 0 25 22 A8 8 0 1 1 21 7 Z"
            fill="#9ec7dc"
          />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M16 5 C21 12, 24 16, 22 22 C20 26, 12 26, 10 22 C8 17, 13 13, 16 5 Z"
            fill="#e5884a"
          />
        </svg>
      );
  }
};

export const TemplePuzzleModal: React.FC<TemplePuzzleModalProps> = ({
  worldId,
  collectedClueIds,
  onRingTurn,
  onWrongAttempt,
  onSolved,
  onClose,
}) => {
  const world = getWorldById(worldId);
  const [rings, setRings] = useState<[number, number, number]>([3, 4, 5]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const cycleRing = (index: 0 | 1 | 2) => {
    setFeedback(null);
    onRingTurn?.();
    setRings((prev) => {
      const next: [number, number, number] = [...prev];
      next[index] = (next[index] + 1) % GLYPHS.length;
      return next;
    });
  };

  const handleSubmit = () => {
    const selection: [PuzzleGlyphId, PuzzleGlyphId, PuzzleGlyphId] = [
      GLYPHS[rings[0]].id,
      GLYPHS[rings[1]].id,
      GLYPHS[rings[2]].id,
    ];
    if (validateTemplePuzzle(selection, worldId)) {
      onSolved();
    } else {
      onWrongAttempt?.();
      setFeedback('The stone monolith trembles, but the three ancient rings do not align. Check your collected clues.');
    }
  };

  const ringLabels = ['Outer Seal Ring', 'Middle Seal Ring', 'Inner Seal Ring'] as const;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="puzzle-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="stone-panel w-full max-w-2xl rounded-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-4">
          <div>
            <h2 id="puzzle-title" className="font-display text-2xl font-bold text-[#f7ecd5]">
              Ancient Temple Seal Puzzle
            </h2>
            <p className="mt-1 text-sm text-[#c8bea6]">
              Rotate the three carved rings to match the three clues discovered across {world.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Temple Puzzle"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Three Interactive Carved Stone Rings */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([0, 1, 2] as const).map((idx) => {
            const glyph = GLYPHS[rings[idx]];
            return (
              <button
                key={ringLabels[idx]}
                type="button"
                onClick={() => cycleRing(idx)}
                className="stone-btn flex flex-col items-center gap-3 rounded-md p-4 text-center"
              >
                <span className="text-xs font-semibold tracking-wider text-[#d4ad5b] uppercase">
                  {ringLabels[idx]}
                </span>
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#c89e4c]/55 bg-[#121913]">
                  <GlyphIcon id={glyph.id} className="h-9 w-9" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#f7ecd5]">{glyph.label}</div>
                  <div className="flex items-center justify-center gap-1 text-xs text-[#b7ad96]">
                    <RotateCw className="h-3 w-3" />
                    Rotate Ring
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Deciphered Clues Reference */}
        <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#d4ad5b] uppercase tracking-wider">
            <span>Deciphered Clue Inscriptions</span>
            <span className="font-mono-num">{collectedClueIds.length}/3 Discovered</span>
          </div>
          <div className="space-y-1.5 text-xs">
            {world.clues.map((clue) => {
              const found = collectedClueIds.includes(clue.id);
              return (
                <div
                  key={clue.id}
                  className={`flex items-start gap-2 ${found ? 'text-[#e9dfc8]' : 'text-[#7e796a]'}`}
                >
                  <span className="mt-0.5 text-[#d4ad5b]">
                    {found ? <Check className="h-3.5 w-3.5 text-[#58c483]" /> : '•'}
                  </span>
                  <span>
                    {found
                      ? `${clue.hint} — "${clue.inscription}"`
                      : `Undiscovered Clue (${clue.locationName})`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {feedback && (
          <p role="alert" className="text-sm font-medium text-[#ef8f7c]">
            {feedback}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="stone-btn rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            Step Back
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="gold-btn flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            <LockOpen className="h-4 w-4" />
            Unseal Temple Doors
          </button>
        </div>
      </div>
    </div>
  );
};
