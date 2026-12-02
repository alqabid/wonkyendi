import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  JerseyPreset,
  HumanHairStyle,
  HumanFacialHair,
} from './types';
import {
  createJerseyTexture,
  createFootballSockTexture,
  createFootballShortsTexture,
} from './textures';
import {
  createStylizedEyeTexture,
  createStylizedFaceMaps,
  createStylizedHairMaps,
  createStylizedTattooedSkinTexture,
} from './characterTextures';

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
  jerseyMaterial: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  shortsMaterial: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  socksMaterial: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  applyKitStyle: (preset: JerseyPreset) => void;
}

export interface PlayerAppearanceOptions {
  hairStyle?: HumanHairStyle;
  facialHair?: HumanFacialHair;
  isKeeper?: boolean;
  hasSunglasses?: boolean;
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
}

type FaceShape =
  | 'oval_hero'
  | 'chiseled_striker'
  | 'broad_keeper'
  | 'youthful_round';

interface CharacterDiversityProfile {
  faceShape: FaceShape;
  heightScale: number;
  buildScaleX: number;
  buildScaleZ: number;
  irisVariant: number;
  browTilt: number;
  hasFreckles: boolean;
}

function getDiversityProfile(
  playerNumber: number,
  isKeeper: boolean
): CharacterDiversityProfile {
  const n = Math.abs(playerNumber);
  if (isKeeper) {
    return {
      faceShape: 'broad_keeper',
      heightScale: 1.04,
      buildScaleX: 1.04,
      buildScaleZ: 1.03,
      irisVariant: n % 3,
      browTilt: -0.02,
      hasFreckles: false,
    };
  }
  const shapes: FaceShape[] = [
    'oval_hero',
    'chiseled_striker',
    'youthful_round',
    'broad_keeper',
  ];
  const builds: [number, number, number][] = [
    [1.0, 1.0, 1.0],     // Balanced striker
    [0.97, 0.95, 0.96],  // Agile winger
    [1.02, 1.05, 1.04],  // Powerful defender
    [0.99, 0.98, 0.99],  // Playmaker
  ];
  const [heightScale, buildScaleX, buildScaleZ] = builds[n % builds.length];
  return {
    faceShape: shapes[n % shapes.length],
    heightScale,
    buildScaleX,
    buildScaleZ,
    irisVariant: n % 3,
    browTilt: ((n % 3) - 1) * 0.025,
    hasFreckles: n % 2 === 0,
  };
}

// --- Cached Stylized 3D Geometries ---
const headGeoCache = new Map<string, THREE.BufferGeometry>();
let cachedNeckGeo: THREE.BufferGeometry | null = null;
let cachedEarLeftGeo: THREE.BufferGeometry | null = null;
let cachedEarRightGeo: THREE.BufferGeometry | null = null;
let cachedBareUpperArmGeo: THREE.BufferGeometry | null = null;
let cachedSleeveGeo: THREE.BufferGeometry | null = null;
let cachedForearmGeo: THREE.BufferGeometry | null = null;
let cachedTorsoGeo: THREE.BufferGeometry | null = null;
let cachedPelvisGeo: THREE.BufferGeometry | null = null;
let cachedThighShortsGeo: THREE.BufferGeometry | null = null;
let cachedLowerThighGeo: THREE.BufferGeometry | null = null;
let cachedCalfSockGeo: THREE.BufferGeometry | null = null;
let cachedBootGeo: THREE.BufferGeometry | null = null;
let cachedCurlCropGeo: THREE.BufferGeometry | null = null;
let cachedHighTopCurlGeo: THREE.BufferGeometry | null = null;

function getStylizedHeadGeometry(
  faceShape: FaceShape,
  hasGrin: boolean
): THREE.BufferGeometry {
  const key = `${faceShape}_${hasGrin ? 'grin' : 'smile'}`;
  const cached = headGeoCache.get(key);
  if (cached) return cached;

  const r = 0.126;
  const geo = new THREE.SphereGeometry(r, 72, 56);
  geo.rotateY(Math.PI / 2);

  const widthMult =
    faceShape === 'broad_keeper'
      ? 0.91
      : faceShape === 'chiseled_striker'
      ? 0.84
      : faceShape === 'youthful_round'
      ? 0.90
      : 0.87;
  const jawTaperAmt =
    faceShape === 'chiseled_striker'
      ? 0.34
      : faceShape === 'broad_keeper'
      ? 0.24
      : faceShape === 'youthful_round'
      ? 0.27
      : 0.30;

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.08;
    x *= widthMult;
    z *= 0.94;

    if (y > 0.01) {
      const ht = THREE.MathUtils.clamp((y - 0.01) / (r * 1.08), 0, 1);
      x *= 1.0 - 0.06 * ht;
      if (z < 0) {
        z += Math.pow(ht, 1.32) * 0.016;
      } else {
        z += Math.sin(ht * Math.PI) * 0.005;
      }
    } else {
      const t = THREE.MathUtils.clamp((-y + 0.01) / (r * 1.08), 0, 1);
      const cheekHighlight = Math.exp(-Math.pow((t - 0.24) / 0.16, 2)) * 0.062;
      const gonialCorner =
        z > -0.05 && z < 0.025
          ? Math.exp(-Math.pow((t - 0.58) / 0.16, 2)) *
            (faceShape === 'broad_keeper' ? 0.068 : 0.054)
          : 0;
      const jawTaper =
        1.0 - jawTaperAmt * Math.pow(t, 1.44) + cheekHighlight + gonialCorner;
      x *= jawTaper;

      if (z < 0) {
        const chinProj = Math.exp(-Math.pow((t - 0.78) / 0.14, 2)) * 0.0145;
        z = z * (0.96 - 0.18 * Math.pow(t, 1.45)) - chinProj;
      } else {
        z *= 1.0 - 0.34 * t;
      }
    }

    // Facial landmarks on front face (-Z)
    if (z < -0.022) {
      const browDistY = (y - 0.026) / 0.016;
      const browWidthFactor = Math.exp(-Math.pow(x / 0.054, 2));
      z -= Math.exp(-browDistY * browDistY) * browWidthFactor * 0.0085;

      // Expressive open orbital sockets so big 3D eyeballs sit proudly forward
      const eyeSideX = (Math.abs(x) - 0.032) / 0.022;
      const eyeDistY = (y - 0.014) / 0.0175;
      z += Math.exp(-(eyeSideX * eyeSideX + eyeDistY * eyeDistY)) * 0.0145;

      // Soft rounded stylized Pixar nose
      const noseX = x / 0.0145;
      const noseBridgeY = THREE.MathUtils.clamp((y + 0.023) / 0.040, 0, 1);
      const bridgeProfile =
        y > -0.028 && y < 0.024
          ? Math.pow(Math.sin(noseBridgeY * Math.PI * 0.68), 0.88) * 0.0245
          : 0;
      const noseCenter = Math.exp(-noseX * noseX) * bridgeProfile;

      const nostrilX = (Math.abs(x) - 0.0145) / 0.0076;
      const nostrilY = (y + 0.020) / 0.0076;
      const nostrilFlare =
        Math.exp(-(nostrilX * nostrilX + nostrilY * nostrilY)) * 0.0075;
      z -= noseCenter + nostrilFlare;

      // Recessed 3D smile pocket & sculpted lips
      const upperLipX = x / (hasGrin ? 0.031 : 0.029);
      const upperLipY = (y + 0.0425) / 0.0062;
      const upperLipCrest =
        Math.exp(-(upperLipX * upperLipX + upperLipY * upperLipY)) * 0.0085;

      const partX = x / (hasGrin ? 0.029 : 0.027);
      const partY = (y + 0.0485) / 0.0056;
      const lipPart = Math.exp(-(partX * partX + partY * partY)) * 0.0105;

      const lowerLipX = x / (hasGrin ? 0.028 : 0.026);
      const lowerLipY = (y + 0.0560) / 0.0075;
      const lowerLipCushion =
        Math.exp(-(lowerLipX * lowerLipX + lowerLipY * lowerLipY)) * 0.0092;

      z -= upperLipCrest + lowerLipCushion - lipPart;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  headGeoCache.set(key, geo);
  return geo;
}

function getStylizedNeckGeometry(): THREE.BufferGeometry {
  if (cachedNeckGeo) return cachedNeckGeo;
  const h = 0.148;
  const geo = new THREE.CylinderGeometry(0.048, 0.062, h, 26, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + h / 2) / h, 0, 1);
    if (t < 0.45) {
      x *= 1.0 + Math.pow((0.45 - t) / 0.45, 1.4) * 0.18;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedNeckGeo = geo;
  return geo;
}

function getStylizedEarGeometry(side: number): THREE.BufferGeometry {
  if (side < 0 && cachedEarLeftGeo) return cachedEarLeftGeo;
  if (side > 0 && cachedEarRightGeo) return cachedEarRightGeo;

  const geo = new THREE.SphereGeometry(0.034, 24, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    y *= 1.12;
    z *= 0.68;
    const lobeT = THREE.MathUtils.clamp((y + 0.032) / 0.064, 0, 1);
    z += (lobeT - 0.45) * 0.005;
    if (lobeT < 0.3) z *= 0.80 + lobeT * 0.65;

    if (side * x > 0) {
      const radial = Math.hypot(y * 0.85, (z + 0.002) * 1.15) / 0.025;
      const conchaPit = Math.exp(-Math.pow(radial / 0.52, 2)) * 0.0065;
      const helixRim = Math.exp(-Math.pow((radial - 0.86) / 0.22, 2)) * 0.0028;
      x = x * 0.36 - side * (conchaPit - helixRim);
    } else {
      x *= 0.22;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  if (side < 0) cachedEarLeftGeo = geo;
  else cachedEarRightGeo = geo;
  return geo;
}

function getStylizedBareUpperArmGeometry(): THREE.BufferGeometry {
  if (cachedBareUpperArmGeo) return cachedBareUpperArmGeo;
  const height = 0.242;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.052, 0.042, height, 26, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const deltoidCap =
      t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.08 : 0;
    const bicepCurve =
      t > 0.16 && t < 0.72
        ? Math.sin(((t - 0.16) / 0.56) * Math.PI) * 0.08
        : 0;
    x *= 0.96 + deltoidCap + bicepCurve * 0.55;
    z *= 0.99 + deltoidCap * 0.75 + bicepCurve;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedBareUpperArmGeo = geo;
  return geo;
}

function getStylizedSleeveGeometry(): THREE.BufferGeometry {
  if (cachedSleeveGeo) return cachedSleeveGeo;
  const height = 0.146;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.058, 0.056, height, 28, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const rad = Math.hypot(x, z);
    if (t > 0.85) {
      const cap = (t - 0.85) / 0.15;
      const dome = Math.cos(cap * Math.PI * 0.36);
      x *= 0.82 + 0.18 * dome;
      z *= 0.82 + 0.18 * dome;
      y += (1 - rad / 0.060) * 0.015;
    }
    const clothDrape = Math.sin(t * Math.PI) * 0.04;
    x *= 1.0 + clothDrape;
    z *= 1.0 + clothDrape;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedSleeveGeo = geo;
  return geo;
}

function getStylizedForearmGeometry(): THREE.BufferGeometry {
  if (cachedForearmGeo) return cachedForearmGeo;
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
  cachedForearmGeo = geo;
  return geo;
}

/**
 * Preserves exact jersey UV layout (u=0.5 front -Z, u=0/1 back +Z) while fitting the
 * stylized athletic torso cleanly.
 */
function getStylizedTorsoGeometry(): THREE.BufferGeometry {
  if (cachedTorsoGeo) return cachedTorsoGeo;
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
        pos.setXYZ(i, px * shoulderW, py + (1 - capRatio) * 0.018, pz * shoulderD);
      } else {
        const capRatio = radialDist;
        pos.setXYZ(i, px * 0.156 * capRatio, py + (1 - capRatio) * 0.012, pz * 0.106 * capRatio);
      }
      continue;
    }

    const nx = px / (radialDist || 1);
    const nz = pz / (radialDist || 1);

    let width = 0.156;
    if (t < 0.28) {
      width = 0.156 - 0.012 * Math.sin((t / 0.28) * (Math.PI / 2));
    } else if (t < 0.78) {
      width = 0.144 + 0.040 * Math.pow(Math.sin(((t - 0.28) / 0.50) * (Math.PI / 2)), 0.88);
    } else {
      width = 0.184 - 0.118 * Math.pow((t - 0.78) / 0.22, 1.50);
    }

    let depthFront = 0.106;
    let depthBack = 0.100;
    if (t < 0.30) {
      const s = t / 0.30;
      depthFront = 0.108 - 0.008 * Math.sin(s * (Math.PI / 2));
      depthBack = 0.102 - 0.006 * Math.sin(s * (Math.PI / 2));
    } else if (t < 0.80) {
      const chestCurve = Math.sin(((t - 0.30) / 0.50) * Math.PI);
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
      pecSculpt =
        0.010 *
        Math.sin(vt * Math.PI) *
        Math.sin(Math.min(1, Math.abs(nx) * 1.45) * Math.PI) *
        Math.abs(nz);
    }

    let hemRound = 1.0;
    if (t < 0.045) {
      hemRound = 0.96 + 0.04 * Math.sin((t / 0.045) * (Math.PI / 2));
    }

    let yAdjust = py;
    if (t > 0.78) {
      const st = (t - 0.78) / 0.22;
      yAdjust -= Math.pow(Math.abs(nx), 1.35) * st * 0.036;
    }

    const baseD = nz < 0 ? depthFront : depthBack;
    pos.setXYZ(
      i,
      nx * width * hemRound,
      yAdjust,
      nz * (baseD + pecSculpt) * hemRound
    );
  }
  geo.computeVertexNormals();
  cachedTorsoGeo = geo;
  return geo;
}

function getStylizedPelvisShortsGeometry(): THREE.BufferGeometry {
  if (cachedPelvisGeo) return cachedPelvisGeo;
  const h = 0.148;
  const halfH = h / 2;
  const geo = new THREE.CylinderGeometry(0.156, 0.166, h, 36, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / h, 0, 1);
    x *= 1.0 + 0.045 * Math.sin(t * Math.PI);
    z *= z > 0 ? 0.76 + 0.08 * Math.sin(t * Math.PI) : 0.69;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedPelvisGeo = geo;
  return geo;
}

function getStylizedThighShortsGeometry(): THREE.BufferGeometry {
  if (cachedThighShortsGeo) return cachedThighShortsGeo;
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
    const quadCurve = Math.sin(t * Math.PI) * 0.006;
    if (z < 0) z -= quadCurve;
    else z += quadCurve * 0.6;
    z *= 0.99;
    if (t < 0.07) {
      const hemScale = 0.96 + 0.04 * Math.sin((t / 0.07) * (Math.PI / 2));
      x *= hemScale;
      z *= hemScale;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedThighShortsGeo = geo;
  return geo;
}

function getStylizedLowerThighGeometry(): THREE.BufferGeometry {
  if (cachedLowerThighGeo) return cachedLowerThighGeo;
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
  cachedLowerThighGeo = geo;
  return geo;
}

function getStylizedCalfSockGeometry(): THREE.BufferGeometry {
  if (cachedCalfSockGeo) return cachedCalfSockGeo;
  const pts: THREE.Vector2[] = [];
  const steps = 28;
  const yMin = -0.392;
  const yMax = -0.028;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = 0.036;
    let y = yMin + t * (yMax - yMin);
    if (t < 0.86) {
      r = 0.0365 + 0.019 * Math.pow(t / 0.86, 0.70);
    } else if (t < 0.90) {
      r = 0.0555 + 0.003 * Math.sin(((t - 0.86) / 0.04) * Math.PI * 0.5);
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
  cachedCalfSockGeo = geo;
  return geo;
}

function getStylizedBootGeometry(): THREE.BufferGeometry {
  if (cachedBootGeo) return cachedBootGeo;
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
    x *= 0.74 + 0.16 * Math.sin(footT * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedBootGeo = geo;
  return geo;
}

function getStylizedCurlCrownGeometry(isHighTop: boolean): THREE.BufferGeometry {
  if (isHighTop && cachedHighTopCurlGeo) return cachedHighTopCurlGeo;
  if (!isHighTop && cachedCurlCropGeo) return cachedCurlCropGeo;

  const parts: THREE.BufferGeometry[] = [];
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

  const puffCount = isHighTop ? 80 : 68;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < puffCount; i++) {
    const t = (i + 0.5) / puffCount;
    const phi = Math.acos(1 - t * (isHighTop ? 0.78 : 0.66));
    const theta = i * goldenAngle;

    const sx = Math.sin(phi) * Math.cos(theta);
    const sy = Math.cos(phi);
    const sz = Math.sin(phi) * Math.sin(theta);

    const puffR = (isHighTop ? 0.020 : 0.0185) + ((i * 7) % 5) * 0.0022;
    const puff = new THREE.SphereGeometry(puffR, 10, 8);
    puff.scale(
      0.92 + ((i * 3) % 4) * 0.08,
      0.86 + ((i * 5) % 3) * 0.1,
      0.92 + ((i * 7) % 4) * 0.08
    );
    puff.translate(
      sx * (isHighTop ? 0.088 : 0.087),
      sy * (isHighTop ? 0.072 : 0.060) + (isHighTop ? 0.014 : 0.004),
      sz * (isHighTop ? 0.092 : 0.091)
    );
    parts.push(puff);
  }

  const merged = mergeGeometries(parts, false) || baseGeo;
  parts.forEach((p) => {
    if (p !== merged) p.dispose();
  });

  if (isHighTop) cachedHighTopCurlGeo = merged;
  else cachedCurlCropGeo = merged;
  return merged;
}

/**
 * Builds a stylized 3D animated footballer character (~1.83m tall) inspired by modern
 * animated football games, preserving all existing kits, badges, sponsors, numbers,
 * and full skeletal animation compatibility.
 */
export function buildStylizedPlayerMesh(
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

  const diversity = getDiversityProfile(playerNumber, isKeeper);
  bodyPoseGroup.scale.set(
    diversity.buildScaleX,
    diversity.heightScale,
    diversity.buildScaleZ
  );

  // 1. Silky Subsurface Skin Materials
  const baseSkinColor = new THREE.Color(skinHex);
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.44,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0xffb28a),
    clearcoat: 0.05,
    clearcoatRoughness: 0.44,
  });

  const tattooSkinMat = hasTattoos
    ? new THREE.MeshPhysicalMaterial({
        map: createStylizedTattooedSkinTexture(skinHex, maxAnisotropy),
        roughness: 0.48,
        metalness: 0.0,
        sheen: 0.40,
        sheenRoughness: 0.54,
        sheenColor: new THREE.Color(0xffb28a),
        clearcoat: 0.05,
        clearcoatRoughness: 0.44,
      })
    : skinMat;

  const faceMaps = createStylizedFaceMaps(
    skinHex,
    hairStyle,
    facialHair,
    playerNumber,
    maxAnisotropy,
    {
      hasDiamondGrillz,
      hasTattoos,
      hasFreckles: diversity.hasFreckles,
      browTilt: diversity.browTilt,
    }
  );
  const headFaceMat = new THREE.MeshPhysicalMaterial({
    map: faceMaps.map,
    normalMap: faceMaps.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: faceMaps.roughnessMap,
    roughness: 0.90,
    metalness: 0.0,
    sheen: 0.44,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0xffb28a),
    clearcoat: 0.06,
    clearcoatRoughness: 0.44,
  });

  const warmFlushMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0x63291b), 0.16),
    roughness: 0.50,
    metalness: 0.0,
    sheen: 0.32,
    sheenColor: new THREE.Color(0xffa982),
  });

  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0x2c140a), 0.16),
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xffb58a),
  });
  const lashRimMat = new THREE.MeshStandardMaterial({
    color: 0x140b07,
    roughness: 0.72,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: createStylizedEyeTexture(diversity.irisVariant, maxAnisotropy),
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.42,
    envMapIntensity: 1.35,
  });

  const hairMaps = createStylizedHairMaps(maxAnisotropy);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairMaps.map,
    normalMap: hairMaps.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.01,
    sheen: 0.22,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0x6e4730),
  });

  // 2. Existing Football Kit Materials (100% Preserved)
  const jerseyTex = createJerseyTexture(preset, playerNumber, maxAnisotropy);
  const jerseyMaterial = new THREE.MeshPhysicalMaterial({
    map: jerseyTex,
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.72,
  });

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

  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: preset.secondaryColor,
    roughness: 0.52,
    metalness: 0.08,
  });

  // Existing Football Boots (Pearl-White for user squad, Dark-Gold for rival)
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

  const gkGloveMat = new THREE.MeshPhysicalMaterial({
    color: 0x18181b,
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.22,
  });

  // 3. Contact Shadow & Ground Ring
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

  const indicatorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.66, 36),
    new THREE.MeshBasicMaterial({
      color: isUserTeam ? 0xf5d08a : 0xe57373,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  indicatorRing.rotation.x = -Math.PI / 2;
  indicatorRing.position.y = 0.03;
  group.add(indicatorRing);

  // 4. Skeletal Pelvis & Spine Hierarchy (Pelvis at y = 0.92m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.92, 0);
  bodyPoseGroup.add(pelvisGroup);

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.05, 0);
  pelvisGroup.add(spineGroup);

  const hips = new THREE.Mesh(getStylizedPelvisShortsGeometry(), shortsPelvisMat);
  hips.position.set(0, -0.008, 0.002);
  hips.castShadow = true;
  hips.receiveShadow = true;
  pelvisGroup.add(hips);

  const torso = new THREE.Mesh(getStylizedTorsoGeometry(), jerseyMaterial);
  torso.position.y = 0.248;
  torso.castShadow = true;
  torso.receiveShadow = true;
  spineGroup.add(torso);

  const blackCollarMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.58,
  });
  const rastaRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const rastaGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });
  const rastaGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });

  const collarOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.073, 0.011, 12, 28),
    preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
  );
  collarOuter.rotation.x = Math.PI / 2 + 0.08;
  collarOuter.scale.set(1.06, 0.92, 1.0);
  collarOuter.position.set(0, 0.506, -0.003);
  spineGroup.add(collarOuter);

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

  // 5. Expressive Stylized Head, Face, Eyes, Brows, Ears & Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.578, 0.004);

  const neckMesh = new THREE.Mesh(
    getStylizedNeckGeometry(),
    hasTattoos ? tattooSkinMat : skinMat
  );
  neckMesh.position.set(0, -0.024, 0.004);
  neckMesh.castShadow = true;
  headGroup.add(neckMesh);

  const skullCenter = new THREE.Group();
  skullCenter.position.set(0, 0.122, -0.004);
  skullCenter.scale.setScalar(1.12);
  headGroup.add(skullCenter);

  const headMesh = new THREE.Mesh(
    getStylizedHeadGeometry(diversity.faceShape, hasDiamondGrillz),
    headFaceMat
  );
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  skullCenter.add(headMesh);

  // Expressive Eyes + Wide-Open Blinking Eyelids + 3D Arched Eyebrows
  const eyeballGeo = new THREE.SphereGeometry(0.0205, 28, 22);
  eyeballGeo.rotateY(Math.PI / 2);
  const upperLidGeo = new THREE.SphereGeometry(
    0.0214,
    24,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.36
  );
  upperLidGeo.rotateX(0.24); // keeps eyes bright and wide-open at neutral lidRotX=0.16
  const lowerLidGeo = new THREE.SphereGeometry(
    0.0211,
    24,
    10,
    0,
    Math.PI * 2,
    Math.PI * 0.72,
    Math.PI * 0.28
  );
  const lashArcGeo = new THREE.TorusGeometry(0.0213, 0.0013, 6, 18, Math.PI * 0.88);
  const browMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c100a,
    roughness: 0.68,
    sheen: 0.22,
    sheenColor: 0x5c3824,
  });

  const eyeRigRefs: { eye: THREE.Mesh; upperLid: THREE.Mesh }[] = [];
  [-1, 1].forEach((side) => {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.position.set(side * 0.032, 0.014, -0.1045);

    const eyeMesh = new THREE.Mesh(eyeballGeo, eyeMat);
    eyeSocketGroup.add(eyeMesh);

    const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
    upperLid.rotation.x = 0.16;
    const lashRim = new THREE.Mesh(lashArcGeo, lashRimMat);
    lashRim.rotation.x = Math.PI / 2 - 0.14;
    lashRim.rotation.z = Math.PI * 0.06;
    upperLid.add(lashRim);
    eyeSocketGroup.add(upperLid);

    const lowerLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
    lowerLid.rotation.x = -0.06;
    eyeSocketGroup.add(lowerLid);

    skullCenter.add(eyeSocketGroup);
    eyeRigRefs.push({ eye: eyeMesh, upperLid });

    // Expressive 3D Sculpted Arched Eyebrow
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.013, 0.039 + diversity.browTilt * 0.08, -0.111),
      new THREE.Vector3(side * 0.033, 0.045, -0.109),
      new THREE.Vector3(side * 0.052, 0.038 - diversity.browTilt * 0.08, -0.100),
    ]);
    const browMesh = new THREE.Mesh(
      new THREE.TubeGeometry(browCurve, 12, 0.0054, 8, false),
      browMat
    );
    browMesh.scale.set(1.0, 0.76, 0.72);
    skullCenter.add(browMesh);
  });

  const leftEye = eyeRigRefs[0].eye;
  const rightEye = eyeRigRefs[1].eye;
  const leftUpperLid = eyeRigRefs[0].upperLid;
  const rightUpperLid = eyeRigRefs[1].upperLid;

  // Prominent Rounded Stylized Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(getStylizedEarGeometry(side), skinMat);
    ear.position.set(side * 0.105, -0.002, 0.004);
    ear.rotation.y = -side * 0.36;
    ear.castShadow = true;
    skullCenter.add(ear);

    const earConcha = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 12, 10),
      warmFlushMat
    );
    earConcha.scale.set(0.24, 0.92, 0.56);
    earConcha.position.set(side * 0.108, -0.002, 0.003);
    earConcha.rotation.y = -side * 0.36;
    skullCenter.add(earConcha);
  });

  // 3D Ivory Upper Teeth Arch for Open Smile (when not wearing diamond grillz)
  if (!hasDiamondGrillz) {
    const teethMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbfaf7,
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15,
    });
    const teethArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.0068, 16, 1, false, Math.PI * 0.72, Math.PI * 0.56),
      teethMat
    );
    teethArch.position.set(0, -0.0472, -0.0915);
    skullCenter.add(teethArch);
  }

  // 3D Facial Hair Volume
  if (facialHair === 'beard') {
    const chinBeardVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 22, 16),
      hairMat
    );
    chinBeardVol.scale.set(0.92, 0.42, 0.86);
    chinBeardVol.position.set(0, -0.101, -0.025);
    skullCenter.add(chinBeardVol);
  } else if (facialHair === 'goatee') {
    const goateeVol = new THREE.Mesh(
      new THREE.SphereGeometry(0.030, 18, 12),
      hairMat
    );
    goateeVol.scale.set(0.88, 0.44, 0.76);
    goateeVol.position.set(0, -0.106, -0.052);
    skullCenter.add(goateeVol);
  }

  // Sunglasses Option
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
    shadesGroup.position.set(0, 0.012, 0);

    const bridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0038, 0.016, 6, 10),
      frameMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.004, -0.1285);
    shadesGroup.add(bridge);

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

      const outerRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.050, 0.032, 0.0056),
        frameMat
      );
      lensAssembly.add(outerRim);

      const darkLens = new THREE.Mesh(
        new THREE.BoxGeometry(0.043, 0.0245, 0.0066),
        lensMat
      );
      darkLens.position.z = -0.0006;
      lensAssembly.add(darkLens);

      shadesGroup.add(lensAssembly);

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

  // Diamond Grillz Option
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

    [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((slot, idx) => {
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

  // Detailed 3D Hairstyles
  if (hairStyle === 'short_curls_fade') {
    const crownCrop = new THREE.Mesh(getStylizedCurlCrownGeometry(false), hairMat);
    crownCrop.position.set(0, 0.088, 0.004);
    crownCrop.castShadow = true;
    skullCenter.add(crownCrop);
  } else if (hairStyle === 'cornrows') {
    [-0.058, -0.035, -0.012, 0.012, 0.035, 0.058].forEach((rx) => {
      const archDrop = Math.abs(rx) * 0.24;
      const pts: THREE.Vector3[] = [];
      for (let seg = 0; seg <= 9; seg++) {
        const t = seg / 9;
        const angle = -0.64 + t * 2.02;
        const radius = 0.127 - archDrop * 0.14;
        pts.push(
          new THREE.Vector3(
            rx * (1 - t * 0.2),
            Math.cos(angle) * radius + 0.018,
            Math.sin(angle) * radius + 0.006
          )
        );
      }
      pts.push(new THREE.Vector3(rx * 0.78, -0.082, 0.106));
      pts.push(new THREE.Vector3(rx * 0.76, -0.118, 0.114));
      const braidMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.0095, 8, false),
        hairMat
      );
      braidMesh.castShadow = true;
      skullCenter.add(braidMesh);
    });
  } else if (hairStyle === 'dreadlocks') {
    const crownCap = new THREE.Mesh(getStylizedCurlCrownGeometry(false), hairMat);
    crownCap.scale.set(0.98, 0.96, 0.98);
    crownCap.position.set(0, 0.085, 0.004);
    skullCenter.add(crownCap);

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

      if (isFrontTemple && idx % 2 === 0) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0132, 0.0132, 0.014, 10),
          goldCuffMat
        );
        cuff.position.set(sideSin * 0.106, -0.048, backCos * 0.109 - 0.026);
        skullCenter.add(cuff);
      }
    });
  } else if (hairStyle === 'afro_fade') {
    const highTopCrop = new THREE.Mesh(getStylizedCurlCrownGeometry(true), hairMat);
    highTopCrop.position.set(0, 0.096, 0.004);
    highTopCrop.castShadow = true;
    skullCenter.add(highTopCrop);
  } else {
    const wavesCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.103, 30, 22),
      hairMat
    );
    wavesCrown.scale.set(0.86, 0.58, 0.92);
    wavesCrown.position.set(0, 0.084, 0.004);
    wavesCrown.castShadow = true;
    skullCenter.add(wavesCrown);
  }

  spineGroup.add(headGroup);

  // 6. Athletic Arms, Elbows, Forearms & 5-Finger Hands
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

    const bareUpperArm = new THREE.Mesh(
      getStylizedBareUpperArmGeometry(),
      bareArmMat
    );
    bareUpperArm.position.y = -0.120;
    bareUpperArm.castShadow = true;
    upperArmPose.add(bareUpperArm);
    armBareUpperMeshes.push(bareUpperArm);

    const sleeve = new THREE.Mesh(getStylizedSleeveGeometry(), jerseyMaterial);
    sleeve.position.y = -0.072;
    sleeve.castShadow = true;
    upperArmPose.add(sleeve);
    armSleeveMeshes.push(sleeve);

    const sleeveCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.0056, 10, 24),
      preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.138;
    upperArmPose.add(sleeveCuff);
    armSleeveCuffs.push(sleeveCuff);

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

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 16, 14),
      forearmMat
    );
    elbowGroup.add(elbowJoint);

    const forearm = new THREE.Mesh(getStylizedForearmGeometry(), forearmMat);
    forearm.position.y = -0.108;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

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

  // 7. Athletic Legs, Shorts, Socks & Moulded Football Boots
  const kneeRefs: THREE.Group[] = [];
  const ankleRefs: THREE.Group[] = [];
  const legSkinMat = hasTattoos ? tattooSkinMat : skinMat;

  const buildLeg = (side: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.090, -0.02, 0);

    const shortLeg = new THREE.Mesh(
      getStylizedThighShortsGeometry(),
      side < 0 ? shortsMaterial : shortsPelvisMat
    );
    shortLeg.position.y = -0.106;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    const lowerThigh = new THREE.Mesh(getStylizedLowerThighGeometry(), legSkinMat);
    lowerThigh.position.y = -0.320;
    lowerThigh.castShadow = true;
    legGroup.add(lowerThigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.425, 0);
    kneeRefs.push(kneeGroup);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.053, 18, 16),
      legSkinMat
    );
    kneeJoint.scale.set(0.96, 1.0, 1.02);
    kneeGroup.add(kneeJoint);

    const sockShin = new THREE.Mesh(getStylizedCalfSockGeometry(), socksMaterial);
    sockShin.castShadow = true;
    kneeGroup.add(sockShin);

    const ankleGroup = new THREE.Group();
    ankleGroup.position.set(0, -0.39, 0);
    ankleRefs.push(ankleGroup);

    const ankleJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 12),
      ankleSockMat
    );
    ankleGroup.add(ankleJoint);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.046, -0.028);

    const ankleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.042, 0.034, 18),
      bootUpperMat
    );
    ankleCollar.position.set(0, 0.024, 0.028);
    shoeGroup.add(ankleCollar);

    const bootBody = new THREE.Mesh(getStylizedBootGeometry(), bootUpperMat);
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

  // 8. Active Player Halo Ring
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

  // 9. Kit Style Updater (Preserves all existing kits)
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
