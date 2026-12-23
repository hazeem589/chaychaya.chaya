import * as THREE from 'three';
import type { TextureLibrary } from './textures';
import type { VehicleKind } from './types';

// Shared material helper for clean PBR contrast
const std = (
  color: THREE.ColorRepresentation,
  roughness = 0.72,
  metalness = 0.05,
  extra?: THREE.MeshStandardMaterialParameters
) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Add a soft grounded contact shadow disc beneath any asset
export function addContactShadow(group: THREE.Group, tex: THREE.Texture, sx: number, sz: number, opacity = 0.42) {
  const geo = new THREE.PlaneGeometry(sx, sz);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
  group.add(m);
}

// ---------- CHARACTER RIG (Articulated Multi-Part Humanoid) ----------
export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  heldItemMount: THREE.Group;
  shirtMat: THREE.MeshStandardMaterial;
  munduMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  labelCanvas?: HTMLCanvasElement;
  labelSprite?: THREE.Sprite;
  emoteSprite?: THREE.Sprite;
  setNameTag?: (text: string, sub?: string) => void;
  setEmote?: (text: string | null) => void;
}

export function createCharacterRig(opts: {
  shirtColor: string;
  munduColor: string;
  skinTone: string;
  hairStyle: number;
  withLabel?: boolean;
  labelText?: string;
  shadowTex?: THREE.Texture;
}): CharacterRig {
  const group = new THREE.Group();
  const skinMat = std(opts.skinTone, 0.78, 0.02);
  const shirtMat = std(opts.shirtColor, 0.85, 0.0);
  const munduMat = std(opts.munduColor, 0.9, 0.0);
  const hairMat = std(opts.hairStyle === 3 ? '#c8c8c8' : '#1b1714', 0.82, 0.04);
  const sandalMat = std('#3b2618', 0.65, 0.05);

  if (opts.shadowTex) addContactShadow(group, opts.shadowTex, 1.05, 1.05, 0.36);

  // Legs (pivot at hip y = 0.88)
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.42, 10), munduMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.4, 10), skinMat);
    shin.position.y = -0.6;
    shin.castShadow = true;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.24), sandalMat);
    foot.position.set(0, -0.84, 0.04);
    foot.castShadow = true;
    leg.add(foot);
    return leg;
  };
  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  group.add(leftLeg, rightLeg);

  // Mundu / Lower wrap accent border
  const munduWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.255, 0.44, 14), munduMat);
  munduWrap.position.y = 0.72;
  munduWrap.castShadow = true;
  group.add(munduWrap);
  const kasavu = new THREE.Mesh(
    new THREE.CylinderGeometry(0.258, 0.26, 0.05, 14),
    std('#d4af37', 0.45, 0.45)
  );
  kasavu.position.y = 0.54;
  group.add(kasavu);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.26), shirtMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);
  // Collar detail
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.07, 10), shirtMat);
  collar.position.y = 1.43;
  group.add(collar);

  // Arms (pivot at shoulder y = 1.36)
  const makeArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.36, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.24, 10), shirtMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.34, 10), skinMat);
    forearm.position.y = -0.37;
    forearm.castShadow = true;
    arm.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), skinMat);
    hand.position.y = -0.56;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-0.31);
  const rightArm = makeArm(0.31);
  const heldItemMount = new THREE.Group();
  heldItemMount.position.set(0, -0.56, 0.12);
  rightArm.add(heldItemMount);
  group.add(leftArm, rightArm);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.11, 10), skinMat);
  neck.position.y = 1.46;
  group.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.65, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  skull.scale.set(0.92, 1.04, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Eyes + Eyebrows + Nose + Mouth
  const eyeMat = std('#14110f', 0.2, 0.1);
  const scleraMat = std('#f8f6f0', 0.3, 0.0);
  [-0.06, 0.06].forEach((ex) => {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), scleraMat);
    sc.position.set(ex, 0.02, 0.155);
    head.add(sc);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeMat);
    pupil.position.set(ex, 0.02, 0.172);
    head.add(pupil);
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.015, 0.175);
  head.add(nose);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.025), hairMat);
  mustache.position.set(0, -0.065, 0.158);
  if (opts.hairStyle !== 4) head.add(mustache);

  // Varied Hairstyles
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairTop.position.set(0, 0.025, -0.015);
  hairTop.scale.set(0.94, 1.04, 1.0);
  head.add(hairTop);

  if (opts.hairStyle === 4) {
    // Long tied bun
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), hairMat);
    bun.position.set(0, -0.04, -0.19);
    head.add(bun);
  } else if (opts.hairStyle === 2) {
    // Stylish puff
    const puff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.14), hairMat);
    puff.position.set(0, 0.175, 0.06);
    head.add(puff);
  }
  group.add(head);

  // Optional overhead name tag & emote sprite
  let labelSprite: THREE.Sprite | undefined;
  let labelCanvas: HTMLCanvasElement | undefined;
  let emoteSprite: THREE.Sprite | undefined;
  let setNameTag: ((t: string, s?: string) => void) | undefined;
  let setEmote: ((t: string | null) => void) | undefined;

  if (opts.withLabel) {
    labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const tex = new THREE.CanvasTexture(labelCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const spMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    labelSprite = new THREE.Sprite(spMat);
    labelSprite.position.set(0, 2.22, 0);
    labelSprite.scale.set(2.1, 0.52, 1);
    labelSprite.renderOrder = 10;
    group.add(labelSprite);

    setNameTag = (text: string, sub?: string) => {
      const ctx = labelCanvas!.getContext('2d')!;
      ctx.clearRect(0, 0, 256, 64);
      ctx.fillStyle = 'rgba(18, 16, 14, 0.8)';
      ctx.beginPath();
      ctx.roundRect(12, 8, 232, sub ? 48 : 34, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 190, 85, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff9ec';
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text.slice(0, 18), 128, sub ? 28 : 32);
      if (sub) {
        ctx.fillStyle = '#f4be55';
        ctx.font = '14px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(sub.slice(0, 26), 128, 47);
      }
      tex.needsUpdate = true;
    };
    setNameTag(opts.labelText || '');

    const eCanvas = document.createElement('canvas');
    eCanvas.width = 160;
    eCanvas.height = 56;
    const eTex = new THREE.CanvasTexture(eCanvas);
    eTex.colorSpace = THREE.SRGBColorSpace;
    emoteSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: eTex, transparent: true, depthTest: false }));
    emoteSprite.position.set(0, 2.75, 0);
    emoteSprite.scale.set(1.5, 0.52, 1);
    emoteSprite.visible = false;
    emoteSprite.renderOrder = 11;
    group.add(emoteSprite);

    setEmote = (txt: string | null) => {
      if (!txt) {
        emoteSprite!.visible = false;
        return;
      }
      const ctx = eCanvas.getContext('2d')!;
      ctx.clearRect(0, 0, 160, 56);
      ctx.fillStyle = '#f4be55';
      ctx.beginPath();
      ctx.roundRect(8, 6, 144, 44, 12);
      ctx.fill();
      ctx.fillStyle = '#181410';
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt.slice(0, 12), 80, 28);
      eTex.needsUpdate = true;
      emoteSprite!.visible = true;
    };
  }

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    heldItemMount,
    shirtMat,
    munduMat,
    skinMat,
    labelCanvas,
    labelSprite,
    emoteSprite,
    setNameTag,
    setEmote,
  };
}

// ---------- 3D FOOD MODELS (Detailed Multi-Part Meshes) ----------
export function createFoodMesh(itemId: string): THREE.Group {
  const g = new THREE.Group();
  const steel = std('#cfd4d8', 0.25, 0.85);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  if (
    itemId.includes('chaya') ||
    itemId === 'black_tea' ||
    itemId === 'coffee' ||
    itemId === 'boost' ||
    itemId === 'horlicks' ||
    itemId === 'lime_juice' ||
    itemId === 'soda_sarbath'
  ) {
    // Saucer + Glass tumbler + Beverage fill + rim
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.015, 14), steel);
    saucer.position.y = 0.008;
    g.add(saucer);

    const col =
      itemId === 'strong_chaya'
        ? '#7f3e14'
        : itemId === 'black_tea'
        ? '#5b1e0c'
        : itemId === 'coffee'
        ? '#3e2313'
        : itemId === 'horlicks'
        ? '#d8c298'
        : itemId === 'lime_juice'
        ? '#cce368'
        : itemId === 'soda_sarbath'
        ? '#a82c22'
        : '#c27a3e';
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.105, 12), std(col, 0.18, 0.05));
    liq.position.y = 0.068;
    g.add(liq);

    const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.135, 12, 1, true), glass);
    tumbler.position.y = 0.08;
    g.add(tumbler);

    // Froth cap for milk tea/coffee
    if (itemId !== 'black_tea' && itemId !== 'lime_juice' && itemId !== 'soda_sarbath') {
      const froth = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.012, 12), std('#f3e7d1', 0.85, 0));
      froth.position.y = 0.123;
      g.add(froth);
    }
    return g;
  }

  // Steel plate base for all snacks & mains
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.02, 16), steel);
  plate.position.y = 0.01;
  g.add(plate);

  if (itemId === 'pazham_pori') {
    const crust = std('#d98e26', 0.72, 0.02);
    for (let i = 0; i < 3; i++) {
      const slice = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.12, 6, 10), crust);
      slice.rotation.z = Math.PI / 2;
      slice.rotation.y = (i - 1) * 0.35;
      slice.scale.set(0.65, 1, 1.35);
      slice.position.set(0, 0.04 + i * 0.016, (i - 1) * 0.045);
      g.add(slice);
    }
  } else if (itemId === 'uzhunnu_vada' || itemId === 'parippu_vada') {
    const vCol = itemId === 'parippu_vada' ? '#914d1c' : '#b87635';
    for (let i = 0; i < 2; i++) {
      const geo =
        itemId === 'uzhunnu_vada'
          ? new THREE.TorusGeometry(0.045, 0.022, 8, 14)
          : new THREE.CylinderGeometry(0.055, 0.052, 0.025, 12);
      const vada = new THREE.Mesh(geo, std(vCol, 0.84, 0));
      if (itemId === 'uzhunnu_vada') vada.rotation.x = Math.PI / 2;
      vada.position.set((i === 0 ? -1 : 1) * 0.042, 0.036 + i * 0.012, 0);
      g.add(vada);
    }
  } else if (itemId === 'samosa') {
    for (let i = 0; i < 2; i++) {
      const sam = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.085, 3), std('#c9882c', 0.78, 0));
      sam.rotation.z = 0.25 * (i === 0 ? 1 : -1);
      sam.position.set((i - 0.5) * 0.09, 0.055, 0);
      g.add(sam);
    }
  } else if (itemId === 'unniyappam') {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), std('#522911', 0.65, 0));
      dome.scale.y = 0.7;
      dome.position.set(Math.cos(ang) * 0.052, 0.04, Math.sin(ang) * 0.052);
      g.add(dome);
    }
  } else if (itemId === 'biriyani') {
    const mound = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.09, 14), std('#d9b54a', 0.86, 0));
    mound.position.y = 0.06;
    g.add(mound);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), std('#f8f6ee', 0.45, 0));
    egg.scale.y = 1.2;
    egg.position.set(0.05, 0.07, 0.05);
    g.add(egg);
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 10), std('#e6cc3c', 0.6, 0));
    lemon.position.set(-0.06, 0.05, 0.06);
    g.add(lemon);
  } else if (itemId === 'dosa') {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.24, 12), std('#d49a42', 0.72, 0));
    roll.rotation.z = Math.PI / 2;
    roll.position.y = 0.05;
    g.add(roll);
    const chutney = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.028, 10), std('#eee8d5', 0.4, 0));
    chutney.position.set(0, 0.032, 0.08);
    g.add(chutney);
  } else if (itemId === 'puttu_kadala') {
    const puttu = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 12), std('#f5eee0', 0.9, 0));
    puttu.rotation.z = Math.PI / 2.2;
    puttu.position.set(-0.03, 0.055, -0.02);
    g.add(puttu);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.048, 12), steel);
    bowl.position.set(0.06, 0.044, 0.04);
    g.add(bowl);
    const curry = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 12), std('#4a2614', 0.35, 0));
    curry.position.set(0.06, 0.065, 0.04);
    g.add(curry);
  } else if (itemId === 'porotta') {
    for (let i = 0; i < 3; i++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.018, 14), std('#e3c189', 0.8, 0));
      disc.position.set((i - 1) * 0.01, 0.03 + i * 0.018, 0);
      g.add(disc);
    }
  } else if (itemId === 'beef_curry' || itemId === 'chicken_curry' || itemId === 'egg_roast') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.075, 14), steel);
    bowl.position.y = 0.055;
    g.add(bowl);
    const gravyCol = itemId === 'beef_curry' ? '#4a1e0e' : itemId === 'chicken_curry' ? '#9e3e1b' : '#b23b1a';
    const gravy = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.012, 14), std(gravyCol, 0.28, 0.05));
    gravy.position.y = 0.088;
    g.add(gravy);
  } else {
    // Puff / Cutlet / Appam / Idli
    const item = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.05, 0.08),
      std(itemId === 'idli' || itemId === 'appam' ? '#f6f2e9' : '#c99345', 0.78, 0)
    );
    item.position.y = 0.045;
    g.add(item);
  }
  return g;
}

// ---------- VEGETATION: Curved Kerala Coconut Palm ----------
export function createCoconutPalm(height = 9.5, lean = 0.8): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    pts.push(new THREE.Vector3(Math.sin(t * 1.1) * lean, t * height, Math.cos(t * 0.9) * lean * 0.4));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunkGeo = new THREE.TubeGeometry(curve, 10, 0.24, 7, false);
  // Taper top slightly
  const pos = trunkGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, Math.min(1, py / height));
    const center = curve.getPoint(t);
    const scale = 1.05 - t * 0.48;
    pos.setX(i, center.x + (pos.getX(i) - center.x) * scale);
    pos.setZ(i, center.z + (pos.getZ(i) - center.z) * scale);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, std('#6e553e', 0.92, 0));
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const top = curve.getPoint(1);
  const crown = new THREE.Group();
  crown.position.copy(top);

  // Coconut cluster
  const nutMat = std('#637a2b', 0.65, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 7), nutMat);
    nut.position.set(Math.cos(a) * 0.24, -0.22, Math.sin(a) * 0.24);
    crown.add(nut);
  }

  // Arched fronds (7 fronds)
  const leafMat = std('#3b7329', 0.78, 0, { side: THREE.DoubleSide });
  const leafLight = std('#4c8832', 0.78, 0, { side: THREE.DoubleSide });
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(1.6, 0.58, 3.6, -0.15);
  frondShape.quadraticCurveTo(1.6, -0.58, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 6);
  // Droop the tip downwards
  const fp = frondGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const fx = fp.getX(i);
    fp.setZ(i, -(fx * fx) * 0.14);
  }
  frondGeo.computeVertexNormals();

  for (let i = 0; i < 7; i++) {
    const f = new THREE.Mesh(frondGeo, i % 2 === 0 ? leafMat : leafLight);
    f.rotation.order = 'YXZ';
    f.rotation.y = (i / 7) * Math.PI * 2 + Math.random() * 0.2;
    f.rotation.x = -Math.PI / 2 + 0.18 + (i % 3) * 0.12;
    f.rotation.z = 0.08;
    f.castShadow = true;
    crown.add(f);
  }
  g.add(crown);
  return g;
}

// ---------- VEGETATION: Banana Plant ----------
export function createBananaPlant(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.2, 8), std('#5e7d34', 0.85, 0));
  stem.position.y = 1.1;
  stem.castShadow = true;
  g.add(stem);
  const leafMat = std('#4b8c32', 0.7, 0, { side: THREE.DoubleSide });
  const leafGeo = new THREE.PlaneGeometry(0.55, 1.8, 1, 4);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const ly = lp.getY(i) + 0.9;
    lp.setY(i, ly);
    lp.setZ(i, -(ly * ly) * 0.22);
  }
  leafGeo.computeVertexNormals();
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.y = 1.95;
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = (i / 6) * Math.PI * 2;
    leaf.rotation.x = 0.68;
    leaf.castShadow = true;
    g.add(leaf);
  }
  // Yellow banana bunch
  const bunch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.42, 7), std('#d9b42b', 0.65, 0));
  bunch.position.set(0.18, 1.75, 0.15);
  bunch.rotation.z = -0.3;
  g.add(bunch);
  g.scale.setScalar(scale);
  return g;
}

// ---------- VEHICLES (6 Composite Detailed Models) ----------
export interface VehicleModel {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMeshes: THREE.Mesh[];
  headlightSpot: THREE.SpotLight;
  leftInd: THREE.Mesh;
  rightInd: THREE.Mesh;
}

export function createVehicleModel(
  kind: VehicleKind,
  color: string,
  tex: TextureLibrary,
  hasDeliveryBox = false
): VehicleModel {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.34,
    metalness: 0.25,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const darkMat = std('#232528', 0.72, 0.2);
  const chrome = std('#d5dade', 0.2, 0.9);
  const tireMat = std('#1c1c1e', 0.9, 0.02);
  const glassMat = std('#2b4052', 0.15, 0.6, { transparent: true, opacity: 0.65 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff8d6', emissive: '#ffeb99', emissiveIntensity: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', emissive: '#ef4444', emissiveIntensity: 0.3 });
  const indLMat = new THREE.MeshStandardMaterial({ color: '#d97706', emissive: '#f59e0b', emissiveIntensity: 0 });
  const indRMat = new THREE.MeshStandardMaterial({ color: '#d97706', emissive: '#f59e0b', emissiveIntensity: 0 });

  const makeWheel = (r: number, w: number, x: number, y: number, z: number) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 10), chrome);
    tire.add(rim);
    g.add(tire);
    wheels.push(tire);
  };

  let hlZ = 1.0;
  let hlY = 0.8;
  let shadowX = 1.8;
  let shadowZ = 2.6;

  if (kind === 'scooter' || kind === 'bicycle') {
    const isCycle = kind === 'bicycle';
    const wr = isCycle ? 0.36 : 0.25;
    makeWheel(wr, 0.12, 0, wr, 0.68);
    makeWheel(wr, 0.12, 0, wr, -0.68);
    if (isCycle) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.3), bodyMat);
      frame.position.set(0, 0.65, 0);
      g.add(frame);
      const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), darkMat);
      seatPost.position.set(0, 0.72, -0.3);
      g.add(seatPost);
    } else {
      // Floorboard + rear cowl + front apron
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.9), darkMat);
      board.position.set(0, 0.34, 0);
      board.castShadow = true;
      g.add(board);
      const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.95), bodyMat);
      rearBody.position.set(0, 0.58, -0.45);
      rearBody.castShadow = true;
      g.add(rearBody);
      const frontApron = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.32), bodyMat);
      frontApron.position.set(0, 0.68, 0.52);
      frontApron.rotation.x = -0.18;
      frontApron.castShadow = true;
      g.add(frontApron);
      if (hasDeliveryBox) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.5), std('#e59a34', 0.5, 0.05));
        box.position.set(0, 1.12, -0.72);
        box.castShadow = true;
        g.add(box);
      }
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.68), darkMat);
    seat.position.set(0, 0.86, -0.32);
    g.add(seat);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), chrome);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.06, 0.46);
    g.add(handlebar);
    // Side mirrors
    [-0.3, 0.3].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), chrome);
      m.position.set(mx, 1.18, 0.46);
      g.add(m);
    });
    hlZ = 0.66;
    hlY = 0.96;
    shadowX = 1.2;
    shadowZ = 2.2;
  } else if (kind === 'motorcycle') {
    makeWheel(0.34, 0.14, 0, 0.34, 0.88);
    makeWheel(0.34, 0.15, 0, 0.34, -0.82);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.56), std('#7a7f85', 0.35, 0.75));
    engine.position.set(0, 0.5, 0);
    g.add(engine);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 12), bodyMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.86, 0.18);
    tank.castShadow = true;
    g.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.74), darkMat);
    seat.position.set(0, 0.78, -0.45);
    g.add(seat);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 1.1, 8), chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.24, 0.38, -0.35);
    g.add(exhaust);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.82, 8), chrome);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.12, 0.56);
    g.add(bar);
    hlZ = 0.82;
    hlY = 0.96;
    shadowX = 1.3;
    shadowZ = 2.6;
  } else if (kind === 'car') {
    makeWheel(0.34, 0.22, -0.88, 0.34, 1.2);
    makeWheel(0.34, 0.22, 0.88, 0.34, 1.2);
    makeWheel(0.34, 0.22, -0.88, 0.34, -1.2);
    makeWheel(0.34, 0.22, 0.88, 0.34, -1.2);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 3.85), bodyMat);
    chassis.position.set(0, 0.65, 0);
    chassis.castShadow = true;
    g.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.6, 2.05), bodyMat);
    cabin.position.set(0, 1.24, -0.18);
    cabin.castShadow = true;
    g.add(cabin);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 2.1), glassMat);
    wind.position.set(0, 1.23, -0.18);
    g.add(wind);
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.2), chrome);
    bumperF.position.set(0, 0.42, 1.94);
    g.add(bumperF);
    hlZ = 1.94;
    hlY = 0.72;
    shadowX = 2.6;
    shadowZ = 4.6;
  } else if (kind === 'van') {
    makeWheel(0.36, 0.24, -0.92, 0.36, 1.4);
    makeWheel(0.36, 0.24, 0.92, 0.36, 1.4);
    makeWheel(0.36, 0.24, -0.92, 0.36, -1.4);
    makeWheel(0.36, 0.24, 0.92, 0.36, -1.4);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.75, 4.1), bodyMat);
    cargo.position.set(0, 1.28, -0.15);
    cargo.castShadow = true;
    g.add(cargo);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.84, 1.2, 0.95), bodyMat);
    cab.position.set(0, 1.0, 1.85);
    g.add(cab);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.65, 0.12), glassMat);
    wind.position.set(0, 1.38, 2.3);
    g.add(wind);
    hlZ = 2.34;
    hlY = 0.74;
    shadowX = 2.8;
    shadowZ = 5.2;
  } else {
    // KSRTC-inspired Red & Cream Bus
    makeWheel(0.52, 0.32, -1.16, 0.52, 2.5);
    makeWheel(0.52, 0.32, 1.16, 0.52, 2.5);
    makeWheel(0.52, 0.32, -1.16, 0.52, -2.5);
    makeWheel(0.52, 0.32, 1.16, 0.52, -2.5);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.32, 7.6), bodyMat);
    lower.position.set(0, 1.24, 0);
    lower.castShadow = true;
    g.add(lower);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.28, 7.64), std('#f3c13a', 0.5, 0.05));
    stripe.position.set(0, 1.48, 0);
    g.add(stripe);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.25, 7.52), std('#f5f0e6', 0.55, 0.05));
    upper.position.set(0, 2.48, 0);
    upper.castShadow = true;
    g.add(upper);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.41, 0.78, 7.0), glassMat);
    windows.position.set(0, 2.42, 0);
    g.add(windows);
    const destBoard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.1), std('#141414', 0.6, 0));
    destBoard.position.set(0, 3.05, 3.78);
    g.add(destBoard);
    hlZ = 3.82;
    hlY = 0.92;
    shadowX = 3.4;
    shadowZ = 8.6;
  }

  addContactShadow(g, tex.shadowBlob, shadowX, shadowZ, 0.48);

  // Headlights + Tail lights + Indicators
  const hlLeft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headMat);
  hlLeft.position.set(kind === 'scooter' || kind === 'bicycle' || kind === 'motorcycle' ? 0 : -0.58, hlY, hlZ);
  g.add(hlLeft);
  const headlightMeshes = [hlLeft];
  if (kind === 'car' || kind === 'van' || kind === 'bus') {
    const hlRight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headMat);
    hlRight.position.set(0.58, hlY, hlZ);
    g.add(hlRight);
    headlightMeshes.push(hlRight);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.08), tailMat);
  tail.position.set(0, hlY - 0.1, -hlZ + 0.12);
  g.add(tail);

  const leftInd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), indLMat);
  leftInd.position.set(kind === 'scooter' || kind === 'bicycle' || kind === 'motorcycle' ? -0.26 : -0.78, hlY - 0.05, hlZ);
  const rightInd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), indRMat);
  rightInd.position.set(kind === 'scooter' || kind === 'bicycle' || kind === 'motorcycle' ? 0.26 : 0.78, hlY - 0.05, hlZ);
  g.add(leftInd, rightInd);

  const headlightSpot = new THREE.SpotLight('#fff1b8', 0, 26, Math.PI / 5, 0.5, 1.4);
  headlightSpot.position.set(0, hlY, hlZ);
  headlightSpot.target.position.set(0, 0, hlZ + 12);
  g.add(headlightSpot, headlightSpot.target);

  return { group: g, wheels, headlightMeshes, headlightSpot, leftInd, rightInd };
}
