import * as THREE from 'three';
export type { PlayerRig, PlayerAppearanceOptions } from './characterBuilder';
export { buildStylizedPlayerMesh as createGhanaianPlayerMesh } from './characterBuilder';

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
