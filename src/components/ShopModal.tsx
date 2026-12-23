import { useEffect, useState } from 'react';
import { X, Store, Lightbulb, Fan, Users, TrendingUp, ShoppingBasket, Snowflake } from 'lucide-react';
import { INGREDIENT_CATALOG, MENU_ITEMS, getMenuItem, type GameSnapshot } from '../game/types';

interface Props {
  snap: GameSnapshot;
  initialTab?: string;
  fromGrocery?: boolean;
  onUpdatePrice: (itemId: string, price: number, offer: number) => void;
  onBuyIngredient: (ingId: string, qty: number, cost: number) => void;
  onToggleKey: (key: 'open' | 'lightsOn' | 'fansOn' | 'shuttersOpen' | 'stoveOn') => void;
  onUpgradeKitchen: () => void;
  onHireWorker: () => void;
  onServeCustomer: (npcId: string) => void;
  onClose: () => void;
}

export function ShopModal({
  snap,
  initialTab,
  fromGrocery,
  onUpdatePrice,
  onBuyIngredient,
  onToggleKey,
  onUpgradeKitchen,
  onHireWorker,
  onServeCustomer,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'menu' | 'customers' | 'ingredients' | 'manage'>(
    (initialTab as any) || 'menu'
  );

  useEffect(() => {
    if (initialTab === 'menu' || initialTab === 'customers' || initialTab === 'ingredients' || initialTab === 'manage') {
      setTab(initialTab);
    }
  }, [initialTab]);

  const kitchenCost = snap.shop.upgradeLevel * 350;
  const workerCost = 250 + snap.shop.hiredWorkers * 150;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#181410] border border-[#e59a34]/35 text-[#f6efe2] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            {tab === 'ingredients' || fromGrocery ? (
              <ShoppingBasket className="w-5 h-5 text-[#f4be55]" />
            ) : (
              <Store className="w-5 h-5 text-[#f4be55]" />
            )}
            <h2 className="font-display text-xl font-semibold">
              {tab === 'ingredients' && fromGrocery
                ? 'Village Grocery Shop — Buy Ingredients'
                : 'Chayakkada Business'}
            </h2>
            <span className="text-xs font-mono-num text-[#f4be55]">· Balance ₹{snap.money}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 overflow-x-auto">
          {[
            { id: 'menu', label: 'Menu & Prices' },
            { id: 'customers', label: `Customers (${snap.activeCustomers.length})` },
            { id: 'ingredients', label: 'Ingredients' },
            { id: 'manage', label: 'Upgrades & Switches' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#e59a34] text-[#17120c]' : 'text-[#d4c8b4] hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'menu' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {MENU_ITEMS.map((item) => {
                const price = snap.shop.prices[item.id] ?? item.defaultPrice;
                const offer = snap.shop.offers[item.id] ?? 0;
                const stock = snap.preparedFood[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/[0.04] border border-white/10"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#fff9ec] truncate">{item.name}</div>
                      <div className="text-xs text-[#cbbda6]">
                        <span className="font-malayalam">{item.malayalam}</span> · Ready: {stock}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-[11px] text-[#cbbda6]">₹</label>
                      <input
                        type="number"
                        min={5}
                        max={500}
                        value={price}
                        onChange={(e) => onUpdatePrice(item.id, Number(e.target.value), offer)}
                        className="w-16 h-8 px-2 rounded bg-[#110e0b] border border-white/15 font-mono-num text-xs text-[#f4be55]"
                      />
                      <select
                        value={offer}
                        onChange={(e) => onUpdatePrice(item.id, price, Number(e.target.value))}
                        className="h-8 px-1.5 rounded bg-[#110e0b] border border-white/15 text-xs text-[#9ce3ac]"
                      >
                        <option value={0}>0% off</option>
                        <option value={10}>10% off</option>
                        <option value={20}>20% off</option>
                        <option value={30}>30% off</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'customers' && (
            <div className="space-y-2.5">
              {snap.activeCustomers.length === 0 ? (
                <p className="text-sm text-[#cbbda6] py-8 text-center">
                  No customers seated right now. Keep the shop open and villagers will walk in!
                </p>
              ) : (
                snap.activeCustomers.map((c) => {
                  const item = getMenuItem(c.itemId);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-4 p-3.5 rounded-lg bg-white/[0.04] border border-white/10"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#fff9ec]">
                          {c.name} <span className="font-normal text-xs text-[#cbbda6]">· {c.role}</span>
                        </div>
                        <div className="text-xs text-[#f4be55] mt-0.5">
                          Order: {item.name} · State: {c.state} · Patience: {c.patience}%
                        </div>
                      </div>
                      {c.state === 'waiting' && (
                        <button
                          onClick={() => onServeCustomer(c.id)}
                          className="px-4 py-2 rounded-lg bg-[#3c8d50] hover:bg-[#49a35f] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Serve Order
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'ingredients' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#231d16] border border-[#e59a34]/25 text-xs text-[#e6dac6]">
                <span>
                  <span className="font-malayalam text-[#f4be55] mr-1.5">പലചരക്ക് കട</span>
                  Buy fresh Kerala tea shop ingredients directly for your kitchen pantry.
                </span>
                <span className="font-mono-num text-[#f4be55]">Wallet: ₹{snap.money}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {INGREDIENT_CATALOG.map((ing) => {
                  const inFridge = snap.fridgeStock[ing.id] ?? 0;
                  return (
                    <div
                      key={ing.id}
                      className="p-3.5 rounded-lg bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-[#fff9ec]">{ing.name}</span>
                          <ShoppingBasket className="w-4 h-4 text-[#f4be55]" />
                        </div>
                        <div className="text-xs text-[#cbbda6] mt-1 font-mono-num">
                          Pantry: {snap.inventory[ing.id] ?? 0} {ing.unit}
                          {inFridge > 0 ? ` · Fridge: ${inFridge}` : ''}
                        </div>
                        <div className="text-[11px] text-[#f4be55] mt-0.5 font-mono-num">
                          ₹{ing.cost} per {ing.unit}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onBuyIngredient(ing.id, 1, ing.cost)}
                          disabled={snap.money < ing.cost}
                          className="flex-1 py-1.5 rounded-md bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-medium cursor-pointer"
                        >
                          +1 (₹{ing.cost})
                        </button>
                        <button
                          onClick={() => onBuyIngredient(ing.id, 5, ing.cost)}
                          disabled={snap.money < ing.cost * 5}
                          className="flex-1 py-1.5 rounded-md bg-white/15 hover:bg-white/20 disabled:opacity-40 text-xs font-medium cursor-pointer"
                        >
                          +5 (₹{ing.cost * 5})
                        </button>
                        <button
                          onClick={() => onBuyIngredient(ing.id, 10, ing.cost)}
                          disabled={snap.money < ing.cost * 10}
                          className="flex-1 py-1.5 rounded-md bg-[#e59a34] hover:bg-[#f0a943] disabled:opacity-40 text-[#17120c] text-xs font-semibold cursor-pointer"
                        >
                          +10 (₹{ing.cost * 10})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'manage' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { k: 'Revenue Today', v: `₹${snap.shop.revenueToday}` },
                  { k: 'Drinks Sold', v: `${snap.shop.cupsSold}` },
                  { k: 'Snacks Sold', v: `${snap.shop.snacksSold}` },
                  { k: 'Dirty Tables', v: `${snap.dirtyTables}` },
                ].map((s) => (
                  <div key={s.k} className="p-3.5 rounded-lg bg-white/[0.04] border border-white/10">
                    <div className="text-xs text-[#cbbda6]">{s.k}</div>
                    <div className="text-xl font-mono-num font-semibold text-[#f4be55] mt-1">{s.v}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  onClick={onUpgradeKitchen}
                  disabled={snap.shop.upgradeLevel >= 5}
                  className="p-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-[#e59a34]/40 text-left cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#f4be55]" />
                      Upgrade Kitchen (Lvl {snap.shop.upgradeLevel}/5)
                    </span>
                    <span className="font-mono-num text-xs text-[#f4be55]">
                      {snap.shop.upgradeLevel >= 5 ? 'Max' : `₹${kitchenCost}`}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbbda6] mt-1">Boosts tea shop prestige and cooking efficiency.</p>
                </button>

                <button
                  onClick={onHireWorker}
                  disabled={snap.shop.hiredWorkers >= 4}
                  className="p-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-[#3c8d50]/45 text-left cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#6dd486]" />
                      Hire NPC Worker ({snap.shop.hiredWorkers}/4)
                    </span>
                    <span className="font-mono-num text-xs text-[#6dd486]">
                      {snap.shop.hiredWorkers >= 4 ? 'Max' : `₹${workerCost}`}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbbda6] mt-1">Workers automatically serve seated customers while you explore.</p>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { key: 'open' as const, label: 'Shop Open', icon: Store },
                  { key: 'lightsOn' as const, label: 'Lights', icon: Lightbulb },
                  { key: 'fansOn' as const, label: 'Ceiling Fans', icon: Fan },
                  { key: 'shuttersOpen' as const, label: 'Shutter Open', icon: Store },
                ].map((sw) => {
                  const Icon = sw.icon;
                  const on = snap.shop[sw.key];
                  return (
                    <button
                      key={sw.key}
                      onClick={() => onToggleKey(sw.key)}
                      className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 cursor-pointer ${
                        on
                          ? 'bg-[#2a2219] border-[#e59a34]/60 text-[#f4be55]'
                          : 'bg-white/[0.03] border-white/10 text-[#9c907f]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{sw.label}: {on ? 'ON' : 'OFF'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface FridgeProps {
  snap: GameSnapshot;
  onTake: (ingId: string, qty: number) => void;
  onTakeAll: () => void;
  onOpenGrocery: () => void;
  onClose: () => void;
}

export function FridgeModal({ snap, onTake, onTakeAll, onOpenGrocery, onClose }: FridgeProps) {
  const chilledItems = INGREDIENT_CATALOG.filter((ing) => ing.id in snap.fridgeStock || (snap.fridgeStock[ing.id] ?? 0) > 0);
  const totalChilled = chilledItems.reduce((sum, ing) => sum + (snap.fridgeStock[ing.id] ?? 0), 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl bg-[#111920] border border-[#67c4f0]/40 text-[#f1f7fb] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#15222c]">
          <div className="flex items-center gap-2.5">
            <Snowflake className="w-5 h-5 text-[#7fd4f5]" />
            <h2 className="font-display text-xl font-semibold">Chayakkada Refrigerator</h2>
            <span className="text-xs font-mono-num text-[#9be1ff]">· {totalChilled} items inside</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7dceb]">
            <span>Fresh ingredients stored cold in your shop fridge. Take them to your kitchen pantry for cooking.</span>
            <div className="flex items-center gap-2">
              <button
                onClick={onTakeAll}
                disabled={totalChilled <= 0}
                className="px-3 py-1.5 rounded-md bg-[#2b8fc0] hover:bg-[#3aa2d4] disabled:opacity-40 text-white font-semibold cursor-pointer"
              >
                Take All
              </button>
              <button
                onClick={onOpenGrocery}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#e59a34] hover:bg-[#f0a943] text-[#17120c] font-semibold cursor-pointer"
              >
                <ShoppingBasket className="w-3.5 h-3.5" />
                Buy More at Grocery Shop
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {chilledItems.map((ing) => {
              const qty = snap.fridgeStock[ing.id] ?? 0;
              return (
                <div
                  key={ing.id}
                  className="p-3.5 rounded-lg bg-white/[0.05] border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{ing.name}</div>
                    <div className="text-xs font-mono-num text-[#9be1ff] mt-1">
                      In fridge: {qty} {ing.unit}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#a9becc] mt-0.5">
                      Pantry: {snap.inventory[ing.id] ?? 0} {ing.unit}
                    </div>
                  </div>
                  <button
                    onClick={() => onTake(ing.id, 1)}
                    disabled={qty <= 0}
                    className="w-full py-1.5 rounded-md bg-[#214f66] hover:bg-[#2a6582] disabled:opacity-35 text-xs font-semibold text-white cursor-pointer"
                  >
                    {qty > 0 ? 'Take 1 to Pantry' : 'Empty'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
