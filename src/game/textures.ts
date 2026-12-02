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

let cachedFtyTankImage: HTMLImageElement | null = null;
let cachedFtyTankLoaded = false;
const ftyTankPendingCallbacks: Array<(img: HTMLImageElement) => void> = [];

function loadFtyTankTopImage(onReady: (img: HTMLImageElement) => void) {
  if (typeof window === 'undefined') return;
  if (cachedFtyTankImage && cachedFtyTankLoaded) {
    onReady(cachedFtyTankImage);
    return;
  }
  ftyTankPendingCallbacks.push(onReady);
  if (!cachedFtyTankImage) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedFtyTankLoaded = true;
      while (ftyTankPendingCallbacks.length > 0) {
        const cb = ftyTankPendingCallbacks.shift();
        if (cb) cb(img);
      }
    };
    img.src = '/assets/aistudio/Screenshot_2026-11-15_160427_efc67bb1.png';
    cachedFtyTankImage = img;
  }
}

function renderFtyTankTopCanvas(
  ctx: CanvasRenderingContext2D,
  playerNumber: number
) {
  const W = 1024;
  const H = 1024;

  // 1. Woodland Realtree tan/olive/bark camo base wrapping smoothly around torso
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, '#8E795E');
  baseGrad.addColorStop(0.35, '#9F8B6D');
  baseGrad.addColorStop(0.7, '#7D684E');
  baseGrad.addColorStop(1, '#8E795E');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Deterministic overlapping branches & oak leaves for crisp camo texture
  const branchPalette = ['#4E3F2C', '#5C4B36', '#B5A184', '#3E3224', '#6E5D45'];
  const leafPalette = ['#4F5D30', '#6B5A38', '#3F4B26', '#8B744B', '#2F271C'];
  for (let i = 0; i < 160; i++) {
    const seed = i * 137.5;
    const x1 = (seed * 73) % W;
    const y1 = (seed * 41) % H;
    const angle = ((i * 53) % 360) * (Math.PI / 180);
    const len = 70 + (i % 5) * 35;
    const x2 = x1 + Math.cos(angle) * len;
    const y2 = y1 + Math.sin(angle) * len;

    ctx.strokeStyle = branchPalette[i % branchPalette.length];
    ctx.lineWidth = 6 + (i % 4) * 4;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Wrap across horizontal seam so sides match seamlessly
    if (x1 > W - 180 || x2 > W - 180 || x1 < 180 || x2 < 180) {
      const shiftX = x1 > W / 2 ? -W : W;
      ctx.beginPath();
      ctx.moveTo(x1 + shiftX, y1);
      ctx.lineTo(x2 + shiftX, y2);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 110; i++) {
    const lx = (i * 193 + 45) % W;
    const ly = (i * 127 + 30) % H;
    const rx = 18 + (i % 4) * 8;
    const ry = 10 + (i % 3) * 5;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(((i * 47) % 180) * (Math.PI / 180));
    ctx.fillStyle = leafPalette[i % leafPalette.length];
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 2. Red-Yellow-Green Rasta Ribbed Collar Trim along top edge
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, W, 18);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 18, W, 18);
  ctx.fillStyle = '#16A34A';
  ctx.fillRect(0, 36, W, 16);

  // Also paint curved U-neck Rasta collar border on the Front center (x = 256)
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 32, 92, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#16A34A';
  ctx.stroke();
  ctx.lineWidth = 20;
  ctx.strokeStyle = '#FACC15';
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#DC2626';
  ctx.stroke();
  ctx.restore();

  // 3. FRONT GRAPHICS (centered at x = 256, u = 0.25)
  // Three green stars with red-gold outlines
  drawOutlinedFivePointStar(ctx, 200, 318, 18, 8, '#16A34A', '#DC2626', 3.5);
  drawOutlinedFivePointStar(ctx, 256, 306, 30, 13, '#16A34A', '#DC2626', 4);
  drawOutlinedFivePointStar(ctx, 312, 318, 18, 8, '#16A34A', '#DC2626', 3.5);

  // Iconic 3D "FTY" bubble typography (Yellow face + Red border + Green extruded shadow)
  ctx.save();
  ctx.font = '900 124px "Plus Jakarta Sans", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#16A34A';
  ctx.fillText('FTY', 252, 424);
  ctx.fillText('FTY', 254, 419);
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#DC2626';
  ctx.strokeText('FTY', 256, 408);
  ctx.fillStyle = '#FACC15';
  ctx.fillText('FTY', 256, 408);
  ctx.restore();

  // 4. BACK GRAPHICS (centered at x = 768, u = 0.75)
  // Small yellow "FREE THE YOUTH" globe crest on upper back
  ctx.save();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(768, 224, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(768, 224, 12, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(744, 224);
  ctx.lineTo(792, 224);
  ctx.stroke();
  ctx.restore();

  // Large 3D Back Squad Number (Yellow + Red outline + Green extruded drop shadow)
  const numStr = String(playerNumber);
  ctx.save();
  ctx.font = '900 185px "Plus Jakarta Sans", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#16A34A';
  ctx.fillText(numStr, 764, 434);
  ctx.fillText(numStr, 766, 428);
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#DC2626';
  ctx.strokeText(numStr, 768, 416);
  ctx.fillStyle = '#FACC15';
  ctx.fillText(numStr, 768, 416);
  ctx.restore();

  // Lower-back "Made by ★ Youth" script emblem
  ctx.save();
  ctx.font = 'italic 800 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#FACC15';
  ctx.strokeText('Made by', 768, 610);
  ctx.fillStyle = '#16A34A';
  ctx.fillText('Made by', 768, 610);
  ctx.strokeText('Youth', 778, 658);
  ctx.fillText('Youth', 778, 658);
  drawOutlinedFivePointStar(ctx, 704, 656, 16, 7, '#16A34A', '#FACC15', 3);
  ctx.restore();
}

export function createJerseyTexture(
  preset: JerseyPreset,
  playerNumber: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const isFty = preset.id === 'fty_free_the_youth';
  const isFtyTank = preset.id === 'green_accra';
  const canvas = document.createElement('canvas');
  canvas.width = isFty || isFtyTank ? 1024 : 512;
  canvas.height = isFty || isFtyTank ? 1024 : 512;
  const ctx = canvas.getContext('2d')!;

  if (isFtyTank) {
    renderFtyTankTopCanvas(ctx, playerNumber);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;

    loadFtyTankTopImage((img) => {
      try {
        // Composite exact front Realtree chest + "FTY" & 3 stars onto front (u=0.25 -> x=256)
        ctx.drawImage(img, 62, 168, 282, 280, 68, 178, 376, 770);
        // Composite exact back Realtree fabric onto back (u=0.75 -> x=768)
        ctx.drawImage(img, 537, 82, 282, 366, 580, 74, 376, 874);

        // If squad player is not #10, redraw the authentic yellow/red/green 3D number clearly on top of camo
        if (playerNumber !== 10) {
          // Cover the baked "10" with matching Realtree back crop from upper/lower region
          ctx.drawImage(img, 550, 82, 250, 90, 610, 290, 316, 220);
          ctx.save();
          ctx.font = '900 185px "Plus Jakarta Sans", "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const numStr = String(playerNumber);
          ctx.fillStyle = '#16A34A';
          ctx.fillText(numStr, 764, 422);
          ctx.lineWidth = 16;
          ctx.strokeStyle = '#DC2626';
          ctx.strokeText(numStr, 768, 408);
          ctx.fillStyle = '#FACC15';
          ctx.fillText(numStr, 768, 408);
          ctx.restore();
        }

        // Re-assert crisp Rasta Red-Yellow-Green neck collar band
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(0, 0, 1024, 18);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, 18, 1024, 18);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(0, 36, 1024, 16);
        tex.needsUpdate = true;
      } catch {
        // Keep procedural FTY Tank canvas
      }
    });

    return tex;
  }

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
export interface HumanFaceMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

export interface HairCoilMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
}

export interface SkinMicroMaps {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

let cachedEyeTex: THREE.CanvasTexture | null = null;
let cachedHairMaps: HairCoilMaps | null = null;
let cachedSkinMicroMaps: SkinMicroMaps | null = null;

/**
 * Generates a high-detail 512px procedural human eyeball texture:
 * - Centered at (256, 256) so SphereGeometry(r).rotateY(Math.PI/2) aims pupil dead-front (-Z).
 * - Rich radial dark umber/chestnut iris fibers, dark limbal ring, warm ivory sclera with tiny peripheral warmth.
 */
export function createRealisticEyeTexture(
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  if (cachedEyeTex) return cachedEyeTex;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Clean bright warm-white Pixar sclera (no bloodshot veins)
  const scleraGrad = ctx.createRadialGradient(256, 256, 84, 256, 256, 245);
  scleraGrad.addColorStop(0, '#FCFBF9');
  scleraGrad.addColorStop(0.65, '#F5F1EC');
  scleraGrad.addColorStop(0.88, '#E6D9D1');
  scleraGrad.addColorStop(1, '#CCB3A8');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Expressive Pixar-proportioned iris & pupil (large warm chestnut-brown iris + catchlights)
  const irisR = 88;
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, irisR + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#140B06';
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(256, 256, 22, 256, 256, irisR);
  irisGrad.addColorStop(0, '#1A0D07');
  irisGrad.addColorStop(0.36, '#5A3218');
  irisGrad.addColorStop(0.72, '#7D4724');
  irisGrad.addColorStop(0.90, '#361A0D');
  irisGrad.addColorStop(1, '#140A05');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(256, 256, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle warm radial iris depth
  for (let a = 0; a < 96; a++) {
    const theta = (a / 96) * Math.PI * 2;
    const r0 = 36 + ((a * 7) % 6);
    const r1 = irisR - 5 - ((a * 11) % 8);
    ctx.strokeStyle =
      a % 3 === 0
        ? 'rgba(196, 128, 72, 0.34)'
        : 'rgba(22, 12, 7, 0.28)';
    ctx.lineWidth = a % 4 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(theta) * r0, 256 + Math.sin(theta) * r0);
    ctx.lineTo(256 + Math.cos(theta) * r1, 256 + Math.sin(theta) * r1);
    ctx.stroke();
  }

  // Deep optical pupil
  ctx.fillStyle = '#060403';
  ctx.beginPath();
  ctx.arc(256, 256, 35, 0, Math.PI * 2);
  ctx.fill();

  // Crisp Pixar dual specular catchlights for lifelike sparkle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.ellipse(226, 222, 14, 11, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.beginPath();
  ctx.arc(282, 282, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cachedEyeTex = tex;
  return tex;
}

/**
 * Generates paired tileable dermal micro-pore tangent normal map + roughness variation map
 * for neck, forearms, hands, bare Tank Top shoulders, and lower thighs.
 */
export function createSkinMicroMaps(maxAnisotropy: number = 4): SkinMicroMaps {
  if (cachedSkinMicroMaps) return cachedSkinMicroMaps;

  const size = 256;
  const hBuf = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const hash1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const n1 = hash1 - Math.floor(hash1);
      const hash2 = Math.sin((x + 17) * 39.346 + (y + 31) * 11.135) * 24634.6345;
      const n2 = hash2 - Math.floor(hash2);
      const fineRipple =
        Math.sin(x * 0.42 + y * 0.18) * 0.2 +
        Math.cos(y * 0.48 - x * 0.14) * 0.2;
      hBuf[idx] = n1 * 0.45 + n2 * 0.35 + fineRipple;

      // Subtle living skin sheen variation (~0.48 to 0.58)
      const rVal = Math.round(124 + n1 * 22 + n2 * 10);
      const pIdx = idx * 4;
      roughData[pIdx] = rVal;
      roughData[pIdx + 1] = rVal;
      roughData[pIdx + 2] = rVal;
      roughData[pIdx + 3] = 255;
    }
  }

  const normalData = heightFieldToNormalBytes(hBuf, size, size, 1.35);
  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  cachedSkinMicroMaps = { normalMap, roughnessMap };
  return cachedSkinMicroMaps;
}

/**
 * Generates paired Afro coil / braid hair albedo + tangent-space normal map
 * so hairstyles look fibrous and natural instead of smooth shiny plastic.
 */
export function createHairCoilMaps(maxAnisotropy: number = 4): HairCoilMaps {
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
        Math.sin(x * 0.38 + Math.sin(y * 0.25) * 2.2) * 0.5 +
        Math.cos(y * 0.41 + Math.cos(x * 0.29) * 2.0) * 0.5;
      const hash = Math.sin(x * 23.14 + y * 57.23) * 19283.12;
      const grain = (hash - Math.floor(hash)) * 0.6;
      hBuf[idx] = coil * 0.75 + grain;
    }
  }

  for (let i = 0; i < 6500; i++) {
    const cx = (i * 89) % size;
    const cy = (i * 151) % size;
    const r = 1.6 + (i % 4) * 0.95;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(68, 42, 28, 0.72)'
        : i % 2 === 0
        ? 'rgba(18, 10, 6, 0.80)'
        : 'rgba(46, 28, 18, 0.68)';
    ctx.lineWidth = 1.5;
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

  const normalData = heightFieldToNormalBytes(hBuf, size, size, 2.4);
  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  cachedHairMaps = { map, normalMap };
  return cachedHairMaps;
}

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
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dx = (h[y * w + xp] - h[y * w + xm]) * strength;
      const dy = (h[yp * w + x] - h[ym * w + x]) * strength;
      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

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
 * Generates paired 1024px human face Albedo + Tangent-Space Normal Map + Per-Zone Roughness Map:
 * - Shaded orbital eye sockets designed to house real glossy 3D eyeballs & 3D blinking eyelids cleanly.
 * - Anatomical complexion gradients, nasal shadows/nostrils, philtrum, sculpted Cupid's bow lips,
 *   pore micro-relief, brow hairs, crisp temple fade, and natural facial hair texture.
 */
export interface HumanFaceOptions {
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
}

const cachedTattooSkinTex = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a 512px dermal ink sleeve & neck tattoo texture layered cleanly into the player's
 * skin tone (Adinkra geometric motifs, wings, stars, bands & blackwork shading) for bare Tank Top
 * shoulders, forearms, and neck.
 */
export function createTattooedSkinTexture(
  skinHex: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const key = skinHex.toString(16);
  const existing = cachedTattooSkinTex.get(key);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const warmTone =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0xf5cfa8), 0.08)
      .getHexString();
  const baseHex = '#' + baseColor.getHexString();

  const skinGrad = ctx.createLinearGradient(0, 0, 0, size);
  skinGrad.addColorStop(0, warmTone);
  skinGrad.addColorStop(0.55, baseHex);
  skinGrad.addColorStop(1, baseHex);
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle living dermal ink tone (charcoal-slate ink under skin)
  const ink = 'rgba(16, 22, 30, 0.78)';
  const softInk = 'rgba(20, 28, 38, 0.42)';
  const fineInk = 'rgba(14, 18, 26, 0.85)';

  // Dotted shading / soft blackwork clouds
  for (let i = 0; i < 4; i++) {
    const cx = 75 + i * 115;
    const cy = 220 + (i % 2) * 55;
    const cloud = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
    cloud.addColorStop(0, softInk);
    cloud.addColorStop(1, 'rgba(16, 22, 30, 0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Geometric armband / bicep ring motif + diamond lattice
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.lineTo(size, 148);
  ctx.stroke();

  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 164);
  ctx.lineTo(size, 164);
  ctx.stroke();

  for (let x = 24; x < size; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 122);
    ctx.lineTo(x + 18, 148);
    ctx.lineTo(x, 174);
    ctx.lineTo(x - 18, 148);
    ctx.closePath();
    ctx.strokeStyle = fineInk;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // Stylized Adinkra Gye Nyame & Winged Star Emblem on outer/front sleeve
  [128, 320, 448].forEach((cx, idx) => {
    const cy = 278 + (idx % 2) * 32;
    ctx.save();
    ctx.translate(cx, cy);

    // Winged feather strokes
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let f = -3; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(f * 14, -26, f * 20, -48 + Math.abs(f) * 5);
      ctx.stroke();
    }

    // Center star / crown sigil
    ctx.fillStyle = fineInk;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? 22 : 9;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Inner spiral coil
    ctx.strokeStyle = softInk;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 38, 16, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  });

  // Lower forearm cursive script & bold blackwork geometric chevron wrap
  ctx.save();
  ctx.strokeStyle = fineInk;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  [355, 372].forEach((sy) => {
    ctx.beginPath();
    for (let x = 24; x < size - 24; x += 14) {
      const wave = Math.sin(x * 0.14 + sy) * 5.5;
      if (x === 24) ctx.moveTo(x, sy + wave);
      else ctx.quadraticCurveTo(x - 7, sy - wave * 0.8, x, sy + wave);
    }
    ctx.stroke();
  });
  ctx.restore();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  for (let x = 0; x <= size; x += 32) {
    const y = (x / 32) % 2 === 0 ? 395 : 422;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 442);
  ctx.lineTo(size, 442);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  cachedTattooSkinTex.set(key, tex);
  return tex;
}

export function createHumanFaceMaps(
  skinHex: number,
  hairStyle: HumanHairStyle,
  facialHair: HumanFacialHair,
  playerNumber: number,
  maxAnisotropy: number = 4,
  options?: HumanFaceOptions
): HumanFaceMaps {
  const hasDiamondGrillz = Boolean(options?.hasDiamondGrillz);
  const hasTattoos = Boolean(options?.hasTattoos);
  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 1024;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const highlightHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0xffe6d0), 0.22)
      .getHexString();
  const warmForeheadHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0xf8cfa8), 0.14)
      .getHexString();
  const baseHex = '#' + baseColor.getHexString();
  const shadowHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0x3a190c), 0.24)
      .getHexString();
  const deepShadowHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0x220d05), 0.42)
      .getHexString();
  const warmUndertoneHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0xc45a3e), 0.28)
      .getHexString();
  const upperLipHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0x52231b), 0.45)
      .getHexString();
  const lowerLipHex =
    '#' +
    baseColor
      .clone()
      .lerp(new THREE.Color(0x984c40), 0.44)
      .getHexString();

  // 1. Silky Pixar Subsurface Complexion (Warm forehead, rosy malar bounce, soft jaw contour)
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);

  const skinBaseGrad = ctx.createRadialGradient(512, 490, 48, 512, 512, 430);
  skinBaseGrad.addColorStop(0, warmForeheadHex);
  skinBaseGrad.addColorStop(0.62, baseHex);
  skinBaseGrad.addColorStop(1, shadowHex);
  ctx.fillStyle = skinBaseGrad;
  ctx.fillRect(0, 0, W, H);

  // T-zone forehead & chin highlight + warm cheek malar bounce
  const foreheadLight = ctx.createRadialGradient(512, 392, 16, 512, 392, 102);
  foreheadLight.addColorStop(0, highlightHex);
  foreheadLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = foreheadLight;
  ctx.beginPath();
  ctx.ellipse(512, 392, 86, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  [-1, 1].forEach((side) => {
    const cx = 512 + side * 66;
    const malar = ctx.createRadialGradient(cx, 542, 8, cx, 542, 66);
    malar.addColorStop(0, warmUndertoneHex);
    malar.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = malar;
    ctx.beginPath();
    ctx.ellipse(cx, 542, 50, 38, side * -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Soft Pixar nose-tip warmth & subtle natural freckles across cheeks/bridge
  const noseWarmth = ctx.createRadialGradient(512, 558, 4, 512, 558, 28);
  noseWarmth.addColorStop(0, warmUndertoneHex);
  noseWarmth.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = noseWarmth;
  ctx.beginPath();
  ctx.arc(512, 558, 28, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.globalAlpha = 1;

  // 2. Crisp Athletic Shape-Up Hairline & Temple Fade Shading
  const crownFade = ctx.createLinearGradient(0, 95, 0, 430);
  crownFade.addColorStop(0, 'rgba(18, 13, 10, 0.96)');
  crownFade.addColorStop(0.54, 'rgba(18, 13, 10, 0.40)');
  crownFade.addColorStop(1, 'rgba(18, 13, 10, 0)');
  ctx.fillStyle = crownFade;
  ctx.fillRect(0, 0, W, 430);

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
    const templeGrad = ctx.createRadialGradient(tx, 395, 8, tx, 405, 64);
    templeGrad.addColorStop(0, 'rgba(18, 13, 10, 0.42)');
    templeGrad.addColorStop(1, 'rgba(18, 13, 10, 0)');
    ctx.fillStyle = templeGrad;
    ctx.beginPath();
    ctx.ellipse(tx, 415, 42, 74, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Soft Pixar Nose Bridge Highlight, Gentle Flanks, Nostrils & Nasolabial Folds
  [-1, 1].forEach((side) => {
    const nx = 512 + side * 17;
    const wallGrad = ctx.createLinearGradient(nx - side * 10, 488, nx + side * 14, 488);
    wallGrad.addColorStop(0, 'rgba(0,0,0,0)');
    wallGrad.addColorStop(0.45, deepShadowHex);
    wallGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = wallGrad;
    ctx.fillRect(nx - 14, 484, 28, 86);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = shadowHex;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(512 + side * 26, 566);
    ctx.quadraticCurveTo(512 + side * 42, 594, 512 + side * 42, 620);
    ctx.stroke();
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
  ctx.globalAlpha = 0.36;
  ctx.fillStyle = underNoseShadow;
  ctx.beginPath();
  ctx.ellipse(512, 574, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  [-1, 1].forEach((side) => {
    ctx.fillStyle = '#1E0D07';
    ctx.beginPath();
    ctx.ellipse(512 + side * 12, 572, 5.4, 3.2, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. Soft Recessed Orbital Sockets & Clean Groomed Arched Eyebrows
  const browTilt = ((playerNumber % 3) - 1) * 0.025;
  [-1, 1].forEach((side) => {
    const ex = 512 + side * 50;
    const ey = 486;
    const ew = 21;
    const eh = 13;

    const orbitGrad = ctx.createRadialGradient(ex, ey + 1, ew * 0.35, ex, ey + 1, ew * 1.42);
    orbitGrad.addColorStop(0, deepShadowHex);
    orbitGrad.addColorStop(0.58, shadowHex);
    orbitGrad.addColorStop(1, 'rgba(30, 14, 6, 0)');
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = orbitGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 1, ew * 1.42, eh * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(26, 12, 6, 0.34)';
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew * 0.85, eh * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper eyelid crease contour
    ctx.strokeStyle = deepShadowHex;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - side * (ew * 0.85), ey - eh * 0.92);
    ctx.quadraticCurveTo(ex, ey - eh * 1.68, ex + side * (ew * 0.9), ey - eh * 0.85);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Clean, Expressive Feathered Eyebrows
    ctx.save();
    ctx.translate(ex + side * 2, ey - 24);
    ctx.rotate(side * (-0.05 + browTilt));
    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.moveTo(-side * 25, 2.5);
    ctx.quadraticCurveTo(-side * 8, -7.2, side * 10, -5.8);
    ctx.quadraticCurveTo(side * 23, -3.5, side * 27, 2.0);
    ctx.quadraticCurveTo(side * 12, 2.4, -side * 24, 5.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(10, 7, 5, 0.65)';
    ctx.lineWidth = 1.15;
    for (let h = -21; h <= 21; h += 3.2) {
      ctx.beginPath();
      ctx.moveTo(h, 3.4);
      ctx.lineTo(h + side * 2.5, -4.0);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 5. Soft Sculpted Lips & Optional Iced-Out Silver / Diamond Grillz Grin
  const mouthY = 626;
  const mouthHalfW = hasDiamondGrillz ? 42 : 35;

  const philtrumGrad = ctx.createLinearGradient(512, 578, 512, mouthY - 8);
  philtrumGrad.addColorStop(0, 'rgba(0,0,0,0)');
  philtrumGrad.addColorStop(1, 'rgba(42, 19, 9, 0.16)');
  ctx.fillStyle = philtrumGrad;
  ctx.beginPath();
  ctx.ellipse(512, mouthY - 22, 9, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  const chinDimple = ctx.createRadialGradient(512, mouthY + 26, 3, 512, mouthY + 26, 26);
  chinDimple.addColorStop(0, deepShadowHex);
  chinDimple.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = chinDimple;
  ctx.beginPath();
  ctx.ellipse(512, mouthY + 26, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (hasDiamondGrillz) {
    // Parted Smirk / Confident Grin framing Gleaming Silver & Diamond Grillz
    ctx.fillStyle = upperLipHex;
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW, mouthY + 1);
    ctx.quadraticCurveTo(512 - 20, mouthY - 14, 512 - 7, mouthY - 13);
    ctx.quadraticCurveTo(512, mouthY - 10, 512 + 7, mouthY - 13);
    ctx.quadraticCurveTo(512 + 20, mouthY - 14, 512 + mouthHalfW, mouthY + 1);
    ctx.quadraticCurveTo(512 + 20, mouthY - 5, 512, mouthY - 6);
    ctx.quadraticCurveTo(512 - 20, mouthY - 5, 512 - mouthHalfW, mouthY + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = lowerLipHex;
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW + 2, mouthY + 2);
    ctx.bezierCurveTo(
      512 - 20,
      mouthY + 24,
      512 + 20,
      mouthY + 24,
      512 + mouthHalfW - 2,
      mouthY + 2
    );
    ctx.quadraticCurveTo(512 + 20, mouthY + 11, 512, mouthY + 12);
    ctx.quadraticCurveTo(512 - 20, mouthY + 11, 512 - mouthHalfW + 2, mouthY + 2);
    ctx.closePath();
    ctx.fill();

    // Dark oral cavity behind silver grillz
    ctx.fillStyle = '#140605';
    ctx.beginPath();
    ctx.ellipse(512, mouthY + 3, mouthHalfW - 4, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Individual Silver / Platinum & Diamond Grillz Tooth Caps (8 visible teeth)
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

      // Iced-out diamond pavé glint facets inside each grill tooth
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(tx - 1.2, ty + 3.2, 1.4, 0, Math.PI * 2);
      ctx.arc(tx + 1.4, ty + 6.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp 4-point diamond star glint on front canine/incisor
    [498, 522].forEach((gx, idx) => {
      const gy = mouthY + (idx === 0 ? -1 : 3);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx - 5, gy);
      ctx.lineTo(gx + 5, gy);
      ctx.moveTo(gx, gy - 5);
      ctx.lineTo(gx, gy + 5);
      ctx.stroke();
    });
  } else {
    // Warm, confident open Pixar smile with clean ivory upper teeth & dark mouth cavity
    const smileW = 40;
    ctx.fillStyle = upperLipHex;
    ctx.beginPath();
    ctx.moveTo(512 - smileW, mouthY + 1);
    ctx.quadraticCurveTo(512 - 18, mouthY - 12, 512 - 6, mouthY - 10);
    ctx.quadraticCurveTo(512, mouthY - 7, 512 + 6, mouthY - 10);
    ctx.quadraticCurveTo(512 + 18, mouthY - 12, 512 + smileW, mouthY + 1);
    ctx.quadraticCurveTo(512 + 18, mouthY - 3, 512, mouthY - 4);
    ctx.quadraticCurveTo(512 - 18, mouthY - 3, 512 - smileW, mouthY + 1);
    ctx.closePath();
    ctx.fill();

    // Dark oral cavity
    ctx.fillStyle = '#240B09';
    ctx.beginPath();
    ctx.moveTo(512 - smileW + 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY - 3, 512 + smileW - 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY + 16, 512 - smileW + 2, mouthY + 1);
    ctx.closePath();
    ctx.fill();

    // Clean curved ivory-white upper teeth arch
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(512 - smileW + 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY - 3, 512 + smileW - 2, mouthY + 1);
    ctx.quadraticCurveTo(512, mouthY + 16, 512 - smileW + 2, mouthY + 1);
    ctx.clip();

    const teethGrad = ctx.createLinearGradient(512, mouthY - 2, 512, mouthY + 10);
    teethGrad.addColorStop(0, '#E8E4DF');
    teethGrad.addColorStop(0.35, '#FFFFFF');
    teethGrad.addColorStop(1, '#F3EFEA');
    ctx.fillStyle = teethGrad;
    ctx.beginPath();
    ctx.moveTo(512 - smileW + 4, mouthY - 1);
    ctx.quadraticCurveTo(512, mouthY - 3, 512 + smileW - 4, mouthY - 1);
    ctx.quadraticCurveTo(512, mouthY + 9.5, 512 - smileW + 4, mouthY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft warm lower lip
    ctx.fillStyle = lowerLipHex;
    ctx.beginPath();
    ctx.moveTo(512 - smileW + 3, mouthY + 2);
    ctx.bezierCurveTo(
      512 - 18,
      mouthY + 21,
      512 + 18,
      mouthY + 21,
      512 + smileW - 3,
      mouthY + 2
    );
    ctx.quadraticCurveTo(512 + 18, mouthY + 12, 512, mouthY + 13);
    ctx.quadraticCurveTo(512 - 18, mouthY + 12, 512 - smileW + 3, mouthY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 228, 210, 0.28)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(498, mouthY + 14.5);
    ctx.quadraticCurveTo(512, mouthY + 16.5, 526, mouthY + 14.5);
    ctx.stroke();
  }

  [-1, 1].forEach((side) => {
    ctx.fillStyle = 'rgba(25, 10, 5, 0.45)';
    ctx.beginPath();
    ctx.arc(512 + side * (mouthHalfW + 1), mouthY + 1.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 5b. Stylized Face & Jawline Dermal Ink Tattoos (when player hasTattoos)
  if (hasTattoos) {
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 20, 28, 0.76)';
    ctx.fillStyle = 'rgba(14, 20, 28, 0.72)';
    ctx.lineCap = 'round';

    // Temple / Cheekbone Lightning Bolt & Fine Script Under Left/Right Eye
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(418, 516);
    ctx.lineTo(426, 526);
    ctx.lineTo(419, 530);
    ctx.lineTo(427, 542);
    ctx.stroke();

    // Small Cheekbone Star / Diamond Ink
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

    // Sideburn / Temple Geometric Wing Script
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(392, 505);
    ctx.quadraticCurveTo(404, 518, 408, 545);
    ctx.moveTo(632, 505);
    ctx.quadraticCurveTo(620, 518, 616, 545);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Contoured Realistic Facial Hair
  if (
    facialHair === 'goatee' ||
    facialHair === 'beard' ||
    facialHair === 'mustache'
  ) {
    ctx.strokeStyle = '#15100D';
    ctx.lineWidth = 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(512 - mouthHalfW - 4, mouthY - 3);
    ctx.quadraticCurveTo(512 - 18, mouthY - 15, 512 - 3, mouthY - 11.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(512 + mouthHalfW + 4, mouthY - 3);
    ctx.quadraticCurveTo(512 + 18, mouthY - 15, 512 + 3, mouthY - 11.5);
    ctx.stroke();

    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.ellipse(512, mouthY + 21, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (facialHair === 'goatee') {
    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.moveTo(476, mouthY + 32);
    ctx.quadraticCurveTo(492, mouthY + 62, 512, mouthY + 64);
    ctx.quadraticCurveTo(532, mouthY + 62, 548, mouthY + 32);
    ctx.quadraticCurveTo(542, mouthY + 94, 512, mouthY + 96);
    ctx.quadraticCurveTo(482, mouthY + 94, 476, mouthY + 32);
    ctx.closePath();
    ctx.fill();
  } else if (facialHair === 'beard') {
    ctx.fillStyle = 'rgba(20, 15, 12, 0.94)';
    ctx.beginPath();
    ctx.moveTo(368, 468);
    ctx.quadraticCurveTo(388, 616, 462, mouthY + 38);
    ctx.quadraticCurveTo(488, mouthY + 58, 512, mouthY + 60);
    ctx.quadraticCurveTo(536, mouthY + 58, 562, mouthY + 38);
    ctx.quadraticCurveTo(636, 616, 656, 468);
    ctx.lineTo(672, 468);
    ctx.quadraticCurveTo(656, 652, 574, mouthY + 86);
    ctx.quadraticCurveTo(542, mouthY + 112, 512, mouthY + 114);
    ctx.quadraticCurveTo(482, mouthY + 112, 450, mouthY + 86);
    ctx.quadraticCurveTo(368, 652, 352, 468);
    ctx.closePath();
    ctx.fill();
  }

  if (hairStyle === 'waves_fade') {
    ctx.fillStyle = '#140F0C';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 342);
    ctx.quadraticCurveTo(650, 314, 512, 308);
    ctx.quadraticCurveTo(374, 314, 0, 342);
    ctx.closePath();
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  // 7. Paired 512x512 Anatomical Tangent Normal Map + Per-Zone Roughness Map
  const MS = 512;
  const hBuf = new Float32Array(MS * MS);
  const roughData = new Uint8Array(MS * MS * 4);

  for (let y = 0; y < MS; y++) {
    const uy = y * 2; // 0..1024 UV space
    for (let x = 0; x < MS; x++) {
      const ux = x * 2; // 0..1024 UV space
      const idx = y * MS + x;

      // Silky-smooth Pixar subsurface skin (no noisy micro-pore grit)
      let h = 0;
      let rough = 0.50;

      // Forehead T-zone & nose bridge subtle living sheen
      const dxC = ux - 512;
      const tZone =
        Math.exp(-(dxC * dxC) / (68 * 68) - Math.pow((uy - 415) / 85, 2)) +
        Math.exp(-(dxC * dxC) / (18 * 18) - Math.pow((uy - 535) / 52, 2));
      rough -= Math.min(0.22, tZone * 0.18);

      // Cheeks subtle natural gleam
      const malarL = Math.exp(-Math.pow((ux - 444) / 38, 2) - Math.pow((uy - 538) / 28, 2));
      const malarR = Math.exp(-Math.pow((ux - 580) / 38, 2) - Math.pow((uy - 538) / 28, 2));
      rough -= Math.min(0.14, (malarL + malarR) * 0.12);

      // Brow ridge & brow hair bump
      const browDist = Math.min(
        Math.pow((ux - 462) / 28, 2) + Math.pow((uy - 462) / 9, 2),
        Math.pow((ux - 562) / 28, 2) + Math.pow((uy - 462) / 9, 2)
      );
      if (browDist < 2.2) {
        const browW = Math.exp(-browDist * 1.4);
        h += browW * (0.45 + Math.sin(ux * 1.1) * 0.18);
        rough = THREE.MathUtils.lerp(rough, 0.78, browW);
      }

      // Eyelid crease & recessed socket concavity
      const orbDist = Math.min(
        Math.pow((ux - 462) / 28, 2) + Math.pow((uy - 486) / 17, 2),
        Math.pow((ux - 562) / 28, 2) + Math.pow((uy - 486) / 17, 2)
      );
      h -= Math.exp(-orbDist * 1.3) * 0.55;

      // Nasal dorsum ridge + alar crease
      const noseDist = Math.pow(dxC / 14, 2) + Math.pow((uy - 532) / 42, 2);
      h += Math.exp(-noseDist) * 0.55;

      // Philtrum vertical dip & nasolabial creases
      const philDist = Math.pow(dxC / 8, 2) + Math.pow((uy - 596) / 16, 2);
      h -= Math.exp(-philDist) * 0.35;

      // Hydrated glossy human lips + subtle vertical lip texture
      const lipDist = Math.pow(dxC / 36, 2) + Math.pow((uy - 627) / 14, 2);
      if (lipDist < 1.8) {
        const lipW = Math.exp(-lipDist * 1.4);
        const lipPart = Math.exp(-Math.pow((uy - 627) / 2.2, 2));
        h += lipW * (0.42 + Math.sin(ux * 0.8) * 0.08) - lipPart * 0.48;
        rough = THREE.MathUtils.lerp(rough, 0.22, lipW);
      }

      // Crown & temple hairline matte hair grain
      if (uy < 312 || (uy < 440 && Math.abs(dxC) > 138)) {
        const hairW = Math.exp(-Math.max(0, (uy - 300) / 36));
        h += Math.sin(ux * 0.9 + uy * 0.7) * 0.24 * hairW;
        rough = THREE.MathUtils.lerp(rough, 0.86, hairW);
      }

      // Stubble / beard bump & matte finish
      if (
        (facialHair === 'beard' && uy > 590 && Math.abs(dxC) < 165) ||
        (facialHair === 'goatee' && uy > 645 && Math.abs(dxC) < 42)
      ) {
        const stubbleHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const stubble = (stubbleHash - Math.floor(stubbleHash)) * 0.28;
        h += (stubble - 0.14) * 1.1;
        rough = Math.max(rough, 0.84);
      }

      hBuf[idx] = h;
      const rByte = Math.round(THREE.MathUtils.clamp(rough, 0.16, 0.95) * 255);
      const pIdx = idx * 4;
      roughData[pIdx] = rByte;
      roughData[pIdx + 1] = rByte;
      roughData[pIdx + 2] = rByte;
      roughData[pIdx + 3] = 255;
    }
  }

  const normalData = heightFieldToNormalBytes(hBuf, MS, MS, 0.95);
  const normalMap = new THREE.DataTexture(normalData, MS, MS, THREE.RGBAFormat);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, MS, MS, THREE.RGBAFormat);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

export function createHumanFaceTexture(
  skinHex: number,
  hairStyle: HumanHairStyle,
  facialHair: HumanFacialHair,
  playerNumber: number,
  maxAnisotropy: number = 4,
  options?: HumanFaceOptions
): THREE.CanvasTexture {
  return createHumanFaceMaps(
    skinHex,
    hairStyle,
    facialHair,
    playerNumber,
    maxAnisotropy,
    options
  ).map;
}

const cachedSockTex = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a ribbed knit football sock texture with crisp top folded-cuff stripes
 * so each sock can be sculpted as ONE continuous seamless LatheGeometry mesh.
 */
export function createFootballSockTexture(
  socksColor: string,
  accentColor: string,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const key = `${socksColor}_${accentColor}`;
  const existing = cachedSockTex.get(key);
  if (existing) return existing;

  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = socksColor;
  ctx.fillRect(0, 0, W, H);

  // Fine vertical ribbed knit lines
  for (let x = 0; x < W; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 2, H);
  }

  // Subtle folded top-cuff seam & crisp contrast hoop bands (UV v near top of Lathe)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(0, 56, W, 6);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 74, W, 24);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(0, 68, W, 4);
  ctx.fillRect(0, 100, W, 4);

  // Soft shading gradient near ankle & shin pad
  const knitShade = ctx.createLinearGradient(0, 0, 0, H);
  knitShade.addColorStop(0, 'rgba(255,255,255,0.06)');
  knitShade.addColorStop(0.5, 'rgba(0,0,0,0)');
  knitShade.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = knitShade;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  cachedSockTex.set(key, tex);
  return tex;
}

const cachedShortsTex = new Map<string, THREE.CanvasTexture>();

/**
 * Generates tailored football shorts weave texture with subtle waistband seam,
 * bottom hem stitching, and crisp thigh player number.
 */
export function createFootballShortsTexture(
  shortsColor: string,
  accentColor: string,
  playerNumber: number,
  maxAnisotropy: number = 4
): THREE.CanvasTexture {
  const key = `${shortsColor}_${accentColor}_${playerNumber}`;
  const existing = cachedShortsTex.get(key);
  if (existing) return existing;

  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = shortsColor;
  ctx.fillRect(0, 0, W, H);

  // Subtle athletic micro-mesh fabric weave
  for (let y = 0; y < H; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.032)';
    ctx.fillRect(0, y, W, 2);
  }

  // Contrast side piping & crisp hem trim stripe near bottom
  ctx.fillStyle = accentColor;
  ctx.fillRect(122, 24, 10, H - 56);
  ctx.fillRect(380, 24, 10, H - 56);
  ctx.fillRect(0, H - 24, W, 8);

  // Double-stitch hem seam line
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, H - 30);
  ctx.lineTo(W, H - 30);
  ctx.stroke();

  // Crisp player number printed cleanly on front thigh
  ctx.fillStyle = accentColor;
  ctx.font = '900 72px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(playerNumber), 256, H - 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cachedShortsTex.set(key, tex);
  return tex;
}


