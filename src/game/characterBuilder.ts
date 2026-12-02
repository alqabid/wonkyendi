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
  | 'chubby_cute'
  | 'round_cheerful'
  | 'oval_kid'
  | 'sporty_kid';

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
      faceShape: 'round_cheerful',
      heightScale: 0.83,
      buildScaleX: 0.88,
      buildScaleZ: 0.88,
      irisVariant: n % 3,
      browTilt: -0.02,
      hasFreckles: false,
    };
  }
  const shapes: FaceShape[] = [
    'chubby_cute',
    'round_cheerful',
    'oval_kid',
    'sporty_kid',
  ];
  const builds: [number, number, number][] = [
    [0.79, 0.84, 0.84], // Balanced kid striker
    [0.76, 0.82, 0.82], // Quick agile winger kid
    [0.82, 0.88, 0.87], // Sturdy defender kid
    [0.78, 0.85, 0.85], // Playmaker kid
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

// --- Cached Stylized 3D Kid Geometries ---
const headGeoCache = new Map<FaceShape, THREE.BufferGeometry>();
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
let cachedBootSoleBandGeo: THREE.BufferGeometry | null = null;
let cachedCurlCropGeo: THREE.BufferGeometry | null = null;
let cachedHighTopCurlGeo: THREE.BufferGeometry | null = null;
let cachedHairBaseCapGeo: THREE.BufferGeometry | null = null;
let cachedBangsHairGeo: THREE.BufferGeometry | null = null;

/**
 * True sculpted chibi-kid dumpling head geometry (u=0.5 front -Z):
 * narrower upper temples, wide plump lower cheeks, soft rounded baby chin,
 * gently flattened face plane, integrated 3D button nose, and subtle recessed smile pocket.
 */
function getStylizedHeadGeometry(faceShape: FaceShape): THREE.BufferGeometry {
  const cached = headGeoCache.get(faceShape);
  if (cached) return cached;

  const r = 0.126;
  const geo = new THREE.SphereGeometry(r, 72, 56);
  geo.rotateY(Math.PI / 2);

  const widthMult =
    faceShape === 'round_cheerful'
      ? 1.06
      : faceShape === 'chubby_cute'
      ? 1.04
      : faceShape === 'sporty_kid'
      ? 1.01
      : 1.02;
  const cheekProtrude =
    faceShape === 'chubby_cute'
      ? 0.0185
      : faceShape === 'round_cheerful'
      ? 0.0170
      : 0.0145;

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 0.96;
    x *= widthMult;
    z *= 0.97;

    if (y > 0.02) {
      // Slightly narrower upper temples for a cute pear/dumpling chibi silhouette
      const ht = THREE.MathUtils.clamp((y - 0.02) / (r * 0.96), 0, 1);
      x *= 1.0 - 0.08 * ht;
    } else {
      // Wide, plump, soft lower cheeks around |x| = 0.080, y = -0.026
      const cheekX = (Math.abs(x) - 0.080) / 0.044;
      const cheekY = (y + 0.026) / 0.038;
      const cheekWeight = Math.exp(-(cheekX * cheekX + cheekY * cheekY));
      x += Math.sign(x || 1) * cheekWeight * cheekProtrude;
      if (z < 0) {
        z -= cheekWeight * 0.008;
      }

      // Soft rounded baby chin around y = -0.105
      const chinT = THREE.MathUtils.clamp((-y - 0.022) / 0.092, 0, 1);
      x *= 1.0 - 0.15 * Math.pow(chinT, 1.5);
      if (z < 0) {
        z *= 1.0 - 0.08 * Math.pow(chinT, 1.6);
      }
    }

    // Gently flatten front face plane so eyes, button nose, cheeks, and 3D smile sit cohesively
    if (z < -0.055 && Math.abs(x) < 0.085 && y > -0.065 && y < 0.055) {
      const fx = Math.cos((Math.abs(x) / 0.085) * (Math.PI / 2));
      const fy = Math.cos(((y + 0.005) / 0.060) * (Math.PI / 2));
      const planeW = Math.max(0, fx * fy);
      z = THREE.MathUtils.lerp(z, -0.112, planeW * 0.42);
    }

    // Integrated smooth 3D button nose sculpted directly out of the head mesh at (0, -0.016)
    if (z < -0.04) {
      const noseX = x / 0.015;
      const noseY = (y + 0.016) / 0.012;
      const noseProj = Math.exp(-(noseX * noseX + noseY * noseY)) * 0.014;
      z -= noseProj;

      // Subtle recessed D-shaped smile pocket at (0, -0.052)
      const smileX = x / 0.032;
      const smileY = (y + 0.052) / 0.018;
      const smilePocket = Math.exp(-(smileX * smileX + smileY * smileY)) * 0.0075;
      z += smilePocket;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  headGeoCache.set(faceShape, geo);
  return geo;
}

function getStylizedNeckGeometry(): THREE.BufferGeometry {
  if (cachedNeckGeo) return cachedNeckGeo;
  const h = 0.096;
  const geo = new THREE.CylinderGeometry(0.056, 0.068, h, 24, 8, false);
  geo.computeVertexNormals();
  cachedNeckGeo = geo;
  return geo;
}

function getStylizedEarGeometry(side: number): THREE.BufferGeometry {
  if (side < 0 && cachedEarLeftGeo) return cachedEarLeftGeo;
  if (side > 0 && cachedEarRightGeo) return cachedEarRightGeo;

  const geo = new THREE.SphereGeometry(0.033, 22, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    y *= 1.06;
    z *= 0.78;
    if (side * x > 0) {
      const radial = Math.hypot(y * 0.9, (z + 0.002) * 1.1) / 0.026;
      const conchaPit = Math.exp(-Math.pow(radial / 0.52, 2)) * 0.0052;
      x = x * 0.44 - side * conchaPit;
    } else {
      x *= 0.28;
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
  const height = 0.20;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.049, 0.042, height, 24, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const softRound = Math.sin(t * Math.PI) * 0.06;
    x *= 1.0 + softRound;
    z *= 1.0 + softRound;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedBareUpperArmGeo = geo;
  return geo;
}

function getStylizedSleeveGeometry(): THREE.BufferGeometry {
  if (cachedSleeveGeo) return cachedSleeveGeo;
  const height = 0.13;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.056, 0.056, height, 26, 12, false);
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
      y += (1 - rad / 0.058) * 0.012;
    }
    const drape = Math.sin(t * Math.PI) * 0.05;
    x *= 1.0 + drape;
    z *= 1.0 + drape;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedSleeveGeo = geo;
  return geo;
}

function getStylizedForearmGeometry(): THREE.BufferGeometry {
  if (cachedForearmGeo) return cachedForearmGeo;
  const height = 0.18;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.042, 0.034, height, 22, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const swell = Math.sin(t * Math.PI) * 0.06;
    x *= 1.0 + swell;
    z *= 1.0 + swell;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedForearmGeo = geo;
  return geo;
}

/**
 * Compact rounded kid jersey torso preserving exact kit UV layout (u=0.5 front -Z).
 */
function getStylizedTorsoGeometry(): THREE.BufferGeometry {
  if (cachedTorsoGeo) return cachedTorsoGeo;
  const height = 0.44;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(1, 1, height, 52, 32, false);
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
        pos.setXYZ(
          i,
          px * (0.068 + capRatio * 0.022),
          py + (1 - capRatio) * 0.014,
          pz * (0.064 + capRatio * 0.018)
        );
      } else {
        const capRatio = radialDist;
        pos.setXYZ(
          i,
          px * 0.162 * capRatio,
          py + (1 - capRatio) * 0.010,
          pz * 0.118 * capRatio
        );
      }
      continue;
    }

    const nx = px / (radialDist || 1);
    const nz = pz / (radialDist || 1);

    // Cute compact rounded kid torso
    let width = 0.162;
    if (t < 0.35) {
      width = 0.162 + 0.008 * Math.sin((t / 0.35) * Math.PI);
    } else if (t < 0.80) {
      width = 0.160 + 0.018 * Math.sin(((t - 0.35) / 0.45) * (Math.PI / 2));
    } else {
      width = 0.178 - 0.106 * Math.pow((t - 0.80) / 0.20, 1.45);
    }

    let depthFront = 0.118;
    let depthBack = 0.112;
    if (t < 0.78) {
      const belly = Math.sin((t / 0.78) * Math.PI);
      depthFront = 0.116 + 0.016 * belly;
      depthBack = 0.110 + 0.012 * belly;
    } else {
      const s = (t - 0.78) / 0.22;
      depthFront = 0.116 * (1 - 0.36 * Math.pow(s, 1.4));
      depthBack = 0.110 * (1 - 0.34 * Math.pow(s, 1.4));
    }

    let yAdjust = py;
    if (t > 0.80) {
      const st = (t - 0.80) / 0.20;
      yAdjust -= Math.pow(Math.abs(nx), 1.35) * st * 0.028;
    }

    const baseD = nz < 0 ? depthFront : depthBack;
    pos.setXYZ(i, nx * width, yAdjust, nz * baseD);
  }
  geo.computeVertexNormals();
  cachedTorsoGeo = geo;
  return geo;
}

function getStylizedPelvisShortsGeometry(): THREE.BufferGeometry {
  if (cachedPelvisGeo) return cachedPelvisGeo;
  const h = 0.142;
  const halfH = h / 2;
  const geo = new THREE.CylinderGeometry(0.162, 0.172, h, 34, 10, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / h, 0, 1);
    x *= 1.0 + 0.04 * Math.sin(t * Math.PI);
    z *= z > 0 ? 0.78 + 0.07 * Math.sin(t * Math.PI) : 0.72;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedPelvisGeo = geo;
  return geo;
}

function getStylizedThighShortsGeometry(): THREE.BufferGeometry {
  if (cachedThighShortsGeo) return cachedThighShortsGeo;
  const height = 0.214;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.080, 0.094, height, 28, 16, false);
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
      y += Math.sin(ht * Math.PI * 0.5) * 0.010;
    }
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
  const height = 0.20;
  const halfH = height / 2;
  const geo = new THREE.CylinderGeometry(0.068, 0.056, height, 24, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + halfH) / height, 0, 1);
    const swell = Math.sin(t * Math.PI) * 0.04;
    x *= 1.0 + swell;
    z *= 1.0 + swell;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedLowerThighGeo = geo;
  return geo;
}

/**
 * Kid-proportioned continuous LatheGeometry sock spanning ankle (y=-0.372) up to knee cuff (y=-0.024).
 */
function getStylizedCalfSockGeometry(): THREE.BufferGeometry {
  if (cachedCalfSockGeo) return cachedCalfSockGeo;
  const pts: THREE.Vector2[] = [];
  const steps = 26;
  const yMin = -0.372;
  const yMax = -0.024;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = 0.042;
    let y = yMin + t * (yMax - yMin);
    if (t < 0.86) {
      r = 0.042 + 0.017 * Math.pow(t / 0.86, 0.72);
    } else if (t < 0.90) {
      r = 0.059 + 0.003 * Math.sin(((t - 0.86) / 0.04) * Math.PI * 0.5);
    } else if (t < 0.96) {
      r = 0.062;
    } else {
      const lipT = (t - 0.96) / 0.04;
      r = 0.062 - 0.008 * lipT;
      y = yMax - lipT * 0.006;
    }
    pts.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(pts, 30);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const hT = THREE.MathUtils.clamp((y - yMin) / (yMax - yMin), 0, 1);
    if (hT < 0.87) {
      const calfBell = Math.sin(Math.pow(hT / 0.87, 0.92) * Math.PI);
      x *= 0.98 + 0.10 * calfBell;
      if (z > 0) {
        z = z * (0.98 + 0.16 * calfBell) + 0.008 * calfBell;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedCalfSockGeo = geo;
  return geo;
}

/**
 * Chunky oversized stylized kid football sneaker/cleat (bottom sole at y = -0.049).
 */
function getStylizedBootGeometry(): THREE.BufferGeometry {
  if (cachedBootGeo) return cachedBootGeo;
  const geo = new THREE.SphereGeometry(0.082, 32, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    z *= 1.88;
    if (y < 0) {
      y = Math.max(-0.049, y * 0.60);
    } else {
      const toeT = THREE.MathUtils.clamp((-z + 0.15) / 0.30, 0, 1);
      y *= 0.78 * (1 - 0.34 * Math.pow(toeT, 1.3));
    }
    const footT = THREE.MathUtils.clamp((-z + 0.15) / 0.30, 0, 1);
    x *= 0.88 + 0.16 * Math.sin(footT * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedBootGeo = geo;
  return geo;
}

function getStylizedBootSoleBandGeometry(): THREE.BufferGeometry {
  if (cachedBootSoleBandGeo) return cachedBootSoleBandGeo;
  const geo = new THREE.CylinderGeometry(0.084, 0.086, 0.022, 30, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    z *= 1.88;
    const footT = THREE.MathUtils.clamp((-z + 0.15) / 0.30, 0, 1);
    x *= 0.88 + 0.16 * Math.sin(footT * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedBootSoleBandGeo = geo;
  return geo;
}

/**
 * Curves a flat 2D ShapeGeometry cleanly over the lower front face.
 */
function createCurvedFacePatch(
  shape: THREE.Shape,
  zOffset: number,
  curveStrength: number
): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = zOffset + x * x * curveStrength + y * y * 0.6;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeps a smooth tapered plush tube along a CatmullRomCurve3 (thick body, sleek tip).
 */
function createTaperedHairStrandGeometry(
  curve: THREE.CatmullRomCurve3,
  maxRadius: number,
  tubularSegs: number = 14,
  radialSegs: number = 8
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rad = Math.max(0.0008, maxRadius * Math.sin(Math.pow(t, 0.70) * Math.PI));

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;

      positions.push(pt.x + rad * nx, pt.y + rad * ny, pt.z + rad * nz);
      normals.push(nx, ny, nz);
      uvs.push(t, j / radialSegs);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Smooth sculpted dark-brown base hair cap covering crown, back, and cute sideburns
 * so no hairstyle ever looks bald.
 */
function getKidHairBaseCapGeometry(): THREE.BufferGeometry {
  if (cachedHairBaseCapGeo) return cachedHairBaseCapGeo;
  const parts: THREE.BufferGeometry[] = [];

  const crown = new THREE.SphereGeometry(0.128, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.62);
  crown.scale(1.03, 0.94, 0.99);
  crown.rotateX(-0.22);
  crown.translate(0, 0.010, 0.008);
  parts.push(crown);

  // Cute temple sideburns framing both sides
  [-1, 1].forEach((side) => {
    const sbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.105, 0.042, -0.040),
      new THREE.Vector3(side * 0.114, 0.012, -0.032),
      new THREE.Vector3(side * 0.112, -0.016, -0.022),
    ]);
    parts.push(createTaperedHairStrandGeometry(sbCurve, 0.014, 10, 8));
  });

  const merged = mergeGeometries(parts, false) || crown;
  parts.forEach((p) => {
    if (p !== merged) p.dispose();
  });
  cachedHairBaseCapGeo = merged;
  return merged;
}

function getStylizedCurlCrownGeometry(isHighTop: boolean): THREE.BufferGeometry {
  if (isHighTop && cachedHighTopCurlGeo) return cachedHighTopCurlGeo;
  if (!isHighTop && cachedCurlCropGeo) return cachedCurlCropGeo;

  const parts: THREE.BufferGeometry[] = [];
  parts.push(getKidHairBaseCapGeometry().clone());

  const puffCount = isHighTop ? 36 : 28;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < puffCount; i++) {
    const t = (i + 0.5) / puffCount;
    const phi = Math.acos(1 - t * (isHighTop ? 0.84 : 0.70));
    const theta = i * goldenAngle;

    const sx = Math.sin(phi) * Math.cos(theta);
    const sy = Math.cos(phi);
    const sz = Math.sin(phi) * Math.sin(theta);

    const puffR = (isHighTop ? 0.032 : 0.029) + ((i * 7) % 4) * 0.0022;
    const puff = new THREE.SphereGeometry(puffR, 14, 10);
    puff.scale(
      0.96 + ((i * 3) % 3) * 0.08,
      0.88 + ((i * 5) % 3) * 0.08,
      0.96 + ((i * 7) % 3) * 0.08
    );
    puff.translate(
      sx * 0.106,
      sy * (isHighTop ? 0.088 : 0.072) + (isHighTop ? 0.072 : 0.058),
      sz * 0.104 + 0.006
    );
    parts.push(puff);
  }

  if (!isHighTop) {
    // Cute curved forehead curl locks
    [-0.055, -0.018, 0.020, 0.056].forEach((bx, idx) => {
      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.095, -0.070),
        new THREE.Vector3(bx + (idx % 2 === 0 ? -0.008 : 0.008), 0.078, -0.102),
        new THREE.Vector3(bx, 0.062, -0.108),
      ]);
      parts.push(createTaperedHairStrandGeometry(curlCurve, 0.016, 10, 8));
    });
  }

  const merged = mergeGeometries(parts, false) || parts[0];
  parts.forEach((p) => {
    if (p !== merged) p.dispose();
  });

  if (isHighTop) cachedHighTopCurlGeo = merged;
  else cachedCurlCropGeo = merged;
  return merged;
}

/**
 * Smooth rounded kid hair cap + 7 lush tapered 3D swept forehead bangs (matching reference).
 */
function getStylizedBangsHairGeometry(): THREE.BufferGeometry {
  if (cachedBangsHairGeo) return cachedBangsHairGeo;
  const parts: THREE.BufferGeometry[] = [];
  parts.push(getKidHairBaseCapGeometry().clone());

  const bangSpecs: [number, number, number][] = [
    [-0.088, -0.072, 0.019],
    [-0.058, -0.096, 0.023],
    [-0.022, -0.110, 0.025],
    [0.014, -0.112, 0.026],
    [0.048, -0.104, 0.024],
    [0.078, -0.086, 0.021],
    [0.098, -0.064, 0.018],
  ];
  bangSpecs.forEach(([bx, bz, rad]) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * 0.72, 0.110, bz * 0.55),
      new THREE.Vector3(bx * 0.94, 0.088, bz * 0.94),
      new THREE.Vector3(bx * 1.04 + 0.010, 0.058, bz * 1.02),
    ]);
    parts.push(createTaperedHairStrandGeometry(curve, rad, 14, 10));
  });

  const merged = mergeGeometries(parts, false) || parts[0];
  parts.forEach((p) => {
    if (p !== merged) p.dispose();
  });
  cachedBangsHairGeo = merged;
  return merged;
}

/**
 * Builds a cute stylized 3D animated kid footballer character matching the reference
 * aesthetic while 100% preserving all existing football kits, badges, sponsors,
 * numbers, and full skeletal animation rig compatibility.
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
    'waves_fade',
    'short_curls_fade',
    'afro_fade',
    'cornrows',
    'dreadlocks',
  ];
  const fallbackFacialHairs: HumanFacialHair[] = ['clean'];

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

  // 1. Ultra-Smooth Matte-Velvet Kid Skin Materials
  const baseSkinColor = new THREE.Color(skinHex);
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor,
    roughness: 0.44,
    metalness: 0.0,
    sheen: 0.38,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0xffc0a0),
    clearcoat: 0.04,
    clearcoatRoughness: 0.48,
  });

  const tattooSkinMat = hasTattoos
    ? new THREE.MeshPhysicalMaterial({
        map: createStylizedTattooedSkinTexture(skinHex, maxAnisotropy),
        roughness: 0.46,
        metalness: 0.0,
        sheen: 0.36,
        sheenRoughness: 0.54,
        sheenColor: new THREE.Color(0xffc0a0),
        clearcoat: 0.04,
        clearcoatRoughness: 0.48,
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
    normalScale: new THREE.Vector2(0.06, 0.06),
    roughnessMap: faceMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.38,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0xffc0a0),
    clearcoat: 0.04,
    clearcoatRoughness: 0.48,
  });

  const warmFlushMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0xd96b52), 0.24),
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.32,
    sheenColor: new THREE.Color(0xffb49a),
  });

  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: baseSkinColor.clone().lerp(new THREE.Color(0x522512), 0.10),
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xffc0a0),
  });
  const lashRimMat = new THREE.MeshStandardMaterial({
    color: 0x1a0d07,
    roughness: 0.55,
  });

  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: 0xffffff,
    emissiveIntensity: 0.14,
  });

  const hairMaps = createStylizedHairMaps(maxAnisotropy);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairMaps.map,
    normalMap: hairMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.76,
    metalness: 0.01,
    sheen: 0.24,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x754b32),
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

  // Existing Football Boots Palette (Pearl-White for user squad, Dark-Gold for rival)
  const bootUpperMat = new THREE.MeshPhysicalMaterial({
    color: isUserTeam ? 0xf5f5f4 : 0x1c1917,
    roughness: 0.32,
    metalness: 0.08,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  });
  const bootSoleBandMat = new THREE.MeshStandardMaterial({
    color: 0xfafaf9,
    roughness: 0.48,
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
    new THREE.PlaneGeometry(1.4, 1.4),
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
    new THREE.RingGeometry(0.50, 0.62, 36),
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

  // 4. Skeletal Pelvis & Spine Hierarchy (Pelvis at y = 0.92m for SceneManager compatibility)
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
  torso.position.y = 0.215;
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
    new THREE.TorusGeometry(0.075, 0.011, 12, 28),
    preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
  );
  collarOuter.rotation.x = Math.PI / 2 + 0.08;
  collarOuter.scale.set(1.06, 0.94, 1.0);
  collarOuter.position.set(0, 0.434, -0.003);
  spineGroup.add(collarOuter);

  const tankCollarGroup = new THREE.Group();
  tankCollarGroup.position.set(0, 0.432, -0.004);
  tankCollarGroup.rotation.x = Math.PI / 2 + 0.08;
  tankCollarGroup.scale.set(1.08, 0.96, 1.0);
  [
    { r: 0.073, t: 0.007, mat: rastaRedMat, zOff: -0.003 },
    { r: 0.081, t: 0.007, mat: rastaGoldMat, zOff: 0 },
    { r: 0.089, t: 0.007, mat: rastaGreenMat, zOff: 0.003 },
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

  // 5. Big Adorable Round Kid Head, Sparkling Eyes, Button Nose, Rounded Ears & Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.464, 0.004);

  const neckMesh = new THREE.Mesh(
    getStylizedNeckGeometry(),
    hasTattoos ? tattooSkinMat : skinMat
  );
  neckMesh.position.set(0, -0.012, 0.002);
  neckMesh.castShadow = true;
  headGroup.add(neckMesh);

  const skullCenter = new THREE.Group();
  skullCenter.position.set(0, 0.215, -0.006);
  skullCenter.scale.setScalar(1.86);
  headGroup.add(skullCenter);

  const headMesh = new THREE.Mesh(
    getStylizedHeadGeometry(diversity.faceShape),
    headFaceMat
  );
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  skullCenter.add(headMesh);

  // 100% 3D Layered Concentric Anime / Pop-Mart Kid Eyes (Zero UV Stretch)
  const makeEyeCap = (r: number, alpha: number) => {
    const cap = new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, alpha);
    cap.rotateX(-Math.PI / 2); // aims cap center dead-front (-Z)
    return cap;
  };
  const scleraGeo = new THREE.SphereGeometry(0.0255, 28, 22);
  const irisRimGeo = makeEyeCap(0.0260, 0.64);
  const irisMainGeo = makeEyeCap(0.0262, 0.59);
  const irisGlowGeo = makeEyeCap(0.0264, 0.34);
  const pupilGeo = makeEyeCap(0.0266, 0.32);
  const glintBigGeo = makeEyeCap(0.0269, 0.145);
  const glintSmallGeo = makeEyeCap(0.0269, 0.065);

  const irisColors = [0x5c2d14, 0x7a441a, 0x3d2011];
  const irisGlowColors = [0xb86a35, 0xd48c3e, 0x854e2c];
  const irisIdx = Math.abs(diversity.irisVariant) % 3;

  const irisRimMat = new THREE.MeshStandardMaterial({ color: 0x1a0b05, roughness: 0.15 });
  const irisMainMat = new THREE.MeshStandardMaterial({
    color: irisColors[irisIdx],
    roughness: 0.18,
  });
  const irisGlowMat = new THREE.MeshBasicMaterial({ color: irisGlowColors[irisIdx] });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x080403, roughness: 0.1 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const upperLidGeo = new THREE.SphereGeometry(
    0.0276,
    24,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.34
  );
  upperLidGeo.rotateX(0.32); // keeps eyes completely wide open at neutral lidRotX=0.16

  const browMat = new THREE.MeshPhysicalMaterial({
    color: 0x24140c,
    roughness: 0.68,
    sheen: 0.20,
    sheenColor: 0x5c3824,
  });

  const eyeRigRefs: { eye: THREE.Mesh; upperLid: THREE.Mesh }[] = [];
  [-1, 1].forEach((side) => {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.position.set(side * 0.044, 0.010, -0.100);
    eyeSocketGroup.rotation.set(0, -side * 0.14, side * 0.04);
    eyeSocketGroup.scale.set(0.90, 1.06, 0.78);

    const eyeMesh = new THREE.Mesh(scleraGeo, scleraMat);

    eyeMesh.add(new THREE.Mesh(irisRimGeo, irisRimMat));
    eyeMesh.add(new THREE.Mesh(irisMainGeo, irisMainMat));

    const glowCap = new THREE.Mesh(irisGlowGeo, irisGlowMat);
    glowCap.rotation.x = 0.18;
    eyeMesh.add(glowCap);

    eyeMesh.add(new THREE.Mesh(pupilGeo, pupilMat));

    const bigCatchlight = new THREE.Mesh(glintBigGeo, catchlightMat);
    bigCatchlight.rotation.set(-0.23, 0.22, 0);
    eyeMesh.add(bigCatchlight);

    const smallCatchlight = new THREE.Mesh(glintSmallGeo, catchlightMat);
    smallCatchlight.rotation.set(0.25, -0.20, 0);
    eyeMesh.add(smallCatchlight);

    eyeSocketGroup.add(eyeMesh);

    // Thick tapered curved 3D dark upper lash arc
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.025, 0.004, -0.010),
      new THREE.Vector3(0, 0.027, -0.016),
      new THREE.Vector3(side * 0.026, 0.002, -0.008),
    ]);
    const lashMesh = new THREE.Mesh(
      createTaperedHairStrandGeometry(lashCurve, 0.0042, 12, 8),
      lashRimMat
    );
    eyeSocketGroup.add(lashMesh);

    const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
    upperLid.rotation.x = 0.16;
    eyeSocketGroup.add(upperLid);

    skullCenter.add(eyeSocketGroup);
    eyeRigRefs.push({ eye: eyeMesh, upperLid });

    // Contoured chunky pill eyebrows hugging forehead curve cleanly
    const p0 = new THREE.Vector3(
      side * 0.020,
      0.048 + diversity.browTilt * 0.08,
      -0.111
    );
    const p1 = new THREE.Vector3(side * 0.044, 0.054, -0.106);
    const p2 = new THREE.Vector3(
      side * 0.068,
      0.046 - diversity.browTilt * 0.08,
      -0.097
    );
    const browCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const browMesh = new THREE.Mesh(
      new THREE.TubeGeometry(browCurve, 12, 0.0068, 10, false),
      browMat
    );
    skullCenter.add(browMesh);

    [p0, p2].forEach((pt) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 10, 8), browMat);
      cap.position.copy(pt);
      skullCenter.add(cap);
    });
  });

  const leftEye = eyeRigRefs[0].eye;
  const rightEye = eyeRigRefs[1].eye;
  const leftUpperLid = eyeRigRefs[0].upperLid;
  const rightUpperLid = eyeRigRefs[1].upperLid;

  // 3D Curved Open Smiling Mouth (Dark Maroon D-Cavity + White Upper Teeth + Cute Rosy Tongue)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.052, 0);

  const cavityShape = new THREE.Shape();
  cavityShape.moveTo(-0.028, 0.008);
  cavityShape.quadraticCurveTo(0, 0.005, 0.028, 0.008);
  cavityShape.bezierCurveTo(0.026, -0.019, -0.026, -0.019, -0.028, 0.008);
  const cavityMesh = new THREE.Mesh(
    createCurvedFacePatch(cavityShape, -0.1095, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x3a0c0e, roughness: 0.95 })
  );
  mouthGroup.add(cavityMesh);

  if (!hasDiamondGrillz) {
    const teethShape = new THREE.Shape();
    teethShape.moveTo(-0.0245, 0.007);
    teethShape.quadraticCurveTo(0, 0.0045, 0.0245, 0.007);
    teethShape.quadraticCurveTo(0.021, 0.0005, 0, 0.0005);
    teethShape.quadraticCurveTo(-0.021, 0.0005, -0.0245, 0.007);
    const teethMesh = new THREE.Mesh(
      createCurvedFacePatch(teethShape, -0.1106, 4.2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.22,
        emissive: 0xffffff,
        emissiveIntensity: 0.16,
      })
    );
    mouthGroup.add(teethMesh);
  }

  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.017, -0.006);
  tongueShape.quadraticCurveTo(0, -0.003, 0.017, -0.006);
  tongueShape.quadraticCurveTo(0.014, -0.017, 0, -0.017);
  tongueShape.quadraticCurveTo(-0.014, -0.017, -0.017, -0.006);
  const tongueMesh = new THREE.Mesh(
    createCurvedFacePatch(tongueShape, -0.1105, 4.2),
    new THREE.MeshStandardMaterial({
      color: 0xe86b7d,
      roughness: 0.45,
      emissive: 0xe86b7d,
      emissiveIntensity: 0.10,
    })
  );
  mouthGroup.add(tongueMesh);
  skullCenter.add(mouthGroup);

  // Plump Cute Rounded Kid Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(getStylizedEarGeometry(side), skinMat);
    ear.position.set(side * 0.128, -0.006, -0.002);
    ear.rotation.y = -side * 0.28;
    ear.castShadow = true;
    skullCenter.add(ear);

    const earConcha = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 12, 10),
      warmFlushMat
    );
    earConcha.scale.set(0.24, 0.92, 0.56);
    earConcha.position.set(side * 0.130, -0.006, -0.003);
    earConcha.rotation.y = -side * 0.28;
    skullCenter.add(earConcha);
  });

  // Sleek Rounded Translucent Kid Sunglasses (big sparkling kid eyes remain stylishly visible)
  if (hasSunglasses) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x111114,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x090b12,
      roughness: 0.05,
      metalness: 0.18,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.48,
    });
    const shadesGroup = new THREE.Group();
    shadesGroup.position.set(0, 0.010, -0.014);

    const bridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0036, 0.022, 6, 10),
      frameMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.006, -0.114);
    shadesGroup.add(bridge);

    [-1, 1].forEach((side) => {
      const lensAssembly = new THREE.Group();
      lensAssembly.position.set(side * 0.044, 0, -0.112);
      lensAssembly.rotation.y = -side * 0.14;

      const outerRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.027, 0.0038, 10, 24),
        frameMat
      );
      lensAssembly.add(outerRim);

      const darkLens = new THREE.Mesh(
        new THREE.CircleGeometry(0.0255, 24),
        lensMat
      );
      darkLens.rotation.y = Math.PI;
      lensAssembly.add(darkLens);

      shadesGroup.add(lensAssembly);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.071, 0.008, -0.106),
        new THREE.Vector3(side * 0.112, 0.008, -0.064),
        new THREE.Vector3(side * 0.122, 0.002, -0.002),
        new THREE.Vector3(side * 0.118, -0.006, 0.022),
      ]);
      const templeArm = new THREE.Mesh(
        new THREE.TubeGeometry(armCurve, 12, 0.0034, 8, false),
        frameMat
      );
      shadesGroup.add(templeArm);
    });
    skullCenter.add(shadesGroup);
  }

  // Diamond Grillz Option (seated cleanly inside the upper edge of the 3D smile)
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
    const toothGeo = new THREE.BoxGeometry(0.0062, 0.0064, 0.0038);
    const diamondGeo = new THREE.OctahedronGeometry(0.0018, 0);
    const grillzGroup = new THREE.Group();

    [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((slot, idx) => {
      const tx = slot * 0.0068;
      const archZ = -0.112 + Math.abs(slot) * 0.0018;
      const toothMesh = new THREE.Mesh(toothGeo, silverToothMat);
      toothMesh.position.set(tx, -0.047, archZ);
      toothMesh.rotation.y = -slot * 0.11;
      grillzGroup.add(toothMesh);

      if (idx >= 1 && idx <= 4) {
        const gem = new THREE.Mesh(diamondGeo, diamondGemMat);
        gem.position.set(tx, -0.0468, archZ - 0.0020);
        grillzGroup.add(gem);
      }
    });
    skullCenter.add(grillzGroup);
  }

  // Tapered 3D Sculpted Kid Hairstyles + Cute Beanie for Goalkeepers
  if (isKeeper || hairStyle === 'waves_fade') {
    const bangsHair = new THREE.Mesh(getStylizedBangsHairGeometry(), hairMat);
    bangsHair.castShadow = true;
    skullCenter.add(bangsHair);

    if (isKeeper) {
      // Cute ribbed knit beanie in team primary color with warm-tan front patch
      const beanieMat = new THREE.MeshPhysicalMaterial({
        color: preset.primaryColor,
        roughness: 0.85,
        sheen: 0.35,
        sheenRoughness: 0.8,
      });
      const beanieGroup = new THREE.Group();

      const beanieDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.136, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
        beanieMat
      );
      beanieDome.scale.set(1.04, 0.92, 1.02);
      beanieDome.rotation.x = 0.22;
      beanieDome.position.set(0, 0.020, 0.012);
      beanieDome.castShadow = true;
      beanieGroup.add(beanieDome);

      const beanieCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.133, 0.020, 12, 32),
        beanieMat
      );
      beanieCuff.rotation.x = Math.PI / 2 + 0.22;
      beanieCuff.scale.set(1.04, 1.02, 1.08);
      beanieCuff.position.set(0, 0.058, 0.004);
      beanieCuff.castShadow = true;
      beanieGroup.add(beanieCuff);

      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.020, 0.008),
        new THREE.MeshStandardMaterial({ color: 0xb47744, roughness: 0.72 })
      );
      patch.position.set(0, 0.088, -0.128);
      patch.rotation.x = -0.22;
      beanieGroup.add(patch);

      skullCenter.add(beanieGroup);
    }
  } else if (hairStyle === 'short_curls_fade') {
    const crownCrop = new THREE.Mesh(getStylizedCurlCrownGeometry(false), hairMat);
    crownCrop.castShadow = true;
    skullCenter.add(crownCrop);
  } else if (hairStyle === 'cornrows') {
    const baseCap = new THREE.Mesh(getKidHairBaseCapGeometry(), hairMat);
    baseCap.castShadow = true;
    skullCenter.add(baseCap);

    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xf5c445,
      metalness: 0.85,
      roughness: 0.24,
    });
    [-0.072, -0.048, -0.024, 0, 0.024, 0.048, 0.072].forEach((rx, idx) => {
      const archDrop = Math.abs(rx) * 0.20;
      const pts: THREE.Vector3[] = [];
      for (let seg = 0; seg <= 9; seg++) {
        const t = seg / 9;
        const angle = -0.56 + t * 2.04;
        const radius = 0.134 - archDrop * 0.12;
        pts.push(
          new THREE.Vector3(
            rx * (1 - t * 0.18),
            Math.cos(angle) * radius * 0.94 + 0.012,
            Math.sin(angle) * radius + 0.006
          )
        );
      }
      pts.push(new THREE.Vector3(rx * 0.78, -0.070, 0.116));
      pts.push(new THREE.Vector3(rx * 0.75, -0.104, 0.124));
      const braidCurve = new THREE.CatmullRomCurve3(pts);
      const braidMesh = new THREE.Mesh(
        createTaperedHairStrandGeometry(braidCurve, 0.0135, 22, 8),
        hairMat
      );
      braidMesh.castShadow = true;
      skullCenter.add(braidMesh);

      if (idx % 2 === 1) {
        const bead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.013, 0.012, 10),
          beadMat
        );
        bead.position.set(rx * 0.76, -0.088, 0.120);
        skullCenter.add(bead);
      }
    });
  } else if (hairStyle === 'dreadlocks') {
    const baseCap = new THREE.Mesh(getKidHairBaseCapGeometry(), hairMat);
    baseCap.castShadow = true;
    skullCenter.add(baseCap);

    const locAngles = [
      -1.74, -1.48, -1.22, -0.95, -0.68, -0.42, -0.18,
      0.18, 0.42, 0.68, 0.95, 1.22, 1.48, 1.74,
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
      const startX = sideSin * 0.086;
      const startZ = backCos * 0.080 - 0.01;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX * 0.44, 0.118, startZ * 0.44 - 0.018),
        new THREE.Vector3(startX, 0.086, startZ + (isFrontTemple ? -0.012 : 0.015)),
        new THREE.Vector3(
          sideSin * (isFrontTemple ? 0.126 : 0.128),
          0.004,
          backCos * 0.122 + (isFrontTemple ? -0.032 : 0.012)
        ),
        new THREE.Vector3(
          sideSin * (isFrontTemple ? 0.130 : 0.134),
          -0.082 - (idx % 2) * 0.018,
          backCos * 0.126 + (isFrontTemple ? -0.022 : 0.022)
        ),
      ]);
      const locMesh = new THREE.Mesh(
        createTaperedHairStrandGeometry(curve, 0.0155, 16, 8),
        hairMat
      );
      locMesh.castShadow = true;
      skullCenter.add(locMesh);

      if (isFrontTemple && idx % 2 === 0) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.014, 10),
          goldCuffMat
        );
        cuff.position.set(sideSin * 0.128, -0.042, backCos * 0.124 - 0.026);
        skullCenter.add(cuff);
      }
    });
  } else {
    // afro_fade: Big cloud-sculpted kid puff crown
    const highTopCrop = new THREE.Mesh(getStylizedCurlCrownGeometry(true), hairMat);
    highTopCrop.castShadow = true;
    skullCenter.add(highTopCrop);
  }

  spineGroup.add(headGroup);

  // 6. Cute Compact Kid Arms, Elbows, Forearms & Chunky 5-Finger Hands
  const armSleeveMeshes: THREE.Mesh[] = [];
  const armBareUpperMeshes: THREE.Mesh[] = [];
  const armSleeveCuffs: THREE.Mesh[] = [];
  const tankArmholeTrims: THREE.Group[] = [];
  const elbowRefs: THREE.Group[] = [];

  const buildArm = (side: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.186, 0.368, 0.004);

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
    bareUpperArm.position.y = -0.10;
    bareUpperArm.castShadow = true;
    upperArmPose.add(bareUpperArm);
    armBareUpperMeshes.push(bareUpperArm);

    const sleeve = new THREE.Mesh(getStylizedSleeveGeometry(), jerseyMaterial);
    sleeve.position.y = -0.064;
    sleeve.castShadow = true;
    upperArmPose.add(sleeve);
    armSleeveMeshes.push(sleeve);

    const sleeveCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.0056, 10, 24),
      preset.id === 'fty_free_the_youth' ? blackCollarMat : accentTrimMat
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.124;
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
    elbowGroup.position.set(0, -0.20, 0);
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
    forearm.position.y = -0.092;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    if (isKeeper || side < 0) {
      const wristBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.034, 0.022, 16),
        new THREE.MeshStandardMaterial({
          color: isKeeper ? 0x111111 : 0xfafaf9,
          roughness: 0.45,
        })
      );
      wristBand.position.y = -0.174;
      elbowGroup.add(wristBand);
    }

    // Cute Chunky 5-Finger Kid Hand
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.20, -0.002);
    const activeHandMat = isKeeper ? gkGloveMat : skinMat;
    const scaleMult = isKeeper ? 1.22 : 1.0;

    const palmMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.038 * scaleMult, 16, 16),
      activeHandMat
    );
    palmMesh.scale.set(0.68, 1.04, 1.02);
    palmMesh.castShadow = true;
    handGroup.add(palmMesh);

    const thumbMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0102 * scaleMult, 0.022 * scaleMult, 8, 10),
      isKeeper ? gkGloveMat : warmFlushMat
    );
    thumbMesh.position.set(-side * 0.018 * scaleMult, -0.004, -0.025 * scaleMult);
    thumbMesh.rotation.x = 0.52;
    thumbMesh.rotation.z = side * 0.25;
    handGroup.add(thumbMesh);

    const fingerSpecs: [number, number, number, number][] = [
      [-0.020, 0.024, 0.0098, -0.10],
      [-0.007, 0.028, 0.0104, -0.03],
      [0.007, 0.026, 0.0100, 0.04],
      [0.019, 0.022, 0.0094, 0.12],
    ];
    fingerSpecs.forEach(([fz, flen, frad, splayX]) => {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(frad * scaleMult, flen * scaleMult, 6, 8),
        activeHandMat
      );
      finger.position.set(side * 0.003 * scaleMult, -0.034 * scaleMult, fz * scaleMult);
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

  // 7. Kid Legs, Shorts, Socks & Oversized Chunky Moulded Football Sneakers (ground contact at y = -0.92)
  const kneeRefs: THREE.Group[] = [];
  const ankleRefs: THREE.Group[] = [];
  const legSkinMat = hasTattoos ? tattooSkinMat : skinMat;

  const buildLeg = (side: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.098, -0.02, 0);

    const shortLeg = new THREE.Mesh(
      getStylizedThighShortsGeometry(),
      side < 0 ? shortsMaterial : shortsPelvisMat
    );
    shortLeg.position.y = -0.100;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    const lowerThigh = new THREE.Mesh(getStylizedLowerThighGeometry(), legSkinMat);
    lowerThigh.position.y = -0.305;
    lowerThigh.castShadow = true;
    legGroup.add(lowerThigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.40, 0);
    kneeRefs.push(kneeGroup);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 18, 16),
      legSkinMat
    );
    kneeJoint.scale.set(0.96, 1.0, 1.02);
    kneeGroup.add(kneeJoint);

    const sockShin = new THREE.Mesh(getStylizedCalfSockGeometry(), socksMaterial);
    sockShin.castShadow = true;
    kneeGroup.add(sockShin);

    const ankleGroup = new THREE.Group();
    ankleGroup.position.set(0, -0.37, 0);
    ankleRefs.push(ankleGroup);

    const ankleJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 14, 12),
      ankleSockMat
    );
    ankleGroup.add(ankleJoint);

    // Chunky oversized kid football sneaker/cleat touching exact -0.062 below shoeGroup (-0.92 total)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.068, -0.032);

    const ankleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.052, 0.040, 18),
      bootUpperMat
    );
    ankleCollar.position.set(0, 0.042, 0.032);
    shoeGroup.add(ankleCollar);

    const bootBody = new THREE.Mesh(getStylizedBootGeometry(), bootUpperMat);
    bootBody.castShadow = true;
    bootBody.receiveShadow = true;
    shoeGroup.add(bootBody);

    const soleBand = new THREE.Mesh(getStylizedBootSoleBandGeometry(), bootSoleBandMat);
    soleBand.position.set(0, -0.036, 0);
    shoeGroup.add(soleBand);

    [-0.048, -0.022, 0.004].forEach((lz) => {
      const lace = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0050, 0.040, 6, 8),
        bootStripeMat
      );
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.042, lz);
      shoeGroup.add(lace);
    });

    [
      [-0.032, -0.095],
      [0.032, -0.095],
      [-0.036, -0.018],
      [0.036, -0.018],
      [-0.030, 0.072],
      [0.030, 0.072],
    ].forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.006, 0.014, 10),
        bootStripeMat
      );
      stud.position.set(sx, -0.055, sz);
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
  crownHalo.position.set(0, 1.66, 0);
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
