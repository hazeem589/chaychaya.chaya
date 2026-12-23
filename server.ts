import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

type WeatherType = 'sunny' | 'cloudy' | 'mist' | 'rain' | 'thunderstorm';

interface PlayerState {
  id: string;
  name: string;
  roomId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  animState: string;
  inVehicleId: string | null;
  job: string;
  money: number;
  shirtColor: string;
  munduColor: string;
  skinTone: string;
  hairStyle: number;
  emote: string | null;
  emoteUntil: number;
}

interface ShopState {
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
  offers: Record<string, number>; // discount %
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
  system?: boolean;
}

interface SharedOrder {
  id: string;
  itemId: string;
  customerName: string;
  destination: string;
  destX: number;
  destZ: number;
  reward: number;
  claimedBy: string | null;
  status: 'open' | 'delivering' | 'done';
}

interface RoomState {
  id: string;
  name: string;
  isPrivate: boolean;
  maxPlayers: number;
  players: Map<string, PlayerState>;
  sockets: Map<string, WebSocket>;
  chat: ChatMessage[];
  shop: ShopState;
  orders: SharedOrder[];
  timeOfDay: number; // 0..24
  weather: WeatherType;
  processedTx: Set<string>;
}

const DEFAULT_PRICES: Record<string, number> = {
  normal_chaya: 10,
  strong_chaya: 15,
  sukku_chaya: 15,
  black_tea: 10,
  coffee: 15,
  boost: 20,
  horlicks: 20,
  lime_juice: 15,
  soda_sarbath: 20,
  pazham_pori: 15,
  parippu_vada: 10,
  uzhunnu_vada: 12,
  samosa: 15,
  unniyappam: 10,
  egg_puff: 20,
  chicken_cutlet: 20,
  porotta: 15,
  beef_curry: 80,
  chicken_curry: 70,
  egg_roast: 30,
  dosa: 25,
  puttu_kadala: 40,
  appam: 15,
  idli: 10,
  biriyani: 100,
};

const rooms = new Map<string, RoomState>();

function createDefaultShop(): ShopState {
  return {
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
    prices: { ...DEFAULT_PRICES },
    offers: {},
  };
}

function getOrCreateRoom(id: string, name?: string, isPrivate = false): RoomState {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28) || 'kerala-village-1';
  let room = rooms.get(safeId);
  if (!room) {
    room = {
      id: safeId,
      name: name ? String(name).slice(0, 32) : safeId,
      isPrivate,
      maxPlayers: 24,
      players: new Map(),
      sockets: new Map(),
      chat: [
        {
          id: `sys-${Date.now()}`,
          senderId: 'system',
          senderName: 'CHAYAKKADA',
          text: 'Welcome to the village! Visit the tea shop, cook fresh snacks, or hop on a scooter.',
          ts: Date.now(),
          system: true,
        },
      ],
      shop: createDefaultShop(),
      orders: [],
      timeOfDay: 16.5, // Warm golden Kerala afternoon/evening
      weather: 'sunny',
      processedTx: new Set(),
    };
    rooms.set(safeId, room);
  }
  return room;
}

// Pre-seed two public village servers
getOrCreateRoom('malabar-morning', 'Malabar Junction (Public)', false);
getOrCreateRoom('wayanad-hills', 'Wayanad Hills (Public)', false);

function broadcastRoom(room: RoomState, payload: unknown, exceptId?: string) {
  const raw = JSON.stringify(payload);
  for (const [pid, ws] of room.sockets.entries()) {
    if (exceptId && pid === exceptId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

function sanitizeText(s: unknown, maxLen: number): string {
  return String(s ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', game: 'CHAYAKKADA', rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list: Array<{
      id: string;
      name: string;
      players: number;
      maxPlayers: number;
      weather: WeatherType;
      timeOfDay: number;
    }> = [];
    for (const r of rooms.values()) {
      if (!r.isPrivate) {
        list.push({
          id: r.id,
          name: r.name,
          players: r.players.size,
          maxPlayers: r.maxPlayers,
          weather: r.weather,
          timeOfDay: r.timeOfDay,
        });
      }
    }
    res.json({ rooms: list });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let playerId = `p-${Math.random().toString(36).slice(2, 9)}`;
    let currentRoom: RoomState | null = null;

    ws.on('message', (rawBuf) => {
      let msg: Record<string, any>;
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'join') {
        const requestedRoom = sanitizeText(msg.roomId || 'malabar-morning', 28) || 'malabar-morning';
        const isPrivate = Boolean(msg.isPrivate);
        const roomName = sanitizeText(msg.roomName || requestedRoom, 32);

        if (currentRoom) {
          currentRoom.players.delete(playerId);
          currentRoom.sockets.delete(playerId);
          broadcastRoom(currentRoom, { type: 'player:left', id: playerId });
        }

        const room = getOrCreateRoom(requestedRoom, roomName, isPrivate);
        if (room.players.size >= room.maxPlayers) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room is full (24/24).' }));
          return;
        }

        if (typeof msg.clientId === 'string' && msg.clientId.length >= 4 && msg.clientId.length <= 24) {
          playerId = msg.clientId.replace(/[^a-zA-Z0-9_-]/g, '');
        }

        const player: PlayerState = {
          id: playerId,
          name: sanitizeText(msg.name || 'Villager', 20) || 'Villager',
          roomId: room.id,
          x: clamp(msg.x, -160, 160, 0),
          y: clamp(msg.y, -2, 30, 0),
          z: clamp(msg.z, -160, 160, 14),
          yaw: clamp(msg.yaw, -100, 100, 0),
          speed: 0,
          animState: 'idle',
          inVehicleId: null,
          job: sanitizeText(msg.job || 'tea_shop_owner', 24),
          money: clamp(msg.money, 0, 10000000, 500),
          shirtColor: sanitizeText(msg.shirtColor || '#e2e8f0', 12),
          munduColor: sanitizeText(msg.munduColor || '#f5f0e1', 12),
          skinTone: sanitizeText(msg.skinTone || '#b07b52', 12),
          hairStyle: Math.floor(clamp(msg.hairStyle, 0, 4, 0)),
          emote: null,
          emoteUntil: 0,
        };

        currentRoom = room;
        room.players.set(playerId, player);
        room.sockets.set(playerId, ws);

        ws.send(
          JSON.stringify({
            type: 'init',
            selfId: playerId,
            room: {
              id: room.id,
              name: room.name,
              isPrivate: room.isPrivate,
              timeOfDay: room.timeOfDay,
              weather: room.weather,
              shop: room.shop,
              players: Array.from(room.players.values()),
              chat: room.chat.slice(-40),
              orders: room.orders.slice(-10),
            },
          })
        );

        broadcastRoom(room, { type: 'player:joined', player }, playerId);
        const sysMsg: ChatMessage = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          senderId: 'system',
          senderName: 'CHAYAKKADA',
          text: `${player.name} joined the village.`,
          ts: Date.now(),
          system: true,
        };
        room.chat.push(sysMsg);
        if (room.chat.length > 80) room.chat.shift();
        broadcastRoom(room, { type: 'chat', message: sysMsg });
        return;
      }

      if (!currentRoom) return;
      const me = currentRoom.players.get(playerId);
      if (!me) return;

      if (type === 'move') {
        me.x = clamp(msg.x, -160, 160, me.x);
        me.y = clamp(msg.y, -2, 30, me.y);
        me.z = clamp(msg.z, -160, 160, me.z);
        me.yaw = clamp(msg.yaw, -100, 100, me.yaw);
        me.speed = clamp(msg.speed, 0, 40, 0);
        me.animState = sanitizeText(msg.animState || 'idle', 20);
        me.inVehicleId = typeof msg.inVehicleId === 'string' ? sanitizeText(msg.inVehicleId, 24) : null;
        broadcastRoom(
          currentRoom,
          {
            type: 'player:moved',
            id: playerId,
            x: me.x,
            y: me.y,
            z: me.z,
            yaw: me.yaw,
            speed: me.speed,
            animState: me.animState,
            inVehicleId: me.inVehicleId,
          },
          playerId
        );
        return;
      }

      if (type === 'profile') {
        me.name = sanitizeText(msg.name || me.name, 20) || me.name;
        me.shirtColor = sanitizeText(msg.shirtColor || me.shirtColor, 12);
        me.munduColor = sanitizeText(msg.munduColor || me.munduColor, 12);
        me.skinTone = sanitizeText(msg.skinTone || me.skinTone, 12);
        me.hairStyle = Math.floor(clamp(msg.hairStyle, 0, 4, me.hairStyle));
        me.job = sanitizeText(msg.job || me.job, 24);
        broadcastRoom(currentRoom, { type: 'player:updated', player: me });
        return;
      }

      if (type === 'chat') {
        const text = sanitizeText(msg.text, 180);
        if (!text) return;
        const chatMsg: ChatMessage = {
          id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderId: playerId,
          senderName: me.name,
          text,
          ts: Date.now(),
        };
        currentRoom.chat.push(chatMsg);
        if (currentRoom.chat.length > 80) currentRoom.chat.shift();
        broadcastRoom(currentRoom, { type: 'chat', message: chatMsg });
        return;
      }

      if (type === 'emote') {
        const emote = sanitizeText(msg.emote, 20);
        if (!emote) return;
        me.emote = emote;
        me.emoteUntil = Date.now() + 3500;
        broadcastRoom(currentRoom, { type: 'player:emote', id: playerId, emote, until: me.emoteUntil });
        return;
      }

      if (type === 'shop:toggle') {
        const key = String(msg.key || '');
        if (['open', 'lightsOn', 'fansOn', 'shuttersOpen', 'stoveOn'].includes(key)) {
          const shopKey = key as 'open' | 'lightsOn' | 'fansOn' | 'shuttersOpen' | 'stoveOn';
          currentRoom.shop[shopKey] = Boolean(msg.value);
          broadcastRoom(currentRoom, { type: 'shop:updated', shop: currentRoom.shop });
        }
        return;
      }

      if (type === 'shop:price') {
        const itemId = sanitizeText(msg.itemId, 32);
        if (itemId in currentRoom.shop.prices) {
          currentRoom.shop.prices[itemId] = Math.round(clamp(msg.price, 5, 500, currentRoom.shop.prices[itemId]));
          if (typeof msg.offer === 'number') {
            currentRoom.shop.offers[itemId] = Math.round(clamp(msg.offer, 0, 50, 0));
          }
          broadcastRoom(currentRoom, { type: 'shop:updated', shop: currentRoom.shop });
        }
        return;
      }

      if (type === 'shop:upgrade') {
        const txId = sanitizeText(msg.txId, 40);
        if (txId && currentRoom.processedTx.has(txId)) return;
        const kind = String(msg.kind || '');
        if (kind === 'kitchen' && currentRoom.shop.upgradeLevel < 5) {
          const cost = currentRoom.shop.upgradeLevel * 350;
          if (me.money >= cost) {
            me.money -= cost;
            currentRoom.shop.upgradeLevel += 1;
            if (txId) currentRoom.processedTx.add(txId);
            ws.send(JSON.stringify({ type: 'money:sync', money: me.money, txId }));
            broadcastRoom(currentRoom, { type: 'shop:updated', shop: currentRoom.shop });
          }
        } else if (kind === 'worker' && currentRoom.shop.hiredWorkers < 4) {
          const cost = 250 + currentRoom.shop.hiredWorkers * 150;
          if (me.money >= cost) {
            me.money -= cost;
            currentRoom.shop.hiredWorkers += 1;
            if (txId) currentRoom.processedTx.add(txId);
            ws.send(JSON.stringify({ type: 'money:sync', money: me.money, txId }));
            broadcastRoom(currentRoom, { type: 'shop:updated', shop: currentRoom.shop });
          }
        }
        return;
      }

      if (type === 'tx:sale') {
        const txId = sanitizeText(msg.txId, 48);
        if (!txId || currentRoom.processedTx.has(txId)) return;
        const amount = Math.round(clamp(msg.amount, 0, 2000, 0));
        const category = String(msg.category || 'drink');
        currentRoom.processedTx.add(txId);
        me.money += amount;
        currentRoom.shop.revenueToday += amount;
        currentRoom.shop.ordersCompleted += 1;
        if (category === 'drink') currentRoom.shop.cupsSold += 1;
        if (category === 'snack') currentRoom.shop.snacksSold += 1;
        ws.send(JSON.stringify({ type: 'money:sync', money: me.money, txId }));
        broadcastRoom(currentRoom, { type: 'shop:updated', shop: currentRoom.shop });
        return;
      }

      if (type === 'tx:spend') {
        const txId = sanitizeText(msg.txId, 48);
        if (!txId || currentRoom.processedTx.has(txId)) return;
        const amount = Math.round(clamp(msg.amount, 0, 200000, 0));
        if (me.money < amount) {
          ws.send(JSON.stringify({ type: 'tx:rejected', txId, reason: 'Insufficient funds' }));
          return;
        }
        currentRoom.processedTx.add(txId);
        me.money -= amount;
        ws.send(JSON.stringify({ type: 'money:sync', money: me.money, txId }));
        return;
      }

      if (type === 'world:set') {
        if (typeof msg.timeOfDay === 'number') {
          currentRoom.timeOfDay = ((msg.timeOfDay % 24) + 24) % 24;
        }
        if (['sunny', 'cloudy', 'mist', 'rain', 'thunderstorm'].includes(String(msg.weather))) {
          currentRoom.weather = msg.weather as WeatherType;
        }
        broadcastRoom(currentRoom, {
          type: 'world:updated',
          timeOfDay: currentRoom.timeOfDay,
          weather: currentRoom.weather,
        });
        return;
      }

      if (type === 'order:share') {
        const order: SharedOrder = {
          id: sanitizeText(msg.id || `ord-${Date.now()}`, 32),
          itemId: sanitizeText(msg.itemId || 'normal_chaya', 32),
          customerName: sanitizeText(msg.customerName || 'Villager', 24),
          destination: sanitizeText(msg.destination || 'Bus Stop', 32),
          destX: clamp(msg.destX, -140, 140, 0),
          destZ: clamp(msg.destZ, -140, 140, 0),
          reward: Math.round(clamp(msg.reward, 20, 500, 60)),
          claimedBy: null,
          status: 'open',
        };
        if (!currentRoom.orders.some((o) => o.id === order.id)) {
          currentRoom.orders.push(order);
          if (currentRoom.orders.length > 12) currentRoom.orders.shift();
          broadcastRoom(currentRoom, { type: 'order:created', order });
        }
        return;
      }

      if (type === 'order:claim') {
        const orderId = sanitizeText(msg.orderId, 32);
        const ord = currentRoom.orders.find((o) => o.id === orderId);
        if (ord && ord.status === 'open') {
          ord.claimedBy = me.name;
          ord.status = 'delivering';
          broadcastRoom(currentRoom, { type: 'order:updated', order: ord });
        }
        return;
      }
    });

    ws.on('close', () => {
      if (currentRoom) {
        const departingName = sanitizeText(currentRoom.players.get(playerId)?.name || '', 20);
        currentRoom.players.delete(playerId);
        currentRoom.sockets.delete(playerId);
        broadcastRoom(currentRoom, { type: 'player:left', id: playerId });
        if (departingName) {
          broadcastRoom(currentRoom, {
            type: 'chat',
            message: {
              id: `sys-${Date.now()}`,
              senderId: 'system',
              senderName: 'CHAYAKKADA',
              text: `${departingName} left the village.`,
              ts: Date.now(),
              system: true,
            },
          });
        }
      }
    });
  });

  // Gentle shared world clock ticker (1 real second = 0.015 game hours)
  setInterval(() => {
    for (const room of rooms.values()) {
      if (room.players.size === 0) continue;
      room.timeOfDay = (room.timeOfDay + 0.015) % 24;
    }
  }, 1000);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CHAYAKKADA server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
