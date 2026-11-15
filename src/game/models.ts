import * as THREE from 'three';
import { JerseyPreset } from './types';
import { createJerseyTexture } from './textures';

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
 * Builds a tactile, studio-sculpted 3D character matching Reference Image 1:
 * - Soft-matte PBR skin with warm subsurface sheen
 * - Sculpted ears, rounded button nose, glossy dark bead eyes, arched eyebrows, curly hair puffs
 * - Relaxed short-sleeve jersey with crew-neck collar ring and rolled sleeve cuffs
 * - Cuffed shorts with hem folds and chunky two-tone molded sneakers/boots
 */
export function createGhanaianPlayerMesh(
  preset: JerseyPreset,
  playerNumber: number,
  skinHex: number,
  isUserTeam: boolean,
  maxAnisotropy: number,
  shadowTex: THREE.CanvasTexture
): PlayerRig {
  const group = new THREE.Group();
  const bodyPoseGroup = new THREE.Group();
  group.add(bodyPoseGroup);

  // Tactile soft-matte skin material (Reference Image 1 clay/vinyl studio finish)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: 0.54,
    metalness: 0.02,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffcfa3),
    clearcoat: 0.06,
    clearcoatRoughness: 0.5,
  });

  // Slightly warmer blush nose tint
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(skinHex).lerp(new THREE.Color(0x8c3b2b), 0.18),
    roughness: 0.5,
    metalness: 0.02,
  });

  // Soft dark curly hair material
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c1613,
    roughness: 0.78,
    metalness: 0.03,
    sheen: 0.2,
  });

  // Glossy dark bead eyes (like Reference Image 1)
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f0e0d,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // Tactile cotton jersey with fabric sheen
  const jerseyTex = createJerseyTexture(preset, playerNumber, maxAnisotropy);
  const jerseyMaterial = new THREE.MeshPhysicalMaterial({
    map: jerseyTex,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.8,
  });

  // Cuffed khaki / kit shorts material
  const shortsMaterial = new THREE.MeshPhysicalMaterial({
    color: preset.shortsColor,
    roughness: 0.8,
    metalness: 0.02,
    sheen: 0.35,
  });

  // Chunky Sneaker / Boot Uppers & Thick Cream Soles (Reference Image 1 footwear style)
  const shoeUpperMat = new THREE.MeshPhysicalMaterial({
    color: isUserTeam ? 0xe6d5a7 : 0x292524,
    roughness: 0.62,
    metalness: 0.05,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xd6c496,
    roughness: 0.75,
    metalness: 0.02,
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

  // 2. Subtle Glass-Gold Ground Ring Indicator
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

  // 3. Sculpted Rounded Torso (Reference Image 1 friendly proportions)
  const torsoGeo = new THREE.CylinderGeometry(0.28, 0.31, 0.64, 24);
  const torso = new THREE.Mesh(torsoGeo, jerseyMaterial);
  torso.position.y = 1.06;
  torso.rotation.y = Math.PI / 2;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPoseGroup.add(torso);

  // Ribbed Crew-Neck Collar Ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.032, 12, 24),
    jerseyMaterial
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.38, 0);
  bodyPoseGroup.add(collar);

  // 4. Pelvis / Shorts Base
  const hipsGeo = new THREE.CylinderGeometry(0.3, 0.29, 0.24, 20);
  const hips = new THREE.Mesh(hipsGeo, shortsMaterial);
  hips.position.y = 0.68;
  hips.castShadow = true;
  bodyPoseGroup.add(hips);

  // 5. Sculpted 3D Head Group (Head + Ears + Button Nose + Glossy Eyes + Eyebrows + Curly Hair)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);

  // Main rounded head sphere (facing -Z forward)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 28), skinMat);
  headMesh.scale.set(1.04, 1.0, 0.98);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Left & Right Sculpted Rounded Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), skinMat);
    ear.scale.set(0.55, 1.05, 0.85);
    ear.position.set(side * 0.275, -0.01, -0.01);
    ear.castShadow = true;
    headGroup.add(ear);
  });

  // Cute Rounded Button Nose on front face (-Z is forward!)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 16), noseMat);
  nose.scale.set(0.95, 1.1, 0.95);
  nose.position.set(0, -0.01, -0.265);
  headGroup.add(nose);

  // Glossy Dark Bead Eyes + Arched Eyebrows
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 14), eyeMat);
    eye.scale.set(0.9, 1.25, 0.7);
    eye.position.set(side * 0.088, 0.035, -0.252);
    headGroup.add(eye);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.042, 6, 8),
      hairMat
    );
    brow.rotation.z = Math.PI / 2 - side * 0.14;
    brow.position.set(side * 0.09, 0.105, -0.245);
    headGroup.add(brow);
  });

  // Subtle calm mouth line
  const mouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.042, 6, 8),
    hairMat
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.095, -0.252);
  headGroup.add(mouth);

  // Sculpted Voluminous Curly Hair Puffs (matching Reference Image 1 hair silhouette)
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 20, 20),
    hairMat
  );
  hairBase.position.set(0, 0.07, 0.025);
  hairBase.scale.set(1.06, 0.95, 1.04);
  headGroup.add(hairBase);

  const curlPositions: [number, number, number, number][] = [
    [0, 0.25, -0.08, 0.11],
    [-0.12, 0.23, -0.1, 0.1],
    [0.12, 0.23, -0.1, 0.1],
    [-0.19, 0.16, -0.04, 0.095],
    [0.19, 0.16, -0.04, 0.095],
    [0, 0.22, -0.18, 0.088],
    [-0.08, 0.2, -0.19, 0.082],
    [0.08, 0.2, -0.19, 0.082],
    [0, 0.26, 0.06, 0.11],
  ];
  curlPositions.forEach(([cx, cy, cz, cr]) => {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 12), hairMat);
    curl.position.set(cx, cy, cz);
    curl.castShadow = true;
    headGroup.add(curl);
  });

  bodyPoseGroup.add(headGroup);

  // 6. Articulated Arms with Rolled Sleeve Cuffs & Wristwatch/Wristband
  const buildArm = (side: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.34, 1.28, 0);

    // Relaxed T-shirt sleeve
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.11, 0.22, 16),
      jerseyMaterial
    );
    sleeve.position.y = -0.09;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    // Rolled sleeve cuff ring (like Reference Image 1)
    const sleeveCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.022, 10, 20),
      jerseyMaterial
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.19;
    armGroup.add(sleeveCuff);

    // Soft rounded forearm & hand
    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.22, 10, 16),
      skinMat
    );
    forearm.position.y = -0.32;
    forearm.castShadow = true;
    armGroup.add(forearm);

    // Sport wristband / watch detail
    const wristBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.074, 0.048, 16),
      new THREE.MeshStandardMaterial({
        color: side === 1 ? 0x1c1917 : 0xf5c445,
        roughness: 0.4,
      })
    );
    wristBand.position.y = -0.37;
    armGroup.add(wristBand);

    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPoseGroup.add(leftArm, rightArm);

  // 7. Articulated Legs with Cuffed Shorts & Chunky Two-Tone Sneakers/Boots
  const buildLeg = (side: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.14, 0.62, 0);

    // Shorts leg
    const shortLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.12, 0.22, 16),
      shortsMaterial
    );
    shortLeg.position.y = -0.09;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    // Rolled shorts cuff fold (like Reference Image 1)
    const shortCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.024, 10, 20),
      shortsMaterial
    );
    shortCuff.rotation.x = Math.PI / 2;
    shortCuff.position.y = -0.19;
    legGroup.add(shortCuff);

    // Lower leg skin
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.076, 0.26, 16),
      skinMat
    );
    shin.position.y = -0.34;
    shin.castShadow = true;
    legGroup.add(shin);

    // Chunky Sculpted Sneaker / Boot (Upper + Rounded Toe + Thick Rubber Outsole)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.52, -0.04);

    // Thick outsole
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.175, 0.055, 0.31),
      shoeSoleMat
    );
    sole.position.y = -0.05;
    sole.castShadow = true;
    shoeGroup.add(sole);

    // Upper body of shoe
    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.09, 0.26),
      shoeUpperMat
    );
    upper.position.set(0, 0.01, 0.01);
    upper.castShadow = true;
    shoeGroup.add(upper);

    // Rounded toe cap
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 16, 12),
      shoeUpperMat
    );
    toeCap.scale.set(1.0, 0.68, 1.1);
    toeCap.position.set(0, -0.005, -0.11);
    shoeGroup.add(toeCap);

    legGroup.add(shoeGroup);
    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPoseGroup.add(leftLeg, rightLeg);

  // 8. Active Controlled Star Floating Warm Champagne Halo Ring
  const crownHalo = new THREE.Group();
  crownHalo.position.set(0, 2.15, 0);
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

  // 4. Cheering Local Ghanaian Spectators along the park banks
  const fanColors = [0x4d6b47, 0xd9b36c, 0xa8423f, 0xe7e5e4];
  const fanSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0x4a2e1d,
    roughness: 0.58,
    sheen: 0.3,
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

    const shirtMat = new THREE.MeshPhysicalMaterial({
      color: fanColors[idx % fanColors.length],
      roughness: 0.78,
      sheen: 0.3,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x786554,
      roughness: 0.85,
    });

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.72, 12), pantsMat);
    legs.position.y = 0.36;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.6, 16), shirtMat);
    body.position.y = 0.98;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), fanSkinMat);
    head.position.y = 1.46;

    fanGroup.add(legs, body, head);

    let flagPole: THREE.Group | undefined;
    if (idx % 2 === 0) {
      flagPole = new THREE.Group();
      flagPole.position.set(0.26, 1.12, 0.1);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8),
        woodPlankMat
      );
      stick.position.y = 0.45;
      const miniFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.42), bannerFlagMat);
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
