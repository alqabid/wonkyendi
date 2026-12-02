import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  JerseyPreset,
  HumanHairStyle,
  HumanFacialHair,
} from './types';
import {
  createJerseyTexture,
  createHumanFaceMaps,
  createRealisticEyeTexture,
  createSkinMicroMaps,
  createHairCoilMaps,
  createTattooedSkinTexture,
  createFootballSockTexture,
  createFootballShortsTexture,
} from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyPoseGroup: THREE.Group;
  pelvisGroup: THREE.Group;
  spineGroup: THREE.Group;
  torso: THREE.Mesh;
  headGroup: THREE.Group;
  leftEye?: THREE.Mesh;
  rightEye?: THREE.Mesh;
  leftUpperLid?: THREE.Mesh;
  rightUpperLid?: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightAnkle: THREE.Group;
  indicatorRing: THREE.Mesh;
  crownHalo: THREE.Group;
  jerseyMaterial: THREE.MeshPhysicalMaterial;
  shortsMaterial: THREE.MeshPhysicalMaterial;
  socksMaterial: THREE.MeshPhysicalMaterial;
  applyKitStyle?: (preset: JerseyPreset) => void;
}

export interface PlayerAppearanceOptions {
  hairStyle?: HumanHairStyle;
  facialHair?: HumanFacialHair;
  isKeeper?: boolean;
  hasSunglasses?: boolean;
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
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
 * Creates a single, seamless, anatomically sculpted adult 3D human head geometry (72x56):
 * - Rotates UVs +90deg around Y so u=0.5 is dead-center front face (-Z), seam hidden at +Z.
 * - True adult cranial vault, temporal flatness, supraorbital brow overhang, deepened bilateral
 *   orbital eye pockets for real 3D glossy eyeballs & blinking eyelids, zygomatic cheekbones,
 *   gonial jaw corners, tapered mandible/mentum chin, sculpted nose & Cupid's bow lips.
 */
function createSculptedHumanHeadGeometry(hasGrin: boolean = false): THREE.BufferGeometry {
  const r = 0.126;
  const geo = new THREE.SphereGeometry(r, 72, 56);
  geo.rotateY(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Base Pixar-proportioned athletic cranial envelope
    y *= 1.08;
    x *= 0.87;
    z *= 0.94;

    if (y > 0.01) {
      // Forehead, slight temporal flatness & occipital cranium depth
      const ht = THREE.MathUtils.clamp((y - 0.01) / (r * 1.10), 0, 1);
      x *= 1.0 - 0.065 * ht;
      if (Math.abs(x) > 0.062 && z < 0.03) {
        const templeW = THREE.MathUtils.clamp((Math.abs(x) - 0.062) / 0.038, 0, 1);
        x -= Math.sign(x) * templeW * Math.sin(ht * Math.PI) * 0.0045;
      }
      if (z < 0) {
        z += Math.pow(ht, 1.32) * 0.018;
      } else {
        // Slightly fuller posterior occipital skull
        z += Math.sin(ht * Math.PI) * 0.005;
      }
    } else {
      // Mid-face to zygomatic cheekbones, grounded human gonial jaw angle & athletic chin
      const t = THREE.MathUtils.clamp((-y + 0.01) / (r * 1.10), 0, 1);
      const cheekHighlight = Math.exp(-Math.pow((t - 0.24) / 0.16, 2)) * 0.055;
      const gonialCorner =
        z > -0.05 && z < 0.025
          ? Math.exp(-Math.pow((t - 0.58) / 0.16, 2)) * 0.058
          : 0;
      const jawTaper = 1.0 - 0.30 * Math.pow(t, 1.46) + cheekHighlight + gonialCorner;
      x *= jawTaper;

      if (z < 0) {
        const chinProj = Math.exp(-Math.pow((t - 0.78) / 0.14, 2)) * 0.0155;
        const mentumCleft = Math.exp(-Math.pow((t - 0.65) / 0.08, 2)) * 0.0040;
        z = z * (0.96 - 0.18 * Math.pow(t, 1.45)) - chinProj + mentumCleft;
      } else {
        z *= 1.0 - 0.34 * t;
      }
    }

    // Sculpt authentic 3D facial landmarks on the front face (-Z)
    if (z < -0.022) {
      // 1. Supraorbital brow overhang & glabella bridge
      const browDistY = (y - 0.024) / 0.016;
      const browWidthFactor = Math.exp(-Math.pow(x / 0.054, 2));
      const browRidge = Math.exp(-browDistY * browDistY) * browWidthFactor * 0.010;
      z -= browRidge;

      // 2. Expressive bilateral orbital pockets aligned with Pixar-scale eyeballs
      const eyeSideX = (Math.abs(x) - 0.031) / 0.0195;
      const eyeDistY = (y - 0.013) / 0.0155;
      const eyeSocket =
        Math.exp(-(eyeSideX * eyeSideX + eyeDistY * eyeDistY)) * 0.0135;
      z += eyeSocket;

      // 3. Sculpted 3D nasal dorsum, soft rounded Pixar tip, columella & alar nostrils
      const noseX = x / 0.0135;
      const noseBridgeY = THREE.MathUtils.clamp((y + 0.022) / 0.038, 0, 1);
      const bridgeProfile =
        y > -0.027 && y < 0.022
          ? Math.pow(Math.sin(noseBridgeY * Math.PI * 0.66), 0.92) * 0.0195
          : 0;
      const noseCenter = Math.exp(-noseX * noseX) * bridgeProfile;

      const nostrilX = (Math.abs(x) - 0.0135) / 0.0072;
      const nostrilY = (y + 0.0195) / 0.0074;
      const nostrilFlare =
        Math.exp(-(nostrilX * nostrilX + nostrilY * nostrilY)) * 0.0068;
      z -= noseCenter + nostrilFlare;

      // Subtle philtrum dimple below nose septum
      const philX = x / 0.0075;
      const philY = (y + 0.033) / 0.008;
      z += Math.exp(-(philX * philX + philY * philY)) * 0.0024;

      // 4. Warm open-smile parted upper/lower lips & oral commissure dimples (y ≈ -0.0485)
      const upperLipX = x / (hasGrin ? 0.029 : 0.027);
      const upperLipY = (y + 0.0432) / 0.0065;
      const upperLipCrest =
        Math.exp(-(upperLipX * upperLipX + upperLipY * upperLipY)) * 0.0078;

      const partX = x / (hasGrin ? 0.027 : 0.025);
      const partY = (y + 0.0485) / 0.0044;
      const lipPart = Math.exp(-(partX * partX + partY * partY)) * 0.0072;

      const lowerLipX = x / (hasGrin ? 0.026 : 0.024);
      const lowerLipY = (y + 0.0548) / 0.0075;
      const lowerLipCushion =
        Math.exp(-(lowerLipX * lowerLipX + lowerLipY * lowerLipY)) * 0.0085;

      z -= upperLipCrest + lowerLipCushion - lipPart;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts an athletic human neck with subtle sternocleidomastoid muscle cords
 * and trapezius collar flare.
 */
function createSculptedHumanNeckGeometry(): THREE.BufferGeometry {
  const h = 0.148;
  const geo = new THREE.CylinderGeometry(0.050, 0.064, h, 26, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + h / 2) / h, 0, 1);

    // Solid athletic trapezius & clavicle flare into collar
    if (t < 0.45) {
      x *= 1.0 + Math.pow((0.45 - t) / 0.45, 1.4) * 0.18;
    }

    // Sternocleidomastoid V-cords on anterior/lateral neck & suprasternal hollow
    if (z < 0) {
      const chordDist = Math.abs(Math.abs(x) - (0.011 + (1 - t) * 0.016));
      const scmRidge = Math.exp(-Math.pow(chordDist / 0.011, 2)) * 0.0036;
      const throatHollow =
        t < 0.35 ? Math.exp(-Math.pow(x / 0.013, 2)) * (1 - t / 0.35) * 0.0042 : 0;
      z -= scmRidge - throatHollow;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted anatomical human ear pinna (helix rim, antihelix ridge & recessed concha bowl).
 */
function createSculptedHumanEarGeometry(side: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.029, 22, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.12;
    z *= 0.68;
    // Narrower toward bottom earlobe, slight sweep back along top
    const lobeT = THREE.MathUtils.clamp((y + 0.028) / 0.056, 0, 1);
    z += (lobeT - 0.45) * 0.005;
    if (lobeT < 0.3) z *= 0.78 + lobeT * 0.7;

    // Flatten medial face attaching to skull, carve hollow concha bowl on outer face
    if (side * x > 0) {
      const radial = Math.hypot(y * 0.85, (z + 0.002) * 1.15) / 0.022;
      const conchaPit = Math.exp(-Math.pow(radial / 0.52, 2)) * 0.0065;
      const helixRim = Math.exp(-Math.pow((radial - 0.86) / 0.22, 2)) * 0.0028;
      x = x * 0.34 - side * (conchaPit - helixRim);
    } else {
      x *= 0.22;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous bare upper-arm deltoid-to-bicep geometry used underneath sleeves & in sleeveless tank tops
 * so bare arms have zero cap/cylinder seams.
 */
function createSculptedBareUpperArmGeometry(): THREE.BufferGeometry {
  const height = 0.244;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.051, 0.042, height, 24, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);

    // Fit athletic deltoid swell & muscular bicep/tricep tapering cleanly to 0.042 elbow
    const deltoid = Math.exp(-Math.pow((t - 0.85) / 0.17, 2)) * 0.14;
    const bicep = Math.exp(-Math.pow((t - 0.50) / 0.24, 2)) * 0.09;
    x *= 0.97 + deltoid + bicep;
    z *= 0.97 + deltoid * 0.85 + bicep * 1.12;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Seamless LatheGeometry cloth short-sleeve with a soft shoulder dome and turned-in hem cuff
 * fitting naturally over a muscular athletic bicep without open-cylinder edges.
 */
function createSculptedUpperArmGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0475, -0.068), // Inner tucked cloth hem
    new THREE.Vector2(0.0575, -0.068), // Outer cuff edge
    new THREE.Vector2(0.0590, -0.058),
    new THREE.Vector2(0.0580, -0.030),
    new THREE.Vector2(0.0575, 0.0),
    new THREE.Vector2(0.0565, 0.032),
    new THREE.Vector2(0.0525, 0.056),
    new THREE.Vector2(0.0410, 0.072),
    new THREE.Vector2(0.0180, 0.080),
    new THREE.Vector2(0.0, 0.082),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * 0.98, y, z * 0.96);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a solid, fit athletic human footballer jersey torso (~0.52m height):
 * strong shoulders/chest, athletic core waist (not skinny), natural ribcage & back depth.
 * Rotated +90deg around Y so u=0.5 is front (-Z), u=0/1 is back (+Z).
 */
function createSculptedHumanTorsoGeometry(): THREE.BufferGeometry {
  const height = 0.52;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(1, 1, height, 56, 36, false);
  geo.rotateY(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);

    const t = THREE.MathUtils.clamp((py + halfH) / height, 0, 1);
    const radialDist = Math.hypot(px, pz);

    if (radialDist < 0.999) {
      if (t > 0.5) {
        const capRatio = radialDist;
        const shoulderW = 0.066 + capRatio * 0.020;
        const shoulderD = 0.062 + capRatio * 0.016;
        const domeY = py + (1 - capRatio) * 0.018;
        pos.setXYZ(i, px * shoulderW, domeY, pz * shoulderD);
      } else {
        const capRatio = radialDist;
        pos.setXYZ(i, px * 0.156 * capRatio, py + (1 - capRatio) * 0.012, pz * 0.106 * capRatio);
      }
      continue;
    }

    const nx = px / (radialDist || 1);
    const nz = pz / (radialDist || 1);

    // Fit Human Footballer Silhouette (solid weight & muscular frame):
    // t=0.0..0.28: hem over hips (0.156) -> strong athletic waist (0.144)
    // t=0.28..0.78: broad chest & lats (0.184)
    // t=0.78..1.00: strong trapezius slope into collar (0.066)
    let width = 0.156;
    if (t < 0.28) {
      const s = t / 0.28;
      width = 0.156 - 0.012 * Math.sin(s * (Math.PI / 2));
    } else if (t < 0.78) {
      const s = (t - 0.28) / 0.50;
      width = 0.144 + 0.040 * Math.pow(Math.sin(s * (Math.PI / 2)), 0.88);
    } else {
      const s = (t - 0.78) / 0.22;
      width = 0.184 - 0.118 * Math.pow(s, 1.50);
    }

    let depthFront = 0.106;
    let depthBack = 0.100;
    if (t < 0.30) {
      const s = t / 0.30;
      depthFront = 0.108 - 0.008 * Math.sin(s * (Math.PI / 2));
      depthBack = 0.102 - 0.006 * Math.sin(s * (Math.PI / 2));
    } else if (t < 0.80) {
      const s = (t - 0.30) / 0.50;
      const chestCurve = Math.sin(s * Math.PI);
      depthFront = 0.100 + 0.024 * chestCurve;
      depthBack = 0.096 + 0.018 * chestCurve;
    } else {
      const s = (t - 0.80) / 0.20;
      depthFront = 0.102 * (1 - 0.34 * Math.pow(s, 1.4));
      depthBack = 0.096 * (1 - 0.32 * Math.pow(s, 1.4));
    }

    let pecSculpt = 0;
    if (nz < -0.15 && t > 0.48 && t < 0.84) {
      const vt = (t - 0.48) / 0.36;
      const pecVertical = Math.sin(vt * Math.PI);
      const pecHorizontal = Math.sin(Math.min(1, Math.abs(nx) * 1.45) * Math.PI);
      pecSculpt = 0.010 * pecVertical * pecHorizontal * Math.abs(nz);
    }
    const drapeRipple =
      t < 0.58 ? Math.sin(nx * 14 + t * 5) * (1 - t / 0.58) * 0.0020 : 0;

    let hemRound = 1.0;
    if (t < 0.045) {
      const hs = t / 0.045;
      hemRound = 0.96 + 0.04 * Math.sin(hs * (Math.PI / 2));
    }

    let yAdjust = py;
    if (t > 0.78) {
      const st = (t - 0.78) / 0.22;
      yAdjust -= Math.pow(Math.abs(nx), 1.35) * st * 0.036;
    }

    const finalX = nx * width * hemRound;
    const baseD = nz < 0 ? depthFront : depthBack;
    const finalZ = nz * (baseD + pecSculpt + drapeRipple) * hemRound;

    pos.setXYZ(i, finalX, yAdjust, finalZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a solid athletic football shorts pelvis (healthy hip width, athletic glutes).
 */
function createSculptedPelvisShortsGeometry(): THREE.BufferGeometry {
  const h = 0.148;
  const halfH = h / 2;
  const geo = new THREE.CylinderGeometry(0.156, 0.166, h, 36, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / h, 0, 1);

    const hipCurve = 1.0 + 0.045 * Math.sin(t * Math.PI);
    x *= 1.0 * hipCurve;
    if (z > 0) {
      z *= 0.76 + 0.08 * Math.sin(t * Math.PI);
    } else {
      z *= 0.69;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a fit, muscular upper thigh in football shorts with rounded hip crown.
 */
function createSculptedThighShortsGeometry(): THREE.BufferGeometry {
  const height = 0.228;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.078, 0.089, height, 30, 18, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);

    if (t > 0.92) {
      const ht = (t - 0.92) / 0.08;
      const dome = Math.cos(ht * Math.PI * 0.35);
      x *= 0.85 + 0.15 * dome;
      z *= 0.85 + 0.15 * dome;
      y += Math.sin(ht * Math.PI * 0.5) * 0.012;
    }

    const quadCurve = Math.sin(t * Math.PI) * 0.0060;
    if (z < 0) z -= quadCurve;
    else z += quadCurve * 0.60;
    z *= 0.99;

    if (t < 0.07) {
      const hs = t / 0.07;
      const hemScale = 0.96 + 0.04 * Math.sin(hs * (Math.PI / 2));
      x *= hemScale;
      z *= hemScale;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a strong, fit human lower thigh tapering cleanly into the knee (0.053m).
 */
function createSculptedLowerThighGeometry(): THREE.BufferGeometry {
  const height = 0.218;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.070, 0.053, height, 26, 14, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const quadSwell = Math.sin(t * Math.PI) * 0.0068;
    if (z < 0) z -= quadSwell;
    x *= 0.97 + 0.05 * Math.sin(t * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single continuous LatheGeometry football sock & muscular lower leg spanning from ankle (y=-0.392)
 * up through full gastrocnemius calf + anterior shin-guard contour to a smooth folded cuff (y=-0.028).
 */
function createSculptedCalfSockGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 28;
  const yMin = -0.392;
  const yMax = -0.028;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = 0.036;
    let y = yMin + t * (yMax - yMin);

    if (t < 0.86) {
      // Fit ankle (0.0365) -> athletic muscular calf (0.0555)
      const lt = t / 0.86;
      r = 0.0365 + 0.019 * Math.pow(lt, 0.70);
    } else if (t < 0.90) {
      const ct = (t - 0.86) / 0.04;
      r = 0.0555 + 0.003 * Math.sin(ct * Math.PI * 0.5);
    } else if (t < 0.96) {
      r = 0.0585;
    } else {
      const lipT = (t - 0.96) / 0.04;
      r = 0.0585 - 0.008 * lipT;
      y = yMax - lipT * 0.006;
    }

    pts.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(pts, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const hT = THREE.MathUtils.clamp((y - yMin) / (yMax - yMin), 0, 1);

    if (hT < 0.87) {
      const calfBell = Math.sin(Math.pow(hT / 0.87, 0.92) * Math.PI);
      x *= 0.96 + 0.14 * calfBell;
      if (z > 0) {
        // Athletic gastrocnemius calf fullness (+Z)
        z = z * (0.95 + 0.28 * calfBell) + 0.0135 * calfBell;
      } else {
        const shinGuard =
          hT > 0.20 && hT < 0.78 && Math.abs(x) < 0.028
            ? Math.sin(((hT - 0.20) / 0.58) * Math.PI) * 0.0052
            : 0;
        z = z * (0.95 + 0.05 * calfBell) - shinGuard;
      }
    } else {
      x *= 0.98;
      z *= 0.99;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a sleek, low-profile modern 3D football boot / cleat.
 */
function createSculptedBootGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.062, 32, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    z *= 2.02;
    if (y < 0) {
      y = Math.max(-0.029, y * 0.46);
    } else {
      const toeT = THREE.MathUtils.clamp((-z + 0.122) / 0.245, 0, 1);
      y *= 0.68 * (1 - 0.46 * Math.pow(toeT, 1.28));
    }

    const footT = THREE.MathUtils.clamp((-z + 0.122) / 0.245, 0, 1);
    const widthProfile = 0.74 + 0.16 * Math.sin(footT * Math.PI);
    x *= widthProfile;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpts a fit, muscular human forearm tapering cleanly from elbow (0.042) to wrist (0.0295).
 */
function createSculptedForearmGeometry(): THREE.BufferGeometry {
  const height = 0.22;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.042, 0.0295, height, 24, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const muscleSwell = Math.sin(Math.pow(t, 0.72) * Math.PI);
    x *= 0.96 + 0.14 * muscleSwell;
    z *= 0.99 + 0.11 * muscleSwell;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

let cachedSculptedHeadGeo: THREE.BufferGeometry | null = null;
let cachedSculptedGrinHeadGeo: THREE.BufferGeometry | null = null;
let cachedSculptedNeckGeo: THREE.BufferGeometry | null = null;
let cachedSculptedEarLeftGeo: THREE.BufferGeometry | null = null;
let cachedSculptedEarRightGeo: THREE.BufferGeometry | null = null;
let cachedSculptedBareUpperArmGeo: THREE.BufferGeometry | null = null;
let cachedSculptedUpperArmGeo: THREE.BufferGeometry | null = null;
let cachedSculptedTorsoGeo: THREE.BufferGeometry | null = null;
let cachedSculptedPelvisGeo: THREE.BufferGeometry | null = null;
let cachedSculptedThighGeo: THREE.BufferGeometry | null = null;
let cachedSculptedLowerThighGeo: THREE.BufferGeometry | null = null;
let cachedSculptedCalfGeo: THREE.BufferGeometry | null = null;
let cachedSculptedBootGeo: THREE.BufferGeometry | null = null;
let cachedSculptedForearmGeo: THREE.BufferGeometry | null = null;

function getSculptedHumanHeadGeometry(hasGrin: boolean = false): THREE.BufferGeometry {
  if (hasGrin) {
    if (!cachedSculptedGrinHeadGeo) {
      cachedSculptedGrinHeadGeo = createSculptedHumanHeadGeometry(true);
    }
    return cachedSculptedGrinHeadGeo;
  }
  if (!cachedSculptedHeadGeo) cachedSculptedHeadGeo = createSculptedHumanHeadGeometry(false);
  return cachedSculptedHeadGeo;
}
function getSculptedHumanNeckGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedNeckGeo) cachedSculptedNeckGeo = createSculptedHumanNeckGeometry();
  return cachedSculptedNeckGeo;
}
function getSculptedHumanEarGeometry(side: number): THREE.BufferGeometry {
  if (side < 0) {
    if (!cachedSculptedEarLeftGeo) cachedSculptedEarLeftGeo = createSculptedHumanEarGeometry(-1);
    return cachedSculptedEarLeftGeo;
  }
  if (!cachedSculptedEarRightGeo) cachedSculptedEarRightGeo = createSculptedHumanEarGeometry(1);
  return cachedSculptedEarRightGeo;
}
function getSculptedBareUpperArmGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedBareUpperArmGeo) {
    cachedSculptedBareUpperArmGeo = createSculptedBareUpperArmGeometry();
  }
  return cachedSculptedBareUpperArmGeo;
}
function getSculptedUpperArmGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedUpperArmGeo) cachedSculptedUpperArmGeo = createSculptedUpperArmGeometry();
  return cachedSculptedUpperArmGeo;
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
function getSculptedLowerThighGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedLowerThighGeo) cachedSculptedLowerThighGeo = createSculptedLowerThighGeometry();
  return cachedSculptedLowerThighGeo;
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
 * Generates an organic vertex-displaced coil crown geometry matching natural Afro curls
 * or high-top sponge twist contours without bubble spheres.
 */
function createOrganicCoilCrownGeometry(isHighTop: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Contoured base crown cap
  const baseGeo = new THREE.SphereGeometry(0.102, 28, 20);
  const pos = baseGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (isHighTop) {
      x *= 0.88;
      z *= 0.92;
      y = y > 0.015 ? 0.015 + Math.pow((y - 0.015) / 0.089, 0.72) * 0.068 : y * 0.62;
      if (y > 0.064) y = 0.064 + (y - 0.064) * 0.35;
    } else {
      x *= 0.88;
      y *= 0.64;
      z *= 0.93;
    }
    pos.setXYZ(i, x, y, z);
  }
  baseGeo.computeVertexNormals();
  parts.push(baseGeo);

  // Clustered 3D sculpted curl puffs across the upper crown (Pixar curly crop / fade)
  const puffCount = isHighTop ? 78 : 66;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < puffCount; i++) {
    const t = (i + 0.5) / puffCount;
    const phi = Math.acos(1 - t * (isHighTop ? 0.78 : 0.66));
    const theta = i * goldenAngle;

    const sx = Math.sin(phi) * Math.cos(theta);
    const sy = Math.cos(phi);
    const sz = Math.sin(phi) * Math.sin(theta);

    const puffR = (isHighTop ? 0.020 : 0.018) + ((i * 7) % 5) * 0.0022;
    const puff = new THREE.SphereGeometry(puffR, 10, 8);
    const px = sx * (isHighTop ? 0.088 : 0.087);
    const py = sy * (isHighTop ? 0.072 : 0.060) + (isHighTop ? 0.014 : 0.004);
    const pz = sz * (isHighTop ? 0.092 : 0.091);

    puff.scale(
      0.92 + ((i * 3) % 4) * 0.08,
      0.86 + ((i * 5) % 3) * 0.1,
      0.92 + ((i * 7) % 4) * 0.08
    );
    puff.translate(px, py, pz);
    parts.push(puff);
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged || baseGeo;
}

let cachedCropCoilGeo: THREE.BufferGeometry | null = null;
let cachedHighTopCoilGeo: THREE.BufferGeometry | null = null;
function getCropCoilGeometry(): THREE.BufferGeometry {
  if (!cachedCropCoilGeo) cachedCropCoilGeo = createOrganicCoilCrownGeometry(false);
  return cachedCropCoilGeo;
}
function getHighTopCoilGeometry(): THREE.BufferGeometry {
  if (!cachedHighTopCoilGeo) cachedHighTopCoilGeo = createOrganicCoilCrownGeometry(true);
  return cachedHighTopCoilGeo;
}

/**
 * Builds an anatomically proportioned, articulated 3D human footballer (~1.83m tall):
 * - True adult head-to-body ratio (~1:6.5) with vertex-sculpted brow ridge, recessed eye sockets,
 *   cheekbones, tapered mandible jaw, and integrated 3D nose & nostrils (zero cartoon pill nose).
 * - Matte-natural human skin PBR finish (roughness 0.56, subtle subsurface sheen).
 * - Full skeletal hierarchy: pelvisGroup -> spineGroup -> headGroup / shoulders -> elbows,
 *   and hips -> knees -> ankles for authentic human running, kicking, sliding & celebration control.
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
  const hasSunglasses = Boolean(options?.hasSunglasses);
  const hasDiamondGrillz = Boolean(options?.hasDiamondGrillz);
  const hasTattoos = Boolean(options?.hasTattoos);

  // 1. Silky Pixar Subsurface Skin PBR Materials (warm hemoglobin sheen, zero gritty micro-pore noise)
  const skinMicroMaps = createSkinMicroMaps(maxAnisotropy);
  const baseSkinColor = new THREE.Color(skinHex);
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor,
    normalMap: skinMicroMaps.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffb28a),
    clearcoat: 0.05,
    clearcoatRoughness: 0.45,
  });

  const tattooSkinMat = hasTattoos
    ? new THREE.MeshPhysicalMaterial({
        map: createTattooedSkinTexture(skinHex, maxAnisotropy),
        normalMap: skinMicroMaps.normalMap,
        normalScale: new THREE.Vector2(0.08, 0.08),
        roughness: 0.48,
        metalness: 0.0,
        sheen: 0.38,
        sheenRoughness: 0.56,
        sheenColor: new THREE.Color(0xffb28a),
        clearcoat: 0.05,
        clearcoatRoughness: 0.45,
      })
    : skinMat;

  // High-Detail 1024px Pixar Face Material with Smooth Anatomical Normal Map & Per-Zone Roughness Map
  const faceMaps = createHumanFaceMaps(
    skinHex,
    hairStyle,
    facialHair,
    playerNumber,
    maxAnisotropy,
    {
      hasDiamondGrillz,
      hasTattoos,
    }
  );
  const headFaceMat = new THREE.MeshPhysicalMaterial({
    map: faceMaps.map,
    normalMap: faceMaps.normalMap,
    normalScale: new THREE.Vector2(0.30, 0.30),
    roughnessMap: faceMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffb28a),
    clearcoat: 0.06,
    clearcoatRoughness: 0.44,
  });

  // Subtle shaded skin tone for inner ear concha & palms
  const warmFlushMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0x522518), 0.16),
    normalMap: skinMicroMaps.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.24,
    sheenColor: new THREE.Color(0xffa982),
  });

  // Matte Eyelid Skin + Natural Lash Line Tone
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0x281209), 0.18),
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.24,
    sheenColor: new THREE.Color(0xffb58a),
  });
  const lashRimMat = new THREE.MeshStandardMaterial({
    color: 0x120b07,
    roughness: 0.78,
  });

  // Glossy Wet Human Eyeball Material (corneal tear-film clearcoat)
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: createRealisticEyeTexture(maxAnisotropy),
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.4,
    envMapIntensity: 1.35,
  });

  // Coil-Textured Natural Espresso Hair Material (soft velvety sheen, never shiny plastic)
  const hairCoilMaps = createHairCoilMaps(maxAnisotropy);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairCoilMaps.map,
    normalMap: hairCoilMaps.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.01,
    sheen: 0.22,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0x6e4730),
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

  // Kit Shorts Material (woven fabric + thigh number on printed shorts leg)
  const shortsPelvisMat = new THREE.MeshPhysicalMaterial({
    color: preset.shortsColor,
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.36,
  });

  const shortsMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: createFootballShortsTexture(
      preset.shortsColor,
      preset.secondaryColor,
      playerNumber,
      maxAnisotropy
    ),
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.36,
  });

  // Knee-High Football Socks Material (ribbed knit + contrast cuff hoop texture)
  const socksMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: createFootballSockTexture(
      preset.socksColor,
      preset.secondaryColor,
      maxAnisotropy
    ),
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.32,
  });

  const ankleSockMat = new THREE.MeshPhysicalMaterial({
    color: preset.socksColor,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.32,
  });

  // Accent Trim Material (collar/sleeve bands)
  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: preset.secondaryColor,
    roughness: 0.52,
    metalness: 0.08,
  });

  // Pro Moulded Two-Tone Football Boots (Vibrant Coral-Orange for user squad, Sleek Obsidian/Gold for rival)
  const bootUpperMat = new THREE.MeshPhysicalMaterial({
    color: isUserTeam ? 0xff6b2b : 0x1e293b,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.55,
    clearcoatRoughness: 0.20,
  });
  const bootHeelMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c1917,
    roughness: 0.36,
    metalness: 0.08,
    clearcoat: 0.35,
  });
  const bootStripeMat = new THREE.MeshStandardMaterial({
    color: isUserTeam ? 0x1c1917 : 0xf5c445,
    roughness: 0.36,
    metalness: 0.20,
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

  // 3. Articulated Pelvis & Spine Hierarchy (Pelvis at hip height y = 0.92m, Spine at waist y = 0.05m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.92, 0);
  bodyPoseGroup.add(pelvisGroup);

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.05, 0);
  pelvisGroup.add(spineGroup);

  // Sculpted Anatomical Pelvis & Shorts Waistband
  const hips = new THREE.Mesh(getSculptedPelvisShortsGeometry(), shortsPelvisMat);
  hips.position.set(0, -0.008, 0.002);
  hips.castShadow = true;
  hips.receiveShadow = true;
  pelvisGroup.add(hips);

  // Tailored Athletic Human Torso inside spineGroup
  const torso = new THREE.Mesh(getSculptedHumanTorsoGeometry(), jerseyMaterial);
  torso.position.y = 0.248;
  torso.castShadow = true;
  torso.receiveShadow = true;
  spineGroup.add(torso);

  const blackCollarMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.58,
  });
  const rastaRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.5,
  });
  const rastaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.48,
  });
  const rastaGreenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.5,
  });

  // Contoured Crew Collar Ring nestled cleanly at the top of the strong athletic trapezius
  const collarOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.073, 0.011, 12, 28),
    preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
  );
  collarOuter.rotation.x = Math.PI / 2 + 0.08;
  collarOuter.scale.set(1.06, 0.92, 1.0);
  collarOuter.position.set(0, 0.506, -0.003);
  spineGroup.add(collarOuter);

  // Rasta Striped Tank-Top Neck Trim
  const tankCollarGroup = new THREE.Group();
  tankCollarGroup.position.set(0, 0.504, -0.004);
  tankCollarGroup.rotation.x = Math.PI / 2 + 0.08;
  tankCollarGroup.scale.set(1.08, 0.94, 1.0);
  [
    { r: 0.071, t: 0.007, mat: rastaRedMat, zOff: -0.003 },
    { r: 0.079, t: 0.007, mat: rastaGoldMat, zOff: 0 },
    { r: 0.087, t: 0.007, mat: rastaGreenMat, zOff: 0.003 },
  ].forEach((band) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(band.r, band.t, 10, 28),
      band.mat
    );
    ring.position.z = band.zOff;
    tankCollarGroup.add(ring);
  });
  tankCollarGroup.visible = false;
  spineGroup.add(tankCollarGroup);

  // 4. Expressive Pixar-Proportioned Neck & Head Group (~1:5.8 stylized animated head-to-body ratio)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.578, 0.004);

  // Sculpted Athletic Human Neck bridging collar smoothly into mandible & clavicle
  const neckMesh = new THREE.Mesh(
    getSculptedHumanNeckGeometry(),
    hasTattoos ? tattooSkinMat : skinMat
  );
  neckMesh.position.set(0, -0.024, 0.004);
  neckMesh.castShadow = true;
  headGroup.add(neckMesh);

  // Cranial Center scaled to expressive Pixar animated ratio (1.12)
  const skullCenter = new THREE.Group();
  skullCenter.position.set(0, 0.122, -0.004);
  skullCenter.scale.setScalar(1.12);
  headGroup.add(skullCenter);

  // Single Seamless Sculpted Human Head
  const headMesh = new THREE.Mesh(
    getSculptedHumanHeadGeometry(hasDiamondGrillz),
    headFaceMat
  );
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  skullCenter.add(headMesh);

  // Expressive Pixar Eyeballs + Rotating Upper Eyelids + 3D Sculpted Eyebrows
  const eyeballGeo = new THREE.SphereGeometry(0.0178, 28, 22);
  eyeballGeo.rotateY(Math.PI / 2); // aligns texture center forward toward -Z
  const upperLidGeo = new THREE.SphereGeometry(
    0.0188,
    24,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.48
  );
  const lowerLidGeo = new THREE.SphereGeometry(
    0.0185,
    24,
    10,
    0,
    Math.PI * 2,
    Math.PI * 0.66,
    Math.PI * 0.34
  );
  const lashArcGeo = new THREE.TorusGeometry(0.0187, 0.0012, 6, 18, Math.PI * 0.9);
  const browMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c100a,
    roughness: 0.72,
    sheen: 0.18,
    sheenColor: 0x5c3824,
  });

  const eyeRigRefs: {
    eye: THREE.Mesh;
    upperLid: THREE.Mesh;
  }[] = [];

  [-1, 1].forEach((side) => {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.position.set(side * 0.031, 0.013, -0.0985);

    const eyeMesh = new THREE.Mesh(eyeballGeo, eyeMat);
    eyeSocketGroup.add(eyeMesh);

    // Upper eyelid pivots around X (+X lifts lid open, -X lowers lid closed for natural human blink)
    const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
    upperLid.rotation.x = 0.18;
    const lashRim = new THREE.Mesh(lashArcGeo, lashRimMat);
    lashRim.rotation.x = Math.PI / 2;
    lashRim.rotation.z = Math.PI * 0.05;
    upperLid.add(lashRim);
    eyeSocketGroup.add(upperLid);

    // Lower eyelid margin
    const lowerLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
    lowerLid.rotation.x = -0.06;
    eyeSocketGroup.add(lowerLid);

    skullCenter.add(eyeSocketGroup);
    eyeRigRefs.push({ eye: eyeMesh, upperLid });

    // Expressive 3D sculpted arched eyebrow
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.013, 0.036, -0.106),
      new THREE.Vector3(side * 0.031, 0.041, -0.105),
      new THREE.Vector3(side * 0.049, 0.035, -0.098),
    ]);
    const browMesh = new THREE.Mesh(
      new THREE.TubeGeometry(browCurve, 10, 0.0044, 8, false),
      browMat
    );
    browMesh.scale.set(1.0, 0.78, 0.72);
    skullCenter.add(browMesh);
  });

  const leftEye = eyeRigRefs[0].eye;
  const rightEye = eyeRigRefs[1].eye;
  const leftUpperLid = eyeRigRefs[0].upperLid;
  const rightUpperLid = eyeRigRefs[1].upperLid;

  // Sculpted Left & Right Human Ears (Helix, Concha Bowl & Lobe) tucked cleanly behind jaw hinge
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(getSculptedHumanEarGeometry(side), skinMat);
    ear.position.set(side * 0.097, -0.006, 0.006);
    ear.rotation.y = -side * 0.22;
    ear.castShadow = true;
    skullCenter.add(ear);

    const earConcha = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 12, 10),
      warmFlushMat
    );
    earConcha.scale.set(0.24, 0.92, 0.56);
    earConcha.position.set(side * 0.100, -0.006, 0.005);
    earConcha.rotation.y = -side * 0.22;
    skullCenter.add(earConcha);
  });

  // Subtle 3D Jawline Beard / Goatee Volume contoured tightly to mandible
  if (facialHair === 'beard') {
    const chinBeardVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 22, 16),
      hairMat
    );
    chinBeardVol.scale.set(0.92, 0.42, 0.86);
    chinBeardVol.position.set(0, -0.103, -0.025);
    skullCenter.add(chinBeardVol);
  } else if (facialHair === 'goatee') {
    const goateeVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.030, 18, 12),
      hairMat
    );
    goateeVol.scale.set(0.88, 0.44, 0.76);
    goateeVol.position.set(0, -0.108, -0.052);
    skullCenter.add(goateeVol);
  }

  // 4b. Pixar-Style 3D Black Sunglasses (Glossy obsidian frame + dark reflective polarized lenses)
  if (hasSunglasses) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0b0e,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x040508,
      roughness: 0.03,
      metalness: 0.86,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.85,
    });
    const shadesGroup = new THREE.Group();
    shadesGroup.position.set(0, 0.0112, 0);

    // Sleek sculpted nose bridge resting above the nasal dorsum
    const bridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0038, 0.016, 6, 10),
      frameMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.004, -0.1285);
    shadesGroup.add(bridge);

    // Top brow bar connecting frames
    const browBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.114, 0.0052, 0.006),
      frameMat
    );
    browBar.position.set(0, 0.0145, -0.1245);
    shadesGroup.add(browBar);

    [-1, 1].forEach((side) => {
      const lensAssembly = new THREE.Group();
      lensAssembly.position.set(side * 0.0325, 0.0005, -0.1225);
      lensAssembly.rotation.y = -side * 0.13;

      // Outer bold Pixar-style glossy black frame rim
      const outerRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.050, 0.032, 0.0056),
        frameMat
      );
      lensAssembly.add(outerRim);

      // Dark reflective lens inset slightly proud in front of rim
      const darkLens = new THREE.Mesh(
        new THREE.BoxGeometry(0.043, 0.0245, 0.0066),
        lensMat
      );
      darkLens.position.z = -0.0006;
      lensAssembly.add(darkLens);

      shadesGroup.add(lensAssembly);

      // Tapered glossy temple arms extending cleanly over the ears
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.057, 0.011, -0.118),
        new THREE.Vector3(side * 0.088, 0.010, -0.070),
        new THREE.Vector3(side * 0.097, 0.008, -0.004),
        new THREE.Vector3(side * 0.094, -0.002, 0.022),
      ]);
      const templeArm = new THREE.Mesh(
        new THREE.TubeGeometry(armCurve, 12, 0.0036, 8, false),
        frameMat
      );
      shadesGroup.add(templeArm);
    });

    skullCenter.add(shadesGroup);
  }

  // 4c. 3D Silver Teeth & Faceted Diamond Grillz inside parted grin
  if (hasDiamondGrillz) {
    const silverToothMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.75,
    });
    const diamondGemMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.12,
      roughness: 0.02,
      clearcoat: 1.0,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.34,
      envMapIntensity: 2.0,
    });
    const toothGeo = new THREE.BoxGeometry(0.0056, 0.0058, 0.0036);
    const diamondGeo = new THREE.OctahedronGeometry(0.0017, 0);
    const grillzGroup = new THREE.Group();

    const toothOffsets = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
    toothOffsets.forEach((slot, idx) => {
      const tx = slot * 0.0061;
      const archZ = -0.1068 + Math.abs(slot) * 0.0015;
      const toothMesh = new THREE.Mesh(toothGeo, silverToothMat);
      toothMesh.position.set(tx, -0.0485, archZ);
      toothMesh.rotation.y = -slot * 0.11;
      grillzGroup.add(toothMesh);

      if (idx >= 1 && idx <= 4) {
        const gem = new THREE.Mesh(diamondGeo, diamondGemMat);
        gem.position.set(tx, -0.0482, archZ - 0.0019);
        grillzGroup.add(gem);
      }
    });

    skullCenter.add(grillzGroup);
  }

  // 5 Coil-Textured Organic 3D Hairstyles (no cartoon bubble spheres)
  if (hairStyle === 'short_curls_fade') {
    const crownCrop = new THREE.Mesh(getCropCoilGeometry(), hairMat);
    crownCrop.position.set(0, 0.088, 0.004);
    crownCrop.castShadow = true;
    skullCenter.add(crownCrop);
  } else if (hairStyle === 'cornrows') {
    const rowOffsets = [-0.058, -0.035, -0.012, 0.012, 0.035, 0.058];
    rowOffsets.forEach((rx) => {
      const archDrop = Math.abs(rx) * 0.24;
      const pts: THREE.Vector3[] = [];
      for (let seg = 0; seg <= 9; seg++) {
        const t = seg / 9;
        const angle = -0.64 + t * 2.02;
        const radius = 0.127 - archDrop * 0.14;
        const px = rx * (1 - t * 0.2);
        const py = Math.cos(angle) * radius + 0.018;
        const pz = Math.sin(angle) * radius + 0.006;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      // Graceful nape tail curve
      pts.push(new THREE.Vector3(rx * 0.78, -0.082, 0.106));
      pts.push(new THREE.Vector3(rx * 0.76, -0.118, 0.114));
      const braidCurve = new THREE.CatmullRomCurve3(pts);
      const braidMesh = new THREE.Mesh(
        new THREE.TubeGeometry(braidCurve, 22, 0.0095, 8, false),
        hairMat
      );
      braidMesh.castShadow = true;
      skullCenter.add(braidMesh);
    });
  } else if (hairStyle === 'dreadlocks') {
    const crownCap = new THREE.Mesh(getCropCoilGeometry(), hairMat);
    crownCap.scale.set(0.98, 0.96, 0.98);
    crownCap.position.set(0, 0.085, 0.004);
    skullCenter.add(crownCap);

    // Back & side sweeping dreadlocks plus front temple/cheek-framing locs (Pixar stylized drip)
    const locAngles = [
      -1.72, -1.48, -1.22, -0.95, -0.68, -0.42, -0.18,
      0.18, 0.42, 0.68, 0.95, 1.22, 1.48, 1.72,
    ];
    const goldCuffMat = new THREE.MeshStandardMaterial({
      color: 0xf5c445,
      metalness: 0.85,
      roughness: 0.24,
    });
    locAngles.forEach((theta, idx) => {
      const sideSin = Math.sin(theta);
      const backCos = Math.cos(theta);
      const isFrontTemple = Math.abs(theta) > 1.35;
      const startX = sideSin * 0.072;
      const startZ = backCos * 0.068 - 0.01;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX * 0.42, 0.126, startZ * 0.42 - 0.018),
        new THREE.Vector3(startX, 0.094, startZ + (isFrontTemple ? -0.012 : 0.015)),
        new THREE.Vector3(
          sideSin * (isFrontTemple ? 0.104 : 0.108),
          0.004,
          backCos * 0.106 + (isFrontTemple ? -0.032 : 0.012)
        ),
        new THREE.Vector3(
          sideSin * (isFrontTemple ? 0.108 : 0.114),
          -0.092 - (idx % 2) * 0.022,
          backCos * 0.114 + (isFrontTemple ? -0.022 : 0.022)
        ),
      ]);
      const locMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.0122, 8, false),
        hairMat
      );
      locMesh.castShadow = true;
      skullCenter.add(locMesh);

      // Subtle gold loc cuff on signature front-temple locs
      if (isFrontTemple && idx % 2 === 0) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0132, 0.0132, 0.014, 10),
          goldCuffMat
        );
        cuff.position.set(
          sideSin * 0.106,
          -0.048,
          backCos * 0.109 - 0.026
        );
        skullCenter.add(cuff);
      }
    });
  } else if (hairStyle === 'afro_fade') {
    const highTopCrop = new THREE.Mesh(getHighTopCoilGeometry(), hairMat);
    highTopCrop.position.set(0, 0.096, 0.004);
    highTopCrop.castShadow = true;
    skullCenter.add(highTopCrop);
  } else {
    const wavesCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.103, 30, 22),
      hairMat
    );
    wavesCrown.scale.set(0.84, 0.58, 0.91);
    wavesCrown.position.set(0, 0.084, 0.004);
    wavesCrown.castShadow = true;
    skullCenter.add(wavesCrown);
  }

  spineGroup.add(headGroup);

  // 5. Fit Athletic Human Arms (Continuous Muscular Upper Arm + Seamless Lathe Cloth Sleeves + Natural Hands)
  const armSleeveMeshes: THREE.Mesh[] = [];
  const armBareUpperMeshes: THREE.Mesh[] = [];
  const armSleeveCuffs: THREE.Mesh[] = [];
  const tankArmholeTrims: THREE.Group[] = [];
  const elbowRefs: THREE.Group[] = [];

  const buildArm = (side: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.184, 0.422, 0.004);

    const upperArmPose = new THREE.Group();
    upperArmPose.rotation.z = side * 0.14;
    armGroup.add(upperArmPose);

    const bareArmMat = isKeeper
      ? jerseyMaterial
      : hasTattoos
      ? tattooSkinMat
      : skinMat;

    // Continuous bare shoulder-to-elbow upper arm (shows cleanly inside sleeve cuff & in tank top mode)
    const bareUpperArm = new THREE.Mesh(
      getSculptedBareUpperArmGeometry(),
      bareArmMat
    );
    bareUpperArm.position.y = -0.120;
    bareUpperArm.castShadow = true;
    upperArmPose.add(bareUpperArm);
    armBareUpperMeshes.push(bareUpperArm);

    // Seamless Lathe cloth short sleeve wrapping cleanly over the muscular deltoid & upper bicep
    const sleeve = new THREE.Mesh(
      getSculptedUpperArmGeometry(),
      jerseyMaterial
    );
    sleeve.position.y = -0.072;
    sleeve.castShadow = true;
    upperArmPose.add(sleeve);
    armSleeveMeshes.push(sleeve);

    // Crisp colored contrast band right at the turned-in sleeve cuff
    const sleeveCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.0056, 10, 24),
      preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.138;
    upperArmPose.add(sleeveCuff);
    armSleeveCuffs.push(sleeveCuff);

    // Sleeveless Tank-Top Rasta Striped Armhole Trim Ring
    const armholeTrim = new THREE.Group();
    armholeTrim.position.set(-side * 0.018, -0.006, 0);
    armholeTrim.rotation.y = Math.PI / 2;
    armholeTrim.rotation.x = -side * 0.14;
    [
      { r: 0.060, t: 0.0065, mat: rastaRedMat, xOff: -0.005 },
      { r: 0.065, t: 0.0065, mat: rastaGoldMat, xOff: 0 },
      { r: 0.070, t: 0.0065, mat: rastaGreenMat, xOff: 0.005 },
    ].forEach((band) => {
      const trimRing = new THREE.Mesh(
        new THREE.TorusGeometry(band.r, band.t, 8, 22),
        band.mat
      );
      trimRing.scale.set(0.95, 1.28, 1.0);
      trimRing.position.z = side * band.xOff;
      armholeTrim.add(trimRing);
    });
    armholeTrim.visible = false;
    upperArmPose.add(armholeTrim);
    tankArmholeTrims.push(armholeTrim);

    // Articulated Elbow Joint (exposed via leftElbow / rightElbow on PlayerRig)
    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(0, -0.242, 0);
    elbowGroup.rotation.x = -0.26;
    elbowGroup.rotation.z = -side * 0.06;
    elbowRefs.push(elbowGroup);

    const forearmMat = isKeeper
      ? jerseyMaterial
      : hasTattoos
      ? tattooSkinMat
      : skinMat;

    // Exact 0.042m match to lower bareUpperArm & upper forearm so elbow reads seamlessly
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 16, 14),
      forearmMat
    );
    elbowGroup.add(elbowJoint);

    const forearm = new THREE.Mesh(getSculptedForearmGeometry(), forearmMat);
    forearm.position.y = -0.108;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    // Crisp white athletic wrist tape on left wrist (like reference) or keeper wrist wrap
    if (isKeeper || side < 0) {
      const wristBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0315, 0.0305, 0.022, 16),
        new THREE.MeshStandardMaterial({
          color: isKeeper ? 0x111111 : 0xfafaf9,
          roughness: 0.45,
        })
      );
      wristBand.position.y = -0.214;
      elbowGroup.add(wristBand);
    }

    // Sculpted 5-Finger Human Hand matched to solid forearm/wrist
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.242, -0.002);
    const activeHandMat = isKeeper ? gkGloveMat : skinMat;
    const scaleMult = isKeeper ? 1.24 : 1.0;

    const palmMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.032 * scaleMult, 16, 16),
      activeHandMat
    );
    palmMesh.scale.set(0.54, 1.12, 1.04);
    palmMesh.castShadow = true;
    handGroup.add(palmMesh);

    const thumbMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0078 * scaleMult, 0.023 * scaleMult, 8, 10),
      isKeeper ? gkGloveMat : warmFlushMat
    );
    thumbMesh.position.set(-side * 0.015 * scaleMult, -0.004, -0.023 * scaleMult);
    thumbMesh.rotation.x = 0.52;
    thumbMesh.rotation.z = side * 0.25;
    handGroup.add(thumbMesh);

    const fingerSpecs: [number, number, number, number][] = [
      [-0.018, 0.029, 0.0068, -0.10],
      [-0.006, 0.033, 0.0072, -0.03],
      [0.006, 0.031, 0.0070, 0.04],
      [0.016, 0.025, 0.0064, 0.12],
    ];
    fingerSpecs.forEach(([fz, flen, frad, splayX]) => {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(frad * scaleMult, flen * scaleMult, 6, 8),
        activeHandMat
      );
      finger.position.set(side * 0.003 * scaleMult, -0.035 * scaleMult, fz * scaleMult);
      finger.rotation.x = splayX;
      finger.rotation.z = -side * 0.16;
      finger.castShadow = true;
      handGroup.add(finger);
    });

    elbowGroup.add(handGroup);
    upperArmPose.add(elbowGroup);
    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftElbow = elbowRefs[0];
  const rightElbow = elbowRefs[1];
  spineGroup.add(leftArm, rightArm);

  // 6. Articulated Fit Athletic Human Legs (Tailored Shorts -> Muscular Thigh & Knee -> Single Lathe Sock & Boots)
  const kneeRefs: THREE.Group[] = [];
  const ankleRefs: THREE.Group[] = [];
  const legSkinMat = hasTattoos ? tattooSkinMat : skinMat;

  const buildLeg = (side: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.090, -0.02, 0);

    // Tailored A-Line Football Shorts Leg (printed thigh number on player's left leg, clean weave on right)
    const shortLeg = new THREE.Mesh(
      getSculptedThighShortsGeometry(),
      side < 0 ? shortsMaterial : shortsPelvisMat
    );
    shortLeg.position.y = -0.106;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    // Exposed Muscular Lower Thigh tapering smoothly to 0.053m knee
    const lowerThigh = new THREE.Mesh(
      getSculptedLowerThighGeometry(),
      legSkinMat
    );
    lowerThigh.position.y = -0.320;
    lowerThigh.castShadow = true;
    legGroup.add(lowerThigh);

    // Articulated Knee Joint (y = -0.425 relative to hip -> world y = 0.475m)
    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.425, 0);
    kneeRefs.push(kneeGroup);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.053, 18, 16),
      legSkinMat
    );
    kneeJoint.scale.set(0.96, 1.0, 1.02);
    kneeGroup.add(kneeJoint);

    // Single Continuous Sculpted Lathe Sock (folded cuff + hoop stripe + calf + shin contour -> ankle)
    const sockShin = new THREE.Mesh(getSculptedCalfSockGeometry(), socksMaterial);
    sockShin.castShadow = true;
    kneeGroup.add(sockShin);

    // Articulated Ankle Joint (y = -0.39 relative to knee -> world y = 0.085m)
    const ankleGroup = new THREE.Group();
    ankleGroup.position.set(0, -0.39, 0);
    ankleRefs.push(ankleGroup);

    const ankleJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 12),
      ankleSockMat
    );
    ankleGroup.add(ankleJoint);

    // Sleek Low-Profile Moulded 3D Football Boot resting flush on y = 0
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.046, -0.028);

    const ankleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.042, 0.034, 18),
      bootHeelMat
    );
    ankleCollar.position.set(0, 0.024, 0.028);
    shoeGroup.add(ankleCollar);

    const heelCounter = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 18, 14),
      bootHeelMat
    );
    heelCounter.scale.set(0.92, 0.72, 1.15);
    heelCounter.position.set(0, 0.006, 0.082);
    shoeGroup.add(heelCounter);

    const bootBody = new THREE.Mesh(getSculptedBootGeometry(), bootUpperMat);
    bootBody.castShadow = true;
    bootBody.receiveShadow = true;
    shoeGroup.add(bootBody);

    [-0.036, -0.014, 0.008].forEach((lz) => {
      const lace = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0038, 0.030, 6, 8),
        bootStripeMat
      );
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.030, lz);
      shoeGroup.add(lace);
    });

    [
      [-0.024, -0.082],
      [0.024, -0.082],
      [-0.027, -0.018],
      [0.027, -0.018],
      [-0.022, 0.056],
      [0.022, 0.056],
    ].forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0065, 0.0048, 0.013, 10),
        bootStripeMat
      );
      stud.position.set(sx, -0.030, sz);
      shoeGroup.add(stud);
    });

    ankleGroup.add(shoeGroup);
    kneeGroup.add(ankleGroup);
    legGroup.add(kneeGroup);
    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  const leftKnee = kneeRefs[0];
  const rightKnee = kneeRefs[1];
  const leftAnkle = ankleRefs[0];
  const rightAnkle = ankleRefs[1];
  pelvisGroup.add(leftLeg, rightLeg);

  // 7. Active Controlled Star Floating Warm Champagne Halo Ring
  const crownHalo = new THREE.Group();
  crownHalo.position.set(0, 2.04, 0);
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.20, 0.024, 12, 28),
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

  const applyKitStyle = (kitPreset: JerseyPreset) => {
    const isTank = kitPreset.id === 'green_accra' && !isKeeper;
    const isBlackFty = kitPreset.id === 'fty_free_the_youth';
    accentTrimMat.color.set(kitPreset.secondaryColor);
    shortsPelvisMat.color.set(kitPreset.shortsColor);
    shortsMaterial.color.setHex(0xffffff);
    shortsMaterial.map = createFootballShortsTexture(
      kitPreset.shortsColor,
      kitPreset.secondaryColor,
      playerNumber,
      maxAnisotropy
    );
    shortsMaterial.needsUpdate = true;

    socksMaterial.color.setHex(0xffffff);
    socksMaterial.map = createFootballSockTexture(
      kitPreset.socksColor,
      kitPreset.secondaryColor,
      maxAnisotropy
    );
    socksMaterial.needsUpdate = true;
    ankleSockMat.color.set(kitPreset.socksColor);

    collarOuter.visible = !isTank;
    tankCollarGroup.visible = isTank;
    collarOuter.material = isBlackFty ? blackCollarMat : accentTrimMat;

    const bareArmMat = hasTattoos ? tattooSkinMat : skinMat;
    armBareUpperMeshes.forEach((arm) => {
      arm.material = isKeeper ? jerseyMaterial : bareArmMat;
    });
    armSleeveMeshes.forEach((slv) => {
      slv.visible = !isTank;
      slv.material = jerseyMaterial;
    });
    armSleeveCuffs.forEach((cuff) => {
      cuff.visible = !isTank;
      cuff.material = isBlackFty ? blackCollarMat : accentTrimMat;
    });
    tankArmholeTrims.forEach((trim) => {
      trim.visible = isTank;
    });
  };

  applyKitStyle(preset);

  return {
    group,
    bodyPoseGroup,
    pelvisGroup,
    spineGroup,
    torso,
    headGroup,
    leftEye,
    rightEye,
    leftUpperLid,
    rightUpperLid,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftAnkle,
    rightAnkle,
    indicatorRing,
    crownHalo,
    jerseyMaterial,
    shortsMaterial,
    socksMaterial,
    applyKitStyle,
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
