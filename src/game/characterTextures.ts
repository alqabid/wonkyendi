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

  // Pure glossy bright-white kid sclera
  const scleraGrad = ctx.createRadialGradient(256, 256, 128, 256, 256, 250);
  scleraGrad.addColorStop(0, '#FFFFFF');
  scleraGrad.addColorStop(0.76, '#FAF8F5');
  scleraGrad.addColorStop(1, '#F5F2EE');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  const irisPalettes = [
    { inner: '#261108', mid: '#5A2D14', outer: '#7C4221', glow: '#A96134' }, // Warm Chocolate-Chestnut
    { inner: '#241207', mid: '#6E4016', outer: '#995E24', glow: '#C6853C' }, // Golden Honey-Brown
    { inner: '#1A0C06', mid: '#3B1F11', outer: '#542E1B', glow: '#7A472B' }, // Deep Warm Espresso
  ];
  const pal = irisPalettes[key];

  const irisR = 136;
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, irisR + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#180B05';
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(256, 256, 40, 256, 256, irisR);
  irisGrad.addColorStop(0, pal.inner);
  irisGrad.addColorStop(0.46, pal.mid);
  irisGrad.addColorStop(0.84, pal.outer);
  irisGrad.addColorStop(1, '#1A0C06');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(256, 256, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Brighter lower-iris warm crescent glow
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, irisR - 4, 0, Math.PI * 2);
  ctx.clip();
  const glowGrad = ctx.createRadialGradient(256, 336, 12, 256, 332, 92);
  glowGrad.addColorStop(0, pal.glow);
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.ellipse(256, 326, 92, 54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Deep optical pupil
  ctx.fillStyle = '#090403';
  ctx.beginPath();
  ctx.arc(256, 256, 68, 0, Math.PI * 2);
  ctx.fill();

  // Iconic dual anime/Pop-Mart catchlights
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(204, 200, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(304, 300, 10, 0, Math.PI * 2);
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
  _facialHair: HumanFacialHair,
  playerNumber: number,
  maxAnisotropy: number = 4,
  options?: StylizedFaceOptions
): StylizedFaceMaps {
  const hasDiamondGrillz = Boolean(options?.hasDiamondGrillz);
  const hasTattoos = Boolean(options?.hasTattoos);
  const hasFreckles = options?.hasFreckles ?? playerNumber % 2 === 0;

  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 1024;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const highlightHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0xfff0e4), 0.24).getHexString();
  const warmForeheadHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0xfbd8bc), 0.14).getHexString();
  const baseHex = '#' + baseColor.getHexString();
  const shadowHex =
    '#' + baseColor.clone().lerp(new THREE.Color(0x522512), 0.16).getHexString();

  // 1. Silky Matte-Velvet Kid Skin Complexion
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);

  const skinBaseGrad = ctx.createRadialGradient(512, 490, 56, 512, 512, 440);
  skinBaseGrad.addColorStop(0, warmForeheadHex);
  skinBaseGrad.addColorStop(0.65, baseHex);
  skinBaseGrad.addColorStop(1, shadowHex);
  ctx.fillStyle = skinBaseGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft forehead glow
  const foreheadLight = ctx.createRadialGradient(512, 396, 18, 512, 396, 108);
  foreheadLight.addColorStop(0, highlightHex);
  foreheadLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = foreheadLight;
  ctx.beginPath();
  ctx.ellipse(512, 396, 92, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Prominent soft rosy-peach airbrushed cheek blush
  [-1, 1].forEach((side) => {
    const cx = 512 + side * 86;
    const cy = 548;
    const blush = ctx.createRadialGradient(cx, cy, 8, cx, cy, 56);
    blush.addColorStop(0, '#E86A58');
    blush.addColorStop(1, 'rgba(232, 106, 88, 0)');
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Subtle cute nose-tip warmth & optional soft freckles
  const noseWarmth = ctx.createRadialGradient(512, 534, 4, 512, 534, 24);
  noseWarmth.addColorStop(0, '#E86A58');
  noseWarmth.addColorStop(1, 'rgba(232, 106, 88, 0)');
  ctx.globalAlpha = 0.20;
  ctx.fillStyle = noseWarmth;
  ctx.beginPath();
  ctx.arc(512, 534, 24, 0, Math.PI * 2);
  ctx.fill();

  if (hasFreckles) {
    ctx.fillStyle = shadowHex;
    ctx.globalAlpha = 0.14;
    for (let f = 0; f < 16; f++) {
      const side = f % 2 === 0 ? -1 : 1;
      const fx = 512 + side * (26 + ((f * 13) % 44));
      const fy = 532 + ((f * 17) % 20);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // 2. Smooth Hairline Crown Fade above y = 330
  const crownFade = ctx.createLinearGradient(0, 95, 0, 355);
  crownFade.addColorStop(0, 'rgba(28, 16, 10, 0.96)');
  crownFade.addColorStop(0.68, 'rgba(28, 16, 10, 0.45)');
  crownFade.addColorStop(1, 'rgba(28, 16, 10, 0)');
  ctx.fillStyle = crownFade;
  ctx.fillRect(0, 0, W, 355);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(334, 456);
  ctx.quadraticCurveTo(364, 320, 512, 316);
  ctx.quadraticCurveTo(660, 320, 690, 456);
  ctx.closePath();
  ctx.fillStyle = skinBaseGrad;
  ctx.fill();
  ctx.restore();

  [-1, 1].forEach((side) => {
    const tx = 512 + side * 158;
    const templeGrad = ctx.createRadialGradient(tx, 386, 8, tx, 396, 62);
    templeGrad.addColorStop(0, 'rgba(28, 16, 10, 0.36)');
    templeGrad.addColorStop(1, 'rgba(28, 16, 10, 0)');
    ctx.fillStyle = templeGrad;
    ctx.beginPath();
    ctx.ellipse(tx, 400, 38, 66, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Wide Joyful Open D-Shaped Kid Smile (with White Upper Teeth & Cute Rosy Tongue)
  const mouthY = 604;
  const mouthHalfW = hasDiamondGrillz ? 48 : 46;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(512 - mouthHalfW, mouthY);
  ctx.quadraticCurveTo(512, mouthY + 4, 512 + mouthHalfW, mouthY);
  ctx.bezierCurveTo(
    512 + mouthHalfW - 4,
    mouthY + 42,
    512 - mouthHalfW + 4,
    mouthY + 42,
    512 - mouthHalfW,
    mouthY
  );
  ctx.closePath();
  ctx.fillStyle = '#3A0C0E';
  ctx.fill();
  ctx.clip();

  if (hasDiamondGrillz) {
    const silverGrad = ctx.createLinearGradient(512 - 38, mouthY, 512 + 38, mouthY + 14);
    silverGrad.addColorStop(0, '#94A3B8');
    silverGrad.addColorStop(0.28, '#F8FAFC');
    silverGrad.addColorStop(0.5, '#CBD5E1');
    silverGrad.addColorStop(0.75, '#FFFFFF');
    silverGrad.addColorStop(1, '#64748B');

    for (let t = -3.5; t <= 3.5; t += 1) {
      const tx = 512 + t * 10.2;
      const toothW = 9.0;
      const toothH = 12.5 - Math.abs(t) * 0.7;
      const ty = mouthY - 1;
      ctx.fillStyle = silverGrad;
      ctx.beginPath();
      ctx.roundRect(tx - toothW / 2, ty, toothW, toothH, 2.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  } else {
    // Bright pure-white curved upper teeth band
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW + 2, mouthY - 1);
    ctx.quadraticCurveTo(512, mouthY + 4, 512 + mouthHalfW - 2, mouthY - 1);
    ctx.quadraticCurveTo(512 + mouthHalfW - 6, mouthY + 12, 512, mouthY + 13);
    ctx.quadraticCurveTo(512 - mouthHalfW + 6, mouthY + 12, 512 - mouthHalfW + 2, mouthY - 1);
    ctx.closePath();
    ctx.fill();
  }

  // Cute rosy-pink curved tongue at bottom of open smile
  ctx.fillStyle = '#E46B7A';
  ctx.beginPath();
  ctx.ellipse(512, mouthY + 31, 29, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F694A4';
  ctx.beginPath();
  ctx.ellipse(512, mouthY + 26, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle corner dimples
  [-1, 1].forEach((side) => {
    ctx.fillStyle = 'rgba(42, 16, 10, 0.24)';
    ctx.beginPath();
    ctx.arc(512 + side * (mouthHalfW + 2), mouthY + 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. Optional Facial Tattoos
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

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  // 5. Completely Smooth Kid Skin Normal & Soft Matte-Satin Roughness Map
  const MS = 512;
  const hBuf = new Float32Array(MS * MS);
  const roughData = new Uint8Array(MS * MS * 4);

  for (let y = 0; y < MS; y++) {
    const uy = y * 2;
    for (let x = 0; x < MS; x++) {
      const ux = x * 2;
      const idx = y * MS + x;
      let h = 0;
      let rough = 0.44;

      const dxC = ux - 512;
      const foreheadGlow = Math.exp(-(dxC * dxC) / (76 * 76) - Math.pow((uy - 400) / 80, 2));
      const cheekGlow =
        Math.exp(-Math.pow((ux - 426) / 48, 2) - Math.pow((uy - 548) / 36, 2)) +
        Math.exp(-Math.pow((ux - 598) / 48, 2) - Math.pow((uy - 548) / 36, 2));
      rough -= Math.min(0.10, foreheadGlow * 0.08 + cheekGlow * 0.06);

      if (hairStyle === 'waves_fade' && uy < 325) {
        h += Math.sin(ux * 0.16 + uy * 0.12) * 0.10;
        rough = 0.72;
      }

      hBuf[idx] = h;
      const rByte = Math.round(THREE.MathUtils.clamp(rough, 0.24, 0.85) * 255);
      const pIdx = idx * 4;
      roughData[pIdx] = rByte;
      roughData[pIdx + 1] = rByte;
      roughData[pIdx + 2] = rByte;
      roughData[pIdx + 3] = 255;
    }
  }

  const normalData = heightFieldToNormalBytes(hBuf, MS, MS, 0.45);
  const normalMap = new THREE.DataTexture(normalData, MS, MS, THREE.RGBAFormat);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, MS, MS, THREE.RGBAFormat);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}
