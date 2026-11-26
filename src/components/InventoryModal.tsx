import React, { useState } from 'react';
import { Check, Compass, Key, Save, ScrollText, Sparkles, X } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  onSaveProgress: () => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onSaveProgress,
  onClose,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);

  const clues = hud.inventory.filter((i) => i.category === 'clue');
  const keysAndTreasures = hud.inventory.filter(
    (i) => i.category === 'key' || i.category === 'treasure'
  );
  const gear = hud.inventory.filter((i) => i.category === 'gear');

  const handleSave = () => {
    onSaveProgress();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="stone-panel flex max-h-[88vh] w-full max-w-3xl flex-col rounded-lg p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-4">
          <div>
            <h2 id="inventory-title" className="font-display text-2xl font-bold text-[#f7ecd5]">
              Expedition Pack &amp; Journal
            </h2>
            <p className="mt-1 text-sm text-[#c8bea6]">
              World 0{hud.worldOrder} · {hud.worldName} · {hud.collectedClueIds.length}/3 Ancient Clues · Health {hud.health}/{hud.maxHealth}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inventory"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-6 overflow-y-auto pr-1">
          {/* Ancient Clues Section */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-[#e2bc6b] uppercase">
              <ScrollText className="h-4 w-4" />
              Ancient Clues ({clues.length}/3)
            </h3>
            {clues.length === 0 ? (
              <p className="text-sm text-[#9c9480]">
                No ancient clues collected yet. Follow the glowing light pillars across {hud.worldName}.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {clues.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md bg-[#131c14] border border-[#c89e4c]/25 p-3.5"
                  >
                    <div className="text-sm font-semibold text-[#f7ecd5]">{item.name}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#cfc6b0]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Keys & Treasures */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-[#e2bc6b] uppercase">
              <Key className="h-4 w-4" />
              Keys &amp; Relics ({keysAndTreasures.length})
            </h3>
            {keysAndTreasures.length === 0 ? (
              <p className="text-sm text-[#9c9480]">
                Solve the Hidden Temple Seal puzzle to unlock the stone doors and claim the Treasure Chamber relic.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {keysAndTreasures.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md bg-[#182115] border border-[#e2bc6b]/45 p-3.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#f9e5a8]">
                      <Sparkles className="h-3.5 w-3.5 text-[#e2bc6b]" />
                      {item.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#d4cbb5]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Explorer Equipment */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-[#d4ad5b] uppercase">
              <Compass className="h-4 w-4" />
              Exploration Equipment
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {gear.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md bg-[#111812] border border-[#c89e4c]/18 p-3.5"
                >
                  <div className="text-sm font-semibold text-[#efe6d0]">{item.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#bab19c]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#c89e4c]/25 pt-4">
          <button
            type="button"
            onClick={handleSave}
            className="stone-btn flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4 text-[#58c483]" />
                Progress Saved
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
            onClick={onClose}
            className="gold-btn rounded-md px-6 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            Return to Expedition
          </button>
        </div>
      </div>
    </div>
  );
};
