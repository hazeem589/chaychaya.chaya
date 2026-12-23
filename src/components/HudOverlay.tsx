import { useRef, useState } from 'react';
import {
  Store,
  ShoppingBasket,
  Flame,
  Users,
  MapPin,
  Briefcase,
  Truck,
  User,
  Sliders,
  Camera,
  Eye,
  EyeOff,
  Lightbulb,
  Volume2,
  Target,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  OBJECTIVES,
  formatTime12,
  getMenuItem,
  type GameSnapshot,
  type GraphicsSettings,
  type RemotePlayer,
} from '../game/types';

interface Props {
  snap: GameSnapshot;
  settings: GraphicsSettings;
  remotePlayers: RemotePlayer[];
  landmarks: Array<{ name: string; x: number; z: number; color: string }>;
  hudHidden: boolean;
  onToggleHud: () => void;
  onOpenModal: (m: string) => void;
  onToggleCamera: () => void;
  onInteract: () => void;
  onConsumeHeld: () => void;
  onDropHeld: () => void;
  onTouchMove: (mx: number, my: number, run: boolean) => void;
  onTouchJump: () => void;
  onHorn: () => void;
  onHeadlights: () => void;
}

export function HudOverlay({
  snap,
  settings,
  remotePlayers,
  landmarks,
  hudHidden,
  onToggleHud,
  onOpenModal,
  onToggleCamera,
  onInteract,
  onConsumeHeld,
  onDropHeld,
  onTouchMove,
  onTouchJump,
  onHorn,
  onHeadlights,
}: Props) {
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const [objExpanded, setObjExpanded] = useState(false);
  const showTouch =
    settings.touchControls === 'on' ||
    (settings.touchControls === 'auto' && typeof window !== 'undefined' && window.innerWidth < 900);

  if (!snap.started) return null;

  const completedCount = OBJECTIVES.filter((o) => (snap.progress[o.id] || 0) >= o.target).length;
  const activeObj = OBJECTIVES.find((o) => (snap.progress[o.id] || 0) < o.target) || null;
  const activeCur = activeObj ? Math.min(activeObj.target, snap.progress[activeObj.id] || 0) : 0;
  const activePct = activeObj ? Math.round((activeCur / activeObj.target) * 100) : 100;

  const toMapPct = (v: number) => `${Math.max(4, Math.min(96, ((v + 70) / 140) * 100))}%`;

  const handleJoyStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    joyOrigin.current = { x: e.clientX, y: e.clientY };
  };
  const handleJoyMove = (e: React.PointerEvent) => {
    if (!joyOrigin.current) return;
    const dx = Math.max(-44, Math.min(44, e.clientX - joyOrigin.current.x));
    const dy = Math.max(-44, Math.min(44, e.clientY - joyOrigin.current.y));
    onTouchMove(dx / 44, dy / 44, Math.hypot(dx, dy) > 36);
  };
  const handleJoyEnd = () => {
    joyOrigin.current = null;
    onTouchMove(0, 0, false);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top-Left Minimal Money, Time & Active Objective Panel */}
      {!hudHidden && (
        <div className="absolute top-3 left-3 md:top-4 md:left-4 flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[#16120e]/88 border border-white/12 text-[#fff9ec] w-fit">
            <span className="font-mono-num text-base font-semibold text-[#f4be55]">₹{snap.money}</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-num text-xs text-[#e8decc]">{formatTime12(snap.timeOfDay)}</span>
            <span className="text-white/25 hidden sm:inline">·</span>
            <span className="text-xs capitalize text-[#d6cbb7] hidden sm:inline">{snap.weather}</span>
            {settings.showFps && (
              <>
                <span className="text-white/25 hidden sm:inline">·</span>
                <span className="font-mono-num text-xs text-[#9ce3ac] hidden sm:inline">{snap.fps} FPS</span>
              </>
            )}
          </div>

          {/* Active Objective Tracker */}
          <div className="w-60 sm:w-64 rounded-lg bg-[#16120e]/88 border border-[#e59a34]/35 text-[#fff9ec] overflow-hidden shadow-lg">
            <button
              onClick={() => setObjExpanded((v) => !v)}
              className="w-full px-3 py-2 flex items-start justify-between gap-2 text-left hover:bg-white/[0.04] cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider uppercase text-[#f4be55]">
                  <span className="flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    Objective {completedCount}/{OBJECTIVES.length}
                  </span>
                  {activeObj && <span className="font-mono-num text-[#7ae582]">+₹{activeObj.reward}</span>}
                </div>
                {activeObj ? (
                  <>
                    <div className="text-xs font-medium text-[#fff9ec] mt-1 leading-snug">
                      {activeObj.title}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-white/12 overflow-hidden">
                        <div
                          className="h-full bg-[#e59a34] transition-all duration-200"
                          style={{ width: `${activePct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono-num text-[#cbbda6] shrink-0">
                        {activeCur}/{activeObj.target}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-xs font-medium text-[#7ae582] mt-1">
                    All village objectives complete!
                  </div>
                )}
              </div>
              <span className="text-[#cbbda6] mt-0.5 shrink-0">
                {objExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>

            {objExpanded && (
              <div className="max-h-56 overflow-y-auto border-t border-white/10 p-2 space-y-1">
                {OBJECTIVES.map((obj) => {
                  const val = Math.min(obj.target, snap.progress[obj.id] || 0);
                  const done = val >= obj.target;
                  const isCurrent = activeObj?.id === obj.id;
                  return (
                    <div
                      key={obj.id}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[11px] ${
                        done
                          ? 'bg-[#1c2b1f]/70 text-[#9ce3ac]'
                          : isCurrent
                          ? 'bg-[#2a2116] text-[#fff9ec] border border-[#e59a34]/40'
                          : 'text-[#bfb29d]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#5cc474]" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0" />
                        )}
                        <span className="truncate">{obj.title}</span>
                      </span>
                      <span className="font-mono-num text-[10px] shrink-0">
                        {done ? '✓' : `${val}/${obj.target}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top-Right Compact Utility Toolbar */}
      <div className="absolute top-3 right-3 md:top-4 md:right-4 flex items-center gap-1.5 pointer-events-auto">
        {!hudHidden && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#16120e]/88 border border-white/12">
            {[
              { id: 'cooking', icon: Flame, label: 'Cook' },
              { id: 'shop', icon: Store, label: 'Shop' },
              { id: 'grocery', icon: ShoppingBasket, label: 'Buy Ingredients' },
              { id: 'delivery', icon: Truck, label: 'Deliver' },
              { id: 'jobs', icon: Briefcase, label: 'Jobs' },
              { id: 'multiplayer', icon: Users, label: 'Online' },
              { id: 'map', icon: MapPin, label: 'Map' },
              { id: 'life', icon: User, label: 'Life' },
              { id: 'settings', icon: Sliders, label: 'Settings' },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <button
                  key={b.id}
                  onClick={() => onOpenModal(b.id)}
                  title={b.label}
                  className="p-2 rounded-md text-[#ebe2d2] hover:bg-[#e59a34]/25 hover:text-[#f4be55] transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
            <button
              onClick={onToggleCamera}
              title="Switch Camera (V)"
              className="p-2 rounded-md text-[#ebe2d2] hover:bg-white/10 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        )}
        <button
          onClick={onToggleHud}
          title="Toggle HUD (H)"
          className="p-2.5 rounded-lg bg-[#16120e]/88 border border-white/12 text-[#ebe2d2] hover:text-[#f4be55] cursor-pointer"
        >
          {hudHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
      </div>

      {/* Subtle Toast Notification */}
      {snap.toast && !hudHidden && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#181410]/94 border border-[#e59a34]/50 text-xs md:text-sm font-medium text-[#fff9ec] whitespace-nowrap shadow-lg">
          {snap.toast}
        </div>
      )}

      {/* Bike Race Tracker */}
      {snap.raceActive && (
        <div className="absolute top-16 right-4 px-3.5 py-2 rounded-lg bg-[#18291b]/92 border border-[#4ade80]/50 text-xs font-mono-num text-[#bbf7d0]">
          Race: {snap.raceCheckpoint}/{snap.raceTotal} · {snap.raceTime.toFixed(1)}s
        </div>
      )}

      {/* Held Food / Drink Indicator Bar */}
      {snap.heldItemId && !hudHidden && !snap.vehicle && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-xl bg-[#16120e]/92 border border-[#e59a34]/55 text-[#fff9ec] pointer-events-auto shadow-lg">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[#f4be55] font-semibold">In Hand</div>
            <div className="text-xs font-medium whitespace-nowrap">{getMenuItem(snap.heldItemId).name}</div>
          </div>
          <button
            onClick={onConsumeHeld}
            className="px-2.5 py-1.5 rounded-md bg-[#3c8d50] hover:bg-[#49a35f] text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            {getMenuItem(snap.heldItemId).category === 'drink' ? 'Drink (F)' : 'Eat (F)'}
          </button>
          <button
            onClick={onDropHeld}
            className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-[#e6dac6] cursor-pointer whitespace-nowrap"
          >
            Put Away
          </button>
        </div>
      )}

      {/* Contextual Interact Prompt */}
      {snap.prompt && !hudHidden && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={onInteract}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#16120e]/92 hover:bg-[#241d15] border border-[#e59a34]/60 text-[#fff9ec] text-sm font-medium shadow-lg cursor-pointer whitespace-nowrap"
          >
            <span className="px-2 py-0.5 rounded bg-[#e59a34] text-[#18120c] font-mono-num text-xs font-bold">
              {snap.prompt.keyHint}
            </span>
            <span>{snap.prompt.label}</span>
          </button>
        </div>
      )}

      {/* Vehicle Dashboard when Driving */}
      {snap.vehicle && !hudHidden && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-4 px-5 py-2.5 rounded-xl bg-[#16120e]/92 border border-white/15 text-[#fff9ec] pointer-events-auto">
          <div>
            <div className="font-mono-num text-2xl font-bold text-[#f4be55] leading-none">
              {snap.vehicle.speedKmh} <span className="text-xs font-normal text-[#cbbda6]">km/h</span>
            </div>
            <div className="text-[11px] text-[#cbbda6] mt-0.5">{snap.vehicle.name}</div>
          </div>
          <div className="w-20">
            <div className="text-[10px] text-[#cbbda6] mb-1">Fuel {snap.vehicle.fuel}%</div>
            <div className="h-1.5 w-full rounded bg-white/15 overflow-hidden">
              <div className="h-full bg-[#e59a34]" style={{ width: `${snap.vehicle.fuel}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={onHeadlights} title="Headlights (L)" className={`p-2 rounded-lg cursor-pointer ${snap.vehicle.headlights ? 'bg-[#e59a34] text-[#17120c]' : 'bg-white/10'}`}>
              <Lightbulb className="w-4 h-4" />
            </button>
            <button onClick={onHorn} title="Horn (H)" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Bottom-Left Minimap (desktop) */}
      {!hudHidden && !showTouch && (
        <button
          onClick={() => onOpenModal('map')}
          title="Open Village Map"
          className="hidden md:block absolute bottom-4 left-4 w-32 h-32 rounded-xl bg-[#1e331c]/90 border border-white/18 overflow-hidden pointer-events-auto cursor-pointer"
        >
          <div className="absolute left-0 right-0 bg-[#1e6070]/90" style={{ top: toMapPct(-54), height: '12%' }} />
          <div className="absolute left-0 right-0 bg-[#3c3f42]" style={{ top: toMapPct(13), height: '8%' }} />
          <div className="absolute top-0 bottom-0 bg-[#3c3f42]" style={{ left: toMapPct(-14), width: '6%' }} />
          {landmarks.map((l) => (
            <span
              key={l.name}
              style={{ left: toMapPct(l.x), top: toMapPct(l.z), backgroundColor: l.color, transform: 'translate(-50%, -50%)' }}
              className="absolute w-2 h-2 rounded-full"
            />
          ))}
          {remotePlayers.map((p) => (
            <span
              key={p.id}
              style={{ left: toMapPct(p.x), top: toMapPct(p.z), transform: 'translate(-50%, -50%)' }}
              className="absolute w-2 h-2 rounded-full bg-[#38bdf8] border border-white"
            />
          ))}
          <span
            style={{ left: toMapPct(snap.playerX), top: toMapPct(snap.playerZ), transform: 'translate(-50%, -50%)' }}
            className="absolute w-2.5 h-2.5 rounded-full bg-[#f4be55] border border-black"
          />
        </button>
      )}

      {/* Android / Mobile Touch Controls */}
      {showTouch && !hudHidden && (
        <>
          <div
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="absolute bottom-6 left-5 w-28 h-28 rounded-full bg-[#16120e]/65 border border-white/25 flex items-center justify-center pointer-events-auto touch-none"
          >
            <div className="w-11 h-11 rounded-full bg-[#e59a34]/80 border border-white/40" />
          </div>
          <div className="absolute bottom-6 right-5 flex flex-col gap-2 pointer-events-auto">
            <button onClick={onInteract} className="w-16 h-12 rounded-xl bg-[#e59a34] text-[#18120c] text-xs font-bold shadow cursor-pointer">
              ACT
            </button>
            <div className="flex gap-2">
              <button onClick={onTouchJump} className="w-12 h-11 rounded-xl bg-[#16120e]/85 border border-white/20 text-[#fff9ec] text-xs font-semibold cursor-pointer">
                JMP
              </button>
              <button onClick={onToggleCamera} className="w-12 h-11 rounded-xl bg-[#16120e]/85 border border-white/20 text-[#fff9ec] text-xs font-semibold cursor-pointer">
                CAM
              </button>
            </div>
          </div>
        </>
      )}

      {/* Center Subtle Reticle in First-Person */}
      {snap.cameraMode === 'first_person' && !hudHidden && !snap.vehicle && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/75" />
      )}
    </div>
  );
}
