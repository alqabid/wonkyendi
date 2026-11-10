import * as THREE from 'three';
import { JerseyPreset } from './types';

export function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([85, 155, 215, 255]);
  const gradientMap = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number,
  color: string
) {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function createGhanaFlagTexture(maxAnisotropy: number = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height / 3;
  ctx.fillStyle = '#C92A2A';
  ctx.fillRect(0, 0, canvas.width, h);
  ctx.fillStyle = '#F5C445';
  ctx.fillRect(0, h, canvas.width, h);
  ctx.fillStyle = '#1B6B45';
  ctx.fillRect(0, h * 2, canvas.width, h);

  // Subtle woven cotton texture
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.fillRect(0, y, canvas.width, 1.5);
  }

  drawFivePointStar(ctx, canvas.width / 2, canvas.height / 2, 5, h * 0.45, h * 0.18, '#181715');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createJerseyTexture(
  preset: JerseyPreset,
  playerNumber: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Soft cotton/knit fabric base
  ctx.fillStyle = preset.primaryColor;
  ctx.fillRect(0, 0, 512, 512);

  // Fine tactile knit grain (like the character shirt in Reference Image 1)
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle Ghanaian chest trim & Black Star crest
  ctx.fillStyle = '#C92A2A';
  ctx.fillRect(0, 126, 512, 7);
  ctx.fillStyle = '#F5C445';
  ctx.fillRect(0, 133, 512, 7);
  ctx.fillStyle = '#1B6B45';
  ctx.fillRect(0, 140, 512, 7);

  drawFivePointStar(ctx, 128, 136, 5, 18, 7.5, '#181715');
  drawFivePointStar(ctx, 384, 108, 5, 16, 6.5, '#181715');

  // Clean natural jersey numbers
  ctx.font = '700 105px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = preset.numberColor;

  const numStr = String(playerNumber);
  ctx.fillText(numStr, 128, 265);

  ctx.font = '700 130px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(numStr, 384, 270);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPitchTexture(maxAnisotropy: number = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Natural warm-lit park turf with soft mowed bands
  const numStripes = 14;
  const stripeH = canvas.height / numStripes;
  for (let i = 0; i < numStripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3A5F3B' : '#426A43';
    ctx.fillRect(0, i * stripeH, canvas.width, stripeH);
  }

  // Soft natural warm earth wear at both goal mouths and center circle
  const drawSoftEarth = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const grad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1.0);
    grad.addColorStop(0, `rgba(168, 118, 82, ${alpha})`);
    grad.addColorStop(0.6, `rgba(152, 106, 72, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(152, 106, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftEarth(512, 115, 180, 82, 0.68);
  drawSoftEarth(512, 512, 145, 95, 0.45);
  drawSoftEarth(512, 909, 180, 82, 0.68);

  // Subtle organic soil & grass micro-texture
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255, 240, 210, 0.03)' : 'rgba(15, 25, 15, 0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Soft natural chalk pitch markings for 5v5 Two-Goal Cup Match
  ctx.strokeStyle = 'rgba(245, 245, 244, 0.74)';
  ctx.lineWidth = 7;

  const padX = 76;
  const padTop = 64;
  const padBot = 960;
  ctx.strokeRect(padX, padTop, 1024 - padX * 2, padBot - padTop);

  // North Penalty Box & Goal Area
  ctx.strokeRect(272, padTop, 480, 185);
  ctx.strokeRect(382, padTop, 260, 78);
  ctx.beginPath();
  ctx.arc(512, padTop + 185, 82, 0, Math.PI, false);
  ctx.stroke();

  // South Penalty Box & Goal Area
  ctx.strokeRect(272, padBot - 185, 480, 185);
  ctx.strokeRect(382, padBot - 78, 260, 78);
  ctx.beginPath();
  ctx.arc(512, padBot - 185, 82, Math.PI, Math.PI * 2, false);
  ctx.stroke();

  // Halfway Line & Center Kickoff Circle
  ctx.beginPath();
  ctx.moveTo(padX, 512);
  ctx.lineTo(1024 - padX, 512);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 512, 112, 0, Math.PI * 2);
  ctx.stroke();

  drawFivePointStar(ctx, 512, 512, 5, 34, 14, 'rgba(24, 23, 21, 0.58)');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSoccerBallTexture(maxAnisotropy: number = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory leather base with subtle 3D panel pillowing
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#FAFAF9');
  baseGrad.addColorStop(0.5, '#F5F5F4');
  baseGrad.addColorStop(1, '#E7E5E4');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 1024, 512);

  const drawPentagon = (cx: number, cy: number, radius: number, rot: number = -Math.PI / 2) => {
    ctx.save();
    // Subtle recessed seam shadow around pentagon
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(a) * (radius + 4);
      const py = cy + Math.sin(a) * (radius + 4);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 25, 23, 0.22)';
    ctx.fill();

    // Main dark leather pentagon panel
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const pGrad = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.25, 4, cx, cy, radius);
    pGrad.addColorStop(0, '#36322E');
    pGrad.addColorStop(0.45, '#1C1917');
    pGrad.addColorStop(1, '#0C0A09');
    ctx.fillStyle = pGrad;
    ctx.fill();

    // radiate hexagon seam lines from pentagon vertices
    ctx.strokeStyle = '#44403C';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      const x1 = cx + Math.cos(a) * (radius - 1);
      const y1 = cy + Math.sin(a) * (radius - 1);
      const x2 = cx + Math.cos(a) * (radius * 1.95);
      const y2 = cy + Math.sin(a) * (radius * 1.95);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const pentagonCenters: [number, number, number][] = [
    [128, 136, -Math.PI / 2],
    [384, 136, -Math.PI / 2],
    [640, 136, -Math.PI / 2],
    [896, 136, -Math.PI / 2],
    [256, 376, Math.PI / 2],
    [512, 376, Math.PI / 2],
    [768, 376, Math.PI / 2],
    [0, 376, Math.PI / 2],
    [1024, 376, Math.PI / 2],
  ];

  pentagonCenters.forEach(([x, y, rot]) => {
    drawPentagon(x, y, 56, rot);
  });

  // Subtle gold championship ring accent
  ctx.strokeStyle = 'rgba(217, 167, 74, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(1024, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createConcreteGutterTexture(maxAnisotropy: number = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#78716C';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(28,25,23,0.14)' : 'rgba(245,245,244,0.1)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
  }

  ctx.strokeStyle = 'rgba(28, 25, 23, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}
