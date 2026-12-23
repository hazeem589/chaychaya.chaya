import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VillageAudio } from './audio';
import { createCharacterRig, createFoodMesh, createVehicleModel, type CharacterRig, type VehicleModel } from './models';
import { MultiplayerClient } from './net';
import { createTextureLibrary, type TextureLibrary } from './textures';
import {
  DEFAULT_SETTINGS,
  DELIVERY_SPOTS,
  MENU_ITEMS,
  NPC_PROFILES,
  OBJECTIVES,
  PROPERTIES,
  VEHICLE_SPAWNS,
  getMenuItem,
  type CameraMode,
  type ChatMessage,
  type DeliveryOrder,
  type GameSnapshot,
  type GraphicsSettings,
  type InteractPrompt,
  type NpcCustomerInfo,
  type PlayerCustomization,
  type RemotePlayer,
  type RoomShopState,
  type VehicleDef,
  type WeatherType,
} from './types';
import { buildKeralaVillage, type VillageWorld } from './world';

const SAVE_KEY = 'chayakkada_save_v1';

const RACE_CHECKPOINTS = [
  { x: -24, z: 18 },
  { x: -42, z: 18 },
  { x: -10, z: 4 },
  { x: -10, z: -26 },
  { x: -10, z: -48 },
  { x: 18, z: -12 },
  { x: 34, z: 18 },
  { x: 4, z: 18 },
];

// Reusable math helpers outside animation loop (zero GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

interface LiveVehicle {
  def: VehicleDef;
  model: VehicleModel;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steer: number;
  fuel: number;
  headlights: boolean;
  indicator: 'none' | 'left' | 'right';
}

interface LiveNpc {
  profile: (typeof NPC_PROFILES)[number];
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  state: 'walking' | 'entering' | 'waiting' | 'eating' | 'paying' | 'leaving';
  targetX: number;
  targetZ: number;
  seatIndex: number;
  orderItem: string;
  timer: number;
  patience: number;
  walkPhase: number;
  foodMesh: THREE.Group | null;
}

interface RemoteRigEntry {
  rig: CharacterRig;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  speed: number;
  animState: string;
  emoteUntil: number;
}

export interface EngineCallbacks {
  onSnapshot: (snap: GameSnapshot) => void;
  onOpenModal: (modal: string, payload?: any) => void;
  onNetStatus: (status: 'connecting' | 'online' | 'offline') => void;
  onRoomInfo: (info: { roomId: string; roomName: string; isPrivate: boolean; playerCount: number }) => void;
  onChat: (messages: ChatMessage[]) => void;
  onRemotePlayers: (players: RemotePlayer[]) => void;
}

export class ChayakkadaEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private tex!: TextureLibrary;
  private world!: VillageWorld;
  private audio = new VillageAudio();
  private net: MultiplayerClient;

  // Lighting
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyColor = new THREE.Color('#8ec5e8');
  private fog!: THREE.FogExp2;

  // Particles
  private rainPoints!: THREE.Points;
  private rainPos!: Float32Array;
  private steamPoints!: THREE.Points;
  private steamPos!: Float32Array;
  private thunderTimer = 7;

  // Player
  private playerRig!: CharacterRig;
  private fpHands!: THREE.Group;
  private fpHeldMount!: THREE.Group;
  private fpHeldMesh: THREE.Object3D | null = null;
  private tpHeldMesh: THREE.Object3D | null = null;
  private heldItemId: string | null = null;
  private px = 3.5;
  private py = 0;
  private pz = 9.2;
  private pvy = 0;
  private yaw = 0; // Faces directly into grand Chayakkada (-Z)
  private pitch = -0.02;
  private grounded = true;
  private walkPhase = 0;
  private footstepTimer = 0;
  private cameraMode: CameraMode = 'first_person';
  private started = false;
  private pausedForModal = false;

  // Economy & Progress
  private money = 650;
  private totalEarned = 0;
  private job = 'tea_shop_owner';
  private profile: PlayerCustomization = {
    name: 'ProGamer',
    shirtColor: '#e8e2d5',
    munduColor: '#f7f3e8',
    skinTone: '#b07b52',
    hairStyle: 0,
  };
  private inventory: Record<string, number> = {
    milk: 8,
    tea_powder: 8,
    coffee_powder: 5,
    sugar: 10,
    water: 15,
    flour: 8,
    banana: 8,
    oil: 8,
    spices: 8,
    egg: 8,
    meat: 5,
  };
  private preparedFood: Record<string, number> = {
    normal_chaya: 2,
    pazham_pori: 2,
  };
  private fridgeOpen = false;
  private fridgeStock: Record<string, number> = {
    milk: 6,
    egg: 6,
    banana: 5,
    water: 8,
    oil: 3,
    spices: 4,
    flour: 3,
    sugar: 4,
  };
  private ownedVehicles: string[] = ['veh_scooter_1', 'veh_cycle_1'];
  private ownedProperties: string[] = [];
  private progress: Record<string, number> = {};
  private claimedRewards: Set<string> = new Set();

  // Shop state (synced with server when online)
  private shop: RoomShopState = {
    open: true,
    lightsOn: true,
    fansOn: true,
    shuttersOpen: true,
    stoveOn: false,
    upgradeLevel: 1,
    hiredWorkers: 0,
    revenueToday: 0,
    cupsSold: 0,
    snacksSold: 0,
    ordersCompleted: 0,
    prices: Object.fromEntries(MENU_ITEMS.map((m) => [m.id, m.defaultPrice])),
    offers: {},
  };

  // World time & weather
  private timeOfDay = 16.5;
  private weather: WeatherType = 'sunny';
  private settings: GraphicsSettings = { ...DEFAULT_SETTINGS };

  // Dynamic Entities
  private vehicles: LiveVehicle[] = [];
  private activeVehicle: LiveVehicle | null = null;
  private npcs: LiveNpc[] = [];
  private remoteMap = new Map<string, RemoteRigEntry>();
  private remoteList: RemotePlayer[] = [];
  private chatLog: ChatMessage[] = [];
  private roomId = 'malabar-morning';
  private roomName = 'Malabar Junction (Public)';
  private isPrivateRoom = false;

  // Deliveries, Football, Race
  private deliveries: DeliveryOrder[] = [];
  private activeDeliveryId: string | null = null;
  private footballVel = new THREE.Vector3();
  private goalsScored = 0;
  private raceActive = false;
  private raceCheckpoint = 0;
  private raceTime = 0;

  // Inputs
  private keys = new Set<string>();
  private dragLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private touchMove = { x: 0, y: 0 };
  private touchRun = false;

  // Loop & Telemetry
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fps = 60;
  private snapTimer = 0;
  private toastText: string | null = null;
  private toastUntil = 0;
  private currentPrompt: InteractPrompt | null = null;
  private workerServeTimer = 0;
  private currentRoomPlayers = 1;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;

    this.loadLocalSave();

    this.net = new MultiplayerClient({
      onStatus: (s) => this.cb.onNetStatus(s),
      onInit: (data) => {
        this.roomId = data.roomId;
        this.roomName = data.roomName;
        this.isPrivateRoom = data.isPrivate;
        this.timeOfDay = data.timeOfDay;
        this.weather = data.weather;
        this.shop = data.shop;
        this.tex.updateMenuBoard(this.shop.prices, this.shop.offers);
        this.chatLog = data.chat;
        this.cb.onChat([...this.chatLog]);
        this.clearRemotes();
        for (const p of data.players) {
          if (p.id !== data.selfId) this.upsertRemote(p);
        }
        this.currentRoomPlayers = Math.max(1, data.players.length);
        this.cb.onRoomInfo({
          roomId: this.roomId,
          roomName: this.roomName,
          isPrivate: this.isPrivateRoom,
          playerCount: this.currentRoomPlayers,
        });
        this.cb.onRemotePlayers(this.remoteList);
        this.addProgress('join_room', 1);
      },
      onPlayerJoined: (p) => {
        this.upsertRemote(p);
        this.currentRoomPlayers = this.remoteMap.size + 1;
        this.cb.onRoomInfo({ roomId: this.roomId, roomName: this.roomName, isPrivate: this.isPrivateRoom, playerCount: this.currentRoomPlayers });
        this.cb.onRemotePlayers(this.remoteList);
        this.showToast(`${p.name} joined the village`);
      },
      onPlayerLeft: (id) => {
        const entry = this.remoteMap.get(id);
        if (entry) {
          this.scene.remove(entry.rig.group);
          this.remoteMap.delete(id);
        }
        this.remoteList = this.remoteList.filter((r) => r.id !== id);
        this.currentRoomPlayers = this.remoteMap.size + 1;
        this.cb.onRoomInfo({ roomId: this.roomId, roomName: this.roomName, isPrivate: this.isPrivateRoom, playerCount: this.currentRoomPlayers });
        this.cb.onRemotePlayers(this.remoteList);
      },
      onPlayerMoved: (p) => {
        const entry = this.remoteMap.get(p.id);
        if (entry) {
          entry.targetX = p.x;
          entry.targetY = p.y;
          entry.targetZ = p.z;
          entry.targetYaw = p.yaw;
          entry.speed = p.speed;
          entry.animState = p.animState;
        }
        const meta = this.remoteList.find((r) => r.id === p.id);
        if (meta) {
          meta.x = p.x;
          meta.z = p.z;
        }
      },
      onPlayerUpdated: (p) => {
        if (p.id !== this.net.selfId) this.upsertRemote(p);
      },
      onPlayerEmote: (id, emote, until) => {
        if (id === this.net.selfId) {
          this.showToast(`You: ${emote}`);
          return;
        }
        const entry = this.remoteMap.get(id);
        if (entry && entry.rig.setEmote) {
          entry.rig.setEmote(emote);
          entry.emoteUntil = until;
        }
      },
      onChat: (msg) => {
        if (this.chatLog.some((m) => m.id === msg.id)) return;
        this.chatLog = [...this.chatLog.slice(-60), msg];
        this.cb.onChat(this.chatLog);
      },
      onShopUpdated: (shop) => {
        this.shop = shop;
        this.tex.updateMenuBoard(shop.prices, shop.offers);
      },
      onWorldUpdated: (t, w) => {
        this.timeOfDay = t;
        this.weather = w;
      },
      onMoneySync: (m) => {
        this.money = m;
      },
    });

    this.initThree();
    this.seedDeliveries();
    this.bindEvents();
    this.lastTime = performance.now();
    this.emitSnapshot();
    this.tick();
  }

  private initThree() {
    this.isSoftwareGl = (() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // WebGL context safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor;
    this.fog = new THREE.FogExp2('#a8cde0', 0.0085);
    this.scene.fog = this.fog;

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.12, this.settings.renderDistance);

    // Balanced warm/cool outdoor rig
    this.hemiLight = new THREE.HemisphereLight('#b5dcf5', '#5a4d3b', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff0cf', 2.0);
    this.sunLight.position.set(38, 46, 32);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 160;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    // Procedural Textures & Village
    this.tex = createTextureLibrary(this.renderer.capabilities.getMaxAnisotropy());
    this.tex.updateMenuBoard(this.shop.prices, this.shop.offers);
    this.world = buildKeralaVillage(this.tex);
    this.scene.add(this.world.group);

    // Player Character Rig
    this.playerRig = createCharacterRig({
      shirtColor: this.profile.shirtColor,
      munduColor: this.profile.munduColor,
      skinTone: this.profile.skinTone,
      hairStyle: this.profile.hairStyle,
      shadowTex: this.tex.shadowBlob,
    });
    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.scene.add(this.playerRig.group);

    // Subtle First-Person Hands (visible in first-person on foot)
    this.fpHands = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: this.profile.skinTone, roughness: 0.78 });
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.3), skinMat);
    lHand.position.set(-0.27, -0.29, -0.48);
    lHand.rotation.set(0.18, 0.14, 0);
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.3), skinMat);
    rHand.position.set(0.27, -0.29, -0.48);
    rHand.rotation.set(0.18, -0.14, 0);
    this.fpHands.add(lHand, rHand);
    this.fpHeldMount = new THREE.Group();
    this.fpHeldMount.position.set(0.24, -0.24, -0.49);
    this.fpHands.add(this.fpHeldMount);
    this.fpHands.visible = false;
    this.camera.add(this.fpHands);
    this.scene.add(this.camera);
    this.syncFridgeVisuals();

    // Vehicles
    for (const def of VEHICLE_SPAWNS) {
      const model = createVehicleModel(def.kind, def.color, this.tex, def.hasDeliveryBox);
      model.group.position.set(def.x, 0, def.z);
      model.group.rotation.y = def.yaw;
      this.scene.add(model.group);
      this.vehicles.push({
        def,
        model,
        x: def.x,
        z: def.z,
        yaw: def.yaw,
        speed: 0,
        steer: 0,
        fuel: 100,
        headlights: false,
        indicator: 'none',
      });
    }

    // AI NPCs (12 distinct Kerala characters)
    NPC_PROFILES.forEach((profile, idx) => {
      const rig = createCharacterRig({
        shirtColor: profile.shirt,
        munduColor: profile.mundu,
        skinTone: profile.skin,
        hairStyle: profile.hair,
        withLabel: true,
        labelText: profile.name,
        shadowTex: this.tex.shadowBlob,
      });
      const startX = -18 + (idx % 6) * 8;
      const startZ = idx < 6 ? 13.5 : 22.5;
      rig.group.position.set(startX, 0, startZ);
      this.scene.add(rig.group);

      let initialState: LiveNpc['state'] = 'walking';
      let initialSeat = -1;
      let targetX = startX + 12;
      let targetZ = startZ;

      if (idx < 3) {
        const freeSeatIdx = this.world.seatSlots.findIndex((s) => !s.occupiedBy && !s.dirty);
        if (freeSeatIdx !== -1) {
          initialState = 'entering';
          initialSeat = freeSeatIdx;
          this.world.seatSlots[freeSeatIdx].occupiedBy = profile.id;
          targetX = this.world.seatSlots[freeSeatIdx].x;
          targetZ = this.world.seatSlots[freeSeatIdx].z;
          if (rig.setNameTag) rig.setNameTag(profile.name, 'Heading to Chayakkada');
        }
      }

      this.npcs.push({
        profile,
        rig,
        x: startX,
        z: startZ,
        yaw: 0,
        state: initialState,
        targetX,
        targetZ,
        seatIndex: initialSeat,
        orderItem: profile.favItem,
        timer: 2 + Math.random() * 5,
        patience: 100,
        walkPhase: Math.random() * 6,
        foodMesh: null,
      });
    });

    // Rain Particles
    const rainCount = 900;
    this.rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPos[i * 3] = (Math.random() - 0.5) * 60;
      this.rainPos[i * 3 + 1] = Math.random() * 26;
      this.rainPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xcfe8ff, size: 0.16, transparent: true, opacity: 0.65 })
    );
    this.rainPoints.visible = false;
    this.rainPoints.frustumCulled = false;
    this.scene.add(this.rainPoints);

    // Steam Particles rising from Tea Boiler & Kadai
    const steamCount = 24;
    this.steamPos = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      const origin = this.world.steamOrigins[i % this.world.steamOrigins.length];
      this.steamPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.2;
      this.steamPos[i * 3 + 1] = origin.y + Math.random() * 1.4;
      this.steamPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.2;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(this.steamPos, 3));
    this.steamPoints = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({ color: 0xf4f0e8, size: 0.22, transparent: true, opacity: 0.35, depthWrite: false })
    );
    this.scene.add(this.steamPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    this.keys.add(code);
    if (!this.started || this.pausedForModal) return;

    if (code === 'KeyV') this.toggleCamera();
    if (code === 'KeyE') this.triggerInteract();
    if (code === 'KeyF' && this.heldItemId && !this.activeVehicle) {
      this.consumeHeldItem();
    }
    if (code === 'KeyL' && this.activeVehicle) {
      this.activeVehicle.headlights = !this.activeVehicle.headlights;
      this.audio.playSwitch();
    }
    if (code === 'KeyH' && this.activeVehicle) {
      this.audio.playHorn();
    }
    if (code === 'KeyQ' && this.activeVehicle) {
      this.activeVehicle.indicator = this.activeVehicle.indicator === 'left' ? 'none' : 'left';
    }
    if (code === 'KeyZ' && this.activeVehicle) {
      this.activeVehicle.indicator = this.activeVehicle.indicator === 'right' ? 'none' : 'right';
    }
    if (code === 'Space' && this.grounded && !this.activeVehicle) {
      this.pvy = 6.2;
      this.grounded = false;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (!this.started || this.pausedForModal) return;
    this.dragLook = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragLook || !this.started || this.pausedForModal) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.yaw -= dx * 0.0052;
    this.pitch = Math.max(-0.55, Math.min(0.62, this.pitch - dy * 0.0042));
  };

  private onPointerUp = () => {
    this.dragLook = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.started || this.pausedForModal) return;
    this.settings.cameraDistance = Math.max(3.4, Math.min(9.2, this.settings.cameraDistance + e.deltaY * 0.003));
  };

  // ---------- PUBLIC CONTROLS CALLED BY REACT ----------
  startGame(playerName: string, mode: 'solo' | 'public' | 'private', roomCode?: string) {
    this.audio.unlock();
    this.profile.name = playerName.trim().slice(0, 20) || 'ProGamer';
    this.started = true;
    this.addProgress('enter_village', 1);
    if (mode === 'public') {
      this.connectRoom('malabar-morning', false, 'Malabar Junction (Public)');
    } else if (mode === 'private') {
      const code = (roomCode || `ROOM-${Math.floor(1000 + Math.random() * 8999)}`).toUpperCase();
      this.connectRoom(code, true, `Private ${code}`);
    }
    this.showToast('Welcome to Chayakkada! Walk inside with WASD & press E.');
    this.emitSnapshot();
  }

  connectRoom(roomId: string, isPrivate = false, roomName?: string) {
    this.net.connect(roomId, this.profile, this.job, this.money, isPrivate, roomName);
  }

  setPausedForModal(paused: boolean) {
    this.pausedForModal = paused;
    if (paused) {
      this.keys.clear();
      this.dragLook = false;
    } else if (this.fridgeOpen) {
      this.fridgeOpen = false;
      this.emitSnapshot();
    }
  }

  toggleCamera() {
    this.cameraMode = this.cameraMode === 'third_person' ? 'first_person' : 'third_person';
    this.showToast(this.cameraMode === 'first_person' ? 'First-person camera' : 'Third-person camera');
    this.emitSnapshot();
  }

  setTouchInput(mx: number, my: number, run: boolean) {
    this.touchMove.x = mx;
    this.touchMove.y = my;
    this.touchRun = run;
  }

  swipeCamera(dx: number, dy: number) {
    this.yaw -= dx * 0.006;
    this.pitch = Math.max(-0.55, Math.min(0.62, this.pitch - dy * 0.0045));
  }

  touchJump() {
    if (this.grounded && !this.activeVehicle) {
      this.pvy = 6.2;
      this.grounded = false;
    }
  }

  hornVehicle() {
    if (this.activeVehicle) this.audio.playHorn();
  }

  toggleHeadlights() {
    if (this.activeVehicle) {
      this.activeVehicle.headlights = !this.activeVehicle.headlights;
      this.audio.playSwitch();
    }
  }

  exitVehicle() {
    if (!this.activeVehicle) return;
    const rawX = this.activeVehicle.x + Math.cos(this.activeVehicle.yaw) * 1.9;
    const rawZ = this.activeVehicle.z - Math.sin(this.activeVehicle.yaw) * 1.9;
    [this.px, this.pz] = this.resolveCollision(rawX, rawZ, 0.45, this.activeVehicle);
    this.activeVehicle.speed = 0;
    this.activeVehicle = null;
    this.playerRig.group.visible = true;
    this.showToast('Exited vehicle');
    this.emitSnapshot();
  }

  // ---------- GAME ACTIONS ----------
  triggerInteract() {
    if (!this.started) return;
    if (this.activeVehicle && this.currentPrompt?.kind === 'fuel_pump') {
      this.refuelVehicle();
      return;
    }
    if (this.activeVehicle) {
      this.exitVehicle();
      return;
    }
    const p = this.currentPrompt;
    if (!p) return;

    switch (p.kind) {
      case 'vehicle': {
        const v = this.vehicles.find((x) => x.def.id === p.targetId);
        if (!v) return;
        if (v.def.price > 0 && !this.ownedVehicles.includes(v.def.id)) {
          if (this.money >= v.def.price) {
            this.spendMoney(v.def.price);
            this.ownedVehicles.push(v.def.id);
            this.showToast(`Purchased ${v.def.name}!`);
          } else {
            this.showToast(`Need ₹${v.def.price} to buy ${v.def.name}`);
            return;
          }
        }
        this.activeVehicle = v;
        this.playerRig.group.visible = false;
        this.addProgress('drive_vehicle', 1);
        this.showToast(`Driving ${v.def.name} · L Lights · H Horn · E Exit`);
        break;
      }
      case 'serve_npc': {
        const npc = this.npcs.find((n) => n.profile.id === p.targetId && n.state === 'waiting');
        if (npc && this.heldItemId) {
          const served = this.heldItemId;
          this.serveNpc(npc, served);
          this.holdItem(null);
          this.saveLocal();
        }
        break;
      }
      case 'cook_tea':
        this.cb.onOpenModal('cooking', { station: 'tea_boiler' });
        break;
      case 'cook_fry':
        this.cb.onOpenModal('cooking', { station: 'fryer' });
        break;
      case 'cook_tawa':
        this.cb.onOpenModal('cooking', { station: 'tawa' });
        break;
      case 'cook_drink':
        this.cb.onOpenModal('cooking', { station: 'counter' });
        break;
      case 'fridge':
        this.fridgeOpen = true;
        this.audio.playSwitch();
        this.cb.onOpenModal('fridge');
        break;
      case 'grocery':
        this.cb.onOpenModal('shop', { tab: 'ingredients', fromGrocery: true });
        break;
      case 'cash_register':
        this.cb.onOpenModal('shop', { tab: 'menu' });
        break;
      case 'delivery_board':
        this.cb.onOpenModal('delivery');
        break;
      case 'switch_lights':
        this.toggleShopKey('lightsOn');
        break;
      case 'switch_fans':
        this.toggleShopKey('fansOn');
        break;
      case 'shutter':
        this.toggleShopKey('shuttersOpen');
        break;
      case 'table_clean': {
        const idx = Number(p.id.split('_')[1] || 0);
        let cleaned = 0;
        for (const s of this.world.seatSlots) {
          if (s.tableIndex === idx && s.dirty) {
            s.dirty = false;
            s.dirtyOverlay.visible = false;
            cleaned++;
          }
        }
        if (cleaned > 0) {
          this.earnMoney(15, 'service');
          this.addProgress('clean_table', 1);
          this.showToast('Table cleaned! +₹15');
        } else {
          this.showToast('Table is spotless');
        }
        break;
      }
      case 'sink':
        this.audio.playSizzle();
        this.addProgress('clean_table', 1);
        this.earnMoney(10, 'service');
        this.showToast('Dishes washed! +₹10');
        break;
      case 'fuel_pump':
        this.refuelVehicle();
        break;
      case 'garage':
        this.earnMoney(this.job === 'mechanic' ? 80 : 30, 'service');
        this.showToast(this.job === 'mechanic' ? 'Completed vehicle service! +₹80' : 'Inspected vehicles at Auto Garage');
        break;
      case 'bed':
        this.timeOfDay = 7.0;
        this.net.sendWorld(7.0, this.weather);
        this.showToast('Good morning! Slept until 7:00 AM');
        break;
      case 'property_trad':
        this.buyProperty('prop_trad_house');
        break;
      case 'property_mod':
        this.buyProperty('prop_mod_house');
        break;
      case 'property_bakery':
        this.buyProperty('prop_bakery');
        break;
      case 'notice_board':
        this.cb.onOpenModal('map');
        break;
      case 'race_start':
        this.startBikeRace();
        break;
      case 'football_kick': {
        _v1.set(-Math.sin(this.yaw), 0.32, -Math.cos(this.yaw)).multiplyScalar(14);
        this.footballVel.copy(_v1);
        this.audio.playSwitch();
        break;
      }
    }
    this.emitSnapshot();
  }

  private refuelVehicle() {
    if (!this.activeVehicle) {
      this.vehicles.forEach((v) => (v.fuel = 100));
      this.showToast('Fuel cans topped up near pump');
      return;
    }
    if (this.money < 50) {
      this.showToast('Need ₹50 to refuel');
      return;
    }
    this.spendMoney(50);
    this.activeVehicle.fuel = 100;
    this.showToast('Tank filled to 100% (-₹50)');
  }

  holdItem(itemId: string | null) {
    this.heldItemId = itemId;
    if (this.fpHeldMesh) {
      this.fpHeldMount.remove(this.fpHeldMesh);
      this.fpHeldMesh = null;
    }
    if (this.tpHeldMesh) {
      this.playerRig.heldItemMount.remove(this.tpHeldMesh);
      this.tpHeldMesh = null;
    }
    if (itemId) {
      const fpMesh = createFoodMesh(itemId);
      fpMesh.scale.setScalar(1.38);
      this.fpHeldMount.add(fpMesh);
      this.fpHeldMesh = fpMesh;

      const tpMesh = createFoodMesh(itemId);
      tpMesh.scale.setScalar(1.18);
      this.playerRig.heldItemMount.add(tpMesh);
      this.tpHeldMesh = tpMesh;
    }
    this.emitSnapshot();
  }

  consumeHeldItem() {
    if (!this.heldItemId) return;
    const item = getMenuItem(this.heldItemId);
    if ((this.preparedFood[this.heldItemId] || 0) > 0) {
      this.preparedFood[this.heldItemId] -= 1;
    }
    this.audio.playChime();
    this.showToast(`Enjoyed fresh ${item.name}!`);
    this.holdItem(null);
    this.saveLocal();
  }

  dropHeldItem() {
    if (!this.heldItemId) return;
    const item = getMenuItem(this.heldItemId);
    this.showToast(`Placed ${item.name} back on counter`);
    this.holdItem(null);
  }

  completeCooking(itemId: string) {
    const item = getMenuItem(itemId);
    // Deduct 1 unit of available ingredients (forgiving so player never gets softlocked)
    for (const ing of item.ingredients) {
      if ((this.inventory[ing] || 0) > 0) this.inventory[ing] -= 1;
    }
    this.preparedFood[itemId] = (this.preparedFood[itemId] || 0) + 1;
    this.audio.playSizzle();

    if (item.category === 'drink') {
      this.addProgress('brew_tea', 1);
      if (this.job === 'tea_maker') this.earnMoney(15, 'drink');
    } else if (item.id === 'pazham_pori') {
      this.addProgress('cook_pazham', 1);
      if (this.job === 'cook') this.earnMoney(20, 'snack');
    } else if (this.job === 'cook') {
      this.earnMoney(20, item.category);
    }

    // Place the freshly prepared 3D food/drink straight into the player's hand!
    this.holdItem(itemId);
    const hasWaiter = this.npcs.some((n) => n.state === 'waiting');
    this.showToast(
      hasWaiter
        ? `${item.name} ready in hand! Walk to a customer & press E to serve.`
        : `${item.name} ready in hand! Press F to taste or serve to customers.`
    );
    this.saveLocal();
    this.emitSnapshot();
  }

  private serveNpc(npc: LiveNpc, itemId: string) {
    const item = getMenuItem(itemId);
    if ((this.preparedFood[itemId] || 0) > 0) {
      this.preparedFood[itemId] -= 1;
    }
    const basePrice = this.shop.prices[itemId] ?? item.defaultPrice;
    const disc = this.shop.offers[itemId] ?? 0;
    const finalPrice = Math.max(5, Math.round(basePrice * (1 - disc / 100)));
    const tip = this.job === 'waiter' || this.job === 'cashier' ? 15 : 5;
    this.earnMoney(finalPrice + tip, item.category);
    this.shop.ordersCompleted += 1;
    if (item.category === 'drink') {
      this.shop.cupsSold += 1;
      this.addProgress('sell_20_tea', 1);
    } else if (item.category === 'snack') {
      this.shop.snacksSold += 1;
      this.addProgress('sell_10_snacks', 1);
    }
    this.addProgress('serve_customer', 1);

    npc.state = 'eating';
    npc.timer = 6 + Math.random() * 4;
    if (npc.rig.setNameTag) npc.rig.setNameTag(npc.profile.name, 'Eating ' + item.name);

    // Put real 3D food model on the table!
    const seat = this.world.seatSlots[npc.seatIndex];
    if (seat) {
      const fm = createFoodMesh(itemId);
      fm.position.set(npc.x < seat.tableX ? -0.3 : 0.3, 0.02, 0);
      seat.plateGroup.add(fm);
      npc.foodMesh = fm;
    }
    this.showToast(`Served ${npc.profile.name}: +₹${finalPrice + tip}`);
  }

  serveCustomerById(npcId: string) {
    const npc = this.npcs.find((n) => n.profile.id === npcId && n.state === 'waiting');
    if (!npc) return;
    if ((this.preparedFood[npc.orderItem] || 0) <= 0) {
      const item = getMenuItem(npc.orderItem);
      this.showToast(`Cook ${item.name} first at the kitchen!`);
      this.cb.onOpenModal('cooking', { station: item.station, itemId: item.id });
      return;
    }
    this.serveNpc(npc, npc.orderItem);
    this.emitSnapshot();
  }

  buyIngredient(ingId: string, qty: number, unitCost: number) {
    const total = qty * unitCost;
    if (this.money < total) {
      this.showToast(`Need ₹${total}`);
      return;
    }
    this.spendMoney(total);
    this.inventory[ingId] = (this.inventory[ingId] || 0) + qty;
    this.showToast(`Bought ${qty}x ${ingId.replace(/_/g, ' ')}`);
    this.saveLocal();
    this.emitSnapshot();
  }

  closeFridge() {
    if (!this.fridgeOpen) return;
    this.fridgeOpen = false;
    this.audio.playSwitch();
    this.emitSnapshot();
  }

  takeFromFridge(ingId: string, qty = 1) {
    const available = this.fridgeStock[ingId] || 0;
    if (available <= 0) {
      this.showToast('Empty in fridge — buy more at Village Grocery Shop!');
      return;
    }
    const take = Math.min(available, qty);
    this.fridgeStock[ingId] = available - take;
    this.inventory[ingId] = (this.inventory[ingId] || 0) + take;
    this.audio.playSwitch();
    this.syncFridgeVisuals();
    this.showToast(`Took ${take}x ${ingId.replace(/_/g, ' ')} from fridge`);
    this.saveLocal();
    this.emitSnapshot();
  }

  takeAllFromFridge() {
    let totalTaken = 0;
    for (const key of Object.keys(this.fridgeStock)) {
      const avail = this.fridgeStock[key] || 0;
      if (avail > 0) {
        this.inventory[key] = (this.inventory[key] || 0) + avail;
        this.fridgeStock[key] = 0;
        totalTaken += avail;
      }
    }
    if (totalTaken <= 0) {
      this.showToast('Fridge is empty — buy more at Village Grocery Shop!');
      return;
    }
    this.audio.playSwitch();
    this.syncFridgeVisuals();
    this.showToast(`Moved ${totalTaken} chilled ingredients to kitchen pantry`);
    this.saveLocal();
    this.emitSnapshot();
  }

  private syncFridgeVisuals() {
    if (!this.world?.fridgeItems) return;
    for (const [key, meshes] of Object.entries(this.world.fridgeItems)) {
      const count = this.fridgeStock[key] ?? 0;
      if (meshes.length === 1) {
        meshes[0].visible = count > 0;
      } else {
        // Reveal proportionally to stock so shelves visually empty as you take items
        const shown = count <= 0 ? 0 : Math.min(meshes.length, Math.ceil((count / 6) * meshes.length));
        meshes.forEach((m, idx) => {
          m.visible = idx < shown;
        });
      }
    }
  }

  updatePrice(itemId: string, price: number, offer = 0) {
    this.shop.prices[itemId] = Math.max(5, Math.min(500, Math.round(price)));
    this.shop.offers[itemId] = Math.max(0, Math.min(50, Math.round(offer)));
    this.tex.updateMenuBoard(this.shop.prices, this.shop.offers);
    this.net.sendShopPrice(itemId, this.shop.prices[itemId], this.shop.offers[itemId]);
    this.emitSnapshot();
  }

  toggleShopKey(key: 'open' | 'lightsOn' | 'fansOn' | 'shuttersOpen' | 'stoveOn') {
    this.shop[key] = !this.shop[key];
    this.audio.playSwitch();
    this.net.sendShopToggle(key, this.shop[key]);
    this.showToast(`${key.replace(/([A-Z])/g, ' $1')}: ${this.shop[key] ? 'ON' : 'OFF'}`);
    this.emitSnapshot();
  }

  upgradeKitchen() {
    if (this.shop.upgradeLevel >= 5) return;
    const cost = this.shop.upgradeLevel * 350;
    if (this.money < cost) {
      this.showToast(`Need ₹${cost} to upgrade kitchen`);
      return;
    }
    this.spendMoney(cost);
    this.shop.upgradeLevel += 1;
    this.addProgress('upgrade_kitchen', 1);
    this.net.sendShopUpgrade('kitchen');
    this.showToast(`Kitchen upgraded to Level ${this.shop.upgradeLevel}!`);
    this.saveLocal();
    this.emitSnapshot();
  }

  hireWorker() {
    if (this.shop.hiredWorkers >= 4) return;
    const cost = 250 + this.shop.hiredWorkers * 150;
    if (this.money < cost) {
      this.showToast(`Need ₹${cost} to hire worker`);
      return;
    }
    this.spendMoney(cost);
    this.shop.hiredWorkers += 1;
    this.addProgress('hire_worker', 1);
    this.net.sendShopUpgrade('worker');
    this.showToast('Hired an NPC tea shop worker!');
    this.saveLocal();
    this.emitSnapshot();
  }

  buyProperty(propId: string) {
    const prop = PROPERTIES.find((p) => p.id === propId);
    if (!prop) return;
    if (this.ownedProperties.includes(propId)) {
      this.showToast(`You already own ${prop.name}`);
      return;
    }
    if (this.money < prop.price) {
      this.showToast(`Need ₹${prop.price} to buy ${prop.name}`);
      return;
    }
    this.spendMoney(prop.price);
    this.ownedProperties.push(propId);
    this.showToast(`Congratulations! Purchased ${prop.name}`);
    this.saveLocal();
    this.emitSnapshot();
  }

  setJob(jobId: string) {
    this.job = jobId;
    this.net.sendProfile(this.profile, this.job);
    this.showToast(`Active job updated`);
    this.saveLocal();
    this.emitSnapshot();
  }

  updateCustomization(p: PlayerCustomization) {
    this.profile = { ...p };
    this.playerRig.shirtMat.color.set(p.shirtColor);
    this.playerRig.munduMat.color.set(p.munduColor);
    this.playerRig.skinMat.color.set(p.skinTone);
    this.net.sendProfile(this.profile, this.job);
    this.saveLocal();
    this.emitSnapshot();
  }

  acceptDelivery(orderId: string) {
    const ord = this.deliveries.find((d) => d.id === orderId);
    if (!ord) return;
    this.activeDeliveryId = ord.id;
    ord.status = 'delivering';
    this.world.deliveryBeacon.position.set(ord.x, 0, ord.z);
    this.world.deliveryBeacon.visible = true;
    this.showToast(`Deliver ${getMenuItem(ord.itemId).name} to ${ord.destination} (+₹${ord.reward})`);
    this.emitSnapshot();
  }

  setWeather(w: WeatherType) {
    this.weather = w;
    this.net.sendWorld(this.timeOfDay, w);
    this.showToast(`Weather: ${w}`);
    this.emitSnapshot();
  }

  setTimeOfDay(h: number) {
    this.timeOfDay = ((h % 24) + 24) % 24;
    this.net.sendWorld(this.timeOfDay, this.weather);
    this.emitSnapshot();
  }

  setSettings(next: GraphicsSettings) {
    this.settings = { ...next };
    this.audio.setVolume(next.volume, next.muted);
    this.camera.far = next.renderDistance;
    this.camera.updateProjectionMatrix();
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = next.shadows;
      this.sunLight.castShadow = next.shadows;
      this.renderer.setPixelRatio(Math.min(2, next.resolutionScale * Math.min(window.devicePixelRatio, 1.5)));
    }
    this.emitSnapshot();
  }

  teleportTo(x: number, z: number) {
    if (this.activeVehicle) this.exitVehicle();
    this.px = x;
    this.pz = z;
    this.showToast('Waypoint jump complete');
    this.emitSnapshot();
  }

  sendChat(text: string) {
    if (!text.trim()) return;
    this.net.sendChat(text.trim());
    this.addProgress('send_chat', 1);
  }

  sendEmote(emote: string) {
    this.net.sendEmote(emote);
    this.showToast(`Emote: ${emote}`);
  }

  startBikeRace() {
    this.raceActive = true;
    this.raceCheckpoint = 0;
    this.raceTime = 0;
    const cp = RACE_CHECKPOINTS[0];
    this.world.raceRing.position.set(cp.x, 2.2, cp.z);
    this.world.raceRing.visible = true;
    this.showToast('Bike Race started! Ride through the green rings!');
  }

  resetSave() {
    localStorage.removeItem(SAVE_KEY);
    this.money = 650;
    this.totalEarned = 0;
    this.ownedProperties = [];
    this.progress = {};
    this.claimedRewards.clear();
    this.showToast('Saved progress reset');
    this.emitSnapshot();
  }

  private earnMoney(amount: number, category: string) {
    this.money += amount;
    this.totalEarned += amount;
    this.shop.revenueToday += amount;
    this.addProgress('earn_500', amount);
    this.audio.playCash();
    this.net.sendSale(amount, category);
  }

  private spendMoney(amount: number) {
    this.money = Math.max(0, this.money - amount);
    this.net.sendSpend(amount);
  }

  private addProgress(objId: string, delta: number) {
    const def = OBJECTIVES.find((o) => o.id === objId);
    if (!def) return;
    const next = Math.min(def.target, (this.progress[objId] || 0) + delta);
    this.progress[objId] = next;
    if (next >= def.target && !this.claimedRewards.has(objId)) {
      this.claimedRewards.add(objId);
      this.money += def.reward;
      this.audio.playChime();
      this.showToast(`Objective complete: ${def.title} (+₹${def.reward})`);
    }
  }

  private showToast(text: string) {
    this.toastText = text;
    this.toastUntil = performance.now() + 3400;
  }

  private seedDeliveries() {
    const list: DeliveryOrder[] = [];
    for (let i = 0; i < 4; i++) {
      const spot = DELIVERY_SPOTS[(i * 2 + Math.floor(Math.random() * 2)) % DELIVERY_SPOTS.length];
      const item = MENU_ITEMS[Math.floor(Math.random() * 14)];
      const dist = Math.round(Math.hypot(spot.x - 2, spot.z));
      list.push({
        id: `del-${Date.now()}-${i}`,
        itemId: item.id,
        customerName: NPC_PROFILES[i % NPC_PROFILES.length].name,
        destination: spot.name,
        x: spot.x,
        z: spot.z,
        distance: dist,
        reward: Math.round(55 + dist * 1.15),
        status: 'available',
      });
    }
    this.deliveries = list;
  }

  private clearRemotes() {
    for (const r of this.remoteMap.values()) {
      this.scene.remove(r.rig.group);
    }
    this.remoteMap.clear();
    this.remoteList = [];
  }

  private upsertRemote(p: RemotePlayer) {
    const existing = this.remoteMap.get(p.id);
    if (existing) {
      existing.rig.shirtMat.color.set(p.shirtColor);
      existing.rig.munduMat.color.set(p.munduColor);
      existing.rig.skinMat.color.set(p.skinTone);
      if (existing.rig.setNameTag) existing.rig.setNameTag(p.name, p.job.replace(/_/g, ' '));
      return;
    }
    const rig = createCharacterRig({
      shirtColor: p.shirtColor,
      munduColor: p.munduColor,
      skinTone: p.skinTone,
      hairStyle: p.hairStyle,
      withLabel: true,
      labelText: p.name,
      shadowTex: this.tex.shadowBlob,
    });
    rig.group.position.set(p.x, p.y, p.z);
    this.scene.add(rig.group);
    this.remoteMap.set(p.id, {
      rig,
      targetX: p.x,
      targetY: p.y,
      targetZ: p.z,
      targetYaw: p.yaw,
      speed: p.speed,
      animState: p.animState,
      emoteUntil: 0,
    });
    this.remoteList = [...this.remoteList.filter((r) => r.id !== p.id), p];
  }

  // ---------- LOCAL STORAGE SAVE/LOAD ----------
  saveLocal() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          money: this.money,
          totalEarned: this.totalEarned,
          job: this.job,
          profile: this.profile,
          inventory: this.inventory,
          preparedFood: this.preparedFood,
          fridgeStock: this.fridgeStock,
          ownedVehicles: this.ownedVehicles,
          ownedProperties: this.ownedProperties,
          progress: this.progress,
          claimed: Array.from(this.claimedRewards),
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  private loadLocalSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.money === 'number') this.money = d.money;
      if (typeof d.totalEarned === 'number') this.totalEarned = d.totalEarned;
      if (typeof d.job === 'string') this.job = d.job;
      if (d.profile) this.profile = { ...this.profile, ...d.profile };
      if (d.inventory) this.inventory = { ...this.inventory, ...d.inventory };
      if (d.preparedFood) this.preparedFood = { ...this.preparedFood, ...d.preparedFood };
      if (d.fridgeStock) this.fridgeStock = { ...this.fridgeStock, ...d.fridgeStock };
      if (Array.isArray(d.ownedVehicles)) this.ownedVehicles = d.ownedVehicles;
      if (Array.isArray(d.ownedProperties)) this.ownedProperties = d.ownedProperties;
      if (d.progress) this.progress = d.progress;
      if (Array.isArray(d.claimed)) this.claimedRewards = new Set(d.claimed);
    } catch {
      // ignore corrupt save
    }
  }

  // ---------- SOLID COLLISION HELPER ----------
  private getVehicleRadius(kind: LiveVehicle['def']['kind']): number {
    if (kind === 'bus') return 2.65;
    if (kind === 'car' || kind === 'van') return 1.75;
    if (kind === 'motorcycle') return 1.05;
    return 0.9;
  }

  private resolveCollision(x: number, z: number, radius: number, ignoreVehicle?: LiveVehicle): [number, number] {
    let rx = Math.max(-78, Math.min(78, x));
    let rz = Math.max(-72, Math.min(68, z));
    // River barrier except on bridge (x between -14.2 and -5.8)
    if (rz < -37 && rz > -55 && (rx < -14.2 || rx > -5.8)) {
      rz = Math.abs(rz - -37) < Math.abs(rz - -55) ? -36.8 : -55.2;
    }

    // Two passes ensure corner/multi-object pushouts settle solidly without tunneling
    for (let pass = 0; pass < 2; pass++) {
      // Static buildings, walls, shop furniture, counters, props, palms
      for (const c of this.world.colliders) {
        const nearX = Math.max(c.minX, Math.min(rx, c.maxX));
        const nearZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
        const dx = rx - nearX;
        const dz = rz - nearZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            rx += (dx / dist) * (radius - dist);
            rz += (dz / dist) * (radius - dist);
          } else {
            // Inside AABB: eject out through nearest face
            const dl = Math.abs(rx - c.minX);
            const dr = Math.abs(c.maxX - rx);
            const dt = Math.abs(rz - c.minZ);
            const db = Math.abs(c.maxZ - rz);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) rx = c.minX - radius;
            else if (m === dr) rx = c.maxX + radius;
            else if (m === dt) rz = c.minZ - radius;
            else rz = c.maxZ + radius;
          }
        }
      }

      // Solid AI NPCs (cannot walk or drive through villagers)
      const npcRadius = 0.36;
      for (const npc of this.npcs) {
        const dx = rx - npc.x;
        const dz = rz - npc.z;
        const minDist = radius + npcRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            rx = npc.x + (dx / dist) * minDist;
            rz = npc.z + (dz / dist) * minDist;
          } else {
            rx += minDist;
          }
        }
      }

      // Solid non-active vehicles
      for (const v of this.vehicles) {
        if (v === ignoreVehicle) continue;
        const vRad = this.getVehicleRadius(v.def.kind);
        const dx = rx - v.x;
        const dz = rz - v.z;
        const minDist = radius + vRad;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            rx = v.x + (dx / dist) * minDist;
            rz = v.z + (dz / dist) * minDist;
          } else {
            rx += minDist;
          }
        }
      }

      // Solid remote multiplayer players
      const remoteRad = 0.4;
      for (const r of this.remoteMap.values()) {
        const ox = r.rig.group.position.x;
        const oz = r.rig.group.position.z;
        const dx = rx - ox;
        const dz = rz - oz;
        const minDist = radius + remoteRad;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            rx = ox + (dx / dist) * minDist;
            rz = oz + (dz / dist) * minDist;
          } else {
            rx += minDist;
          }
        }
      }
    }
    return [rx, rz];
  }

  // ---------- MAIN SIMULATION TICK ----------
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // FPS tracking
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.updateAtmosphere(dt);
    this.updatePlayer(dt);
    this.updateVehicles(dt);
    this.updateNpcs(dt);
    this.updateRemotes(dt);
    this.updateExtras(dt);
    this.updateCamera(dt);
    this.updatePrompt();

    this.renderer.render(this.scene, this.camera);

    this.snapTimer += dt;
    if (this.snapTimer >= 0.14) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateAtmosphere(dt: number) {
    // Advance time gently when playing
    if (this.started) {
      this.timeOfDay = (this.timeOfDay + dt * 0.03) % 24;
    }

    const h = this.timeOfDay;
    const isNight = h < 5.7 || h > 19.3;
    const isEvening = h >= 16.5 && h <= 19.3;
    const isMorning = h >= 5.7 && h < 8.5;
    const isRaining = this.weather === 'rain' || this.weather === 'thunderstorm';

    // Sun angle
    const sunT = Math.max(0, Math.min(1, (h - 5.5) / 14));
    const sunAngle = sunT * Math.PI;
    this.sunLight.position.set(Math.cos(sunAngle) * 58, Math.max(8, Math.sin(sunAngle) * 56), 28);

    // Sky & fog color targets
    if (isNight) {
      this.skyColor.set(isRaining ? '#11161f' : '#141d2e');
      this.sunLight.intensity = 0.28;
      this.sunLight.color.set('#9ab6e8');
      this.hemiLight.intensity = 0.35;
      this.hemiLight.color.set('#283c5e');
      this.hemiLight.groundColor.set('#1c1a16');
    } else if (isEvening) {
      this.skyColor.set(isRaining ? '#595f66' : '#e08b55');
      this.sunLight.intensity = isRaining ? 0.9 : 1.75;
      this.sunLight.color.set('#ffb370');
      this.hemiLight.intensity = 0.72;
      this.hemiLight.color.set('#d98f6c');
    } else if (isMorning) {
      this.skyColor.set('#c4dae6');
      this.sunLight.intensity = 1.45;
      this.sunLight.color.set('#ffe4b5');
      this.hemiLight.intensity = 0.8;
    } else {
      this.skyColor.set(
        this.weather === 'cloudy'
          ? '#8b9aa6'
          : isRaining
          ? '#5e6b75'
          : this.weather === 'mist'
          ? '#b8ccc9'
          : '#84bfe6'
      );
      this.sunLight.intensity = isRaining ? 0.72 : this.weather === 'cloudy' ? 1.2 : 2.0;
      this.sunLight.color.set('#fff2d1');
      this.hemiLight.intensity = isRaining ? 0.65 : 0.88;
      this.hemiLight.color.set('#b8dcf5');
    }

    // Thunderstorm lightning flash
    if (this.weather === 'thunderstorm' && this.settings.weatherEffects) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 5 + Math.random() * 7;
        this.sunLight.intensity = 4.2;
        this.audio.playThunder();
      }
    }

    this.scene.background = this.skyColor;
    this.fog.color.copy(this.skyColor);
    const targetFog =
      this.weather === 'mist' ? 0.022 : isRaining ? 0.015 : isNight ? 0.012 : 0.0068;
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetFog, 2, dt);

    // Shop lights, ceiling fans, shutters, streetlights auto-on at night
    const showShopLights = this.shop.lightsOn && (isNight || isEvening || isRaining || true);
    this.world.shopLights.forEach((l) => {
      l.intensity = showShopLights ? (isNight ? 24 : 11) : 0;
    });
    this.world.shopBulbMats.forEach((m) => {
      m.emissiveIntensity = showShopLights ? 1.8 : 0.05;
    });
    this.world.streetLights.forEach((l) => {
      l.intensity = isNight || isEvening ? 24 : 0;
    });
    this.world.streetBulbMats.forEach((m) => {
      m.emissiveIntensity = isNight || isEvening ? 2.1 : 0;
    });
    if (this.shop.fansOn) {
      this.world.fans.forEach((f) => (f.rotation.y += dt * 7.5));
    }
    const targetShutterScale = this.shop.shuttersOpen ? 0.08 : 1.0;
    this.world.shutterMesh.scale.y = THREE.MathUtils.damp(this.world.shutterMesh.scale.y, targetShutterScale, 5, dt);
    this.world.shutterMesh.position.y = 4.05 - (this.world.shutterMesh.scale.y - 0.08) * 1.85;

    // Smoothly swing refrigerator door open/closed (+Y rotates -X door out toward +Z kitchen aisle)
    if (this.world.fridgeDoorPivot) {
      const targetDoorYaw = this.fridgeOpen ? 1.85 : 0;
      this.world.fridgeDoorPivot.rotation.y = THREE.MathUtils.damp(
        this.world.fridgeDoorPivot.rotation.y,
        targetDoorYaw,
        7,
        dt
      );
    }

    // Rain puddles & wet road sheen
    this.world.roadMat.roughness = THREE.MathUtils.damp(this.world.roadMat.roughness, isRaining ? 0.22 : 0.85, 2, dt);
    const targetPuddleOpacity = isRaining ? 0.62 : 0;
    this.world.puddles.forEach((p) => {
      const mat = p.material as THREE.MeshPhysicalMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetPuddleOpacity, 1.5, dt);
    });

    // Rain & steam particles
    this.rainPoints.visible = isRaining && this.settings.weatherEffects;
    if (this.rainPoints.visible) {
      for (let i = 0; i < this.rainPos.length; i += 3) {
        this.rainPos[i + 1] -= dt * 24;
        if (this.rainPos[i + 1] < 0) {
          this.rainPos[i] = this.px + (Math.random() - 0.5) * 52;
          this.rainPos[i + 1] = 22 + Math.random() * 6;
          this.rainPos[i + 2] = this.pz + (Math.random() - 0.5) * 52;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    for (let i = 0; i < this.steamPos.length; i += 3) {
      this.steamPos[i + 1] += dt * 0.9;
      const origin = this.world.steamOrigins[(i / 3) % this.world.steamOrigins.length];
      if (this.steamPos[i + 1] > origin.y + 1.8) {
        this.steamPos[i] = origin.x + (Math.random() - 0.5) * 0.24;
        this.steamPos[i + 1] = origin.y;
        this.steamPos[i + 2] = origin.z + (Math.random() - 0.5) * 0.24;
      }
    }
    this.steamPoints.geometry.attributes.position.needsUpdate = true;

    // Gentle wind sway on coconut palms
    const swayT = performance.now() * 0.0012;
    this.world.palmCrowns.forEach((c, idx) => {
      c.rotation.z = Math.sin(swayT + idx * 0.7) * (isRaining ? 0.08 : 0.032);
    });

    // Update Web Audio ambience
    this.audio.updateAmbience(
      dt,
      isRaining,
      isNight,
      this.activeVehicle ? this.activeVehicle.speed : 0,
      Boolean(this.activeVehicle)
    );
  }

  private updatePlayer(dt: number) {
    if (!this.started || this.pausedForModal) return;

    if (this.activeVehicle) {
      // Driving physics handled in updateVehicles
      this.px = this.activeVehicle.x;
      this.pz = this.activeVehicle.z;
      this.yaw = this.activeVehicle.yaw + Math.PI;
      this.net.sendMove(this.px, this.py, this.pz, this.yaw, Math.abs(this.activeVehicle.speed), 'drive', this.activeVehicle.def.id);
      return;
    }

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    inX += this.touchMove.x;
    inZ -= this.touchMove.y;

    const len = Math.hypot(inX, inZ);
    if (len > 1) {
      inX /= len;
      inZ /= len;
    }

    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchRun;
    const speed = running ? 9.2 : 5.2;

    if (len > 0.06) {
      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw);
      const rz = -Math.sin(this.yaw);
      const mx = (fx * inZ + rx * inX) * speed * dt;
      const mz = (fz * inZ + rz * inX) * speed * dt;
      [this.px, this.pz] = this.resolveCollision(this.px + mx, this.pz + mz, 0.45);

      const moveYaw = Math.atan2(mx, mz);
      this.playerRig.group.rotation.y = THREE.MathUtils.damp(
        this.playerRig.group.rotation.y,
        moveYaw,
        12,
        dt
      );

      this.walkPhase += dt * (running ? 13 : 8.5);
      this.playerRig.leftLeg.rotation.x = Math.sin(this.walkPhase) * 0.55;
      this.playerRig.rightLeg.rotation.x = -Math.sin(this.walkPhase) * 0.55;
      this.playerRig.leftArm.rotation.x = -Math.sin(this.walkPhase) * 0.42;
      this.playerRig.rightArm.rotation.x = this.heldItemId ? -0.78 + Math.sin(this.walkPhase) * 0.08 : Math.sin(this.walkPhase) * 0.42;
      this.fpHeldMount.position.y = -0.24 + Math.abs(Math.sin(this.walkPhase)) * 0.018;

      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0 && this.grounded) {
        this.footstepTimer = running ? 0.28 : 0.42;
        const onRoad = Math.abs(this.pz - 18) < 5.2 || Math.abs(this.px + 10) < 4.2;
        this.audio.playFootstep(onRoad);
      }
    } else {
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 10, dt);
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.playerRig.rightArm.rotation.x,
        this.heldItemId ? -0.78 : 0,
        10,
        dt
      );
      this.fpHeldMount.position.y = THREE.MathUtils.damp(this.fpHeldMount.position.y, -0.24, 10, dt);
    }

    // Gravity & floor height (raised slightly inside the grand Chayakkada plinth!)
    const inShop = this.px > -5.5 && this.px < 12.5 && this.pz > -7.3 && this.pz < 5.3;
    const groundY = inShop ? 0.24 : 0;
    if (inShop) this.addProgress('visit_shop', 1);

    this.pvy -= 17.5 * dt;
    this.py += this.pvy * dt;
    if (this.py <= groundY) {
      this.py = groundY;
      this.pvy = 0;
      this.grounded = true;
    }

    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.net.sendMove(this.px, this.py, this.pz, this.playerRig.group.rotation.y, len * speed, len > 0.06 ? (running ? 'run' : 'walk') : 'idle', null);
  }

  private updateVehicles(dt: number) {
    const blink = Math.floor(performance.now() / 320) % 2 === 0;
    for (const v of this.vehicles) {
      if (v === this.activeVehicle && !this.pausedForModal) {
        let throttle = 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle -= 1;
        throttle -= this.touchMove.y;

        let turn = 0;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn += 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn -= 1;
        turn -= this.touchMove.x;

        if (v.fuel <= 0 && v.def.kind !== 'bicycle') throttle = 0;

        if (throttle !== 0) {
          v.speed += throttle * v.def.accel * dt;
          if (v.def.kind !== 'bicycle') {
            v.fuel = Math.max(0, v.fuel - Math.abs(throttle) * dt * 0.45);
          }
        } else {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 2.2, dt);
        }
        v.speed = Math.max(-8, Math.min(v.def.maxSpeed, v.speed));

        if (Math.abs(v.speed) > 0.3) {
          const dir = v.speed >= 0 ? 1 : -1;
          v.yaw += turn * v.def.turnRate * dir * Math.min(1, Math.abs(v.speed) / 5) * dt;
        }

        const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
        const [rx, rz] = this.resolveCollision(nx, nz, this.getVehicleRadius(v.def.kind), v);
        if (Math.abs(rx - nx) > 0.01 || Math.abs(rz - nz) > 0.01) v.speed *= 0.25;
        v.x = rx;
        v.z = rz;
      }

      v.model.group.position.set(v.x, 0, v.z);
      v.model.group.rotation.y = v.yaw;
      v.model.wheels.forEach((w) => {
        w.rotation.x += v.speed * dt * 1.9;
      });
      v.model.headlightSpot.intensity = v.headlights ? 24 : 0;
      v.model.headlightMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = v.headlights ? 2.5 : 0.2;
      });
      (v.model.leftInd.material as THREE.MeshStandardMaterial).emissiveIntensity =
        v.indicator === 'left' && blink ? 2.4 : 0;
      (v.model.rightInd.material as THREE.MeshStandardMaterial).emissiveIntensity =
        v.indicator === 'right' && blink ? 2.4 : 0;
    }
  }

  private updateNpcs(dt: number) {
    // Hired workers auto-serve waiting customers slowly!
    if (this.shop.hiredWorkers > 0) {
      this.workerServeTimer += dt * this.shop.hiredWorkers;
      if (this.workerServeTimer >= 9) {
        this.workerServeTimer = 0;
        const waiting = this.npcs.find((n) => n.state === 'waiting');
        if (waiting) {
          this.serveNpc(waiting, waiting.orderItem);
        }
      }
    }

    for (const npc of this.npcs) {
      if (npc.state === 'walking') {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          // 45% chance to visit the Chayakkada if a seat is free
          const freeSeatIdx = this.world.seatSlots.findIndex((s) => !s.occupiedBy && !s.dirty);
          if (this.shop.open && freeSeatIdx !== -1 && Math.random() < 0.55) {
            npc.seatIndex = freeSeatIdx;
            this.world.seatSlots[freeSeatIdx].occupiedBy = npc.profile.id;
            npc.targetX = this.world.seatSlots[freeSeatIdx].x;
            npc.targetZ = this.world.seatSlots[freeSeatIdx].z;
            npc.state = 'entering';
            if (npc.rig.setNameTag) npc.rig.setNameTag(npc.profile.name, 'Heading to Chayakkada');
          } else {
            npc.targetX = -32 + Math.random() * 68;
            npc.targetZ = Math.random() < 0.5 ? 12 + Math.random() * 3 : 22 + Math.random() * 8;
          }
        } else {
          const stepX = (dx / dist) * npc.profile.walkSpeed * dt;
          const stepZ = (dz / dist) * npc.profile.walkSpeed * dt;
          const pDist = Math.hypot(npc.x + stepX - this.px, npc.z + stepZ - this.pz);
          if (pDist > 0.85 || this.activeVehicle) {
            npc.x += stepX;
            npc.z += stepZ;
            npc.yaw = Math.atan2(dx, dz);
            npc.walkPhase += dt * 7;
            this.animateNpcWalk(npc, true);
          } else {
            this.animateNpcWalk(npc, false);
          }
        }
      } else if (npc.state === 'entering') {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.5) {
          let seat = npc.seatIndex >= 0 ? this.world.seatSlots[npc.seatIndex] : undefined;
          if (!seat) {
            const freeSeatIdx = this.world.seatSlots.findIndex((s) => !s.occupiedBy && !s.dirty);
            if (freeSeatIdx !== -1) {
              npc.seatIndex = freeSeatIdx;
              seat = this.world.seatSlots[freeSeatIdx];
              seat.occupiedBy = npc.profile.id;
            } else {
              this.releaseNpcSeat(npc, false);
              continue;
            }
          }
          npc.x = seat.x;
          npc.z = seat.z;
          npc.yaw = seat.yaw;
          npc.state = 'waiting';
          npc.orderItem = Math.random() < 0.6 ? npc.profile.favItem : MENU_ITEMS[Math.floor(Math.random() * 14)].id;
          npc.patience = 100;
          if (npc.rig.setNameTag) {
            npc.rig.setNameTag(npc.profile.name, `Wants ${getMenuItem(npc.orderItem).name}`);
          }
          this.animateNpcWalk(npc, false, true);
        } else {
          const stepX = (dx / dist) * npc.profile.walkSpeed * dt;
          const stepZ = (dz / dist) * npc.profile.walkSpeed * dt;
          const pDist = Math.hypot(npc.x + stepX - this.px, npc.z + stepZ - this.pz);
          if (pDist > 0.85 || this.activeVehicle) {
            npc.x += stepX;
            npc.z += stepZ;
            npc.yaw = Math.atan2(dx, dz);
            npc.walkPhase += dt * 7;
            this.animateNpcWalk(npc, true);
          } else {
            this.animateNpcWalk(npc, false);
          }
        }
      } else if (npc.state === 'waiting') {
        npc.patience = Math.max(0, npc.patience - dt * 1.1);
        this.animateNpcWalk(npc, false, true);
        if (npc.patience <= 0) {
          this.releaseNpcSeat(npc, false);
        }
      } else if (npc.state === 'eating') {
        npc.timer -= dt;
        this.animateNpcWalk(npc, false, true);
        npc.rig.rightArm.rotation.x = -0.9 + Math.sin(performance.now() * 0.006) * 0.25;
        if (npc.timer <= 0) {
          this.releaseNpcSeat(npc, true);
        }
      }

      npc.rig.group.position.set(npc.x, npc.state === 'waiting' || npc.state === 'eating' ? 0.12 : 0, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
    }
  }

  private releaseNpcSeat(npc: LiveNpc, makeDirty: boolean) {
    if (npc.seatIndex >= 0) {
      const seat = this.world.seatSlots[npc.seatIndex];
      if (seat) {
        seat.occupiedBy = null;
        if (makeDirty) {
          seat.dirty = true;
          seat.dirtyOverlay.visible = true;
        }
        if (npc.foodMesh) {
          seat.plateGroup.remove(npc.foodMesh);
          npc.foodMesh = null;
        }
      }
    }
    npc.seatIndex = -1;
    npc.state = 'walking';
    npc.targetX = -20 + Math.random() * 48;
    npc.targetZ = 14 + Math.random() * 8;
    if (npc.rig.setNameTag) npc.rig.setNameTag(npc.profile.name, npc.profile.role);
  }

  private animateNpcWalk(npc: LiveNpc, walking: boolean, seated = false) {
    if (seated) {
      npc.rig.leftLeg.rotation.x = -1.2;
      npc.rig.rightLeg.rotation.x = -1.2;
      npc.rig.leftArm.rotation.x = -0.45;
      npc.rig.rightArm.rotation.x = -0.45;
    } else if (walking) {
      npc.rig.leftLeg.rotation.x = Math.sin(npc.walkPhase) * 0.45;
      npc.rig.rightLeg.rotation.x = -Math.sin(npc.walkPhase) * 0.45;
      npc.rig.leftArm.rotation.x = -Math.sin(npc.walkPhase) * 0.35;
      npc.rig.rightArm.rotation.x = Math.sin(npc.walkPhase) * 0.35;
    } else {
      npc.rig.leftLeg.rotation.x = 0;
      npc.rig.rightLeg.rotation.x = 0;
    }
  }

  private updateRemotes(dt: number) {
    const now = Date.now();
    for (const r of this.remoteMap.values()) {
      r.rig.group.position.x = THREE.MathUtils.damp(r.rig.group.position.x, r.targetX, 10, dt);
      r.rig.group.position.y = THREE.MathUtils.damp(r.rig.group.position.y, r.targetY, 10, dt);
      r.rig.group.position.z = THREE.MathUtils.damp(r.rig.group.position.z, r.targetZ, 10, dt);
      r.rig.group.rotation.y = THREE.MathUtils.damp(r.rig.group.rotation.y, r.targetYaw, 10, dt);
      if (r.emoteUntil && now > r.emoteUntil && r.rig.setEmote) {
        r.rig.setEmote(null);
        r.emoteUntil = 0;
      }
    }
  }

  private updateExtras(dt: number) {
    // Active delivery completion check
    if (this.activeDeliveryId) {
      const ord = this.deliveries.find((d) => d.id === this.activeDeliveryId);
      if (ord) {
        this.world.deliveryBeacon.rotation.y += dt * 1.6;
        if (Math.hypot(this.px - ord.x, this.pz - ord.z) < 4.5) {
          this.earnMoney(ord.reward, 'delivery');
          this.addProgress('complete_delivery', 1);
          this.addProgress('five_deliveries', 1);
          ord.status = 'completed';
          this.activeDeliveryId = null;
          this.world.deliveryBeacon.visible = false;
          this.showToast(`Delivered to ${ord.destination}! +₹${ord.reward}`);
          this.seedDeliveries();
        }
      }
    }

    // Football physics & Goal detection
    const fb = this.world.football;
    if (this.footballVel.lengthSq() > 0.01) {
      fb.position.x += this.footballVel.x * dt;
      fb.position.z += this.footballVel.z * dt;
      fb.position.y = Math.max(0.32, fb.position.y + this.footballVel.y * dt);
      this.footballVel.y -= 14 * dt;
      if (fb.position.y <= 0.32) {
        fb.position.y = 0.32;
        this.footballVel.y *= -0.35;
        this.footballVel.x *= 0.96;
        this.footballVel.z *= 0.96;
      }
      const fbInteract = this.world.interactables.find((i) => i.id === 'football_kick');
      if (fbInteract) {
        fbInteract.x = fb.position.x;
        fbInteract.z = fb.position.z;
      }
      // Check goalposts at x = 42 +- 15.8, z within 38 +- 2.6
      if ((fb.position.x < 42 - 15.2 || fb.position.x > 42 + 15.2) && Math.abs(fb.position.z - 38) < 2.8) {
        this.goalsScored += 1;
        this.earnMoney(25, 'sport');
        this.addProgress('score_goal', 1);
        this.showToast('GOAL!! +₹25 village prize!');
        fb.position.set(42, 0.32, 38);
        this.footballVel.set(0, 0, 0);
      }
    }

    // Bike Race Checkpoints
    if (this.raceActive) {
      this.raceTime += dt;
      this.world.raceRing.rotation.y += dt * 1.4;
      const cp = RACE_CHECKPOINTS[this.raceCheckpoint];
      if (Math.hypot(this.px - cp.x, this.pz - cp.z) < 4.8) {
        this.raceCheckpoint += 1;
        this.audio.playChime();
        if (this.raceCheckpoint >= RACE_CHECKPOINTS.length) {
          this.raceActive = false;
          this.world.raceRing.visible = false;
          this.earnMoney(150, 'race');
          this.showToast(`Race finished in ${this.raceTime.toFixed(1)}s! +₹150`);
        } else {
          const next = RACE_CHECKPOINTS[this.raceCheckpoint];
          this.world.raceRing.position.set(next.x, 2.2, next.z);
          this.showToast(`Checkpoint ${this.raceCheckpoint}/${RACE_CHECKPOINTS.length}`);
        }
      }
    }
  }

  private updateCamera(dt: number) {
    if (!this.started) {
      // Sweeping golden-hour establishing orbit over the grand Kerala Chayakkada
      const t = performance.now() * 0.00018;
      this.camera.position.set(3.5 + Math.sin(t) * 21, 9.0 + Math.sin(t * 2) * 1.2, 18.5 + Math.cos(t) * 11);
      this.camera.lookAt(3.5, 2.8, -0.5);
      this.fpHands.visible = false;
      return;
    }

    if (this.cameraMode === 'first_person' && !this.activeVehicle) {
      this.playerRig.group.visible = false;
      this.fpHands.visible = true;
      _v1.set(this.px, this.py + 1.62, this.pz);
      this.camera.position.lerp(_v1, 1 - Math.exp(-18 * dt));
      _v2.set(
        this.px - Math.sin(this.yaw) * Math.cos(this.pitch) * 6,
        this.py + 1.62 + Math.sin(this.pitch) * 6,
        this.pz - Math.cos(this.yaw) * Math.cos(this.pitch) * 6
      );
      this.camera.lookAt(_v2);
    } else {
      this.playerRig.group.visible = !this.activeVehicle;
      this.fpHands.visible = false;
      const dist = this.activeVehicle ? (this.activeVehicle.def.kind === 'bus' ? 11.5 : 6.8) : this.settings.cameraDistance;
      const height = this.activeVehicle ? (this.activeVehicle.def.kind === 'bus' ? 4.8 : 2.9) : 2.6 + Math.max(0, -this.pitch * 3);
      const tx = this.px + Math.sin(this.yaw) * dist;
      const tz = this.pz + Math.cos(this.yaw) * dist;
      const ty = this.py + height;
      _v3.set(tx, ty, tz);
      this.camera.position.lerp(_v3, 1 - Math.exp(-9 * dt));
      this.camera.lookAt(this.px, this.py + (this.activeVehicle ? 1.2 : 1.45), this.pz);
    }
  }

  private updatePrompt() {
    if (!this.started || this.pausedForModal) {
      this.currentPrompt = null;
      return;
    }
    if (this.activeVehicle) {
      const pump = this.world.interactables.find((i) => i.kind === 'fuel_pump');
      if (pump && Math.hypot(this.px - pump.x, this.pz - pump.z) < 6) {
        this.currentPrompt = { id: pump.id, label: 'Refuel Vehicle (₹50)', keyHint: 'E', kind: 'fuel_pump' };
        return;
      }
      this.currentPrompt = { id: 'exit_veh', label: `Exit ${this.activeVehicle.def.name}`, keyHint: 'E', kind: 'exit' };
      return;
    }

    let best: InteractPrompt | null = null;
    let bestDist = Infinity;

    // Priority: serve waiting customer right in front of you when holding food/drink!
    if (this.heldItemId) {
      const heldItem = getMenuItem(this.heldItemId);
      for (const npc of this.npcs) {
        if (npc.state !== 'waiting') continue;
        const d = Math.hypot(this.px - npc.x, this.pz - npc.z);
        if (d < 3.4 && d < bestDist) {
          bestDist = d;
          best = {
            id: `serve_${npc.profile.id}`,
            label: `Serve ${heldItem.name} to ${npc.profile.name}`,
            keyHint: 'E',
            kind: 'serve_npc',
            targetId: npc.profile.id,
          };
        }
      }
    }

    for (const inter of this.world.interactables) {
      const d = Math.hypot(this.px - inter.x, this.pz - inter.z);
      if (d < inter.radius && d < bestDist) {
        bestDist = d;
        best = { id: inter.id, label: inter.label, keyHint: 'E', kind: inter.kind };
      }
    }

    for (const v of this.vehicles) {
      const d = Math.hypot(this.px - v.x, this.pz - v.z);
      if (d < 3.0 && d < bestDist) {
        bestDist = d;
        const owned = v.def.price === 0 || this.ownedVehicles.includes(v.def.id);
        best = {
          id: v.def.id,
          label: owned ? `Drive ${v.def.name}` : `Buy & Drive ${v.def.name} (₹${v.def.price})`,
          keyHint: 'E',
          kind: 'vehicle',
          targetId: v.def.id,
        };
      }
    }

    this.currentPrompt = best;
  }

  getLandmarks() {
    return this.world.mapLandmarks;
  }

  private emitSnapshot() {
    const customers: NpcCustomerInfo[] = this.npcs
      .filter((n) => n.state === 'waiting' || n.state === 'eating' || n.state === 'entering')
      .map((n) => ({
        id: n.profile.id,
        name: n.profile.name,
        role: n.profile.role,
        itemId: n.orderItem,
        state: n.state,
        dialogue: n.profile.dialogues[0],
        tableIndex: n.seatIndex,
        patience: Math.round(n.patience),
      }));

    this.cb.onSnapshot({
      started: this.started,
      money: this.money,
      totalEarned: this.totalEarned,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      cameraMode: this.cameraMode,
      fps: this.fps,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.yaw,
      job: this.job,
      inventory: { ...this.inventory },
      preparedFood: { ...this.preparedFood },
      fridgeStock: { ...this.fridgeStock },
      fridgeOpen: this.fridgeOpen,
      heldItemId: this.heldItemId,
      ownedVehicles: [...this.ownedVehicles],
      ownedProperties: [...this.ownedProperties],
      progress: { ...this.progress },
      shop: { ...this.shop },
      activeCustomers: customers,
      deliveries: [...this.deliveries],
      activeDeliveryId: this.activeDeliveryId,
      prompt: this.currentPrompt,
      vehicle: this.activeVehicle
        ? {
            id: this.activeVehicle.def.id,
            name: this.activeVehicle.def.name,
            kind: this.activeVehicle.def.kind,
            speedKmh: Math.round(Math.abs(this.activeVehicle.speed) * 3.8),
            fuel: Math.round(this.activeVehicle.fuel),
            headlights: this.activeVehicle.headlights,
            indicator: this.activeVehicle.indicator,
          }
        : null,
      dirtyTables: this.world.seatSlots.filter((s) => s.dirty).length,
      goalsScored: this.goalsScored,
      raceActive: this.raceActive,
      raceCheckpoint: this.raceCheckpoint,
      raceTotal: RACE_CHECKPOINTS.length,
      raceTime: this.raceTime,
      toast: performance.now() < this.toastUntil ? this.toastText : null,
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.net.disconnect();
    this.audio.dispose();
    this.tex.dispose();
    this.renderer.dispose();
  }
}
