import React, { useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Flame,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { getVillageNpc } from '../game/immersion';
import { HudSnapshot, NpcId, SideQuestState } from '../game/types';

const ELENA_PORTRAIT_URL = '/src/assets/images/portrait_elena_vance_1795538943716.jpg';

interface NpcDialogueModalProps {
  npcId: NpcId;
  hud: HudSnapshot;
  worldName: string;
  discoveredCluesCount: number;
  sideQuest: SideQuestState;
  onAcceptSideQuest: () => void;
  onCompleteSideQuest: () => void;
  onCompleteTrade: (npcId: NpcId, offerId: string) => { ok: boolean; message: string };
  onClaimVillageQuest: (npcId: NpcId) => { ok: boolean; message: string };
  onClose: () => void;
}

type DialogueTopic = 'quest' | 'trade' | 'lore';

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npcId,
  hud,
  worldName,
  discoveredCluesCount,
  sideQuest,
  onAcceptSideQuest,
  onCompleteSideQuest,
  onCompleteTrade,
  onClaimVillageQuest,
  onClose,
}) => {
  const npc = getVillageNpc(npcId);
  const [topic, setTopic] = useState<DialogueTopic>('quest');
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const isElena = npc.id === 'elena_vance';
  const canTurnInElena =
    sideQuest.accepted && !sideQuest.completed && sideQuest.urnsBroken >= sideQuest.targetUrns;
  const villageQuestDone = hud.completedVillageQuestIds.includes(npc.sideMissionId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="npc-dialogue-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="stone-panel w-full max-w-3xl overflow-hidden rounded-lg grid grid-cols-1 md:grid-cols-[235px_1fr]">
        {/* Left Character Portrait Plate */}
        <div className="relative hidden md:flex flex-col justify-between bg-[#121813] min-h-[410px]">
          {isElena && !portraitFailed ? (
            <img
              src={ELENA_PORTRAIT_URL}
              alt="Dr. Elena Vance at the jungle expedition campfire"
              referrerPolicy="no-referrer"
              onError={() => setPortraitFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${npc.accentHex}30 0%, #101712 72%)`,
              }}
            >
              <div
                className="flex h-24 w-24 items-center justify-center rounded-full border-2 bg-[#162018]"
                style={{ borderColor: npc.accentHex }}
              >
                <User className="h-11 w-11" style={{ color: npc.accentHex }} />
              </div>
              <div className="mt-4 font-display text-lg font-bold text-[#f7ecd5]">
                {npc.name}
              </div>
              <div className="mt-1 text-xs text-[#cfc6b0]">{npc.villageName}</div>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,14,11,0.14) 0%, rgba(10,14,11,0.0) 50%, rgba(10,14,11,0.94) 100%)',
            }}
          />
          <div className="relative z-10 p-3.5">
            <div className="inline-flex items-center gap-1.5 rounded bg-black/60 px-2.5 py-1 text-[11px] font-bold text-[#f6cf74] border border-[#c89e4c]/30">
              <Coins className="h-3.5 w-3.5" />
              <span className="font-mono-num">{hud.relicGold}g</span>
            </div>
          </div>
          <div className="relative z-10 p-4 space-y-0.5">
            <div className="text-[11px] font-semibold" style={{ color: npc.accentHex }}>
              {npc.role}
            </div>
            <div className="text-xs text-[#cfc6b0]">
              {discoveredCluesCount}/18 Solari Fragments Logged
            </div>
          </div>
        </div>

        {/* Right Dialogue, Side Mission & Trading Panel */}
        <div className="p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5eead4]">
                  <Flame className="h-3.5 w-3.5 text-[#f59e0b]" />
                  <span>
                    {npc.villageName} · {worldName}
                  </span>
                </div>
                <h2
                  id="npc-dialogue-title"
                  className="font-display text-2xl font-bold text-[#f7ecd5]"
                >
                  {npc.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Dialogue"
                className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Topic Tabs */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTopic('quest');
                  setFeedback(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  topic === 'quest' ? 'gold-btn' : 'stone-btn'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                Side Mission
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopic('trade');
                  setFeedback(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  topic === 'trade' ? 'gold-btn' : 'stone-btn'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                Relic Trade
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopic('lore');
                  setFeedback(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  topic === 'lore' ? 'gold-btn' : 'stone-btn'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                Village Lore
              </button>
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                  feedback.ok
                    ? 'bg-[#13261a] border-[#4ade80]/55 text-[#bbf7d0]'
                    : 'bg-[#2a1714] border-[#f87171]/55 text-[#fecaca]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Tab Content */}
            <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-4 space-y-4">
              {topic === 'quest' && (
                <>
                  <p className="text-sm leading-relaxed text-[#efe5cd]">“{npc.greeting}”</p>

                  {isElena ? (
                    <div className="rounded-md bg-[#172119] border border-[#c89e4c]/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-[#e2bc6b]">
                          Side Mission: {npc.sideMissionTitle} (+{npc.sideMissionRewardGold}g)
                        </div>
                        <div className="text-xs text-[#cfc6b0]">
                          Shatter sealed terracotta urns (
                          {Math.min(sideQuest.urnsBroken, sideQuest.targetUrns)}/
                          {sideQuest.targetUrns})
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {sideQuest.completed ? (
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#86efac]">
                            <Check className="h-3.5 w-3.5" />
                            Completed
                          </span>
                        ) : canTurnInElena ? (
                          <button
                            type="button"
                            onClick={() => {
                              onCompleteSideQuest();
                              onClose();
                            }}
                            className="gold-btn rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap"
                          >
                            Turn In &amp; Claim Gold
                          </button>
                        ) : !sideQuest.accepted ? (
                          <button
                            type="button"
                            onClick={onAcceptSideQuest}
                            className="gold-btn rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap"
                          >
                            Accept Side Mission
                          </button>
                        ) : (
                          <span className="font-mono-num text-xs font-bold text-[#e2bc6b]">
                            {Math.min(sideQuest.urnsBroken, sideQuest.targetUrns)} /{' '}
                            {sideQuest.targetUrns}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-md bg-[#172119] border border-[#c89e4c]/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 max-w-sm">
                        <div className="text-xs font-bold text-[#e2bc6b]">
                          Village Mission: {npc.sideMissionTitle} (+{npc.sideMissionRewardGold}g)
                        </div>
                        <div className="text-xs text-[#cfc6b0]">{npc.sideMissionSummary}</div>
                      </div>
                      {villageQuestDone ? (
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#86efac]">
                          <Check className="h-3.5 w-3.5" />
                          Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onClaimVillageQuest(npc.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="gold-btn rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap"
                        >
                          Verify &amp; Claim Reward
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {topic === 'trade' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#cfc6b0]">
                      Trade Relic Gold for gear, vehicle upgrades, or Chronicle clues:
                    </span>
                    <span className="font-mono-num font-bold text-[#f6cf74]">
                      Balance: {hud.relicGold}g
                    </span>
                  </div>
                  {npc.trades.map((offer) => {
                    const alreadyOwned =
                      (offer.kind === 'equipment' &&
                        offer.equipmentId &&
                        hud.ownedGear.includes(offer.equipmentId)) ||
                      (offer.kind === 'vehicle_upgrade' &&
                        ((offer.vehicleKind === 'jeep' && hud.jeepUpgraded) ||
                          (offer.vehicleKind === 'boat' && hud.boatUpgraded))) ||
                      (offer.kind === 'clue_unlock' &&
                        offer.clueId &&
                        hud.discoveredClueIds.includes(offer.clueId));
                    return (
                      <div
                        key={offer.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#162018] border border-[#c89e4c]/22 p-3"
                      >
                        <div className="space-y-0.5 max-w-sm">
                          <div className="text-xs font-bold text-[#f7ecd5]">{offer.name}</div>
                          <div className="text-[11px] text-[#bcb39e]">{offer.description}</div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(alreadyOwned)}
                          onClick={() => {
                            const res = onCompleteTrade(npc.id, offer.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                            alreadyOwned ? 'stone-btn opacity-55 cursor-default' : 'gold-btn'
                          }`}
                        >
                          {alreadyOwned ? 'Acquired' : `Buy (${offer.costGold}g)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {topic === 'lore' && (
                <div className="space-y-3 text-sm leading-relaxed text-[#efe5cd]">
                  <p>“{npc.loreDialogue}”</p>
                  <p className="text-xs text-[#cfc6b0] flex items-start gap-2">
                    <Compass className="h-4 w-4 shrink-0 text-[#5eead4] mt-0.5" />
                    <span>
                      Tip: Open Expedition Base Camp (B) to cross-reference ancient diaries on the
                      Mystery Board and locate submerged relics across Emerald Bay and Mystery
                      Island.
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="stone-btn rounded-md px-5 py-2 text-sm font-semibold whitespace-nowrap"
            >
              Continue Expedition
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
