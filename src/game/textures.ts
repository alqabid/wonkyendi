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


