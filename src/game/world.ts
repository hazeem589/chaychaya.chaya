import * as THREE from 'three';
import type { TextureLibrary } from './textures';
import { addContactShadow, createBananaPlant, createCoconutPalm, createFoodMesh } from './models';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldInteractable {
  id: string;
  label: string;
  kind:
    | 'cook_tea'
    | 'cook_fry'
    | 'cook_tawa'
    | 'cook_drink'
    | 'fridge'
    | 'cash_register'
    | 'table_clean'
    | 'sink'
    | 'switch_lights'
    | 'switch_fans'
    | 'shutter'
    | 'delivery_board'
    | 'fuel_pump'
    | 'garage'
    | 'grocery'
    | 'bed'
    | 'property_trad'
    | 'property_mod'
    | 'property_bakery'
    | 'race_start'
    | 'notice_board'
    | 'football_kick';
  x: number;
  z: number;
  radius: number;
}

export interface SeatSlot {
  tableIndex: number;
  x: number;
  z: number;
  yaw: number;
  tableX: number;
  tableZ: number;
  occupiedBy: string | null;
  dirty: boolean;
  plateGroup: THREE.Group;
  dirtyOverlay: THREE.Mesh;
}

export interface VillageWorld {
  group: THREE.Group;
  colliders: ColliderBox[];
  interactables: WorldInteractable[];
  shopLights: THREE.PointLight[];
  shopBulbMats: THREE.MeshStandardMaterial[];
  streetLights: THREE.PointLight[];
  streetBulbMats: THREE.MeshStandardMaterial[];
  fans: THREE.Group[];
  shutterMesh: THREE.Mesh;
  riverWater: THREE.Mesh;
  puddles: THREE.Mesh[];
  roadMat: THREE.MeshStandardMaterial;
  football: THREE.Mesh;
  seatSlots: SeatSlot[];
  palmCrowns: THREE.Object3D[];
  deliveryBeacon: THREE.Group;
  raceRing: THREE.Mesh;
  steamOrigins: THREE.Vector3[];
  doorPivot: THREE.Group;
  fridgeDoorPivot: THREE.Group;
  fridgeItems: Record<string, THREE.Object3D[]>;
  mapLandmarks: Array<{ name: string; x: number; z: number; color: string }>;
}

const std = (c: THREE.ColorRepresentation, r = 0.78, m = 0.04, extra?: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });

// Helper to build a sloped gabled Mangalore tile roof
function makeGabledRoof(w: number, d: number, h: number, tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.roofTile,
    bumpMap: tex.roofBump,
    bumpScale: 0.08,
    roughness: 0.76,
    metalness: 0.04,
  });
  const slopeLen = Math.hypot(d / 2, h);
  const angle = Math.atan2(h, d / 2);

  const front = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, slopeLen + 0.35), roofMat);
  front.position.set(0, h / 2, d / 4);
  front.rotation.x = angle;
  front.castShadow = true;
  front.receiveShadow = true;
  g.add(front);

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, slopeLen + 0.35), roofMat);
  back.position.set(0, h / 2, -d / 4);
  back.rotation.x = -angle;
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // Ridge cap beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, w + 0.12, 8), std('#7a2d1b', 0.7, 0.05));
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = h + 0.05;
  g.add(ridge);

  // Wooden fascia trim along front & back eaves
  const trimMat = std('#432613', 0.8, 0.04);
  const trimF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.18, 0.08), trimMat);
  trimF.position.set(0, -0.02, d / 2 + 0.18);
  const trimB = trimF.clone();
  trimB.position.z = -d / 2 - 0.18;
  g.add(trimF, trimB);

  return g;
}

export function buildKeralaVillage(tex: TextureLibrary): VillageWorld {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const interactables: WorldInteractable[] = [];
  const shopLights: THREE.PointLight[] = [];
  const shopBulbMats: THREE.MeshStandardMaterial[] = [];
  const streetLights: THREE.PointLight[] = [];
  const streetBulbMats: THREE.MeshStandardMaterial[] = [];
  const fans: THREE.Group[] = [];
  const puddles: THREE.Mesh[] = [];
  const palmCrowns: THREE.Object3D[] = [];
  const seatSlots: SeatSlot[] = [];
  const steamOrigins: THREE.Vector3[] = [];
  const mapLandmarks: Array<{ name: string; x: number; z: number; color: string }> = [];

  const addBoxCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  };

  // ---------- TERRAIN & NATURAL HORIZON ----------
  const groundMat = new THREE.MeshStandardMaterial({
    map: tex.grass,
    roughness: 0.94,
    metalness: 0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Subtle distant Kerala Western Ghats hills ring
  const hillMat = std('#365a30', 0.95, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 128 + (i % 3) * 14;
    const rad = 28 + (i % 4) * 10;
    const h = 14 + (i % 5) * 6;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 8), hillMat);
    hill.scale.set(1.5, h / rad, 1);
    hill.position.set(Math.cos(a) * dist, -2, Math.sin(a) * dist);
    group.add(hill);
  }

  // ---------- ROADS & VILLAGE PATHS ----------
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.road,
    roughness: 0.85,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  // Main East-West asphalt road (photorealistic weathered tarmac + crisp painted lane lines)
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(160, 10), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.03, 18);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);
  const lineMat = std('#e7c356', 0.72, 0.02);
  const edgeLineMat = std('#e8e4d8', 0.78, 0.02);
  [-4.4, 4.4].forEach((oz) => {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(160, 0.16), edgeLineMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.042, 18 + oz);
    group.add(edge);
  });
  for (let lx = -72; lx <= 72; lx += 7.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.18), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(lx, 0.043, 18);
    group.add(dash);
  }

  // North-South crossing road leading over the bridge
  const crossRoadTex = tex.road.clone();
  crossRoadTex.needsUpdate = true;
  crossRoadTex.repeat.set(1, 8);
  const crossRoadMat = new THREE.MeshStandardMaterial({
    map: crossRoadTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(8, 120), crossRoadMat);
  crossRoad.rotation.x = -Math.PI / 2;
  crossRoad.position.set(-10, 0.04, -2);
  crossRoad.receiveShadow = true;
  group.add(crossRoad);

  // Red laterite soil plaza in front of the expanded Chayakkada
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 12),
    std('#925335', 0.96, 0, { map: tex.soil })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(3.5, 0.025, 8.6);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Rain puddles along main road (shown when raining)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4d5a,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1.4 + (i % 3) * 0.7, 14), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(-38 + i * 9, 0.055, 16 + ((i % 2) * 3 - 1.5));
    group.add(p);
    puddles.push(p);
  }

  // ---------- RIVER & ARCHED CONCRETE BRIDGE ----------
  const riverWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e6070,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const riverWater = new THREE.Mesh(new THREE.PlaneGeometry(220, 16), riverWaterMat);
  riverWater.rotation.x = -Math.PI / 2;
  riverWater.position.set(0, -0.35, -46);
  group.add(riverWater);

  // River banks
  const bankMat = std('#6f5842', 0.92, 0);
  const bankS = new THREE.Mesh(new THREE.BoxGeometry(220, 0.9, 2.2), bankMat);
  bankS.position.set(0, -0.2, -37.2);
  const bankN = bankS.clone();
  bankN.position.z = -54.8;
  group.add(bankS, bankN);

  // Bridge spanning the river at x = -10
  const bridge = new THREE.Group();
  bridge.position.set(-10, 0, -46);
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 20), std('#8d908f', 0.85, 0.05));
  bridgeDeck.position.y = 0.25;
  bridgeDeck.receiveShadow = true;
  bridge.add(bridgeDeck);
  [-4.5, 4.5].forEach((bx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.1, 20), std('#d9d4c7', 0.78, 0.02));
    rail.position.set(bx, 1.0, 0);
    rail.castShadow = true;
    bridge.add(rail);
  });
  group.add(bridge);
  mapLandmarks.push({ name: 'River Bridge', x: -10, z: -46, color: '#38bdf8' });

  // Village Pond near Modern Villa
  const pond = new THREE.Mesh(new THREE.CircleGeometry(7.2, 24), riverWaterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(22, 0.04, -18);
  group.add(pond);
  const pondRim = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.8, 24), std('#7c6248', 0.92, 0));
  pondRim.rotation.x = -Math.PI / 2;
  pondRim.position.set(22, 0.05, -18);
  group.add(pondRim);
  // Lotus leaves
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 2 + (i % 3) * 1.5;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.55, 10), std('#2f6e33', 0.7, 0));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(22 + Math.cos(a) * r, 0.06, -18 + Math.sin(a) * r);
    group.add(pad);
  }

  // ---------- MAIN CHAYAKKADA (Grand Expanded Kerala Tea Shop at SX=3.5, SZ=-1.0) ----------
  const SX = 3.5;
  const SZ = -1.0;
  const shop = new THREE.Group();
  shop.position.set(SX, 0, SZ); // Front faces +Z toward main road
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallPlaster, roughness: 0.86, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.62, metalness: 0.06 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tex.shopFloor, roughness: 0.42, metalness: 0.06 });
  const darkTrimMat = std('#3b2416', 0.72, 0.05);

  // Grand raised red-oxide Athangudi plinth floor (18.4m × 13.0m) + front entry step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.24, 13.0), floorMat);
  plinth.position.set(0, 0.12, 0);
  plinth.receiveShadow = true;
  shop.add(plinth);
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.12, 0.9), std('#6e5f50', 0.85, 0.02));
  frontStep.position.set(0, 0.06, 6.9);
  frontStep.receiveShadow = true;
  shop.add(frontStep);

  // Tall airy walls: 17.6m wide × 12.4m deep × 4.2m high (front completely open with shutter!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17.9, 4.2, 0.32), wallMat);
  backWall.position.set(0, 2.34, -6.1);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  shop.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 12.4), wallMat);
  leftWall.position.set(-8.8, 2.34, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  shop.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 12.4), wallMat);
  rightWall.position.set(8.8, 2.34, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  shop.add(rightWall);

  // Interior timber wainscot dado paneling along lower walls for rich Kerala cafe warmth
  const wainscotB = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.05, 0.06), woodMat);
  wainscotB.position.set(0, 0.76, -5.92);
  const wainscotL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 12.0), woodMat);
  wainscotL.position.set(-8.62, 0.76, 0);
  const wainscotR = wainscotL.clone();
  wainscotR.position.x = 8.62;
  shop.add(wainscotB, wainscotL, wainscotR);

  // Subtle floor-wall seam AO contact strips inside for photorealistic grounding
  const aoMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  const aoBack = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 0.75), aoMat);
  aoBack.rotation.x = -Math.PI / 2;
  aoBack.position.set(0, 0.25, -5.6);
  const aoLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 12.0), aoMat);
  aoLeft.rotation.x = -Math.PI / 2;
  aoLeft.position.set(-8.3, 0.25, 0);
  const aoRight = aoLeft.clone();
  aoRight.position.x = 8.3;
  shop.add(aoBack, aoLeft, aoRight);

  // Interior kitchen half-partition divider framing the front counter bay
  const kitchenDivider = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 0.22), woodMat);
  kitchenDivider.position.set(-3.4, 0.76, -2.0);
  shop.add(kitchenDivider);

  // 4 carved wooden front verandah pillars flanking a wide 6.4m open central entrance
  const pillarXs = [-8.4, -3.2, 3.2, 8.4];
  pillarXs.forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.95, 12), woodMat);
    col.position.set(px, 2.22, 5.95);
    col.castShadow = true;
    shop.add(col);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.5), std('#584839', 0.85, 0.04));
    base.position.set(px, 0.4, 5.95);
    shop.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), darkTrimMat);
    cap.position.set(px, 4.18, 5.95);
    shop.add(cap);
  });

  // Exposed traditional Kerala timber ceiling beams spanning width
  [-4.6, -2.0, 0.6, 3.2, 5.4].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.7, 0.2, 0.18), darkTrimMat);
    beam.position.set(0, 4.22, bz);
    shop.add(beam);
  });

  // Top lintel beam & Wide Rolling Shutter (interactive!)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.48, 0.42), woodMat);
  lintel.position.set(0, 4.35, 5.95);
  shop.add(lintel);

  const shutterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 3.75, 0.09),
    std('#4c605c', 0.52, 0.58)
  );
  shutterMesh.position.set(0, 4.05, 5.95); // Starts rolled up high (open)
  shutterMesh.scale.y = 0.08;
  shop.add(shutterMesh);

  // Side hinged wooden door pivot
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-8.68, 0.24, 1.8);
  const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 1.15), woodMat);
  sideDoor.position.set(0, 1.18, 0.58);
  doorPivot.add(sideDoor);
  shop.add(doorPivot);

  // Grand Sloped Mangalore Terracotta Roof (20.4m × 15.0m, ridge height 2.8m)
  const mainRoof = makeGabledRoof(20.4, 15.0, 2.8, tex);
  mainRoof.position.set(0, 4.48, 0);
  shop.add(mainRoof);

  // Grand Malayalam + English Signboard (`ചായക്കട — CHAYAKKADA`)
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.85, 0.16),
    [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      new THREE.MeshStandardMaterial({ map: tex.signChayakkada, roughness: 0.42, metalness: 0.06 }),
      woodMat,
    ]
  );
  signBoard.position.set(0, 5.25, 6.85);
  signBoard.castShadow = true;
  shop.add(signBoard);

  // Enlarged Live Dynamic Menu Board on front-left interior wall
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 4.15), darkTrimMat);
  menuFrame.position.set(-8.63, 2.65, 1.3);
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.9, 2.68),
    new THREE.MeshStandardMaterial({ map: tex.menuTex, roughness: 0.45 })
  );
  menuBoard.position.set(-8.57, 2.65, 1.3);
  menuBoard.rotation.y = Math.PI / 2;
  shop.add(menuFrame, menuBoard);

  // Framed Photorealistic Kerala Food & Meter Chaya Posters on walls!
  const addWallPoster = (
    posterTex: THREE.Texture,
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.08), darkTrimMat);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.35, metalness: 0.02 })
    );
    art.position.z = 0.045;
    g.add(frame, art);
    shop.add(g);
  };
  // Left wall: Meter Chaya photo poster
  addWallPoster(tex.posterChaya, -8.59, 2.65, -2.5, Math.PI / 2, 2.5, 1.85);
  // Right wall: Kerala Snacks & Chaya photo poster
  addWallPoster(tex.posterSnacks, 8.59, 2.65, 1.4, -Math.PI / 2, 2.8, 2.05);
  // Back wall above kitchen: warm Chaya photo poster
  addWallPoster(tex.posterChaya, -3.2, 3.05, -5.88, 0, 2.2, 1.6);

  // Wall clock on back wall center
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 20), std('#2f2419', 0.35, 0.35));
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0.8, 3.35, -5.88);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20), std('#f8f4ea', 0.45, 0));
  clockFace.position.set(0.8, 3.35, -5.83);
  shop.add(clockRim, clockFace);

  // Enamel-shaded Warm Pendant Filament Lamps + 4 Ceiling Fans
  const makeBulbAndLight = (x: number, y: number, z: number, intensity = 16) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 6), std('#222', 0.8, 0));
    cord.position.set(x, y + 0.46, z);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.16, 14, 1, true),
      std('#1c3324', 0.45, 0.55, { side: THREE.DoubleSide })
    );
    shade.position.set(x, y + 0.08, z);
    shop.add(cord, shade);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff4d4',
      emissive: '#ffbe55',
      emissiveIntensity: 1.5,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bulbMat);
    bulb.position.set(x, y - 0.02, z);
    shop.add(bulb);
    const light = new THREE.PointLight('#ffcc7a', intensity, 18, 1.4);
    light.position.set(x, y - 0.14, z);
    shop.add(light);
    shopLights.push(light);
    shopBulbMats.push(bulbMat);
  };
  makeBulbAndLight(-4.8, 3.35, 1.8, 18);
  makeBulbAndLight(0.0, 3.35, 1.8, 18);
  makeBulbAndLight(4.8, 3.35, 1.8, 18);
  makeBulbAndLight(-4.2, 3.35, -3.9, 20);
  makeBulbAndLight(1.2, 3.35, -3.9, 20);
  makeBulbAndLight(6.2, 3.35, -3.9, 16);

  const makeFan = (x: number, z: number) => {
    const fan = new THREE.Group();
    fan.position.set(x, 3.95, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), std('#eae5d8', 0.35, 0.5));
    rod.position.y = 0.2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14), std('#f2eee4', 0.3, 0.45));
    fan.add(rod, hub);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.025, 0.17), std('#f2eee4', 0.38, 0.28));
      const pivot = new THREE.Group();
      pivot.rotation.y = (i / 3) * Math.PI * 2;
      blade.position.x = 0.68;
      pivot.add(blade);
      fan.add(pivot);
    }
    shop.add(fan);
    fans.push(fan);
  };
  makeFan(-4.4, 2.0);
  makeFan(0.0, 2.0);
  makeFan(4.4, 2.0);
  makeFan(-1.2, -3.4);

  // ---------- SPACIOUS SERVING COUNTER, CASH REGISTER & EXPANDED GLASS SNACK SHOWCASE ----------
  const mainCounter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 1.02), woodMat);
  mainCounter.position.set(-3.4, 0.76, -1.9);
  mainCounter.castShadow = true;
  mainCounter.receiveShadow = true;
  shop.add(mainCounter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.09, 1.12), std('#cbc6bc', 0.24, 0.14));
  counterTop.position.set(-3.4, 1.32, -1.9);
  shop.add(counterTop);

  // Cash Register
  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.48), std('#282e33', 0.42, 0.45));
  reg.position.set(-5.8, 1.54, -1.9);
  const regDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.52), std('#3b4248', 0.38, 0.55));
  regDrawer.position.set(-5.8, 1.41, -1.9);
  shop.add(reg, regDrawer);

  // Expanded Glass Display Cabinet filled with 9 real 3D Kerala snacks!
  const cabFrame = new THREE.Group();
  cabFrame.position.set(-2.3, 1.37, -1.88);
  const cabGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.0, 0.74),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  cabGlass.position.y = 0.5;
  cabFrame.add(cabGlass);
  const cabShelf = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.04, 0.66), std('#cfd4d8', 0.25, 0.85));
  cabShelf.position.y = 0.45;
  cabFrame.add(cabShelf);
  ['pazham_pori', 'parippu_vada', 'samosa', 'unniyappam', 'uzhunnu_vada', 'egg_puff', 'parippu_vada', 'pazham_pori', 'samosa'].forEach((id, i) => {
    const f = createFoodMesh(id);
    f.position.set(-1.1 + (i % 5) * 0.55, i < 5 ? 0.02 : 0.48, (i % 2 === 0 ? -0.06 : 0.06));
    f.scale.setScalar(1.38);
    cabFrame.add(f);
  });
  shop.add(cabFrame);

  // Stacked steel meter-chaya tumblers on counter end
  [0.0, 0.16, 0.32].forEach((ox) => {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.14, 12), std('#dfe4e8', 0.18, 0.92));
    mug.position.set(-0.2 + ox, 1.44, -1.88);
    shop.add(mug);
  });

  // ---------- AUTHENTIC ORIGINAL KERALA CHAYAKKADA KITCHEN (അടുക്കള) ----------
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.96, 1.15), std('#4a423b', 0.48, 0.2));
  kitchenCounter.position.set(-1.2, 0.72, -5.3);
  kitchenCounter.receiveShadow = true;
  shop.add(kitchenCounter);
  const kitchenTop = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.07, 1.24), std('#2c2e30', 0.22, 0.18));
  kitchenTop.position.set(-1.2, 1.23, -5.3);
  shop.add(kitchenTop);

  // Cream/warm ceramic kitchen tile backsplash across the entire cooking wall
  const backsplash = new THREE.Mesh(new THREE.BoxGeometry(12.9, 1.55, 0.05), std('#e6dfd0', 0.22, 0.06));
  backsplash.position.set(-1.2, 2.02, -5.92);
  shop.add(backsplash);
  const tileBorder = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.08, 0.07), std('#8f3422', 0.35, 0.05));
  tileBorder.position.set(-1.2, 2.78, -5.91);
  shop.add(tileBorder);
  const tileMidLine = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.05, 0.07), std('#b05d38', 0.35, 0.05));
  tileMidLine.position.set(-1.2, 1.98, -5.91);
  shop.add(tileMidLine);

  // Brushed stainless steel exhaust chimney hood above stove, boiler & kadai
  const hoodBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.46, 1.02), std('#aeb6be', 0.28, 0.86));
  hoodBody.position.set(-2.6, 3.12, -5.32);
  const hoodLip = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.07, 1.12), std('#c5ccd4', 0.22, 0.9));
  hoodLip.position.set(-2.6, 2.88, -5.3);
  const hoodDuct = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.55), std('#9aa2aa', 0.3, 0.82));
  hoodDuct.position.set(-2.6, 3.92, -5.58);
  const hoodLight = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 0.1),
    new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: '#ffcf7a', emissiveIntensity: 1.5 })
  );
  hoodLight.position.set(-2.6, 2.86, -5.18);
  shop.add(hoodBody, hoodLip, hoodDuct, hoodLight);

  // Anti-slip rubber kitchen runner mat along the cook's walkway
  const kMat = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.02, 1.15), std('#212426', 0.92, 0));
  kMat.position.set(-0.6, 0.25, -4.05);
  shop.add(kMat);

  // Gas Stove with glowing blue burner rings + LPG Cylinder & braided orange hose
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.72), std('#c5cbd1', 0.22, 0.88));
  stove.position.set(-3.9, 1.32, -5.28);
  shop.add(stove);
  const burnerFlameMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', emissive: '#38bdf8', emissiveIntensity: 1.8 });
  [-4.35, -3.45].forEach((bx) => {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 14), std('#1e1e1e', 0.45, 0.7));
    burner.position.set(bx, 1.41, -5.28);
    const flameRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16), burnerFlameMat);
    flameRing.rotation.x = Math.PI / 2;
    flameRing.position.set(bx, 1.435, -5.28);
    shop.add(burner, flameRing);
  });
  const lpg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.74, 14), std('#b91c1c', 0.38, 0.38));
  lpg.position.set(-6.4, 0.61, -5.15);
  const lpgReg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10), std('#cbd5e1', 0.3, 0.85));
  lpgReg.position.set(-6.4, 1.03, -5.15);
  const gasHose = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 8), std('#ea580c', 0.6, 0));
  gasHose.rotation.z = Math.PI / 2.2;
  gasHose.position.set(-5.45, 1.15, -5.45);
  shop.add(lpg, lpgReg, gasHose);

  // Twin Gleaming Brass Kerala Tea Boilers (Samovar) + Brass Tap Spouts
  [-4.35, -3.45].forEach((bx, bi) => {
    const scale = bi === 0 ? 1.15 : 0.92;
    const boiler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26 * scale, 0.29 * scale, 0.76 * scale, 18),
      std('#dca942', 0.22, 0.88)
    );
    boiler.position.set(bx, 1.34 + 0.38 * scale, -5.28);
    const boilerCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.26 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      std('#e2b24e', 0.2, 0.9)
    );
    boilerCap.position.set(bx, 1.34 + 0.76 * scale, -5.28);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 8), std('#e5ba5c', 0.2, 0.9));
    spout.rotation.x = Math.PI / 2;
    spout.position.set(bx, 1.56, -5.0 + 0.04);
    shop.add(boiler, boilerCap, spout);
    steamOrigins.push(new THREE.Vector3(SX + bx, 2.38, SZ - 5.28));
  });

  // Mortar & Pestle (Idikallu) for fresh ginger & cardamom + wooden chopping board
  const chopBoard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.38), std('#8d5b34', 0.78, 0));
  chopBoard.position.set(-2.75, 1.285, -5.0);
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.14, 12), std('#b08d57', 0.32, 0.75));
  mortar.position.set(-2.95, 1.36, -5.45);
  const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.18, 8), std('#d4a644', 0.28, 0.8));
  pestle.rotation.z = 0.35;
  pestle.position.set(-2.93, 1.44, -5.45);
  // Cloth arippa strainer & Meter Chaya stainless steel pulling tumblers
  const pullMug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.19, 14), std('#e3e8ec', 0.16, 0.94));
  pullMug1.position.set(-2.62, 1.36, -5.02);
  const pullMug2 = pullMug1.clone();
  pullMug2.position.set(-2.4, 1.36, -5.18);
  shop.add(chopBoard, mortar, pestle, pullMug1, pullMug2);

  // Hanging Steel Utensil Rail on tiled backsplash (ladles, skimmer & cloth tea sock arippa!)
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 4.8, 8), std('#cbd5e1', 0.22, 0.9));
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-2.4, 2.38, -5.82);
  shop.add(rail);
  [-4.1, -3.55, -2.95, -2.35, -1.75, -1.15].forEach((ux, ui) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.02), std('#d1d5db', 0.22, 0.9));
    handle.position.set(ux, 2.18, -5.8);
    shop.add(handle);
    if (ui === 1) {
      // Classic cloth tea sock strainer (arippa)
      const arippa = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 10), std('#ebe3d2', 0.92, 0));
      arippa.rotation.x = Math.PI;
      arippa.position.set(ux, 1.94, -5.79);
      shop.add(arippa);
    } else {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 12), std('#d1d5db', 0.22, 0.9));
      head.rotation.x = Math.PI / 2;
      head.position.set(ux, 1.98, -5.8);
      shop.add(head);
    }
  });

  // Big Cast-Iron Kadai Fryer for Pazham Pori / Vada
  const kadai = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.18, 18), std('#242628', 0.32, 0.82));
  kadai.position.set(-1.3, 1.34, -5.28);
  const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 18), std('#d4a02a', 0.1, 0.06));
  oil.position.set(-1.3, 1.42, -5.28);
  shop.add(kadai, oil);
  steamOrigins.push(new THREE.Vector3(SX - 1.3, 1.54, SZ - 5.28));

  // Traditional Kerala Clay Mannchatti Pots (curry/roast) + Puttu Kudam Steamer
  [-5.35, -4.92].forEach((px, pi) => {
    const pot = new THREE.Mesh(
      new THREE.SphereGeometry(pi === 0 ? 0.2 : 0.16, 14, 10),
      std('#8c4327', 0.82, 0.02)
    );
    pot.scale.y = 0.72;
    pot.position.set(px, 1.38, -5.26);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(pi === 0 ? 0.16 : 0.13, pi === 0 ? 0.19 : 0.15, 0.04, 12),
      std('#75361d', 0.82, 0.02)
    );
    lid.position.set(px, 1.52, -5.26);
    shop.add(pot, lid);
  });
  // Puttu Kudam (stacked steel cylinder steamer)
  const puttuBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 14), std('#d9dfe5', 0.2, 0.9));
  puttuBase.position.set(-0.3, 1.38, -5.28);
  const puttuTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 12), std('#e5ebf0', 0.18, 0.92));
  puttuTube.position.set(-0.3, 1.66, -5.28);
  shop.add(puttuBase, puttuTube);

  // Wide Flat Iron Tawa for Dosa / Porotta
  const tawa = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.39, 0.05, 18), std('#1e2022', 0.42, 0.8));
  tawa.position.set(0.6, 1.29, -5.28);
  shop.add(tawa);

  // Spice Anjarapetti & Tall Tea/Sugar/Coffee Canisters on prep section
  const spiceBox = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14), std('#d4dbe2', 0.2, 0.9));
  spiceBox.position.set(1.55, 1.31, -5.22);
  shop.add(spiceBox);
  ['#1e3a8a', '#991b1b', '#d97706'].forEach((col, i) => {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12), std(col, 0.32, 0.25));
    can.position.set(1.38 + i * 0.22, 1.38, -5.58);
    shop.add(can);
  });

  // Double Chrome Washing Sink + Wall-mounted Dish Drying Rack above sink
  const sink = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.72), std('#cbd1d7', 0.2, 0.9));
  sink.position.set(2.9, 1.29, -5.28);
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10), std('#e2e6ea', 0.18, 0.92));
  tap.position.set(2.9, 1.54, -5.56);
  shop.add(sink, tap);

  const dishRack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.36), std('#cbd5e1', 0.26, 0.86));
  dishRack.position.set(2.9, 2.25, -5.7);
  shop.add(dishRack);
  for (let gi = 0; gi < 5; gi++) {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.038, 0.12, 10),
      std('#e2e8f0', 0.15, 0.88)
    );
    glass.position.set(2.35 + gi * 0.26, 2.34, -5.68);
    shop.add(glass);
  }

  // Signature Hanging Nendran Banana Bunch (നേന്ത്രക്കുല) suspended near kitchen opening
  const hangingBunch = new THREE.Group();
  hangingBunch.position.set(0.35, 3.05, -1.9);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 6), std('#8d6e48', 0.9, 0));
  rope.position.y = 0.65;
  hangingBunch.add(rope);
  for (let row = 0; row < 4; row++) {
    for (let bi = 0; bi < 6; bi++) {
      const a = (bi / 6) * Math.PI * 2 + row * 0.35;
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.17, 5, 7), std(row === 0 ? '#ca8a04' : '#eab308', 0.56, 0));
      b.position.set(Math.cos(a) * 0.11, -row * 0.13, Math.sin(a) * 0.11);
      b.rotation.z = Math.cos(a) * 0.7;
      b.rotation.x = Math.sin(a) * 0.7;
      hangingBunch.add(b);
    }
  }
  shop.add(hangingBunch);

  // Jumbo Hollow Stocked Chayakkada Refrigerator with hinged swinging door
  const fridgeItems: Record<string, THREE.Object3D[]> = {
    milk: [],
    egg: [],
    banana: [],
    water: [],
    oil: [],
    spices: [],
  };
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(6.7, 0.24, -5.28);
  const fShellMat = std('#2b6cb0', 0.28, 0.42);
  const fInMat = std('#f0f6fa', 0.38, 0.05);
  const fBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.1, 0.1), fShellMat);
  fBack.position.set(0, 1.05, -0.4);
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.88), fShellMat);
  fLeft.position.set(-0.52, 1.05, 0);
  const fRight = fLeft.clone();
  fRight.position.x = 0.52;
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.88), fShellMat);
  fTop.position.set(0, 2.05, 0);
  const fBottom = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.88), fShellMat);
  fBottom.position.set(0, 0.06, 0);
  const fLiner = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.88, 0.02), fInMat);
  fLiner.position.set(0, 1.05, -0.34);
  const fLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.05, 0.08),
    new THREE.MeshStandardMaterial({ color: '#e6f7ff', emissive: '#bfefff', emissiveIntensity: 1.6 })
  );
  fLamp.position.set(0, 1.97, 0.05);
  fridgeGroup.add(fBack, fLeft, fRight, fTop, fBottom, fLiner, fLamp);

  [0.6, 1.1, 1.56].forEach((sy) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.7), std('#d9eef7', 0.22, 0.12));
    sh.position.set(0, sy, 0.0);
    fridgeGroup.add(sh);
  });

  [-0.31, -0.12, 0.07].forEach((mx) => {
    const carton = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), std('#f5f9fc', 0.42, 0.02));
    carton.position.set(mx, 1.72, 0.05);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.09, 0.145), std('#1e88e5', 0.35, 0.05));
    band.position.y = 0.02;
    carton.add(band);
    fridgeGroup.add(carton);
    fridgeItems.milk.push(carton);
  });
  [0.27, 0.38].forEach((wx) => {
    const wb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.32, 10),
      std('#7fd4f5', 0.12, 0.08, { transparent: true, opacity: 0.85 })
    );
    wb.position.set(wx, 1.74, 0.06);
    fridgeGroup.add(wb);
    fridgeItems.water.push(wb);
  });

  const eggTray = new THREE.Group();
  eggTray.position.set(-0.2, 1.13, 0.04);
  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.28), std('#c5b89e', 0.85, 0));
  eggTray.add(trayBase);
  for (let ex = -1; ex <= 1; ex++) {
    for (let ez = -0.5; ez <= 0.5; ez += 1) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), std('#f7f2e7', 0.38, 0));
      egg.scale.y = 1.25;
      egg.position.set(ex * 0.115, 0.055, ez * 0.1);
      eggTray.add(egg);
    }
  }
  fridgeGroup.add(eggTray);
  fridgeItems.egg.push(eggTray);

  [0.16, 0.31].forEach((sx, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 12), std(i === 0 ? '#d97706' : '#b91c1c', 0.32, 0.05));
    jar.position.set(sx, 1.24, 0.04);
    fridgeGroup.add(jar);
    fridgeItems.spices.push(jar);
  });

  const bananaBunch = new THREE.Group();
  bananaBunch.position.set(-0.2, 0.71, 0.06);
  for (let bi = 0; bi < 4; bi++) {
    const ban = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.2, 6, 8), std('#eab308', 0.54, 0));
    ban.rotation.z = Math.PI / 2.2;
    ban.rotation.y = (bi - 1.5) * 0.18;
    ban.position.set(0, bi * 0.018, (bi - 1.5) * 0.05);
    bananaBunch.add(ban);
  }
  fridgeGroup.add(bananaBunch);
  fridgeItems.banana.push(bananaBunch);

  const oilBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.084, 0.36, 12),
    std('#e6b84c', 0.18, 0.05, { transparent: true, opacity: 0.92 })
  );
  oilBottle.position.set(0.26, 0.8, 0.05);
  fridgeGroup.add(oilBottle);
  fridgeItems.oil.push(oilBottle);

  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(0.54, 1.05, 0.44);
  const fDoor = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.02, 0.08), fShellMat);
  fDoor.position.set(-0.54, 0, 0);
  fDoor.castShadow = true;
  const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.08), std('#e5e7eb', 0.18, 0.92));
  fHandle.position.set(-0.96, 0.2, 0.07);
  fridgeDoorPivot.add(fDoor, fHandle);
  fridgeGroup.add(fridgeDoorPivot);
  shop.add(fridgeGroup);

  // Wide Overhead Teak Storage Shelves with Spice/Tea/Sugar Jars
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.09, 0.46), woodMat);
  shelf.position.set(-1.5, 2.55, -5.78);
  shop.add(shelf);
  ['#c0392b', '#e67e22', '#f1c40f', '#2ecc71', '#ecf0f1', '#8e44ad', '#d35400', '#16a085', '#e74c3c'].forEach((col, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 12), std(col, 0.3, 0.08));
    jar.position.set(-4.8 + i * 0.82, 2.75, -5.76);
    shop.add(jar);
  });

  // 6 Spacious Dining Tables + 12 Chairs (4 inside grand hall + 2 outdoor verandah)
  const tableCoords = [
    { x: 4.0, z: 0.4 },
    { x: 4.0, z: 3.3 },
    { x: 0.4, z: 2.2 },
    { x: -4.2, z: 2.2 },
    { x: -4.2, z: 7.8 }, // Outdoor verandah L
    { x: 4.0, z: 7.8 },  // Outdoor verandah R
  ];
  tableCoords.forEach((tc, idx) => {
    const tbl = new THREE.Group();
    tbl.position.set(tc.x, tc.z > 6.2 ? 0 : 0.24, tc.z);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.075, 1.02), woodMat);
    top.position.y = 0.76;
    top.castShadow = true;
    top.receiveShadow = true;
    tbl.add(top);
    [
      [-0.76, -0.4],
      [0.76, -0.4],
      [-0.76, 0.4],
      [0.76, 0.4],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), woodMat);
      leg.position.set(lx, 0.38, lz);
      tbl.add(leg);
    });
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10), std('#7ec8e3', 0.14, 0.12, { transparent: true, opacity: 0.78 }));
    bottle.position.set(0.54, 0.91, -0.2);
    tbl.add(bottle);

    const plateGroup = new THREE.Group();
    plateGroup.position.set(0, 0.8, 0);
    tbl.add(plateGroup);

    const dirtyOverlay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.05, 10),
      std('#8c7f70', 0.5, 0.4)
    );
    dirtyOverlay.position.set(-0.2, 0.82, 0.1);
    dirtyOverlay.visible = false;
    tbl.add(dirtyOverlay);

    shop.add(tbl);

    [-0.8, 0.8].forEach((cz, ci) => {
      const chair = new THREE.Group();
      chair.position.set(tc.x, tc.z > 6.2 ? 0 : 0.24, tc.z + cz);
      chair.rotation.y = ci === 0 ? 0 : Math.PI;
      const cMat = std(idx % 2 === 0 ? '#2b6cb0' : '#b83227', 0.42, 0.06);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), cMat);
      seat.position.y = 0.44;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.05), cMat);
      back.position.set(0, 0.66, -0.2);
      chair.add(seat, back);
      [-0.19, 0.19].forEach((lx) => {
        [-0.18, 0.18].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.44, 6), cMat);
          leg.position.set(lx, 0.22, lz);
          chair.add(leg);
        });
      });
      shop.add(chair);

      seatSlots.push({
        tableIndex: idx,
        x: SX + tc.x,
        z: SZ + tc.z + cz,
        yaw: ci === 0 ? 0 : Math.PI,
        tableX: SX + tc.x,
        tableZ: SZ + tc.z,
        occupiedBy: null,
        dirty: false,
        plateGroup,
        dirtyOverlay,
      });
    });

    interactables.push({
      id: `table_${idx}`,
      label: `Clean Table ${idx + 1}`,
      kind: 'table_clean',
      x: SX + tc.x,
      z: SZ + tc.z,
      radius: 2.2,
    });
  });

  // Exterior Props: Water barrel, Dustbin, Hibiscus flower pots
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.94, 14), std('#1e4e8c', 0.46, 0.12));
  barrel.position.set(9.7, 0.47, 2.5);
  shop.add(barrel);
  const dustbin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.6, 10), std('#2f7d44', 0.55, 0.06));
  dustbin.position.set(-9.6, 0.3, 4.2);
  shop.add(dustbin);
  [-7.4, 7.4].forEach((fx) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.4, 12), std('#a84d2a', 0.84, 0));
    pot.position.set(fx, 0.44, 6.9);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), std('#2f6d2c', 0.8, 0));
    bush.position.set(fx, 0.8, 6.9);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), std('#e53e3e', 0.58, 0));
    flower.position.set(fx + 0.14, 1.0, 6.96);
    shop.add(pot, bush, flower);
  });

  group.add(shop);
  mapLandmarks.push({ name: 'Chayakkada', x: SX, z: SZ, color: '#e59a34' });

  // Shop wall colliders (front stays wide open for walking straight inside!)
  addBoxCollider(SX, SZ - 6.1, 18.2, 0.72); // Back wall
  addBoxCollider(SX - 8.8, SZ, 0.65, 12.8); // Left wall
  addBoxCollider(SX + 8.8, SZ, 0.65, 12.8); // Right wall

  // Solid colliders for all expanded interior furniture & props
  addBoxCollider(SX - 3.4, SZ - 1.9, 7.0, 1.12); // Main counter & display cabinet
  addBoxCollider(SX - 1.2, SZ - 5.3, 13.0, 1.24); // Back kitchen counter
  addBoxCollider(SX + 6.7, SZ - 5.28, 1.16, 0.92); // Jumbo Refrigerator
  addBoxCollider(SX - 6.4, SZ - 5.15, 0.52, 0.52); // LPG Cylinder
  tableCoords.forEach((tc) => {
    addBoxCollider(SX + tc.x, SZ + tc.z, 1.78, 1.04); // Dining table
    addBoxCollider(SX + tc.x, SZ + tc.z - 0.8, 0.48, 0.46); // Back chair
    addBoxCollider(SX + tc.x, SZ + tc.z + 0.8, 0.48, 0.46); // Front chair
  });
  addBoxCollider(SX + 9.7, SZ + 2.5, 0.78, 0.78); // Water barrel
  addBoxCollider(SX - 9.6, SZ + 4.2, 0.52, 0.52); // Dustbin
  addBoxCollider(SX - 7.4, SZ + 6.9, 0.62, 0.62); // Flower pot L
  addBoxCollider(SX + 7.4, SZ + 6.9, 0.62, 0.62); // Flower pot R
  pillarXs.forEach((px) => addBoxCollider(SX + px, SZ + 5.95, 0.52, 0.52)); // 5 verandah pillars

  // Register shop interactables in exact world coordinates
  interactables.push(
    { id: 'tea_boiler', label: 'Brew Original Kerala Chaya (Samovar)', kind: 'cook_tea', x: SX - 3.9, z: SZ - 3.6, radius: 2.5 },
    { id: 'fryer', label: 'Fry Snacks (Pazham Pori / Vada / Samosa)', kind: 'cook_fry', x: SX - 1.3, z: SZ - 3.6, radius: 2.4 },
    { id: 'tawa', label: 'Cook Mains (Dosa / Porotta / Biriyani)', kind: 'cook_tawa', x: SX + 0.6, z: SZ - 3.6, radius: 2.4 },
    { id: 'sink', label: 'Wash Dishes at Double Sink', kind: 'sink', x: SX + 2.9, z: SZ - 3.6, radius: 2.2 },
    { id: 'fridge', label: 'Open Refrigerator (Take Ingredients)', kind: 'fridge', x: SX + 6.7, z: SZ - 3.8, radius: 2.4 },
    { id: 'cash_register', label: 'Cash Register & Shop Menu', kind: 'cash_register', x: SX - 5.6, z: SZ - 0.6, radius: 2.5 },
    { id: 'drinks_counter', label: 'Make Cold Drinks / Serve', kind: 'cook_drink', x: SX - 1.2, z: SZ - 0.6, radius: 2.2 },
    { id: 'switch_lights', label: 'Toggle Shop Lights', kind: 'switch_lights', x: SX + 8.0, z: SZ + 3.2, radius: 2.3 },
    { id: 'switch_fans', label: 'Toggle Ceiling Fans', kind: 'switch_fans', x: SX + 8.0, z: SZ + 1.0, radius: 2.1 },
    { id: 'shutter_ctrl', label: 'Open / Close Shop Shutter', kind: 'shutter', x: SX - 7.8, z: SZ + 6.1, radius: 2.3 },
    { id: 'delivery_board', label: 'Delivery Orders Board', kind: 'delivery_board', x: SX + 9.2, z: SZ + 6.0, radius: 2.5 }
  );

  // ---------- OTHER KERALA VILLAGE BUILDINGS ----------
  const addVillageBuilding = (
    name: string,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    wallColor: string,
    signBg: string,
    signText: string,
    signSub: string,
    landmarkColor: string
  ) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(wallColor, 0.84, 0.02));
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    b.add(body);
    const roof = makeGabledRoof(w + 1.4, d + 1.4, 1.8, tex);
    roof.position.y = h;
    b.add(roof);
    // Door + Windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.14), woodMat);
    door.position.set(0, 1.15, d / 2 + 0.02);
    b.add(door);
    [-w / 3.4, w / 3.4].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.12), std('#283b4a', 0.25, 0.4));
      win.position.set(wx, h * 0.55, d / 2 + 0.02);
      b.add(win);
    });
    const sTex = tex.makeShopSign(signText, signSub, signBg, '#f4be55');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.82, 5.2), 1.15), std('#ffffff', 0.45, 0, { map: sTex }));
    sign.position.set(0, h - 0.55, d / 2 + 0.12);
    b.add(sign);
    addContactShadow(b, tex.shadowBlob, w + 3, d + 3, 0.34);
    group.add(b);
    addBoxCollider(x, z, w, d);
    mapLandmarks.push({ name, x, z, color: landmarkColor });
  };

  addVillageBuilding('Bakery', -24, -2, 8.5, 3.8, 6.8, '#efe5d0', '#5a2328', 'ബേക്കറി', 'MALABAR BAKERY', '#f97316');
  addVillageBuilding('Grocery Shop', 24, -2, 9.0, 3.8, 6.8, '#e8e2d2', '#1d4d3a', 'പലചരക്ക്', 'VILLAGE GROCERY', '#22c55e');
  addVillageBuilding('Restaurant', -24, 34, 11.0, 4.2, 8.0, '#f0e2ce', '#7c2d12', 'ഭക്ഷണശാല', 'SPICE RESTAURANT', '#ef4444');
  addVillageBuilding('School', -40, 34, 14.0, 5.2, 9.0, '#f5f0c8', '#1e3a8a', 'സ്കൂൾ', 'VILLAGE GOVT SCHOOL', '#60a5fa');
  addVillageBuilding('Garage', 42, -2, 10.5, 4.2, 7.6, '#d9dce0', '#334155', 'വർക്ക്ഷോപ്പ്', 'AUTO GARAGE', '#94a3b8');

  // Visible ingredient crates & sacks right outside Village Grocery Shop
  const groceryCrates = new THREE.Group();
  groceryCrates.position.set(24, 0, 2.2);
  [
    { x: -2.6, col: '#eab308', h: 0.55 }, // Banana crate
    { x: -1.6, col: '#f5f0e1', h: 0.65 }, // Rice/flour sack
    { x: 1.6, col: '#b91c1c', h: 0.52 }, // Spice/masala crate
    { x: 2.6, col: '#2563eb', h: 0.58 }, // Milk crate
  ].forEach((cr) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.8, cr.h, 0.7), woodMat);
    crate.position.set(cr.x, cr.h / 2, 0);
    crate.castShadow = true;
    const goods = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.58), std(cr.col, 0.65, 0));
    goods.position.set(cr.x, cr.h + 0.06, 0);
    groceryCrates.add(crate, goods);
    addBoxCollider(24 + cr.x, 2.2, 0.82, 0.72);
  });
  group.add(groceryCrates);

  interactables.push(
    { id: 'grocery_shop', label: 'Buy Ingredients at Village Grocery Shop', kind: 'grocery', x: 24, z: 3.4, radius: 3.6 },
    { id: 'bakery_prop', label: 'Bakery Investment (Buy Share)', kind: 'property_bakery', x: -24, z: 3.2, radius: 3.2 },
    { id: 'garage_srv', label: 'Auto Garage (Repair & Refuel)', kind: 'garage', x: 42, z: 3.4, radius: 3.5 }
  );

  // Traditional Tiled House (Buyable!)
  addVillageBuilding('Traditional House', -34, -26, 11.5, 4.0, 9.5, '#f2e8d5', '#3d2817', 'തറവാട്', 'TRADITIONAL HOUSE (₹1500)', '#d97706');
  interactables.push(
    { id: 'prop_trad', label: 'Traditional House / Sleep', kind: 'property_trad', x: -34, z: -19.5, radius: 3.5 },
    { id: 'bed_trad', label: 'Sleep until Morning', kind: 'bed', x: -30.5, z: -19.5, radius: 2.5 }
  );

  // Modern Kerala Villa (Buyable 2-storey!)
  const villa = new THREE.Group();
  villa.position.set(36, 0, -26);
  const vLower = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.6, 8.8), std('#f3f1ec', 0.72, 0.02));
  vLower.position.y = 1.8;
  vLower.castShadow = true;
  const vUpper = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.4, 7.4), std('#e6e2da', 0.72, 0.02));
  vUpper.position.set(0.6, 5.2, -0.4);
  vUpper.castShadow = true;
  const vAccent = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.35, 9.2), std('#3b3a36', 0.65, 0.1));
  vAccent.position.y = 3.6;
  const vBalcGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 0.12), std('#5da3c7', 0.12, 0.5, { transparent: true, opacity: 0.45 }));
  vBalcGlass.position.set(0.6, 4.2, 3.4);
  const vTopRoof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 8.2), std('#33322e', 0.6, 0.1));
  vTopRoof.position.set(0.6, 7.0, -0.4);
  villa.add(vLower, vUpper, vAccent, vBalcGlass, vTopRoof);
  addContactShadow(villa, tex.shadowBlob, 13, 11, 0.35);
  group.add(villa);
  addBoxCollider(36, -26, 10.6, 8.8);
  mapLandmarks.push({ name: 'Modern Villa', x: 36, z: -26, color: '#f59e0b' });
  interactables.push({ id: 'prop_mod', label: 'Modern Kerala Villa (₹3200)', kind: 'property_mod', x: 36, z: -19.5, radius: 3.5 });

  // Petrol Pump Canopy & Dispensers
  const pump = new THREE.Group();
  pump.position.set(-44, 0, 6);
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 7), std('#a8a8a8', 0.8, 0.05));
  pBase.position.y = 0.09;
  const pCanopy = new THREE.Mesh(new THREE.BoxGeometry(11, 0.7, 7.8), std('#1e5aa8', 0.45, 0.1));
  pCanopy.position.y = 4.6;
  pCanopy.castShadow = true;
  const pStripe = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.2, 7.9), std('#f5b82e', 0.4, 0.1));
  pStripe.position.y = 4.45;
  pump.add(pBase, pCanopy, pStripe);
  [-3.8, 3.8].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 10), std('#e5e7eb', 0.4, 0.5));
    col.position.set(px, 2.2, 0);
    pump.add(col);
  });
  [-1.6, 1.6].forEach((px) => {
    const disp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.65, 0.55), std('#e11d48', 0.35, 0.3));
    disp.position.set(px, 0.92, 0);
    pump.add(disp);
  });
  group.add(pump);
  [-3.8, 3.8].forEach((px) => addBoxCollider(-44 + px, 6, 0.48, 0.48));
  [-1.6, 1.6].forEach((px) => addBoxCollider(-44 + px, 6, 0.74, 0.6));
  mapLandmarks.push({ name: 'Petrol Pump', x: -44, z: 6, color: '#ec4899' });
  interactables.push({ id: 'fuel_pump', label: 'Refuel Vehicle (₹50)', kind: 'fuel_pump', x: -44, z: 11.2, radius: 5.5 });

  // Bus Stop Shelter
  const busStop = new THREE.Group();
  busStop.position.set(34, 0, 12);
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 0.2), std('#cbd5e1', 0.6, 0.3));
  bsBack.position.set(0, 1.3, -1.1);
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 3.0), std('#1e4e8c', 0.5, 0.4));
  bsRoof.position.set(0, 2.7, 0);
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 0.6), woodMat);
  bsBench.position.set(0, 0.24, -0.5);
  busStop.add(bsBack, bsRoof, bsBench);
  group.add(busStop);
  addBoxCollider(34, 10.9, 5.6, 0.4);
  addBoxCollider(34, 11.5, 4.4, 0.65);
  mapLandmarks.push({ name: 'Bus Stop', x: 34, z: 12, color: '#eab308' });

  // Village Market Stalls (Colorful Tarpaulins)
  [
    { x: 10, z: 32, c: '#d97706' },
    { x: 16, z: 32, c: '#2b6cb0' },
    { x: 22, z: 32, c: '#b83227' },
  ].forEach((ms) => {
    const stall = new THREE.Group();
    stall.position.set(ms.x, 0, ms.z);
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.6), woodMat);
    tbl.position.y = 0.45;
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 2.4), std(ms.c, 0.85, 0));
    tarp.position.set(0, 2.45, 0);
    tarp.rotation.x = 0.12;
    stall.add(tbl, tarp);
    [-1.6, 1.6].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), woodMat);
      pole.position.set(px, 1.2, -0.7);
      stall.add(pole);
    });
    group.add(stall);
    addBoxCollider(ms.x, ms.z, 3.4, 1.6);
  });
  mapLandmarks.push({ name: 'Market', x: 16, z: 32, color: '#a855f7' });

  // Village Notice Board + Bike Race Start Flag
  const noticeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 0.12), std('#3e2723', 0.8, 0));
  noticeBoard.position.set(9.8, 1.6, 8.5);
  const nbPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), woodMat);
  nbPostL.position.set(9.0, 1.1, 8.5);
  const nbPostR = nbPostL.clone();
  nbPostR.position.x = 10.6;
  group.add(noticeBoard, nbPostL, nbPostR);
  addBoxCollider(9.8, 8.5, 1.8, 0.35);
  interactables.push({ id: 'notice_board', label: 'Village Notice Board & Weather', kind: 'notice_board', x: 9.8, z: 9.4, radius: 2.2 });
  interactables.push({ id: 'race_start', label: 'Start Village Bike Race (₹150 Prize)', kind: 'race_start', x: -16, z: 13.5, radius: 3.0 });

  // Football Ground + Goalposts + Kickable Football
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 20),
    std('#ffffff', 0.92, 0, { map: tex.footballPitch })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(42, 0.03, 38);
  pitch.receiveShadow = true;
  group.add(pitch);
  const postMat = std('#f8f9fa', 0.35, 0.4);
  [42 - 15.8, 42 + 15.8].forEach((gx) => {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 5.4), postMat);
    crossbar.position.set(gx, 2.2, 38);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), postMat);
    p1.position.set(gx, 1.1, 38 - 2.62);
    const p2 = p1.clone();
    p2.position.z = 38 + 2.62;
    group.add(crossbar, p1, p2);
    addBoxCollider(gx, 38 - 2.62, 0.28, 0.28);
    addBoxCollider(gx, 38 + 2.62, 0.28, 0.28);
  });
  const football = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), std('#f5f5f5', 0.45, 0.05));
  football.position.set(42, 0.32, 38);
  football.castShadow = true;
  group.add(football);
  mapLandmarks.push({ name: 'Football Ground', x: 42, z: 38, color: '#4ade80' });
  interactables.push({ id: 'football_kick', label: 'Kick Football', kind: 'football_kick', x: 42, z: 38, radius: 2.2 });

  // ---------- STREETLIGHTS & ELECTRICITY POLES ----------
  const poleMat = std('#6b7280', 0.78, 0.15);
  [-48, -28, -10, 8, 26, 44].forEach((lx) => {
    const sl = new THREE.Group();
    sl.position.set(lx, 0, 12.6);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
    post.position.y = 3.1;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.8), poleMat);
    arm.position.set(0, 6.0, 0.8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff6d1',
      emissive: '#ffd26b',
      emissiveIntensity: 0,
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.46), bulbMat);
    bulb.position.set(0, 5.9, 1.55);
    const pLight = new THREE.PointLight('#ffd27a', 0, 22, 1.4);
    pLight.position.set(0, 5.6, 1.6);
    sl.add(post, arm, bulb, pLight);
    group.add(sl);
    addBoxCollider(lx, 12.6, 0.34, 0.34);
    streetLights.push(pLight);
    streetBulbMats.push(bulbMat);
  });

  // ---------- COCONUT PLANTATIONS & BANANA GARDENS ----------
  const palmSpots: Array<[number, number, number]> = [
    [-12, -10, 10.5], [-6, -15, 9.2], [6, -14, 11.2], [13, -10, 9.8], [16, -24, 10.0],
    [-20, -14, 10.4], [-26, -12, 8.8], [-44, -18, 11.5], [-46, -28, 9.8], [-22, -32, 10.2],
    [28, -14, 9.6], [48, -22, 11.0], [50, -32, 10.4], [52, 10, 9.5], [56, 26, 10.8],
    [-54, 16, 10.0], [-56, 28, 11.4], [-34, 48, 10.2], [-18, 48, 9.4], [4, 46, 10.6],
    [22, 50, 9.9], [48, 52, 11.2], [62, 42, 10.0], [60, -8, 10.5], [-60, -8, 9.7],
    // Along far riverbank
    [-40, -60, 11.0], [-22, -62, 10.0], [0, -60, 11.5], [18, -62, 9.8], [36, -60, 10.6],
    [52, -64, 11.0], [-56, -62, 10.2],
  ];
  palmSpots.forEach(([px, pz, h], i) => {
    const palm = createCoconutPalm(h, (i % 2 === 0 ? 1 : -1) * (0.6 + (i % 3) * 0.35));
    palm.position.set(px, 0, pz);
    palm.rotation.y = i * 1.15;
    group.add(palm);
    addBoxCollider(px, pz, 0.6, 0.6);
    if (palm.children[1]) palmCrowns.push(palm.children[1]);
  });

  // Banana garden beside Chayakkada & behind Traditional House
  [
    [11.5, -2.5, 1.05], [13.2, -4.5, 0.9], [10.8, -6.2, 1.12], [14.2, -1.8, 0.85],
    [-17, -9, 1.0], [-18.5, -11, 0.92], [-42, -26, 1.1], [-40, -29, 0.95],
  ].forEach(([bx, bz, s]) => {
    const bp = createBananaPlant(s);
    bp.position.set(bx, 0, bz);
    group.add(bp);
    addBoxCollider(bx, bz, 0.42, 0.42);
  });

  // ---------- DELIVERY WAYPOINT BEACON & BIKE RACE RING ----------
  const deliveryBeacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.4, 16, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 8;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.14, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.25;
  deliveryBeacon.add(beam, ring);
  deliveryBeacon.visible = false;
  group.add(deliveryBeacon);

  const raceRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.22, 10, 28),
    new THREE.MeshBasicMaterial({ color: '#22c55e' })
  );
  raceRing.position.set(0, 2.2, 18);
  raceRing.visible = false;
  group.add(raceRing);

  return {
    group,
    colliders,
    interactables,
    shopLights,
    shopBulbMats,
    streetLights,
    streetBulbMats,
    fans,
    shutterMesh,
    riverWater,
    puddles,
    roadMat,
    football,
    seatSlots,
    palmCrowns,
    deliveryBeacon,
    raceRing,
    steamOrigins,
    doorPivot,
    fridgeDoorPivot,
    fridgeItems,
    mapLandmarks,
  };
}
