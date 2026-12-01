import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createBunkerRoofTexture,
  createBunkerWallTexture,
  createCityFloorTexture,
  createContactShadowTexture,
  createCorrugatedMetalTexture,
  createForestFloorTexture,
  createLakersCourtTexture,
  createLakersJerseyTexture,
  createMilitaryFloorTexture,
  createSkyscraperTexture,
  createSpongeTexture,
} from './textures';
import {
  createAttackHeliRig,
  createBaseWallSegment,
  createCommercialPlazaGroup,
  createExuBolinhaRig,
  createForestFallenLogGroup,
  createForestWolfRig,
  createFuelDepotGroup,
  createGuardTowerGroup,
  createHunterRig,
  createJetRig,
  createLakersCrowRig,
  createLootCrateGroup,
  createMechaWalkerRig,
  createMilitaryBarracksGroup,
  createMilitaryCommandHQ,
  createMilitaryHangarGroup,
  createMilitaryHelicopterGroup,
  createMilitaryTruckGroup,
  createMushroomImpRig,
  createPapaPauRig,
  createPineTreeGroup,
  createSkyscraperGroup,
  createSpongeRig,
  createStadiumStandGroup,
  createTankRig,
  createTwinBridgeTowersGroup,
  HunterType,
  PapaPauRig,
} from './models';
import { AdminSyncPayload, MultiplayerClient } from './net';
import {
  AdminMpAction,
  AdminRoomSettings,
  FloatingLabel,
  GameMode,
  GamePhase,
  GameStatus,
  HudSnapshot,
  ITEM_CATALOG,
  InventorySlot,
  ItemId,
  NetKillFeedEntry,
  NetLootState,
  NetPlayerState,
  NetProjectileEvent,
  PhaseBannerInfo,
  RemoteTagLabel,
  STAGES,
  WEAPONS,
} from './types';

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Playable half-extent: [-140, +140] -> 280x280 units (1 unit = 10px from 2D original)
const HALF_WORLD = 140;

// Pre-allocated math helpers (zero per-frame GC)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5);
const _intersectPt = new THREE.Vector3();

interface BuildingEntity {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  trunkRadius: number;
  demolished: boolean;
  mesh: THREE.Group;
  rubbleMesh: THREE.Mesh | null;
  radar: THREE.Group | null;
}

interface SpongeEntity {
  x: number;
  z: number;
  vx: number;
  vz: number;
  kind: 'sponge' | 'wolf' | 'mushroom_imp';
  radius: number;
  wanderTimer: number;
  panicked: boolean;
  animPhase: number;
  mesh: THREE.Group;
}

interface HunterEntity {
  x: number;
  z: number;
  vx: number;
  vz: number;
  type: HunterType;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  shootTimer: number;
  stunTimer: number;
  hitFlash: number;
  mesh: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseColorHex: number;
  rotorGroup?: THREE.Group;
}

interface VehicleEntity {
  x: number;
  z: number;
  vx: number;
  vz: number;
  type: 'tank' | 'jet' | 'attack_heli' | 'mecha';
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  angle: number;
  shootTimer: number;
  hitFlash: number;
  mesh: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseColorHex: number;
  rotor?: THREE.Group;
}

interface BossEntity {
  x: number;
  z: number;
  vx: number;
  vz: number;
  tier: string;
  isExuBolinha: boolean;
  isLakersCrow: boolean;
  name: string;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  rewardMeters: number;
  attackTimer: number;
  chargeTimer: number;
  animPhase: number;
  hitFlash: number;
  mesh: THREE.Group;
  wingLeft?: THREE.Group;
  wingRight?: THREE.Group;
  basketball?: THREE.Mesh;
  caneGroup?: THREE.Group;
  auraRing?: THREE.Mesh;
  flashMat: THREE.MeshStandardMaterial;
  baseColorHex: number;
}

interface BulletEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  explosive: boolean;
  radius: number;
  life: number;
  isBossShot?: boolean;
  mesh: THREE.Mesh;
}

interface LootEntity {
  x: number;
  z: number;
  itemId: ItemId;
  bobPhase: number;
  mesh: THREE.Group;
}

interface ParticleEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface WorldFloatingText {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface RemotePlayerActor {
  id: string;
  state: NetPlayerState;
  rig: PapaPauRig;
  ring: THREE.Mesh;
  x: number;
  z: number;
  rotY: number;
  walkCycle: number;
  lastChompSentAt: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLabelsUpdate: (labels: FloatingLabel[]) => void;
  onRemoteTagsUpdate?: (tags: RemoteTagLabel[]) => void;
  onPhaseBanner: (banner: PhaseBannerInfo | null) => void;
}

export class PapaPau3DEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private isSoftwareGl = false;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private playerLight: THREE.PointLight;
  private moonMesh: THREE.Mesh;

  private floorMesh: THREE.Mesh;
  private outerGroundMesh: THREE.Mesh;
  private courtMesh: THREE.Mesh;
  private perimeterGroup: THREE.Group;
  private fireflyPoints: THREE.Points;
  private fireflyBasePos: Float32Array;

  // Textures
  private shadowTex: THREE.CanvasTexture;
  private forestFloorTex: THREE.CanvasTexture;
  private militaryFloorTex: THREE.CanvasTexture;
  private corrugatedTex: THREE.CanvasTexture;
  private bunkerWallTex: THREE.CanvasTexture;
  private cityFloorTex: THREE.CanvasTexture;
  private bunkerRoofTex: THREE.CanvasTexture;
  private skyscraperTextures: THREE.CanvasTexture[] = [];
  private jerseyTex: THREE.CanvasTexture;
  private spongeTex: THREE.CanvasTexture;
  private courtTex: THREE.CanvasTexture;

  // Dynamic Groups & animated base props
  private worldPropsGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private baseRotors: { mainRotor: THREE.Group; tailRotor: THREE.Group }[] = [];
  private baseSpotlights: THREE.Group[] = [];

  private playerRig: PapaPauRig;
  private vortexRingMesh: THREE.Mesh;
  private screamRingMesh: THREE.Mesh;
  private orbitalBeamMesh: THREE.Mesh;
  private aimReticleMesh: THREE.Mesh;

  // Simulation state
  private status: GameStatus = 'MENU';
  private phase: GamePhase = 1;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private screenShake = 0;
  private hitstopTimer = 0;
  private hudEmitTimer = 0;
  private labelIdSeq = 1;
  private bannerTimeout: number | null = null;

  private cameraMode: 'chase' | 'tactical' = 'chase';
  private camPos = new THREE.Vector3(0, 18, 22);
  private camLook = new THREE.Vector3(0, 1.5, 0);

  private adminGodMode = false;
  private adminSpeedBoost = false;
  private adminUsedThisRun = false;
  private adminKey = '';

  // Player state
  private player = {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    facingAngle: 0,
    aimAngle: 0,
    meters: 1.0,
    hp: 100,
    maxHp: 100,
    eaten: 0,
    kills: 0,
    phase2Goal: 35,
    weaponIndex: 0,
    fireCooldown: 0,
    walkCycle: 0,
    biteTimer: 0,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    skills: {
      vortex: { cd: 0, maxCd: 8.5, active: 0, duration: 3.2, unlockMeters: 3.0 },
      scream: { cd: 0, maxCd: 10.5, waveRadius: 0, unlockMeters: 8.0 },
      fury: { cd: 0, maxCd: 14.0, active: 0, duration: 4.8, unlockMeters: 20.0 },
      surge: { cd: 0, maxCd: 7.0, active: 0, duration: 0.65, angle: 0, swallowed: 0, unlockMeters: 45.0 },
      bulletStorm: { cd: 0, maxCd: 9.0, active: 0, duration: 3.5 },
      grenadeRing: { cd: 0, maxCd: 8.0 },
      energyShield: { cd: 0, maxCd: 12.0, active: 0, duration: 4.0 },
      orbitalStrike: { cd: 0, maxCd: 13.5, x: 0, z: 0, timer: 0 },
    },
  };

  private inventory: InventorySlot[] = [];
  private equippedRelic: ItemId | null = null;
  private furyMultiplier = 1.0;
  private demolishedCount = 0;

  private buildings: BuildingEntity[] = [];
  private sponges: SpongeEntity[] = [];
  private hunters: HunterEntity[] = [];
  private vehicles: VehicleEntity[] = [];
  private boss: BossEntity | null = null;
  private bossSpawned = false;
  private bossDefeated = false;
  private phase1BossMilestones = [25, 50, 75];
  private spawnedPhase1Bosses: Record<number, boolean> = {};
  private phase2BossStage = 0;

  private enemyBullets: BulletEntity[] = [];
  private playerBullets: BulletEntity[] = [];
  private remoteBullets: BulletEntity[] = [];
  private lootDrops: (LootEntity & { netId?: string; lastClaimAt?: number })[] = [];
  private particles: ParticleEntity[] = [];
  private floatingTexts: WorldFloatingText[] = [];

  // Multiplayer state
  private gameMode: GameMode = 'solo';
  private net: MultiplayerClient;
  private netConnected = false;
  private netConnecting = false;
  private netRoomCode = 'ARENA1';
  private netPlayerId: string | null = null;
  private netWorldSeed = 1337;
  private netLeaderboard: NetPlayerState[] = [];
  private netKillFeed: NetKillFeedEntry[] = [];
  private netAlive = true;
  private netRespawnTimer = 0;
  private netEliminatedBy: string | null = null;
  private netError: string | null = null;
  private netPvpEnabled = true;
  private netDamageMult = 1;
  private netSyncTimer = 0;
  private remotePlayers = new Map<string, RemotePlayerActor>();

  // Shared projectile/particle geometries
  private bulletGeo = new THREE.SphereGeometry(0.45, 8, 8);
  private particleGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
  private rubbleGeo = new THREE.DodecahedronGeometry(3.2, 0);
  private rubbleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

  // Input state
  private keys: Record<string, boolean> = {};
  private pointerDown = false;
  private pointerActive = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private touchMove = { active: false, dx: 0, dy: 0, firing: false };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    // Detect software WebGL cleanly
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1b);
    this.scene.fog = new THREE.FogExp2(0x070d1b, 0.0085);

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.5, 520);
    this.camera.position.copy(this.camPos);

    // Studio/IBL environment reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Procedural Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    this.forestFloorTex = createForestFloorTexture(maxAniso);
    this.militaryFloorTex = createMilitaryFloorTexture(maxAniso);
    this.corrugatedTex = createCorrugatedMetalTexture(maxAniso);
    this.bunkerWallTex = createBunkerWallTexture(maxAniso);
    this.cityFloorTex = createCityFloorTexture(maxAniso);
    this.bunkerRoofTex = createBunkerRoofTexture(maxAniso);
    this.skyscraperTextures = [
      createSkyscraperTexture(maxAniso, '#fde047'),
      createSkyscraperTexture(maxAniso, '#38bdf8'),
      createSkyscraperTexture(maxAniso, '#c084fc'),
    ];
    this.jerseyTex = createLakersJerseyTexture(maxAniso);
    this.spongeTex = createSpongeTexture(maxAniso);
    this.courtTex = createLakersCourtTexture(maxAniso);

    // 3-Point Moonlit Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x0f1f14, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xc7d2fe, 1.8);
    this.keyLight.position.set(45, 78, 35);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    const d = 65;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 210;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x34d399, 0.55);
    this.rimLight.position.set(-55, 30, -45);
    this.scene.add(this.rimLight);

    this.playerLight = new THREE.PointLight(0xa3e635, 3.2, 42, 1.3);
    this.playerLight.position.set(0, 8, 0);
    this.scene.add(this.playerLight);

    // Full Moon in night sky
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(14, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false }),
    );
    this.moonMesh.position.set(140, 145, -180);
    this.scene.add(this.moonMesh);

    // Outer seamless terrain (avoids indoor box in void)
    this.outerGroundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(660, 660),
      new THREE.MeshStandardMaterial({ color: 0x081016, roughness: 0.96 }),
    );
    this.outerGroundMesh.rotation.x = -Math.PI / 2;
    this.outerGroundMesh.position.y = -0.04;
    this.outerGroundMesh.receiveShadow = true;
    this.scene.add(this.outerGroundMesh);

    // Playable terrain plane
    this.floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_WORLD * 2, HALF_WORLD * 2),
      new THREE.MeshStandardMaterial({
        map: this.forestFloorTex,
        roughness: 0.9,
        metalness: 0.04,
      }),
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Lakers Arena Court (Phase 3 centerpiece)
    this.courtMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 18),
      new THREE.MeshStandardMaterial({
        map: this.courtTex,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    this.courtMesh.rotation.x = -Math.PI / 2;
    this.courtMesh.position.y = 0.03;
    this.courtMesh.visible = false;
    this.scene.add(this.courtMesh);

    // Natural perimeter mountain rocks & dense outer pine grove
    this.perimeterGroup = new THREE.Group();
    this.buildNaturalPerimeter();
    this.scene.add(this.perimeterGroup);

    // 3D Fireflies Point Cloud
    const ffCount = 160;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * (HALF_WORLD * 2.1);
      ffPos[i * 3 + 1] = 1.2 + Math.random() * 8.5;
      ffPos[i * 3 + 2] = (Math.random() - 0.5) * (HALF_WORLD * 2.1);
    }
    this.fireflyBasePos = ffPos.slice();
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflyPoints = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        color: 0xd9f99d,
        size: 0.75,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
      }),
    );
    this.scene.add(this.fireflyPoints);

    this.scene.add(this.worldPropsGroup, this.actorsGroup, this.fxGroup);

    // Hero Rig + Skill FX meshes
    this.playerRig = createPapaPauRig(this.shadowTex);
    this.actorsGroup.add(this.playerRig.group);

    this.vortexRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 16, 36),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.vortexRingMesh.rotation.x = -Math.PI / 2;
    this.vortexRingMesh.position.y = 0.12;
    this.vortexRingMesh.visible = false;
    this.fxGroup.add(this.vortexRingMesh);

    this.screamRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.35, 40),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.screamRingMesh.rotation.x = -Math.PI / 2;
    this.screamRingMesh.position.y = 0.25;
    this.screamRingMesh.visible = false;
    this.fxGroup.add(this.screamRingMesh);

    this.orbitalBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 14, 90, 20),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    this.orbitalBeamMesh.visible = false;
    this.fxGroup.add(this.orbitalBeamMesh);

    this.aimReticleMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.aimReticleMesh.rotation.x = -Math.PI / 2;
    this.aimReticleMesh.position.y = 0.15;
    this.aimReticleMesh.visible = false;
    this.fxGroup.add(this.aimReticleMesh);

    this.net = new MultiplayerClient({
      onJoined: (data) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netPlayerId = data.playerId;
        this.netRoomCode = data.roomCode;
        this.netWorldSeed = data.worldSeed;
        this.netConnected = true;
        this.netConnecting = false;
        this.netError = null;
        this.netAlive = true;
        this.netRespawnTimer = 0;
        this.netEliminatedBy = null;
        this.netKillFeed = [];
        this.netPvpEnabled = data.settings?.pvpEnabled ?? true;
        this.netDamageMult = data.settings?.damageMult ?? 1;

        this.resetRunValues();
        this.player.x = data.spawn.x;
        this.player.z = data.spawn.z;
        this.playerRig.group.position.set(data.spawn.x, 0, data.spawn.z);
        this.playerRig.group.visible = true;
        this.playerRig.weaponMount.visible = false;
        this.aimReticleMesh.visible = false;
        this.syncPlayerScale();

        this.buildWorldMap(1, data.worldSeed);
        this.spawnInitialActors(true);
        this.reconcileRemotePlayers(data.players);
        this.syncServerLoots(data.loots);
        this.netLeaderboard = [...data.players].sort(
          (a, b) => b.meters - a.meters || b.kills - a.kills,
        );

        this.status = 'PLAYING';
        this.showBanner(
          `ARENA ONLINE: SALA ${data.roomCode}`,
          'DEVORE PRESAS E RIVAIS MENORES PARA CRESCER E DOMINAR O PLACAR!',
          1,
          3000,
        );
        this.emitHudSnapshot();
      },
      onState: (players, loots, settings?: AdminRoomSettings) => {
        if (this.gameMode !== 'multiplayer' || this.status !== 'PLAYING') return;
        if (settings) {
          this.netPvpEnabled = settings.pvpEnabled;
          this.netDamageMult = settings.damageMult;
        }
        this.reconcileRemotePlayers(players);
        this.syncServerLoots(loots);
        this.netLeaderboard = [...players].sort(
          (a, b) => b.meters - a.meters || b.kills - a.kills,
        );
        const self = players.find((p) => p.id === this.netPlayerId);
        if (self) {
          this.player.kills = self.kills;
          if (this.netAlive && self.alive) {
            if (self.hp < this.player.hp) {
              this.player.hp = self.hp;
            } else if (self.hp > this.player.hp + 1) {
              this.player.hp = self.hp;
            }
            if (self.phase === 1 && self.meters > this.player.meters + 0.15) {
              this.player.meters = self.meters;
              this.syncPlayerScale();
              if (this.player.meters >= 100 && this.phase === 1) {
                this.startPhase2();
              }
            }
          }
        }
      },
      onProjectile: (proj: NetProjectileEvent) => {
        if (this.gameMode !== 'multiplayer' || this.status !== 'PLAYING') return;
        this.spawnProjectile(
          this.remoteBullets,
          proj.x,
          proj.y,
          proj.z,
          proj.vx,
          proj.vy,
          proj.vz,
          proj.damage,
          proj.colorHex,
          proj.explosive,
          proj.radius,
          proj.life,
        );
      },
      onDamaged: (hp, damage, byName) => {
        if (this.gameMode !== 'multiplayer' || !this.netAlive) return;
        this.player.hp = hp;
        this.screenShake = Math.max(this.screenShake, 0.95);
        this.sound.playHit();
        this.createParticles(this.player.x, 2, this.player.z, 0xef4444, 10, 16);
        this.addFloatingText(this.player.x, 7, this.player.z, `-${damage} (${byName})`, '#f87171');
        this.emitHudSnapshot();
      },
      onBlocked: (x, z, reason?: string) => {
        const color = reason === 'truce' ? 0x38bdf8 : reason === 'god' ? 0xfacc15 : 0x38bdf8;
        const label = reason === 'truce' ? 'TRÉGUA!' : reason === 'god' ? 'MODO DEUS!' : 'ESCUDO!';
        this.createParticles(x, 2, z, color, 12, 16);
        this.addFloatingText(x, 6, z, label, reason === 'god' ? '#fde047' : '#38bdf8');
      },
      onEliminated: (victimId, victimName, killerId, killerName, killerMeters) => {
        if (this.gameMode !== 'multiplayer') return;
        if (victimId === this.netPlayerId) {
          this.netAlive = false;
          this.netRespawnTimer = 3.5;
          this.netEliminatedBy = killerName;
          this.player.hp = 0;
          this.playerRig.group.visible = false;
          this.aimReticleMesh.visible = false;
          this.pointerDown = false;
          this.createParticles(this.player.x, 2, this.player.z, 0xef4444, 26, 24);
          this.sound.playHit();
          this.emitHudSnapshot();
        } else if (killerId === this.netPlayerId) {
          this.sound.playMilestone();
          this.screenShake = 1.1;
          this.addFloatingText(this.player.x, 8, this.player.z, `ELIMINOU ${victimName}!`, '#fde047');
          if (this.phase === 1 && killerMeters > this.player.meters) {
            this.player.meters = killerMeters;
            this.syncPlayerScale();
            if (this.player.meters >= 100) this.startPhase2();
          }
          this.emitHudSnapshot();
        }
      },
      onRespawned: (x, z, meters, hp) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netAlive = true;
        this.netRespawnTimer = 0;
        this.netEliminatedBy = null;
        this.player.x = x;
        this.player.z = z;
        this.player.vx = 0;
        this.player.vz = 0;
        this.player.meters = meters;
        this.player.hp = hp;
        this.player.invulnTimer = 1.5;
        this.playerRig.group.position.set(x, 0, z);
        this.playerRig.group.visible = true;
        this.aimReticleMesh.visible = this.phase === 2 || this.phase === 3;
        this.syncPlayerScale();
        this.createParticles(x, 2, z, 0x34d399, 20, 18);
        this.addFloatingText(x, 7, z, 'RENASCIDO!', '#34d399');
        this.emitHudSnapshot();
      },
      onLootGranted: (itemId, x, z) => {
        if (this.addItemToInventory(itemId, 1)) {
          const def = ITEM_CATALOG[itemId];
          this.sound.playMilestone();
          this.createParticles(x, 1.5, z, 0xfbbf24, 12, 14);
          this.addFloatingText(x, 5, z, `+1 ${def.name}!`, '#fde047');
        }
      },
      onSkillFx: (playerId, slot, x, z, tx, tz, colorHex) => {
        if (playerId === this.netPlayerId) return;
        this.createParticles(x, 2.2, z, colorHex, 18, 22);
        if (slot === 's4') {
          this.createParticles(tx, 3.0, tz, 0xfacc15, 22, 26);
        }
      },
      onAdminAnnounce: (title, text) => {
        this.sound.playMilestone();
        this.screenShake = Math.max(this.screenShake, 0.8);
        this.showBanner(title, text, this.phase, 3400);
      },
      onAdminSync: (sync: AdminSyncPayload) => {
        if (this.gameMode !== 'multiplayer') return;
        if (typeof sync.godMode === 'boolean') {
          this.adminGodMode = sync.godMode;
        }
        if (typeof sync.x === 'number' && typeof sync.z === 'number') {
          this.player.x = sync.x;
          this.player.z = sync.z;
          this.playerRig.group.position.set(sync.x, 0, sync.z);
          this.createParticles(sync.x, 2.5, sync.z, 0xc084fc, 18, 20);
        }
        if (typeof sync.phase === 'number') {
          if (sync.phase === 3 && this.phase !== 3) {
            this.startPhase3();
          } else if (sync.phase === 2 && this.phase !== 2) {
            this.startPhase2();
          } else if (sync.phase === 1 && this.phase !== 1) {
            this.phase = 1;
            this.buildWorldMap(1, this.netWorldSeed);
            this.spawnInitialActors(true);
            this.playerRig.weaponMount.visible = false;
            this.aimReticleMesh.visible = false;
          }
        }
        if (typeof sync.meters === 'number') {
          this.player.meters = sync.meters;
          this.syncPlayerScale();
        }
        if (typeof sync.hp === 'number') {
          this.player.hp = sync.hp;
          if (sync.hp > 0 && !this.netAlive) {
            this.netAlive = true;
            this.netRespawnTimer = 0;
            this.netEliminatedBy = null;
            this.playerRig.group.visible = true;
          }
        }
        if (sync.resetCooldowns) {
          Object.values(this.player.skills).forEach((s) => {
            s.cd = 0;
          });
          this.addFloatingText(this.player.x, 8, this.player.z, 'PODERES RECARREGADOS!', '#34d399');
        }
        this.sound.playMilestone();
        this.emitHudSnapshot();
      },
      onRoomReset: (data) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netWorldSeed = data.worldSeed;
        this.netPvpEnabled = data.settings.pvpEnabled;
        this.netDamageMult = data.settings.damageMult;
        this.netAlive = true;
        this.netRespawnTimer = 0;
        this.netEliminatedBy = null;
        this.resetRunValues();
        const self = data.players.find((p) => p.id === this.netPlayerId);
        if (self) {
          this.player.x = self.x;
          this.player.z = self.z;
          this.playerRig.group.position.set(self.x, 0, self.z);
        }
        this.playerRig.group.visible = true;
        this.playerRig.weaponMount.visible = false;
        this.aimReticleMesh.visible = false;
        this.syncPlayerScale();
        this.buildWorldMap(1, data.worldSeed);
        this.spawnInitialActors(true);
        this.reconcileRemotePlayers(data.players);
        this.syncServerLoots(data.loots);
        this.sound.playMilestone();
        this.showBanner('ARENA REINICIADA!', 'NOVA FLORESTA GERADA PELO ADMIN — BOA CAÇADA!', 1, 3200);
        this.emitHudSnapshot();
      },
      onFeed: (id, text, color) => {
        this.netKillFeed = [{ id, text, color }, ...this.netKillFeed].slice(0, 5);
        this.emitHudSnapshot();
      },
      onError: (message) => {
        this.netError = message;
        this.netConnecting = false;
        this.emitHudSnapshot();
      },
      onConnectionChange: (connected, connecting) => {
        this.netConnected = connected;
        this.netConnecting = connecting;
        this.emitHudSnapshot();
      },
    });

    // Build initial menu scene
    this.buildWorldMap(1);
    this.spawnInitialActors();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHudSnapshot();
    this.scheduleNextFrame();
  }

  private buildNaturalPerimeter(): void {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 });
    const rockGeo = new THREE.DodecahedronGeometry(6.5, 1);

    // Dense two-ring outer forest & rocky outcrops framing the playable map
    const treeCount = 176;
    const dummy = new THREE.Object3D();
    const trunkGeo = new THREE.CylinderGeometry(0.65, 1.05, 7, 7);
    const crownGeo = new THREE.ConeGeometry(5.2, 15, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x231712, roughness: 0.92 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x112b1e, roughness: 0.85 });

    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const instCrowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);

    for (let i = 0; i < treeCount; i++) {
      const side = i % 4;
      const ringDepth = (Math.floor(i / 4) % 2) * 14;
      const t = ((i / treeCount) * 2 - 1) * (HALF_WORLD + 28);
      const jitter = (Math.random() - 0.5) * 12;
      let px = 0;
      let pz = 0;
      if (side === 0) {
        px = t;
        pz = -HALF_WORLD - 9 - ringDepth - Math.random() * 14;
      } else if (side === 1) {
        px = t;
        pz = HALF_WORLD + 9 + ringDepth + Math.random() * 14;
      } else if (side === 2) {
        px = -HALF_WORLD - 9 - ringDepth - Math.random() * 14;
        pz = t;
      } else {
        px = HALF_WORLD + 9 + ringDepth + Math.random() * 14;
        pz = t;
      }
      px += jitter;
      pz += jitter;

      const s = 0.95 + Math.random() * 0.75;
      dummy.position.set(px, 3.5 * s, pz);
      dummy.scale.set(s, s, s);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();
      instTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 11.2 * s, pz);
      dummy.updateMatrix();
      instCrowns.setMatrixAt(i, dummy.matrix);
      instCrowns.setColorAt(
        i,
        new THREE.Color().setHSL(0.41, 0.4, 0.1 + Math.random() * 0.08),
      );

      if (i % 5 === 0) {
        const rock = new THREE.Mesh(rockGeo, rockMat);
        rock.position.set(px * 0.97, 2.2, pz * 0.97);
        rock.scale.set(1.2 + Math.random(), 0.7 + Math.random() * 0.7, 1.2 + Math.random());
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        this.perimeterGroup.add(rock);
      }
    }

    instTrunks.instanceMatrix.needsUpdate = true;
    instCrowns.instanceMatrix.needsUpdate = true;
    if (instCrowns.instanceColor) instCrowns.instanceColor.needsUpdate = true;
    instTrunks.computeBoundingSphere();
    instCrowns.computeBoundingSphere();
    this.perimeterGroup.add(instTrunks, instCrowns);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private buildWorldMap(targetPhase: GamePhase, seed?: number): void {
    this.clearGroup(this.worldPropsGroup);
    this.buildings = [];
    this.baseRotors = [];
    this.baseSpotlights = [];

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;

    if (targetPhase === 1) {
      this.scene.background = new THREE.Color(0x070d1b);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x070d1b);
      (this.scene.fog as THREE.FogExp2).density = 0.0102;
      this.hemiLight.color.setHex(0x60a5fa);
      this.hemiLight.groundColor.setHex(0x0f1f14);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xc7d2fe);
      this.keyLight.intensity = 1.8;
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      this.courtMesh.visible = false;
      floorMat.map = this.forestFloorTex;
      floorMat.needsUpdate = true;

      this.buildDenseForestMap(seed);
    } else if (targetPhase === 2) {
      this.scene.background = new THREE.Color(0x131712);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x131712);
      (this.scene.fog as THREE.FogExp2).density = 0.0062;
      this.hemiLight.color.setHex(0xd9f99d);
      this.hemiLight.groundColor.setHex(0x1f241d);
      this.hemiLight.intensity = 0.98;
      this.keyLight.color.setHex(0xfef08a);
      this.keyLight.intensity = 2.0;
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = false;
      this.courtMesh.visible = false;
      floorMat.map = this.militaryFloorTex;
      floorMat.needsUpdate = true;

      this.buildMilitaryBaseMap();
    } else {
      this.scene.background = new THREE.Color(0x080c17);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x080c17);
      (this.scene.fog as THREE.FogExp2).density = 0.0045;
      this.hemiLight.color.setHex(0x818cf8);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.setHex(0xfde68a);
      this.keyLight.intensity = 2.0;
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = false;
      this.courtMesh.visible = true;
      floorMat.map = this.cityFloorTex;
      floorMat.needsUpdate = true;

      this.buildMetropolisMap();
    }
  }

  private buildDenseForestMap(seed?: number): void {
    const rand = seed !== undefined ? createSeededRng(seed) : Math.random;
    // Organic dense pine forest (~156 trees) keeping central grove open
    let placed = 0;
    let attempts = 0;
    while (placed < 156 && attempts < 1400) {
      attempts++;
      const tx = (rand() - 0.5) * (HALF_WORLD * 1.9);
      const tz = (rand() - 0.5) * (HALF_WORLD * 1.9);
      if (Math.hypot(tx, tz) < 21) continue;

      let tooClose = false;
      for (const b of this.buildings) {
        if (Math.hypot(tx - b.x, tz - b.z) < 9.5) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const tree = createPineTreeGroup(placed);
      const sc = 0.85 + rand() * 0.65;
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      tree.rotation.y = rand() * Math.PI * 2;
      this.worldPropsGroup.add(tree);

      this.buildings.push({
        x: tx,
        z: tz,
        w: 3.5,
        d: 3.5,
        h: 16 * sc,
        trunkRadius: 1.7 * sc,
        demolished: false,
        mesh: tree,
        rubbleMesh: null,
        radar: null,
      });
      placed++;
    }

    // Instanced forest bushes & ferns for lush undergrowth (non-blocking ground cover)
    const bushCount = 380;
    const bushGeo = new THREE.IcosahedronGeometry(1.1, 1);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x163826, roughness: 0.9 });
    const instBushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < bushCount; i++) {
      let bx = 0;
      let bz = 0;
      do {
        bx = (rand() - 0.5) * (HALF_WORLD * 1.92);
        bz = (rand() - 0.5) * (HALF_WORLD * 1.92);
      } while (Math.hypot(bx, bz) < 13);

      const sx = 0.8 + rand() * 1.3;
      const sy = 0.55 + rand() * 0.65;
      const sz = 0.8 + rand() * 1.3;
      dummy.position.set(bx, 0.45 * sy, bz);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.updateMatrix();
      instBushes.setMatrixAt(i, dummy.matrix);
      instBushes.setColorAt(
        i,
        new THREE.Color().setHSL(0.37 + rand() * 0.06, 0.42, 0.14 + rand() * 0.1),
      );
    }
    instBushes.instanceMatrix.needsUpdate = true;
    if (instBushes.instanceColor) instBushes.instanceColor.needsUpdate = true;
    instBushes.computeBoundingSphere();
    this.worldPropsGroup.add(instBushes);

    // Instanced mossy boulders
    const rockCount = 120;
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.94 });
    const instRocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      let rx = 0;
      let rz = 0;
      do {
        rx = (rand() - 0.5) * (HALF_WORLD * 1.88);
        rz = (rand() - 0.5) * (HALF_WORLD * 1.88);
      } while (Math.hypot(rx, rz) < 15);
      dummy.position.set(rx, 0.4, rz);
      dummy.scale.set(0.9 + rand() * 1.1, 0.5 + rand() * 0.5, 0.9 + rand() * 1.1);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.updateMatrix();
      instRocks.setMatrixAt(i, dummy.matrix);
    }
    instRocks.instanceMatrix.needsUpdate = true;
    instRocks.computeBoundingSphere();
    this.worldPropsGroup.add(instRocks);

    // Fallen logs & moonlit puddles
    for (let i = 0; i < 26; i++) {
      const lx = (rand() - 0.5) * (HALF_WORLD * 1.75);
      const lz = (rand() - 0.5) * (HALF_WORLD * 1.75);
      if (Math.hypot(lx, lz) < 16) continue;
      const log = createForestFallenLogGroup();
      log.position.set(lx, 0, lz);
      log.rotation.y = rand() * Math.PI * 2;
      this.worldPropsGroup.add(log);
    }

    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.7,
      transparent: true,
      opacity: 0.55,
    });
    for (let i = 0; i < 18; i++) {
      const px = (rand() - 0.5) * (HALF_WORLD * 1.75);
      const pz = (rand() - 0.5) * (HALF_WORLD * 1.75);
      if (Math.hypot(px, pz) < 14) continue;
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.8 + rand() * 2.4, 16), puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(px, 0.03, pz);
      this.worldPropsGroup.add(puddle);
    }
  }

  private addBaseStructure(
    mesh: THREE.Group,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    radar: THREE.Group | null = null,
  ): void {
    mesh.position.set(x, 0, z);
    this.worldPropsGroup.add(mesh);
    this.buildings.push({
      x,
      z,
      w,
      d,
      h,
      trunkRadius: Math.max(w, d) * 0.5,
      demolished: false,
      mesh,
      rubbleMesh: null,
      radar,
    });
  }

  private buildMilitaryBaseMap(): void {
    // 1. Paved Asphalt Base Roads & Central Courtyard Markings
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0x141715,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0xeab308,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(18, 256), asphaltMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.03;
    nsRoad.receiveShadow = true;
    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(256, 18), asphaltMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.y = 0.03;
    ewRoad.receiveShadow = true;
    this.worldPropsGroup.add(nsRoad, ewRoad);

    // Central parade plaza star ring
    const plazaRing = new THREE.Mesh(new THREE.RingGeometry(11.5, 13.0, 32), laneMat);
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.05;
    this.worldPropsGroup.add(plazaRing);

    for (let d = -120; d <= 120; d += 14) {
      if (Math.abs(d) < 16) continue;
      const dashN = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 6), laneMat);
      dashN.rotation.x = -Math.PI / 2;
      dashN.position.set(0, 0.04, d);
      const dashE = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.6), laneMat);
      dashE.rotation.x = -Math.PI / 2;
      dashE.position.set(d, 0.04, 0);
      this.worldPropsGroup.add(dashN, dashE);
    }

    // 2. Command HQ (North Center Plaza)
    const hq = createMilitaryCommandHQ(this.bunkerWallTex);
    this.addBaseStructure(hq.group, 0, -48, 24, 18, 13, hq.radar);

    // 3. Single Dedicated Helipad + Military Helicopter (North-East Sector)
    const helipad = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.22, 24),
      new THREE.MeshStandardMaterial({ map: this.bunkerRoofTex, roughness: 0.78 }),
    );
    helipad.position.set(54, 0.11, -44);
    helipad.receiveShadow = true;
    this.worldPropsGroup.add(helipad);

    const heli = createMilitaryHelicopterGroup(this.shadowTex);
    heli.group.position.set(54, 0.22, -44);
    heli.group.rotation.y = -Math.PI * 0.25;
    this.worldPropsGroup.add(heli.group);
    this.baseRotors.push({ mainRotor: heli.mainRotor, tailRotor: heli.tailRotor });
    this.buildings.push({
      x: 54,
      z: -44,
      w: 7,
      d: 7,
      h: 4.5,
      trunkRadius: 4,
      demolished: false,
      mesh: heli.group,
      rubbleMesh: null,
      radar: null,
    });

    // 4. Two Large Aircraft/Tank Hangars (West Wing)
    this.addBaseStructure(createMilitaryHangarGroup(this.corrugatedTex), -56, -44, 22.4, 26.4, 11);
    this.addBaseStructure(createMilitaryHangarGroup(this.corrugatedTex), -56, 36, 22.4, 26.4, 11);

    // 5. Soldiers Barracks & Armory Wing (South & West)
    this.addBaseStructure(createMilitaryBarracksGroup(this.bunkerWallTex), -38, 66, 20, 9.5, 8);
    this.addBaseStructure(createMilitaryBarracksGroup(this.bunkerWallTex), 38, 66, 20, 9.5, 8);
    const armory = createMilitaryBarracksGroup(this.bunkerWallTex);
    armory.rotation.y = Math.PI / 2;
    this.addBaseStructure(armory, -58, 0, 9.5, 20, 8);

    // 6. Fuel Depot Silos (South-East Sector)
    this.addBaseStructure(createFuelDepotGroup(), 54, 42, 18, 14, 5);

    // 7. Fortified Concrete Perimeter Blast Walls (±108) with 4 Wide Gates
    const wallSpecs: [number, number, number, number][] = [
      [-61, -108, 94, 3.6],
      [61, -108, 94, 3.6],
      [-61, 108, 94, 3.6],
      [61, 108, 94, 3.6],
      [-108, -61, 3.6, 94],
      [-108, 61, 3.6, 94],
      [108, -61, 3.6, 94],
      [108, 61, 3.6, 94],
    ];
    for (const [wx, wz, ww, wd] of wallSpecs) {
      this.addBaseStructure(createBaseWallSegment(ww, wd, 4.8), wx, wz, ww, wd, 4.8);
    }

    // 8. Guard Watchtowers with Sweeping Searchlights (Corners + North Gate)
    const towerCoords: [number, number][] = [
      [-104, -104],
      [104, -104],
      [-104, 104],
      [104, 104],
      [-17, -104],
      [17, -104],
    ];
    for (const [tx, tz] of towerCoords) {
      const tower = createGuardTowerGroup();
      this.addBaseStructure(tower.group, tx, tz, 5.2, 5.2, 14);
      this.baseSpotlights.push(tower.spotlightPivot);
    }

    // 9. Parked Military Cargo Trucks & Courtyard Jersey Barriers
    const truckSpecs: [number, number, number][] = [
      [-32, -44, Math.PI * 0.5],
      [-32, 36, Math.PI * 0.5],
      [26, 42, 0],
      [-26, 48, Math.PI],
    ];
    for (const [kx, kz, rot] of truckSpecs) {
      const truck = createMilitaryTruckGroup(this.shadowTex);
      truck.rotation.y = rot;
      const isHorizontal = Math.abs(Math.sin(rot)) > 0.7;
      this.addBaseStructure(truck, kx, kz, isHorizontal ? 7.2 : 3.2, isHorizontal ? 3.2 : 7.2, 3.5);
    }

    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 });
    const barrierPositions: [number, number, boolean][] = [
      [-16, -20, false],
      [16, -20, false],
      [-16, 20, false],
      [16, 20, false],
      [-26, -16, true],
      [26, 16, true],
    ];
    for (const [bx, bz, vertical] of barrierPositions) {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(vertical ? 1.6 : 6.5, 1.8, vertical ? 6.5 : 1.6),
        barrierMat,
      );
      mesh.position.y = 0.9;
      mesh.castShadow = true;
      g.add(mesh);
      this.addBaseStructure(g, bx, bz, vertical ? 1.6 : 6.5, vertical ? 6.5 : 1.6, 1.8);
    }
  }

  private buildMetropolisMap(): void {
    // 1. Central Lakers Stadium Plaza & Sideline Bleachers
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plazaPad = new THREE.Mesh(new THREE.PlaneGeometry(54, 42), plazaMat);
    plazaPad.rotation.x = -Math.PI / 2;
    plazaPad.position.y = 0.015;
    plazaPad.receiveShadow = true;
    this.worldPropsGroup.add(plazaPad);

    const goldTrimMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const courtBorderTop = new THREE.Mesh(new THREE.PlaneGeometry(35.4, 0.7), goldTrimMat);
    courtBorderTop.rotation.x = -Math.PI / 2;
    courtBorderTop.position.set(0, 0.025, -9.35);
    const courtBorderBot = courtBorderTop.clone();
    courtBorderBot.position.set(0, 0.025, 9.35);
    const courtBorderL = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 18.0), goldTrimMat);
    courtBorderL.rotation.x = -Math.PI / 2;
    courtBorderL.position.set(-17.35, 0.025, 0);
    const courtBorderR = courtBorderL.clone();
    courtBorderR.position.set(17.35, 0.025, 0);
    this.worldPropsGroup.add(courtBorderTop, courtBorderBot, courtBorderL, courtBorderR);

    const northStand = createStadiumStandGroup();
    this.addBaseStructure(northStand, 0, -23.5, 34, 7, 13);
    const southStand = createStadiumStandGroup();
    southStand.rotation.y = Math.PI;
    this.addBaseStructure(southStand, 0, 23.5, 34, 7, 13);

    // 2. Main Avenues, Outer Loop Boulevard, Center Lines & Zebra Crosswalks
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const yellowLineMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const crosswalkMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const addRoadStrip = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.012, z);
      m.receiveShadow = true;
      this.worldPropsGroup.add(m);
    };

    // N-S & E-W radial avenues from plaza edge
    addRoadStrip(0, -78.5, 22, 115);
    addRoadStrip(0, 78.5, 22, 115);
    addRoadStrip(-81.5, 0, 109, 22);
    addRoadStrip(81.5, 0, 109, 22);

    // Non-overlapping Outer Loop Boulevard segments at ±100
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addRoadStrip(sx * 59.5, sz * 100, 97, 16);
        addRoadStrip(sx * 100, sz * 51.5, 16, 81);
      }
    }

    // Dashed yellow centerlines along main avenues & outer loop
    for (let p = 32; p <= 128; p += 12) {
      for (const s of [-1, 1]) {
        const dashNS = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 5.5), yellowLineMat);
        dashNS.rotation.x = -Math.PI / 2;
        dashNS.position.set(0, 0.022, s * p);
        this.worldPropsGroup.add(dashNS);

        const dashEW = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.55), yellowLineMat);
        dashEW.rotation.x = -Math.PI / 2;
        dashEW.position.set(s * p, 0.022, 0);
        this.worldPropsGroup.add(dashEW);
      }
    }
    for (let p = -92; p <= 92; p += 14) {
      if (Math.abs(p) < 12) continue;
      for (const s of [-1, 1]) {
        const loopH = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.45), yellowLineMat);
        loopH.rotation.x = -Math.PI / 2;
        loopH.position.set(p, 0.022, s * 100);
        this.worldPropsGroup.add(loopH);

        const loopV = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 6.5), yellowLineMat);
        loopV.rotation.x = -Math.PI / 2;
        loopV.position.set(s * 100, 0.022, p);
        this.worldPropsGroup.add(loopV);
      }
    }

    // Crosswalks at plaza entrances and boulevard intersections
    const addCrosswalk = (cx: number, cz: number, horizontalStripes: boolean, span: number) => {
      for (let off = -span * 0.4; off <= span * 0.4 + 0.01; off += 2.6) {
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(horizontalStripes ? 4.2 : 1.25, horizontalStripes ? 1.25 : 4.2),
          crosswalkMat,
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(
          horizontalStripes ? cx : cx + off,
          0.024,
          horizontalStripes ? cz + off : cz,
        );
        this.worldPropsGroup.add(stripe);
      }
    };
    addCrosswalk(0, -29, false, 18);
    addCrosswalk(0, 29, false, 18);
    addCrosswalk(-31, 0, true, 18);
    addCrosswalk(31, 0, true, 18);
    addCrosswalk(0, -89, false, 18);
    addCrosswalk(0, 89, false, 18);
    addCrosswalk(-89, 0, true, 18);
    addCrosswalk(89, 0, true, 18);

    // 3. Curated Diverse City Blocks (Skyscrapers, Twin Skybridge Towers, Commercial Plazas)
    const neonColors = [0x38bdf8, 0xfacc15, 0xc084fc, 0xf43f5e];
    const blockCoords: [number, number][] = [
      // 4 Inner Urban Districts (16 blocks)
      [-40, -40], [40, -40], [-40, 40], [40, 40],
      [-72, -40], [72, -40], [-72, 40], [72, 40],
      [-40, -72], [40, -72], [-40, 72], [40, 72],
      [-72, -72], [72, -72], [-72, 72], [72, 72],
      // Outer Skyline Perimeter Ring (16 blocks)
      [-122, -40], [122, -40], [-122, 40], [122, 40],
      [-122, -74], [122, -74], [-122, 74], [122, 74],
      [-40, -122], [40, -122], [-40, 122], [40, 122],
      [-74, -122], [74, -122], [-74, 122], [74, 122],
      // 4 Corner Megatowers
      [-122, -122], [122, -122], [-122, 122], [122, 122],
    ];

    blockCoords.forEach(([bx, bz], idx) => {
      const neon = neonColors[idx % neonColors.length];
      const tex = this.skyscraperTextures[idx % this.skyscraperTextures.length];
      const isOuter = Math.abs(bx) > 105 || Math.abs(bz) > 105;
      const archetype = idx % 5;

      let mesh: THREE.Group;
      let w: number;
      let d: number;
      let h: number;

      if (archetype === 1) {
        // Twin Skybridge Towers
        w = 24 + (idx % 2) * 3;
        d = 15 + (idx % 2) * 2;
        h = (isOuter ? 38 : 28) + (idx % 3) * 5;
        mesh = createTwinBridgeTowersGroup(tex, neon, w, d, h);
        const rot = idx % 4 === 1 ? Math.PI / 2 : 0;
        mesh.rotation.y = rot;
        if (rot !== 0) {
          const tmp = w;
          w = d;
          d = tmp;
        }
      } else if (archetype === 3 && !isOuter) {
        // Commercial Plaza with Holo-Billboard facing nearest avenue
        w = 20 + (idx % 3) * 2;
        d = 17 + ((idx + 1) % 2) * 2;
        h = 15 + (idx % 3) * 3;
        mesh = createCommercialPlazaGroup(tex, neon, w, d, h);
        mesh.rotation.y = Math.atan2(-bx, -bz);
      } else {
        // Stepped Setback Skyscraper with spire & aviation beacon
        w = 16 + (idx % 3) * 2.5;
        d = 16 + ((idx + 1) % 3) * 2.5;
        h = (isOuter ? 36 : 25) + (idx % 4) * 6;
        mesh = createSkyscraperGroup(tex, neon, w, d, h);
        mesh.rotation.y = ((idx % 4) * Math.PI) / 2;
      }

      this.addBaseStructure(mesh, bx, bz, w, d, h);
    });

    // 4. Instanced Streetlights along Avenues & Plaza Perimeter
    const lampPositions: [number, number, number][] = [];
    for (let d = 34; d <= 124; d += 22) {
      for (const side of [-1, 1]) {
        lampPositions.push([side * 12.2, d, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
        lampPositions.push([side * 12.2, -d, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
        lampPositions.push([d, side * 12.2, side > 0 ? Math.PI : 0]);
        lampPositions.push([-d, side * 12.2, side > 0 ? Math.PI : 0]);
      }
    }
    const poleGeo = new THREE.CylinderGeometry(0.18, 0.26, 6.2, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
    const lampHeadGeo = new THREE.BoxGeometry(1.1, 0.35, 0.55);
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const instPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const instHeads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampPositions.length);
    const dummy = new THREE.Object3D();

    lampPositions.forEach(([lx, lz, rot], i) => {
      dummy.position.set(lx, 3.1, lz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instPoles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx - Math.sin(rot) * 0.45, 6.2, lz - Math.cos(rot) * 0.45);
      dummy.updateMatrix();
      instHeads.setMatrixAt(i, dummy.matrix);
    });
    instPoles.instanceMatrix.needsUpdate = true;
    instHeads.instanceMatrix.needsUpdate = true;
    instPoles.computeBoundingSphere();
    instHeads.computeBoundingSphere();
    this.worldPropsGroup.add(instPoles, instHeads);

    // 5. Instanced City Cars & Yellow Taxis on Avenues (Kaiju Scale Contrast)
    const carSpecs: [number, number, number][] = [
      [-4.6, -42, 0], [4.6, -58, Math.PI], [-4.6, -82, 0], [4.6, -112, Math.PI],
      [-4.6, 44, 0], [4.6, 64, Math.PI], [-4.6, 84, 0], [4.6, 114, Math.PI],
      [-44, -4.6, Math.PI / 2], [-66, 4.6, -Math.PI / 2], [-84, -4.6, Math.PI / 2], [-112, 4.6, -Math.PI / 2],
      [42, -4.6, Math.PI / 2], [62, 4.6, -Math.PI / 2], [86, -4.6, Math.PI / 2], [116, 4.6, -Math.PI / 2],
      [-52, -96.5, Math.PI / 2], [56, -103.5, -Math.PI / 2], [-56, 96.5, Math.PI / 2], [48, 103.5, -Math.PI / 2],
      [-96.5, -52, 0], [-103.5, 58, Math.PI], [96.5, 52, 0], [103.5, -58, Math.PI],
    ];
    const carBodyGeo = new THREE.BoxGeometry(1.7, 0.75, 3.6);
    const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
    const carCabGeo = new THREE.BoxGeometry(1.42, 0.55, 1.8);
    const carCabMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.75 });
    const carColors = [0xfacc15, 0xfacc15, 0xe2e8f0, 0xef4444, 0x38bdf8, 0x64748b];

    const instCarBody = new THREE.InstancedMesh(carBodyGeo, carBodyMat, carSpecs.length);
    const instCarCab = new THREE.InstancedMesh(carCabGeo, carCabMat, carSpecs.length);
    carSpecs.forEach(([cx, cz, rot], i) => {
      dummy.position.set(cx, 0.42, cz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instCarBody.setMatrixAt(i, dummy.matrix);
      instCarBody.setColorAt(i, new THREE.Color(carColors[i % carColors.length]));

      dummy.position.set(cx, 1.0, cz);
      dummy.updateMatrix();
      instCarCab.setMatrixAt(i, dummy.matrix);
    });
    instCarBody.instanceMatrix.needsUpdate = true;
    if (instCarBody.instanceColor) instCarBody.instanceColor.needsUpdate = true;
    instCarCab.instanceMatrix.needsUpdate = true;
    instCarBody.computeBoundingSphere();
    instCarCab.computeBoundingSphere();
    this.worldPropsGroup.add(instCarBody, instCarCab);

    // 6. Instanced Urban Tree Planters around Stadium Plaza & Boulevard Corners
    const planterCoords: [number, number][] = [
      [-23, -17], [23, -17], [-23, 17], [23, 17],
      [-24, -10], [24, -10], [-24, 10], [24, 10],
      [-15, -36], [15, -36], [-15, 36], [15, 36],
      [-54, -56], [54, -56], [-54, 56], [54, 56],
      [-56, -86], [56, -86], [-56, 86], [56, 86],
      [-86, -56], [86, -56], [-86, 56], [86, 56],
    ];
    const planterBoxGeo = new THREE.BoxGeometry(2.6, 0.85, 2.6);
    const planterBoxMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const urbanCanopyGeo = new THREE.DodecahedronGeometry(1.45, 0);
    const urbanCanopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });

    const instPlanters = new THREE.InstancedMesh(planterBoxGeo, planterBoxMat, planterCoords.length);
    const instCanopies = new THREE.InstancedMesh(urbanCanopyGeo, urbanCanopyMat, planterCoords.length);
    planterCoords.forEach(([px, pz], i) => {
      dummy.position.set(px, 0.42, pz);
      dummy.rotation.set(0, (i * 0.4) % Math.PI, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instPlanters.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 2.2, pz);
      dummy.scale.set(1, 1.25, 1);
      dummy.updateMatrix();
      instCanopies.setMatrixAt(i, dummy.matrix);
    });
    instPlanters.instanceMatrix.needsUpdate = true;
    instCanopies.instanceMatrix.needsUpdate = true;
    instPlanters.computeBoundingSphere();
    instCanopies.computeBoundingSphere();
    this.worldPropsGroup.add(instPlanters, instCanopies);
  }

  private clearRemotePlayers(): void {
    for (const rp of this.remotePlayers.values()) {
      this.actorsGroup.remove(rp.rig.group);
    }
    this.remotePlayers.clear();
    this.callbacks.onRemoteTagsUpdate?.([]);
  }

  private reconcileRemotePlayers(players: NetPlayerState[]): void {
    const seen = new Set<string>();
    for (const p of players) {
      if (p.id === this.netPlayerId) continue;
      seen.add(p.id);
      let rp = this.remotePlayers.get(p.id);
      if (!rp) {
        const rig = createPapaPauRig(this.shadowTex);
        rig.eyeMats[0].color.setHex(p.colorHex);
        rig.eyeMats[0].emissive.setHex(p.colorHex);
        const baseTint = new THREE.Color(0x8e9093).lerp(new THREE.Color(p.colorHex), 0.35);
        rig.skinMats[0].color.copy(baseTint);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.45, 1.85, 24),
          new THREE.MeshBasicMaterial({
            color: p.colorHex,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.08;
        rig.group.add(ring);
        rig.group.position.set(p.x, 0, p.z);
        this.actorsGroup.add(rig.group);

        rp = {
          id: p.id,
          state: p,
          rig,
          ring,
          x: p.x,
          z: p.z,
          rotY: p.facingAngle,
          walkCycle: 0,
          lastChompSentAt: 0,
        };
        this.remotePlayers.set(p.id, rp);
      } else {
        rp.state = p;
      }
      rp.rig.group.visible = p.alive;
    }

    for (const [id, rp] of this.remotePlayers.entries()) {
      if (!seen.has(id)) {
        this.actorsGroup.remove(rp.rig.group);
        this.remotePlayers.delete(id);
      }
    }
  }

  private syncServerLoots(loots: NetLootState[]): void {
    const incoming = new Map<string, NetLootState>();
    for (const l of loots) incoming.set(l.id, l);

    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      if (!ld.netId || !incoming.has(ld.netId)) {
        this.actorsGroup.remove(ld.mesh);
        this.lootDrops.splice(i, 1);
      } else {
        incoming.delete(ld.netId);
      }
    }

    for (const nl of incoming.values()) {
      this.spawnLootDrop(nl.x, nl.z, nl.itemId, nl.id);
    }
  }

  private spawnInitialActors(isMultiplayer = false): void {
    this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
    this.hunters.forEach((h) => this.actorsGroup.remove(h.mesh));
    this.vehicles.forEach((v) => this.actorsGroup.remove(v.mesh));
    this.lootDrops.forEach((l) => this.actorsGroup.remove(l.mesh));
    if (this.boss) this.actorsGroup.remove(this.boss.mesh);
    this.clearBullets(this.enemyBullets);
    this.clearBullets(this.playerBullets);
    this.clearBullets(this.remoteBullets);
    this.particles.forEach((p) => this.fxGroup.remove(p.mesh));

    this.sponges = [];
    this.hunters = [];
    this.vehicles = [];
    this.lootDrops = [];
    this.boss = null;
    this.particles = [];
    this.floatingTexts = [];

    const spongeCount = isMultiplayer ? 38 : 60;
    const hunterCount = isMultiplayer ? 7 : 12;
    for (let i = 0; i < spongeCount; i++) this.spawnSponge();
    for (let i = 0; i < hunterCount; i++) this.spawnHunter(false);
    if (!isMultiplayer) {
      for (let i = 0; i < 8; i++) this.spawnLootDrop();
    }
  }

  private resetRunValues(): void {
    this.sound.init();
    this.phase = 1;
    this.screenShake = 0;
    this.hitstopTimer = 0;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.spawnedPhase1Bosses = {};
    this.phase2BossStage = 0;
    this.furyMultiplier = 1.0;
    this.demolishedCount = 0;
    this.adminGodMode = false;
    this.adminSpeedBoost = false;
    this.adminUsedThisRun = false;

    this.inventory = [
      { ...ITEM_CATALOG.medkit, qty: 2 },
      { ...ITEM_CATALOG.burger, qty: 1 },
    ];
    this.equippedRelic = null;

    this.player = {
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      facingAngle: 0,
      aimAngle: 0,
      meters: 1.0,
      hp: 100,
      maxHp: 100,
      eaten: 0,
      kills: 0,
      phase2Goal: 35,
      weaponIndex: 0,
      fireCooldown: 0,
      walkCycle: 0,
      biteTimer: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      skills: {
        vortex: { cd: 0, maxCd: 8.5, active: 0, duration: 3.2, unlockMeters: 3.0 },
        scream: { cd: 0, maxCd: 10.5, waveRadius: 0, unlockMeters: 8.0 },
        fury: { cd: 0, maxCd: 14.0, active: 0, duration: 4.8, unlockMeters: 20.0 },
        surge: { cd: 0, maxCd: 7.0, active: 0, duration: 0.65, angle: 0, swallowed: 0, unlockMeters: 45.0 },
        bulletStorm: { cd: 0, maxCd: 9.0, active: 0, duration: 3.5 },
        grenadeRing: { cd: 0, maxCd: 8.0 },
        energyShield: { cd: 0, maxCd: 12.0, active: 0, duration: 4.0 },
        orbitalStrike: { cd: 0, maxCd: 13.5, x: 0, z: 0, timer: 0 },
      },
    };
  }

  public startNewGame(): void {
    this.gameMode = 'solo';
    this.net.disconnect();
    this.clearRemotePlayers();
    this.netLeaderboard = [];
    this.netKillFeed = [];
    this.netPlayerId = null;
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.netError = null;

    this.resetRunValues();
    this.status = 'PLAYING';
    this.playerRig.group.position.set(0, 0, 0);
    this.playerRig.group.visible = true;
    this.playerRig.weaponMount.visible = false;
    this.aimReticleMesh.visible = false;
    this.syncPlayerScale();

    this.buildWorldMap(1);
    this.spawnInitialActors(false);
    this.callbacks.onPhaseBanner(null);
    this.emitHudSnapshot();
  }

  public startMultiplayerGame(roomCode: string, playerName: string): void {
    this.sound.init();
    this.gameMode = 'multiplayer';
    this.clearRemotePlayers();
    this.netRoomCode = roomCode.trim().toUpperCase() || 'ARENA1';
    this.netPlayerId = null;
    this.netError = null;
    this.netKillFeed = [];
    this.netLeaderboard = [];
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.adminGodMode = false;
    this.callbacks.onPhaseBanner(null);
    this.net.connect(this.netRoomCode, playerName);
    this.emitHudSnapshot();
  }

  public leaveToMenu(): void {
    this.net.disconnect();
    this.clearRemotePlayers();
    this.clearBullets(this.remoteBullets);
    this.gameMode = 'solo';
    this.netPlayerId = null;
    this.netLeaderboard = [];
    this.netKillFeed = [];
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.netError = null;

    this.resetRunValues();
    this.status = 'MENU';
    this.playerRig.group.position.set(0, 0, 0);
    this.playerRig.group.visible = true;
    this.playerRig.weaponMount.visible = false;
    this.aimReticleMesh.visible = false;
    this.syncPlayerScale();
    this.buildWorldMap(1);
    this.spawnInitialActors(false);
    this.callbacks.onPhaseBanner(null);
    this.emitHudSnapshot();
  }

  private getPlayerRadiusFor(phase: GamePhase, meters: number): number {
    if (phase === 3) return 7.5;
    if (phase === 2) return 3.8;
    return Math.min(13.5, 1.5 + meters * 0.14);
  }

  private getPlayerVisualScaleFor(phase: GamePhase, meters: number): number {
    if (phase === 3) return 4.6;
    if (phase === 2) return 2.2;
    return Math.min(6.2, 0.88 + (meters - 1.0) * 0.065);
  }

  private getPlayerRadius(): number {
    return this.getPlayerRadiusFor(this.phase, this.player.meters);
  }

  private getPlayerVisualScale(): number {
    return this.getPlayerVisualScaleFor(this.phase, this.player.meters);
  }

  private syncPlayerScale(): void {
    const s = this.getPlayerVisualScale();
    this.playerRig.group.scale.setScalar(s);
    this.playerLight.distance = 36 + s * 10;
  }

  private findFreeSpawnPos(minDistFromPlayer: number): { x: number; z: number } {
    for (let t = 0; t < 24; t++) {
      const x = (Math.random() - 0.5) * (HALF_WORLD * 1.85);
      const z = (Math.random() - 0.5) * (HALF_WORLD * 1.85);
      if (Math.hypot(x - this.player.x, z - this.player.z) < minDistFromPlayer) continue;
      let blocked = false;
      for (const b of this.buildings) {
        if (b.demolished) continue;
        if (this.phase === 1) {
          if (Math.hypot(x - b.x, z - b.z) < b.trunkRadius + 3.5) {
            blocked = true;
            break;
          }
        } else {
          if (Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(z - b.z) < b.d / 2 + 4) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) return { x, z };
    }
    return {
      x: (Math.random() - 0.5) * (HALF_WORLD * 1.6),
      z: (Math.random() - 0.5) * (HALF_WORLD * 1.6),
    };
  }

  private spawnSponge(): void {
    const pos = this.findFreeSpawnPos(24);
    const roll = Math.random();
    const kind: SpongeEntity['kind'] =
      roll < 0.56 ? 'sponge' : roll < 0.8 ? 'mushroom_imp' : 'wolf';

    const mesh =
      kind === 'wolf'
        ? createForestWolfRig(this.shadowTex)
        : kind === 'mushroom_imp'
          ? createMushroomImpRig(this.shadowTex)
          : createSpongeRig(this.spongeTex, this.shadowTex);
    mesh.position.set(pos.x, 0, pos.z);
    this.actorsGroup.add(mesh);

    this.sponges.push({
      x: pos.x,
      z: pos.z,
      vx: (Math.random() - 0.5) * 8,
      vz: (Math.random() - 0.5) * 8,
      kind,
      radius: kind === 'wolf' ? 1.5 : 1.35,
      wanderTimer: 1 + Math.random() * 2,
      panicked: false,
      animPhase: Math.random() * Math.PI * 2,
      mesh,
    });
  }

  private spawnHunter(armedSquad: boolean): void {
    const pos = this.findFreeSpawnPos(34);
    const roll = Math.random();
    let type: HunterType = 'police';
    if (armedSquad) {
      if (roll < 0.22) type = 'soldier';
      else if (roll < 0.39) type = 'heavy_gunner';
      else if (roll < 0.55) type = 'sniper';
      else if (roll < 0.7) type = 'grenadier';
      else if (roll < 0.86) type = 'drone';
      else type = 'riot_shield';
    } else {
      if (roll < 0.34) type = 'police';
      else if (roll < 0.58) type = 'executive';
      else if (roll < 0.8) type = 'ranger_dog';
      else type = 'lumberjack';
    }

    const hpMap: Record<HunterType, number> = {
      police: 70,
      executive: 80,
      ranger_dog: 55,
      lumberjack: 120,
      soldier: 95,
      heavy_gunner: 165,
      sniper: 75,
      grenadier: 120,
      drone: 65,
      riot_shield: 175,
    };
    const spdMap: Record<HunterType, number> = {
      police: 13,
      executive: 14,
      ranger_dog: 21,
      lumberjack: 16,
      soldier: 15,
      heavy_gunner: 10.5,
      sniper: 11.5,
      grenadier: 12,
      drone: 19,
      riot_shield: 9.5,
    };

    const maxHp = hpMap[type];
    const rig = createHunterRig(type, this.shadowTex);
    rig.group.position.set(pos.x, 0, pos.z);
    this.actorsGroup.add(rig.group);

    this.hunters.push({
      x: pos.x,
      z: pos.z,
      vx: 0,
      vz: 0,
      type,
      hp: maxHp,
      maxHp,
      radius: type === 'heavy_gunner' || type === 'riot_shield' ? 2.0 : 1.6,
      speed: spdMap[type],
      shootTimer: 0.9 + Math.random() * 1.4,
      stunTimer: 0,
      hitFlash: 0,
      mesh: rig.group,
      bodyMat: rig.bodyMat,
      baseColorHex: rig.baseColorHex,
      rotorGroup: rig.rotorGroup,
    });
  }

  private spawnCityVehicle(): void {
    const roll = Math.random();
    const type: VehicleEntity['type'] =
      roll < 0.3 ? 'tank' : roll < 0.58 ? 'jet' : roll < 0.8 ? 'attack_heli' : 'mecha';

    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let z = 0;
    if (edge === 0) {
      x = (Math.random() - 0.5) * HALF_WORLD * 1.8;
      z = -HALF_WORLD + 10;
    } else if (edge === 1) {
      x = HALF_WORLD - 10;
      z = (Math.random() - 0.5) * HALF_WORLD * 1.8;
    } else if (edge === 2) {
      x = (Math.random() - 0.5) * HALF_WORLD * 1.8;
      z = HALF_WORLD - 10;
    } else {
      x = -HALF_WORLD + 10;
      z = (Math.random() - 0.5) * HALF_WORLD * 1.8;
    }

    let group: THREE.Group;
    let bodyMat: THREE.MeshStandardMaterial;
    let rotor: THREE.Group | undefined;
    if (type === 'jet') {
      const rig = createJetRig();
      group = rig.group;
      bodyMat = rig.bodyMat;
    } else if (type === 'attack_heli') {
      const rig = createAttackHeliRig(this.shadowTex);
      group = rig.group;
      bodyMat = rig.bodyMat;
      rotor = rig.rotor;
    } else if (type === 'mecha') {
      const rig = createMechaWalkerRig(this.shadowTex);
      group = rig.group;
      bodyMat = rig.bodyMat;
    } else {
      const rig = createTankRig(this.shadowTex);
      group = rig.group;
      bodyMat = rig.bodyMat;
    }

    const startY = type === 'jet' ? 12 : type === 'attack_heli' ? 9.5 : 0;
    group.position.set(x, startY, z);
    group.scale.setScalar(1.35);
    this.actorsGroup.add(group);

    const hpMap: Record<VehicleEntity['type'], number> = {
      tank: 340,
      jet: 180,
      attack_heli: 230,
      mecha: 420,
    };
    const spdMap: Record<VehicleEntity['type'], number> = {
      tank: 15,
      jet: 36,
      attack_heli: 24,
      mecha: 13,
    };
    const colorMap: Record<VehicleEntity['type'], number> = {
      tank: 0x3f6212,
      jet: 0x64748b,
      attack_heli: 0x334155,
      mecha: 0x475569,
    };

    this.vehicles.push({
      x,
      z,
      vx: 0,
      vz: 0,
      type,
      hp: hpMap[type],
      maxHp: hpMap[type],
      radius: type === 'jet' || type === 'attack_heli' ? 3.3 : 3.9,
      speed: spdMap[type],
      angle: 0,
      shootTimer: 0.9 + Math.random() * 1.2,
      hitFlash: 0,
      mesh: group,
      bodyMat,
      baseColorHex: colorMap[type],
      rotor,
    });
  }

  private spawnLootDrop(fx?: number, fz?: number, forcedId?: ItemId, netId?: string): void {
    const pool = Object.keys(ITEM_CATALOG) as ItemId[];
    const itemId = forcedId ?? pool[Math.floor(Math.random() * pool.length)];
    const def = ITEM_CATALOG[itemId];
    const pos =
      fx !== undefined && fz !== undefined
        ? { x: fx, z: fz }
        : this.findFreeSpawnPos(16);

    const mesh = createLootCrateGroup(def.accent);
    mesh.position.set(pos.x, 0, pos.z);
    this.actorsGroup.add(mesh);

    this.lootDrops.push({
      x: pos.x,
      z: pos.z,
      itemId,
      bobPhase: Math.random() * Math.PI * 2,
      mesh,
      netId,
    });
  }

  public spawnBoss(customConfig?: {
    tier: string;
    isExuBolinha?: boolean;
    isLakersCrow?: boolean;
    name: string;
    hp: number;
    radius: number;
    speed: number;
    colorHex: number;
    rewardMeters?: number;
  }): void {
    if (this.boss) {
      this.actorsGroup.remove(this.boss.mesh);
      this.boss = null;
    }
    this.bossSpawned = true;

    const cfg = customConfig ?? {
      tier: 'p2_boss2',
      isExuBolinha: true,
      name: 'CHEFÃO FINAL: EXU BOLINHA',
      hp: 3400,
      radius: 9.5,
      speed: 17,
      colorHex: 0x0c0c0e,
      rewardMeters: 0,
    };

    const bx = Math.max(-HALF_WORLD + 20, Math.min(HALF_WORLD - 20, this.player.x + 44));
    const bz = this.player.z;

    if (cfg.isExuBolinha) {
      const rig = createExuBolinhaRig(this.shadowTex);
      rig.group.position.set(bx, 0, bz);
      rig.group.scale.setScalar(2.0);
      this.actorsGroup.add(rig.group);
      this.boss = {
        x: bx,
        z: bz,
        vx: 0,
        vz: 0,
        tier: cfg.tier,
        isExuBolinha: true,
        isLakersCrow: false,
        name: cfg.name,
        radius: cfg.radius,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        rewardMeters: cfg.rewardMeters ?? 0,
        attackTimer: 1.7,
        chargeTimer: 0,
        animPhase: 0,
        hitFlash: 0,
        mesh: rig.group,
        caneGroup: rig.caneGroup,
        auraRing: rig.auraRing,
        flashMat: rig.suitMat,
        baseColorHex: 0x0c0c0e,
      };
    } else {
      const rig = createLakersCrowRig(this.jerseyTex, this.shadowTex);
      rig.group.position.set(bx, 0, bz);
      rig.group.scale.setScalar(cfg.radius / 4.2);
      this.actorsGroup.add(rig.group);
      this.boss = {
        x: bx,
        z: bz,
        vx: 0,
        vz: 0,
        tier: cfg.tier,
        isExuBolinha: false,
        isLakersCrow: true,
        name: cfg.name,
        radius: cfg.radius,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        rewardMeters: cfg.rewardMeters ?? 0,
        attackTimer: 1.9,
        chargeTimer: 0,
        animPhase: 0,
        hitFlash: 0,
        mesh: rig.group,
        wingLeft: rig.wingLeft,
        wingRight: rig.wingRight,
        basketball: rig.basketball,
        flashMat: rig.bodyMat,
        baseColorHex: 0x111116,
      };
    }

    this.sound.playMilestone();
    this.screenShake = 1.6;
    this.addFloatingText(this.player.x, 8, this.player.z, `${cfg.name} INVADIU A ÁREA!`, '#f87171');
    this.emitHudSnapshot();
  }

  private showBanner(title: string, desc: string, phase: GamePhase, durationMs = 3600): void {
    if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);
    this.callbacks.onPhaseBanner({ title, desc, phase });
    this.bannerTimeout = window.setTimeout(() => {
      this.callbacks.onPhaseBanner(null);
    }, durationMs);
  }

  public startPhase2(): void {
    if (this.phase === 2) return;
    this.phase = 2;
    this.player.meters = 100.0;
    this.player.hp = this.player.maxHp;
    this.bossSpawned = false;
    this.phase2BossStage = 0;

    this.buildWorldMap(2);
    this.spawnInitialActors(this.gameMode === 'multiplayer');
    this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
    this.sponges = [];
    for (let i = 0; i < (this.gameMode === 'multiplayer' ? 8 : 16); i++) this.spawnHunter(true);

    this.playerRig.weaponMount.visible = true;
    this.updateWeaponVisual();
    this.aimReticleMesh.visible = true;
    this.syncPlayerScale();

    this.sound.playMilestone();
    this.screenShake = 1.8;
    this.showBanner(
      'FASE 2: EXTERMINADOR!',
      '100 METROS ALCANÇADOS! USE SUAS ARMAS (CLIQUE/ESPAÇO) E TROQUE COM TAB!',
      2,
      3600,
    );
    this.emitHudSnapshot();
  }

  public startPhase3(): void {
    if (this.phase === 3) return;
    this.phase = 3;
    this.player.meters = 500.0;
    this.player.hp = this.player.maxHp;
    this.bossSpawned = false;
    this.furyMultiplier = 1.0;
    this.demolishedCount = 0;

    this.buildWorldMap(3);
    this.spawnInitialActors(this.gameMode === 'multiplayer');
    this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
    this.hunters.forEach((h) => this.actorsGroup.remove(h.mesh));
    this.sponges = [];
    this.hunters = [];
    for (let i = 0; i < (this.gameMode === 'multiplayer' ? 6 : 12); i++) this.spawnCityVehicle();

    this.playerRig.weaponMount.visible = true;
    this.updateWeaponVisual();
    this.aimReticleMesh.visible = true;
    this.syncPlayerScale();

    this.sound.playMilestone();
    this.screenShake = 2.4;
    this.showBanner(
      'FASE 3: MODO GODZILLA (500M)!',
      'PISOTEIE OS ARRANHA-CÉUS PARA GANHAR RELÍQUIAS E FÚRIA CONTRA TANQUES E CAÇAS!',
      3,
      4200,
    );
    this.emitHudSnapshot();
  }

  public setAdminKey(key: string): void {
    this.adminKey = key;
  }

  public setAdminSize(meters: number): void {
    this.adminUsedThisRun = true;
    const clamped = Math.max(0.5, Math.min(500, meters));
    if (this.gameMode === 'multiplayer') {
      this.net.sendAdminAction(this.adminKey, { action: 'set_size', meters: clamped });
      return;
    }
    if (clamped >= 500) {
      this.startPhase3();
    } else if (clamped >= 100 && this.phase !== 2) {
      this.startPhase2();
    } else {
      if (this.phase !== 1) {
        this.phase = 1;
        this.buildWorldMap(1);
        this.spawnInitialActors();
        this.playerRig.weaponMount.visible = false;
        this.aimReticleMesh.visible = false;
      }
      this.player.meters = clamped;
      this.syncPlayerScale();
      this.sound.playMilestone();
      this.screenShake = 1.0;
      this.addFloatingText(this.player.x, 8, this.player.z, `TAMANHO: ${clamped.toFixed(1)}m!`, '#fde047');
      this.emitHudSnapshot();
    }
  }

  public setGodMode(enabled: boolean): void {
    this.adminUsedThisRun = true;
    this.adminGodMode = enabled;
    if (enabled) {
      this.player.hp = this.player.maxHp;
      this.addFloatingText(this.player.x, 8, this.player.z, 'MODO DEUS ATIVADO!', '#34d399');
    }
    if (this.gameMode === 'multiplayer') {
      this.net.sendAdminAction(this.adminKey, { action: 'toggle_god', enabled });
    }
    this.emitHudSnapshot();
  }

  public setAdminSpeedBoost(enabled: boolean): void {
    this.adminUsedThisRun = true;
    this.adminSpeedBoost = enabled;
    this.addFloatingText(
      this.player.x,
      8,
      this.player.z,
      enabled ? 'SUPER VELOCIDADE ON!' : 'VELOCIDADE NORMAL',
      '#38bdf8',
    );
    this.emitHudSnapshot();
  }

  public adminHeal(): void {
    this.adminUsedThisRun = true;
    this.player.hp = this.player.maxHp;
    Object.values(this.player.skills).forEach((s) => {
      s.cd = 0;
    });
    if (this.gameMode === 'multiplayer') {
      this.net.sendAdminAction(this.adminKey, { action: 'heal' });
    }
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, 'VIDA E HABILIDADES RESTAURADAS!', '#34d399');
    this.emitHudSnapshot();
  }

  public adminGiveAllItems(): void {
    this.adminUsedThisRun = true;
    this.addItemToInventory('medkit', 2);
    this.addItemToInventory('burger', 2);
    this.addItemToInventory('ammo_crate', 2);
    this.addItemToInventory('relic_fang', 1);
    this.addItemToInventory('relic_crown', 1);
    if (!this.equippedRelic) {
      this.equippedRelic = 'relic_crown';
    }
    this.sound.playMilestone();
    this.createParticles(this.player.x, 2.5, this.player.z, 0xfbbf24, 20, 18);
    this.addFloatingText(this.player.x, 8, this.player.z, 'KIT COMPLETO + RELÍQUIAS!', '#fbbf24');
    this.emitHudSnapshot();
  }

  public adminClearEnemies(): void {
    this.adminUsedThisRun = true;
    for (const h of this.hunters) {
      this.createParticles(h.x, 2, h.z, 0xef4444, 8, 12);
      this.actorsGroup.remove(h.mesh);
    }
    this.hunters = [];
    for (const v of this.vehicles) {
      this.createParticles(v.x, 3, v.z, 0xf97316, 12, 16);
      this.actorsGroup.remove(v.mesh);
    }
    this.vehicles = [];
    if (this.boss) {
      this.createParticles(this.boss.x, 5, this.boss.z, 0xfacc15, 24, 24);
      this.actorsGroup.remove(this.boss.mesh);
      this.boss = null;
    }
    this.clearBullets(this.enemyBullets);
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, 'ARENA LIMPA!', '#34d399');
    this.emitHudSnapshot();
  }

  public adminTriggerAction(action: AdminMpAction): void {
    if (this.gameMode !== 'multiplayer') return;
    this.adminUsedThisRun = true;
    this.net.sendAdminAction(this.adminKey, action);
  }

  public wasAdminUsed(): boolean {
    return this.adminUsedThisRun || this.adminGodMode;
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'chase' ? 'tactical' : 'chase';
    this.emitHudSnapshot();
  }

  private updateWeaponVisual(): void {
    this.playerRig.smgMesh.visible = this.player.weaponIndex === 0;
    this.playerRig.shotgunMesh.visible = this.player.weaponIndex === 1;
    this.playerRig.rocketMesh.visible = this.player.weaponIndex === 2;
  }

  public cycleWeapon(): void {
    if (this.phase !== 2 && this.phase !== 3) return;
    this.player.weaponIndex = (this.player.weaponIndex + 1) % WEAPONS.length;
    this.updateWeaponVisual();
    const w = WEAPONS[this.player.weaponIndex];
    this.sound.playSkill('vortex');
    this.addFloatingText(this.player.x, 6, this.player.z, w.name, w.color);
    this.emitHudSnapshot();
  }

  public triggerDash(): void {
    if (this.status !== 'PLAYING' || (this.gameMode === 'multiplayer' && !this.netAlive)) return;
    if (this.phase === 2 || this.phase === 3) {
      this.firePlayerWeapon();
      return;
    }
    if (this.player.dashCooldown > 0) return;
    this.player.dashTimer = 0.28;
    this.player.dashCooldown = 1.1;
    this.sound.playSkill('fury');
    this.createParticles(this.player.x, 1.5, this.player.z, 0xf87171, 12, 18);
  }

  public useSkill(slot: 's1' | 's2' | 's3' | 's4'): void {
    if (this.status !== 'PLAYING' || (this.gameMode === 'multiplayer' && !this.netAlive)) return;
    const pRadius = this.getPlayerRadius();
    const relicMult =
      (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) *
      (this.phase === 3 ? this.furyMultiplier : 1.0);

    if (this.phase === 2 || this.phase === 3) {
      if (slot === 's1') {
        const sk = this.player.skills.bulletStorm;
        if (sk.cd > 0) return;
        sk.cd = sk.maxCd;
        sk.active = sk.duration;
        this.sound.playSkill('vortex');
        this.addFloatingText(this.player.x, 7, this.player.z, 'CHUVA DE BALAS 360°!', '#34d399');
        this.createParticles(this.player.x, 2, this.player.z, 0xfacc15, 20, 22);
        if (this.gameMode === 'multiplayer') this.net.sendSkill(slot);
      } else if (slot === 's2') {
        const sk = this.player.skills.grenadeRing;
        if (sk.cd > 0) return;
        sk.cd = sk.maxCd;
        this.sound.playSkill('scream');
        this.screenShake = 1.2;
        this.addFloatingText(this.player.x, 7, this.player.z, 'GRANADAS FRAGMENTADAS!', '#c084fc');
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10;
          const bx = this.player.x + Math.sin(ang) * (pRadius + 1);
          const bz = this.player.z + Math.cos(ang) * (pRadius + 1);
          const vx = Math.sin(ang) * 52;
          const vz = Math.cos(ang) * 52;
          this.spawnProjectile(
            this.playerBullets,
            bx,
            2.2,
            bz,
            vx,
            0,
            vz,
            95 * relicMult,
            0xf97316,
            true,
            0.85,
            1.1,
          );
          if (this.gameMode === 'multiplayer' && i % 2 === 0) {
            this.net.sendShoot({
              x: bx,
              y: 2.2,
              z: bz,
              vx,
              vy: 0,
              vz,
              damage: Math.round(95 * relicMult),
              colorHex: 0xf97316,
              explosive: true,
              radius: 0.85,
              life: 1.1,
            });
          }
        }
        if (this.gameMode === 'multiplayer') this.net.sendSkill(slot);
      } else if (slot === 's3') {
        const sk = this.player.skills.energyShield;
        if (sk.cd > 0) return;
        sk.cd = sk.maxCd;
        sk.active = sk.duration;
        this.clearBullets(this.enemyBullets);
        this.sound.playSkill('fury');
        this.addFloatingText(this.player.x, 7, this.player.z, 'ESCUDO DE PLASMA!', '#60a5fa');
        this.createParticles(this.player.x, 2, this.player.z, 0x38bdf8, 24, 20);
        if (this.gameMode === 'multiplayer') this.net.sendSkill(slot);
      } else if (slot === 's4') {
        const sk = this.player.skills.orbitalStrike;
        if (sk.cd > 0) return;
        sk.cd = sk.maxCd;
        const aim = this.player.aimAngle;
        const tx = Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.player.x + Math.sin(aim) * 26));
        const tz = Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.player.z + Math.cos(aim) * 26));
        sk.x = tx;
        sk.z = tz;
        sk.timer = 0.65;
        this.orbitalBeamMesh.position.set(tx, 45, tz);
        this.orbitalBeamMesh.visible = true;
        this.sound.playMilestone();
        this.screenShake = 2.0;
        this.hitstopTimer = 0.05;
        this.addFloatingText(tx, 10, tz, 'ATAQUE ORBITAL!', '#f87171');
        this.createParticles(tx, 2, tz, 0xef4444, 34, 30);

        const blastRad = this.phase === 3 ? 32 : 22;
        for (let i = this.hunters.length - 1; i >= 0; i--) {
          const h = this.hunters[i];
          if (Math.hypot(h.x - tx, h.z - tz) <= blastRad) {
            this.registerPhase2Kill(h, i);
          }
        }
        if (this.gameMode === 'multiplayer') {
          this.net.sendSkill(slot, tx, tz);
          for (const rp of this.remotePlayers.values()) {
            if (!rp.state.alive) continue;
            if (Math.hypot(rp.x - tx, rp.z - tz) <= blastRad + 4) {
              this.net.sendHit(rp.id, 130, 'weapon');
            }
          }
        }
        if (this.phase === 3) {
          for (let i = this.vehicles.length - 1; i >= 0; i--) {
            const v = this.vehicles[i];
            if (Math.hypot(v.x - tx, v.z - tz) <= blastRad + v.radius) {
              this.destroyVehicle(v, i);
            }
          }
          for (const b of this.buildings) {
            if (!b.demolished && Math.hypot(b.x - tx, b.z - tz) <= blastRad + 9) {
              this.demolishBuilding(b);
            }
          }
        }
        if (this.boss && Math.hypot(this.boss.x - tx, this.boss.z - tz) <= blastRad + this.boss.radius) {
          this.damageBoss(520 * (this.phase === 3 ? this.furyMultiplier : 1));
        }
      }
      this.emitHudSnapshot();
      return;
    }

    // Phase 1 skills
    const map: Record<'s1' | 's2' | 's3' | 's4', 'vortex' | 'scream' | 'fury' | 'surge'> = {
      s1: 'vortex',
      s2: 'scream',
      s3: 'fury',
      s4: 'surge',
    };
    const key = map[slot];
    const sk = this.player.skills[key];
    if (sk.cd > 0) return;

    if (this.player.meters < sk.unlockMeters) {
      this.addFloatingText(this.player.x, 7, this.player.z, `CRESÇA ATÉ ${sk.unlockMeters}m!`, '#a1a1aa');
      return;
    }

    sk.cd = sk.maxCd;
    if (this.gameMode === 'multiplayer') this.net.sendSkill(slot);

    if (key === 'vortex') {
      this.player.skills.vortex.active = this.player.skills.vortex.duration;
      this.sound.playSkill('vortex');
      this.addFloatingText(this.player.x, 7, this.player.z, 'VÓRTICE SUGADOR!', '#34d399');
    } else if (key === 'scream') {
      this.player.skills.scream.waveRadius = 2;
      this.sound.playSkill('scream');
      this.screenShake = 1.4;
      this.addFloatingText(this.player.x, 7, this.player.z, 'GRITO PARALISANTE!', '#c084fc');
      const range = pRadius * 4.5 + 26;
      this.clearBullets(this.enemyBullets);
      for (const h of this.hunters) {
        const d = Math.hypot(h.x - this.player.x, h.z - this.player.z);
        if (d < range) {
          h.stunTimer = 3.2;
          if (d > 0.1) {
            h.vx = ((h.x - this.player.x) / d) * 26;
            h.vz = ((h.z - this.player.z) / d) * 26;
          }
        }
      }
      if (this.gameMode === 'multiplayer') {
        for (const rp of this.remotePlayers.values()) {
          if (!rp.state.alive) continue;
          if (Math.hypot(rp.x - this.player.x, rp.z - this.player.z) < range) {
            this.net.sendHit(rp.id, 24, 'chomp');
          }
        }
      }
      if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) < range + this.boss.radius) {
        this.damageBoss(320);
      }
    } else if (key === 'fury') {
      this.player.skills.fury.active = this.player.skills.fury.duration;
      this.sound.playSkill('fury');
      this.screenShake = 1.0;
      this.addFloatingText(this.player.x, 7, this.player.z, 'FÚRIA DEVORADORA!', '#f87171');
    } else if (key === 'surge') {
      this.player.skills.surge.active = this.player.skills.surge.duration;
      this.player.skills.surge.angle = this.player.facingAngle;
      this.player.skills.surge.swallowed = 0;
      this.sound.playSkill('surge');
      this.screenShake = 1.3;
      this.addFloatingText(this.player.x, 7, this.player.z, 'ÍMPETO SUGADOR!', '#facc15');
    }
    this.emitHudSnapshot();
  }

  public useInventoryItem(index: number): void {
    if (index < 0 || index >= this.inventory.length) return;
    if (this.gameMode === 'multiplayer' && !this.netAlive) return;
    const slot = this.inventory[index];

    if (slot.type === 'relic') {
      this.equippedRelic = slot.id;
      this.sound.playMilestone();
      this.addFloatingText(this.player.x, 7, this.player.z, `EQUIPADO: ${slot.name}`, '#34d399');
      this.emitHudSnapshot();
      return;
    }

    if (slot.id === 'medkit') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      if (this.gameMode === 'multiplayer') this.net.sendHealItem(45);
      this.sound.playMilestone();
      this.createParticles(this.player.x, 2, this.player.z, 0x34d399, 14, 18);
      this.addFloatingText(this.player.x, 7, this.player.z, '+45 HP!', '#34d399');
    } else if (slot.id === 'burger') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
      if (this.gameMode === 'multiplayer') this.net.sendHealItem(20);
      this.sound.playEat(this.player.meters);
      this.createParticles(this.player.x, 2, this.player.z, 0xfacc15, 16, 18);
      if (this.phase === 1) {
        this.growMonster(3.5, '+3.5m');
      } else {
        this.addFloatingText(this.player.x, 7, this.player.z, '+20 HP!', '#facc15');
      }
    } else if (slot.id === 'ammo_crate') {
      Object.values(this.player.skills).forEach((s) => {
        s.cd = 0;
      });
      this.player.skills.fury.active = 3.0;
      this.sound.playSkill('fury');
      this.createParticles(this.player.x, 2, this.player.z, 0xef4444, 18, 20);
      this.addFloatingText(this.player.x, 7, this.player.z, 'RECARGA TOTAL + FÚRIA!', '#f87171');
    }

    slot.qty -= 1;
    if (slot.qty <= 0) {
      this.inventory.splice(index, 1);
    }
    this.emitHudSnapshot();
  }

  public dropInventoryItem(index: number): void {
    if (index < 0 || index >= this.inventory.length) return;
    const slot = this.inventory[index];
    if (this.equippedRelic === slot.id) this.equippedRelic = null;
    if (this.gameMode === 'solo') {
      this.spawnLootDrop(this.player.x + 5, this.player.z + 5, slot.id);
    }
    slot.qty -= 1;
    if (slot.qty <= 0) {
      this.inventory.splice(index, 1);
    }
    this.emitHudSnapshot();
  }

  private addItemToInventory(itemId: ItemId, amount = 1): boolean {
    const def = ITEM_CATALOG[itemId];
    const existing = this.inventory.find((s) => s.id === itemId);
    if (existing) {
      existing.qty += amount;
      this.emitHudSnapshot();
      return true;
    }
    if (this.inventory.length >= 12) {
      this.addFloatingText(this.player.x, 7, this.player.z, 'MOCHILA CHEIA!', '#f87171');
      return false;
    }
    this.inventory.push({ ...def, qty: amount });
    this.emitHudSnapshot();
    return true;
  }

  private firePlayerWeapon(): void {
    if ((this.phase !== 2 && this.phase !== 3) || this.player.fireCooldown > 0) return;
    if (this.gameMode === 'multiplayer' && !this.netAlive) return;
    const w = WEAPONS[this.player.weaponIndex];
    this.player.fireCooldown = w.cooldown;
    this.sound.playSkill(`shoot_${w.id}`);

    const muzzleDist = this.getPlayerRadius() * 1.15;
    const baseAng = this.player.aimAngle;
    const relicMult = this.equippedRelic === 'relic_crown' ? 1.35 : 1.0;
    const muzzleY = this.phase === 3 ? 5.2 : 2.6;
    const colorHex = new THREE.Color(w.color).getHex();

    for (let i = 0; i < w.count; i++) {
      const ang = baseAng + (Math.random() - 0.5) * w.spread;
      const bx = this.player.x + Math.sin(ang) * muzzleDist;
      const bz = this.player.z + Math.cos(ang) * muzzleDist;
      const vx = Math.sin(ang) * w.speed;
      const vz = Math.cos(ang) * w.speed;
      const dmg = w.damage * relicMult;
      const rad = w.explosive ? 0.9 : 0.45;
      this.spawnProjectile(
        this.playerBullets,
        bx,
        muzzleY,
        bz,
        vx,
        0,
        vz,
        dmg,
        colorHex,
        Boolean(w.explosive),
        rad,
        1.5,
      );
      if (this.gameMode === 'multiplayer' && i === 0) {
        this.net.sendShoot({
          x: bx,
          y: muzzleY,
          z: bz,
          vx,
          vy: 0,
          vz,
          damage: Math.round(dmg),
          colorHex,
          explosive: Boolean(w.explosive),
          radius: rad,
          life: 1.5,
        });
      }
    }
  }

  private spawnProjectile(
    list: BulletEntity[],
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    colorHex: number,
    explosive: boolean,
    radius: number,
    life: number,
    isBossShot = false,
  ): void {
    const mesh = new THREE.Mesh(
      this.bulletGeo,
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(radius * 1.6);
    this.fxGroup.add(mesh);

    list.push({ x, y, z, vx, vy, vz, damage, explosive, radius, life, isBossShot, mesh });
  }

  private clearBullets(list: BulletEntity[]): void {
    for (const b of list) {
      this.fxGroup.remove(b.mesh);
      (b.mesh.material as THREE.Material).dispose();
    }
    list.length = 0;
  }

  private growMonster(amount: number, customText?: string): void {
    if (this.phase === 2) return;
    const prevIdx = STAGES.findIndex((s) => this.player.meters >= s.min && this.player.meters < s.max);
    const scaleFactor = this.player.meters < 10 ? 1 : 1 + this.player.meters * 0.085;
    this.player.meters += amount * scaleFactor;
    this.player.eaten++;
    this.player.biteTimer = 0.24;
    this.syncPlayerScale();

    for (const m of this.phase1BossMilestones) {
      if (this.player.meters >= m && !this.spawnedPhase1Bosses[m] && !this.boss) {
        this.spawnedPhase1Bosses[m] = true;
        const idx = this.phase1BossMilestones.indexOf(m) + 1;
        this.spawnBoss({
          tier: `p1_boss_${m}`,
          isLakersCrow: true,
          name: `CORVO DOS LAKERS #67 (${m}m · ${idx}/3)`,
          hp: 820 + m * 18,
          radius: 7.5 + idx * 1.1,
          speed: 14 + idx * 1.0,
          colorHex: 0xfacc15,
          rewardMeters: 7.0,
        });
        break;
      }
    }

    if (this.player.meters >= 100.0) {
      this.startPhase2();
      return;
    }

    const newIdx = STAGES.findIndex((s) => this.player.meters >= s.min && this.player.meters < s.max);
    if (newIdx > prevIdx && newIdx !== -1) {
      this.sound.playMilestone();
      this.screenShake = 1.1;
      this.addFloatingText(this.player.x, 8, this.player.z, STAGES[newIdx].name.toUpperCase(), '#34d399');
    } else if (customText) {
      this.addFloatingText(this.player.x, 6, this.player.z, customText, '#fde047');
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.boss) return;
    const relicMult = this.equippedRelic === 'relic_crown' ? 1.35 : 1.0;
    const finalDmg = Math.round(dmg * relicMult);
    this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
    this.boss.hitFlash = 0.14;
    this.createParticles(this.boss.x, 4, this.boss.z, 0xef4444, 12, 18);
    this.addFloatingText(this.boss.x, 11, this.boss.z, `-${finalDmg}`, '#fca5a5');

    if (this.boss.hp <= 0) {
      const defeated = this.boss;
      this.actorsGroup.remove(defeated.mesh);
      this.boss = null;
      this.bossSpawned = false;
      this.sound.playMilestone();
      this.screenShake = 2.2;
      this.hitstopTimer = 0.06;
      this.createParticles(defeated.x, 5, defeated.z, 0xfacc15, 40, 28);
      this.spawnLootDrop(defeated.x, defeated.z, defeated.tier === 'p2_boss2' ? 'relic_crown' : 'burger');

      if (this.phase === 1) {
        this.addFloatingText(defeated.x, 10, defeated.z, `${defeated.name} DEVORADO! +7m!`, '#fde047');
        this.growMonster(defeated.rewardMeters || 7.0);
      } else if (defeated.tier === 'p2_boss1') {
        this.phase2BossStage = 2;
        this.addFloatingText(defeated.x, 10, defeated.z, 'CHEFÃO 1 DERROTADO! PREPARE-SE PARA EXU BOLINHA!', '#f87171');
        window.setTimeout(() => {
          if (this.status === 'PLAYING' && this.phase === 2) {
            this.spawnBoss({
              tier: 'p2_boss2',
              isExuBolinha: true,
              name: 'CHEFÃO FINAL 2/2: EXU BOLINHA',
              hp: 3400,
              radius: 9.5,
              speed: 17,
              colorHex: 0x0c0c0e,
            });
          }
        }, 1200);
      } else {
        this.bossDefeated = true;
        this.phase2BossStage = 0;
        this.addFloatingText(defeated.x, 10, defeated.z, 'EXU BOLINHA DERROTADO! MODO GODZILLA...', '#fde047');
        window.setTimeout(() => {
          if (this.status === 'PLAYING' && this.phase === 2) {
            this.startPhase3();
          }
        }, 1400);
      }
      this.emitHudSnapshot();
    }
  }

  private registerPhase2Kill(h: HunterEntity, idx: number): void {
    this.actorsGroup.remove(h.mesh);
    this.hunters.splice(idx, 1);
    this.player.kills++;
    this.sound.playEat(5);
    this.createParticles(h.x, 2, h.z, 0xef4444, 14, 18);
    this.addFloatingText(h.x, 4.5, h.z, 'ELIMINADO! +1', '#facc15');
    if (Math.random() < 0.35) {
      this.spawnLootDrop(h.x, h.z);
    }
    if (this.player.kills >= this.player.phase2Goal && !this.bossSpawned && !this.boss) {
      this.phase2BossStage = 1;
      this.spawnBoss({
        tier: 'p2_boss1',
        isLakersCrow: true,
        name: 'CHEFÃO 1/2: CORVO DOS LAKERS #67',
        hp: 2000,
        radius: 8.8,
        speed: 15.5,
        colorHex: 0xfacc15,
      });
    }
  }

  private destroyVehicle(v: VehicleEntity, idx: number): void {
    this.actorsGroup.remove(v.mesh);
    this.vehicles.splice(idx, 1);
    this.player.kills++;
    this.sound.playEat(10);
    const isAir = v.type === 'jet' || v.type === 'attack_heli';
    this.createParticles(v.x, isAir ? 10.5 : 2.8, v.z, 0xf97316, 22, 24);
    const labelMap: Record<VehicleEntity['type'], string> = {
      jet: 'CAÇA DESTRUÍDO!',
      attack_heli: 'HELICÓPTERO ABATIDO!',
      mecha: 'MECHA DESTRUÍDO!',
      tank: 'TANQUE PISOTEADO!',
    };
    this.addFloatingText(v.x, isAir ? 12 : 5.5, v.z, labelMap[v.type], '#fde047');
  }

  private demolishBuilding(b: BuildingEntity): void {
    if (b.demolished) return;
    b.demolished = true;
    b.mesh.visible = false;

    const rubble = new THREE.Mesh(this.rubbleGeo, this.rubbleMat);
    rubble.position.set(b.x, 1.1, b.z);
    const rx = this.phase === 3 ? Math.max(2.0, b.w * 0.14) : 2.4;
    const rz = this.phase === 3 ? Math.max(2.0, b.d * 0.14) : 2.4;
    rubble.scale.set(rx, 0.55, rz);
    this.worldPropsGroup.add(rubble);
    b.rubbleMesh = rubble;

    this.demolishedCount++;
    this.furyMultiplier = Number((this.furyMultiplier + 0.25).toFixed(2));
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
    this.sound.playMilestone();
    this.screenShake = 1.9;
    this.hitstopTimer = 0.04;

    this.createParticles(b.x, 4, b.z, 0xa1a1aa, 24, 24);
    this.createParticles(b.x, 5, b.z, 0xf97316, 16, 20);
    this.spawnLootDrop(b.x, b.z, Math.random() < 0.5 ? 'relic_crown' : 'relic_fang');
    this.addFloatingText(b.x, 9, b.z, `PRÉDIO DEMOLIDO! FÚRIA ${this.furyMultiplier.toFixed(1)}x`, '#facc15');
  }

  private resolveBuildingCollision(entity: { x: number; z: number }, radius: number): void {
    for (const b of this.buildings) {
      if (b.demolished) continue;
      if (this.phase === 1) {
        const dx = entity.x - b.x;
        const dz = entity.z - b.z;
        const dist = Math.hypot(dx, dz);
        const minDist = radius + b.trunkRadius;
        if (dist < minDist) {
          const safe = dist || 0.01;
          const overlap = minDist - safe;
          entity.x += (dx / safe) * overlap;
          entity.z += (dz / safe) * overlap;
        }
      } else {
        const halfW = b.w / 2;
        const halfD = b.d / 2;
        const cx = Math.max(b.x - halfW, Math.min(entity.x, b.x + halfW));
        const cz = Math.max(b.z - halfD, Math.min(entity.z, b.z + halfD));
        const dx = entity.x - cx;
        const dz = entity.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius) {
          const dist = Math.sqrt(dSq) || 0.01;
          const overlap = radius - dist;
          entity.x += (dx / dist) * overlap;
          entity.z += (dz / dist) * overlap;
        }
      }
    }
  }

  private createParticles(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.fxGroup.add(mesh);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * 10,
        vz: Math.sin(ang) * spd,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        mesh,
      });
    }
  }

  private addFloatingText(x: number, y: number, z: number, text: string, color: string): void {
    this.floatingTexts.push({
      id: this.labelIdSeq++,
      x,
      y,
      z,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  private endGame(): void {
    if (this.gameMode === 'multiplayer') {
      // Respawn is managed authoritatively by the server in multiplayer
      return;
    }
    this.status = 'GAMEOVER';
    this.pointerDown = false;
    this.emitHudSnapshot();
  }

  private updateAimAngle(): void {
    if (this.phase !== 2 && this.phase !== 3) {
      this.player.aimAngle = this.player.facingAngle;
      return;
    }

    if (this.pointerActive && !this.touchMove.active) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _ndc.x = ((this.pointerClientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((this.pointerClientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, this.camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _intersectPt)) {
        this.player.aimAngle = Math.atan2(
          _intersectPt.x - this.player.x,
          _intersectPt.z - this.player.z,
        );
        this.aimReticleMesh.position.set(_intersectPt.x, 0.16, _intersectPt.z);
        return;
      }
    }

    // Auto-aim fallback for touch / keyboard
    let bestDist = Infinity;
    let targetX = this.player.x + Math.sin(this.player.facingAngle) * 18;
    let targetZ = this.player.z + Math.cos(this.player.facingAngle) * 18;
    if (this.boss) {
      const d = Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z);
      if (d < 85) {
        bestDist = d;
        targetX = this.boss.x;
        targetZ = this.boss.z;
      }
    }
    const pool = this.phase === 3 ? this.vehicles : this.hunters;
    for (const t of pool) {
      const d = Math.hypot(t.x - this.player.x, t.z - this.player.z);
      if (d < bestDist && d < 85) {
        bestDist = d;
        targetX = t.x;
        targetZ = t.z;
      }
    }
    this.player.aimAngle = Math.atan2(targetX - this.player.x, targetZ - this.player.z);
    this.aimReticleMesh.position.set(targetX, 0.16, targetZ);
  }

  private updateSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle firefly drift in Phase 1
    if (this.fireflyPoints.visible) {
      const posAttr = this.fireflyPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = this.fireflyBasePos[i * 3];
        const by = this.fireflyBasePos[i * 3 + 1];
        const bz = this.fireflyBasePos[i * 3 + 2];
        posAttr.setXYZ(
          i,
          bx + Math.sin(this.elapsed * 0.9 + i) * 2.2,
          by + Math.sin(this.elapsed * 1.4 + i * 0.7) * 0.85,
          bz + Math.cos(this.elapsed * 0.8 + i) * 2.2,
        );
      }
      posAttr.needsUpdate = true;
    }

    // Menu live-world diorama orbit
    if (this.status !== 'PLAYING') {
      const angle = this.elapsed * 0.18;
      const targetCamX = Math.sin(angle) * 22;
      const targetCamZ = Math.cos(angle) * 22;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetCamX, 3.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 9.5, 3.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetCamZ, 3.5, dt);
      this.camLook.set(0, 2.2, 0);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      // Gentle idle animation on Papa-Pau
      this.playerRig.jaw.rotation.x = 0.18 + Math.sin(this.elapsed * 2.2) * 0.08;
      this.playerRig.leftArm.rotation.x = Math.sin(this.elapsed * 1.6) * 0.08;
      this.playerRig.rightArm.rotation.x = -Math.sin(this.elapsed * 1.6) * 0.08;
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 5.2);
    if (this.player.biteTimer > 0) this.player.biteTimer -= dt;
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.dashTimer > 0) this.player.dashTimer -= dt;
    if (this.player.dashCooldown > 0) this.player.dashCooldown -= dt;
    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;

    if (this.adminGodMode) {
      this.player.hp = this.player.maxHp;
      this.player.invulnTimer = 0.2;
      Object.values(this.player.skills).forEach((s) => {
        s.cd = 0;
      });
    }

    const sk = this.player.skills;
    if (sk.vortex.cd > 0) sk.vortex.cd = Math.max(0, sk.vortex.cd - dt);
    if (sk.vortex.active > 0) sk.vortex.active = Math.max(0, sk.vortex.active - dt);

    if (sk.scream.cd > 0) sk.scream.cd = Math.max(0, sk.scream.cd - dt);
    if (sk.scream.waveRadius > 0) {
      sk.scream.waveRadius += dt * 78;
      if (sk.scream.waveRadius > this.getPlayerRadius() * 4.5 + 26) {
        sk.scream.waveRadius = 0;
      }
    }

    if (sk.fury.cd > 0) sk.fury.cd = Math.max(0, sk.fury.cd - dt);
    if (sk.fury.active > 0) sk.fury.active = Math.max(0, sk.fury.active - dt);

    if (sk.surge.cd > 0) sk.surge.cd = Math.max(0, sk.surge.cd - dt);
    if (sk.surge.active > 0) {
      sk.surge.active = Math.max(0, sk.surge.active - dt);
      if (sk.surge.active === 0 && sk.surge.swallowed > 0) {
        this.addFloatingText(this.player.x, 7, this.player.z, `ÍMPETO SUGOU ${sk.surge.swallowed}!`, '#fde047');
      }
    }

    if (sk.bulletStorm.cd > 0) sk.bulletStorm.cd = Math.max(0, sk.bulletStorm.cd - dt);
    if (sk.bulletStorm.active > 0) {
      sk.bulletStorm.active = Math.max(0, sk.bulletStorm.active - dt);
      const spinAng = this.elapsed * 16;
      const relicMult = this.equippedRelic === 'relic_crown' ? 1.35 : 1.0;
      for (let s = 0; s < 2; s++) {
        const ang = spinAng + s * Math.PI;
        this.spawnProjectile(
          this.playerBullets,
          this.player.x + Math.sin(ang) * (this.getPlayerRadius() + 0.8),
          2.6,
          this.player.z + Math.cos(ang) * (this.getPlayerRadius() + 0.8),
          Math.sin(ang) * 78,
          0,
          Math.cos(ang) * 78,
          24 * relicMult,
          0x34d399,
          false,
          0.45,
          1.1,
        );
      }
    }
    if (sk.grenadeRing.cd > 0) sk.grenadeRing.cd = Math.max(0, sk.grenadeRing.cd - dt);
    if (sk.energyShield.cd > 0) sk.energyShield.cd = Math.max(0, sk.energyShield.cd - dt);
    if (sk.energyShield.active > 0) {
      sk.energyShield.active = Math.max(0, sk.energyShield.active - dt);
      const shieldRad = this.getPlayerRadius() + 2.8;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (Math.hypot(b.x - this.player.x, b.z - this.player.z) <= shieldRad) {
          this.spawnProjectile(
            this.playerBullets,
            b.x,
            b.y,
            b.z,
            -b.vx * 1.5,
            0,
            -b.vz * 1.5,
            45,
            0x38bdf8,
            false,
            0.55,
            1.3,
          );
          this.fxGroup.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          this.enemyBullets.splice(i, 1);
        }
      }
    }
    if (sk.orbitalStrike.cd > 0) sk.orbitalStrike.cd = Math.max(0, sk.orbitalStrike.cd - dt);
    if (sk.orbitalStrike.timer > 0) {
      sk.orbitalStrike.timer = Math.max(0, sk.orbitalStrike.timer - dt);
      if (sk.orbitalStrike.timer === 0) this.orbitalBeamMesh.visible = false;
    }

    if (this.gameMode === 'multiplayer' && !this.netAlive) {
      this.netRespawnTimer = Math.max(0, this.netRespawnTimer - dt);
      this.player.vx = 0;
      this.player.vz = 0;
    } else {
      // Player Movement
      const pRadius = this.getPlayerRadius();
      const isSurging = sk.surge.active > 0;
      const furyBoost = sk.fury.active > 0 ? 1.42 : 1.0;
      const dashBoost = this.player.dashTimer > 0 ? 2.1 : 1.0;
      const relicSpeed = this.equippedRelic === 'relic_fang' ? 1.22 : 1.0;
      const adminSpeed = this.adminSpeedBoost ? 1.85 : 1.0;
      const effMeters = this.phase === 2 ? 12 : Math.min(60, this.player.meters);
      const moveSpeed = (24 + effMeters * 0.72) * furyBoost * dashBoost * relicSpeed * adminSpeed;

      if (isSurging) {
        const surgeSpd = moveSpeed * 2.8 + 42;
        this.player.vx = Math.sin(sk.surge.angle) * surgeSpd;
        this.player.vz = Math.cos(sk.surge.angle) * surgeSpd;
        this.player.facingAngle = sk.surge.angle;
        this.player.walkCycle += dt * 24;
        this.player.biteTimer = 0.14;
      } else {
        let mx = 0;
        let mz = 0;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) mz -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) mz += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;

        if (this.touchMove.active) {
          mx = this.touchMove.dx;
          mz = this.touchMove.dy;
        }

        const len = Math.hypot(mx, mz);
        if (len > 0.05) {
          const nx = mx / Math.max(1, len);
          const nz = mz / Math.max(1, len);
          this.player.vx = nx * moveSpeed;
          this.player.vz = nz * moveSpeed;
          this.player.facingAngle = Math.atan2(nx, nz);
          this.player.walkCycle += dt * (11 + dashBoost * 4);
        } else {
          this.player.vx *= 0.8;
          this.player.vz *= 0.8;
        }
      }

      this.updateAimAngle();
      if ((this.phase === 2 || this.phase === 3) && (this.pointerDown || this.keys['Space'] || this.touchMove.firing)) {
        this.firePlayerWeapon();
      }

      this.player.x += this.player.vx * dt;
      this.player.z += this.player.vz * dt;

      if (this.phase === 3) {
        for (const b of this.buildings) {
          if (b.demolished) continue;
          if (Math.hypot(this.player.x - b.x, this.player.z - b.z) < pRadius + b.trunkRadius) {
            this.demolishBuilding(b);
          }
        }
      } else if (this.phase === 2 || this.player.meters < 6.5) {
        this.resolveBuildingCollision(this.player, pRadius * 0.65);
      }

      this.player.x = Math.max(-HALF_WORLD + pRadius, Math.min(HALF_WORLD - pRadius, this.player.x));
      this.player.z = Math.max(-HALF_WORLD + pRadius, Math.min(HALF_WORLD - pRadius, this.player.z));

      // Animate Papa-Pau 3D Rig
      this.playerRig.group.position.set(this.player.x, 0, this.player.z);
      const displayRot = this.phase === 2 || this.phase === 3 ? this.player.aimAngle : this.player.facingAngle;
      this.playerRig.group.rotation.y = displayRot;

      const movingMag = Math.min(1, Math.hypot(this.player.vx, this.player.vz) / 14);
      const swing = Math.sin(this.player.walkCycle) * 0.65 * movingMag;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.7;
      this.playerRig.rightArm.rotation.x = this.phase === 2 || this.phase === 3 ? -1.15 : swing * 0.7;
      this.playerRig.jaw.rotation.x = this.player.biteTimer > 0 ? 0.68 : 0.14 + Math.sin(this.elapsed * 3) * 0.05;

      const furyOnLocal = sk.fury.active > 0;
      this.playerRig.furyAura.visible = furyOnLocal;
      if (furyOnLocal) {
        this.playerRig.furyAura.rotation.z = this.elapsed * 3;
        this.playerRig.skinMats[0].color.setHex(0xa85555);
        this.playerRig.eyeMats[0].emissive.setHex(0xf87171);
      } else {
        this.playerRig.skinMats[0].color.setHex(0x8e9093);
        this.playerRig.eyeMats[0].emissive.setHex(0xa3e635);
      }
      this.playerRig.shieldMesh.visible = sk.energyShield.active > 0;
      if (sk.energyShield.active > 0) {
        this.playerRig.shieldMesh.rotation.y = this.elapsed * 1.8;
      }
    }

    const pRadius = this.getPlayerRadius();
    const isSurging = this.netAlive && sk.surge.active > 0;
    const furyOn = this.netAlive && sk.fury.active > 0;

    // Animate & collide Remote Multiplayer Papa-Paus
    if (this.gameMode === 'multiplayer') {
      const nowMs = performance.now();
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) {
          rp.rig.group.visible = false;
          continue;
        }
        rp.rig.group.visible = true;
        rp.x = THREE.MathUtils.damp(rp.x, rp.state.x, 12, dt);
        rp.z = THREE.MathUtils.damp(rp.z, rp.state.z, 12, dt);
        const targetRot = rp.state.phase >= 2 ? rp.state.aimAngle : rp.state.facingAngle;
        let rotDiff = targetRot - rp.rotY;
        while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
        while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
        rp.rotY += rotDiff * Math.min(1, dt * 14);

        rp.rig.group.position.set(rp.x, 0, rp.z);
        rp.rig.group.rotation.y = rp.rotY;
        const sc = this.getPlayerVisualScaleFor(rp.state.phase, rp.state.meters);
        rp.rig.group.scale.setScalar(sc);

        rp.walkCycle += dt * (11 * rp.state.walkSpeed);
        const swing = Math.sin(rp.walkCycle) * 0.65 * rp.state.walkSpeed;
        rp.rig.leftLeg.rotation.x = swing;
        rp.rig.rightLeg.rotation.x = -swing;
        rp.rig.leftArm.rotation.x = -swing * 0.7;
        rp.rig.rightArm.rotation.x = rp.state.phase >= 2 ? -1.15 : swing * 0.7;
        rp.rig.jaw.rotation.x = rp.state.biteTimer > 0 ? 0.68 : 0.14 + Math.sin(this.elapsed * 3) * 0.05;

        const rArmed = rp.state.phase >= 2;
        rp.rig.weaponMount.visible = rArmed;
        if (rArmed) {
          rp.rig.smgMesh.visible = rp.state.weaponIndex === 0;
          rp.rig.shotgunMesh.visible = rp.state.weaponIndex === 1;
          rp.rig.rocketMesh.visible = rp.state.weaponIndex === 2;
        }
        rp.rig.furyAura.visible = rp.state.furyActive;
        if (rp.state.furyActive) {
          rp.rig.furyAura.rotation.z = this.elapsed * 3;
          rp.rig.skinMats[0].color.setHex(0xa85555);
        } else {
          rp.rig.skinMats[0].color.copy(
            new THREE.Color(0x8e9093).lerp(new THREE.Color(rp.state.colorHex), 0.35),
          );
        }
        rp.rig.shieldMesh.visible = rp.state.shieldActive;
        if (rp.state.shieldActive) rp.rig.shieldMesh.rotation.y = this.elapsed * 1.8;

        // PvP Chomp / Contact combat
        if (this.netAlive) {
          const rRad = this.getPlayerRadiusFor(rp.state.phase, rp.state.meters);
          const dist = Math.hypot(this.player.x - rp.x, this.player.z - rp.z);
          if (dist < pRadius + rRad * 0.9 && nowMs - rp.lastChompSentAt > 260) {
            const canChomp =
              this.player.meters >= rp.state.meters * 1.15 ||
              furyOn ||
              isSurging ||
              this.player.dashTimer > 0 ||
              this.player.biteTimer > 0;
            if (canChomp) {
              rp.lastChompSentAt = nowMs;
              const dmg =
                isSurging ? 110 : furyOn || this.player.meters >= rp.state.meters * 1.15 ? 105 : 22;
              this.net.sendHit(rp.id, dmg, 'chomp');
              this.sound.playEat(this.player.meters);
              this.createParticles(rp.x, 2, rp.z, rp.state.colorHex, 10, 16);
            }
          }
        }
      }
    }

    // Skill FX meshes
    this.vortexRingMesh.visible = sk.vortex.active > 0;
    if (sk.vortex.active > 0) {
      this.vortexRingMesh.position.set(this.player.x, 0.15, this.player.z);
      const vr = (pRadius * 2.5 + 14) / 16;
      this.vortexRingMesh.scale.setScalar(vr);
      this.vortexRingMesh.rotation.z = -this.elapsed * 4.5;
    }

    this.screamRingMesh.visible = sk.scream.waveRadius > 0;
    if (sk.scream.waveRadius > 0) {
      this.screamRingMesh.position.set(this.player.x, 0.3, this.player.z);
      this.screamRingMesh.scale.setScalar(sk.scream.waveRadius);
    }

    // Animate Military Base radars, helicopter rotors & watchtower searchlights in Phase 2
    if (this.phase === 2) {
      for (const b of this.buildings) {
        if (b.radar) b.radar.rotation.y += dt * 2.2;
      }
      for (const r of this.baseRotors) {
        r.mainRotor.rotation.y += dt * 7.5;
        r.tailRotor.rotation.x += dt * 18;
      }
      for (let i = 0; i < this.baseSpotlights.length; i++) {
        this.baseSpotlights[i].rotation.y = i * 1.1 + Math.sin(this.elapsed * 0.85 + i * 1.7) * 0.85;
      }
    }

    // Update Camera (Damped 3D Chase / Tactical View)
    const visualScale = this.getPlayerVisualScale();
    const camHeight =
      this.cameraMode === 'tactical'
        ? 36 + visualScale * 9.5
        : 18 + visualScale * 5.8;
    const camDist =
      this.cameraMode === 'tactical'
        ? 22 + visualScale * 5.2
        : 22 + visualScale * 6.4;

    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeZ = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, this.player.x + shakeX, 6.5, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, camHeight, 5.0, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, this.player.z + camDist + shakeZ, 6.5, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.player.x, 8.5, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, visualScale * 1.4, 8.5, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this.player.z, 8.5, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.keyLight.position.set(this.player.x + 35, 78, this.player.z + 25);
    this.keyLight.target.position.set(this.player.x, 0, this.player.z);
    this.playerLight.position.set(this.player.x, 4 + visualScale * 2.5, this.player.z);

    // Update Sponges (Phase 1)
    const vortexActive = sk.vortex.active > 0;
    const vortexRange = pRadius * 3.5 + 16;
    const surgeRange = pRadius * 2.5 + 12;

    if (this.phase === 1) {
      for (let i = this.sponges.length - 1; i >= 0; i--) {
        const s = this.sponges[i];
        const dx = this.player.x - s.x;
        const dz = this.player.z - s.z;
        const dist = Math.hypot(dx, dz);
        s.animPhase += dt * 10;

        if (isSurging && dist < surgeRange && dist > 0.1) {
          s.panicked = true;
          s.vx = (dx / dist) * 90;
          s.vz = (dz / dist) * 90;
        } else if (vortexActive && dist < vortexRange && dist > 0.1) {
          s.panicked = true;
          s.vx = (dx / dist) * 52;
          s.vz = (dz / dist) * 52;
        } else if (dist < pRadius * 2.6 + 12 && dist > 0.1) {
          s.panicked = true;
          const fleeSpd = s.kind === 'wolf' ? 20 : 15;
          s.vx = (-dx / dist) * fleeSpd;
          s.vz = (-dz / dist) * fleeSpd;
        } else {
          s.panicked = false;
          s.wanderTimer -= dt;
          if (s.wanderTimer <= 0) {
            s.wanderTimer = 1.1 + Math.random() * 2.0;
            const ang = Math.random() * Math.PI * 2;
            const wanderSpd = s.kind === 'wolf' ? 10.5 : 6.5;
            s.vx = Math.cos(ang) * wanderSpd;
            s.vz = Math.sin(ang) * wanderSpd;
          }
        }

        s.x += s.vx * dt;
        s.z += s.vz * dt;
        this.resolveBuildingCollision(s, s.radius);
        s.x = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, s.x));
        s.z = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, s.z));

        const hopH = s.kind === 'mushroom_imp' ? 0.78 : 0.45;
        s.mesh.position.set(s.x, Math.abs(Math.sin(s.animPhase)) * hopH, s.z);
        if (Math.hypot(s.vx, s.vz) > 0.5) {
          s.mesh.rotation.y = Math.atan2(s.vx, s.vz);
        }

        if (this.netAlive && dist < pRadius * 1.2 + s.radius * 0.85) {
          if (isSurging) sk.surge.swallowed++;
          this.sound.playEat(this.player.meters);
          const fxColor = s.kind === 'mushroom_imp' ? 0xa855f7 : s.kind === 'wolf' ? 0xf59e0b : 0xfacc15;
          this.createParticles(s.x, 1.5, s.z, fxColor, 9, 15);
          this.actorsGroup.remove(s.mesh);
          this.sponges.splice(i, 1);
          if (s.kind === 'mushroom_imp') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
            this.growMonster(0.22, '+0.22m +HP');
          } else if (s.kind === 'wolf') {
            this.growMonster(0.26, '+0.26m');
          } else {
            this.growMonster(0.16, '+0.16m');
          }
        }
      }
      const spongeCap = this.gameMode === 'multiplayer' ? 38 : 60;
      if (this.sponges.length < spongeCap && Math.random() < 0.25) this.spawnSponge();
    }

    // Update Boss
    if (this.boss) {
      const b = this.boss;
      if (b.hitFlash > 0) {
        b.hitFlash -= dt;
        b.flashMat.color.setHex(b.hitFlash > 0 ? 0xffffff : b.baseColorHex);
      }
      b.animPhase += dt * 5;
      b.attackTimer -= dt;

      const bdx = this.player.x - b.x;
      const bdz = this.player.z - b.z;
      const bdist = Math.hypot(bdx, bdz);

      if (bdist > 0.1) {
        const spdMult = b.chargeTimer > 0 ? 2.1 : 1.0;
        if (b.chargeTimer > 0) b.chargeTimer -= dt;
        b.vx = (bdx / bdist) * b.speed * spdMult;
        b.vz = (bdz / bdist) * b.speed * spdMult;
      }

      b.x = Math.max(-HALF_WORLD + b.radius, Math.min(HALF_WORLD - b.radius, b.x + b.vx * dt));
      b.z = Math.max(-HALF_WORLD + b.radius, Math.min(HALF_WORLD - b.radius, b.z + b.vz * dt));
      b.mesh.position.set(b.x, 0, b.z);
      if (bdist > 0.1) {
        b.mesh.rotation.y = Math.atan2(bdx, bdz);
      }

      if (b.wingLeft && b.wingRight) {
        const flap = Math.sin(b.animPhase * 1.6) * 0.45;
        b.wingLeft.rotation.z = flap;
        b.wingRight.rotation.z = -flap;
      }
      if (b.basketball) {
        b.basketball.position.y = 0.9 + Math.abs(Math.sin(b.animPhase * 1.8)) * 1.8;
      }
      if (b.caneGroup) {
        b.caneGroup.rotation.x = Math.sin(b.animPhase * 1.4) * 0.22;
      }
      if (b.auraRing) {
        b.auraRing.rotation.z = this.elapsed * 2.5;
      }

      if (b.attackTimer <= 0 && bdist > 0.1) {
        const isFinal = b.tier === 'p2_boss2';
        b.attackTimer = isFinal ? 1.55 : 2.1;
        b.chargeTimer = isFinal ? 0.85 : 0.65;
        const baseAng = Math.atan2(bdx, bdz);
        const spreadCount = isFinal ? 4 : 2;
        for (let sp = -spreadCount; sp <= spreadCount; sp++) {
          const shotAng = baseAng + sp * 0.19;
          const shotSpd = isFinal ? 42 : 36;
          this.spawnProjectile(
            this.enemyBullets,
            b.x + Math.sin(shotAng) * b.radius * 0.85,
            2.6,
            b.z + Math.cos(shotAng) * b.radius * 0.85,
            Math.sin(shotAng) * shotSpd,
            0,
            Math.cos(shotAng) * shotSpd,
            isFinal ? 20 : 16,
            isFinal ? 0xef4444 : 0xf97316,
            false,
            0.75,
            2.8,
            true,
          );
        }
      }

      if (this.netAlive && bdist < pRadius + b.radius * 0.8) {
        const isAttacking = isSurging || furyOn || this.player.dashTimer > 0;
        if (isAttacking && b.hitFlash <= 0) {
          const dmg = isSurging ? 380 : furyOn ? 260 : 180;
          this.damageBoss(dmg);
          if (this.boss && bdist > 0.1) {
            this.boss.x -= (bdx / bdist) * 8;
            this.boss.z -= (bdz / bdist) * 8;
          }
        } else if (!isAttacking && this.player.invulnTimer <= 0) {
          this.player.hp -= 16;
          this.player.invulnTimer = 0.9;
          this.screenShake = 1.4;
          this.sound.playHit();
          this.addFloatingText(this.player.x, 7, this.player.z, '-16 HP!', '#f87171');
          if (this.player.hp <= 0) {
            this.endGame();
            return;
          }
        }
      }
    }

    // Update Hunters
    for (let i = this.hunters.length - 1; i >= 0; i--) {
      const h = this.hunters[i];
      if (h.hitFlash > 0) {
        h.hitFlash -= dt;
        h.bodyMat.color.setHex(h.hitFlash > 0 ? 0xffffff : h.baseColorHex);
      }
      if (h.rotorGroup) {
        h.rotorGroup.rotation.y += dt * 22;
      }

      const dx = this.player.x - h.x;
      const dz = this.player.z - h.z;
      const dist = Math.hypot(dx, dz);

      const reqSize = h.type === 'lumberjack' ? 5.2 : h.type === 'executive' ? 4.5 : 3.2;
      const canBeEaten = this.phase === 1 && (this.player.meters >= reqSize || furyOn || isSurging);
      const isMelee = h.type === 'ranger_dog' || h.type === 'lumberjack' || h.type === 'riot_shield';

      if (h.stunTimer > 0) {
        h.stunTimer -= dt;
        h.x += h.vx * dt;
        h.z += h.vz * dt;
      } else if (isMelee) {
        if (dist > 0.1) {
          h.vx = (dx / dist) * h.speed;
          h.vz = (dz / dist) * h.speed;
        }
        h.x += h.vx * dt;
        h.z += h.vz * dt;
      } else if (this.phase === 2) {
        const ideal =
          h.type === 'sniper' ? 40 : h.type === 'heavy_gunner' || h.type === 'grenadier' ? 28 : 20;
        if (dist > ideal + 3 && dist > 0.1) {
          h.vx = (dx / dist) * h.speed;
          h.vz = (dz / dist) * h.speed;
        } else if (dist < ideal - 3 && dist > 0.1) {
          h.vx = -(dx / dist) * h.speed * 0.72;
          h.vz = -(dz / dist) * h.speed * 0.72;
        } else if (dist > 0.1) {
          const strafeDir = h.type === 'drone' ? 1.15 : 0.75;
          h.vx = (-dz / dist) * h.speed * strafeDir;
          h.vz = (dx / dist) * h.speed * strafeDir;
        }
        h.x += h.vx * dt;
        h.z += h.vz * dt;
      } else {
        if (dist > 14 && dist > 0.1) {
          h.vx = (dx / dist) * h.speed;
          h.vz = (dz / dist) * h.speed;
        } else {
          h.vx *= 0.85;
          h.vz *= 0.85;
        }
        h.x += h.vx * dt;
        h.z += h.vz * dt;
      }

      if (h.type !== 'drone') {
        this.resolveBuildingCollision(h, h.radius);
      }
      h.x = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, h.x));
      h.z = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, h.z));

      const droneHover = h.type === 'drone' ? Math.sin(this.elapsed * 5 + i) * 0.35 : 0;
      h.mesh.position.set(h.x, droneHover, h.z);
      if (dist > 0.1) h.mesh.rotation.y = Math.atan2(dx, dz);

      const maxShotRange = h.type === 'sniper' ? 72 : 52;
      if (!canBeEaten && h.type !== 'ranger_dog' && h.type !== 'lumberjack' && h.stunTimer <= 0 && dist < maxShotRange && dist > 0.1) {
        h.shootTimer -= dt;
        if (h.shootTimer <= 0) {
          const baseAng = Math.atan2(dx, dz);
          if (h.type === 'heavy_gunner') {
            h.shootTimer = 1.35;
            for (let b = -1; b <= 1; b++) {
              const ang = baseAng + b * 0.16;
              this.spawnProjectile(this.enemyBullets, h.x, 1.8, h.z, Math.sin(ang) * 34, 0, Math.cos(ang) * 34, 9, 0xfacc15, false, 0.45, 2.2);
            }
          } else if (h.type === 'sniper') {
            h.shootTimer = 2.4;
            this.spawnProjectile(this.enemyBullets, h.x, 1.9, h.z, Math.sin(baseAng) * 58, 0, Math.cos(baseAng) * 58, 18, 0xef4444, false, 0.42, 2.0);
          } else if (h.type === 'grenadier') {
            h.shootTimer = 2.2;
            this.spawnProjectile(this.enemyBullets, h.x, 2.1, h.z, Math.sin(baseAng) * 26, 0, Math.cos(baseAng) * 26, 17, 0xf97316, true, 0.72, 2.6);
          } else if (h.type === 'drone') {
            h.shootTimer = 0.9;
            this.spawnProjectile(this.enemyBullets, h.x, 3.0, h.z, Math.sin(baseAng) * 40, -0.5, Math.cos(baseAng) * 40, 7, 0x38bdf8, false, 0.4, 2.0);
          } else {
            h.shootTimer = h.type === 'soldier' ? 1.55 : h.type === 'riot_shield' ? 1.8 : 2.15;
            this.spawnProjectile(
              this.enemyBullets,
              h.x,
              1.8,
              h.z,
              (dx / dist) * 31,
              0,
              (dz / dist) * 31,
              9,
              h.type === 'executive' ? 0x22c55e : 0xfacc15,
              false,
              0.48,
              2.3,
            );
          }
        }
      }

      if (this.netAlive && dist < pRadius + h.radius * 0.8) {
        if (canBeEaten) {
          if (isSurging) sk.surge.swallowed++;
          this.sound.playEat(this.player.meters);
          this.createParticles(h.x, 1.5, h.z, 0xef4444, 14, 18);
          this.actorsGroup.remove(h.mesh);
          this.hunters.splice(i, 1);
          const gain = h.type === 'lumberjack' ? 0.65 : h.type === 'executive' ? 0.55 : h.type === 'ranger_dog' ? 0.35 : 0.4;
          this.growMonster(gain, `+${gain.toFixed(2)}m`);
        } else if (this.phase === 2 && (isSurging || furyOn || this.player.dashTimer > 0)) {
          this.registerPhase2Kill(h, i);
        } else if (this.player.invulnTimer <= 0 && sk.energyShield.active <= 0) {
          const touchDmg = h.type === 'lumberjack' ? 15 : 12;
          this.player.hp -= touchDmg;
          this.player.invulnTimer = 0.8;
          this.screenShake = 1.2;
          this.sound.playHit();
          this.addFloatingText(this.player.x, 6, this.player.z, `-${touchDmg} HP!`, '#f87171');
          if (this.player.hp <= 0) {
            this.endGame();
            return;
          }
        }
      }
    }

    const targetHunters =
      this.phase === 3 ? 0 : this.phase === 2 ? (this.gameMode === 'multiplayer' ? 10 : 20) : (this.gameMode === 'multiplayer' ? 7 : 14);
    if (targetHunters > 0 && this.hunters.length < targetHunters && Math.random() < (this.phase === 2 ? 0.09 : 0.045)) {
      this.spawnHunter(this.phase === 2);
    }

    // Update Phase 3 Vehicles
    if (this.phase === 3) {
      for (let i = this.vehicles.length - 1; i >= 0; i--) {
        const v = this.vehicles[i];
        if (v.hitFlash > 0) {
          v.hitFlash -= dt;
          v.bodyMat.color.setHex(v.hitFlash > 0 ? 0xffffff : v.baseColorHex);
        }
        if (v.rotor) {
          v.rotor.rotation.y += dt * 18;
        }
        const dx = this.player.x - v.x;
        const dz = this.player.z - v.z;
        const dist = Math.hypot(dx, dz);

        const targetAng = Math.atan2(dx, dz);
        if (v.type === 'jet') {
          let diff = targetAng - v.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.angle += diff * dt * 2.2;
          v.vx = Math.sin(v.angle) * v.speed;
          v.vz = Math.cos(v.angle) * v.speed;
        } else if (v.type === 'attack_heli') {
          v.angle = targetAng;
          if (dist > 44) {
            v.vx = Math.sin(v.angle) * v.speed;
            v.vz = Math.cos(v.angle) * v.speed;
          } else {
            v.vx = (-dz / (dist || 1)) * v.speed * 0.7;
            v.vz = (dx / (dist || 1)) * v.speed * 0.7;
          }
        } else {
          v.angle = targetAng;
          const stopDist = v.type === 'mecha' ? 32 : 36;
          if (dist > stopDist) {
            v.vx = Math.sin(v.angle) * v.speed;
            v.vz = Math.cos(v.angle) * v.speed;
          } else {
            v.vx *= 0.85;
            v.vz *= 0.85;
          }
        }

        v.x = Math.max(-HALF_WORLD + 5, Math.min(HALF_WORLD - 5, v.x + v.vx * dt));
        v.z = Math.max(-HALF_WORLD + 5, Math.min(HALF_WORLD - 5, v.z + v.vz * dt));
        const posY =
          v.type === 'jet'
            ? 12 + Math.sin(this.elapsed * 3 + i) * 0.8
            : v.type === 'attack_heli'
              ? 9.5 + Math.sin(this.elapsed * 4 + i) * 0.6
              : 0;
        v.mesh.position.set(v.x, posY, v.z);
        v.mesh.rotation.y = v.angle;

        v.shootTimer -= dt;
        if (v.shootTimer <= 0 && dist < 94 && dist > 0.1) {
          if (v.type === 'mecha') {
            v.shootTimer = 1.9;
            for (let b = -1; b <= 1; b++) {
              const ang = targetAng + b * 0.18;
              this.spawnProjectile(this.enemyBullets, v.x, 4.2, v.z, Math.sin(ang) * 42, 0, Math.cos(ang) * 42, 13, 0xf97316, false, 0.75, 2.5, true);
            }
          } else if (v.type === 'attack_heli') {
            v.shootTimer = 1.45;
            this.spawnProjectile(this.enemyBullets, v.x, 8.8, v.z, (dx / dist) * 44, -4, (dz / dist) * 44, 14, 0xfacc15, false, 0.7, 2.6, true);
          } else {
            v.shootTimer = v.type === 'jet' ? 1.25 : 1.75;
            const spd = v.type === 'jet' ? 48 : 38;
            this.spawnProjectile(
              this.enemyBullets,
              v.x,
              v.type === 'jet' ? 11 : 2.2,
              v.z,
              (dx / dist) * spd,
              v.type === 'jet' ? -6 : 0,
              (dz / dist) * spd,
              v.type === 'jet' ? 12 : 16,
              0xf97316,
              false,
              0.75,
              2.6,
              true,
            );
          }
        }

        if (this.netAlive && dist < pRadius * 0.95 + v.radius) {
          this.destroyVehicle(v, i);
          this.screenShake = 1.4;
        }
      }
      if (this.vehicles.length < 13 && Math.random() < 0.055) this.spawnCityVehicle();
    }

    // Update Player Bullets
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const pb = this.playerBullets[i];
      pb.x += pb.vx * dt;
      pb.y += pb.vy * dt;
      pb.z += pb.vz * dt;
      pb.life -= dt;
      pb.mesh.position.set(pb.x, pb.y, pb.z);

      if (pb.life <= 0 || Math.abs(pb.x) > HALF_WORLD || Math.abs(pb.z) > HALF_WORLD) {
        this.fxGroup.remove(pb.mesh);
        (pb.mesh.material as THREE.Material).dispose();
        this.playerBullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = this.hunters.length - 1; j >= 0; j--) {
        const h = this.hunters[j];
        if (Math.hypot(pb.x - h.x, pb.z - h.z) < h.radius + pb.radius) {
          hit = true;
          const shieldReduced = h.type === 'riot_shield' && !pb.explosive ? 0.45 : 1.0;
          h.hp -= pb.damage * shieldReduced;
          h.hitFlash = 0.1;
          this.createParticles(pb.x, pb.y, pb.z, shieldReduced < 1 ? 0x38bdf8 : 0xfacc15, 6, 12);

          if (pb.explosive) {
            this.screenShake = 1.2;
            this.createParticles(pb.x, pb.y, pb.z, 0xf97316, 18, 22);
            for (let k = this.hunters.length - 1; k >= 0; k--) {
              const other = this.hunters[k];
              if (k !== j && Math.hypot(pb.x - other.x, pb.z - other.z) < 14) {
                other.hp -= pb.damage * 0.75;
                if (other.hp <= 0) {
                  this.registerPhase2Kill(other, k);
                  if (k < j) j--;
                }
              }
            }
          }

          if (h.hp <= 0) this.registerPhase2Kill(h, j);
          break;
        }
      }

      if (!hit && this.phase === 3) {
        for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
          const v = this.vehicles[vi];
          if (Math.hypot(pb.x - v.x, pb.z - v.z) < v.radius + pb.radius) {
            hit = true;
            v.hp -= pb.damage * this.furyMultiplier;
            v.hitFlash = 0.12;
            this.createParticles(pb.x, pb.y, pb.z, 0xfacc15, 7, 14);
            if (v.hp <= 0) this.destroyVehicle(v, vi);
            break;
          }
        }
      }

      if (!hit && this.gameMode === 'multiplayer') {
        for (const rp of this.remotePlayers.values()) {
          if (!rp.state.alive) continue;
          const rRad = this.getPlayerRadiusFor(rp.state.phase, rp.state.meters);
          if (Math.hypot(pb.x - rp.x, pb.z - rp.z) < rRad + pb.radius) {
            hit = true;
            this.createParticles(pb.x, pb.y, pb.z, 0xfacc15, 8, 14);
            this.net.sendHit(rp.id, Math.round(pb.damage), 'weapon');
            break;
          }
        }
      }

      if (!hit && this.boss && Math.hypot(pb.x - this.boss.x, pb.z - this.boss.z) < this.boss.radius + pb.radius) {
        hit = true;
        this.damageBoss(pb.damage);
      }

      if (hit) {
        this.fxGroup.remove(pb.mesh);
        (pb.mesh.material as THREE.Material).dispose();
        this.playerBullets.splice(i, 1);
      }
    }

    // Update Remote Rival Bullets (Visual)
    for (let i = this.remoteBullets.length - 1; i >= 0; i--) {
      const rb = this.remoteBullets[i];
      rb.x += rb.vx * dt;
      rb.y += rb.vy * dt;
      rb.z += rb.vz * dt;
      rb.life -= dt;
      rb.mesh.position.set(rb.x, rb.y, rb.z);

      const hitSelf = this.netAlive && Math.hypot(this.player.x - rb.x, this.player.z - rb.z) < pRadius + rb.radius;
      if (hitSelf || rb.life <= 0 || Math.abs(rb.x) > HALF_WORLD || Math.abs(rb.z) > HALF_WORLD) {
        if (hitSelf) {
          this.createParticles(rb.x, rb.y, rb.z, 0xfacc15, 6, 12);
        }
        this.fxGroup.remove(rb.mesh);
        (rb.mesh.material as THREE.Material).dispose();
        this.remoteBullets.splice(i, 1);
      }
    }

    // Update Enemy Bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y = Math.max(1.2, b.y + b.vy * dt);
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);

      if (b.life <= 0 || Math.abs(b.x) > HALF_WORLD || Math.abs(b.z) > HALF_WORLD) {
        this.fxGroup.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.enemyBullets.splice(i, 1);
        continue;
      }

      if (this.netAlive && Math.hypot(this.player.x - b.x, this.player.z - b.z) < pRadius + b.radius) {
        if (this.player.invulnTimer <= 0 && !isSurging && !furyOn && sk.energyShield.active <= 0) {
          this.player.hp -= b.damage;
          this.player.invulnTimer = 0.55;
          this.screenShake = 0.9;
          this.sound.playHit();
          this.addFloatingText(this.player.x, 7, this.player.z, `-${b.damage} HP`, '#f87171');
          if (this.player.hp <= 0) {
            this.endGame();
            return;
          }
        }
        this.fxGroup.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.enemyBullets.splice(i, 1);
      }
    }

    // Update Loot Drops
    const nowLootMs = performance.now();
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      ld.bobPhase += dt * 3.5;
      ld.mesh.position.y = Math.sin(ld.bobPhase) * 0.35;
      ld.mesh.rotation.y += dt * 1.4;
      if (this.netAlive && Math.hypot(this.player.x - ld.x, this.player.z - ld.z) < pRadius + 2.4) {
        if (this.gameMode === 'multiplayer' && ld.netId) {
          if (!ld.lastClaimAt || nowLootMs - ld.lastClaimAt > 350) {
            ld.lastClaimAt = nowLootMs;
            this.net.sendClaimLoot(ld.netId);
          }
        } else if (this.addItemToInventory(ld.itemId, 1)) {
          const def = ITEM_CATALOG[ld.itemId];
          this.sound.playMilestone();
          this.createParticles(ld.x, 1.5, ld.z, 0xfbbf24, 12, 14);
          this.addFloatingText(ld.x, 4.5, ld.z, `+1 ${def.name}!`, '#fde047');
          this.actorsGroup.remove(ld.mesh);
          this.lootDrops.splice(i, 1);
        }
      }
    }
    if (this.gameMode === 'solo' && this.lootDrops.length < 7 && Math.random() < 0.015) {
      this.spawnLootDrop();
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y = Math.max(0.2, pt.y + pt.vy * dt);
      pt.vy -= 22 * dt;
      pt.z += pt.vz * dt;
      pt.life -= dt;
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Update Projected 3D Floating Labels & Remote Player Nametags
    const projected: FloatingLabel[] = [];
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += dt * 4.5;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      _v3A.set(ft.x, ft.y, ft.z).project(this.camera);
      if (_v3A.z < 1) {
        projected.push({
          id: ft.id,
          x: (_v3A.x * 0.5 + 0.5) * w,
          y: (-_v3A.y * 0.5 + 0.5) * h,
          text: ft.text,
          color: ft.color,
          alpha: Math.min(1, ft.life / ft.maxLife),
        });
      }
    }
    this.callbacks.onLabelsUpdate(projected);

    if (this.gameMode === 'multiplayer' && this.callbacks.onRemoteTagsUpdate) {
      const tags: RemoteTagLabel[] = [];
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const sc = this.getPlayerVisualScaleFor(rp.state.phase, rp.state.meters);
        _v3B.set(rp.x, sc * 4.2 + 0.8, rp.z).project(this.camera);
        if (_v3B.z < 1 && _v3B.z > -1) {
          tags.push({
            id: rp.id,
            x: (_v3B.x * 0.5 + 0.5) * w,
            y: (-_v3B.y * 0.5 + 0.5) * h,
            name: rp.state.name,
            meters: rp.state.meters,
            hpPct: Math.max(0, Math.min(100, (rp.state.hp / Math.max(1, rp.state.maxHp)) * 100)),
            colorCss: rp.state.colorCss,
            alive: rp.state.alive,
          });
        }
      }
      this.callbacks.onRemoteTagsUpdate(tags);
    }

    // 20 Hz Network Outbound State Sync
    if (this.gameMode === 'multiplayer' && this.netConnected && this.netAlive) {
      this.netSyncTimer += dt;
      if (this.netSyncTimer >= 0.05) {
        this.netSyncTimer = 0;
        const moveMag = Math.min(1, Math.hypot(this.player.vx, this.player.vz) / 14);
        this.net.sendPlayerState({
          x: this.player.x,
          z: this.player.z,
          facingAngle: this.player.facingAngle,
          aimAngle: this.player.aimAngle,
          meters: this.player.meters,
          phase: this.phase,
          eaten: this.player.eaten,
          weaponIndex: this.player.weaponIndex,
          walkSpeed: moveMag,
          biteTimer: Math.max(0, this.player.biteTimer),
          furyActive: furyOn,
          shieldActive: sk.energyShield.active > 0,
        });
      }
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private emitHudSnapshot(): void {
    const p = this.player;
    const sk = p.skills;
    const currentStage =
      STAGES.find((s) => p.meters >= s.min && p.meters < s.max) ?? STAGES[STAGES.length - 1];
    const nextBoss = this.phase1BossMilestones.find((m) => !this.spawnedPhase1Bosses[m]);

    let stageName = currentStage.name;
    let nextStageLabel = this.boss
      ? `Derrote ${this.boss.name}!`
      : nextBoss
        ? `Chefão em ${nextBoss}m · Fase 2: 100m`
        : 'Fase 2 em 100m';
    let growthPct = Math.max(
      0,
      Math.min(100, ((p.meters - currentStage.min) / (currentStage.max - currentStage.min)) * 100),
    );

    if (this.phase === 2) {
      stageName = `Fase 2: Exterminador · ${WEAPONS[p.weaponIndex].name}`;
      nextStageLabel = this.boss
        ? this.boss.name
        : this.bossDefeated
          ? 'Evoluindo para Godzilla...'
          : `Chefão 1/2 em ${p.phase2Goal} abates`;
      growthPct = this.boss ? 100 : Math.min(100, (p.kills / p.phase2Goal) * 100);
    } else if (this.phase === 3) {
      stageName = `Fase 3: Modo Godzilla · ${p.kills} veículos destruídos`;
      nextStageLabel = `Fúria ${this.furyMultiplier.toFixed(1)}x`;
      growthPct = Math.min(100, (this.demolishedCount / Math.max(1, this.buildings.length)) * 100);
    }

    const isArmed = this.phase === 2 || this.phase === 3;

    this.callbacks.onHudUpdate({
      status: this.status,
      phase: this.phase,
      meters: p.meters,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      eaten: p.eaten,
      kills: p.kills,
      phase2Goal: p.phase2Goal,
      demolishedCount: this.demolishedCount,
      totalBuildings: this.buildings.length,
      furyMultiplier: this.furyMultiplier,
      stageName,
      nextStageLabel,
      growthPct,
      weaponIndex: p.weaponIndex,
      weaponName: WEAPONS[p.weaponIndex].name,
      boss: {
        active: Boolean(this.boss),
        name: this.boss?.name ?? '',
        hp: this.boss?.hp ?? 0,
        maxHp: this.boss?.maxHp ?? 1,
        isExuBolinha: Boolean(this.boss?.isExuBolinha),
        isLakersCrow: Boolean(this.boss?.isLakersCrow),
      },
      skills: {
        s1: {
          cd: isArmed ? sk.bulletStorm.cd : sk.vortex.cd,
          maxCd: isArmed ? sk.bulletStorm.maxCd : sk.vortex.maxCd,
          unlocked: isArmed || p.meters >= sk.vortex.unlockMeters,
          unlockMeters: sk.vortex.unlockMeters,
          active: isArmed ? sk.bulletStorm.active > 0 : sk.vortex.active > 0,
        },
        s2: {
          cd: isArmed ? sk.grenadeRing.cd : sk.scream.cd,
          maxCd: isArmed ? sk.grenadeRing.maxCd : sk.scream.maxCd,
          unlocked: isArmed || p.meters >= sk.scream.unlockMeters,
          unlockMeters: sk.scream.unlockMeters,
          active: false,
        },
        s3: {
          cd: isArmed ? sk.energyShield.cd : sk.fury.cd,
          maxCd: isArmed ? sk.energyShield.maxCd : sk.fury.maxCd,
          unlocked: isArmed || p.meters >= sk.fury.unlockMeters,
          unlockMeters: sk.fury.unlockMeters,
          active: isArmed ? sk.energyShield.active > 0 : sk.fury.active > 0,
        },
        s4: {
          cd: isArmed ? sk.orbitalStrike.cd : sk.surge.cd,
          maxCd: isArmed ? sk.orbitalStrike.maxCd : sk.surge.maxCd,
          unlocked: isArmed || p.meters >= sk.surge.unlockMeters,
          unlockMeters: sk.surge.unlockMeters,
          active: isArmed ? sk.orbitalStrike.timer > 0 : sk.surge.active > 0,
        },
      },
      inventory: this.inventory.map((item) => ({ ...item })),
      equippedRelic: this.equippedRelic,
      godMode: this.adminGodMode,
      speedBoost: this.adminSpeedBoost,
      cameraMode: this.cameraMode,
      multiplayer: {
        mode: this.gameMode,
        connected: this.netConnected,
        connecting: this.netConnecting,
        roomCode: this.netRoomCode,
        playerId: this.netPlayerId,
        playersOnline: this.netLeaderboard.length || (this.netConnected ? 1 : 0),
        leaderboard: this.netLeaderboard.slice(0, 6),
        killFeed: this.netKillFeed,
        respawnTimer: this.netRespawnTimer,
        eliminatedBy: this.netEliminatedBy,
        error: this.netError,
        pvpEnabled: this.netPvpEnabled,
        damageMult: this.netDamageMult,
      },
    });
  }

  public setTouchInput(dx: number, dy: number, active: boolean, firing?: boolean): void {
    this.touchMove.dx = dx;
    this.touchMove.dy = dy;
    this.touchMove.active = active;
    if (firing !== undefined) this.touchMove.firing = firing;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // Do not intercept typing inside modal inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.status === 'PLAYING' && this.phase === 1) this.triggerDash();
    }
    if (this.status !== 'PLAYING') return;
    if (e.code === 'KeyQ' || e.code === 'Digit1') this.useSkill('s1');
    if (e.code === 'KeyE' || e.code === 'Digit2') this.useSkill('s2');
    if (e.code === 'KeyR' || e.code === 'Digit3') this.useSkill('s3');
    if (e.code === 'KeyF' || e.code === 'Digit4') this.useSkill('s4');
    if (e.code === 'KeyV') this.toggleCameraMode();
    if (e.code === 'Tab' || e.code === 'KeyC') {
      e.preventDefault();
      this.cycleWeapon();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onBlur = (): void => {
    this.keys = {};
    this.pointerDown = false;
    this.touchMove.active = false;
    this.touchMove.firing = false;
  };

  private onPointerMove = (e: PointerEvent): void => {
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.pointerActive = true;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button === 0 && this.status === 'PLAYING') {
      this.pointerDown = true;
      this.pointerActive = true;
      this.pointerClientX = e.clientX;
      this.pointerClientY = e.clientY;
      if (this.phase === 2 || this.phase === 3) this.firePlayerWeapon();
      else this.triggerDash();
    }
  };

  private onPointerUp = (): void => {
    this.pointerDown = false;
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    if (!this.lastTime) this.lastTime = now;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.updateSimulation(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.net.disconnect();
    this.sound.dispose();
    this.clearBullets(this.enemyBullets);
    this.clearBullets(this.playerBullets);
    this.clearBullets(this.remoteBullets);
    this.envRT?.dispose();
    this.shadowTex.dispose();
    this.forestFloorTex.dispose();
    this.militaryFloorTex.dispose();
    this.corrugatedTex.dispose();
    this.bunkerWallTex.dispose();
    this.cityFloorTex.dispose();
    this.bunkerRoofTex.dispose();
    this.skyscraperTextures.forEach((t) => t.dispose());
    this.jerseyTex.dispose();
    this.spongeTex.dispose();
    this.courtTex.dispose();
    this.bulletGeo.dispose();
    this.particleGeo.dispose();
    this.rubbleGeo.dispose();
    this.rubbleMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
