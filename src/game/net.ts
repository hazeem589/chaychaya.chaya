import type {
  ChatMessage,
  PlayerCustomization,
  RemotePlayer,
  RoomShopState,
  WeatherType,
} from './types';

export interface NetCallbacks {
  onStatus: (status: 'connecting' | 'online' | 'offline') => void;
  onInit: (payload: {
    selfId: string;
    roomId: string;
    roomName: string;
    isPrivate: boolean;
    timeOfDay: number;
    weather: WeatherType;
    shop: RoomShopState;
    players: RemotePlayer[];
    chat: ChatMessage[];
  }) => void;
  onPlayerJoined: (player: RemotePlayer) => void;
  onPlayerLeft: (id: string) => void;
  onPlayerMoved: (p: {
    id: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    animState: string;
    inVehicleId: string | null;
  }) => void;
  onPlayerUpdated: (player: RemotePlayer) => void;
  onPlayerEmote: (id: string, emote: string, until: number) => void;
  onChat: (msg: ChatMessage) => void;
  onShopUpdated: (shop: RoomShopState) => void;
  onWorldUpdated: (timeOfDay: number, weather: WeatherType) => void;
  onMoneySync: (money: number) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private cb: NetCallbacks;
  private roomId = 'malabar-morning';
  private roomName = 'Malabar Junction (Public)';
  private isPrivate = false;
  private profile: PlayerCustomization | null = null;
  private job = 'tea_shop_owner';
  private money = 500;
  private reconnectTimer = 0;
  private manuallyClosed = false;
  private lastMoveSend = 0;
  public selfId = `p-${Math.random().toString(36).slice(2, 9)}`;

  constructor(cb: NetCallbacks) {
    this.cb = cb;
  }

  connect(
    roomId: string,
    profile: PlayerCustomization,
    job: string,
    money: number,
    isPrivate = false,
    roomName?: string
  ) {
    this.roomId = roomId;
    this.roomName = roomName || roomId;
    this.isPrivate = isPrivate;
    this.profile = profile;
    this.job = job;
    this.money = money;
    this.manuallyClosed = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.cb.onStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${window.location.host}/ws`;
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      this.cb.onStatus('offline');
      return;
    }
    this.ws = socket;

    socket.onopen = () => {
      this.cb.onStatus('online');
      this.send({
        type: 'join',
        clientId: this.selfId,
        roomId: this.roomId,
        roomName: this.roomName,
        isPrivate: this.isPrivate,
        name: this.profile?.name || 'Villager',
        shirtColor: this.profile?.shirtColor || '#e2e8f0',
        munduColor: this.profile?.munduColor || '#f5f0e1',
        skinTone: this.profile?.skinTone || '#b07b52',
        hairStyle: this.profile?.hairStyle ?? 0,
        job: this.job,
        money: this.money,
      });
    };

    socket.onmessage = (ev) => {
      let msg: Record<string, any>;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      switch (msg.type) {
        case 'init':
          this.selfId = msg.selfId || this.selfId;
          this.cb.onInit({
            selfId: this.selfId,
            roomId: msg.room.id,
            roomName: msg.room.name,
            isPrivate: Boolean(msg.room.isPrivate),
            timeOfDay: msg.room.timeOfDay,
            weather: msg.room.weather,
            shop: msg.room.shop,
            players: msg.room.players || [],
            chat: msg.room.chat || [],
          });
          break;
        case 'player:joined':
          if (msg.player && msg.player.id !== this.selfId) {
            this.cb.onPlayerJoined(msg.player);
          }
          break;
        case 'player:left':
          if (msg.id) this.cb.onPlayerLeft(msg.id);
          break;
        case 'player:moved':
          if (msg.id && msg.id !== this.selfId) {
            this.cb.onPlayerMoved(msg as any);
          }
          break;
        case 'player:updated':
          if (msg.player) this.cb.onPlayerUpdated(msg.player);
          break;
        case 'player:emote':
          if (msg.id && msg.emote) this.cb.onPlayerEmote(msg.id, msg.emote, msg.until || Date.now() + 3000);
          break;
        case 'chat':
          if (msg.message) this.cb.onChat(msg.message);
          break;
        case 'shop:updated':
          if (msg.shop) this.cb.onShopUpdated(msg.shop);
          break;
        case 'world:updated':
          this.cb.onWorldUpdated(msg.timeOfDay, msg.weather);
          break;
        case 'money:sync':
          if (typeof msg.money === 'number') this.cb.onMoneySync(msg.money);
          break;
      }
    };

    socket.onclose = () => {
      if (this.manuallyClosed) {
        this.cb.onStatus('offline');
        return;
      }
      this.cb.onStatus('offline');
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = window.setTimeout(() => {
        if (!this.manuallyClosed) this.openSocket();
      }, 4500);
    };

    socket.onerror = () => {
      this.cb.onStatus('offline');
    };
  }

  send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  sendMove(x: number, y: number, z: number, yaw: number, speed: number, animState: string, inVehicleId: string | null) {
    const now = performance.now();
    if (now - this.lastMoveSend < 65) return; // ~15Hz throttle
    this.lastMoveSend = now;
    this.send({ type: 'move', x, y, z, yaw, speed, animState, inVehicleId });
  }

  sendChat(text: string) {
    this.send({ type: 'chat', text });
  }

  sendEmote(emote: string) {
    this.send({ type: 'emote', emote });
  }

  sendProfile(profile: PlayerCustomization, job: string) {
    this.profile = profile;
    this.job = job;
    this.send({ type: 'profile', ...profile, job });
  }

  sendShopToggle(key: 'open' | 'lightsOn' | 'fansOn' | 'shuttersOpen' | 'stoveOn', value: boolean) {
    this.send({ type: 'shop:toggle', key, value });
  }

  sendShopPrice(itemId: string, price: number, offer = 0) {
    this.send({ type: 'shop:price', itemId, price, offer });
  }

  sendShopUpgrade(kind: 'kitchen' | 'worker') {
    this.send({ type: 'shop:upgrade', kind, txId: `upg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
  }

  sendSale(amount: number, category: string) {
    this.send({ type: 'tx:sale', amount, category, txId: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
  }

  sendSpend(amount: number) {
    this.send({ type: 'tx:spend', amount, txId: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
  }

  sendWorld(timeOfDay?: number, weather?: WeatherType) {
    this.send({ type: 'world:set', timeOfDay, weather });
  }

  disconnect() {
    this.manuallyClosed = true;
    window.clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
