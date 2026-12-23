import { useState } from 'react';
import { Play, Users, Lock } from 'lucide-react';

interface Props {
  defaultName: string;
  onStart: (name: string, mode: 'solo' | 'public' | 'private', roomCode?: string) => void;
}

export function TitleOverlay({ defaultName, onStart }: Props) {
  const [name, setName] = useState(defaultName);
  const [privateMode, setPrivateMode] = useState(false);
  const [roomCode, setRoomCode] = useState(`KRL-${Math.floor(1000 + Math.random() * 8999)}`);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-12 pointer-events-none bg-gradient-to-t from-[#120f0b]/90 via-[#120f0b]/35 to-[#120f0b]/55">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium tracking-wide text-[#f4be55]">
          Kerala Village Life Simulation
        </span>
        <span className="text-xs text-[#e7ded0]/80">Created by PROXGAMER</span>
      </div>

      <div className="max-w-lg pointer-events-auto">
        <p className="font-malayalam text-2xl md:text-3xl text-[#f4be55] mb-1">ചായക്കട</p>
        <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight text-[#fff9ec] leading-none">
          CHAYAKKADA
        </h1>
        <p className="mt-4 text-sm md:text-base text-[#e9e1d4]/90 leading-relaxed max-w-md">
          Run a traditional roadside Kerala tea shop, cook fresh chaya and pazham pori, serve villagers, drive scooters and buses, deliver food, and play online with friends.
        </p>

        <div className="mt-6 flex flex-col gap-3 max-w-sm">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[#e9e1d4]/75">Player Name</label>
            <input
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full h-11 px-3.5 rounded-lg bg-[#1c1814]/92 border border-[#e59a34]/40 text-[#fff9ec] text-sm focus:outline-none focus:border-[#f4be55]"
            />
          </div>

          {privateMode && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#e9e1d4]/75">Private Room Code</label>
              <input
                type="text"
                maxLength={16}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full h-10 px-3.5 rounded-lg bg-[#1c1814]/92 border border-white/20 text-[#fff9ec] font-mono-num text-sm focus:outline-none focus:border-[#f4be55]"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              onClick={() => onStart(name, 'public')}
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-[#e59a34] hover:bg-[#f0a943] text-[#18130d] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Online
            </button>

            <button
              onClick={() => onStart(name, 'solo')}
              className="flex items-center gap-2 px-5 py-3 rounded-lg bg-[#241f19]/92 hover:bg-[#322b23] text-[#fff9ec] border border-white/15 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Play Solo
            </button>

            <button
              onClick={() => {
                if (privateMode) onStart(name, 'private', roomCode);
                else setPrivateMode(true);
              }}
              className="flex items-center gap-2 px-4 py-3 rounded-lg bg-[#1b2b1e]/92 hover:bg-[#243a28] text-[#e9f5eb] border border-[#3c8d50]/45 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {privateMode ? <Users className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {privateMode ? 'Enter Private Room' : 'Private Room'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#dfd6c8]/75">
        <span>WASD Move</span>
        <span>·</span>
        <span>Drag Mouse Look</span>
        <span>·</span>
        <span>E Interact / Drive</span>
        <span>·</span>
        <span>V Switch Camera</span>
        <span>·</span>
        <span>Shift Run</span>
        <span>·</span>
        <span>Space Jump</span>
      </div>
    </div>
  );
}
