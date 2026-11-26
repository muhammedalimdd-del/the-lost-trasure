import React from 'react';
import { ART_OPEN_WORLD_PANORAMA } from '../game/story';
import { WorldId } from '../game/types';

interface LoadingScreenProps {
  worldId: WorldId;
  worldOrder: number;
  worldName: string;
  missionName: string;
  progress: number;
  tip: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  worldName,
  missionName,
  progress,
  tip,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-30 flex flex-col justify-end overflow-hidden bg-[#0c120d]"
    >
      <img
        src={ART_OPEN_WORLD_PANORAMA}
        alt="The Lost Treasure open-world mountains, jungle, and turquoise coast"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-65"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,16,11,0.35) 0%, rgba(10,16,11,0.88) 76%, rgba(8,12,9,0.98) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-8 pb-14 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs tracking-widest text-[#d4ad5b] uppercase">
              Streaming Seamless Open World · Starting Region: {worldName}
            </div>
            <h2 className="font-display mt-1 text-3xl font-bold text-[#f7eed8]">
              {missionName}
            </h2>
          </div>
          <div className="font-mono-num text-xl font-semibold text-[#e6c478]">
            {clamped}%
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-sm bg-[#1f2920] border border-[#c89e4c]/35">
          <div
            className="h-full bg-[#d4a546] transition-transform duration-150 ease-out origin-left"
            style={{ transform: `scaleX(${clamped / 100})` }}
          />
        </div>

        <p className="text-sm text-[#cdc3ac]">{tip}</p>
      </div>
    </div>
  );
};
