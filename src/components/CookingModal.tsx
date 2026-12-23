import { useState } from 'react';
import { X, Flame, CheckCircle2, Sparkles } from 'lucide-react';
import { MENU_ITEMS, type MenuItem } from '../game/types';
import meterChayaPhoto from '../assets/images/kerala_meter_chaya_1798019097620.jpg';
import snacksTablePhoto from '../assets/images/kerala_snacks_table_1798019097350.jpg';

interface Props {
  initialStation?: string;
  initialItemId?: string;
  inventory: Record<string, number>;
  preparedFood: Record<string, number>;
  onComplete: (itemId: string) => void;
  onInstantHold: (itemId: string) => void;
  onClose: () => void;
}

export function CookingModal({
  initialStation,
  initialItemId,
  inventory,
  preparedFood,
  onComplete,
  onInstantHold,
  onClose,
}: Props) {
  const defaultItem =
    MENU_ITEMS.find((m) => m.id === initialItemId) ||
    MENU_ITEMS.find((m) => m.station === initialStation) ||
    MENU_ITEMS[0];

  const [selected, setSelected] = useState<MenuItem>(defaultItem);
  const [stepIdx, setStepIdx] = useState(0);
  const [stationFilter, setStationFilter] = useState<string>(initialStation || 'all');
  const [pullFroth, setPullFroth] = useState(0);
  const [pullAnim, setPullAnim] = useState(false);

  const items = stationFilter === 'all' ? MENU_ITEMS : MENU_ITEMS.filter((m) => m.station === stationFilter);
  const done = stepIdx >= selected.cookingSteps.length;
  const pct = Math.round((stepIdx / selected.cookingSteps.length) * 100);
  const isChaya = selected.station === 'tea_boiler';
  const currentStepText = selected.cookingSteps[stepIdx] || '';
  const isPullStep =
    !done && /pull|meter|froth/i.test(currentStepText);

  const selectDish = (item: MenuItem) => {
    setSelected(item);
    setStepIdx(0);
    setPullFroth(0);
    setPullAnim(false);
  };

  // Authentic visual liquid color as Chaya brews step by step
  const getBrewColor = () => {
    if (!isChaya) return selected.color;
    const progress = stepIdx / Math.max(1, selected.cookingSteps.length);
    if (selected.id === 'black_tea' || selected.id === 'sukku_chaya') {
      if (progress < 0.35) return '#cbd5e1'; // Boiling water
      if (progress < 0.7) return '#92400e';  // Steeping tea leaves
      return '#6d2e12';                      // Rich ruby kattan
    }
    if (progress < 0.28) return '#d8e2e8';   // Boiling spiced water
    if (progress < 0.5) return '#7c2d12';    // Strong Kerala tea dust decoction
    if (progress < 0.75) return '#c27a3e';   // Milk added & simmering
    return '#d49552';                        // Frothy golden Meter Chaya
  };

  const handlePullChaya = () => {
    setPullAnim(true);
    window.setTimeout(() => setPullAnim(false), 260);
    const nextFroth = Math.min(100, pullFroth + 25);
    setPullFroth(nextFroth);
    if (nextFroth >= 100) {
      const next = stepIdx + 1;
      setStepIdx(next);
      setPullFroth(0);
      if (next >= selected.cookingSteps.length) {
        onInstantHold(selected.id);
      }
    }
  };

  const doStep = () => {
    if (done) {
      onInstantHold(selected.id);
      return;
    }
    if (isPullStep) {
      handlePullChaya();
      return;
    }
    const next = stepIdx + 1;
    setStepIdx(next);
    if (next >= selected.cookingSteps.length) {
      onInstantHold(selected.id);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-[#181410] border border-[#e59a34]/40 text-[#f6efe2] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#f4be55]" />
            <h2 className="font-display text-xl font-semibold">
              {isChaya ? 'Original Kerala Chaya Brewing' : 'Kitchen & Cooking'}
            </h2>
            <span className="text-xs text-[#cbbda6]">
              · {isChaya ? 'Samovar, Arippa & Meter Chaya Pull' : 'Step-by-step Kerala preparation'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-[#d8cdbb] cursor-pointer"
            aria-label="Close kitchen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Left Recipe List */}
          <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-white/10 flex flex-col overflow-hidden">
            <div className="flex items-center gap-1 p-2.5 border-b border-white/10 overflow-x-auto">
              {[
                { id: 'all', label: 'All' },
                { id: 'tea_boiler', label: 'Chaya' },
                { id: 'fryer', label: 'Fryer' },
                { id: 'tawa', label: 'Tawa' },
                { id: 'counter', label: 'Cold' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setStationFilter(t.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    stationFilter === t.id
                      ? 'bg-[#e59a34] text-[#17120c]'
                      : 'text-[#d4c8b4] hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => selectDish(item)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    selected.id === item.id
                      ? 'bg-[#2a2219] border border-[#e59a34]/55'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#fff9ec] truncate">{item.name}</div>
                    <div className="text-xs font-malayalam text-[#cbbda6] truncate">{item.malayalam}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-mono-num text-[#f4be55]">₹{item.defaultPrice}</div>
                      {(preparedFood[item.id] || 0) > 0 && (
                        <div className="text-[10px] text-[#7ae582]">×{preparedFood[item.id]}</div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onInstantHold(item.id);
                      }}
                      title={`Make ${item.name} & hold in hand`}
                      className="px-2 py-1 rounded bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      Ready
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Interactive Brewing / Cooking Station */}
          <div className="flex-1 p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              {/* Photorealistic Visual Banner + One-Tap Live Glass Tumbler Preview */}
              <div
                onClick={() => onInstantHold(selected.id)}
                title="Tap to instantly prepare and hold in your hand"
                className="relative h-36 sm:h-40 rounded-xl overflow-hidden border border-white/12 hover:border-[#f4be55]/70 transition-colors cursor-pointer"
              >
                <img
                  src={isChaya ? meterChayaPhoto : snacksTablePhoto}
                  alt={isChaya ? 'Authentic Kerala Meter Chaya being poured' : 'Fresh Kerala tea shop snacks'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#120e0a]/92 via-[#120e0a]/62 to-[#120e0a]/25 flex items-center justify-between px-5">
                  <div className="max-w-[68%]">
                    <div className="text-xs font-malayalam text-[#f4be55]">{selected.malayalam}</div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#fff9ec] leading-tight">
                      {selected.name}
                    </h3>
                    <p className="text-xs text-[#e6dac6] mt-1">
                      {selected.ingredients
                        .map((ing) => `${ing.replace(/_/g, ' ')} (${inventory[ing] ?? 0})`)
                        .join(' · ')}
                    </p>
                  </div>

                  {/* Live Brewing Glass Preview */}
                  <div className="flex flex-col items-center gap-1.5 shrink-0">
                    <div
                      className={`relative w-14 h-20 rounded-b-lg rounded-t-sm border-2 border-white/55 bg-black/35 overflow-hidden transition-transform duration-200 ${
                        pullAnim ? '-translate-y-2 scale-105' : ''
                      }`}
                    >
                      {/* Liquid fill rising with brew steps */}
                      <div
                        className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                        style={{
                          height: `${Math.max(18, done ? 92 : 22 + pct * 0.65)}%`,
                          backgroundColor: getBrewColor(),
                        }}
                      />
                      {/* Frothy golden foam cap */}
                      {(pullFroth > 0 || done || pct >= 70) && isChaya && (
                        <div
                          className="absolute left-0 right-0 bg-[#f6ead6] transition-all duration-200"
                          style={{
                            bottom: `${Math.max(18, done ? 82 : 20 + pct * 0.6)}%`,
                            height: `${done ? 14 : Math.max(5, Math.round(pullFroth * 0.14))}px`,
                          }}
                        />
                      )}
                      {/* Pouring golden stream during Pull Chaya */}
                      {pullAnim && isChaya && (
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-full bg-[#f4be55]" />
                      )}
                    </div>
                    <span className="text-[11px] font-mono-num font-semibold text-[#f4be55]">{pct}%</span>
                  </div>
                </div>
              </div>

              {/* Overall Brew Progress */}
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#e59a34] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Special Interactive Meter Chaya Pull Meter when on pulling step */}
              {isPullStep && (
                <div className="p-3.5 rounded-lg bg-[#2a2013] border border-[#f4be55]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#f4be55]">
                      <Sparkles className="w-4 h-4" />
                      <span>Meter Chaya Pull (നീട്ടി അടിക്കൽ)</span>
                    </div>
                    <div className="text-xs text-[#e6dac6] mt-0.5">
                      Tap repeatedly to pour tea high between steel tumblers and build golden froth!
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28">
                      <div className="text-[10px] font-mono-num text-[#f4be55] mb-1">Froth {pullFroth}%</div>
                      <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-[#f6ead6] transition-all duration-150"
                          style={{ width: `${pullFroth}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={handlePullChaya}
                      className="px-4 py-2 rounded-lg bg-[#f4be55] hover:bg-[#ffcf6e] text-[#17120c] text-xs font-bold cursor-pointer"
                    >
                      Pull Chaya!
                    </button>
                  </div>
                </div>
              )}

              {/* Step-by-step Checklist */}
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {selected.cookingSteps.map((step, idx) => {
                  const completed = idx < stepIdx;
                  const active = idx === stepIdx;
                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm border ${
                        completed
                          ? 'bg-[#1c2b1f]/80 border-[#3c8d50]/40 text-[#9ce3ac]'
                          : active
                          ? 'bg-[#2e2418] border-[#f4be55]/75 text-[#fff9ec] font-medium'
                          : 'bg-white/[0.03] border-white/5 text-[#a99c87]'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#5cc474]" />
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-white/10 text-xs flex items-center justify-center font-mono-num shrink-0">
                          {idx + 1}
                        </span>
                      )}
                      <span>{step}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#cbbda6]">
                {done
                  ? 'Piping hot and served to any waiting customer!'
                  : `Step ${stepIdx + 1} of ${selected.cookingSteps.length}`}
              </div>
              <div className="flex items-center gap-2">
                {!done && (
                  <button
                    onClick={() => onInstantHold(selected.id)}
                    className="px-4 py-2.5 rounded-lg bg-[#3c8d50] hover:bg-[#49a35f] text-white text-xs font-semibold cursor-pointer"
                  >
                    Quick {isChaya ? 'Brew' : 'Cook'} &amp; Hold
                  </button>
                )}
                <button
                  onClick={doStep}
                  className="px-6 py-2.5 rounded-lg bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c] text-sm font-semibold cursor-pointer"
                >
                  {done
                    ? 'Make Another Glass'
                    : isPullStep
                    ? `Pull Tumbler (${pullFroth}%)`
                    : currentStepText}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
