import React, { useEffect, useRef } from 'react';
import {
  Anchor,
  ArrowUp,
  Backpack,
  BookOpen,
  Car,
  Check,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coins,
  Compass,
  Film,
  Globe2,
  Hand,
  MapPin,
  Moon,
  Pause,
  Radio,
  Sparkles,
  Sun,
  Sword,
  Tent,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatClockTime } from '../game/environment';
import { getSquadCharacter } from '../game/multiplayer';
import { getRiverCenterX, OPEN_WORLD_LOCATIONS, OPEN_WORLD_ROADS } from '../game/openWorld';
import { GpsWaypoint, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  onOpenInventory: () => void;
  onOpenChronicle: () => void;
  onOpenAchievements: () => void;
  onOpenWorldMap: () => void;
  onOpenBaseCamp: () => void;
  onOpenSquad: () => void;
  onTrackWaypoint?: (wp: GpsWaypoint) => void;
  onToggleCinemaMode: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchMove: (x: number, y: number, sprint: boolean) => void;
  onTouchJump: () => void;
  onTouchAttack: () => void;
  onTouchInteract: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  showTouchControls,
  onOpenInventory,
  onOpenChronicle,
  onOpenAchievements,
  onOpenWorldMap,
  onOpenBaseCamp,
  onOpenSquad,
  onTrackWaypoint,
  onToggleCinemaMode,
  onToggleMute,
  onPause,
  onTouchMove,
  onTouchJump,
  onTouchAttack,
  onTouchInteract,
}) => {
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ghostHealthRef = useRef<number>(hud.health);

  useEffect(() => {
    if (hud.health > ghostHealthRef.current) {
      ghostHealthRef.current = hud.health;
    } else {
      const id = window.setTimeout(() => {
        ghostHealthRef.current = hud.health;
      }, 420);
      return () => window.clearTimeout(id);
    }
  }, [hud.health]);

  // Draw live top-down Open-World GPS Mini-Map reflecting real roads, ocean, river, Jeep, Boat, & GPS route
  useEffect(() => {
    const canvas = minimapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 160;
    const cx = size / 2;
    const cy = size / 2;
    const scale = hud.vehicle !== 'none' ? 0.52 : 0.85; // zoom out cleanly when driving/sailing!

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#111812';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    const toMap = (wx: number, wz: number) => ({
      mx: cx + (wx - hud.playerX) * scale,
      my: cy + (wz - hud.playerZ) * scale,
    });

    // Southwest Turquoise Ocean bay (natural curved coastline)
    ctx.fillStyle = 'rgba(26, 138, 152, 0.5)';
    const o1 = toMap(-480, 48);
    const o2 = toMap(-175, 44);
    const o3 = toMap(-96, 86);
    const o4 = toMap(-72, 168);
    const o5 = toMap(-88, 285);
    const o6 = toMap(-62, 480);
    const o7 = toMap(-480, 480);
    ctx.beginPath();
    ctx.moveTo(o1.mx, o1.my);
    ctx.quadraticCurveTo(o2.mx, o2.my, o3.mx, o3.my);
    ctx.quadraticCurveTo(o4.mx, o4.my, o5.mx, o5.my);
    ctx.lineTo(o6.mx, o6.my);
    ctx.lineTo(o7.mx, o7.my);
    ctx.closePath();
    ctx.fill();

    // Mystery Island landmass silhouette inside ocean
    const isl = toMap(-245, 168);
    ctx.fillStyle = '#2d4b2d';
    ctx.beginPath();
    ctx.arc(isl.mx, isl.my, 76 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Jungle Emerald River
    ctx.strokeStyle = 'rgba(42, 158, 152, 0.72)';
    ctx.lineWidth = Math.max(4, 14 * scale);
    ctx.beginPath();
    for (let z = 18; z <= 228; z += 10) {
      const p = toMap(getRiverCenterX(z), z);
      if (z === 18) ctx.moveTo(p.mx, p.my);
      else ctx.lineTo(p.mx, p.my);
    }
    ctx.stroke();

    // All 7 Connected Open-World Roads
    ctx.strokeStyle = 'rgba(202, 181, 138, 0.58)';
    ctx.lineWidth = Math.max(2.5, 6 * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const road of OPEN_WORLD_ROADS) {
      ctx.beginPath();
      road.points.forEach(([rx, rz], i) => {
        const p = toMap(rx, rz);
        if (i === 0) ctx.moveTo(p.mx, p.my);
        else ctx.lineTo(p.mx, p.my);
      });
      ctx.stroke();
    }

    // Active GPS Waypoint Dashed Route Line
    if (hud.activeWaypoint) {
      const wp = toMap(hud.activeWaypoint.x, hud.activeWaypoint.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(246, 207, 116, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(wp.mx, wp.my);
      ctx.stroke();
      ctx.restore();

      // Waypoint pin (clamped to minimap edge if distant!)
      const dx = wp.mx - cx;
      const dy = wp.my - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = size / 2 - 9;
      const px = dist > maxR ? cx + (dx / dist) * maxR : wp.mx;
      const py = dist > maxR ? cy + (dy / dist) * maxR : wp.my;
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#111610';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Entities (Clues, Temples, Camps, Guardians, Jeep, Boats)
    for (const ent of hud.minimapEntities) {
      if (!ent.active) continue;
      const p = toMap(ent.x, ent.z);
      if (Math.hypot(p.mx - cx, p.my - cy) > size / 2 + 6) continue;
      ctx.beginPath();
      if (ent.kind === 'jeep') {
        ctx.fillStyle = '#84cc16';
        ctx.fillRect(p.mx - 4, p.my - 4, 8, 8);
      } else if (ent.kind === 'boat') {
        ctx.fillStyle = '#38bdf8';
        ctx.moveTo(p.mx, p.my - 5);
        ctx.lineTo(p.mx + 4.5, p.my + 4);
        ctx.lineTo(p.mx - 4.5, p.my + 4);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'clue') {
        ctx.fillStyle = '#f6cf74';
        ctx.arc(p.mx, p.my, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'monster') {
        ctx.fillStyle = '#ef4444';
        ctx.arc(p.mx, p.my, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'temple') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(p.mx - 4, p.my - 4, 8, 8);
      } else if (ent.kind === 'camp' || ent.kind === 'npc') {
        ctx.fillStyle = '#2dd4bf';
        ctx.arc(p.mx, p.my, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'village') {
        ctx.fillStyle = '#fb923c';
        ctx.moveTo(p.mx, p.my - 5);
        ctx.lineTo(p.mx + 4.5, p.my);
        ctx.lineTo(p.mx + 3.5, p.my + 4);
        ctx.lineTo(p.mx - 3.5, p.my + 4);
        ctx.lineTo(p.mx - 4.5, p.my);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'underwater') {
        ctx.fillStyle = '#22d3ee';
        ctx.moveTo(p.mx, p.my - 4.5);
        ctx.lineTo(p.mx + 4.5, p.my);
        ctx.lineTo(p.mx, p.my + 4.5);
        ctx.lineTo(p.mx - 4.5, p.my);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'event') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.arc(p.mx, p.my, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(p.mx, p.my, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'ping') {
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.arc(p.mx, p.my, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Player directional arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    ctx.strokeStyle = 'rgba(204, 168, 98, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e5c174';
    ctx.font = 'bold 10px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 13);
  }, [hud.playerX, hud.playerZ, hud.playerYaw, hud.minimapEntities, hud.activeWaypoint, hud.vehicle]);

  const healthPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const ghostPct = Math.max(healthPct, Math.min(100, (ghostHealthRef.current / hud.maxHealth) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const oxygenPct = Math.max(0, Math.min(100, (hud.oxygen / hud.maxOxygen) * 100));
  const monsterPct = Math.max(0, Math.min(100, (hud.monsterHealth / hud.monsterMaxHealth) * 100));
  const activeRole = getSquadCharacter(hud.selectedRole);

  const locomotionLabel =
    hud.locomotion === 'drive_jeep'
      ? 'Driving Jeep'
      : hud.locomotion === 'sail_boat'
      ? 'Sailing Boat'
      : hud.locomotion === 'dive'
      ? 'Diving'
      : hud.locomotion === 'climb'
      ? 'Climbing'
      : hud.locomotion === 'swim'
      ? 'Swimming'
      : hud.locomotion === 'jump'
      ? 'Airborne'
      : hud.locomotion === 'crouch'
      ? 'Stealth'
      : hud.locomotion === 'sprint'
      ? 'Sprinting'
      : 'Exploring';

  // Map relative bearing [-PI..PI] onto compass bar offset [-46%..+46%]
  const wpOffsetPct = Math.max(
    -46,
    Math.min(46, (-hud.waypointBearingRad / (Math.PI * 0.65)) * 46)
  );

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-10 flex flex-col justify-between transition-all duration-300 ${
        hud.cinemaMode ? 'px-4 py-12 sm:px-5 sm:py-14' : 'p-4 sm:p-5'
      }`}
    >
      {hud.cinemaMode && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-0 h-9 sm:h-11 bg-[#050705] border-b border-[#c89e4c]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-9 sm:h-11 bg-[#050705] border-t border-[#c89e4c]/20"
          />
        </>
      )}

      {hud.isUnderwater && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 40%, rgba(14, 116, 144, 0.14) 0%, rgba(7, 56, 74, 0.42) 100%)',
          }}
        />
      )}

      {hud.health <= 30 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{ boxShadow: 'inset 0 0 110px rgba(185, 28, 28, 0.55)' }}
        />
      )}

      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Vitals & Region Cluster */}
        <div className="stone-hud w-60 rounded-md px-3.5 py-3 space-y-2.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider text-[#e9dcc0] uppercase">Health</span>
              <span className="font-mono-num text-xs font-semibold text-[#f4ead2]">
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-xs bg-[#1e1917] border border-[#c89e4c]/25">
              <div
                className="absolute inset-y-0 left-0 bg-[#f0b458] transition-all duration-300"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-[#c83e36] transition-all duration-100"
                style={{ width: `${healthPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider text-[#d9cfba] uppercase">Energy</span>
              <span className="font-mono-num text-xs font-semibold text-[#e5d8bc]">
                {hud.energy}/{hud.maxEnergy}
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-xs bg-[#182019] border border-[#c89e4c]/20">
              <div
                className="absolute inset-y-0 left-0 bg-[#d8a645] transition-all duration-75"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          {(hud.isUnderwater || hud.isSwimming || hud.oxygen < 100) && (
            <div className="space-y-1" data-testid="oxygen-bar">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold tracking-wider text-[#67e8f9] uppercase">
                  Oxygen {hud.isUnderwater ? `· ${hud.waterDepth.toFixed(1)}m` : ''}
                </span>
                <span className="font-mono-num text-xs font-semibold text-[#cffafe]">
                  {Math.round(hud.oxygen)}%
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-xs bg-[#0d2229] border border-[#22d3ee]/35">
                <div
                  className="absolute inset-y-0 left-0 bg-[#22d3ee] transition-all duration-100"
                  style={{ width: `${oxygenPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="space-y-1 pt-0.5 text-[11px]">
            <div className="flex items-center justify-between text-[#e2bc6b] font-semibold">
              <span className="truncate">{hud.worldName}</span>
              <span className="font-normal text-[#bdb39b]" data-testid="locomotion-status">
                {locomotionLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[#bdb39b]">
              <span className="truncate">{hud.zoneName}</span>
              <span className="flex shrink-0 items-center gap-1 font-mono-num text-[10px] text-[#d9cfa8]">
                {hud.weather === 'storm' ? (
                  <CloudLightning className="h-3 w-3 text-[#93c5fd]" />
                ) : hud.weather === 'rain' ? (
                  <CloudRain className="h-3 w-3 text-[#93c5fd]" />
                ) : hud.weather === 'mist' ? (
                  <CloudFog className="h-3 w-3 text-[#cbd5e1]" />
                ) : hud.timePhase === 'Night' || hud.timePhase === 'Dusk' ? (
                  <Moon className="h-3 w-3 text-[#c7d2fe]" />
                ) : (
                  <Sun className="h-3 w-3 text-[#f6cf74]" />
                )}
                {formatClockTime(hud.timeOfDay)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#9eb09b]">
              <span className="truncate" style={{ color: activeRole.accentHex }}>
                {activeRole.roleTitle}
              </span>
              <span className="font-mono-num flex items-center gap-1 font-bold text-[#f6cf74]">
                <Coins className="h-3 w-3" />
                {hud.relicGold}g
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#9eb09b]">
              <span>Discovered Locations</span>
              <span className="font-mono-num text-[#e6c478]">
                {hud.discoveredLocationIds.length}/{OPEN_WORLD_LOCATIONS.length}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Live GPS Compass Bar + Boss Bar + Banner */}
        <div className="hidden md:flex flex-col items-center gap-2 max-w-md w-full">
          {/* Open-World GPS Compass Strip */}
          <div
            data-testid="gps-compass-bar"
            className="stone-hud w-full rounded-md px-3.5 py-2 space-y-1"
          >
            <div className="relative h-5 overflow-hidden border-b border-[#c89e4c]/25 flex items-center justify-center">
              <div className="flex items-center justify-between w-full px-3 text-[10px] font-mono-num tracking-widest text-[#a69e88]">
                <span>W</span>
                <span>NW</span>
                <span className="text-[#e2bc6b] font-bold">N</span>
                <span>NE</span>
                <span>E</span>
              </div>
              {hud.activeWaypoint && (
                <div
                  className="absolute top-0.5 flex items-center justify-center transition-all duration-100"
                  style={{ left: `calc(50% + ${wpOffsetPct}%)`, transform: 'translateX(-50%)' }}
                >
                  <MapPin className="h-3.5 w-3.5 text-[#fde047] fill-[#fde047]/30" />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 text-[#f3e5c3] truncate">
                <Compass className="h-3.5 w-3.5 text-[#e2bc6b] shrink-0" />
                {hud.activeWaypoint ? hud.activeWaypoint.label : 'Free Exploration — Press M to Set GPS'}
              </span>
              {hud.activeWaypoint && (
                <span className="font-mono-num font-bold text-[#fde047] shrink-0 ml-2">
                  {hud.waypointDistance}m
                </span>
              )}
            </div>
          </div>

          {hud.achievementToast && (
            <div className="stone-hud flex items-center gap-3 rounded-md border-[#e2bc6b] px-4 py-2 text-left">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#c8983c] text-[#111610]">
                <Trophy className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold tracking-widest text-[#e2bc6b] uppercase">
                  Achievement Unlocked
                </div>
                <div className="text-xs font-bold text-[#faf1da] truncate">
                  {hud.achievementToast.title}
                </div>
              </div>
            </div>
          )}

          {hud.monsterVisible && (
            <div className="stone-hud w-full rounded-md px-4 py-2">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-display font-semibold tracking-wider text-[#f3e7cb]">
                  {hud.monsterName}
                </span>
                <span className="font-mono-num text-[11px] text-[#c8beaa]">
                  {hud.monsterState === 'windup'
                    ? 'STRIKE INCOMING'
                    : hud.monsterState === 'chase'
                    ? 'PURSUING'
                    : `${hud.monsterDistance}m`}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-xs bg-[#171d18] border border-[#67e8a2]/35">
                <div
                  className="h-full bg-[#2ea86b] transition-all duration-150"
                  style={{ width: `${monsterPct}%` }}
                />
              </div>
            </div>
          )}

          {hud.activeWorldEvent && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                if (!onTrackWaypoint || !hud.activeWorldEvent) return;
                onTrackWaypoint({
                  id: hud.activeWorldEvent.id,
                  label: hud.activeWorldEvent.title,
                  regionId: hud.activeWorldEvent.regionId,
                  x: hud.activeWorldEvent.x,
                  z: hud.activeWorldEvent.z,
                  kind: 'event',
                });
              }}
              className="pointer-events-auto stone-hud flex items-center gap-2 rounded-md border-[#fde047]/55 px-3.5 py-1.5 text-xs hover:bg-[#1e291e]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#fde047] shrink-0" />
              <span className="font-semibold text-[#fef08a] truncate">
                World Event: {hud.activeWorldEvent.title}
              </span>
              <span className="font-mono-num text-[11px] text-[#5eead4] shrink-0">
                {Math.ceil(hud.activeWorldEvent.remainingSec)}s
              </span>
            </button>
          )}

          {hud.activeTeamPing && (
            <div
              data-testid="team-ping-banner"
              className="stone-hud flex items-center gap-2 rounded-md border-[#e879f9]/50 px-3.5 py-1.5 text-xs text-[#f5d0fe]"
            >
              <Radio className="h-3.5 w-3.5 text-[#e879f9] shrink-0" />
              <span>
                <strong>{hud.activeTeamPing.senderName}:</strong> {hud.activeTeamPing.label}
              </span>
            </div>
          )}

          {hud.statusBanner && (
            <div className="stone-hud rounded-md px-4 py-2 text-center text-xs font-medium text-[#f5e7c2]">
              {hud.statusBanner}
            </div>
          )}
        </div>

        {/* Top-Right Utilities & Regional Mission Tracker */}
        <div className="flex flex-col items-end gap-2.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBaseCamp();
              }}
              aria-label="Open Expedition Base Camp"
              title="Expedition Base Camp & Mystery Board (B)"
              className="stone-btn flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap border-[#e2bc6b]/55"
            >
              <Tent className="h-3.5 w-3.5 text-[#5eead4]" />
              <span className="hidden sm:inline">Camp</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSquad();
              }}
              aria-label="Open 6-Player Squad Roles"
              title="6-Player Squad Roles & Pings (U)"
              className="stone-btn flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap"
            >
              <Users className="h-3.5 w-3.5 text-[#d8b164]" />
              <span className="hidden lg:inline">Squad</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
              aria-label="Open Inventory"
              title="Inventory (I)"
              className="stone-btn flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap"
            >
              <Backpack className="h-3.5 w-3.5 text-[#d8b164]" />
              <span className="hidden sm:inline">Pack</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenChronicle();
              }}
              aria-label="Open Ancient Chronicle"
              title="Ancient Chronicle (J)"
              className="stone-btn flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#d8b164]" />
              <span className="hidden sm:inline">Chronicle</span>
              <span className="font-mono-num text-[11px] text-[#e6c478]">
                {hud.discoveredClueIds.length}/18
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenWorldMap();
              }}
              aria-label="Open World Map"
              title="Open-World Map & GPS (M)"
              className="stone-btn flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap"
            >
              <Globe2 className="h-3.5 w-3.5 text-[#d8b164]" />
              <span className="hidden sm:inline">Map</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              aria-label="Open Achievements"
              title="Achievements (K)"
              className="stone-btn flex h-9 w-9 items-center justify-center rounded-md"
            >
              <Trophy className="h-4 w-4 text-[#d8b164]" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCinemaMode();
              }}
              aria-label="Toggle Cinema Mode"
              title="Cinema Mode (H)"
              className={`stone-btn flex h-9 w-9 items-center justify-center rounded-md ${
                hud.cinemaMode ? 'border-[#e2bc6b] bg-[#2a3324]' : ''
              }`}
            >
              <Film className="h-4 w-4 text-[#d8b164]" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="stone-btn flex h-9 w-9 items-center justify-center rounded-md"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#c28e7d]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#d8b164]" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Game"
              className="stone-btn flex h-9 w-9 items-center justify-center rounded-md"
            >
              <Pause className="h-4 w-4 text-[#f4ead2]" />
            </button>
          </div>

          {/* Regional Mission Objectives */}
          <section
            aria-label="Mission Objectives"
            className="stone-hud w-72 rounded-md px-3.5 py-3 hidden sm:block"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="font-display text-xs font-semibold tracking-wider text-[#e2bc6b] uppercase">
                {hud.missionName}
              </div>
              <span className="font-mono-num shrink-0 text-[10px] text-[#9eb09b]">
                {hud.completedWorldIds.length}/6 Relics
              </span>
            </div>
            <ul className="space-y-1.5 text-xs">
              {hud.objectives.map((obj) => (
                <li
                  key={obj.id}
                  className={`flex items-start justify-between gap-2 ${
                    obj.completed ? 'text-[#8ea188] line-through' : 'text-[#efe5cd]'
                  }`}
                >
                  <span className="flex items-start gap-2">
                    <span
                      className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-xs border ${
                        obj.completed
                          ? 'border-[#4ea86d] bg-[#2a5c3d] text-[#d5f5e0]'
                          : 'border-[#c89e4c]/55 bg-transparent'
                      }`}
                    >
                      {obj.completed && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span>{obj.label}</span>
                  </span>
                  {obj.progressText && (
                    <span className="font-mono-num shrink-0 text-[11px] text-[#e2bc6b]">
                      {obj.progressText}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Vehicle Speedometer OR Controls Hint / Touch Pad */}
        <div className="flex flex-col gap-2">
          {hud.vehicle !== 'none' && (
            <div
              data-testid="vehicle-hud"
              className="stone-hud flex items-center gap-3 rounded-md px-4 py-2.5 border-[#e2bc6b]/55"
            >
              {hud.vehicle === 'jeep' ? (
                <Car className="h-5 w-5 text-[#84cc16]" />
              ) : (
                <Anchor className="h-5 w-5 text-[#38bdf8]" />
              )}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#e2bc6b]">
                  {hud.vehicle === 'jeep' ? 'Overland 4x4 Jeep' : 'Expedition Motor Boat'}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-xl font-bold text-[#faf1da]">
                    {hud.vehicleSpeedKmh}
                  </span>
                  <span className="text-[11px] text-[#b8ae97]">KM/H · W/S Drive · A/D Steer · E Exit</span>
                </div>
              </div>
            </div>
          )}

          {showTouchControls ? (
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36">
              <div />
              <button
                type="button"
                aria-label="Move Forward"
                onPointerDown={() => onTouchMove(0, 1, false)}
                onPointerUp={() => onTouchMove(0, 0, false)}
                onPointerLeave={() => onTouchMove(0, 0, false)}
                className="stone-btn h-11 rounded-md flex items-center justify-center text-xs font-bold"
              >
                W
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={() => onTouchMove(-1, 0, false)}
                onPointerUp={() => onTouchMove(0, 0, false)}
                onPointerLeave={() => onTouchMove(0, 0, false)}
                className="stone-btn h-11 rounded-md flex items-center justify-center text-xs font-bold"
              >
                A
              </button>
              <button
                type="button"
                aria-label="Move Backward"
                onPointerDown={() => onTouchMove(0, -1, false)}
                onPointerUp={() => onTouchMove(0, 0, false)}
                onPointerLeave={() => onTouchMove(0, 0, false)}
                className="stone-btn h-11 rounded-md flex items-center justify-center text-xs font-bold"
              >
                S
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={() => onTouchMove(1, 0, false)}
                onPointerUp={() => onTouchMove(0, 0, false)}
                onPointerLeave={() => onTouchMove(0, 0, false)}
                className="stone-btn h-11 rounded-md flex items-center justify-center text-xs font-bold"
              >
                D
              </button>
            </div>
          ) : (
            <div className="text-[11px] text-[#d6ccb4] text-stroke-dark hidden lg:block">
              WASD Move/Drive · Drag or Q/R Smooth Look · V Center · Scroll Zoom · E Interact · F Attack/Dive · B Camp · M Map
            </div>
          )}
        </div>

        {/* Bottom-Center: Contextual Prompt */}
        <div className="flex flex-col items-center gap-2 pb-1">
          {hud.prompt && (
            <button
              type="button"
              onClick={onTouchInteract}
              className="pointer-events-auto stone-hud flex items-center gap-3 rounded-md px-4 py-2.5 text-left border-[#e2bc6b]/65 hover:bg-[#1e2a20]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-[#c8983c] font-mono-num text-xs font-bold text-[#101610]">
                E
              </span>
              <div>
                <div className="text-sm font-semibold text-[#faf1da]">{hud.prompt.label}</div>
                {hud.prompt.sublabel && (
                  <div className="text-xs text-[#c7bda5]">{hud.prompt.sublabel}</div>
                )}
              </div>
            </button>
          )}
        </div>

        {/* Bottom-Right: Touch Action Buttons + Live Open-World Mini-Map */}
        <div className="flex items-end gap-3">
          {showTouchControls && (
            <div className="pointer-events-auto flex flex-col gap-2">
              <button
                type="button"
                onClick={onTouchAttack}
                aria-label="Fantasy Attack"
                className="gold-btn flex h-12 w-12 items-center justify-center rounded-full"
              >
                <Sword className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onTouchJump}
                aria-label="Jump"
                className="stone-btn flex h-11 w-11 items-center justify-center rounded-full"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onTouchInteract}
                aria-label="Interact"
                className="stone-btn flex h-11 w-11 items-center justify-center rounded-full"
              >
                <Hand className="h-4 w-4 text-[#e2bc6b]" />
              </button>
            </div>
          )}

          <div className="flex flex-col items-center gap-1">
            <canvas
              ref={minimapCanvasRef}
              width={160}
              height={160}
              aria-label="Open-World GPS Mini-Map"
              className="h-[144px] w-[144px] sm:h-[160px] sm:w-[160px] rounded-full shadow-xl"
            />
            <div className="flex items-center gap-2 text-[10px] text-[#cdc3ac] text-stroke-dark">
              <span className="text-[#84cc16]">■ Jeep</span>
              <span className="text-[#38bdf8]">▲ Boat</span>
              <span className="text-[#fde047]">● GPS</span>
              <span className="text-[#f59e0b]">■ Temple</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
