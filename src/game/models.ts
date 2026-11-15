import * as THREE from 'three';
import {
  JerseyPreset,
  HumanHairStyle,
  HumanFacialHair,
} from './types';
import {
  createJerseyTexture,
  createHumanFaceTexture,
} from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyPoseGroup: THREE.Group;
  torso: THREE.Mesh;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  indicatorRing: THREE.Mesh;
  crownHalo: THREE.Group;
  jerseyMaterial: THREE.MeshPhysicalMaterial;
  shortsMaterial: THREE.MeshPhysicalMaterial;
  socksMaterial: THREE.MeshPhysicalMaterial;
}

export interface PlayerAppearanceOptions {
  hairStyle?: HumanHairStyle;
  facialHair?: HumanFacialHair;
  isKeeper?: boolean;
}

export interface TrophyPedestalRig {
  group: THREE.Group;
  cupGroup: THREE.Group;
  cupMaterial: THREE.MeshPhysicalMaterial;
}

export function createTrophyPedestalGroup(cupColorHex: number): TrophyPedestalRig {
  const group = new THREE.Group();

  // Carved Ghanaian Hardwood Stakes Table
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e28,
    roughness: 0.78,
    metalness: 0.05,
  });
  const clothMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b6b45,
    roughness: 0.75,
    sheen: 0.35,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5c445,
    roughness: 0.35,
    metalness: 0.65,
  });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 2.1), woodMat);
  tableTop.position.y = 0.88;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  const runnerCloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.13, 1.65), clothMat);
  runnerCloth.position.y = 0.89;
  group.add(runnerCloth);

  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.135, 0.25), goldTrimMat);
  goldBand.position.y = 0.892;
  group.add(goldBand);

  [
    [-0.55, -0.85],
    [0.55, -0.85],
    [-0.55, 0.85],
    [0.55, 0.85],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.88, 10), woodMat);
    leg.position.set(lx, 0.44, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Stacked GH₵ Stake Bundles on the table beside the Cup
  const cediBundleMat = new THREE.MeshStandardMaterial({
    color: 0x84a98c,
    roughness: 0.65,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xf5d08a,
    roughness: 0.5,
  });
  [
    [-0.25, 0.99, 0.48],
    [0.22, 0.99, 0.45],
    [-0.02, 1.07, 0.46],
    [0.18, 0.99, -0.48],
  ].forEach(([bx, by, bz]) => {
    const bundle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.16), cediBundleMat);
    bundle.position.set(bx, by, bz);
    bundle.castShadow = true;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 0.165), bandMat);
    strap.position.set(bx, by, bz);
    group.add(bundle, strap);
  });

  // Sculpted 3D Championship Trophy Cup
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0, 0.95, 0);

  const cupMaterial = new THREE.MeshPhysicalMaterial({
    color: cupColorHex,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 0.6,
  });

  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4 })
  );
  basePlinth.position.y = 0.07;
  cupGroup.add(basePlinth);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.28, 20), cupMaterial);
  stem.position.y = 0.28;
  stem.castShadow = true;
  cupGroup.add(stem);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.12, 0.38, 28), cupMaterial);
  bowl.position.y = 0.58;
  bowl.castShadow = true;
  cupGroup.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 12, 28), cupMaterial);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.77;
  cupGroup.add(rim);

  // Left & Right Trophy Handles
  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.022, 10, 20, Math.PI),
      cupMaterial
    );
    handle.position.set(side * 0.22, 0.58, 0);
    handle.rotation.z = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    cupGroup.add(handle);
  });

  group.add(cupGroup);

  return { group, cupGroup, cupMaterial };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Creates a single, seamless, clay-smooth 3D human head geometry by vertex-sculpting
 * a high-resolution SphereGeometry in place:
 * - Rotates UVs by +90deg around Y so u=0.5 is dead-center on the front face (-Z) and the seam is hidden at +Z.
 * - Smoothly tapers the temples, cheekbones, jawline, and rounded chin with zero primitive seams.
 */
function createSculptedHumanHeadGeometry(): THREE.BufferGeometry {
  const r = 0.242;
  const geo = new THREE.SphereGeometry(r, 48, 36);
  // Rotate +90deg around Y so u = 0.5 faces -Z (forward) and seam is at +Z (back of head)
  geo.rotateY(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // 1. Human head vertical proportion
    y *= 1.14;

    if (y > 0) {
      // Upper cranium & forehead: gentle temple taper
      const ht = Math.min(1, y / (r * 1.14));
      x *= 0.92 - 0.045 * ht;
      z *= 0.96;
    } else {
      // Lower face: cheekbone fullness into smooth jawline-to-chin taper (matching Reference Images 1-4)
      const t = Math.min(1, -y / (r * 1.14));
      const cheekBump = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.035;
      const jawTaper = 1 - 0.35 * Math.pow(t, 1.35) + cheekBump;
      x *= 0.92 * jawTaper;

      if (z < 0) {
        // Front face & rounded chin projection
        z = z * (0.95 - 0.13 * Math.pow(t, 1.5)) - 0.016 * Math.sin(t * Math.PI);
      } else {
        // Back of head / nape taper into neck
        z *= 0.95 * (1 - 0.35 * t);
      }
    }

    // Subtle flattening of the front facial plane so eyes & mouth sit naturally
    if (z < -0.1) {
      z *= 0.94;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts an anatomical 3D human upper-body torso (shoulders, trapezius slope,
 * pectoral chest contour, latissimus V-taper, narrow waist, and flared rounded jersey hem).
 * Rotated +90deg around Y in geometry space so u=0.5 is front (-Z), u=0/1 is back (+Z),
 * and the mesh rotation remains (0,0,0) for natural pitch/roll animation.
 */
function createSculptedHumanTorsoGeometry(): THREE.BufferGeometry {
  const height = 0.72;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(1, 1, height, 56, 36, false);
  // Align UV u=0.5 to front (-Z) and seam to back (+Z)
  geo.rotateY(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);

    // Normalized vertical height t in [0, 1] (0 = bottom jersey hem, 1 = neck collar base)
    const t = THREE.MathUtils.clamp((py + halfH) / height, 0, 1);
    const radialDist = Math.hypot(px, pz);

    // Handle top/bottom cap interior vertices smoothly so there are no flat tin-can lids
    if (radialDist < 0.999) {
      if (t > 0.5) {
        // Top cap: dome smoothly toward the neck base
        const capRatio = radialDist;
        const shoulderW = 0.125 + capRatio * 0.04;
        const shoulderD = 0.105 + capRatio * 0.03;
        const domeY = py + (1 - capRatio) * 0.035;
        pos.setXYZ(i, px * shoulderW, domeY, pz * shoulderD);
      } else {
        // Bottom cap: tuck slightly up inside the jersey hem
        const capRatio = radialDist;
        pos.setXYZ(i, px * 0.245 * capRatio, py + (1 - capRatio) * 0.02, pz * 0.155 * capRatio);
      }
      continue;
    }

    const nx = px / (radialDist || 1); // -1 (left) to +1 (right)
    const nz = pz / (radialDist || 1); // -1 (front) to +1 (back)

    // 1. Anatomical Width Profile W(t):
    //    t=0.00..0.15: Flared jersey hem over upper hips (W ~ 0.258)
    //    t=0.15..0.42: Lean footballer waist taper (W dips to 0.226 at t=0.30)
    //    t=0.42..0.80: Athletic latissimus & chest V-taper (W expands to 0.312 at t=0.76)
    //    t=0.80..1.00: Smooth human trapezius & deltoid shoulder slope into neck (W -> 0.145)
    let width = 0.25;
    if (t < 0.30) {
      const s = t / 0.30;
      width = 0.258 - 0.032 * Math.sin(s * (Math.PI / 2));
    } else if (t < 0.78) {
      const s = (t - 0.30) / 0.48;
      width = 0.226 + 0.088 * Math.pow(Math.sin(s * (Math.PI / 2)), 0.85);
    } else {
      const s = (t - 0.78) / 0.22;
      // Smooth rounded shoulder-to-neck slope (no flat boxy corner!)
      width = 0.314 - 0.172 * Math.pow(s, 1.55);
    }

    // 2. Anatomical Front/Back Depth Profile D(t):
    let depthFront = 0.162;
    let depthBack = 0.152;
    if (t < 0.32) {
      const s = t / 0.32;
      depthFront = 0.168 - 0.020 * Math.sin(s * (Math.PI / 2));
      depthBack = 0.160 - 0.018 * Math.sin(s * (Math.PI / 2));
    } else if (t < 0.80) {
      const s = (t - 0.32) / 0.48;
      // Pectoral chest projection on front (-Z) & upper back contour (+Z)
      const chestCurve = Math.sin(s * Math.PI);
      depthFront = 0.148 + 0.044 * chestCurve;
      depthBack = 0.142 + 0.032 * chestCurve;
    } else {
      const s = (t - 0.80) / 0.20;
      depthFront = 0.162 * (1 - 0.32 * Math.pow(s, 1.4));
      depthBack = 0.154 * (1 - 0.30 * Math.pow(s, 1.4));
    }

    // 3. Sculpted Pectoral Definition & Subtle Sternum Groove on Front Chest (-Z)
    let pecSculpt = 0;
    if (nz < -0.15 && t > 0.46 && t < 0.84) {
      const vt = (t - 0.46) / 0.38;
      const pecVertical = Math.sin(vt * Math.PI);
      // Two rounded pectoral mounds Left/Right with a soft center sternum dip
      const pecHorizontal = Math.sin(Math.min(1, Math.abs(nx) * 1.45) * Math.PI);
      pecSculpt = 0.016 * pecVertical * pecHorizontal * Math.abs(nz);
    }

    // 4. Rounded Bottom Jersey Hem Lip (t < 0.05) so the hem looks like soft fabric
    let hemRound = 1.0;
    if (t < 0.045) {
      const hs = t / 0.045;
      hemRound = 0.94 + 0.06 * Math.sin(hs * (Math.PI / 2));
    }

    // 5. Natural Shoulder Slope in Y at outer edges (t > 0.78)
    let yAdjust = py;
    if (t > 0.76) {
      const st = (t - 0.76) / 0.24;
      yAdjust -= Math.pow(Math.abs(nx), 1.4) * st * 0.048;
    }

    const finalX = nx * width * hemRound;
    const baseD = nz < 0 ? depthFront : depthBack;
    const finalZ = nz * (baseD + pecSculpt) * hemRound;

    pos.setXYZ(i, finalX, yAdjust, finalZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts an anatomical human pelvis & glutes shorts block with rounded hips
 * and athletic glute contour (zero flat cylinder edges).
 */
function createSculptedPelvisShortsGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.25, 36, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten vertically into a tailored hip/pelvis block
    y *= 0.62;
    // Slight hip taper at the very top (tucked under jersey) and wider across upper thighs
    const t = (y + 0.155) / 0.31; // 0 = bottom crotch/thighs, 1 = waist
    const hipCurve = 0.96 + 0.08 * Math.sin(t * Math.PI);
    x *= 1.02 * hipCurve;

    if (z > 0) {
      // Natural human glute fullness at the back (+Z)
      z *= 0.76 + 0.12 * Math.sin(t * Math.PI);
    } else {
      // Smooth flat-front athletic shorts profile (-Z)
      z *= 0.68;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a tailored thigh shorts leg that contours over the quadriceps
 * and flares slightly into a soft rounded fabric hem.
 */
function createSculptedThighShortsGeometry(): THREE.BufferGeometry {
  const height = 0.23;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.112, 0.118, height, 28, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1); // 0 = hem, 1 = hip top

    // Slight quadriceps forward fullness (-Z) and hamstring contour (+Z)
    const quadCurve = Math.sin(t * Math.PI) * 0.008;
    if (z < 0) z -= quadCurve;
    else z += quadCurve * 0.6;

    // Soft rounded hem lip at bottom
    if (t < 0.08) {
      const hs = t / 0.08;
      const hemScale = 0.95 + 0.05 * Math.sin(hs * (Math.PI / 2));
      x *= hemScale;
      z *= hemScale;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts an anatomical human lower leg / knee-high football sock with a
 * realistic gastrocnemius calf muscle curve on the back (+Z), sleek shin bone front (-Z),
 * and tapered Achilles/ankle.
 */
function createSculptedCalfSockGeometry(): THREE.BufferGeometry {
  const height = 0.25;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.086, 0.062, height, 28, 20, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // t = 0 at ankle, t = 1 at upper calf below knee
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);

    // Gastrocnemius calf muscle swell peaks around t = 0.65 on the back (+Z) and sides
    const calfSwell = Math.sin(Math.pow(t, 0.85) * Math.PI);
    x *= 0.96 + 0.10 * calfSwell;

    if (z > 0) {
      // Back calf belly curve
      z = z * (0.95 + 0.24 * calfSwell) + 0.012 * calfSwell;
    } else {
      // Front shin bone subtle forward curve
      z = z * (0.94 + 0.05 * calfSwell) - 0.004 * Math.sin(t * Math.PI);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a sleek, organic 3D moulded football boot / cleat (replacing boxy sole plates).
 */
function createSculptedBootGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.085, 32, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Elongate along Z (front of foot is -Z, heel is +Z)
    z *= 1.72;
    // Flatten sole at bottom (y < 0) and arch the instep on top (y > 0)
    if (y < 0) {
      y = Math.max(-0.042, y * 0.52);
    } else {
      // Instep arch slope toward the toe (-Z)
      const toeT = THREE.MathUtils.clamp((-z + 0.14) / 0.28, 0, 1);
      y *= 0.78 * (1 - 0.38 * Math.pow(toeT, 1.3));
    }

    // Anatomical foot width: wider at ball of foot, tapered at toe & heel
    const footT = THREE.MathUtils.clamp((-z + 0.14) / 0.28, 0, 1); // 0 = heel, 1 = toe tip
    const widthProfile = 0.82 + 0.22 * Math.sin(footT * Math.PI);
    x *= widthProfile;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts an anatomical human forearm that swells at the upper brachioradialis
 * below the elbow and tapers smoothly to an oval human wrist.
 */
function createSculptedForearmGeometry(): THREE.BufferGeometry {
  const height = 0.21;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.072, 0.052, height, 24, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // t = 0 at wrist, t = 1 at elbow
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const muscleSwell = Math.sin(Math.pow(t, 0.75) * Math.PI);
    x *= 0.96 + 0.12 * muscleSwell;
    z *= 1.02 + 0.10 * muscleSwell;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

let cachedSculptedHeadGeo: THREE.BufferGeometry | null = null;
let cachedSculptedTorsoGeo: THREE.BufferGeometry | null = null;
let cachedSculptedPelvisGeo: THREE.BufferGeometry | null = null;
let cachedSculptedThighGeo: THREE.BufferGeometry | null = null;
let cachedSculptedCalfGeo: THREE.BufferGeometry | null = null;
let cachedSculptedBootGeo: THREE.BufferGeometry | null = null;
let cachedSculptedForearmGeo: THREE.BufferGeometry | null = null;

function getSculptedHumanHeadGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedHeadGeo) cachedSculptedHeadGeo = createSculptedHumanHeadGeometry();
  return cachedSculptedHeadGeo;
}
function getSculptedHumanTorsoGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedTorsoGeo) cachedSculptedTorsoGeo = createSculptedHumanTorsoGeometry();
  return cachedSculptedTorsoGeo;
}
function getSculptedPelvisShortsGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedPelvisGeo) cachedSculptedPelvisGeo = createSculptedPelvisShortsGeometry();
  return cachedSculptedPelvisGeo;
}
function getSculptedThighShortsGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedThighGeo) cachedSculptedThighGeo = createSculptedThighShortsGeometry();
  return cachedSculptedThighGeo;
}
function getSculptedCalfSockGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedCalfGeo) cachedSculptedCalfGeo = createSculptedCalfSockGeometry();
  return cachedSculptedCalfGeo;
}
function getSculptedBootGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedBootGeo) cachedSculptedBootGeo = createSculptedBootGeometry();
  return cachedSculptedBootGeo;
}
function getSculptedForearmGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedForearmGeo) cachedSculptedForearmGeo = createSculptedForearmGeometry();
  return cachedSculptedForearmGeo;
}

/**
 * Builds a studio-sculpted 3D human footballer matching the 4 uploaded reference images:
 * - Seamless vertex-sculpted 3D head mesh with 1024px studio-painted face texture
 *   (lidded white-sclera eyes, eyebrows, temple fade, full lips, and goatee/beard/mustache)
 * - Anatomical vertex-sculpted 3D human torso (sloped trapezius & deltoid shoulders,
 *   pectoral chest contour, latissimus V-taper, narrow waist, and flared rounded jersey hem)
 * - Natural bent-elbow human arms with tapered muscular forearms and 5-finger sculpted hands
 *   (or padded black goalkeeper gloves)
 * - Sculpted pelvis & thigh shorts, rounded knees, muscular gastrocnemius calves, and moulded 3D boots
 */
export function createGhanaianPlayerMesh(
  preset: JerseyPreset,
  playerNumber: number,
  skinHex: number,
  isUserTeam: boolean,
  maxAnisotropy: number,
  shadowTex: THREE.CanvasTexture,
  options?: PlayerAppearanceOptions
): PlayerRig {
  const group = new THREE.Group();
  const bodyPoseGroup = new THREE.Group();
  group.add(bodyPoseGroup);

  const fallbackHairStyles: HumanHairStyle[] = [
    'short_curls_fade',
    'cornrows',
    'dreadlocks',
    'afro_fade',
    'waves_fade',
  ];
  const fallbackFacialHairs: HumanFacialHair[] = [
    'goatee',
    'clean',
    'beard',
    'mustache',
  ];

  const hairStyle: HumanHairStyle =
    options?.hairStyle ||
    fallbackHairStyles[Math.abs(playerNumber) % fallbackHairStyles.length];
  const facialHair: HumanFacialHair =
    options?.facialHair ||
    fallbackFacialHairs[Math.abs(playerNumber) % fallbackFacialHairs.length];
  const isKeeper = Boolean(options?.isKeeper || playerNumber === 1);

  // 1. Warm Subsurface Clay/Vinyl Human Skin Material (Reference Images 1-4 finish)
  const baseSkinColor = new THREE.Color(skinHex);
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor,
    roughness: 0.46,
    metalness: 0.02,
    sheen: 0.35,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xffd6b0),
    clearcoat: 0.07,
    clearcoatRoughness: 0.42,
  });

  // Studio-Painted 1024px Human Face Material (mapped onto the seamless sculpted head)
  const faceTex = createHumanFaceTexture(
    skinHex,
    hairStyle,
    facialHair,
    playerNumber,
    maxAnisotropy
  );
  const headFaceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.46,
    metalness: 0.02,
    sheen: 0.32,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffd6b0),
    clearcoat: 0.08,
    clearcoatRoughness: 0.38,
  });

  // Warm blush tint for sculpted 3D nose, lips, fingertips & inner ears
  const warmFlushMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0xb84a39), 0.2),
    roughness: 0.45,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.4,
  });

  // Sculpted dark textured hair material
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x181310,
    roughness: 0.72,
    metalness: 0.03,
    sheen: 0.22,
    sheenRoughness: 0.7,
  });

  // In-Game Jersey Material (preserves FTY, Green, White, Gold, Red kits)
  const jerseyTex = createJerseyTexture(preset, playerNumber, maxAnisotropy);
  const jerseyMaterial = new THREE.MeshPhysicalMaterial({
    map: jerseyTex,
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.72,
  });

  // Kit Shorts Material
  const shortsMaterial = new THREE.MeshPhysicalMaterial({
    color: preset.shortsColor,
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.36,
  });

  // Knee-High Football Socks Material
  const socksMaterial = new THREE.MeshPhysicalMaterial({
    color: preset.socksColor,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.32,
  });

  // Accent Trim Material (collar/sleeve/sock bands)
  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: preset.secondaryColor,
    roughness: 0.52,
    metalness: 0.08,
  });

  // Pro Moulded Football Boots (Clean White/Pearl for user squad like Reference Image 1, Dark/Gold for rival)
  const bootUpperMat = new THREE.MeshPhysicalMaterial({
    color: isUserTeam ? 0xf5f5f4 : 0x1c1917,
    roughness: 0.32,
    metalness: 0.08,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  });
  const bootStripeMat = new THREE.MeshStandardMaterial({
    color: isUserTeam ? 0x1c1917 : 0xf5c445,
    roughness: 0.38,
    metalness: 0.22,
  });

  // Padded Black Goalkeeper Gloves (matching Reference Image 3)
  const gkGloveMat = new THREE.MeshPhysicalMaterial({
    color: 0x18181b,
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.22,
  });

  // 1. Soft Radial Contact Shadow Plane at y = 0.02
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  // 2. Subtle Ground Ring Indicator
  const ringGeo = new THREE.RingGeometry(0.54, 0.66, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: isUserTeam ? 0xf5d08a : 0xe57373,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const indicatorRing = new THREE.Mesh(ringGeo, ringMat);
  indicatorRing.rotation.x = -Math.PI / 2;
  indicatorRing.position.y = 0.03;
  group.add(indicatorRing);

  // 3. Anatomical Vertex-Sculpted 3D Human Torso (sloped shoulders, chest, waist taper, flared hem)
  const torso = new THREE.Mesh(getSculptedHumanTorsoGeometry(), jerseyMaterial);
  torso.position.y = 1.06;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPoseGroup.add(torso);

  // Contoured Crew/V-Neck Collar Ring nestled at the top of the sculpted trapezius
  const collarOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.128, 0.022, 12, 28),
    preset.id === 'fty_free_the_youth'
      ? new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.58 })
      : accentTrimMat
  );
  collarOuter.rotation.x = Math.PI / 2 + 0.08;
  collarOuter.scale.set(1.04, 0.92, 1.0);
  collarOuter.position.set(0, 1.405, -0.005);
  bodyPoseGroup.add(collarOuter);

  // 4. Sculpted Anatomical Pelvis & Glutes Shorts Block
  const hips = new THREE.Mesh(getSculptedPelvisShortsGeometry(), shortsMaterial);
  hips.position.set(0, 0.685, 0.008);
  hips.castShadow = true;
  hips.receiveShadow = true;
  bodyPoseGroup.add(hips);

  // 5. Seamless Sculpted 3D Human Head & Neck Group (facing -Z forward)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);

  // Anatomical Human Neck with Trapezius Base Flare connecting collar to jaw
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.098, 0.122, 0.24, 24),
    skinMat
  );
  neckMesh.position.set(0, -0.215, 0.012);
  neckMesh.castShadow = true;
  headGroup.add(neckMesh);

  // Single Seamless Vertex-Sculpted Human Head with 1024px Studio Face Texture
  const headMesh = new THREE.Mesh(getSculptedHumanHeadGeometry(), headFaceMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Smooth Sculpted 3D Human Nose (single unified soft-blushed nose bridge & rounded tip)
  const noseMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.028, 0.028, 12, 16),
    warmFlushMat
  );
  noseMesh.position.set(0, -0.014, -0.224);
  noseMesh.rotation.x = 0.36;
  noseMesh.scale.set(1.08, 1.0, 0.92);
  noseMesh.castShadow = true;
  headGroup.add(noseMesh);

  // Left & Right Smooth Sculpted Human Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      warmFlushMat
    );
    ear.scale.set(0.45, 1.08, 0.78);
    ear.position.set(side * 0.218, -0.012, 0.005);
    ear.rotation.y = -side * 0.18;
    ear.castShadow = true;
    headGroup.add(ear);
  });

  // Subtle 3D Chin Beard Volume for 'beard' and 'goatee' so the chin has tactile depth from side angles
  if (facialHair === 'beard') {
    const chinBeardVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 20, 16),
      hairMat
    );
    chinBeardVol.scale.set(1.02, 0.52, 0.95);
    chinBeardVol.position.set(0, -0.215, -0.055);
    headGroup.add(chinBeardVol);
  } else if (facialHair === 'goatee') {
    const goateeVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 12),
      hairMat
    );
    goateeVol.scale.set(0.95, 0.55, 0.85);
    goateeVol.position.set(0, -0.228, -0.105);
    headGroup.add(goateeVol);
  }

  // 5 Cohesive 3D Hairstyles (short_curls_fade, cornrows, dreadlocks, afro_fade, waves_fade)
  if (hairStyle === 'short_curls_fade') {
    const crownBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 24, 18),
      hairMat
    );
    crownBase.scale.set(0.92, 0.65, 0.94);
    crownBase.position.set(0, 0.165, 0.005);
    crownBase.castShadow = true;
    headGroup.add(crownBase);

    const curlNodes: [number, number, number, number][] = [
      [0, 0.258, -0.075, 0.056],
      [-0.072, 0.25, -0.08, 0.054],
      [0.072, 0.25, -0.08, 0.054],
      [-0.13, 0.225, -0.045, 0.05],
      [0.13, 0.225, -0.045, 0.05],
      [0, 0.232, -0.14, 0.048],
      [-0.065, 0.226, -0.135, 0.046],
      [0.065, 0.226, -0.135, 0.046],
      [0, 0.268, 0.01, 0.06],
      [-0.08, 0.256, 0.005, 0.056],
      [0.08, 0.256, 0.005, 0.056],
      [-0.14, 0.22, 0.025, 0.05],
      [0.14, 0.22, 0.025, 0.05],
      [0, 0.255, 0.095, 0.058],
      [-0.08, 0.242, 0.09, 0.054],
      [0.08, 0.242, 0.09, 0.054],
      [0, 0.215, 0.155, 0.052],
    ];
    curlNodes.forEach(([cx, cy, cz, cr]) => {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 12), hairMat);
      curl.position.set(cx, cy, cz);
      curl.castShadow = true;
      headGroup.add(curl);
    });
  } else if (hairStyle === 'cornrows') {
    const rowOffsets = [-0.125, -0.075, -0.025, 0.025, 0.075, 0.125];
    rowOffsets.forEach((rx) => {
      const archDrop = Math.abs(rx) * 0.24;
      for (let seg = 0; seg < 8; seg++) {
        const t = seg / 7;
        const angle = -0.58 + t * 1.78;
        const radius = 0.246 - archDrop * 0.16;
        const by = Math.cos(angle) * radius + 0.032;
        const bz = Math.sin(angle) * radius + 0.008;
        const braidSeg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.02, 0.038, 6, 10),
          hairMat
        );
        braidSeg.position.set(rx * (1 - t * 0.14), by, bz);
        braidSeg.rotation.x = angle + Math.PI / 2;
        braidSeg.castShadow = true;
        headGroup.add(braidSeg);
      }

      const tail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.016, 0.1, 6, 10),
        hairMat
      );
      tail.position.set(rx * 0.82, -0.11, 0.205);
      tail.rotation.x = 0.2;
      tail.rotation.z = rx * 0.5;
      tail.castShadow = true;
      headGroup.add(tail);
    });
  } else if (hairStyle === 'dreadlocks') {
    const crownCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 18, 16),
      hairMat
    );
    crownCap.scale.set(0.88, 0.65, 0.94);
    crownCap.position.set(0, 0.155, 0.02);
    headGroup.add(crownCap);

    [-0.09, -0.03, 0.03, 0.09].forEach((lx) => {
      const topLoc = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.025, 0.15, 8, 10),
        hairMat
      );
      topLoc.rotation.x = Math.PI / 2 + 0.16;
      topLoc.position.set(lx, 0.245 - Math.abs(lx) * 0.18, -0.005);
      headGroup.add(topLoc);
    });

    const locSpecs: [number, number, number, number, number][] = [
      [-0.185, 0.01, 0.08, -0.3, 0.18],
      [-0.165, -0.02, 0.135, -0.24, 0.25],
      [-0.125, -0.03, 0.18, -0.16, 0.28],
      [-0.075, -0.04, 0.205, -0.09, 0.3],
      [-0.025, -0.04, 0.215, -0.03, 0.32],
      [0.025, -0.04, 0.215, 0.03, 0.32],
      [0.075, -0.04, 0.205, 0.09, 0.3],
      [0.125, -0.03, 0.18, 0.16, 0.28],
      [0.165, -0.02, 0.135, 0.24, 0.25],
      [0.185, 0.01, 0.08, 0.3, 0.18],
      [-0.145, 0.05, 0.145, -0.25, 0.22],
      [0.145, 0.05, 0.145, 0.25, 0.22],
    ];
    locSpecs.forEach(([lx, ly, lz, rotZ, rotX]) => {
      const loc = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.24, 8, 12),
        hairMat
      );
      loc.position.set(lx, ly, lz);
      loc.rotation.z = rotZ;
      loc.rotation.x = rotX;
      loc.castShadow = true;
      headGroup.add(loc);
    });
  } else if (hairStyle === 'afro_fade') {
    const afroCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.18, 0.16, 24),
      hairMat
    );
    afroCrown.scale.set(0.92, 1.0, 0.94);
    afroCrown.position.set(0, 0.215, 0.005);
    afroCrown.castShadow = true;
    headGroup.add(afroCrown);

    const afroTopDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 20, 16),
      hairMat
    );
    afroTopDome.scale.set(0.92, 0.55, 0.94);
    afroTopDome.position.set(0, 0.275, 0.005);
    headGroup.add(afroTopDome);

    const twistRings: [number, number, number][] = [
      [0, 0.325, -0.08],
      [-0.075, 0.315, -0.06],
      [0.075, 0.315, -0.06],
      [-0.115, 0.3, 0.01],
      [0.115, 0.3, 0.01],
      [0, 0.33, 0.02],
      [-0.07, 0.315, 0.08],
      [0.07, 0.315, 0.08],
    ];
    twistRings.forEach(([tx, ty, tz]) => {
      const twist = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 10, 10),
        hairMat
      );
      twist.position.set(tx, ty, tz);
      headGroup.add(twist);
    });
  } else {
    const wavesCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 24, 18),
      hairMat
    );
    wavesCrown.scale.set(0.92, 0.65, 0.95);
    wavesCrown.position.set(0, 0.155, 0.005);
    wavesCrown.castShadow = true;
    headGroup.add(wavesCrown);
  }

  bodyPoseGroup.add(headGroup);

  // 6. Anatomical Human Arms with Sloped Deltoid Shoulders, Natural Bent Elbows,
  //    Tapered Muscular Forearms & Sculpted 5-Finger Human Hands (or Padded GK Gloves)
  const buildArm = (side: number): THREE.Group => {
    const armGroup = new THREE.Group();
    // Tucked naturally into the sloped deltoid shoulder of the sculpted torso
    armGroup.position.set(side * 0.292, 1.315, 0.008);

    // Upper-arm natural human posture group (slight outward hang away from ribcage)
    const upperArmPose = new THREE.Group();
    upperArmPose.rotation.z = side * 0.1;
    armGroup.add(upperArmPose);

    // Sculpted Deltoid Shoulder Cap blending seamlessly into upper chest/shoulder slope
    const deltoidCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 20, 16),
      jerseyMaterial
    );
    deltoidCap.scale.set(0.95, 1.12, 0.96);
    deltoidCap.position.set(-side * 0.012, -0.018, 0);
    deltoidCap.castShadow = true;
    upperArmPose.add(deltoidCap);

    // Tapered Upper Arm Jersey Sleeve (bicep/triceps volume)
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.074, 0.20, 20),
      jerseyMaterial
    );
    sleeve.position.y = -0.115;
    sleeve.castShadow = true;
    upperArmPose.add(sleeve);

    // Contrast Sleeve Cuff Band
    const sleeveCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.074, 0.012, 10, 20),
      preset.id === 'fty_free_the_youth'
        ? new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 })
        : accentTrimMat
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.212;
    upperArmPose.add(sleeveCuff);

    // Articulated Elbow Joint & Forearm Group (bent forward ~18deg & slightly inward like a real human!)
    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(0, -0.215, 0);
    elbowGroup.rotation.x = -0.32;
    elbowGroup.rotation.z = -side * 0.08;

    const forearmMat = isKeeper ? jerseyMaterial : skinMat;

    // Smooth Elbow Joint Sphere (prevents any hinge gap)
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 14),
      forearmMat
    );
    elbowGroup.add(elbowJoint);

    // Vertex-Sculpted Muscular Human Forearm (swells below elbow, tapers to oval wrist)
    const forearm = new THREE.Mesh(getSculptedForearmGeometry(), forearmMat);
    forearm.position.y = -0.105;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    // Athletic Wrist Tape / GK Glove Wrist Strap
    const wristBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.053, 0.052, 0.028, 16),
      new THREE.MeshStandardMaterial({
        color: isKeeper ? 0x111111 : 0xfafaf9,
        roughness: 0.45,
      })
    );
    wristBand.position.y = -0.205;
    elbowGroup.add(wristBand);

    // Sculpted 3D Human Hand with Palm + 4 Curved Fingers + Opposable Thumb
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.248, -0.006);
    const activeHandMat = isKeeper ? gkGloveMat : skinMat;
    const scaleMult = isKeeper ? 1.18 : 1.0;

    // Contoured 3D Palm / Hand Back (oval human metacarpal profile, not a round ball)
    const palmMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.052 * scaleMult, 16, 16),
      activeHandMat
    );
    palmMesh.scale.set(0.76, 1.12, 0.96);
    palmMesh.castShadow = true;
    handGroup.add(palmMesh);

    // Opposable Sculpted Human Thumb on inner (-side) front edge
    const thumbMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.015 * scaleMult, 0.032 * scaleMult, 8, 10),
      isKeeper ? gkGloveMat : warmFlushMat
    );
    thumbMesh.position.set(-side * 0.034 * scaleMult, -0.004, -0.032 * scaleMult);
    thumbMesh.rotation.x = 0.55;
    thumbMesh.rotation.z = side * 0.35;
    handGroup.add(thumbMesh);

    // 4 Articulated Curved Fingers (Index, Middle, Ring, Pinky) curled in a natural athletic hand pose
    const fingerSpecs: [number, number, number][] = [
      [-0.027, 0.034, 0.0125],
      [-0.009, 0.038, 0.013],
      [0.009, 0.036, 0.0125],
      [0.026, 0.030, 0.0115],
    ];
    fingerSpecs.forEach(([fz, flen, frad]) => {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(frad * scaleMult, flen * scaleMult, 6, 8),
        activeHandMat
      );
      finger.position.set(side * 0.012 * scaleMult, -0.044 * scaleMult, fz * scaleMult);
      finger.rotation.z = -side * 0.48;
      finger.castShadow = true;
      handGroup.add(finger);
    });

    elbowGroup.add(handGroup);
    upperArmPose.add(elbowGroup);
    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPoseGroup.add(leftArm, rightArm);

  // 7. Anatomical Human Legs: Sculpted Thigh Shorts + Rounded Patella Knee +
  //    Muscular Gastrocnemius Calf Sock + Moulded 3D Football Boot
  const buildLeg = (side: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.132, 0.625, 0);

    // Smooth Hip Joint Sphere inside shorts so leg rotation never leaves a gap
    const hipJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.108, 16, 14),
      shortsMaterial
    );
    hipJoint.position.y = 0.01;
    legGroup.add(hipJoint);

    // Sculpted Thigh Shorts Leg with Quadriceps Contour & Soft Fabric Hem
    const shortLeg = new THREE.Mesh(
      getSculptedThighShortsGeometry(),
      shortsMaterial
    );
    shortLeg.position.y = -0.088;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    // Exposed Anatomical Human Knee & Patella (matching Reference Images 1, 2 & 4)
    const kneeShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.082, 0.115, 20),
      skinMat
    );
    kneeShaft.position.y = -0.235;
    kneeShaft.castShadow = true;
    legGroup.add(kneeShaft);

    // Sculpted Patella (Kneecap) Contour on Front (-Z)
    const patella = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 16, 14),
      warmFlushMat
    );
    patella.scale.set(0.95, 1.1, 0.68);
    patella.position.set(0, -0.232, -0.052);
    legGroup.add(patella);

    // Knee-High Pro Football Sock with Turnover Cuff, Contrast Hoop & Muscular Calf Curve
    const sockCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.083, 0.013, 10, 22),
      socksMaterial
    );
    sockCuff.rotation.x = Math.PI / 2;
    sockCuff.position.y = -0.288;
    legGroup.add(sockCuff);

    const sockHoop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.085, 0.024, 20),
      accentTrimMat
    );
    sockHoop.position.y = -0.318;
    legGroup.add(sockHoop);

    // Vertex-Sculpted Muscular Calf & Shin Sock
    const sockShin = new THREE.Mesh(getSculptedCalfSockGeometry(), socksMaterial);
    sockShin.position.y = -0.402;
    sockShin.castShadow = true;
    legGroup.add(sockShin);

    // Sleek Moulded 3D Football Boot / Cleat (zero BoxGeometry bricks)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.535, -0.042);

    const ankleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.068, 0.048, 18),
      bootUpperMat
    );
    ankleCollar.position.set(0, 0.036, 0.038);
    shoeGroup.add(ankleCollar);

    const bootBody = new THREE.Mesh(getSculptedBootGeometry(), bootUpperMat);
    bootBody.castShadow = true;
    bootBody.receiveShadow = true;
    shoeGroup.add(bootBody);

    // Sleek Instep Laces / Speed Stripes
    [-0.048, -0.02, 0.008].forEach((lz) => {
      const lace = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.006, 0.048, 6, 8),
        bootStripeMat
      );
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.046, lz);
      shoeGroup.add(lace);
    });

    // Conical Moulded Turf Studs
    [
      [-0.042, -0.105],
      [0.042, -0.105],
      [-0.045, -0.025],
      [0.045, -0.025],
      [-0.038, 0.075],
      [0.038, 0.075],
    ].forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.007, 0.018, 10),
        bootStripeMat
      );
      stud.position.set(sx, -0.05, sz);
      shoeGroup.add(stud);
    });

    legGroup.add(shoeGroup);
    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPoseGroup.add(leftLeg, rightLeg);

  // 8. Active Controlled Star Floating Warm Champagne Halo Ring
  const crownHalo = new THREE.Group();
  crownHalo.position.set(0, 2.18, 0);
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.028, 12, 28),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      metalness: 0.75,
      roughness: 0.2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4,
    })
  );
  crownRing.rotation.x = Math.PI / 2;
  crownHalo.add(crownRing);
  crownHalo.visible = false;
  group.add(crownHalo);

  return {
    group,
    bodyPoseGroup,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    indicatorRing,
    crownHalo,
    jerseyMaterial,
    shortsMaterial,
    socksMaterial,
  };
}

export interface GoalRig {
  group: THREE.Group;
  leftFlagMesh: THREE.Mesh;
  rightFlagMesh: THREE.Mesh;
  netMesh: THREE.Mesh;
  goalWidth: number;
  goalHeight: number;
  goalDepth: number;
}

export function createSingleGoalGroup(flagTexture: THREE.Texture): GoalRig {
  const group = new THREE.Group();
  const goalWidth = 5.6;
  const goalHeight = 2.35;
  const goalDepth = 1.65;

  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5f4,
    roughness: 0.35,
    metalness: 0.45,
  });

  const backStanchionMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.5,
    metalness: 0.4,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.85,
    metalness: 0.05,
  });

  const postGeo = new THREE.CylinderGeometry(0.075, 0.075, goalHeight, 16);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-goalWidth / 2, goalHeight / 2, 0);
  leftPost.castShadow = true;

  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(goalWidth / 2, goalHeight / 2, 0);
  rightPost.castShadow = true;

  const crossbarGeo = new THREE.CylinderGeometry(0.075, 0.075, goalWidth + 0.15, 16);
  const crossbar = new THREE.Mesh(crossbarGeo, postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, goalHeight, 0);
  crossbar.castShadow = true;

  [-goalWidth / 2, goalWidth / 2].forEach((xPos) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 12, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(xPos, 0.08, -0.05);
    tire.castShadow = true;
    group.add(tire);

    const backBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, goalDepth, 10),
      backStanchionMat
    );
    backBar.rotation.x = Math.PI / 2;
    backBar.position.set(xPos, 0.04, -goalDepth / 2);
    group.add(backBar);

    const diagLen = Math.hypot(goalHeight, goalDepth);
    const diagBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, diagLen, 10),
      backStanchionMat
    );
    diagBar.position.set(xPos, goalHeight / 2, -goalDepth / 2);
    diagBar.rotation.x = Math.atan2(goalDepth, goalHeight);
    group.add(diagBar);
  });

  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe7e5e4,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
  });
  const netGeo = new THREE.BoxGeometry(goalWidth, goalHeight, goalDepth, 20, 9, 7);
  const netMesh = new THREE.Mesh(netGeo, netMat);
  netMesh.position.set(0, goalHeight / 2, -goalDepth / 2 - 0.05);
  group.add(leftPost, rightPost, crossbar, netMesh);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.75 });
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTexture,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });

  const buildFlagPole = (xOffset: number): THREE.Mesh => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 4.2, 10), poleMat);
    pole.position.set(xOffset, 2.1, -0.3);
    pole.castShadow = true;
    group.add(pole);

    const flagGeo = new THREE.PlaneGeometry(1.45, 0.95, 14, 6);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(xOffset + 0.74, 3.65, -0.3);
    flagMesh.castShadow = true;
    group.add(flagMesh);
    return flagMesh;
  };

  const leftFlagMesh = buildFlagPole(-goalWidth / 2 - 0.9);
  const rightFlagMesh = buildFlagPole(goalWidth / 2 + 0.9);

  return {
    group,
    leftFlagMesh,
    rightFlagMesh,
    netMesh,
    goalWidth,
    goalHeight,
    goalDepth,
  };
}

export interface CrowdFan {
  group: THREE.Group;
  baseY: number;
  phase: number;
  flagPole?: THREE.Group;
}

export function createOutdoorGhanaEnvironment(
  scene: THREE.Scene,
  gutterTex: THREE.Texture,
  flagTex: THREE.Texture
): { crowdFans: CrowdFan[]; palmCanopies: THREE.Group[] } {
  const crowdFans: CrowdFan[] = [];
  const palmCanopies: THREE.Group[] = [];

  // 1. Natural Stone Gutters bordering the park
  const gutterMat = new THREE.MeshStandardMaterial({
    map: gutterTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const gutterChannelMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.65,
  });
  const woodPlankMat = new THREE.MeshStandardMaterial({
    color: 0x6b4c35,
    roughness: 0.85,
  });

  [-14.8, 14.8].forEach((xCenter) => {
    const gutterGroup = new THREE.Group();
    gutterGroup.position.set(xCenter, 0, 0);

    const innerCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 42), gutterMat);
    innerCurb.position.set(-Math.sign(xCenter) * 0.55, 0.12, 0);
    innerCurb.receiveShadow = true;
    innerCurb.castShadow = true;

    const outerCurb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.42, 42), gutterMat);
    outerCurb.position.set(Math.sign(xCenter) * 0.55, 0.16, 0);
    outerCurb.receiveShadow = true;
    outerCurb.castShadow = true;

    const channelFloor = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 42), gutterChannelMat);
    channelFloor.position.set(0, 0.02, 0);

    gutterGroup.add(innerCurb, outerCurb, channelFloor);

    [-9, 3, 12].forEach((zPos) => {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 1.8), woodPlankMat);
      bridge.position.set(0, 0.32, zPos);
      bridge.castShadow = true;
      bridge.receiveShadow = true;
      gutterGroup.add(bridge);
    });

    scene.add(gutterGroup);
  });

  const northGutter = new THREE.Group();
  northGutter.position.set(0, 0, -19.8);
  const nInner = new THREE.Mesh(new THREE.BoxGeometry(31, 0.34, 0.32), gutterMat);
  nInner.position.set(0, 0.12, 0.55);
  const nOuter = new THREE.Mesh(new THREE.BoxGeometry(31, 0.44, 0.35), gutterMat);
  nOuter.position.set(0, 0.17, -0.55);
  const nFloor = new THREE.Mesh(new THREE.BoxGeometry(31, 0.06, 0.85), gutterChannelMat);
  nFloor.position.set(0, 0.02, 0);
  northGutter.add(nInner, nOuter, nFloor);
  scene.add(northGutter);

  // 2. Soft Tactile PBR Coconut Palms & Mango Trees
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4332,
    roughness: 0.88,
  });
  const frondMat1 = new THREE.MeshPhysicalMaterial({
    color: 0x3b5e3c,
    roughness: 0.65,
    sheen: 0.25,
    side: THREE.DoubleSide,
  });
  const frondMat2 = new THREE.MeshPhysicalMaterial({
    color: 0x4a6f48,
    roughness: 0.68,
    sheen: 0.25,
    side: THREE.DoubleSide,
  });
  const coconutMat = new THREE.MeshStandardMaterial({
    color: 0x452c1e,
    roughness: 0.8,
  });

  const createPalmTree = (x: number, z: number, scale: number, leanAngle: number) => {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    palm.scale.setScalar(scale);

    let curY = 0;
    let curX = 0;
    for (let i = 0; i < 5; i++) {
      const segH = 1.15;
      const rBot = 0.28 - i * 0.032;
      const rTop = 0.25 - i * 0.032;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 12), trunkMat);
      const tilt = leanAngle * (i * 0.22);
      seg.position.set(curX + Math.sin(tilt) * (segH * 0.45), curY + segH * 0.5, 0);
      seg.rotation.z = -tilt;
      seg.castShadow = true;
      seg.receiveShadow = true;
      palm.add(seg);
      curX += Math.sin(tilt) * segH * 0.85;
      curY += Math.cos(tilt) * segH * 0.92;
    }

    const canopy = new THREE.Group();
    canopy.position.set(curX, curY, 0);

    for (let f = 0; f < 7; f++) {
      const angle = (f / 7) * Math.PI * 2;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = angle;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.06, 0.55),
        f % 2 === 0 ? frondMat1 : frondMat2
      );
      blade.position.set(1.1, -0.15, 0);
      blade.rotation.z = -0.32;
      blade.castShadow = true;
      frondGroup.add(blade);
      canopy.add(frondGroup);
    }

    for (let c = 0; c < 3; c++) {
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), coconutMat);
      const a = (c / 3) * Math.PI * 2;
      nut.position.set(Math.cos(a) * 0.2, -0.2, Math.sin(a) * 0.2);
      canopy.add(nut);
    }

    palm.add(canopy);
    palmCanopies.push(canopy);
    scene.add(palm);
  };

  const palmSpots: [number, number, number, number][] = [
    [-18.5, -22, 1.15, 0.25],
    [-12.0, -23.5, 1.05, -0.18],
    [12.5, -23.0, 1.1, 0.22],
    [18.8, -21.5, 1.2, -0.25],
    [-20.5, -10.0, 1.05, 0.2],
    [-21.0, 4.0, 1.15, 0.15],
    [20.5, -8.0, 1.1, -0.2],
    [21.0, 6.0, 1.0, -0.15],
  ];
  palmSpots.forEach(([x, z, s, lean]) => createPalmTree(x, z, s, lean));

  const createMangoTree = (x: number, z: number, scale: number) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.52, 2.8, 14), trunkMat);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    tree.add(trunk);

    const puffs: [number, number, number, number][] = [
      [0, 3.6, 0, 2.1],
      [-1.2, 3.2, 0.6, 1.55],
      [1.3, 3.3, -0.5, 1.6],
      [0.3, 4.4, 0.4, 1.5],
      [-0.6, 3.4, -1.1, 1.45],
    ];
    puffs.forEach(([px, py, pz, r], idx) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(r, 18, 18),
        idx % 2 === 0 ? frondMat1 : frondMat2
      );
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    scene.add(tree);
  };

  createMangoTree(-23, -17, 1.15);
  createMangoTree(23, -16, 1.2);
  createMangoTree(-24, -2, 1.05);
  createMangoTree(24, -1, 1.1);

  // 3. Soft Glowing Park Boulders & Warm Sunset Landscape Elements (matching Reference Image 2 atmosphere)
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6b5e53,
    roughness: 0.9,
  });
  const rockSpots: [number, number, number][] = [
    [-17.2, -16.5, 1.1],
    [17.5, -15.8, 1.25],
    [-17.8, 9.5, 0.95],
    [17.8, 10.2, 1.05],
  ];
  rockSpots.forEach(([rx, rz, rs]) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), rockMat);
    rock.scale.set(1.3, 0.65, 1.1);
    rock.position.set(rx, rs * 0.28, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  });

  // 4. Cheering Local Ghanaian Spectators along the park banks (human proportions & varied skin tones)
  const fanColors = [0x15803d, 0xf5c445, 0xdc2626, 0xf5f5f4, 0x1e293b];
  const fanSkins = [0xc68655, 0xa8693c, 0x8d522b, 0xb87647, 0x6e3b1e];
  const fanHairMat = new THREE.MeshPhysicalMaterial({
    color: 0x181310,
    roughness: 0.74,
  });
  const bannerFlagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });

  const fanLocations: [number, number, number][] = [
    [-16.6, -11.5, Math.PI / 2],
    [-16.6, -6.5, Math.PI / 2],
    [-16.6, -1.5, Math.PI / 2],
    [-16.6, 4.5, Math.PI / 2],
    [16.6, -11.0, -Math.PI / 2],
    [16.6, -5.5, -Math.PI / 2],
    [16.6, 0.5, -Math.PI / 2],
    [16.6, 6.0, -Math.PI / 2],
  ];

  fanLocations.forEach(([fx, fz, rotY], idx) => {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(fx, 0, fz);
    fanGroup.rotation.y = rotY;

    const fanSkinMat = new THREE.MeshPhysicalMaterial({
      color: fanSkins[idx % fanSkins.length],
      roughness: 0.5,
      sheen: 0.35,
    });
    const shirtMat = new THREE.MeshPhysicalMaterial({
      color: fanColors[idx % fanColors.length],
      roughness: 0.75,
      sheen: 0.3,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.82,
    });

    [-0.1, 0.1].forEach((lx) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.068, 0.72, 12),
        pantsMat
      );
      leg.position.set(lx, 0.36, 0);
      fanGroup.add(leg);
    });

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.62, 16),
      shirtMat
    );
    body.scale.set(1.04, 1.0, 0.8);
    body.position.y = 1.02;
    body.castShadow = true;
    fanGroup.add(body);

    [-0.27, 0.27].forEach((ax, aIdx) => {
      const arm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.36, 8, 10),
        fanSkinMat
      );
      arm.position.set(ax, 1.08 + (aIdx === 1 ? 0.12 : 0), 0.06);
      arm.rotation.z = aIdx === 1 ? -0.45 : 0.22;
      fanGroup.add(arm);
    });

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 18, 18),
      fanSkinMat
    );
    head.scale.set(0.94, 1.08, 0.96);
    head.position.y = 1.54;
    head.castShadow = true;

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.182, 16, 14),
      fanHairMat
    );
    hair.scale.set(0.98, 0.75, 0.98);
    hair.position.set(0, 1.63, -0.01);
    fanGroup.add(head, hair);

    let flagPole: THREE.Group | undefined;
    if (idx % 2 === 0) {
      flagPole = new THREE.Group();
      flagPole.position.set(0.28, 1.16, 0.1);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8),
        woodPlankMat
      );
      stick.position.y = 0.45;
      const miniFlag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.65, 0.42),
        bannerFlagMat
      );
      miniFlag.position.set(0.33, 0.82, 0);
      flagPole.add(stick, miniFlag);
      fanGroup.add(flagPole);
    }

    scene.add(fanGroup);
    crowdFans.push({
      group: fanGroup,
      baseY: 0,
      phase: idx * 1.1,
      flagPole,
    });
  });

  return { crowdFans, palmCanopies };
}
