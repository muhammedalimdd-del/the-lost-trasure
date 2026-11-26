import React, { useState } from 'react';
import { CloudRain, Sliders, Trash2, Volume2, X } from 'lucide-react';
import { GameSettings, GraphicsQualityPreset, WeatherMode } from '../game/types';
import { SfxPreviewKind } from '../game/audio';

interface SettingsModalProps {
  settings: GameSettings;
  hasSavedGame: boolean;
  onChange: (next: GameSettings) => void;
  onPreviewSfx?: (kind: SfxPreviewKind) => void;
  onClearSave: () => void;
  onClose: () => void;
}

const GRAPHICS_PRESETS: GraphicsQualityPreset[] = ['low', 'medium', 'high', 'ultra', 'custom'];
const WEATHER_MODES: Array<{ id: WeatherMode; label: string }> = [
  { id: 'auto', label: 'Dynamic Auto' },
  { id: 'clear', label: 'Clear' },
  { id: 'mist', label: 'Mist' },
  { id: 'rain', label: 'Rain' },
  { id: 'storm', label: 'Storm' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  hasSavedGame,
  onChange,
  onPreviewSfx,
  onClearSave,
  onClose,
}) => {
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    onClearSave();
    setCleared(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4"
    >
      <div className="stone-panel flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#c89e4c]/25 pb-4">
          <div className="space-y-0.5">
            <h2 id="settings-title" className="font-display text-2xl font-bold text-[#f7ecd5]">
              Expedition Settings
            </h2>
            <p className="text-xs text-[#beb49d]">
              Scalable PC & Android Graphics, Dynamic Weather, Camera & Spatial Audio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="stone-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto pr-1">
          {/* GRAPHICS QUALITY PRESETS */}
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#e2bc6b] uppercase">
              <Sliders className="h-3.5 w-3.5" />
              Graphics Performance Preset
            </div>
            <div className="grid grid-cols-5 gap-2">
              {GRAPHICS_PRESETS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onChange({ ...settings, graphicsQuality: tier })}
                  className={`rounded-md py-2 text-xs font-semibold capitalize transition-colors ${
                    settings.graphicsQuality === tier ? 'gold-btn' : 'stone-btn'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            {settings.graphicsQuality === 'custom' && (
              <div className="space-y-3 border-t border-[#c89e4c]/20 pt-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#e8dec7]">Resolution Render Scale</span>
                    <span className="font-mono-num text-[#e2bc6b]">
                      {Math.round(settings.customRenderScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.5}
                    step={0.05}
                    value={settings.customRenderScale}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        customRenderScale: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#d4a546]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="text-[#e8dec7]">Dynamic Shadows</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['off', 'medium', 'high'] as const).map((sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => onChange({ ...settings, customShadows: sh })}
                          className={`rounded-xs py-1 capitalize font-semibold ${
                            settings.customShadows === sh ? 'gold-btn' : 'stone-btn'
                          }`}
                        >
                          {sh}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[#e8dec7]">Particle Density</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['low', 'medium', 'high'] as const).map((pt) => (
                        <button
                          key={pt}
                          type="button"
                          onClick={() => onChange({ ...settings, customParticles: pt })}
                          className={`rounded-xs py-1 capitalize font-semibold ${
                            settings.customParticles === pt ? 'gold-btn' : 'stone-btn'
                          }`}
                        >
                          {pt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-[#e8dec7]">
                    <span>Volumetric Clouds</span>
                    <input
                      type="checkbox"
                      checked={settings.customClouds}
                      onChange={(e) => onChange({ ...settings, customClouds: e.target.checked })}
                      className="h-4 w-4 accent-[#d4a546]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-[#e8dec7]">
                    <span>Foliage Wind Sway</span>
                    <input
                      type="checkbox"
                      checked={settings.customWindSway}
                      onChange={(e) => onChange({ ...settings, customWindSway: e.target.checked })}
                      className="h-4 w-4 accent-[#d4a546]"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* WEATHER & DAY/NIGHT ENVIRONMENT */}
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#e2bc6b] uppercase">
                <CloudRain className="h-3.5 w-3.5" />
                Atmosphere & Live Weather
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#e8dec7]">
                <span>Dynamic Day / Night Cycle</span>
                <input
                  type="checkbox"
                  checked={settings.dayNightEnabled}
                  onChange={(e) => onChange({ ...settings, dayNightEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#d4a546]"
                />
              </label>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {WEATHER_MODES.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onChange({ ...settings, weatherMode: w.id })}
                  className={`rounded-md py-1.5 px-1 text-[11px] font-semibold transition-colors ${
                    settings.weatherMode === w.id ? 'gold-btn' : 'stone-btn'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* SPATIAL AUDIO MIXER */}
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#e2bc6b] uppercase">
                <Volume2 className="h-3.5 w-3.5" />
                Audio Mixer
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#e8dec7]">
                <span>Mute All</span>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => onChange({ ...settings, muted: e.target.checked })}
                  className="h-4 w-4 accent-[#d4a546]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="master-vol" className="text-[#efe5cd]">
                    Master
                  </label>
                  <span className="font-mono-num text-[#e2bc6b]">
                    {settings.muted ? 'Muted' : `${Math.round(settings.masterVolume * 100)}%`}
                  </span>
                </div>
                <input
                  id="master-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      masterVolume: parseFloat(e.target.value),
                      muted: parseFloat(e.target.value) === 0,
                    })
                  }
                  className="w-full accent-[#d4a546]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="music-vol" className="text-[#efe5cd]">
                    Orchestral Score
                  </label>
                  <span className="font-mono-num text-[#e2bc6b]">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  id="music-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onChange({ ...settings, musicVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#d4a546]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sfx-vol" className="text-[#efe5cd]">
                    Ambient & SFX
                  </label>
                  <span className="font-mono-num text-[#e2bc6b]">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  id="sfx-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) =>
                    onChange({ ...settings, sfxVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#d4a546]"
                />
              </div>
            </div>

            {onPreviewSfx && (
              <div className="pt-2 border-t border-[#c89e4c]/15 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-[#b7ad96] uppercase mr-1">
                  Test SFX:
                </span>
                {(
                  [
                    { id: 'jeep', label: 'Jeep Engine' },
                    { id: 'boat', label: 'Boat Motor' },
                    { id: 'temple_gate', label: 'Temple Gate' },
                    { id: 'sword', label: 'Sword Slash' },
                    { id: 'relic', label: 'Treasure Chest' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onPreviewSfx(item.id)}
                    className="stone-btn rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CAMERA & PLATFORM CONTROLS */}
          <div className="rounded-md bg-[#111812] border border-[#c89e4c]/20 p-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="cam-sens" className="font-medium text-[#efe5cd]">
                    Camera Sensitivity
                  </label>
                  <span className="font-mono-num text-xs text-[#e2bc6b]">
                    {settings.cameraSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="cam-sens"
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) =>
                    onChange({ ...settings, cameraSensitivity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#d4a546]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="cam-smooth" className="font-medium text-[#efe5cd]">
                    Camera Turn Smoothness
                  </label>
                  <span className="font-mono-num text-xs text-[#5eead4]">
                    {Math.round((settings.cameraSmoothness ?? 0.78) * 100)}%
                  </span>
                </div>
                <input
                  id="cam-smooth"
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.05}
                  value={settings.cameraSmoothness ?? 0.78}
                  onChange={(e) =>
                    onChange({ ...settings, cameraSmoothness: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#5eead4]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="flex items-center justify-between gap-2 cursor-pointer text-xs text-[#e8dec7]">
                <span>Auto-Follow Turn</span>
                <input
                  type="checkbox"
                  checked={settings.cameraAutoFollow ?? true}
                  onChange={(e) => onChange({ ...settings, cameraAutoFollow: e.target.checked })}
                  className="h-4 w-4 accent-[#d4a546]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 cursor-pointer text-xs text-[#e8dec7]">
                <span>Invert Y-Axis</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => onChange({ ...settings, invertY: e.target.checked })}
                  className="h-4 w-4 accent-[#d4a546]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 cursor-pointer text-xs text-[#e8dec7]">
                <span>Touch Controls</span>
                <input
                  type="checkbox"
                  checked={settings.showTouchControls}
                  onChange={(e) =>
                    onChange({ ...settings, showTouchControls: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#d4a546]"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c89e4c]/25 pt-4">
          <button
            type="button"
            disabled={!hasSavedGame || cleared}
            onClick={handleClear}
            className="stone-btn flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold text-[#e6a496] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {cleared ? 'Save Cleared' : 'Clear Saved Progress'}
          </button>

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
