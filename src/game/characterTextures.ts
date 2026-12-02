import * as THREE from 'three';
import { HumanFacialHair, HumanHairStyle } from './types';

export interface StylizedFaceMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

export interface StylizedHairMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
}

export interface StylizedFaceOptions {
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
  hasFreckles?: boolean;
  browTilt?: number;
}

const eyeTexCache = new Map<number, THREE.CanvasTexture>();
let cachedHairMaps: StylizedHairMaps | null = null;

function heightFieldToNormalBytes(
  h: Float32Array,
  w: number,
  height: number,
  strength: number
): Uint8Array {
  const out = new Uint8Array(w * height * 4);
  for (let y = 0; y < height; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(height - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const dx = (h[y * w + xp] - h[y * w + xm]) * strength;
      const dy = (h[yp * w + x] - h[ym * w + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

/**
 * Generates expressive stylized 3D animated eyeballs with clean warm-white sclera,
 * large rich iris, radial depth, and dual specular catchlights.
 */
export function createStylizedEyeTexture(
  irisVariant: number = 0,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const key = Math.abs(irisVariant) % 3;
  const cached = eyeTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Clean bright warm-white sclera
  const scleraGrad = ctx.createRadialGradient(256, 256, 86, 256, 256, 245);
  scleraGrad.addColorStop(0, '#FDFCFA');
  scleraGrad.addColorStop(0.68, '#F6F2ED');
  scleraGrad.addColorStop(0.90, '#E8DCD4');
  scleraGrad.addColorStop(1, '#CEB5AA');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  const irisPalettes = [
    { inner: '#1A0D07', mid: '#5E341A', outer: '#874D27', rim: '#381B0D' }, // Warm Chestnut
    { inner: '#160B06', mid: '#6E4518', outer: '#A36B2A', rim: '#3D240B' }, // Golden Amber Hazel
    { inner: '#120906', mid: '#3B2114', outer: '#57321E', rim: '#24120A' }, // Deep Espresso
  ];
  const pal = irisPalettes[key];

  const irisR = 90;
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, irisR + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#120A06';
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(256, 256, 22, 256, 256, irisR);
  irisGrad.addColorStop(0, pal.inner);
  irisGrad.addColorStop(0.36, pal.mid);
  irisGrad.addColorStop(0.72, pal.outer);
  irisGrad.addColorStop(0.91, pal.rim);
  irisGrad.addColorStop(1, '#120905');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(256, 256, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle radial iris fibers
  for (let a = 0; a < 96; a++) {
    const theta = (a / 96) * Math.PI * 2;
    const r0 = 36 + ((a * 7) % 6);
    const r1 = irisR - 5 - ((a * 11) % 8);
    ctx.strokeStyle =
      a % 3 === 0 ? 'rgba(218, 152, 92, 0.30)' : 'rgba(20, 10, 6, 0.24)';
    ctx.lineWidth = a % 4 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(theta) * r0, 256 + Math.sin(theta) * r0);
    ctx.lineTo(256 + Math.cos(theta) * r1, 256 + Math.sin(theta) * r1);
    ctx.stroke();
  }

  // Deep optical pupil
  ctx.fillStyle = '#050303';
  ctx.beginPath();
  ctx.arc(256, 256, 35, 0, Math.PI * 2);
  ctx.fill();

  // Dual specular catchlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.ellipse(224, 220, 15, 11.5, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.arc(282, 282, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  eyeTexCache.set(key, tex);
  return tex;
}

/**
 * Generates warm dark-espresso hair albedo & soft coil normal map for 3D hairstyles.
 */
export function createStylizedHairMaps(
  maxAnisotropy: number = 4
): StylizedHairMaps {
  if (cachedHairMaps) return cachedHairMaps;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#24150D';
  ctx.fillRect(0, 0, size, size);

  const hBuf = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const coil =
        Math.sin(x * 0.34 + Math.sin(y * 0.22) * 2.0) * 0.5 +
        Math.cos(y * 0.37 + Math.cos(x * 0.26) * 1.9) * 0.5;
      const hash = Math.sin(x * 23.14 + y * 57.23) * 19283.12;
      const grain = (hash - Math.floor(hash)) * 0.45;
      hBuf[idx] = coil * 0.68 + grain;
    }
  }

  for (let i = 0; i < 5800; i++) {
    const cx = (i * 89) % size;
    const cy = (i * 151) % size;
    const r = 1.8 + (i % 4) * 0.95;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(72, 44, 28, 0.68)'
        : i % 2 === 0
        ? 'rgba(18, 10, 6, 0.78)'
        : 'rgba(48, 29, 19, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, (i % 5) * 0.5, (i % 5) * 0.5 + Math.PI * 1.4);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const normalData = heightFieldToNormalBytes(hBuf, size, size, 1.8);
  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  cachedHairMaps = { map, normalMap };
  return cachedHairMaps;
}

/**
 * Generates smooth tattooed skin texture for arms/legs/neck when player hasTattoos is enabled.
 */
export function createStylizedTattooedSkinTexture(
  skinHex: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  ctx.fillStyle = '#' + baseColor.getHexString();
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.strokeStyle = 'rgba(14, 22, 30, 0.72)';
  ctx.fillStyle = 'rgba(14, 22, 30, 0.66)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let row = 0; row < 4; row++) {
    const y = 70 + row * 112;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin((x / size) * Math.PI * 4 + row) * 14;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();

    ctx.lineWidth = 2.6;
    for (let dx = 44; dx < size; dx += 96) {
      const cy = y + 36;
      ctx.beginPath();
      ctx.moveTo(dx, cy - 14);
      ctx.lineTo(dx + 12, cy);
      ctx.lineTo(dx, cy + 14);
      ctx.lineTo(dx - 12, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(dx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates silky-smooth 1024px stylized 3D animated face albedo, soft anatomical normal map,
 * and roughness map with expressive features, open smile, tapered fade hairline, and diversity.
 */
export function createStylizedFaceMaps(
  skinHex: number,
  hairStyle: HumanHairStyle,
  facialHair: HumanFacialHair,
  playerNumber: number,
  maxAnisotropy: number = 4,
  options?: StylizedFaceOptions
): StylizedFaceMaps {
  const hasDiamondGrillz = Boolean(options?.hasDiamondGrillz);
  const hasTattoos = Boolean(options?.hasTattoos);
  const hasFreckles = options?.hasFreckles ?? playerNumber % 2 === 0;
  const browTilt = options?.browTilt ?? ((playerNumber % 3) - 1) * 0.03;

  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 1024;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const highlightHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0xffe6d0), 0.24).getHexString();
  const warmForeheadHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0xf8cfa8), 0.14).getHexString();
  const baseHex = '#' + baseColor.getHexString();
  const shadowHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0x3a190c), 0.22).getHexString();
  const deepShadowHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0x220d05), 0.38).getHexString();
  const warmUndertoneHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0xc8583c), 0.30).getHexString();
  const upperLipHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0x52231b), 0.44).getHexString();
  const lowerLipHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0x9a4c40), 0.44).getHexString();

  // 1. Silky Subsurface Complexion
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);

  const skinBaseGrad = ctx.createRadialGradient(512, 490, 48, 512, 512, 430);
  skinBaseGrad.addColorStop(0, warmForeheadHex);
  skinBaseGrad.addColorStop(0.62, baseHex);
  skinBaseGrad.addColorStop(1, shadowHex);
  ctx.fillStyle = skinBaseGrad;
  ctx.fillRect(0, 0, W, H);

  // T-zone forehead highlight
  const foreheadLight = ctx.createRadialGradient(512, 392, 16, 512, 392, 102);
  foreheadLight.addColorStop(0, highlightHex);
  foreheadLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = foreheadLight;
  ctx.beginPath();
  ctx.ellipse(512, 392, 86, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Warm cheek malar bounce
  [-1, 1].forEach((side) => {
    const cx = 512 + side * 68;
    const malar = ctx.createRadialGradient(cx, 544, 8, cx, 544, 68);
    malar.addColorStop(0, warmUndertoneHex);
    malar.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = malar;
    ctx.beginPath();
    ctx.ellipse(cx, 544, 52, 38, side * -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Soft nose-tip warmth & optional natural freckles
  const noseWarmth = ctx.createRadialGradient(512, 558, 4, 512, 558, 28);
  noseWarmth.addColorStop(0, warmUndertoneHex);
  noseWarmth.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = noseWarmth;
  ctx.beginPath();
  ctx.arc(512, 558, 28, 0, Math.PI * 2);
  ctx.fill();

  if (hasFreckles) {
    ctx.fillStyle = shadowHex;
    ctx.globalAlpha = 0.16;
    for (let f = 0; f < 22; f++) {
      const side = f % 2 === 0 ? -1 : 1;
      const fx = 512 + side * (20 + ((f * 13) % 44));
      const fy = 534 + ((f * 17) % 24);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // 2. Clean Tapered Hairline & Temple Skin Fade
  const crownFade = ctx.createLinearGradient(0, 95, 0, 428);
  crownFade.addColorStop(0, 'rgba(26, 16, 11, 0.96)');
  crownFade.addColorStop(0.54, 'rgba(26, 16, 11, 0.42)');
  crownFade.addColorStop(1, 'rgba(26, 16, 11, 0)');
  ctx.fillStyle = crownFade;
  ctx.fillRect(0, 0, W, 428);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(354, 462);
  ctx.quadraticCurveTo(372, 312, 512, 306);
  ctx.quadraticCurveTo(652, 312, 670, 462);
  ctx.closePath();
  ctx.fillStyle = skinBaseGrad;
  ctx.fill();
  ctx.restore();

  [-1, 1].forEach((side) => {
    const tx = 512 + side * 144;
    const templeGrad = ctx.createRadialGradient(tx, 395, 8, tx, 405, 66);
    templeGrad.addColorStop(0, 'rgba(26, 16, 11, 0.44)');
    templeGrad.addColorStop(1, 'rgba(26, 16, 11, 0)');
    ctx.fillStyle = templeGrad;
    ctx.beginPath();
    ctx.ellipse(tx, 415, 42, 74, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Soft Nose Bridge Highlight, Nostrils & Gentle Smile Lines
  [-1, 1].forEach((side) => {
    const nx = 512 + side * 17;
    const wallGrad = ctx.createLinearGradient(nx - side * 10, 488, nx + side * 14, 488);
    wallGrad.addColorStop(0, 'rgba(0,0,0,0)');
    wallGrad.addColorStop(0.45, deepShadowHex);
    wallGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = wallGrad;
    ctx.fillRect(nx - 14, 484, 28, 86);
    ctx.globalAlpha = 1;
  });

  const noseBridge = ctx.createLinearGradient(512, 482, 512, 564);
  noseBridge.addColorStop(0, 'rgba(255, 228, 200, 0.18)');
  noseBridge.addColorStop(0.75, 'rgba(255, 228, 200, 0.28)');
  noseBridge.addColorStop(1, 'rgba(255, 228, 200, 0.05)');
  ctx.fillStyle = noseBridge;
  ctx.beginPath();
  ctx.ellipse(512, 526, 9, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  const underNoseShadow = ctx.createRadialGradient(512, 574, 3, 512, 574, 22);
  underNoseShadow.addColorStop(0, deepShadowHex);
  underNoseShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = underNoseShadow;
  ctx.beginPath();
  ctx.ellipse(512, 574, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  [-1, 1].forEach((side) => {
    ctx.fillStyle = '#1E0D07';
    ctx.beginPath();
    ctx.ellipse(512 + side * 12, 572, 5.2, 3.0, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. Soft Orbital Shading & Expressive Arched Eyebrows
  [-1, 1].forEach((side) => {
    const ex = 512 + side * 52;
    const ey = 486;
    const ew = 24;
    const eh = 15;

    const orbitGrad = ctx.createRadialGradient(ex, ey + 1, ew * 0.35, ex, ey + 1, ew * 1.42);
    orbitGrad.addColorStop(0, deepShadowHex);
    orbitGrad.addColorStop(0.58, shadowHex);
    orbitGrad.addColorStop(1, 'rgba(30, 14, 6, 0)');
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = orbitGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 1, ew * 1.42, eh * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Soft upper eyelid crease
    ctx.strokeStyle = deepShadowHex;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - side * (ew * 0.85), ey - eh * 0.92);
    ctx.quadraticCurveTo(ex, ey - eh * 1.68, ex + side * (ew * 0.9), ey - eh * 0.85);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle brow shadow base under 3D sculpted eyebrow
    ctx.save();
    ctx.translate(ex + side * 2, ey - 26);
    ctx.rotate(side * (-0.05 + browTilt));
    ctx.fillStyle = 'rgba(28, 16, 10, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-side * 24, 2.5);
    ctx.quadraticCurveTo(-side * 8, -6.5, side * 10, -5.2);
    ctx.quadraticCurveTo(side * 22, -3.0, side * 25, 2.0);
    ctx.quadraticCurveTo(side * 12, 2.4, -side * 23, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // 5. Confident Open Pixar Smile & Optional Diamond Grillz
  const mouthY = 626;
  const mouthHalfW = hasDiamondGrillz ? 42 : 40;

  const chinDimple = ctx.createRadialGradient(512, mouthY + 28, 3, 512, mouthY + 28, 26);
  chinDimple.addColorStop(0, deepShadowHex);
  chinDimple.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = chinDimple;
  ctx.beginPath();
  ctx.ellipse(512, mouthY + 28, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Upper lip
  ctx.fillStyle = upperLipHex;
  ctx.beginPath();
  ctx.moveTo(512 - mouthHalfW, mouthY + 1);
  ctx.quadraticCurveTo(512 - 18, mouthY - 12, 512 - 6, mouthY - 10);
  ctx.quadraticCurveTo(512, mouthY - 7, 512 + 6, mouthY - 10);
  ctx.quadraticCurveTo(512 + 18, mouthY - 12, 512 + mouthHalfW, mouthY + 1);
  ctx.quadraticCurveTo(512 + 18, mouthY - 3, 512, mouthY - 4);
  ctx.quadraticCurveTo(512 - 18, mouthY - 3, 512 - mouthHalfW, mouthY + 1);
  ctx.closePath();
  ctx.fill();

  // Dark oral cavity
  ctx.fillStyle = '#240B09';
  ctx.beginPath();
  ctx.moveTo(512 - mouthHalfW + 2, mouthY + 1);
  ctx.quadraticCurveTo(512, mouthY - 3, 512 + mouthHalfW - 2, mouthY + 1);
  ctx.quadraticCurveTo(512, mouthY + 16, 512 - mouthHalfW + 2, mouthY + 1);
  ctx.closePath();
  ctx.fill();

  if (hasDiamondGrillz) {
    const silverGrad = ctx.createLinearGradient(512 - 36, mouthY - 5, 512 + 36, mouthY + 10);
    silverGrad.addColorStop(0, '#94A3B8');
    silverGrad.addColorStop(0.28, '#F8FAFC');
    silverGrad.addColorStop(0.5, '#CBD5E1');
    silverGrad.addColorStop(0.75, '#FFFFFF');
    silverGrad.addColorStop(1, '#64748B');

    for (let t = -3.5; t <= 3.5; t += 1) {
      const tx = 512 + t * 9.2;
      const toothW = 8.0;
      const toothH = 11.5 - Math.abs(t) * 0.8;
      const ty = mouthY - 3.5 + Math.abs(t) * 0.4;
      ctx.fillStyle = silverGrad;
      ctx.beginPath();
      ctx.roundRect(tx - toothW / 2, ty, toothW, toothH, 2.2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  } else {
    // Clean curved ivory-white upper teeth arch
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW + 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY - 3, 512 + mouthHalfW - 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY + 16, 512 - mouthHalfW + 2, mouthY + 1);
    ctx.clip();

    const teethGrad = ctx.createLinearGradient(512, mouthY - 2, 512, mouthY + 10);
    teethGrad.addColorStop(0, '#E8E4DF');
    teethGrad.addColorStop(0.35, '#FFFFFF');
    teethGrad.addColorStop(1, '#F3EFEA');
    ctx.fillStyle = teethGrad;
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW + 4, mouthY - 1);
    ctx.quadraticCurveTo(512, mouthY - 3, 512 + mouthHalfW - 4, mouthY - 1);
    ctx.quadraticCurveTo(512, mouthY + 9.5, 512 - mouthHalfW + 4, mouthY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Lower lip
  ctx.fillStyle = lowerLipHex;
  ctx.beginPath();
  ctx.moveTo(512 - mouthHalfW + 3, mouthY + 2);
  ctx.bezierCurveTo(
    512 - 18,
    mouthY + 21,
    512 + 18,
    mouthY + 21,
    512 + mouthHalfW - 3,
    mouthY + 2
  );
  ctx.quadraticCurveTo(512 + 18, mouthY + 12, 512, mouthY + 13);
  ctx.quadraticCurveTo(512 - 18, mouthY + 12, 512 - mouthHalfW + 3, mouthY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 228, 210, 0.28)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(498, mouthY + 14.5);
  ctx.quadraticCurveTo(512, mouthY + 16.5, 526, mouthY + 14.5);
  ctx.stroke();

  [-1, 1].forEach((side) => {
    ctx.fillStyle = 'rgba(25, 10, 5, 0.36)';
    ctx.beginPath();
    ctx.arc(512 + side * (mouthHalfW + 1), mouthY + 1.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // 5b. Facial Tattoos
  if (hasTattoos) {
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 20, 28, 0.72)';
    ctx.fillStyle = 'rgba(14, 20, 28, 0.68)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(418, 516);
    ctx.lineTo(426, 526);
    ctx.lineTo(419, 530);
    ctx.lineTo(427, 542);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(594, 515);
    ctx.lineTo(599, 523);
    ctx.lineTo(607, 526);
    ctx.lineTo(599, 529);
    ctx.lineTo(594, 537);
    ctx.lineTo(589, 529);
    ctx.lineTo(581, 526);
    ctx.lineTo(589, 523);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 6. Groomed Facial Hair
  ctx.fillStyle = 'rgba(24, 15, 10, 0.90)';
  if (facialHair === 'mustache' || facialHair === 'goatee' || facialHair === 'beard') {
    ctx.beginPath();
    ctx.moveTo(476, mouthY - 6);
    ctx.quadraticCurveTo(512, mouthY - 22, 548, mouthY - 6);
    ctx.quadraticCurveTo(526, mouthY - 8, 512, mouthY - 12);
    ctx.quadraticCurveTo(498, mouthY - 8, 476, mouthY - 6);
    ctx.closePath();
    ctx.fill();
  }
  if (facialHair === 'goatee' || facialHair === 'beard') {
    ctx.beginPath();
    ctx.ellipse(512, mouthY + 34, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (facialHair === 'beard') {
    ctx.beginPath();
    ctx.moveTo(372, 480);
    ctx.quadraticCurveTo(374, 672, 512, 704);
    ctx.quadraticCurveTo(650, 672, 652, 480);
    ctx.quadraticCurveTo(626, 616, 512, 650);
    ctx.quadraticCurveTo(398, 616, 372, 480);
    ctx.closePath();
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  // 7. Smooth Anatomical Normal Map & Roughness Map
  const MS = 512;
  const hBuf = new Float32Array(MS * MS);
  const roughData = new Uint8Array(MS * MS * 4);

  for (let y = 0; y < MS; y++) {
    const uy = y * 2;
    for (let x = 0; x < MS; x++) {
      const ux = x * 2;
      const idx = y * MS + x;
      let h = 0;
      let rough = 0.48;

      const dxC = ux - 512;
      const tZone =
        Math.exp(-(dxC * dxC) / (68 * 68) - Math.pow((uy - 415) / 85, 2)) +
        Math.exp(-(dxC * dxC) / (18 * 18) - Math.pow((uy - 535) / 52, 2));
      rough -= Math.min(0.16, tZone * 0.14);

      const orbDist = Math.min(
        Math.pow((ux - 460) / 30, 2) + Math.pow((uy - 486) / 19, 2),
        Math.pow((ux - 564) / 30, 2) + Math.pow((uy - 486) / 19, 2)
      );
      h -= Math.exp(-orbDist * 1.3) * 0.45;

      const noseDist = Math.pow(dxC / 14, 2) + Math.pow((uy - 532) / 42, 2);
      h += Math.exp(-noseDist) * 0.48;

      const lipDist = Math.pow(dxC / 38, 2) + Math.pow((uy - 627) / 14, 2);
      if (lipDist < 1.8) {
        const lipW = Math.exp(-lipDist * 1.4);
        h += lipW * 0.34;
        rough = THREE.MathUtils.lerp(rough, 0.24, lipW);
      }

      if (
        (facialHair === 'beard' && uy > 590 && Math.abs(dxC) < 165) ||
        (facialHair === 'goatee' && uy > 645 && Math.abs(dxC) < 42)
      ) {
        const stubbleHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const stubble = (stubbleHash - Math.floor(stubbleHash)) * 0.28;
        h += (stubble - 0.14) * 1.1;
        rough = Math.max(rough, 0.84);
      }

      if (hairStyle === 'waves_fade' && uy < 312) {
        h += Math.sin(ux * 0.18 + uy * 0.14) * 0.14;
      }

      hBuf[idx] = h;
      const rByte = Math.round(THREE.MathUtils.clamp(rough, 0.18, 0.92) * 255);
      const pIdx = idx * 4;
      roughData[pIdx] = rByte;
      roughData[pIdx + 1] = rByte;
      roughData[pIdx + 2] = rByte;
      roughData[pIdx + 3] = 255;
    }
  }

  const normalData = heightFieldToNormalBytes(hBuf, MS, MS, 0.90);
  const normalMap = new THREE.DataTexture(normalData, MS, MS, THREE.RGBAFormat);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, MS, MS, THREE.RGBAFormat);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}
