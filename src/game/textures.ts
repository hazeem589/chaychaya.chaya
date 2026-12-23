import * as THREE from 'three';
import { MENU_ITEMS } from './types';

import roofTilesUrl from '../assets/images/kerala_roof_tiles_1798019095751.jpg';
import wallPlasterUrl from '../assets/images/kerala_wall_plaster_1798019097224.jpg';
import oxideFloorUrl from '../assets/images/kerala_oxide_floor_1798019097119.jpg';
import teakWoodUrl from '../assets/images/kerala_teak_wood_1798019095603.jpg';
import asphaltRoadUrl from '../assets/images/kerala_asphalt_road_1798019113065.jpg';
import grassUrl from '../assets/images/kerala_tropical_grass_1798019113459.jpg';
import meterChayaPhotoUrl from '../assets/images/kerala_meter_chaya_1798019097620.jpg';
import snacksTablePhotoUrl from '../assets/images/kerala_snacks_table_1798019097350.jpg';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureLibrary {
  grass: THREE.Texture;
  road: THREE.Texture;
  soil: THREE.CanvasTexture;
  roofTile: THREE.Texture;
  roofBump: THREE.CanvasTexture;
  wood: THREE.Texture;
  wallPlaster: THREE.Texture;
  shopFloor: THREE.Texture;
  footballPitch: THREE.CanvasTexture;
  shadowBlob: THREE.CanvasTexture;
  signChayakkada: THREE.CanvasTexture;
  posterChaya: THREE.Texture;
  posterSnacks: THREE.Texture;
  menuCanvas: HTMLCanvasElement;
  menuTex: THREE.CanvasTexture;
  makeShopSign: (title: string, sub: string, bg: string, fg: string) => THREE.CanvasTexture;
  updateMenuBoard: (prices: Record<string, number>, offers: Record<string, number>) => void;
  dispose: () => void;
}

export function createTextureLibrary(maxAniso: number): TextureLibrary {
  const aniso = Math.max(1, Math.min(8, maxAniso));
  const created: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();

  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  const loadPhoto = (url: string, repeatX = 1, repeatY = 1, clamp = false): THREE.Texture => {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = aniso;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return track(t);
  };

  // Photorealistic PBR-ready Kerala surfaces
  const grass = loadPhoto(grassUrl, 36, 36);
  const road = loadPhoto(asphaltRoadUrl, 12, 2);
  const roofTile = loadPhoto(roofTilesUrl, 4, 2);
  const wood = loadPhoto(teakWoodUrl, 2, 2);
  const wallPlaster = loadPhoto(wallPlasterUrl, 3, 1);
  const shopFloor = loadPhoto(oxideFloorUrl, 4, 3);
  const posterChaya = loadPhoto(meterChayaPhotoUrl, 1, 1, true);
  const posterSnacks = loadPhoto(snacksTablePhotoUrl, 1, 1, true);

  // Subtle matching bump map for Mangalore clay tile ridges
  const [rbCan, rbCtx] = makeCanvas(256, 256);
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, 256, 256);
  const cols = 8;
  const rows = 8;
  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ox = x * cw;
      const oy = y * rh;
      const grad = rbCtx.createLinearGradient(ox, 0, ox + cw, 0);
      grad.addColorStop(0, '#303030');
      grad.addColorStop(0.5, '#f0f0f0');
      grad.addColorStop(1, '#303030');
      rbCtx.fillStyle = grad;
      rbCtx.fillRect(ox, oy, cw, rh - 2);
      rbCtx.fillStyle = '#181818';
      rbCtx.fillRect(ox, oy + rh - 2, cw, 2);
    }
  }
  const roofBump = track(finalizeTexture(rbCan, aniso, 4, 2, false));

  // Red Laterite Kerala Soil / Village Path
  const [sCan, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#8b4e32';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const r = 112 + Math.floor(Math.random() * 52);
    const g = 58 + Math.floor(Math.random() * 32);
    const b = 34 + Math.floor(Math.random() * 24);
    sCtx.fillStyle = `rgb(${r},${g},${b})`;
    sCtx.beginPath();
    sCtx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 0, Math.PI * 2);
    sCtx.fill();
  }
  const soil = track(finalizeTexture(sCan, aniso, 8, 8));

  // Football Pitch
  const [fpCan, fpCtx] = makeCanvas(512, 256);
  fpCtx.fillStyle = '#367532';
  fpCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) {
      fpCtx.fillStyle = 'rgba(255,255,255,0.05)';
      fpCtx.fillRect(i * 51.2, 0, 51.2, 256);
    }
  }
  fpCtx.strokeStyle = 'rgba(248,248,240,0.85)';
  fpCtx.lineWidth = 4;
  fpCtx.strokeRect(16, 16, 480, 224);
  fpCtx.beginPath();
  fpCtx.moveTo(256, 16);
  fpCtx.lineTo(256, 240);
  fpCtx.stroke();
  fpCtx.beginPath();
  fpCtx.arc(256, 128, 36, 0, Math.PI * 2);
  fpCtx.stroke();
  fpCtx.strokeRect(16, 76, 54, 104);
  fpCtx.strokeRect(442, 76, 54, 104);
  const footballPitch = track(finalizeTexture(fpCan, aniso, 1, 1));
  footballPitch.wrapS = THREE.ClampToEdgeWrapping;
  footballPitch.wrapT = THREE.ClampToEdgeWrapping;

  // Soft Contact Shadow Blob
  const [shCan, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.54)');
  shGrad.addColorStop(0.55, 'rgba(0,0,0,0.24)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowBlob = track(finalizeTexture(shCan, aniso, 1, 1));

  // Shop Signboards helper
  const makeShopSign = (title: string, sub: string, bg: string, fg: string) => {
    const [c, ctx] = makeCanvas(640, 180);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 180);
    // Subtle aged wood grain wash
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      ctx.fillRect(0, i * 3, 640, 2);
    }
    ctx.strokeStyle = fg;
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 620, 160);
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 596, 136);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 58px "Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 320, 70);
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fef6e7';
    ctx.fillText(sub, 320, 128);
    const tex = track(finalizeTexture(c, aniso, 1, 1));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };

  const signChayakkada = makeShopSign('ചായക്കട', 'CHAYAKKADA  ·  BY PROXGAMER', '#1d3924', '#f4be55');

  // Dynamic Live Menu Board Canvas
  const [menuCanvas, mCtx] = makeCanvas(640, 440);
  const menuTex = track(finalizeTexture(menuCanvas, aniso, 1, 1));
  menuTex.wrapS = THREE.ClampToEdgeWrapping;
  menuTex.wrapT = THREE.ClampToEdgeWrapping;

  const updateMenuBoard = (prices: Record<string, number>, offers: Record<string, number>) => {
    mCtx.fillStyle = '#152018';
    mCtx.fillRect(0, 0, 640, 440);
    mCtx.strokeStyle = '#d99e3c';
    mCtx.lineWidth = 10;
    mCtx.strokeRect(8, 8, 624, 424);

    mCtx.fillStyle = '#f4be55';
    mCtx.font = 'bold 30px "Fraunces", serif';
    mCtx.textAlign = 'center';
    mCtx.fillText("TODAY'S MENU · ഇന്നത്തെ വിഭവങ്ങൾ", 320, 48);

    mCtx.strokeStyle = 'rgba(244,190,85,0.4)';
    mCtx.lineWidth = 2;
    mCtx.beginPath();
    mCtx.moveTo(32, 68);
    mCtx.lineTo(608, 68);
    mCtx.stroke();

    const featured = MENU_ITEMS.slice(0, 16);
    mCtx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
    featured.forEach((item, i) => {
      const col = i < 8 ? 0 : 1;
      const row = i % 8;
      const x = col === 0 ? 38 : 338;
      const y = 106 + row * 38;
      mCtx.textAlign = 'left';
      mCtx.fillStyle = '#f2ede2';
      mCtx.fillText(item.name, x, y);
      const base = prices[item.id] ?? item.defaultPrice;
      const disc = offers[item.id] ?? 0;
      const finalP = Math.round(base * (1 - disc / 100));
      mCtx.textAlign = 'right';
      mCtx.fillStyle = disc > 0 ? '#7ae582' : '#f4be55';
      mCtx.fillText(`₹${finalP}`, x + 260, y);
    });

    mCtx.textAlign = 'center';
    mCtx.fillStyle = '#a9b5a6';
    mCtx.font = '15px "Plus Jakarta Sans", sans-serif';
    mCtx.fillText('Press E at Counter, Tea Boiler, or Fridge to Cook & Restock', 320, 412);
    menuTex.needsUpdate = true;
  };

  return {
    grass,
    road,
    soil,
    roofTile,
    roofBump,
    wood,
    wallPlaster,
    shopFloor,
    footballPitch,
    shadowBlob,
    signChayakkada,
    posterChaya,
    posterSnacks,
    menuCanvas,
    menuTex,
    makeShopSign,
    updateMenuBoard,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
