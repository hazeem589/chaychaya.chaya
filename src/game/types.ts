export type WeatherType = 'sunny' | 'cloudy' | 'mist' | 'rain' | 'thunderstorm';
export type CameraMode = 'third_person' | 'first_person';
export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';
export type MenuCategory = 'drink' | 'snack' | 'main';

export interface MenuItem {
  id: string;
  name: string;
  malayalam: string;
  category: MenuCategory;
  defaultPrice: number;
  color: string;
  prepTime: number;
  ingredients: string[];
  cookingSteps: string[];
  station: 'tea_boiler' | 'fryer' | 'tawa' | 'counter';
}

export const MENU_ITEMS: MenuItem[] = [
  // Drinks (9)
  {
    id: 'normal_chaya',
    name: 'Normal Chaya',
    malayalam: 'ചായ',
    category: 'drink',
    defaultPrice: 10,
    color: '#c27a3e',
    prepTime: 4,
    ingredients: ['milk', 'tea_powder', 'sugar', 'water'],
    cookingSteps: [
      'Crush fresh ginger & green cardamom pods',
      'Boil water in brass vessel on gas flame',
      'Add Kannan Devan tea dust & simmer to deep amber',
      'Pour fresh cold milk from the fridge & add sugar',
      'Let the chaya rise to a rolling boil twice',
      'Strain through traditional cloth sock (arippa)',
      'Pull Meter Chaya back and forth between tumblers',
      'Pour steaming into fluted glass tumbler — ready!',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'meter_chaya',
    name: 'Meter Chaya',
    malayalam: 'മീറ്റർ ചായ',
    category: 'drink',
    defaultPrice: 20,
    color: '#d48d44',
    prepTime: 5,
    ingredients: ['milk', 'tea_powder', 'sugar', 'water', 'spices'],
    cookingSteps: [
      'Crush fresh cardamom, ginger & clove gently',
      'Boil water with aromatic spices in samovar',
      'Steep strong Wayanad tea dust until rich ruby-brown',
      'Add full-cream milk and sugar, boil until creamy',
      'Strain smoothly through clean cloth arippa',
      'Lift tumbler high & pull 1-meter golden tea arc',
      'Build thick frothy golden foam crown on top',
      'Serve piping hot in thick Chayakkada glass!',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'strong_chaya',
    name: 'Strong Chaya',
    malayalam: 'സ്ട്രോങ്ങ് ചായ',
    category: 'drink',
    defaultPrice: 15,
    color: '#8f4d20',
    prepTime: 4,
    ingredients: ['milk', 'tea_powder', 'sugar'],
    cookingSteps: [
      'Boil water with crushed ginger in brass kettle',
      'Add double scoop of Kerala CTC tea dust',
      'Simmer deeply until bold dark decoction forms',
      'Pour fresh milk & sweeten with sugar',
      'Strain briskly through cloth arippa filter',
      'Pull high between steel tumblers for airy froth',
      'Pour hot into thick glass tumbler!',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'sukku_chaya',
    name: 'Sukku Chaya',
    malayalam: 'ചുക്ക് ചായ',
    category: 'drink',
    defaultPrice: 15,
    color: '#5b3216',
    prepTime: 4,
    ingredients: ['tea_powder', 'sugar', 'spices'],
    cookingSteps: [
      'Crush dried ginger (chukku), pepper & coriander',
      'Bring water to a lively boil in vessel',
      'Melt palm jaggery (karupatti) with spices',
      'Add a pinch of tea dust and steep gently',
      'Strain steaming through cloth arippa',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'black_tea',
    name: 'Kattan Chaya',
    malayalam: 'കട്ടൻ ചായ',
    category: 'drink',
    defaultPrice: 10,
    color: '#6d2e12',
    prepTime: 3,
    ingredients: ['tea_powder', 'sugar', 'water'],
    cookingSteps: [
      'Boil fresh water with bruised cardamom pod',
      'Drop in tea dust and remove from high flame',
      'Add sugar and steep until clear ruby-amber',
      'Strain carefully into tall kattan glass',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'coffee',
    name: 'Coffee',
    malayalam: 'കാപ്പി',
    category: 'drink',
    defaultPrice: 15,
    color: '#4e2f1d',
    prepTime: 4,
    ingredients: ['milk', 'coffee_powder', 'sugar'],
    cookingSteps: [
      'Take milk from fridge',
      'Heat milk on stove',
      'Add roasted filter coffee decoction',
      'Sweeten with sugar',
      'Froth with tumbler pour',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'boost',
    name: 'Boost',
    malayalam: 'ബൂസ്റ്റ്',
    category: 'drink',
    defaultPrice: 20,
    color: '#63391e',
    prepTime: 3,
    ingredients: ['milk', 'sugar'],
    cookingSteps: [
      'Boil milk in vessel',
      'Scoop two spoons of malt mix',
      'Whisk smooth with sugar',
      'Pour into tall glass',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'horlicks',
    name: 'Horlicks',
    malayalam: 'ഹോർലിക്സ്',
    category: 'drink',
    defaultPrice: 20,
    color: '#d9c39b',
    prepTime: 3,
    ingredients: ['milk', 'sugar'],
    cookingSteps: [
      'Heat fresh milk gently',
      'Mix Horlicks malt powder',
      'Stir until creamy foam',
      'Serve warm in cup',
    ],
    station: 'tea_boiler',
  },
  {
    id: 'lime_juice',
    name: 'Lime Juice',
    malayalam: 'നാരങ്ങാവെള്ളം',
    category: 'drink',
    defaultPrice: 15,
    color: '#cbe36d',
    prepTime: 2,
    ingredients: ['sugar', 'water'],
    cookingSteps: [
      'Slice fresh Kerala lime',
      'Squeeze juice into glass',
      'Add chilled water & sugar',
      'Stir and garnish with lime wheel',
    ],
    station: 'counter',
  },
  {
    id: 'soda_sarbath',
    name: 'Soda Sarbath',
    malayalam: 'സോഡാ സർബത്ത്',
    category: 'drink',
    defaultPrice: 20,
    color: '#9c2c24',
    prepTime: 2,
    ingredients: ['sugar', 'spices'],
    cookingSteps: [
      'Pour nannari sarbath syrup',
      'Squeeze fresh lemon drop',
      'Add chilled fizzy soda',
      'Drop ice and serve briskly',
    ],
    station: 'counter',
  },

  // Kadi & Snacks (7)
  {
    id: 'pazham_pori',
    name: 'Pazham Pori',
    malayalam: 'പഴംപൊരി',
    category: 'snack',
    defaultPrice: 15,
    color: '#d98f29',
    prepTime: 5,
    ingredients: ['banana', 'flour', 'oil', 'sugar'],
    cookingSteps: [
      'Collect ripe nendran bananas',
      'Collect maida flour and turmeric',
      'Whisk smooth golden batter',
      'Slice bananas lengthwise',
      'Dip banana slices into batter',
      'Heat coconut oil in iron kadai',
      'Fry slices until crisp golden',
      'Drain and arrange on steel plate',
      'Ready to serve hot!',
    ],
    station: 'fryer',
  },
  {
    id: 'parippu_vada',
    name: 'Parippu Vada',
    malayalam: 'പരിപ്പുവട',
    category: 'snack',
    defaultPrice: 10,
    color: '#9c5a22',
    prepTime: 4,
    ingredients: ['flour', 'oil', 'spices'],
    cookingSteps: [
      'Drain soaked chana dal',
      'Coarse-grind with green chilli',
      'Mix shallots & curry leaves',
      'Shape flat crisp discs',
      'Deep fry in hot oil until brown',
    ],
    station: 'fryer',
  },
  {
    id: 'uzhunnu_vada',
    name: 'Uzhunnu Vada',
    malayalam: 'ഉഴുന്നുവട',
    category: 'snack',
    defaultPrice: 12,
    color: '#b87635',
    prepTime: 4,
    ingredients: ['flour', 'oil', 'spices'],
    cookingSteps: [
      'Whisk urad dal batter fluffy',
      'Add peppercorns & curry leaves',
      'Shape ring with damp thumb',
      'Fry golden in coconut oil',
      'Plate with coconut chutney',
    ],
    station: 'fryer',
  },
  {
    id: 'samosa',
    name: 'Samosa',
    malayalam: 'സമൂസ',
    category: 'snack',
    defaultPrice: 15,
    color: '#c9882c',
    prepTime: 4,
    ingredients: ['flour', 'oil', 'spices'],
    cookingSteps: [
      'Cook spiced potato filling',
      'Fold flour pastry cone',
      'Fill and seal triangle edges',
      'Deep fry crisp golden brown',
      'Serve on steel plate',
    ],
    station: 'fryer',
  },
  {
    id: 'unniyappam',
    name: 'Unniyappam',
    malayalam: 'ഉണ്ണിയപ്പം',
    category: 'snack',
    defaultPrice: 10,
    color: '#5a3014',
    prepTime: 4,
    ingredients: ['banana', 'flour', 'sugar', 'oil'],
    cookingSteps: [
      'Blend rice flour, banana & jaggery',
      'Add cardamom & coconut bits',
      'Heat cast-iron appachatti with oil',
      'Turn domes until caramelized',
    ],
    station: 'fryer',
  },
  {
    id: 'egg_puff',
    name: 'Egg Puff',
    malayalam: 'മുട്ട പഫ്സ്',
    category: 'snack',
    defaultPrice: 20,
    color: '#c99345',
    prepTime: 4,
    ingredients: ['flour', 'egg', 'spices'],
    cookingSteps: [
      'Sauté onion tomato masala',
      'Place boiled egg half on puff sheet',
      'Fold flaky pastry layers',
      'Bake crisp golden brown',
    ],
    station: 'tawa',
  },
  {
    id: 'chicken_cutlet',
    name: 'Chicken Cutlet',
    malayalam: 'ചിക്കൻ കട്ലറ്റ്',
    category: 'snack',
    defaultPrice: 20,
    color: '#8f4a21',
    prepTime: 4,
    ingredients: ['meat', 'egg', 'oil', 'spices'],
    cookingSteps: [
      'Mix shredded spiced chicken & potato',
      'Shape oval patties',
      'Dip in egg & breadcrumbs',
      'Fry golden crisp',
    ],
    station: 'fryer',
  },

  // Main Food (9)
  {
    id: 'porotta',
    name: 'Porotta',
    malayalam: 'പൊറോട്ട',
    category: 'main',
    defaultPrice: 15,
    color: '#dfbe87',
    prepTime: 5,
    ingredients: ['flour', 'oil', 'egg'],
    cookingSteps: [
      'Stretch soft oiled maida dough',
      'Pleat and coil into rounds',
      'Flatten onto hot iron tawa',
      'Roast with ghee splashes',
      'Clap-fluff flaky layers!',
    ],
    station: 'tawa',
  },
  {
    id: 'beef_curry',
    name: 'Beef Curry',
    malayalam: 'ബീഫ് കറി',
    category: 'main',
    defaultPrice: 80,
    color: '#4e2412',
    prepTime: 6,
    ingredients: ['meat', 'spices', 'oil'],
    cookingSteps: [
      'Heat coconut oil with curry leaves',
      'Sauté shallots & ginger garlic',
      'Slow roast Kerala masala',
      'Simmer tender pieces with coconut',
    ],
    station: 'tawa',
  },
  {
    id: 'chicken_curry',
    name: 'Chicken Curry',
    malayalam: 'ചിക്കൻ കറി',
    category: 'main',
    defaultPrice: 70,
    color: '#9e3e1b',
    prepTime: 6,
    ingredients: ['meat', 'spices', 'oil'],
    cookingSteps: [
      'Temper mustard & curry leaves',
      'Brown onions & green chillies',
      'Simmer chicken in coconut milk',
      'Garnish warm masala bowl',
    ],
    station: 'tawa',
  },
  {
    id: 'egg_roast',
    name: 'Egg Roast',
    malayalam: 'മുട്ട റോസ്റ്റ്',
    category: 'main',
    defaultPrice: 30,
    color: '#b03c1c',
    prepTime: 4,
    ingredients: ['egg', 'spices', 'oil'],
    cookingSteps: [
      'Caramelize sliced onions in oil',
      'Add tomato & red chilli masala',
      'Coat boiled eggs in glossy gravy',
      'Finish with curry leaves',
    ],
    station: 'tawa',
  },
  {
    id: 'dosa',
    name: 'Dosa',
    malayalam: 'ദോശ',
    category: 'main',
    defaultPrice: 25,
    color: '#d49d46',
    prepTime: 4,
    ingredients: ['flour', 'oil'],
    cookingSteps: [
      'Grease sizzling iron tawa',
      'Pour fermented rice batter',
      'Swirl into thin golden circle',
      'Drizzle ghee & fold crisp',
      'Plate with chutney & sambar',
    ],
    station: 'tawa',
  },
  {
    id: 'puttu_kadala',
    name: 'Puttu & Kadala',
    malayalam: 'പുട്ടും കടലയും',
    category: 'main',
    defaultPrice: 40,
    color: '#efe7d8',
    prepTime: 5,
    ingredients: ['flour', 'spices'],
    cookingSteps: [
      'Layer grated coconut & rice flour',
      'Steam in brass puttu kutti',
      'Push fragrant cylinder onto plate',
      'Ladle warm black kadala curry',
    ],
    station: 'tawa',
  },
  {
    id: 'appam',
    name: 'Appam',
    malayalam: 'അപ്പം',
    category: 'main',
    defaultPrice: 15,
    color: '#f2e8cf',
    prepTime: 4,
    ingredients: ['flour', 'sugar'],
    cookingSteps: [
      'Swirl batter in curved appachatti',
      'Cover and steam lacy edges',
      'Lift soft fluffy center',
    ],
    station: 'tawa',
  },
  {
    id: 'idli',
    name: 'Idli',
    malayalam: 'ഇഡ്ഡലി',
    category: 'main',
    defaultPrice: 10,
    color: '#f6f3eb',
    prepTime: 3,
    ingredients: ['flour'],
    cookingSteps: [
      'Fill greased idli moulds',
      'Steam until soft & airy',
      'Serve with warm sambar',
    ],
    station: 'tawa',
  },
  {
    id: 'biriyani',
    name: 'Biriyani',
    malayalam: 'ബിരിയാണി',
    category: 'main',
    defaultPrice: 100,
    color: '#d9b54a',
    prepTime: 7,
    ingredients: ['meat', 'flour', 'spices', 'oil', 'egg'],
    cookingSteps: [
      'Layer spiced masala & jeerakasala rice',
      'Top with fried onions & mint',
      'Seal handi for dum steaming',
      'Plate with boiled egg & lemon',
    ],
    station: 'tawa',
  },
];

export const INGREDIENT_CATALOG: Array<{ id: string; name: string; cost: number; unit: string }> = [
  { id: 'milk', name: 'Fresh Milk Packet', cost: 26, unit: 'pack' },
  { id: 'tea_powder', name: 'Tea Powder', cost: 30, unit: 'pack' },
  { id: 'coffee_powder', name: 'Filter Coffee', cost: 35, unit: 'pack' },
  { id: 'sugar', name: 'Sugar', cost: 20, unit: 'kg' },
  { id: 'water', name: 'Filtered Water', cost: 5, unit: 'jar' },
  { id: 'flour', name: 'Maida / Rice Flour', cost: 25, unit: 'kg' },
  { id: 'banana', name: 'Nendran Bananas', cost: 30, unit: 'bunch' },
  { id: 'oil', name: 'Coconut Oil', cost: 40, unit: 'bottle' },
  { id: 'spices', name: 'Kerala Masala Pack', cost: 22, unit: 'pack' },
  { id: 'egg', name: 'Farm Eggs', cost: 30, unit: 'tray' },
  { id: 'meat', name: 'Fresh Chicken / Beef', cost: 65, unit: 'pack' },
];

export interface JobDef {
  id: string;
  name: string;
  desc: string;
  payLabel: string;
  bonus: number;
}

export const JOBS: JobDef[] = [
  { id: 'tea_shop_owner', name: 'Tea Shop Owner', desc: 'Manage prices, cook, serve & upgrade Chayakkada.', payLabel: 'Shop Profits', bonus: 25 },
  { id: 'tea_maker', name: 'Tea Maker', desc: 'Brew Normal, Strong, Sukku Chaya & Coffee.', payLabel: '₹15/cup bonus', bonus: 15 },
  { id: 'cook', name: 'Cook', desc: 'Prepare Pazham Pori, Vada, Dosa, Porotta & Biriyani.', payLabel: '₹20/dish bonus', bonus: 20 },
  { id: 'cashier', name: 'Cashier', desc: 'Collect payments at the cash register fast.', payLabel: '₹12/bill bonus', bonus: 12 },
  { id: 'waiter', name: 'Waiter', desc: 'Serve hot plates to seated NPC customers.', payLabel: '₹15/table tip', bonus: 15 },
  { id: 'delivery_rider', name: 'Delivery Rider', desc: 'Deliver food orders across the village by scooter.', payLabel: '₹55–₹120/trip', bonus: 30 },
  { id: 'mechanic', name: 'Mechanic', desc: 'Repair & tune scooters, cars and buses at the garage.', payLabel: '₹80/service', bonus: 80 },
  { id: 'bus_driver', name: 'Bus Driver', desc: 'Drive the red village bus between bus stops.', payLabel: '₹110/route', bonus: 110 },
  { id: 'grocery_worker', name: 'Grocery Worker', desc: 'Restock village grocery shelves & supplies.', payLabel: '₹65/task', bonus: 65 },
];

export type VehicleKind = 'scooter' | 'motorcycle' | 'car' | 'bus' | 'van' | 'bicycle';

export interface VehicleDef {
  id: string;
  kind: VehicleKind;
  name: string;
  price: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  color: string;
  x: number;
  z: number;
  yaw: number;
  hasDeliveryBox?: boolean;
}

export const VEHICLE_SPAWNS: VehicleDef[] = [
  { id: 'veh_scooter_1', kind: 'scooter', name: 'Kerala Delivery Scooter', price: 0, maxSpeed: 20, accel: 16, turnRate: 2.3, color: '#d14334', x: -5.5, z: 10.5, yaw: 0.4, hasDeliveryBox: true },
  { id: 'veh_bike_1', kind: 'motorcycle', name: 'Malabar Cruiser 350', price: 1200, maxSpeed: 28, accel: 20, turnRate: 2.1, color: '#1f2937', x: 7.5, z: 10.8, yaw: -0.3 },
  { id: 'veh_cycle_1', kind: 'bicycle', name: 'Village Bicycle', price: 0, maxSpeed: 10, accel: 10, turnRate: 2.8, color: '#2b6cb0', x: -12, z: 10.2, yaw: 1.57 },
  { id: 'veh_car_1', kind: 'car', name: 'Classic Ambassador Car', price: 2800, maxSpeed: 26, accel: 13, turnRate: 1.7, color: '#efe9d8', x: 24, z: 12, yaw: -1.57 },
  { id: 'veh_van_1', kind: 'van', name: 'Express Delivery Van', price: 2200, maxSpeed: 22, accel: 11, turnRate: 1.6, color: '#f5b841', x: -25, z: 12.2, yaw: 1.57 },
  { id: 'veh_bus_1', kind: 'bus', name: 'KSRTC Fast Passenger Bus', price: 4500, maxSpeed: 20, accel: 8, turnRate: 1.15, color: '#c82333', x: 40, z: 24.5, yaw: 3.14 },
];

export interface PropertyDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  x: number;
  z: number;
}

export const PROPERTIES: PropertyDef[] = [
  { id: 'prop_trad_house', name: 'Traditional Tiled House', desc: 'Red-oxide verandah, Mangalore tiles & coconut yard.', price: 1500, x: -34, z: -26 },
  { id: 'prop_mod_house', name: 'Modern Kerala Villa', desc: 'Two-storey concrete home overlooking the village pond.', price: 3200, x: 36, z: -26 },
  { id: 'prop_bakery', name: 'Village Bakery Share', desc: 'Earn passive income from daily puff & bread sales.', price: 2400, x: -24, z: -2 },
];

export interface NpcProfile {
  id: string;
  name: string;
  role: string;
  shirt: string;
  mundu: string;
  skin: string;
  hair: number;
  favItem: string;
  walkSpeed: number;
  dialogues: string[];
}

export const NPC_PROFILES: NpcProfile[] = [
  { id: 'npc_rajan', name: 'Rajan Chettan', role: 'Elderly Villager', shirt: '#f0ece1', mundu: '#f7f3e6', skin: '#9e6b43', hair: 3, favItem: 'normal_chaya', walkSpeed: 1.4, dialogues: ['Oru chaya thaa mone!', 'Good monsoon weather today.', 'Best pazham pori in this junction.'] },
  { id: 'npc_appu', name: 'Appu', role: 'College Student', shirt: '#2b6cb0', mundu: '#3b4252', skin: '#b57f55', hair: 1, favItem: 'pazham_pori', walkSpeed: 2.3, dialogues: ['Two pazham pori & strong chaya please!', 'Football match at the ground at 5!'] },
  { id: 'npc_meera', name: 'Meera', role: 'Office Worker', shirt: '#8b2635', mundu: '#e6be8a', skin: '#c48f65', hair: 4, favItem: 'coffee', walkSpeed: 1.9, dialogues: ['Filter coffee before catching the bus!', 'Smells amazing here.'] },
  { id: 'npc_saji', name: 'Saji', role: 'Bus Driver', shirt: '#5b7288', mundu: '#2d3748', skin: '#94623c', hair: 0, favItem: 'strong_chaya', walkSpeed: 1.8, dialogues: ['Next bus leaves in 5 minutes!', 'Need a strong chaya fast.'] },
  { id: 'npc_lakshmi', name: 'Lakshmi Amma', role: 'Regular Customer', shirt: '#2e6f40', mundu: '#f7f0d4', skin: '#ab764c', hair: 4, favItem: 'unniyappam', walkSpeed: 1.3, dialogues: ['God bless this tea shop.', 'Give me fresh unniyappam.'] },
  { id: 'npc_arjun', name: 'Arjun', role: 'Tourist', shirt: '#e07a5f', mundu: '#4a5568', skin: '#d8ab86', hair: 2, favItem: 'biriyani', walkSpeed: 1.7, dialogues: ['Kerala villages are so peaceful!', 'Can I try your Malabar biriyani?'] },
  { id: 'npc_faisal', name: 'Faisal', role: 'Shopkeeper', shirt: '#d69e2e', mundu: '#2b4c59', skin: '#b07b52', hair: 0, favItem: 'porotta', walkSpeed: 1.8, dialogues: ['Two porotta and beef curry!', 'Grocery delivery arrived early.'] },
  { id: 'npc_divya', name: 'Divya', role: 'College Student', shirt: '#9f4f72', mundu: '#f3ede0', skin: '#bf8a60', hair: 4, favItem: 'egg_puff', walkSpeed: 2.1, dialogues: ['One egg puff & lime juice!', 'Did you hear about the village fest?'] },
  { id: 'npc_vasu', name: 'Vasu', role: 'Mechanic', shirt: '#4c566a', mundu: '#2e3440', skin: '#8d5b35', hair: 1, favItem: 'parippu_vada', walkSpeed: 1.6, dialogues: ['Scooter brakes tuned? Let me know.', 'Crisp parippu vada, please!'] },
  { id: 'npc_nair', name: 'Krishnan Nair', role: 'Family Elder', shirt: '#f4efe6', mundu: '#ebe3ce', skin: '#a37149', hair: 3, favItem: 'puttu_kadala', walkSpeed: 1.4, dialogues: ['Puttu & kadala is the real breakfast.', 'Look at those coconut palms.'] },
  { id: 'npc_anju', name: 'Anju', role: 'Villager', shirt: '#38a169', mundu: '#e2d8be', skin: '#bd895f', hair: 4, favItem: 'dosa', walkSpeed: 1.9, dialogues: ['Fresh hot dosa please!', 'Morning mist looks lovely by the pond.'] },
  { id: 'npc_biju', name: 'Biju', role: 'Regular Customer', shirt: '#c05621', mundu: '#f7f3e6', skin: '#9d6a42', hair: 0, favItem: 'samosa', walkSpeed: 1.7, dialogues: ['Two samosas and kattan chaya!', 'Rain makes tea taste twice as good.'] },
];

export interface DeliveryOrder {
  id: string;
  itemId: string;
  customerName: string;
  destination: string;
  x: number;
  z: number;
  reward: number;
  distance: number;
  status: 'available' | 'packed' | 'delivering' | 'completed';
}

export const DELIVERY_SPOTS = [
  { name: 'Bus Stop Shelter', x: 34, z: 18 },
  { name: 'Village School Gate', x: -38, z: 32 },
  { name: 'Traditional Tiled House', x: -34, z: -20 },
  { name: 'Modern Kerala Villa', x: 36, z: -20 },
  { name: 'Village Market', x: 18, z: 36 },
  { name: 'River Bridge Stand', x: -8, z: -42 },
  { name: 'Football Ground', x: 42, z: 38 },
  { name: 'Petrol Pump Office', x: -42, z: 14 },
];

export interface ObjectiveDef {
  id: string;
  group: 'starter' | 'business' | 'delivery' | 'multiplayer';
  title: string;
  target: number;
  reward: number;
}

export const OBJECTIVES: ObjectiveDef[] = [
  { id: 'enter_village', group: 'starter', title: 'Enter the Kerala village', target: 1, reward: 20 },
  { id: 'visit_shop', group: 'starter', title: 'Visit the main Chayakkada', target: 1, reward: 30 },
  { id: 'brew_tea', group: 'starter', title: 'Prepare your first cup of tea', target: 1, reward: 50 },
  { id: 'cook_pazham', group: 'starter', title: 'Cook fresh Pazham Pori', target: 1, reward: 60 },
  { id: 'serve_customer', group: 'starter', title: 'Serve an AI customer & collect ₹', target: 1, reward: 75 },
  { id: 'clean_table', group: 'starter', title: 'Clean a dining table or wash dishes', target: 1, reward: 40 },
  { id: 'earn_500', group: 'business', title: 'Earn ₹500 total revenue', target: 500, reward: 120 },
  { id: 'sell_20_tea', group: 'business', title: 'Sell 20 cups of tea/drinks', target: 20, reward: 150 },
  { id: 'sell_10_snacks', group: 'business', title: 'Sell 10 snacks', target: 10, reward: 100 },
  { id: 'hire_worker', group: 'business', title: 'Hire an NPC shop worker', target: 1, reward: 120 },
  { id: 'upgrade_kitchen', group: 'business', title: 'Upgrade the Chayakkada kitchen', target: 1, reward: 150 },
  { id: 'complete_delivery', group: 'delivery', title: 'Complete your first food delivery', target: 1, reward: 100 },
  { id: 'five_deliveries', group: 'delivery', title: 'Complete 5 food deliveries', target: 5, reward: 250 },
  { id: 'drive_vehicle', group: 'delivery', title: 'Drive a village vehicle', target: 1, reward: 50 },
  { id: 'score_goal', group: 'multiplayer', title: 'Score a goal at the Football Ground', target: 1, reward: 50 },
  { id: 'join_room', group: 'multiplayer', title: 'Join an online multiplayer room', target: 1, reward: 60 },
  { id: 'send_chat', group: 'multiplayer', title: 'Say hello in village chat', target: 1, reward: 30 },
];

export interface GraphicsSettings {
  preset: GraphicsPreset;
  shadows: boolean;
  resolutionScale: number; // 0.6..1.5
  renderDistance: number; // 90..260
  weatherEffects: boolean;
  showFps: boolean;
  vsyncNote: boolean;
  cameraDistance: number; // 3.5..9
  touchControls: 'auto' | 'on' | 'off';
  volume: number; // 0..1
  muted: boolean;
}

export const DEFAULT_SETTINGS: GraphicsSettings = {
  preset: 'high',
  shadows: true,
  resolutionScale: 1,
  renderDistance: 190,
  weatherEffects: true,
  showFps: true,
  vsyncNote: true,
  cameraDistance: 5.5,
  touchControls: 'auto',
  volume: 0.55,
  muted: false,
};

export interface PlayerCustomization {
  name: string;
  shirtColor: string;
  munduColor: string;
  skinTone: string;
  hairStyle: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  animState: string;
  inVehicleId: string | null;
  job: string;
  shirtColor: string;
  munduColor: string;
  skinTone: string;
  hairStyle: number;
  emote: string | null;
  emoteUntil: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
  system?: boolean;
}

export interface RoomShopState {
  open: boolean;
  lightsOn: boolean;
  fansOn: boolean;
  shuttersOpen: boolean;
  stoveOn: boolean;
  upgradeLevel: number;
  hiredWorkers: number;
  revenueToday: number;
  cupsSold: number;
  snacksSold: number;
  ordersCompleted: number;
  prices: Record<string, number>;
  offers: Record<string, number>;
}

export interface NpcCustomerInfo {
  id: string;
  name: string;
  role: string;
  itemId: string;
  state: 'walking' | 'entering' | 'waiting' | 'eating' | 'paying' | 'leaving';
  dialogue: string;
  tableIndex: number;
  patience: number;
}

export interface InteractPrompt {
  id: string;
  label: string;
  keyHint: string;
  kind: string;
  targetId?: string;
}

export interface VehicleHudState {
  id: string;
  name: string;
  kind: VehicleKind;
  speedKmh: number;
  fuel: number;
  headlights: boolean;
  indicator: 'none' | 'left' | 'right';
}

export interface GameSnapshot {
  started: boolean;
  money: number;
  totalEarned: number;
  timeOfDay: number;
  weather: WeatherType;
  cameraMode: CameraMode;
  fps: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  job: string;
  inventory: Record<string, number>;
  fridgeStock: Record<string, number>;
  fridgeOpen: boolean;
  preparedFood: Record<string, number>;
  heldItemId: string | null;
  ownedVehicles: string[];
  ownedProperties: string[];
  progress: Record<string, number>;
  shop: RoomShopState;
  activeCustomers: NpcCustomerInfo[];
  deliveries: DeliveryOrder[];
  activeDeliveryId: string | null;
  prompt: InteractPrompt | null;
  vehicle: VehicleHudState | null;
  dirtyTables: number;
  goalsScored: number;
  raceActive: boolean;
  raceCheckpoint: number;
  raceTotal: number;
  raceTime: number;
  toast: string | null;
}

export function getMenuItem(id: string): MenuItem {
  return MENU_ITEMS.find((m) => m.id === id) || MENU_ITEMS[0];
}

export function formatTime12(hourFloat: number): string {
  const h24 = ((Math.floor(hourFloat) % 24) + 24) % 24;
  const mins = Math.floor((hourFloat - Math.floor(hourFloat)) * 60);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
}
