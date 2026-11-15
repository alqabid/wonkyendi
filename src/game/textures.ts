import * as THREE from 'three';
import {
  JerseyPreset,
  HumanHairStyle,
  HumanFacialHair,
} from './types';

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

function drawOutlinedFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  fillColor: string,
  strokeColor: string,
  lineWidth: number
) {
  let rot = (Math.PI / 2) * 3;
  const spikes = 5;
  const step = Math.PI / spikes;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    const x1 = cx + Math.cos(rot) * outerRadius;
    const y1 = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x1, y1);
    rot += step;

    const x2 = cx + Math.cos(rot) * innerRadius;
    const y2 = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x2, y2);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeColor;
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 10;
    ctx.stroke();
  }
  ctx.restore();
}

let cachedFtyImage: HTMLImageElement | null = null;
let cachedFtyImageLoaded = false;
const ftyPendingCallbacks: Array<(img: HTMLImageElement) => void> = [];

function loadFtyReferenceImage(onReady: (img: HTMLImageElement) => void) {
  if (typeof window === 'undefined') return;
  if (cachedFtyImage && cachedFtyImageLoaded) {
    onReady(cachedFtyImage);
    return;
  }
  ftyPendingCallbacks.push(onReady);
  if (!cachedFtyImage) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedFtyImageLoaded = true;
      while (ftyPendingCallbacks.length > 0) {
        const cb = ftyPendingCallbacks.shift();
        if (cb) cb(img);
      }
    };
    img.src = '/assets/aistudio/image_b1381759.png';
    cachedFtyImage = img;
  }
}

function renderFtyJerseyCanvas(
  ctx: CanvasRenderingContext2D,
  playerNumber: number
) {
  const W = 1024;
  const H = 1024;

  // 1. Deep jet-black streetwear fabric base
  ctx.fillStyle = '#0E0E0E';
  ctx.fillRect(0, 0, W, H);

  // Subtle yellow-green street-art airbrush haloes
  const glowSpots = [
    [160, 260, 140],
    [350, 220, 130],
    [140, 680, 150],
    [370, 620, 140],
    [660, 280, 150],
    [880, 320, 140],
    [680, 700, 150],
    [860, 680, 140],
  ];
  for (const [gx, gy, gr] of glowSpots) {
    const rad = ctx.createRadialGradient(gx, gy, 10, gx, gy, gr);
    rad.addColorStop(0, 'rgba(250, 204, 21, 0.32)');
    rad.addColorStop(0.55, 'rgba(34, 197, 94, 0.18)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. All-over stacked block typography ("FREE THE YOUTH" / "THE YOUTH")
  const drawBlockWord = (
    word: string,
    x: number,
    y: number,
    fontSize: number,
    colors: string[]
  ) => {
    ctx.save();
    ctx.font = `900 ${fontSize}px "Impact", "Arial Black", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    let cursorX = x;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const color = colors[i % colors.length];
      // 3D white & black block extrusion
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(ch, cursorX + 4, y + 3);
      ctx.fillStyle = '#09090B';
      ctx.fillText(ch, cursorX - 3, y - 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#09090B';
      ctx.strokeText(ch, cursorX, y);
      ctx.fillStyle = color;
      ctx.fillText(ch, cursorX, y);
      cursorX += ctx.measureText(ch).width * 0.96 + 2;
    }
    ctx.restore();
  };

  // Fill wrap-around background columns (front, sides, sleeves, back)
  for (let row = 0; row < 12; row++) {
    const y = 115 + row * 72;
    const isAlt = row % 2 === 0;
    // Front left & right columns
    drawBlockWord(
      isAlt ? 'THE' : 'FREE',
      28,
      y,
      62,
      ['#00843D', '#16A34A', '#FACC15']
    );
    drawBlockWord(
      isAlt ? 'FREE' : 'YOUTH',
      250,
      y,
      62,
      ['#FACC15', '#F59E0B', '#16A34A', '#00843D']
    );

    // Back "THE" + "YOUTH" vertical columns (centered around x = 768)
    drawBlockWord(
      'THE',
      565,
      y,
      66,
      ['#00843D', '#22C55E', '#FACC15']
    );
    drawBlockWord(
      'YOUTH',
      732,
      y,
      66,
      ['#FACC15', '#F97316', '#EF4444', '#DC2626', '#B91C1C']
    );
  }

  // Scattered yellow & green accent stars across the pattern
  const accentStars = [
    [92, 210, 22],
    [395, 295, 24],
    [388, 560, 26],
    [115, 760, 22],
    [605, 195, 22],
    [935, 360, 24],
    [610, 620, 22],
    [920, 810, 24],
  ];
  for (const [sx, sy, sr] of accentStars) {
    drawFivePointStar(ctx, sx, sy, 5, sr, sr * 0.4, '#FDE047');
  }

  // 3. FRONT CENTERPIECE (centered at x = 256, y = 515)
  // Giant black 5-point star with bold crimson-red border
  drawOutlinedFivePointStar(
    ctx,
    256,
    515,
    235,
    94,
    '#0E0E0E',
    '#DC2626',
    26
  );

  // Three smaller jet-black stars with crisp white borders on the left points
  drawOutlinedFivePointStar(ctx, 212, 365, 66, 26, '#0E0E0E', '#FFFFFF', 7);
  drawOutlinedFivePointStar(ctx, 128, 438, 46, 18, '#0E0E0E', '#FFFFFF', 6);
  drawOutlinedFivePointStar(ctx, 184, 562, 74, 30, '#0E0E0E', '#FFFFFF', 7);

  // Front right-chest red number ("23" or player number) with black border
  const frontNumStr = String(playerNumber || 23);
  ctx.save();
  ctx.font = '900 84px "Impact", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#09090B';
  ctx.strokeText(frontNumStr, 346, 368);
  ctx.fillStyle = '#DC2626';
  ctx.fillText(frontNumStr, 346, 368);
  ctx.restore();

  // Front V-neck black polo placket with white star
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(195, 64);
  ctx.lineTo(317, 64);
  ctx.lineTo(282, 148);
  ctx.lineTo(230, 148);
  ctx.closePath();
  ctx.fillStyle = '#0E0E0E';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  drawFivePointStar(ctx, 256, 112, 5, 16, 6.5, '#FFFFFF');
  ctx.restore();

  // Woven jock-tag patch at bottom-left front hem
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(68, 845, 34, 32);
  ctx.fillStyle = '#18181B';
  ctx.fillRect(102, 845, 34, 32);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 845, 68, 32);

  // 4. BACK GRAPHIC (centered at x = 768)
  // Three black stars with crisp white outlines cascading down the right side of the back
  drawOutlinedFivePointStar(ctx, 862, 295, 62, 25, '#0E0E0E', '#FFFFFF', 7);
  drawOutlinedFivePointStar(ctx, 792, 515, 68, 27, '#0E0E0E', '#FFFFFF', 7);
  drawOutlinedFivePointStar(ctx, 858, 725, 76, 30, '#0E0E0E', '#FFFFFF', 7);

  // Back squad number with crisp contrast outline
  ctx.save();
  ctx.font = '900 120px "Impact", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#09090B';
  ctx.strokeText(String(playerNumber), 685, 510);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(playerNumber), 685, 510);
  ctx.restore();

  // 5. Black Polo Collar & "AIR FREE" Sleeve Cuffs Trim
  ctx.fillStyle = '#0E0E0E';
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 62, W, 5);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, W, 10);

  // Bottom cuff band ("AIR FREE AIR FREE")
  ctx.fillStyle = '#0E0E0E';
  ctx.fillRect(0, H - 72, W, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, H - 72, W, 4);
  ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let cx = 64; cx < W; cx += 128) {
    ctx.fillText('AIR FREE', cx, H - 36);
  }
}

export function createJerseyTexture(
  preset: JerseyPreset,
  playerNumber: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const isFty = preset.id === 'fty_free_the_youth';
  const canvas = document.createElement('canvas');
  canvas.width = isFty ? 1024 : 512;
  canvas.height = isFty ? 1024 : 512;
  const ctx = canvas.getContext('2d')!;

  if (isFty) {
    renderFtyJerseyCanvas(ctx, playerNumber);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;

    // Also composite the exact uploaded FTY front & back jersey artwork once loaded
    loadFtyReferenceImage((img) => {
      try {
        const off = document.createElement('canvas');
        off.width = img.width;
        off.height = img.height;
        const offCtx = off.getContext('2d');
        if (!offCtx) return;
        offCtx.drawImage(img, 0, 0);
        const imgData = offCtx.getImageData(0, 0, img.width, img.height);
        const data = imgData.data;
        // Key out the light studio background (near-white pixels)
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (r > 234 && g > 234 && b > 234) {
            data[i + 3] = 0;
          }
        }
        offCtx.putImageData(imgData, 0, 0);

        // Draw front torso crop centered at x = 256 (u = 0.25)
        ctx.drawImage(off, 118, 82, 232, 256, 36, 68, 440, 810);
        // Draw back torso crop centered at x = 768 (u = 0.75)
        ctx.drawImage(off, 120, 598, 232, 276, 548, 68, 440, 810);

        // Re-assert crisp collar & cuff bands
        ctx.fillStyle = '#0E0E0E';
        ctx.fillRect(0, 0, 1024, 62);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 58, 1024, 4);
        tex.needsUpdate = true;
      } catch {
        // Fallback to procedural FTY canvas already rendered
      }
    });

    return tex;
  }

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

/**
 * Generates a 1024x1024 studio-painted PBR human face texture mapped onto the seamless
 * sculpted 3D head mesh (where u = 0.5 is dead-center on the front face, v = 0.5 is mid-face).
 * Renders smooth subsurface skin tones, soft temple skin-fade, expressive lidded white-sclera
 * human eyes with dark irises & catchlights, bold sculpted eyebrows, soft nose/cheek blush,
 * full human lips, and individual facial hair (clean, goatee, beard, mustache).
 */
export function createHumanFaceTexture(
  skinHex: number,
  hairStyle: HumanHairStyle,
  facialHair: HumanFacialHair,
  playerNumber: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 1024;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const highlightHex = '#' + baseColor.clone().lerp(new THREE.Color(0xffe4c4), 0.18).getHexString();
  const baseHex = '#' + baseColor.getHexString();
  const shadowHex = '#' + baseColor.clone().lerp(new THREE.Color(0x2b1508), 0.28).getHexString();
  const deepShadowHex = '#' + baseColor.clone().lerp(new THREE.Color(0x1f0e05), 0.42).getHexString();
  const blushHex = '#' + baseColor.clone().lerp(new THREE.Color(0xb84a39), 0.28).getHexString();
  const upperLipHex = '#' + baseColor.clone().lerp(new THREE.Color(0x5c241d), 0.48).getHexString();
  const lowerLipHex = '#' + baseColor.clone().lerp(new THREE.Color(0x7c352b), 0.38).getHexString();

  // 1. Seamless Base Skin Fill with Soft Vertical & Frontal Studio Lighting
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);

  const frontGlow = ctx.createRadialGradient(512, 460, 40, 512, 500, 380);
  frontGlow.addColorStop(0, highlightHex);
  frontGlow.addColorStop(0.58, baseHex);
  frontGlow.addColorStop(1, shadowHex);
  ctx.fillStyle = frontGlow;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft Airbrushed Temple & Back-of-Head Skin-Fade (matching Reference Images 1-4)
  const fadeGrad = ctx.createLinearGradient(0, 120, 0, 460);
  fadeGrad.addColorStop(0, 'rgba(22, 17, 14, 0.92)');
  fadeGrad.addColorStop(0.52, 'rgba(22, 17, 14, 0.45)');
  fadeGrad.addColorStop(1, 'rgba(22, 17, 14, 0.0)');
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(0, 0, W, 460);

  // Carve out clean front forehead hairline arch (u around 0.35..0.65 -> x = 358..666)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(356, 465);
  ctx.quadraticCurveTo(366, 265, 512, 258);
  ctx.quadraticCurveTo(658, 265, 668, 465);
  ctx.closePath();
  ctx.fillStyle = frontGlow;
  ctx.fill();
  ctx.restore();

  // Soft temple fade vignette along the forehead corners
  [-1, 1].forEach((side) => {
    const tx = 512 + side * 145;
    const tGrad = ctx.createRadialGradient(tx, 340, 10, tx, 340, 75);
    tGrad.addColorStop(0, 'rgba(24, 19, 16, 0.38)');
    tGrad.addColorStop(1, 'rgba(24, 19, 16, 0)');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.arc(tx, 340, 75, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Subtle Warm Cheek & Central Nose Blush (Reference Images 1-4 clay warmth)
  const noseBlush = ctx.createRadialGradient(512, 555, 8, 512, 555, 68);
  noseBlush.addColorStop(0, blushHex);
  noseBlush.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = noseBlush;
  ctx.beginPath();
  ctx.arc(512, 555, 68, 0, Math.PI * 2);
  ctx.fill();

  [-1, 1].forEach((side) => {
    const cx = 512 + side * 92;
    const cheekBlush = ctx.createRadialGradient(cx, 545, 5, cx, 545, 55);
    cheekBlush.addColorStop(0, 'rgba(184, 74, 57, 0.16)');
    cheekBlush.addColorStop(1, 'rgba(184, 74, 57, 0)');
    ctx.fillStyle = cheekBlush;
    ctx.beginPath();
    ctx.arc(cx, 545, 55, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. Expressive Lidded Human Eyes (White Sclera + Dark Iris + Skin Upper Eyelid + Thick Eyebrows)
  const browTilt = ((playerNumber % 3) - 1) * 0.035;
  [-1, 1].forEach((side) => {
    const ex = 512 + side * 74;
    const ey = 468;
    const ew = 44;
    const eh = 31;

    ctx.save();
    // Subtle orbital socket shadow
    const sockGrad = ctx.createRadialGradient(ex, ey, ew * 0.4, ex, ey, ew * 1.35);
    sockGrad.addColorStop(0, 'rgba(35, 16, 8, 0.25)');
    sockGrad.addColorStop(1, 'rgba(35, 16, 8, 0)');
    ctx.fillStyle = sockGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew * 1.35, eh * 1.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clip to smooth almond/oval eye aperture
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
    ctx.clip();

    // Crisp warm-white sclera with soft top shadow from the upper eyelid
    const scleraGrad = ctx.createLinearGradient(ex, ey - eh, ex, ey + eh);
    scleraGrad.addColorStop(0, '#D6D3D1');
    scleraGrad.addColorStop(0.38, '#FAF8F5');
    scleraGrad.addColorStop(1, '#F5F5F4');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(ex - ew - 4, ey - eh - 4, ew * 2 + 8, eh * 2 + 8);

    // Large Dark Brown / Black Iris & Pupil (centered slightly inward for focused gaze)
    const ix = ex - side * 3;
    const iy = ey + 2;
    const ir = 21;
    const irisGrad = ctx.createRadialGradient(ix - 3, iy - 3, 2, ix, iy, ir);
    irisGrad.addColorStop(0, '#090706');
    irisGrad.addColorStop(0.55, '#1C130E');
    irisGrad.addColorStop(0.88, '#2E1E16');
    irisGrad.addColorStop(1, '#0F0A07');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fill();

    // Crisp White Studio Specular Catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ix + 6.5, iy - 5.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(ix - 5.5, iy + 6, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted Skin-Toned Upper Eyelid Resting Over the Top of the Eye (exact Reference Images 1-4 look!)
    const lidGrad = ctx.createLinearGradient(ex, ey - eh, ex, ey + 2);
    lidGrad.addColorStop(0, shadowHex);
    lidGrad.addColorStop(0.75, baseHex);
    lidGrad.addColorStop(1, deepShadowHex);
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.moveTo(ex - ew - 6, ey - eh - 6);
    ctx.lineTo(ex + ew + 6, ey - eh - 6);
    ctx.lineTo(ex + ew + 6, ey - 3);
    ctx.quadraticCurveTo(ex, ey - 8, ex - ew - 6, ey - 3);
    ctx.closePath();
    ctx.fill();

    // Clean Dark Upper Lash Line along the eyelid margin
    ctx.strokeStyle = '#18110D';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(ex - ew - 2, ey - 2.5);
    ctx.quadraticCurveTo(ex, ey - 7.5, ex + ew + 2, ey - 2.5);
    ctx.stroke();

    ctx.restore();

    // Soft Upper Eyelid Crease Line above the eye
    ctx.strokeStyle = deepShadowHex;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, ey + 4, ew * 0.95, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    // Soft Lower Eye Rim Shadow
    ctx.strokeStyle = 'rgba(43, 21, 8, 0.35)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ex, ey - 2, ew * 0.92, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    // Thick Sculpted Eyebrows (matching Reference Images 1-4)
    ctx.save();
    ctx.translate(ex, ey - 52);
    ctx.rotate(side * (-0.05 + browTilt));
    ctx.fillStyle = '#181310';
    ctx.beginPath();
    ctx.roundRect(-46, -11, 92, 21, 10.5);
    ctx.fill();
    ctx.restore();
  });

  // 5. Sculpted Full Human Lips (Upper Lip, Parting Line, Lower Lip & Chin Shadow)
  const mouthY = 648;
  // Subtle shadow under lower lip
  const chinDimple = ctx.createRadialGradient(512, mouthY + 34, 4, 512, mouthY + 34, 34);
  chinDimple.addColorStop(0, deepShadowHex);
  chinDimple.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chinDimple;
  ctx.beginPath();
  ctx.ellipse(512, mouthY + 34, 36, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper Lip
  ctx.fillStyle = upperLipHex;
  ctx.beginPath();
  ctx.moveTo(462, mouthY + 2);
  ctx.quadraticCurveTo(486, mouthY - 14, 512, mouthY - 9);
  ctx.quadraticCurveTo(538, mouthY - 14, 562, mouthY + 2);
  ctx.quadraticCurveTo(536, mouthY + 8, 512, mouthY + 6);
  ctx.quadraticCurveTo(488, mouthY + 8, 462, mouthY + 2);
  ctx.closePath();
  ctx.fill();

  // Lower Lip
  ctx.fillStyle = lowerLipHex;
  ctx.beginPath();
  ctx.moveTo(465, mouthY + 3);
  ctx.quadraticCurveTo(512, mouthY + 29, 559, mouthY + 3);
  ctx.quadraticCurveTo(535, mouthY + 7, 512, mouthY + 6);
  ctx.quadraticCurveTo(489, mouthY + 7, 465, mouthY + 3);
  ctx.closePath();
  ctx.fill();

  // Soft Specular Sheen on Lower Lip
  ctx.strokeStyle = 'rgba(255, 235, 220, 0.24)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(492, mouthY + 14);
  ctx.quadraticCurveTo(512, mouthY + 18, 532, mouthY + 14);
  ctx.stroke();

  // Dark Mouth Parting Line
  ctx.strokeStyle = '#23110C';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(462, mouthY + 2);
  ctx.quadraticCurveTo(512, mouthY + 7, 562, mouthY + 2);
  ctx.stroke();

  // 6. Contoured Facial Hair (Goatee, Chinstrap Beard, Mustache, or Clean-Shaven)
  if (
    facialHair === 'goatee' ||
    facialHair === 'beard' ||
    facialHair === 'mustache'
  ) {
    // Sleek Contoured Pencil Mustache arching above the upper lip (Reference Images 2, 3, 4)
    ctx.strokeStyle = '#181310';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(454, mouthY - 2);
    ctx.quadraticCurveTo(482, mouthY - 22, 507, mouthY - 15);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(570, mouthY - 2);
    ctx.quadraticCurveTo(542, mouthY - 22, 517, mouthY - 15);
    ctx.stroke();

    // Soul Patch under the lower lip
    ctx.fillStyle = '#181310';
    ctx.beginPath();
    ctx.ellipse(512, mouthY + 30, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (facialHair === 'goatee') {
    // Sculpted Chin-Cup Goatee (Reference Images 2 & 3)
    ctx.fillStyle = '#181310';
    ctx.beginPath();
    ctx.moveTo(456, mouthY + 42);
    ctx.quadraticCurveTo(476, mouthY + 84, 512, mouthY + 86);
    ctx.quadraticCurveTo(548, mouthY + 84, 568, mouthY + 42);
    ctx.quadraticCurveTo(558, mouthY + 125, 512, mouthY + 128);
    ctx.quadraticCurveTo(466, mouthY + 125, 456, mouthY + 42);
    ctx.closePath();
    ctx.fill();

    // Subtle fine vertical goatee side connectors
    ctx.strokeStyle = 'rgba(24, 19, 16, 0.55)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(456, mouthY + 2);
    ctx.quadraticCurveTo(452, mouthY + 26, 460, mouthY + 48);
    ctx.moveTo(568, mouthY + 2);
    ctx.quadraticCurveTo(572, mouthY + 26, 564, mouthY + 48);
    ctx.stroke();
  } else if (facialHair === 'beard') {
    // Full Sculpted Jawline Chinstrap Beard running from sideburns to chin (Reference Image 4)
    ctx.fillStyle = '#181310';
    ctx.beginPath();
    ctx.moveTo(352, 450);
    ctx.quadraticCurveTo(372, 640, 445, mouthY + 52);
    ctx.quadraticCurveTo(480, mouthY + 76, 512, mouthY + 78);
    ctx.quadraticCurveTo(544, mouthY + 76, 579, mouthY + 52);
    ctx.quadraticCurveTo(652, 640, 672, 450);
    ctx.lineTo(692, 450);
    ctx.quadraticCurveTo(676, 685, 588, mouthY + 115);
    ctx.quadraticCurveTo(550, mouthY + 145, 512, mouthY + 148);
    ctx.quadraticCurveTo(474, mouthY + 145, 436, mouthY + 115);
    ctx.quadraticCurveTo(348, 685, 332, 450);
    ctx.closePath();
    ctx.fill();
  }

  // If waves_fade hairstyle, paint subtle 360 wave ripples on the top cap of the texture
  if (hairStyle === 'waves_fade') {
    ctx.fillStyle = '#181310';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 330);
    ctx.quadraticCurveTo(660, 290, 512, 282);
    ctx.quadraticCurveTo(364, 290, 0, 330);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

