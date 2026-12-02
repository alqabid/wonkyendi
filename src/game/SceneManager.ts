import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GutterMatchState,
  JERSEY_PRESETS,
  GHANA_PLAYERS,
  KUMASI_UNITED_PLAYERS,
  JerseyPreset,
  JerseyPresetId,
  CupStakeId,
  CUP_STAKES,
  CelebrationMove,
  TeamChoiceId,
  MultiplayerInputPacket,
  MultiplayerMatchSnapshot,
  MultiplayerImpactCue,
  MultiplayerEmoteCue,
  getDistinctJerseyId,
} from './types';
import {
  createGhanaFlagTexture,
  createPitchTexture,
  createSoccerBallTexture,
  createConcreteGutterTexture,
  createJerseyTexture,
} from './textures';
import {
  createGhanaianPlayerMesh,
  createSingleGoalGroup,
  createOutdoorGhanaEnvironment,
  createContactShadowTexture,
  createTrophyPedestalGroup,
  PlayerRig,
  GoalRig,
  CrowdFan,
  TrophyPedestalRig,
} from './models';
import { soundEngine } from './audio';

interface ActorEntity {
  id: string;
  profileId: string;
  name: string;
  number: number;
  team: 'player' | 'rival';
  role: 'attacker' | 'left_wing' | 'right_wing' | 'defender' | 'keeper';
  isUserControlled: boolean;
  rig: PlayerRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  homePos: THREE.Vector3;
  facingAngle: number;
  prevFacingAngle: number;
  prevSpeed: number;
  turnBank: number;
  accelLean: number;
  blinkTimer: number;
  animPhase: number;
  kickTimer: number;
  tackleTimer: number;
  tackleCooldown: number;
  fallTimer: number; // > 0 when knocked down flat on the pitch after a slide tackle!
  headerTimer?: number; // > 0 when leaping for an athletic header shot!
  gkCatchHoldTimer?: number; // > 0 when goalkeeper is holding a caught ball in both hands on the turf!
  aiWindupTimer: number;
  speedStat: number;
  powerStat: number;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

// Reusable module-scope math helpers (Zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();

export class SceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private frameId: number = 0;
  private isDisposed: boolean = false;
  private clock: THREE.Clock;
  private resizeObserver?: ResizeObserver;

  // Game Entities (5v5 = 10 players on the pitch)
  private actors: ActorEntity[] = [];
  private userActor!: ActorEntity;
  private p2Actor!: ActorEntity;
  private playerKeeper!: ActorEntity;
  private rivalKeeper!: ActorEntity;

  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private ballTrailPoints: THREE.Vector3[] = [];
  private ballTrailLine!: THREE.Line;
  private ballPos = new THREE.Vector3(0, 0.24, 0);
  private ballVel = new THREE.Vector3(0, 0, 0);
  private ballSpin = 0;
  private ballOwner: ActorEntity | null = null;
  private ballPickupLockTimer = 0;
  private lastShotOriginDist = 0;
  private currentShotSaveable = false;

  // Two Goals (North Goal at z = -17.0, South Goal at z = +16.0) + 3D Trophy Cup Pedestal
  private northGoalRig!: GoalRig;
  private southGoalRig!: GoalRig;
  private trophyPedestal!: TrophyPedestalRig;

  private crowdFans: CrowdFan[] = [];
  private palmCanopies: THREE.Group[] = [];
  private contactShadowTex!: THREE.CanvasTexture;
  private flagTexture!: THREE.CanvasTexture;
  private introStudioLight!: THREE.DirectionalLight;
  private introShadowBackdrop!: THREE.Mesh;
  private introShadowMat!: THREE.MeshBasicMaterial;

  // Pooled particles (laterite dust & goal celebration confetti)
  private particles: ParticleItem[] = [];
  private particleGroup = new THREE.Group();

  // Aim arrow on ground when charging shot
  private aimArrowGroup = new THREE.Group();

  // Input state (Keyboard + Touch Virtual Joystick / Gamepad)
  private keysHeld = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprintHeld = false;
  private touchTackleHeld = false;
  private tackleHoldSuppressedAfterWin = false;
  private tackleForceContactTimer = 0;
  private pendingPassTarget: ActorEntity | null = null;
  private pendingPassTimer = 0;
  private recentPassReceivers: string[] = [];
  private isChargingShot = false;
  private shotChargeValue = 0;
  private touchTriangleHeld = false;
  private trianglePressTime = 0;
  private touchCircleHeld = false;
  private circlePressTime = 0;
  private circleStartedWithBall = false;
  private skillDribbleStepTimer = 0;
  private p2SkillDribbleStepTimer = 0;
  private lastReactSyncTime = 0;
  private lastSyncedShotCharge = 0;
  private lastSyncedStamina = 100;
  private lastSlidePressTime = 0;
  private rivalTeamSlideCooldown = 5.0;

  // Feel, Multi-Camera Coordination & Celebration State
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private goalResetTimer = 0;
  private nextKickoffTeam: 'player' | 'rival' = 'player';
  private titleOrbitAngle = 0;
  private currentLookAt = new THREE.Vector3(0, 1.0, -4);
  private camVelLead = new THREE.Vector3(0, 0, 0);
  private currentRoll = 0;
  private currentLiveZoom = 0.25;
  private autoSwitchCooldown = 0;
  private nextSwitchCandidate: ActorEntity | null = null;
  private celebratingScorer: ActorEntity | null = null;
  private celebrationAnimTimer = 0;
  private confettiSpawnTimer = 0;
  private matchClockAccumulator = 0;
  private teamKickoffIntroTimer = 0;

  // State synchronization with React HUD
  private state: GutterMatchState;
  private onStateUpdate: (nextState: GutterMatchState) => void;

  // Real-Time Online Multiplayer State ('none' = Play Against Computer)
  private multiplayerRole: 'none' | 'host' | 'guest' = 'none';
  private p1TeamId: TeamChoiceId = 'ghana_stars';
  private p2TeamId: TeamChoiceId = 'kumasi_united';
  private p1JerseyId: JerseyPresetId = 'green_accra';
  private p2JerseyId: JerseyPresetId = 'red_kumasi';
  private p2Stamina = 100;
  private p2IsChargingShot = false;
  private p2ShotChargeValue = 0;
  private p2TackleHoldSuppressedAfterWin = false;
  private p2TackleForceContactTimer = 0;
  private p2RecentPassReceivers: string[] = [];
  private p2AutoSwitchCooldown = 0;
  private lastP2SlidePressTime = 0;
  private remoteP2Input: MultiplayerInputPacket = {
    seq: 0,
    moveX: 0,
    moveZ: 0,
    sprint: false,
    tackleHeld: false,
    shotCharging: false,
    shotChargeValue: 0,
  };
  private mpInputSeq = 0;
  private mpSnapshotSeq = 0;
  private mpBroadcastTimer = 0;
  private mpImpactSeq = 0;
  private lastAppliedImpactSeq = 0;
  private latestImpactCue: MultiplayerImpactCue | null = null;
  private mpEmoteSeq = 0;
  private lastAppliedEmoteSeq = 0;
  private latestEmoteCue: MultiplayerEmoteCue | null = null;
  private emoteClearTimer = 0;
  private onSendP2Input?: (input: MultiplayerInputPacket) => void;
  private onSendSnapshot?: (snapshot: MultiplayerMatchSnapshot) => void;

  constructor(
    container: HTMLElement,
    initialState: GutterMatchState,
    onStateUpdate: (nextState: GutterMatchState) => void
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.onStateUpdate = onStateUpdate;
    this.clock = new THREE.Clock();

    // 1. Software WebGL detection
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Warm Natural Dusk Horizon & Studio Environment Map (matching Reference Image 2)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8c8278);
    this.scene.fog = new THREE.FogExp2(0x8c8278, 0.013);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    // 3. Camera
    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.2, 140);
    this.camera.position.set(0, 9.5, 19.5);

    this.initLighting();
    this.initWorld();
    this.initParticles();
    this.initAimIndicator();
    this.spawnMatchActors();
    this.resetKickoffFormation('player', true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private iconDataUrl: string = '/wonkyendi-icon.svg';

  public getIconDataUrl(): string {
    return this.iconDataUrl;
  }

  /**
   * Captures a genuine 3D in-engine icon directly from the live Three.js game scene:
   * - The actual main character (userActor #10) and rival character (#7) in a 1v1 duel
   * - The actual 3D soccer ball between their feet on the actual mowed 3D park pitch
   * - The actual 3D North Goalpost, Ghana Flag banner, and 3D Trophy Cup pedestal behind them
   */
  private captureInEngineIcon() {
    try {
      const rivalMain =
        this.actors.find((a) => a.team === 'rival' && a.role !== 'keeper') ||
        this.actors[this.actors.length - 1];
      if (!this.userActor || !rivalMain) return;

      const prevSize = new THREE.Vector2();
      this.renderer.getSize(prevSize);
      const prevPixelRatio = this.renderer.getPixelRatio();

      // Hide non-1v1 actors temporarily so the icon focuses cleanly on the 1v1 duel
      for (const a of this.actors) {
        a.rig.group.visible = a === this.userActor || a === rivalMain;
      }

      // Pose Main Character (#10) on the left stepping toward the ball
      this.userActor.rig.group.position.set(-0.66, 0, 0.04);
      this.userActor.rig.group.rotation.set(0, Math.PI - 0.52, 0);
      this.userActor.rig.indicatorRing.visible = false;
      this.userActor.rig.leftLeg.rotation.x = -0.32;
      this.userActor.rig.rightLeg.rotation.x = 0.42;
      this.userActor.rig.leftArm.rotation.x = 0.38;
      this.userActor.rig.rightArm.rotation.x = -0.42;

      // Pose Rival Character (#7) on the right in a 1v1 challenge stance
      rivalMain.rig.group.position.set(0.66, 0, 0.04);
      rivalMain.rig.group.rotation.set(0, Math.PI + 0.52, 0);
      rivalMain.rig.indicatorRing.visible = false;
      rivalMain.rig.leftLeg.rotation.x = 0.42;
      rivalMain.rig.rightLeg.rotation.x = -0.32;
      rivalMain.rig.leftArm.rotation.x = -0.42;
      rivalMain.rig.rightArm.rotation.x = 0.38;

      // Position the 3D Soccer Ball right between their feet on the pitch
      this.ballMesh.position.set(0, 0.24, 0.32);
      this.ballShadow.position.set(0, 0.02, 0.32);

      // Frame the 3D Trophy Cup & Stakes Table on the pitch behind the 1v1 duel
      const prevPedestalPos = this.trophyPedestal.group.position.clone();
      const prevPedestalRotY = this.trophyPedestal.group.rotation.y;
      this.trophyPedestal.group.position.set(1.52, 0, -2.45);
      this.trophyPedestal.group.rotation.y = -0.35;

      const iconCam = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
      iconCam.position.set(0, 1.28, 3.28);
      iconCam.lookAt(0, 0.86, -0.2);

      this.renderer.setPixelRatio(1);
      this.renderer.setSize(256, 256, false);
      this.renderer.render(this.scene, iconCam);

      const dataUrl = this.renderer.domElement.toDataURL('image/png');
      if (dataUrl && dataUrl.startsWith('data:image/png')) {
        this.iconDataUrl = dataUrl;
      }

      // Restore all actors, Trophy Pedestal, and Renderer viewport
      for (const a of this.actors) {
        a.rig.group.visible = true;
        a.rig.leftLeg.rotation.set(0, 0, 0);
        a.rig.rightLeg.rotation.set(0, 0, 0);
        a.rig.leftArm.rotation.set(0, 0, 0);
        a.rig.rightArm.rotation.set(0, 0, 0);
      }
      this.trophyPedestal.group.position.copy(prevPedestalPos);
      this.trophyPedestal.group.rotation.y = prevPedestalRotY;

      this.renderer.setPixelRatio(prevPixelRatio);
      this.renderer.setSize(prevSize.width, prevSize.height, false);
      this.resetKickoffFormation('player', true);
    } catch {
      // Fallback to /wonkyendi-icon.svg if canvas snapshot is restricted
    }
  }

  private initLighting() {
    const hemiLight = new THREE.HemisphereLight(0xffeedd, 0x6b4423, 0.85);
    hemiLight.position.set(0, 40, 0);
    this.scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    sunLight.position.set(18, 28, 16);
    sunLight.castShadow = !this.isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    const d = 24;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    this.scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-14, 12, -25);
    this.scene.add(rimLight);

    // Frontal Studio Key Light for 3D Showcase Characters on the Startup Screen & Title Hub
    this.introStudioLight = new THREE.DirectionalLight(0xfff3dc, 1.35);
    this.introStudioLight.position.set(1.8, 2.8, 10.5);
    this.scene.add(this.introStudioLight);
  }

  private initWorld() {
    this.contactShadowTex = createContactShadowTexture();
    this.flagTexture = createGhanaFlagTexture(this.maxAnisotropy);
    const pitchTex = createPitchTexture(this.maxAnisotropy);
    const gutterTex = createConcreteGutterTexture(this.maxAnisotropy);
    const ballTex = createSoccerBallTexture(this.maxAnisotropy);

    // Extended Warm Savanna Sand/Earth Ground
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        color: 0x8c7058,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Main Ghanaian 5v5 Community Pitch
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(28.0, 36.8),
      new THREE.MeshStandardMaterial({
        map: pitchTex,
        roughness: 0.86,
        metalness: 0.02,
      })
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.set(0, 0, -0.5);
    pitchMesh.receiveShadow = true;
    this.scene.add(pitchMesh);

    // 1. North Goal at z = -17.0 (Defended by Rival, Attacked by Player's 5-man squad)
    this.northGoalRig = createSingleGoalGroup(this.flagTexture);
    this.northGoalRig.group.position.set(0, 0, -17.0);
    this.scene.add(this.northGoalRig.group);

    // 2. South Goal at z = +16.0 (Defended by Player's Keeper, Attacked by Rival's 5-man squad)
    this.southGoalRig = createSingleGoalGroup(this.flagTexture);
    this.southGoalRig.group.position.set(0, 0, 16.0);
    this.southGoalRig.group.rotation.y = Math.PI;
    this.scene.add(this.southGoalRig.group);

    // 3. 3D Trophy Cup & Stakes Table on the West Sideline (x = -13.8, z = -0.5)
    const initialCup =
      CUP_STAKES.find((c) => c.id === this.state.selectedCupId) || CUP_STAKES[1];
    this.trophyPedestal = createTrophyPedestalGroup(initialCup.cupColorHex);
    this.trophyPedestal.group.position.set(-13.8, 0, -0.5);
    this.scene.add(this.trophyPedestal.group);

    // Outdoor Ghanaian Park Environment
    const env = createOutdoorGhanaEnvironment(
      this.scene,
      gutterTex,
      this.flagTexture
    );
    this.crowdFans = env.crowdFans;
    this.palmCanopies = env.palmCanopies;

    // Tactile PBR Soccer Ball
    const ballGeo = new THREE.SphereGeometry(0.24, 24, 24);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.38,
      metalness: 0.06,
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.copy(this.ballPos);
    this.scene.add(this.ballMesh);

    // Ball Contact Shadow
    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.7),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.7,
      })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.02, 0);
    this.scene.add(this.ballShadow);

    // Ball Flight Ribbon Trail
    for (let i = 0; i < 14; i++) {
      this.ballTrailPoints.push(new THREE.Vector3());
    }
    const trailGeo = new THREE.BufferGeometry().setFromPoints(this.ballTrailPoints);
    this.ballTrailLine = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({
        color: 0xf5d08a,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.scene.add(this.ballTrailLine);

    // 3D Dark Black Shadow Curtain at z = 5.05:
    // Covers the distant 3D pitch & park behind a rich dark black shadow while
    // allowing the 6 foreground 3D game characters (at z = 5.4 to 6.35) to stand
    // right on top of the shadow in full 3D!
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const hGrad = sCtx.createLinearGradient(0, 0, 256, 0);
    hGrad.addColorStop(0, 'rgba(4, 4, 4, 0.97)');
    hGrad.addColorStop(0.45, 'rgba(5, 5, 5, 0.93)');
    hGrad.addColorStop(0.75, 'rgba(7, 7, 6, 0.88)');
    hGrad.addColorStop(1, 'rgba(5, 5, 5, 0.92)');
    sCtx.fillStyle = hGrad;
    sCtx.fillRect(0, 0, 256, 256);

    const vGrad = sCtx.createRadialGradient(168, 128, 20, 140, 128, 170);
    vGrad.addColorStop(0, 'rgba(0, 0, 0, 0.15)');
    vGrad.addColorStop(0.65, 'rgba(4, 4, 4, 0.45)');
    vGrad.addColorStop(1, 'rgba(2, 2, 2, 0.82)');
    sCtx.fillStyle = vGrad;
    sCtx.fillRect(0, 0, 256, 256);

    const introShadowTex = new THREE.CanvasTexture(shadowCanvas);
    this.introShadowMat = new THREE.MeshBasicMaterial({
      map: introShadowTex,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      depthTest: true,
    });
    this.introShadowBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 26),
      this.introShadowMat
    );
    this.introShadowBackdrop.position.set(0, 1.45, 5.05);
    this.scene.add(this.introShadowBackdrop);
  }

  private initParticles() {
    this.scene.add(this.particleGroup);
    const geo = new THREE.BoxGeometry(0.14, 0.08, 0.14);
    for (let i = 0; i < 110; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfcd116,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
      });
    }
  }

  private spawnParticleBurst(
    origin: THREE.Vector3,
    count: number,
    palette: number[],
    upwardSpeed: number = 4.5
  ) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life <= 0 && spawned < count) {
        p.life = 0.55 + Math.random() * 0.55;
        p.maxLife = p.life;
        p.mesh.visible = true;
        p.mesh.position.copy(origin);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.2;
        p.vel.set(
          Math.cos(angle) * speed,
          upwardSpeed * (0.5 + Math.random() * 0.8),
          Math.sin(angle) * speed
        );
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(palette[spawned % palette.length]);
        mat.opacity = 0.95;
        spawned++;
      }
    }
  }

  private spawnConfettiRain(center: THREE.Vector3, count: number = 14) {
    const palette = [0xce1126, 0xfcd116, 0x006b3f, 0xf5d08a, 0xffffff, 0x38bdf8];
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life <= 0 && spawned < count) {
        p.life = 1.4 + Math.random() * 0.9;
        p.maxLife = p.life;
        p.mesh.visible = true;
        p.mesh.position.set(
          center.x + (Math.random() - 0.5) * 9.0,
          4.2 + Math.random() * 2.5,
          center.z + (Math.random() - 0.5) * 9.0
        );
        p.vel.set(
          (Math.random() - 0.5) * 2.4,
          1.2 + Math.random() * 2.0,
          (Math.random() - 0.5) * 2.4
        );
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(palette[Math.floor(Math.random() * palette.length)]);
        mat.opacity = 0.98;
        spawned++;
      }
    }
  }

  private initAimIndicator() {
    const arrowGeo = new THREE.ConeGeometry(0.28, 0.9, 12);
    arrowGeo.rotateX(-Math.PI / 2);
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xf5d08a,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(arrowGeo, arrowMat);
    cone.position.set(0, 0.08, -1.35);
    this.aimArrowGroup.add(cone);
    this.aimArrowGroup.visible = false;
    this.scene.add(this.aimArrowGroup);
  }

  /**
   * Returns gameplay & AI tuning parameters based on the selected Cup Money Stakes Level:
   * - GH₵ 500 (brass_cup): Level 1 — Easy & forgiving Amateur pace
   * - GH₵ 2,000 (gold_cup): Level 2 — Moderate & competitive Pro challenge
   * - GH₵ 5,000 (supreme_cup): Level 3 — The Toppest Game! Relentless World-Class Legend AI
   */
  private getLevelTuning() {
    const cupId = this.state.selectedCupId;

    if (cupId === 'brass_cup') {
      // LEVEL 1 (GH₵ 500): Easy & Forgiving Amateur Pace
      return {
        level: 1 as const,
        cupScale: 0.94,
        rivalChaseSpeed: 4.35,
        rivalDribbleSpeed: 4.45,
        rivalPassChance: 0.08,
        rivalTackleRange: 1.08,
        rivalTackleCooldown: 2.5,
        rivalCanSlide: false,
        rivalShotSpeed: 15.8,
        rivalShotRange: 10.6,
        rivalWindupTime: 0.78,
        rivalShotSaveableProb: 0.72,
        rivalGkTrackFactor: 0.42,
        rivalGkSpeed: 3.6,
        rivalGkSaveRadius: 0.85,
        userShotSpeedMult: 1.16,
        userPassSpeedMult: 1.12,
        userStaminaDrainMult: 0.62,
        userStandingReach: 1.54,
        finesseCurveSpin: 4.2,
      };
    }

    if (cupId === 'supreme_cup') {
      // LEVEL 3 (GH₵ 5,000): The Toppest Game — High-Intensity World-Class Legend Challenge!
      return {
        level: 3 as const,
        cupScale: 1.24,
        rivalChaseSpeed: 6.85,
        rivalDribbleSpeed: 6.65,
        rivalPassChance: 0.82,
        rivalTackleRange: 1.56,
        rivalTackleCooldown: 0.78,
        rivalCanSlide: true,
        rivalShotSpeed: 23.8,
        rivalShotRange: 14.8,
        rivalWindupTime: 0.26,
        rivalShotSaveableProb: 0.24,
        rivalGkTrackFactor: 0.76,
        rivalGkSpeed: 6.6,
        rivalGkSaveRadius: 1.22,
        userShotSpeedMult: 1.22,
        userPassSpeedMult: 1.24,
        userStaminaDrainMult: 0.82,
        userStandingReach: 1.38,
        finesseCurveSpin: 5.5,
      };
    }

    // LEVEL 2 (GH₵ 2,000): Moderate & Competitive Pro Street Football
    return {
      level: 2 as const,
      cupScale: 1.08,
      rivalChaseSpeed: 5.95,
      rivalDribbleSpeed: 5.85,
      rivalPassChance: 0.46,
      rivalTackleRange: 1.38,
      rivalTackleCooldown: 1.25,
      rivalCanSlide: true,
      rivalShotSpeed: 20.6,
      rivalShotRange: 13.0,
      rivalWindupTime: 0.44,
      rivalShotSaveableProb: 0.44,
      rivalGkTrackFactor: 0.64,
      rivalGkSpeed: 5.4,
      rivalGkSaveRadius: 1.04,
      userShotSpeedMult: 1.18,
      userPassSpeedMult: 1.18,
      userStaminaDrainMult: 0.76,
      userStandingReach: 1.46,
      finesseCurveSpin: 4.6,
    };
  }

  private getRivalPresetForLevel(userPreset: JerseyPreset): JerseyPreset {
    if (this.state.selectedCupId === 'brass_cup') {
      // Level 1 Street Rookies: Warm Clay / Sand Casual Kit
      return {
        id: 'red_kumasi',
        name: 'Street Rookies',
        subtitle: 'Level 1 Casual Kit',
        primaryColor: '#8C6D53',
        secondaryColor: '#E6D5A7',
        shortsColor: '#36322E',
        socksColor: '#8C6D53',
        numberColor: '#F5F5F4',
      };
    }
    if (this.state.selectedCupId === 'supreme_cup') {
      // Level 3 Black Star Legends: Contrasting Elite Kit if user wears dark FTY kit
      if (userPreset.id === 'fty_free_the_youth') {
        return {
          id: 'black_stars_white',
          name: 'Elite Legends',
          subtitle: 'Level 3 Master Kit',
          primaryColor: '#EFECE6',
          secondaryColor: '#D9A74A',
          shortsColor: '#9C8563',
          socksColor: '#EFECE6',
          numberColor: '#1C1917',
        };
      }
      return {
        id: 'black_stars_white',
        name: 'Elite Legends',
        subtitle: 'Level 3 Master Kit',
        primaryColor: '#1E1B18',
        secondaryColor: '#F5D08A',
        shortsColor: '#1E1B18',
        socksColor: '#D9A74A',
        numberColor: '#F5D08A',
      };
    }
    // Level 2: Always pick a kit distinct from userPreset
    const distinctId = getDistinctJerseyId('red_kumasi', userPreset.id);
    return (
      JERSEY_PRESETS.find((p) => p.id === distinctId) || JERSEY_PRESETS[4]
    );
  }

  /**
   * Spawns 5 players for the User's Ghanaian Squad (4 switchable outfield stars + 1 goalkeeper)
   * and 5 players for the Rival Squad (4 outfielders + 1 goalkeeper).
   * Enforces distinct jerseys so two teams never wear the same kit on the pitch.
   */
  public spawnMatchActors() {
    for (const a of this.actors) {
      this.scene.remove(a.rig.group);
    }
    this.actors = [];

    const isMultiplayer = this.multiplayerRole !== 'none';

    const p1SquadProfiles =
      isMultiplayer && this.p1TeamId === 'kumasi_united'
        ? KUMASI_UNITED_PLAYERS
        : GHANA_PLAYERS;

    const p2SquadProfiles =
      isMultiplayer && this.p2TeamId === 'ghana_stars'
        ? GHANA_PLAYERS
        : KUMASI_UNITED_PLAYERS;

    const p1ResolvedJerseyId: JerseyPresetId = isMultiplayer
      ? this.p1JerseyId
      : this.state.selectedJersey;
    const p2ResolvedJerseyId: JerseyPresetId = getDistinctJerseyId(
      this.p2JerseyId,
      p1ResolvedJerseyId
    );

    const userPreset =
      JERSEY_PRESETS.find((p) => p.id === p1ResolvedJerseyId) ||
      JERSEY_PRESETS[0];

    const rivalPreset = isMultiplayer
      ? JERSEY_PRESETS.find((p) => p.id === p2ResolvedJerseyId) ||
        JERSEY_PRESETS[4]
      : this.getRivalPresetForLevel(userPreset);

    // Choose contrasting Goalkeeper kits that do not clash with either outfield squad
    const availableGkPresets = JERSEY_PRESETS.filter(
      (p) =>
        p.id !== userPreset.id &&
        p.id !== rivalPreset.id &&
        p.id !== 'fty_free_the_youth' &&
        p.id !== 'green_accra'
    );
    const gkUserPreset = availableGkPresets[0] || JERSEY_PRESETS[3];
    const gkRivalPreset =
      availableGkPresets[1] || availableGkPresets[0] || JERSEY_PRESETS[2];

    const skinTones = [0x4a2c18, 0x3d2314, 0x52321c, 0x331d10, 0x452815];
    const roles: ActorEntity['role'][] = [
      'attacker',
      'left_wing',
      'right_wing',
      'defender',
      'keeper',
    ];
    const playerHomeCoords: [number, number][] = [
      [0, 2.2],
      [-5.6, 4.2],
      [5.6, 4.2],
      [0, 9.2],
      [0, 15.1],
    ];

    // 1. Spawn Player 1's 5-Man Squad (South Side, attacking North -Z)
    p1SquadProfiles.forEach((profile, idx) => {
      const role = roles[idx] || 'attacker';
      const isKeeper = role === 'keeper';
      const rig = createGhanaianPlayerMesh(
        isKeeper ? gkUserPreset : userPreset,
        profile.number,
        profile.skinHex || skinTones[idx % skinTones.length],
        true,
        this.maxAnisotropy,
        this.contactShadowTex,
        {
          hairStyle: profile.hairStyle,
          facialHair: profile.facialHair,
          isKeeper,
          hasSunglasses: profile.hasSunglasses,
          hasDiamondGrillz: profile.hasDiamondGrillz,
          hasTattoos: profile.hasTattoos,
        }
      );
      this.scene.add(rig.group);

      const isActive =
        !isKeeper &&
        (profile.id === this.state.activePlayerId ||
          (idx === 0 && !this.userActor));

      const homeVec = new THREE.Vector3(
        playerHomeCoords[idx][0],
        0,
        playerHomeCoords[idx][1]
      );

      const actor: ActorEntity = {
        id: `player_${idx}`,
        profileId: isMultiplayer ? `p1_${profile.id}` : profile.id,
        name: profile.name,
        number: profile.number,
        team: 'player',
        role,
        isUserControlled: isActive,
        rig,
        pos: homeVec.clone(),
        vel: new THREE.Vector3(),
        homePos: homeVec,
        facingAngle: 0, // facing North (-Z)
        prevFacingAngle: 0,
        prevSpeed: 0,
        turnBank: 0,
        accelLean: 0,
        blinkTimer: 1.4 + idx * 0.65,
        animPhase: idx * 1.1,
        kickTimer: 0,
        tackleTimer: 0,
        tackleCooldown: 0,
        fallTimer: 0,
        aiWindupTimer: 0,
        speedStat: profile.speed / 100,
        powerStat: profile.shotPower / 100,
      };

      this.actors.push(actor);
      if (isKeeper) {
        this.playerKeeper = actor;
      } else if (isActive) {
        this.userActor = actor;
      }
    });

    if (!this.userActor || !this.actors.includes(this.userActor)) {
      this.userActor = this.actors[0];
      this.userActor.isUserControlled = true;
    }

    // 2. Spawn Rival / Player 2's 5-Man Squad (North Side, attacking South +Z)
    const rivalNames = [
      'Sulemana',
      'Boateng',
      'Mensah',
      'Amartey',
      'Razak GK',
    ];
    const rivalNumbers = [9, 11, 14, 4, 1];
    const rivalHairs = [
      'cornrows',
      'short_curls_fade',
      'dreadlocks',
      'waves_fade',
      'afro_fade',
    ] as const;
    const rivalBeards = ['goatee', 'clean', 'beard', 'mustache', 'goatee'] as const;
    const rivalHomeCoords: [number, number][] = [
      [0, -2.5],
      [-5.6, -4.8],
      [5.6, -4.8],
      [0, -9.8],
      [0, -16.1],
    ];

    for (let i = 0; i < 5; i++) {
      const role = roles[i];
      const isKeeper = role === 'keeper';
      const p2Profile = p2SquadProfiles[i];
      const num = isMultiplayer ? p2Profile.number : rivalNumbers[i];
      const name = isMultiplayer ? p2Profile.name : rivalNames[i];
      const profileId = isMultiplayer ? `p2_${p2Profile.id}` : `rival_${i}`;

      const rig = createGhanaianPlayerMesh(
        isKeeper ? gkRivalPreset : rivalPreset,
        num,
        p2Profile.skinHex || skinTones[(i + 2) % skinTones.length],
        false,
        this.maxAnisotropy,
        this.contactShadowTex,
        {
          hairStyle: p2Profile.hairStyle || rivalHairs[i % rivalHairs.length],
          facialHair: p2Profile.facialHair || rivalBeards[i % rivalBeards.length],
          isKeeper,
          hasSunglasses: p2Profile.hasSunglasses,
          hasDiamondGrillz: p2Profile.hasDiamondGrillz,
          hasTattoos: p2Profile.hasTattoos,
        }
      );
      this.scene.add(rig.group);

      const homeVec = new THREE.Vector3(
        rivalHomeCoords[i][0],
        0,
        rivalHomeCoords[i][1]
      );

      const isP2Active = i === 0;

      const rivalActor: ActorEntity = {
        id: `rival_${i}`,
        profileId,
        name,
        number: num,
        team: 'rival',
        role,
        isUserControlled: isMultiplayer && isP2Active,
        rig,
        pos: homeVec.clone(),
        vel: new THREE.Vector3(),
        homePos: homeVec,
        facingAngle: Math.PI, // facing South (+Z)
        prevFacingAngle: Math.PI,
        prevSpeed: 0,
        turnBank: 0,
        accelLean: 0,
        blinkTimer: 1.7 + i * 0.72,
        animPhase: i * 1.3 + 0.5,
        kickTimer: 0,
        tackleTimer: 0,
        tackleCooldown: 0,
        fallTimer: 0,
        aiWindupTimer: 0,
        speedStat: isMultiplayer ? p2Profile.speed / 100 : 0.85,
        powerStat: isMultiplayer ? p2Profile.shotPower / 100 : 0.86,
      };

      this.actors.push(rivalActor);
      if (isKeeper) {
        this.rivalKeeper = rivalActor;
      } else if (isP2Active) {
        this.p2Actor = rivalActor;
      }
    }

    this.updateActivePlayerVisuals();
  }

  private updateActivePlayerVisuals() {
    const isMultiplayer = this.multiplayerRole !== 'none';
    const isSameTeamMp = isMultiplayer && this.p1TeamId === this.p2TeamId;

    for (const a of this.actors) {
      const ringMat = a.rig.indicatorRing.material as THREE.MeshBasicMaterial;
      if (a.team === 'player') {
        if (a === this.userActor) {
          // Player 1 Controlled Star: Bright Gold Ring & Crown Halo
          ringMat.color.setHex(0xf5d08a);
          ringMat.opacity = 0.98;
          a.rig.indicatorRing.scale.setScalar(1.25);
          a.rig.crownHalo.visible = true;
        } else if (
          a === this.nextSwitchCandidate &&
          this.ballOwner?.team !== 'player' &&
          this.multiplayerRole !== 'guest'
        ) {
          ringMat.color.setHex(0xfef08a);
          ringMat.opacity = 0.85;
          a.rig.indicatorRing.scale.setScalar(1.08);
          a.rig.crownHalo.visible = false;
        } else if (a.role === 'keeper') {
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.55;
          a.rig.indicatorRing.scale.setScalar(0.95);
          a.rig.crownHalo.visible = false;
        } else {
          // P1 Teammates: Warm Gold-Green ring
          ringMat.color.setHex(isSameTeamMp ? 0xfbbf24 : 0x86efac);
          ringMat.opacity = 0.65;
          a.rig.indicatorRing.scale.setScalar(0.96);
          a.rig.crownHalo.visible = false;
        }
      } else {
        if (isMultiplayer && a === this.p2Actor) {
          // Player 2 Controlled Star: Electric Cyan-Blue Ring & Crown Halo (clearly distinct from P1 Gold!)
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.98;
          a.rig.indicatorRing.scale.setScalar(1.25);
          a.rig.crownHalo.visible = true;
        } else if (isMultiplayer && a.role !== 'keeper') {
          // P2 Teammates: Distinct Cyan-Mint ring
          ringMat.color.setHex(0x22d3ee);
          ringMat.opacity = 0.68;
          a.rig.indicatorRing.scale.setScalar(0.96);
          a.rig.crownHalo.visible = this.ballOwner === a;
        } else {
          ringMat.color.setHex(a.role === 'keeper' ? 0x38bdf8 : 0xe57373);
          ringMat.opacity = 0.65;
          a.rig.indicatorRing.scale.setScalar(0.95);
          a.rig.crownHalo.visible = this.ballOwner === a;
        }
      }
    }
  }

  /**
   * Switches control to another outfield teammate on the user's 5-man squad.
   * If targetProfileId is omitted, switches to the outfield teammate closest to the ball!
   */
  public switchActivePlayer(targetProfileId?: string, isAutoSwitch: boolean = false) {
    if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket('switch_player', targetProfileId);
      return;
    }

    const outfieldMates = this.actors.filter(
      (a) => a.team === 'player' && a.role !== 'keeper'
    );
    if (outfieldMates.length === 0) return;

    let nextActor: ActorEntity | undefined;

    if (targetProfileId) {
      nextActor = outfieldMates.find(
        (a) => a.profileId === targetProfileId || a.profileId === `p1_${targetProfileId}`
      );
    } else {
      const candidates = outfieldMates
        .filter((a) => a !== this.userActor && a.fallTimer <= 0)
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        );
      nextActor = candidates[0] || outfieldMates[0];
    }

    if (!nextActor || nextActor === this.userActor) return;

    for (const a of outfieldMates) {
      a.isUserControlled = a === nextActor;
    }
    this.userActor = nextActor;
    this.autoSwitchCooldown = isAutoSwitch ? 0.52 : 0.75;
    this.updateActivePlayerVisuals();

    const cleanId = nextActor.profileId.replace(/^p1_/, '');
    if (isAutoSwitch) {
      this.syncState({
        activePlayerId: cleanId,
      });
    } else {
      this.syncState({
        activePlayerId: cleanId,
        statusBannerText: `Switched to ${nextActor.name} (#${nextActor.number})`,
      });
    }
  }

  /**
   * Switches Player 2's controlled outfield star on the 'rival' side in Online Multiplayer.
   */
  public switchP2ActivePlayer(targetProfileId?: string, isAutoSwitch: boolean = false) {
    const outfieldMates = this.actors.filter(
      (a) => a.team === 'rival' && a.role !== 'keeper'
    );
    if (outfieldMates.length === 0) return;

    let nextActor: ActorEntity | undefined;
    if (targetProfileId) {
      nextActor = outfieldMates.find(
        (a) => a.profileId === targetProfileId || a.profileId === `p2_${targetProfileId}`
      );
    } else {
      const candidates = outfieldMates
        .filter((a) => a !== this.p2Actor && a.fallTimer <= 0)
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        );
      nextActor = candidates[0] || outfieldMates[0];
    }

    if (!nextActor || nextActor === this.p2Actor) return;

    for (const a of outfieldMates) {
      a.isUserControlled = a === nextActor;
    }
    this.p2Actor = nextActor;
    this.p2AutoSwitchCooldown = isAutoSwitch ? 0.52 : 0.75;
    this.updateActivePlayerVisuals();
  }

  /**
   * Smart Automatic Closest-Player Switching (FIFA / eFootball Style):
   * Whenever your team doesn't have the ball, automatically switches control to whichever
   * standing outfield teammate is closest to the ball's path so you never have to stress
   * about manually chasing from far away!
   */
  private updateSmartAutoSwitch(dt: number) {
    if (this.autoSwitchCooldown > 0) {
      this.autoSwitchCooldown = Math.max(0, this.autoSwitchCooldown - dt);
    }

    // Predict ball position 0.2s ahead so passes and fast dribbles switch to the interceptor
    _vec3A.set(
      this.ballPos.x + this.ballVel.x * 0.2,
      0,
      this.ballPos.z + this.ballVel.z * 0.2
    );

    const standingMates = this.actors
      .filter((a) => a.team === 'player' && a.role !== 'keeper' && a.fallTimer <= 0)
      .sort((a, b) => a.pos.distanceTo(_vec3A) - b.pos.distanceTo(_vec3A));

    if (standingMates.length === 0) return;

    const closestMate = standingMates[0];
    const secondClosest =
      standingMates.find((a) => a !== this.userActor) || null;

    if (this.nextSwitchCandidate !== secondClosest) {
      this.nextSwitchCandidate = secondClosest;
      this.updateActivePlayerVisuals();
    }

    // Don't switch away while a guided teammate pass is in flight
    if (this.pendingPassTarget && this.pendingPassTarget.team === 'player') {
      if (this.userActor !== this.pendingPassTarget) {
        this.switchActivePlayer(this.pendingPassTarget.profileId, true);
      }
      return;
    }

    // Only auto-switch when defending or chasing a loose ball (never yank control away from your ball carrier)
    if (this.ballOwner && this.ballOwner.team === 'player') {
      if (this.ballOwner !== this.userActor && this.ballOwner.role !== 'keeper') {
        this.switchActivePlayer(this.ballOwner.profileId, true);
      }
      return;
    }

    // If current controlled player was knocked down, switch immediately to closest standing teammate
    if (this.userActor.fallTimer > 0 && closestMate !== this.userActor) {
      this.switchActivePlayer(closestMate.profileId, true);
      return;
    }

    // Don't interrupt an active slide/lunge animation on the user's current player
    if (this.userActor.tackleTimer > 0 || this.userActor.kickTimer > 0) {
      return;
    }

    const userDist = this.userActor.pos.distanceTo(_vec3A);
    const closestDist = closestMate.pos.distanceTo(_vec3A);

    // Seamless auto-switch when another teammate is meaningfully closer to the ball
    if (
      closestMate !== this.userActor &&
      this.autoSwitchCooldown <= 0 &&
      closestDist + 1.15 < userDist
    ) {
      this.switchActivePlayer(closestMate.profileId, true);
    }
  }

  public setCupStake(cupId: CupStakeId) {
    const cup = CUP_STAKES.find((c) => c.id === cupId) || CUP_STAKES[1];
    this.state.selectedCupId = cup.id;
    this.state.matchTimeRemaining = cup.durationSeconds;
    const tuning = this.getLevelTuning();
    if (this.trophyPedestal) {
      this.trophyPedestal.cupMaterial.color.setHex(cup.cupColorHex);
      this.trophyPedestal.cupGroup.scale.setScalar(tuning.cupScale);
    }
    // Update Rival Squad kits immediately in the 3D scene so the user sees the Level change!
    const userPreset =
      JERSEY_PRESETS.find((p) => p.id === this.state.selectedJersey) ||
      JERSEY_PRESETS[0];
    const rivalPreset = this.getRivalPresetForLevel(userPreset);
    for (const a of this.actors) {
      if (a.team === 'rival' && a.role !== 'keeper') {
        const newTex = createJerseyTexture(
          rivalPreset,
          a.number,
          this.maxAnisotropy
        );
        a.rig.jerseyMaterial.map?.dispose();
        a.rig.jerseyMaterial.map = newTex;
        a.rig.jerseyMaterial.needsUpdate = true;
        a.rig.shortsMaterial.color.set(rivalPreset.shortsColor);
        a.rig.applyKitStyle?.(rivalPreset);
      }
    }
    this.onStateUpdate({ ...this.state });
  }

  public toggleAutoTackle() {
    this.state.autoTackleEnabled = !this.state.autoTackleEnabled;
    this.onStateUpdate({ ...this.state });
  }

  public resetKickoffFormation(
    startingTeam: 'player' | 'rival',
    silentBanner: boolean = false
  ) {
    this.ballVel.set(0, 0, 0);
    this.ballSpin = 0;
    this.lastShotOriginDist = 0;
    this.currentShotSaveable = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprintHeld = false;
    this.isChargingShot = false;
    this.shotChargeValue = 0;
    this.touchTackleHeld = false;
    this.tackleHoldSuppressedAfterWin = false;
    this.tackleForceContactTimer = 0;
    this.pendingPassTarget = null;
    this.pendingPassTimer = 0;
    this.recentPassReceivers = [];

    if (this.trophyPedestal) {
      this.trophyPedestal.group.position.set(-13.8, 0, -0.5);
    }

    for (const a of this.actors) {
      a.pos.copy(a.homePos);
      a.vel.set(0, 0, 0);
      a.tackleTimer = 0;
      a.tackleCooldown = 0;
      a.fallTimer = 0;
      a.kickTimer = 0;
      a.headerTimer = 0;
      a.gkCatchHoldTimer = 0;
      this.resetRigPose(a.rig);
      a.facingAngle = a.team === 'player' ? 0 : Math.PI;
    }

    if (startingTeam === 'player') {
      this.userActor.pos.set(0, 0, 0.8);
      this.ballOwner = this.userActor;
      this.ballPos.set(0, 0.24, 0.2);
    } else {
      const rivalStriker =
        this.multiplayerRole !== 'none' && this.p2Actor
          ? this.p2Actor
          : this.actors.find((a) => a.team === 'rival' && a.role === 'attacker') ||
            this.actors.find((a) => a.team === 'rival')!;
      rivalStriker.pos.set(0, 0, -0.8);
      this.ballOwner = rivalStriker;
      this.ballPos.set(0, 0.24, -0.2);
    }

    for (const pt of this.ballTrailPoints) {
      pt.copy(this.ballPos);
    }

    this.updateActivePlayerVisuals();

    if (!silentBanner) {
      this.syncState({
        possessionTeam: startingTeam,
        shotCharge: 0,
      });
    }
  }

  private resetRigPose(rig: PlayerRig) {
    rig.bodyPoseGroup.position.set(0, 0, 0);
    rig.bodyPoseGroup.rotation.set(0, 0, 0);
    rig.pelvisGroup.position.set(0, 0.92, 0);
    rig.pelvisGroup.rotation.set(0, 0, 0);
    rig.spineGroup.rotation.set(0, 0, 0);
    rig.torso.position.y = 0.27;
    rig.torso.rotation.set(0, 0, 0);
    rig.headGroup.rotation.set(0, 0, 0);
    if (rig.leftUpperLid) rig.leftUpperLid.rotation.x = 0.16;
    if (rig.rightUpperLid) rig.rightUpperLid.rotation.x = 0.16;
    if (rig.leftEye) rig.leftEye.rotation.set(0, 0, 0);
    if (rig.rightEye) rig.rightEye.rotation.set(0, 0, 0);
    rig.leftArm.rotation.set(0, 0, 0);
    rig.rightArm.rotation.set(0, 0, 0);
    rig.leftElbow.rotation.set(-0.34, 0, 0.06);
    rig.rightElbow.rotation.set(-0.34, 0, -0.06);
    rig.leftLeg.rotation.set(0, 0, 0);
    rig.rightLeg.rotation.set(0, 0, 0);
    rig.leftKnee.rotation.set(0, 0, 0);
    rig.rightKnee.rotation.set(0, 0, 0);
    rig.leftAnkle.rotation.set(0, 0, 0);
    rig.rightAnkle.rotation.set(0, 0, 0);
  }

  public startNewMatch(
    cupId?: CupStakeId,
    jerseyId?: JerseyPresetId,
    playerId?: string
  ) {
    const nextCupId = cupId ?? this.state.selectedCupId;
    const cup = CUP_STAKES.find((c) => c.id === nextCupId) || CUP_STAKES[1];
    const nextJersey = jerseyId ?? this.state.selectedJersey;
    const nextPlayer = playerId ?? this.state.activePlayerId;

    this.state = {
      ...this.state,
      phase: 'playing',
      selectedCupId: cup.id,
      matchTimeRemaining: cup.durationSeconds,
      isOvertime: false,
      selectedJersey: nextJersey,
      activePlayerId: nextPlayer,
      playerScore: 0,
      rivalScore: 0,
      playerTackles: 0,
      rivalTackles: 0,
      possessionTeam: 'player',
      stamina: 100,
      shotCharge: 0,
      statusBannerText: '',
      statusBannerSubtext: '',
      statusBannerType: 'neutral',
    };

    const tuning = this.getLevelTuning();
    if (this.trophyPedestal) {
      this.trophyPedestal.cupMaterial.color.setHex(cup.cupColorHex);
      this.trophyPedestal.cupGroup.scale.setScalar(tuning.cupScale);
    }

    this.matchClockAccumulator = 0;
    this.rivalTeamSlideCooldown = 6.0;
    this.teamKickoffIntroTimer = 1.05;

    this.spawnMatchActors();
    this.resetKickoffFormation('player', true);

    // Start the squad in a tight pre-kickoff team line so they jog into formation over 1.0s
    const playerOutfield = this.actors.filter(
      (a) => a.team === 'player' && a.role !== 'keeper'
    );
    playerOutfield.forEach((a, idx) => {
      const huddleX = (idx - 1.5) * 1.45;
      a.pos.set(huddleX, 0, 3.6);
      a.rig.group.position.copy(a.pos);
    });
    this.ballOwner = null;
    this.ballPos.set(0, 0.24, 0);
    this.ballMesh.position.copy(this.ballPos);

    // Position camera close to the team so it smoothly sweeps up into the match view
    this.camera.position.set(0, 3.1, 7.8);
    this.currentLookAt.set(0, 1.05, 1.2);
    this.camera.lookAt(this.currentLookAt);

    this.onStateUpdate({ ...this.state });
  }

  /**
   * Configures or resets Online Multiplayer mode ('none' = Play Against Computer, 'host' = P1, 'guest' = P2)
   */
  public configureMultiplayerSession(config: {
    role: 'none' | 'host' | 'guest';
    p1TeamId?: TeamChoiceId;
    p2TeamId?: TeamChoiceId;
    p1JerseyId?: JerseyPresetId;
    p2JerseyId?: JerseyPresetId;
    onSendP2Input?: (input: MultiplayerInputPacket) => void;
    onSendSnapshot?: (snapshot: MultiplayerMatchSnapshot) => void;
  }) {
    this.multiplayerRole = config.role;
    if (config.p1TeamId) this.p1TeamId = config.p1TeamId;
    if (config.p2TeamId) this.p2TeamId = config.p2TeamId;
    if (config.p1JerseyId) this.p1JerseyId = config.p1JerseyId;
    if (config.p2JerseyId) {
      this.p2JerseyId = getDistinctJerseyId(
        config.p2JerseyId,
        this.p1JerseyId
      );
    }
    this.onSendP2Input = config.onSendP2Input;
    this.onSendSnapshot = config.onSendSnapshot;
    this.mpInputSeq = 0;
    this.mpSnapshotSeq = 0;
  }

  public startMultiplayerMatch(
    role: 'host' | 'guest',
    p1TeamId: TeamChoiceId,
    p2TeamId: TeamChoiceId,
    p1JerseyId: JerseyPresetId = 'green_accra',
    p2JerseyId: JerseyPresetId = 'red_kumasi'
  ) {
    this.multiplayerRole = role;
    this.p1TeamId = p1TeamId;
    this.p2TeamId = p2TeamId;
    this.p1JerseyId = p1JerseyId;
    this.p2JerseyId = getDistinctJerseyId(p2JerseyId, p1JerseyId);
    this.p2Stamina = 100;
    this.p2IsChargingShot = false;
    this.p2ShotChargeValue = 0;
    this.p2TackleHoldSuppressedAfterWin = false;
    this.p2TackleForceContactTimer = 0;
    this.p2RecentPassReceivers = [];
    this.mpInputSeq = 0;
    this.mpSnapshotSeq = 0;
    this.mpImpactSeq = 0;
    this.lastAppliedImpactSeq = 0;
    this.latestImpactCue = null;
    this.mpEmoteSeq = 0;
    this.lastAppliedEmoteSeq = 0;
    this.latestEmoteCue = null;
    this.emoteClearTimer = 0;
    this.state.pausedBySlot = null;
    this.state.activeEmote = null;

    this.startNewMatch('gold_cup', this.p1JerseyId);
  }

  public updateAppearance(jerseyId: JerseyPresetId, playerId: string) {
    this.state.selectedJersey = jerseyId;
    this.state.activePlayerId = playerId;

    const preset =
      JERSEY_PRESETS.find((p) => p.id === jerseyId) || JERSEY_PRESETS[0];
    const rivalPreset = this.getRivalPresetForLevel(preset);

    for (const a of this.actors) {
      if (a.team === 'player' && a.role !== 'keeper') {
        const newTex = createJerseyTexture(
          preset,
          a.number,
          this.maxAnisotropy
        );
        a.rig.jerseyMaterial.map?.dispose();
        a.rig.jerseyMaterial.map = newTex;
        a.rig.jerseyMaterial.needsUpdate = true;
        a.rig.shortsMaterial.color.set(preset.shortsColor);
        a.rig.applyKitStyle?.(preset);
      } else if (
        this.multiplayerRole === 'none' &&
        a.team === 'rival' &&
        a.role !== 'keeper'
      ) {
        const newRivalTex = createJerseyTexture(
          rivalPreset,
          a.number,
          this.maxAnisotropy
        );
        a.rig.jerseyMaterial.map?.dispose();
        a.rig.jerseyMaterial.map = newRivalTex;
        a.rig.jerseyMaterial.needsUpdate = true;
        a.rig.shortsMaterial.color.set(rivalPreset.shortsColor);
        a.rig.applyKitStyle?.(rivalPreset);
      }
    }

    this.switchActivePlayer(playerId);
    this.onStateUpdate({ ...this.state });
  }

  public setCameraPreset(preset: 'street_follow' | 'wide_pitch' | 'goal_line') {
    this.state.cameraPreset = preset;
    this.onStateUpdate({ ...this.state });
  }

  public toggleMute() {
    this.state.isMuted = !this.state.isMuted;
    soundEngine.isMuted = this.state.isMuted;
    this.onStateUpdate({ ...this.state });
  }

  private recordImpactCue(
    kind: MultiplayerImpactCue['kind'],
    pos: THREE.Vector3
  ) {
    if (this.multiplayerRole !== 'host') return;
    this.mpImpactSeq += 1;
    this.latestImpactCue = {
      seq: this.mpImpactSeq,
      kind,
      x: Number(pos.x.toFixed(2)),
      z: Number(pos.z.toFixed(2)),
    };
  }

  public triggerMultiplayerEmote(text: string, fromSlot?: 'p1' | 'p2') {
    const cleanText = text.trim().slice(0, 28);
    if (!cleanText) return;

    if (this.multiplayerRole === 'guest' && !fromSlot) {
      this.emitGuestInputPacket('emote', cleanText);
      const localEmote: MultiplayerEmoteCue = {
        seq: this.lastAppliedEmoteSeq + 1,
        slot: 'p2',
        text: cleanText,
      };
      this.emoteClearTimer = 2.6;
      this.syncState({ activeEmote: localEmote });
      return;
    }

    const slot = fromSlot || 'p1';
    this.mpEmoteSeq += 1;
    this.latestEmoteCue = {
      seq: this.mpEmoteSeq,
      slot,
      text: cleanText,
    };
    this.emoteClearTimer = 2.6;
    this.syncState({ activeEmote: this.latestEmoteCue });
    if (this.multiplayerRole === 'host') {
      this.broadcastHostSnapshotIfNeeded(0, true);
    }
  }

  public togglePause(requestedBySlot?: 'p1' | 'p2') {
    if (this.multiplayerRole === 'guest' && !requestedBySlot) {
      // Send pause/resume request to authoritative Host and optimistically reflect on Guest
      this.emitGuestInputPacket('toggle_pause');
      soundEngine.playWhistle('short');
      if (this.state.phase === 'playing') {
        this.syncState({ phase: 'paused', pausedBySlot: 'p2' });
      } else if (this.state.phase === 'paused') {
        this.syncState({ phase: 'playing', pausedBySlot: null });
      }
      return;
    }

    const actorSlot = requestedBySlot || 'p1';
    if (this.state.phase === 'playing') {
      soundEngine.playWhistle('short');
      this.recordImpactCue('whistle', this.ballPos);
      this.syncState({
        phase: 'paused',
        pausedBySlot: this.multiplayerRole !== 'none' ? actorSlot : null,
      });
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(0, true);
      }
    } else if (this.state.phase === 'paused') {
      soundEngine.playWhistle('short');
      this.recordImpactCue('whistle', this.ballPos);
      this.syncState({
        phase: 'playing',
        pausedBySlot: null,
      });
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(0, true);
      }
    }
  }

  public toggleHudCollapsed() {
    this.syncState({ hudCollapsed: !this.state.hudCollapsed });
  }

  public returnToTitle() {
    this.syncState({ phase: 'title' });
    this.resetKickoffFormation('player', true);
  }

  /**
   * Interactive FIFA / PES Goal Celebration Moves:
   * Lets the user trigger signature celebrations ('knee_slide', 'backflip', 'dance') during the post-goal camera cut!
   */
  public triggerCelebrationMove(move: CelebrationMove) {
    if (this.state.phase !== 'goal_scored') return;
    if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket('celebration_move', move);
      return;
    }
    this.celebrationAnimTimer = 1.35;
    // Extend timer slightly if nearly over so the player sees the move complete
    this.goalResetTimer = Math.max(this.goalResetTimer, 2.0);
    soundEngine.playKick(0.55);

    const scorer = this.celebratingScorer || this.userActor;
    // Give Knee Slide an authentic forward turf-glide momentum impulse along facing direction
    if (move === 'knee_slide') {
      const fx = -Math.sin(scorer.facingAngle);
      const fz = -Math.cos(scorer.facingAngle);
      const currentSpeed = Math.hypot(scorer.vel.x, scorer.vel.z);
      const boostSpeed = Math.max(currentSpeed, 6.8);
      scorer.vel.set(fx * boostSpeed, 0, fz * boostSpeed);
    }
    this.spawnParticleBurst(
      scorer.pos,
      26,
      [0xce1126, 0xfcd116, 0x006b3f, 0xf5d08a, 0xffffff],
      6.0
    );

    const moveLabel =
      move === 'backflip'
        ? 'ACROBATIC BACKFLIP!'
        : move === 'knee_slide'
        ? 'POWER KNEE SLIDE!'
        : move === 'dance'
        ? 'GHANA AZONTO SQUAD DANCE!'
        : 'GOAL RUN!';

    this.syncState({
      celebrationMove: move,
      statusBannerText: `${scorer.name.toUpperCase()} — ${moveLabel}`,
    });
  }

  /**
   * Skip Goal Celebration (FIFA / PES Style Skip to Kickoff):
   * Immediately ends the goal celebration sequence and resets both teams at center circle.
   */
  public skipGoalCelebration() {
    if (this.state.phase !== 'goal_scored') return;
    if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket('skip_celebration');
      return;
    }
    this.goalResetTimer = 0;
    this.celebrationAnimTimer = 0;
    this.resetKickoffFormation(this.nextKickoffTeam, true);
    soundEngine.playWhistle('short');
    this.syncState({
      phase: 'playing',
      possessionTeam: this.nextKickoffTeam,
      celebrationMove: 'run',
      statusBannerText: 'KICKOFF — PLAY RESUMED!',
      statusBannerType: 'neutral',
    });
  }

  private syncState(partial: Partial<GutterMatchState>) {
    const prev = this.state;
    this.state = { ...this.state, ...partial };

    // Avoid flooding React with 60Hz re-renders when only high-frequency analog bars (shotCharge / stamina) change slightly
    const keys = Object.keys(partial) as (keyof GutterMatchState)[];
    const isHighFreqOnly =
      keys.length > 0 &&
      keys.every((k) => k === 'shotCharge' || k === 'stamina');

    if (isHighFreqOnly && this.state.phase === 'playing') {
      const now = performance.now();
      const chargeDelta = Math.abs(
        this.state.shotCharge - this.lastSyncedShotCharge
      );
      const staminaDelta = Math.abs(
        this.state.stamina - this.lastSyncedStamina
      );
      const resetToZero =
        this.state.shotCharge === 0 && this.lastSyncedShotCharge !== 0;

      if (
        !resetToZero &&
        chargeDelta < 0.06 &&
        staminaDelta < 2.5 &&
        now - this.lastReactSyncTime < 55
      ) {
        return;
      }
      this.lastReactSyncTime = now;
      this.lastSyncedShotCharge = this.state.shotCharge;
      this.lastSyncedStamina = this.state.stamina;
      this.onStateUpdate({ ...this.state });
      return;
    }

    // Also skip redundant snapshot syncs on Guest if no HUD-visible fields changed
    if (
      this.multiplayerRole === 'guest' &&
      prev.phase === this.state.phase &&
      prev.pausedBySlot === this.state.pausedBySlot &&
      prev.matchTimeRemaining === this.state.matchTimeRemaining &&
      prev.playerScore === this.state.playerScore &&
      prev.rivalScore === this.state.rivalScore &&
      prev.playerTackles === this.state.playerTackles &&
      prev.rivalTackles === this.state.rivalTackles &&
      prev.possessionTeam === this.state.possessionTeam &&
      prev.activePlayerId === this.state.activePlayerId &&
      prev.statusBannerText === this.state.statusBannerText &&
      prev.activeEmote === this.state.activeEmote &&
      Math.abs(this.state.stamina - this.lastSyncedStamina) < 2 &&
      Math.abs(this.state.shotCharge - this.lastSyncedShotCharge) < 0.05
    ) {
      return;
    }

    this.lastReactSyncTime = performance.now();
    this.lastSyncedShotCharge = this.state.shotCharge;
    this.lastSyncedStamina = this.state.stamina;
    this.onStateUpdate({ ...this.state });
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }
  }

  private handleResize = () => {
    if (this.isDisposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public syncViewportSize(width: number, height: number) {
    if (this.isDisposed) return;
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleBlur = () => {
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprintHeld = false;
    this.touchTackleHeld = false;
    this.touchTriangleHeld = false;
    this.touchCircleHeld = false;
    this.tackleHoldSuppressedAfterWin = false;
    this.tackleForceContactTimer = 0;
    this.isChargingShot = false;
    this.shotChargeValue = 0;
  };

  public setTouchJoystick(dx: number, dz: number) {
    this.touchMoveX = THREE.MathUtils.clamp(dx, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(dz, -1, 1);
  }

  public setTouchSprint(active: boolean) {
    this.touchSprintHeld = active;
  }

  /**
   * ✕ Button (or X / E / J Key):
   * - Attacking: Tap once to pass cleanly from teammate to teammate!
   * - Defending: Hold down your finger/hand on Tackle to forcefully press, charge in, and win the ball!
   */
  public startTouchPassOrHoldTackle() {
    if (this.state.phase !== 'playing') return;

    if (this.multiplayerRole === 'guest') {
      const p2HasBall =
        (this.ballOwner && this.ballOwner.team === 'rival') ||
        this.state.possessionTeam === 'rival';
      if (p2HasBall) {
        this.touchTackleHeld = false;
        this.emitGuestInputPacket('pass');
      } else {
        this.touchTackleHeld = true;
        this.emitGuestInputPacket();
      }
      return;
    }

    const teamHasBall =
      (this.ballOwner && this.ballOwner.team === 'player') ||
      (this.pendingPassTarget && this.pendingPassTarget.team === 'player');

    if (teamHasBall) {
      this.touchTackleHeld = false;
      this.tackleHoldSuppressedAfterWin = true;
      this.tackleForceContactTimer = 0;
      this.triggerPassFromUser();
    } else {
      this.touchTackleHeld = true;
      this.tackleHoldSuppressedAfterWin = false;
    }
  }

  public endTouchPassOrHoldTackle() {
    this.touchTackleHeld = false;
    this.tackleHoldSuppressedAfterWin = false;
    this.tackleForceContactTimer = 0;
    if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket();
    }
  }

  private snapInFlightPassToReceiver() {
    if (
      !this.ballOwner &&
      this.pendingPassTarget &&
      this.pendingPassTarget.team === 'player'
    ) {
      const receiver = this.pendingPassTarget;
      this.pendingPassTarget = null;
      this.pendingPassTimer = 0;
      this.ballOwner = receiver;
      this.ballPos.set(receiver.pos.x, 0.24, receiver.pos.z);
      if (this.userActor !== receiver && receiver.role !== 'keeper') {
        this.switchActivePlayer(receiver.profileId, true);
      }
    } else if (
      this.ballOwner &&
      this.ballOwner.team === 'player' &&
      this.ballOwner !== this.userActor &&
      this.ballOwner.role !== 'keeper'
    ) {
      this.switchActivePlayer(this.ballOwner.profileId, true);
    }
  }

  private triggerPassFromUser() {
    this.snapInFlightPassToReceiver();

    const passer =
      this.ballOwner && this.ballOwner.team === 'player'
        ? this.ballOwner
        : this.userActor;

    if (this.ballOwner === passer) {
      const targetMate = this.findBestTeammateForPass(passer);
      if (targetMate) {
        this.executePass(passer, targetMate, true);
      }
    }
  }

  /**
   * □ Square / Box Button (or Space / KeyK):
   * - FC 24 Shot on Target (the scoring shot aimed accurately inside the goalposts!)
   * - Ultra-responsive: claims nearby loose balls or in-flight teammate passes so pressing □ never fails to shoot!
   */
  public startTouchSquareShot() {
    if (this.state.phase !== 'playing') return;

    if (this.multiplayerRole === 'guest') {
      const distToBall = this.p2Actor
        ? this.p2Actor.pos.distanceTo(this.ballPos)
        : 99;
      const p2CanShoot =
        (this.ballOwner && this.ballOwner.team === 'rival') ||
        this.state.possessionTeam === 'rival' ||
        distToBall < 3.4;
      if (p2CanShoot) {
        if (!this.ballOwner && this.p2Actor && distToBall < 3.4) {
          this.ballOwner = this.p2Actor;
        }
        this.isChargingShot = true;
        this.shotChargeValue = 0.38;
        this.syncState({ shotCharge: this.shotChargeValue });
      } else {
        this.touchSprintHeld = true;
      }
      this.emitGuestInputPacket();
      return;
    }

    this.snapInFlightPassToReceiver();

    // If the ball is loose right at our feet during a dribble stride, claim it immediately so □ always responds!
    if (
      !this.ballOwner &&
      this.userActor.pos.distanceTo(this.ballPos) < 2.85 &&
      this.ballPickupLockTimer <= 0.12
    ) {
      this.ballOwner = this.userActor;
    }

    if (this.ballOwner === this.userActor) {
      this.isChargingShot = true;
      this.shotChargeValue = 0.38;
      this.syncState({ shotCharge: this.shotChargeValue });
    } else {
      this.touchSprintHeld = true;
    }
  }

  public endTouchSquareShot() {
    this.touchSprintHeld = false;
    if (this.multiplayerRole === 'guest') {
      if (this.isChargingShot) {
        const charge = Math.max(0.48, this.shotChargeValue);
        this.isChargingShot = false;
        this.shotChargeValue = 0;
        this.aimArrowGroup.visible = false;
        this.syncState({ shotCharge: 0 });
        // Client-side immediate shot prediction on Guest so Square (□) feels instantaneous with zero lag!
        if (this.p2Actor) {
          this.p2Actor.kickTimer = 0.38;
          this.ballOwner = null;
          let rawSteerX = this.touchMoveX;
          if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) rawSteerX -= 1;
          if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) rawSteerX += 1;
          const worldSteerX = -rawSteerX;
          const predAimX = Math.abs(worldSteerX) > 0.2 ? Math.sign(worldSteerX) * 1.9 : 0;
          _vec3A.set(predAimX - this.ballPos.x, 0, 16.0 - this.ballPos.z).normalize();
          const predSpeed = 19.5 + charge * 10.5;
          this.ballVel.set(_vec3A.x * predSpeed, 1.6 + charge * 1.8, _vec3A.z * predSpeed);
          soundEngine.playKick(charge);
        }
        this.emitGuestInputPacket('square_shot', charge);
      } else {
        this.emitGuestInputPacket();
      }
      return;
    }

    if (this.isChargingShot) {
      this.snapInFlightPassToReceiver();
      if (
        !this.ballOwner &&
        this.userActor.pos.distanceTo(this.ballPos) < 2.95
      ) {
        this.ballOwner = this.userActor;
      }
      if (this.ballOwner === this.userActor && this.state.phase === 'playing') {
        this.releaseUserShot(Math.max(0.48, this.shotChargeValue));
      }
      this.isChargingShot = false;
      this.shotChargeValue = 0;
      this.aimArrowGroup.visible = false;
      this.syncState({ shotCharge: 0 });
    }
  }

  /**
   * ◯ Circle Button (or KeyC):
   * - When NOT with the ball (Defending): Immediately performs the sliding Cut animation, and only cuts/knocks down the opponent if close to them!
   * - When WITH the ball (Attacking):
   *   - Hold Circle: Continuous Skill Dribbling / Stepovers!
   *   - Tap Circle: Automatically shoots WITHOUT target (wide), UNLESS the player actively uses the controls/joystick to target a space!
   */
  public startTouchCircleHold() {
    if (this.state.phase !== 'playing') return;
    this.touchCircleHeld = true;
    this.circlePressTime = performance.now();

    if (this.multiplayerRole === 'guest') {
      const distToBall = this.p2Actor
        ? this.p2Actor.pos.distanceTo(this.ballPos)
        : 99;
      const p2HasBall =
        (this.ballOwner && this.ballOwner.team === 'rival') ||
        this.state.possessionTeam === 'rival' ||
        (!this.ballOwner && distToBall < 2.5);
      this.circleStartedWithBall = Boolean(p2HasBall);
      if (!p2HasBall) {
        // Defending: immediately trigger Cut & Slide!
        this.touchCircleHeld = false;
        this.emitGuestInputPacket('circle_action', 'cut');
      } else {
        this.emitGuestInputPacket();
      }
      return;
    }

    const teamHasBall =
      (this.ballOwner && this.ballOwner.team === 'player') ||
      (this.pendingPassTarget && this.pendingPassTarget.team === 'player') ||
      (!this.ballOwner && this.userActor.pos.distanceTo(this.ballPos) < 2.5);

    this.circleStartedWithBall = Boolean(teamHasBall);

    if (!teamHasBall) {
      // Defending: immediately execute Cut & Slide on press!
      this.touchCircleHeld = false;
      this.handleUserSlideInput();
    } else {
      this.snapInFlightPassToReceiver();
    }
  }

  public endTouchCircleHold(cancelled: boolean = false) {
    if (!this.touchCircleHeld) return;
    const heldMs = performance.now() - this.circlePressTime;
    const startedWithBall = this.circleStartedWithBall;
    this.touchCircleHeld = false;
    this.circleStartedWithBall = false;

    if (cancelled || this.state.phase !== 'playing') {
      if (this.multiplayerRole === 'guest') this.emitGuestInputPacket();
      return;
    }

    if (this.multiplayerRole === 'guest') {
      if (startedWithBall && heldMs < 250) {
        this.emitGuestInputPacket('circle_action', 'shot');
      } else {
        this.emitGuestInputPacket();
      }
      return;
    }

    if (startedWithBall && heldMs < 250) {
      this.snapInFlightPassToReceiver();
      if (
        !this.ballOwner &&
        this.userActor.pos.distanceTo(this.ballPos) < 2.85
      ) {
        this.ballOwner = this.userActor;
      }
      if (this.ballOwner === this.userActor) {
        this.executeCircleShotWithOrWithoutTarget(this.userActor, false);
      }
    }
  }

  public triggerTouchCircleCutOrLob() {
    this.startTouchCircleHold();
    this.endTouchCircleHold();
  }

  /**
   * Tap Circle (◯) When With the Ball:
   * - Shoots WITHOUT target (wide off-target) automatically when tapped without aiming!
   * - If the user actively uses the joystick/directional controls to target a space (`aimMag >= 0.28`),
   *   it shoots toward that targeted space!
   */
  private executeCircleShotWithOrWithoutTarget(
    actor: ActorEntity,
    isP2: boolean
  ) {
    if (this.ballOwner !== actor) return;

    this.pendingPassTarget = null;
    this.pendingPassTimer = 0;
    this.ballOwner = null;
    this.ballPickupLockTimer = 0.3;
    actor.kickTimer = 0.38;

    let inputX = isP2 ? this.remoteP2Input.moveX : this.touchMoveX;
    let inputZ = isP2 ? this.remoteP2Input.moveZ : this.touchMoveZ;
    if (!isP2) {
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputX += 1;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputZ -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputZ += 1;
    }

    const controlMag = Math.hypot(inputX, inputZ);
    const targetGoalZ = isP2 ? 16.0 : -17.0;
    const distToGoal = Math.hypot(this.ballPos.x, targetGoalZ - this.ballPos.z);
    this.lastShotOriginDist = distToGoal;

    // Did the user actively use the controls to target a space?
    const isActivelyTargetingSpace = controlMag >= 0.28 && Math.abs(inputX) >= 0.18;

    let aimX: number;
    let statusText: string;

    if (isActivelyTargetingSpace) {
      // User targeted a specific space with the controls!
      const normalizedSteerX = THREE.MathUtils.clamp(inputX, -1, 1);
      aimX = normalizedSteerX * 1.98;
      const laneBlocked = this.hasDefenderInShootingLane(
        this.ballPos,
        aimX,
        targetGoalZ,
        actor.team
      );
      this.currentShotSaveable =
        laneBlocked || distToGoal > 18.5 ? true : Math.random() > 0.68;
      statusText = 'TARGETED CIRCLE SHOT TOWARD SPACE!';
    } else {
      // No directional target from controls -> Automatically shoots WITHOUT target (wide outside the goalpost)!
      const sideSign =
        Math.abs(actor.pos.x) > 0.35
          ? Math.sign(actor.pos.x)
          : Math.random() > 0.5
          ? 1
          : -1;
      aimX = sideSign * (3.85 + Math.random() * 1.15);
      this.currentShotSaveable = false;
      statusText = 'SHOT WITHOUT TARGET — WIDE OF THE POST!';
    }

    _vec3A
      .set(aimX - this.ballPos.x, 0, targetGoalZ - this.ballPos.z)
      .normalize();
    actor.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);

    const speed = isActivelyTargetingSpace ? 22.8 : 20.4;
    const loft = isActivelyTargetingSpace ? 2.15 : 3.45;
    this.ballVel.set(_vec3A.x * speed, loft, _vec3A.z * speed);
    this.ballSpin = (aimX >= 0 ? -1 : 1) * 2.2;
    this.shakeIntensity = 0.14;

    soundEngine.playKick(0.68);
    this.recordImpactCue('shot', this.ballPos);
    this.spawnParticleBurst(this.ballPos, 10, [0xb06835, 0xd99b52, 0xf5d08a], 2.8);
    this.syncState({
      possessionTeam: 'loose',
      shotCharge: 0,
      statusBannerText: statusText,
      statusBannerType: isActivelyTargetingSpace ? 'player_chance' : 'neutral',
    });
  }

  /**
   * Continuous Skill Dribble / Stepover Move (When Holding △ Triangle or Holding ◯ Circle with the ball):
   * Performs rapid stepover footwork, lateral ball weaves, speed bursts, and wrong-foots nearby defenders!
   */
  private updateSkillDribble(actor: ActorEntity, dt: number, isP2: boolean) {
    if (this.ballOwner !== actor || actor.fallTimer > 0) return;

    const elapsed = this.clock.getElapsedTime();
    let inputX = isP2 ? this.remoteP2Input.moveX : this.touchMoveX;
    let inputZ = isP2 ? this.remoteP2Input.moveZ : this.touchMoveZ;
    if (!isP2) {
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputX += 1;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputZ -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputZ += 1;
    }

    const attackDirZ = isP2 ? 1 : -1;
    const oppTeam = isP2 ? 'player' : 'rival';
    const nearestDef = this.actors
      .filter((a) => a.team === oppTeam && a.role !== 'keeper' && a.fallTimer <= 0)
      .sort((a, b) => a.pos.distanceTo(actor.pos) - b.pos.distanceTo(actor.pos))[0];

    // Rhythmic elastico / stepover lateral slalom weave
    const slalomWave = Math.sin(elapsed * 13.5) * 0.62;
    let dirX = Math.abs(inputX) > 0.15 ? inputX + slalomWave * 0.35 : slalomWave;
    let dirZ = Math.abs(inputZ) > 0.15 ? inputZ : attackDirZ * 0.85;

    if (nearestDef && nearestDef.pos.distanceTo(actor.pos) < 2.8) {
      const evadeSign = actor.pos.x >= nearestDef.pos.x ? 1 : -1;
      dirX += evadeSign * 0.55;
    }

    const len = Math.hypot(dirX, dirZ) || 1;
    dirX /= len;
    dirZ /= len;

    const skillSpeed = (7.85 + actor.speedStat * 1.95) * 1.18;
    actor.vel.x = THREE.MathUtils.damp(actor.vel.x, dirX * skillSpeed, 16, dt);
    actor.vel.z = THREE.MathUtils.damp(actor.vel.z, dirZ * skillSpeed, 16, dt);
    actor.facingAngle = Math.atan2(-dirX, -dirZ);
    actor.animPhase += dt * 11.5;

    // Freeze / wrong-foot defenders within 2.45m who get caught by the skill move!
    this.actors.forEach((a) => {
      if (a.team === oppTeam && a.role !== 'keeper' && a.fallTimer <= 0) {
        if (a.pos.distanceTo(actor.pos) < 2.45) {
          a.tackleCooldown = Math.max(a.tackleCooldown, 0.65);
          a.vel.multiplyScalar(0.55);
        }
      }
    });

    if (isP2) {
      this.p2SkillDribbleStepTimer -= dt;
      if (this.p2SkillDribbleStepTimer <= 0) {
        this.p2SkillDribbleStepTimer = 0.24;
        actor.kickTimer = 0.18;
        soundEngine.playKick(0.28);
        this.spawnParticleBurst(actor.pos, 5, [0x38bdf8, 0xf5d08a, 0xb06835], 2.0);
      }
    } else {
      this.skillDribbleStepTimer -= dt;
      if (this.skillDribbleStepTimer <= 0) {
        this.skillDribbleStepTimer = 0.24;
        actor.kickTimer = 0.18;
        soundEngine.playKick(0.28);
        this.spawnParticleBurst(actor.pos, 5, [0xf5d08a, 0xb06835, 0xd99b52], 2.0);
      }
    }
  }

  /**
   * △ Triangle Button (or KeyQ / Tab):
   * - Hold while with the ball: Continuous Skill Dribbling & Stepovers!
   * - Tap when attacking: Long Through Pass straight to a forward-running onside teammate!
   * - Tap when defending: Switches active player to the closest standing teammate!
   */
  public startTouchTriangleHold() {
    if (this.state.phase !== 'playing') return;
    this.touchTriangleHeld = true;
    this.trianglePressTime = performance.now();

    if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket();
      return;
    }

    const teamHasBall =
      (this.ballOwner && this.ballOwner.team === 'player') ||
      (this.pendingPassTarget && this.pendingPassTarget.team === 'player');
    if (teamHasBall) {
      this.snapInFlightPassToReceiver();
    }
  }

  public endTouchTriangleHold(cancelled: boolean = false) {
    if (!this.touchTriangleHeld) return;
    const heldMs = performance.now() - this.trianglePressTime;
    this.touchTriangleHeld = false;

    if (cancelled || this.state.phase !== 'playing') {
      if (this.multiplayerRole === 'guest') this.emitGuestInputPacket();
      return;
    }

    // If held for >= 240ms while dribbling, it acted as a continuous Skill Dribble hold;
    // if tapped (< 240ms), execute Through Pass (when attacking) or Switch Player (when defending)!
    if (heldMs < 240) {
      this.triggerTouchTriangleThroughOrSwitch();
    } else if (this.multiplayerRole === 'guest') {
      this.emitGuestInputPacket();
    }
  }

  public triggerTouchTriangleThroughOrSwitch() {
    if (this.state.phase !== 'playing') return;

    if (this.multiplayerRole === 'guest') {
      const p2HasBall =
        (this.ballOwner && this.ballOwner.team === 'rival') ||
        this.state.possessionTeam === 'rival';
      this.emitGuestInputPacket(p2HasBall ? 'through' : 'switch_player');
      return;
    }

    const teamHasBall =
      (this.ballOwner && this.ballOwner.team === 'player') ||
      (this.pendingPassTarget && this.pendingPassTarget.team === 'player');

    if (teamHasBall) {
      this.snapInFlightPassToReceiver();
      if (this.ballOwner === this.userActor) {
        this.executeThroughPass(this.userActor);
      } else {
        this.switchActivePlayer();
      }
    } else {
      this.switchActivePlayer();
    }
  }

  private executeThroughPass(passer: ActorEntity) {
    const mates = this.actors.filter(
      (a) =>
        a.team === passer.team &&
        a !== passer &&
        a.role !== 'keeper' &&
        a.fallTimer <= 0
    );
    if (mates.length === 0) return;

    // Determine the offside line (most northern rival outfield defender Z) so the through pass stays onside
    const rivalOutfield = this.actors.filter(
      (a) => a.team === 'rival' && a.role !== 'keeper'
    );
    const offsideLineZ =
      rivalOutfield.length > 0
        ? Math.min(...rivalOutfield.map((r) => r.pos.z)) - 0.8
        : -14.0;

    let aimX = this.touchMoveX;
    let aimZ = this.touchMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) aimZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) aimZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) aimX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) aimX += 1;
    const aimMag = Math.hypot(aimX, aimZ);
    if (aimMag > 0.01) {
      aimX /= aimMag;
      aimZ /= aimMag;
    }

    // Pick the best forward-running teammate who is onside (or furthest upfield in the aimed lane)
    let bestMate = mates[0];
    let bestScore = -999;

    for (const mate of mates) {
      const dx = mate.pos.x - passer.pos.x;
      const dz = mate.pos.z - passer.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;

      let score = 0;
      // Reward forward position toward the North Goal (-Z)
      score += (passer.pos.z - mate.pos.z) * 1.15;

      // Prefer long passes (6m to 16m)
      if (dist >= 5.0) {
        score += 3.5;
      }

      // Reward onside positioning
      if (mate.pos.z >= offsideLineZ) {
        score += 3.0;
      } else {
        score -= 2.5;
      }

      // Respect joystick direction if tilted
      if (aimMag > 0.2) {
        score += (nx * aimX + nz * aimZ) * 5.5;
      }

      if (this.recentPassReceivers[this.recentPassReceivers.length - 1] === mate.profileId) {
        score -= 4.5;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMate = mate;
      }
    }

    // Keep the target receiver onside and sprinting forward onto the long through ball!
    if (bestMate.pos.z < offsideLineZ) {
      bestMate.pos.z = Math.max(-13.2, offsideLineZ + 0.35);
    }
    bestMate.vel.z = Math.min(bestMate.vel.z, -7.8);
    bestMate.facingAngle = 0;

    this.ballOwner = null;
    this.ballPickupLockTimer = 0.08;
    passer.kickTimer = 0.32;

    if (
      this.recentPassReceivers[this.recentPassReceivers.length - 1] !==
      passer.profileId
    ) {
      this.recentPassReceivers.push(passer.profileId);
    }
    this.recentPassReceivers.push(bestMate.profileId);
    if (this.recentPassReceivers.length > 4) {
      this.recentPassReceivers.splice(0, this.recentPassReceivers.length - 4);
    }

    _vec3A.subVectors(bestMate.pos, passer.pos);
    _vec3A.y = 0;
    const dist = Math.max(0.5, _vec3A.length());
    _vec3A.normalize();

    passer.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);

    // Fast, long, direct through pass straight to the teammate!
    const throughSpeed = 20.5;
    this.pendingPassTarget = bestMate;
    this.pendingPassTimer = Math.min(0.95, Math.max(0.24, dist / throughSpeed + 0.16));

    this.ballVel.set(
      _vec3A.x * throughSpeed,
      0.38,
      _vec3A.z * throughSpeed
    );
    this.ballSpin = 0;

    // Switch control to the receiving player so you immediately run onto the through ball
    if (bestMate.team === 'player' && bestMate.role !== 'keeper') {
      this.switchActivePlayer(bestMate.profileId, true);
    }

    soundEngine.playPass();
    this.spawnParticleBurst(
      this.ballPos,
      9,
      [0xf5d08a, 0xb06835, 0xd99b52],
      2.6
    );
    this.syncState({
      possessionTeam: 'player',
      shotCharge: 0,
    });
  }

  public startTouchShotOrTackle() {
    this.startTouchSquareShot();
  }

  private handleUserSlideInput() {
    this.lastSlidePressTime = performance.now();
    // Pressing Circle (◯) when not with the ball always performs a Cut slide tackle (cutting the opponent if close!)
    this.executeSlideTackle(this.userActor, 'cut');
  }

  public endTouchShot() {
    this.endTouchSquareShot();
  }

  public triggerTouchSwitchOrSkill() {
    this.triggerTouchTriangleThroughOrSwitch();
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;

    if (code === 'Escape') {
      if (this.state.phase === 'playing' || this.state.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyV') {
      const order: ('street_follow' | 'wide_pitch' | 'goal_line')[] = [
        'street_follow',
        'wide_pitch',
        'goal_line',
      ];
      const next =
        order[(order.indexOf(this.state.cameraPreset) + 1) % order.length];
      this.setCameraPreset(next);
      return;
    }

    if (this.state.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewMatch();
      }
      return;
    }

    if (this.state.phase === 'victory' || this.state.phase === 'gameover') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewMatch();
      }
      return;
    }

    // Interactive Goal Celebration Controls (Full 360° Human Body Steering + Signature Moves + Skip)
    if (this.state.phase === 'goal_scored') {
      if (
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight'
      ) {
        this.keysHeld.add(code);
        return;
      }
      if ((code === 'Enter' || code === 'Backspace') && !e.repeat) {
        e.preventDefault();
        this.skipGoalCelebration();
      } else if ((code === 'Space' || code === 'KeyC') && !e.repeat) {
        e.preventDefault();
        this.triggerCelebrationMove('backflip');
      } else if (code === 'KeyQ' && !e.repeat) {
        e.preventDefault();
        this.triggerCelebrationMove('knee_slide');
      } else if ((code === 'KeyX' || code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        this.triggerCelebrationMove('dance');
      } else if (code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        this.triggerCelebrationMove('run');
      }
      return;
    }

    if (this.state.phase !== 'playing') return;

    this.keysHeld.add(code);

    // △ Triangle / Q or Tab: Hold with ball = Skill Dribble | Tap = Through Pass or Switch Player
    if ((code === 'KeyQ' || code === 'Tab') && !e.repeat) {
      e.preventDefault();
      this.startTouchTriangleHold();
      return;
    }

    // □ Square / Space / KeyK: Shot on Target for scoring!
    if ((code === 'Space' || code === 'KeyK') && !e.repeat) {
      e.preventDefault();
      this.startTouchSquareShot();
      return;
    }

    // ◯ Circle / KeyC: Cut / Slide Tackle (defending) OR Off-Target Shot / Hold Skill Dribble (attacking)
    if (code === 'KeyC' && !e.repeat) {
      e.preventDefault();
      this.startTouchCircleHold();
      return;
    }

    // ✕ Button / KeyX / KeyE / KeyJ:
    // - Attacking: Tap once to Pass between different teammates
    // - Defending: Hold down to forcefully press & tackle the ball carrier!
    if ((code === 'KeyX' || code === 'KeyE' || code === 'KeyJ') && !e.repeat) {
      e.preventDefault();
      this.startTouchPassOrHoldTackle();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = e.code;
    this.keysHeld.delete(code);

    if (code === 'KeyX' || code === 'KeyE' || code === 'KeyJ') {
      this.endTouchPassOrHoldTackle();
    }

    if (code === 'Space' || code === 'KeyK') {
      this.endTouchSquareShot();
    }

    if (code === 'KeyQ' || code === 'Tab') {
      this.endTouchTriangleHold();
    }

    if (code === 'KeyC') {
      this.endTouchCircleHold();
    }
  };

  /**
   * Touch Action Dispatcher:
   * - 'pass' (✕ Button): Pass when your team has the ball; Hold to Tackle when defending!
   * - 'shoot' (□ Button): Shot on target for scoring!
   * - 'tackle' (◯ Button): Cut / Slide when defending; Off-target lob/shot when attacking!
   * - 'switch' (△ Button): Through Pass when attacking; Switch player when defending!
   */
  public triggerTouchAction(action: 'shoot' | 'pass' | 'tackle' | 'switch') {
    if (this.state.phase !== 'playing') return;
    if (action === 'switch') {
      this.triggerTouchTriangleThroughOrSwitch();
      return;
    }
    if (action === 'shoot') {
      this.startTouchSquareShot();
      this.endTouchSquareShot();
    } else if (action === 'pass') {
      this.startTouchPassOrHoldTackle();
    } else if (action === 'tackle') {
      this.triggerTouchCircleCutOrLob();
    }
  }

  /**
   * Multi-Teammate Pass Selector:
   * Distributes passes across different teammates in your squad (respecting joystick direction
   * and cycling cleanly through #10, #7, #3, #8) so consecutive passes circulate between players
   * until you make your move or tap Shoot!
   */
  private findBestTeammateForPass(passer: ActorEntity): ActorEntity | null {
    const mates = this.actors.filter(
      (a) =>
        a.team === passer.team &&
        a !== passer &&
        a.role !== 'keeper' &&
        a.fallTimer <= 0
    );
    if (mates.length === 0) return null;

    let aimX = this.touchMoveX;
    let aimZ = this.touchMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) aimZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) aimZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) aimX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) aimX += 1;
    const aimMag = Math.hypot(aimX, aimZ);
    if (aimMag > 0.01) {
      aimX /= aimMag;
      aimZ /= aimMag;
    }

    const lastReceiverId =
      this.recentPassReceivers.length > 0
        ? this.recentPassReceivers[this.recentPassReceivers.length - 1]
        : null;
    const secondLastReceiverId =
      this.recentPassReceivers.length > 1
        ? this.recentPassReceivers[this.recentPassReceivers.length - 2]
        : null;

    let bestMate = mates[0];
    let bestScore = -999;

    for (const mate of mates) {
      const dx = mate.pos.x - passer.pos.x;
      const dz = mate.pos.z - passer.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;

      let score = 0;

      // 1. Directional alignment if the user is steering with the joystick / keys
      if (aimMag > 0.2) {
        const dot = nx * aimX + nz * aimZ;
        score += dot * 6.5;
      } else {
        // Slight preference for forward/supportive passing angles
        score += (-nz) * 1.8;
      }

      // 2. Strongly favor passing to a DIFFERENT teammate than the one who just passed to us
      if (mate.profileId === lastReceiverId) {
        score -= 9.5;
      } else if (mate.profileId === secondLastReceiverId) {
        score -= 4.2;
      }

      // 3. Prefer crisp, playable pass distances
      if (dist > 2.2 && dist < 14.5) {
        score += 2.0;
      } else {
        score -= Math.abs(dist - 8.0) * 0.25;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMate = mate;
      }
    }

    return bestMate;
  }

  private executeSkillBurst(actor: ActorEntity) {
    if (this.state.stamina < 18 || actor.fallTimer > 0) return;
    this.state.stamina = Math.max(0, this.state.stamina - 20);
    const dirX = -Math.sin(actor.facingAngle);
    const dirZ = -Math.cos(actor.facingAngle);
    actor.vel.x += dirX * 10.0;
    actor.vel.z += dirZ * 10.0;
    actor.kickTimer = 0.25;
    soundEngine.playPass();
    this.spawnParticleBurst(
      actor.pos,
      8,
      [0xb06835, 0xd99b52, 0xf5d08a],
      2.5
    );
  }

  private executePass(
    from: ActorEntity,
    to: ActorEntity,
    switchControlToReceiver: boolean = false
  ) {
    this.ballOwner = null;
    this.ballPickupLockTimer = 0.08;
    from.kickTimer = 0.28;

    // Track recent pass history so each tap of Pass circulates to different teammates
    if (from.team === 'player') {
      if (
        this.recentPassReceivers[this.recentPassReceivers.length - 1] !==
        from.profileId
      ) {
        this.recentPassReceivers.push(from.profileId);
      }
      this.recentPassReceivers.push(to.profileId);
      if (this.recentPassReceivers.length > 4) {
        this.recentPassReceivers.splice(
          0,
          this.recentPassReceivers.length - 4
        );
      }
    }

    _vec3A.subVectors(to.pos, from.pos);
    _vec3A.y = 0;
    const dist = Math.max(0.5, _vec3A.length());
    _vec3A.normalize();

    from.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
    to.facingAngle = Math.atan2(_vec3A.x, _vec3A.z);

    const tuning = this.getLevelTuning();
    const passSpeed =
      Math.min(18.5, Math.max(13.0, dist * 1.55)) * tuning.userPassSpeedMult;

    // Lock the pass onto the target teammate so it travels crisply to their feet and NEVER flies into the goalpost
    this.pendingPassTarget = to;
    this.pendingPassTimer = Math.min(0.85, Math.max(0.22, dist / passSpeed + 0.15));

    this.ballVel.set(
      _vec3A.x * passSpeed,
      0.45 + Math.min(0.65, dist * 0.04),
      _vec3A.z * passSpeed
    );
    this.ballSpin = 0;

    if (switchControlToReceiver && to.team === 'player' && to.role !== 'keeper') {
      this.switchActivePlayer(to.profileId, true);
    }

    soundEngine.playPass();
    this.recordImpactCue('pass', this.ballPos);
    this.spawnParticleBurst(this.ballPos, 6, [0xb06835, 0x9a5b32], 2.0);
    this.syncState({
      possessionTeam: from.team === 'player' ? 'player' : 'rival',
      shotCharge: 0,
    });
  }

  /**
   * Checks if any standing opponent outfield defender is positioned in the shooting corridor
   * between the ball and the target spot on goal.
   */
  private hasDefenderInShootingLane(
    fromPos: THREE.Vector3,
    targetX: number,
    targetGoalZ: number,
    shooterTeam: 'player' | 'rival'
  ): boolean {
    const dx = targetX - fromPos.x;
    const dz = targetGoalZ - fromPos.z;
    const rayLen = Math.hypot(dx, dz);
    if (rayLen < 0.5) return false;
    const rx = dx / rayLen;
    const rz = dz / rayLen;

    for (const a of this.actors) {
      if (a.team === shooterTeam || a.role === 'keeper' || a.fallTimer > 0) {
        continue;
      }
      const vx = a.pos.x - fromPos.x;
      const vz = a.pos.z - fromPos.z;
      const proj = vx * rx + vz * rz;
      if (proj > 0.45 && proj < rayLen - 0.8) {
        const perpDist = Math.abs(vx * -rz + vz * rx);
        if (perpDist < 0.96) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * □ Square Button — Shot on Target (Scoring Shot & Jumping Header):
   * - When held & released in open space (no defender in the lane, up to 1/3 from center `distToGoal <= 19.5m`), reliably scores!
   * - If defenders are in the lane, they can block it; if inside the box with loft/power, can trigger a Jumping Header Shot!
   */
  private releaseUserShot(charge: number) {
    if (this.ballOwner !== this.userActor) return;

    const tuning = this.getLevelTuning();
    const wasAirborneBall = this.ballPos.y > 0.33;
    this.pendingPassTarget = null;
    this.pendingPassTimer = 0;
    this.ballOwner = null;
    this.ballPickupLockTimer = 0.3;
    this.userActor.kickTimer = 0.38;

    const distToGoal = Math.hypot(this.ballPos.x, -17.0 - this.ballPos.z);
    this.lastShotOriginDist = distToGoal;

    // Smart Corner Placement + Manual Joystick Steering:
    let steerX = this.touchMoveX;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steerX = -1;
    else if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steerX = 1;

    const openCornerX = this.rivalKeeper.pos.x >= 0 ? -1.94 : 1.94;
    let aimX = openCornerX;
    if (steerX < -0.2) {
      aimX = -1.98;
    } else if (steerX > 0.2) {
      aimX = 1.98;
    }

    const laneBlocked = this.hasDefenderInShootingLane(
      this.ballPos,
      aimX,
      -17.0,
      'player'
    );

    // Trigger Jumping Header Shot when close to goal and ball is bouncing/lofted or high-charged run
    const isHeaderShot =
      distToGoal <= 11.8 &&
      (wasAirborneBall || (distToGoal <= 8.8 && charge >= 0.58 && Math.random() < 0.42));
    if (isHeaderShot) {
      this.userActor.headerTimer = 0.46;
      this.ballPos.y = Math.max(this.ballPos.y, 0.85);
    }

    // Open-Space Charged Shot Rule:
    // When within one-third from center (`distToGoal <= 19.5m`), no defender is in the lane (`!laneBlocked`),
    // and the player pressed & held Square (`charge >= 0.52`), it has a clinical open lane to score!
    let scoreChance = 0.6;
    if (distToGoal > 19.5) {
      scoreChance = 0.14;
      aimX = aimX * 0.65 + this.rivalKeeper.pos.x * 0.35;
    } else if (!laneBlocked && charge >= 0.52) {
      scoreChance = distToGoal <= 14.5 ? 0.92 : 0.85;
    } else if (isHeaderShot && !laneBlocked) {
      scoreChance = 0.86;
    } else if (distToGoal <= 12.5) {
      scoreChance =
        (tuning.level === 1 ? 0.78 : tuning.level === 2 ? 0.7 : 0.64) +
        (charge > 0.55 ? 0.1 : 0);
    } else {
      scoreChance =
        (tuning.level === 1 ? 0.66 : tuning.level === 2 ? 0.58 : 0.5) +
        (charge > 0.55 ? 0.1 : 0);
    }

    this.currentShotSaveable = Math.random() > scoreChance;
    if (this.currentShotSaveable && distToGoal <= 19.5) {
      aimX = aimX * 0.72 + this.rivalKeeper.pos.x * 0.28;
    }

    _vec3A.set(aimX - this.ballPos.x, 0, -17.0 - this.ballPos.z).normalize();
    this.userActor.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);

    const pStat = this.userActor.powerStat;
    const rangeFactor = distToGoal > 19.5 ? 0.82 : 1.0;
    const speed =
      (19.0 + charge * 12.2) *
      (0.88 + pStat * 0.2) *
      tuning.userShotSpeedMult *
      rangeFactor;
    const loft = isHeaderShot
      ? 1.15
      : (1.35 + charge * 1.85) * rangeFactor;

    this.ballVel.set(_vec3A.x * speed, loft, _vec3A.z * speed);
    this.ballSpin =
      aimX < 0
        ? tuning.finesseCurveSpin * rangeFactor
        : -tuning.finesseCurveSpin * rangeFactor;

    if (charge > 0.65 || isHeaderShot) {
      this.hitstopTimer = 0.04;
      this.shakeIntensity = 0.22;
    } else {
      this.shakeIntensity = 0.1;
    }

    soundEngine.playKick(charge);
    this.recordImpactCue('shot', this.ballPos);
    this.spawnParticleBurst(
      this.ballPos,
      12,
      [0xb06835, 0xf5d08a, 0xd99b52],
      3.4
    );

    this.syncState({
      possessionTeam: 'loose',
      shotCharge: 0,
      ...(isHeaderShot
        ? {
            statusBannerText: `POWERFUL JUMPING HEADER BY ${this.userActor.name.toUpperCase()}!`,
            statusBannerType: 'player_chance',
          }
        : {}),
    });
  }

  /**
   * 1. Normal Standing Tackle / Challenge (Pressed via ✕ Button or X / E Key):
   * - Requires genuine physical proximity (`distToTarget < effectiveReach`, ~1.38m–1.54m) to dispossess the ball carrier!
   * - If pressed from too far away, the player lunges forward and misses, giving the dribbler an opening.
   */
  public executeStandingTackle(tackler: ActorEntity) {
    // Only switch to a teammate if that teammate is genuinely right next to the ball carrier (< 1.85m)
    if (tackler === this.userActor) {
      const closestMate = this.actors
        .filter(
          (a) =>
            a.team === 'player' &&
            a.role !== 'keeper' &&
            a.fallTimer <= 0 &&
            a.tackleCooldown <= 0
        )
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        )[0];

      if (
        closestMate &&
        closestMate !== this.userActor &&
        closestMate.pos.distanceTo(this.ballPos) < 1.85 &&
        this.userActor.pos.distanceTo(this.ballPos) > 2.2
      ) {
        this.switchActivePlayer(closestMate.profileId, true);
        tackler = this.userActor;
      }
    }

    if (tackler.tackleCooldown > 0 || tackler.fallTimer > 0) return;

    const tuning = this.getLevelTuning();
    tackler.kickTimer = 0.28;
    tackler.tackleCooldown = 0.58;

    const targetPos = this.ballOwner ? this.ballOwner.pos : this.ballPos;
    _vec3A.subVectors(targetPos, tackler.pos);
    _vec3A.y = 0;
    const distToTarget = _vec3A.length();

    if (distToTarget > 0.05) {
      _vec3A.normalize();
      tackler.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
    } else {
      _vec3A.set(-Math.sin(tackler.facingAngle), 0, -Math.cos(tackler.facingAngle));
    }

    // Physical standing step-in lunge
    const stepSpeed = distToTarget < 1.9 ? 8.2 : 6.8;
    tackler.vel.set(_vec3A.x * stepSpeed, 0, _vec3A.z * stepSpeed);
    soundEngine.playKick(0.35);

    const effectiveReach =
      tackler.team === 'player' ? tuning.userStandingReach : tuning.rivalTackleRange;
    if (distToTarget < effectiveReach && this.ballOwner !== tackler) {
      const prevOwner = this.ballOwner;
      if (prevOwner) {
        prevOwner.tackleCooldown = 0.78;
        prevOwner.vel.x -= _vec3A.x * 2.2;
        prevOwner.vel.z -= _vec3A.z * 2.2;
      }
      this.pendingPassTarget = null;
      this.pendingPassTimer = 0;
      this.ballOwner = tackler;
      this.ballPickupLockTimer = 0.28;
      this.shakeIntensity = 0.12;
      soundEngine.playTackle();
      this.recordImpactCue('tackle', this.ballPos);

      if (tackler.team === 'player') {
        this.syncState({
          possessionTeam: 'player',
          playerTackles: this.state.playerTackles + 1,
          statusBannerText: `CLEAN TACKLE! ${tackler.name.split(' ')[1].toUpperCase()} WON THE BALL!`,
          statusBannerType: 'neutral',
        });
      } else {
        this.syncState({
          possessionTeam: 'rival',
          rivalTackles: this.state.rivalTackles + 1,
          shotCharge: 0,
          statusBannerText: `DISPOSSESSED! ${tackler.name.toUpperCase()} TOOK THE BALL!`,
          statusBannerType: 'rival_chance',
        });
      }
    }
  }

  /**
   * 2. Cut / Slide Tackle (Pressed via ◯ Circle Button or KeyC when defending):
   * - Always performs the sliding cut animation in the player's direction.
   * - Proximity Rule: ONLY cuts/knocks down and dispossesses the opponent if you are genuinely close to them (`distToTarget <= 1.85m`)!
   *   If the opponent is not close (`distToTarget > 1.85m`), your player still slides on the turf but does NOT cut the distant opponent.
   */
  public executeSlideTackle(tackler: ActorEntity, mode: 'normal' | 'cut') {
    // Only switch to a closer teammate if that teammate is genuinely right next to the ball (< 2.1m)
    if (tackler === this.userActor || (this.multiplayerRole !== 'none' && tackler === this.p2Actor)) {
      const teamSide = tackler.team;
      const closestMate = this.actors
        .filter(
          (a) =>
            a.team === teamSide &&
            a.role !== 'keeper' &&
            a.fallTimer <= 0 &&
            (a.tackleCooldown <= 0 || mode === 'cut')
        )
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        )[0];

      if (
        closestMate &&
        closestMate !== tackler &&
        closestMate.pos.distanceTo(this.ballPos) < 1.95 &&
        tackler.pos.distanceTo(this.ballPos) > 2.4
      ) {
        if (teamSide === 'player') {
          this.switchActivePlayer(closestMate.profileId, true);
          tackler = this.userActor;
        } else {
          this.switchP2ActivePlayer(closestMate.profileId, true);
          tackler = this.p2Actor;
        }
      }
    }

    if (tackler.fallTimer > 0) return;
    if (tackler.tackleCooldown > 0 && !(mode === 'cut' && tackler.tackleTimer > 0)) {
      return;
    }

    const isCutSlide = mode === 'cut';
    tackler.tackleTimer = isCutSlide ? 0.48 : 0.38;
    tackler.tackleCooldown = isCutSlide ? 0.92 : 0.75;

    // Find the closest opponent player (or ball carrier) to check if we are close enough to cut them
    const oppTeam = tackler.team === 'player' ? 'rival' : 'player';
    const closestOpponent = this.actors
      .filter((a) => a.team === oppTeam && a.role !== 'keeper' && a.fallTimer <= 0)
      .sort((a, b) => a.pos.distanceTo(tackler.pos) - b.pos.distanceTo(tackler.pos))[0];

    const targetActor =
      this.ballOwner && this.ballOwner.team === oppTeam
        ? this.ballOwner
        : closestOpponent || null;
    const distToPerson = targetActor
      ? tackler.pos.distanceTo(targetActor.pos)
      : 99;
    const distToBall = tackler.pos.distanceTo(this.ballPos);

    // Direction of the slide: toward the opponent if close (< 2.2m), otherwise in the player's current facing/joystick direction!
    if (targetActor && distToPerson <= 2.15) {
      _vec3A.subVectors(targetActor.pos, tackler.pos);
      _vec3A.y = 0;
      if (_vec3A.length() > 0.04) {
        _vec3A.normalize();
        tackler.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
      } else {
        _vec3A.set(-Math.sin(tackler.facingAngle), 0, -Math.cos(tackler.facingAngle));
      }
    } else {
      _vec3A.set(-Math.sin(tackler.facingAngle), 0, -Math.cos(tackler.facingAngle));
    }

    const slideSpeed = isCutSlide ? 12.6 : 10.8;
    tackler.vel.set(_vec3A.x * slideSpeed, 0, _vec3A.z * slideSpeed);

    soundEngine.playTackle();
    this.recordImpactCue(isCutSlide ? 'cut_slide' : 'tackle', tackler.pos);
    this.spawnParticleBurst(
      tackler.pos,
      isCutSlide ? 14 : 8,
      [0xb06835, 0x78350f, 0xd99b52],
      isCutSlide ? 2.8 : 2.0
    );

    // STRICT PROXIMITY CUT RULE:
    // Only cut/knock down the opponent if our sliding player is genuinely close (`distToPerson <= 1.85m`)!
    // If the opponent is NOT close (`> 1.85m`), we still execute the slide animation on the grass without cutting them!
    const closeProximityRange = 1.85;
    if (targetActor && distToPerson <= closeProximityRange) {
      if (isCutSlide) {
        this.knockDownActor(targetActor, _vec3A.x, _vec3A.z);
      } else {
        targetActor.tackleCooldown = 0.75;
      }

      if (this.ballOwner === targetActor || (!this.ballOwner && distToBall <= closeProximityRange)) {
        this.pendingPassTarget = null;
        this.pendingPassTimer = 0;
        this.ballOwner = tackler;
        this.ballPickupLockTimer = 0.28;
      }

      this.hitstopTimer = isCutSlide ? 0.045 : 0.025;
      this.shakeIntensity = isCutSlide ? 0.22 : 0.12;
      soundEngine.playKick(0.6);

      if (tackler.team === 'player') {
        const nextTackles = this.state.playerTackles + 1;
        this.syncState({
          possessionTeam: this.ballOwner === tackler ? 'player' : this.state.possessionTeam,
          playerTackles: nextTackles,
          statusBannerText: `CUT & SLIDE! ${tackler.name.split(' ').pop()?.toUpperCase()} CUT ${targetActor.name.toUpperCase()}!`,
          statusBannerType: 'player_chance',
        });
      } else {
        const nextRivalTackles = this.state.rivalTackles + 1;
        this.syncState({
          possessionTeam: this.ballOwner === tackler ? 'rival' : this.state.possessionTeam,
          rivalTackles: nextRivalTackles,
          shotCharge: 0,
          statusBannerText: `CUT & SLIDE! ${tackler.name.toUpperCase()} CUT ${targetActor.name.toUpperCase()}!`,
          statusBannerType: 'rival_chance',
        });
      }
    } else if (!this.ballOwner && distToBall <= 1.65) {
      // Hooked a loose ball within 1.65m without anyone nearby
      this.ballOwner = tackler;
      this.ballPickupLockTimer = 0.25;
      this.syncState({
        possessionTeam: tackler.team,
      });
    }
  }

  private knockDownActor(victim: ActorEntity, pushDirX: number, pushDirZ: number) {
    victim.fallTimer = 1.5;
    victim.tackleCooldown = 1.65;
    victim.tackleTimer = 0;
    victim.vel.set(pushDirX * 3.8, 0, pushDirZ * 3.8);
    this.spawnParticleBurst(
      victim.pos,
      16,
      [0xb06835, 0xf5d08a, 0x78350f],
      3.5
    );
  }

  private handleGoalScored(scoringTeam: 'player' | 'rival', goalZ: number) {
    if (this.state.phase !== 'playing') return;

    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprintHeld = false;
    this.touchTackleHeld = false;
    this.isChargingShot = false;
    this.shotChargeValue = 0;

    soundEngine.playGhanaGoalCelebration();
    this.hitstopTimer = 0.065;
    this.shakeIntensity = 0.45;

    this.spawnParticleBurst(
      new THREE.Vector3(0, 1.4, goalZ),
      38,
      [0xce1126, 0xfcd116, 0x006b3f, 0xf8fafc],
      7.5
    );

    const nextPlayerScore =
      scoringTeam === 'player'
        ? this.state.playerScore + 1
        : this.state.playerScore;
    const nextRivalScore =
      scoringTeam === 'rival'
        ? this.state.rivalScore + 1
        : this.state.rivalScore;

    const cup =
      CUP_STAKES.find((c) => c.id === this.state.selectedCupId) || CUP_STAKES[1];

    // Identify the goal scorer so the celebration camera and teammates rally around them
    if (scoringTeam === 'player') {
      this.celebratingScorer = this.userActor;
    } else {
      const rivalScorer = this.actors
        .filter((a) => a.team === 'rival' && a.role !== 'keeper')
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        )[0];
      this.celebratingScorer = rivalScorer || this.userActor;
    }

    this.celebrationAnimTimer = 0.9;
    this.confettiSpawnTimer = 0;
    this.spawnConfettiRain(this.celebratingScorer.pos, 28);

    // If Golden Goal Overtime is active, this goal immediately decides the Cup winner!
    if (this.state.isOvertime) {
      soundEngine.playWhistle('victory');
      this.syncState({
        phase: scoringTeam === 'player' ? 'victory' : 'gameover',
        playerScore: nextPlayerScore,
        rivalScore: nextRivalScore,
        lastScorerName: this.celebratingScorer.name,
        lastScoringTeam: scoringTeam,
        activeCameraZone: 'Champions Cup Cam',
        statusBannerText:
          scoringTeam === 'player'
            ? `GOLDEN GOAL! YOU WON THE ${cup.name.toUpperCase()}!`
            : `OVERTIME HEARTBREAK — RIVAL TAKES THE ${cup.name.toUpperCase()}`,
        statusBannerType: scoringTeam === 'player' ? 'goal' : 'rival_chance',
      });
      return;
    }

    // 5.8s interactive celebration window (user can perform celebration moves OR press Skip at any time)
    this.goalResetTimer = 5.8;
    // Conceding team kicks off at center spot
    this.nextKickoffTeam = scoringTeam === 'player' ? 'rival' : 'player';

    this.syncState({
      phase: 'goal_scored',
      playerScore: nextPlayerScore,
      rivalScore: nextRivalScore,
      possessionTeam: this.nextKickoffTeam,
      shotCharge: 0,
      celebrationMove: 'run',
      lastScorerName: this.celebratingScorer.name,
      lastScoringTeam: scoringTeam,
      activeCameraZone: 'Goal Celebration Cam',
      statusBannerText:
        scoringTeam === 'player'
          ? `GOAL BY ${this.celebratingScorer.name.toUpperCase()}! (${nextPlayerScore} - ${nextRivalScore})`
          : `RIVAL GOAL BY ${this.celebratingScorer.name.toUpperCase()}! (${nextPlayerScore} - ${nextRivalScore})`,
      statusBannerType: scoringTeam === 'player' ? 'goal' : 'rival_chance',
    });
  }

  private updateGoalCelebration(dt: number, elapsed: number) {
    const scorer = this.celebratingScorer || this.userActor;
    const scoringTeam = this.state.lastScoringTeam || 'player';
    let move = this.state.celebrationMove;

    if (this.celebrationAnimTimer > 0) {
      this.celebrationAnimTimer = Math.max(0, this.celebrationAnimTimer - dt);
    }

    // Continuous celebratory confetti rain over the celebrating squad
    this.confettiSpawnTimer -= dt;
    if (this.confettiSpawnTimer <= 0) {
      this.confettiSpawnTimer = 0.22;
      this.spawnConfettiRain(scorer.pos, 10);
    }

    // 1. Live 1:1 Human Body Steering Control during Goal Celebrations (WASD / Arrow Keys / Virtual Stick)
    let steerX = 0;
    let steerZ = 0;
    let wantsSprint = false;
    const isOnlineRivalScoring =
      this.multiplayerRole !== 'none' && scoringTeam === 'rival';

    if (isOnlineRivalScoring) {
      steerX = this.remoteP2Input.moveX;
      steerZ = this.remoteP2Input.moveZ;
      wantsSprint = this.remoteP2Input.sprint;
    } else if (scoringTeam === 'player' || this.multiplayerRole === 'none') {
      steerX = this.touchMoveX;
      steerZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) steerZ -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) steerZ += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steerX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steerX += 1;
      wantsSprint =
        this.touchSprintHeld ||
        this.keysHeld.has('ShiftLeft') ||
        this.keysHeld.has('ShiftRight');
    }

    const steerMag = Math.hypot(steerX, steerZ);
    const hasManualSteer = steerMag > 0.12;

    // If dancing or backflip finished and user pushes the stick/WASD, smoothly break out into a run!
    if (hasManualSteer && (move === 'dance' || (move === 'backflip' && this.celebrationAnimTimer <= 0.1))) {
      move = 'run';
      if (this.state.celebrationMove !== 'run') {
        this.syncState({ celebrationMove: 'run' });
      }
    }

    if (hasManualSteer && (move === 'run' || (move === 'backflip' && this.celebrationAnimTimer <= 0.1))) {
      const clampedMag = Math.min(1, steerMag);
      const nx = (steerX / steerMag) * clampedMag;
      const nz = (steerZ / steerMag) * clampedMag;
      const runSpeed = wantsSprint ? 7.8 : 5.8;
      scorer.vel.x = THREE.MathUtils.damp(scorer.vel.x, nx * runSpeed, 11, dt);
      scorer.vel.z = THREE.MathUtils.damp(scorer.vel.z, nz * runSpeed, 11, dt);
      const targetAngle = Math.atan2(-nx, -nz);
      let angleDiff = targetAngle - scorer.facingAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      scorer.facingAngle += angleDiff * Math.min(1, dt * 14);
    } else if (move === 'knee_slide') {
      // Turf slide decelerates smoothly along the player's momentum with slight curve control
      if (hasManualSteer) {
        const nx = steerX / steerMag;
        const nz = steerZ / steerMag;
        scorer.vel.x += nx * 2.2 * dt;
        scorer.vel.z += nz * 2.2 * dt;
      }
      scorer.vel.x = THREE.MathUtils.damp(scorer.vel.x, 0, 2.2, dt);
      scorer.vel.z = THREE.MathUtils.damp(scorer.vel.z, 0, 2.2, dt);
    } else if (!hasManualSteer && move === 'run') {
      // Autonomous celebratory sprint toward front touchline/corner flag if no manual stick input yet
      const targetCornerX = scorer.pos.x >= 0 ? 5.2 : -5.2;
      const targetCornerZ = scoringTeam === 'player' ? -8.5 : 8.5;
      _vec3A.set(targetCornerX - scorer.pos.x, 0, targetCornerZ - scorer.pos.z);
      if (_vec3A.length() > 0.6) {
        _vec3A.normalize();
        scorer.vel.x = THREE.MathUtils.damp(scorer.vel.x, _vec3A.x * 5.0, 7, dt);
        scorer.vel.z = THREE.MathUtils.damp(scorer.vel.z, _vec3A.z * 5.0, 7, dt);
        scorer.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
      } else {
        scorer.vel.x = THREE.MathUtils.damp(scorer.vel.x, 0, 9, dt);
        scorer.vel.z = THREE.MathUtils.damp(scorer.vel.z, 0, 9, dt);
        scorer.facingAngle = THREE.MathUtils.damp(scorer.facingAngle, Math.PI, 8, dt);
      }
    } else {
      scorer.vel.x = THREE.MathUtils.damp(scorer.vel.x, 0, 10, dt);
      scorer.vel.z = THREE.MathUtils.damp(scorer.vel.z, 0, 10, dt);
      if (move === 'dance') {
        // Face celebration camera squarely during Azonto routine
        const faceCamAngle = this.multiplayerRole === 'guest' ? 0 : Math.PI;
        let diff = faceCamAngle - scorer.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        scorer.facingAngle += diff * Math.min(1, dt * 8);
      }
    }

    scorer.pos.x = THREE.MathUtils.clamp(scorer.pos.x + scorer.vel.x * dt, -11.5, 11.5);
    scorer.pos.z = THREE.MathUtils.clamp(scorer.pos.z + scorer.vel.z * dt, -14.5, 14.0);

    // 2. Multi-Joint Anatomical Human Pose for Scorer
    const { rig } = scorer;
    const scorerSpeed = Math.hypot(scorer.vel.x, scorer.vel.z);
    scorer.animPhase += dt * (move === 'run' ? Math.max(6.5, scorerSpeed * 2.15) : 9.0);

    // Always preserve anatomical chest height inside spineGroup + compute centrifugal turn lean
    rig.torso.position.y = 0.27;
    rig.torso.rotation.set(0, 0, 0);
    this.updateActorKinematicsSample(scorer, scorerSpeed, dt);
    this.updateActorEyesAndBlink(scorer, dt, elapsed, true);

    if (move === 'backflip' && this.celebrationAnimTimer > 0) {
      const progress = 1.0 - this.celebrationAnimTimer / 1.35;
      rig.bodyPoseGroup.rotation.set(0, 0, 0);

      if (progress < 0.2) {
        // Phase A: Deep athletic knee-bend takeoff crouch + arm backswing
        const prep = progress / 0.2;
        rig.bodyPoseGroup.position.y = 0;
        rig.pelvisGroup.position.y = THREE.MathUtils.lerp(0.92, 0.72, prep);
        rig.pelvisGroup.rotation.set(0, 0, 0);
        rig.spineGroup.rotation.set(-0.34 * prep, 0, 0);
        rig.headGroup.rotation.set(0.22 * prep, 0, 0);
        rig.leftLeg.rotation.set(-0.56 * prep, 0, 0);
        rig.rightLeg.rotation.set(-0.56 * prep, 0, 0);
        rig.leftKnee.rotation.set(1.08 * prep, 0, 0);
        rig.rightKnee.rotation.set(1.08 * prep, 0, 0);
        rig.leftAnkle.rotation.set(-0.35 * prep, 0, 0);
        rig.rightAnkle.rotation.set(-0.35 * prep, 0, 0);
        rig.leftArm.rotation.set(0.85 * prep, 0, 0.14);
        rig.rightArm.rotation.set(0.85 * prep, 0, -0.14);
        rig.leftElbow.rotation.set(-0.45, 0, 0.06);
        rig.rightElbow.rotation.set(-0.45, 0, -0.06);
      } else if (progress < 0.82) {
        // Phase B: Explosive aerial launch + tight tucked backward somersault around pelvis CG
        const airT = (progress - 0.2) / 0.62;
        const tuck = Math.sin(airT * Math.PI);
        rig.bodyPoseGroup.position.y = tuck * 1.48;
        rig.pelvisGroup.position.y = 0.92;
        rig.pelvisGroup.rotation.set(airT * Math.PI * 2, 0, 0);
        rig.spineGroup.rotation.set(-0.38 * tuck, 0, 0);
        rig.headGroup.rotation.set(-0.28 * tuck, 0, 0);
        rig.leftLeg.rotation.set(-1.12 * tuck, 0, 0);
        rig.rightLeg.rotation.set(-1.12 * tuck, 0, 0);
        rig.leftKnee.rotation.set(1.88 * tuck, 0, 0);
        rig.rightKnee.rotation.set(1.88 * tuck, 0, 0);
        rig.leftAnkle.rotation.set(0.45 * tuck, 0, 0);
        rig.rightAnkle.rotation.set(0.45 * tuck, 0, 0);
        rig.leftArm.rotation.set(-1.45 * tuck - 0.6 * (1 - tuck), 0, 0.18);
        rig.rightArm.rotation.set(-1.45 * tuck - 0.6 * (1 - tuck), 0, -0.18);
        rig.leftElbow.rotation.set(-1.35 * tuck - 0.35, 0, 0.06);
        rig.rightElbow.rotation.set(-1.35 * tuck - 0.35, 0, -0.06);
      } else {
        // Phase C: Controlled two-foot landing with knee impact absorption -> proud chest pop
        const landT = (progress - 0.82) / 0.18;
        const absorb = Math.sin(landT * Math.PI);
        rig.bodyPoseGroup.position.y = 0;
        rig.pelvisGroup.position.y = 0.92 - absorb * 0.16;
        rig.pelvisGroup.rotation.set(0, 0, 0);
        rig.spineGroup.rotation.set(-0.18 * absorb + 0.12 * landT, 0, 0);
        rig.headGroup.rotation.set(0.12 * absorb, 0, 0);
        rig.leftLeg.rotation.set(-0.42 * absorb, 0, 0);
        rig.rightLeg.rotation.set(-0.42 * absorb, 0, 0);
        rig.leftKnee.rotation.set(0.88 * absorb + 0.12, 0, 0);
        rig.rightKnee.rotation.set(0.88 * absorb + 0.12, 0, 0);
        rig.leftAnkle.rotation.set(-0.25 * absorb, 0, 0);
        rig.rightAnkle.rotation.set(-0.25 * absorb, 0, 0);
        rig.leftArm.rotation.set(-2.1 * landT, 0, 0.42);
        rig.rightArm.rotation.set(-2.1 * landT, 0, -0.42);
        rig.leftElbow.rotation.set(-0.65, 0, 0.06);
        rig.rightElbow.rotation.set(-0.65, 0, -0.06);
      }
    } else if (move === 'knee_slide') {
      // Authentic Pro Footballer Knee Slide: shins folded 90deg along turf, chest arched up, arms wide & pumping!
      rig.bodyPoseGroup.position.y = THREE.MathUtils.damp(rig.bodyPoseGroup.position.y, 0, 14, dt);
      rig.bodyPoseGroup.rotation.set(0, 0, scorer.turnBank * 0.45);
      rig.pelvisGroup.position.y = THREE.MathUtils.damp(rig.pelvisGroup.position.y, 0.44, 14, dt);
      rig.pelvisGroup.rotation.x = THREE.MathUtils.damp(rig.pelvisGroup.rotation.x, 0.08, 12, dt);
      rig.pelvisGroup.rotation.y = 0;
      rig.pelvisGroup.rotation.z = 0;
      rig.spineGroup.rotation.x = THREE.MathUtils.damp(rig.spineGroup.rotation.x, 0.28, 12, dt);
      rig.spineGroup.rotation.y = Math.sin(elapsed * 4.5) * 0.08;
      rig.spineGroup.rotation.z = -scorer.turnBank * 0.25;
      rig.headGroup.rotation.set(-0.24, Math.sin(elapsed * 3.8) * 0.12, 0);

      // Thighs angled slightly forward while knees fold 95deg back onto turf
      rig.leftLeg.rotation.set(-0.38, 0, 0.05);
      rig.rightLeg.rotation.set(-0.34, 0, -0.05);
      rig.leftKnee.rotation.set(1.74, 0, 0);
      rig.rightKnee.rotation.set(1.70, 0, 0);
      rig.leftAnkle.rotation.set(0.45, 0, 0);
      rig.rightAnkle.rotation.set(0.45, 0, 0);

      // Wide triumphant open arms & celebratory fist pumps
      const pump = Math.sin(elapsed * 10) * 0.22;
      rig.leftArm.rotation.set(-1.35 + pump, 0, 0.65);
      rig.rightArm.rotation.set(-1.35 - pump, 0, -0.65);
      rig.leftElbow.rotation.set(-0.78 - Math.max(0, pump) * 0.5, 0, 0.08);
      rig.rightElbow.rotation.set(-0.78 - Math.max(0, -pump) * 0.5, 0, -0.08);

      if (scorerSpeed > 1.2 && Math.random() < 0.48) {
        this.spawnParticleBurst(scorer.pos, 2, [0xb06835, 0xf5d08a, 0x3b8f4c], 2.0);
      }
    } else if (move === 'dance') {
      // Authentic Full-Body Ghanaian Azonto Dance: knee groove dip, pelvis sway, shoulder isolation & bent-elbow wrist pops
      const beat = elapsed * 10.5;
      const doubleBeat = Math.abs(Math.sin(beat));
      const sway = Math.sin(beat * 0.5);
      rig.bodyPoseGroup.position.y = doubleBeat * 0.08;
      rig.bodyPoseGroup.rotation.set(0, 0, 0);

      rig.pelvisGroup.position.y = 0.89 - doubleBeat * 0.11;
      rig.pelvisGroup.rotation.set(-0.06, sway * 0.22, sway * 0.12);

      // Upper chest counter-grooves against pelvis
      rig.spineGroup.rotation.set(
        -0.10 + Math.cos(beat) * 0.06,
        -sway * 0.24,
        -sway * 0.11
      );
      rig.headGroup.rotation.set(
        0.10 + doubleBeat * 0.14,
        sway * 0.16,
        sway * 0.08
      );

      // Alternating Azonto step & knee bend
      const leftStep = Math.max(0, Math.sin(beat * 0.5));
      const rightStep = Math.max(0, -Math.sin(beat * 0.5));
      rig.leftLeg.rotation.set(-0.18 - leftStep * 0.48, 0, 0.08);
      rig.rightLeg.rotation.set(-0.18 - rightStep * 0.48, 0, -0.08);
      rig.leftKnee.rotation.set(0.28 + leftStep * 0.78, 0, 0);
      rig.rightKnee.rotation.set(0.28 + rightStep * 0.78, 0, 0);
      rig.leftAnkle.rotation.set(-0.14 * leftStep, 0, 0);
      rig.rightAnkle.rotation.set(-0.14 * rightStep, 0, 0);

      // Signature bent-elbow Azonto arm/hand rolls
      rig.leftArm.rotation.set(-1.05 + sway * 0.55, 0.25, 0.42 + doubleBeat * 0.15);
      rig.rightArm.rotation.set(-1.05 - sway * 0.55, -0.25, -0.42 - doubleBeat * 0.15);
      rig.leftElbow.rotation.set(-1.32 + Math.cos(beat) * 0.45, 0, 0.14);
      rig.rightElbow.rotation.set(-1.32 - Math.cos(beat) * 0.45, 0, -0.14);
    } else {
      // Interactive Celebration Run (user steers freely!) with Centrifugal Turn Lean + Joyful Airplane / Fist-Pump Arms
      this.animatePlayerLimbs(scorer, Math.max(scorerSpeed, 0.2), elapsed);
      rig.bodyPoseGroup.position.y =
        scorerSpeed > 1.0 ? Math.abs(Math.sin(scorer.animPhase)) * 0.06 : 0;

      if (scorerSpeed > 2.4) {
        // Airplane wings / fist-pump blend on top of genuine human running stride & banking!
        const pump = Math.sin(elapsed * 10) * 0.24;
        rig.spineGroup.rotation.x = -0.14;
        rig.headGroup.rotation.x = 0.08;
        rig.leftArm.rotation.set(-0.85 + pump, 0, 0.82);
        rig.rightArm.rotation.set(-0.85 - pump, 0, -0.82);
        rig.leftElbow.rotation.set(-0.42 - Math.max(0, pump) * 0.5, 0, 0.08);
        rig.rightElbow.rotation.set(-0.42 - Math.max(0, -pump) * 0.5, 0, -0.08);
      } else {
        // Proud chest-out cheering stance when standing still between moves
        const fist = Math.sin(elapsed * 8.5) * 0.28;
        rig.spineGroup.rotation.x = 0.10;
        rig.headGroup.rotation.x = -0.08;
        rig.leftArm.rotation.set(-2.05 + fist, 0, 0.34);
        rig.rightArm.rotation.set(-2.05 - fist, 0, -0.34);
        rig.leftElbow.rotation.set(-1.15, 0, 0.06);
        rig.rightElbow.rotation.set(-1.15, 0, -0.06);
      }
    }

    scorer.rig.group.position.copy(scorer.pos);
    scorer.rig.group.rotation.y = scorer.facingAngle;

    // 3. Teammates sprint over to gather around the scorer and celebrate with real human knee/arm biomechanics!
    let mateIdx = 0;
    for (const a of this.actors) {
      if (a === scorer) continue;
      if (a.team === scoringTeam && a.role !== 'keeper') {
        const arcAngle = -0.95 + mateIdx * 0.62;
        const radius = 1.9;
        const gatherX = THREE.MathUtils.clamp(scorer.pos.x + Math.sin(arcAngle) * radius, -11.5, 11.5);
        const gatherZ = THREE.MathUtils.clamp(scorer.pos.z - Math.cos(arcAngle) * radius, -14.2, 14.0);
        mateIdx++;

        _vec3B.set(gatherX - a.pos.x, 0, gatherZ - a.pos.z);
        const dist = _vec3B.length();
        if (dist > 0.45) {
          _vec3B.normalize();
          a.pos.x += _vec3B.x * 6.5 * dt;
          a.pos.z += _vec3B.z * 6.5 * dt;
          a.facingAngle = Math.atan2(-_vec3B.x, -_vec3B.z);
          a.animPhase += dt * 11;
          this.animatePlayerLimbs(a, 6.0, elapsed);
        } else {
          // Arrived next to scorer -> face toward scorer/camera with rhythmic bent-knee cheers
          const lookToCam = this.multiplayerRole === 'guest' ? 0 : Math.PI;
          a.facingAngle = THREE.MathUtils.damp(a.facingAngle, lookToCam, 8, dt);
          const hop = Math.abs(Math.sin(elapsed * 8.5 + mateIdx * 1.1));
          a.rig.torso.position.y = 0.27;
          a.rig.bodyPoseGroup.position.set(0, hop * 0.22, 0);
          a.rig.bodyPoseGroup.rotation.set(0, 0, 0);
          a.rig.pelvisGroup.position.set(0, 0.90 - (1 - hop) * 0.06, 0);
          a.rig.pelvisGroup.rotation.set(0, Math.sin(elapsed * 4 + mateIdx) * 0.14, 0);
          a.rig.spineGroup.rotation.set(0.08, 0, Math.sin(elapsed * 6 + mateIdx) * 0.08);
          a.rig.headGroup.rotation.set(-0.08, Math.sin(elapsed * 3.5 + mateIdx) * 0.12, 0);
          a.rig.leftLeg.rotation.set(-0.18 + (1 - hop) * 0.12, 0, 0.04);
          a.rig.rightLeg.rotation.set(-0.18 + (1 - hop) * 0.12, 0, -0.04);
          a.rig.leftKnee.rotation.set(0.32 + (1 - hop) * 0.35, 0, 0);
          a.rig.rightKnee.rotation.set(0.32 + (1 - hop) * 0.35, 0, 0);
          a.rig.leftAnkle.rotation.set(0.15 * hop, 0, 0);
          a.rig.rightAnkle.rotation.set(0.15 * hop, 0, 0);
          a.rig.leftArm.rotation.set(-2.15 + Math.sin(elapsed * 10 + mateIdx) * 0.32, 0, 0.32);
          a.rig.rightArm.rotation.set(-2.15 + Math.cos(elapsed * 10 + mateIdx) * 0.32, 0, -0.32);
          a.rig.leftElbow.rotation.set(-0.85, 0, 0.08);
          a.rig.rightElbow.rotation.set(-0.85, 0, -0.08);
        }
        a.rig.group.position.copy(a.pos);
        a.rig.group.rotation.y = a.facingAngle;
      } else {
        // Conceding team & keepers reset cleanly in natural human stance
        this.animatePlayerLimbs(a, 0.15, elapsed);
        a.rig.group.position.copy(a.pos);
        a.rig.group.rotation.y = a.facingAngle;
      }
    }
  }

  /**
   * Full-Time Trophy Cup Victory Celebration:
   * Places the gleaming 3D Trophy Cup pedestal at center circle (0, 0, 0),
   * gathers all 5 winning squad members around the Cup cheering and jumping,
   * and showers them in continuous multi-color confetti!
   */
  private updateVictoryCelebration(dt: number, elapsed: number) {
    const winningTeam = this.state.phase === 'victory' ? 'player' : 'rival';

    if (this.trophyPedestal) {
      this.trophyPedestal.group.position.set(0, 0, 0);
    }

    this.confettiSpawnTimer -= dt;
    if (this.confettiSpawnTimer <= 0) {
      this.confettiSpawnTimer = 0.16;
      this.spawnConfettiRain(new THREE.Vector3(0, 0, 0), 14);
    }

    const winners = this.actors.filter((a) => a.team === winningTeam);
    const losers = this.actors.filter((a) => a.team !== winningTeam);

    winners.forEach((a, idx) => {
      const circleAngle = (idx / winners.length) * Math.PI * 2 + elapsed * 0.35;
      const radius = 1.9;
      const targetX = Math.cos(circleAngle) * radius;
      const targetZ = Math.sin(circleAngle) * radius;

      a.pos.x = THREE.MathUtils.damp(a.pos.x, targetX, 5.5, dt);
      a.pos.z = THREE.MathUtils.damp(a.pos.z, targetZ, 5.5, dt);
      // Face inward toward the gleaming Trophy Cup at (0, 0, 0)
      a.facingAngle = Math.atan2(a.pos.x, a.pos.z);

      const jumpBounce = Math.abs(Math.sin(elapsed * 8.5 + idx * 1.2));
      a.rig.torso.position.y = 0.27;
      a.rig.bodyPoseGroup.position.set(0, jumpBounce * 0.28, 0);
      a.rig.bodyPoseGroup.rotation.set(0, 0, 0);
      a.rig.pelvisGroup.position.set(0, 0.90 - (1 - jumpBounce) * 0.06, 0);
      a.rig.pelvisGroup.rotation.set(0, Math.sin(elapsed * 4 + idx) * 0.12, 0);
      a.rig.spineGroup.rotation.set(0.10, 0, Math.sin(elapsed * 5 + idx) * 0.08);
      a.rig.headGroup.rotation.set(-0.10, Math.sin(elapsed * 3 + idx) * 0.10, 0);
      a.rig.leftLeg.rotation.set(-0.22 + (1 - jumpBounce) * 0.1, 0, 0.05);
      a.rig.rightLeg.rotation.set(-0.22 + (1 - jumpBounce) * 0.1, 0, -0.05);
      a.rig.leftKnee.rotation.set(0.30 + (1 - jumpBounce) * 0.42, 0, 0);
      a.rig.rightKnee.rotation.set(0.30 + (1 - jumpBounce) * 0.42, 0, 0);
      a.rig.leftAnkle.rotation.set(0.20 * jumpBounce, 0, 0);
      a.rig.rightAnkle.rotation.set(0.20 * jumpBounce, 0, 0);
      a.rig.leftArm.rotation.set(-2.25 + Math.sin(elapsed * 11 + idx) * 0.35, 0, 0.35);
      a.rig.rightArm.rotation.set(-2.25 + Math.cos(elapsed * 11 + idx) * 0.35, 0, -0.35);
      a.rig.leftElbow.rotation.set(-0.92, 0, 0.08);
      a.rig.rightElbow.rotation.set(-0.92, 0, -0.08);

      a.rig.group.position.copy(a.pos);
      a.rig.group.rotation.y = a.facingAngle;
    });

    losers.forEach((a, idx) => {
      const sideX = -8.5 + idx * 1.6;
      const sideZ = winningTeam === 'player' ? -10.5 : 10.5;
      a.pos.x = THREE.MathUtils.damp(a.pos.x, sideX, 4.0, dt);
      a.pos.z = THREE.MathUtils.damp(a.pos.z, sideZ, 4.0, dt);
      a.rig.torso.position.y = 0.27;
      a.rig.bodyPoseGroup.position.set(0, 0, 0);
      a.rig.bodyPoseGroup.rotation.set(0, 0, 0);
      a.rig.pelvisGroup.position.set(0, 0.90, 0);
      a.rig.pelvisGroup.rotation.set(0, 0, 0);
      a.rig.spineGroup.rotation.set(-0.22, 0, 0);
      a.rig.headGroup.rotation.set(-0.26, 0, 0);
      a.rig.leftLeg.rotation.set(-0.08, 0, 0.03);
      a.rig.rightLeg.rotation.set(0.08, 0, -0.03);
      a.rig.leftKnee.rotation.set(0.16, 0, 0);
      a.rig.rightKnee.rotation.set(0.16, 0, 0);
      a.rig.leftAnkle.rotation.set(0, 0, 0);
      a.rig.rightAnkle.rotation.set(0, 0, 0);
      a.rig.leftArm.rotation.set(0.14, 0, 0.12);
      a.rig.rightArm.rotation.set(0.14, 0, -0.12);
      a.rig.leftElbow.rotation.set(-0.55, 0, -0.16);
      a.rig.rightElbow.rotation.set(-0.55, 0, 0.16);
      a.rig.group.position.copy(a.pos);
      a.rig.group.rotation.y = a.facingAngle;
    });
  }

  private updateSimulation(dt: number, elapsed: number) {
    this.animateFlagsAndEnvironment(elapsed);
    this.updateParticles(dt);

    if (this.emoteClearTimer > 0) {
      this.emoteClearTimer -= dt;
      if (this.emoteClearTimer <= 0 && this.state.activeEmote) {
        this.syncState({ activeEmote: null });
      }
    }

    if (this.state.phase === 'title') {
      this.updateTitleDemo(dt, elapsed);
      return;
    }

    if (this.introShadowBackdrop.visible) {
      this.introShadowBackdrop.visible = false;
    }

    // ONLINE MULTIPLAYER GUEST ('guest' = Player 2):
    // Sends local controller inputs at 30Hz and smoothly interpolates authoritative match snapshots from Host
    if (this.multiplayerRole === 'guest') {
      this.updateGuestMultiplayerTick(dt, elapsed);
      return;
    }

    if (this.state.phase === 'paused') {
      this.updateCamera(dt, elapsed);
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(dt);
      }
      return;
    }

    if (this.state.phase === 'victory' || this.state.phase === 'gameover') {
      this.updateVictoryCelebration(dt, elapsed);
      this.updateCamera(dt, elapsed);
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(dt);
      }
      return;
    }

    if (this.state.phase === 'goal_scored') {
      this.goalResetTimer -= dt;
      this.updateGoalCelebration(dt, elapsed);
      this.updateBallPhysics(dt * 0.35);
      this.updateCamera(dt, elapsed);
      if (this.goalResetTimer <= 0) {
        this.skipGoalCelebration();
      }
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(dt);
      }
      return;
    }

    // Brief 1.0s Team Kickoff Formation Animation when tapping "Play Match"
    if (this.teamKickoffIntroTimer > 0) {
      this.teamKickoffIntroTimer -= dt;
      for (const a of this.actors) {
        const targetX = a === this.userActor ? 0 : a.homePos.x;
        const targetZ = a === this.userActor ? 0.8 : a.homePos.z;
        a.pos.x = THREE.MathUtils.damp(a.pos.x, targetX, 6.2, dt);
        a.pos.z = THREE.MathUtils.damp(a.pos.z, targetZ, 6.2, dt);
        a.facingAngle = a.team === 'player' ? 0 : Math.PI;
        a.animPhase += dt * 9.5;
        this.animatePlayerLimbs(a, 4.5, elapsed);
        a.rig.group.position.copy(a.pos);
        a.rig.group.rotation.y = a.facingAngle;
      }
      this.updateCamera(dt, elapsed);
      if (this.teamKickoffIntroTimer <= 0) {
        this.teamKickoffIntroTimer = 0;
        this.ballOwner = this.userActor;
        this.ballPos.set(0, 0.24, 0.2);
        soundEngine.playWhistle('short');
      }
      if (this.multiplayerRole === 'host') {
        this.broadcastHostSnapshotIfNeeded(dt);
      }
      return;
    }

    // Active Playing Match Clock Countdown
    if (!this.state.isOvertime) {
      this.matchClockAccumulator += dt;
      if (this.matchClockAccumulator >= 1.0) {
        this.matchClockAccumulator -= 1.0;
        const nextTime = Math.max(0, this.state.matchTimeRemaining - 1);
        if (nextTime === 0) {
          if (this.state.playerScore > this.state.rivalScore) {
            soundEngine.playWhistle('victory');
            soundEngine.playGhanaGoalCelebration();
            this.spawnConfettiRain(new THREE.Vector3(0, 0, 0), 36);
            this.syncState({
              matchTimeRemaining: 0,
              phase: 'victory',
              activeCameraZone: 'Champions Cup Cam',
              statusBannerText: 'FULL TIME! YOU WON THE CUP & STAKES!',
              statusBannerType: 'goal',
            });
            if (this.multiplayerRole === 'host') {
              this.broadcastHostSnapshotIfNeeded(0, true);
            }
            return;
          } else if (this.state.rivalScore > this.state.playerScore) {
            soundEngine.playWhistle('victory');
            this.spawnConfettiRain(new THREE.Vector3(0, 0, 0), 28);
            this.syncState({
              matchTimeRemaining: 0,
              phase: 'gameover',
              activeCameraZone: 'Champions Cup Cam',
              statusBannerText: 'FULL TIME — RIVAL SQUAD TAKES THE CUP',
              statusBannerType: 'rival_chance',
            });
            if (this.multiplayerRole === 'host') {
              this.broadcastHostSnapshotIfNeeded(0, true);
            }
            return;
          } else {
            // Tied at 0:00 -> Sudden Death Golden Goal Overtime!
            soundEngine.playWhistle('short');
            this.syncState({
              matchTimeRemaining: 0,
              isOvertime: true,
              statusBannerText: 'SUDDEN DEATH GOLDEN GOAL — NEXT GOAL WINS THE CUP!',
              statusBannerType: 'player_chance',
            });
          }
        } else {
          this.syncState({ matchTimeRemaining: nextTime });
        }
      }
    }

    if (this.ballPickupLockTimer > 0) {
      this.ballPickupLockTimer -= dt;
    }

    this.updateSmartAutoSwitch(dt);
    this.updateUserInput(dt);
    if (this.multiplayerRole === 'host') {
      this.updateP2SmartAutoSwitch(dt);
      this.updateRemoteP2Input(dt);
    }
    this.updateAIActors(dt, elapsed);
    this.updateActorKinematics(dt);
    this.updateBallPhysics(dt);
    this.updateCamera(dt, elapsed);

    if (this.multiplayerRole === 'host') {
      this.broadcastHostSnapshotIfNeeded(dt);
    }
  }

  private emitGuestInputPacket(
    action?: MultiplayerInputPacket['action'],
    actionValue?: number | string
  ) {
    if (this.multiplayerRole !== 'guest' || !this.onSendP2Input) return;

    let rawMoveX = this.touchMoveX;
    let rawMoveZ = this.touchMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) rawMoveZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) rawMoveZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) rawMoveX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) rawMoveX += 1;
    const mag = Math.hypot(rawMoveX, rawMoveZ);
    if (mag > 1) {
      rawMoveX /= mag;
      rawMoveZ /= mag;
    }

    // Because Player 2's camera on their device is rotated 180° to face the South Goal (+Z),
    // pushing Up on P2's joystick (rawMoveZ < 0) moves P2 forward toward +Z, and Left/Right match P2's screen!
    const moveX = -rawMoveX;
    const moveZ = -rawMoveZ;

    const sprint =
      this.touchSprintHeld ||
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight');

    const tackleHeld =
      this.touchTackleHeld ||
      this.keysHeld.has('KeyX') ||
      this.keysHeld.has('KeyE') ||
      this.keysHeld.has('KeyJ');

    const now = performance.now();
    const skillDribbleHeld =
      ((this.touchTriangleHeld || this.keysHeld.has('KeyQ') || this.keysHeld.has('Tab')) &&
        now - this.trianglePressTime > 150) ||
      ((this.touchCircleHeld || this.keysHeld.has('KeyC')) &&
        this.circleStartedWithBall &&
        now - this.circlePressTime > 150);

    this.mpInputSeq += 1;
    this.onSendP2Input({
      seq: this.mpInputSeq,
      moveX: Number(moveX.toFixed(3)),
      moveZ: Number(moveZ.toFixed(3)),
      sprint,
      tackleHeld,
      skillDribbleHeld,
      shotCharging: this.isChargingShot,
      shotChargeValue: Number(this.shotChargeValue.toFixed(2)),
      action,
      actionValue,
    });
  }

  private updateGuestMultiplayerTick(dt: number, elapsed: number) {
    // 1. Send continuous movement/hold state to Host at ~30Hz
    this.mpBroadcastTimer += dt;
    if (this.mpBroadcastTimer >= 0.033) {
      this.mpBroadcastTimer = 0;
      this.emitGuestInputPacket();
    }

    // 2. Local Shot Charge visual bar & aim arrow on P2 Actor for instant responsiveness
    if (this.isChargingShot && this.p2Actor) {
      this.shotChargeValue = Math.min(1.0, this.shotChargeValue + dt * 1.25);
      this.aimArrowGroup.visible = true;
      this.aimArrowGroup.position.set(this.p2Actor.pos.x, 0.05, this.p2Actor.pos.z);
      let rawSteerX = this.touchMoveX;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) rawSteerX -= 1;
      else if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) rawSteerX += 1;
      // Map screen-left/right on Guest's South-facing camera to world X
      const worldAimX = Math.abs(rawSteerX) > 0.2 ? -Math.sign(rawSteerX) * 2.0 : 0;
      const angleToGoal = Math.atan2(
        -(worldAimX - this.p2Actor.pos.x),
        -(16.0 - this.p2Actor.pos.z)
      );
      this.aimArrowGroup.rotation.y = angleToGoal;
      this.syncState({ shotCharge: this.shotChargeValue });
    } else {
      this.aimArrowGroup.visible = false;
    }

    if (this.state.phase === 'victory' || this.state.phase === 'gameover') {
      this.updateVictoryCelebration(dt, elapsed);
      this.updateCamera(dt, elapsed);
      return;
    }

    if (this.state.phase === 'goal_scored') {
      this.updateGoalCelebration(dt, elapsed);
      this.updateCamera(dt, elapsed);
      return;
    }

    if (this.state.phase === 'paused') {
      this.updateCamera(dt, elapsed);
      return;
    }

    // 3. Client-side Prediction for Guest's Controlled Player (p2Actor) for zero-lag responsiveness!
    if (
      this.p2Actor &&
      this.p2Actor.fallTimer <= 0 &&
      this.p2Actor.tackleTimer <= 0 &&
      this.state.phase === 'playing'
    ) {
      let rawMoveX = this.touchMoveX;
      let rawMoveZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) rawMoveZ -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) rawMoveZ += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) rawMoveX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) rawMoveX += 1;
      const moveX = -rawMoveX;
      const moveZ = -rawMoveZ;
      const mag = Math.hypot(moveX, moveZ);
      if (mag > 0.08) {
        const clampedMag = Math.min(1, mag);
        const nx = (moveX / mag) * clampedMag;
        const nz = (moveZ / mag) * clampedMag;
        const wantsSprint =
          (this.touchSprintHeld ||
            this.keysHeld.has('ShiftLeft') ||
            this.keysHeld.has('ShiftRight')) &&
          this.state.stamina > 5;
        const baseSpeed = 7.0 + this.p2Actor.speedStat * 1.8;
        const maxSpeed = wantsSprint ? baseSpeed * 1.32 : baseSpeed;
        this.p2Actor.vel.x = THREE.MathUtils.damp(
          this.p2Actor.vel.x,
          nx * maxSpeed,
          12,
          dt
        );
        this.p2Actor.vel.z = THREE.MathUtils.damp(
          this.p2Actor.vel.z,
          nz * maxSpeed,
          12,
          dt
        );
        this.p2Actor.facingAngle = Math.atan2(-nx, -nz);
      }
    }

    // 4. Client-side dead-reckoning & limb animation between 30Hz snapshots
    this.updateActorKinematics(dt);
    if (this.ballOwner) {
      const forwardX = -Math.sin(this.ballOwner.facingAngle);
      const forwardZ = -Math.cos(this.ballOwner.facingAngle);
      const dribbleTap =
        0.58 + Math.abs(Math.sin(this.ballOwner.animPhase * 0.5)) * 0.16;
      this.ballPos.set(
        this.ballOwner.pos.x + forwardX * dribbleTap,
        0.24,
        this.ballOwner.pos.z + forwardZ * dribbleTap
      );
    } else {
      this.ballPos.x += this.ballVel.x * dt;
      this.ballPos.y = Math.max(0.24, this.ballPos.y + this.ballVel.y * dt);
      this.ballPos.z += this.ballVel.z * dt;
    }
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);
    for (let i = this.ballTrailPoints.length - 1; i > 0; i--) {
      this.ballTrailPoints[i].copy(this.ballTrailPoints[i - 1]);
    }
    this.ballTrailPoints[0].copy(this.ballPos);
    const trailPosAttr = this.ballTrailLine.geometry.attributes
      .position as THREE.BufferAttribute;
    if (trailPosAttr) {
      for (let i = 0; i < this.ballTrailPoints.length; i++) {
        const pt = this.ballTrailPoints[i];
        trailPosAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      trailPosAttr.needsUpdate = true;
    }

    this.updateCamera(dt, elapsed);
  }

  public receiveRemoteP2Input(input: MultiplayerInputPacket) {
    if (this.multiplayerRole !== 'host') return;
    const prevTackleHeld = this.remoteP2Input.tackleHeld;
    this.remoteP2Input = { ...input };
    if (!input.tackleHeld && prevTackleHeld) {
      this.p2TackleHoldSuppressedAfterWin = false;
      this.p2TackleForceContactTimer = 0;
    }

    if (input.action) {
      this.executeP2DiscreteAction(input.action, input.actionValue);
      this.broadcastHostSnapshotIfNeeded(0, true);
    }
  }

  private handleP2SlideInput() {
    if (!this.p2Actor) return;
    this.lastP2SlidePressTime = performance.now();
    this.executeSlideTackle(this.p2Actor, 'cut');
  }

  private executeP2DiscreteAction(
    action: NonNullable<MultiplayerInputPacket['action']>,
    actionValue?: number | string
  ) {
    if (action === 'toggle_pause') {
      this.togglePause('p2');
      return;
    }
    if (action === 'emote' && typeof actionValue === 'string') {
      this.triggerMultiplayerEmote(actionValue, 'p2');
      return;
    }
    if (action === 'celebration_move' && this.state.phase === 'goal_scored') {
      const move = (actionValue as CelebrationMove) || 'dance';
      this.triggerCelebrationMove(move);
      return;
    }
    if (action === 'skip_celebration' && this.state.phase === 'goal_scored') {
      this.skipGoalCelebration();
      return;
    }

    if (this.state.phase !== 'playing' || !this.p2Actor) return;

    // Snap in-flight pass for P2's team ('rival') if P2 taps an action
    if (
      !this.ballOwner &&
      this.pendingPassTarget &&
      this.pendingPassTarget.team === 'rival'
    ) {
      const receiver = this.pendingPassTarget;
      this.pendingPassTarget = null;
      this.pendingPassTimer = 0;
      this.ballOwner = receiver;
      this.ballPos.set(receiver.pos.x, 0.24, receiver.pos.z);
      if (this.p2Actor !== receiver && receiver.role !== 'keeper') {
        this.switchP2ActivePlayer(receiver.profileId, true);
      }
    } else if (
      this.ballOwner &&
      this.ballOwner.team === 'rival' &&
      this.ballOwner !== this.p2Actor &&
      this.ballOwner.role !== 'keeper'
    ) {
      this.switchP2ActivePlayer(this.ballOwner.profileId, true);
    }

    switch (action) {
      case 'pass': {
        if (this.ballOwner && this.ballOwner.team === 'rival') {
          const mate = this.findBestP2TeammateForPass(this.ballOwner);
          if (mate) {
            this.executePass(this.ballOwner, mate, false);
            this.switchP2ActivePlayer(mate.profileId, true);
          }
        }
        break;
      }
      case 'through': {
        if (this.ballOwner && this.ballOwner.team === 'rival') {
          this.executeP2ThroughPass(this.ballOwner);
        } else {
          this.switchP2ActivePlayer();
        }
        break;
      }
      case 'switch_player': {
        this.switchP2ActivePlayer(
          typeof actionValue === 'string' ? actionValue : undefined
        );
        break;
      }
      case 'square_shot': {
        if (
          !this.ballOwner &&
          this.p2Actor.pos.distanceTo(this.ballPos) < 3.1 &&
          this.ballPickupLockTimer <= 0.15
        ) {
          this.ballOwner = this.p2Actor;
        }
        if (this.ballOwner && this.ballOwner.team === 'rival' && this.ballOwner !== this.p2Actor) {
          this.switchP2ActivePlayer(this.ballOwner.profileId, true);
        }
        if (this.ballOwner === this.p2Actor) {
          const charge =
            typeof actionValue === 'number'
              ? THREE.MathUtils.clamp(actionValue, 0.45, 1.0)
              : 0.65;
          this.releaseP2Shot(charge);
        }
        break;
      }
      case 'circle_action': {
        if (
          !this.ballOwner &&
          actionValue === 'shot' &&
          this.p2Actor.pos.distanceTo(this.ballPos) < 2.85
        ) {
          this.ballOwner = this.p2Actor;
        }
        if (this.ballOwner === this.p2Actor && actionValue !== 'cut') {
          this.executeCircleShotWithOrWithoutTarget(this.p2Actor, true);
        } else {
          this.handleP2SlideInput();
        }
        break;
      }
    }
  }

  private findBestP2TeammateForPass(passer: ActorEntity): ActorEntity | null {
    const mates = this.actors.filter(
      (a) =>
        a.team === 'rival' &&
        a !== passer &&
        a.role !== 'keeper' &&
        a.fallTimer <= 0
    );
    if (mates.length === 0) return null;

    let aimX = this.remoteP2Input.moveX;
    let aimZ = this.remoteP2Input.moveZ;
    const aimMag = Math.hypot(aimX, aimZ);
    if (aimMag > 0.01) {
      aimX /= aimMag;
      aimZ /= aimMag;
    }

    const lastReceiverId =
      this.p2RecentPassReceivers.length > 0
        ? this.p2RecentPassReceivers[this.p2RecentPassReceivers.length - 1]
        : null;

    let bestMate = mates[0];
    let bestScore = -999;

    for (const mate of mates) {
      const dx = mate.pos.x - passer.pos.x;
      const dz = mate.pos.z - passer.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;

      let score = 0;
      if (aimMag > 0.2) {
        score += (nx * aimX + nz * aimZ) * 6.5;
      } else {
        // P2 attacks South (+Z)
        score += nz * 1.8;
      }
      if (mate.profileId === lastReceiverId) {
        score -= 9.5;
      }
      if (dist > 2.2 && dist < 14.5) {
        score += 2.0;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMate = mate;
      }
    }

    this.p2RecentPassReceivers.push(bestMate.profileId);
    if (this.p2RecentPassReceivers.length > 4) {
      this.p2RecentPassReceivers.shift();
    }
    return bestMate;
  }

  private executeP2ThroughPass(passer: ActorEntity) {
    const mates = this.actors.filter(
      (a) =>
        a.team === 'rival' &&
        a !== passer &&
        a.role !== 'keeper' &&
        a.fallTimer <= 0
    );
    if (mates.length === 0) return;

    // P2 attacks South (+Z), so offside line is most southern P1 outfield defender
    const p1Outfield = this.actors.filter(
      (a) => a.team === 'player' && a.role !== 'keeper'
    );
    const offsideLineZ =
      p1Outfield.length > 0
        ? Math.max(...p1Outfield.map((p) => p.pos.z)) + 0.8
        : 13.5;

    let bestMate = mates[0];
    let bestScore = -999;
    for (const mate of mates) {
      let score = (mate.pos.z - passer.pos.z) * 1.2;
      if (mate.pos.z <= offsideLineZ) score += 3.0;
      if (score > bestScore) {
        bestScore = score;
        bestMate = mate;
      }
    }

    if (bestMate.pos.z > offsideLineZ) {
      bestMate.pos.z = Math.min(12.5, offsideLineZ - 0.35);
    }
    bestMate.vel.z = Math.max(bestMate.vel.z, 7.8);
    bestMate.facingAngle = Math.PI;

    this.ballOwner = null;
    this.ballPickupLockTimer = 0.08;
    passer.kickTimer = 0.32;

    _vec3A.subVectors(bestMate.pos, passer.pos);
    _vec3A.y = 0;
    const dist = Math.max(0.5, _vec3A.length());
    _vec3A.normalize();

    passer.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
    const throughSpeed = 20.5;
    this.pendingPassTarget = bestMate;
    this.pendingPassTimer = Math.min(0.95, Math.max(0.24, dist / throughSpeed + 0.16));

    this.ballVel.set(_vec3A.x * throughSpeed, 0.38, _vec3A.z * throughSpeed);
    this.ballSpin = 0;
    this.switchP2ActivePlayer(bestMate.profileId, true);
    soundEngine.playPass();
    this.recordImpactCue('pass', this.ballPos);
    this.spawnParticleBurst(this.ballPos, 9, [0x38bdf8, 0xb06835], 2.6);
    this.syncState({ possessionTeam: 'rival' });
  }

  private releaseP2Shot(charge: number) {
    if (this.ballOwner !== this.p2Actor) return;
    const tuning = this.getLevelTuning();
    const wasAirborneBall = this.ballPos.y > 0.33;
    this.pendingPassTarget = null;
    this.pendingPassTimer = 0;
    this.ballOwner = null;
    this.ballPickupLockTimer = 0.3;
    this.p2Actor.kickTimer = 0.38;

    const distToGoal = Math.hypot(this.ballPos.x, 16.0 - this.ballPos.z);
    this.lastShotOriginDist = distToGoal;

    const steerX = this.remoteP2Input.moveX;
    const openCornerX = this.playerKeeper.pos.x >= 0 ? -1.94 : 1.94;
    let aimX = openCornerX;
    if (steerX < -0.2) {
      aimX = -1.98;
    } else if (steerX > 0.2) {
      aimX = 1.98;
    }

    const laneBlocked = this.hasDefenderInShootingLane(
      this.ballPos,
      aimX,
      16.0,
      'rival'
    );

    const isHeaderShot =
      distToGoal <= 11.8 &&
      (wasAirborneBall || (distToGoal <= 8.8 && charge >= 0.58 && Math.random() < 0.42));
    if (isHeaderShot) {
      this.p2Actor.headerTimer = 0.46;
      this.ballPos.y = Math.max(this.ballPos.y, 0.85);
    }

    let scoreChance = 0.6;
    if (distToGoal > 19.5) {
      scoreChance = 0.14;
      aimX = aimX * 0.65 + this.playerKeeper.pos.x * 0.35;
    } else if (!laneBlocked && charge >= 0.52) {
      scoreChance = distToGoal <= 14.5 ? 0.92 : 0.85;
    } else if (isHeaderShot && !laneBlocked) {
      scoreChance = 0.86;
    } else if (distToGoal <= 12.5) {
      scoreChance = 0.72 + (charge > 0.55 ? 0.1 : 0);
    } else {
      scoreChance = 0.58 + (charge > 0.55 ? 0.1 : 0);
    }

    this.currentShotSaveable = Math.random() > scoreChance;
    if (this.currentShotSaveable && distToGoal <= 19.5) {
      aimX = aimX * 0.72 + this.playerKeeper.pos.x * 0.28;
    }

    // P2 shoots at South Goal (z = +16.0)
    _vec3A.set(aimX - this.ballPos.x, 0, 16.0 - this.ballPos.z).normalize();
    this.p2Actor.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);

    const pStat = this.p2Actor.powerStat;
    const rangeFactor = distToGoal > 19.5 ? 0.82 : 1.0;
    const speed =
      (19.0 + charge * 12.2) *
      (0.88 + pStat * 0.2) *
      tuning.userShotSpeedMult *
      rangeFactor;
    const loft = isHeaderShot
      ? 1.15
      : (1.35 + charge * 1.85) * rangeFactor;

    this.ballVel.set(_vec3A.x * speed, loft, _vec3A.z * speed);
    this.ballSpin =
      aimX < 0
        ? tuning.finesseCurveSpin * rangeFactor
        : -tuning.finesseCurveSpin * rangeFactor;
    this.shakeIntensity = charge > 0.65 || isHeaderShot ? 0.22 : 0.1;

    soundEngine.playKick(charge);
    this.recordImpactCue('shot', this.ballPos);
    this.spawnParticleBurst(this.ballPos, 12, [0x38bdf8, 0xf5d08a], 3.4);
    this.syncState({
      possessionTeam: 'loose',
      ...(isHeaderShot
        ? {
            statusBannerText: `POWERFUL JUMPING HEADER BY ${this.p2Actor.name.toUpperCase()}!`,
            statusBannerType: 'rival_chance',
          }
        : {}),
    });
  }

  private executeP2CircleOffTargetLob() {
    if (!this.p2Actor) return;
    this.executeCircleShotWithOrWithoutTarget(this.p2Actor, true);
  }

  private updateP2SmartAutoSwitch(dt: number) {
    if (!this.p2Actor) return;
    if (this.p2AutoSwitchCooldown > 0) {
      this.p2AutoSwitchCooldown = Math.max(0, this.p2AutoSwitchCooldown - dt);
    }

    if (this.pendingPassTarget && this.pendingPassTarget.team === 'rival') {
      if (this.p2Actor !== this.pendingPassTarget) {
        this.switchP2ActivePlayer(this.pendingPassTarget.profileId, true);
      }
      return;
    }

    if (this.ballOwner && this.ballOwner.team === 'rival') {
      if (this.ballOwner !== this.p2Actor && this.ballOwner.role !== 'keeper') {
        this.switchP2ActivePlayer(this.ballOwner.profileId, true);
      }
      return;
    }

    _vec3A.set(
      this.ballPos.x + this.ballVel.x * 0.2,
      0,
      this.ballPos.z + this.ballVel.z * 0.2
    );
    const standingMates = this.actors
      .filter((a) => a.team === 'rival' && a.role !== 'keeper' && a.fallTimer <= 0)
      .sort((a, b) => a.pos.distanceTo(_vec3A) - b.pos.distanceTo(_vec3A));

    if (standingMates.length === 0) return;
    const closestMate = standingMates[0];

    if (this.p2Actor.fallTimer > 0 && closestMate !== this.p2Actor) {
      this.switchP2ActivePlayer(closestMate.profileId, true);
      return;
    }

    if (this.p2Actor.tackleTimer > 0 || this.p2Actor.kickTimer > 0) return;

    const p2Dist = this.p2Actor.pos.distanceTo(_vec3A);
    const closestDist = closestMate.pos.distanceTo(_vec3A);
    if (
      closestMate !== this.p2Actor &&
      this.p2AutoSwitchCooldown <= 0 &&
      closestDist + 1.15 < p2Dist
    ) {
      this.switchP2ActivePlayer(closestMate.profileId, true);
    }
  }

  private updateRemoteP2Input(dt: number) {
    let p2 = this.p2Actor;
    if (!p2 || p2.fallTimer > 0 || p2.tackleTimer > 0) return;

    const isHoldingTackle =
      this.remoteP2Input.tackleHeld &&
      !this.p2TackleHoldSuppressedAfterWin &&
      this.ballOwner?.team !== 'rival' &&
      this.pendingPassTarget?.team !== 'rival';

    if (isHoldingTackle) {
      const closestMate = this.actors
        .filter(
          (a) =>
            a.team === 'rival' &&
            a.role !== 'keeper' &&
            a.fallTimer <= 0 &&
            a.tackleCooldown <= 0
        )
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        )[0];

      if (
        closestMate &&
        closestMate !== p2 &&
        closestMate.pos.distanceTo(this.ballPos) < 2.2 &&
        closestMate.pos.distanceTo(this.ballPos) + 0.65 <
          p2.pos.distanceTo(this.ballPos)
      ) {
        this.switchP2ActivePlayer(closestMate.profileId, true);
        p2 = this.p2Actor;
      }

      const targetPos = this.ballOwner ? this.ballOwner.pos : this.ballPos;
      _vec3A.subVectors(targetPos, p2.pos);
      _vec3A.y = 0;
      const distToBall = _vec3A.length();

      if (distToBall > 0.04) {
        _vec3A.normalize();
        p2.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
      }

      const pressSpeed = (7.1 + p2.speedStat * 1.75) * 1.15;
      p2.vel.x = THREE.MathUtils.damp(p2.vel.x, _vec3A.x * pressSpeed, 14, dt);
      p2.vel.z = THREE.MathUtils.damp(p2.vel.z, _vec3A.z * pressSpeed, 14, dt);

      if (distToBall < 1.44 && p2.tackleCooldown <= 0) {
        this.p2TackleForceContactTimer += dt;
        p2.kickTimer = Math.max(p2.kickTimer, 0.16);
        if (this.ballOwner && this.ballOwner.team === 'player') {
          this.ballOwner.vel.multiplyScalar(0.86);
        }

        const requiredHoldTime = this.ballOwner ? 0.25 : 0.08;
        if (this.p2TackleForceContactTimer >= requiredHoldTime) {
          const prevOwner = this.ballOwner;
          if (prevOwner && prevOwner.team === 'player') {
            prevOwner.tackleCooldown = 0.85;
            prevOwner.vel.x -= _vec3A.x * 2.4;
            prevOwner.vel.z -= _vec3A.z * 2.4;
          }
          this.pendingPassTarget = null;
          this.pendingPassTimer = 0;
          this.ballOwner = p2;
          this.ballPickupLockTimer = 0.25;
          this.p2TackleForceContactTimer = 0;
          this.p2TackleHoldSuppressedAfterWin = true;
          p2.kickTimer = 0.28;
          this.shakeIntensity = 0.14;
          soundEngine.playTackle();
          this.recordImpactCue('tackle', this.ballPos);
          this.spawnParticleBurst(
            this.ballPos,
            10,
            [0x38bdf8, 0xf5d08a],
            2.4
          );
          this.syncState({
            possessionTeam: 'rival',
            rivalTackles: this.state.rivalTackles + 1,
            statusBannerText: `${p2.name.toUpperCase()} TACKLED & WON THE BALL!`,
            statusBannerType: 'rival_chance',
          });
          return;
        }
      } else {
        this.p2TackleForceContactTimer = Math.max(
          0,
          this.p2TackleForceContactTimer - dt * 1.8
        );
      }
      return;
    } else {
      this.p2TackleForceContactTimer = 0;
    }

    // If P2 is holding Triangle or Circle while with the ball, perform continuous Skill Dribbling!
    if (this.remoteP2Input.skillDribbleHeld && this.ballOwner === p2) {
      this.updateSkillDribble(p2, dt, true);
      return;
    }

    const moveX = this.remoteP2Input.moveX;
    const moveZ = this.remoteP2Input.moveZ;
    const mag = Math.hypot(moveX, moveZ);
    const isMoving = mag > 0.08;
    const wantsSprint =
      this.remoteP2Input.sprint && isMoving && this.p2Stamina > 5;

    if (wantsSprint) {
      this.p2Stamina = Math.max(0, this.p2Stamina - dt * 24);
    } else {
      this.p2Stamina = Math.min(100, this.p2Stamina + dt * 18);
    }

    const isDribbling = this.ballOwner === p2;
    const baseSpeed = (isDribbling ? 7.35 : 7.0) + p2.speedStat * 1.85;
    const maxSpeed = wantsSprint ? baseSpeed * 1.32 : baseSpeed;

    if (isMoving) {
      const clampedMag = Math.min(1, mag);
      const nx = (moveX / mag) * clampedMag;
      const nz = (moveZ / mag) * clampedMag;
      const accelDamp = isDribbling ? 15 : 12;
      p2.vel.x = THREE.MathUtils.damp(p2.vel.x, nx * maxSpeed, accelDamp, dt);
      p2.vel.z = THREE.MathUtils.damp(p2.vel.z, nz * maxSpeed, accelDamp, dt);

      const targetAngle = Math.atan2(-nx, -nz);
      let diff = targetAngle - p2.facingAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      p2.facingAngle += diff * Math.min(1, dt * (isDribbling ? 18 : 14));
    } else {
      p2.vel.x = THREE.MathUtils.damp(p2.vel.x, 0, 12, dt);
      p2.vel.z = THREE.MathUtils.damp(p2.vel.z, 0, 12, dt);
    }
  }

  private broadcastHostSnapshotIfNeeded(dt: number, forceImmediate = false) {
    if (this.multiplayerRole !== 'host' || !this.onSendSnapshot) return;
    this.mpBroadcastTimer += dt;
    if (!forceImmediate && this.mpBroadcastTimer < 0.033) return;
    this.mpBroadcastTimer = 0;
    this.mpSnapshotSeq += 1;

    const snapshot: MultiplayerMatchSnapshot = {
      seq: this.mpSnapshotSeq,
      phase: this.state.phase,
      pausedBySlot: this.state.pausedBySlot || null,
      matchTimeRemaining: this.state.matchTimeRemaining,
      isOvertime: this.state.isOvertime,
      playerScore: this.state.playerScore,
      rivalScore: this.state.rivalScore,
      playerTackles: this.state.playerTackles,
      rivalTackles: this.state.rivalTackles,
      possessionTeam: this.state.possessionTeam,
      p1ActiveProfileId: this.userActor?.profileId || 'player_0',
      p2ActiveProfileId: this.p2Actor?.profileId || 'rival_0',
      p1Stamina: Math.round(this.state.stamina),
      p2Stamina: Math.round(this.p2Stamina),
      p1ShotCharge: Number(this.shotChargeValue.toFixed(2)),
      p2ShotCharge: Number(this.remoteP2Input.shotChargeValue.toFixed(2)),
      ballX: Number(this.ballPos.x.toFixed(3)),
      ballY: Number(this.ballPos.y.toFixed(3)),
      ballZ: Number(this.ballPos.z.toFixed(3)),
      ballVx: Number(this.ballVel.x.toFixed(3)),
      ballVy: Number(this.ballVel.y.toFixed(3)),
      ballVz: Number(this.ballVel.z.toFixed(3)),
      ballOwnerId: this.ballOwner ? this.ballOwner.id : null,
      celebrationMove: this.state.celebrationMove,
      lastScorerName: this.state.lastScorerName,
      lastScoringTeam: this.state.lastScoringTeam,
      statusBannerText: this.state.statusBannerText,
      statusBannerType: this.state.statusBannerType,
      impactCue: this.latestImpactCue,
      emoteCue: this.latestEmoteCue,
      actors: this.actors.map((a) => ({
        id: a.id,
        profileId: a.profileId,
        x: Number(a.pos.x.toFixed(3)),
        z: Number(a.pos.z.toFixed(3)),
        vx: Number(a.vel.x.toFixed(2)),
        vz: Number(a.vel.z.toFixed(2)),
        angle: Number(a.facingAngle.toFixed(3)),
        kickTimer: Number(a.kickTimer.toFixed(2)),
        tackleTimer: Number(a.tackleTimer.toFixed(2)),
        fallTimer: Number(a.fallTimer.toFixed(2)),
      })),
    };

    this.onSendSnapshot(snapshot);
  }

  public applyMultiplayerSnapshot(snapshot: MultiplayerMatchSnapshot) {
    if (this.multiplayerRole !== 'guest') return;

    const prevPhase = this.state.phase;
    const prevP1Score = this.state.playerScore;
    const prevP2Score = this.state.rivalScore;

    // 1. Update actors with smooth reconciliation (preserving responsive local prediction on p2Actor)
    for (const snapActor of snapshot.actors) {
      const actor = this.actors.find((a) => a.id === snapActor.id);
      if (!actor) continue;

      const dist = Math.hypot(actor.pos.x - snapActor.x, actor.pos.z - snapActor.z);
      const isMyPredictedActor = actor === this.p2Actor && snapshot.phase === 'playing' && snapActor.fallTimer <= 0 && snapActor.tackleTimer <= 0;
      const lerpAlpha = isMyPredictedActor ? 0.38 : 0.58;

      if (dist > 2.6 || snapshot.phase !== 'playing') {
        actor.pos.set(snapActor.x, 0, snapActor.z);
      } else {
        actor.pos.x = THREE.MathUtils.lerp(actor.pos.x, snapActor.x, lerpAlpha);
        actor.pos.z = THREE.MathUtils.lerp(actor.pos.z, snapActor.z, lerpAlpha);
      }
      if (!isMyPredictedActor) {
        actor.vel.set(snapActor.vx, 0, snapActor.vz);
        actor.facingAngle = snapActor.angle;
      }
      actor.kickTimer = snapActor.kickTimer;
      actor.tackleTimer = snapActor.tackleTimer;
      actor.fallTimer = snapActor.fallTimer;
    }

    // 2. Update active controlled actors for P1 and P2
    const nextP1 = this.actors.find(
      (a) => a.team === 'player' && a.profileId === snapshot.p1ActiveProfileId
    );
    if (nextP1 && nextP1 !== this.userActor) {
      for (const a of this.actors) {
        if (a.team === 'player') a.isUserControlled = a === nextP1;
      }
      this.userActor = nextP1;
    }

    const nextP2 = this.actors.find(
      (a) => a.team === 'rival' && a.profileId === snapshot.p2ActiveProfileId
    );
    if (nextP2 && nextP2 !== this.p2Actor) {
      for (const a of this.actors) {
        if (a.team === 'rival') a.isUserControlled = a === nextP2;
      }
      this.p2Actor = nextP2;
    }

    this.updateActivePlayerVisuals();

    // 3. Update Ball & Owner
    this.ballOwner = snapshot.ballOwnerId
      ? this.actors.find((a) => a.id === snapshot.ballOwnerId) || null
      : null;

    const ballDist = Math.hypot(
      this.ballPos.x - snapshot.ballX,
      this.ballPos.z - snapshot.ballZ
    );
    if (ballDist > 2.8 || this.ballOwner) {
      this.ballPos.set(snapshot.ballX, snapshot.ballY, snapshot.ballZ);
    } else {
      this.ballPos.set(
        THREE.MathUtils.lerp(this.ballPos.x, snapshot.ballX, 0.65),
        snapshot.ballY,
        THREE.MathUtils.lerp(this.ballPos.z, snapshot.ballZ, 0.65)
      );
    }
    this.ballVel.set(snapshot.ballVx, snapshot.ballVy, snapshot.ballVz);

    // 4. Synchronized Impact Audio, Dust Bursts & Camera Shake on Guest
    if (
      snapshot.impactCue &&
      snapshot.impactCue.seq > this.lastAppliedImpactSeq
    ) {
      this.lastAppliedImpactSeq = snapshot.impactCue.seq;
      const cue = snapshot.impactCue;
      const impactPos = new THREE.Vector3(cue.x, 0.25, cue.z);
      switch (cue.kind) {
        case 'tackle':
          soundEngine.playTackle();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
          this.spawnParticleBurst(impactPos, 10, [0x38bdf8, 0xf5d08a, 0xb06835], 2.4);
          break;
        case 'cut_slide':
          soundEngine.playTackle();
          this.hitstopTimer = 0.035;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
          this.spawnParticleBurst(impactPos, 16, [0xb06835, 0xf5d08a, 0x78350f], 3.2);
          break;
        case 'shot':
          soundEngine.playKick(0.8);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
          this.spawnParticleBurst(impactPos, 12, [0x38bdf8, 0xf5d08a], 3.2);
          break;
        case 'pass':
          soundEngine.playPass();
          this.spawnParticleBurst(impactPos, 6, [0xb06835, 0xf5d08a], 2.0);
          break;
        case 'post_hit':
          soundEngine.playPostHit();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);
          this.spawnParticleBurst(impactPos, 14, [0xf8fafc, 0xfcd116], 3.5);
          break;
        case 'gk_save':
          soundEngine.playKick(0.75);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
          this.spawnParticleBurst(impactPos, 10, [0x38bdf8, 0xf8fafc], 3.0);
          break;
        case 'whistle':
          soundEngine.playWhistle('short');
          break;
      }
    }

    // 5. Synchronized Live Peer Emote Reaction
    let nextActiveEmote = this.state.activeEmote;
    if (
      snapshot.emoteCue &&
      snapshot.emoteCue.seq > this.lastAppliedEmoteSeq
    ) {
      this.lastAppliedEmoteSeq = snapshot.emoteCue.seq;
      nextActiveEmote = snapshot.emoteCue;
      this.emoteClearTimer = 2.6;
    }

    // 6. Trigger Goal / Whistle audio cues on Guest when phase changes
    if (
      snapshot.phase === 'goal_scored' &&
      (prevPhase !== 'goal_scored' ||
        snapshot.playerScore !== prevP1Score ||
        snapshot.rivalScore !== prevP2Score)
    ) {
      soundEngine.playGhanaGoalCelebration();
      this.shakeIntensity = 0.4;
      const scorer =
        this.actors.find((a) => a.name === snapshot.lastScorerName) ||
        (snapshot.lastScoringTeam === 'rival' ? this.p2Actor : this.userActor);
      this.celebratingScorer = scorer;
      this.spawnConfettiRain(scorer.pos, 26);
    } else if (
      (snapshot.phase === 'victory' || snapshot.phase === 'gameover') &&
      prevPhase === 'playing'
    ) {
      soundEngine.playWhistle('victory');
      this.spawnConfettiRain(new THREE.Vector3(0, 0, 0), 32);
    }

    const cleanP2Id = (this.p2Actor?.profileId || '').replace(/^p2_/, '');

    this.syncState({
      phase: snapshot.phase,
      pausedBySlot: snapshot.pausedBySlot ?? null,
      activeEmote: nextActiveEmote,
      matchTimeRemaining: snapshot.matchTimeRemaining,
      isOvertime: snapshot.isOvertime,
      playerScore: snapshot.playerScore,
      rivalScore: snapshot.rivalScore,
      playerTackles: snapshot.playerTackles,
      rivalTackles: snapshot.rivalTackles,
      possessionTeam: snapshot.possessionTeam,
      activePlayerId: cleanP2Id || this.state.activePlayerId,
      stamina: snapshot.p2Stamina,
      celebrationMove: snapshot.celebrationMove,
      lastScorerName: snapshot.lastScorerName,
      lastScoringTeam: snapshot.lastScoringTeam,
      statusBannerText: snapshot.statusBannerText,
      statusBannerType: snapshot.statusBannerType,
    });
  }

  private introBallProgress: number | null = 0.5;

  public setIntroBallProgress(progress: number | null) {
    const wasIntro = this.introBallProgress !== null;
    this.introBallProgress = progress;

    if (progress === null && wasIntro) {
      this.ballMesh.scale.setScalar(1.0);
      this.ballMesh.visible = true;
      this.ballShadow.visible = true;

      const dancerCoords: [number, number][] = [
        [-2.25, -0.35],
        [2.25, -0.35],
        [0.0, -1.65],
      ];
      let dancerIdx = 0;

      for (const a of this.actors) {
        a.rig.group.visible = true;
        this.resetRigPose(a.rig);

        if (a === this.userActor) {
          a.pos.set(0.0, 0, 4.75);
          a.facingAngle = Math.PI - 0.06;
        } else if (a.role === 'keeper') {
          a.pos.copy(a.homePos);
          a.facingAngle = a.team === 'player' ? 0 : Math.PI;
        } else if (a.team === 'player') {
          const slot = dancerCoords[dancerIdx % dancerCoords.length];
          dancerIdx += 1;
          a.pos.set(slot[0], 0, slot[1]);
          a.facingAngle = Math.PI;
        } else {
          a.pos.set(a.homePos.x, 0, Math.min(-5.2, a.homePos.z - 2.5));
          a.facingAngle = Math.PI;
        }
        a.rig.group.position.copy(a.pos);
        a.rig.group.rotation.y = a.facingAngle;
      }

      this.updateActivePlayerVisuals();
      if (this.state.phase === 'title') {
        this.ballPos.set(0.38, 0.24, 5.08);
        this.ballMesh.position.copy(this.ballPos);
        this.ballShadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);
        this.ballShadow.scale.set(1, 1, 1);
      }
    }
  }

  private updateTitleDemo(dt: number, elapsed: number) {
    this.titleOrbitAngle += dt * 0.35;
    const aspectExtra =
      this.camera.aspect < 1.35 ? (1.35 - this.camera.aspect) * 2.2 : 0;

    if (this.introBallProgress !== null) {
      // 3D STARTUP SHOWCASE:
      // The distant 3D park & pitch sit behind the deep black shadow curtain at z = 5.05,
      // while 6 of the actual 3D characters from the game stand right on top of the shadow
      // in full 3D on the right half of the screen!
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(0x080807);
      }
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x080807);
      }

      this.introShadowBackdrop.visible = true;
      this.introShadowMat.opacity = THREE.MathUtils.damp(
        this.introShadowMat.opacity,
        0.98,
        6.0,
        dt
      );
      this.introStudioLight.intensity = THREE.MathUtils.damp(
        this.introStudioLight.intensity,
        1.55,
        6.0,
        dt
      );

      this.ballMesh.visible = false;
      this.ballShadow.visible = false;

      const camSwayX = Math.sin(elapsed * 0.55) * 0.03;
      const camSwayY = Math.cos(elapsed * 0.45) * 0.015;
      this.camera.position.set(
        0.02 + camSwayX,
        1.44 + camSwayY,
        8.28 + aspectExtra * 0.45
      );
      this.camera.lookAt(0.02, 1.34, 5.2);

      // Select 6 of the actual 3D actors from the game (wearing the 4 in-game jerseys: Gold, Green, Red, White)
      const frontLeft = this.playerKeeper || this.actors[3]; // Ashanti Gold Kit
      const frontRight = this.userActor || this.actors[0]; // Green Accra Kit (#10 Kudus)
      const back1 = this.actors[5] || this.actors[2]; // Kumasi Red Kit (#9)
      const back2 = this.actors[1] || this.actors[0]; // Green Accra Kit (#9 Iñaki)
      const back3 = this.rivalKeeper || this.actors[4]; // Black Stars White Kit (#1)
      const back4 = this.actors[6] || this.actors[3]; // Kumasi Red Kit (#11 Boateng)

      const xShift = this.camera.aspect < 1.55 ? -0.14 : 0;

      const splashSlots: Array<{
        actor: ActorEntity;
        x: number;
        y: number;
        z: number;
        angle: number;
        pose: 'clapping' | 'captain' | 'profile_left' | 'hero';
      }> = [
        // Front Row (2 Lead Captains in Foreground, in front of the z=5.05 shadow curtain)
        {
          actor: frontLeft,
          x: 0.24 + xShift,
          y: -0.22,
          z: 6.3,
          angle: Math.PI + 0.24,
          pose: 'clapping',
        },
        {
          actor: frontRight,
          x: 0.88 + xShift,
          y: -0.2,
          z: 6.36,
          angle: Math.PI - 0.16,
          pose: 'captain',
        },
        // Back / Upper Row (4 Star Players in Tiered Pyramid, also in front of z=5.05 shadow curtain)
        {
          actor: back1,
          x: 0.04 + xShift,
          y: 0.34,
          z: 5.44,
          angle: Math.PI + 0.42,
          pose: 'profile_left',
        },
        {
          actor: back2,
          x: 0.45 + xShift,
          y: 0.26,
          z: 5.56,
          angle: Math.PI + 0.05,
          pose: 'hero',
        },
        {
          actor: back3,
          x: 0.86 + xShift,
          y: 0.38,
          z: 5.4,
          angle: Math.PI - 0.16,
          pose: 'hero',
        },
        {
          actor: back4,
          x: 1.28 + xShift,
          y: 0.24,
          z: 5.54,
          angle: Math.PI - 0.26,
          pose: 'hero',
        },
      ];

      const activeSplashSet = new Set(splashSlots.map((s) => s.actor));

      for (const a of this.actors) {
        if (!activeSplashSet.has(a)) {
          a.rig.group.visible = false;
          continue;
        }
        a.rig.group.visible = true;
        a.rig.indicatorRing.visible = false;
        a.rig.crownHalo.visible = false;
      }

      splashSlots.forEach((slot, idx) => {
        const a = slot.actor;
        if (!a) return;
        const breathe = Math.sin(elapsed * 2.2 + idx * 0.9) * 0.015;
        a.pos.set(slot.x, slot.y + breathe, slot.z);
        a.facingAngle =
          slot.angle + Math.sin(elapsed * 1.1 + idx * 0.7) * 0.04;

        this.resetRigPose(a.rig);
        a.rig.leftKnee.rotation.set(0.08, 0, 0);
        a.rig.rightKnee.rotation.set(0.08, 0, 0);

        if (slot.pose === 'clapping') {
          // Raised hands clapping pose with natural bent elbows
          const clap = Math.abs(Math.sin(elapsed * 5.2)) * 0.18;
          a.rig.spineGroup.rotation.set(0.04, 0.08, 0);
          a.rig.leftArm.rotation.set(-1.15, 0.42 - clap, 0.15);
          a.rig.rightArm.rotation.set(-1.15, -0.42 + clap, -0.15);
          a.rig.leftElbow.rotation.set(-1.45, 0, -0.22);
          a.rig.rightElbow.rotation.set(-1.45, 0, 0.22);
          a.rig.headGroup.rotation.set(
            0.04,
            0.18 + Math.sin(elapsed * 1.2) * 0.05,
            0
          );
        } else if (slot.pose === 'captain') {
          // Athletic foreground captain stance
          a.rig.spineGroup.rotation.set(0.03, -0.06, 0);
          a.rig.leftArm.rotation.set(
            -0.24 + Math.sin(elapsed * 1.8) * 0.05,
            0,
            0.14
          );
          a.rig.rightArm.rotation.set(
            -0.36 + Math.cos(elapsed * 1.8) * 0.05,
            -0.18,
            -0.16
          );
          a.rig.leftElbow.rotation.set(-0.55, 0, 0.06);
          a.rig.rightElbow.rotation.set(-0.72, 0, -0.06);
          a.rig.headGroup.rotation.set(
            0.03,
            -0.12 + Math.sin(elapsed * 1.1) * 0.06,
            0
          );
        } else if (slot.pose === 'profile_left') {
          a.rig.leftArm.rotation.set(-0.15, 0, 0.12);
          a.rig.rightArm.rotation.set(0.15, 0, -0.12);
          a.rig.leftElbow.rotation.set(-0.42, 0, 0.06);
          a.rig.rightElbow.rotation.set(-0.42, 0, -0.06);
          a.rig.headGroup.rotation.set(0, 0.32, 0);
        } else {
          a.rig.leftArm.rotation.set(
            Math.sin(elapsed * 1.5 + idx) * 0.08,
            0,
            0.12
          );
          a.rig.rightArm.rotation.set(
            -Math.sin(elapsed * 1.5 + idx) * 0.08,
            0,
            -0.12
          );
          a.rig.leftElbow.rotation.set(-0.44, 0, 0.06);
          a.rig.rightElbow.rotation.set(-0.44, 0, -0.06);
          a.rig.headGroup.rotation.set(
            0.02,
            Math.sin(elapsed * 1.0 + idx) * 0.08,
            0
          );
        }

        a.rig.group.position.copy(a.pos);
        a.rig.group.rotation.y = a.facingAngle;
      });
      return;
    }

    // NORMAL TITLE HUB DEMO (Smoothly glides into place after splash loading completes)
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(new THREE.Color(0x8c8278), Math.min(1, dt * 4.5));
    }
    if (this.scene.fog) {
      this.scene.fog.color.lerp(new THREE.Color(0x8c8278), Math.min(1, dt * 4.5));
    }

    this.introShadowMat.opacity = THREE.MathUtils.damp(
      this.introShadowMat.opacity,
      0,
      5.5,
      dt
    );
    this.introShadowBackdrop.visible = this.introShadowMat.opacity > 0.01;
    this.introStudioLight.intensity = THREE.MathUtils.damp(
      this.introStudioLight.intensity,
      0.35,
      5.0,
      dt
    );

    this.ballMesh.visible = true;
    this.ballShadow.visible = true;
    this.ballMesh.scale.setScalar(1.0);

    const swayX = Math.sin(this.titleOrbitAngle * 0.55) * 0.14;
    const swayY = 1.60 + Math.cos(this.titleOrbitAngle * 0.45) * 0.04;

    // 1. Only ONE selected player (wearing the selected jersey, e.g. FTY) stands in the foreground spotlight
    this.userActor.pos.x = THREE.MathUtils.damp(
      this.userActor.pos.x,
      0.0,
      7.0,
      dt
    );
    this.userActor.pos.y = THREE.MathUtils.damp(
      this.userActor.pos.y,
      0,
      8.0,
      dt
    );
    this.userActor.pos.z = THREE.MathUtils.damp(
      this.userActor.pos.z,
      4.75,
      7.0,
      dt
    );

    this.ballPos.set(
      this.userActor.pos.x + 0.36,
      0.24,
      this.userActor.pos.z + 0.34
    );
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);

    const targetCamX = swayX;
    const targetCamY = swayY + aspectExtra * 0.12;
    const targetCamZ = 9.35 + aspectExtra * 0.95;

    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      targetCamX,
      6.0,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      targetCamY,
      6.0,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      targetCamZ,
      6.0,
      dt
    );
    this.camera.lookAt(0.0, 1.12, 2.2);
    this.userActor.facingAngle =
      Math.PI - 0.06 + Math.sin(elapsed * 0.85) * 0.06;

    // Reset head/body pose cleanly for all actors before applying Title showcase poses
    const dancingTeammates = this.actors.filter(
      (a) => a.team === 'player' && a !== this.userActor && a.role !== 'keeper'
    );
    const dancerSlots: [number, number][] = [
      [-2.15, -0.35],
      [2.15, -0.35],
      [0.0, -1.65],
    ];

    for (const a of this.actors) {
      a.rig.group.visible = true;
      a.pos.y = THREE.MathUtils.damp(a.pos.y, 0, 8.0, dt);
      a.animPhase += dt * 2.6;

      if (a === this.userActor) {
        // Confident human hero stance in the foreground with natural relaxed knee & elbow posture
        this.animatePlayerLimbs(a, 0.02, elapsed);
        a.rig.headGroup.rotation.set(0.02, Math.sin(elapsed * 0.9) * 0.07, 0);
      } else if (a.role === 'keeper') {
        // Goalkeepers cleanly stay in their respective goals (never blocking the camera or standing hero)
        a.pos.x = THREE.MathUtils.damp(a.pos.x, a.homePos.x, 6.0, dt);
        a.pos.z = THREE.MathUtils.damp(a.pos.z, a.homePos.z, 6.0, dt);
        a.facingAngle = a.team === 'player' ? 0 : Math.PI;
        this.animatePlayerLimbs(a, 0.25, elapsed);
      } else if (a.team === 'player') {
        // Selected jersey (FTY) teammates dancing Ghanaian Azonto behind the standing hero
        const dIdx = Math.max(0, dancingTeammates.indexOf(a));
        const slot = dancerSlots[dIdx % dancerSlots.length];
        const grooveX = slot[0] + Math.sin(elapsed * 2.2 + dIdx * 1.4) * 0.55;
        const grooveZ = slot[1] + Math.cos(elapsed * 2.0 + dIdx * 1.1) * 0.38;
        a.pos.x = THREE.MathUtils.damp(a.pos.x, grooveX, 5.5, dt);
        a.pos.z = THREE.MathUtils.damp(a.pos.z, grooveZ, 5.5, dt);
        a.facingAngle = Math.PI + Math.sin(elapsed * 2.4 + dIdx) * 0.25;

        const beat = elapsed * 5.8 + dIdx * 1.3;
        const bounce = Math.abs(Math.sin(beat));
        const sway = Math.sin(beat * 0.5);
        a.rig.torso.position.y = 0.27;
        a.rig.torso.rotation.set(0, 0, 0);
        a.rig.bodyPoseGroup.position.set(0, bounce * 0.08, 0);
        a.rig.bodyPoseGroup.rotation.set(0, 0, 0);
        a.rig.pelvisGroup.position.set(0, 0.90 - bounce * 0.08, 0);
        a.rig.pelvisGroup.rotation.set(-0.04, sway * 0.18, sway * 0.10);
        a.rig.spineGroup.rotation.set(-0.08, -sway * 0.20, -sway * 0.08);
        a.rig.leftArm.rotation.set(-1.05 + sway * 0.45, 0.2, 0.38);
        a.rig.rightArm.rotation.set(-1.05 - sway * 0.45, -0.2, -0.38);
        a.rig.leftElbow.rotation.set(-1.25 + Math.cos(beat) * 0.35, 0, 0.10);
        a.rig.rightElbow.rotation.set(-1.25 - Math.cos(beat) * 0.35, 0, -0.10);
        a.rig.leftLeg.rotation.set(-0.15 - Math.max(0, sway) * 0.35, 0, 0.04);
        a.rig.rightLeg.rotation.set(-0.15 - Math.max(0, -sway) * 0.35, 0, -0.04);
        a.rig.leftKnee.rotation.set(0.24 + Math.max(0, sway) * 0.58, 0, 0);
        a.rig.rightKnee.rotation.set(0.24 + Math.max(0, -sway) * 0.58, 0, 0);
        a.rig.leftAnkle.rotation.set(0, 0, 0);
        a.rig.rightAnkle.rotation.set(0, 0, 0);
        a.rig.headGroup.rotation.set(
          0.08,
          sway * 0.14,
          sway * 0.07
        );
        this.updateActorEyesAndBlink(a, dt, elapsed, true);
      } else {
        // Rival squad warming up further back in the North half (strictly z <= -4.5 so they never crowd the camera)
        const orbit = elapsed * 0.9 + a.number;
        const targetX = THREE.MathUtils.clamp(a.homePos.x + Math.sin(orbit) * 1.6, -9.5, 9.5);
        const targetZ = THREE.MathUtils.clamp(a.homePos.z - 2.0 + Math.cos(orbit) * 1.2, -13.5, -4.5);
        a.pos.x = THREE.MathUtils.damp(a.pos.x, targetX, 5.5, dt);
        a.pos.z = THREE.MathUtils.damp(a.pos.z, targetZ, 5.5, dt);
        a.facingAngle = Math.atan2(-Math.cos(orbit), Math.sin(orbit));
        this.animatePlayerLimbs(a, 3.2, elapsed);
      }

      a.rig.group.position.copy(a.pos);
      a.rig.group.rotation.y = a.facingAngle;
    }
  }

  private updateUserInput(dt: number) {
    let u = this.userActor;
    if (u.fallTimer > 0 || u.tackleTimer > 0) {
      return;
    }

    // Hold-to-Tackle: Check if the player's finger/hand is actively holding down the Tackle button (✕ or X/E/J)
    const isHoldingTackleInput =
      (this.touchTackleHeld ||
        this.keysHeld.has('KeyX') ||
        this.keysHeld.has('KeyE') ||
        this.keysHeld.has('KeyJ')) &&
      !this.tackleHoldSuppressedAfterWin &&
      this.ballOwner?.team !== 'player' &&
      this.pendingPassTarget?.team !== 'player';

    if (isHoldingTackleInput) {
      // Automatically engage the closest standing teammate if they are nearer to the ball carrier
      const closestMate = this.actors
        .filter(
          (a) =>
            a.team === 'player' &&
            a.role !== 'keeper' &&
            a.fallTimer <= 0 &&
            a.tackleCooldown <= 0
        )
        .sort(
          (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
        )[0];

      if (
        closestMate &&
        closestMate !== u &&
        closestMate.pos.distanceTo(this.ballPos) < 2.2 &&
        closestMate.pos.distanceTo(this.ballPos) + 0.65 <
          u.pos.distanceTo(this.ballPos)
      ) {
        this.switchActivePlayer(closestMate.profileId, true);
        u = this.userActor;
      }

      const targetPos = this.ballOwner ? this.ballOwner.pos : this.ballPos;
      _vec3A.subVectors(targetPos, u.pos);
      _vec3A.y = 0;
      const distToBall = _vec3A.length();

      if (distToBall > 0.04) {
        _vec3A.normalize();
        u.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
      }

      const pressSpeed = (7.1 + u.speedStat * 1.75) * 1.14;
      u.vel.x = THREE.MathUtils.damp(u.vel.x, _vec3A.x * pressSpeed, 14, dt);
      u.vel.z = THREE.MathUtils.damp(u.vel.z, _vec3A.z * pressSpeed, 14, dt);

      // Physical shoulder-to-shoulder challenge while actively holding Tackle near the opponent
      const tuning = this.getLevelTuning();
      const challengeRange = tuning.userStandingReach;
      if (distToBall < challengeRange && u.tackleCooldown <= 0) {
        this.tackleForceContactTimer += dt;
        u.kickTimer = Math.max(u.kickTimer, 0.16);

        // Apply physical pressure that slows the rival ball carrier while you hold Tackle
        if (this.ballOwner && this.ballOwner.team === 'rival') {
          this.ballOwner.vel.multiplyScalar(0.86);
        }

        if (Math.random() < 0.35) {
          this.spawnParticleBurst(
            u.pos,
            2,
            [0xb06835, 0xd99b52],
            1.6
          );
        }

        // Must hold Tackle through close physical contact (~0.24s–0.30s depending on level) to win the ball!
        const requiredHoldTime = this.ballOwner
          ? tuning.level === 3
            ? 0.3
            : tuning.level === 2
            ? 0.25
            : 0.2
          : 0.08;
        if (this.tackleForceContactTimer >= requiredHoldTime) {
          const prevOwner = this.ballOwner;
          if (prevOwner && prevOwner.team === 'rival') {
            prevOwner.tackleCooldown = 0.85;
            prevOwner.vel.x -= _vec3A.x * 2.4;
            prevOwner.vel.z -= _vec3A.z * 2.4;
          }
          this.pendingPassTarget = null;
          this.pendingPassTimer = 0;
          this.ballOwner = u;
          this.ballPickupLockTimer = 0.25;
          this.tackleForceContactTimer = 0;
          this.tackleHoldSuppressedAfterWin = true;
          u.kickTimer = 0.28;
          this.shakeIntensity = 0.14;
          soundEngine.playTackle();
          this.recordImpactCue('tackle', this.ballPos);
          this.spawnParticleBurst(
            this.ballPos,
            10,
            [0xb06835, 0xf5d08a, 0xd99b52],
            2.4
          );
          this.syncState({
            possessionTeam: 'player',
            playerTackles: this.state.playerTackles + 1,
            statusBannerText: `${u.name.split(' ')[1].toUpperCase()} TACKLED & WON THE BALL!`,
            statusBannerType: 'player_chance',
          });
          return;
        }
      } else {
        this.tackleForceContactTimer = Math.max(
          0,
          this.tackleForceContactTimer - dt * 1.8
        );
      }
      return;
    } else {
      this.tackleForceContactTimer = 0;
    }

    // Hold Triangle (△) or Hold Circle (◯) while with the ball -> Continuous Skill Dribble & Stepover Move!
    const now = performance.now();
    const isHoldingSkillDribble =
      this.ballOwner === u &&
      (((this.touchTriangleHeld || this.keysHeld.has('KeyQ') || this.keysHeld.has('Tab')) &&
        now - this.trianglePressTime > 150) ||
        ((this.touchCircleHeld || this.keysHeld.has('KeyC')) &&
          this.circleStartedWithBall &&
          now - this.circlePressTime > 150));

    if (isHoldingSkillDribble) {
      this.updateSkillDribble(u, dt, false);
    } else {
      let moveX = this.touchMoveX;
      let moveZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveZ += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveX += 1;

      const mag = Math.hypot(moveX, moveZ);
      const isMoving = mag > 0.08;
      const wantsSprint =
        (this.keysHeld.has('ShiftLeft') ||
          this.keysHeld.has('ShiftRight') ||
          this.touchSprintHeld) &&
        isMoving &&
        this.state.stamina > 5;

      if (wantsSprint) {
        this.state.stamina = Math.max(0, this.state.stamina - dt * 24);
      } else {
        this.state.stamina = Math.min(100, this.state.stamina + dt * 18);
      }

      const isDribbling = this.ballOwner === u;
      const baseSpeed = (isDribbling ? 7.35 : 7.0) + u.speedStat * 1.85;
      const maxSpeed = wantsSprint ? baseSpeed * 1.32 : baseSpeed;

      if (isMoving) {
        const clampedMag = Math.min(1, mag);
        const nx = (moveX / mag) * clampedMag;
        const nz = (moveZ / mag) * clampedMag;
        const accelDamp = isDribbling ? 15 : 12;
        u.vel.x = THREE.MathUtils.damp(u.vel.x, nx * maxSpeed, accelDamp, dt);
        u.vel.z = THREE.MathUtils.damp(u.vel.z, nz * maxSpeed, accelDamp, dt);

        const targetAngle = Math.atan2(-nx, -nz);
        let diff = targetAngle - u.facingAngle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        u.facingAngle += diff * Math.min(1, dt * (isDribbling ? 18 : 14));
      } else {
        // Stop cleanly when joystick / directional keys are untouched
        u.vel.x = THREE.MathUtils.damp(u.vel.x, 0, 12, dt);
        u.vel.z = THREE.MathUtils.damp(u.vel.z, 0, 12, dt);
      }
    }

    // Charging Shot
    if (this.isChargingShot && this.ballOwner === u) {
      this.shotChargeValue = Math.min(1.0, this.shotChargeValue + dt * 1.25);
      this.aimArrowGroup.visible = true;
      this.aimArrowGroup.position.set(u.pos.x, 0.05, u.pos.z);

      let steerX = this.touchMoveX;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steerX = -1;
      else if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steerX = 1;

      const aimX =
        Math.abs(steerX) > 0.18
          ? steerX * 2.05
          : THREE.MathUtils.clamp(
              u.pos.x * 0.25 - Math.sin(u.facingAngle) * 1.15,
              -1.35,
              1.35
            );
      const angleToGoal = Math.atan2(-(aimX - u.pos.x), -(-17.0 - u.pos.z));
      this.aimArrowGroup.rotation.y = angleToGoal;

      this.syncState({
        shotCharge: this.shotChargeValue,
        stamina: Math.round(this.state.stamina),
      });
    } else {
      this.aimArrowGroup.visible = false;
    }
  }

  private updateAIActors(dt: number, elapsed: number) {
    const tuning = this.getLevelTuning();
    if (this.rivalTeamSlideCooldown > 0) {
      this.rivalTeamSlideCooldown -= dt;
    }

    // 1. Both Goalkeepers (Rival/P2 GK at North z = -16.1, Player/P1 GK at South z = +15.1)
    // EA FC / eFootball Goalkeeper AI:
    // - Dynamic angle-narrowing micro-steps when attackers dribble closer
    // - Balanced Save-vs-Goal probability (both scoring goals AND diving catches/saves happen naturally!)
    // - Full horizontal diving & lying-down catch posture on the turf (`gk.tackleTimer`)
    const isMultiplayer = this.multiplayerRole !== 'none';
    [
      { gk: this.rivalKeeper, goalZ: -16.1, netZ: -17.0, deflectDirZ: 1, isRivalGk: true },
      { gk: this.playerKeeper, goalZ: 15.1, netZ: 16.0, deflectDirZ: -1, isRivalGk: false },
    ].forEach(({ gk, goalZ, netZ, deflectDirZ, isRivalGk }) => {
      if (!gk) return;

      const trackFactor = isMultiplayer
        ? 0.62
        : isRivalGk
        ? tuning.rivalGkTrackFactor
        : 0.72;
      const maxLateral = isMultiplayer
        ? 2.15
        : isRivalGk
        ? tuning.level === 1
          ? 1.55
          : 2.12
        : 2.2;
      const baseReactSpeed = isMultiplayer
        ? 5.8
        : isRivalGk
        ? tuning.rivalGkSpeed * 1.12
        : 6.4;

      // If goalkeeper is currently holding a caught ball, stop sliding, recover upright before distributing, and punt cleanly!
      if (gk.gkCatchHoldTimer && gk.gkCatchHoldTimer > 0) {
        gk.gkCatchHoldTimer -= dt;
        gk.vel.set(0, 0, 0);
        const diveSign = gk.pos.x >= 0 ? 1 : -1;
        this.ballOwner = null;

        // Stand back up into normal upright goalkeeper mode during the last 0.20s before punting!
        if (gk.gkCatchHoldTimer <= 0.20) {
          gk.tackleTimer = 0;
          gk.facingAngle = deflectDirZ > 0 ? Math.PI : 0;
          this.ballPos.set(
            gk.pos.x,
            0.55,
            gk.pos.z + deflectDirZ * 0.42
          );
        } else {
          this.ballPos.set(
            gk.pos.x + diveSign * 0.36,
            0.28,
            gk.pos.z + deflectDirZ * 0.32
          );
        }
        this.ballVel.set(0, 0, 0);
        this.ballPickupLockTimer = 0.25;

        if (gk.gkCatchHoldTimer <= 0) {
          gk.gkCatchHoldTimer = 0;
          gk.tackleTimer = 0;
          gk.facingAngle = deflectDirZ > 0 ? Math.PI : 0;
          const clearSide = gk.pos.x >= 0 ? 1 : -1;
          this.ballPos.set(
            gk.pos.x + clearSide * 0.28,
            0.35,
            gk.pos.z + deflectDirZ * 0.65
          );
          this.ballVel.set(
            clearSide * (4.2 + Math.random() * 2.2),
            2.4,
            deflectDirZ * (11.0 + Math.random() * 2.5)
          );
          gk.kickTimer = 0.34;
          soundEngine.playKick(0.58);
        }
        return;
      }

      const ballMovingTowardGoal =
        deflectDirZ === 1 ? this.ballVel.z < -2.2 : this.ballVel.z > 2.2;
      const isIncomingShot =
        this.ballOwner === null &&
        !this.pendingPassTarget &&
        ballMovingTowardGoal;

      const distZ = Math.abs(netZ - this.ballPos.z);
      const shouldSaveThisShot =
        isIncomingShot &&
        (this.currentShotSaveable || this.lastShotOriginDist > 19.5);

      let targetGkX = THREE.MathUtils.clamp(
        this.ballPos.x * trackFactor + Math.sin(elapsed * 3.2) * 0.16,
        -maxLateral,
        maxLateral
      );
      let targetGkZ = goalZ;

      if (isIncomingShot) {
        const speedZ = Math.max(1.0, Math.abs(this.ballVel.z));
        const timeToGoal = THREE.MathUtils.clamp(distZ / speedZ, 0.03, 1.4);
        const predictedX = this.ballPos.x + this.ballVel.x * timeToGoal;

        if (shouldSaveThisShot) {
          targetGkX = THREE.MathUtils.clamp(predictedX, -2.35, 2.35);
        } else {
          targetGkX = THREE.MathUtils.clamp(
            gk.pos.x * 0.52 + predictedX * 0.48,
            -1.58,
            1.58
          );
        }
        targetGkZ = goalZ + deflectDirZ * 0.32;

        // Only trigger the horizontal dive right as the shot reaches the goalmouth (< 4.6m) so the keeper never dives early or hangs!
        if (distZ < 4.6 && gk.tackleTimer <= 0 && gk.tackleCooldown <= 0) {
          gk.tackleTimer = 0.44;
          gk.tackleCooldown = 0.65;
        }
      } else {
        // As soon as the ball is no longer an incoming shot, ensure the goalkeeper returns to upright ready mode!
        if (gk.tackleTimer > 0.18 && (!gk.gkCatchHoldTimer || gk.gkCatchHoldTimer <= 0)) {
          gk.tackleTimer = Math.min(gk.tackleTimer, 0.16);
        }
        const distFromGoal = Math.abs(this.ballPos.z - goalZ);
        const attackingTeam = isRivalGk ? 'player' : 'rival';
        const isDribblerInBox =
          this.ballOwner !== null &&
          this.ballOwner.team === attackingTeam &&
          distFromGoal < 4.8;

        if (isDribblerInBox && this.ballOwner) {
          targetGkX = THREE.MathUtils.clamp(this.ballOwner.pos.x * 0.88, -2.2, 2.2);
          targetGkZ = THREE.MathUtils.lerp(
            goalZ,
            this.ballOwner.pos.z,
            0.48
          );
        } else if (distFromGoal < 12.5) {
          const stepOut = THREE.MathUtils.clamp(
            (12.5 - distFromGoal) * 0.075,
            0,
            0.85
          );
          targetGkZ = goalZ + deflectDirZ * stepOut;
        }
      }

      const activeSpeed = isIncomingShot
        ? shouldSaveThisShot
          ? baseReactSpeed * 1.72
          : baseReactSpeed * 0.92
        : baseReactSpeed * 1.12;

      gk.vel.x = (targetGkX - gk.pos.x) * activeSpeed;
      gk.vel.z = (targetGkZ - gk.pos.z) * 6.0;
      gk.facingAngle = Math.atan2(
        -(this.ballPos.x - gk.pos.x),
        -(this.ballPos.z - gk.pos.z)
      );

      const gkDist2D = Math.hypot(
        gk.pos.x - this.ballPos.x,
        gk.pos.z - this.ballPos.z
      );

      // 1v1 Sweeper-Keeper Foot-Dive Challenge against an attacker trying to dribble into the goal
      const attackingTeam = isRivalGk ? 'player' : 'rival';
      if (
        this.ballOwner &&
        this.ballOwner.team === attackingTeam &&
        gkDist2D < 1.08 &&
        gk.tackleCooldown <= 0
      ) {
        const dribbler = this.ballOwner;
        gk.tackleCooldown = 1.05;
        gk.tackleTimer = 0.45;

        const isDribblerSkillingOrRounding =
          Math.abs(dribbler.vel.x) > 3.4 ||
          (dribbler === this.userActor && this.skillDribbleStepTimer > 0) ||
          (dribbler === this.p2Actor && this.p2SkillDribbleStepTimer > 0);

        const dribblerEvadesKeeper = isDribblerSkillingOrRounding
          ? Math.random() < 0.72
          : Math.random() < 0.32;

        if (dribblerEvadesKeeper) {
          soundEngine.playKick(0.35);
          this.spawnParticleBurst(
            dribbler.pos,
            8,
            [0xf5d08a, 0xb06835],
            2.2
          );
        } else {
          dribbler.tackleCooldown = 0.75;
          this.ballOwner = null;
          gk.gkCatchHoldTimer = 0.46;
          gk.vel.set(0, 0, 0);
          const diveSign = gk.pos.x >= 0 ? 1 : -1;
          this.ballPos.set(
            gk.pos.x + diveSign * 0.36,
            0.28,
            gk.pos.z + deflectDirZ * 0.32
          );
          this.ballVel.set(0, 0, 0);
          this.ballPickupLockTimer = 0.6;
          this.shakeIntensity = 0.14;
          soundEngine.playTackle();
          this.recordImpactCue('gk_save', this.ballPos);
          this.spawnParticleBurst(
            this.ballPos,
            10,
            [0x38bdf8, 0xf5d08a, 0xf8fafc],
            2.6
          );
          this.syncState({
            possessionTeam: 'loose',
            statusBannerText: isRivalGk
              ? 'GOALKEEPER DIVED AT YOUR FEET TO SMOTHER THE BALL!'
              : 'YOUR GOALKEEPER SMOTHERED THE 1V1 DRIBBLE!',
            statusBannerType: isRivalGk ? 'rival_chance' : 'player_chance',
          });
          return;
        }
      }

      const effectiveSaveRadius = shouldSaveThisShot
        ? this.lastShotOriginDist > 19.5
          ? 2.25
          : 1.54
        : 0.48;

      if (
        gkDist2D < effectiveSaveRadius &&
        this.ballPos.y < 2.4 &&
        isIncomingShot
      ) {
        gk.tackleTimer = 0.46;
        gk.kickTimer = 0.32;

        const shotSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
        const isCleanCatch =
          shotSpeed < 23.0 || this.lastShotOriginDist > 18.0 || Math.random() < 0.62;

        if (isCleanCatch) {
          gk.gkCatchHoldTimer = 0.46;
          gk.vel.set(0, 0, 0);
          const diveSign = gk.pos.x >= 0 ? 1 : -1;
          this.ballPos.set(
            gk.pos.x + diveSign * 0.36,
            0.28,
            gk.pos.z + deflectDirZ * 0.32
          );
          this.ballVel.set(0, 0, 0);
          this.ballPickupLockTimer = 0.6;
          this.shakeIntensity = 0.15;
          soundEngine.playKick(0.68);
          this.recordImpactCue('gk_save', this.ballPos);
          this.spawnParticleBurst(
            this.ballPos,
            12,
            [0x38bdf8, 0xf5d08a, 0xf8fafc],
            2.8
          );
          this.syncState({
            statusBannerText: isRivalGk
              ? 'GOALKEEPER CATCHES & QUICKLY RECOVERS!'
              : 'YOUR GOALKEEPER CATCHES & QUICKLY RECOVERS!',
            statusBannerType: isRivalGk ? 'rival_chance' : 'player_chance',
          });
        } else {
          const parrySide =
            Math.abs(this.ballPos.x) > 0.25
              ? Math.sign(this.ballPos.x)
              : Math.random() > 0.5
              ? 1
              : -1;
          this.ballVel.z = deflectDirZ * (Math.abs(this.ballVel.z) * 0.55 + 6.8);
          this.ballVel.x = parrySide * (6.2 + Math.random() * 3.2);
          this.ballVel.y = 2.8;
          this.ballPickupLockTimer = 0.24;
          this.shakeIntensity = 0.18;
          soundEngine.playKick(0.78);
          this.recordImpactCue('gk_save', this.ballPos);
          this.spawnParticleBurst(
            this.ballPos,
            12,
            [0x38bdf8, 0xf5d08a, 0xf8fafc],
            3.2
          );
          this.syncState({
            statusBannerText: isRivalGk
              ? 'ACROBATIC DIVING SAVE BY THE GOALKEEPER!'
              : 'BRILLIANT DIVING SAVE BY YOUR GOALKEEPER!',
            statusBannerType: isRivalGk ? 'rival_chance' : 'player_chance',
          });
        }
      }
    });

    // 2. User's 3 Non-Controlled Outfield Teammates (Continuous Movement & Shadow Marking)
    // IMPORTANT: Teammates NEVER steal the ball automatically unless the user is explicitly holding Tackle (✕ / X)!
    const teammates = this.actors.filter(
      (a) => a.team === 'player' && !a.isUserControlled && a.role !== 'keeper'
    );

    const sortedMatesByBall = [...teammates].sort(
      (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
    );
    const pressingMate = sortedMatesByBall[0];

    const playerTeamAttacking =
      (this.ballOwner && this.ballOwner.team === 'player') ||
      (this.pendingPassTarget && this.pendingPassTarget.team === 'player');

    teammates.forEach((mate, idx) => {
      if (mate.fallTimer > 0 || mate.tackleTimer > 0) return;

      if (this.ballOwner === mate) {
        this.switchActivePlayer(mate.profileId, true);
        return;
      }

      let targetX = mate.homePos.x;
      let targetZ = mate.homePos.z;
      let moveSpeed = 5.9 + tuning.level * 0.15;

      if (playerTeamAttacking) {
        const laneOffset =
          mate.role === 'left_wing'
            ? -6.4
            : mate.role === 'right_wing'
            ? 6.4
            : mate.role === 'defender'
            ? 0
            : (idx - 1) * 4.6;
        const advanceZ =
          mate.role === 'defender'
            ? THREE.MathUtils.clamp(this.ballPos.z + 5.0, -3.5, 10.5)
            : THREE.MathUtils.clamp(this.ballPos.z - 4.0, -12.2, 6.0);

        targetX =
          laneOffset + Math.sin(elapsed * 2.4 + mate.number) * 1.55;
        targetZ =
          advanceZ + Math.cos(elapsed * 2.1 + mate.number) * 1.25;
        moveSpeed = 6.3 + tuning.level * 0.15;
      } else {
        const rivalDribblingInDangerZone =
          this.ballOwner &&
          this.ballOwner.team === 'rival' &&
          this.ballPos.z > 6.5;

        // Explicit Tackle Requirement: Only tackle if the user is actively holding down the Tackle button!
        const isUserActivelyHoldingTackle =
          this.touchTackleHeld ||
          this.keysHeld.has('KeyX') ||
          this.keysHeld.has('KeyE') ||
          this.keysHeld.has('KeyJ');

        if (mate === pressingMate || (rivalDribblingInDangerZone && mate.role === 'defender')) {
          if (rivalDribblingInDangerZone) {
            targetX = this.ballPos.x * 0.84;
            targetZ = isUserActivelyHoldingTackle
              ? this.ballPos.z
              : THREE.MathUtils.clamp(this.ballPos.z + 1.15, 7.0, 15.3);
            moveSpeed = 6.6;

            if (
              isUserActivelyHoldingTackle &&
              this.ballOwner &&
              mate.tackleCooldown <= 0 &&
              mate.pos.distanceTo(this.ballOwner.pos) < 1.48 &&
              this.ballPickupLockTimer <= 0
            ) {
              this.executeStandingTackle(mate);
              return;
            }
          } else {
            targetX = this.ballPos.x;
            targetZ = this.ballPos.z + 1.35;
            moveSpeed = 6.0;
          }
        } else {
          targetX =
            mate.homePos.x * 0.75 +
            this.ballPos.x * 0.25 +
            Math.sin(elapsed * 2.2 + mate.number) * 1.4;
          targetZ = THREE.MathUtils.clamp(
            this.ballPos.z + (mate.role === 'defender' ? 5.5 : 2.5),
            -6.0,
            13.2
          );
          moveSpeed = 5.7;
        }
      }

      _vec3A.set(targetX - mate.pos.x, 0, targetZ - mate.pos.z);
      if (_vec3A.length() > 0.25) {
        _vec3A.normalize();
        mate.vel.x = THREE.MathUtils.damp(mate.vel.x, _vec3A.x * moveSpeed, 8, dt);
        mate.vel.z = THREE.MathUtils.damp(mate.vel.z, _vec3A.z * moveSpeed, 8, dt);
        mate.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
      }
    });

    // 3. Rival / Player 2 Outfield Players
    const rivals = this.actors.filter(
      (a) =>
        a.team === 'rival' &&
        a.role !== 'keeper' &&
        (this.multiplayerRole === 'none' || a !== this.p2Actor)
    );
    const sortedRivalsByBall = [...rivals].sort(
      (a, b) => a.pos.distanceTo(this.ballPos) - b.pos.distanceTo(this.ballPos)
    );
    const primaryPresser = sortedRivalsByBall[0];
    const secondaryPresser = sortedRivalsByBall[1];

    if (isMultiplayer) {
      const p2TeamAttacking =
        (this.ballOwner && this.ballOwner.team === 'rival') ||
        (this.pendingPassTarget && this.pendingPassTarget.team === 'rival');

      const p1DribblingInDangerZone =
        this.ballOwner &&
        this.ballOwner.team === 'player' &&
        this.ballPos.z < -6.5;

      rivals.forEach((mate, idx) => {
        if (mate.fallTimer > 0 || mate.tackleTimer > 0) return;

        if (this.ballOwner === mate) {
          this.switchP2ActivePlayer(mate.profileId, true);
          return;
        }

        let targetX = mate.homePos.x;
        let targetZ = mate.homePos.z;
        let moveSpeed = 6.2;

        if (p2TeamAttacking) {
          const laneOffset =
            mate.role === 'left_wing'
              ? -6.4
              : mate.role === 'right_wing'
              ? 6.4
              : mate.role === 'defender'
              ? 0
              : (idx - 1) * 4.6;
          const advanceZ =
            mate.role === 'defender'
              ? THREE.MathUtils.clamp(this.ballPos.z - 5.0, -10.5, 3.5)
              : THREE.MathUtils.clamp(this.ballPos.z + 4.0, -6.0, 12.2);

          targetX = laneOffset + Math.sin(elapsed * 2.4 + mate.number) * 1.55;
          targetZ = advanceZ + Math.cos(elapsed * 2.1 + mate.number) * 1.25;
          moveSpeed = 6.6;
        } else {
          if (mate === primaryPresser || (p1DribblingInDangerZone && mate.role === 'defender')) {
            if (p1DribblingInDangerZone) {
              targetX = this.ballPos.x * 0.84;
              targetZ = this.remoteP2Input.tackleHeld
                ? this.ballPos.z
                : THREE.MathUtils.clamp(this.ballPos.z - 1.15, -16.2, -7.0);
              moveSpeed = 6.6;

              if (
                this.remoteP2Input.tackleHeld &&
                this.ballOwner &&
                mate.tackleCooldown <= 0 &&
                mate.pos.distanceTo(this.ballOwner.pos) < 1.48 &&
                this.ballPickupLockTimer <= 0
              ) {
                this.executeStandingTackle(mate);
                return;
              }
            } else {
              targetX = this.ballPos.x;
              targetZ = this.ballPos.z - 1.35;
              moveSpeed = 6.0;
            }
          } else {
            targetX =
              mate.homePos.x * 0.75 +
              this.ballPos.x * 0.25 +
              Math.sin(elapsed * 2.2 + mate.number) * 1.4;
            targetZ = THREE.MathUtils.clamp(
              this.ballPos.z - (mate.role === 'defender' ? 5.5 : 2.5),
              -14.2,
              6.0
            );
            moveSpeed = 5.7;
          }
        }

        _vec3A.set(targetX - mate.pos.x, 0, targetZ - mate.pos.z);
        if (_vec3A.length() > 0.25) {
          _vec3A.normalize();
          mate.vel.x = THREE.MathUtils.damp(mate.vel.x, _vec3A.x * moveSpeed, 8, dt);
          mate.vel.z = THREE.MathUtils.damp(mate.vel.z, _vec3A.z * moveSpeed, 8, dt);
          mate.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
        }
      });

      if (
        this.userActor &&
        this.p2Actor &&
        this.userActor.fallTimer <= 0 &&
        this.p2Actor.fallTimer <= 0
      ) {
        const dx = this.p2Actor.pos.x - this.userActor.pos.x;
        const dz = this.p2Actor.pos.z - this.userActor.pos.z;
        const peerDist = Math.hypot(dx, dz);
        if (peerDist > 0.01 && peerDist < 0.78) {
          const pushX = dx / peerDist;
          const pushZ = dz / peerDist;
          const overlap = (0.78 - peerDist) * 0.5;
          this.userActor.pos.x -= pushX * overlap;
          this.userActor.pos.z -= pushZ * overlap;
          this.p2Actor.pos.x += pushX * overlap;
          this.p2Actor.pos.z += pushZ * overlap;
        }
      }
      return;
    }

    // SINGLE-PLAYER COMPUTER AI ('Play Against Computer' — Scales from GH₵ 500 Easy -> GH₵ 2,000 Moderate -> GH₵ 5,000 Hardest!)
    const playerDribblingNearNorthGoal =
      this.ballOwner &&
      this.ballOwner.team === 'player' &&
      this.ballPos.z < -6.5;

    const computerManStopper =
      rivals.find((r) => r.role === 'defender' && r.fallTimer <= 0) ||
      primaryPresser;

    // Physical Body Shielding when non-tackling user bumps into a rival ball-carrier:
    // Walking into the ball-carrier without pressing Tackle will NOT take the ball; the carrier shields and pushes past!
    if (
      this.ballOwner &&
      this.ballOwner.team === 'rival' &&
      this.userActor &&
      this.userActor.fallTimer <= 0 &&
      !this.touchTackleHeld &&
      !this.keysHeld.has('KeyX') &&
      !this.keysHeld.has('KeyE') &&
      !this.keysHeld.has('KeyJ')
    ) {
      const dx = this.userActor.pos.x - this.ballOwner.pos.x;
      const dz = this.userActor.pos.z - this.ballOwner.pos.z;
      const bumpDist = Math.hypot(dx, dz);
      if (bumpDist > 0.01 && bumpDist < 0.85) {
        const nx = dx / bumpDist;
        const nz = dz / bumpDist;
        const push = (0.85 - bumpDist) * 0.75;
        this.userActor.pos.x += nx * push;
        this.userActor.pos.z += nz * push;
        this.userActor.vel.x += nx * 2.2;
        this.userActor.vel.z += nz * 2.2;
      }
    }

    rivals.forEach((rival, idx) => {
      if (rival.fallTimer > 0 || rival.tackleTimer > 0) return;

      if (this.ballOwner === rival) {
        const nearestPlayerDefender = this.actors
          .filter((a) => a.team === 'player' && a.role !== 'keeper' && a.fallTimer <= 0)
          .sort((a, b) => a.pos.distanceTo(rival.pos) - b.pos.distanceTo(rival.pos))[0];
        const nearestPlayerDefenderDist = nearestPlayerDefender
          ? nearestPlayerDefender.pos.distanceTo(rival.pos)
          : 99;

        // Tiki-Taka & Forward Through-Balls in Level 2 (GH₵ 2,000) and Level 3 (GH₵ 5,000)
        if (
          tuning.rivalPassChance > 0 &&
          nearestPlayerDefenderDist < (tuning.level === 3 ? 3.8 : 3.2) &&
          rival.tackleCooldown <= 0 &&
          Math.random() < tuning.rivalPassChance * dt * 4.2
        ) {
          const openRivalMate = rivals
            .filter((r) => r !== rival && r.fallTimer <= 0 && r.pos.z > rival.pos.z - 2.0)
            .sort((a, b) => b.pos.z - a.pos.z)[0];

          if (openRivalMate) {
            rival.tackleCooldown = tuning.level === 3 ? 0.85 : 1.3;
            this.executePass(rival, openRivalMate, false);
            return;
          }
        }

        // Evasive Dribbling away from the closest player defender on Level 2 & Level 3
        let evadeX = 0;
        if (nearestPlayerDefender && nearestPlayerDefenderDist < 3.6 && tuning.level >= 2) {
          const awaySign = rival.pos.x >= nearestPlayerDefender.pos.x ? 1 : -1;
          evadeX = awaySign * (tuning.level === 3 ? 3.2 : 1.8);
          if (Math.abs(rival.pos.x + evadeX) > 10.2) {
            evadeX = -evadeX;
          }
        }

        const weaveAmp = tuning.level === 3 ? 2.6 : tuning.level === 2 ? 1.9 : 1.0;
        const weaveX = Math.sin(elapsed * 3.1 + idx) * weaveAmp + evadeX;
        const targetX = THREE.MathUtils.clamp(weaveX, -9.5, 9.5);
        const targetZ = 16.0;
        _vec3A.set(targetX - rival.pos.x, 0, targetZ - rival.pos.z);
        const distToSouthGoal = Math.hypot(rival.pos.x, 16.0 - rival.pos.z);
        _vec3A.normalize();

        const dribbleSpeed = tuning.rivalDribbleSpeed;
        rival.vel.x = THREE.MathUtils.damp(
          rival.vel.x,
          _vec3A.x * dribbleSpeed,
          10,
          dt
        );
        rival.vel.z = THREE.MathUtils.damp(
          rival.vel.z,
          _vec3A.z * dribbleSpeed,
          10,
          dt
        );
        rival.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);

        if (distToSouthGoal < tuning.rivalShotRange) {
          rival.aiWindupTimer += dt;
          if (rival.aiWindupTimer > tuning.rivalWindupTime) {
            rival.aiWindupTimer = 0;
            this.ballOwner = null;
            this.ballPickupLockTimer = 0.32;
            rival.kickTimer = 0.38;
            this.lastShotOriginDist = distToSouthGoal;
            this.currentShotSaveable = Math.random() < tuning.rivalShotSaveableProb;

            // Level 2 & Level 3 aim purposefully at the open corner away from the player's goalkeeper!
            const openCorner =
              this.playerKeeper && this.playerKeeper.pos.x >= 0 ? -1.92 : 1.92;
            const aimSpotX =
              tuning.level === 3
                ? openCorner + (Math.random() - 0.5) * 0.35
                : tuning.level === 2
                ? openCorner * 0.8 + (Math.random() - 0.5) * 0.9
                : (Math.random() - 0.5) * 3.2;

            _vec3B.set(aimSpotX - rival.pos.x, 0, 16.0 - rival.pos.z).normalize();
            this.ballVel.set(
              _vec3B.x * tuning.rivalShotSpeed,
              tuning.level === 3 ? 2.15 : 2.55,
              _vec3B.z * tuning.rivalShotSpeed
            );
            this.ballSpin =
              tuning.level >= 2
                ? aimSpotX < 0
                  ? -tuning.finesseCurveSpin * 0.7
                  : tuning.finesseCurveSpin * 0.7
                : 0;
            soundEngine.playKick(0.78);
            this.recordImpactCue('shot', this.ballPos);
            this.syncState({
              possessionTeam: 'loose',
              statusBannerText:
                tuning.level === 3
                  ? `LETHAL STRIKE BY ${rival.name.toUpperCase()}!`
                  : `${rival.name.toUpperCase()} SHOOTS AT GOAL!`,
              statusBannerType: 'rival_chance',
            });
          }
        } else {
          rival.aiWindupTimer = Math.max(0, rival.aiWindupTimer - dt * 0.5);
        }
      } else {
        rival.aiWindupTimer = 0;
        let targetX = rival.homePos.x;
        let targetZ = rival.homePos.z;
        let chaseSpeed = tuning.rivalChaseSpeed * 0.95;

        const isActingManStopper =
          playerDribblingNearNorthGoal &&
          (rival === computerManStopper || rival === primaryPresser);

        // On Level 2 & Level 3, both primaryPresser AND secondaryPresser hunt the ball carrier aggressively!
        const isActiveHunter =
          rival === primaryPresser ||
          isActingManStopper ||
          (tuning.level >= 2 && rival === secondaryPresser && this.ballOwner?.team === 'player');

        if (isActiveHunter) {
          if (isActingManStopper && this.ballOwner) {
            targetX = this.ballOwner.pos.x * 0.88;
            targetZ = THREE.MathUtils.clamp(
              this.ballOwner.pos.z - 0.55,
              -16.4,
              this.ballOwner.pos.z
            );
            chaseSpeed = tuning.rivalChaseSpeed * 1.15;
          } else if (rival === secondaryPresser && this.ballOwner && tuning.level >= 2) {
            // Secondary presser cuts off the inside dribble/passing lane while closing in
            targetX = this.ballOwner.pos.x * 0.65;
            targetZ = this.ballOwner.pos.z - 1.1;
            chaseSpeed = tuning.rivalChaseSpeed * 1.02;
          } else {
            targetX = this.ballPos.x;
            targetZ = this.ballPos.z;
            chaseSpeed = tuning.rivalChaseSpeed;
          }

          const effectiveTackleRange = isActingManStopper
            ? Math.max(1.62, tuning.rivalTackleRange + 0.18)
            : tuning.rivalTackleRange;

          if (
            this.ballOwner &&
            this.ballOwner.team === 'player' &&
            rival.tackleCooldown <= 0 &&
            rival.pos.distanceTo(this.ballOwner.pos) < effectiveTackleRange &&
            this.ballPickupLockTimer <= 0
          ) {
            const userSkilling =
              this.skillDribbleStepTimer > 0 ||
              Math.abs(this.ballOwner.vel.x) > 4.6;
            const evadeTackleChance = userSkilling
              ? tuning.level === 3
                ? 0.46
                : tuning.level === 2
                ? 0.58
                : 0.72
              : tuning.level === 3
              ? 0.08
              : tuning.level === 2
              ? 0.16
              : 0.34;

            if (Math.random() < evadeTackleChance) {
              rival.tackleCooldown = tuning.level === 3 ? 0.68 : 0.95;
              rival.kickTimer = 0.28;
              rival.vel.multiplyScalar(0.35);
              soundEngine.playKick(0.3);
            } else if (
              (tuning.rivalCanSlide || isActingManStopper) &&
              this.rivalTeamSlideCooldown <= 0 &&
              Math.random() < (tuning.level === 3 ? 0.36 : isActingManStopper ? 0.28 : 0.18)
            ) {
              this.rivalTeamSlideCooldown = tuning.level === 3 ? 4.2 : 7.5;
              this.executeSlideTackle(rival, 'normal');
              return;
            } else {
              this.executeStandingTackle(rival);
              rival.tackleCooldown = tuning.rivalTackleCooldown;
              return;
            }
          }
        } else if (this.ballOwner && this.ballOwner.team === 'rival') {
          // Off-the-ball attacking runs toward South Goal (+Z)
          const laneX =
            rival.role === 'left_wing'
              ? -6.2
              : rival.role === 'right_wing'
              ? 6.2
              : rival.homePos.x;
          targetX = laneX + Math.sin(elapsed * 2.6 + idx) * 1.8;
          targetZ = THREE.MathUtils.clamp(
            this.ballPos.z + (rival.role === 'defender' ? -3.8 : 5.2),
            -11.0,
            13.5
          );
          chaseSpeed = tuning.rivalChaseSpeed * 1.02;
        } else {
          targetX =
            rival.homePos.x * 0.68 +
            this.ballPos.x * 0.32 +
            Math.cos(elapsed * 2.3 + idx) * 1.4;
          targetZ = THREE.MathUtils.clamp(
            this.ballPos.z - (rival.role === 'defender' ? 5.2 : 2.2),
            -15.2,
            8.0
          );
          chaseSpeed = tuning.rivalChaseSpeed * 0.92;
        }

        _vec3A.set(targetX - rival.pos.x, 0, targetZ - rival.pos.z);
        if (_vec3A.length() > 0.25) {
          _vec3A.normalize();
          rival.vel.x = THREE.MathUtils.damp(
            rival.vel.x,
            _vec3A.x * chaseSpeed,
            9,
            dt
          );
          rival.vel.z = THREE.MathUtils.damp(
            rival.vel.z,
            _vec3A.z * chaseSpeed,
            9,
            dt
          );
          rival.facingAngle = Math.atan2(-_vec3A.x, -_vec3A.z);
        }
      }
    });
  }

  private updateActorKinematics(dt: number) {
    const elapsed = this.clock.getElapsedTime();
    const halfGoalW = (this.northGoalRig?.goalWidth || 4.9) / 2;

    for (const a of this.actors) {
      if (a.fallTimer > 0) {
        a.fallTimer -= dt;
        a.vel.multiplyScalar(0.88);
      }
      if (a.tackleTimer > 0) {
        a.tackleTimer -= dt;
        a.vel.multiplyScalar(0.92);
      }
      if (a.tackleCooldown > 0) {
        a.tackleCooldown -= dt;
      }
      if (a.kickTimer > 0) {
        a.kickTimer -= dt;
      }
      if (a.headerTimer && a.headerTimer > 0) {
        a.headerTimer -= dt;
      }

      a.pos.x += a.vel.x * dt;
      a.pos.z += a.vel.z * dt;

      // Allow players who are aligned between the goalposts (`Math.abs(a.pos.x) < halfGoalW - 0.16`)
      // to physically dribble/walk right across the goal line into the goal ("pool") to score!
      const isAlignedWithGoalMouth = Math.abs(a.pos.x) < halfGoalW - 0.16;
      const minZ = isAlignedWithGoalMouth ? -18.55 : -16.85;
      const maxZ = isAlignedWithGoalMouth ? 17.55 : 15.85;

      a.pos.x = THREE.MathUtils.clamp(a.pos.x, -12.8, 13.4);
      a.pos.z = THREE.MathUtils.clamp(a.pos.z, minZ, maxZ);

      // If the player has already stepped inside the goal net depth, keep them inside the side netting
      if (a.pos.z < -16.88 || a.pos.z > 15.88) {
        a.pos.x = THREE.MathUtils.clamp(
          a.pos.x,
          -halfGoalW + 0.18,
          halfGoalW - 0.18
        );
      }

      const speed = Math.hypot(a.vel.x, a.vel.z);
      a.animPhase += dt * (3.2 + speed * 2.05);
      this.updateActorKinematicsSample(a, speed, dt);
      this.updateActorEyesAndBlink(a, dt, elapsed, false);

      this.animatePlayerLimbs(a, speed, elapsed);

      a.rig.group.position.copy(a.pos);
      a.rig.group.rotation.y = a.facingAngle;

      if (a.rig.crownHalo.visible) {
        a.rig.crownHalo.rotation.y = elapsed * 2.8;
        a.rig.crownHalo.position.y = 2.06 + Math.sin(elapsed * 5.0) * 0.05;
      }
    }
  }

  private updateActorKinematicsSample(
    actor: ActorEntity,
    speed: number,
    dt: number
  ) {
    const safeDt = THREE.MathUtils.clamp(dt, 0.008, 0.05);
    let angleDiff = actor.facingAngle - actor.prevFacingAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    const turnRate = angleDiff / safeDt;
    const targetBank = THREE.MathUtils.clamp(
      turnRate * 0.045 * Math.min(1, speed / 3.2),
      -0.28,
      0.28
    );
    actor.turnBank = THREE.MathUtils.damp(actor.turnBank, targetBank, 14, safeDt);

    const speedDeltaRate = (speed - actor.prevSpeed) / safeDt;
    const targetAccel = THREE.MathUtils.clamp(speedDeltaRate * 0.015, -0.14, 0.16);
    actor.accelLean = THREE.MathUtils.damp(actor.accelLean, targetAccel, 10, safeDt);

    actor.prevFacingAngle = actor.facingAngle;
    actor.prevSpeed = speed;
  }

  private updateActorEyesAndBlink(
    actor: ActorEntity,
    dt: number,
    elapsed: number,
    lookAtCamera: boolean
  ) {
    const { rig } = actor;
    if (!rig.leftUpperLid || !rig.rightUpperLid) return;

    // 1. Natural involuntary human blink cadence (~2.6s - 4.8s intervals, 0.13s blink wave)
    actor.blinkTimer -= dt;
    if (actor.blinkTimer <= -0.13) {
      actor.blinkTimer = 2.6 + (((actor.number * 37 + Math.floor(elapsed * 10)) % 22) * 0.1);
    }

    let lidRotX = 0.16; // relaxed open upper eyelid
    if (actor.fallTimer > 0) {
      lidRotX = -0.38; // wince/squint during hard fall
    } else if (actor.blinkTimer < 0) {
      const blinkProgress = -actor.blinkTimer / 0.13;
      const closeFactor = Math.sin(THREE.MathUtils.clamp(blinkProgress, 0, 1) * Math.PI);
      lidRotX = THREE.MathUtils.lerp(0.16, -0.62, closeFactor);
    }
    rig.leftUpperLid.rotation.x = lidRotX;
    rig.rightUpperLid.rotation.x = lidRotX;

    // 2. Subtle natural eyeball tracking toward ball on pitch or toward camera in portraits
    if (rig.leftEye && rig.rightEye) {
      let yaw = 0;
      let pitch = 0;
      if (lookAtCamera) {
        yaw = Math.sin(elapsed * 0.8 + actor.number) * 0.06;
        pitch = 0.03;
      } else {
        const dx = this.ballPos.x - actor.pos.x;
        const dz = this.ballPos.z - actor.pos.z;
        const ballDist = Math.hypot(dx, dz);
        if (ballDist > 0.2) {
          const worldAngle = Math.atan2(-dx, -dz);
          let relYaw = worldAngle - actor.facingAngle;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          yaw = THREE.MathUtils.clamp(relYaw * 0.45, -0.22, 0.22);
          pitch =
            this.ballOwner === actor
              ? -0.16
              : THREE.MathUtils.clamp((this.ballPos.y - 1.55) * 0.08, -0.14, 0.12);
        }
      }
      rig.leftEye.rotation.set(pitch, yaw, 0);
      rig.rightEye.rotation.set(pitch, yaw, 0);
    }
  }

  private animatePlayerLimbs(
    actor: ActorEntity,
    speed: number,
    elapsed: number
  ) {
    const { rig, animPhase, kickTimer, tackleTimer, fallTimer, headerTimer } = actor;
    const stride = Math.min(1.0, speed / 5.5);

    // Preserve anatomical chest height & reset torso local offset inside spineGroup
    rig.torso.position.y = 0.27;
    rig.torso.rotation.set(0, 0, 0);

    if (fallTimer > 0) {
      // Knocked down onto the turf after being slide-tackled with natural knee & elbow brace
      rig.bodyPoseGroup.rotation.x = THREE.MathUtils.damp(
        rig.bodyPoseGroup.rotation.x,
        Math.PI / 2.1,
        14,
        0.016
      );
      rig.bodyPoseGroup.rotation.z = THREE.MathUtils.damp(
        rig.bodyPoseGroup.rotation.z,
        0.14,
        12,
        0.016
      );
      rig.bodyPoseGroup.position.y = THREE.MathUtils.damp(
        rig.bodyPoseGroup.position.y,
        0.16,
        14,
        0.016
      );
      rig.pelvisGroup.position.set(0, 0.92, 0);
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.spineGroup.rotation.set(-0.18, 0, 0);
      rig.headGroup.rotation.set(-0.22, 0.2, 0);
      rig.leftArm.rotation.set(-1.1, 0, 0.45);
      rig.rightArm.rotation.set(-0.9, 0, -0.35);
      rig.leftElbow.rotation.set(-0.95, 0, 0.08);
      rig.rightElbow.rotation.set(-0.75, 0, -0.08);
      rig.leftLeg.rotation.set(-0.22, 0, 0.08);
      rig.rightLeg.rotation.set(0.18, 0, -0.06);
      rig.leftKnee.rotation.set(0.68, 0, 0);
      rig.rightKnee.rotation.set(0.28, 0, 0);
      rig.leftAnkle.rotation.set(0.2, 0, 0);
      rig.rightAnkle.rotation.set(0.2, 0, 0);
      return;
    }

    if (headerTimer && headerTimer > 0) {
      // Athletic Jumping Header: vertical spring, tucked knees, torso arch -> crisp forehead strike
      const leapPhase = 1.0 - headerTimer / 0.46;
      const leapArc = Math.sin(leapPhase * Math.PI);
      const strike = THREE.MathUtils.clamp((leapPhase - 0.3) * 2.2, -1, 1);
      rig.bodyPoseGroup.position.y = leapArc * 0.56;
      rig.bodyPoseGroup.rotation.set(0, 0, 0);
      rig.pelvisGroup.position.set(0, 0.92, 0);
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.spineGroup.rotation.set(strike < 0 ? 0.22 * leapArc : -0.24 * strike * leapArc, 0, 0);
      rig.headGroup.rotation.set(-0.36 * leapArc, 0, 0);
      rig.leftArm.rotation.set(-0.75, 0, 0.52);
      rig.rightArm.rotation.set(-0.75, 0, -0.52);
      rig.leftElbow.rotation.set(-1.05, 0, 0.10);
      rig.rightElbow.rotation.set(-1.05, 0, -0.10);
      rig.leftLeg.rotation.set(-0.24 * leapArc, 0, 0.04);
      rig.rightLeg.rotation.set(-0.14 * leapArc, 0, -0.04);
      rig.leftKnee.rotation.set(0.58 * leapArc, 0, 0);
      rig.rightKnee.rotation.set(0.52 * leapArc, 0, 0);
      rig.leftAnkle.rotation.set(0.32 * leapArc, 0, 0);
      rig.rightAnkle.rotation.set(0.32 * leapArc, 0, 0);
      return;
    }

    if (tackleTimer > 0) {
      if (actor.role === 'keeper') {
        // Pro Goalkeeper Lateral Dive & Reach (athletic arm stretch + staggered trailing knee flex)
        const diveSign =
          Math.abs(actor.vel.x) > 0.2
            ? Math.sign(actor.vel.x)
            : this.ballPos.x >= actor.pos.x
            ? 1
            : -1;
        const localDiveRoll =
          (actor.team === 'rival' ? 1 : -1) * diveSign * (Math.PI / 2.28);

        rig.bodyPoseGroup.rotation.z = THREE.MathUtils.damp(
          rig.bodyPoseGroup.rotation.z,
          localDiveRoll,
          22,
          0.016
        );
        rig.bodyPoseGroup.rotation.x = THREE.MathUtils.damp(
          rig.bodyPoseGroup.rotation.x,
          0.06,
          18,
          0.016
        );

        const isInitialLeap = tackleTimer > 0.3;
        const targetDiveY = isInitialLeap ? 0.18 : 0.06;

        rig.bodyPoseGroup.position.y = THREE.MathUtils.damp(
          rig.bodyPoseGroup.position.y,
          targetDiveY,
          22,
          0.016
        );
        rig.pelvisGroup.position.set(0, 0.92, 0);
        rig.pelvisGroup.rotation.set(0, 0, 0);
        rig.spineGroup.rotation.set(-0.08, 0, 0);
        rig.headGroup.rotation.set(0.18, 0, -localDiveRoll * 0.25);

        const isHoldingBall = Boolean(actor.gkCatchHoldTimer && actor.gkCatchHoldTimer > 0);
        rig.leftArm.rotation.set(isHoldingBall ? -2.0 : -2.65, 0, isHoldingBall ? -0.06 : 0.16);
        rig.rightArm.rotation.set(isHoldingBall ? -2.0 : -2.65, 0, isHoldingBall ? 0.06 : -0.16);
        rig.leftElbow.rotation.set(isHoldingBall ? -0.95 : -0.25, 0, 0.06);
        rig.rightElbow.rotation.set(isHoldingBall ? -0.95 : -0.25, 0, -0.06);
        rig.leftLeg.rotation.set(-0.18, 0, 0.06);
        rig.rightLeg.rotation.set(0.16, 0, -0.06);
        rig.leftKnee.rotation.set(0.55, 0, 0);
        rig.rightKnee.rotation.set(0.18, 0, 0);
        rig.leftAnkle.rotation.set(0.25, 0, 0);
        rig.rightAnkle.rotation.set(0.25, 0, 0);
        return;
      }

      // Outfield Player Authentic Soccer Slide Tackle (reclined torso on hip, lead leg extended to sweep ball, trailing knee tucked!)
      rig.bodyPoseGroup.rotation.x = THREE.MathUtils.damp(
        rig.bodyPoseGroup.rotation.x,
        0,
        16,
        0.016
      );
      rig.bodyPoseGroup.rotation.z = THREE.MathUtils.damp(
        rig.bodyPoseGroup.rotation.z,
        0,
        16,
        0.016
      );
      rig.bodyPoseGroup.position.y = THREE.MathUtils.damp(
        rig.bodyPoseGroup.position.y,
        0,
        16,
        0.016
      );
      rig.pelvisGroup.position.y = THREE.MathUtils.damp(
        rig.pelvisGroup.position.y,
        0.26,
        18,
        0.016
      );
      rig.pelvisGroup.rotation.set(0.56, 0, -0.18);
      rig.spineGroup.rotation.set(0.14, 0.18, 0);
      rig.headGroup.rotation.set(-0.42, 0, 0.12);
      rig.rightLeg.rotation.set(-1.32, 0, -0.04);
      rig.rightKnee.rotation.set(0.12, 0, 0);
      rig.rightAnkle.rotation.set(0.32, 0, 0);
      rig.leftLeg.rotation.set(-0.32, 0, 0.18);
      rig.leftKnee.rotation.set(1.58, 0, 0);
      rig.leftAnkle.rotation.set(0.25, 0, 0);
      rig.leftArm.rotation.set(0.52, 0, 0.52);
      rig.rightArm.rotation.set(-0.72, 0, -0.42);
      rig.leftElbow.rotation.set(-0.45, 0, 0.08);
      rig.rightElbow.rotation.set(-0.92, 0, -0.08);
      return;
    }

    // Smoothly apply centrifugal turn banking on bodyPoseGroup & natural vestibular recovery
    const recoverSpeed = actor.role === 'keeper' ? 24 : 15;
    rig.bodyPoseGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyPoseGroup.rotation.z,
      actor.role === 'keeper' ? 0 : actor.turnBank,
      recoverSpeed,
      0.016
    );
    rig.bodyPoseGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyPoseGroup.rotation.x,
      0,
      recoverSpeed,
      0.016
    );
    rig.bodyPoseGroup.position.y = THREE.MathUtils.damp(
      rig.bodyPoseGroup.position.y,
      0,
      recoverSpeed,
      0.016
    );
    rig.pelvisGroup.rotation.z = THREE.MathUtils.damp(
      rig.pelvisGroup.rotation.z,
      0,
      recoverSpeed,
      0.016
    );
    rig.pelvisGroup.rotation.x = THREE.MathUtils.damp(
      rig.pelvisGroup.rotation.x,
      0,
      recoverSpeed,
      0.016
    );

    if (kickTimer > 0) {
      // Snappy Kid Football Strike with Athletic Hop Arc, Hip Whip + Knee Snap & Follow-Through
      const kickProgress = 1.0 - kickTimer / 0.38;
      const followThrough = Math.sin(kickProgress * Math.PI);
      rig.bodyPoseGroup.position.y = followThrough * 0.075;
      rig.pelvisGroup.position.set(0, 0.90, 0);
      if (kickProgress < 0.34) {
        // Cock leg behind hip with flexed knee while torso twists
        const wind = kickProgress / 0.34;
        rig.pelvisGroup.rotation.y = -0.22 * wind;
        rig.spineGroup.rotation.set(0.10 * wind, 0.32 * wind, -0.12 * wind);
        rig.headGroup.rotation.set(0.14 * wind, -0.14 * wind, 0);
        rig.rightLeg.rotation.set(0.78 * wind, 0, -0.06);
        rig.rightKnee.rotation.set(1.56 * wind, 0, 0);
        rig.rightAnkle.rotation.set(0.35 * wind, 0, 0);
        rig.leftLeg.rotation.set(-0.24 * wind, 0, 0.08);
        rig.leftKnee.rotation.set(0.34 * wind, 0, 0);
        rig.leftAnkle.rotation.set(0, 0, 0);
        rig.leftArm.rotation.set(-0.72 * wind, 0, 0.56 * wind);
        rig.rightArm.rotation.set(0.52 * wind, 0, -0.32 * wind);
        rig.leftElbow.rotation.set(-0.98, 0, 0.08);
        rig.rightElbow.rotation.set(-0.68, 0, -0.08);
      } else {
        // Explosive strike forward + knee extension + follow-through
        const snap = Math.sin(((kickProgress - 0.34) / 0.66) * Math.PI);
        rig.pelvisGroup.rotation.y = 0.26 * snap;
        rig.spineGroup.rotation.set(-0.18 * snap, -0.34 * snap, 0.14 * snap);
        rig.headGroup.rotation.set(0.18 * snap, 0.14 * snap, 0);
        rig.rightLeg.rotation.set(-1.24 * snap, 0, 0.08);
        rig.rightKnee.rotation.set(0.20 + 0.4 * (1 - snap), 0, 0);
        rig.rightAnkle.rotation.set(0.45 * followThrough, 0, 0);
        rig.leftLeg.rotation.set(-0.20 * snap, 0, 0.06);
        rig.leftKnee.rotation.set(0.30, 0, 0);
        rig.leftAnkle.rotation.set(0, 0, 0);
        rig.leftArm.rotation.set(-0.96 * snap, 0, 0.72 * snap);
        rig.rightArm.rotation.set(0.64 * snap, 0, -0.28);
        rig.leftElbow.rotation.set(-1.18, 0, 0.08);
        rig.rightElbow.rotation.set(-0.78, 0, -0.08);
      }
      return;
    }

    if (actor.role === 'keeper') {
      // Lively Kid Goalkeeper Ready Crouch with Active Hop-Bounce & Glove Readiness
      const gkShuffle = Math.sin(animPhase * 1.35) * 0.42 * Math.max(0.2, stride);
      const gkHop = Math.abs(Math.sin(elapsed * 5.0)) * 0.028;
      const ballAlertFactor = THREE.MathUtils.clamp(
        1.0 - Math.abs(this.ballPos.z - actor.pos.z) / 16.0,
        0.15,
        1.0
      );
      rig.pelvisGroup.position.set(0, 0.85 + gkHop, 0);
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.spineGroup.rotation.set(-0.26, 0, 0);
      rig.headGroup.rotation.set(0.22, Math.sin(elapsed * 2.1) * 0.08, 0);

      rig.leftLeg.rotation.set(-0.28 + gkShuffle, 0, 0.08);
      rig.rightLeg.rotation.set(-0.28 - gkShuffle, 0, -0.08);
      rig.leftKnee.rotation.set(0.48 + Math.max(0, gkShuffle) * 0.25, 0, 0);
      rig.rightKnee.rotation.set(0.48 + Math.max(0, -gkShuffle) * 0.25, 0, 0);
      rig.leftAnkle.rotation.set(-0.16, 0, 0);
      rig.rightAnkle.rotation.set(-0.16, 0, 0);

      const gloveBob = Math.sin(elapsed * 5.0) * 0.08;
      rig.leftArm.rotation.set(
        -0.55 - ballAlertFactor * 0.35 + gloveBob,
        0.2,
        0.38
      );
      rig.rightArm.rotation.set(
        -0.55 - ballAlertFactor * 0.35 - gloveBob,
        -0.2,
        -0.38
      );
      rig.leftElbow.rotation.set(-1.18, 0, 0.14);
      rig.rightElbow.rotation.set(-1.18, 0, -0.14);
      return;
    }

    // 4. Expressive Bouncy Kid Multi-Joint Locomotion (Playful Idle -> Close-Dribble -> Explosive Sprint)
    const isDribbling = this.ballOwner === actor;
    const dribbleFreq = isDribbling ? animPhase * 1.18 : animPhase;
    const swing = Math.sin(dribbleFreq) * ((isDribbling ? 0.78 : 0.94) * stride);
    const leftSwingPhase = dribbleFreq;
    const rightSwingPhase = dribbleFreq + Math.PI;
    const idleBounce =
      Math.abs(Math.sin(elapsed * 3.8 + actor.number)) * 0.016 * (1 - stride);
    const runBounce =
      Math.abs(Math.sin(dribbleFreq)) * (isDribbling ? 0.042 : 0.056) * stride;
    const bounce = runBounce + idleBounce;

    // Pelvis athletic knee-bend drop during sprinting, dribbling, or braking deceleration
    const brakeSquat = actor.accelLean < -0.02 ? Math.abs(actor.accelLean) * 0.45 : 0;
    const dribbleLow = isDribbling ? 0.026 : 0;
    const targetPelvisY = 0.92 - stride * 0.048 - dribbleLow - brakeSquat + bounce;
    rig.pelvisGroup.position.y = THREE.MathUtils.damp(
      rig.pelvisGroup.position.y,
      targetPelvisY,
      18,
      0.016
    );
    rig.pelvisGroup.rotation.y = Math.sin(dribbleFreq) * 0.15 * stride;
    rig.pelvisGroup.rotation.z =
      Math.cos(dribbleFreq) * 0.036 * stride +
      Math.sin(elapsed * 2.1 + actor.number) * 0.032 * (1 - stride) -
      actor.turnBank * 0.18;

    // Smoothly damped spine lean into acceleration & turn banking
    const targetSpineX =
      -stride * (isDribbling ? 0.25 : 0.22) -
      actor.accelLean * 0.85 +
      Math.sin(elapsed * 3.8 + actor.number) * 0.022 * (1 - stride);
    const targetSpineY = -Math.sin(dribbleFreq) * 0.18 * stride;
    const targetSpineZ =
      -Math.cos(dribbleFreq) * 0.028 * stride - actor.turnBank * 0.36;
    rig.spineGroup.rotation.x = THREE.MathUtils.damp(
      rig.spineGroup.rotation.x,
      targetSpineX,
      18,
      0.016
    );
    rig.spineGroup.rotation.y = THREE.MathUtils.damp(
      rig.spineGroup.rotation.y,
      targetSpineY,
      18,
      0.016
    );
    rig.spineGroup.rotation.z = THREE.MathUtils.damp(
      rig.spineGroup.rotation.z,
      targetSpineZ,
      18,
      0.016
    );

    // Expressive kid head bob, horizon balance & look-into-turn yaw/tilt
    const dribbleGlancePitch =
      isDribbling ? -0.07 + Math.sin(elapsed * 2.4) * 0.07 : 0;
    const targetHeadX =
      stride * 0.16 +
      actor.accelLean * 0.5 +
      dribbleGlancePitch +
      Math.sin(dribbleFreq * 2) * 0.03 * stride;
    const targetHeadY =
      Math.sin(dribbleFreq) * 0.05 * stride -
      actor.turnBank * 0.52 +
      Math.sin(elapsed * 1.4 + actor.number) * 0.08 * (1 - stride);
    const targetHeadZ = -actor.turnBank * 0.55;
    rig.headGroup.rotation.x = THREE.MathUtils.damp(
      rig.headGroup.rotation.x,
      targetHeadX,
      18,
      0.016
    );
    rig.headGroup.rotation.y = THREE.MathUtils.damp(
      rig.headGroup.rotation.y,
      targetHeadY,
      18,
      0.016
    );
    rig.headGroup.rotation.z = THREE.MathUtils.damp(
      rig.headGroup.rotation.z,
      targetHeadZ,
      18,
      0.016
    );

    // Smoothly damped Hip Flexion / Extension
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(
      rig.leftLeg.rotation.x,
      swing - 0.06 * (1 - stride),
      18,
      0.016
    );
    rig.leftLeg.rotation.z = 0.03;
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(
      rig.rightLeg.rotation.x,
      -swing + 0.06 * (1 - stride),
      18,
      0.016
    );
    rig.rightLeg.rotation.z = -0.03;

    // Snappy Anatomical Knee Drive: calf folds cleanly backward (+) on swing recovery
    const leftKneeBend =
      0.14 +
      dribbleLow * 3.5 +
      brakeSquat * 2.6 +
      Math.max(0, Math.sin(leftSwingPhase + 0.95)) * 1.32 * stride;
    const rightKneeBend =
      0.14 +
      dribbleLow * 3.5 +
      brakeSquat * 2.6 +
      Math.max(0, Math.sin(rightSwingPhase + 0.95)) * 1.32 * stride;
    rig.leftKnee.rotation.set(leftKneeBend, 0, 0);
    rig.rightKnee.rotation.set(rightKneeBend, 0, 0);

    // Ankle Push-Off & Turn Edge Roll
    rig.leftAnkle.rotation.set(
      Math.sin(leftSwingPhase + 0.4) * 0.32 * stride,
      0,
      -actor.turnBank * 0.34
    );
    rig.rightAnkle.rotation.set(
      Math.sin(rightSwingPhase + 0.4) * 0.32 * stride,
      0,
      -actor.turnBank * 0.34
    );

    // Energetic Pumping Kid Arms + Athletic Shield Spread
    const armOutSpread = isDribbling ? 0.26 : 0.14;
    const targetLeftArmX =
      -swing * 1.02 -
      0.06 * stride +
      Math.sin(elapsed * 3.8 + actor.number) * 0.05 * (1 - stride);
    const targetRightArmX =
      swing * 1.02 -
      0.06 * stride -
      Math.sin(elapsed * 3.8 + actor.number) * 0.05 * (1 - stride);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(
      rig.leftArm.rotation.x,
      targetLeftArmX,
      18,
      0.016
    );
    rig.leftArm.rotation.z = THREE.MathUtils.damp(
      rig.leftArm.rotation.z,
      armOutSpread - actor.turnBank * 0.38,
      18,
      0.016
    );
    rig.rightArm.rotation.x = THREE.MathUtils.damp(
      rig.rightArm.rotation.x,
      targetRightArmX,
      18,
      0.016
    );
    rig.rightArm.rotation.z = THREE.MathUtils.damp(
      rig.rightArm.rotation.z,
      -armOutSpread - actor.turnBank * 0.38,
      18,
      0.016
    );

    const elbowBase = -0.48 - stride * 0.92 - (isDribbling ? 0.14 : 0);
    rig.leftElbow.rotation.set(
      elbowBase - Math.max(0, -swing) * 0.38,
      0,
      0.06
    );
    rig.rightElbow.rotation.set(
      elbowBase - Math.max(0, swing) * 0.38,
      0,
      -0.06
    );
  }

  private updateBallPhysics(dt: number) {
      if (this.ballOwner) {
        const owner = this.ballOwner;
        if (owner.fallTimer > 0) {
          this.ballOwner = null;
        } else {
          const forwardX = -Math.sin(owner.facingAngle);
          const forwardZ = -Math.cos(owner.facingAngle);
          const speed = Math.hypot(owner.vel.x, owner.vel.z);
          // Close-control rhythmic dribble touches: ball stays glued cleanly to the dribbler's stride
          const dribbleTap =
            0.52 +
            Math.abs(Math.sin(owner.animPhase * 0.55)) *
              (0.14 + Math.min(0.1, speed * 0.012));
          const lateralWeave =
            Math.sin(owner.animPhase * 0.55) * Math.min(0.12, speed * 0.015);
          const rightX = Math.cos(owner.facingAngle);
          const rightZ = -Math.sin(owner.facingAngle);

          this.ballPos.set(
            owner.pos.x + forwardX * dribbleTap + rightX * lateralWeave,
            0.24,
            owner.pos.z + forwardZ * dribbleTap + rightZ * lateralWeave
          );
          this.ballVel.copy(owner.vel);
          this.ballMesh.rotation.x += owner.vel.z * dt * 2.8;
          this.ballMesh.rotation.z -= owner.vel.x * dt * 2.8;

          // WALK-IN / DRIBBLE-IN GOAL DETECTION:
          // Once a player dribbles the ball across the goal line into the pool without being stopped,
          // allow them to enter and immediately award the GOAL!
          const halfGoalW = this.northGoalRig.goalWidth / 2;
          if (this.state.phase === 'playing') {
            if (
              (this.ballPos.z < -16.86 || owner.pos.z < -16.92) &&
              Math.abs(this.ballPos.x) < halfGoalW - 0.1
            ) {
              this.ballOwner = null;
              this.ballPos.z = Math.min(this.ballPos.z, -17.35);
              this.ballVel.set(owner.vel.x * 0.35, 0.2, -3.5);
              this.handleGoalScored('player', -17.0);
              return;
            }
            if (
              (this.ballPos.z > 15.86 || owner.pos.z > 15.92) &&
              Math.abs(this.ballPos.x) < halfGoalW - 0.1
            ) {
              this.ballOwner = null;
              this.ballPos.z = Math.max(this.ballPos.z, 16.35);
              this.ballVel.set(owner.vel.x * 0.35, 0.2, 3.5);
              this.handleGoalScored('rival', 16.0);
              return;
            }
          }
        }
      }

    if (!this.ballOwner) {
      // Guided Teammate Pass Homing: ensures passes travel cleanly to the receiving teammate's feet and never fly into the goalpost!
      if (this.pendingPassTarget && this.pendingPassTimer > 0) {
        this.pendingPassTimer -= dt;
        const receiver = this.pendingPassTarget;
        if (receiver.fallTimer > 0) {
          this.pendingPassTarget = null;
          this.pendingPassTimer = 0;
        } else {
          _vec3A.subVectors(receiver.pos, this.ballPos);
          _vec3A.y = 0;
          const distToReceiver = _vec3A.length();

          if (distToReceiver < 1.05 || this.pendingPassTimer <= 0) {
            this.ballOwner = receiver;
            this.pendingPassTarget = null;
            this.pendingPassTimer = 0;
            this.ballPos.set(receiver.pos.x, 0.24, receiver.pos.z);
            this.ballVel.copy(receiver.vel);
            soundEngine.playKick(0.22);
            if (receiver.team === 'player' && !receiver.isUserControlled && receiver.role !== 'keeper') {
              this.switchActivePlayer(receiver.profileId, true);
            } else if (
              this.multiplayerRole !== 'none' &&
              receiver.team === 'rival' &&
              receiver !== this.p2Actor &&
              receiver.role !== 'keeper'
            ) {
              this.switchP2ActivePlayer(receiver.profileId, true);
            }
            this.updateActivePlayerVisuals();
            this.syncState({
              possessionTeam: receiver.team,
            });
          } else {
            _vec3A.normalize();
            const guideSpeed = 16.5;
            this.ballVel.x = _vec3A.x * guideSpeed;
            this.ballVel.z = _vec3A.z * guideSpeed;
          }
        }
      }

      if (!this.ballOwner) {
        this.ballVel.y -= 17.5 * dt;

        if (Math.abs(this.ballSpin) > 0.05 && this.ballPos.y > 0.26) {
          this.ballVel.x += this.ballSpin * dt * 2.2;
          this.ballSpin *= Math.pow(0.5, dt);
        }

        this.ballPos.x += this.ballVel.x * dt;
        this.ballPos.y += this.ballVel.y * dt;
        this.ballPos.z += this.ballVel.z * dt;

        // Prevent a pass from ever rolling past the goal line into the net
        if (this.pendingPassTarget) {
          this.ballPos.z = THREE.MathUtils.clamp(this.ballPos.z, -15.4, 14.8);
        }

        if (this.ballPos.y <= 0.24) {
          this.ballPos.y = 0.24;
          if (this.ballVel.y < -2.2) {
            this.ballVel.y = -this.ballVel.y * 0.54;
            soundEngine.playKick(Math.min(0.4, Math.abs(this.ballVel.y) * 0.05));
          } else {
            this.ballVel.y = 0;
          }
          const drag = Math.pow(0.24, dt);
          this.ballVel.x *= drag;
          this.ballVel.z *= drag;
        }

        this.ballMesh.rotation.x += this.ballVel.z * dt * 3.2;
        this.ballMesh.rotation.z -= this.ballVel.x * dt * 3.2;

        const halfW = this.northGoalRig.goalWidth / 2;
        const goalH = this.northGoalRig.goalHeight;
        const goalDepth = this.northGoalRig.goalDepth;

        // Check Both Goals (North Goal at z = -17.0, South Goal at z = +16.0)
        [
          { goalZ: -17.0, scoringTeam: 'player' as const, sign: -1 },
          { goalZ: 16.0, scoringTeam: 'rival' as const, sign: 1 },
        ].forEach(({ goalZ, scoringTeam, sign }) => {
          // Crossbar collision
          if (
            Math.abs(this.ballPos.z - goalZ) < 0.34 &&
            Math.abs(this.ballPos.x) <= halfW + 0.15 &&
            Math.abs(this.ballPos.y - goalH) < 0.28
          ) {
            this.ballVel.z = -sign * (Math.abs(this.ballVel.z) * 0.7 + 3.0);
            this.ballVel.y = Math.abs(this.ballVel.y) * 0.6 + 2.0;
            this.shakeIntensity = 0.28;
            soundEngine.playPostHit();
            this.recordImpactCue('post_hit', this.ballPos);
            this.spawnParticleBurst(this.ballPos, 14, [0xf8fafc, 0xfcd116], 3.5);
          }

          // Left & Right Goalposts
          [-halfW, halfW].forEach((postX) => {
            const distPost = Math.hypot(
              this.ballPos.x - postX,
              this.ballPos.z - goalZ
            );
            if (distPost < 0.34 && this.ballPos.y <= goalH + 0.1) {
              const nx = (this.ballPos.x - postX) / (distPost || 1);
              const nz = (this.ballPos.z - goalZ) / (distPost || 1);
              const speed = Math.hypot(this.ballVel.x, this.ballVel.z);
              this.ballVel.x = nx * Math.max(6, speed * 0.75);
              this.ballVel.z = nz * Math.max(6, speed * 0.75);
              this.shakeIntensity = 0.26;
              soundEngine.playPostHit();
              this.recordImpactCue('post_hit', this.ballPos);
              this.spawnParticleBurst(this.ballPos, 14, [0xf8fafc, 0xce1126], 3.2);
            }
          });

          // Inside Goal Net Detection
          const inDepth =
            sign === -1
              ? this.ballPos.z < goalZ - 0.04 &&
                this.ballPos.z > goalZ - goalDepth - 0.65
              : this.ballPos.z > goalZ + 0.04 &&
                this.ballPos.z < goalZ + goalDepth + 0.65;

          if (
            this.state.phase === 'playing' &&
            !this.pendingPassTarget &&
            inDepth &&
            Math.abs(this.ballPos.x) < halfW - 0.1 &&
            this.ballPos.y < goalH - 0.04
          ) {
            this.ballVel.multiplyScalar(0.25);
            this.handleGoalScored(scoringTeam, goalZ);
          }
        });

        // Concrete Street Gutter Rebounds
        if (Math.abs(this.ballPos.x) > 13.4) {
          this.ballPos.x = Math.sign(this.ballPos.x) * 13.4;
          this.ballVel.x = -this.ballVel.x * 0.68;
          soundEngine.playGutterBounce();
          this.spawnParticleBurst(this.ballPos, 8, [0x94a3b8, 0xb06835], 2.2);
        }
        if (this.ballPos.z < -18.8) {
          this.ballPos.z = -18.8;
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.65;
          soundEngine.playGutterBounce();
        }
        if (this.ballPos.z > 17.8) {
          this.ballPos.z = 17.8;
          this.ballVel.z = -Math.abs(this.ballVel.z) * 0.65;
          soundEngine.playGutterBounce();
        }

        // Physical Defender Shot-Blocking:
        // If there are opponent defenders standing in between the shooter and the goalpost,
        // fast shots traveling through their body corridor are physically blocked/deflected!
        const ballSpeedXZ = Math.hypot(this.ballVel.x, this.ballVel.z);
        if (
          !this.pendingPassTarget &&
          ballSpeedXZ > 9.5 &&
          this.ballPos.y < 1.78 &&
          this.ballPickupLockTimer <= 0.24
        ) {
          const shotMovingNorth = this.ballVel.z < -3.5;
          const shotMovingSouth = this.ballVel.z > 3.5;
          const defendingTeam = shotMovingNorth
            ? 'rival'
            : shotMovingSouth
            ? 'player'
            : null;

          if (defendingTeam) {
            for (const def of this.actors) {
              if (
                def.team !== defendingTeam ||
                def.role === 'keeper' ||
                def.fallTimer > 0
              ) {
                continue;
              }
              const d2D = Math.hypot(
                def.pos.x - this.ballPos.x,
                def.pos.z - this.ballPos.z
              );
              if (d2D < 0.88) {
                // Defender physically blocks the shot!
                const deflectSignZ = shotMovingNorth ? 1 : -1;
                const deflectSideX =
                  this.ballPos.x >= def.pos.x ? 1 : -1;
                this.ballVel.z = deflectSignZ * (4.8 + Math.random() * 2.5);
                this.ballVel.x = deflectSideX * (4.2 + Math.random() * 2.5);
                this.ballVel.y = 1.65;
                this.ballPickupLockTimer = 0.22;
                def.kickTimer = 0.3;
                this.shakeIntensity = 0.15;
                soundEngine.playKick(0.65);
                this.recordImpactCue('tackle', this.ballPos);
                this.spawnParticleBurst(
                  this.ballPos,
                  10,
                  [0xb06835, 0xf5d08a, 0xf8fafc],
                  2.6
                );
                this.syncState({
                  statusBannerText: `SHOT BLOCKED BY ${def.name.toUpperCase()}!`,
                  statusBannerType:
                    defendingTeam === 'player'
                      ? 'player_chance'
                      : 'rival_chance',
                });
                break;
              }
            }
          }
        }

        // Loose ball pickup by any standing outfield player
        if (this.ballPickupLockTimer <= 0 && this.ballPos.y < 1.18) {
          for (const a of this.actors) {
            if (a.role === 'keeper' || a.fallTimer > 0) continue;
            const d = a.pos.distanceTo(this.ballPos);
            if (d < 0.92 && a.tackleCooldown <= 0) {
              this.ballOwner = a;
              this.pendingPassTarget = null;
              this.pendingPassTimer = 0;
              soundEngine.playKick(0.25);
              if (a.team === 'player' && !a.isUserControlled) {
                this.switchActivePlayer(a.profileId, true);
              } else if (
                this.multiplayerRole !== 'none' &&
                a.team === 'rival' &&
                a !== this.p2Actor
              ) {
                this.switchP2ActivePlayer(a.profileId, true);
              }
              this.updateActivePlayerVisuals();
              this.syncState({
                possessionTeam: a.team,
              });
              break;
            }
          }
        }
      }
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);
    const shadowScale = Math.max(0.4, 1.0 - (this.ballPos.y - 0.24) * 0.14);
    this.ballShadow.scale.setScalar(shadowScale);

    for (let i = this.ballTrailPoints.length - 1; i > 0; i--) {
      this.ballTrailPoints[i].copy(this.ballTrailPoints[i - 1]);
    }
    this.ballTrailPoints[0].copy(this.ballPos);
    const trailPosAttr = this.ballTrailLine.geometry.attributes
      .position as THREE.BufferAttribute;
    if (trailPosAttr) {
      for (let i = 0; i < this.ballTrailPoints.length; i++) {
        const pt = this.ballTrailPoints[i];
        trailPosAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      trailPosAttr.needsUpdate = true;
    }
  }

  /**
   * Authentic Football Broadcast Live-Zoom & Multi-Camera Director:
   * - Captures the pitch like EA FC / FIFA / eFootball with a continuous Live Zoom (`currentLiveZoom`):
   *   - Zooms out smoothly during midfield build-up and long passes so all 5v5 teammates & passing lanes are clearly visible.
   *   - Zooms in dynamically as play enters either Penalty Box, during tight 1v1 tackle duels, or when charging a shot!
   * - Adapts automatically to mobile/tablet vs. desktop aspect ratios so the pitch stays framed cleanly.
   */
  private updateCamera(dt: number, elapsed: number) {
    const u =
      this.multiplayerRole === 'guest' && this.p2Actor
        ? this.p2Actor
        : this.userActor;
    let targetFov = 45;
    let targetRoll = 0;
    let posDamp = 6.8;
    let lookDamp = 8.8;
    let nextZoneLabel = this.state.activeCameraZone;

    // Aspect ratio compensation so portrait/mobile screens automatically zoom out slightly to show teammates
    const aspectBoost = Math.max(0, (1.35 - this.camera.aspect) * 3.2);

    // Symmetrical 2-Device Perspective:
    // - Player 1 ('host' or 'none') is at South (+Z) attacking the North Goal (z = -17.0), so camSideSign = +1 (camera behind South looking North).
    // - Player 2 ('guest') is at North (-Z) attacking the South Goal (z = +16.0), so camSideSign = -1 (camera behind North looking South, favoring P2's target goal!).
    const isGuestPerspective = this.multiplayerRole === 'guest';
    const camSideSign = isGuestPerspective ? -1 : 1;

    // 1. FULL-TIME VICTORY / TROPHY CUP CELEBRATION ORBIT CAM
    if (this.state.phase === 'victory' || this.state.phase === 'gameover') {
      const orbitAngle = elapsed * 0.55;
      _camTargetPos.set(
        Math.sin(orbitAngle) * 6.4,
        2.55 + Math.sin(elapsed * 1.5) * 0.25,
        Math.cos(orbitAngle) * 6.4 * camSideSign
      );
      _camLookAt.set(0, 1.15, 0);
      targetFov = 45;
      posDamp = 5.0;
      lookDamp = 7.0;
      nextZoneLabel = 'Champions Cup Cam';
    }
    // 2. GOAL SCORED INTERACTIVE CELEBRATION CAM (Low-angle FIFA/PES broadcast close-up highlighting human face & full-body moves)
    else if (this.state.phase === 'goal_scored') {
      const scorer = this.celebratingScorer || u;
      const sway = Math.sin(elapsed * 1.6) * 1.15 * camSideSign;
      _camTargetPos.set(
        scorer.pos.x + sway,
        1.85,
        THREE.MathUtils.clamp(scorer.pos.z + 4.05 * camSideSign, -19.5, 19.5)
      );
      _camLookAt.set(scorer.pos.x, 1.24, scorer.pos.z);
      targetFov = 44;
      posDamp = 6.8;
      lookDamp = 9.5;
      nextZoneLabel = 'Goal Celebration Cam';
    }
    // 3. ACTIVE GAMEPLAY LIVE-ZOOM FOOTBALL BROADCAST CAMERA (Each Device Favors the Goal It Scores In!)
    else {
      const headingX = -Math.sin(u.facingAngle);
      const headingZ = -Math.cos(u.facingAngle);
      const ballSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);

      // Smooth velocity & heading lead so the camera anticipates passes and sprints
      const rawLeadX =
        u.vel.x * 0.35 + headingX * 0.9 + this.ballVel.x * 0.18;
      const rawLeadZ =
        u.vel.z * 0.32 + headingZ * 1.0 + this.ballVel.z * 0.18;

      this.camVelLead.x = THREE.MathUtils.damp(
        this.camVelLead.x,
        rawLeadX,
        5.8,
        dt
      );
      this.camVelLead.z = THREE.MathUtils.damp(
        this.camVelLead.z,
        rawLeadZ,
        5.8,
        dt
      );

      // Centroid weighted between the ball (62%) and the controlled star (38%)
      const focusX = THREE.MathUtils.lerp(u.pos.x, this.ballPos.x, 0.62);
      const focusZ = THREE.MathUtils.lerp(u.pos.z, this.ballPos.z, 0.62);

      // Signed progress toward the goal this device is attacking (+ when deep in opponent's half)
      const attackingProgressZ = isGuestPerspective ? focusZ : -focusZ;

      // Compute continuous Live Zoom Factor (0.0 = Wide Tactical View -> 1.0 = Tight Penalty Box / Duel Zoom)
      const boxProximity = THREE.MathUtils.smoothstep(
        Math.abs(focusZ),
        4.5,
        14.0
      );
      const playerBallDist = u.pos.distanceTo(this.ballPos);
      const tightDuelBoost =
        playerBallDist < 2.2 && !this.ballOwner ? 0.18 : 0;
      const shotOrTackleBoost =
        (this.isChargingShot ? this.shotChargeValue * 0.28 : 0) +
        (u.tackleTimer > 0 ? 0.22 : 0);
      const longPassZoomOut =
        !this.ballOwner && ballSpeed > 9.5 ? -0.25 : 0;

      const targetLiveZoom = THREE.MathUtils.clamp(
        boxProximity * 0.68 +
          tightDuelBoost +
          shotOrTackleBoost +
          longPassZoomOut,
        0.0,
        1.0
      );

      this.currentLiveZoom = THREE.MathUtils.damp(
        this.currentLiveZoom,
        targetLiveZoom,
        4.2,
        dt
      );

      const preset = this.state.cameraPreset;

      if (preset === 'wide_pitch') {
        const zoomH = THREE.MathUtils.lerp(13.8, 10.6, this.currentLiveZoom) + aspectBoost * 0.9;
        const zoomZ = THREE.MathUtils.lerp(17.5, 13.8, this.currentLiveZoom) + aspectBoost * 1.1;
        _camTargetPos.set(
          focusX * 0.58 + this.camVelLead.x * 0.45,
          zoomH,
          focusZ * 0.52 + zoomZ * camSideSign
        );
        _camLookAt.set(
          focusX * 0.72 + this.camVelLead.x * 0.75,
          0.85,
          focusZ * 0.78 - 2.2 * camSideSign + this.camVelLead.z * 0.65
        );
        targetFov = THREE.MathUtils.lerp(46.5, 41.5, this.currentLiveZoom);
        nextZoneLabel = 'Wide';
      } else if (preset === 'goal_line') {
        const zoomH = THREE.MathUtils.lerp(6.4, 4.8, this.currentLiveZoom) + aspectBoost * 0.6;
        const zoomDist = THREE.MathUtils.lerp(10.2, 7.8, this.currentLiveZoom) + aspectBoost;
        _camTargetPos.set(
          focusX * 0.82 - this.camVelLead.x * 0.2,
          zoomH,
          u.pos.z + zoomDist * camSideSign
        );
        _camLookAt.set(
          focusX + this.camVelLead.x * 0.75,
          1.05,
          focusZ - 7.5 * camSideSign + this.camVelLead.z * 0.75
        );
        targetFov = THREE.MathUtils.lerp(50, 44, this.currentLiveZoom);
        nextZoneLabel = 'Pro';
      } else {
        // Default 'street_follow': Symmetrical Goal-Favoring Live-Zoom Camera!
        // Player 1's view favors the North Goal (-17.0); Player 2's view on their device favors the South Goal (+16.0)!
        const ownHalfBoost =
          attackingProgressZ < -4.0
            ? THREE.MathUtils.smoothstep(-attackingProgressZ, 4.0, 14.5)
            : 0;
        const camHeight =
          THREE.MathUtils.lerp(11.2, 7.3, this.currentLiveZoom) +
          ownHalfBoost * 1.45 +
          aspectBoost * 0.85;
        const camBackDist =
          THREE.MathUtils.lerp(13.8, 9.6, this.currentLiveZoom) +
          ownHalfBoost * 1.85 +
          aspectBoost * 1.1;

        const wingAngleOffset =
          Math.abs(focusX) > 5.5 ? Math.sign(focusX) * 1.15 : 0;

        const rawCamZ =
          focusZ * 0.78 + camBackDist * camSideSign - this.camVelLead.z * 0.2;
        const clampedCamZ = isGuestPerspective
          ? Math.max(-25.8, rawCamZ)
          : Math.min(25.8, rawCamZ);

        _camTargetPos.set(
          focusX * 0.68 + wingAngleOffset + this.camVelLead.x * 0.45,
          camHeight,
          clampedCamZ
        );

        const targetGoalZ = isGuestPerspective ? 15.2 : -15.8;
        const ownBoxLookZ = isGuestPerspective ? -11.2 : 11.2;

        const lookZ =
          attackingProgressZ > 6.5
            ? THREE.MathUtils.lerp(
                focusZ - 4.8 * camSideSign,
                targetGoalZ,
                0.48
              )
            : attackingProgressZ < -5.5
            ? THREE.MathUtils.lerp(
                focusZ - 2.2 * camSideSign,
                ownBoxLookZ,
                0.48
              )
            : focusZ - 4.2 * camSideSign + this.camVelLead.z * 0.85;

        _camLookAt.set(
          focusX * 0.62 + this.camVelLead.x * 0.85,
          0.95,
          lookZ
        );

        targetFov = THREE.MathUtils.lerp(47.0, 41.5, this.currentLiveZoom);
        nextZoneLabel = 'Broadcast';

        targetRoll = THREE.MathUtils.clamp(
          -this.camVelLead.x * 0.0035 * camSideSign,
          -0.016,
          0.016
        );
      }
    }

    if (nextZoneLabel !== this.state.activeCameraZone) {
      this.state.activeCameraZone = nextZoneLabel;
      this.onStateUpdate({ ...this.state });
    }

    // Smoothly damp camera position, lookAt target, FOV, and subtle banking roll
    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      _camTargetPos.x,
      posDamp,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      _camTargetPos.y,
      posDamp,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      _camTargetPos.z,
      posDamp,
      dt
    );

    this.currentLookAt.x = THREE.MathUtils.damp(
      this.currentLookAt.x,
      _camLookAt.x,
      lookDamp,
      dt
    );
    this.currentLookAt.y = THREE.MathUtils.damp(
      this.currentLookAt.y,
      _camLookAt.y,
      lookDamp,
      dt
    );
    this.currentLookAt.z = THREE.MathUtils.damp(
      this.currentLookAt.z,
      _camLookAt.z,
      lookDamp,
      dt
    );

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(
        this.camera.fov,
        targetFov,
        6.0,
        dt
      );
      this.camera.updateProjectionMatrix();
    }

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += Math.sin(elapsed * 55) * this.shakeIntensity;
      this.camera.position.y +=
        Math.cos(elapsed * 62) * this.shakeIntensity * 0.7;
      this.shakeIntensity *= Math.pow(0.04, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.currentLookAt);
    this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, 6.0, dt);
    this.camera.rotation.z += this.currentRoll;
  }

  private animateFlagsAndEnvironment(elapsed: number) {
    // Rotate the 3D Trophy Cup on the sideline pedestal so it gleams in the sun
    if (this.trophyPedestal) {
      this.trophyPedestal.cupGroup.rotation.y = elapsed * 1.4;
      this.trophyPedestal.cupGroup.position.y =
        0.95 + Math.sin(elapsed * 3.0) * 0.03;
    }

    [
      this.northGoalRig.leftFlagMesh,
      this.northGoalRig.rightFlagMesh,
      this.southGoalRig.leftFlagMesh,
      this.southGoalRig.rightFlagMesh,
    ].forEach((flagMesh, idx) => {
      const posAttr = flagMesh.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const normalizedX = (x + 0.725) / 1.45;
        const wave =
          Math.sin(elapsed * 6.5 - normalizedX * 4.5 + idx) *
          0.14 *
          normalizedX;
        posAttr.setZ(i, wave);
      }
      posAttr.needsUpdate = true;
    });

    this.palmCanopies.forEach((canopy, idx) => {
      canopy.rotation.z = Math.sin(elapsed * 1.6 + idx) * 0.045;
    });

    const excitement =
      this.state.phase === 'goal_scored' || this.state.phase === 'victory'
        ? 3.4
        : 1.0;
    for (const fan of this.crowdFans) {
      const bounce = Math.abs(
        Math.sin(elapsed * 4.5 * excitement + fan.phase)
      );
      fan.group.position.y = fan.baseY + bounce * 0.14 * excitement;
      if (fan.flagPole) {
        fan.flagPole.rotation.z =
          Math.sin(elapsed * 6.0 * excitement + fan.phase) * 0.35;
      }
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (p.life > 0) {
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
        } else {
          p.vel.y -= 9.8 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 6;
          p.mesh.rotation.y += dt * 5;
          const mat = p.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, p.life / p.maxLife);
        }
      }
    }
  }

  private afterDraw = (cb: () => void) => {
    if (this.isDisposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync
      ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      : null;
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  };

  private tick = () => {
    if (this.isDisposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
    } else {
      this.updateSimulation(dt, elapsed);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private startLoop() {
    this.clock.start();
    this.tick();
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
