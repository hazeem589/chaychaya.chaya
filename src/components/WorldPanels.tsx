import { useState } from 'react';
import { X, Truck, Briefcase, MapPin, User, Sliders, CheckCircle2, Home } from 'lucide-react';
import {
  JOBS,
  OBJECTIVES,
  PROPERTIES,
  formatTime12,
  getMenuItem,
  type GameSnapshot,
  type GraphicsPreset,
  type GraphicsSettings,
  type PlayerCustomization,
  type RemotePlayer,
  type WeatherType,
} from '../game/types';

// ---------- DELIVERY MODAL ----------
export function DeliveryModal({
  snap,
  onAccept,
  onClose,
}: {
  snap: GameSnapshot;
  onAccept: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-2xl rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#f4be55]" /> Food Delivery Orders
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-2.5 max-h-[70vh] overflow-y-auto">
          {snap.deliveries.map((d) => {
            const item = getMenuItem(d.itemId);
            const active = snap.activeDeliveryId === d.id;
            return (
              <div key={d.id} className="flex items-center justify-between gap-4 p-3.5 rounded-lg bg-white/[0.04] border border-white/10">
                <div>
                  <div className="text-sm font-semibold text-[#fff9ec]">{item.name} → {d.destination}</div>
                  <div className="text-xs text-[#cbbda6] mt-0.5">
                    Customer: {d.customerName} · Distance: {d.distance}m · Payout: <span className="text-[#f4be55] font-mono-num">₹{d.reward}</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onAccept(d.id);
                    onClose();
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#3c8d50] text-white' : 'bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c]'
                  }`}
                >
                  {active ? 'Active Beacon' : 'Accept Order'}
                </button>
              </div>
            );
          })}
          <p className="text-xs text-[#a99c87] pt-2">
            Follow the golden beacon pillar in the village on your scooter, motorcycle, or van to collect your payout.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------- JOBS MODAL ----------
export function JobsModal({
  snap,
  onSelectJob,
  onClose,
}: {
  snap: GameSnapshot;
  onSelectJob: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-3xl rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#f4be55]" /> Village Jobs
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[72vh] overflow-y-auto">
          {JOBS.map((j) => {
            const active = snap.job === j.id;
            return (
              <button
                key={j.id}
                onClick={() => {
                  onSelectJob(j.id);
                  onClose();
                }}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#2b2218] border-[#f4be55]/75' : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                <div className="text-sm font-semibold text-[#fff9ec]">{j.name}</div>
                <div className="text-xs font-mono-num text-[#f4be55] mt-0.5">{j.payLabel}</div>
                <p className="text-xs text-[#cbbda6] mt-2 leading-relaxed">{j.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- VILLAGE MAP MODAL ----------
export function MapModal({
  snap,
  landmarks,
  remotePlayers,
  onTeleport,
  onSetWeather,
  onSetTime,
  onClose,
}: {
  snap: GameSnapshot;
  landmarks: Array<{ name: string; x: number; z: number; color: string }>;
  remotePlayers: RemotePlayer[];
  onTeleport: (x: number, z: number) => void;
  onSetWeather: (w: WeatherType) => void;
  onSetTime: (h: number) => void;
  onClose: () => void;
}) {
  const toPct = (v: number) => `${((v + 70) / 140) * 100}%`;
  const activeDel = snap.deliveries.find((d) => d.id === snap.activeDeliveryId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#f4be55]" /> Kerala Village Map
            <span className="text-xs font-mono-num text-[#cbbda6]">· {formatTime12(snap.timeOfDay)}</span>
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5">
          <div className="md:col-span-2 relative aspect-[4/3] rounded-lg bg-[#274224] border border-white/15 overflow-hidden">
            {/* River */}
            <div className="absolute left-0 right-0 bg-[#1e6070]" style={{ top: toPct(-54), height: '13%' }} />
            {/* Main road */}
            <div className="absolute left-0 right-0 bg-[#3a3d40]" style={{ top: toPct(13), height: '7%' }} />
            {/* Cross road */}
            <div className="absolute top-0 bottom-0 bg-[#3a3d40]" style={{ left: toPct(-14), width: '6%' }} />
            {/* Pond */}
            <div className="absolute w-10 h-10 rounded-full bg-[#1e6070] border border-[#6e5640]" style={{ left: toPct(22), top: toPct(-18), transform: 'translate(-50%, -50%)' }} />

            {landmarks.map((l) => (
              <button
                key={l.name}
                onClick={() => {
                  onTeleport(l.x, l.z + 6);
                  onClose();
                }}
                style={{ left: toPct(l.x), top: toPct(l.z), transform: 'translate(-50%, -50%)' }}
                className="absolute flex flex-col items-center cursor-pointer group"
                title={`Travel to ${l.name}`}
              >
                <span className="w-3.5 h-3.5 rounded-full border border-white shadow" style={{ backgroundColor: l.color }} />
                <span className="mt-0.5 text-[10px] font-medium px-1.5 rounded bg-black/70 text-[#fff9ec] whitespace-nowrap">
                  {l.name}
                </span>
              </button>
            ))}

            {activeDel && (
              <div
                style={{ left: toPct(activeDel.x), top: toPct(activeDel.z), transform: 'translate(-50%, -50%)' }}
                className="absolute w-5 h-5 rounded-full border-2 border-[#fbbf24] bg-[#fbbf24]/30"
              />
            )}

            {remotePlayers.map((p) => (
              <div
                key={p.id}
                style={{ left: toPct(p.x), top: toPct(p.z), transform: 'translate(-50%, -50%)' }}
                className="absolute w-3 h-3 rounded-full bg-[#38bdf8] border border-white"
                title={p.name}
              />
            ))}

            {/* Local Player */}
            <div
              style={{ left: toPct(snap.playerX), top: toPct(snap.playerZ), transform: 'translate(-50%, -50%)' }}
              className="absolute w-4 h-4 rounded-full bg-[#f4be55] border-2 border-black shadow"
              title="You"
            />
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Fast Travel Landmarks</h3>
              <div className="space-y-1 max-h-44 overflow-y-auto">
                {landmarks.map((l) => (
                  <button
                    key={l.name}
                    onClick={() => {
                      onTeleport(l.x, l.z + 6);
                      onClose();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-white/10 text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span>{l.name}</span>
                    <span className="text-[#f4be55]">Go</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Weather Control</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {(['sunny', 'cloudy', 'mist', 'rain', 'thunderstorm'] as WeatherType[]).map((w) => (
                  <button
                    key={w}
                    onClick={() => onSetWeather(w)}
                    className={`py-1.5 px-2 rounded text-xs capitalize cursor-pointer ${
                      snap.weather === w ? 'bg-[#e59a34] text-[#17120c] font-semibold' : 'bg-white/10 text-[#e9e0cf]'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#cbbda6] mb-2">Time of Day</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { l: 'Morning', h: 7.2 },
                  { l: 'Noon', h: 12.5 },
                  { l: 'Evening', h: 17.5 },
                  { l: 'Night', h: 21.5 },
                ].map((t) => (
                  <button
                    key={t.l}
                    onClick={() => onSetTime(t.h)}
                    className="py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs cursor-pointer"
                  >
                    {t.l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- LIFE, CUSTOMIZE, PROPERTIES & OBJECTIVES ----------
export function LifeModal({
  snap,
  profile,
  onSaveProfile,
  onBuyProperty,
  onClose,
}: {
  snap: GameSnapshot;
  profile: PlayerCustomization;
  onSaveProfile: (p: PlayerCustomization) => void;
  onBuyProperty: (id: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'objectives' | 'customize' | 'properties'>('objectives');
  const [draft, setDraft] = useState<PlayerCustomization>(profile);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <User className="w-5 h-5 text-[#f4be55]" /> Player Life &amp; Goals
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10">
          {[
            { id: 'objectives', label: 'Objectives' },
            { id: 'properties', label: 'Houses & Property' },
            { id: 'customize', label: 'Customize Character' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                tab === t.id ? 'bg-[#e59a34] text-[#17120c]' : 'text-[#d4c8b4] hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'objectives' && (
            <div className="space-y-2">
              {OBJECTIVES.map((o) => {
                const cur = Math.min(o.target, snap.progress[o.id] || 0);
                const done = cur >= o.target;
                return (
                  <div key={o.id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/[0.04] border border-white/10">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${done ? 'text-[#6dd486]' : 'text-white/25'}`} />
                      <div>
                        <div className="text-sm font-medium text-[#fff9ec]">{o.title}</div>
                        <div className="text-xs text-[#cbbda6] capitalize">{o.group} · {cur}/{o.target}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-[#f4be55]">+₹{o.reward}</span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'properties' && (
            <div className="space-y-3">
              {PROPERTIES.map((prop) => {
                const owned = snap.ownedProperties.includes(prop.id);
                return (
                  <div key={prop.id} className="flex items-center justify-between gap-4 p-4 rounded-lg bg-white/[0.04] border border-white/10">
                    <div>
                      <div className="text-sm font-semibold text-[#fff9ec] flex items-center gap-2">
                        <Home className="w-4 h-4 text-[#f4be55]" /> {prop.name}
                      </div>
                      <p className="text-xs text-[#cbbda6] mt-1">{prop.desc}</p>
                    </div>
                    <button
                      onClick={() => onBuyProperty(prop.id)}
                      disabled={owned}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        owned ? 'bg-[#3c8d50]/40 text-[#b7efc4]' : 'bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c]'
                      }`}
                    >
                      {owned ? 'Owned' : `Buy ₹${prop.price}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'customize' && (
            <div className="space-y-4 max-w-md">
              <div>
                <label className="text-xs text-[#cbbda6]">Display Name</label>
                <input
                  value={draft.name}
                  maxLength={20}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full h-10 mt-1 px-3 rounded-lg bg-[#110e0b] border border-white/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-[#cbbda6] block mb-1">Shirt</label>
                  <input type="color" value={draft.shirtColor} onChange={(e) => setDraft({ ...draft, shirtColor: e.target.value })} className="w-full h-9 rounded cursor-pointer bg-transparent" />
                </div>
                <div>
                  <label className="text-xs text-[#cbbda6] block mb-1">Mundu</label>
                  <input type="color" value={draft.munduColor} onChange={(e) => setDraft({ ...draft, munduColor: e.target.value })} className="w-full h-9 rounded cursor-pointer bg-transparent" />
                </div>
                <div>
                  <label className="text-xs text-[#cbbda6] block mb-1">Skin Tone</label>
                  <input type="color" value={draft.skinTone} onChange={(e) => setDraft({ ...draft, skinTone: e.target.value })} className="w-full h-9 rounded cursor-pointer bg-transparent" />
                </div>
              </div>
              <button
                onClick={() => {
                  onSaveProfile(draft);
                  onClose();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c] text-sm font-semibold cursor-pointer"
              >
                Apply Appearance
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- SETTINGS MODAL ----------
export function SettingsModal({
  settings,
  onChange,
  onSave,
  onReset,
  onClose,
}: {
  settings: GraphicsSettings;
  onChange: (s: GraphicsSettings) => void;
  onSave: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const applyPreset = (p: GraphicsPreset) => {
    const map: Record<GraphicsPreset, Partial<GraphicsSettings>> = {
      low: { preset: 'low', shadows: false, resolutionScale: 0.75, renderDistance: 120, weatherEffects: false },
      medium: { preset: 'medium', shadows: true, resolutionScale: 0.9, renderDistance: 155, weatherEffects: true },
      high: { preset: 'high', shadows: true, resolutionScale: 1, renderDistance: 195, weatherEffects: true },
      ultra: { preset: 'ultra', shadows: true, resolutionScale: 1.25, renderDistance: 240, weatherEffects: true },
    };
    onChange({ ...settings, ...map[p] });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-xl rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#f4be55]" /> Graphics &amp; Audio
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <div className="text-xs text-[#cbbda6] mb-2">Quality Preset</div>
            <div className="grid grid-cols-4 gap-2">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  className={`py-2 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    settings.preset === p ? 'bg-[#e59a34] text-[#17120c]' : 'bg-white/10 text-[#ebe2d2]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.04]">
              <span>Shadows</span>
              <input type="checkbox" checked={settings.shadows} onChange={(e) => onChange({ ...settings, shadows: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.04]">
              <span>Show FPS</span>
              <input type="checkbox" checked={settings.showFps} onChange={(e) => onChange({ ...settings, showFps: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.04]">
              <span>Weather Effects</span>
              <input type="checkbox" checked={settings.weatherEffects} onChange={(e) => onChange({ ...settings, weatherEffects: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.04]">
              <span>Mute Audio</span>
              <input type="checkbox" checked={settings.muted} onChange={(e) => onChange({ ...settings, muted: e.target.checked })} />
            </label>
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between mb-1"><span>Render Distance</span><span className="font-mono-num">{settings.renderDistance}m</span></div>
              <input type="range" min={100} max={250} value={settings.renderDistance} onChange={(e) => onChange({ ...settings, renderDistance: Number(e.target.value) })} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Camera Distance</span><span className="font-mono-num">{settings.cameraDistance.toFixed(1)}m</span></div>
              <input type="range" min={3.5} max={9} step={0.5} value={settings.cameraDistance} onChange={(e) => onChange({ ...settings, cameraDistance: Number(e.target.value) })} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Audio Volume</span><span className="font-mono-num">{Math.round(settings.volume * 100)}%</span></div>
              <input type="range" min={0} max={1} step={0.05} value={settings.volume} onChange={(e) => onChange({ ...settings, volume: Number(e.target.value) })} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Android Touch Controls</span></div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'on', 'off'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => onChange({ ...settings, touchControls: m })}
                    className={`py-1.5 rounded capitalize cursor-pointer ${settings.touchControls === m ? 'bg-[#e59a34] text-[#17120c] font-semibold' : 'bg-white/10'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <button onClick={onReset} className="text-xs text-[#f87171] hover:underline cursor-pointer">Reset Save Data</button>
            <div className="flex gap-2">
              <button onClick={onSave} className="px-4 py-2 rounded-lg bg-[#3c8d50] hover:bg-[#49a35f] text-white text-xs font-semibold cursor-pointer">Save Progress</button>
              <button onClick={onClose} className="px-4 py-2 rounded-lg bg-white/10 text-xs cursor-pointer">Done</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
