import React, { useState } from 'react';
import {
  Anchor,
  Archive,
  Backpack,
  BookOpen,
  Car,
  Check,
  Coins,
  Compass,
  Lock,
  Map as MapIcon,
  Search,
  Shield,
  Sparkles,
  Tent,
  Users,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  evaluateSecretEnding,
  MYSTERY_CASES,
  UNDERWATER_ARTIFACT_SITES,
  verifyMysteryDeduction,
} from '../game/immersion';
import { getSquadCharacter } from '../game/multiplayer';
import { OPEN_WORLD_LOCATIONS } from '../game/openWorld';
import { EquipmentId, GpsWaypoint, HudSnapshot } from '../game/types';
import { getWorldById } from '../game/worlds';

export type BaseCampTab =
  | 'overview'
  | 'mysteries'
  | 'equipment'
  | 'vehicles'
  | 'vault'
  | 'ending';

interface BaseCampModalProps {
  hud: HudSnapshot;
  initialTab?: BaseCampTab;
  onBuyOrEquipGear: (gearId: EquipmentId) => { ok: boolean; message: string };
  onStoreArtifacts: () => { stored: number; goldEarned: number };
  onUpgradeVehicle: (kind: 'jeep' | 'boat') => { ok: boolean; message: string };
  onRecallVehicles: () => void;
  onSolveMystery: (caseId: string) => { ok: boolean; message: string };
  onTrackWaypoint: (wp: GpsWaypoint) => void;
  onOpenWorldMap: () => void;
  onOpenChronicle: () => void;
  onOpenSquad: () => void;
  onClose: () => void;
}

export const BaseCampModal: React.FC<BaseCampModalProps> = ({
  hud,
  initialTab = 'overview',
  onBuyOrEquipGear,
  onStoreArtifacts,
  onUpgradeVehicle,
  onRecallVehicles,
  onSolveMystery,
  onTrackWaypoint,
  onOpenWorldMap,
  onOpenChronicle,
  onOpenSquad,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<BaseCampTab>(initialTab);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(MYSTERY_CASES[0].id);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const activeRole = getSquadCharacter(hud.selectedRole);
  const secretProgress = evaluateSecretEnding({
    collectedArtifactIds: hud.collectedArtifactIds,
    solvedMysteryIds: hud.solvedMysteryIds,
    discoveredClueIds: hud.discoveredClueIds,
    completedWorldIds: hud.completedWorldIds,
    twistRevealed: hud.twistRevealed,
  });

  const activeCase = MYSTERY_CASES.find((c) => c.id === selectedCaseId) ?? MYSTERY_CASES[0];
  const isCaseSolved = hud.solvedMysteryIds.includes(activeCase.id);

  const toggleLead = (leadId: string) => {
    setFeedback(null);
    setSelectedLeadIds((prev) => {
      if (prev.includes(leadId)) return prev.filter((id) => id !== leadId);
      if (prev.length >= 2) return [prev[1], leadId];
      return [...prev, leadId];
    });
  };

  const handleTriangulate = () => {
    const check = verifyMysteryDeduction(activeCase.id, selectedLeadIds);
    if (!check.solved) {
      setFeedback({ ok: false, text: check.feedback });
      return;
    }
    const res = onSolveMystery(activeCase.id);
    setFeedback({ ok: res.ok, text: res.message || check.feedback });
    setSelectedLeadIds([]);
  };

  const unstoredCount = hud.collectedArtifactIds.filter(
    (id) => !hud.storedArtifactIds.includes(id)
  ).length;

  const tabs: Array<{ id: BaseCampTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Camp Overview', icon: <Tent className="h-3.5 w-3.5" /> },
    { id: 'mysteries', label: 'Mystery Board', icon: <Search className="h-3.5 w-3.5" /> },
    { id: 'equipment', label: 'Equipment', icon: <Backpack className="h-3.5 w-3.5" /> },
    { id: 'vehicles', label: 'Vehicles', icon: <Car className="h-3.5 w-3.5" /> },
    { id: 'vault', label: 'Artifact Vault', icon: <Archive className="h-3.5 w-3.5" /> },
    { id: 'ending', label: 'Secret Ending', icon: <Sparkles className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="basecamp-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4"
    >
      <div className="stone-panel flex max-h-[92vh] w-full max-w-5xl flex-col rounded-lg p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#d4ad5b] uppercase">
              <Tent className="h-3.5 w-3.5 text-[#5eead4]" />
              Expedition Command Headquarters · {hud.worldName}
            </div>
            <h2 id="basecamp-title" className="font-display mt-0.5 text-2xl font-bold text-[#f7ecd5]">
              Expedition Base Camp
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-md bg-[#121a13] border border-[#c89e4c]/35 px-3 py-1.5 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#b7ae98]">
                Relic Gold
              </div>
              <div className="font-mono-num flex items-center justify-end gap-1 text-sm font-bold text-[#f6cf74]">
                <Coins className="h-3.5 w-3.5" />
                {hud.relicGold}g
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Expedition Base Camp"
              className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-2" role="tablist" aria-label="Base Camp Sections">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(t.id);
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'gold-btn' : 'stone-btn text-[#ddd3bc]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`mt-3 rounded-md border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.ok
                ? 'bg-[#13261a] border-[#4ade80]/55 text-[#bbf7d0]'
                : 'bg-[#2a1714] border-[#f87171]/55 text-[#fecaca]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Scrollable Tab Body */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {/* 1. OVERVIEW & EXPEDITION PLANNER */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#b7ae98]">Clues</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-[#f7ecd5]">
                      {hud.discoveredClueIds.length}/18
                    </div>
                  </div>
                  <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#b7ae98]">Mysteries</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-[#f6cf74]">
                      {hud.solvedMysteryIds.length}/{MYSTERY_CASES.length}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#b7ae98]">Relics</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-[#5eead4]">
                      {hud.collectedArtifactIds.length}/{UNDERWATER_ARTIFACT_SITES.length}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#b7ae98]">Landmarks</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-[#86efac]">
                      {hud.discoveredLocationIds.length}/{OPEN_WORLD_LOCATIONS.length}
                    </div>
                  </div>
                </div>

                <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#f4e5c3]">
                      Plan Your Next Expedition
                    </h3>
                    <span className="text-xs text-[#67e8a2] font-semibold">
                      Active Role: {activeRole.name} ({activeRole.roleTitle})
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#cfc6b0]">
                    Use Base Camp to connect ancient diaries on the Mystery Board, outfit diving or climbing gear, tune your Overland 4×4 Jeep &amp; Expedition Boat, and archive submerged artifacts to awaken the Seventh Seal.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('mysteries')}
                      className="gold-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold"
                    >
                      <Search className="h-3.5 w-3.5" />
                      Open Mystery Board
                    </button>
                    <button
                      type="button"
                      onClick={onOpenWorldMap}
                      className="stone-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      Open World Map (M)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenChronicle}
                      className="stone-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Chronicle (J)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenSquad}
                      className="stone-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                    >
                      <Users className="h-3.5 w-3.5" />
                      6-Player Squad (U)
                    </button>
                  </div>
                </div>

                {/* Active Dynamic World Event */}
                <div className="rounded-md bg-[#151f16] border border-[#e2bc6b]/35 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#f6cf74]">
                      Live Open-World Signal
                    </span>
                    {hud.activeWorldEvent && (
                      <span className="font-mono-num text-xs font-semibold text-[#5eead4]">
                        {Math.ceil(hud.activeWorldEvent.remainingSec)}s remaining
                      </span>
                    )}
                  </div>
                  {hud.activeWorldEvent ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 max-w-md">
                        <div className="text-sm font-bold text-[#fff4d4]">
                          {hud.activeWorldEvent.title} (+{hud.activeWorldEvent.rewardGold}g)
                        </div>
                        <p className="text-xs text-[#cfc6b0]">{hud.activeWorldEvent.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!hud.activeWorldEvent) return;
                          onTrackWaypoint({
                            id: hud.activeWorldEvent.id,
                            label: hud.activeWorldEvent.title,
                            regionId: hud.activeWorldEvent.regionId,
                            x: hud.activeWorldEvent.x,
                            z: hud.activeWorldEvent.z,
                            kind: 'event',
                          });
                          onClose();
                        }}
                        className="gold-btn flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Track Event on GPS
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#b7ae98]">
                      No live world event signal right now. Explore the roads and coastline—golden Solari surges trigger periodically across all six regions.
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column: Completed Regions & Quick Expedition Routes */}
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#e2bc6b]">
                    Regional Temple Relics ({hud.completedWorldIds.length}/6)
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        'dark_jungle',
                        'lost_desert',
                        'mystery_island',
                        'forgotten_city',
                        'frozen_mountain',
                        'treasure_kingdom',
                      ] as const
                    ).map((wid) => {
                      const world = getWorldById(wid);
                      const done = hud.completedWorldIds.includes(wid);
                      return (
                        <div
                          key={wid}
                          className="flex items-center justify-between rounded bg-[#162018] px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-[#f3e8d0]">{world.name}</div>
                            <div className="text-[11px] text-[#b4ab96]">{world.relicName}</div>
                          </div>
                          {done ? (
                            <span className="flex items-center gap-1 font-semibold text-[#67e8a2]">
                              <Check className="h-3.5 w-3.5" />
                              Claimed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onTrackWaypoint({
                                  id: `camp_plan_${wid}`,
                                  label: `${world.name} Temple`,
                                  regionId: wid,
                                  x: world.templeX,
                                  z: world.templeZ,
                                  kind: 'temple',
                                });
                                onClose();
                              }}
                              className="stone-btn rounded px-2.5 py-1 text-[11px] font-semibold"
                            >
                              Track GPS
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. MYSTERY-DRIVEN CLUE DEDUCTION BOARD */}
          {activeTab === 'mysteries' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#d4ad5b]">
                  Expedition Mystery Dossiers
                </div>
                {MYSTERY_CASES.map((mc) => {
                  const solved = hud.solvedMysteryIds.includes(mc.id);
                  const selected = mc.id === activeCase.id;
                  return (
                    <button
                      key={mc.id}
                      type="button"
                      onClick={() => {
                        setSelectedCaseId(mc.id);
                        setSelectedLeadIds([]);
                        setFeedback(null);
                      }}
                      className={`w-full rounded-md border p-3 text-left transition-colors ${
                        selected
                          ? 'bg-[#1c281c] border-[#e2bc6b]'
                          : 'bg-[#111812] border-[#c89e4c]/22 hover:border-[#c89e4c]/55'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#f7ecd5]">{mc.title}</span>
                        {solved ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#67e8a2]">
                            <Check className="h-3 w-3" />
                            Solved
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-[#f6cf74]">
                            +{mc.rewardGold}g
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#b9b09a]">{mc.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-8 rounded-md bg-[#111812] border border-[#c89e4c]/30 p-4 sm:p-5 space-y-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5eead4]">
                    Ancient Diary &amp; Inscription Cross-Reference
                  </div>
                  <h3 className="font-display mt-0.5 text-xl font-bold text-[#f7ecd5]">
                    {activeCase.title}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-md bg-[#172017] border border-[#c89e4c]/25 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#e2bc6b]">
                      Expedition Diary Excerpt
                    </div>
                    <p className="mt-1 text-xs italic leading-relaxed text-[#e8dec7]">
                      {activeCase.diaryExcerpt}
                    </p>
                  </div>
                  <div className="rounded-md bg-[#172017] border border-[#5eead4]/25 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#5eead4]">
                      Ancient Stone Inscription
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#e8dec7]">
                      {activeCase.ancientInscription}
                    </p>
                  </div>
                </div>

                {isCaseSolved ? (
                  <div className="rounded-md bg-[#14261a] border border-[#4ade80]/50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#86efac]">
                      <Check className="h-4 w-4" />
                      Coordinates Decoded: {activeCase.unlockedLocationName}
                    </div>
                    <p className="text-xs leading-relaxed text-[#dff5e6]">
                      {activeCase.revelationText}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onTrackWaypoint({
                          id: `mystery_wp_${activeCase.id}`,
                          label: activeCase.unlockedLocationName,
                          regionId: activeCase.targetRegionId,
                          x: activeCase.targetX,
                          z: activeCase.targetZ,
                          kind: activeCase.targetKind,
                        });
                        onClose();
                      }}
                      className="gold-btn flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Set GPS Waypoint to Decoded Site
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#f0e5cc]">
                        Select the 2 matching field records to triangulate the hidden treasure site:
                      </span>
                      <span className="font-mono-num text-xs text-[#e2bc6b]">
                        {selectedLeadIds.length}/2 selected
                      </span>
                    </div>
                    <div className="space-y-2">
                      {activeCase.leads.map((lead) => {
                        const chosen = selectedLeadIds.includes(lead.id);
                        return (
                          <button
                            key={lead.id}
                            type="button"
                            onClick={() => toggleLead(lead.id)}
                            aria-pressed={chosen}
                            className={`w-full rounded-md border p-3 text-left transition-colors ${
                              chosen
                                ? 'bg-[#1f2d1e] border-[#f6cf74] text-[#fff6dc]'
                                : 'bg-[#151c16] border-[#c89e4c]/22 text-[#d8cfb9] hover:border-[#c89e4c]/55'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold">{lead.sourceLabel}</span>
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#e2bc6b]">
                                {chosen ? 'Linked' : 'Select Lead'}
                              </span>
                            </div>
                            <p className="mt-1 text-xs opacity-90">{lead.excerpt}</p>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleTriangulate}
                        className="gold-btn flex items-center gap-1.5 rounded-md px-5 py-2.5 text-xs font-bold"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Triangulate Coordinates
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. EXPEDITION EQUIPMENT */}
          {activeTab === 'equipment' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {EQUIPMENT_CATALOG.map((item) => {
                const owned = hud.ownedGear.includes(item.id);
                const equipped = hud.equippedGear === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-md border p-4 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'bg-[#192519] border-[#e2bc6b]'
                        : 'bg-[#111812] border-[#c89e4c]/25'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-bold text-[#f7ecd5]">
                          {item.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[#5eead4]">
                          {item.tagline}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#cfc6b0]">{item.description}</p>
                      <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#e2bc6b]">
                        <span>Oxygen ×{item.oxygenMult.toFixed(1)}</span>
                        <span>·</span>
                        <span>Attack ×{item.attackBonus.toFixed(2)}</span>
                        <span>·</span>
                        <span>Swim ×{item.swimSpeedMult.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#c89e4c]/20 pt-3">
                      <span className="font-mono-num text-xs font-bold text-[#f6cf74]">
                        {owned ? 'Owned' : `${item.costGold}g`}
                      </span>
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => {
                          const res = onBuyOrEquipGear(item.id);
                          setFeedback({ ok: res.ok, text: res.message });
                        }}
                        className={`rounded-md px-4 py-1.5 text-xs font-bold ${
                          equipped
                            ? 'stone-btn opacity-65 cursor-default'
                            : 'gold-btn'
                        }`}
                      >
                        {equipped ? 'Equipped' : owned ? 'Equip Kit' : `Acquire (${item.costGold}g)`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. VEHICLE PREPARATION BAY */}
          {activeTab === 'vehicles' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md bg-[#111812] border border-[#c89e4c]/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Car className="h-5 w-5 text-[#e2bc6b]" />
                      <h3 className="font-display text-base font-bold text-[#f7ecd5]">
                        Overland 4×4 Jeep
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#67e8a2]">
                      {hud.jeepUpgraded ? 'Turbo Tuned (+25%)' : 'Standard Spec'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#cfc6b0]">
                    Four-seat expedition off-roader engineered for long jungle highways, desert sand dunes, and mountain passes.
                  </p>
                  <div className="text-[11px] font-mono-num text-[#b7ae98]">
                    Current GPS: ({Math.round(hud.jeepPos.x)}, {Math.round(hud.jeepPos.z)})
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={hud.jeepUpgraded}
                      onClick={() => {
                        const res = onUpgradeVehicle('jeep');
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className={`rounded-md px-3.5 py-2 text-xs font-bold ${
                        hud.jeepUpgraded ? 'stone-btn opacity-65 cursor-default' : 'gold-btn'
                      }`}
                    >
                      {hud.jeepUpgraded ? 'Turbo Upgrade Installed' : 'Install 4×4 Turbo (85g)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTrackWaypoint({
                          id: 'wp_camp_jeep',
                          label: 'Overland 4x4 Jeep',
                          regionId: hud.worldId,
                          x: hud.jeepPos.x,
                          z: hud.jeepPos.z,
                          kind: 'vehicle',
                        });
                        onClose();
                      }}
                      className="stone-btn rounded-md px-3 py-2 text-xs font-semibold"
                    >
                      Track Jeep
                    </button>
                  </div>
                </div>

                <div className="rounded-md bg-[#111812] border border-[#c89e4c]/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Anchor className="h-5 w-5 text-[#38bdf8]" />
                      <h3 className="font-display text-base font-bold text-[#f7ecd5]">
                        Expedition Motor Boat
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#5eead4]">
                      {hud.boatUpgraded ? 'Twin-Prop (+25%)' : 'Standard Outboard'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#cfc6b0]">
                    Six-seat coastal vessel moored at Emerald Cove Pier for open-ocean voyages to Mystery Island and deep-water dive sites.
                  </p>
                  <div className="text-[11px] font-mono-num text-[#b7ae98]">
                    Current GPS: ({Math.round(hud.boatPos.x)}, {Math.round(hud.boatPos.z)})
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={hud.boatUpgraded}
                      onClick={() => {
                        const res = onUpgradeVehicle('boat');
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className={`rounded-md px-3.5 py-2 text-xs font-bold ${
                        hud.boatUpgraded ? 'stone-btn opacity-65 cursor-default' : 'gold-btn'
                      }`}
                    >
                      {hud.boatUpgraded ? 'Twin-Prop Installed' : 'Install Twin-Prop (80g)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTrackWaypoint({
                          id: 'wp_camp_boat',
                          label: 'Expedition Motor Boat',
                          regionId: hud.worldId,
                          x: hud.boatPos.x,
                          z: hud.boatPos.z,
                          kind: 'vehicle',
                        });
                        onClose();
                      }}
                      className="stone-btn rounded-md px-3 py-2 text-xs font-semibold"
                    >
                      Track Boat
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-md bg-[#162017] border border-[#c89e4c]/25 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#f7ecd5]">
                    Base Camp Staging Recovery
                  </div>
                  <p className="text-xs text-[#cfc6b0]">
                    Return the Overland 4×4 Jeep to Base Camp Trailhead and re-moor the Expedition Boat at Emerald Cove Pier.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRecallVehicles();
                    setFeedback({
                      ok: true,
                      text: 'Vehicles prepped and staged at Jungle Base Camp & Emerald Cove Pier.',
                    });
                  }}
                  className="gold-btn rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap"
                >
                  Prep &amp; Recall to Staging Bays
                </button>
              </div>
            </div>
          )}

          {/* 5. SUBMERGED ARTIFACT VAULT */}
          {activeTab === 'vault' && (
            <div className="space-y-4">
              <div className="rounded-md bg-[#152018] border border-[#5eead4]/35 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#f7ecd5]">
                    Underwater Solari Artifact Vault ({hud.storedArtifactIds.length}/
                    {UNDERWATER_ARTIFACT_SITES.length} Archived)
                  </div>
                  <p className="text-xs text-[#cfc6b0]">
                    Swim over sunken sites and press <strong>F</strong> to dive underwater, collect submerged artifacts with <strong>E</strong>, then deposit them here for bonus Relic Gold.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={unstoredCount === 0}
                  onClick={() => {
                    const res = onStoreArtifacts();
                    if (res.stored > 0) {
                      setFeedback({
                        ok: true,
                        text: `Archived ${res.stored} underwater artifact(s) into the Base Camp Vault (+${res.goldEarned}g)!`,
                      });
                    }
                  }}
                  className={`rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap ${
                    unstoredCount > 0 ? 'gold-btn' : 'stone-btn opacity-55 cursor-not-allowed'
                  }`}
                >
                  {unstoredCount > 0
                    ? `Deposit ${unstoredCount} Artifact(s) (+${unstoredCount * 35}g)`
                    : 'All Collected Artifacts Archived'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {UNDERWATER_ARTIFACT_SITES.map((art) => {
                  const collected = hud.collectedArtifactIds.includes(art.id);
                  const stored = hud.storedArtifactIds.includes(art.id);
                  return (
                    <div
                      key={art.id}
                      className={`rounded-md border p-4 flex flex-col justify-between gap-3 ${
                        stored
                          ? 'bg-[#16241b] border-[#4ade80]/50'
                          : collected
                          ? 'bg-[#1a2216] border-[#e2bc6b]/60'
                          : 'bg-[#111812] border-[#c89e4c]/22'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5eead4]">
                            {art.siteTitle}
                          </span>
                          <span className="text-[11px] font-bold text-[#f6cf74]">
                            {stored ? 'Archived' : collected ? 'In Pack' : 'Submerged'}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-[#f7ecd5]">
                          {art.name}
                        </h4>
                        <p className="text-xs leading-relaxed text-[#cfc6b0]">{art.loreNote}</p>
                      </div>
                      {!collected && (
                        <button
                          type="button"
                          onClick={() => {
                            onTrackWaypoint({
                              id: `art_wp_${art.id}`,
                              label: `${art.siteTitle} (Dive with F)`,
                              regionId: art.regionId,
                              x: art.x,
                              z: art.z,
                              kind: 'underwater',
                            });
                            onClose();
                          }}
                          className="stone-btn flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold"
                        >
                          <Compass className="h-3.5 w-3.5 text-[#5eead4]" />
                          Set Dive GPS ({art.x}, {art.z})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. HIDDEN SECRET ENDING */}
          {activeTab === 'ending' && (
            <div className="space-y-4">
              {secretProgress.unlocked ? (
                <div className="space-y-4">
                  <div className="relative h-52 sm:h-60 w-full overflow-hidden rounded-md border border-[#e2bc6b]/60">
                    <img
                      src={secretProgress.artworkPath}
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
                      <div className="text-xs font-bold uppercase tracking-widest text-[#5eead4]">
                        {secretProgress.subheadline}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-[#fff4d4]">
                        {secretProgress.headline}
                      </h3>
                    </div>
                  </div>
                  <div className="space-y-2.5 text-sm leading-relaxed text-[#e6dcc6]">
                    {secretProgress.epilogueParagraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="rounded-md bg-[#111812] border border-[#e2bc6b]/35 p-4 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#f6cf74]">
                      New Solari Legacy Achieved
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#efe5cd]">
                      {secretProgress.legacyBullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#67e8a2]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="rounded-md bg-[#111812] border border-[#c89e4c]/30 p-6 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e2bc6b]/50 bg-[#192317]">
                    <Lock className="h-5 w-5 text-[#f6cf74]" />
                  </div>
                  <div className="space-y-1.5 max-w-xl mx-auto">
                    <div className="text-xs font-bold uppercase tracking-widest text-[#d4ad5b]">
                      Hidden Secret Ending · Locked
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#f7ecd5]">
                      {secretProgress.headline}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#cfc6b0]">
                      Recover all <strong>3 Underwater Artifacts</strong> and solve at least{' '}
                      <strong>2 Mystery Board cases</strong> (or reveal the Last King’s Twist with 2 artifacts &amp; 9 clues) to awaken the true hidden ending of New Solari.
                    </p>
                  </div>
                  <div className="mx-auto grid max-w-xl grid-cols-3 gap-3 text-left">
                    <div className="rounded bg-[#172017] border border-[#c89e4c]/25 p-3">
                      <div className="text-[10px] uppercase text-[#b7ae98]">Underwater Artifacts</div>
                      <div className="font-mono-num mt-1 text-base font-bold text-[#5eead4]">
                        {secretProgress.artifactsCollected}/{secretProgress.artifactsRequired}
                      </div>
                    </div>
                    <div className="rounded bg-[#172017] border border-[#c89e4c]/25 p-3">
                      <div className="text-[10px] uppercase text-[#b7ae98]">Mysteries Solved</div>
                      <div className="font-mono-num mt-1 text-base font-bold text-[#f6cf74]">
                        {secretProgress.mysteriesSolved}/{secretProgress.mysteriesRequired}
                      </div>
                    </div>
                    <div className="rounded bg-[#172017] border border-[#c89e4c]/25 p-3">
                      <div className="text-[10px] uppercase text-[#b7ae98]">Chronicle Clues</div>
                      <div className="font-mono-num mt-1 text-base font-bold text-[#86efac]">
                        {secretProgress.cluesFound}/{secretProgress.cluesRequired}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-[#c89e4c]/25 pt-3.5">
          <div className="flex items-center gap-2 text-xs text-[#b7ae98]">
            <Shield className="h-3.5 w-3.5 text-[#e2bc6b]" />
            <span>Press B anytime to access Expedition Base Camp HQ</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="stone-btn rounded-md px-5 py-2 text-xs font-semibold whitespace-nowrap"
          >
            Return to Expedition
          </button>
        </div>
      </div>
    </div>
  );
};
