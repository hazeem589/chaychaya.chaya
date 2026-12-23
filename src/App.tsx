/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { ChayakkadaEngine } from './game/engine';
import {
  DEFAULT_SETTINGS,
  type ChatMessage,
  type GameSnapshot,
  type GraphicsSettings,
  type PlayerCustomization,
  type RemotePlayer,
} from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { HudOverlay } from './components/HudOverlay';
import { CookingModal } from './components/CookingModal';
import { FridgeModal, ShopModal } from './components/ShopModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { DeliveryModal, JobsModal, LifeModal, MapModal, SettingsModal } from './components/WorldPanels';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChayakkadaEngine | null>(null);

  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [modal, setModal] = useState<string | null>(null);
  const [modalPayload, setModalPayload] = useState<any>(null);
  const [hudHidden, setHudHidden] = useState(false);
  const [settings, setSettings] = useState<GraphicsSettings>(DEFAULT_SETTINGS);
  const [netStatus, setNetStatus] = useState<'connecting' | 'online' | 'offline'>('offline');
  const [roomInfo, setRoomInfo] = useState({
    roomId: 'malabar-morning',
    roomName: 'Malabar Junction (Public)',
    isPrivate: false,
    playerCount: 1,
  });
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);
  const [profile, setProfile] = useState<PlayerCustomization>({
    name: 'ProGamer',
    shirtColor: '#e8e2d5',
    munduColor: '#f7f3e8',
    skinTone: '#b07b52',
    hairStyle: 0,
  });
  const [landmarks, setLandmarks] = useState<Array<{ name: string; x: number; z: number; color: string }>>([]);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new ChayakkadaEngine(mountRef.current, {
      onSnapshot: (s) => setSnap(s),
      onOpenModal: (m, payload) => {
        setModalPayload(payload || null);
        setModal(m);
      },
      onNetStatus: (s) => setNetStatus(s),
      onRoomInfo: (info) => setRoomInfo(info),
      onChat: (msgs) => setChat(msgs),
      onRemotePlayers: (ps) => setRemotePlayers(ps),
    });
    engineRef.current = engine;
    setLandmarks(engine.getLandmarks());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPausedForModal(Boolean(modal));
  }, [modal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape' && modal) setModal(null);
      if (e.code === 'KeyH' && !modal && !snap?.vehicle) setHudHidden((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, snap?.vehicle]);

  const closeModal = () => {
    if (modal === 'fridge') {
      engineRef.current?.closeFridge();
    }
    setModal(null);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#14120f]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen over live orbiting Kerala Chayakkada */}
      {snap && !snap.started && (
        <TitleOverlay
          defaultName={profile.name}
          onStart={(name, mode, code) => {
            setProfile((prev) => ({ ...prev, name }));
            engineRef.current?.startGame(name, mode, code);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {snap && snap.started && (
        <HudOverlay
          snap={snap}
          settings={settings}
          remotePlayers={remotePlayers}
          landmarks={landmarks}
          hudHidden={hudHidden}
          onToggleHud={() => setHudHidden((v) => !v)}
          onOpenModal={(m) => {
            if (m === 'grocery') {
              setModalPayload({ tab: 'ingredients', fromGrocery: true });
              setModal('shop');
              return;
            }
            setModalPayload(null);
            setModal(m);
          }}
          onToggleCamera={() => engineRef.current?.toggleCamera()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onConsumeHeld={() => engineRef.current?.consumeHeldItem()}
          onDropHeld={() => engineRef.current?.dropHeldItem()}
          onTouchMove={(mx, my, run) => engineRef.current?.setTouchInput(mx, my, run)}
          onTouchJump={() => engineRef.current?.touchJump()}
          onHorn={() => engineRef.current?.hornVehicle()}
          onHeadlights={() => engineRef.current?.toggleHeadlights()}
        />
      )}

      {/* Interactive Modals */}
      {modal === 'cooking' && snap && (
        <CookingModal
          initialStation={modalPayload?.station}
          initialItemId={modalPayload?.itemId}
          inventory={snap.inventory}
          preparedFood={snap.preparedFood}
          onComplete={(id) => engineRef.current?.completeCooking(id)}
          onInstantHold={(id) => {
            engineRef.current?.completeCooking(id);
            setModal(null);
          }}
          onClose={closeModal}
        />
      )}

      {modal === 'shop' && snap && (
        <ShopModal
          snap={snap}
          initialTab={modalPayload?.tab}
          fromGrocery={Boolean(modalPayload?.fromGrocery)}
          onUpdatePrice={(id, p, o) => engineRef.current?.updatePrice(id, p, o)}
          onBuyIngredient={(id, q, c) => engineRef.current?.buyIngredient(id, q, c)}
          onToggleKey={(k) => engineRef.current?.toggleShopKey(k)}
          onUpgradeKitchen={() => engineRef.current?.upgradeKitchen()}
          onHireWorker={() => engineRef.current?.hireWorker()}
          onServeCustomer={(npcId) => engineRef.current?.serveCustomerById(npcId)}
          onClose={closeModal}
        />
      )}

      {modal === 'fridge' && snap && (
        <FridgeModal
          snap={snap}
          onTake={(id, qty) => engineRef.current?.takeFromFridge(id, qty)}
          onTakeAll={() => engineRef.current?.takeAllFromFridge()}
          onOpenGrocery={() => {
            engineRef.current?.closeFridge();
            setModalPayload({ tab: 'ingredients', fromGrocery: true });
            setModal('shop');
          }}
          onClose={closeModal}
        />
      )}

      {modal === 'multiplayer' && (
        <MultiplayerModal
          netStatus={netStatus}
          roomInfo={roomInfo}
          chat={chat}
          remotePlayers={remotePlayers}
          onJoinRoom={(id, isPriv, name) => engineRef.current?.connectRoom(id, isPriv, name)}
          onSendChat={(text) => engineRef.current?.sendChat(text)}
          onSendEmote={(em) => engineRef.current?.sendEmote(em)}
          onClose={closeModal}
        />
      )}

      {modal === 'delivery' && snap && (
        <DeliveryModal
          snap={snap}
          onAccept={(id) => engineRef.current?.acceptDelivery(id)}
          onClose={closeModal}
        />
      )}

      {modal === 'jobs' && snap && (
        <JobsModal
          snap={snap}
          onSelectJob={(id) => engineRef.current?.setJob(id)}
          onClose={closeModal}
        />
      )}

      {modal === 'map' && snap && (
        <MapModal
          snap={snap}
          landmarks={landmarks}
          remotePlayers={remotePlayers}
          onTeleport={(x, z) => engineRef.current?.teleportTo(x, z)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
          onClose={closeModal}
        />
      )}

      {modal === 'life' && snap && (
        <LifeModal
          snap={snap}
          profile={profile}
          onSaveProfile={(p) => {
            setProfile(p);
            engineRef.current?.updateCustomization(p);
          }}
          onBuyProperty={(id) => engineRef.current?.buyProperty(id)}
          onClose={closeModal}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={(next) => {
            setSettings(next);
            engineRef.current?.setSettings(next);
          }}
          onSave={() => engineRef.current?.saveLocal()}
          onReset={() => engineRef.current?.resetSave()}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
