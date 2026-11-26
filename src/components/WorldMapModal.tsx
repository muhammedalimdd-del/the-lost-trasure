import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Compass, Globe2, MapPin, Navigation, ShieldAlert, X } from 'lucide-react';
import {
  getOpenWorldRegionAt,
  getRiverCenterX,
  OPEN_WORLD_LOCATIONS,
  OPEN_WORLD_ROADS,
  REGION_ANCHORS,
  WORLD_HALF_SIZE,
} from '../game/openWorld';
import { getWorldArtwork } from '../game/story';
import { DynamicWorldEvent, GpsWaypoint, TeamMapPing, WorldId } from '../game/types';
import { GAME_WORLDS } from '../game/worlds';

interface WorldMapModalProps {
  currentWorldId: WorldId;
  playerX: number;
  playerZ: number;
  jeepPos: { x: number; z: number };
  boatPos: { x: number; z: number };
  activeWaypoint: GpsWaypoint | null;
  activeWorldEvent?: DynamicWorldEvent | null;
  activeTeamPing?: TeamMapPing | null;
  discoveredLocationIds: string[];
  completedWorldIds: WorldId[];
  discoveredClueIds: string[];
  isInGame: boolean;
  onSetWaypoint: (wp: GpsWaypoint | null) => void;
  onStartOpenWorld: () => void;
  onClose: () => void;
}

const MAP_SIZE = 440;

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  currentWorldId,
  playerX,
  playerZ,
  jeepPos,
  boatPos,
  activeWaypoint,
  activeWorldEvent = null,
  activeTeamPing = null,
  discoveredLocationIds,
  completedWorldIds,
  discoveredClueIds,
  isInGame,
  onSetWaypoint,
  onStartOpenWorld,
  onClose,
}) => {
  const [selectedRegionId, setSelectedRegionId] = useState<WorldId>(currentWorldId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const worldToCanvas = (wx: number, wz: number) => ({
    x: ((wx + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * MAP_SIZE,
    y: ((wz + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * MAP_SIZE,
  });

  const canvasToWorld = (cx: number, cy: number) => ({
    x: (cx / MAP_SIZE) * (WORLD_HALF_SIZE * 2) - WORLD_HALF_SIZE,
    z: (cy / MAP_SIZE) * (WORLD_HALF_SIZE * 2) - WORLD_HALF_SIZE,
  });

  // Render full 960m x 960m seamless Open-World Topographic Map!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Base continent parchment-forest ground
    ctx.fillStyle = '#182419';
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Soft biome territory fills
    const biomeColors: Record<WorldId, string> = {
      dark_jungle: 'rgba(65, 118, 58, 0.45)',
      lost_desert: 'rgba(216, 170, 96, 0.45)',
      mystery_island: 'rgba(42, 138, 128, 0.42)',
      forgotten_city: 'rgba(176, 138, 96, 0.4)',
      frozen_mountain: 'rgba(182, 214, 238, 0.42)',
      treasure_kingdom: 'rgba(212, 168, 76, 0.42)',
    };
    for (const anchor of REGION_ANCHORS) {
      const c = worldToCanvas(anchor.x, anchor.z);
      const r = (anchor.radius / (WORLD_HALF_SIZE * 2)) * MAP_SIZE * 1.15;
      const grad = ctx.createRadialGradient(c.x, c.y, r * 0.15, c.x, c.y, r);
      grad.addColorStop(0, biomeColors[anchor.id]);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Southwest Turquoise Ocean Bay (natural curved coastline)
    ctx.fillStyle = 'rgba(22, 134, 152, 0.72)';
    ctx.strokeStyle = 'rgba(208, 192, 146, 0.55)';
    ctx.lineWidth = 2;
    const c1 = worldToCanvas(-480, 48);
    const c2 = worldToCanvas(-175, 44);
    const c3 = worldToCanvas(-96, 86);
    const c4 = worldToCanvas(-72, 168);
    const c5 = worldToCanvas(-88, 285);
    const c6 = worldToCanvas(-62, 480);
    const c7 = worldToCanvas(-480, 480);
    ctx.beginPath();
    ctx.moveTo(c1.x, c1.y);
    ctx.quadraticCurveTo(c2.x, c2.y, c3.x, c3.y);
    ctx.quadraticCurveTo(c4.x, c4.y, c5.x, c5.y);
    ctx.quadraticCurveTo(c6.x - 16, c6.y - 45, c6.x, c6.y);
    ctx.lineTo(c7.x, c7.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mystery Island rising inside the ocean bay
    const islCenter = worldToCanvas(-245, 168);
    ctx.fillStyle = '#3e6e44';
    ctx.strokeStyle = '#d9c89a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(islCenter.x, islCenter.y, 80 * (MAP_SIZE / 960), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jungle Emerald River
    ctx.strokeStyle = 'rgba(46, 174, 168, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let z = 18; z <= 228; z += 8) {
      const p = worldToCanvas(getRiverCenterX(z), z);
      if (z === 18) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Connected Open-World Highways, Passes & Trails
    ctx.strokeStyle = 'rgba(226, 204, 156, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const road of OPEN_WORLD_ROADS) {
      ctx.beginPath();
      road.points.forEach(([rx, rz], idx) => {
        const p = worldToCanvas(rx, rz);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(204, 172, 108, 0.1)';
    ctx.lineWidth = 1;
    for (let g = 1; g < 6; g++) {
      const pos = (g / 6) * MAP_SIZE;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, MAP_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(MAP_SIZE, pos);
      ctx.stroke();
    }

    // Active GPS Dashed Route Line
    if (activeWaypoint) {
      const pPos = worldToCanvas(playerX, playerZ);
      const wPos = worldToCanvas(activeWaypoint.x, activeWaypoint.z);
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pPos.x, pPos.y);
      ctx.lineTo(wPos.x, wPos.y);
      ctx.stroke();
      ctx.restore();
    }

    // All Discoverable Open-World POIs (Temples, Villages, Underwater Dive Sites, Camps, Landmarks)
    for (const loc of OPEN_WORLD_LOCATIONS) {
      const p = worldToCanvas(loc.x, loc.z);
      const discovered = discoveredLocationIds.includes(loc.id);
      ctx.beginPath();
      if (loc.kind === 'temple') {
        const solved = completedWorldIds.includes(loc.regionId);
        ctx.fillStyle = solved ? '#4ade80' : '#f59e0b';
        ctx.fillRect(p.x - 4.5, p.y - 4.5, 9, 9);
      } else if (loc.kind === 'village') {
        ctx.fillStyle = '#fb923c';
        ctx.moveTo(p.x, p.y - 5.5);
        ctx.lineTo(p.x + 5, p.y);
        ctx.lineTo(p.x + 4, p.y + 4.5);
        ctx.lineTo(p.x - 4, p.y + 4.5);
        ctx.lineTo(p.x - 5, p.y);
        ctx.closePath();
        ctx.fill();
      } else if (loc.kind === 'underwater') {
        ctx.fillStyle = '#22d3ee';
        ctx.moveTo(p.x, p.y - 5);
        ctx.lineTo(p.x + 5, p.y);
        ctx.lineTo(p.x, p.y + 5);
        ctx.lineTo(p.x - 5, p.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = discovered ? '#2dd4bf' : 'rgba(220, 210, 184, 0.55)';
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active Dynamic World Event Beacon
    if (activeWorldEvent && !activeWorldEvent.completed) {
      const ep = worldToCanvas(activeWorldEvent.x, activeWorldEvent.z);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Team Map Ping (1-4 Quick Comms)
    if (activeTeamPing) {
      const pp = worldToCanvas(activeTeamPing.x, activeTeamPing.z);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5d0fe';
      ctx.font = 'bold 9px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeTeamPing.label.toUpperCase(), pp.x, pp.y - 12);
    }

    // Jeep & Boat Markers
    const jp = worldToCanvas(jeepPos.x, jeepPos.z);
    ctx.fillStyle = '#84cc16';
    ctx.strokeStyle = '#0e140e';
    ctx.lineWidth = 1.5;
    ctx.fillRect(jp.x - 4.5, jp.y - 4.5, 9, 9);
    ctx.strokeRect(jp.x - 4.5, jp.y - 4.5, 9, 9);

    const bp = worldToCanvas(boatPos.x, boatPos.z);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(bp.x, bp.y - 5.5);
    ctx.lineTo(bp.x + 5, bp.y + 4.5);
    ctx.lineTo(bp.x - 5, bp.y + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Region Labels
    ctx.font = 'bold 10px Manrope, sans-serif';
    ctx.textAlign = 'center';
    for (const w of GAME_WORLDS) {
      const c = worldToCanvas(w.centerX, w.centerZ);
      ctx.fillStyle = w.id === selectedRegionId ? '#fde047' : 'rgba(247, 236, 212, 0.9)';
      ctx.fillText(w.name.toUpperCase(), c.x, c.y - 12);
    }

    // Active Waypoint Pin
    if (activeWaypoint) {
      const wp = worldToCanvas(activeWaypoint.x, activeWaypoint.z);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#121811';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player Marker
    const pl = worldToCanvas(playerX, playerZ);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f1610';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [
    playerX,
    playerZ,
    jeepPos,
    boatPos,
    activeWaypoint,
    activeWorldEvent,
    activeTeamPing,
    discoveredLocationIds,
    completedWorldIds,
    selectedRegionId,
  ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * MAP_SIZE;
    const cy = ((e.clientY - rect.top) / rect.height) * MAP_SIZE;
    const worldCoord = canvasToWorld(cx, cy);
    const regionId = getOpenWorldRegionAt(worldCoord.x, worldCoord.z);
    setSelectedRegionId(regionId);
    const regionName = GAME_WORLDS.find((w) => w.id === regionId)?.name ?? 'Open World';
    onSetWaypoint({
      id: `custom_${Math.round(worldCoord.x)}_${Math.round(worldCoord.z)}`,
      label: `${regionName} Marker`,
      regionId,
      x: Math.round(worldCoord.x),
      z: Math.round(worldCoord.z),
      kind: 'custom',
    });
  };

  const selectedWorld = GAME_WORLDS.find((w) => w.id === selectedRegionId) ?? GAME_WORLDS[0];
  const selectedLocations = OPEN_WORLD_LOCATIONS.filter((l) => l.regionId === selectedWorld.id);
  const distToSelectedTemple = Math.round(
    Math.hypot(playerX - selectedWorld.templeX, playerZ - selectedWorld.templeZ)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="worldmap-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4"
    >
      <div className="stone-panel w-full max-w-5xl max-h-[90vh] flex flex-col rounded-lg overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#c89e4c]/25 px-6 py-4">
          <div className="flex items-center gap-3">
            <Globe2 className="h-5 w-5 text-[#d8b164]" />
            <div>
              <h2 id="worldmap-title" className="font-display text-xl font-bold text-[#f7ecd5]">
                Seamless Open-World Map & GPS
              </h2>
              <p className="text-xs text-[#b7ad96]">
                One connected 960m continent · Click anywhere on the map to set a GPS Waypoint — travel by foot, 4x4 Jeep, or Boat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Open-World Map"
            className="stone-btn flex h-8 w-8 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto p-6">
          {/* Left: Interactive Full-World Topographic Canvas */}
          <div className="lg:col-span-6 flex flex-col items-center gap-3">
            <canvas
              ref={canvasRef}
              width={MAP_SIZE}
              height={MAP_SIZE}
              onClick={handleCanvasClick}
              data-testid="open-world-map-canvas"
              className="w-full max-w-[440px] aspect-square rounded-md border border-[#c89e4c]/45 cursor-crosshair shadow-2xl"
            />
            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#cfc5ae]">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-white" /> You
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#84cc16]" /> 4x4 Jeep
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#38bdf8]" /> Boat
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#fb923c]" /> Village
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rotate-45 bg-[#22d3ee]" /> Dive Site
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 bg-[#f59e0b]" /> Temple
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#e879f9]" /> Team Ping
              </span>
            </div>

            {activeWaypoint && (
              <div className="w-full max-w-[440px] rounded-md bg-[#111812] border border-[#fde047]/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="h-4 w-4 text-[#fde047] shrink-0" />
                  <span className="text-[#faf1da] truncate">
                    Active GPS: <strong>{activeWaypoint.label}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSetWaypoint(null)}
                  className="stone-btn rounded px-2.5 py-1 text-[11px] shrink-0"
                >
                  Clear GPS
                </button>
              </div>
            )}
          </div>

          {/* Right: 6 Regions Directory + GPS Waypoint Controls (NO Teleport!) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {GAME_WORLDS.map((w) => {
                const isSelected = w.id === selectedWorld.id;
                const isCurrent = w.id === currentWorldId;
                const isCompleted = completedWorldIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedRegionId(w.id)}
                    className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[#e2bc6b] bg-[#222f21]'
                        : 'border-[#c89e4c]/25 bg-[#121913] hover:border-[#c89e4c]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-[#d4ad5b]">
                      <span>0{w.order}</span>
                      {isCompleted ? (
                        <CheckCircle2 className="h-3 w-3 text-[#4ade80]" />
                      ) : isCurrent ? (
                        <span className="text-[#fde047] font-bold">HERE</span>
                      ) : null}
                    </div>
                    <div className="font-display text-xs font-bold text-[#f7ecd5] truncate">
                      {w.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Region Detail Dossier */}
            <div className="rounded-md border border-[#c89e4c]/30 bg-[#111812] overflow-hidden">
              <div className="relative h-28 w-full overflow-hidden">
                <img
                  src={getWorldArtwork(selectedWorld.id)}
                  alt={`${selectedWorld.name} region view`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,16,11,0.1) 0%, rgba(12,18,13,0.92) 100%)',
                  }}
                />
                <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#f7ecd5]">
                      {selectedWorld.name}
                    </h3>
                    <p className="text-[11px] text-[#d4ad5b]">{selectedWorld.subtitle}</p>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#fde047]">
                    {distToSelectedTemple}m away
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-xs leading-relaxed text-[#cfc6b0]">
                  {selectedWorld.environmentSummary}
                </p>

                <div className="flex items-center justify-between text-xs border-y border-[#c89e4c]/15 py-2">
                  <span className="flex items-center gap-1.5 text-[#f0c784]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#ef4444]" />
                    Guardian: {selectedWorld.monsterName}
                  </span>
                  <span className="font-mono-num text-[#e6c478]">
                    Clues:{' '}
                    {selectedWorld.clues.filter((c) => discoveredClueIds.includes(c.id)).length}/3
                  </span>
                </div>

                {/* Discoverable POIs in this region */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-[#a69d88]">
                    Locations in {selectedWorld.name}
                  </div>
                  {selectedLocations.map((loc) => {
                    const discovered = discoveredLocationIds.includes(loc.id);
                    const dist = Math.round(Math.hypot(playerX - loc.x, playerZ - loc.z));
                    return (
                      <div
                        key={loc.id}
                        className="flex items-center justify-between gap-2 rounded bg-[#182219] px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#f3e7cb] truncate">
                            {loc.name}{' '}
                            {discovered && (
                              <span className="text-[10px] text-[#4ade80] font-normal">· Visited</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#9eb09b] truncate">{loc.description}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSetWaypoint({
                              id: `wp_${loc.id}`,
                              label: loc.name,
                              regionId: loc.regionId,
                              x: loc.x,
                              z: loc.z,
                              kind:
                                loc.kind === 'temple'
                                  ? 'temple'
                                  : loc.kind === 'camp'
                                  ? 'camp'
                                  : loc.kind === 'village'
                                  ? 'village'
                                  : loc.kind === 'underwater'
                                  ? 'underwater'
                                  : 'landmark',
                            });
                          }}
                          className="stone-btn shrink-0 flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#fde047]"
                        >
                          <Navigation className="h-3 w-3" />
                          {dist}m
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {isInGame ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSetWaypoint({
                          id: `wp_${selectedWorld.id}_temple`,
                          label: `${selectedWorld.name}: ${selectedWorld.zoneLabels.temple}`,
                          regionId: selectedWorld.id,
                          x: selectedWorld.templeX,
                          z: selectedWorld.templeZ,
                          kind: 'temple',
                        });
                        onClose();
                      }}
                      className="gold-btn flex-1 flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-bold"
                    >
                      <Compass className="h-4 w-4" />
                      Set GPS Waypoint to {selectedWorld.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSetWaypoint({
                          id: `wp_${selectedWorld.id}_temple`,
                          label: `${selectedWorld.name}: ${selectedWorld.zoneLabels.temple}`,
                          regionId: selectedWorld.id,
                          x: selectedWorld.templeX,
                          z: selectedWorld.templeZ,
                          kind: 'temple',
                        });
                        onStartOpenWorld();
                      }}
                      className="gold-btn flex-1 flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-bold"
                    >
                      <Compass className="h-4 w-4" />
                      Enter Open World & Track {selectedWorld.name}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
