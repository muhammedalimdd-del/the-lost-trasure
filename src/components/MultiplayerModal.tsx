import React from 'react';
import { Check, Radio, Shield, Sparkles, Users, X } from 'lucide-react';
import {
  COOP_ARCHITECTURE_MILESTONES,
  MAX_COOP_PLAYERS,
  SQUAD_CHARACTERS,
  TEAM_MISSIONS,
  TEAM_PING_PRESETS,
} from '../game/multiplayer';
import { SquadRoleId, TeamPingKind } from '../game/types';

interface MultiplayerModalProps {
  selectedRole: SquadRoleId;
  onSelectRole: (roleId: SquadRoleId) => void;
  onTriggerPing?: (kind: TeamPingKind) => void;
  isInGame?: boolean;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  selectedRole,
  onSelectRole,
  onTriggerPing,
  isInGame = false,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="multiplayer-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-4"
    >
      <div className="stone-panel flex max-h-[92vh] w-full max-w-4xl flex-col rounded-lg p-5 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-3.5">
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#d4ad5b] uppercase">
              6-Explorer Cooperative Expedition System · Live Roles &amp; Pings
            </div>
            <h2 id="multiplayer-title" className="font-display mt-0.5 text-2xl font-bold text-[#f7ecd5]">
              {MAX_COOP_PLAYERS}-Player Squad &amp; Co-op Roles
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Squad and Co-op Panel"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-5 pr-1">
          {/* Playable 6-Role Selector (Active Now!) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold tracking-wider text-[#e2bc6b] uppercase flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Choose Your Active Explorer Role (Instant Gameplay Perks)
              </h3>
              <span className="text-xs text-[#67e8a2] font-semibold">
                Works Live in Solo &amp; Future Online Co-op
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {SQUAD_CHARACTERS.map((char) => {
                const active = selectedRole === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectRole(char.id)}
                    aria-pressed={active}
                    className={`rounded-md border p-3.5 text-left transition-colors flex flex-col justify-between gap-2 ${
                      active
                        ? 'bg-[#1a281b] border-[#f6cf74]'
                        : 'bg-[#111812] border-[#c89e4c]/22 hover:border-[#c89e4c]/55'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f7ecd5]">
                          {char.name}
                        </span>
                        {active && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#67e8a2]">
                            <Check className="h-3 w-3" />
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold" style={{ color: char.accentHex }}>
                        {char.roleTitle} · {char.abilityName}
                      </div>
                      <p className="text-xs leading-relaxed text-[#cfc6b0]">
                        {char.abilityDescription}
                      </p>
                    </div>
                    <div className="text-[10px] text-[#a9a08a] border-t border-[#c89e4c]/15 pt-1.5">
                      Co-op Synergy: {char.coopSynergy}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick-Comms Map Pings */}
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/25 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5eead4]">
                <Radio className="h-3.5 w-3.5" />
                Team Quick-Comms Map Pings (Hotkeys 1–4)
              </div>
              <span className="text-[11px] text-[#b7ae98]">
                Drops a live marker on your Compass &amp; Open-World Map
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(TEAM_PING_PRESETS) as TeamPingKind[]).map((kind) => {
                const preset = TEAM_PING_PRESETS[kind];
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={!isInGame || !onTriggerPing}
                    onClick={() => {
                      if (onTriggerPing) {
                        onTriggerPing(kind);
                        onClose();
                      }
                    }}
                    className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      isInGame && onTriggerPing
                        ? 'stone-btn hover:border-[#f6cf74]/60'
                        : 'stone-btn opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span style={{ color: preset.color }}>{preset.label}</span>
                      <span className="font-mono-num text-[10px] text-[#c8bea6]">
                        [{preset.keyLabel}]
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Team Missions */}
          <div className="space-y-2">
            <h3 className="font-display text-xs font-bold tracking-wider text-[#e2bc6b] uppercase flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              Cooperative Team Missions
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {TEAM_MISSIONS.map((tm) => (
                <div
                  key={tm.id}
                  className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#f7ecd5]">{tm.title}</span>
                    <span className="font-mono-num text-[11px] font-bold text-[#f6cf74]">
                      +{tm.rewardGold}g
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#cfc6b0]">{tm.objective}</p>
                  <div className="text-[10px] text-[#5eead4]">{tm.coopMechanism}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Honest Online Networking Policy */}
          <div className="space-y-2.5 border-t border-[#c89e4c]/20 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold tracking-wider text-[#d4ad5b] uppercase">
                Online Networking Status — Backend-Ready / Coming Soon
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#cfc6b0]">
              Live multi-player networking is intentionally not simulated with fake bots. Online host/join sessions activate once a real multiplayer backend server is connected; all 6 explorer roles, passive perks, and map pings above are active now.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled
                className="stone-btn flex items-center justify-between rounded-md px-4 py-2.5 text-xs font-semibold opacity-55 cursor-not-allowed"
              >
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#d8b164]" />
                  Host Online Co-op Room
                </span>
                <span className="text-[11px] text-[#d4ad5b]">Coming Soon</span>
              </button>
              <button
                type="button"
                disabled
                className="stone-btn flex items-center justify-between rounded-md px-4 py-2.5 text-xs font-semibold opacity-55 cursor-not-allowed"
              >
                <span>Join Squad by Room Code</span>
                <span className="text-[11px] text-[#d4ad5b]">Coming Soon</span>
              </button>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {COOP_ARCHITECTURE_MILESTONES.map((feat) => (
                <li
                  key={feat.title}
                  className="rounded-md bg-[#111812] border border-[#c89e4c]/18 px-3 py-2"
                >
                  <div className="text-xs font-semibold text-[#f3e8d0]">{feat.title}</div>
                  <p className="mt-0.5 text-[11px] text-[#bcb39e]">{feat.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex justify-end border-t border-[#c89e4c]/25 pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="gold-btn rounded-md px-6 py-2 text-xs font-bold whitespace-nowrap"
          >
            Back to Expedition
          </button>
        </div>
      </div>
    </div>
  );
};
