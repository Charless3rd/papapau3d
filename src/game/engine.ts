import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createBarkNormalMap,
  createBarkTexture,
  createBrushedMetalBumpMap,
  createBunkerRoofTexture,
  createBunkerWallTexture,
  createCayoOceanTexture,
  createCityFloorTexture,
  createContactShadowTexture,
  createCorrugatedMetalTexture,
  createFabricWeaveBumpMap,
  createForestFloorTexture,
  createLakersCourtTexture,
  createLakersJerseyTexture,
  createMilitaryFloorTexture,
  createMoonGlowTexture,
  createPineFoliageTexture,
  createRockNormalMap,
  createRockTexture,
  createSkinOrganicBumpMap,
  createSkyscraperTexture,
  createSpaceDeckTextures,
  createSpongeTexture,
  createSurfaceBumpTexture,
  createThematicFloorTextures,
  createVolcanicTextures,
} from './textures';
import {
  BOSS_KIND_TO_SKIN_ID,
  BiomeLandmarkStyle,
  createAlienMonolithGroup,
  createAttackHeliRig,
  createBaseWallSegment,
  createBasaltBunkerGroup,
  createBiomeLandmarkGroup,
  createCayoAirstripHangarGroup,
  createCayoBeachStageGroup,
  createCayoBoatGroup,
  createCayoCommsTowerGroup,
  createCayoControlTowerGroup,
  createCayoDockWarehouseGroup,
  createCayoIslandHouseGroup,
  createCayoLighthouseGroup,
  createCayoMansionGroup,
  createCayoSmugglerPlaneGroup,
  createCayoWeedShedGroup,
  createCommercialPlazaGroup,
  createForestFallenLogGroup,
  createForestWolfRig,
  createFuelDepotGroup,
  createGuardTowerGroup,
  createHunterRig,
  createJetRig,
  createLavaCrystalClusterGroup,
  createLootCrateGroup,
  createMechaWalkerRig,
  createMilitaryBarracksGroup,
  createMilitaryCommandHQ,
  createMilitaryHangarGroup,
  createMilitaryHelicopterGroup,
  createMilitaryTruckGroup,
  createMushroomImpRig,
  createObsidianReactorGroup,
  createOrbitalCoreTowerGroup,
  createOrganicBushGeometry,
  createPalmTreeGeometries,
  createPapaPauRig,
  createPerimeterTreeGeometries,
  createPineTreeGroup,
  createSculptedRockGeometry,
  createSkyscraperGroup,
  createSpaceSolarArrayGroup,
  createSpongeRig,
  createStadiumStandGroup,
  createTankRig,
  createTwinBridgeTowersGroup,
  createUrbanTreeGeometries,
  createVolcanoSpireGroup,
  applySkinToPapaPauRig,
  syncRigWeaponVisual,
  syncRigKratosWeapon,
  HunterType,
  PapaPauRig,
} from './models';
import {
  createEnemyEventCosmeticGroup,
  EnemyEventStyle,
  getEnemyEventStyle,
} from './enemyEventStyles';
import { AdminSyncPayload, MultiplayerClient } from './net';
import {
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_KEYBINDS,
  GraphicsSettings,
  KeybindActionId,
  isMobileHardware,
  loadGraphicsSettings,
} from './settings';
import {
  AbuseEventTheme,
  AbuseParticleMode,
  ActiveGlobalThemeState,
  ActiveRoomEvent,
  ADMIN_ABUSE_EVENTS,
  AdminMpAction,
  AdminRoomSettings,
  BossVisualKind,
  CAMERA_MODE_META,
  CAMERA_MODE_ORDER,
  CameraMode,
  ChatBubbleLabel,
  CUSTOM_SKIN_ID,
  CustomSkinConfig,
  FloatingLabel,
  GameMode,
  GamePhase,
  GameStatus,
  getGlobalThemeDef,
  GLOBAL_THEME_EVENTS,
  GlobalAnnouncementBanner,
  GlobalThemeDef,
  GlobalThemeId,
  HEAVY_FALLBACK_WEAPON_INDEX,
  HudSnapshot,
  isHitscanFirearm,
  isKratosSkin,
  ITEM_CATALOG,
  InventorySlot,
  ItemId,
  KRATOS_WEAPON_ORDER,
  KRATOS_WEAPONS,
  KratosEquippedRunicsMap,
  KratosRunicArchetype,
  KratosRunicCategory,
  KratosRunicSlot,
  KratosUpgradeItemId,
  KratosWeaponId,
  createDefaultKratosLevels,
  getKratosRunicById,
  getKratosRunicDef,
  getKratosWeaponStats,
  loadCustomSkinConfig,
  loadKratosEquippedRunics,
  saveKratosEquippedRunics,
  NetBossState,
  NetChatMessage,
  NetKillFeedEntry,
  NetLootState,
  NetPlayerState,
  NetProjectileEvent,
  PHASE_META,
  PanelRole,
  PhaseBannerInfo,
  REGULAR_WEAPON_MAX_INDEX,
  RemoteTagLabel,
  RoomTier,
  RoomVisibility,
  SkinId,
  SkillSlot,
  STAGES,
  ThrowableKind,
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

// Playable half-extent: [-320, +320] -> 640x640 units (~5.2x larger world area)
const HALF_WORLD = 320;

function distSqPointToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 1e-6) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  let t = ((px - ax) * abx + (pz - az) * abz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

interface PhaseBiomeConfig {
  style: BiomeLandmarkStyle;
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  keyHex: number;
  rimHex: number;
  accentHex: number;
  floorMode: 'space' | 'volcanic' | 'city';
  floorTint: number;
  outerHex: number;
  firefliesHex: number;
  showMoon: boolean;
}

const PHASE_BIOMES: Record<number, PhaseBiomeConfig> = {
  7: { style: 'hydro_dome', bgHex: 0x031826, fogHex: 0x04263b, fogDensity: 0.0018, hemiSky: 0x2dd4bf, hemiGround: 0x083344, keyHex: 0x99f6e4, rimHex: 0x06b6d4, accentHex: 0x2dd4bf, floorMode: 'city', floorTint: 0x134e4a, outerHex: 0x042f2e, firefliesHex: 0x5eead4, showMoon: false },
  8: { style: 'cyber_pyramid', bgHex: 0x1c1205, fogHex: 0x291807, fogDensity: 0.0015, hemiSky: 0xfbbf24, hemiGround: 0x451a03, keyHex: 0xfef08a, rimHex: 0xf59e0b, accentHex: 0xfbbf24, floorMode: 'city', floorTint: 0x78350f, outerHex: 0x451a03, firefliesHex: 0xfde047, showMoon: true },
  9: { style: 'cryo_spire', bgHex: 0x082135, fogHex: 0x0c2e47, fogDensity: 0.0017, hemiSky: 0xa5f3fc, hemiGround: 0x164e63, keyHex: 0xecfeff, rimHex: 0x38bdf8, accentHex: 0x67e8f9, floorMode: 'city', floorTint: 0x155e75, outerHex: 0x083344, firefliesHex: 0xcffafe, showMoon: true },
  10: { style: 'neon_tower', bgHex: 0x12061c, fogHex: 0x1d092b, fogDensity: 0.0016, hemiSky: 0xf472b6, hemiGround: 0x3b0764, keyHex: 0xfbcfe8, rimHex: 0x22d3ee, accentHex: 0xf472b6, floorMode: 'city', floorTint: 0x3b0764, outerHex: 0x1e0533, firefliesHex: 0xf9a8d4, showMoon: true },
  11: { style: 'toxic_vat', bgHex: 0x091705, fogHex: 0x112609, fogDensity: 0.0021, hemiSky: 0xa3e635, hemiGround: 0x1a2e05, keyHex: 0xd9f99d, rimHex: 0x65a30d, accentHex: 0xa3e635, floorMode: 'volcanic', floorTint: 0x365314, outerHex: 0x1a2e05, firefliesHex: 0xbef264, showMoon: false },
  12: { style: 'prism_monolith', bgHex: 0x1a0826, fogHex: 0x280d3a, fogDensity: 0.0015, hemiSky: 0xe879f9, hemiGround: 0x4a044e, keyHex: 0xf5d0fe, rimHex: 0xc084fc, accentHex: 0xe879f9, floorMode: 'space', floorTint: 0x701a75, outerHex: 0x2e1065, firefliesHex: 0xf0abfc, showMoon: true },
  13: { style: 'lunar_habitat', bgHex: 0x06080f, fogHex: 0x0c111d, fogDensity: 0.0010, hemiSky: 0xe2e8f0, hemiGround: 0x1e293b, keyHex: 0xf8fafc, rimHex: 0x94a3b8, accentHex: 0xcbd5e1, floorMode: 'space', floorTint: 0x475569, outerHex: 0x0f172a, firefliesHex: 0xe2e8f0, showMoon: true },
  14: { style: 'mars_dome', bgHex: 0x210809, fogHex: 0x330d0f, fogDensity: 0.0015, hemiSky: 0xfda4af, hemiGround: 0x4c0519, keyHex: 0xfecdd3, rimHex: 0xfb7185, accentHex: 0xfb7185, floorMode: 'volcanic', floorTint: 0x881337, outerHex: 0x4c0519, firefliesHex: 0xfda4af, showMoon: true },
  15: { style: 'asteroid_rig', bgHex: 0x03050a, fogHex: 0x090d16, fogDensity: 0.0011, hemiSky: 0x94a3b8, hemiGround: 0x0f172a, keyHex: 0xe2e8f0, rimHex: 0x38bdf8, accentHex: 0x94a3b8, floorMode: 'space', floorTint: 0x334155, outerHex: 0x020617, firefliesHex: 0x7dd3fc, showMoon: false },
  16: { style: 'pulsar_pylon', bgHex: 0x020c1b, fogHex: 0x041730, fogDensity: 0.0012, hemiSky: 0x38bdf8, hemiGround: 0x0c4a6e, keyHex: 0xbae6fd, rimHex: 0x0ea5e9, accentHex: 0x38bdf8, floorMode: 'space', floorTint: 0x075985, outerHex: 0x082f49, firefliesHex: 0x38bdf8, showMoon: false },
  17: { style: 'warp_gate', bgHex: 0x100729, fogHex: 0x190b3d, fogDensity: 0.0013, hemiSky: 0xa78bfa, hemiGround: 0x2e1065, keyHex: 0xddd6fe, rimHex: 0x8b5cf6, accentHex: 0xa78bfa, floorMode: 'space', floorTint: 0x4c1d95, outerHex: 0x1e1b4b, firefliesHex: 0xc4b5fd, showMoon: true },
  18: { style: 'dyson_forge', bgHex: 0x1c1202, fogHex: 0x2e1e04, fogDensity: 0.0012, hemiSky: 0xfde047, hemiGround: 0x422006, keyHex: 0xfef9c3, rimHex: 0xf59e0b, accentHex: 0xfde047, floorMode: 'volcanic', floorTint: 0x854d0e, outerHex: 0x422006, firefliesHex: 0xfef08a, showMoon: false },
  19: { style: 'chaos_obelisk', bgHex: 0x190204, fogHex: 0x290306, fogDensity: 0.0015, hemiSky: 0xef4444, hemiGround: 0x450a0a, keyHex: 0xfecaca, rimHex: 0xdc2626, accentHex: 0xef4444, floorMode: 'volcanic', floorTint: 0x7f1d1d, outerHex: 0x450a0a, firefliesHex: 0xf87171, showMoon: false },
  20: { style: 'eternal_temple', bgHex: 0x120d02, fogHex: 0x211805, fogDensity: 0.0011, hemiSky: 0xfef08a, hemiGround: 0x422006, keyHex: 0xffffff, rimHex: 0xfbbf24, accentHex: 0xfef08a, floorMode: 'space', floorTint: 0xa16207, outerHex: 0x271904, firefliesHex: 0xfef08a, showMoon: true },
};

// Pre-allocated math & color helpers (zero per-frame GC)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5);
const _intersectPt = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _furyTint = new THREE.Color();

interface BuildingEntity {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  trunkRadius: number;
  hp?: number;
  maxHp?: number;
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
  netId?: string;
  netTargetX?: number;
  netTargetZ?: number;
  netTargetRot?: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  tier: string;
  bossKind?: BossVisualKind;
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
  rig?: PapaPauRig;
  wingLeft?: THREE.Group;
  wingRight?: THREE.Group;
  basketball?: THREE.Mesh;
  caneGroup?: THREE.Group;
  auraRing?: THREE.Mesh;
  coreMesh?: THREE.Mesh;
  haloGroup?: THREE.Group;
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
  pierce?: boolean;
  hitIds?: Set<number | string>;
  radius: number;
  life: number;
  isBossShot?: boolean;
  homing?: boolean;
  emp?: boolean;
  knockback?: number;
  firework?: boolean;
  precisionShot?: boolean;
  gravity?: number;
  airBurstDist?: number;
  distTraveled?: number;
  bounceLeft?: number;
  hitscanTracer?: boolean;
  kratosWeapon?: KratosWeaponId;
  kratosLevel?: number;
  explosiveRadius?: number;
  throwableKind?: ThrowableKind;
  burnDuration?: number;
  smokeDuration?: number;
  flamePool?: boolean;
  mesh: THREE.Mesh;
}

interface StickyBombEntity {
  id: string;
  ownerId: string;
  isLocal: boolean;
  x: number;
  y: number;
  z: number;
  damage: number;
  radius: number;
  life: number;
  blinkPhase: number;
  mesh: THREE.Group;
  ledMat: THREE.MeshBasicMaterial;
  attachedHunter?: HunterEntity;
  attachedVehicle?: VehicleEntity;
  attachedBoss?: boolean;
  attachedRemoteId?: string;
  attachedLocalPlayer?: boolean;
  attachOffX?: number;
  attachOffY?: number;
  attachOffZ?: number;
}

interface ProximityMineEntity {
  id: string;
  ownerId: string;
  isLocal: boolean;
  x: number;
  y: number;
  z: number;
  damage: number;
  radius: number;
  armTimer: number;
  life: number;
  blinkPhase: number;
  mesh: THREE.Group;
  ledMat: THREE.MeshBasicMaterial;
}

interface HazardZoneEntity {
  kind: 'smoke' | 'fire';
  ownerId: string;
  isLocal: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  emitTimer: number;
  mesh: THREE.Group;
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
  gravity?: number;
  growRate?: number;
  bounceFloor?: boolean;
  baseScale?: number;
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
  skinId: SkinId;
  customSkinSig?: string;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  rotY: number;
  walkCycle: number;
  lastChompSentAt: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLabelsUpdate: (labels: FloatingLabel[]) => void;
  onRemoteTagsUpdate?: (tags: RemoteTagLabel[]) => void;
  onChatBubblesUpdate?: (bubbles: ChatBubbleLabel[]) => void;
  onPhaseBanner: (banner: PhaseBannerInfo | null) => void;
  onGlobalAnnounce?: (banner: GlobalAnnouncementBanner) => void;
  onToggleWeaponWheel?: () => void;
  onSetWeaponWheelOpen?: (open: boolean) => void;
}

export class PapaPau3DEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private isSoftwareGl = false;
  private isTouchDevice = false;
  private graphicsSettings: GraphicsSettings = { ...DEFAULT_GRAPHICS_SETTINGS };
  private potatoMode = false;
  private cap30Fps = false;
  private shadowsEnabled = true;
  private lastRenderTime = 0;
  private fpsFrames = 0;
  private fpsLastSampleAt = 0;
  private currentFps = 60;
  private hadLabelsLastFrame = false;
  private hadRemoteTagsLastFrame = false;
  private hadBubblesLastFrame = false;
  private labelEmitTimer = 0;
  private particleMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private playerLight: THREE.PointLight;
  private muzzleFlashLight: THREE.PointLight;
  private muzzleFlashTimer = 0;
  private moonMesh: THREE.Mesh;
  private moonGlowSprite!: THREE.Sprite;
  private starfieldPoints: THREE.Points;

  private floorMesh: THREE.Mesh;
  private outerGroundMesh: THREE.Mesh;
  private courtMesh: THREE.Mesh;
  private perimeterGroup: THREE.Group;
  private fireflyPoints: THREE.Points;
  private fireflyBasePos: Float32Array;

  // Textures
  private shadowTex: THREE.CanvasTexture;
  private surfaceBumpTex: THREE.CanvasTexture;
  private forestFloorTex: THREE.CanvasTexture;
  private militaryFloorTex: THREE.CanvasTexture;
  private corrugatedTex: THREE.CanvasTexture;
  private bunkerWallTex: THREE.CanvasTexture;
  private cityFloorTex: THREE.CanvasTexture;
  private bunkerRoofTex: THREE.CanvasTexture;
  private barkTex: THREE.CanvasTexture;
  private barkNormalTex: THREE.CanvasTexture;
  private foliageTex: THREE.CanvasTexture;
  private rockTex: THREE.CanvasTexture;
  private rockNormalTex: THREE.CanvasTexture;
  private brushedMetalBumpTex: THREE.CanvasTexture;
  private fabricBumpTex: THREE.CanvasTexture;
  private skinBumpTex: THREE.CanvasTexture;
  private moonGlowTex: THREE.CanvasTexture;
  private skyscraperTextures: THREE.CanvasTexture[] = [];
  private jerseyTex: THREE.CanvasTexture;
  private spongeTex: THREE.CanvasTexture;
  private courtTex: THREE.CanvasTexture;
  private cayoOceanTex: THREE.CanvasTexture;
  private volcanicFloorTex: THREE.CanvasTexture;
  private volcanicEmissiveTex: THREE.CanvasTexture;
  private spaceFloorTex: THREE.CanvasTexture;
  private spaceEmissiveTex: THREE.CanvasTexture;
  private thematicFloorCache = new Map<
    GlobalThemeId,
    { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture | null }
  >();
  private origMatThemeState = new WeakMap<
    THREE.Material,
    { colorHex: number; emissiveHex: number; emissiveIntensity: number; hasEmissive: boolean }
  >();

  // Dynamic Groups & animated base props
  private worldPropsGroup = new THREE.Group();
  private thematicPropsGroup = new THREE.Group();
  private thematicAnimatedMeshes: Array<{
    mesh: THREE.Object3D;
    kind: 'bob' | 'spin' | 'flicker';
    baseY: number;
    phase: number;
  }> = [];
  private actorsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private baseRotors: { mainRotor: THREE.Group; tailRotor: THREE.Group }[] = [];
  private baseSpotlights: THREE.Group[] = [];

  private playerRig: PapaPauRig;
  private vortexRingMesh: THREE.Mesh;
  private screamRingMesh: THREE.Mesh;
  private quakeRingMesh: THREE.Mesh;
  private empRingMesh: THREE.Mesh;
  private thornsRingMesh: THREE.Mesh;
  private blackHoleMesh: THREE.Mesh;
  private supernovaRingMesh: THREE.Mesh;
  private sentinelDroneGroup: THREE.Group;
  private orbitalBeamMesh: THREE.Mesh;
  private aimReticleMesh: THREE.Mesh;

  // Simulation state
  private status: GameStatus = 'MENU';
  private soloMenuPaused = false;
  private phase: GamePhase = 1;
  private currentSkinId: SkinId = 'papa_pau';
  private pendingOwnerSkinId: SkinId | null = null;
  private customSkinConfig: CustomSkinConfig = loadCustomSkinConfig();
  private unlockedNextPhase: GamePhase | null = null;
  private phasePromptOpen = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private screenShake = 0;
  private hitstopTimer = 0;
  private hudEmitTimer = 0;
  private labelIdSeq = 1;
  private bannerTimeout: number | null = null;

  private cameraMode: CameraMode = 'gta_medium';
  private camYaw = 0;
  private camPitch = 0.58;
  private fpPitch = 0;
  private fpRecoil = 0;
  private fixedRearYaw = 0;
  private camZoom = 1.0;
  private pointerLocked = false;
  private pointerLockReason: 'none' | 'fps' | 'roblox_orbit' = 'none';
  private fpLockDesired = false;
  private fpFreeMoveInitialized = false;
  private orbitFreeMoveInitialized = false;
  private uiOverlayOpen = false;
  private weaponWheelUiOpen = false;
  private cursorReleased = false;
  private orbitDragActive = false;
  private orbitPointerLockActive = false;
  private orbitLockOriginX = 0;
  private orbitLockOriginY = 0;
  private orbitDragLastX = 0;
  private orbitDragLastY = 0;
  private adsHeldMouse = false;
  private adsTouchToggled = false;
  private adsBlend = 0;
  private hitmarkerTimer = 0;
  private hitmarkerIsKill = false;
  private recoilBloom = 0;
  private wallImpactSoundAt = 0;
  private sniperZoomMult = 4.5;
  private sniperLaserLine!: THREE.Line;
  private sniperLaserDot!: THREE.Mesh;
  private activeCanvasTouches = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1.0;
  private camPos = new THREE.Vector3(0, 18, 22);
  private camLook = new THREE.Vector3(0, 1.5, 0);
  private camAnchor = new THREE.Vector3(0, 0, 0);
  private thirdPersonAimPointVec = new THREE.Vector3();
  private thirdPersonAimPoint: THREE.Vector3 | null = null;
  private thirdPersonAimKind: 'surface' | 'ground' | 'sky' = 'ground';
  private fpWeaponAnchor!: THREE.Group;
  private fpWeaponSpinGroup: THREE.Object3D | null = null;
  private fpWeaponSyncedIdx = -1;
  private fpWeaponSyncedAdmin = false;
  private fpWeaponSyncedKratos = '';

  private adminUnlocked = false;
  private ownerUnlocked = false;
  private lentAdminMinigun = false;
  private adminGodMode = false;
  private adminSpeedBoost = false;
  private superDamage = false;
  private megaMagnet = false;
  private infiniteFury = false;
  private infiniteShield = false;
  private skillsAllUnlocked = false;
  private freezeEnemiesTimer = 0;
  private droneFireTimer = 0;
  private adminUsedThisRun = false;
  private adminKey = '';
  private ownerKey = '';

  // Solo Admin / Owner State Flags & Timers
  private soloOneHitKill = false;
  private soloAutoAim = false;
  private soloVampireMode = false;
  private soloLowGravity = false;
  private soloGiantBite = false;
  private soloTimeSlowTimer = 0;
  private soloInvisibleTimer = 0;
  private soloUnlimitedDash = false;
  private soloWeaponsPhase1 = false;
  private soloDamageMult = 1;
  private soloSpeedMult = 1;
  private soloDashCdMult = 1;
  private soloSkillCdMult = 1;
  private soloBiteReachMult = 1;
  private soloMagnetMult = 1;
  private noCooldownMode = false;
  private panelToggles: Record<string, boolean> = {};
  private fogBaseDensity = 0.0046;

  // Player state
  private player = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    facingAngle: 0,
    aimAngle: 0,
    meters: 1.0,
    hp: 100,
    maxHp: 100,
    eaten: 0,
    kills: 0,
    phase2Goal: 35,
    weaponIndex: 0,
    kratosWeapon: 'leviathan_axe' as KratosWeaponId,
    kratosLevels: createDefaultKratosLevels(),
    kratosEquippedRunics: loadKratosEquippedRunics() as KratosEquippedRunicsMap,
    fireCooldown: 0,
    kratosSwingTimer: 0,
    kratosSwingDuration: 0.24,
    kratosSwingCombo: 0,
    kratosThrowCooldown: 0,
    kratosRunics: {
      r1: { cd: 0, maxCd: 7.5 },
      r2: { cd: 0, maxCd: 11.0 },
      r3: { cd: 0, maxCd: 1.0 },
      r4: { cd: 0, maxCd: 16.0, active: 0, duration: 6.0 },
    },
    walkCycle: 0,
    biteTimer: 0,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    skills: {
      vortex: { cd: 0, maxCd: 8.5, active: 0, duration: 3.2, unlockMeters: 3.0 },
      scream: { cd: 0, maxCd: 10.5, waveRadius: 0, unlockMeters: 8.0 },
      quake: { cd: 0, maxCd: 9.5, waveRadius: 0, unlockMeters: 14.0 },
      fury: { cd: 0, maxCd: 14.0, active: 0, duration: 4.8, unlockMeters: 20.0 },
      magnet: { cd: 0, maxCd: 13.0, active: 0, duration: 4.2, unlockMeters: 32.0 },
      surge: { cd: 0, maxCd: 7.0, active: 0, duration: 0.65, angle: 0, swallowed: 0, unlockMeters: 45.0 },
      thorns: { cd: 0, maxCd: 11.0, waveRadius: 0, unlockMeters: 60.0 },
      regen: { cd: 0, maxCd: 15.0, active: 0, duration: 4.5, unlockMeters: 75.0 },
      eclipse: { cd: 0, maxCd: 16.0, active: 0, duration: 4.5, unlockMeters: 88.0 },
      colossusRoar: { cd: 0, maxCd: 18.0, waveRadius: 0, unlockMeters: 95.0 },
      bulletStorm: { cd: 0, maxCd: 9.0, active: 0, duration: 3.5 },
      grenadeRing: { cd: 0, maxCd: 8.0 },
      energyShield: { cd: 0, maxCd: 12.0, active: 0, duration: 4.0 },
      orbitalStrike: { cd: 0, maxCd: 13.5, x: 0, z: 0, timer: 0 },
      emp: { cd: 0, maxCd: 10.5, waveRadius: 0 },
      overdrive: { cd: 0, maxCd: 15.0, active: 0, duration: 4.5, beamTimer: 0 },
      homingMissiles: { cd: 0, maxCd: 8.5 },
      sentinelDrones: { cd: 0, maxCd: 14.0, active: 0, duration: 6.0 },
      blackHole: { cd: 0, maxCd: 15.0, active: 0, duration: 3.5, x: 0, z: 0 },
      supernova: { cd: 0, maxCd: 18.0, waveRadius: 0 },
    },
  };

  private inventory: InventorySlot[] = [];
  private equippedRelic: ItemId | null = null;
  private furyMultiplier = 1.0;
  private demolishedCount = 0;
  private phaseProgress = 0;

  private buildings: BuildingEntity[] = [];
  private sponges: SpongeEntity[] = [];
  private hunters: HunterEntity[] = [];
  private vehicles: VehicleEntity[] = [];
  private boss: BossEntity | null = null;
  private bossSpawned = false;
  private bossDefeated = false;
  private phase1BossMilestones = [25, 50, 75];
  private spawnedPhase1Bosses: Record<number, boolean> = {};
  private defeatedPhase1Bosses: Record<number, boolean> = {};
  private phase2BossStage = 0;
  private phase2BossTimeout: number | null = null;
  private phase3Transitioning = false;

  private enemyBullets: BulletEntity[] = [];
  private playerBullets: BulletEntity[] = [];
  private remoteBullets: BulletEntity[] = [];
  private stickyBombs: StickyBombEntity[] = [];
  private proximityMines: ProximityMineEntity[] = [];
  private hazardZones: HazardZoneEntity[] = [];
  private stickySeq = 0;
  private smokeObscured = false;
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
  private netSpeedArena = false;
  private netLowGravity = false;
  private netVampirePvp = false;
  private netChatMutedAll = false;
  private netChatMessages: NetChatMessage[] = [];
  private netChatMuted = false;
  private netVisibility: RoomVisibility = 'public';
  private netRoomTier: RoomTier = 'normal';
  private netRoomLocked = false;
  private netSlowChat = false;
  private netFastRespawn = false;
  private netHostName = '';
  private netActiveEvent: ActiveRoomEvent | null = null;
  private globalTheme: ActiveGlobalThemeState | null = null;
  private thematicFireworkTimer = 0;
  private netFreeAdminActive = false;
  private netFreeAdminEndsAt = 0;
  private netBossHitAccum = 0;
  private netBossHitLastSentAt = 0;
  private currentEventTheme: AbuseEventTheme = 'night';
  private currentParticleMode: AbuseParticleMode = 'none';
  private eventParticleTimer = 0;
  private netFrozenTimer = 0;
  private netInvisibleTimer = 0;
  private netSyncTimer = 0;
  private remotePlayers = new Map<string, RemotePlayerActor>();
  private chatBubblesByPlayer = new Map<
    string,
    Array<{ id: string; text: string; isAdmin: boolean; isOwner: boolean; colorCss: string; createdAt: number }>
  >();

  // Shared projectile/particle geometries & explosion FX pools
  private bulletGeo = new THREE.SphereGeometry(0.45, 8, 8);
  private tracerGeo = new THREE.BoxGeometry(0.16, 0.16, 1.0);
  private shockwaveRingGeo = new THREE.RingGeometry(0.65, 1.0, 28);
  private meleeSlashGeo = new THREE.RingGeometry(0.58, 1.0, 22, 1, -Math.PI * 0.44, Math.PI * 0.88);
  private fireballGeo = new THREE.SphereGeometry(0.65, 10, 8);
  private particleGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
  private rubbleGeo = new THREE.DodecahedronGeometry(3.2, 0);
  private rubbleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  private explosionRings: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; endScale: number }> = [];
  private explosionFlashes: Array<{ light: THREE.PointLight; life: number; maxLife: number; maxIntensity: number }> = [];
  private kratosRunicDashTimer = 0;
  private kratosRunicDashAngle = 0;
  private kratosRunicSpinTimer = 0;
  private kratosActiveRunics: Array<{
    kind: KratosRunicArchetype;
    runicId: string;
    weaponId: KratosWeaponId;
    level: number;
    colorHex: number;
    colorCss: string;
    life: number;
    maxLife: number;
    tickTimer: number;
    tickInterval: number;
    stepCount: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vz: number;
    angle: number;
    reach: number;
    damage: number;
    stunDuration: number;
    knockbackMult: number;
    isHeavy: boolean;
    hitTargets: Set<string>;
    mesh: THREE.Object3D | null;
    subTargets?: Array<{
      x: number;
      y: number;
      z: number;
      vy: number;
      delay: number;
      detonated: boolean;
      mesh: THREE.Object3D;
      ringMesh?: THREE.Mesh;
    }>;
  }> = [];

  // Input state
  private keys: Record<string, boolean> = {};
  private pointerDown = false;
  private pointerActive = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private lastCanvasTouchAt = 0;
  private touchMove = { active: false, dx: 0, dy: 0, firing: false, aimActive: false, aimDx: 0, aimDy: 0 };
  private previousWeaponIndex = 1;
  private tabHeld = false;
  private tabWheelOpened = false;
  private tabHoldTimer: number | null = null;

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

    this.isTouchDevice = isMobileHardware();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isTouchDevice,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.updateRendererPixelRatio();
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1b);
    this.scene.fog = new THREE.FogExp2(0x070d1b, 0.0085);

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.5, 1200);
    this.camera.position.copy(this.camPos);
    this.fpWeaponAnchor = new THREE.Group();
    this.fpWeaponAnchor.visible = false;
    this.camera.add(this.fpWeaponAnchor);
    this.scene.add(this.camera);

    // Studio/IBL environment reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Procedural Textures
    const maxAniso = this.isTouchDevice
      ? Math.min(2, this.renderer.capabilities.getMaxAnisotropy())
      : this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    this.surfaceBumpTex = createSurfaceBumpTexture(maxAniso);
    this.forestFloorTex = createForestFloorTexture(maxAniso);
    this.militaryFloorTex = createMilitaryFloorTexture(maxAniso);
    this.corrugatedTex = createCorrugatedMetalTexture(maxAniso);
    this.bunkerWallTex = createBunkerWallTexture(maxAniso);
    this.cityFloorTex = createCityFloorTexture(maxAniso);
    this.bunkerRoofTex = createBunkerRoofTexture(maxAniso);
    this.barkTex = createBarkTexture(maxAniso);
    this.barkNormalTex = createBarkNormalMap(maxAniso);
    this.foliageTex = createPineFoliageTexture(maxAniso);
    this.rockTex = createRockTexture(maxAniso);
    this.rockNormalTex = createRockNormalMap(maxAniso);
    this.brushedMetalBumpTex = createBrushedMetalBumpMap(maxAniso);
    this.fabricBumpTex = createFabricWeaveBumpMap(maxAniso);
    this.skinBumpTex = createSkinOrganicBumpMap(maxAniso);
    this.moonGlowTex = createMoonGlowTexture();
    this.skyscraperTextures = [
      createSkyscraperTexture(maxAniso, '#fde047'),
      createSkyscraperTexture(maxAniso, '#38bdf8'),
      createSkyscraperTexture(maxAniso, '#c084fc'),
    ];
    this.jerseyTex = createLakersJerseyTexture(maxAniso);
    this.spongeTex = createSpongeTexture(maxAniso);
    this.courtTex = createLakersCourtTexture(maxAniso);
    this.cayoOceanTex = createCayoOceanTexture(maxAniso);
    const volcTex = createVolcanicTextures(maxAniso);
    this.volcanicFloorTex = volcTex.map;
    this.volcanicEmissiveTex = volcTex.emissiveMap;
    const spaceTex = createSpaceDeckTextures(maxAniso);
    this.spaceFloorTex = spaceTex.map;
    this.spaceEmissiveTex = spaceTex.emissiveMap;

    // 3-Point Moonlit Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x0f1f14, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xc7d2fe, 1.88);
    this.keyLight.position.set(45, 78, 35);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = this.isTouchDevice ? 512 : 1024;
    this.keyLight.shadow.mapSize.height = this.isTouchDevice ? 512 : 1024;
    const d = 88;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 360;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x34d399, 0.65);
    this.rimLight.position.set(-55, 30, -45);
    this.scene.add(this.rimLight);

    this.playerLight = new THREE.PointLight(0xa3e635, 3.2, 42, 1.3);
    this.playerLight.position.set(0, 8, 0);
    this.scene.add(this.playerLight);

    this.muzzleFlashLight = new THREE.PointLight(0xfde047, 0, 28, 1.4);
    this.scene.add(this.muzzleFlashLight);

    // Full Moon in night sky + atmospheric radial halo
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false }),
    );
    this.moonGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.moonGlowTex,
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.moonGlowSprite.scale.set(135, 135, 1);
    this.moonMesh.add(this.moonGlowSprite);
    this.moonMesh.position.set(280, 230, -340);
    this.scene.add(this.moonMesh);

    // 3D Starfield Sky Dome (Phases 1, 2, 3, 5, 6)
    const starCount = 900;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 520 + Math.random() * 240;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = 80 + Math.sin(phi) * r;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starfieldPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xe2e8f0,
        size: 2.3,
        transparent: true,
        opacity: 0.85,
        fog: false,
      }),
    );
    this.scene.add(this.starfieldPoints);

    // Outer seamless terrain (avoids indoor box in void)
    this.outerGroundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({
        color: 0x081016,
        roughness: 0.96,
        bumpMap: this.surfaceBumpTex,
        bumpScale: 0.3,
      }),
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
        bumpMap: this.surfaceBumpTex,
        bumpScale: 0.25,
        roughness: 0.88,
        metalness: 0.05,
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

    // 3D Fireflies / Volcanic Embers / Cosmic Dust Point Cloud
    const ffCount = 340;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * (HALF_WORLD * 2.05);
      ffPos[i * 3 + 1] = 1.4 + Math.random() * 14.0;
      ffPos[i * 3 + 2] = (Math.random() - 0.5) * (HALF_WORLD * 2.05);
    }
    this.fireflyBasePos = ffPos.slice();
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflyPoints = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        color: 0xd9f99d,
        size: 0.85,
        transparent: true,
        opacity: 0.88,
        sizeAttenuation: true,
      }),
    );
    this.scene.add(this.fireflyPoints);

    this.scene.add(this.worldPropsGroup, this.thematicPropsGroup, this.actorsGroup, this.fxGroup);

    // Hero Rig + Skill FX meshes
    this.playerRig = createPapaPauRig(this.shadowTex, {
      skinBump: this.skinBumpTex,
      fabricBump: this.fabricBumpTex,
      metalBump: this.brushedMetalBumpTex,
      jerseyTex: this.jerseyTex,
    });
    applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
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

    this.quakeRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.45, 40),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.quakeRingMesh.rotation.x = -Math.PI / 2;
    this.quakeRingMesh.position.y = 0.24;
    this.quakeRingMesh.visible = false;
    this.fxGroup.add(this.quakeRingMesh);

    this.empRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.45, 44),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.empRingMesh.rotation.x = -Math.PI / 2;
    this.empRingMesh.position.y = 0.28;
    this.empRingMesh.visible = false;
    this.fxGroup.add(this.empRingMesh);

    this.thornsRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.45, 36),
      new THREE.MeshBasicMaterial({
        color: 0x84cc16,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.thornsRingMesh.rotation.x = -Math.PI / 2;
    this.thornsRingMesh.position.y = 0.26;
    this.thornsRingMesh.visible = false;
    this.fxGroup.add(this.thornsRingMesh);

    this.blackHoleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0x1e1b4b }),
    );
    const bhHalo = new THREE.Mesh(
      new THREE.TorusGeometry(6.5, 0.48, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
    );
    bhHalo.rotation.x = Math.PI / 2;
    this.blackHoleMesh.add(bhHalo);
    this.blackHoleMesh.visible = false;
    this.fxGroup.add(this.blackHoleMesh);

    this.supernovaRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.6, 48),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.supernovaRingMesh.rotation.x = -Math.PI / 2;
    this.supernovaRingMesh.position.y = 0.34;
    this.supernovaRingMesh.visible = false;
    this.fxGroup.add(this.supernovaRingMesh);

    this.sentinelDroneGroup = new THREE.Group();
    const droneMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let dIdx = 0; dIdx < 3; dIdx++) {
      const a = (Math.PI * 2 * dIdx) / 3;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), droneMat);
      orb.position.set(Math.cos(a) * 8.5, 4.5, Math.sin(a) * 8.5);
      this.sentinelDroneGroup.add(orb);
    }
    this.sentinelDroneGroup.visible = false;
    this.fxGroup.add(this.sentinelDroneGroup);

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

    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 1),
    ]);
    this.sniperLaserLine = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    this.sniperLaserLine.frustumCulled = false;
    this.sniperLaserLine.visible = false;
    this.fxGroup.add(this.sniperLaserLine);

    this.sniperLaserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    );
    this.sniperLaserDot.visible = false;
    this.fxGroup.add(this.sniperLaserDot);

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
        this.netSpeedArena = Boolean(data.settings?.speedArena);
        this.netLowGravity = Boolean(data.settings?.lowGravity);
        this.netVampirePvp = Boolean(data.settings?.vampirePvp);
        this.netChatMutedAll = Boolean(data.settings?.chatMutedAll);
        this.netVisibility = data.settings?.visibility ?? this.netVisibility;
        this.netRoomTier = data.settings?.roomTier ?? this.netRoomTier;
        this.netRoomLocked = Boolean(data.settings?.roomLocked);
        this.netSlowChat = Boolean(data.settings?.slowChat);
        this.netFastRespawn = Boolean(data.settings?.fastRespawn);
        this.netHostName = data.settings?.hostName ?? this.netHostName;
        this.netActiveEvent = data.settings?.activeEvent ?? null;
        this.netFreeAdminActive = Boolean(data.settings?.freeAdminActive);
        this.netFreeAdminEndsAt = Number(data.settings?.freeAdminEndsAt || 0);
        this.netChatMessages = Array.isArray(data.chatHistory) ? data.chatHistory : [];
        this.netChatMuted = Boolean(data.chatMuted);
        this.chatBubblesByPlayer.clear();

        this.resetRunValues();
        this.phase = 1;
        this.player.x = data.spawn.x;
        this.player.z = data.spawn.z;
        this.playerRig.group.position.set(data.spawn.x, 0, data.spawn.z);
        this.playerRig.group.visible = true;
        this.playerRig.weaponMount.visible = true;
        this.updateWeaponVisual();
        this.aimReticleMesh.visible = true;
        this.syncPlayerScale();

        this.buildOpenArenaWorld(data.worldSeed);
        if (data.settings && 'globalTheme' in data.settings) {
          this.globalTheme = data.settings.globalTheme ?? null;
        }
        if (this.netActiveEvent) {
          this.syncGlobalThemeVisuals(true);
          this.applyEventAtmosphere(this.netActiveEvent.theme, this.netActiveEvent.particleMode, true);
        } else if (this.globalTheme) {
          this.syncGlobalThemeVisuals(true);
        } else {
          this.currentEventTheme = 'night';
          this.currentParticleMode = 'none';
          this.clearGroup(this.thematicPropsGroup);
          this.thematicAnimatedMeshes = [];
        }
        this.spawnInitialActors(true);
        this.reconcileRemotePlayers(data.players);
        this.syncServerLoots(data.loots);
        this.syncServerBoss(data.boss ?? null);
        this.netLeaderboard = [...data.players].sort(
          (a, b) => b.meters - a.meters || b.kills - a.kills,
        );

        this.cursorReleased = false;
        this.weaponWheelUiOpen = false;
        this.status = 'PLAYING';
        this.showBanner(
          `ARENA ABERTA: SALA ${data.roomCode}`,
          '59 ARMAS LIBERADAS! DEVORE PRESAS E RIVAIS PARA DOMINAR A ARENA!',
          1,
          3200,
        );
        this.emitHudSnapshot();
      },
      onState: (players, loots, settings?: AdminRoomSettings, boss?: NetBossState | null) => {
        if (this.gameMode !== 'multiplayer' || this.status !== 'PLAYING') return;
        if (settings) {
          this.netPvpEnabled = settings.pvpEnabled;
          this.netDamageMult = settings.damageMult;
          this.netSpeedArena = Boolean(settings.speedArena);
          this.netLowGravity = Boolean(settings.lowGravity);
          this.netVampirePvp = Boolean(settings.vampirePvp);
          this.netChatMutedAll = Boolean(settings.chatMutedAll);
          if (settings.visibility) this.netVisibility = settings.visibility;
          if (settings.roomTier) this.netRoomTier = settings.roomTier;
          if (typeof settings.roomLocked === 'boolean') this.netRoomLocked = settings.roomLocked;
          if (typeof settings.slowChat === 'boolean') this.netSlowChat = settings.slowChat;
          if (typeof settings.fastRespawn === 'boolean') this.netFastRespawn = settings.fastRespawn;
          if (settings.hostName) this.netHostName = settings.hostName;
          if (settings && 'globalTheme' in settings) {
            const prevThemeId = this.globalTheme?.id ?? null;
            const nextTheme = settings.globalTheme ?? null;
            if (prevThemeId !== (nextTheme?.id ?? null)) {
              this.setGlobalTheme(nextTheme, true);
            }
          }
          const prevEvId = this.netActiveEvent?.id ?? null;
          this.netActiveEvent = settings.activeEvent ?? null;
          this.netFreeAdminActive = Boolean(settings.freeAdminActive);
          this.netFreeAdminEndsAt = Number(settings.freeAdminEndsAt || 0);
          const nextEvId = this.netActiveEvent?.id ?? null;
          if (prevEvId !== nextEvId) {
            if (this.netActiveEvent) {
              this.applyEventAtmosphere(this.netActiveEvent.theme, this.netActiveEvent.particleMode, true);
            } else if (this.globalTheme) {
              this.syncGlobalThemeVisuals(true);
            } else {
              this.restoreBaseAtmosphere();
            }
          }
        }
        this.reconcileRemotePlayers(players);
        this.syncServerLoots(loots);
        this.syncServerBoss(boss ?? null);
        this.netLeaderboard = [...players].sort(
          (a, b) => b.meters - a.meters || b.kills - a.kills,
        );
        const self = players.find((p) => p.id === this.netPlayerId);
        if (self) {
          this.player.kills = self.kills;
          this.player.maxHp = self.maxHp;
          this.netChatMuted = Boolean(self.chatMuted || this.netChatMutedAll);
          if (self.frozen) {
            this.netFrozenTimer = Math.max(this.netFrozenTimer, 0.25);
          }
          if (this.netAlive && self.alive) {
            if (self.hp < this.player.hp) {
              this.player.hp = self.hp;
            } else if (self.hp > this.player.hp + 1) {
              this.player.hp = self.hp;
            }
            if (self.meters > this.player.meters + 1.5 || self.meters < this.player.meters * 0.85) {
              this.player.meters = self.meters;
              this.syncPlayerScale();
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
          false,
          Boolean(proj.pierce),
          {
            gravity: proj.gravity,
            firework: proj.firework,
            airBurstDist: proj.airBurstDist,
            homing: proj.homing,
            hitscanTracer: proj.hitscan,
            tracerLen: proj.tracerLen,
            kratosWeapon: proj.kratosWeapon,
            kratosLevel: proj.kratosLevel,
            explosiveRadius: proj.explosiveRadius,
            throwableKind: proj.throwableKind,
            burnDuration: proj.burnDuration,
            smokeDuration: proj.smokeDuration,
          },
        );
      },
      onDetonateSticky: (ownerId: string) => {
        if (this.gameMode !== 'multiplayer' || this.status !== 'PLAYING') return;
        this.detonateStickyBombs(ownerId);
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
          if (killerMeters > this.player.meters) {
            this.player.meters = killerMeters;
            this.syncPlayerScale();
          }
          this.emitHudSnapshot();
        }
      },
      onRespawned: (x, z, meters, hp) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netAlive = true;
        this.lentAdminMinigun = false;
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
        this.playerRig.weaponMount.visible = true;
        this.updateWeaponVisual();
        this.aimReticleMesh.visible = true;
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
        if (slot === 'r1' || slot === 'r2' || slot === 'r3' || slot === 'r4') {
          const fxColor = slot === 'r4' ? 0xef4444 : colorHex;
          this.spawnShockwaveRing(tx, 0.5, tz, fxColor, slot === 'r2' ? 22 : 14, 0.4);
          if (slot === 'r2') {
            this.spawnShockwaveRing(tx, 1.3, tz, 0xffffff, 12, 0.32);
          }
          this.createParticles(tx, 2.8, tz, fxColor, slot === 'r2' ? 30 : 18, 26);
        } else if (slot === 's4') {
          this.createParticles(tx, 3.0, tz, 0xfacc15, 22, 26);
        }
      },
      onAdminAnnounce: (title, text) => {
        this.sound.playMilestone();
        this.screenShake = Math.max(this.screenShake, 0.8);
        this.showBanner(title, text, 1, 3400);
      },
      onGlobalAnnounce: (banner) => {
        this.sound.playMilestone();
        this.screenShake = Math.max(this.screenShake, 0.9);
        this.callbacks.onGlobalAnnounce?.(banner);
      },
      onKicked: (reason) => {
        this.sound.playHit();
        this.leaveToMenu(reason);
      },
      onAdminSync: (sync: AdminSyncPayload) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netError = null;
        if (typeof sync.godMode === 'boolean') {
          this.adminGodMode = sync.godMode;
        }
        if (typeof sync.lentAdminMinigun === 'boolean') {
          this.lentAdminMinigun = sync.lentAdminMinigun;
        }
        if (typeof sync.x === 'number' && typeof sync.z === 'number') {
          this.player.x = sync.x;
          this.player.z = sync.z;
          this.playerRig.group.position.set(sync.x, 0, sync.z);
          this.createParticles(sync.x, 2.5, sync.z, 0xc084fc, 18, 20);
        }
        if (typeof sync.meters === 'number') {
          this.player.meters = sync.meters;
          this.syncPlayerScale();
        }
        if (typeof sync.weaponIndex === 'number') {
          const allowAdminWep = this.ownerUnlocked || this.lentAdminMinigun || sync.weaponIndex === WEAPONS.length - 1;
          if (sync.weaponIndex === WEAPONS.length - 1 && !this.ownerUnlocked) {
            this.lentAdminMinigun = true;
          }
          const maxW = allowAdminWep ? WEAPONS.length - 1 : REGULAR_WEAPON_MAX_INDEX;
          this.player.weaponIndex = Math.max(0, Math.min(maxW, sync.weaponIndex));
          this.updateWeaponVisual();
        }
        if (typeof sync.maxHp === 'number') {
          this.player.maxHp = sync.maxHp;
        }
        if (typeof sync.invisMs === 'number' && sync.invisMs > 0) {
          this.netInvisibleTimer = sync.invisMs / 1000;
          this.addFloatingText(this.player.x, 8, this.player.z, 'CAMUFLAGEM ATIVA!', '#c084fc');
        }
        if (sync.fxConfetti) {
          const colors = [0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399];
          colors.forEach((c) => this.createParticles(this.player.x, 4, this.player.z, c, 12, 24));
        }
        if (sync.fxPulse) {
          this.createParticles(this.player.x, 2.5, this.player.z, 0x38bdf8, 22, 22);
        }
        if (sync.shieldActive) {
          this.player.skills.energyShield.active = 8.0;
          this.addFloatingText(this.player.x, 8, this.player.z, 'ESCUDO ATIVADO!', '#38bdf8');
        }
        if (sync.stripShield) {
          this.player.skills.energyShield.active = 0;
          this.addFloatingText(this.player.x, 8, this.player.z, 'ESCUDO REMOVIDO!', '#f87171');
        }
        if (typeof sync.frozenMs === 'number') {
          this.netFrozenTimer = sync.frozenMs / 1000;
          if (sync.frozenMs > 0) {
            this.addFloatingText(this.player.x, 9, this.player.z, 'CONGELADO!', '#67e8f9');
            this.createParticles(this.player.x, 2.5, this.player.z, 0x38bdf8, 18, 18);
          }
        }
        if (sync.meteorStorm) {
          this.screenShake = 2.4;
          for (let i = 0; i < 10; i++) {
            const ang = (Math.PI * 2 * i) / 10;
            this.createParticles(
              this.player.x + Math.cos(ang) * 14,
              4,
              this.player.z + Math.sin(ang) * 14,
              0xf97316,
              14,
              24,
            );
          }
          this.sound.playSkill('supernova');
        }
        if (typeof sync.hp === 'number') {
          this.player.hp = sync.hp;
          if (sync.hp > 0 && !this.netAlive) {
            this.netAlive = true;
            this.netRespawnTimer = 0;
            this.netEliminatedBy = null;
            this.playerRig.group.visible = true;
            this.aimReticleMesh.visible = true;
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
      onBossSpawn: (boss) => {
        if (this.gameMode !== 'multiplayer' || this.status !== 'PLAYING') return;
        this.syncServerBoss(boss);
        this.sound.playMilestone();
        this.screenShake = Math.max(this.screenShake, 1.5);
        this.emitHudSnapshot();
      },
      onBossDefeated: (bossName, killerName, rewardMeters) => {
        if (this.gameMode !== 'multiplayer') return;
        if (this.boss) {
          this.createParticles(this.boss.x, 5, this.boss.z, 0xfacc15, 36, 28);
          this.actorsGroup.remove(this.boss.mesh);
          this.boss = null;
        }
        this.sound.playMilestone();
        this.screenShake = Math.max(this.screenShake, 2.0);
        this.showBanner(
          `${bossName} DERROTADO!`,
          `${killerName} deu o golpe final! (+${rewardMeters}m e caixas raras!)`,
          1,
          3600,
        );
        this.emitHudSnapshot();
      },
      onAdminAbuseEvent: (event, soundKind) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netActiveEvent = event;
        this.netFreeAdminActive = Boolean(event?.freeAdmin);
        this.netFreeAdminEndsAt = event?.freeAdmin ? event.endsAt : 0;
        if (event) {
          this.applyEventAtmosphere(event.theme, event.particleMode, true);
        } else if (this.globalTheme) {
          this.syncGlobalThemeVisuals(true);
        } else {
          this.restoreBaseAtmosphere();
        }
        if (soundKind !== 'stop') {
          this.sound.playMilestone();
          this.screenShake = Math.max(this.screenShake, 1.2);
        }
        this.emitHudSnapshot();
      },
      onGlobalTheme: (theme) => {
        this.setGlobalTheme(theme, false);
      },
      onRoomReset: (data) => {
        if (this.gameMode !== 'multiplayer') return;
        this.netWorldSeed = data.worldSeed;
        this.netPvpEnabled = data.settings.pvpEnabled;
        this.netDamageMult = data.settings.damageMult;
        this.netSpeedArena = Boolean(data.settings.speedArena);
        this.netLowGravity = Boolean(data.settings.lowGravity);
        this.netVampirePvp = Boolean(data.settings.vampirePvp);
        this.netChatMutedAll = Boolean(data.settings.chatMutedAll);
        this.netRoomTier = data.settings.roomTier ?? 'normal';
        this.netRoomLocked = Boolean(data.settings.roomLocked);
        this.netSlowChat = Boolean(data.settings.slowChat);
        this.netFastRespawn = Boolean(data.settings.fastRespawn);
        this.netActiveEvent = data.settings.activeEvent ?? null;
        this.netFreeAdminActive = Boolean(data.settings.freeAdminActive);
        this.netFreeAdminEndsAt = Number(data.settings.freeAdminEndsAt || 0);
        this.netAlive = true;
        this.netRespawnTimer = 0;
        this.netEliminatedBy = null;
        this.resetRunValues();
        this.phase = 1;
        const self = data.players.find((p) => p.id === this.netPlayerId);
        if (self) {
          this.player.x = self.x;
          this.player.z = self.z;
          this.playerRig.group.position.set(self.x, 0, self.z);
        }
        this.playerRig.group.visible = true;
        this.playerRig.weaponMount.visible = true;
        applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
        this.updateWeaponVisual();
        this.aimReticleMesh.visible = true;
        this.syncPlayerScale();
        this.buildOpenArenaWorld(data.worldSeed);
        this.applyEventAtmosphere('night', 'none', true);
        this.spawnInitialActors(true);
        this.reconcileRemotePlayers(data.players);
        this.syncServerLoots(data.loots);
        this.syncServerBoss(data.boss ?? null);
        this.sound.playMilestone();
        this.showBanner('ARENA REINICIADA!', 'NOVA ARENA ABERTA GERADA PELO OWNER — BOA CAÇADA!', 1, 3200);
        this.emitHudSnapshot();
      },
      onFeed: (id, text, color) => {
        this.netKillFeed = [{ id, text, color }, ...this.netKillFeed].slice(0, 5);
        this.emitHudSnapshot();
      },
      onChatMessage: (msg) => {
        this.netChatMessages = [...this.netChatMessages, msg].slice(-45);
        const list = this.chatBubblesByPlayer.get(msg.senderId) || [];
        const nextList = [
          ...list,
          {
            id: msg.id,
            text: msg.text,
            isAdmin: Boolean(msg.isAdmin),
            isOwner: Boolean(msg.isOwner),
            colorCss: msg.colorCss || '#a1a1aa',
            createdAt: Date.now(),
          },
        ].slice(-3);
        this.chatBubblesByPlayer.set(msg.senderId, nextList);
        this.emitHudSnapshot();
      },
      onChatCleared: () => {
        this.netChatMessages = [];
        this.chatBubblesByPlayer.clear();
        this.callbacks.onChatBubblesUpdate?.([]);
        this.emitHudSnapshot();
      },
      onMuteState: (muted) => {
        this.netChatMuted = muted;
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

    // Apply saved device graphics preferences (Modo Batata / 30 FPS / Sombras)
    this.applyGraphicsSettings(loadGraphicsSettings());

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

  private triggerHaptic(ms = 16): void {
    if (!this.graphicsSettings.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore vibrate failures
      }
    }
  }

  private updateRendererPixelRatio(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    if (this.potatoMode) {
      this.renderer.setPixelRatio(0.75);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const scale = this.graphicsSettings.resolutionScale;
    if (scale === 'low') {
      this.renderer.setPixelRatio(0.75);
    } else if (scale === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
    } else if (scale === 'ultra') {
      this.renderer.setPixelRatio(Math.min(dpr, this.isTouchDevice ? 1.5 : 1.85));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, this.isTouchDevice ? 1.25 : 1.5));
    }
  }

  public applyGraphicsSettings(settings: GraphicsSettings): void {
    const prevPotato = this.potatoMode;
    this.graphicsSettings = { ...settings };
    this.potatoMode = Boolean(settings.potatoMode);
    this.cap30Fps = Boolean(settings.cap30Fps) || settings.fpsLimit === '30';
    this.shadowsEnabled = Boolean(settings.shadows);

    this.sound.setSfxVolume(settings.sfxVolume);
    this.sound.setMusicVolume(settings.musicVolume);
    this.sound.setHitSoundEnabled(settings.hitSoundEnabled);
    this.renderer.toneMappingExposure = settings.brightness;

    this.updateRendererPixelRatio();

    const enableShadows = !this.isSoftwareGl && !this.potatoMode && this.shadowsEnabled;
    this.renderer.shadowMap.enabled = enableShadows;
    this.keyLight.castShadow = enableShadows;
    this.renderer.shadowMap.needsUpdate = true;

    const enableAtmosphere = !this.potatoMode && settings.atmosphereFx;
    this.scene.environment = enableAtmosphere ? (this.envRT?.texture ?? null) : null;
    this.scene.environmentIntensity = enableAtmosphere ? 1.18 : 0;
    this.moonGlowSprite.visible = enableAtmosphere;
    this.rimLight.visible = enableAtmosphere;
    this.playerLight.visible = enableAtmosphere;
    this.muzzleFlashLight.visible = enableAtmosphere;
    if (!enableAtmosphere) {
      this.muzzleFlashLight.intensity = 0;
      this.starfieldPoints.visible = false;
      this.fireflyPoints.visible = false;
    } else {
      this.starfieldPoints.visible = this.phase !== 4;
    }

    const distMap = { short: 420, medium: 900, far: 1450 } as const;
    this.camera.far = this.potatoMode ? 420 : distMap[settings.renderDistance] ?? 900;
    const baseFov =
      this.cameraMode === 'first_person' ? settings.firstPersonFov : settings.thirdPersonFov;
    const activeZoom =
      this.cameraMode === 'first_person' && this.adsBlend > 0.001
        ? THREE.MathUtils.lerp(1, this.getDesiredAdsZoom(), this.adsBlend)
        : 1;
    this.camera.fov = baseFov / activeZoom;
    this.camera.updateProjectionMatrix();

    if (prevPotato !== this.potatoMode && this.potatoMode) {
      while (this.particles.length > 45) {
        const removed = this.particles.shift();
        if (removed) this.fxGroup.remove(removed.mesh);
      }
      if (this.floatingTexts.length > 10) {
        this.floatingTexts.splice(0, this.floatingTexts.length - 10);
      }
    }

    if (!settings.floatingTextsEnabled) {
      this.floatingTexts = [];
      this.hadLabelsLastFrame = false;
      this.callbacks.onLabelsUpdate([]);
    }
    if (!settings.showPlayerTags && this.callbacks.onRemoteTagsUpdate) {
      this.hadRemoteTagsLastFrame = false;
      this.callbacks.onRemoteTagsUpdate([]);
    }
    if (!settings.showChatBubbles && this.callbacks.onChatBubblesUpdate) {
      this.hadBubblesLastFrame = false;
      this.callbacks.onChatBubblesUpdate([]);
    }
  }

  private buildNaturalPerimeter(): void {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: this.rockTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.9,
    });
    const rockGeo = createSculptedRockGeometry(9.5, 1, 202, true);

    // Dense three-ring outer forest & rocky outcrops framing the expanded playable map
    const treeCount = this.isTouchDevice ? 180 : 320;
    const dummy = new THREE.Object3D();
    const { trunkGeo, foliageGeo: crownGeo } = createPerimeterTreeGeometries();
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0xc2ab9b,
      map: this.barkTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.07,
      roughness: 0.92,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.foliageTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.84,
    });

    const rockCount = Math.ceil(treeCount / 5);
    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const instCrowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    const instRocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    let rockIdx = 0;

    for (let i = 0; i < treeCount; i++) {
      const side = i % 4;
      const ringDepth = (Math.floor(i / 4) % 3) * 20;
      const t = ((i / treeCount) * 2 - 1) * (HALF_WORLD + 48);
      const jitter = (Math.random() - 0.5) * 16;
      let px = 0;
      let pz = 0;
      if (side === 0) {
        px = t;
        pz = -HALF_WORLD - 12 - ringDepth - Math.random() * 18;
      } else if (side === 1) {
        px = t;
        pz = HALF_WORLD + 12 + ringDepth + Math.random() * 18;
      } else if (side === 2) {
        px = -HALF_WORLD - 12 - ringDepth - Math.random() * 18;
        pz = t;
      } else {
        px = HALF_WORLD + 12 + ringDepth + Math.random() * 18;
        pz = t;
      }
      px += jitter;
      pz += jitter;

      const s = 1.25 + Math.random() * 0.9;
      dummy.position.set(px, 0, pz);
      dummy.scale.set(s * 1.15, s * 1.35, s * 1.15);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      instTrunks.setMatrixAt(i, dummy.matrix);
      instCrowns.setMatrixAt(i, dummy.matrix);
      instCrowns.setColorAt(
        i,
        new THREE.Color().setHSL(0.41, 0.4, 0.14 + Math.random() * 0.1),
      );

      if (i % 5 === 0 && rockIdx < rockCount) {
        dummy.position.set(px * 0.97, -0.35, pz * 0.97);
        dummy.scale.set(1.35 + Math.random() * 1.0, 0.85 + Math.random() * 0.7, 1.35 + Math.random() * 1.0);
        dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
        dummy.updateMatrix();
        instRocks.setMatrixAt(rockIdx++, dummy.matrix);
      }
    }

    instTrunks.instanceMatrix.needsUpdate = true;
    instCrowns.instanceMatrix.needsUpdate = true;
    instRocks.instanceMatrix.needsUpdate = true;
    if (instCrowns.instanceColor) instCrowns.instanceColor.needsUpdate = true;
    instTrunks.computeBoundingSphere();
    instCrowns.computeBoundingSphere();
    instRocks.computeBoundingSphere();
    this.perimeterGroup.add(instTrunks, instCrowns, instRocks);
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
    const outerMat = this.outerGroundMesh.material as THREE.MeshStandardMaterial;
    const ffMat = this.fireflyPoints.material as THREE.PointsMaterial;
    this.perimeterGroup.visible = targetPhase <= 3;
    this.starfieldPoints.visible = targetPhase !== 4;

    floorMat.color.setHex(0xffffff);
    floorMat.emissive.setHex(0x000000);
    floorMat.emissiveMap = null;
    floorMat.emissiveIntensity = 0;
    outerMat.emissive.setHex(0x000000);
    outerMat.emissiveIntensity = 0;
    outerMat.color.setHex(targetPhase === 4 ? 0x064e6b : targetPhase === 6 ? 0x02040a : 0x081016);

    if (targetPhase === 1) {
      this.scene.background = new THREE.Color(0x070d1b);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x070d1b);
      (this.scene.fog as THREE.FogExp2).density = 0.0046;
      this.hemiLight.color.setHex(0x60a5fa);
      this.hemiLight.groundColor.setHex(0x0f1f14);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xc7d2fe);
      this.keyLight.intensity = 1.8;
      this.rimLight.color.setHex(0x34d399);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0xd9f99d);
      ffMat.size = 0.85;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      floorMat.map = this.forestFloorTex;
      floorMat.roughness = 0.88;
      floorMat.needsUpdate = true;

      this.buildDenseForestMap(seed);
    } else if (targetPhase === 2) {
      this.scene.background = new THREE.Color(0x131712);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x131712);
      (this.scene.fog as THREE.FogExp2).density = 0.0028;
      this.hemiLight.color.setHex(0xd9f99d);
      this.hemiLight.groundColor.setHex(0x1f241d);
      this.hemiLight.intensity = 0.98;
      this.keyLight.color.setHex(0xfef08a);
      this.keyLight.intensity = 2.0;
      this.rimLight.color.setHex(0x84cc16);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = false;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      floorMat.map = this.militaryFloorTex;
      floorMat.roughness = 0.85;
      floorMat.needsUpdate = true;

      this.buildMilitaryBaseMap();
    } else if (targetPhase === 3) {
      this.scene.background = new THREE.Color(0x080c17);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x080c17);
      (this.scene.fog as THREE.FogExp2).density = 0.002;
      this.hemiLight.color.setHex(0x818cf8);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.setHex(0xfde68a);
      this.keyLight.intensity = 2.0;
      this.rimLight.color.setHex(0x38bdf8);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = false;
      this.courtMesh.visible = true;
      this.courtMesh.scale.set(1.85, 1.85, 1);
      floorMat.map = this.cityFloorTex;
      floorMat.roughness = 0.82;
      floorMat.needsUpdate = true;

      this.buildMetropolisMap();
    } else if (targetPhase === 4) {
      // Phase 4: Sunny Tropical Caribbean Island — Cayo Perico
      this.scene.background = new THREE.Color(0x0284c7);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x38bdf8);
      (this.scene.fog as THREE.FogExp2).density = 0.0011;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x3f6212);
      this.hemiLight.intensity = 1.15;
      this.keyLight.color.setHex(0xfffbeb);
      this.keyLight.intensity = 2.25;
      this.rimLight.color.setHex(0x2dd4bf);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = false;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      floorMat.map = this.cayoOceanTex;
      floorMat.roughness = 0.35;
      floorMat.needsUpdate = true;

      this.buildCayoPericoMap();
    } else if (targetPhase === 5) {
      // Phase 5: Vulcão Abissal — Molten Caldera & Obsidian Reactors
      this.scene.background = new THREE.Color(0x160705);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x1f0a06);
      (this.scene.fog as THREE.FogExp2).density = 0.0024;
      this.hemiLight.color.setHex(0xfb923c);
      this.hemiLight.groundColor.setHex(0x450a0a);
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.setHex(0xfdba74);
      this.keyLight.intensity = 2.1;
      this.rimLight.color.setHex(0xef4444);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0xf97316);
      ffMat.size = 1.1;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      outerMat.color.setHex(0x7c2d12);
      outerMat.emissive.setHex(0xea580c);
      outerMat.emissiveIntensity = 0.65;
      floorMat.map = this.volcanicFloorTex;
      floorMat.emissiveMap = this.volcanicEmissiveTex;
      floorMat.emissive.setHex(0xffffff);
      floorMat.emissiveIntensity = 1.1;
      floorMat.roughness = 0.72;
      floorMat.needsUpdate = true;

      this.buildVolcanicAbyssMap();
    } else if (targetPhase === 6) {
      // Phase 6: Base Orbital — Deep Space Titanium Platform & Asteroid Ring
      this.scene.background = new THREE.Color(0x02040a);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x030712);
      (this.scene.fog as THREE.FogExp2).density = 0.0011;
      this.hemiLight.color.setHex(0x67e8f9);
      this.hemiLight.groundColor.setHex(0x1e1b4b);
      this.hemiLight.intensity = 1.1;
      this.keyLight.color.setHex(0xe0f2fe);
      this.keyLight.intensity = 2.15;
      this.rimLight.color.setHex(0xa855f7);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0x38bdf8);
      ffMat.size = 0.95;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      floorMat.map = this.spaceFloorTex;
      floorMat.emissiveMap = this.spaceEmissiveTex;
      floorMat.emissive.setHex(0xffffff);
      floorMat.emissiveIntensity = 1.05;
      floorMat.roughness = 0.45;
      floorMat.needsUpdate = true;

      this.buildOrbitalSpaceMap();
    } else {
      const cfg = PHASE_BIOMES[targetPhase] ?? PHASE_BIOMES[20];
      this.scene.background = new THREE.Color(cfg.bgHex);
      (this.scene.fog as THREE.FogExp2).color.setHex(cfg.fogHex);
      (this.scene.fog as THREE.FogExp2).density = cfg.fogDensity;
      this.hemiLight.color.setHex(cfg.hemiSky);
      this.hemiLight.groundColor.setHex(cfg.hemiGround);
      this.hemiLight.intensity = 1.12;
      this.keyLight.color.setHex(cfg.keyHex);
      this.keyLight.intensity = 2.15;
      this.rimLight.color.setHex(cfg.rimHex);
      this.moonMesh.visible = cfg.showMoon;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(cfg.firefliesHex);
      ffMat.size = 1.05;
      this.courtMesh.visible = false;
      this.courtMesh.scale.set(1, 1, 1);
      outerMat.color.setHex(cfg.outerHex);
      floorMat.color.setHex(cfg.floorTint);
      if (cfg.floorMode === 'volcanic') {
        floorMat.map = this.volcanicFloorTex;
        floorMat.emissiveMap = this.volcanicEmissiveTex;
        floorMat.emissive.setHex(cfg.accentHex);
        floorMat.emissiveIntensity = 0.72;
        floorMat.roughness = 0.65;
      } else if (cfg.floorMode === 'space') {
        floorMat.map = this.spaceFloorTex;
        floorMat.emissiveMap = this.spaceEmissiveTex;
        floorMat.emissive.setHex(cfg.accentHex);
        floorMat.emissiveIntensity = 0.75;
        floorMat.roughness = 0.44;
      } else {
        floorMat.map = this.cityFloorTex;
        floorMat.roughness = 0.68;
      }
      floorMat.needsUpdate = true;

      this.buildPhaseBiomeMap(targetPhase, cfg, seed);
    }
    this.fogBaseDensity = (this.scene.fog as THREE.FogExp2).density;
    if (this.globalTheme) {
      this.syncGlobalThemeVisuals(true);
    } else {
      this.clearGroup(this.thematicPropsGroup);
      this.thematicAnimatedMeshes = [];
      this.moonMesh.scale.setScalar(1);
      (this.moonMesh.material as THREE.MeshBasicMaterial).color.setHex(0xe0f2fe);
      (this.moonGlowSprite.material as THREE.SpriteMaterial).color.setHex(0xe0f2fe);
      this.playerLight.color.setHex(0xa3e635);
      this.rethemeWorldObjects(null);
    }
  }

  private buildPhaseBiomeMap(phase: GamePhase, cfg: PhaseBiomeConfig, seed?: number): void {
    const rand = createSeededRng((seed ?? 1337) + phase * 7919);
    const meta = PHASE_META[phase];
    const total = Math.max(14, meta.goal + 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: cfg.accentHex });
    const arenaPad = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 46, 0.9, 32),
      new THREE.MeshStandardMaterial({ color: cfg.hemiGround, roughness: 0.55, metalness: 0.45 }),
    );
    arenaPad.position.y = 0.45;
    arenaPad.receiveShadow = true;
    const arenaRing = new THREE.Mesh(new THREE.TorusGeometry(43, 0.75, 8, 44), ringMat);
    arenaRing.rotation.x = Math.PI / 2;
    arenaRing.position.y = 0.95;
    this.worldPropsGroup.add(arenaPad, arenaRing);

    for (let i = 0; i < total; i++) {
      const ang = (Math.PI * 2 * i) / total + (rand() - 0.5) * 0.25;
      const dist = 76 + (i % 3) * 62 + rand() * 34;
      const x = Math.max(-HALF_WORLD + 32, Math.min(HALF_WORLD - 32, Math.cos(ang) * dist));
      const z = Math.max(-HALF_WORLD + 32, Math.min(HALF_WORLD - 32, Math.sin(ang) * dist));
      const lm = createBiomeLandmarkGroup(cfg.style, cfg.accentHex, i + phase * 11);
      lm.group.position.set(x, 0, z);
      lm.group.rotation.y = rand() * Math.PI * 2;
      this.worldPropsGroup.add(lm.group);
      this.buildings.push({
        x,
        z,
        w: lm.radius * 2,
        d: lm.radius * 2,
        h: lm.height,
        trunkRadius: lm.radius,
        demolished: false,
        mesh: lm.group,
        rubbleMesh: null,
        radar: null,
      });
    }
  }

  private buildDenseForestMap(seed?: number): void {
    const rand = seed !== undefined ? createSeededRng(seed) : Math.random;
    // Organic dense tall pine forest (~340 trees) keeping central grove open across 640x640
    let placed = 0;
    let attempts = 0;
    while (placed < 340 && attempts < 2800) {
      attempts++;
      const tx = (rand() - 0.5) * (HALF_WORLD * 1.9);
      const tz = (rand() - 0.5) * (HALF_WORLD * 1.9);
      if (Math.hypot(tx, tz) < 25) continue;

      let tooClose = false;
      for (const b of this.buildings) {
        if (Math.hypot(tx - b.x, tz - b.z) < 13.5) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const tree = createPineTreeGroup(placed, {
        bark: this.barkTex,
        barkNormal: this.barkNormalTex,
        foliage: this.foliageTex,
        bump: this.surfaceBumpTex,
      });
      const sc = 1.15 + rand() * 0.9;
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      tree.rotation.y = rand() * Math.PI * 2;
      this.worldPropsGroup.add(tree);

      this.buildings.push({
        x: tx,
        z: tz,
        w: 4.5,
        d: 4.5,
        h: 18 * sc,
        trunkRadius: 1.9 * sc,
        demolished: false,
        mesh: tree,
        rubbleMesh: null,
        radar: null,
      });
      placed++;
    }

    // Instanced forest bushes & ferns for lush undergrowth (non-blocking ground cover)
    const bushCount = this.isTouchDevice ? 360 : 540;
    const bushGeo = createOrganicBushGeometry(1.25, 33);
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.foliageTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.88,
    });
    const instBushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < bushCount; i++) {
      let bx = 0;
      let bz = 0;
      do {
        bx = (rand() - 0.5) * (HALF_WORLD * 1.92);
        bz = (rand() - 0.5) * (HALF_WORLD * 1.92);
      } while (Math.hypot(bx, bz) < 16);

      const sx = 1.0 + rand() * 1.6;
      const sy = 0.75 + rand() * 0.85;
      const sz = 1.0 + rand() * 1.6;
      dummy.position.set(bx, -0.05, bz);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.updateMatrix();
      instBushes.setMatrixAt(i, dummy.matrix);
      instBushes.setColorAt(
        i,
        new THREE.Color().setHSL(0.37 + rand() * 0.06, 0.42, 0.42 + rand() * 0.25),
      );
    }
    instBushes.instanceMatrix.needsUpdate = true;
    if (instBushes.instanceColor) instBushes.instanceColor.needsUpdate = true;
    instBushes.computeBoundingSphere();
    this.worldPropsGroup.add(instBushes);

    // Instanced mossy boulders
    const rockCount = this.isTouchDevice ? 140 : 210;
    const rockGeo = createSculptedRockGeometry(1.5, 1, 77, true);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: this.rockTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.92,
    });
    const instRocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      let rx = 0;
      let rz = 0;
      do {
        rx = (rand() - 0.5) * (HALF_WORLD * 1.88);
        rz = (rand() - 0.5) * (HALF_WORLD * 1.88);
      } while (Math.hypot(rx, rz) < 18);
      dummy.position.set(rx, -0.05, rz);
      dummy.scale.set(1.1 + rand() * 1.3, 0.75 + rand() * 0.7, 1.1 + rand() * 1.3);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.updateMatrix();
      instRocks.setMatrixAt(i, dummy.matrix);
    }
    instRocks.instanceMatrix.needsUpdate = true;
    instRocks.computeBoundingSphere();
    this.worldPropsGroup.add(instRocks);

    // Fallen logs & moonlit puddles
    for (let i = 0; i < 56; i++) {
      const lx = (rand() - 0.5) * (HALF_WORLD * 1.78);
      const lz = (rand() - 0.5) * (HALF_WORLD * 1.78);
      if (Math.hypot(lx, lz) < 18) continue;
      const log = createForestFallenLogGroup({
        bark: this.barkTex,
        barkNormal: this.barkNormalTex,
        foliage: this.foliageTex,
        bump: this.surfaceBumpTex,
      });
      log.position.set(lx, 0, lz);
      log.scale.setScalar(1.4);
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
    for (let i = 0; i < 40; i++) {
      const px = (rand() - 0.5) * (HALF_WORLD * 1.78);
      const pz = (rand() - 0.5) * (HALF_WORLD * 1.78);
      if (Math.hypot(px, pz) < 16) continue;
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(3.8 + rand() * 3.4, 18), puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(px, 0.03, pz);
      this.worldPropsGroup.add(puddle);
    }
  }

  private buildOpenArenaWorld(seed?: number): void {
    this.clearGroup(this.worldPropsGroup);
    this.buildings = [];
    this.baseRotors = [];
    this.baseSpotlights = [];

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const outerMat = this.outerGroundMesh.material as THREE.MeshStandardMaterial;
    const ffMat = this.fireflyPoints.material as THREE.PointsMaterial;
    this.perimeterGroup.visible = true;
    this.starfieldPoints.visible = true;

    floorMat.color.setHex(0xd8f3dc);
    floorMat.emissive.setHex(0x000000);
    floorMat.emissiveMap = null;
    floorMat.emissiveIntensity = 0;
    outerMat.emissive.setHex(0x000000);
    outerMat.emissiveIntensity = 0;
    outerMat.color.setHex(0x081016);

    this.scene.background = new THREE.Color(0x06101c);
    (this.scene.fog as THREE.FogExp2).color.setHex(0x06101c);
    (this.scene.fog as THREE.FogExp2).density = 0.0024;
    this.hemiLight.color.setHex(0x7dd3fc);
    this.hemiLight.groundColor.setHex(0x12261a);
    this.hemiLight.intensity = 1.0;
    this.keyLight.color.setHex(0xe0f2fe);
    this.keyLight.intensity = 2.0;
    this.rimLight.color.setHex(0x34d399);
    this.moonMesh.visible = true;
    this.fireflyPoints.visible = true;
    ffMat.color.setHex(0x34d399);
    ffMat.size = 0.95;
    this.courtMesh.visible = false;
    floorMat.map = this.forestFloorTex;
    floorMat.roughness = 0.85;
    floorMat.needsUpdate = true;

    // Central open combat arena pad & tactical glowing rings
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(48, 52, 0.45, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.28 }),
    );
    pad.position.y = 0.22;
    pad.receiveShadow = true;
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(46, 48.5, 48),
      new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.48;
    const midRing = new THREE.Mesh(
      new THREE.RingGeometry(135, 138, 64),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    midRing.rotation.x = -Math.PI / 2;
    midRing.position.y = 0.06;
    this.worldPropsGroup.add(pad, innerRing, midRing);

    // 4 Corner Guard Watchtowers & Bunker Cover Pillars (open sightlines, deterministic seed)
    const rand = createSeededRng((seed ?? 1337) + 999);
    const towerSpots: [number, number][] = [
      [-170, -170],
      [170, -170],
      [-170, 170],
      [170, 170],
    ];
    for (const [tx, tz] of towerSpots) {
      const tower = createGuardTowerGroup();
      tower.group.scale.setScalar(1.55);
      this.addBaseStructure(tower.group, tx, tz, 8, 8, 22);
      this.baseSpotlights.push(tower.spotlightPivot);
    }

    const coverAngles = 8;
    for (let i = 0; i < coverAngles; i++) {
      const ang = (Math.PI * 2 * i) / coverAngles;
      const dist = 88;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const bunker = createBasaltBunkerGroup();
      bunker.rotation.y = ang + Math.PI / 2;
      bunker.scale.setScalar(0.82);
      this.addBaseStructure(bunker, bx, bz, 15, 13, 10);
    }

    // Outer pine trees (kept outside central combat ring > 110u so open arena has fast PvP lines)
    let placed = 0;
    let attempts = 0;
    while (placed < 160 && attempts < 1400) {
      attempts++;
      const tx = (rand() - 0.5) * (HALF_WORLD * 1.9);
      const tz = (rand() - 0.5) * (HALF_WORLD * 1.9);
      if (Math.hypot(tx, tz) < 112) continue;
      let tooClose = false;
      for (const b of this.buildings) {
        if (Math.hypot(tx - b.x, tz - b.z) < 18) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      const tree = createPineTreeGroup(placed, {
        bark: this.barkTex,
        barkNormal: this.barkNormalTex,
        foliage: this.foliageTex,
        bump: this.surfaceBumpTex,
      });
      const sc = 1.2 + rand() * 0.8;
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      tree.rotation.y = rand() * Math.PI * 2;
      this.worldPropsGroup.add(tree);
      this.buildings.push({
        x: tx,
        z: tz,
        w: 4.5,
        d: 4.5,
        h: 18 * sc,
        trunkRadius: 1.9 * sc,
        demolished: false,
        mesh: tree,
        rubbleMesh: null,
        radar: null,
      });
      placed++;
    }
    if (this.globalTheme) {
      this.syncGlobalThemeVisuals(true);
    } else {
      this.clearGroup(this.thematicPropsGroup);
      this.thematicAnimatedMeshes = [];
      this.moonMesh.scale.setScalar(1);
      (this.moonMesh.material as THREE.MeshBasicMaterial).color.setHex(0xe0f2fe);
      (this.moonGlowSprite.material as THREE.SpriteMaterial).color.setHex(0xe0f2fe);
      this.playerLight.color.setHex(0xa3e635);
      this.rethemeWorldObjects(null);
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
    // 1. Wide Paved Asphalt Base Roads & Central Parade Courtyard across expanded 640x640 compound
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

    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(28, 590), asphaltMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.03;
    nsRoad.receiveShadow = true;
    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(590, 28), asphaltMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.y = 0.03;
    ewRoad.receiveShadow = true;
    this.worldPropsGroup.add(nsRoad, ewRoad);

    // Central parade plaza star ring
    const plazaRing = new THREE.Mesh(new THREE.RingGeometry(20, 22.8, 36), laneMat);
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.05;
    this.worldPropsGroup.add(plazaRing);

    for (let d = -280; d <= 280; d += 22) {
      if (Math.abs(d) < 28) continue;
      const dashN = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 9.5), laneMat);
      dashN.rotation.x = -Math.PI / 2;
      dashN.position.set(0, 0.04, d);
      const dashE = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 0.9), laneMat);
      dashE.rotation.x = -Math.PI / 2;
      dashE.position.set(d, 0.04, 0);
      this.worldPropsGroup.add(dashN, dashE);
    }

    // 2. Command HQ (North Center Plaza — scaled 1.85x)
    const hq = createMilitaryCommandHQ(this.bunkerWallTex);
    hq.group.scale.setScalar(1.85);
    this.addBaseStructure(hq.group, 0, -108, 44.4, 33.3, 24, hq.radar);

    // 3. Dedicated Helipad + Military Helicopter (North-East Sector)
    const helipad = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.32, 44),
      new THREE.MeshStandardMaterial({ map: this.bunkerRoofTex, roughness: 0.78 }),
    );
    helipad.position.set(120, 0.16, -98);
    helipad.receiveShadow = true;
    this.worldPropsGroup.add(helipad);

    const heli = createMilitaryHelicopterGroup(this.shadowTex);
    heli.group.position.set(120, 0.32, -98);
    heli.group.rotation.y = -Math.PI * 0.25;
    heli.group.scale.setScalar(1.75);
    this.worldPropsGroup.add(heli.group);
    this.baseRotors.push({ mainRotor: heli.mainRotor, tailRotor: heli.tailRotor });
    this.buildings.push({
      x: 120,
      z: -98,
      w: 12.2,
      d: 12.2,
      h: 8,
      trunkRadius: 7,
      demolished: false,
      mesh: heli.group,
      rubbleMesh: null,
      radar: null,
    });

    // 4. Two Giant Aircraft/Tank Hangars (West Wing — scaled 1.8x)
    const hangar1 = createMilitaryHangarGroup(this.corrugatedTex);
    hangar1.scale.setScalar(1.8);
    this.addBaseStructure(hangar1, -126, -98, 40.3, 47.5, 19.8);
    const hangar2 = createMilitaryHangarGroup(this.corrugatedTex);
    hangar2.scale.setScalar(1.8);
    this.addBaseStructure(hangar2, -126, 82, 40.3, 47.5, 19.8);

    // 5. Soldiers Barracks & Armory Wing (South & West — scaled 1.75x)
    const barrack1 = createMilitaryBarracksGroup(this.bunkerWallTex);
    barrack1.scale.setScalar(1.75);
    this.addBaseStructure(barrack1, -86, 148, 35, 16.6, 14);
    const barrack2 = createMilitaryBarracksGroup(this.bunkerWallTex);
    barrack2.scale.setScalar(1.75);
    this.addBaseStructure(barrack2, 86, 148, 35, 16.6, 14);
    const armory = createMilitaryBarracksGroup(this.bunkerWallTex);
    armory.rotation.y = Math.PI / 2;
    armory.scale.setScalar(1.75);
    this.addBaseStructure(armory, -130, 0, 16.6, 35, 14);

    // 6. Fuel Depot Silos (South-East Sector — scaled 1.75x)
    const fuelDepot = createFuelDepotGroup();
    fuelDepot.scale.setScalar(1.75);
    this.addBaseStructure(fuelDepot, 120, 95, 31.5, 24.5, 8.8);

    // 7. Fortified Concrete Perimeter Blast Walls (±244) with 4 Wide Gates
    const wallSpecs: [number, number, number, number][] = [
      [-138, -244, 212, 6.5],
      [138, -244, 212, 6.5],
      [-138, 244, 212, 6.5],
      [138, 244, 212, 6.5],
      [-244, -138, 6.5, 212],
      [-244, 138, 6.5, 212],
      [244, -138, 6.5, 212],
      [244, 138, 6.5, 212],
    ];
    for (const [wx, wz, ww, wd] of wallSpecs) {
      this.addBaseStructure(createBaseWallSegment(ww, wd, 8.6), wx, wz, ww, wd, 8.6);
    }

    // 8. Tall Guard Watchtowers with Sweeping Searchlights (Corners + North Gate — scaled 1.75x)
    const towerCoords: [number, number][] = [
      [-234, -234],
      [234, -234],
      [-234, 234],
      [234, 234],
      [-32, -234],
      [32, -234],
    ];
    for (const [tx, tz] of towerCoords) {
      const tower = createGuardTowerGroup();
      tower.group.scale.setScalar(1.75);
      this.addBaseStructure(tower.group, tx, tz, 9.1, 9.1, 24.5);
      this.baseSpotlights.push(tower.spotlightPivot);
    }

    // 9. Parked Military Cargo Trucks & Courtyard Jersey Barriers
    const truckSpecs: [number, number, number][] = [
      [-72, -98, Math.PI * 0.5],
      [-72, 82, Math.PI * 0.5],
      [58, 95, 0],
      [-58, 108, Math.PI],
      [58, -102, Math.PI * 0.5],
      [-180, -40, 0],
    ];
    for (const [kx, kz, rot] of truckSpecs) {
      const truck = createMilitaryTruckGroup(this.shadowTex);
      truck.rotation.y = rot;
      truck.scale.setScalar(1.55);
      const isHorizontal = Math.abs(Math.sin(rot)) > 0.7;
      this.addBaseStructure(truck, kx, kz, isHorizontal ? 11.2 : 5.0, isHorizontal ? 5.0 : 11.2, 5.4);
    }

    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 });
    const barrierPositions: [number, number, boolean][] = [
      [-36, -45, false],
      [36, -45, false],
      [-36, 45, false],
      [36, 45, false],
      [-58, -36, true],
      [58, 36, true],
    ];
    for (const [bx, bz, vertical] of barrierPositions) {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(vertical ? 2.6 : 11.0, 2.8, vertical ? 11.0 : 2.6),
        barrierMat,
      );
      mesh.position.y = 1.4;
      mesh.castShadow = true;
      g.add(mesh);
      this.addBaseStructure(g, bx, bz, vertical ? 2.6 : 11.0, vertical ? 11.0 : 2.6, 2.8);
    }
  }

  private buildMetropolisMap(): void {
    // 1. Massive Central Lakers Stadium Plaza & Sideline Bleachers
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plazaPad = new THREE.Mesh(new THREE.PlaneGeometry(98, 76), plazaMat);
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
    const courtBorderTop = new THREE.Mesh(new THREE.PlaneGeometry(65.0, 1.2), goldTrimMat);
    courtBorderTop.rotation.x = -Math.PI / 2;
    courtBorderTop.position.set(0, 0.025, -17.3);
    const courtBorderBot = courtBorderTop.clone();
    courtBorderBot.position.set(0, 0.025, 17.3);
    const courtBorderL = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 33.4), goldTrimMat);
    courtBorderL.rotation.x = -Math.PI / 2;
    courtBorderL.position.set(-32.1, 0.025, 0);
    const courtBorderR = courtBorderL.clone();
    courtBorderR.position.set(32.1, 0.025, 0);
    this.worldPropsGroup.add(courtBorderTop, courtBorderBot, courtBorderL, courtBorderR);

    const northStand = createStadiumStandGroup();
    northStand.scale.setScalar(1.75);
    this.addBaseStructure(northStand, 0, -43.5, 59.5, 12.2, 22.8);
    const southStand = createStadiumStandGroup();
    southStand.rotation.y = Math.PI;
    southStand.scale.setScalar(1.75);
    this.addBaseStructure(southStand, 0, 43.5, 59.5, 12.2, 22.8);

    // 2. Wide Main Avenues, Outer Loop Boulevard, Center Lines & Zebra Crosswalks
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

    // N-S & E-W radial avenues from plaza edge out to ±310
    addRoadStrip(0, -177, 36, 266);
    addRoadStrip(0, 177, 36, 266);
    addRoadStrip(-182, 0, 262, 36);
    addRoadStrip(182, 0, 262, 36);

    // Non-overlapping Outer Loop Boulevard segments at ±225
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addRoadStrip(sx * 134.5, sz * 225, 221, 28);
        addRoadStrip(sx * 225, sz * 116, 28, 192);
      }
    }

    // Dashed yellow centerlines along main avenues & outer loop
    for (let p = 64; p <= 294; p += 20) {
      for (const s of [-1, 1]) {
        const dashNS = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 9.5), yellowLineMat);
        dashNS.rotation.x = -Math.PI / 2;
        dashNS.position.set(0, 0.022, s * p);
        this.worldPropsGroup.add(dashNS);

        const dashEW = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 0.9), yellowLineMat);
        dashEW.rotation.x = -Math.PI / 2;
        dashEW.position.set(s * p, 0.022, 0);
        this.worldPropsGroup.add(dashEW);
      }
    }
    for (let p = -205; p <= 205; p += 24) {
      if (Math.abs(p) < 22) continue;
      for (const s of [-1, 1]) {
        const loopH = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.8), yellowLineMat);
        loopH.rotation.x = -Math.PI / 2;
        loopH.position.set(p, 0.022, s * 225);
        this.worldPropsGroup.add(loopH);

        const loopV = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 11), yellowLineMat);
        loopV.rotation.x = -Math.PI / 2;
        loopV.position.set(s * 225, 0.022, p);
        this.worldPropsGroup.add(loopV);
      }
    }

    // Crosswalks at plaza entrances and boulevard intersections
    const addCrosswalk = (cx: number, cz: number, horizontalStripes: boolean, span: number) => {
      for (let off = -span * 0.4; off <= span * 0.4 + 0.01; off += 4.2) {
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(horizontalStripes ? 7.2 : 2.1, horizontalStripes ? 2.1 : 7.2),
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
    addCrosswalk(0, -56, false, 30);
    addCrosswalk(0, 56, false, 30);
    addCrosswalk(-60, 0, true, 30);
    addCrosswalk(60, 0, true, 30);
    addCrosswalk(0, -204, false, 30);
    addCrosswalk(0, 204, false, 30);
    addCrosswalk(-204, 0, true, 30);
    addCrosswalk(204, 0, true, 30);

    // 3. Towering Diverse City Blocks (Skyscrapers up to 96u tall, Twin Skybridge Towers, Commercial Plazas)
    const neonColors = [0x38bdf8, 0xfacc15, 0xc084fc, 0xf43f5e];
    const blockCoords: [number, number][] = [
      // 4 Inner Urban Districts (16 blocks)
      [-90, -90], [90, -90], [-90, 90], [90, 90],
      [-162, -90], [162, -90], [-162, 90], [162, 90],
      [-90, -162], [90, -162], [-90, 162], [90, 162],
      [-162, -162], [162, -162], [-162, 162], [162, 162],
      // Outer Skyline Perimeter Ring (16 blocks)
      [-275, -90], [275, -90], [-275, 90], [275, 90],
      [-275, -166], [275, -166], [-275, 166], [275, 166],
      [-90, -275], [90, -275], [-90, 275], [90, 275],
      [-166, -275], [166, -275], [-166, 275], [166, 275],
      // 4 Corner Megatowers
      [-275, -275], [275, -275], [-275, 275], [275, 275],
    ];

    blockCoords.forEach(([bx, bz], idx) => {
      const neon = neonColors[idx % neonColors.length];
      const tex = this.skyscraperTextures[idx % this.skyscraperTextures.length];
      const isOuter = Math.abs(bx) > 235 || Math.abs(bz) > 235;
      const archetype = idx % 5;

      let mesh: THREE.Group;
      let w: number;
      let d: number;
      let h: number;

      if (archetype === 1) {
        // Twin Skybridge Towers
        w = 42 + (idx % 2) * 6;
        d = 28 + (idx % 2) * 4;
        h = (isOuter ? 78 : 60) + (idx % 3) * 10;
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
        w = 36 + (idx % 3) * 4;
        d = 32 + ((idx + 1) % 2) * 4;
        h = 30 + (idx % 3) * 6;
        mesh = createCommercialPlazaGroup(tex, neon, w, d, h);
        mesh.rotation.y = Math.atan2(-bx, -bz);
      } else {
        // Towering Setback Skyscraper with spire & aviation beacon
        w = 32 + (idx % 3) * 4.5;
        d = 32 + ((idx + 1) % 3) * 4.5;
        h = (isOuter ? 74 : 54) + (idx % 4) * 11;
        mesh = createSkyscraperGroup(tex, neon, w, d, h);
        mesh.rotation.y = ((idx % 4) * Math.PI) / 2;
      }

      this.addBaseStructure(mesh, bx, bz, w, d, h);
    });

    // 4. Instanced Tall Streetlights along Avenues & Plaza Perimeter
    const lampPositions: [number, number, number][] = [];
    for (let d = 66; d <= 290; d += 32) {
      for (const side of [-1, 1]) {
        lampPositions.push([side * 20.5, d, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
        lampPositions.push([side * 20.5, -d, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
        lampPositions.push([d, side * 20.5, side > 0 ? Math.PI : 0]);
        lampPositions.push([-d, side * 20.5, side > 0 ? Math.PI : 0]);
      }
    }
    const poleGeo = new THREE.CylinderGeometry(0.28, 0.42, 10.5, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
    const lampHeadGeo = new THREE.BoxGeometry(1.8, 0.55, 0.9);
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const instPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const instHeads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampPositions.length);
    const dummy = new THREE.Object3D();

    lampPositions.forEach(([lx, lz, rot], i) => {
      dummy.position.set(lx, 5.25, lz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instPoles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx - Math.sin(rot) * 0.75, 10.5, lz - Math.cos(rot) * 0.75);
      dummy.updateMatrix();
      instHeads.setMatrixAt(i, dummy.matrix);
    });
    instPoles.instanceMatrix.needsUpdate = true;
    instHeads.instanceMatrix.needsUpdate = true;
    instPoles.computeBoundingSphere();
    instHeads.computeBoundingSphere();
    this.worldPropsGroup.add(instPoles, instHeads);

    // 5. Instanced City Cars & Yellow Taxis on Avenues (Realistic Kaiju Scale Contrast)
    const carSpecs: [number, number, number][] = [
      [-8.0, -76, 0], [8.0, -104, Math.PI], [-8.0, -148, 0], [8.0, -186, Math.PI], [-8.0, -252, 0], [8.0, -282, Math.PI],
      [-8.0, 78, 0], [8.0, 118, Math.PI], [-8.0, 158, 0], [8.0, 194, Math.PI], [-8.0, 256, 0], [8.0, 286, Math.PI],
      [-80, -8.0, Math.PI / 2], [-118, 8.0, -Math.PI / 2], [-156, -8.0, Math.PI / 2], [-192, 8.0, -Math.PI / 2], [-258, -8.0, Math.PI / 2],
      [78, -8.0, Math.PI / 2], [116, 8.0, -Math.PI / 2], [156, -8.0, Math.PI / 2], [194, 8.0, -Math.PI / 2], [262, 8.0, -Math.PI / 2],
      [-115, -218, Math.PI / 2], [124, -232, -Math.PI / 2], [-126, 218, Math.PI / 2], [108, 232, -Math.PI / 2],
      [-218, -115, 0], [-232, 128, Math.PI], [218, 115, 0], [232, -128, Math.PI],
      [-55, -218, Math.PI / 2], [185, -232, -Math.PI / 2], [-185, 218, Math.PI / 2], [55, 232, -Math.PI / 2],
      [-218, 55, 0], [-232, -185, Math.PI], [218, -55, 0], [232, 185, Math.PI],
    ];
    const carBodyGeo = new THREE.BoxGeometry(2.6, 1.15, 5.4);
    const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
    const carCabGeo = new THREE.BoxGeometry(2.15, 0.85, 2.7);
    const carCabMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.75 });
    const carColors = [0xfacc15, 0xfacc15, 0xe2e8f0, 0xef4444, 0x38bdf8, 0x64748b];

    const instCarBody = new THREE.InstancedMesh(carBodyGeo, carBodyMat, carSpecs.length);
    const instCarCab = new THREE.InstancedMesh(carCabGeo, carCabMat, carSpecs.length);
    carSpecs.forEach(([cx, cz, rot], i) => {
      dummy.position.set(cx, 0.65, cz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instCarBody.setMatrixAt(i, dummy.matrix);
      instCarBody.setColorAt(i, new THREE.Color(carColors[i % carColors.length]));

      dummy.position.set(cx, 1.55, cz);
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
      [-48, -36], [48, -36], [-48, 36], [48, 36],
      [-50, -22], [50, -22], [-50, 22], [50, 22],
      [-32, -78], [32, -78], [-32, 78], [32, 78],
      [-122, -126], [122, -126], [-122, 126], [122, 126],
      [-126, -194], [126, -194], [-126, 194], [126, 194],
      [-194, -126], [194, -126], [-194, 126], [194, 126],
    ];
    const { planterGeo, trunkGeo: urbanTrunkGeo, foliageGeo: urbanCanopyGeo } = createUrbanTreeGeometries();
    const planterBoxMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      map: this.rockTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.06,
      roughness: 0.88,
    });
    const urbanTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x8a6d56,
      map: this.barkTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.07,
      roughness: 0.92,
    });
    const urbanCanopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.foliageTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.07,
      roughness: 0.82,
    });

    const instPlanters = new THREE.InstancedMesh(planterGeo, planterBoxMat, planterCoords.length);
    const instUrbanTrunks = new THREE.InstancedMesh(urbanTrunkGeo, urbanTrunkMat, planterCoords.length);
    const instCanopies = new THREE.InstancedMesh(urbanCanopyGeo, urbanCanopyMat, planterCoords.length);
    planterCoords.forEach(([px, pz], i) => {
      dummy.position.set(px, 0, pz);
      dummy.rotation.set(0, (i * 0.65) % (Math.PI * 2), 0);
      dummy.scale.set(1.15, 1.15, 1.15);
      dummy.updateMatrix();
      instPlanters.setMatrixAt(i, dummy.matrix);
      instUrbanTrunks.setMatrixAt(i, dummy.matrix);
      instCanopies.setMatrixAt(i, dummy.matrix);
      instCanopies.setColorAt(
        i,
        new THREE.Color().setHSL(0.35 + (i % 4) * 0.015, 0.52, 0.34 + (i % 3) * 0.05),
      );
    });
    instPlanters.instanceMatrix.needsUpdate = true;
    instUrbanTrunks.instanceMatrix.needsUpdate = true;
    instCanopies.instanceMatrix.needsUpdate = true;
    if (instCanopies.instanceColor) instCanopies.instanceColor.needsUpdate = true;
    instPlanters.computeBoundingSphere();
    instUrbanTrunks.computeBoundingSphere();
    instCanopies.computeBoundingSphere();
    this.worldPropsGroup.add(instPlanters, instUrbanTrunks, instCanopies);
  }

  private buildCayoPericoMap(): void {
    // Full-scale Cayo Perico Island (2.25x coords -> [-252, +252] inside 640x640 Caribbean Ocean)
    const S = 2.25;
    const LS = 2.05;
    const rawOutline: [number, number][] = [
      [-110, -56],
      [-112, -74],
      [-94, -90],
      [-64, -98],
      [-44, -108],
      [-22, -112],
      [-10, -100],
      [10, -104],
      [34, -96],
      [58, -72],
      [94, -66],
      [78, -42],
      [98, -24],
      [112, 4],
      [108, 40],
      [92, 68],
      [66, 94],
      [32, 110],
      [-4, 116],
      [-42, 112],
      [-62, 92],
      [-58, 66],
      [-48, 44],
      [-68, 36],
      [-86, 46],
      [-72, 24],
      [-44, 6],
      [-30, -8],
      [-16, -24],
      [-24, -42],
      [-44, -38],
      [-54, -52],
      [-84, -52],
    ];
    const mainOutline: [number, number][] = rawOutline.map(([x, z]) => [x * S, z * S]);

    const pointInPoly = (x: number, z: number, poly: [number, number][]) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i];
        const [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-6) + xi) {
          inside = !inside;
        }
      }
      return inside;
    };

    const createScaledShape = (pts: [number, number][], scale = 1, ox = 0, oz = 0) => {
      const sh = new THREE.Shape();
      pts.forEach(([px, pz], idx) => {
        const sx = ox + (px - ox) * scale;
        const sz = oz + (pz - oz) * scale;
        if (idx === 0) sh.moveTo(sx, -sz);
        else sh.lineTo(sx, -sz);
      });
      sh.closePath();
      return sh;
    };

    const addExtrudedLayer = (
      shape: THREE.Shape,
      depth: number,
      y: number,
      color: number,
      roughness: number,
      transparent = false,
      opacity = 1,
    ) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 2 });
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.05,
        transparent,
        opacity,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = y;
      mesh.receiveShadow = true;
      this.worldPropsGroup.add(mesh);
      return mesh;
    };

    // 1. Main Island 3-Layer Tropical Terrain (Turquoise Reef -> Golden Beach Sand -> Lush Jungle Green)
    addExtrudedLayer(createScaledShape(mainOutline, 1.07, 9, 9), 0.22, 0.02, 0x2dd4bf, 0.3, true, 0.58);
    addExtrudedLayer(createScaledShape(mainOutline, 1.02, 9, 9), 0.44, 0.08, 0xfde68a, 0.88);
    addExtrudedLayer(createScaledShape(mainOutline, 0.94, 9, 9), 0.6, 0.35, 0x3f6212, 0.85);

    // 2. Three Offshore Cayo Perico Islets (NW Smuggler Islet, West Bay Islet, NE Reef Islet)
    const addIslet = (rawCx: number, rawCz: number, rawRx: number, rawRz: number) => {
      const cx = rawCx * S;
      const cz = rawCz * S;
      const rx = rawRx * S;
      const rz = rawRz * S;
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        const wob = i % 2 === 0 ? 1.0 : 0.82;
        pts.push([cx + Math.cos(a) * rx * wob, cz + Math.sin(a) * rz * wob]);
      }
      addExtrudedLayer(createScaledShape(pts, 1.25, cx, cz), 0.18, 0.02, 0x2dd4bf, 0.3, true, 0.58);
      addExtrudedLayer(createScaledShape(pts, 1.04, cx, cz), 0.4, 0.08, 0xfde68a, 0.88);
      addExtrudedLayer(createScaledShape(pts, 0.82, cx, cz), 0.55, 0.32, 0x4d7c0f, 0.86);
    };
    addIslet(-96, -112, 14, 9);
    addIslet(-74, -18, 9, 5);
    addIslet(66, -98, 10, 6);

    // Highlighted target zone ring on NW Islet (nod to reference satellite map)
    const nwMarker = new THREE.Mesh(
      new THREE.RingGeometry(18, 24, 32),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    nwMarker.rotation.x = -Math.PI / 2;
    nwMarker.position.set(-96 * S, 0.94, -112 * S);
    this.worldPropsGroup.add(nwMarker);

    // Southern El Rubio Compound Cliff Terrace & Central Highlands Hill
    const mansionPlateau = new THREE.Mesh(
      new THREE.CylinderGeometry(78, 86, 1.2, 14),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 }),
    );
    mansionPlateau.scale.set(1.15, 1, 0.72);
    mansionPlateau.position.set(-2 * S, 0.85, 86 * S);
    mansionPlateau.receiveShadow = true;
    this.worldPropsGroup.add(mansionPlateau);

    const centralHill = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 48, 1.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.88 }),
    );
    centralHill.position.set(22 * S, 0.85, 16 * S);
    centralHill.receiveShadow = true;
    this.worldPropsGroup.add(centralHill);

    // 3. Wide Red-Dirt Road Network connecting Airstrip -> Beach Party -> Main Dock -> Weed Farm -> Mansion
    const dirtRoadMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const addDirtRoad = (x1: number, z1: number, x2: number, z2: number, width = 8.4, y = 0.98) => {
      const sx1 = x1 * S;
      const sz1 = z1 * S;
      const sx2 = x2 * S;
      const sz2 = z2 * S;
      const dx = sx2 - sx1;
      const dz = sz2 - sz1;
      const len = Math.hypot(dx, dz);
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(len + width * 0.45, width), dirtRoadMat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = -Math.atan2(dz, dx);
      seg.position.set((sx1 + sx2) * 0.5, y, (sz1 + sz2) * 0.5);
      seg.receiveShadow = true;
      this.worldPropsGroup.add(seg);
    };

    const roadNodes: [number, number, number, number, number?][] = [
      [-48, -76, -18, -88], // Hangar -> Beach Party
      [-18, -88, 22, -62],  // Beach -> North fork
      [22, -62, 74, -58],   // North fork -> Lighthouse
      [22, -62, 16, -24],   // North fork -> Inland junction
      [16, -24, -14, -26],  // Junction -> Main Dock
      [16, -24, 54, -8],    // Junction -> Weed Farm
      [54, -8, 66, 36],     // Weed Farm -> East Loop
      [66, 36, 22, 16, 1.48],  // East Loop -> Comms Tower
      [22, 16, -8, 38, 1.48],  // Comms Tower -> South fork
      [66, 36, 24, 72],     // East Loop -> Island Houses
      [-8, 38, -28, 62],    // South fork -> West Road
      [-28, 62, -38, 86, 1.48], // West Road -> Helipad
      [24, 72, -2, 74, 1.48],   // Island Houses -> Mansion Gate
      [-38, 86, -18, 76, 1.48], // Helipad -> Mansion Gate
    ];
    roadNodes.forEach(([x1, z1, x2, z2, ry]) => addDirtRoad(x1, z1, x2, z2, 8.4, ry ?? 0.98));

    // 4. NW Airstrip Runway + Markings + Hangar + Control Tower + Smuggler Plane
    const runwayGroup = new THREE.Group();
    runwayGroup.position.set(-76 * S, 0.99, -74 * S);
    runwayGroup.rotation.y = 0.3;
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const stripMarkMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const runwaySlab = new THREE.Mesh(new THREE.PlaneGeometry(122, 23), asphaltMat);
    runwaySlab.rotation.x = -Math.PI / 2;
    runwaySlab.receiveShadow = true;
    runwayGroup.add(runwaySlab);
    for (let rx = -50; rx <= 50; rx += 14) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.1), stripMarkMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rx, 0.03, 0);
      runwayGroup.add(dash);
    }
    this.worldPropsGroup.add(runwayGroup);

    const addIslandBuilding = (
      mesh: THREE.Group,
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      h: number,
      radar: THREE.Group | null = null,
      scaleFactor = LS,
    ) => {
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(scaleFactor);
      this.worldPropsGroup.add(mesh);
      this.buildings.push({
        x,
        z,
        w: w * scaleFactor,
        d: d * scaleFactor,
        h: h * scaleFactor,
        trunkRadius: Math.max(w * scaleFactor, d * scaleFactor) * 0.5,
        demolished: false,
        mesh,
        rubbleMesh: null,
        radar,
      });
    };

    const hangar = createCayoAirstripHangarGroup(this.corrugatedTex);
    hangar.rotation.y = 0.3;
    addIslandBuilding(hangar, -46 * S, 0.94, -81 * S, 14.5, 11.5, 7);

    const tower = createCayoControlTowerGroup();
    addIslandBuilding(tower.group, -36 * S, 0.94, -71 * S, 6.4, 6.4, 14, tower.radar);

    const plane = createCayoSmugglerPlaneGroup();
    plane.rotation.y = -Math.PI * 0.4;
    addIslandBuilding(plane, -58 * S, 0.94, -64 * S, 8.8, 6.5, 4);

    // 5. North Beach Party Cove
    const beachStage = createCayoBeachStageGroup();
    beachStage.rotation.y = 0.15;
    addIslandBuilding(beachStage, -14 * S, 0.92, -93 * S, 12, 7.6, 6.8);

    // 6. Central West Lagoon & Main Dock (Wooden Pier, Cargo Warehouses, Patrol Boats)
    const pierWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.86 });
    const mainPier = new THREE.Mesh(new THREE.BoxGeometry(48, 1.1, 11), pierWoodMat);
    mainPier.position.set(-26 * S, 0.72, -29 * S);
    mainPier.castShadow = true;
    mainPier.receiveShadow = true;
    this.worldPropsGroup.add(mainPier);

    const dockWh1 = createCayoDockWarehouseGroup();
    addIslandBuilding(dockWh1, -13 * S, 0.92, -28 * S, 12.2, 8.6, 5.8);
    const dockWh2 = createCayoDockWarehouseGroup();
    dockWh2.rotation.y = Math.PI * 0.5;
    addIslandBuilding(dockWh2, -26 * S, 0.92, -41 * S, 8.6, 12.2, 5.8);

    const boat1 = createCayoBoatGroup();
    boat1.rotation.y = -Math.PI * 0.55;
    addIslandBuilding(boat1, -38 * S, 0.08, -24 * S, 7.5, 3.2, 3);
    const boat2 = createCayoBoatGroup();
    boat2.rotation.y = -Math.PI * 0.35;
    addIslandBuilding(boat2, -46 * S, 0.08, -34 * S, 7.5, 3.2, 3);

    // 7. Northeast Lighthouse Peninsula
    const lighthouse = createCayoLighthouseGroup();
    addIslandBuilding(lighthouse, 84 * S, 0.94, -63 * S, 6.2, 6.2, 16);

    // 8. Eastern Weed Farm / Plantations (Soil beds + Instanced emerald crop rows + Drying Sheds)
    const farmBedMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.94 });
    const farmPlots: [number, number, number][] = [
      [54 * S, -8 * S, 0.22],
      [74 * S, 14 * S, -0.18],
    ];
    const cropGeo = new THREE.DodecahedronGeometry(2.1, 0);
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
    const cropTransforms: [number, number, number][] = [];
    farmPlots.forEach(([fx, fz, rot]) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(46, 0.26, 34), farmBedMat);
      bed.position.set(fx, 1.0, fz);
      bed.rotation.y = rot;
      bed.receiveShadow = true;
      this.worldPropsGroup.add(bed);

      for (let r = -12; r <= 12; r += 6) {
        for (let c = -17; c <= 17; c += 6.8) {
          const wx = fx + c * Math.cos(rot) - r * Math.sin(rot);
          const wz = fz + c * Math.sin(rot) + r * Math.cos(rot);
          cropTransforms.push([wx, 2.35, wz]);
        }
      }
    });
    const instCrops = new THREE.InstancedMesh(cropGeo, cropMat, cropTransforms.length);
    const dummy = new THREE.Object3D();
    cropTransforms.forEach(([cx, cy, cz], i) => {
      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(1.05, 1.25, 1.05);
      dummy.updateMatrix();
      instCrops.setMatrixAt(i, dummy.matrix);
      instCrops.setColorAt(i, new THREE.Color().setHSL(0.35 + (i % 3) * 0.02, 0.65, 0.34 + (i % 4) * 0.04));
    });
    instCrops.instanceMatrix.needsUpdate = true;
    if (instCrops.instanceColor) instCrops.instanceColor.needsUpdate = true;
    instCrops.computeBoundingSphere();
    this.worldPropsGroup.add(instCrops);

    const shed1 = createCayoWeedShedGroup();
    shed1.rotation.y = 0.25;
    addIslandBuilding(shed1, 48 * S, 0.94, -22 * S, 9.6, 6.4, 6.2);
    const shed2 = createCayoWeedShedGroup();
    shed2.rotation.y = -0.35;
    addIslandBuilding(shed2, 82 * S, 0.94, 0, 9.6, 6.4, 6.2);

    // 9. Central Comms Radio Tower
    const comms = createCayoCommsTowerGroup();
    addIslandBuilding(comms, 22 * S, 1.44, 16 * S, 6.5, 6.5, 18);

    // 10. Southern El Rubio Mansion Compound, Walls, Searchlight Towers, Helipad & Island Houses
    const mansion = createCayoMansionGroup();
    addIslandBuilding(mansion, -2 * S, 1.44, 86 * S, 24, 17, 11);

    const compoundWalls: [number, number, number, number][] = [
      [-18 * S, 70 * S, 58, 5.2],
      [14 * S, 70 * S, 58, 5.2],
      [-28 * S, 86 * S, 5.2, 66],
      [24 * S, 86 * S, 5.2, 66],
    ];
    compoundWalls.forEach(([wx, wz, ww, wd]) => {
      addIslandBuilding(createBaseWallSegment(ww, wd, 7.6), wx, 1.44, wz, ww, wd, 7.6, null, 1);
    });

    const towerCoords: [number, number][] = [
      [-28 * S, 70 * S],
      [24 * S, 70 * S],
      [-28 * S, 102 * S],
      [24 * S, 102 * S],
    ];
    towerCoords.forEach(([tx, tz]) => {
      const wt = createGuardTowerGroup();
      addIslandBuilding(wt.group, tx, 1.44, tz, 5.2, 5.2, 14);
      this.baseSpotlights.push(wt.spotlightPivot);
    });

    // Island Helipad (H) + El Rubio Chopper
    const helipad = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.35, 34),
      new THREE.MeshStandardMaterial({ map: this.bunkerRoofTex, roughness: 0.72 }),
    );
    helipad.position.set(-40 * S, 1.35, 92 * S);
    helipad.receiveShadow = true;
    this.worldPropsGroup.add(helipad);

    const heli = createMilitaryHelicopterGroup(this.shadowTex);
    heli.group.rotation.y = Math.PI * 0.25;
    this.baseRotors.push({ mainRotor: heli.mainRotor, tailRotor: heli.tailRotor });
    addIslandBuilding(heli.group, -40 * S, 1.52, 92 * S, 7.5, 7.5, 4.8);

    // Island Houses (SE of Mansion)
    const house1 = createCayoIslandHouseGroup(0xfb7185);
    house1.rotation.y = -0.3;
    addIslandBuilding(house1, 34 * S, 0.96, 86 * S, 7.8, 7.2, 6);
    const house2 = createCayoIslandHouseGroup(0xfbbf24);
    house2.rotation.y = 0.25;
    addIslandBuilding(house2, 46 * S, 0.96, 72 * S, 7.8, 7.2, 6);

    // 11. Instanced Tall Tropical Palm Trees & Lush Jungle Shrubs across expanded island
    const rng = createSeededRng(4044);
    const palmCoords: [number, number, number][] = [];
    let tries = 0;
    while (palmCoords.length < 360 && tries < 5600) {
      tries++;
      const px = (rng() - 0.5) * 510;
      const pz = (rng() - 0.5) * 530;
      if (!pointInPoly(px, pz, mainOutline)) continue;
      // Keep runway & weed farm beds clear
      if (px > -108 * S && px < -42 * S && pz > -90 * S && pz < -60 * S) continue;
      if (Math.hypot(px - 54 * S, pz + 8 * S) < 34 || Math.hypot(px - 74 * S, pz - 14 * S) < 32) continue;
      let tooClose = false;
      for (const b of this.buildings) {
        if (Math.hypot(px - b.x, pz - b.z) < Math.max(b.w, b.d) * 0.55 + 9.5) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      palmCoords.push([px, pz, 1.6 + rng() * 1.15]);
    }

    const { trunkGeo: palmTrunkGeo, frondGeo: palmCrownGeo, coconutGeo: palmCocoGeo } = createPalmTreeGeometries();
    const palmTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x8a5a36,
      map: this.barkTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.07,
      roughness: 0.9,
    });
    const palmCrownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.foliageTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.06,
      roughness: 0.78,
    });
    const palmCocoMat = new THREE.MeshStandardMaterial({
      color: 0x5c3417,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.75,
    });

    const instPalmTrunks = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmCoords.length);
    const instPalmCrowns = new THREE.InstancedMesh(palmCrownGeo, palmCrownMat, palmCoords.length);
    const instPalmCocos = new THREE.InstancedMesh(palmCocoGeo, palmCocoMat, palmCoords.length);
    palmCoords.forEach(([px, pz, sc], i) => {
      const leanX = (rng() - 0.5) * 0.1;
      const leanZ = (rng() - 0.5) * 0.1;
      const baseY = Math.hypot(px + 2 * S, pz - 86 * S) < 78 ? 1.44 : 0.92;
      const sPalm = sc * 0.82;
      dummy.position.set(px, baseY - 0.12, pz);
      dummy.rotation.set(leanX, rng() * Math.PI * 2, leanZ);
      dummy.scale.setScalar(sPalm);
      dummy.updateMatrix();
      instPalmTrunks.setMatrixAt(i, dummy.matrix);
      instPalmCrowns.setMatrixAt(i, dummy.matrix);
      instPalmCocos.setMatrixAt(i, dummy.matrix);
      instPalmCrowns.setColorAt(i, new THREE.Color().setHSL(0.32 + rng() * 0.05, 0.6, 0.34 + rng() * 0.1));
    });
    instPalmTrunks.instanceMatrix.needsUpdate = true;
    instPalmCrowns.instanceMatrix.needsUpdate = true;
    instPalmCocos.instanceMatrix.needsUpdate = true;
    if (instPalmCrowns.instanceColor) instPalmCrowns.instanceColor.needsUpdate = true;
    instPalmTrunks.computeBoundingSphere();
    instPalmCrowns.computeBoundingSphere();
    instPalmCocos.computeBoundingSphere();
    this.worldPropsGroup.add(instPalmTrunks, instPalmCrowns, instPalmCocos);

    // Tropical Jungle Shrubs
    const shrubCoords: [number, number][] = [];
    let sTries = 0;
    while (shrubCoords.length < 420 && sTries < 5200) {
      sTries++;
      const sx = (rng() - 0.5) * 510;
      const sz = (rng() - 0.5) * 530;
      if (!pointInPoly(sx, sz, mainOutline)) continue;
      if (sx > -108 * S && sx < -42 * S && sz > -90 * S && sz < -60 * S) continue;
      shrubCoords.push([sx, sz]);
    }
    const shrubGeo = createOrganicBushGeometry(1.85, 51);
    const shrubMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.foliageTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.86,
    });
    const instShrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCoords.length);
    shrubCoords.forEach(([sx, sz], i) => {
      const baseY = Math.hypot(sx + 2 * S, sz - 86 * S) < 78 ? 1.44 : 0.92;
      dummy.position.set(sx, baseY - 0.05, sz);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(0.95 + rng() * 0.95, 0.7 + rng() * 0.55, 0.95 + rng() * 0.95);
      dummy.updateMatrix();
      instShrubs.setMatrixAt(i, dummy.matrix);
      instShrubs.setColorAt(i, new THREE.Color().setHSL(0.33 + rng() * 0.06, 0.55, 0.28 + rng() * 0.12));
    });
    instShrubs.instanceMatrix.needsUpdate = true;
    if (instShrubs.instanceColor) instShrubs.instanceColor.needsUpdate = true;
    instShrubs.computeBoundingSphere();
    this.worldPropsGroup.add(instShrubs);
  }

  private buildVolcanicAbyssMap(): void {
    // Glowing molten lava river channels & central magma caldera ring
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const riverNS = new THREE.Mesh(new THREE.PlaneGeometry(24, HALF_WORLD * 1.92), lavaMat);
    riverNS.rotation.x = -Math.PI / 2;
    riverNS.position.y = 0.03;
    const riverEW = new THREE.Mesh(new THREE.PlaneGeometry(HALF_WORLD * 1.92, 24), lavaMat);
    riverEW.rotation.x = -Math.PI / 2;
    riverEW.position.y = 0.03;

    const ringPool = new THREE.Mesh(new THREE.RingGeometry(42, 54, 40), lavaMat);
    ringPool.rotation.x = -Math.PI / 2;
    ringPool.position.y = 0.04;

    // Basalt bridge slabs over lava crossways
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x292021, roughness: 0.88, metalness: 0.2 });
    const bridgeOffsets: [number, number, number, number][] = [
      [0, -105, 36, 22],
      [0, 105, 36, 22],
      [-105, 0, 22, 36],
      [105, 0, 22, 36],
    ];
    bridgeOffsets.forEach(([bx, bz, bw, bd]) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.9, bd), bridgeMat);
      slab.position.set(bx, 0.45, bz);
      slab.receiveShadow = true;
      this.worldPropsGroup.add(slab);
    });
    this.worldPropsGroup.add(riverNS, riverEW, ringPool);

    // 4 Corner Volcano Spires + Inner Obsidian Reactors + Basalt Bunkers + Lava Crystals
    const spireCoords: [number, number, number][] = [
      [-235, -235, 58],
      [235, -235, 62],
      [-235, 235, 60],
      [235, 235, 64],
      [0, -245, 50],
      [0, 245, 50],
    ];
    spireCoords.forEach(([sx, sz, h]) => {
      const spire = createVolcanoSpireGroup(h);
      spire.scale.setScalar(1.35);
      this.addBaseStructure(spire, sx, sz, 34, 34, h * 1.35);
    });

    const reactorCoords: [number, number][] = [
      [-105, -105],
      [105, -105],
      [-105, 105],
      [105, 105],
      [-185, -90],
      [185, 90],
    ];
    reactorCoords.forEach(([rx, rz]) => {
      const reactor = createObsidianReactorGroup();
      reactor.scale.setScalar(1.35);
      this.addBaseStructure(reactor, rx, rz, 28, 28, 32);
    });

    const bunkerCoords: [number, number, number][] = [
      [-95, -195, 0],
      [95, -195, Math.PI],
      [-95, 195, 0],
      [95, 195, Math.PI],
      [-195, 85, Math.PI / 2],
      [195, -85, -Math.PI / 2],
    ];
    bunkerCoords.forEach(([bx, bz, rot]) => {
      const bunker = createBasaltBunkerGroup();
      bunker.rotation.y = rot;
      bunker.scale.setScalar(1.45);
      this.addBaseStructure(bunker, bx, bz, 28, 24, 18);
    });

    const crystalCoords: [number, number][] = [
      [-58, -58],
      [58, -58],
      [-58, 58],
      [58, 58],
      [-155, -165],
      [155, -165],
      [-155, 165],
      [155, 165],
    ];
    crystalCoords.forEach(([cx, cz]) => {
      const crys = createLavaCrystalClusterGroup();
      crys.scale.setScalar(1.65);
      this.addBaseStructure(crys, cx, cz, 16, 16, 22);
    });
  }

  private buildOrbitalSpaceMap(): void {
    // Glowing cyan energy ring & landing grid markings on orbital platform
    const cyanLineMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const centerRing = new THREE.Mesh(new THREE.RingGeometry(36, 40, 48), cyanLineMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.05;
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(175, 180, 64), cyanLineMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.05;
    this.worldPropsGroup.add(centerRing, outerRing);

    // Orbital Core Towers
    const coreCoords: [number, number, number][] = [
      [-105, -105, 48],
      [105, -105, 52],
      [-105, 105, 50],
      [105, 105, 54],
      [-215, 0, 56],
      [215, 0, 56],
      [0, -215, 56],
      [0, 215, 56],
    ];
    coreCoords.forEach(([tx, tz, h]) => {
      const tower = createOrbitalCoreTowerGroup(h);
      tower.scale.setScalar(1.3);
      this.addBaseStructure(tower, tx, tz, 28, 28, h * 1.3);
    });

    // Alien Monoliths
    const monoCoords: [number, number, number][] = [
      [-185, -185, 0.4],
      [185, -185, -0.4],
      [-185, 185, -0.4],
      [185, 185, 0.4],
      [-92, -205, 0],
      [92, 205, Math.PI],
    ];
    monoCoords.forEach(([mx, mz, rot]) => {
      const mono = createAlienMonolithGroup(38);
      mono.rotation.y = rot;
      mono.scale.setScalar(1.35);
      this.addBaseStructure(mono, mx, mz, 20, 20, 54);
    });

    // Space Solar Wing Arrays
    const solarCoords: [number, number, number][] = [
      [-155, -80, 0.2],
      [155, -80, -0.2],
      [-155, 80, -0.2],
      [155, 80, 0.2],
      [-72, 165, Math.PI / 2],
      [72, -165, Math.PI / 2],
    ];
    solarCoords.forEach(([sx, sz, rot]) => {
      const arr = createSpaceSolarArrayGroup();
      arr.rotation.y = rot;
      arr.scale.setScalar(1.5);
      this.addBaseStructure(arr, sx, sz, 30, 14, 22);
    });

    // Instanced Floating Asteroid Belt Ring framing the Orbital Station
    const rng = createSeededRng(6066);
    const astCount = 160;
    const astGeo = createSculptedRockGeometry(6.5, 1, 99, false);
    const astMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      map: this.rockTex,
      bumpMap: this.surfaceBumpTex,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.25,
    });
    const instAst = new THREE.InstancedMesh(astGeo, astMat, astCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < astCount; i++) {
      const ang = (Math.PI * 2 * i) / astCount + (rng() - 0.5) * 0.08;
      const dist = HALF_WORLD + 55 + rng() * 140;
      const sc = 0.7 + rng() * 1.9;
      dummy.position.set(Math.cos(ang) * dist, -18 + rng() * 58, Math.sin(ang) * dist);
      dummy.rotation.set(rng() * 6, rng() * 6, rng() * 6);
      dummy.scale.set(sc, sc * (0.65 + rng() * 0.5), sc);
      dummy.updateMatrix();
      instAst.setMatrixAt(i, dummy.matrix);
    }
    instAst.instanceMatrix.needsUpdate = true;
    instAst.computeBoundingSphere();
    this.worldPropsGroup.add(instAst);
  }

  private clearRemotePlayers(): void {
    for (const rp of this.remotePlayers.values()) {
      this.actorsGroup.remove(rp.rig.group);
    }
    this.remotePlayers.clear();
    this.callbacks.onRemoteTagsUpdate?.([]);
    this.callbacks.onChatBubblesUpdate?.([]);
  }

  private reconcileRemotePlayers(players: NetPlayerState[]): void {
    const seen = new Set<string>();
    for (const p of players) {
      if (p.id === this.netPlayerId) continue;
      seen.add(p.id);
      let rp = this.remotePlayers.get(p.id);
      const nextSkin: SkinId = p.skinId || 'papa_pau';
      const nextCustomSig =
        nextSkin === CUSTOM_SKIN_ID && p.customSkin ? JSON.stringify(p.customSkin) : '';
      if (!rp) {
        const rig = createPapaPauRig(this.shadowTex, {
          skinBump: this.skinBumpTex,
          fabricBump: this.fabricBumpTex,
          metalBump: this.brushedMetalBumpTex,
          jerseyTex: this.jerseyTex,
        });
        applySkinToPapaPauRig(rig, nextSkin, p.customSkin);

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
          skinId: nextSkin,
          customSkinSig: nextCustomSig,
          ring,
          x: p.x,
          y: p.y ?? 0,
          z: p.z,
          rotY: p.facingAngle,
          walkCycle: 0,
          lastChompSentAt: 0,
        };
        this.remotePlayers.set(p.id, rp);
      } else {
        rp.state = p;
        if (rp.skinId !== nextSkin || rp.customSkinSig !== nextCustomSig) {
          rp.skinId = nextSkin;
          rp.customSkinSig = nextCustomSig;
          applySkinToPapaPauRig(rp.rig, nextSkin, p.customSkin);
        }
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
    this.clearThrowables();
    this.clearKratosRunics();
    this.particles.forEach((p) => this.fxGroup.remove(p.mesh));

    this.sponges = [];
    this.hunters = [];
    this.vehicles = [];
    this.lootDrops = [];
    this.boss = null;
    this.particles = [];
    this.floatingTexts = [];

    const spongeCount = isMultiplayer
      ? this.potatoMode
        ? 32
        : 60
      : this.potatoMode
        ? 52
        : 105;
    const hunterCount = isMultiplayer
      ? this.potatoMode
        ? 7
        : 12
      : this.potatoMode
        ? 11
        : 20;
    for (let i = 0; i < spongeCount; i++) this.spawnSponge();
    for (let i = 0; i < hunterCount; i++) this.spawnHunter(false);
    if (!isMultiplayer) {
      const lootCount = this.potatoMode ? 8 : 14;
      for (let i = 0; i < lootCount; i++) this.spawnLootDrop();
    }
  }

  private clearBossTimers(): void {
    if (this.phase2BossTimeout !== null) {
      window.clearTimeout(this.phase2BossTimeout);
      this.phase2BossTimeout = null;
    }
  }

  private resetRunValues(): void {
    this.sound.init();
    this.clearBossTimers();
    this.clearThrowables();
    this.clearKratosRunics();
    this.phase = 1;
    this.unlockedNextPhase = null;
    this.phasePromptOpen = false;
    this.screenShake = 0;
    this.hitstopTimer = 0;
    this.hitmarkerTimer = 0;
    this.hitmarkerIsKill = false;
    this.recoilBloom = 0;
    this.adsHeldMouse = false;
    this.adsTouchToggled = false;
    this.adsBlend = 0;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.spawnedPhase1Bosses = {};
    this.defeatedPhase1Bosses = {};
    this.phase2BossStage = 0;
    this.phase3Transitioning = false;
    this.furyMultiplier = 1.0;
    this.demolishedCount = 0;
    this.phaseProgress = 0;
    this.lentAdminMinigun = false;
    this.adminGodMode = false;
    this.adminSpeedBoost = false;
    this.superDamage = false;
    this.megaMagnet = false;
    this.infiniteFury = false;
    this.infiniteShield = false;
    this.skillsAllUnlocked = false;
    this.freezeEnemiesTimer = 0;
    this.droneFireTimer = 0;
    this.adminUsedThisRun = false;
    this.soloOneHitKill = false;
    this.soloAutoAim = false;
    this.soloVampireMode = false;
    this.soloLowGravity = false;
    this.soloGiantBite = false;
    this.soloTimeSlowTimer = 0;
    this.soloInvisibleTimer = 0;
    this.soloUnlimitedDash = false;
    this.soloWeaponsPhase1 = false;
    this.soloDamageMult = 1;
    this.soloSpeedMult = 1;
    this.soloDashCdMult = 1;
    this.soloSkillCdMult = 1;
    this.soloBiteReachMult = 1;
    this.soloMagnetMult = 1;
    this.noCooldownMode = false;
    this.panelToggles = {};
    this.netFrozenTimer = 0;
    this.netInvisibleTimer = 0;
    this.netBossHitAccum = 0;
    this.netBossHitLastSentAt = 0;
    this.previousWeaponIndex = 1;
    if (this.tabHoldTimer !== null) {
      window.clearTimeout(this.tabHoldTimer);
      this.tabHoldTimer = null;
    }
    this.tabHeld = false;
    this.tabWheelOpened = false;

    this.inventory = [
      { ...ITEM_CATALOG.medkit, qty: 2 },
      { ...ITEM_CATALOG.burger, qty: 1 },
    ];
    this.equippedRelic = null;
    this.camAnchor.set(0, 0, 0);

    this.player = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      facingAngle: 0,
      aimAngle: 0,
      meters: 1.0,
      hp: 100,
      maxHp: 100,
      eaten: 0,
      kills: 0,
      phase2Goal: 35,
      weaponIndex: 0,
      kratosWeapon: 'leviathan_axe',
      kratosLevels: createDefaultKratosLevels(),
      kratosEquippedRunics: this.player?.kratosEquippedRunics ?? loadKratosEquippedRunics(),
      fireCooldown: 0,
      kratosSwingTimer: 0,
      kratosSwingDuration: 0.24,
      kratosSwingCombo: 0,
      kratosThrowCooldown: 0,
      kratosRunics: {
        r1: { cd: 0, maxCd: 7.5 },
        r2: { cd: 0, maxCd: 11.0 },
        r3: { cd: 0, maxCd: 1.0 },
        r4: { cd: 0, maxCd: 16.0, active: 0, duration: 6.0 },
      },
      walkCycle: 0,
      biteTimer: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      skills: {
        vortex: { cd: 0, maxCd: 8.5, active: 0, duration: 3.2, unlockMeters: 3.0 },
        scream: { cd: 0, maxCd: 10.5, waveRadius: 0, unlockMeters: 8.0 },
        quake: { cd: 0, maxCd: 9.5, waveRadius: 0, unlockMeters: 14.0 },
        fury: { cd: 0, maxCd: 14.0, active: 0, duration: 4.8, unlockMeters: 20.0 },
        magnet: { cd: 0, maxCd: 13.0, active: 0, duration: 4.2, unlockMeters: 32.0 },
        surge: { cd: 0, maxCd: 7.0, active: 0, duration: 0.65, angle: 0, swallowed: 0, unlockMeters: 45.0 },
        thorns: { cd: 0, maxCd: 11.0, waveRadius: 0, unlockMeters: 60.0 },
        regen: { cd: 0, maxCd: 15.0, active: 0, duration: 4.5, unlockMeters: 75.0 },
        eclipse: { cd: 0, maxCd: 16.0, active: 0, duration: 4.5, unlockMeters: 88.0 },
        colossusRoar: { cd: 0, maxCd: 18.0, waveRadius: 0, unlockMeters: 95.0 },
        bulletStorm: { cd: 0, maxCd: 9.0, active: 0, duration: 3.5 },
        grenadeRing: { cd: 0, maxCd: 8.0 },
        energyShield: { cd: 0, maxCd: 12.0, active: 0, duration: 4.0 },
        orbitalStrike: { cd: 0, maxCd: 13.5, x: 0, z: 0, timer: 0 },
        emp: { cd: 0, maxCd: 10.5, waveRadius: 0 },
        overdrive: { cd: 0, maxCd: 15.0, active: 0, duration: 4.5, beamTimer: 0 },
        homingMissiles: { cd: 0, maxCd: 8.5 },
        sentinelDrones: { cd: 0, maxCd: 14.0, active: 0, duration: 6.0 },
        blackHole: { cd: 0, maxCd: 15.0, active: 0, duration: 3.5, x: 0, z: 0 },
        supernova: { cd: 0, maxCd: 18.0, waveRadius: 0 },
      },
    };
  }

  public startNewGame(): void {
    const preserveMenuConfig =
      this.status === 'MENU' && this.gameMode === 'solo' && this.adminUsedThisRun;
    const saved = preserveMenuConfig
      ? {
          phase: this.phase,
          meters: this.player.meters,
          hp: this.player.hp,
          maxHp: this.player.maxHp,
          weaponIndex: this.player.weaponIndex,
          furyMultiplier: this.furyMultiplier,
          inventory: this.inventory.map((item) => ({ ...item })),
          equippedRelic: this.equippedRelic,
          cameraMode: this.cameraMode,
          adminGodMode: this.adminGodMode,
          adminSpeedBoost: this.adminSpeedBoost,
          superDamage: this.superDamage,
          megaMagnet: this.megaMagnet,
          infiniteFury: this.infiniteFury,
          infiniteShield: this.infiniteShield,
          skillsAllUnlocked: this.skillsAllUnlocked,
          soloOneHitKill: this.soloOneHitKill,
          soloAutoAim: this.soloAutoAim,
          soloVampireMode: this.soloVampireMode,
          soloLowGravity: this.soloLowGravity,
          soloGiantBite: this.soloGiantBite,
          soloTimeSlowTimer: this.soloTimeSlowTimer,
          soloInvisibleTimer: this.soloInvisibleTimer,
          soloUnlimitedDash: this.soloUnlimitedDash,
          soloWeaponsPhase1: this.soloWeaponsPhase1,
          soloDamageMult: this.soloDamageMult,
          soloSpeedMult: this.soloSpeedMult,
          soloDashCdMult: this.soloDashCdMult,
          soloSkillCdMult: this.soloSkillCdMult,
          soloBiteReachMult: this.soloBiteReachMult,
          soloMagnetMult: this.soloMagnetMult,
          noCooldownMode: this.noCooldownMode,
          panelToggles: { ...this.panelToggles },
        }
      : null;

    this.gameMode = 'solo';
    this.net.disconnect();
    this.clearRemotePlayers();
    this.netLeaderboard = [];
    this.netKillFeed = [];
    this.netChatMessages = [];
    this.netPlayerId = null;
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.netError = null;

    this.resetRunValues();
    this.soloMenuPaused = false;
    this.adsHeldMouse = false;
    this.adsTouchToggled = false;
    this.adsBlend = 0;
    this.endRobloxOrbitDrag();
    this.cursorReleased = false;
    this.weaponWheelUiOpen = false;
    this.sniperLaserLine.visible = false;
    this.sniperLaserDot.visible = false;
    this.status = 'PLAYING';
    this.playerRig.group.position.set(0, 0, 0);
    this.playerRig.group.visible = true;

    if (saved) {
      this.adminUsedThisRun = true;
      this.phase = saved.phase;
      this.player.meters = saved.meters;
      this.player.maxHp = saved.maxHp;
      this.player.hp = Math.min(saved.maxHp, saved.hp);
      this.player.weaponIndex = saved.weaponIndex;
      this.furyMultiplier = saved.furyMultiplier;
      this.inventory = saved.inventory;
      this.equippedRelic = saved.equippedRelic;
      this.setCameraMode(saved.cameraMode, true);
      this.adminGodMode = saved.adminGodMode;
      this.adminSpeedBoost = saved.adminSpeedBoost;
      this.superDamage = saved.superDamage;
      this.megaMagnet = saved.megaMagnet;
      this.infiniteFury = saved.infiniteFury;
      this.infiniteShield = saved.infiniteShield;
      this.skillsAllUnlocked = saved.skillsAllUnlocked;
      this.soloOneHitKill = saved.soloOneHitKill;
      this.soloAutoAim = saved.soloAutoAim;
      this.soloVampireMode = saved.soloVampireMode;
      this.soloLowGravity = saved.soloLowGravity;
      this.soloGiantBite = saved.soloGiantBite;
      this.soloTimeSlowTimer = saved.soloTimeSlowTimer;
      this.soloInvisibleTimer = saved.soloInvisibleTimer;
      this.soloUnlimitedDash = saved.soloUnlimitedDash;
      this.soloWeaponsPhase1 = saved.soloWeaponsPhase1;
      this.soloDamageMult = saved.soloDamageMult;
      this.soloSpeedMult = saved.soloSpeedMult;
      this.soloDashCdMult = saved.soloDashCdMult;
      this.soloSkillCdMult = saved.soloSkillCdMult;
      this.soloBiteReachMult = saved.soloBiteReachMult;
      this.soloMagnetMult = saved.soloMagnetMult;
      this.noCooldownMode = saved.noCooldownMode;
      this.panelToggles = saved.panelToggles;
    }

    const armed = this.isWeaponsUnlocked();
    this.playerRig.weaponMount.visible = armed;
    this.aimReticleMesh.visible = armed;
    applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
    this.updateWeaponVisual();
    this.syncPlayerScale();

    this.buildWorldMap(this.phase);
    this.spawnInitialActors(false);
    if (saved && saved.phase === 2) {
      this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
      this.sponges = [];
      for (let i = 0; i < 22; i++) this.spawnHunter(true);
    } else if (saved && saved.phase >= 3) {
      this.setupPhaseEntities(saved.phase);
    }
    this.callbacks.onPhaseBanner(null);
    this.emitHudSnapshot();
  }

  public startMultiplayerGame(
    roomCode: string,
    playerName: string,
    visibility: RoomVisibility = 'public',
    roomTitle = '',
    roomTier: RoomTier = 'normal',
  ): void {
    this.sound.init();
    this.gameMode = 'multiplayer';
    this.clearRemotePlayers();
    this.netRoomCode = roomCode.trim().toUpperCase() || 'ARENA1';
    this.netVisibility = visibility;
    this.netRoomTier = roomTier;
    this.netRoomLocked = false;
    this.netSlowChat = false;
    this.netFastRespawn = false;
    this.netHostName = playerName.trim() || 'Papa-Pau';
    this.netPlayerId = null;
    this.netError = null;
    this.netKillFeed = [];
    this.netChatMessages = [];
    this.chatBubblesByPlayer.clear();
    this.netChatMuted = false;
    this.netSpeedArena = false;
    this.netLowGravity = false;
    this.netVampirePvp = false;
    this.netChatMutedAll = false;
    this.netLeaderboard = [];
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.adminGodMode = false;
    this.callbacks.onPhaseBanner(null);
    this.net.connect(
      this.netRoomCode,
      playerName,
      this.currentSkinId,
      visibility,
      roomTitle,
      roomTier,
      this.currentSkinId === CUSTOM_SKIN_ID ? this.customSkinConfig : undefined,
    );
    this.emitHudSnapshot();
  }

  public setSkin(skinId: SkinId): void {
    if (isKratosSkin(skinId) && !this.ownerUnlocked) {
      this.pendingOwnerSkinId = skinId;
      if (this.status === 'PLAYING') {
        this.sound.playHit();
        this.addFloatingText(this.player.x, 8, this.player.z, 'SKIN KRATOS EXCLUSIVA OWNER!', '#f87171');
      }
      return;
    }
    this.pendingOwnerSkinId = null;
    this.currentSkinId = skinId;
    applySkinToPapaPauRig(this.playerRig, skinId, this.customSkinConfig);
    this.updateWeaponVisual();
    this.syncCameraVisibility();
    this.emitHudSnapshot();
  }

  public setCustomSkinConfig(cfg: CustomSkinConfig): void {
    this.customSkinConfig = cfg;
    if (this.currentSkinId === CUSTOM_SKIN_ID) {
      applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
      this.emitHudSnapshot();
    }
  }

  public leaveToMenu(errorMsg?: string): void {
    this.net.disconnect();
    this.clearRemotePlayers();
    this.clearBullets(this.remoteBullets);
    this.gameMode = 'solo';
    this.netPlayerId = null;
    this.netLeaderboard = [];
    this.netKillFeed = [];
    this.netChatMessages = [];
    this.chatBubblesByPlayer.clear();
    this.netChatMuted = false;
    this.netAlive = true;
    this.netRespawnTimer = 0;
    this.netEliminatedBy = null;
    this.netError = errorMsg ?? null;

    this.resetRunValues();
    this.adsHeldMouse = false;
    this.adsTouchToggled = false;
    this.adsBlend = 0;
    this.setCameraMode('gta_medium', true);
    this.endRobloxOrbitDrag();
    this.cursorReleased = false;
    this.weaponWheelUiOpen = false;
    this.exitPointerLock(true);
    this.activeCanvasTouches.clear();
    this.soloMenuPaused = false;
    this.status = 'MENU';
    this.playerRig.group.position.set(0, 0, 0);
    this.playerRig.group.visible = true;
    applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
    this.playerRig.weaponMount.visible = false;
    this.fpWeaponAnchor.visible = false;
    this.aimReticleMesh.visible = false;
    this.sniperLaserLine.visible = false;
    this.sniperLaserDot.visible = false;
    this.syncPlayerScale();
    this.buildWorldMap(1);
    this.spawnInitialActors(false);
    this.callbacks.onPhaseBanner(null);
    this.callbacks.onChatBubblesUpdate?.([]);
    this.emitHudSnapshot();
  }

  private getPlayerRadiusFor(phase: GamePhase, meters: number): number {
    if (this.gameMode === 'multiplayer') {
      return Math.min(11.5, 1.65 + Math.min(200, Math.max(0.5, meters)) * 0.05);
    }
    if (phase >= 7) return Math.min(12.5, 8.8 + (phase - 6) * 0.25);
    if (phase === 6) return 8.8;
    if (phase === 5) return 8.0;
    if (phase === 4) return 7.4;
    if (phase === 3) return 7.0;
    if (phase === 2) return 3.8;
    return Math.min(18.0, 1.5 + meters * 0.14);
  }

  private getPlayerVisualScaleFor(phase: GamePhase, meters: number): number {
    if (this.gameMode === 'multiplayer') {
      return Math.min(5.5, 0.92 + Math.min(200, Math.max(0, meters - 1.0)) * 0.024);
    }
    if (phase >= 7) return Math.min(6.4, 4.7 + (phase - 6) * 0.12);
    if (phase === 6) return 4.7;
    if (phase === 5) return 4.3;
    if (phase === 4) return 4.0;
    if (phase === 3) return 3.8;
    if (phase === 2) return 2.2;
    return Math.min(8.2, 0.88 + (meters - 1.0) * 0.065);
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
    this.playerLight.distance = 42 + s * 11;
  }

  private findFreeSpawnPos(minDistFromPlayer: number): { x: number; z: number } {
    for (let t = 0; t < 28; t++) {
      let x: number;
      let z: number;
      if (t < 16) {
        const ang = Math.random() * Math.PI * 2;
        const dist = minDistFromPlayer + 8 + Math.random() * 145;
        x = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, this.player.x + Math.cos(ang) * dist));
        z = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, this.player.z + Math.sin(ang) * dist));
      } else {
        x = (Math.random() - 0.5) * (HALF_WORLD * 1.85);
        z = (Math.random() - 0.5) * (HALF_WORLD * 1.85);
      }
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

  private spawnSponge(swarmScale = false, forcedKind?: SpongeEntity['kind']): void {
    const pos = this.findFreeSpawnPos(swarmScale ? 32 : 24);
    const roll = Math.random();
    const kind: SpongeEntity['kind'] =
      forcedKind ?? (roll < 0.56 ? 'sponge' : roll < 0.8 ? 'mushroom_imp' : 'wolf');

    const mesh =
      kind === 'wolf'
        ? createForestWolfRig(this.shadowTex)
        : kind === 'mushroom_imp'
          ? createMushroomImpRig(this.shadowTex)
          : createSpongeRig(this.spongeTex, this.shadowTex);
    if (swarmScale) {
      mesh.scale.setScalar(2.65);
    }
    mesh.position.set(pos.x, 0, pos.z);
    this.actorsGroup.add(mesh);

    const ent: SpongeEntity = {
      x: pos.x,
      z: pos.z,
      vx: (Math.random() - 0.5) * (swarmScale ? 16 : 8),
      vz: (Math.random() - 0.5) * (swarmScale ? 16 : 8),
      kind,
      radius: swarmScale ? 3.5 : kind === 'wolf' ? 1.5 : 1.35,
      wanderTimer: 1 + Math.random() * 2,
      panicked: false,
      animPhase: Math.random() * Math.PI * 2,
      mesh,
    };
    this.sponges.push(ent);
    const activeKey = this.getActiveEnemyVisualKey();
    if (activeKey) {
      this.applyEventVisualToSponge(ent, activeKey, getEnemyEventStyle(activeKey));
    }
  }

  private spawnHunter(armedSquad: boolean, forcedType?: HunterType): void {
    const pos = this.findFreeSpawnPos(34);
    const roll = Math.random();
    let type: HunterType = forcedType ?? 'police';
    if (!forcedType) {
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

    const hunterEnt: HunterEntity = {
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
    };
    this.hunters.push(hunterEnt);
    const activeKey = this.getActiveEnemyVisualKey();
    if (activeKey) {
      this.applyEventVisualToHunter(hunterEnt, activeKey, getEnemyEventStyle(activeKey));
    }
  }

  private spawnCityVehicle(forcedType?: VehicleEntity['type']): void {
    const roll = Math.random();
    const type: VehicleEntity['type'] =
      forcedType ?? (roll < 0.3 ? 'tank' : roll < 0.58 ? 'jet' : roll < 0.8 ? 'attack_heli' : 'mecha');

    const ringAng = Math.random() * Math.PI * 2;
    const ringDist = 88 + Math.random() * 68;
    const x = Math.max(-HALF_WORLD + 14, Math.min(HALF_WORLD - 14, this.player.x + Math.cos(ringAng) * ringDist));
    const z = Math.max(-HALF_WORLD + 14, Math.min(HALF_WORLD - 14, this.player.z + Math.sin(ringAng) * ringDist));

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

    const startY = type === 'jet' ? 14 : type === 'attack_heli' ? 11 : 0;
    group.position.set(x, startY, z);
    group.scale.setScalar(1.75);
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

    const vehEnt: VehicleEntity = {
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
    };
    this.vehicles.push(vehEnt);
    const activeKey = this.getActiveEnemyVisualKey();
    if (activeKey) {
      this.applyEventVisualToVehicle(vehEnt, activeKey, getEnemyEventStyle(activeKey));
    }
  }

  private spawnLootDrop(fx?: number, fz?: number, forcedId?: ItemId, netId?: string): void {
    const regularPool: ItemId[] = ['medkit', 'burger', 'ammo_crate', 'relic_fang', 'relic_crown'];
    const kratosUpgradePool: KratosUpgradeItemId[] = [
      'chama_congelada',
      'chama_caos',
      'vento_draupnir',
      'essencia_olimpo',
    ];
    let itemId = forcedId;
    if (!itemId) {
      if (this.ownerUnlocked && Math.random() < 0.34) {
        itemId = kratosUpgradePool[Math.floor(Math.random() * kratosUpgradePool.length)];
      } else {
        itemId = regularPool[Math.floor(Math.random() * regularPool.length)];
      }
    }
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

  private syncServerBoss(sb: NetBossState | null): void {
    if (!sb) {
      if (this.boss && this.boss.netId) {
        this.actorsGroup.remove(this.boss.mesh);
        this.boss = null;
        this.emitHudSnapshot();
      }
      return;
    }
    if (!this.boss || this.boss.netId !== sb.id) {
      this.spawnBoss({
        tier: 'mp_boss',
        bossKind: sb.bossKind,
        isExuBolinha: sb.isExuBolinha,
        isLakersCrow: sb.isLakersCrow,
        phaseAccentHex: sb.phaseAccentHex,
        name: sb.name,
        hp: sb.maxHp,
        radius: sb.radius,
        speed: 18,
        colorHex: sb.colorHex,
        initialX: sb.x,
        initialZ: sb.z,
      });
      if (this.boss) {
        this.boss.netId = sb.id;
      }
    }
    if (this.boss) {
      this.boss.hp = sb.hp;
      this.boss.maxHp = sb.maxHp;
      this.boss.netTargetX = sb.x;
      this.boss.netTargetZ = sb.z;
      this.boss.netTargetRot = sb.facingAngle;
      if (sb.chargeActive) {
        this.boss.chargeTimer = Math.max(this.boss.chargeTimer, 0.35);
      }
    }
  }

  public spawnBoss(customConfig?: {
    tier: string;
    bossKind?: BossVisualKind;
    isExuBolinha?: boolean;
    isLakersCrow?: boolean;
    isMagmaTitan?: boolean;
    isCosmicEmperor?: boolean;
    phaseAccentHex?: number;
    name: string;
    hp: number;
    radius: number;
    speed: number;
    colorHex: number;
    rewardMeters?: number;
    initialX?: number;
    initialZ?: number;
  }): void {
    if (this.boss) {
      this.actorsGroup.remove(this.boss.mesh);
      this.boss = null;
    }
    this.bossSpawned = true;

    const cfg = customConfig ?? {
      tier: 'p2_boss2',
      bossKind: 'exu_bolinha' as BossVisualKind,
      isExuBolinha: true,
      name: 'CHEFÃO FINAL: EXU BOLINHA',
      hp: 3400,
      radius: 9.5,
      speed: 17,
      colorHex: 0x0c0c0e,
      rewardMeters: 0,
    };

    const kind: BossVisualKind =
      cfg.bossKind ??
      (cfg.isExuBolinha
        ? 'exu_bolinha'
        : cfg.isMagmaTitan
          ? 'magma_titan'
          : cfg.isCosmicEmperor
            ? 'cosmic_emperor'
            : cfg.isLakersCrow
              ? 'lakers_crow'
              : typeof cfg.phaseAccentHex === 'number'
                ? 'cosmic_emperor'
                : 'lakers_crow');

    const bx =
      typeof customConfig?.initialX === 'number'
        ? customConfig.initialX
        : Math.max(-HALF_WORLD + 20, Math.min(HALF_WORLD - 20, this.player.x + 44));
    const bz = typeof customConfig?.initialZ === 'number' ? customConfig.initialZ : this.player.z;

    const skinId = BOSS_KIND_TO_SKIN_ID[kind] ?? 'papa_pau';
    const rig = createPapaPauRig(this.shadowTex, {
      skinBump: this.skinBumpTex,
      fabricBump: this.fabricBumpTex,
      metalBump: this.brushedMetalBumpTex,
      jerseyTex: this.jerseyTex,
    });
    applySkinToPapaPauRig(rig, skinId);
    rig.weaponMount.visible = false;

    const bossScale = Math.max(2.35, cfg.radius / 2.9);
    rig.group.position.set(bx, 0, bz);
    rig.group.scale.setScalar(bossScale);

    const auraColor = cfg.phaseAccentHex ?? cfg.colorHex;
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.25, 36),
      new THREE.MeshBasicMaterial({
        color: auraColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    rig.group.add(auraRing);
    this.actorsGroup.add(rig.group);

    this.boss = {
      x: bx,
      z: bz,
      vx: 0,
      vz: 0,
      tier: cfg.tier,
      bossKind: kind,
      isExuBolinha: kind === 'exu_bolinha',
      isLakersCrow: kind === 'lakers_crow',
      name: cfg.name,
      radius: cfg.radius,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.speed,
      rewardMeters: cfg.rewardMeters ?? 0,
      attackTimer:
        kind === 'cosmic_emperor'
          ? 1.25
          : kind === 'zeus'
            ? 1.05
            : kind === 'lakers_crow'
              ? 1.9
              : 1.5,
      chargeTimer: 0,
      animPhase: 0,
      hitFlash: 0,
      mesh: rig.group,
      rig,
      auraRing,
      haloGroup: rig.stormHaloGroup,
      flashMat: rig.skinControls.skinMat,
      baseColorHex: rig.skinControls.baseSkinHex,
    };

    const activeKey = this.getActiveEnemyVisualKey();
    if (activeKey && this.boss) {
      this.applyEventVisualToBoss(this.boss, activeKey, getEnemyEventStyle(activeKey));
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

  private isKratosActive(): boolean {
    return this.ownerUnlocked && isKratosSkin(this.currentSkinId);
  }

  private isWeaponsUnlocked(): boolean {
    return this.gameMode === 'multiplayer' || this.phase >= 2 || this.soloWeaponsPhase1 || this.isKratosActive();
  }

  private tryUnlockNextPhase(): void {
    if (this.gameMode === 'multiplayer' || this.boss) return;

    if (this.phase === 1) {
      if (this.player.meters < 100.0) return;
      if (!this.bossDefeated && !this.defeatedPhase1Bosses[75]) {
        if (!this.spawnedPhase1Bosses[75]) {
          this.spawnedPhase1Bosses[25] = true;
          this.spawnedPhase1Bosses[50] = true;
          this.spawnedPhase1Bosses[75] = true;
          this.spawnBoss({
            tier: 'p1_boss_75',
            bossKind: 'forest_alpha',
            name: 'CAÇADOR ALFA DA FLORESTA (75m · 3/3)',
            hp: 820 + 75 * 18,
            radius: 7.5 + 3 * 1.1,
            speed: 14 + 3 * 1.0,
            colorHex: 0x34d399,
            rewardMeters: 7.0,
          });
        }
        return;
      }
      this.offerNextPhase(2);
      return;
    }

    if (this.phase === 2) {
      if (this.player.kills < this.player.phase2Goal) return;
      if (!this.bossDefeated) {
        if (!this.bossSpawned && !this.boss) {
          this.phase2BossStage = 1;
          this.spawnPhaseBoss(2);
        }
        return;
      }
      this.offerNextPhase(3);
      return;
    }

    if (this.phase >= 3 && this.phase < 20) {
      const meta = PHASE_META[this.phase];
      if (this.phaseProgress < meta.goal) return;
      if (!this.bossDefeated) {
        if (!this.bossSpawned && !this.boss) {
          this.spawnPhaseBoss(this.phase);
        }
        return;
      }
      this.offerNextPhase((this.phase + 1) as GamePhase);
    }
  }

  private offerNextPhase(nextPhase: GamePhase): void {
    if (this.gameMode === 'multiplayer') return;
    if (this.unlockedNextPhase === nextPhase || this.phase >= nextPhase) return;
    this.unlockedNextPhase = nextPhase;
    this.sound.playMilestone();
    this.triggerHaptic(35);
    if (this.graphicsSettings.autoAdvancePhase) {
      this.advanceToUnlockedPhase();
      return;
    }
    this.phasePromptOpen = true;
    this.addFloatingText(
      this.player.x,
      11,
      this.player.z,
      `FASE ${nextPhase}: ${PHASE_META[nextPhase].title.toUpperCase()} LIBERADA!`,
      '#34d399',
    );
    this.emitHudSnapshot();
  }

  public advanceToUnlockedPhase(): void {
    if (this.gameMode === 'multiplayer') return;
    const next = this.unlockedNextPhase;
    if (!next) return;
    this.unlockedNextPhase = null;
    this.phasePromptOpen = false;
    this.jumpToPhase(next, true);
  }

  public dismissPhasePrompt(): void {
    this.phasePromptOpen = false;
    this.emitHudSnapshot();
  }

  public openPhasePrompt(): void {
    if (this.gameMode === 'multiplayer' || !this.unlockedNextPhase) return;
    this.phasePromptOpen = true;
    this.emitHudSnapshot();
  }

  private ensureSoloPlayingFromMenu(): void {
    if (this.gameMode === 'solo' && this.status !== 'PLAYING') {
      this.status = 'PLAYING';
      this.netError = null;
      this.playerRig.group.visible = true;
      const armed = this.isWeaponsUnlocked();
      this.playerRig.weaponMount.visible = armed;
      this.aimReticleMesh.visible = armed;
      this.updateWeaponVisual();
      this.syncPlayerScale();
    }
  }

  public jumpToPhase(targetPhase: GamePhase, _skipNetSend = false): void {
    if (this.gameMode === 'multiplayer') return;
    if (!_skipNetSend && !this.ownerUnlocked) return;
    if (!_skipNetSend) {
      this.adminUsedThisRun = true;
      this.ensureSoloPlayingFromMenu();
    }
    if (targetPhase === 2) {
      this.startPhase2();
      return;
    }
    if (targetPhase === 3) {
      this.startPhase3();
      return;
    }
    if (targetPhase === 4) {
      this.startPhase4();
      return;
    }
    if (targetPhase === 5) {
      this.startPhase5();
      return;
    }
    if (targetPhase === 6) {
      this.startPhase6();
      return;
    }
    if (targetPhase === 1) {
      this.clearBossTimers();
      this.phase = 1;
      this.unlockedNextPhase = null;
      this.phasePromptOpen = false;
      this.player.meters = 1.0;
      this.bossSpawned = false;
      this.bossDefeated = false;
      this.spawnedPhase1Bosses = {};
      this.defeatedPhase1Bosses = {};
      this.phase2BossStage = 0;
      this.phaseProgress = 0;
      this.demolishedCount = 0;
      this.buildWorldMap(1);
      this.spawnInitialActors(false);
      const armed = this.isWeaponsUnlocked();
      this.playerRig.weaponMount.visible = armed;
      this.aimReticleMesh.visible = armed;
      this.updateWeaponVisual();
      this.syncPlayerScale();
      this.emitHudSnapshot();
      return;
    }

    this.enterObjectivePhase(targetPhase);
  }

  private setupPhaseEntities(targetPhase: GamePhase): void {
    const isMp = this.gameMode === 'multiplayer';
    const meta = PHASE_META[targetPhase];
    this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
    this.hunters.forEach((h) => this.actorsGroup.remove(h.mesh));
    this.sponges = [];
    this.hunters = [];

    if (meta.objectiveMode === 'demolish') {
      const vehCount = isMp ? 10 : 18;
      for (let i = 0; i < vehCount; i++) this.spawnCityVehicle();
    } else if (meta.objectiveMode === 'hunt_fleet') {
      const vehCount = isMp ? 14 : 24;
      const guardCount = isMp ? 7 : 12;
      for (let i = 0; i < vehCount; i++) this.spawnCityVehicle();
      for (let i = 0; i < guardCount; i++) this.spawnHunter(true);
    } else if (meta.objectiveMode === 'devour_swarm') {
      const swarmCount = isMp ? 26 : 44;
      const guardCount = isMp ? 5 : 8;
      const vehCount = isMp ? 4 : 6;
      for (let i = 0; i < swarmCount; i++) this.spawnSponge(true);
      for (let i = 0; i < guardCount; i++) this.spawnHunter(true);
      for (let i = 0; i < vehCount; i++) this.spawnCityVehicle();
    } else if (meta.objectiveMode === 'survival_waves') {
      const guardCount = isMp ? 14 : 22;
      const vehCount = isMp ? 9 : 15;
      for (let i = 0; i < guardCount; i++) this.spawnHunter(true);
      for (let i = 0; i < vehCount; i++) this.spawnCityVehicle();
    } else if (meta.objectiveMode === 'boss_rush') {
      const escortVeh = isMp ? 4 : 8;
      const escortGuards = isMp ? 4 : 6;
      for (let i = 0; i < escortVeh; i++) this.spawnCityVehicle();
      for (let i = 0; i < escortGuards; i++) this.spawnHunter(true);
      this.spawnPhaseBoss(targetPhase);
    }
  }

  private enterObjectivePhase(targetPhase: GamePhase): void {
    const meta = PHASE_META[targetPhase];
    this.clearBossTimers();
    this.phase = targetPhase;
    this.unlockedNextPhase = null;
    this.phasePromptOpen = false;
    this.player.meters = meta.meters;
    this.player.hp = this.player.maxHp;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.phase2BossStage = 0;
    this.phase3Transitioning = false;
    this.furyMultiplier = Number(Math.max(1.0, 1 + Math.max(0, targetPhase - 3) * 0.4).toFixed(2));
    this.demolishedCount = 0;
    this.phaseProgress = 0;

    this.buildWorldMap(targetPhase, this.gameMode === 'multiplayer' ? this.netWorldSeed : undefined);
    this.spawnInitialActors(this.gameMode === 'multiplayer');
    this.setupPhaseEntities(targetPhase);

    this.playerRig.weaponMount.visible = true;
    this.updateWeaponVisual();
    this.aimReticleMesh.visible = true;
    this.syncPlayerScale();

    this.sound.playMilestone();
    this.screenShake = Math.min(3.2, 2.2 + targetPhase * 0.08);
    this.showBanner(
      `FASE ${targetPhase}: ${meta.title.toUpperCase()} (${meta.metersLabel})!`,
      meta.subtitle,
      targetPhase,
      4300,
    );
    this.emitHudSnapshot();
  }

  private spawnPhaseBoss(targetPhase: GamePhase): void {
    const meta = PHASE_META[targetPhase];
    if (targetPhase === 1) {
      this.spawnBoss({
        tier: 'p1_boss_manual',
        bossKind: 'forest_alpha',
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 1500,
        radius: 8.8,
        speed: 15.5,
        colorHex: 0x34d399,
        rewardMeters: 7.0,
      });
      return;
    }
    if (targetPhase === 2) {
      this.spawnBoss({
        tier: 'p2_general',
        bossKind: 'general',
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 2800,
        radius: 9.2,
        speed: 16.5,
        colorHex: 0xfacc15,
      });
      return;
    }
    if (targetPhase === 3) {
      this.spawnBoss({
        tier: 'p3_boss',
        bossKind: 'kaiju',
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 4000,
        radius: 10.6,
        speed: 18,
        colorHex: 0xc084fc,
      });
      return;
    }
    if (targetPhase === 4) {
      this.spawnBoss({
        tier: 'p4_boss',
        bossKind: 'el_rubio',
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 5000,
        radius: 10.2,
        speed: 18.5,
        colorHex: 0x38bdf8,
      });
      return;
    }
    if (targetPhase === 5) {
      this.spawnBoss({
        tier: 'p5_boss',
        bossKind: 'magma_titan',
        isMagmaTitan: true,
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 6200,
        radius: 12.0,
        speed: 19,
        colorHex: 0xf97316,
      });
      return;
    }
    if (targetPhase === 6) {
      this.spawnBoss({
        tier: 'p6_boss',
        bossKind: 'cosmic_emperor',
        isCosmicEmperor: true,
        name: `CHEFÃO: ${meta.bossName.toUpperCase()}`,
        hp: 9500,
        radius: 13.5,
        speed: 22,
        colorHex: 0x22d3ee,
      });
      return;
    }
    if (targetPhase === 20) {
      this.spawnBoss({
        tier: 'p20_boss',
        bossKind: 'zeus',
        name: `CHEFÃO FINAL: ${meta.bossName.toUpperCase()}`,
        hp: 50000,
        radius: 18.0,
        speed: 28,
        colorHex: 0xfef08a,
      });
      return;
    }
    const cfg = PHASE_BIOMES[targetPhase] ?? PHASE_BIOMES[20];
    const hp = Math.round(9000 + (targetPhase - 6) * 2800);
    this.spawnBoss({
      tier: `p${targetPhase}_boss`,
      bossKind: meta.bossKind,
      phaseAccentHex: cfg.accentHex,
      name: `CHEFÃO F${targetPhase}: ${meta.bossName.toUpperCase()}`,
      hp,
      radius: Math.min(18, 12 + (targetPhase - 6) * 0.45),
      speed: Math.min(28, 20 + (targetPhase - 6) * 0.55),
      colorHex: cfg.accentHex,
    });
  }

  public startPhase2(): void {
    if (this.gameMode === 'multiplayer' || this.phase === 2) return;
    this.clearBossTimers();
    this.phase = 2;
    this.unlockedNextPhase = null;
    this.phasePromptOpen = false;
    this.player.meters = 100.0;
    this.player.hp = this.player.maxHp;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.phase2BossStage = 0;

    this.buildWorldMap(2);
    this.spawnInitialActors(false);
    this.sponges.forEach((s) => this.actorsGroup.remove(s.mesh));
    this.sponges = [];
    for (let i = 0; i < 22; i++) this.spawnHunter(true);

    this.playerRig.weaponMount.visible = true;
    this.updateWeaponVisual();
    this.aimReticleMesh.visible = true;
    this.syncPlayerScale();

    this.sound.playMilestone();
    this.screenShake = 1.8;
    this.showBanner(
      'FASE 2: EXTERMINADOR!',
      '59 ARMAS LIBERADAS! USE A RODA DE ARMAS (TAB / BOTÃO) E OS 10 PODERES!',
      2,
      3600,
    );
    this.emitHudSnapshot();
  }

  public startPhase3(): void {
    if (this.gameMode === 'multiplayer' || this.phase === 3) return;
    this.enterObjectivePhase(3);
  }

  public startPhase4(): void {
    if (this.gameMode === 'multiplayer' || this.phase === 4) return;
    this.enterObjectivePhase(4);
  }

  public startPhase5(): void {
    if (this.gameMode === 'multiplayer' || this.phase === 5) return;
    this.enterObjectivePhase(5);
  }

  public startPhase6(): void {
    if (this.gameMode === 'multiplayer' || this.phase === 6) return;
    this.enterObjectivePhase(6);
  }

  public setAdminUnlocked(unlocked: boolean): void {
    this.adminUnlocked = unlocked;
    this.emitHudSnapshot();
  }

  public setAuthToken(token: string): void {
    this.net.setAuthToken(token);
  }

  public clearNetError(): void {
    if (this.netError !== null) {
      this.netError = null;
      this.emitHudSnapshot();
    }
  }

  public setAdminKey(key: string): void {
    this.adminKey = key;
  }

  public setOwnerUnlocked(unlocked: boolean): void {
    this.ownerUnlocked = unlocked;
    if (unlocked) {
      if (this.pendingOwnerSkinId && isKratosSkin(this.pendingOwnerSkinId)) {
        this.currentSkinId = this.pendingOwnerSkinId;
        this.pendingOwnerSkinId = null;
        applySkinToPapaPauRig(this.playerRig, this.currentSkinId, this.customSkinConfig);
      }
    } else {
      this.pendingOwnerSkinId = null;
      if (isKratosSkin(this.currentSkinId)) {
        this.currentSkinId = 'papa_pau';
        applySkinToPapaPauRig(this.playerRig, 'papa_pau', this.customSkinConfig);
      }
      if (!this.lentAdminMinigun && WEAPONS[this.player.weaponIndex]?.adminOnly) {
        this.player.weaponIndex = HEAVY_FALLBACK_WEAPON_INDEX;
      }
    }
    this.updateWeaponVisual();
    this.syncCameraVisibility();
    this.emitHudSnapshot();
  }

  public setOwnerKey(key: string): void {
    this.ownerKey = key;
  }

  public setAdminSize(meters: number): void {
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    const maxCap = this.ownerUnlocked ? 500000 : this.gameMode === 'multiplayer' ? 150 : 80;
    const clamped = Math.max(0.5, Math.min(maxCap, meters));
    if (this.gameMode === 'multiplayer') {
      this.netError = null;
      if (!this.netConnected) {
        this.netError = 'Conecte-se à sala multiplayer primeiro.';
        this.emitHudSnapshot();
        return;
      }
      this.net.sendAdminAction(this.adminKey, { action: 'set_size', meters: clamped }, this.ownerKey);
      return;
    }
    if (this.ownerUnlocked) {
      let target: GamePhase = 1;
      for (let p = 20 as GamePhase; p >= 2; p = (p - 1) as GamePhase) {
        if (clamped >= PHASE_META[p].meters) {
          target = p;
          break;
        }
      }
      if (target >= 2) {
        this.jumpToPhase(target, true);
        this.player.meters = clamped;
        this.syncPlayerScale();
        this.emitHudSnapshot();
        return;
      }
      if (this.phase !== 1) {
        this.jumpToPhase(1, true);
      }
    }
    this.player.meters = clamped;
    this.syncPlayerScale();
    this.sound.playMilestone();
    this.screenShake = 1.0;
    this.addFloatingText(this.player.x, 8, this.player.z, `TAMANHO: ${clamped.toFixed(1)}m!`, '#fde047');
    this.emitHudSnapshot();
  }

  public equipAdminMinigun(): void {
    if (!this.ownerUnlocked) {
      this.sound.playHit();
      this.addFloatingText(this.player.x, 8, this.player.z, 'EXCLUSIVO PARA DONOS (OWNER)!', '#f87171');
      return;
    }
    this.adminUsedThisRun = true;
    if (this.gameMode === 'solo' && !this.isWeaponsUnlocked()) {
      this.soloWeaponsPhase1 = true;
    }
    const adminWeaponIdx = WEAPONS.findIndex((w) => w.adminOnly);
    this.player.weaponIndex = adminWeaponIdx >= 0 ? adminWeaponIdx : WEAPONS.length - 1;
    this.playerRig.weaponMount.visible = true;
    this.aimReticleMesh.visible = true;
    this.updateWeaponVisual();
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 9, this.player.z, 'MINIGUN OWNER EQUIPADA!', '#facc15');
    this.emitHudSnapshot();
  }

  public adminResetCooldowns(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    Object.values(this.player.skills).forEach((s) => {
      s.cd = 0;
    });
    this.player.dashCooldown = 0;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, 'COOLDOWNS ZERADOS!', '#22d3ee');
    this.emitHudSnapshot();
  }

  public setSkillsAllUnlocked(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.skillsAllUnlocked = enabled;
    this.sound.playMilestone();
    this.addFloatingText(
      this.player.x,
      8,
      this.player.z,
      enabled ? '10 HABILIDADES LIBERADAS!' : 'DESBLOQUEIO NORMAL',
      '#a855f7',
    );
    this.emitHudSnapshot();
  }

  public setSuperDamage(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.superDamage = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'SUPER DANO 5X ON!' : 'DANO NORMAL', '#f97316');
    this.emitHudSnapshot();
  }

  public setMegaMagnet(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.megaMagnet = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'ÍMÃ GLOBAL INFINITO!' : 'ÍMÃ NORMAL', '#a78bfa');
    this.emitHudSnapshot();
  }

  public setInfiniteFury(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.infiniteFury = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'FÚRIA INFINITA!' : 'FÚRIA NORMAL', '#ef4444');
    this.emitHudSnapshot();
  }

  public setInfiniteShield(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.infiniteShield = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'ESCUDO INFINITO!' : 'ESCUDO NORMAL', '#38bdf8');
    this.emitHudSnapshot();
  }

  public adminDemolishAll(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    for (const b of this.buildings) {
      if (!b.demolished) this.demolishBuilding(b);
    }
    this.sound.playMilestone();
    this.screenShake = 2.6;
    this.addFloatingText(this.player.x, 9, this.player.z, 'DEMOLIÇÃO TOTAL!', '#facc15');
    this.emitHudSnapshot();
  }

  public adminMeteorShower(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18;
      const dist = 22 + (i % 3) * 24;
      const mx = Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.player.x + Math.cos(ang) * dist));
      const mz = Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.player.z + Math.sin(ang) * dist));
      this.createParticles(mx, 4, mz, 0xf97316, 16, 26);
      this.spawnProjectile(
        this.playerBullets,
        mx,
        3.2,
        mz,
        Math.cos(ang) * 42,
        0,
        Math.sin(ang) * 42,
        420,
        0xf97316,
        true,
        1.1,
        1.2,
      );
    }
    this.sound.playSkill('supernova');
    this.screenShake = 2.4;
    this.addFloatingText(this.player.x, 10, this.player.z, 'CHUVA DE METEOROS!', '#fb923c');
    this.emitHudSnapshot();
  }

  public adminFreezeEnemies(): void {
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    this.freezeEnemiesTimer = this.ownerUnlocked ? 20.0 : 3.0;
    this.clearBullets(this.enemyBullets);
    this.sound.playSkill('emp');
    this.addFloatingText(this.player.x, 9, this.player.z, `INIMIGOS CONGELADOS ${this.freezeEnemiesTimer}s!`, '#67e8f9');
    this.emitHudSnapshot();
  }

  public adminSpawnPhaseBoss(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.spawnPhaseBoss(this.phase);
  }

  public adminDoubleSize(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.setAdminSize(Math.min(500000, Math.max(2, this.player.meters * 2)));
  }

  public adminTitanHp(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.player.maxHp = 100000;
    this.player.hp = 100000;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 9, this.player.z, '100.000 HP TITÃ!', '#34d399');
    this.emitHudSnapshot();
  }

  public setGodMode(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.adminGodMode = enabled;
    if (enabled) {
      this.player.hp = this.player.maxHp;
      this.addFloatingText(this.player.x, 8, this.player.z, 'MODO DEUS ATIVADO!', '#34d399');
    }
    if (this.gameMode === 'multiplayer') {
      this.net.sendAdminAction(this.adminKey, { action: 'toggle_god', enabled }, this.ownerKey);
    }
    this.emitHudSnapshot();
  }

  public setAdminSpeedBoost(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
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
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    this.player.hp = this.player.maxHp;
    if (this.ownerUnlocked) {
      Object.values(this.player.skills).forEach((s) => {
        s.cd = 0;
      });
    }
    if (this.gameMode === 'multiplayer') {
      this.net.sendAdminAction(this.adminKey, { action: 'heal' }, this.ownerKey);
    }
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, 'VIDA RESTAURADA!', '#34d399');
    this.emitHudSnapshot();
  }

  public adminGiveAllItems(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.addItemToInventory('medkit', 2);
    this.addItemToInventory('burger', 2);
    this.addItemToInventory('ammo_crate', 2);
    this.addItemToInventory('relic_fang', 1);
    this.addItemToInventory('relic_crown', 1);
    this.addItemToInventory('chama_congelada', 3);
    this.addItemToInventory('chama_caos', 3);
    this.addItemToInventory('vento_draupnir', 3);
    this.addItemToInventory('essencia_olimpo', 3);
    if (!this.equippedRelic) {
      this.equippedRelic = 'relic_crown';
    }
    this.sound.playMilestone();
    this.createParticles(this.player.x, 2.5, this.player.z, 0xfbbf24, 20, 18);
    this.addFloatingText(this.player.x, 8, this.player.z, 'KIT COMPLETO + FORJA KRATOS!', '#fbbf24');
    this.emitHudSnapshot();
  }

  public adminClearEnemies(): void {
    if (!this.ownerUnlocked) return;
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
    this.netError = null;
    if (!this.netConnected) {
      this.netError = 'Sem conexão com a sala multiplayer.';
      this.emitHudSnapshot();
      return;
    }
    this.net.sendAdminAction(this.adminKey, action, this.ownerKey);
  }

  public runMpPanelAction(role: PanelRole, actionId: string, targetId?: string): void {
    if (this.gameMode !== 'multiplayer') return;
    if (role === 'owner' && !this.ownerUnlocked) {
      this.netError = 'Apenas Owners autenticados podem usar funções Owner.';
      this.sound.playHit();
      this.emitHudSnapshot();
      return;
    }
    const freeAdmin = this.netFreeAdminActive || this.netFreeAdminEndsAt > Date.now();
    if (role === 'admin' && !this.adminUnlocked && !this.ownerUnlocked && !freeAdmin) {
      this.netError = 'Ative sua conta Admin ou Owner antes de usar este painel.';
      this.sound.playHit();
      this.emitHudSnapshot();
      return;
    }
    this.adminUsedThisRun = true;
    this.netError = null;

    // Local-only atmosphere & camera preferences in MP
    if (actionId === 'adm_m_sky_night') { this.applySkyTheme('night'); return; }
    if (actionId === 'adm_m_sky_sunset') { this.applySkyTheme('sunset'); return; }
    if (actionId === 'adm_m_sky_arctic') { this.applySkyTheme('arctic'); return; }
    if (actionId === 'adm_m_sky_neon') { this.applySkyTheme('neon'); return; }
    if (actionId === 'adm_m_sky_emerald') { this.applySkyTheme('emerald'); return; }
    if (actionId === 'adm_m_sky_blood') { this.applySkyTheme('blood'); return; }
    if (actionId === 'adm_m_cam_chase') { this.setCameraMode('gta_medium'); return; }
    if (actionId === 'adm_m_cam_fps') { this.setCameraMode('first_person'); return; }
    if (actionId === 'adm_m_cam_tactical') { this.setCameraMode('fixed_top'); return; }
    if (actionId === 'adm_m_fog_dense') { this.setFogMode('dense'); return; }
    if (actionId === 'adm_m_fog_clear') { this.setFogMode('clear'); return; }

    if (!this.netConnected) {
      this.netError = 'Conexão multiplayer desconectada. Tente reconectar à sala.';
      this.emitHudSnapshot();
      return;
    }

    this.net.sendAdminAction(
      this.adminKey,
      {
        action: 'panel_action',
        role,
        actionId,
        targetId,
      },
      this.ownerKey,
    );
  }

  public triggerAdminAbuseEvent(eventId: string): void {
    if (!this.ownerUnlocked) {
      this.netError = 'Apenas Owners podem acionar o painel Admin Abuse.';
      this.sound.playHit();
      this.emitHudSnapshot();
      return;
    }
    if (this.gameMode === 'multiplayer') {
      if (!this.netConnected) {
        this.netError = 'Conexão multiplayer desconectada.';
        this.emitHudSnapshot();
        return;
      }
      this.netError = null;
      this.net.sendAdminAbuseEvent(eventId, this.adminKey, this.ownerKey);
      return;
    }
    // Solo local preview for Owners
    const ev = ADMIN_ABUSE_EVENTS.find((item) => item.id === eventId);
    if (!ev) return;
    if (eventId === 'ev_stop_events') {
      this.applyEventAtmosphere('night', 'none');
      this.showBanner('EVENTOS ENCERRADOS', 'Atmosfera padrão restaurada.', this.phase, 2500);
      return;
    }
    this.ensureSoloPlayingFromMenu();
    this.applyEventAtmosphere(ev.theme, ev.particleMode);
    this.sound.playMilestone();
    this.screenShake = Math.max(this.screenShake, 1.4);
    this.showBanner(`EVENTO: ${ev.name.toUpperCase()}`, ev.desc, this.phase, 3200);
    if (ev.id === 'ev_boss_lakers') this.runSoloPanelAction('owner', 'own_s_boss_crow');
    else if (ev.id === 'ev_boss_exu' || ev.id === 'ev_sexta_13') this.runSoloPanelAction('owner', 'own_s_boss_exu');
    else if (ev.id === 'ev_boss_kaiju') this.runSoloPanelAction('owner', 'own_s_boss_kaiju');
    else if (ev.id === 'ev_boss_exu_omega') this.runSoloPanelAction('owner', 'own_s_boss_exu_omega');
    else if (ev.id === 'ev_boss_zeus') this.runSoloPanelAction('owner', 'own_s_boss_zeus');
    else if (ev.id === 'ev_free_minigun') this.runSoloPanelAction('owner', 'own_s_minigun_admin');
    else if (ev.id === 'ev_war_sticky') this.equipWeaponById('bomba_adesiva', 'Bomba Adesiva C4');
    else if (ev.id === 'ev_war_granadas') this.equipWeaponById('granada_fragmentacao', 'Granada Fragmentada');
    else if (ev.id === 'ev_meteor_apocalypse') this.runSoloPanelAction('owner', 'own_s_meteor_storm');
    else if (ev.id === 'ev_nuke_party') this.runSoloPanelAction('owner', 'own_s_nuke_arena');
    else if (ev.id === 'ev_tema_grego') this.setGlobalTheme({ id: 'grecia_olimpo', name: 'Grécia Antiga & Olimpo', badge: 'OLIMPO', theme: 'grecia', particleMode: 'lightning', accent: '#fde047', activatedAt: Date.now(), byName: 'Owner' }, false);
    else if (ev.id === 'ev_tema_nordico') this.setGlobalTheme({ id: 'mitologia_nordica', name: 'Mitologia Nórdica & Valhalla', badge: 'VALHALLA', theme: 'nordico', particleMode: 'snow', accent: '#38bdf8', activatedAt: Date.now(), byName: 'Owner' }, false);
    else if (ev.id === 'ev_tema_roma') this.setGlobalTheme({ id: 'roma_imperio', name: 'Império Romano & Coliseu', badge: 'COLISEU', theme: 'roma', particleMode: 'fire', accent: '#ef4444', activatedAt: Date.now(), byName: 'Owner' }, false);
    else if (ev.id === 'ev_tema_steampunk') this.setGlobalTheme({ id: 'steampunk_vapor', name: 'Metrópole Steampunk', badge: 'STEAMPUNK', theme: 'steampunk', particleMode: 'lightning', accent: '#d97706', activatedAt: Date.now(), byName: 'Owner' }, false);
    else if (ev.id === 'ev_tema_atlantida') this.setGlobalTheme({ id: 'atlantida_abismo', name: 'Atlântida Submersa', badge: 'ATLÂNTIDA', theme: 'atlantida', particleMode: 'stars', accent: '#2dd4bf', activatedAt: Date.now(), byName: 'Owner' }, false);
    else if (ev.id === 'ev_tema_medieval') this.setGlobalTheme({ id: 'era_medieval', name: 'Reino Medieval & Dragões', badge: 'MEDIEVAL', theme: 'medieval', particleMode: 'fire', accent: '#f97316', activatedAt: Date.now(), byName: 'Owner' }, false);
  }

  public sendChatMessage(text: string): void {
    if (this.gameMode !== 'multiplayer') return;
    this.net.sendChat(text);
  }

  private getSoloDamageMult(): number {
    return (this.gameMode === 'solo' ? this.soloDamageMult : 1.0) * (this.superDamage ? 5 : 1);
  }

  private applySkyTheme(theme: 'night' | 'blood' | 'emerald' | 'sunset' | 'arctic' | 'neon'): void {
    this.applyEventAtmosphere(theme, 'none');
  }

  private applyEventAtmosphere(
    theme: AbuseEventTheme,
    particleMode: AbuseParticleMode = 'none',
    silent = false,
  ): void {
    const map: Record<AbuseEventTheme, { bg: number; fog: number; dens: number; sky: number; gnd: number; key: number; label: string }> = {
      night: { bg: 0x070d1b, fog: 0x070d1b, dens: 0.0046, sky: 0x60a5fa, gnd: 0x0f1f14, key: 0xc7d2fe, label: 'Noite Clássica' },
      blood: { bg: 0x24060b, fog: 0x2f0810, dens: 0.0038, sky: 0xf87171, gnd: 0x3b0712, key: 0xfca5a5, label: 'Lua Sangrenta' },
      emerald: { bg: 0x041d15, fog: 0x062c20, dens: 0.0034, sky: 0x34d399, gnd: 0x064e3b, key: 0xa7f3d0, label: 'Mata Mística' },
      sunset: { bg: 0x3b180e, fog: 0x4a2010, dens: 0.0026, sky: 0xfdba74, gnd: 0x451a03, key: 0xfde047, label: 'Crepúsculo' },
      arctic: { bg: 0x0b2239, fog: 0x163859, dens: 0.0028, sky: 0xbae6fd, gnd: 0x0c4a6e, key: 0xe0f2fe, label: 'Nevasca Ártica' },
      neon: { bg: 0x120628, fog: 0x1e093d, dens: 0.0028, sky: 0xe879f9, gnd: 0x2e1065, key: 0x38bdf8, label: 'Cyber Neon' },
      halloween: { bg: 0x1c0824, fog: 0x2c0e1c, dens: 0.0048, sky: 0xf97316, gnd: 0x2e1065, key: 0xfb923c, label: 'Halloween' },
      natal: { bg: 0x091d34, fog: 0x123254, dens: 0.0032, sky: 0xe0f2fe, gnd: 0x14532d, key: 0xfecaca, label: 'Natal Nevado' },
      ano_novo: { bg: 0x120e24, fog: 0x1f193d, dens: 0.0024, sky: 0xfde047, gnd: 0x312e81, key: 0xfef08a, label: 'Ano Novo' },
      pascoa: { bg: 0x1f142e, fog: 0x2e1c47, dens: 0.0022, sky: 0xf9a8d4, gnd: 0x065f46, key: 0xfde68a, label: 'Páscoa' },
      carnaval: { bg: 0x1e0836, fog: 0x2f0d54, dens: 0.0025, sky: 0xe879f9, gnd: 0x4c1d95, key: 0x22d3ee, label: 'Carnaval' },
      dia_mortos: { bg: 0x210529, fog: 0x3b0740, dens: 0.0036, sky: 0xc084fc, gnd: 0x4a044e, key: 0xfbbf24, label: 'Dia dos Mortos' },
      sao_joao: { bg: 0x261006, fog: 0x3b1a09, dens: 0.0030, sky: 0xfb923c, gnd: 0x431407, key: 0xfde047, label: 'São João' },
      toxic: { bg: 0x091804, fog: 0x132e08, dens: 0.0044, sky: 0xa3e635, gnd: 0x1a2e05, key: 0xd9f99d, label: 'Surto Tóxico' },
      cosmic: { bg: 0x05081f, fog: 0x0d1440, dens: 0.0024, sky: 0x818cf8, gnd: 0x1e1b4b, key: 0x38bdf8, label: 'Cosmos' },
      gold: { bg: 0x241903, fog: 0x3b2a06, dens: 0.0025, sky: 0xfef08a, gnd: 0x422006, key: 0xfde047, label: 'Ouro Supremo' },
      eclipse: { bg: 0x030308, fog: 0x090912, dens: 0.0062, sky: 0xef4444, gnd: 0x09090b, key: 0x991b1b, label: 'Eclipse Total' },
      independencia: { bg: 0x052e16, fog: 0x064e3b, dens: 0.0021, sky: 0xfde047, gnd: 0x14532d, key: 0xfef08a, label: 'Independência do Brasil' },
      copa: { bg: 0x041f12, fog: 0x064e3b, dens: 0.0022, sky: 0x86efac, gnd: 0x14532d, key: 0xfef9c3, label: 'Copa do Mundo' },
      dia_criancas: { bg: 0x172554, fog: 0x1e3a8a, dens: 0.0020, sky: 0x7dd3fc, gnd: 0x065f46, key: 0xfef08a, label: 'Dia das Crianças' },
      consciencia_negra: { bg: 0x211105, fog: 0x361c08, dens: 0.0027, sky: 0xfbbf24, gnd: 0x451a03, key: 0xfde68a, label: 'Consciência Negra' },
      proclamacao: { bg: 0x09193b, fog: 0x122b5c, dens: 0.0023, sky: 0x93c5fd, gnd: 0x1e3a8a, key: 0xfef08a, label: 'Proclamação da República' },
      verao_praia: { bg: 0x0369a1, fog: 0x38bdf8, dens: 0.0014, sky: 0xe0f2fe, gnd: 0xca8a04, key: 0xfef9c3, label: 'Verão Tropical' },
      sakura_primavera: { bg: 0x2b1238, fog: 0x4a1d5e, dens: 0.0023, sky: 0xfbcfe8, gnd: 0x3b0764, key: 0xf9a8d4, label: 'Primavera & Sakura' },
      era_dinossauros: { bg: 0x1a1409, fog: 0x2e210e, dens: 0.0028, sky: 0xfdba74, gnd: 0x14532d, key: 0xfde047, label: 'Era dos Dinossauros' },
      faroeste_sertanejo: { bg: 0x3d190b, fog: 0x5c2710, dens: 0.0022, sky: 0xfdba74, gnd: 0x7c2d12, key: 0xfef08a, label: 'Faroeste & Sertão' },
      piratas_cayo: { bg: 0x062436, fog: 0x0c3d59, dens: 0.0019, sky: 0x5eead4, gnd: 0x0f766e, key: 0xfef9c3, label: 'Invasão Pirata' },
      apocalipse_zumbi: { bg: 0x101c08, fog: 0x1b300c, dens: 0.0044, sky: 0xa3e635, gnd: 0x1a2e05, key: 0xd9f99d, label: 'Apocalipse Zumbi' },
      reino_doce: { bg: 0x2b0e26, fog: 0x45173c, dens: 0.0021, sky: 0xfbcfe8, gnd: 0x701a75, key: 0xfef08a, label: 'Reino Doce' },
      olimpiadas_ouro: { bg: 0x091938, fog: 0x112a5c, dens: 0.0020, sky: 0xfef08a, gnd: 0x7c2d12, key: 0xffffff, label: 'Olimpíadas da Arena' },
      invasao_alien: { bg: 0x080624, fog: 0x120d45, dens: 0.0026, sky: 0x4ade80, gnd: 0x1e1b4b, key: 0x86efac, label: 'Invasão Alienígena' },
      mundo_gelo: { bg: 0x09243d, fog: 0x144169, dens: 0.0024, sky: 0xe0f2fe, gnd: 0x0284c7, key: 0xf0f9ff, label: 'Era do Gelo Ártica' },
      samurai_dojo: { bg: 0x21060b, fog: 0x3b0b12, dens: 0.0029, sky: 0xfca5a5, gnd: 0x450a0a, key: 0xfde68a, label: 'Honra Samurai' },
      velho_egito: { bg: 0x2b1a07, fog: 0x472c0c, dens: 0.0022, sky: 0xfde047, gnd: 0x78350f, key: 0xfef08a, label: 'Império do Egito' },
      grecia: { bg: 0x0b1f3b, fog: 0x163868, dens: 0.0018, sky: 0xfef9c3, gnd: 0x1e3a5f, key: 0xfef08a, label: 'Grécia & Olimpo' },
      nordico: { bg: 0x081726, fog: 0x102a45, dens: 0.0024, sky: 0x7dd3fc, gnd: 0x1e293b, key: 0xbae6fd, label: 'Mitologia Nórdica' },
      roma: { bg: 0x260c0e, fog: 0x421518, dens: 0.0022, sky: 0xfde68a, gnd: 0x78350f, key: 0xfef08a, label: 'Império Romano' },
      steampunk: { bg: 0x1f1308, fog: 0x38220d, dens: 0.0026, sky: 0xfbbf24, gnd: 0x451a03, key: 0x22d3ee, label: 'Metrópole Steampunk' },
      atlantida: { bg: 0x031f26, fog: 0x063842, dens: 0.0023, sky: 0x5eead4, gnd: 0x042f2e, key: 0x99f6e4, label: 'Atlântida Submersa' },
      medieval: { bg: 0x16121d, fog: 0x292036, dens: 0.0025, sky: 0xfb923c, gnd: 0x334155, key: 0xfde68a, label: 'Reino Medieval' },
    };
    const t = map[theme] ?? map.night;
    this.currentEventTheme = theme;
    this.currentParticleMode = particleMode;
    this.scene.background = new THREE.Color(t.bg);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(t.fog);
    fog.density = t.dens;
    this.fogBaseDensity = t.dens;
    this.panelToggles.admFogDense = false;
    this.panelToggles.admFogClear = false;
    this.hemiLight.color.setHex(t.sky);
    this.hemiLight.groundColor.setHex(t.gnd);
    this.keyLight.color.setHex(t.key);
    this.rethemeAllEnemies();
    if (!silent) {
      this.sound.playMilestone();
      this.addFloatingText(this.player.x, 8, this.player.z, `CLIMA: ${t.label.toUpperCase()}!`, '#38bdf8');
    }
    this.emitHudSnapshot();
  }

  public setGlobalTheme(theme: ActiveGlobalThemeState | null, silent = true): void {
    const prevId = this.globalTheme?.id ?? null;
    const nextId = theme?.id ?? null;
    this.globalTheme = theme;
    if (prevId !== nextId) {
      this.syncGlobalThemeVisuals(silent);
      if (!silent) {
        if (theme) {
          this.sound.playMilestone();
          if (this.status === 'PLAYING') {
            this.screenShake = Math.max(this.screenShake, 1.1);
            this.showBanner(
              `EVENTO TEMÁTICO: ${theme.name.toUpperCase()}`,
              'O mapa foi transformado para todos os jogadores!',
              this.phase,
              3200,
            );
          }
        } else if (this.status === 'PLAYING') {
          this.showBanner(
            'EVENTO TEMÁTICO ENCERRADO',
            'O jogo foi restaurado ao visual padrão.',
            this.phase,
            2400,
          );
        }
      }
    }
    this.emitHudSnapshot();
  }

  private restoreBaseAtmosphere(): void {
    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const outerMat = this.outerGroundMesh.material as THREE.MeshStandardMaterial;
    const moonMat = this.moonMesh.material as THREE.MeshBasicMaterial;
    const ffMat = this.fireflyPoints.material as THREE.PointsMaterial;

    moonMat.color.setHex(0xe0f2fe);
    this.moonMesh.scale.setScalar(1);
    this.playerLight.color.setHex(0xa3e635);
    this.currentEventTheme = 'night';
    this.currentParticleMode = 'none';

    floorMat.emissive.setHex(0x000000);
    floorMat.emissiveMap = null;
    floorMat.emissiveIntensity = 0;
    outerMat.emissive.setHex(0x000000);
    outerMat.emissiveIntensity = 0;
    this.rethemeWorldObjects(null);
    this.rethemeAllEnemies();

    if (this.gameMode === 'multiplayer') {
      floorMat.map = this.forestFloorTex;
      floorMat.roughness = 0.85;
      floorMat.color.setHex(0xd8f3dc);
      floorMat.needsUpdate = true;
      outerMat.color.setHex(0x081016);
      this.scene.background = new THREE.Color(0x06101c);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x06101c);
      (this.scene.fog as THREE.FogExp2).density = 0.0024;
      this.hemiLight.color.setHex(0x7dd3fc);
      this.hemiLight.groundColor.setHex(0x12261a);
      this.keyLight.color.setHex(0xe0f2fe);
      this.rimLight.color.setHex(0x34d399);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0x34d399);
      ffMat.size = 0.95;
      this.fogBaseDensity = 0.0024;
      return;
    }

    const p = this.phase;
    outerMat.color.setHex(p === 4 ? 0x064e6b : p === 6 ? 0x02040a : 0x081016);
    if (p === 1) {
      floorMat.map = this.forestFloorTex;
      floorMat.roughness = 0.88;
      floorMat.color.setHex(0xffffff);
      this.scene.background = new THREE.Color(0x070d1b);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x070d1b);
      (this.scene.fog as THREE.FogExp2).density = 0.0046;
      this.hemiLight.color.setHex(0x60a5fa);
      this.hemiLight.groundColor.setHex(0x0f1f14);
      this.keyLight.color.setHex(0xc7d2fe);
      this.rimLight.color.setHex(0x34d399);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0xd9f99d);
      ffMat.size = 0.85;
    } else if (p === 2) {
      floorMat.map = this.militaryFloorTex;
      floorMat.roughness = 0.85;
      floorMat.color.setHex(0xffffff);
      this.scene.background = new THREE.Color(0x131712);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x131712);
      (this.scene.fog as THREE.FogExp2).density = 0.0028;
      this.hemiLight.color.setHex(0xd9f99d);
      this.hemiLight.groundColor.setHex(0x1f241d);
      this.keyLight.color.setHex(0xfef08a);
      this.rimLight.color.setHex(0x84cc16);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = false;
    } else if (p === 3) {
      floorMat.map = this.cityFloorTex;
      floorMat.roughness = 0.82;
      floorMat.color.setHex(0xffffff);
      this.scene.background = new THREE.Color(0x080c17);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x080c17);
      (this.scene.fog as THREE.FogExp2).density = 0.002;
      this.hemiLight.color.setHex(0x818cf8);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.keyLight.color.setHex(0xfde68a);
      this.rimLight.color.setHex(0x38bdf8);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = false;
    } else if (p === 4) {
      floorMat.map = this.cayoOceanTex;
      floorMat.roughness = 0.35;
      floorMat.color.setHex(0xffffff);
      this.scene.background = new THREE.Color(0x0284c7);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x38bdf8);
      (this.scene.fog as THREE.FogExp2).density = 0.0011;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x3f6212);
      this.keyLight.color.setHex(0xfffbeb);
      this.rimLight.color.setHex(0x2dd4bf);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = false;
    } else if (p === 5) {
      floorMat.map = this.volcanicFloorTex;
      floorMat.emissiveMap = this.volcanicEmissiveTex;
      floorMat.emissive.setHex(0xffffff);
      floorMat.emissiveIntensity = 1.1;
      floorMat.roughness = 0.72;
      floorMat.color.setHex(0xffffff);
      outerMat.color.setHex(0x7c2d12);
      outerMat.emissive.setHex(0xea580c);
      outerMat.emissiveIntensity = 0.65;
      this.scene.background = new THREE.Color(0x160705);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x1f0a06);
      (this.scene.fog as THREE.FogExp2).density = 0.0024;
      this.hemiLight.color.setHex(0xfb923c);
      this.hemiLight.groundColor.setHex(0x450a0a);
      this.keyLight.color.setHex(0xfdba74);
      this.rimLight.color.setHex(0xef4444);
      this.moonMesh.visible = false;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0xf97316);
      ffMat.size = 1.1;
    } else if (p === 6) {
      floorMat.map = this.spaceFloorTex;
      floorMat.emissiveMap = this.spaceEmissiveTex;
      floorMat.emissive.setHex(0xffffff);
      floorMat.emissiveIntensity = 1.05;
      floorMat.roughness = 0.45;
      floorMat.color.setHex(0xffffff);
      this.scene.background = new THREE.Color(0x02040a);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x030712);
      (this.scene.fog as THREE.FogExp2).density = 0.0011;
      this.hemiLight.color.setHex(0x67e8f9);
      this.hemiLight.groundColor.setHex(0x1e1b4b);
      this.keyLight.color.setHex(0xe0f2fe);
      this.rimLight.color.setHex(0xa855f7);
      this.moonMesh.visible = true;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(0x38bdf8);
      ffMat.size = 0.95;
    } else {
      const cfg = PHASE_BIOMES[p] ?? PHASE_BIOMES[20];
      outerMat.color.setHex(cfg.outerHex);
      floorMat.color.setHex(cfg.floorTint);
      if (cfg.floorMode === 'volcanic') {
        floorMat.map = this.volcanicFloorTex;
        floorMat.emissiveMap = this.volcanicEmissiveTex;
        floorMat.emissive.setHex(cfg.accentHex);
        floorMat.emissiveIntensity = 0.72;
        floorMat.roughness = 0.65;
      } else if (cfg.floorMode === 'space') {
        floorMat.map = this.spaceFloorTex;
        floorMat.emissiveMap = this.spaceEmissiveTex;
        floorMat.emissive.setHex(cfg.accentHex);
        floorMat.emissiveIntensity = 0.75;
        floorMat.roughness = 0.44;
      } else {
        floorMat.map = this.cityFloorTex;
        floorMat.roughness = 0.68;
      }
      this.scene.background = new THREE.Color(cfg.bgHex);
      (this.scene.fog as THREE.FogExp2).color.setHex(cfg.fogHex);
      (this.scene.fog as THREE.FogExp2).density = cfg.fogDensity;
      this.hemiLight.color.setHex(cfg.hemiSky);
      this.hemiLight.groundColor.setHex(cfg.hemiGround);
      this.keyLight.color.setHex(cfg.keyHex);
      this.rimLight.color.setHex(cfg.rimHex);
      this.moonMesh.visible = cfg.showMoon;
      this.fireflyPoints.visible = true;
      ffMat.color.setHex(cfg.firefliesHex);
      ffMat.size = 1.05;
    }
    floorMat.needsUpdate = true;
    this.fogBaseDensity = (this.scene.fog as THREE.FogExp2).density;
  }

  private rethemeMaterial(
    mat: THREE.Material,
    def: GlobalThemeDef | null,
    hintIdx: number,
  ): void {
    const anyMat = mat as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial;
    if (!anyMat || !(anyMat.color instanceof THREE.Color)) return;
    const hasEmissive = anyMat.emissive instanceof THREE.Color;

    let orig = this.origMatThemeState.get(mat);
    if (!orig) {
      orig = {
        colorHex: anyMat.color.getHex(),
        emissiveHex: hasEmissive ? anyMat.emissive.getHex() : 0,
        emissiveIntensity: hasEmissive && typeof anyMat.emissiveIntensity === 'number' ? anyMat.emissiveIntensity : 0,
        hasEmissive,
      };
      this.origMatThemeState.set(mat, orig);
    }

    if (!def) {
      anyMat.color.setHex(orig.colorHex);
      if (orig.hasEmissive) {
        anyMat.emissive.setHex(orig.emissiveHex);
        anyMat.emissiveIntensity = orig.emissiveIntensity;
      }
      return;
    }

    _tmpColor.setHex(orig.colorHex);
    const hsl = { h: 0, s: 0, l: 0 };
    _tmpColor.getHSL(hsl);
    const isFoliage = hsl.h >= 0.2 && hsl.h <= 0.48 && hsl.s >= 0.22;

    if (isFoliage) {
      const targetHex = def.world.foliageColors[hintIdx % def.world.foliageColors.length];
      anyMat.color.setHex(targetHex);
      if (orig.hasEmissive) {
        anyMat.emissive.setHex(def.world.foliageEmissiveHex);
        anyMat.emissiveIntensity = def.world.foliageEmissiveIntensity;
      }
    } else if (!orig.hasEmissive || orig.emissiveIntensity > 0.2) {
      _furyTint.setHex(def.world.structureEmissiveHex);
      anyMat.color.setHex(orig.colorHex).lerp(_furyTint, 0.72);
      if (orig.hasEmissive) {
        anyMat.emissive.setHex(def.world.structureEmissiveHex);
        anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, def.world.structureEmissiveIntensity);
      }
    } else {
      _furyTint.setHex(def.world.structureColorHex);
      anyMat.color.setHex(orig.colorHex).lerp(_furyTint, 0.62);
      if (orig.hasEmissive) {
        anyMat.emissive.setHex(def.world.structureEmissiveHex);
        anyMat.emissiveIntensity = def.world.structureEmissiveIntensity;
      }
    }
  }

  private rethemeWorldObjects(def: GlobalThemeDef | null): void {
    let idx = 0;
    const roots = [this.worldPropsGroup, this.perimeterGroup];
    for (const root of roots) {
      root.traverse((obj) => {
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          const inst = obj as THREE.InstancedMesh;
          if (inst.instanceColor) {
            if (!inst.userData.__origInstColors) {
              inst.userData.__origInstColors = Float32Array.from(inst.instanceColor.array);
            }
            if (!def) {
              const origArr = inst.userData.__origInstColors as Float32Array;
              (inst.instanceColor.array as Float32Array).set(origArr);
              inst.instanceColor.needsUpdate = true;
            } else {
              for (let i = 0; i < inst.count; i++) {
                _tmpColor.setHex(def.world.foliageColors[i % def.world.foliageColors.length]);
                inst.setColorAt(i, _tmpColor);
              }
              inst.instanceColor.needsUpdate = true;
            }
          }
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => this.rethemeMaterial(m, def, idx++));
          } else {
            this.rethemeMaterial(mesh.material, def, idx++);
          }
        }
      });
    }
  }

  private syncGlobalThemeVisuals(silent = true): void {
    this.clearGroup(this.thematicPropsGroup);
    this.thematicAnimatedMeshes = [];

    if (!this.globalTheme) {
      if (!this.netActiveEvent) {
        this.restoreBaseAtmosphere();
      } else {
        this.rethemeWorldObjects(null);
      }
      return;
    }

    const def = getGlobalThemeDef(this.globalTheme.id);
    if (!def) return;

    this.buildThematicDecorations(def.id);

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const outerMat = this.outerGroundMesh.material as THREE.MeshStandardMaterial;
    const ffMat = this.fireflyPoints.material as THREE.PointsMaterial;

    let texSet = this.thematicFloorCache.get(def.id);
    if (!texSet) {
      texSet = createThematicFloorTextures(def.id, this.renderer.capabilities.getMaxAnisotropy());
      this.thematicFloorCache.set(def.id, texSet);
    }

    floorMat.map = texSet.map;
    floorMat.emissiveMap = texSet.emissiveMap;
    if (texSet.emissiveMap) {
      floorMat.emissive.setHex(0xffffff);
      floorMat.emissiveIntensity = 0.85;
    } else {
      floorMat.emissive.setHex(0x000000);
      floorMat.emissiveIntensity = 0;
    }
    floorMat.color.setHex(def.floorTintHex);
    floorMat.roughness =
      def.id === 'verao_praia'
        ? 0.55
        : def.id === 'mundo_gelo'
          ? 0.28
          : def.id === 'cyberpunk_futuro' || def.id === 'invasao_alien'
            ? 0.42
            : 0.76;
    floorMat.needsUpdate = true;

    outerMat.color.setHex(def.world.outerGroundHex);
    outerMat.emissive.setHex(0x000000);
    outerMat.emissiveIntensity = 0;

    this.moonMesh.visible = true;
    this.moonMesh.scale.setScalar(def.world.moonScale);
    (this.moonMesh.material as THREE.MeshBasicMaterial).color.setHex(def.moonHex);
    (this.moonGlowSprite.material as THREE.SpriteMaterial).color.setHex(def.moonHex);

    this.rimLight.color.setHex(def.world.rimHex);
    this.playerLight.color.setHex(def.world.playerLightHex);

    this.fireflyPoints.visible = true;
    ffMat.color.setHex(def.world.firefliesHex);
    ffMat.size = def.world.firefliesSize;

    this.rethemeWorldObjects(def);
    this.rethemeAllEnemies();

    if (!this.netActiveEvent) {
      this.applyEventAtmosphere(def.theme, def.particleMode, silent);
    }
  }

  private getActiveEnemyVisualKey(): string | null {
    if (this.netActiveEvent && this.netActiveEvent.id !== 'ev_stop_events' && this.netActiveEvent.theme !== 'night') {
      return this.netActiveEvent.theme;
    }
    if (this.globalTheme) {
      return this.globalTheme.id;
    }
    if (this.currentEventTheme && this.currentEventTheme !== 'night') {
      return this.currentEventTheme;
    }
    return null;
  }

  private applyEventStyleToGroup(
    group: THREE.Group,
    eventKey: string | null,
    style: EnemyEventStyle | null,
    anchor: { x?: number; y: number; z?: number; scale: number },
    primaryMat?: THREE.MeshStandardMaterial,
    defaultPrimaryHex?: number,
    onUpdatePrimaryHex?: (hex: number) => void,
  ): void {
    const appliedKey = group.userData.__eventAppliedKey ?? null;
    if (appliedKey === eventKey) return;
    group.userData.__eventAppliedKey = eventKey;

    if (typeof defaultPrimaryHex === 'number' && typeof group.userData.__defaultPrimaryHex !== 'number') {
      group.userData.__defaultPrimaryHex = defaultPrimaryHex;
    }

    const oldCosmetic = group.userData.__eventCosmetic as THREE.Group | undefined;
    if (oldCosmetic) {
      group.remove(oldCosmetic);
      oldCosmetic.traverse((child) => {
        const m = child as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
      delete group.userData.__eventCosmetic;
    }

    let matIdx = 0;
    group.traverse((obj) => {
      if (obj.userData?.__isEventCosmetic) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const anyMat = mat as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial;
        if (!anyMat || !(anyMat.color instanceof THREE.Color)) continue;
        // Skip transparent ground contact shadow planes
        if (anyMat.transparent && anyMat.depthWrite === false && !anyMat.emissive) continue;

        const hasEmissive = anyMat.emissive instanceof THREE.Color;
        let orig = this.origMatThemeState.get(mat);
        if (!orig) {
          orig = {
            colorHex: anyMat.color.getHex(),
            emissiveHex: hasEmissive ? anyMat.emissive.getHex() : 0,
            emissiveIntensity:
              hasEmissive && typeof anyMat.emissiveIntensity === 'number' ? anyMat.emissiveIntensity : 0,
            hasEmissive,
          };
          this.origMatThemeState.set(mat, orig);
        }

        if (!style || !eventKey) {
          anyMat.color.setHex(orig.colorHex);
          if (orig.hasEmissive) {
            anyMat.emissive.setHex(orig.emissiveHex);
            anyMat.emissiveIntensity = orig.emissiveIntensity;
          }
        } else if (anyMat.map) {
          // Textured parts (e.g., SpongeBob body, Lakers jersey): gentle vibrant tint + emissive
          _tmpColor.setHex(0xffffff);
          _furyTint.setHex(style.primaryHex);
          anyMat.color.copy(_tmpColor).lerp(_furyTint, 0.42);
          if (orig.hasEmissive) {
            anyMat.emissive.setHex(style.emissiveHex);
            anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, style.emissiveIntensity * 0.65);
          }
        } else if (primaryMat && mat === primaryMat) {
          anyMat.color.setHex(style.primaryHex);
          if (orig.hasEmissive) {
            anyMat.emissive.setHex(style.emissiveHex);
            anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, style.emissiveIntensity * 0.72);
          }
        } else {
          _tmpColor.setHex(orig.colorHex);
          const hsl = { h: 0, s: 0, l: 0 };
          _tmpColor.getHSL(hsl);

          // Glowing eyes/visors/auras
          if (orig.hasEmissive && orig.emissiveIntensity > 0.45) {
            anyMat.color.setHex(style.emissiveHex);
            anyMat.emissive.setHex(style.emissiveHex);
            anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, style.emissiveIntensity * 2.1);
          } else if (orig.colorHex === 0xf1c29b || orig.colorHex === 0x4a2c18) {
            // Human skin: mutate tone for zombie/alien/frost/demon events, slight warm tint otherwise
            if (eventKey === 'apocalipse_zumbi' || eventKey === 'toxic') {
              anyMat.color.setHex(0x84cc16);
            } else if (eventKey === 'invasao_alien') {
              anyMat.color.setHex(0x4ade80);
            } else if (eventKey === 'mundo_gelo' || eventKey === 'arctic') {
              anyMat.color.setHex(0xbae6fd);
            } else if (eventKey === 'eclipse' || eventKey === 'blood') {
              anyMat.color.setHex(0xcbd5e1);
            } else {
              anyMat.color.setHex(orig.colorHex);
            }
          } else if (hsl.l < 0.18) {
            _furyTint.setHex(style.secondaryHex);
            anyMat.color.setHex(orig.colorHex).lerp(_furyTint, 0.38);
            if (orig.hasEmissive) {
              anyMat.emissive.setHex(style.emissiveHex);
              anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, style.emissiveIntensity * 0.35);
            }
          } else {
            const target = matIdx % 2 === 0 ? style.secondaryHex : style.primaryHex;
            _furyTint.setHex(target);
            anyMat.color.setHex(orig.colorHex).lerp(_furyTint, 0.8);
            if (orig.hasEmissive) {
              anyMat.emissive.setHex(style.emissiveHex);
              anyMat.emissiveIntensity = Math.max(orig.emissiveIntensity, style.emissiveIntensity * 0.52);
            }
          }
          matIdx++;
        }
      }
    });

    if (onUpdatePrimaryHex) {
      if (style) {
        onUpdatePrimaryHex(style.primaryHex);
      } else if (typeof group.userData.__defaultPrimaryHex === 'number') {
        onUpdatePrimaryHex(group.userData.__defaultPrimaryHex);
      }
    }

    if (style && eventKey) {
      const cosmetic = createEnemyEventCosmeticGroup(style);
      cosmetic.userData.__isEventCosmetic = true;
      cosmetic.traverse((c) => {
        c.userData.__isEventCosmetic = true;
      });
      cosmetic.position.set(anchor.x ?? 0, anchor.y, anchor.z ?? 0);
      cosmetic.scale.setScalar(anchor.scale);
      group.add(cosmetic);
      group.userData.__eventCosmetic = cosmetic;
    }
  }

  private applyEventVisualToSponge(s: SpongeEntity, eventKey: string | null, style: EnemyEventStyle | null): void {
    const anchor =
      s.kind === 'wolf'
        ? { y: 1.32, z: 0.78, scale: 0.85 }
        : s.kind === 'mushroom_imp'
          ? { y: 1.62, z: 0, scale: 0.92 }
          : { y: 1.82, z: 0, scale: 1.0 };
    this.applyEventStyleToGroup(s.mesh, eventKey, style, anchor);
  }

  private applyEventVisualToHunter(h: HunterEntity, eventKey: string | null, style: EnemyEventStyle | null): void {
    const anchor =
      h.type === 'ranger_dog'
        ? { y: 1.36, z: 0.88, scale: 0.82 }
        : h.type === 'drone'
          ? { y: 3.46, z: 0, scale: 0.95 }
          : { y: 2.54, z: 0, scale: 0.86 };
    this.applyEventStyleToGroup(
      h.mesh,
      eventKey,
      style,
      anchor,
      h.bodyMat,
      h.baseColorHex,
      (hex) => {
        h.baseColorHex = hex;
      },
    );
  }

  private applyEventVisualToVehicle(v: VehicleEntity, eventKey: string | null, style: EnemyEventStyle | null): void {
    const anchor =
      v.type === 'mecha'
        ? { y: 4.65, z: 0, scale: 1.7 }
        : v.type === 'attack_heli'
          ? { y: 1.4, z: 0.2, scale: 1.45 }
          : v.type === 'jet'
            ? { y: 0.58, z: -0.15, scale: 1.3 }
            : { y: 2.08, z: 0, scale: 1.55 };
    this.applyEventStyleToGroup(
      v.mesh,
      eventKey,
      style,
      anchor,
      v.bodyMat,
      v.baseColorHex,
      (hex) => {
        v.baseColorHex = hex;
      },
    );
  }

  private applyEventVisualToBoss(b: BossEntity, eventKey: string | null, style: EnemyEventStyle | null): void {
    const anchor = { y: 3.65, z: 0, scale: 1.45 };
    this.applyEventStyleToGroup(
      b.mesh,
      eventKey,
      style,
      anchor,
      b.flashMat,
      b.baseColorHex,
      (hex) => {
        b.baseColorHex = hex;
      },
    );
  }

  private rethemeAllEnemies(): void {
    const eventKey = this.getActiveEnemyVisualKey();
    const style = getEnemyEventStyle(eventKey);
    for (const s of this.sponges) {
      this.applyEventVisualToSponge(s, eventKey, style);
    }
    for (const h of this.hunters) {
      this.applyEventVisualToHunter(h, eventKey, style);
    }
    for (const v of this.vehicles) {
      this.applyEventVisualToVehicle(v, eventKey, style);
    }
    if (this.boss) {
      this.applyEventVisualToBoss(this.boss, eventKey, style);
    }
  }

  private buildThematicDecorations(themeId: GlobalThemeId): void {
    const rand = createSeededRng(777 + themeId.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
    const spots: Array<{ x: number; z: number; rot: number; sc: number }> = [];

    // 7 signature spots near center/menu diorama + 36 distributed across the arena
    for (let i = 0; i < 43; i++) {
      const near = i < 7;
      const ang = near ? (Math.PI * 2 * i) / 7 + 0.25 : rand() * Math.PI * 2;
      const dist = near ? 20 + rand() * 19 : 50 + rand() * (HALF_WORLD * 0.76);
      spots.push({
        x: Math.cos(ang) * dist,
        z: Math.sin(ang) * dist,
        rot: rand() * Math.PI * 2,
        sc: near ? 1.18 : 0.95 + rand() * 0.6,
      });
    }

    if (themeId === 'natal') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.65 });
      const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const giftMats = [
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 }),
      ];
      const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Decorated Christmas Tree
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 4, 8), trunkMat);
          trunk.position.y = 2;
          g.add(trunk);

          const tiers = [
            { r: 4.8, h: 6.2, y: 6.2 },
            { r: 3.7, h: 5.2, y: 10.2 },
            { r: 2.5, h: 4.2, y: 13.6 },
          ];
          tiers.forEach((t, ti) => {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), pineMat);
            cone.position.y = t.y;
            cone.castShadow = true;
            g.add(cone);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.55, t.h * 0.35, 8), snowMat);
            cap.position.y = t.y + t.h * 0.33;
            g.add(cap);
            for (let b = 0; b < 4; b++) {
              const ba = (Math.PI * 2 * b) / 4 + ti * 0.6;
              const orb = new THREE.Mesh(
                new THREE.SphereGeometry(0.45, 8, 8),
                new THREE.MeshBasicMaterial({ color: (b + ti) % 2 === 0 ? 0xef4444 : 0x38bdf8 }),
              );
              orb.position.set(Math.cos(ba) * (t.r * 0.72), t.y - 1.2, Math.sin(ba) * (t.r * 0.72));
              g.add(orb);
            }
          });

          const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), starMat);
          star.position.y = 16.4;
          g.add(star);
          this.thematicAnimatedMeshes.push({ mesh: star, kind: 'spin', baseY: 16.4, phase: idx });

          // Gift box beside tree
          const gift = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 2.6), giftMats[idx % giftMats.length]);
          gift.position.set(3.6, 1.05, 1.2);
          const rib = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.18, 0.45), ribbonMat);
          rib.position.copy(gift.position);
          g.add(gift, rib);
        } else {
          // Giant Present Stack + Candy Cane Post
          const gift1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.0, 3.8), giftMats[idx % giftMats.length]);
          gift1.position.y = 1.5;
          const rib1 = new THREE.Mesh(new THREE.BoxGeometry(3.92, 3.08, 0.6), ribbonMat);
          rib1.position.y = 1.5;
          const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.08, 3.92), ribbonMat);
          rib2.position.y = 1.5;
          const snowBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.35, 12), snowMat);
          snowBase.position.y = 0.17;
          g.add(snowBase, gift1, rib1, rib2);
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'halloween') {
      const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
      const cauldronMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.6 });
      const brewMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 3 !== 2) {
          // Giant Glowing Jack-o'-Lantern
          const body = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), pumpkinMat);
          body.scale.set(1.15, 0.85, 1.15);
          body.position.y = 2.3;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.3, 6), stemMat);
          stem.position.y = 4.9;
          stem.rotation.z = 0.25;
          const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.4), glowMat);
          eyeL.position.set(-0.95, 2.75, 2.95);
          const eyeR = eyeL.clone();
          eyeR.position.x = 0.95;
          const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.4), glowMat);
          mouth.position.set(0, 1.75, 2.92);
          g.add(body, stem, eyeL, eyeR, mouth);
        } else {
          // Haunted Tombstone + Bubbling Cauldron
          const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 1.0), stoneMat);
          slab.position.set(-1.6, 2.5, 0);
          slab.rotation.z = 0.08;
          const pot = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10), cauldronMat);
          pot.position.set(2.2, 1.7, 0.6);
          const brew = new THREE.Mesh(new THREE.CircleGeometry(1.55, 14), brewMat);
          brew.rotation.x = -Math.PI / 2;
          brew.position.set(2.2, 3.25, 0.6);
          g.add(slab, pot, brew);
          this.thematicAnimatedMeshes.push({ mesh: brew, kind: 'flicker', baseY: 3.25, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'sao_joao') {
      const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
      const flameMat1 = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
      const balloonMats = [
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
      ];

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Crackling Bonfire + Floating Paper Lantern
          for (let l = 0; l < 4; l++) {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 4.6, 6), logMat);
            log.position.y = 0.7;
            log.rotation.z = Math.PI / 2.6;
            log.rotation.y = (Math.PI / 2) * l;
            g.add(log);
          }
          const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.8, 7), flameMat1);
          outerFlame.position.y = 2.6;
          const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(1.0, 3.1, 7), flameMat2);
          innerFlame.position.y = 2.1;
          g.add(outerFlame, innerFlame);
          this.thematicAnimatedMeshes.push({ mesh: outerFlame, kind: 'flicker', baseY: 2.6, phase: idx });
        } else {
          // Bandeirinha Pole + Floating Paper Balloon
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 11, 6), poleMat);
          pole.position.y = 5.5;
          g.add(pole);
          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), balloonMats[idx % balloonMats.length]);
          lantern.scale.set(0.85, 1.35, 0.85);
          lantern.position.y = 12.2;
          g.add(lantern);
          this.thematicAnimatedMeshes.push({ mesh: lantern, kind: 'bob', baseY: 12.2, phase: idx * 0.7 });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'independencia') {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.75 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 3 !== 2) {
          // Tall Brazilian Flagpole
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 15, 8), poleMat);
          pole.position.y = 7.5;
          const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), goldMat);
          finial.position.y = 15.6;

          const flagGroup = new THREE.Group();
          flagGroup.position.set(3.4, 12.2, 0);
          const rect = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.1, 0.25), greenMat);
          const diamond = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.7, 0.34), yellowMat);
          diamond.rotation.z = Math.PI / 4;
          const globe = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), blueMat);
          globe.scale.set(1, 1, 0.32);
          const band = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 0.72), whiteMat);
          band.rotation.z = -0.18;
          flagGroup.add(rect, diamond, globe, band);

          g.add(pole, finial, flagGroup);
          this.thematicAnimatedMeshes.push({ mesh: finial, kind: 'spin', baseY: 15.6, phase: idx });
        } else {
          // Patriotic Green & Yellow Monument Arch
          const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 9.5, 8), greenMat);
          colL.position.set(-3.2, 4.75, 0);
          const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 9.5, 8), yellowMat);
          colR.position.set(3.2, 4.75, 0);
          const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.65, 8, 20, Math.PI), greenMat);
          arch.position.y = 9.5;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), goldMat);
          star.position.y = 13.6;
          g.add(colL, colR, arch, star);
          this.thematicAnimatedMeshes.push({ mesh: star, kind: 'spin', baseY: 13.6, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'copa') {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.5 });
      const whiteBallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const blackPatchMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 });
      const neonRingMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Giant World Cup Trophy
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.3, 2.2, 10), pedMat);
          base.position.y = 1.1;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 5.2, 10), goldMat);
          stem.position.y = 4.6;
          const cup = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 12), goldMat);
          cup.position.y = 8.4;
          const halo = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 8, 20), neonRingMat);
          halo.rotation.x = Math.PI / 2;
          halo.position.y = 8.4;
          g.add(base, stem, cup, halo);
          this.thematicAnimatedMeshes.push({ mesh: halo, kind: 'spin', baseY: 8.4, phase: idx });
        } else {
          // Giant Floating Soccer Ball over Pitch Pedestal
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 0.6, 12), pedMat);
          ped.position.y = 0.3;
          const ballGroup = new THREE.Group();
          ballGroup.position.y = 4.6;
          const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(2.55, 1), whiteBallMat);
          const band1 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.24, 6, 12), blackPatchMat);
          const band2 = band1.clone();
          band2.rotation.y = Math.PI / 2;
          ballGroup.add(sphere, band1, band2);
          g.add(ped, ballGroup);
          this.thematicAnimatedMeshes.push({ mesh: ballGroup, kind: 'bob', baseY: 4.6, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'dia_criancas') {
      const stickMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const toyColors = [0x38bdf8, 0xf472b6, 0xfacc15, 0x34d399, 0xa855f7];

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Giant Swirl Lollipop
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 7.5, 8), stickMat);
          stick.position.y = 3.75;
          const candy = new THREE.Mesh(
            new THREE.CylinderGeometry(2.7, 2.7, 0.9, 18),
            new THREE.MeshStandardMaterial({ color: toyColors[idx % toyColors.length], roughness: 0.3 }),
          );
          candy.rotation.x = Math.PI / 2;
          candy.position.y = 9.8;
          const swirl = new THREE.Mesh(
            new THREE.TorusGeometry(1.5, 0.32, 8, 18),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
          );
          swirl.position.set(0, 9.8, 0.45);
          g.add(stick, candy, swirl);
        } else {
          // Stacked Toy Blocks + Floating Balloon
          const b1 = new THREE.Mesh(
            new THREE.BoxGeometry(3.2, 3.2, 3.2),
            new THREE.MeshStandardMaterial({ color: toyColors[idx % toyColors.length], roughness: 0.45 }),
          );
          b1.position.y = 1.6;
          const b2 = new THREE.Mesh(
            new THREE.BoxGeometry(2.5, 2.5, 2.5),
            new THREE.MeshStandardMaterial({ color: toyColors[(idx + 2) % toyColors.length], roughness: 0.45 }),
          );
          b2.position.y = 4.45;
          b2.rotation.y = 0.45;
          const balloon = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 12, 10),
            new THREE.MeshBasicMaterial({ color: toyColors[(idx + 1) % toyColors.length] }),
          );
          balloon.scale.set(0.95, 1.2, 0.95);
          balloon.position.y = 9.2;
          g.add(b1, b2, balloon);
          this.thematicAnimatedMeshes.push({ mesh: balloon, kind: 'bob', baseY: 9.2, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'dia_mortos') {
      const altarMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.7 });
      const flowerMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const candleMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const skullMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ff, roughness: 0.4 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 5.2), altarMat);
        step1.position.y = 0.7;
        const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 3.4), altarMat);
        step2.position.y = 2.1;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.28, 8, 18), flowerMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 1.5;

        for (let c = 0; c < 4; c++) {
          const ca = (Math.PI * 2 * c) / 4 + 0.4;
          const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.3, 6), candleMat);
          candle.position.set(Math.cos(ca) * 1.9, 2.0, Math.sin(ca) * 1.9);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 6), flameMat);
          fl.position.set(Math.cos(ca) * 1.9, 2.9, Math.sin(ca) * 1.9);
          g.add(candle, fl);
          if (c === 0) {
            this.thematicAnimatedMeshes.push({ mesh: fl, kind: 'flicker', baseY: 2.9, phase: idx });
          }
        }

        const skull = new THREE.Group();
        skull.position.y = 4.9;
        const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10), skullMat);
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), eyeMat);
        eyeL.position.set(-0.55, 0.2, 1.35);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.55;
        skull.add(cranium, eyeL, eyeR);

        g.add(step1, step2, ring, skull);
        this.thematicAnimatedMeshes.push({ mesh: skull, kind: 'bob', baseY: 4.9, phase: idx });
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'consciencia_negra') {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
      const goldBandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Ancestral Ceremonial Drum
          const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.5, 5.2, 12), woodMat);
          body.position.y = 2.6;
          const top = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.25, 12), headMat);
          top.position.y = 5.25;
          const band = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.24, 8, 18), goldBandMat);
          band.rotation.x = Math.PI / 2;
          band.position.y = 3.6;
          g.add(body, top, band);
        } else {
          // Golden Ritual Torch + Shield
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 8.2, 8), woodMat);
          post.position.y = 4.1;
          const bowl = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.6, 8), goldBandMat);
          bowl.rotation.x = Math.PI;
          bowl.position.y = 8.4;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.0, 7), flameMat);
          flame.position.y = 10.2;
          g.add(post, bowl, flame);
          this.thematicAnimatedMeshes.push({ mesh: flame, kind: 'flicker', baseY: 10.2, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'proclamacao') {
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
      const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 4.4), navyMat);
        base.position.y = 0.75;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 8.6, 12), marbleMat);
        col.position.y = 5.8;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.9, 3.1), goldMat);
        cap.position.y = 10.4;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.8, 7), flameMat);
        flame.position.y = 12.1;
        g.add(base, col, cap, flame);
        this.thematicAnimatedMeshes.push({ mesh: flame, kind: 'flicker', baseY: 12.1, phase: idx });
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'verao_praia') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
      const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const umbrellaColors = [0xef4444, 0x0ea5e9, 0xfacc15, 0xf97316];

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Tropical Palm Tree
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 10.5, 8), trunkMat);
          trunk.position.y = 5.2;
          trunk.rotation.z = 0.1;
          g.add(trunk);
          for (let f = 0; f < 5; f++) {
            const frond = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 1.4), leafMat);
            const fa = (Math.PI * 2 * f) / 5;
            frond.position.set(Math.cos(fa) * 2.5 - 0.5, 10.2, Math.sin(fa) * 2.5);
            frond.rotation.y = -fa;
            frond.rotation.z = -0.25;
            g.add(frond);
          }
        } else {
          // Giant Beach Umbrella + Beach Ball
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 7.5, 8), poleMat);
          pole.position.y = 3.75;
          const canopy = new THREE.Mesh(
            new THREE.ConeGeometry(4.4, 2.2, 8),
            new THREE.MeshStandardMaterial({ color: umbrellaColors[idx % umbrellaColors.length], roughness: 0.5 }),
          );
          canopy.position.y = 7.4;
          const ball = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 12, 10),
            new THREE.MeshBasicMaterial({ color: umbrellaColors[(idx + 1) % umbrellaColors.length] }),
          );
          ball.position.set(2.8, 1.5, 1.4);
          g.add(pole, canopy, ball);
          this.thematicAnimatedMeshes.push({ mesh: ball, kind: 'bob', baseY: 1.5, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'sakura_primavera') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2318, roughness: 0.9 });
      const blossomMat1 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });
      const blossomMat2 = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.65 });
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 6.8, 8), trunkMat);
        trunk.position.y = 3.4;
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(3.8, 10, 8), blossomMat1);
        c1.position.set(0, 7.8, 0);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), blossomMat2);
        c2.position.set(2.1, 6.8, 1.1);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), blossomMat2);
        c3.position.set(-2.0, 7.0, -1.0);
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.4, 8), lanternMat);
        lantern.position.set(2.6, 4.4, 0.8);
        g.add(trunk, c1, c2, c3, lantern);
        this.thematicAnimatedMeshes.push({ mesh: lantern, kind: 'bob', baseY: 4.4, phase: idx });
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'era_dinossauros') {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 });
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.25 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Mini Volcano Vent with Glowing Magma Rim
          const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 4.4, 7.2, 9), rockMat);
          cone.position.y = 3.6;
          const magma = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.5, 9), lavaMat);
          magma.position.y = 7.15;
          const plume = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.2, 7), lavaMat);
          plume.position.y = 8.9;
          g.add(cone, magma, plume);
          this.thematicAnimatedMeshes.push({ mesh: plume, kind: 'flicker', baseY: 8.9, phase: idx });
        } else {
          // Prehistoric Amber Crystal Cluster
          const base = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), rockMat);
          base.position.y = 1.0;
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), amberMat);
          shard.scale.set(0.75, 1.85, 0.75);
          shard.position.y = 4.6;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), lavaMat);
          orb.position.y = 9.2;
          g.add(base, shard, orb);
          this.thematicAnimatedMeshes.push({ mesh: orb, kind: 'bob', baseY: 9.2, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'faroeste_sertanejo') {
      const cactusMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      const vaneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 3 !== 2) {
          // Tall Saguaro Cactus
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 8.8, 8), cactusMat);
          stem.position.y = 4.4;
          const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 3.4, 7), cactusMat);
          armL.position.set(-1.7, 5.2, 0);
          armL.rotation.z = 0.25;
          const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 2.8, 7), cactusMat);
          armR.position.set(1.6, 4.4, 0);
          armR.rotation.z = -0.25;
          g.add(stem, armL, armR);
        } else {
          // Wooden Desert Windmill Tower
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.1, 10.5, 4), woodMat);
          tower.position.y = 5.25;
          const hub = new THREE.Group();
          hub.position.set(0, 9.8, 1.15);
          for (let v = 0; v < 4; v++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.4, 0.18), vaneMat);
            blade.rotation.z = (Math.PI / 2) * v;
            hub.add(blade);
          }
          g.add(tower, hub);
          this.thematicAnimatedMeshes.push({ mesh: hub, kind: 'spin', baseY: 9.8, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'piratas_cayo') {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
      const flagMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 });
      const emblemMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Giant Treasure Chest overflowing with Gold
          const chest = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 3.0), woodMat);
          chest.position.y = 1.2;
          const trim = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.45, 3.15), goldMat);
          trim.position.y = 2.1;
          const goldMound = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), goldMat);
          goldMound.scale.set(1.25, 0.55, 0.8);
          goldMound.position.y = 2.55;
          const coin = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), emblemMat);
          coin.position.y = 4.6;
          g.add(chest, trim, goldMound, coin);
          this.thematicAnimatedMeshes.push({ mesh: coin, kind: 'bob', baseY: 4.6, phase: idx });
        } else {
          // Tall Pirate Mast & Black Flag
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.58, 13, 8), woodMat);
          mast.position.y = 6.5;
          const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 5.2, 6), woodMat);
          yard.rotation.z = Math.PI / 2;
          yard.position.y = 10.6;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 0.2), flagMat);
          flag.position.set(2.3, 11.4, 0);
          const skull = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), emblemMat);
          skull.position.set(2.3, 11.4, 0.16);
          g.add(mast, yard, flag, skull);
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'apocalipse_zumbi') {
      const barrelMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.5, metalness: 0.4 });
      const toxicMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.7 });
      const sirenMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Radioactive Barrel Stack + Spill Pool
          const pool = new THREE.Mesh(new THREE.CircleGeometry(3.5, 14), toxicMat);
          pool.rotation.x = -Math.PI / 2;
          pool.position.y = 0.08;
          const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.0, 10), barrelMat);
          b1.position.set(-0.9, 1.5, 0);
          const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.0, 10), barrelMat);
          b2.position.set(1.1, 1.5, 0.5);
          const glowOrb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), toxicMat);
          glowOrb.position.set(0, 4.2, 0.2);
          g.add(pool, b1, b2, glowOrb);
          this.thematicAnimatedMeshes.push({ mesh: glowOrb, kind: 'bob', baseY: 4.2, phase: idx });
        } else {
          // Quarantine Beacon Tower
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.3, 10, 6), metalMat);
          tower.position.y = 5;
          const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), sirenMat);
          beacon.position.y = 11.2;
          g.add(tower, beacon);
          this.thematicAnimatedMeshes.push({ mesh: beacon, kind: 'flicker', baseY: 11.2, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'reino_doce') {
      const baseMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
      const frostMats = [
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }),
      ];
      const cherryMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Giant Frosted Cupcake with Cherry
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.9, 3.0, 12), baseMat);
          cup.position.y = 1.5;
          const icing = new THREE.Mesh(new THREE.SphereGeometry(2.65, 12, 10), frostMats[idx % frostMats.length]);
          icing.scale.set(1.05, 0.75, 1.05);
          icing.position.y = 3.4;
          const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), cherryMat);
          cherry.position.y = 5.65;
          g.add(cup, icing, cherry);
          this.thematicAnimatedMeshes.push({ mesh: cherry, kind: 'bob', baseY: 5.65, phase: idx });
        } else {
          // Striped Candy Pole + Spinning Mint Candy
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 8.5, 10), whiteMat);
          pole.position.y = 4.25;
          const candy = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.85, 16), frostMats[(idx + 1) % frostMats.length]);
          candy.rotation.x = Math.PI / 2;
          candy.position.y = 9.8;
          g.add(pole, candy);
          this.thematicAnimatedMeshes.push({ mesh: candy, kind: 'spin', baseY: 9.8, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'olimpiadas_ouro') {
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const ringColors = [0x2563eb, 0xfacc15, 0x16a34a, 0xdc2626];

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Blazing Olympic Cauldron Monument
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 6.2, 10), marbleMat);
          ped.position.y = 3.1;
          const bowl = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.1, 12), goldMat);
          bowl.rotation.x = Math.PI;
          bowl.position.y = 7.2;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.8, 8), flameMat);
          flame.position.y = 9.4;
          g.add(ped, bowl, flame);
          this.thematicAnimatedMeshes.push({ mesh: flame, kind: 'flicker', baseY: 9.4, phase: idx });
        } else {
          // Golden Triumph Ring Pillar
          const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 6.8, 10), marbleMat);
          col.position.y = 3.4;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(2.35, 0.36, 8, 22),
            new THREE.MeshBasicMaterial({ color: ringColors[idx % ringColors.length] }),
          );
          ring.position.y = 9.6;
          g.add(col, ring);
          this.thematicAnimatedMeshes.push({ mesh: ring, kind: 'spin', baseY: 9.6, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'invasao_alien') {
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.28, metalness: 0.85 });
      const domeMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      const beamMat = new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.24 });
      const pylonMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35, metalness: 0.65 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Hovering UFO + Green Tractor Beam
          const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 11.5, 14, 1, true), beamMat);
          beam.position.y = 5.75;
          const saucer = new THREE.Group();
          saucer.position.y = 11.6;
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 1.1, 16), hullMat);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 10), domeMat);
          dome.position.y = 0.7;
          saucer.add(disc, dome);
          g.add(beam, saucer);
          this.thematicAnimatedMeshes.push({ mesh: saucer, kind: 'bob', baseY: 11.6, phase: idx });
        } else {
          // Alien Plasma Crystal Pylon
          const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, 8.5, 6), pylonMat);
          pylon.position.y = 4.25;
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), domeMat);
          core.position.y = 10.6;
          g.add(pylon, core);
          this.thematicAnimatedMeshes.push({ mesh: core, kind: 'spin', baseY: 10.6, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'mundo_gelo') {
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.2 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.55 });
      const auroraMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 0.7, 8), snowMat);
        base.position.y = 0.35;
        const spire1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10.5, 5), iceMat);
        spire1.position.y = 5.4;
        const spire2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.8, 5), iceMat);
        spire2.position.set(1.9, 3.6, 0.8);
        spire2.rotation.z = -0.22;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), auroraMat);
        shard.position.y = 12.2;
        g.add(base, spire1, spire2, shard);
        this.thematicAnimatedMeshes.push({ mesh: shard, kind: 'bob', baseY: 12.2, phase: idx });
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'samurai_dojo') {
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.85 });
      const goldFlameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Vermilion Torii Gate
          const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 9.2, 8), redMat);
          pL.position.set(-2.9, 4.6, 0);
          const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 9.2, 8), redMat);
          pR.position.set(2.9, 4.6, 0);
          const beam1 = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.85, 0.9), darkMat);
          beam1.position.y = 9.4;
          const beam2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 0.7), redMat);
          beam2.position.y = 7.7;
          const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), goldFlameMat);
          seal.position.y = 11.1;
          g.add(pL, pR, beam1, beam2, seal);
          this.thematicAnimatedMeshes.push({ mesh: seal, kind: 'spin', baseY: 11.1, phase: idx });
        } else {
          // Dojo Stone Lantern
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 5.2, 6), stoneMat);
          post.position.y = 2.6;
          const light = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 1.5), goldFlameMat);
          light.position.y = 6.1;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.5, 4), darkMat);
          roof.position.y = 7.7;
          g.add(post, light, roof);
          this.thematicAnimatedMeshes.push({ mesh: light, kind: 'flicker', baseY: 6.1, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'velho_egito') {
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
      const lapisMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Golden-Capped Pyramid
          const body = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7.6, 4), sandMat);
          body.position.y = 3.8;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.5, 4), goldMat);
          cap.position.y = 6.5;
          const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), lapisMat);
          eye.position.y = 9.4;
          g.add(body, cap, eye);
          this.thematicAnimatedMeshes.push({ mesh: eye, kind: 'bob', baseY: 9.4, phase: idx });
        } else {
          // Pharaoh Hieroglyph Obelisk
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.55, 9.6, 4), sandMat);
          shaft.position.y = 4.8;
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.0, 4), goldMat);
          tip.position.y = 10.6;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.2, 8, 16), lapisMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 7.4;
          g.add(shaft, tip, ring);
          this.thematicAnimatedMeshes.push({ mesh: ring, kind: 'spin', baseY: 7.4, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'grecia_olimpo') {
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.72 });
      const boltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Greek Doric Temple Portico
          const step = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 5.2), marbleMat);
          step.position.y = 0.5;
          g.add(step);
          [-2.4, 0, 2.4].forEach((cx) => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 7.6, 12), marbleMat);
            col.position.set(cx, 4.8, 1.4);
            const colBack = col.clone();
            colBack.position.z = -1.4;
            g.add(col, colBack);
          });
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.1, 4.4), marbleMat);
          lintel.position.y = 9.0;
          const pediment = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), goldMat);
          pediment.rotation.y = Math.PI / 4;
          pediment.scale.set(1.2, 1, 0.85);
          pediment.position.y = 10.6;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), boltMat);
          orb.position.y = 12.6;
          g.add(lintel, pediment, orb);
          this.thematicAnimatedMeshes.push({ mesh: orb, kind: 'spin', baseY: 12.6, phase: idx });
        } else {
          // Olympus Golden Brazier & Zeus Bolt
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 5.5, 10), marbleMat);
          ped.position.y = 2.75;
          const bowl = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.6, 10), goldMat);
          bowl.rotation.x = Math.PI;
          bowl.position.y = 6.2;
          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), flameMat);
          flame.scale.set(0.7, 1.9, 0.7);
          flame.position.y = 8.4;
          g.add(ped, bowl, flame);
          this.thematicAnimatedMeshes.push({ mesh: flame, kind: 'bob', baseY: 8.4, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'mitologia_nordica') {
      const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
      const runeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bifrostMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Carved Nordic Runestone & Bifrost Halo
          const stone = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.8, 1.3), slateMat);
          stone.position.y = 4.4;
          const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, 1.38), runeMat);
          runeStrip.position.y = 4.6;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.2, 8, 22), bifrostMat);
          ring.position.y = 10.6;
          g.add(stone, runeStrip, ring);
          this.thematicAnimatedMeshes.push({ mesh: ring, kind: 'spin', baseY: 10.6, phase: idx });
        } else {
          // Giant Viking Shield Monument & Thor Hammer
          const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.4, 8), slateMat);
          base.position.y = 0.7;
          const shield = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.4, 16), woodMat);
          shield.rotation.x = Math.PI / 2;
          shield.position.set(0, 4.2, 0);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.22, 8, 20), steelMat);
          rim.position.set(0, 4.2, 0);
          const boss = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), runeMat);
          boss.position.set(0, 4.2, 0.25);
          g.add(base, shield, rim, boss);
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'roma_imperio') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.7 });
      const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.75 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Roman Colosseum Triumph Arch
          const pL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.2, 1.8), stoneMat);
          pL.position.set(-2.8, 4.1, 0);
          const pR = pL.clone();
          pR.position.x = 2.8;
          const arch = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.75, 8, 18, Math.PI), stoneMat);
          arch.position.y = 8.2;
          const crown = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.2, 2.1), crimsonMat);
          crown.position.y = 11.4;
          const eagle = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), goldMat);
          eagle.position.y = 13.0;
          g.add(pL, pR, arch, crown, eagle);
          this.thematicAnimatedMeshes.push({ mesh: eagle, kind: 'spin', baseY: 13.0, phase: idx });
        } else {
          // Roman Torch Pillar
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 7.2, 10), stoneMat);
          col.position.y = 3.6;
          const bowl = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.4, 8), goldMat);
          bowl.rotation.x = Math.PI;
          bowl.position.y = 7.7;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.0, 7), flameMat);
          flame.position.y = 9.5;
          g.add(col, bowl, flame);
          this.thematicAnimatedMeshes.push({ mesh: flame, kind: 'flicker', baseY: 9.5, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'steampunk_vapor') {
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.78 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.75 });
      const teslaMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Giant Spinning Brass Cogwheel Monument
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.3, 6.2, 8), ironMat);
          post.position.y = 3.1;
          const cogGroup = new THREE.Group();
          cogGroup.position.y = 7.2;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.45, 8, 16), brassMat);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.7, 10), ironMat);
          hub.rotation.x = Math.PI / 2;
          cogGroup.add(rim, hub);
          g.add(post, cogGroup);
          this.thematicAnimatedMeshes.push({ mesh: cogGroup, kind: 'spin', baseY: 7.2, phase: idx });
        } else {
          // Tesla Steam Coil Tower
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 8.2, 10), ironMat);
          base.position.y = 4.1;
          const coil1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.25, 8, 18), brassMat);
          coil1.rotation.x = Math.PI / 2;
          coil1.position.y = 7.0;
          const coil2 = coil1.clone();
          coil2.position.y = 8.4;
          const arcOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), teslaMat);
          arcOrb.position.y = 10.6;
          g.add(base, coil1, coil2, arcOrb);
          this.thematicAnimatedMeshes.push({ mesh: arcOrb, kind: 'bob', baseY: 10.6, phase: idx });
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'atlantida_abismo') {
      const coralMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
      const glowTealMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Glowing Atlantean Coral Spire
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.1, 9.2, 7), coralMat);
          spire.position.y = 4.6;
          const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), glowTealMat);
          pearl.position.y = 10.8;
          g.add(spire, pearl);
          this.thematicAnimatedMeshes.push({ mesh: pearl, kind: 'bob', baseY: 10.8, phase: idx });
        } else {
          // Golden Trident Monument
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 2.2, 8), coralMat);
          ped.position.y = 1.1;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 9.5, 8), goldMat);
          shaft.position.y = 6.2;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.35, 0.35), goldMat);
          bar.position.y = 10.2;
          [-1.2, 0, 1.2].forEach((px, pi) => {
            const prong = new THREE.Mesh(new THREE.ConeGeometry(0.28, pi === 1 ? 2.4 : 1.7, 6), glowTealMat);
            prong.position.set(px, pi === 1 ? 11.4 : 11.1, 0);
            g.add(prong);
          });
          g.add(ped, shaft, bar);
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    if (themeId === 'era_medieval') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.82 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });

      spots.forEach((sp, idx) => {
        const g = new THREE.Group();
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        g.scale.setScalar(sp.sc);

        if (idx % 2 === 0) {
          // Castle Watchtower with Dragon Brazier
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 9.6, 8), stoneMat);
          tower.position.y = 4.8;
          const top = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.3, 1.4, 8), stoneMat);
          top.position.y = 10.0;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 2.2), bannerMat);
          flag.position.set(0, 6.2, 2.3);
          const fire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 7), flameMat);
          fire.position.y = 12.1;
          g.add(tower, top, flag, fire);
          this.thematicAnimatedMeshes.push({ mesh: fire, kind: 'flicker', baseY: 12.1, phase: idx });
        } else {
          // Giant Runic Sword in the Stone
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), stoneMat);
          rock.scale.set(1.3, 0.75, 1.1);
          rock.position.y = 1.1;
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.8, 0.18), steelMat);
          blade.position.y = 5.2;
          const guard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.45), flameMat);
          guard.position.y = 7.4;
          const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 8), stoneMat);
          grip.position.y = 8.4;
          g.add(rock, blade, guard, grip);
        }
        this.thematicPropsGroup.add(g);
      });
      return;
    }

    // Ano Novo / Carnaval / Páscoa / Eclipse / Cyber 2099 geometric 3D landmarks
    spots.forEach((sp, idx) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0, sp.z);
      g.rotation.y = sp.rot;
      g.scale.setScalar(sp.sc);

      if (themeId === 'pascoa') {
        const eggColors = [0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399, 0xc084fc];
        const eggColor = eggColors[idx % eggColors.length];
        const egg = new THREE.Mesh(
          new THREE.SphereGeometry(2.5, 14, 12),
          new THREE.MeshStandardMaterial({ color: eggColor, roughness: 0.35 }),
        );
        egg.scale.set(0.85, 1.32, 0.85);
        egg.position.y = 3.2;
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(2.15, 0.32, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        );
        stripe.rotation.x = Math.PI / 2;
        stripe.position.y = 3.2;
        g.add(egg, stripe);
        this.thematicAnimatedMeshes.push({ mesh: stripe, kind: 'spin', baseY: 3.2, phase: idx });
      } else if (themeId === 'eclipse') {
        const obelisk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 2.2, 11, 5),
          new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25, metalness: 0.7 }),
        );
        obelisk.position.y = 5.5;
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.35, 0),
          new THREE.MeshBasicMaterial({ color: 0xef4444 }),
        );
        crystal.position.y = 12.8;
        g.add(obelisk, crystal);
        this.thematicAnimatedMeshes.push({ mesh: crystal, kind: 'bob', baseY: 12.8, phase: idx });
      } else if (themeId === 'cyberpunk_futuro') {
        const holoCol = idx % 2 === 0 ? 0x22d3ee : 0xe879f9;
        const spire = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 11.5, 2.2),
          new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25, metalness: 0.85 }),
        );
        spire.position.y = 5.75;
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 2.0, 2.0),
          new THREE.MeshBasicMaterial({ color: holoCol, wireframe: true }),
        );
        cube.position.y = 13.4;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.5, 0.2, 8, 20),
          new THREE.MeshBasicMaterial({ color: holoCol }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 13.4;
        g.add(spire, cube, ring);
        this.thematicAnimatedMeshes.push({ mesh: cube, kind: 'spin', baseY: 13.4, phase: idx });
      } else {
        // ano_novo or carnaval festive neon/gold pillars
        const palette =
          themeId === 'ano_novo'
            ? [0xfacc15, 0xfef08a, 0x38bdf8]
            : [0xe879f9, 0x22d3ee, 0xfacc15, 0x34d399];
        const col = palette[idx % palette.length];
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.5, 9.5, 8),
          new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.65 }),
        );
        pillar.position.y = 4.75;
        const crown = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.6, 0),
          new THREE.MeshBasicMaterial({ color: col }),
        );
        crown.position.y = 11.4;
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(2.3, 0.25, 8, 22),
          new THREE.MeshBasicMaterial({ color: col }),
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 11.4;
        g.add(pillar, crown, halo);
        this.thematicAnimatedMeshes.push({ mesh: crown, kind: 'spin', baseY: 11.4, phase: idx });
      }
      this.thematicPropsGroup.add(g);
    });
  }

  private setFogMode(mode: 'dense' | 'clear'): void {
    const fog = this.scene.fog as THREE.FogExp2;
    if (mode === 'dense') {
      const next = !this.panelToggles.admFogDense;
      this.panelToggles.admFogDense = next;
      this.panelToggles.admFogClear = false;
      fog.density = next ? Math.max(0.0085, this.fogBaseDensity * 2.4) : this.fogBaseDensity;
      this.addFloatingText(this.player.x, 8, this.player.z, next ? 'NEBLINA DENSA ON!' : 'NEBLINA NORMAL', '#cbd5e1');
    } else {
      const next = !this.panelToggles.admFogClear;
      this.panelToggles.admFogClear = next;
      this.panelToggles.admFogDense = false;
      fog.density = next ? 0.0005 : this.fogBaseDensity;
      this.addFloatingText(this.player.x, 8, this.player.z, next ? 'VISÃO CRISTALINA ON!' : 'NEBLINA NORMAL', '#38bdf8');
    }
    this.emitHudSnapshot();
  }

  private equipWeaponById(weaponId: string, label: string): void {
    const canUnlockPhase1 = this.ownerUnlocked || (this.gameMode === 'solo' && this.adminUnlocked);
    if (!this.isWeaponsUnlocked() && !canUnlockPhase1) {
      this.sound.playHit();
      this.addFloatingText(this.player.x, 8, this.player.z, 'ARMAS LIBERAM NA FASE 2!', '#f87171');
      return;
    }
    const idx = WEAPONS.findIndex((w) => w.id === weaponId);
    if (idx < 0) return;
    if (WEAPONS[idx].adminOnly && !this.ownerUnlocked) return;
    if (this.gameMode === 'solo' && !this.isWeaponsUnlocked() && canUnlockPhase1) {
      this.soloWeaponsPhase1 = true;
    }
    this.player.weaponIndex = idx;
    this.playerRig.weaponMount.visible = true;
    this.aimReticleMesh.visible = true;
    this.updateWeaponVisual();
    this.sound.playSkill('vortex');
    this.addFloatingText(this.player.x, 8, this.player.z, `${label} EQUIPADA!`, '#fde047');
    this.emitHudSnapshot();
  }

  public runSoloPanelAction(role: PanelRole, actionId: string): void {
    if (this.gameMode !== 'solo') return;
    if (role === 'owner' && !this.ownerUnlocked) {
      this.sound.playHit();
      return;
    }
    if (role === 'admin' && !this.adminUnlocked && !this.ownerUnlocked) {
      this.sound.playHit();
      return;
    }
    this.adminUsedThisRun = true;

    const pRadius = this.getPlayerRadius();
    const spawnSpongePack = (count: number, kind?: SpongeEntity['kind'], label?: string) => {
      const swarm = this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'devour_swarm';
      for (let i = 0; i < count; i++) this.spawnSponge(swarm, kind);
      this.sound.playMilestone();
      this.addFloatingText(this.player.x, 8, this.player.z, label ?? `+${count} PRESAS!`, '#34d399');
      this.emitHudSnapshot();
    };
    const dropItemFront = (itemId: ItemId, label: string) => {
      const ang = this.player.facingAngle;
      const dx = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.x + Math.sin(ang) * 7));
      const dz = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.z + Math.cos(ang) * 7));
      this.spawnLootDrop(dx, dz, itemId);
      this.sound.playMilestone();
      this.addFloatingText(dx, 6, dz, `+1 ${label}!`, '#fbbf24');
      this.emitHudSnapshot();
    };

    switch (actionId) {
      // === ADMIN SOLO (70 MODERADAS) ===
      case 'adm_s_heal_25':
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.25));
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 8, this.player.z, '+25% HP!', '#34d399');
        this.emitHudSnapshot();
        return;
      case 'adm_s_heal_50':
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.5));
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 8, this.player.z, '+50% HP!', '#34d399');
        this.emitHudSnapshot();
        return;
      case 'adm_s_speed_125': {
        const next = !this.panelToggles.admSpeed125;
        this.panelToggles.admSpeed125 = next;
        this.panelToggles.admSpeed150 = false;
        this.soloSpeedMult = next ? 1.25 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'VELOCIDADE 1.25x ON!' : 'VELOCIDADE NORMAL', '#38bdf8');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_speed_150': {
        const next = !this.panelToggles.admSpeed150;
        this.panelToggles.admSpeed150 = next;
        this.panelToggles.admSpeed125 = false;
        this.soloSpeedMult = next ? 1.5 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'VELOCIDADE 1.5x ON!' : 'VELOCIDADE NORMAL', '#38bdf8');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_low_grav':
        this.setSoloLowGravity(!this.soloLowGravity);
        return;
      case 'adm_s_dash_fast': {
        const next = !this.panelToggles.admDashFast;
        this.panelToggles.admDashFast = next;
        this.soloDashCdMult = next ? 0.65 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'BOTE ÁGIL ON!' : 'BOTE NORMAL', '#facc15');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_size_plus_5':
        this.setAdminSize(Math.min(this.ownerUnlocked ? 500000 : 80, this.player.meters + 5));
        return;
      case 'adm_s_size_plus_15':
        this.setAdminSize(Math.min(this.ownerUnlocked ? 500000 : 80, this.player.meters + 15));
        return;
      case 'adm_s_size_reset':
        this.setAdminSize(1.0);
        return;
      case 'adm_s_tp_center':
        this.player.x = 0;
        this.player.z = 0;
        this.playerRig.group.position.set(0, 0, 0);
        this.addFloatingText(0, 8, 0, 'CENTRO (0,0)!', '#38bdf8');
        return;
      case 'adm_s_dmg_125': {
        const next = !this.panelToggles.admDmg125;
        this.panelToggles.admDmg125 = next;
        this.panelToggles.admDmg150 = false;
        this.panelToggles.omegaDamage = false;
        this.soloDamageMult = next ? 1.25 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'DANO +25% ON!' : 'DANO NORMAL', '#f97316');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_dmg_150': {
        const next = !this.panelToggles.admDmg150;
        this.panelToggles.admDmg150 = next;
        this.panelToggles.admDmg125 = false;
        this.panelToggles.omegaDamage = false;
        this.soloDamageMult = next ? 1.5 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'DANO +50% ON!' : 'DANO NORMAL', '#f97316');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_auto_aim':
        this.setSoloAutoAim(!this.soloAutoAim);
        return;
      case 'adm_s_vampire_light':
        this.setSoloVampireMode(!this.soloVampireMode);
        return;
      case 'adm_s_bite_15': {
        const next = !this.panelToggles.admBite15;
        this.panelToggles.admBite15 = next;
        this.soloBiteReachMult = next ? 1.5 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'MORDIDA +50%!' : 'MORDIDA NORMAL', '#a3e635');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_cd_reduce': {
        const next = !this.panelToggles.admCdReduce;
        this.panelToggles.admCdReduce = next;
        this.soloSkillCdMult = next ? 0.75 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'RECARGA -25%!' : 'RECARGA NORMAL', '#22d3ee');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_fury_boost':
        this.furyMultiplier = Math.max(2, this.furyMultiplier + 1);
        this.player.skills.fury.active = Math.max(this.player.skills.fury.active, 6.0);
        this.sound.playSkill('fury');
        this.addFloatingText(this.player.x, 8, this.player.z, 'IMPULSO FÚRIA +2x!', '#ef4444');
        this.emitHudSnapshot();
        return;
      case 'adm_s_shield_3s':
        this.player.skills.energyShield.active = Math.max(this.player.skills.energyShield.active, 4.0);
        this.sound.playSkill('fury');
        this.addFloatingText(this.player.x, 8, this.player.z, 'ESCUDO TÁTICO 4s!', '#38bdf8');
        this.emitHudSnapshot();
        return;
      case 'adm_s_equip_pistol':
        this.equipWeaponById('pistola_mk2', 'Pistola Mk II');
        return;
      case 'adm_s_equip_smg':
        this.equipWeaponById('smg_tatica', 'SMG Tática');
        return;
      case 'adm_s_equip_shotgun':
        this.equipWeaponById('escopeta_combate', 'Escopeta de Combate');
        return;
      case 'adm_s_equip_rifle':
        this.equipWeaponById('rifle_militar', 'Rifle Militar');
        return;
      case 'adm_s_equip_plasma':
        this.equipWeaponById('pistola_plasma', 'Pistola Plasma');
        return;
      case 'adm_s_equip_sticky':
        this.equipWeaponById('bomba_adesiva', 'Bomba Adesiva C4');
        return;
      case 'adm_s_equip_frag':
        this.equipWeaponById('granada_fragmentacao', 'Granada Fragmentada');
        return;
      case 'adm_s_equip_smoke':
        this.equipWeaponById('granada_fumaca', 'Granada de Fumaça');
        return;
      case 'adm_s_equip_mine':
        this.equipWeaponById('mina_proximidade', 'Mina de Proximidade');
        return;
      case 'adm_s_equip_molotov':
        this.equipWeaponById('coquetel_molotov', 'Coquetel Molotov');
        return;
      case 'adm_s_detonate_c4':
        this.detonateStickyBombs();
        return;
      case 'adm_s_clear_hazards':
        this.clearThrowables();
        this.addFloatingText(this.player.x, 8, this.player.z, 'ARREMESSÁVEIS LIMPOS!', '#94a3b8');
        this.emitHudSnapshot();
        return;
      case 'adm_s_prey_5':
        spawnSpongePack(5);
        return;
      case 'adm_s_prey_12':
        spawnSpongePack(12);
        return;
      case 'adm_s_prey_20':
        spawnSpongePack(20);
        return;
      case 'adm_s_deer_pack':
        spawnSpongePack(8, 'sponge', '+8 CERVOS!');
        return;
      case 'adm_s_wolf_pack':
        spawnSpongePack(6, 'wolf', '+6 LOBOS!');
        return;
      case 'adm_s_boar_pack':
        spawnSpongePack(6, 'mushroom_imp', '+6 JAVALIS!');
        return;
      case 'adm_s_drop_medkit':
        dropItemFront('medkit', 'Kit Médico');
        return;
      case 'adm_s_drop_burger':
        dropItemFront('burger', 'Hambúrguer');
        return;
      case 'adm_s_drop_ammo':
        dropItemFront('ammo_crate', 'Caixa Munição');
        return;
      case 'adm_s_drop_fang':
        dropItemFront('relic_fang', 'Presa Sombria');
        return;
      case 'adm_s_drop_crown':
        dropItemFront('relic_crown', 'Coroa do Abismo');
        return;
      case 'adm_s_magnet_light': {
        const next = !this.panelToggles.admMagnetLight;
        this.panelToggles.admMagnetLight = next;
        this.soloMagnetMult = next ? 2.0 : 1.0;
        this.addFloatingText(this.player.x, 8, this.player.z, next ? 'ÍMÃ COLETA 2x!' : 'ÍMÃ NORMAL', '#a78bfa');
        this.emitHudSnapshot();
        return;
      }
      case 'adm_s_xp_burst':
        this.setAdminSize(Math.min(this.ownerUnlocked ? 500000 : 80, this.player.meters + 3));
        return;
      case 'adm_s_clear_bullets':
        this.clearBullets(this.enemyBullets);
        this.addFloatingText(this.player.x, 8, this.player.z, 'PROJÉTEIS LIMPOS!', '#22d3ee');
        return;
      case 'adm_s_sky_night': this.applySkyTheme('night'); return;
      case 'adm_s_sky_blood': this.applySkyTheme('blood'); return;
      case 'adm_s_sky_emerald': this.applySkyTheme('emerald'); return;
      case 'adm_s_sky_sunset': this.applySkyTheme('sunset'); return;
      case 'adm_s_sky_arctic': this.applySkyTheme('arctic'); return;
      case 'adm_s_sky_neon': this.applySkyTheme('neon'); return;
      case 'adm_s_fog_dense': this.setFogMode('dense'); return;
      case 'adm_s_fog_clear': this.setFogMode('clear'); return;
      case 'adm_s_cam_chase':
        this.setCameraMode('gta_medium');
        return;
      case 'adm_s_cam_fps':
        this.setCameraMode('first_person');
        return;
      case 'adm_s_cam_tactical':
        this.setCameraMode('fixed_top');
        return;
      case 'adm_s_clear_particles':
        for (const pt of this.particles) this.fxGroup.remove(pt.mesh);
        this.particles = [];
        this.addFloatingText(this.player.x, 8, this.player.z, 'PARTÍCULAS LIMPAS!', '#cbd5e1');
        return;
      case 'adm_s_shake_small':
        this.screenShake = Math.max(this.screenShake, 1.1);
        this.sound.playSkill('quake');
        return;
      case 'adm_s_hunter_2':
        for (let i = 0; i < 2; i++) this.spawnHunter(this.phase >= 2);
        this.addFloatingText(this.player.x, 8, this.player.z, '+2 CAÇADORES!', '#f87171');
        return;
      case 'adm_s_hunter_5':
        for (let i = 0; i < 5; i++) this.spawnHunter(this.phase >= 2);
        this.addFloatingText(this.player.x, 8, this.player.z, '+5 CAÇADORES!', '#f87171');
        return;
      case 'adm_s_soldiers_4':
        for (let i = 0; i < 4; i++) this.spawnHunter(true, 'soldier');
        this.addFloatingText(this.player.x, 8, this.player.z, '+4 SOLDADOS!', '#facc15');
        return;
      case 'adm_s_helicopters_2':
        for (let i = 0; i < 2; i++) this.spawnCityVehicle('attack_heli');
        this.addFloatingText(this.player.x, 8, this.player.z, '+2 HELICÓPTEROS!', '#38bdf8');
        return;
      case 'adm_s_tanks_2':
        for (let i = 0; i < 2; i++) this.spawnCityVehicle('tank');
        this.addFloatingText(this.player.x, 8, this.player.z, '+2 TANQUES!', '#84cc16');
        return;
      case 'adm_s_freeze_3s':
        this.freezeEnemiesTimer = Math.max(this.freezeEnemiesTimer, 3.0);
        this.clearBullets(this.enemyBullets);
        this.sound.playSkill('emp');
        this.addFloatingText(this.player.x, 8, this.player.z, 'INIMIGOS CONGELADOS 3s!', '#67e8f9');
        return;
      case 'adm_s_slow_enemies':
        this.soloTimeSlowTimer = Math.max(this.soloTimeSlowTimer, 5.0);
        this.addFloatingText(this.player.x, 8, this.player.z, 'DESACELERAR INIMIGOS 5s!', '#38bdf8');
        this.emitHudSnapshot();
        return;
      case 'adm_s_push_enemies': {
        for (const h of this.hunters) {
          const dx = h.x - this.player.x;
          const dz = h.z - this.player.z;
          const d = Math.hypot(dx, dz) || 0.1;
          if (d < 46) {
            h.vx = (dx / d) * 38;
            h.vz = (dz / d) * 38;
            h.stunTimer = Math.max(h.stunTimer, 1.2);
          }
        }
        this.createParticles(this.player.x, 2, this.player.z, 0x38bdf8, 18, 22);
        this.addFloatingText(this.player.x, 8, this.player.z, 'ONDA DE REPULSÃO!', '#38bdf8');
        return;
      }
      case 'adm_s_stun_hunters':
        for (const h of this.hunters) {
          if (Math.hypot(h.x - this.player.x, h.z - this.player.z) < 55) {
            h.stunTimer = Math.max(h.stunTimer, 2.0);
          }
        }
        this.sound.playSkill('emp');
        this.addFloatingText(this.player.x, 8, this.player.z, 'PULSO PEM 2s!', '#22d3ee');
        return;
      case 'adm_s_tp_north':
        this.player.x = 0; this.player.z = -HALF_WORLD + 32;
        this.playerRig.group.position.set(this.player.x, 0, this.player.z);
        return;
      case 'adm_s_tp_south':
        this.player.x = 0; this.player.z = HALF_WORLD - 32;
        this.playerRig.group.position.set(this.player.x, 0, this.player.z);
        return;
      case 'adm_s_tp_east':
        this.player.x = HALF_WORLD - 32; this.player.z = 0;
        this.playerRig.group.position.set(this.player.x, 0, this.player.z);
        return;
      case 'adm_s_tp_west':
        this.player.x = -HALF_WORLD + 32; this.player.z = 0;
        this.playerRig.group.position.set(this.player.x, 0, this.player.z);
        return;
      case 'adm_s_cast_s1':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s1');
        return;
      case 'adm_s_cast_s2':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s2');
        return;
      case 'adm_s_cast_s3':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s3');
        return;
      case 'adm_s_cast_s4':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s4');
        return;
      case 'adm_s_cast_s5':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s5');
        return;
      case 'adm_s_cast_s6':
        this.ensureSoloPlayingFromMenu();
        this.useSkill('s6');
        return;
      case 'adm_s_reset_s1_s3':
        this.player.skills.vortex.cd = 0;
        this.player.skills.scream.cd = 0;
        this.player.skills.fury.cd = 0;
        this.player.skills.bulletStorm.cd = 0;
        this.player.skills.grenadeRing.cd = 0;
        this.player.skills.energyShield.cd = 0;
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 8, this.player.z, 'SKILLS 1–3 RECARREGADAS!', '#22d3ee');
        this.emitHudSnapshot();
        return;
      case 'adm_s_reset_s4_s6':
        this.player.skills.surge.cd = 0;
        this.player.skills.quake.cd = 0;
        this.player.skills.magnet.cd = 0;
        this.player.skills.orbitalStrike.cd = 0;
        this.player.skills.emp.cd = 0;
        this.player.skills.overdrive.cd = 0;
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 8, this.player.z, 'SKILLS 4–6 RECARREGADAS!', '#22d3ee');
        this.emitHudSnapshot();
        return;
      case 'adm_s_reset_flags':
        this.adminGodMode = false;
        this.adminSpeedBoost = false;
        this.superDamage = false;
        this.megaMagnet = false;
        this.infiniteFury = false;
        this.infiniteShield = false;
        this.skillsAllUnlocked = false;
        this.noCooldownMode = false;
        this.soloOneHitKill = false;
        this.soloUnlimitedDash = false;
        this.soloWeaponsPhase1 = false;
        this.soloSpeedMult = 1.0;
        this.soloDamageMult = 1.0;
        this.soloDashCdMult = 1.0;
        this.soloSkillCdMult = 1.0;
        this.soloBiteReachMult = 1.0;
        this.soloMagnetMult = 1.0;
        this.soloLowGravity = false;
        this.soloAutoAim = false;
        this.soloVampireMode = false;
        this.soloGiantBite = false;
        this.soloTimeSlowTimer = 0;
        this.soloInvisibleTimer = 0;
        this.freezeEnemiesTimer = 0;
        this.panelToggles = {};
        (this.scene.fog as THREE.FogExp2).density = this.fogBaseDensity;
        {
          const armed = this.isWeaponsUnlocked();
          this.playerRig.weaponMount.visible = armed;
          this.aimReticleMesh.visible = armed;
          this.updateWeaponVisual();
        }
        this.addFloatingText(this.player.x, 8, this.player.z, 'MODOS ADMIN DESATIVADOS!', '#cbd5e1');
        this.emitHudSnapshot();
        return;

      // === OWNER SOLO (70 PODERES SUPREMOS) ===
      case 'own_s_god_mode': this.setGodMode(!this.adminGodMode); return;
      case 'own_s_one_hit': this.setSoloOneHitKill(!this.soloOneHitKill); return;
      case 'own_s_super_dmg': this.setSuperDamage(!this.superDamage); return;
      case 'own_s_omega_dmg': {
        const next = !this.panelToggles.omegaDamage;
        this.panelToggles.omegaDamage = next;
        this.panelToggles.admDmg125 = false;
        this.panelToggles.admDmg150 = false;
        this.soloDamageMult = next ? 25.0 : 1.0;
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 9, this.player.z, next ? 'DANO ÔMEGA 25X ON!' : 'DANO NORMAL', '#f43f5e');
        this.emitHudSnapshot();
        return;
      }
      case 'own_s_inf_fury': this.setInfiniteFury(!this.infiniteFury); return;
      case 'own_s_inf_shield': this.setInfiniteShield(!this.infiniteShield); return;
      case 'own_s_skills_all': this.setSkillsAllUnlocked(!this.skillsAllUnlocked); return;
      case 'own_s_zero_cd': this.adminResetCooldowns(); return;
      case 'own_s_no_cd_mode': {
        const next = !this.noCooldownMode;
        this.noCooldownMode = next;
        this.panelToggles.noCooldownMode = next;
        if (next) {
          Object.values(this.player.skills).forEach((s) => { s.cd = 0; });
          this.player.dashCooldown = 0;
        }
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 9, this.player.z, next ? 'SEM COOLDOWN CONTÍNUO!' : 'COOLDOWN NORMAL', '#22d3ee');
        this.emitHudSnapshot();
        return;
      }
      case 'own_s_titan_hp': this.adminTitanHp(); return;
      case 'own_s_omega_hp':
        this.player.maxHp = 1000000;
        this.player.hp = 1000000;
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 9, this.player.z, '1.000.000 HP DIVINO!', '#fde047');
        this.emitHudSnapshot();
        return;
      case 'own_s_heal_full': this.adminHeal(); return;
      case 'own_s_invisible':
        this.soloInvisibleTimer = 30.0;
        this.sound.playSkill('blackhole');
        this.addFloatingText(this.player.x, 9, this.player.z, 'INVISIBILIDADE 30s!', '#c084fc');
        this.emitHudSnapshot();
        return;
      case 'own_s_auto_aim': this.setSoloAutoAim(!this.soloAutoAim); return;
      case 'own_s_minigun_admin': this.equipAdminMinigun(); return;
      case 'own_s_weapons_p1': this.setSoloWeaponsPhase1(!this.soloWeaponsPhase1); return;
      case 'own_s_equip_railgun': this.equipWeaponById('canhao_eletrico', 'Canhão Elétrico'); return;
      case 'own_s_equip_homing': this.equipWeaponById('lanca_misseis_teleguiado', 'Lança-Mísseis'); return;
      case 'own_s_equip_atomizer': this.equipWeaponById('up_n_atomizer', 'Up-n-Atomizer'); return;
      case 'own_s_equip_widow': this.equipWeaponById('arauto_da_viuva', 'Arauto da Viúva'); return;
      case 'own_s_equip_heavy_sniper': this.equipWeaponById('rifle_precisao_pesado_mk2', 'Sniper Pesada Mk II'); return;
      case 'own_s_equip_fireworks': this.equipWeaponById('lanca_fogos_artificio', 'Lança-Fogos'); return;
      case 'own_s_equip_emp': this.equipWeaponById('lanca_pem_compacto', 'Lança-PEM'); return;
      case 'own_s_equip_flamethrower': this.equipWeaponById('lanca_chamas', 'Lança-Chamas Pesado'); return;
      case 'own_s_equip_gauss': this.equipWeaponById('rifle_magnetico', 'Rifle Gauss Magnético'); return;
      case 'own_s_equip_cluster': this.equipWeaponById('granada_cacho', 'Granada de Cacho'); return;
      case 'own_s_unlimited_dash': this.setSoloUnlimitedDash(!this.soloUnlimitedDash); return;
      case 'own_s_double_size': this.adminDoubleSize(); return;
      case 'own_s_triple_size': this.setAdminSize(Math.min(500000, Math.max(3, this.player.meters * 3))); return;
      case 'own_s_size_100': this.setAdminSize(100); return;
      case 'own_s_size_1000': this.setAdminSize(1000); return;
      case 'own_s_size_25k': this.setAdminSize(25000); return;
      case 'own_s_size_180k': this.setAdminSize(180000); return;
      case 'own_s_size_500k': this.setAdminSize(500000); return;
      case 'own_s_speed_boost': this.setAdminSpeedBoost(!this.adminSpeedBoost); return;
      case 'own_s_giant_bite': this.setSoloGiantBite(!this.soloGiantBite); return;
      case 'own_s_mega_magnet': this.setMegaMagnet(!this.megaMagnet); return;
      case 'own_s_nuke_arena':
        this.ensureSoloPlayingFromMenu();
        this.adminNukeArena();
        return;
      case 'own_s_meteor_storm':
        this.ensureSoloPlayingFromMenu();
        this.adminMeteorShower();
        return;
      case 'own_s_earthquake':
        this.ensureSoloPlayingFromMenu();
        this.adminEarthquake();
        return;
      case 'own_s_demolish_all':
        this.ensureSoloPlayingFromMenu();
        this.adminDemolishAll();
        return;
      case 'own_s_freeze_20s':
        this.freezeEnemiesTimer = 20.0;
        this.clearBullets(this.enemyBullets);
        this.sound.playSkill('emp');
        this.addFloatingText(this.player.x, 9, this.player.z, 'CONGELADO 20s!', '#67e8f9');
        this.emitHudSnapshot();
        return;
      case 'own_s_time_slow':
        this.soloTimeSlowTimer = 20.0;
        this.sound.playSkill('emp');
        this.addFloatingText(this.player.x, 9, this.player.z, 'CÂMERA LENTA MATRIX 20s!', '#67e8f9');
        this.emitHudSnapshot();
        return;
      case 'own_s_vampire_mode': this.setSoloVampireMode(!this.soloVampireMode); return;
      case 'own_s_low_grav': this.setSoloLowGravity(!this.soloLowGravity); return;
      case 'own_s_all_items': this.adminGiveAllItems(); return;
      case 'own_s_rain_relics': {
        this.ensureSoloPlayingFromMenu();
        const items: ItemId[] = ['relic_crown', 'relic_fang', 'ammo_crate', 'burger', 'medkit'];
        for (let i = 0; i < 20; i++) {
          const ang = (Math.PI * 2 * i) / 20;
          const dist = 10 + (i % 3) * 8;
          const lx = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.x + Math.cos(ang) * dist));
          const lz = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.z + Math.sin(ang) * dist));
          this.spawnLootDrop(lx, lz, items[i % items.length]);
        }
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 9, this.player.z, 'CHUVA DE 20 RELÍQUIAS!', '#fbbf24');
        this.emitHudSnapshot();
        return;
      }
      case 'own_s_prey_horde': spawnSpongePack(40, undefined, '+40 PRESAS NA ARENA!'); return;
      case 'own_s_c4_ring': {
        this.ensureSoloPlayingFromMenu();
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          const cx = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, this.player.x + Math.cos(ang) * 18));
          const cz = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, this.player.z + Math.sin(ang) * 18));
          this.spawnStickyBomb(cx, 0.35, cz, 280, 14, 'local', true);
        }
        this.addFloatingText(this.player.x, 9, this.player.z, '12 C4 PLANTADAS! APERTE [G]!', '#f43f5e');
        this.emitHudSnapshot();
        return;
      }
      case 'own_s_minefield': {
        this.ensureSoloPlayingFromMenu();
        for (let i = 0; i < 15; i++) {
          const ang = (Math.PI * 2 * i) / 15;
          const dist = 14 + (i % 3) * 8;
          const mx = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, this.player.x + Math.cos(ang) * dist));
          const mz = Math.max(-HALF_WORLD + 6, Math.min(HALF_WORLD - 6, this.player.z + Math.sin(ang) * dist));
          this.spawnProximityMine(mx, mz, 240, 11, 'local', true);
        }
        this.addFloatingText(this.player.x, 9, this.player.z, 'CAMPO MINADO (15 MINAS)!', '#f59e0b');
        this.emitHudSnapshot();
        return;
      }
      case 'own_s_clear_enemies': this.adminClearEnemies(); return;
      case 'own_s_complete_obj':
        this.ensureSoloPlayingFromMenu();
        this.adminCompletePhaseObjective();
        return;
      case 'own_s_next_phase':
        this.jumpToPhase(Math.min(20, this.phase + 1) as GamePhase);
        return;
      case 'own_s_jump_p1': this.jumpToPhase(1); return;
      case 'own_s_jump_p2': this.jumpToPhase(2); return;
      case 'own_s_jump_p3': this.jumpToPhase(3); return;
      case 'own_s_jump_p4': this.jumpToPhase(4); return;
      case 'own_s_jump_p6': this.jumpToPhase(6); return;
      case 'own_s_jump_p10': this.jumpToPhase(10); return;
      case 'own_s_jump_p12': this.jumpToPhase(12); return;
      case 'own_s_jump_p15': this.jumpToPhase(15); return;
      case 'own_s_jump_p19': this.jumpToPhase(19); return;
      case 'own_s_jump_p20': this.jumpToPhase(20); return;
      case 'own_s_max_fury': this.adminMaxFuryInstant(); return;
      case 'own_s_boss_phase':
        this.ensureSoloPlayingFromMenu();
        this.adminSpawnPhaseBoss();
        return;
      case 'own_s_boss_crow':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p2_boss1', bossKind: 'lakers_crow', isLakersCrow: true, name: 'CHEFÃO: CORVO DOS LAKERS #67', hp: 2600, radius: 9.2, speed: 16, colorHex: 0xfacc15 });
        return;
      case 'own_s_boss_exu':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p2_boss2', bossKind: 'exu_bolinha', isExuBolinha: true, name: 'CHEFÃO FINAL: EXU BOLINHA', hp: 3400, radius: 9.5, speed: 17, colorHex: 0x0c0c0e });
        return;
      case 'own_s_boss_general':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p2_general', bossKind: 'general', name: 'CHEFÃO: GENERAL COMANDANTE', hp: 2800, radius: 9.2, speed: 16.5, colorHex: 0xfacc15 });
        return;
      case 'own_s_boss_el_rubio':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p4_boss', bossKind: 'el_rubio', name: 'CHEFÃO: EL RUBIO DE CAYO PERICO', hp: 5000, radius: 10.2, speed: 18.5, colorHex: 0x38bdf8 });
        return;
      case 'own_s_boss_kaiju':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p3_boss', bossKind: 'kaiju', name: 'CHEFÃO: KAIJU DESTRUIDOR', hp: 4000, radius: 10.6, speed: 18, colorHex: 0xc084fc });
        return;
      case 'own_s_boss_zeus':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p20_boss', bossKind: 'zeus', name: 'CHEFÃO FINAL: ZEUS DO OLIMPO', hp: 50000, radius: 18.0, speed: 28, colorHex: 0xfef08a });
        return;
      case 'own_s_boss_exu_omega':
        this.ensureSoloPlayingFromMenu();
        this.spawnBoss({ tier: 'p19_boss', bossKind: 'exu_omega', phaseAccentHex: 0xf43f5e, name: 'CHEFÃO: EXU OMEGA SUPREMO', hp: 42000, radius: 17.0, speed: 26, colorHex: 0xf43f5e });
        return;
      case 'own_s_boss_smite':
        if (this.boss) {
          this.damageBoss(Math.max(100, Math.round(this.boss.maxHp * 0.75)));
        }
        return;
      case 'own_s_boss_kill':
        if (this.boss) {
          this.damageBoss(this.boss.hp + 99999);
        }
        return;
      case 'own_s_cast_all_skills': {
        this.ensureSoloPlayingFromMenu();
        this.skillsAllUnlocked = true;
        const slots: SkillSlot[] = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'];
        slots.forEach((slot) => {
          Object.values(this.player.skills).forEach((s) => { s.cd = 0; });
          this.useSkill(slot);
        });
        this.addFloatingText(pRadius > 5 ? this.player.x : this.player.x, 12, this.player.z, 'COMBO 10 SKILLS!', '#fde047');
        return;
      }
      case 'own_s_god_combo': {
        this.ensureSoloPlayingFromMenu();
        this.adminGodMode = true;
        this.superDamage = true;
        this.infiniteFury = true;
        this.infiniteShield = true;
        this.skillsAllUnlocked = true;
        this.noCooldownMode = true;
        this.panelToggles.noCooldownMode = true;
        this.player.hp = this.player.maxHp;
        Object.values(this.player.skills).forEach((s) => { s.cd = 0; });
        const slots: SkillSlot[] = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'];
        slots.forEach((slot) => this.useSkill(slot));
        this.sound.playMilestone();
        this.addFloatingText(this.player.x, 12, this.player.z, 'DEUS SUPREMO ATIVADO!', '#fde047');
        this.emitHudSnapshot();
        return;
      }
    }
  }

  // === FUNÇÕES LEGADAS GATEADAS (CHAMADAS VIA OWNER) ===
  public setSoloOneHitKill(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloOneHitKill = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'HIT-KILL ON (999K)!' : 'HIT-KILL OFF', '#ef4444');
    this.emitHudSnapshot();
  }

  public setSoloAutoAim(enabled: boolean): void {
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloAutoAim = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'MIRA AUTOMÁTICA ON!' : 'MIRA MANUAL', '#22d3ee');
    this.emitHudSnapshot();
  }

  public setSoloVampireMode(enabled: boolean): void {
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloVampireMode = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'MODO VAMPIRO ON!' : 'VAMPIRO OFF', '#fb7185');
    this.emitHudSnapshot();
  }

  public setSoloLowGravity(enabled: boolean): void {
    if (!this.ownerUnlocked && !this.adminUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloLowGravity = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'GRAVIDADE LUNAR ON!' : 'GRAVIDADE NORMAL', '#818cf8');
    this.emitHudSnapshot();
  }

  public setSoloGiantBite(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloGiantBite = enabled;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'MORDIDA GIGANTE 3X!' : 'MORDIDA NORMAL', '#a3e635');
    this.emitHudSnapshot();
  }

  public adminSoloTimeSlow(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloTimeSlowTimer = 15.0;
    this.sound.playSkill('emp');
    this.addFloatingText(this.player.x, 9, this.player.z, 'CÂMERA LENTA INIMIGOS 15s!', '#67e8f9');
    this.emitHudSnapshot();
  }

  public adminSoloInvisibility(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloInvisibleTimer = 15.0;
    this.sound.playSkill('blackhole');
    this.addFloatingText(this.player.x, 9, this.player.z, 'INVISIBILIDADE 15s!', '#c084fc');
    this.emitHudSnapshot();
  }

  public setSoloUnlimitedDash(enabled: boolean): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloUnlimitedDash = enabled;
    if (enabled) this.player.dashCooldown = 0;
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 8, this.player.z, enabled ? 'BOTE & TIRO TURBO!' : 'CADÊNCIA NORMAL', '#facc15');
    this.emitHudSnapshot();
  }

  public setSoloWeaponsPhase1(enabled: boolean): void {
    if (this.gameMode === 'multiplayer' || !this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.soloWeaponsPhase1 = enabled;
    const armed = this.isWeaponsUnlocked();
    this.playerRig.weaponMount.visible = armed;
    this.aimReticleMesh.visible = armed;
    this.updateWeaponVisual();
    this.sound.playMilestone();
    this.addFloatingText(
      this.player.x,
      8,
      this.player.z,
      enabled ? '60 ARMAS NA FASE 1!' : 'ARMAS PADRÃO',
      '#38bdf8',
    );
    this.emitHudSnapshot();
  }

  public adminSpawnPreyHorde(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    const swarm = this.gameMode === 'solo' && this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'devour_swarm';
    for (let i = 0; i < 30; i++) {
      this.spawnSponge(swarm);
    }
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 9, this.player.z, '+30 PRESAS NA ARENA!', '#34d399');
    this.emitHudSnapshot();
  }

  public adminNukeArena(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    for (let i = this.hunters.length - 1; i >= 0; i--) {
      this.registerPhase2Kill(this.hunters[i], i);
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      this.destroyVehicle(this.vehicles[i], i);
    }
    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (const b of this.buildings) {
        if (!b.demolished) this.demolishBuilding(b);
      }
    }
    this.clearBullets(this.enemyBullets);
    if (this.boss) {
      this.damageBoss(25000);
    }
    this.screenShake = 2.8;
    this.sound.playSkill('supernova');
    this.createParticles(this.player.x, 4, this.player.z, 0xef4444, 48, 34);
    this.addFloatingText(this.player.x, 11, this.player.z, 'BOMBA ATÔMICA NA ARENA!', '#f87171');
    this.emitHudSnapshot();
  }

  public adminRainRelics(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    const items: ItemId[] = ['relic_crown', 'relic_fang', 'ammo_crate', 'burger', 'medkit'];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const dist = 10 + (i % 2) * 8;
      const lx = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.x + Math.cos(ang) * dist));
      const lz = Math.max(-HALF_WORLD + 8, Math.min(HALF_WORLD - 8, this.player.z + Math.sin(ang) * dist));
      this.spawnLootDrop(lx, lz, items[i % items.length]);
    }
    this.sound.playMilestone();
    this.addFloatingText(this.player.x, 9, this.player.z, 'CHUVA DE 12 RELÍQUIAS!', '#fbbf24');
    this.emitHudSnapshot();
  }

  public adminEarthquake(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.screenShake = 2.6;
    this.sound.playSkill('quake');
    this.clearBullets(this.enemyBullets);
    for (let i = this.hunters.length - 1; i >= 0; i--) {
      const h = this.hunters[i];
      h.stunTimer = 5.0;
      h.hp -= 500;
      if (h.hp <= 0) this.registerPhase2Kill(h, i);
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.hp -= 500;
      if (v.hp <= 0) this.destroyVehicle(v, i);
    }
    if (this.boss) {
      this.damageBoss(500);
    }
    this.addFloatingText(this.player.x, 9, this.player.z, 'TERREMOTO GLOBAL! (-500)', '#fb923c');
    this.emitHudSnapshot();
  }

  public adminMaxFuryInstant(): void {
    if (!this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.furyMultiplier = Math.max(10, this.furyMultiplier);
    this.player.skills.fury.active = 15.0;
    this.sound.playSkill('fury');
    this.addFloatingText(this.player.x, 9, this.player.z, 'FÚRIA MÁXIMA 10X (15s)!', '#ef4444');
    this.emitHudSnapshot();
  }

  public adminCompletePhaseObjective(): void {
    if (this.gameMode !== 'solo' || !this.ownerUnlocked) return;
    this.adminUsedThisRun = true;
    this.sound.playMilestone();
    if (this.boss) {
      this.actorsGroup.remove(this.boss.mesh);
      this.boss = null;
    }
    this.bossSpawned = true;
    this.bossDefeated = true;
    if (this.phase === 1) {
      this.spawnedPhase1Bosses[25] = true;
      this.spawnedPhase1Bosses[50] = true;
      this.spawnedPhase1Bosses[75] = true;
      this.defeatedPhase1Bosses[75] = true;
      this.player.meters = Math.max(100, this.player.meters);
      this.syncPlayerScale();
      this.tryUnlockNextPhase();
    } else if (this.phase === 2) {
      this.player.kills = Math.max(this.player.kills, this.player.phase2Goal);
      this.tryUnlockNextPhase();
    } else if (this.phase < 20) {
      this.phaseProgress = PHASE_META[this.phase].goal;
      this.tryUnlockNextPhase();
    } else {
      this.spawnPhaseBoss(20);
      this.damageBoss(999999);
    }
    this.addFloatingText(this.player.x, 10, this.player.z, 'OBJETIVO CONCLUÍDO!', '#34d399');
    this.emitHudSnapshot();
  }

  public wasAdminUsed(): boolean {
    return this.adminUsedThisRun || this.adminGodMode;
  }

  private isFixedCameraMode(): boolean {
    return (
      this.cameraMode === 'fixed_rear' ||
      this.cameraMode === 'fixed_iso' ||
      this.cameraMode === 'fixed_top'
    );
  }

  private lockEscapeKeyForFps(): void {
    try {
      const kb = (navigator as Navigator & {
        keyboard?: { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
      }).keyboard;
      const res = kb?.lock?.(['Escape']);
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Ignore unsupported Keyboard Lock API
    }
  }

  private unlockEscapeKeyForFps(): void {
    try {
      const kb = (navigator as Navigator & {
        keyboard?: { unlock?: () => void };
      }).keyboard;
      kb?.unlock?.();
    } catch {
      // Ignore
    }
  }

  public requestFirstPersonLock(): void {
    if (this.status !== 'PLAYING' || this.cameraMode !== 'first_person' || this.isSoloPaused()) return;
    this.fpLockDesired = true;
    this.fpFreeMoveInitialized = false;
    this.renderer.domElement.style.cursor = 'none';
    this.requestCanvasPointerLock('fps');
  }

  public exitPointerLock(forceRelease = false): void {
    if (
      !forceRelease &&
      this.cameraMode === 'first_person' &&
      this.fpLockDesired &&
      this.status === 'PLAYING' &&
      !this.isSoloPaused()
    ) {
      return;
    }
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore pointer lock exit errors
    }
    this.pointerLocked = false;
    this.pointerLockReason = 'none';
    this.orbitPointerLockActive = false;
    if (forceRelease || this.cameraMode !== 'first_person' || !this.fpLockDesired || this.cursorReleased) {
      this.renderer.domElement.style.cursor = this.cursorReleased ? 'default' : '';
    }
  }

  public toggleCursorRelease(forceState?: boolean): void {
    const next = forceState !== undefined ? forceState : !this.cursorReleased;
    if (this.cursorReleased === next) return;
    this.cursorReleased = next;
    this.orbitFreeMoveInitialized = false;
    this.fpFreeMoveInitialized = false;
    if (next) {
      this.fpLockDesired = false;
      this.endRobloxOrbitDrag();
      this.exitPointerLock(true);
      this.renderer.domElement.style.cursor = 'default';
    } else if (
      this.status === 'PLAYING' &&
      !this.isSoloPaused() &&
      !this.uiOverlayOpen &&
      !this.tabWheelOpened
    ) {
      if (this.cameraMode === 'first_person') {
        this.fpLockDesired = true;
        this.renderer.domElement.style.cursor = 'none';
        this.requestCanvasPointerLock('fps');
      } else if (!this.isFixedCameraMode()) {
        this.renderer.domElement.style.cursor = 'none';
        this.requestCanvasPointerLock('roblox_orbit');
      } else {
        this.renderer.domElement.style.cursor = '';
      }
    }
    this.emitHudSnapshot();
  }

  private endRobloxOrbitDrag(): void {
    const hadOrbitLock = this.orbitPointerLockActive || this.pointerLockReason === 'roblox_orbit';
    this.orbitDragActive = false;
    this.orbitPointerLockActive = false;
    this.orbitFreeMoveInitialized = false;
    if (this.cursorReleased) {
      this.renderer.domElement.style.cursor = 'default';
    } else if (this.cameraMode !== 'first_person' || !this.fpLockDesired) {
      this.renderer.domElement.style.cursor = '';
    }
    if (this.pointerLockReason === 'roblox_orbit') {
      this.pointerLockReason = 'none';
      if (document.pointerLockElement === this.renderer.domElement) {
        this.exitPointerLock(true);
      }
    }
    if (hadOrbitLock) {
      this.emitHudSnapshot();
    }
  }

  private requestCanvasPointerLock(reason: 'fps' | 'roblox_orbit' = 'fps'): void {
    this.pointerLockReason = reason;
    if (reason === 'fps') {
      this.fpLockDesired = true;
      this.renderer.domElement.style.cursor = 'none';
      this.lockEscapeKeyForFps();
    }
    try {
      const el = this.renderer.domElement as HTMLCanvasElement & {
        requestPointerLock?: () => Promise<void> | void;
      };
      if (typeof el.requestPointerLock === 'function') {
        const res = el.requestPointerLock();
        if (res && typeof (res as Promise<void>).catch === 'function') {
          (res as Promise<void>).catch(() => {});
        }
      }
    } catch {
      // Ignore pointer lock rejection inside restricted iframes
    }
  }

  private isSniperEquipped(): boolean {
    return (
      this.isWeaponsUnlocked() &&
      !this.isKratosActive() &&
      WEAPONS[this.player.weaponIndex]?.category === 'snipers'
    );
  }

  private isAdsActive(): boolean {
    return (
      this.status === 'PLAYING' &&
      (this.cameraMode === 'first_person' ||
        (!this.isFixedCameraMode() && this.isWeaponsUnlocked() && !this.isKratosActive())) &&
      (this.adsHeldMouse || this.adsTouchToggled)
    );
  }

  public toggleTouchAds(): void {
    if (this.status !== 'PLAYING') return;
    if (
      this.cameraMode !== 'first_person' &&
      (this.isFixedCameraMode() || !this.isWeaponsUnlocked() || this.isKratosActive())
    ) {
      return;
    }
    this.adsTouchToggled = !this.adsTouchToggled;
    this.emitHudSnapshot();
  }

  private getDesiredAdsZoom(): number {
    if (this.cameraMode !== 'first_person') {
      return this.isSniperEquipped() ? 1.58 : 1.32;
    }
    if (this.isSniperEquipped()) return this.sniperZoomMult;
    return this.isWeaponsUnlocked() ? 1.48 : 1.25;
  }

  private computeSniperRangeMeters(): number | null {
    if (
      this.status !== 'PLAYING' ||
      this.cameraMode !== 'first_person' ||
      !this.isSniperEquipped() ||
      (!this.isAdsActive() && this.adsBlend < 0.35)
    ) {
      return null;
    }
    this.camera.getWorldDirection(_v3A);
    const ox = this.camera.position.x;
    const oy = this.camera.position.y;
    const oz = this.camera.position.z;
    let bestDist = 320;

    const wallHit = this.raycastBuildings(ox, oy, oz, _v3A.x, _v3A.y, _v3A.z, bestDist, 0.5);
    if (wallHit && wallHit.dist < bestDist) {
      bestDist = wallHit.dist;
    }

    const checkCircleTarget = (tx: number, tz: number, radius: number) => {
      const dx = tx - ox;
      const dz = tz - oz;
      const forwardDist = dx * _v3A.x + dz * _v3A.z;
      if (forwardDist <= 1 || forwardDist >= bestDist) return;
      const projX = ox + _v3A.x * forwardDist;
      const projZ = oz + _v3A.z * forwardDist;
      const perp = Math.hypot(tx - projX, tz - projZ);
      if (perp <= radius + 1.4) {
        bestDist = forwardDist;
      }
    };

    if (this.boss) checkCircleTarget(this.boss.x, this.boss.z, this.boss.radius);
    for (const h of this.hunters) checkCircleTarget(h.x, h.z, h.radius);
    for (const v of this.vehicles) checkCircleTarget(v.x, v.z, v.radius);
    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (rp.state.alive) checkCircleTarget(rp.x, rp.z, 2.2);
      }
    }

    if (bestDist >= 320 && _v3A.y < -0.02) {
      const groundDist = (0.2 - oy) / _v3A.y;
      if (groundDist > 1 && groundDist < bestDist) bestDist = groundDist;
    }
    return Math.max(1, Math.round(bestDist));
  }

  private syncFpWeaponVisual(): void {
    if (this.isKratosActive()) {
      const kId = this.player.kratosWeapon;
      const lvl = this.player.kratosLevels[kId] ?? 1;
      const key = `${kId}_${lvl}`;
      if (this.fpWeaponSyncedKratos === key) return;
      this.fpWeaponSyncedKratos = key;
      this.fpWeaponSyncedIdx = -1;
      this.fpWeaponSpinGroup = null;
      while (this.fpWeaponAnchor.children.length > 0) {
        this.fpWeaponAnchor.remove(this.fpWeaponAnchor.children[0]);
      }
      const src = this.playerRig.ensureKratosWeaponVisual(kId, lvl);
      const clone = src.clone();
      clone.visible = true;
      clone.scale.setScalar(0.58);
      clone.rotation.set(0.28, Math.PI + 0.12, -0.15);
      clone.position.set(0.02, -0.04, 0.05);
      this.fpWeaponAnchor.add(clone);

      const off = src.userData.offhand as THREE.Object3D | undefined;
      if (kId === 'blades_of_chaos' && off) {
        const offClone = off.clone();
        offClone.visible = true;
        offClone.scale.setScalar(0.56);
        offClone.rotation.set(0.28, Math.PI - 0.12, 0.18);
        offClone.position.set(-0.78, -0.05, 0.05);
        this.fpWeaponAnchor.add(offClone);
      }
      return;
    }

    const allowAdmin = this.canUseAdminWeapon();
    const adminIdx = this.playerRig.weaponMeshes.length - 1;
    const safeIdx =
      WEAPONS[this.player.weaponIndex]?.adminOnly && !allowAdmin
        ? HEAVY_FALLBACK_WEAPON_INDEX
        : Math.max(0, Math.min(adminIdx, this.player.weaponIndex));
    if (
      this.fpWeaponSyncedKratos === '' &&
      this.fpWeaponSyncedIdx === safeIdx &&
      this.fpWeaponSyncedAdmin === allowAdmin
    ) {
      return;
    }
    this.fpWeaponSyncedKratos = '';
    this.fpWeaponSyncedIdx = safeIdx;
    this.fpWeaponSyncedAdmin = allowAdmin;
    this.fpWeaponSpinGroup = null;
    while (this.fpWeaponAnchor.children.length > 0) {
      this.fpWeaponAnchor.remove(this.fpWeaponAnchor.children[0]);
    }
    this.playerRig.ensureWeaponMesh(safeIdx);
    const src = this.playerRig.weaponMeshes[safeIdx];
    if (!src) return;
    const clone = src.clone();
    clone.visible = true;
    const w = WEAPONS[safeIdx];
    const isLong =
      w?.category === 'snipers' || w?.category === 'heavy' || w?.category === 'lmgs' || Boolean(w?.adminOnly);
    const scale = isLong ? 0.42 : w?.category === 'assault_rifles' || w?.category === 'shotguns' ? 0.48 : 0.56;
    clone.scale.setScalar(scale);
    clone.rotation.set(0.03, Math.PI + 0.04, 0);
    clone.position.set(0, 0, isLong ? 0.14 : 0);
    this.fpWeaponAnchor.add(clone);
    this.fpWeaponSpinGroup = clone.getObjectByName('spinBarrels') ?? null;
  }

  private syncCameraVisibility(): void {
    const isPlaying = this.status === 'PLAYING';
    const isFps = isPlaying && this.cameraMode === 'first_person';
    const aliveInWorld = !isPlaying || this.gameMode !== 'multiplayer' || this.netAlive;
    const armed = this.isWeaponsUnlocked();
    const scopedHideGun = this.isSniperEquipped() && this.adsBlend > 0.45;

    this.playerRig.group.visible = isFps ? false : aliveInWorld;
    if (isFps && armed && aliveInWorld && !scopedHideGun) {
      this.syncFpWeaponVisual();
      this.fpWeaponAnchor.visible = true;
    } else {
      this.fpWeaponAnchor.visible = false;
    }
    this.aimReticleMesh.visible = isPlaying && !isFps && armed && aliveInWorld;
    if (!isPlaying || isFps || !this.isSniperEquipped() || !aliveInWorld) {
      this.sniperLaserLine.visible = false;
      this.sniperLaserDot.visible = false;
    }
  }

  public setCameraMode(mode: CameraMode, silent = false): void {
    const prev = this.cameraMode;
    this.cameraMode = mode;
    this.orbitFreeMoveInitialized = false;
    if (mode !== 'first_person') {
      this.adsHeldMouse = false;
      this.adsTouchToggled = false;
      this.adsBlend = 0;
      this.fpLockDesired = false;
      this.fpFreeMoveInitialized = false;
      this.unlockEscapeKeyForFps();
      if (this.pointerLockReason === 'fps' || this.pointerLocked) {
        this.exitPointerLock(true);
      } else {
        this.renderer.domElement.style.cursor = this.cursorReleased ? 'default' : '';
      }
      if (this.isFixedCameraMode()) {
        this.endRobloxOrbitDrag();
      }
    } else {
      this.endRobloxOrbitDrag();
      if (prev !== 'first_person') {
        this.fpPitch = 0;
      }
      if (this.status === 'PLAYING' && !this.isSoloPaused() && !this.cursorReleased) {
        this.fpLockDesired = true;
        this.fpFreeMoveInitialized = false;
        this.renderer.domElement.style.cursor = 'none';
        this.requestCanvasPointerLock('fps');
      }
    }
    if (mode === 'fixed_rear') {
      const displayRot = this.isWeaponsUnlocked() ? this.player.aimAngle : this.player.facingAngle;
      this.fixedRearYaw = displayRot + Math.PI;
    }
    this.camAnchor.set(this.player.x, this.player.y, this.player.z);
    const targetFov =
      mode === 'first_person'
        ? this.graphicsSettings.firstPersonFov
        : this.graphicsSettings.thirdPersonFov;
    const targetNear = mode === 'first_person' ? 0.1 : 0.5;
    if (this.camera.fov !== targetFov || this.camera.near !== targetNear) {
      this.camera.fov = targetFov;
      this.camera.near = targetNear;
      this.camera.updateProjectionMatrix();
    }
    this.syncCameraVisibility();
    if (!silent && this.status === 'PLAYING') {
      const meta = CAMERA_MODE_META[mode];
      this.addFloatingText(this.player.x, 7, this.player.z, `Câmera: ${meta.label}`, '#38bdf8');
    }
    this.emitHudSnapshot();
  }

  public toggleCameraMode(): void {
    const idx = CAMERA_MODE_ORDER.indexOf(this.cameraMode);
    const next = CAMERA_MODE_ORDER[(idx + 1) % CAMERA_MODE_ORDER.length];
    this.setCameraMode(next);
  }

  public resetCamera(): void {
    this.camYaw = 0;
    this.camPitch = 0.58;
    this.fpPitch = 0;
    this.camZoom = 1.0;
    if (this.cameraMode === 'fixed_rear') {
      const displayRot = this.isWeaponsUnlocked() ? this.player.aimAngle : this.player.facingAngle;
      this.fixedRearYaw = displayRot + Math.PI;
    }
    this.emitHudSnapshot();
  }

  private canUseAdminWeapon(): boolean {
    return this.ownerUnlocked || this.lentAdminMinigun;
  }

  private updateWeaponVisual(): void {
    const armed = this.isWeaponsUnlocked();
    this.playerRig.weaponMount.visible = armed;
    this.aimReticleMesh.visible = this.status === 'PLAYING' && this.cameraMode !== 'first_person' && armed;
    if (this.isKratosActive()) {
      const kId = this.player.kratosWeapon;
      const lvl = this.player.kratosLevels[kId] ?? 1;
      syncRigKratosWeapon(this.playerRig, kId, lvl);
    } else {
      syncRigWeaponVisual(this.playerRig, this.player.weaponIndex, this.canUseAdminWeapon());
    }
    this.fpWeaponSyncedIdx = -1;
    this.fpWeaponSyncedKratos = '';
    if (this.cameraMode === 'first_person') {
      this.syncFpWeaponVisual();
    }
  }

  public clearInputHeldState(): void {
    this.pointerDown = false;
    this.adsHeldMouse = false;
    this.touchMove.firing = false;
    this.touchMove.active = false;
  }

  private isSoloPaused(): boolean {
    return this.status === 'PLAYING' && this.gameMode === 'solo' && this.soloMenuPaused;
  }

  public setUiOverlayOpen(open: boolean): void {
    const next = Boolean(open);
    if (this.uiOverlayOpen === next) return;
    this.uiOverlayOpen = next;
    this.orbitFreeMoveInitialized = false;
    this.fpFreeMoveInitialized = false;
    if (next) {
      this.keys = {};
      this.clearInputHeldState();
    }
  }

  public setWeaponWheelUiOpen(open: boolean): void {
    const next = Boolean(open);
    if (this.weaponWheelUiOpen === next) return;
    this.weaponWheelUiOpen = next;
    this.orbitFreeMoveInitialized = false;
    this.fpFreeMoveInitialized = false;
    if (next) {
      this.clearInputHeldState();
    }
  }

  public setSoloMenuPaused(paused: boolean): void {
    const next = Boolean(paused) && this.gameMode === 'solo' && this.status === 'PLAYING';
    if (this.soloMenuPaused === next) return;
    this.soloMenuPaused = next;
    this.keys = {};
    this.activeCanvasTouches.clear();
    this.pinchStartDist = 0;
    this.clearInputHeldState();
    this.endRobloxOrbitDrag();
    if (next) {
      this.exitPointerLock(true);
    } else if (this.cameraMode === 'first_person' && this.status === 'PLAYING' && this.fpLockDesired) {
      this.fpFreeMoveInitialized = false;
      this.renderer.domElement.style.cursor = 'none';
      this.requestCanvasPointerLock('fps');
    }
  }

  public selectKratosWeapon(id: KratosWeaponId): void {
    if (!this.isKratosActive()) return;
    this.player.kratosWeapon = id;
    const stats = getKratosWeaponStats(id, this.player.kratosLevels[id] ?? 1);
    this.updateWeaponVisual();
    this.sound.playWeaponSwitch();
    this.addFloatingText(this.player.x, 7, this.player.z, `${stats.levelName} (Nv.${stats.level})`, stats.def.colorCss);
    this.emitHudSnapshot();
  }

  public upgradeKratosWeapon(id: KratosWeaponId): boolean {
    if (!this.isKratosActive()) return false;
    const curLevel = this.player.kratosLevels[id] ?? 1;
    const def = KRATOS_WEAPONS[id];
    if (curLevel >= def.maxLevel) {
      this.addFloatingText(this.player.x, 7, this.player.z, 'NÍVEL MÁXIMO ALCANÇADO!', '#fde047');
      return false;
    }
    const cost = def.levelCosts[curLevel - 1] ?? 1;
    const invIdx = this.inventory.findIndex((s) => s.id === def.upgradeItemId);
    if (invIdx < 0 || this.inventory[invIdx].qty < cost) {
      this.sound.playHit();
      this.addFloatingText(
        this.player.x,
        7,
        this.player.z,
        `PRECISA DE ${cost}x ${def.upgradeItemName.toUpperCase()}!`,
        '#f87171',
      );
      return false;
    }
    this.inventory[invIdx].qty -= cost;
    if (this.inventory[invIdx].qty <= 0) {
      this.inventory.splice(invIdx, 1);
    }
    const nextLevel = curLevel + 1;
    this.player.kratosLevels[id] = nextLevel;
    this.player.kratosWeapon = id;
    const stats = getKratosWeaponStats(id, nextLevel);
    this.updateWeaponVisual();
    this.sound.playKratosUpgrade();
    this.screenShake = Math.max(this.screenShake, 0.9);
    this.createParticles(this.player.x, 2.5 + this.player.y, this.player.z, def.colorHex, 24, 22);
    this.addFloatingText(this.player.x, 9, this.player.z, `FORJADO! ${stats.levelName} Nv.${nextLevel}`, stats.def.glowCss);
    this.emitHudSnapshot();
    return true;
  }

  public equipKratosRunic(
    weaponId: KratosWeaponId,
    category: KratosRunicCategory,
    runicId: string,
  ): boolean {
    if (!this.isKratosActive()) return false;
    const found = getKratosRunicById(weaponId, runicId);
    if (!found || found.category !== category) return false;
    const cur = this.player.kratosEquippedRunics[weaponId];
    if (!cur) return false;
    cur[category] = found.id;
    saveKratosEquippedRunics(this.player.kratosEquippedRunics);
    this.sound.playWeaponSwitch();
    if (this.status === 'PLAYING') {
      this.addFloatingText(
        this.player.x,
        7.5 + this.player.y,
        this.player.z,
        `${category === 'light' ? 'RÚNICO LEVE' : 'RÚNICO PESADO'}: ${found.name.toUpperCase()}`,
        found.colorCss,
      );
    }
    this.emitHudSnapshot();
    return true;
  }

  public selectWeapon(index: number): void {
    if (!this.isWeaponsUnlocked()) return;
    if (this.isKratosActive()) {
      const safeK = KRATOS_WEAPON_ORDER[((index % KRATOS_WEAPON_ORDER.length) + KRATOS_WEAPON_ORDER.length) % KRATOS_WEAPON_ORDER.length];
      this.selectKratosWeapon(safeK);
      return;
    }
    const allowAdminWep = this.canUseAdminWeapon();
    const maxIdx = allowAdminWep ? WEAPONS.length - 1 : REGULAR_WEAPON_MAX_INDEX;
    const clamped = Math.max(0, Math.min(maxIdx, index));
    if (WEAPONS[clamped]?.adminOnly && !allowAdminWep) return;
    if (clamped !== this.player.weaponIndex) {
      this.previousWeaponIndex = this.player.weaponIndex;
    }
    this.player.weaponIndex = clamped;
    this.updateWeaponVisual();
    const w = WEAPONS[this.player.weaponIndex];
    this.sound.playWeaponSwitch();
    this.addFloatingText(this.player.x, 6, this.player.z, w.name, w.color);
    this.emitHudSnapshot();
  }

  public cycleWeapon(dir = 1): void {
    if (!this.isWeaponsUnlocked()) return;
    if (this.isKratosActive()) {
      const curIdx = KRATOS_WEAPON_ORDER.indexOf(this.player.kratosWeapon);
      const nextIdx = (curIdx + dir + KRATOS_WEAPON_ORDER.length) % KRATOS_WEAPON_ORDER.length;
      this.selectKratosWeapon(KRATOS_WEAPON_ORDER[nextIdx]);
      return;
    }
    const allowAdminWep = this.canUseAdminWeapon();
    let next = this.player.weaponIndex;
    for (let step = 0; step < WEAPONS.length; step++) {
      next = (next + dir + WEAPONS.length) % WEAPONS.length;
      if (!WEAPONS[next].adminOnly || allowAdminWep) break;
    }
    if (next !== this.player.weaponIndex) {
      this.previousWeaponIndex = this.player.weaponIndex;
    }
    this.player.weaponIndex = next;
    this.updateWeaponVisual();
    const w = WEAPONS[this.player.weaponIndex];
    this.sound.playWeaponSwitch();
    this.addFloatingText(this.player.x, 6, this.player.z, w.name, w.color);
    this.emitHudSnapshot();
  }

  public quickSwitchWeapon(): void {
    if (!this.isWeaponsUnlocked()) return;
    if (this.isKratosActive()) {
      this.cycleWeapon(1);
      return;
    }
    const allowAdminWep = this.canUseAdminWeapon();
    const candidate = this.previousWeaponIndex;
    if (
      candidate !== this.player.weaponIndex &&
      candidate >= 0 &&
      candidate < WEAPONS.length &&
      (!WEAPONS[candidate]?.adminOnly || allowAdminWep)
    ) {
      this.selectWeapon(candidate);
      return;
    }
    this.cycleWeapon(1);
  }

  private applySkillCooldown(sk: { cd: number; maxCd: number }): void {
    const cdFactor = this.gameMode === 'solo' ? (this.noCooldownMode ? 0 : this.soloSkillCdMult) : 1.0;
    sk.cd = cdFactor === 0 ? 0 : Number((sk.maxCd * cdFactor).toFixed(2));
  }

  public triggerJump(): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused() || (this.gameMode === 'multiplayer' && !this.netAlive)) return;
    if (this.gameMode === 'multiplayer' && this.netFrozenTimer > 0) return;
    if (!this.player.grounded) return;
    const lowGrav =
      (this.gameMode === 'multiplayer' && this.netLowGravity) ||
      (this.gameMode === 'solo' && this.soloLowGravity);
    this.player.vy = lowGrav ? 28 : 22;
    this.player.grounded = false;
    this.sound.playJump();
    this.createParticles(this.player.x, 0.3, this.player.z, 0xcbd5e1, 6, 9);
    this.emitHudSnapshot();
  }

  public triggerDash(): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused() || (this.gameMode === 'multiplayer' && !this.netAlive)) return;
    if (this.isWeaponsUnlocked()) {
      this.firePlayerWeapon();
      return;
    }
    if (this.player.dashCooldown > 0) return;
    this.player.dashTimer = 0.28;
    const dashCdMult = this.gameMode === 'solo' ? (this.soloUnlimitedDash || this.noCooldownMode ? 0 : this.soloDashCdMult) : 1.0;
    this.player.dashCooldown = 1.1 * dashCdMult;
    this.sound.playSkill('fury');
    this.triggerHaptic(18);
    this.createParticles(this.player.x, 1.5 + this.player.y, this.player.z, 0xf87171, 12, 18);
  }

  public useSkill(slot: SkillSlot): void {
    if (this.gameMode === 'multiplayer') return;
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    const pRadius = this.getPlayerRadius();
    const isKaijuSolo = this.gameMode === 'solo' && this.phase >= 3;
    const relicMult =
      (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) *
      (isKaijuSolo ? this.furyMultiplier : 1.0);
    const dmgScale = relicMult * this.getSoloDamageMult();
    const isArmed = this.isWeaponsUnlocked();

    if (isArmed) {
      if (slot === 's1') {
        const sk = this.player.skills.bulletStorm;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.active = sk.duration;
        this.sound.playSkill('vortex');
        this.addFloatingText(this.player.x, 7, this.player.z, 'CHUVA DE BALAS 360°!', '#34d399');
        this.createParticles(this.player.x, 2, this.player.z, 0xfacc15, 20, 22);
      } else if (slot === 's2') {
        const sk = this.player.skills.grenadeRing;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        this.sound.playSkill('scream');
        this.screenShake = 1.2;
        this.addFloatingText(this.player.x, 7, this.player.z, 'GRANADAS FRAGMENTADAS!', '#c084fc');
        const gDmg = this.soloOneHitKill ? 999999 : 95 * dmgScale;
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
            gDmg,
            0xf97316,
            true,
            0.85,
            1.1,
          );
        }
      } else if (slot === 's3') {
        const sk = this.player.skills.energyShield;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.active = sk.duration;
        this.clearBullets(this.enemyBullets);
        this.sound.playSkill('fury');
        this.addFloatingText(this.player.x, 7, this.player.z, 'ESCUDO DE PLASMA!', '#60a5fa');
        this.createParticles(this.player.x, 2, this.player.z, 0x38bdf8, 24, 20);
      } else if (slot === 's4') {
        const sk = this.player.skills.orbitalStrike;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        const aim = this.player.aimAngle;
        const strikeDist = isKaijuSolo ? 42 : 26;
        const tx = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, this.player.x + Math.sin(aim) * strikeDist));
        const tz = Math.max(-HALF_WORLD + 12, Math.min(HALF_WORLD - 12, this.player.z + Math.cos(aim) * strikeDist));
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

        const blastRad = isKaijuSolo ? 42 : 24;
        for (let i = this.hunters.length - 1; i >= 0; i--) {
          const h = this.hunters[i];
          if (Math.hypot(h.x - tx, h.z - tz) <= blastRad) {
            this.registerPhase2Kill(h, i);
          }
        }
        if (isKaijuSolo) {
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
          if (PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
            for (let i = this.sponges.length - 1; i >= 0; i--) {
              const s = this.sponges[i];
              if (Math.hypot(s.x - tx, s.z - tz) <= blastRad + s.radius) {
                this.actorsGroup.remove(s.mesh);
                this.sponges.splice(i, 1);
                this.player.kills++;
                this.advancePhaseObjective(1);
              }
            }
          }
        }
        if (this.boss && Math.hypot(this.boss.x - tx, this.boss.z - tz) <= blastRad + this.boss.radius) {
          this.damageBoss(this.soloOneHitKill ? 999999 : 520 * dmgScale);
        }
      } else if (slot === 's5') {
        const sk = this.player.skills.emp;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.waveRadius = 2.5;
        this.sound.playSkill('emp');
        this.screenShake = 1.3;
        this.clearBullets(this.enemyBullets);
        this.addFloatingText(this.player.x, 8, this.player.z, 'DESCARGA PEM!', '#22d3ee');
        this.createParticles(this.player.x, 2.5, this.player.z, 0x22d3ee, 28, 26);

        const empRad = pRadius * 3.8 + 38;
        for (let i = this.hunters.length - 1; i >= 0; i--) {
          const h = this.hunters[i];
          if (Math.hypot(h.x - this.player.x, h.z - this.player.z) <= empRad) {
            h.stunTimer = 3.8;
            h.hp -= this.soloOneHitKill ? 999999 : 85 * dmgScale;
            h.hitFlash = 0.16;
            if (h.hp <= 0) this.registerPhase2Kill(h, i);
          }
        }
        if (isKaijuSolo) {
          for (let i = this.vehicles.length - 1; i >= 0; i--) {
            const v = this.vehicles[i];
            if (Math.hypot(v.x - this.player.x, v.z - this.player.z) <= empRad + v.radius) {
              v.hp -= this.soloOneHitKill ? 999999 : 195 * dmgScale;
              v.hitFlash = 0.16;
              if (v.hp <= 0) this.destroyVehicle(v, i);
            }
          }
        }
        if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) <= empRad + this.boss.radius) {
          this.damageBoss(this.soloOneHitKill ? 999999 : 290 * dmgScale);
        }
      } else if (slot === 's6') {
        const sk = this.player.skills.overdrive;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.active = sk.duration;
        sk.beamTimer = 0;
        this.sound.playSkill('overdrive');
        this.screenShake = 1.2;
        this.addFloatingText(this.player.x, 8, this.player.z, 'SOBRECARGA LASER!', '#f472b6');
        this.createParticles(this.player.x, 3, this.player.z, 0xf472b6, 24, 24);
      } else if (slot === 's7') {
        const sk = this.player.skills.homingMissiles;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        this.sound.playSkill('scream');
        this.screenShake = 1.4;
        this.addFloatingText(this.player.x, 8, this.player.z, 'MÍSSEIS GUIADOS!', '#fb923c');
        for (let m = 0; m < 8; m++) {
          const ang = (Math.PI * 2 * m) / 8 + this.player.aimAngle;
          const bx = this.player.x + Math.sin(ang) * (pRadius + 1.2);
          const bz = this.player.z + Math.cos(ang) * (pRadius + 1.2);
          this.spawnProjectile(this.playerBullets, bx, 2.8, bz, Math.sin(ang) * 74, 0, Math.cos(ang) * 74, this.soloOneHitKill ? 999999 : 130 * dmgScale, 0xfb923c, true, 0.9, 1.4);
        }
      } else if (slot === 's8') {
        const sk = this.player.skills.sentinelDrones;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.active = sk.duration;
        this.droneFireTimer = 0;
        this.sound.playSkill('drones');
        this.addFloatingText(this.player.x, 8, this.player.z, 'DRONES SENTINELAS!', '#38bdf8');
        this.createParticles(this.player.x, 3, this.player.z, 0x38bdf8, 22, 18);
      } else if (slot === 's9') {
        const sk = this.player.skills.blackHole;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        const aim = this.player.aimAngle;
        const dist = isKaijuSolo ? 38 : 22;
        sk.x = Math.max(-HALF_WORLD + 14, Math.min(HALF_WORLD - 14, this.player.x + Math.sin(aim) * dist));
        sk.z = Math.max(-HALF_WORLD + 14, Math.min(HALF_WORLD - 14, this.player.z + Math.cos(aim) * dist));
        sk.active = sk.duration;
        this.sound.playSkill('blackhole');
        this.screenShake = 1.6;
        this.addFloatingText(sk.x, 9, sk.z, 'BURACO NEGRO!', '#a855f7');
      } else if (slot === 's10') {
        const sk = this.player.skills.supernova;
        if (sk.cd > 0) return;
        this.applySkillCooldown(sk);
        sk.waveRadius = 3.0;
        this.sound.playSkill('supernova');
        this.screenShake = 2.6;
        this.hitstopTimer = 0.05;
        this.clearBullets(this.enemyBullets);
        this.addFloatingText(this.player.x, 10, this.player.z, 'SUPERNOVA!', '#fde047');
        this.createParticles(this.player.x, 3, this.player.z, 0xfde047, 42, 32);
        const novaRad = pRadius * 4.2 + 56;
        for (let i = this.hunters.length - 1; i >= 0; i--) {
          const h = this.hunters[i];
          if (Math.hypot(h.x - this.player.x, h.z - this.player.z) <= novaRad) {
            h.hp -= (this.gameMode === 'solo' && this.soloOneHitKill) ? 999999 : 240 * dmgScale;
            if (h.hp <= 0) this.registerPhase2Kill(h, i);
          }
        }
        if (isKaijuSolo) {
          for (let i = this.vehicles.length - 1; i >= 0; i--) {
            const v = this.vehicles[i];
            if (Math.hypot(v.x - this.player.x, v.z - this.player.z) <= novaRad + v.radius) {
              this.destroyVehicle(v, i);
            }
          }
          for (const b of this.buildings) {
            if (!b.demolished && Math.hypot(b.x - this.player.x, b.z - this.player.z) <= novaRad + 8) {
              this.demolishBuilding(b);
            }
          }
          if (PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
            for (let i = this.sponges.length - 1; i >= 0; i--) {
              const s = this.sponges[i];
              if (Math.hypot(s.x - this.player.x, s.z - this.player.z) <= novaRad + s.radius) {
                this.actorsGroup.remove(s.mesh);
                this.sponges.splice(i, 1);
                this.player.kills++;
                this.advancePhaseObjective(1);
              }
            }
          }
        }
        if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) <= novaRad + this.boss.radius) {
          this.damageBoss(this.soloOneHitKill ? 999999 : 750 * dmgScale);
        }
      }
      this.emitHudSnapshot();
      return;
    }

    // Phase 1 skills (s1..s10)
    const map: Record<SkillSlot, 'vortex' | 'scream' | 'fury' | 'surge' | 'quake' | 'magnet' | 'thorns' | 'regen' | 'eclipse' | 'colossusRoar'> = {
      s1: 'vortex',
      s2: 'scream',
      s3: 'fury',
      s4: 'surge',
      s5: 'quake',
      s6: 'magnet',
      s7: 'thorns',
      s8: 'regen',
      s9: 'eclipse',
      s10: 'colossusRoar',
    };
    const key = map[slot];
    const sk = this.player.skills[key];
    if (sk.cd > 0) return;

    if (!this.skillsAllUnlocked && this.player.meters < sk.unlockMeters) {
      this.addFloatingText(this.player.x, 7, this.player.z, `CRESÇA ATÉ ${sk.unlockMeters}m!`, '#a1a1aa');
      return;
    }

    this.applySkillCooldown(sk);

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
      if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) < range + this.boss.radius) {
        this.damageBoss(this.soloOneHitKill ? 999999 : 320 * this.getSoloDamageMult());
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
    } else if (key === 'quake') {
      this.player.skills.quake.waveRadius = 2.5;
      this.sound.playSkill('quake');
      this.screenShake = 2.0;
      this.hitstopTimer = 0.04;
      this.addFloatingText(this.player.x, 7, this.player.z, 'SALTO SÍSMICO!', '#fb923c');
      this.createParticles(this.player.x, 1.5, this.player.z, 0xf97316, 26, 26);
      const qRange = pRadius * 3.8 + 24;
      for (const h of this.hunters) {
        const d = Math.hypot(h.x - this.player.x, h.z - this.player.z);
        if (d < qRange) {
          h.stunTimer = 3.6;
          if (d > 0.1) {
            h.vx = ((h.x - this.player.x) / d) * 30;
            h.vz = ((h.z - this.player.z) / d) * 30;
          }
        }
      }
      if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) < qRange + this.boss.radius) {
        this.damageBoss(this.soloOneHitKill ? 999999 : 380 * this.getSoloDamageMult());
      }
    } else if (key === 'magnet') {
      this.player.skills.magnet.active = this.player.skills.magnet.duration;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
      this.sound.playSkill('magnet');
      this.addFloatingText(this.player.x, 7, this.player.z, 'AURA MAGNÉTICA! +15 HP', '#a78bfa');
      this.createParticles(this.player.x, 2, this.player.z, 0xa78bfa, 22, 18);
    } else if (key === 'thorns') {
      this.player.skills.thorns.waveRadius = 2.2;
      this.sound.playSkill('thorns');
      this.screenShake = 1.2;
      this.addFloatingText(this.player.x, 7, this.player.z, 'CHUVA DE ESPINHOS!', '#84cc16');
      for (let t = 0; t < 14; t++) {
        const ang = (Math.PI * 2 * t) / 14;
        const bx = this.player.x + Math.sin(ang) * (pRadius + 0.8);
        const bz = this.player.z + Math.cos(ang) * (pRadius + 0.8);
        this.spawnProjectile(this.playerBullets, bx, 2.0, bz, Math.sin(ang) * 64, 0, Math.cos(ang) * 64, 58 * this.getSoloDamageMult(), 0x84cc16, false, 0.55, 0.9);
      }
    } else if (key === 'regen') {
      this.player.skills.regen.active = this.player.skills.regen.duration;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
      this.sound.playSkill('regen');
      this.addFloatingText(this.player.x, 7, this.player.z, 'REGENERAÇÃO SELVAGEM!', '#4ade80');
      this.createParticles(this.player.x, 2, this.player.z, 0x4ade80, 20, 16);
    } else if (key === 'eclipse') {
      this.player.skills.eclipse.active = this.player.skills.eclipse.duration;
      this.sound.playSkill('blackhole');
      this.addFloatingText(this.player.x, 7, this.player.z, 'ECLIPSE SOMBRIO!', '#c084fc');
      const eRange = pRadius * 4.5 + 32;
      for (const h of this.hunters) {
        if (Math.hypot(h.x - this.player.x, h.z - this.player.z) < eRange) {
          h.stunTimer = 4.0;
        }
      }
    } else if (key === 'colossusRoar') {
      this.player.skills.colossusRoar.waveRadius = 3.0;
      this.sound.playSkill('supernova');
      this.screenShake = 2.4;
      this.hitstopTimer = 0.05;
      this.clearBullets(this.enemyBullets);
      this.addFloatingText(this.player.x, 9, this.player.z, 'RUGIDO COLOSSAL!', '#fde047');
      const rRange = pRadius * 5.0 + 44;
      for (let i = this.hunters.length - 1; i >= 0; i--) {
        const h = this.hunters[i];
        if (Math.hypot(h.x - this.player.x, h.z - this.player.z) < rRange) {
          h.stunTimer = 4.5;
        }
      }
      if (this.boss && Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) < rRange + this.boss.radius) {
        this.damageBoss((this.gameMode === 'solo' && this.soloOneHitKill) ? 999999 : 550 * this.getSoloDamageMult());
      }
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
      this.player.kratosRunics.r1.cd = 0;
      this.player.kratosRunics.r2.cd = 0;
      this.player.kratosRunics.r3.cd = 0;
      this.player.kratosRunics.r4.cd = 0;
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

  private spawnKratosSlashVfx(
    kId: KratosWeaponId,
    _level: number,
    fx: number,
    fy: number,
    fz: number,
    reach: number,
    combo: number,
    aimAng: number,
    heavy = false,
  ): void {
    const def = KRATOS_WEAPONS[kId];
    const visualScale = this.getPlayerVisualScale();
    const slashY = this.player.y + Math.max(1.8, visualScale * 2.1) + fy * Math.min(4, reach * 0.28);
    const sx = this.player.x + fx * Math.max(1.6, reach * 0.28);
    const sz = this.player.z + fz * Math.max(1.6, reach * 0.28);
    const scaleMult = heavy ? 1.35 : 1.0;

    if (kId === 'draupnir_spear') {
      // Focused golden piercing wind thrust rings ahead of spear
      const steps = heavy ? 3 : 2;
      for (let step = 0; step < steps; step++) {
        const dist = reach * (0.3 + step * 0.26);
        const ring = new THREE.Mesh(
          this.shockwaveRingGeo,
          new THREE.MeshBasicMaterial({
            color: heavy ? 0xf59e0b : step === 0 ? def.colorHex : 0xfef08a,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        ring.position.set(this.player.x + fx * dist, slashY, this.player.z + fz * dist);
        ring.rotation.y = aimAng;
        ring.scale.setScalar(heavy ? 0.85 : 0.5);
        this.fxGroup.add(ring);
        this.explosionRings.push({
          mesh: ring,
          life: 0.18 + step * 0.04,
          maxLife: 0.18 + step * 0.04,
          endScale: Math.max(2.6, reach * 0.28 * scaleMult),
        });
      }
      this.createParticles(
        this.player.x + fx * reach * 0.55,
        slashY,
        this.player.z + fz * reach * 0.55,
        heavy ? 0xfbbf24 : 0xfde047,
        heavy ? 15 : 9,
        heavy ? 24 : 18,
      );
      return;
    }

    const arcCount = kId === 'blades_of_chaos' || heavy ? 2 : 1;
    for (let i = 0; i < arcCount; i++) {
      const arc = new THREE.Mesh(
        this.meleeSlashGeo,
        new THREE.MeshBasicMaterial({
          color: i === 1 ? (heavy ? 0xfef08a : 0xfde047) : def.colorHex,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      arc.position.set(sx, slashY + (i === 1 ? 0.55 : 0), sz);
      // Orient crescent arc horizontally in front of Kratos, tilted slightly along combo swing
      const tilt =
        kId === 'blades_of_chaos' || heavy
          ? (i === 0 ? 0.34 : -0.34)
          : combo % 2 === 0
            ? 0.24
            : -0.22;
      arc.rotation.order = 'YXZ';
      arc.rotation.y = aimAng + Math.PI / 2;
      arc.rotation.x = -Math.PI / 2 + tilt;
      arc.scale.setScalar(heavy ? 1.05 : 0.8);
      this.fxGroup.add(arc);
      this.explosionRings.push({
        mesh: arc,
        life: heavy ? 0.24 : 0.18,
        maxLife: heavy ? 0.24 : 0.18,
        endScale: Math.max(4.2, reach * 0.94 * scaleMult),
      });
    }

    this.createParticles(
      this.player.x + fx * reach * 0.52,
      slashY,
      this.player.z + fz * reach * 0.52,
      def.colorHex,
      kId === 'blade_of_olympus' || heavy ? 16 : 9,
      heavy ? 24 : 18,
    );
  }

  private applyKratosMeleeHit(
    kId: KratosWeaponId,
    level: number,
    reach: number,
    arcCos: number,
    dmg: number,
    fx: number,
    fy: number,
    fz: number,
    fullCircle = false,
    knockbackMult = 1.0,
    stunDuration = 0,
  ): number {
    const def = KRATOS_WEAPONS[kId];
    const visualScale = this.getPlayerVisualScale();
    const ox = this.player.x;
    const oy = this.player.y + Math.max(1.8, visualScale * 2.0);
    const oz = this.player.z;
    const hitColor = def.colorHex;
    let hitCount = 0;

    for (let k = this.hunters.length - 1; k >= 0; k--) {
      const h = this.hunters[k];
      const dx = h.x - ox;
      const dy = Math.max(1.6, h.radius) - oy;
      const dz = h.z - oz;
      const horizDist = Math.hypot(dx, dz);
      const maxD = reach + h.radius;
      if (horizDist > maxD || Math.abs(dy) > Math.max(6.5, reach * 0.65)) continue;
      if (!fullCircle && horizDist > 1.2) {
        const dot = (dx * fx + dz * fz) / horizDist;
        if (dot < arcCos) continue;
      }
      hitCount++;
      h.hp -= dmg;
      h.hitFlash = 0.14;
      const kbDist = horizDist || 1;
      const kbSpeed = (kId === 'blade_of_olympus' ? 28 : kId === 'leviathan_axe' ? 22 : 14) * knockbackMult;
      h.vx = (dx / kbDist) * kbSpeed;
      h.vz = (dz / kbDist) * kbSpeed;
      if (kId === 'leviathan_axe' || stunDuration > 0) {
        h.stunTimer = Math.max(h.stunTimer, stunDuration > 0 ? stunDuration : 1.5);
      }
      if ((this.gameMode === 'solo' && this.soloVampireMode) || this.player.kratosRunics.r4.active > 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.kratosRunics.r4.active > 0 ? 10 : 14));
      }
      this.createParticles(h.x, 2.2, h.z, hitColor, 8, 16);
      if (h.hp <= 0) this.registerPhase2Kill(h, k);
    }

    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
        const v = this.vehicles[vi];
        const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : 2.5;
        const dx = v.x - ox;
        const dy = vy - oy;
        const dz = v.z - oz;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > reach + v.radius + 1.5) continue;
        if (Math.abs(dy) > Math.max(7.5, reach * 0.72) && fy < 0.25) continue;
        if (!fullCircle && horizDist > 2.0) {
          const dot = (dx * fx + dz * fz) / horizDist;
          if (dot < arcCos) continue;
        }
        hitCount++;
        v.hp -= dmg * this.furyMultiplier;
        v.hitFlash = 0.14;
        this.createParticles(v.x, vy, v.z, hitColor, 10, 18);
        if (v.hp <= 0) this.destroyVehicle(v, vi);
      }
    }

    const isSwarmMode =
      this.gameMode === 'solo' &&
      this.phase >= 3 &&
      PHASE_META[this.phase].objectiveMode === 'devour_swarm';
    if (isSwarmMode) {
      for (let si = this.sponges.length - 1; si >= 0; si--) {
        const s = this.sponges[si];
        const dx = s.x - ox;
        const dz = s.z - oz;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > reach + s.radius + 1) continue;
        if (!fullCircle && horizDist > 1.5 && (dx * fx + dz * fz) / horizDist < arcCos) continue;
        hitCount++;
        this.createParticles(s.x, 3.2, s.z, 0x34d399, 12, 18);
        this.actorsGroup.remove(s.mesh);
        this.sponges.splice(si, 1);
        this.player.kills++;
        this.furyMultiplier = Number((this.furyMultiplier + 0.08).toFixed(2));
        this.sound.playEat(6);
        this.advancePhaseObjective(1);
      }
    }

    if (this.gameMode === 'solo' && (this.phase >= 3 || kId === 'blade_of_olympus')) {
      for (const b of this.buildings) {
        if (b.demolished) continue;
        const dx = b.x - ox;
        const dz = b.z - oz;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > reach + b.trunkRadius) continue;
        if (!fullCircle && horizDist > b.trunkRadius + 1.5 && (dx * fx + dz * fz) / horizDist < arcCos) continue;
        if (this.phase >= 3) {
          hitCount++;
          this.demolishBuilding(b);
        }
      }
    }

    if (this.boss) {
      const dx = this.boss.x - ox;
      const dz = this.boss.z - oz;
      const horizDist = Math.hypot(dx, dz);
      const bossY = Math.max(3.5, this.boss.radius * 0.72);
      const dy = bossY - oy;
      if (
        horizDist <= reach + this.boss.radius + 2.0 &&
        Math.abs(dy) <= Math.max(9, reach * 0.85) &&
        (fullCircle || horizDist <= this.boss.radius + 2.0 || (dx * fx + dz * fz) / (horizDist || 1) >= arcCos)
      ) {
        hitCount++;
        this.createParticles(this.boss.x, bossY, this.boss.z, hitColor, 12, 20);
        this.damageBoss(dmg * 0.95);
      }
    }

    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        const dx = rp.x - ox;
        const dy = (rp.y || 0) - this.player.y;
        const dz = rp.z - oz;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > reach + rRad + 1.5 || Math.abs(dy) > Math.max(6.5, reach * 0.65)) continue;
        if (!fullCircle && horizDist > rRad + 1.2 && (dx * fx + dz * fz) / horizDist < arcCos) continue;
        hitCount++;
        this.createParticles(rp.x, (rp.y || 0) + 2.2, rp.z, hitColor, 10, 18);
        this.net.sendHit(rp.id, Math.round(dmg), 'weapon');
      }
    }

    if (hitCount > 0) {
      this.triggerEnemyHitmarker(false);
    }

    if (hitCount > 0 || fullCircle || kId === 'blade_of_olympus' || (kId === 'leviathan_axe' && level >= 2)) {
      const impactX = ox + fx * Math.min(reach * 0.55, 8.5);
      const impactZ = oz + fz * Math.min(reach * 0.55, 8.5);
      if (hitCount > 0 || fullCircle) {
        this.spawnShockwaveRing(
          fullCircle ? ox : impactX,
          0.35 + this.player.y,
          fullCircle ? oz : impactZ,
          hitColor,
          Math.max(4.5, (fullCircle ? reach : reach * 0.65)),
          0.26,
        );
        this.screenShake = Math.max(this.screenShake, fullCircle ? 0.95 : 0.42);
      }
    }

    return hitCount;
  }

  private fireKratosWeapon(attackKind: 'light' | 'heavy' = 'light'): void {
    const kId = this.player.kratosWeapon;
    const lvl = this.player.kratosLevels[kId] ?? 1;
    const stats = getKratosWeaponStats(kId, lvl);
    const def = stats.def;
    const isHeavy = attackKind === 'heavy';
    const rageActive = this.player.kratosRunics.r4.active > 0;

    const overdriveActive = this.gameMode === 'solo' && this.player.skills.overdrive.active > 0;
    const cooldownMult =
      (overdriveActive ? 0.55 : 1.0) *
      (rageActive ? 0.7 : 1.0) *
      (isHeavy ? 1.55 : 1.0) *
      (this.gameMode === 'solo' && this.soloUnlimitedDash ? 0.6 : 1.0);
    this.player.fireCooldown = stats.cooldown * cooldownMult;
    const swingDur = Math.min(isHeavy ? 0.38 : 0.28, Math.max(0.14, this.player.fireCooldown * 0.88));
    this.player.kratosSwingTimer = swingDur;
    this.player.kratosSwingDuration = swingDur;
    this.player.kratosSwingCombo = (this.player.kratosSwingCombo + 1) % 3;

    this.sound.playKratosAttack(kId, isHeavy);
    this.fpRecoil = isHeavy ? 1.35 : 0.85;
    this.triggerHaptic(isHeavy ? 26 : 14);

    const isFpsAim = this.cameraMode === 'first_person' && !(this.gameMode === 'solo' && this.soloAutoAim);
    const visualScale = this.getPlayerVisualScale();
    const baseAng = this.player.aimAngle;
    let fx = Math.sin(baseAng);
    let fy = 0;
    let fz = Math.cos(baseAng);
    if (isFpsAim) {
      this.camera.getWorldDirection(_v3A);
      fx = _v3A.x;
      fy = _v3A.y;
      fz = _v3A.z;
    }

    const reach = stats.meleeReach * Math.max(1, visualScale * 0.72) * (isHeavy ? 1.28 : 1.0);
    const relicMult =
      (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) *
      (rageActive ? 1.6 : 1.0) *
      (isHeavy ? 1.85 : 1.0) *
      this.getSoloDamageMult();
    const dmg =
      this.gameMode === 'solo' && this.soloOneHitKill ? 999999 : stats.damage * relicMult;

    this.muzzleFlashLight.color.setHex(rageActive ? 0xef4444 : def.colorHex);
    this.muzzleFlashLight.intensity = isHeavy ? 9.5 : 6.2;
    this.muzzleFlashLight.position.set(
      this.player.x + fx * Math.max(2, reach * 0.35),
      this.player.y + 2.8,
      this.player.z + fz * Math.max(2, reach * 0.35),
    );
    this.muzzleFlashTimer = isHeavy ? 0.12 : 0.08;

    this.spawnKratosSlashVfx(kId, lvl, fx, fy, fz, reach, this.player.kratosSwingCombo, baseAng, isHeavy);
    const arcCos = isHeavy ? Math.min(def.meleeArcCos, -0.15) : def.meleeArcCos;
    const hitCount = this.applyKratosMeleeHit(
      kId,
      lvl,
      reach,
      arcCos,
      dmg,
      fx,
      fy,
      fz,
      false,
      isHeavy ? 1.55 : 1.0,
      isHeavy ? 2.2 : 0,
    );
    if (isHeavy) {
      this.screenShake = Math.max(this.screenShake, 0.85);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
      const impX = this.player.x + fx * reach * 0.55;
      const impZ = this.player.z + fz * reach * 0.55;
      this.spawnShockwaveRing(impX, 0.35 + this.player.y, impZ, rageActive ? 0xef4444 : def.colorHex, Math.max(7.5, reach * 0.72), 0.3);
      if (hitCount > 0) {
        this.addFloatingText(impX, 6.2 + this.player.y, impZ, 'GOLPE PESADO!', '#fbbf24');
      }
    }
    if (rageActive && hitCount > 0) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
    }
  }

  private disposeObject3D(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material.dispose();
        }
      }
    });
  }

  private clearKratosRunics(): void {
    for (const r of this.kratosActiveRunics) {
      if (r.mesh) {
        this.fxGroup.remove(r.mesh);
        this.disposeObject3D(r.mesh);
      }
      if (r.subTargets) {
        for (const st of r.subTargets) {
          this.fxGroup.remove(st.mesh);
          this.disposeObject3D(st.mesh);
          if (st.ringMesh) {
            this.fxGroup.remove(st.ringMesh);
            (st.ringMesh.material as THREE.Material).dispose();
          }
        }
      }
    }
    this.kratosActiveRunics = [];
    this.kratosRunicDashTimer = 0;
    this.kratosRunicSpinTimer = 0;
  }

  private applyKratosAreaDamageAt(
    ox: number,
    oz: number,
    radius: number,
    dmg: number,
    kId: KratosWeaponId,
    knockbackMult = 1.0,
    stunDuration = 0,
    colorHex = 0x38bdf8,
    pullInward = false,
  ): number {
    let hitCount = 0;
    for (let k = this.hunters.length - 1; k >= 0; k--) {
      const h = this.hunters[k];
      const dx = h.x - ox;
      const dz = h.z - oz;
      const d = Math.hypot(dx, dz);
      if (d > radius + h.radius) continue;
      hitCount++;
      h.hp -= dmg;
      h.hitFlash = 0.14;
      const safe = d || 1;
      const kbSpeed = (kId === 'blade_of_olympus' ? 28 : kId === 'leviathan_axe' ? 22 : 16) * knockbackMult;
      if (pullInward) {
        h.vx = (-dx / safe) * 18;
        h.vz = (-dz / safe) * 18;
      } else {
        h.vx = (dx / safe) * kbSpeed;
        h.vz = (dz / safe) * kbSpeed;
      }
      if (stunDuration > 0 || kId === 'leviathan_axe') {
        h.stunTimer = Math.max(h.stunTimer, stunDuration > 0 ? stunDuration : 1.5);
      }
      if ((this.gameMode === 'solo' && this.soloVampireMode) || this.player.kratosRunics.r4.active > 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
      }
      this.createParticles(h.x, 2.2, h.z, colorHex, 6, 15);
      if (h.hp <= 0) this.registerPhase2Kill(h, k);
    }

    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
        const v = this.vehicles[vi];
        const d = Math.hypot(v.x - ox, v.z - oz);
        if (d > radius + v.radius + 1.5) continue;
        hitCount++;
        v.hp -= dmg * this.furyMultiplier;
        v.hitFlash = 0.14;
        this.createParticles(v.x, 2.8, v.z, colorHex, 8, 18);
        if (v.hp <= 0) this.destroyVehicle(v, vi);
      }
      if (PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
        for (let si = this.sponges.length - 1; si >= 0; si--) {
          const s = this.sponges[si];
          if (Math.hypot(s.x - ox, s.z - oz) > radius + s.radius + 1) continue;
          hitCount++;
          this.createParticles(s.x, 3.0, s.z, colorHex, 10, 16);
          this.actorsGroup.remove(s.mesh);
          this.sponges.splice(si, 1);
          this.player.kills++;
          this.furyMultiplier = Number((this.furyMultiplier + 0.08).toFixed(2));
          this.advancePhaseObjective(1);
        }
      }
      for (const b of this.buildings) {
        if (b.demolished) continue;
        if (Math.hypot(b.x - ox, b.z - oz) <= radius + b.trunkRadius) {
          this.demolishBuilding(b);
        }
      }
    }

    if (this.boss && Math.hypot(this.boss.x - ox, this.boss.z - oz) <= radius + this.boss.radius + 2.0) {
      hitCount++;
      this.createParticles(this.boss.x, 3.8, this.boss.z, colorHex, 10, 20);
      this.damageBoss(dmg * 0.95);
    }

    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        if (Math.hypot(rp.x - ox, rp.z - oz) <= radius + rRad + 1.5) {
          hitCount++;
          this.createParticles(rp.x, (rp.y || 0) + 2.2, rp.z, colorHex, 9, 18);
          this.net.sendHit(rp.id, Math.round(dmg), 'weapon');
        }
      }
    }
    if (hitCount > 0) {
      this.triggerEnemyHitmarker(false);
    }
    return hitCount;
  }

  private applyKratosLineDamage(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    length: number,
    halfWidth: number,
    dmg: number,
    kId: KratosWeaponId,
    stunDuration: number,
    colorHex: number,
  ): number {
    let hitCount = 0;
    const pointDistToRay = (tx: number, tz: number, r: number): boolean => {
      const rx = tx - ox;
      const rz = tz - oz;
      const proj = rx * dx + rz * dz;
      if (proj < -1 || proj > length + r) return false;
      const cx = ox + dx * Math.max(0, Math.min(length, proj));
      const cz = oz + dz * Math.max(0, Math.min(length, proj));
      return Math.hypot(tx - cx, tz - cz) <= halfWidth + r;
    };

    for (let k = this.hunters.length - 1; k >= 0; k--) {
      const h = this.hunters[k];
      if (!pointDistToRay(h.x, h.z, h.radius)) continue;
      hitCount++;
      h.hp -= dmg;
      h.hitFlash = 0.14;
      h.vx = dx * 16;
      h.vz = dz * 16;
      if (stunDuration > 0 || kId === 'leviathan_axe') {
        h.stunTimer = Math.max(h.stunTimer, stunDuration);
      }
      this.createParticles(h.x, 2.2, h.z, colorHex, 6, 15);
      if (h.hp <= 0) this.registerPhase2Kill(h, k);
    }

    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
        const v = this.vehicles[vi];
        if (!pointDistToRay(v.x, v.z, v.radius)) continue;
        hitCount++;
        v.hp -= dmg * this.furyMultiplier;
        v.hitFlash = 0.14;
        this.createParticles(v.x, 2.6, v.z, colorHex, 8, 18);
        if (v.hp <= 0) this.destroyVehicle(v, vi);
      }
    }

    if (this.boss && pointDistToRay(this.boss.x, this.boss.z, this.boss.radius + 1.2)) {
      hitCount++;
      this.createParticles(this.boss.x, 3.8, this.boss.z, colorHex, 10, 20);
      this.damageBoss(dmg * 0.95);
    }

    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        if (pointDistToRay(rp.x, rp.z, rRad)) {
          hitCount++;
          this.createParticles(rp.x, (rp.y || 0) + 2.2, rp.z, colorHex, 9, 18);
          this.net.sendHit(rp.id, Math.round(dmg), 'weapon');
        }
      }
    }
    if (hitCount > 0) {
      this.triggerEnemyHitmarker(false);
    }
    return hitCount;
  }

  private spawnKratosRadialPillars(
    cx: number,
    cz: number,
    radius: number,
    colorHex: number,
    weaponId: KratosWeaponId,
    count = 8,
  ): THREE.Group {
    const grp = new THREE.Group();
    const isAxe = weaponId === 'leviathan_axe';
    const isChaos = weaponId === 'blades_of_chaos';
    const isSpear = weaponId === 'draupnir_spear';
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const dist = radius * (0.48 + (i % 2) * 0.25);
      const px = cx + Math.sin(a) * dist;
      const pz = cz + Math.cos(a) * dist;
      let pillar: THREE.Mesh;
      if (isAxe) {
        pillar = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 7.2, 5),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xbae6fd : colorHex, transparent: true, opacity: 0.92 }),
        );
        pillar.rotation.z = Math.sin(a) * 0.25;
        pillar.rotation.x = Math.cos(a) * 0.25;
        pillar.position.set(px, 3.1, pz);
      } else if (isChaos) {
        pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 1.45, 7.8, 7),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xff5a1f, transparent: true, opacity: 0.9 }),
        );
        pillar.position.set(px, 3.4, pz);
      } else if (isSpear) {
        pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 6.2, 6),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }),
        );
        pillar.position.set(px, 2.8, pz);
      } else {
        pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 1.15, 11.5, 8),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe0f2fe : colorHex, transparent: true, opacity: 0.92 }),
        );
        pillar.position.set(px, 5.2, pz);
      }
      grp.add(pillar);
    }
    this.fxGroup.add(grp);
    return grp;
  }

  private stepKratosRunics(dt: number): void {
    if (this.kratosRunicDashTimer > 0) {
      this.kratosRunicDashTimer = Math.max(0, this.kratosRunicDashTimer - dt);
    }
    if (this.kratosRunicSpinTimer > 0) {
      this.kratosRunicSpinTimer = Math.max(0, this.kratosRunicSpinTimer - dt);
    }
    if (this.kratosActiveRunics.length === 0) return;

    for (let i = this.kratosActiveRunics.length - 1; i >= 0; i--) {
      const r = this.kratosActiveRunics[i];
      r.life -= dt;
      r.tickTimer -= dt;
      const progress = 1 - Math.max(0, r.life / r.maxLife);

      if (r.kind === 'spin') {
        if (r.mesh) {
          r.mesh.position.set(this.player.x, this.player.y + 2.2, this.player.z);
          r.mesh.rotation.y += dt * 20;
          r.mesh.children.forEach((c, idx) => {
            c.rotation.z = Math.sin(this.elapsed * 14 + idx) * 0.32;
          });
          if (r.life < 0.22) {
            const fade = Math.max(0.05, r.life / 0.22);
            r.mesh.scale.setScalar(fade);
          }
        }
        if (r.tickTimer <= 0) {
          r.tickTimer = r.tickInterval;
          r.stepCount++;
          const ang = this.elapsed * 12 + r.stepCount * 1.4;
          this.spawnKratosSlashVfx(
            r.weaponId,
            r.level,
            Math.sin(ang),
            0,
            Math.cos(ang),
            r.reach,
            r.stepCount % 2,
            ang,
            r.isHeavy,
          );
          this.applyKratosMeleeHit(
            r.weaponId,
            r.level,
            r.reach,
            -1,
            r.damage * 0.28,
            Math.sin(ang),
            0,
            Math.cos(ang),
            true,
            r.knockbackMult * 0.7,
            r.stunDuration * 0.45,
          );
        }
      } else if (r.kind === 'slam') {
        if (r.stepCount === 0 && r.tickTimer <= 0) {
          // Impact moment after leaping upward!
          r.stepCount = 1;
          this.player.y = 0;
          this.player.vy = 0;
          this.player.grounded = true;
          this.screenShake = Math.max(this.screenShake, 1.75);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.06);
          this.sound.playExplosion(1.35);
          this.spawnFlashLight(this.player.x, 3.5, this.player.z, r.colorHex, 14, r.reach * 2.5);
          this.spawnShockwaveRing(this.player.x, 0.45, this.player.z, r.colorHex, r.reach * 1.15, 0.45);
          this.spawnShockwaveRing(this.player.x, 1.2, this.player.z, 0xffffff, r.reach * 0.72, 0.34);
          this.createParticles(this.player.x, 2.2, this.player.z, r.colorHex, 38, 30);
          r.mesh = this.spawnKratosRadialPillars(
            this.player.x,
            this.player.z,
            r.reach * 0.78,
            r.colorHex,
            r.weaponId,
            r.isHeavy ? 10 : 8,
          );
          r.x = this.player.x;
          r.z = this.player.z;
          this.applyKratosAreaDamageAt(
            this.player.x,
            this.player.z,
            r.reach,
            r.damage,
            r.weaponId,
            r.knockbackMult,
            r.stunDuration,
            r.colorHex,
          );
        } else if (r.stepCount === 1 && r.mesh) {
          // Animate pillars erupting then sinking
          const postP = Math.max(0, (r.maxLife - 0.22 - r.life) / Math.max(0.1, r.maxLife - 0.22));
          const yScale = postP < 0.25 ? postP / 0.25 : Math.max(0.05, 1 - (postP - 0.25) / 0.75);
          r.mesh.scale.set(1, Math.max(0.05, yScale), 1);
          // Draupnir's Honour of the Fallen detonates planted spears mid-way!
          if (r.weaponId === 'draupnir_spear' && postP >= 0.48 && r.hitTargets.size === 0) {
            r.hitTargets.add('detonated');
            this.sound.playExplosion(1.1);
            this.spawnShockwaveRing(r.x, 0.5, r.z, 0xfef08a, r.reach * 1.1, 0.38);
            this.createParticles(r.x, 3.0, r.z, 0xfbbf24, 32, 28);
            this.applyKratosAreaDamageAt(r.x, r.z, r.reach, r.damage * 0.45, r.weaponId, 1.5, 2.0, 0xfbbf24);
          }
        }
      } else if (r.kind === 'beam') {
        const aimAng = this.player.aimAngle;
        const dx = Math.sin(aimAng);
        const dz = Math.cos(aimAng);
        const beamLen = Math.max(36, r.reach * 1.45);
        if (r.mesh) {
          r.mesh.position.set(
            this.player.x + dx * (beamLen * 0.5 + 1.5),
            this.player.y + 2.6,
            this.player.z + dz * (beamLen * 0.5 + 1.5),
          );
          r.mesh.rotation.y = aimAng;
          const pulse = 0.82 + Math.sin(this.elapsed * 32) * 0.24;
          const fade = r.life < 0.2 ? Math.max(0.08, r.life / 0.2) : 1;
          r.mesh.scale.set(pulse * fade, pulse * fade, 1);
        }
        if (r.tickTimer <= 0) {
          r.tickTimer = r.tickInterval;
          r.stepCount++;
          if (r.weaponId === 'draupnir_spear') {
            // Thousand Soldiers: rapid-fire phantom golden spear streaks!
            for (let s = -1; s <= 1; s++) {
              const ang = aimAng + s * 0.055;
              const spd = 165;
              this.spawnProjectile(
                this.playerBullets,
                this.player.x + Math.sin(ang) * 2.2,
                2.7 + this.player.y,
                this.player.z + Math.cos(ang) * 2.2,
                Math.sin(ang) * spd,
                0,
                Math.cos(ang) * spd,
                r.damage * 0.22,
                0xfde047,
                false,
                0.42,
                0.45,
                false,
                true,
                { kratosWeapon: 'draupnir_spear', kratosLevel: r.level },
              );
            }
          }
          this.applyKratosLineDamage(
            this.player.x,
            this.player.z,
            dx,
            dz,
            beamLen,
            r.isHeavy ? 4.2 : 3.2,
            r.damage * 0.24,
            r.weaponId,
            r.stunDuration * 0.45,
            r.colorHex,
          );
          const tipX = this.player.x + dx * (beamLen * 0.72);
          const tipZ = this.player.z + dz * (beamLen * 0.72);
          this.createParticles(tipX, 2.5 + this.player.y, tipZ, r.colorHex, 6, 18);
        }
      } else if (r.kind === 'dash') {
        if (r.tickTimer <= 0) {
          r.tickTimer = r.tickInterval;
          r.stepCount++;
          const fx = Math.sin(this.kratosRunicDashAngle);
          const fz = Math.cos(this.kratosRunicDashAngle);
          this.spawnKratosSlashVfx(
            r.weaponId,
            r.level,
            fx,
            0,
            fz,
            r.reach * 0.75,
            r.stepCount,
            this.kratosRunicDashAngle,
            true,
          );
          this.createParticles(this.player.x, 2.2 + this.player.y, this.player.z, r.colorHex, 14, 20);
          this.applyKratosAreaDamageAt(
            this.player.x + fx * 3,
            this.player.z + fz * 3,
            r.reach * 0.58,
            r.damage * 0.34,
            r.weaponId,
            r.knockbackMult * 0.8,
            r.stunDuration * 0.5,
            r.colorHex,
          );
        }
        if (r.life <= 0) {
          // Finisher cross-slash burst at end of dash!
          const fx = Math.sin(this.kratosRunicDashAngle);
          const fz = Math.cos(this.kratosRunicDashAngle);
          this.spawnShockwaveRing(this.player.x, 0.45 + this.player.y, this.player.z, r.colorHex, r.reach * 0.85, 0.35);
          this.spawnKratosSlashVfx(r.weaponId, r.level, fx, 0, fz, r.reach, 0, this.kratosRunicDashAngle + 0.5, true);
          this.spawnKratosSlashVfx(r.weaponId, r.level, fx, 0, fz, r.reach, 1, this.kratosRunicDashAngle - 0.5, true);
          this.applyKratosAreaDamageAt(
            this.player.x + fx * 4,
            this.player.z + fz * 4,
            r.reach * 0.78,
            r.damage * 0.6,
            r.weaponId,
            r.knockbackMult,
            r.stunDuration,
            r.colorHex,
          );
        }
      } else if (r.kind === 'vortex') {
        const pullRad = r.reach * 1.35;
        if (r.mesh) {
          r.mesh.rotation.y += dt * 7.5;
          r.mesh.children.forEach((c, idx) => {
            c.rotation.z += dt * (4 + idx * 2.5);
          });
          const sc = r.life < 0.25 ? Math.max(0.1, r.life / 0.25) : 0.92 + Math.sin(this.elapsed * 8) * 0.1;
          r.mesh.scale.setScalar(sc);
        }
        // Continuous inward pull
        for (const h of this.hunters) {
          const dx = r.x - h.x;
          const dz = r.z - h.z;
          const d = Math.hypot(dx, dz);
          if (d > 1.5 && d <= pullRad) {
            h.x += (dx / d) * 24 * dt;
            h.z += (dz / d) * 24 * dt;
          }
        }
        if (this.gameMode === 'solo' && this.phase >= 3) {
          for (const v of this.vehicles) {
            const dx = r.x - v.x;
            const dz = r.z - v.z;
            const d = Math.hypot(dx, dz);
            if (d > 2.5 && d <= pullRad) {
              v.x += (dx / d) * 14 * dt;
              v.z += (dz / d) * 14 * dt;
            }
          }
        }
        if (r.tickTimer <= 0) {
          r.tickTimer = r.tickInterval;
          this.createParticles(r.x, 3.2, r.z, r.colorHex, 10, 22);
          this.applyKratosAreaDamageAt(
            r.x,
            r.z,
            r.reach * 0.9,
            r.damage * 0.2,
            r.weaponId,
            0.3,
            r.stunDuration * 0.45,
            r.colorHex,
            true,
          );
        }
        if (r.life <= 0) {
          // Final explosive cyclone burst!
          this.sound.playExplosion(1.2);
          this.spawnShockwaveRing(r.x, 0.5, r.z, r.colorHex, r.reach * 1.2, 0.45);
          this.createParticles(r.x, 3.0, r.z, r.colorHex, 34, 30);
          this.applyKratosAreaDamageAt(
            r.x,
            r.z,
            r.reach * 1.05,
            r.damage * 0.55,
            r.weaponId,
            r.knockbackMult * 1.35,
            r.stunDuration,
            r.colorHex,
          );
        }
      } else if (r.kind === 'rain' && r.subTargets) {
        for (const st of r.subTargets) {
          if (st.detonated) continue;
          if (st.delay > 0) {
            st.delay -= dt;
            if (st.ringMesh) {
              st.ringMesh.scale.setScalar(1.2 + Math.sin(this.elapsed * 16) * 0.35);
            }
            continue;
          }
          st.mesh.visible = true;
          st.y += st.vy * dt;
          st.mesh.position.set(st.x, st.y, st.z);
          if (r.weaponId === 'blades_of_chaos') {
            st.mesh.rotation.x += dt * 8;
            st.mesh.rotation.z += dt * 6;
          }
          if (st.y <= 0.6) {
            st.detonated = true;
            this.fxGroup.remove(st.mesh);
            this.disposeObject3D(st.mesh);
            if (st.ringMesh) {
              this.fxGroup.remove(st.ringMesh);
              (st.ringMesh.material as THREE.Material).dispose();
              st.ringMesh = undefined;
            }
            this.sound.playExplosion(0.62);
            this.screenShake = Math.max(this.screenShake, 0.72);
            this.spawnShockwaveRing(st.x, 0.45, st.z, r.colorHex, r.reach * 0.46, 0.36);
            this.createParticles(st.x, 1.8, st.z, r.colorHex, 16, 24);
            this.applyKratosAreaDamageAt(
              st.x,
              st.z,
              r.reach * 0.52,
              r.damage * 0.28,
              r.weaponId,
              r.knockbackMult * 0.85,
              r.stunDuration * 0.55,
              r.colorHex,
            );
          }
        }
      } else if (r.kind === 'throw') {
        // True Boomerang / Ricochet Spinning Leviathan Axe
        if (r.mesh) {
          r.mesh.rotation.y += dt * 24;
          r.mesh.rotation.x += dt * 10;
        }
        const returning = r.stepCount >= 4 || progress > 0.52;
        if (returning) {
          const toPx = this.player.x - r.x;
          const toPz = this.player.z - r.z;
          const distP = Math.hypot(toPx, toPz) || 1;
          const spd = 92;
          r.vx = (toPx / distP) * spd;
          r.vz = (toPz / distP) * spd;
          if (distP < 3.5) {
            r.life = 0;
          }
        }
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        if (r.mesh) r.mesh.position.set(r.x, 2.5 + this.player.y, r.z);
        if (r.tickTimer <= 0) {
          r.tickTimer = 0.05;
          this.createParticles(r.x, 2.4 + this.player.y, r.z, r.colorHex, 3, 10);
        }
        // Check ricochet hit against hunters, vehicles, remotePlayers, or boss
        let bounced = false;
        for (let k = this.hunters.length - 1; k >= 0; k--) {
          const h = this.hunters[k];
          const key = `h:${h.mesh.uuid}`;
          if (!returning && r.hitTargets.has(key)) continue;
          if (Math.hypot(h.x - r.x, h.z - r.z) <= h.radius + 4.2) {
            r.hitTargets.add(key);
            bounced = true;
            h.hp -= r.damage * 0.55;
            h.hitFlash = 0.14;
            h.stunTimer = Math.max(h.stunTimer, r.stunDuration);
            this.spawnShockwaveRing(h.x, 0.5, h.z, r.colorHex, 8.5, 0.28);
            this.createParticles(h.x, 2.4, h.z, r.colorHex, 14, 20);
            if (h.hp <= 0) this.registerPhase2Kill(h, k);
            break;
          }
        }
        if (!bounced && this.gameMode === 'solo' && this.phase >= 3) {
          for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
            const v = this.vehicles[vi];
            const key = `v:${v.mesh.uuid}`;
            if (!returning && r.hitTargets.has(key)) continue;
            if (Math.hypot(v.x - r.x, v.z - r.z) <= v.radius + 4.2) {
              r.hitTargets.add(key);
              bounced = true;
              v.hp -= r.damage * 0.55 * this.furyMultiplier;
              v.hitFlash = 0.14;
              this.spawnShockwaveRing(v.x, 0.5, v.z, r.colorHex, 9.5, 0.28);
              this.createParticles(v.x, 2.6, v.z, r.colorHex, 14, 20);
              if (v.hp <= 0) this.destroyVehicle(v, vi);
              break;
            }
          }
        }
        if (!bounced && this.gameMode === 'multiplayer') {
          for (const rp of this.remotePlayers.values()) {
            if (!rp.state.alive) continue;
            const key = `p:${rp.id}`;
            if (!returning && r.hitTargets.has(key)) continue;
            const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
            if (Math.hypot(rp.x - r.x, rp.z - r.z) <= rRad + 4.2) {
              r.hitTargets.add(key);
              bounced = true;
              this.spawnShockwaveRing(rp.x, 0.5 + (rp.y || 0), rp.z, r.colorHex, 8.5, 0.28);
              this.createParticles(rp.x, (rp.y || 0) + 2.4, rp.z, r.colorHex, 14, 20);
              this.net.sendHit(rp.id, Math.round(r.damage * 0.55), 'weapon');
              break;
            }
          }
        }
        if (!bounced && this.boss && Math.hypot(this.boss.x - r.x, this.boss.z - r.z) <= this.boss.radius + 4.5) {
          if (returning || !r.hitTargets.has('boss')) {
            r.hitTargets.add('boss');
            bounced = true;
            this.damageBoss(r.damage * 0.55);
            this.spawnShockwaveRing(this.boss.x, 1.0, this.boss.z, r.colorHex, 11, 0.3);
            this.createParticles(this.boss.x, 3.5, this.boss.z, r.colorHex, 16, 22);
          }
        }
        if (bounced && !returning) {
          r.stepCount++;
          // Find next nearest unhit enemy for ricochet!
          let bestX: number | null = null;
          let bestZ: number | null = null;
          let bestD = 34;
          for (let k = 0; k < this.hunters.length; k++) {
            const h = this.hunters[k];
            if (r.hitTargets.has(`h:${h.mesh.uuid}`)) continue;
            const d = Math.hypot(h.x - r.x, h.z - r.z);
            if (d < bestD) {
              bestD = d;
              bestX = h.x;
              bestZ = h.z;
            }
          }
          if (this.gameMode === 'solo' && this.phase >= 3) {
            for (let vi = 0; vi < this.vehicles.length; vi++) {
              const v = this.vehicles[vi];
              if (r.hitTargets.has(`v:${v.mesh.uuid}`)) continue;
              const d = Math.hypot(v.x - r.x, v.z - r.z);
              if (d < bestD) {
                bestD = d;
                bestX = v.x;
                bestZ = v.z;
              }
            }
          }
          if (this.gameMode === 'multiplayer') {
            for (const rp of this.remotePlayers.values()) {
              if (!rp.state.alive || r.hitTargets.has(`p:${rp.id}`)) continue;
              const d = Math.hypot(rp.x - r.x, rp.z - r.z);
              if (d < bestD) {
                bestD = d;
                bestX = rp.x;
                bestZ = rp.z;
              }
            }
          }
          if (bestX !== null && bestZ !== null) {
            const dx = bestX - r.x;
            const dz = bestZ - r.z;
            const d = Math.hypot(dx, dz) || 1;
            r.vx = (dx / d) * 86;
            r.vz = (dz / d) * 86;
          }
        }
        if (r.life <= 0) {
          this.spawnShockwaveRing(this.player.x, 0.5 + this.player.y, this.player.z, r.colorHex, r.isHeavy ? r.reach * 1.15 : 8, 0.36);
          if (r.isHeavy) {
            this.sound.playExplosion(1.1);
            this.applyKratosAreaDamageAt(
              this.player.x,
              this.player.z,
              r.reach,
              r.damage * 0.65,
              r.weaponId,
              r.knockbackMult,
              r.stunDuration,
              r.colorHex,
            );
          }
        }
      } else if (r.kind === 'barrage') {
        if (r.runicId === 'river_of_knives') {
          // Sequential marching line of erupting ice spires!
          if (r.tickTimer <= 0 && r.stepCount < 6) {
            r.tickTimer = 0.08;
            r.stepCount++;
            const dist = r.stepCount * 5.8;
            const sx = r.x + Math.sin(r.angle) * dist;
            const sz = r.z + Math.cos(r.angle) * dist;
            this.spawnShockwaveRing(sx, 0.45, sz, r.colorHex, 7.5, 0.34);
            this.createParticles(sx, 2.2, sz, 0xbae6fd, 16, 22);
            const spire = new THREE.Mesh(
              new THREE.ConeGeometry(1.4, 7.5, 5),
              new THREE.MeshBasicMaterial({ color: r.stepCount % 2 === 0 ? 0xbae6fd : r.colorHex, transparent: true, opacity: 0.9 }),
            );
            spire.position.set(sx, 3.3, sz);
            this.fxGroup.add(spire);
            this.explosionRings.push({ mesh: spire, life: 0.45, maxLife: 0.45, endScale: 0.3 });
            this.applyKratosAreaDamageAt(sx, sz, 7.8, r.damage * 0.36, r.weaponId, r.knockbackMult, r.stunDuration, r.colorHex);
          }
        } else if (r.subTargets) {
          // Sticky Chaos bombs / Draupnir golden spears that land and chain-detonate!
          for (const st of r.subTargets) {
            if (st.detonated) continue;
            if (st.delay > 0) {
              st.delay -= dt;
              const pulse = 1.0 + Math.sin(this.elapsed * 26) * 0.25;
              st.mesh.scale.setScalar(pulse);
              continue;
            }
            st.detonated = true;
            this.fxGroup.remove(st.mesh);
            this.disposeObject3D(st.mesh);
            this.sound.playExplosion(0.58);
            this.spawnShockwaveRing(st.x, 0.45, st.z, r.colorHex, 8.2, 0.34);
            this.createParticles(st.x, 2.0, st.z, r.colorHex, 16, 24);
            this.applyKratosAreaDamageAt(st.x, st.z, 8.8, r.damage * 0.32, r.weaponId, r.knockbackMult, r.stunDuration * 0.6, r.colorHex);
          }
        } else if (r.tickTimer <= 0 && r.stepCount < 3) {
          // Gale Force / Sovereign Thrust: 3 rapid advancing shockwaves
          r.tickTimer = 0.13;
          r.stepCount++;
          const dist = r.stepCount * 7.5;
          const sx = r.x + Math.sin(r.angle) * dist;
          const sz = r.z + Math.cos(r.angle) * dist;
          this.spawnKratosSlashVfx(r.weaponId, r.level, Math.sin(r.angle), 0, Math.cos(r.angle), r.reach * 0.72, r.stepCount, r.angle, true);
          this.spawnShockwaveRing(sx, 0.45, sz, r.colorHex, 9.5, 0.3);
          this.applyKratosAreaDamageAt(sx, sz, 9.5, r.damage * 0.42, r.weaponId, r.knockbackMult, r.stunDuration * 0.7, r.colorHex);
        }
      } else if (r.kind === 'wave') {
        // Advancing elemental wave / volcanic fissure / golden wind tornado
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        if (r.mesh) {
          r.mesh.position.set(r.x, 1.8 + this.player.y, r.z);
          if (r.runicId === 'finger_of_ruin') {
            r.mesh.rotation.y += dt * 14;
          }
        }
        if (r.tickTimer <= 0) {
          r.tickTimer = 0.11;
          r.stepCount++;
          this.spawnShockwaveRing(r.x, 0.45, r.z, r.colorHex, r.isHeavy ? 10.5 : 7.5, 0.34);
          this.createParticles(r.x, 2.0, r.z, r.colorHex, 14, 22);
          this.applyKratosAreaDamageAt(
            r.x,
            r.z,
            r.isHeavy ? 11.5 : 9.2,
            r.damage * (r.isHeavy ? 0.36 : 0.34),
            r.weaponId,
            r.knockbackMult,
            r.stunDuration,
            r.colorHex,
          );
        }
      } else if (r.kind === 'siphon') {
        // Sacred Sphere of Olympus: blocks bullets, drains HP from enemies, heals Kratos!
        const sphereRad = r.reach * 0.9;
        if (r.mesh) {
          r.mesh.position.set(this.player.x, this.player.y + 2.4, this.player.z);
          r.mesh.rotation.y += dt * 1.6;
          r.mesh.rotation.x += dt * 0.9;
          const pulse = 1.0 + Math.sin(this.elapsed * 9) * 0.08;
          r.mesh.scale.setScalar(pulse * (r.life < 0.25 ? Math.max(0.15, r.life / 0.25) : 1));
        }
        for (let bi = this.enemyBullets.length - 1; bi >= 0; bi--) {
          const b = this.enemyBullets[bi];
          if (Math.hypot(b.x - this.player.x, b.z - this.player.z) <= sphereRad) {
            this.createParticles(b.x, b.y, b.z, 0x93c5fd, 4, 10);
            this.fxGroup.remove(b.mesh);
            (b.mesh.material as THREE.Material).dispose();
            this.enemyBullets.splice(bi, 1);
          }
        }
        if (r.tickTimer <= 0) {
          r.tickTimer = r.tickInterval;
          const drained = this.applyKratosAreaDamageAt(
            this.player.x,
            this.player.z,
            sphereRad,
            r.damage * 0.24,
            r.weaponId,
            0.5,
            r.stunDuration * 0.35,
            r.colorHex,
          );
          if (drained > 0) {
            const heal = Math.min(35, drained * 8);
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
            this.addFloatingText(this.player.x, 6.2 + this.player.y, this.player.z, `+${heal} HP`, '#93c5fd');
          }
        }
        if (r.life <= 0) {
          this.sound.playExplosion(1.15);
          this.spawnShockwaveRing(this.player.x, 0.5 + this.player.y, this.player.z, 0xe0f2fe, sphereRad * 1.25, 0.44);
          this.applyKratosAreaDamageAt(this.player.x, this.player.z, sphereRad * 1.15, r.damage * 0.5, r.weaponId, r.knockbackMult, r.stunDuration, r.colorHex);
        }
      }

      if (r.life <= 0) {
        if (r.mesh) {
          this.fxGroup.remove(r.mesh);
          this.disposeObject3D(r.mesh);
        }
        if (r.subTargets) {
          for (const st of r.subTargets) {
            if (!st.detonated) {
              this.fxGroup.remove(st.mesh);
              this.disposeObject3D(st.mesh);
            }
            if (st.ringMesh) {
              this.fxGroup.remove(st.ringMesh);
              (st.ringMesh.material as THREE.Material).dispose();
            }
          }
        }
        this.kratosActiveRunics.splice(i, 1);
      }
    }
  }

  public triggerKratosLightAttack(): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    if (this.gameMode === 'multiplayer' && (!this.netAlive || this.netFrozenTimer > 0)) return;
    if (!this.isKratosActive() || !this.isWeaponsUnlocked() || this.player.fireCooldown > 0) return;
    this.fireKratosWeapon('light');
  }

  public triggerKratosHeavyAttack(): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    if (this.gameMode === 'multiplayer' && (!this.netAlive || this.netFrozenTimer > 0)) return;
    if (!this.isKratosActive() || !this.isWeaponsUnlocked() || this.player.fireCooldown > 0) return;
    this.fireKratosWeapon('heavy');
  }

  public useKratosRunic(slot: KratosRunicSlot): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    if (this.gameMode === 'multiplayer' && (!this.netAlive || this.netFrozenTimer > 0)) return;
    if (!this.isKratosActive()) return;

    const kId = this.player.kratosWeapon;
    const lvl = this.player.kratosLevels[kId] ?? 1;
    const stats = getKratosWeaponStats(kId, lvl);
    const meta = getKratosRunicDef(kId, slot, this.player.kratosEquippedRunics);
    const runicState = this.player.kratosRunics[slot];
    if (runicState.cd > 0) return;

    const rageActive = this.player.kratosRunics.r4.active > 0;
    const cdFactor =
      (this.gameMode === 'solo' && this.noCooldownMode ? 0 : 1) *
      (this.gameMode === 'solo' ? this.soloSkillCdMult : 1) *
      (rageActive && slot !== 'r4' ? 0.72 : 1.0);
    runicState.maxCd = meta.cd;
    runicState.cd = cdFactor === 0 ? 0 : Number((meta.cd * cdFactor).toFixed(2));

    const visualScale = this.getPlayerVisualScale();
    const baseAng = this.player.aimAngle;
    const fx = Math.sin(baseAng);
    const fz = Math.cos(baseAng);
    const relicMult =
      (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) *
      (rageActive ? 1.5 : 1.0) *
      this.getSoloDamageMult();
    const baseDmg =
      this.gameMode === 'solo' && this.soloOneHitKill ? 999999 : stats.damage * relicMult;

    if (slot === 'r3') {
      this.player.kratosThrowCooldown = 0;
      this.triggerKratosSpecial();
      if (this.gameMode === 'multiplayer') {
        this.net.sendSkill('r3', this.player.x + fx * 14, this.player.z + fz * 14);
      }
      return;
    }

    const archetype: KratosRunicArchetype = meta.archetype ?? (slot === 'r2' ? 'slam' : 'wave');
    this.sound.playKratosRunic(kId, slot, archetype);
    this.triggerHaptic(slot === 'r2' || slot === 'r4' ? 32 : 22);

    if (slot === 'r4') {
      this.player.kratosRunics.r4.active = this.player.kratosRunics.r4.duration;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
      this.screenShake = Math.max(this.screenShake, 1.45);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.05);
      this.player.kratosSwingTimer = 0.34;
      this.player.kratosSwingDuration = 0.34;
      this.addFloatingText(this.player.x, 8.5 + this.player.y, this.player.z, 'FÚRIA ESPARTANA!', '#f87171');
      this.createParticles(this.player.x, 2.5 + this.player.y, this.player.z, 0xef4444, 28, 26);
      this.spawnShockwaveRing(this.player.x, 0.45 + this.player.y, this.player.z, 0xef4444, 18, 0.38);
      this.applyKratosMeleeHit(kId, lvl, 16 * Math.max(1, visualScale * 0.72), -1, baseDmg * 1.4, fx, 0, fz, true, 1.6, 2.0);
      if (this.gameMode === 'multiplayer') {
        this.net.sendSkill('r4', this.player.x, this.player.z);
      }
      this.emitHudSnapshot();
      return;
    }

    // slot === 'r1' (Rúnico Leve equipado) or slot === 'r2' (Rúnico Pesado equipado)
    const isHeavy = slot === 'r2';
    const swingDur = isHeavy ? 0.44 : 0.32;
    this.player.kratosSwingTimer = swingDur;
    this.player.kratosSwingDuration = swingDur;
    this.player.kratosSwingCombo = (this.player.kratosSwingCombo + 1) % 3;
    this.fpRecoil = isHeavy ? 1.45 : 1.05;
    this.screenShake = Math.max(this.screenShake, isHeavy ? 1.25 : 0.78);
    this.hitstopTimer = Math.max(this.hitstopTimer, isHeavy ? 0.045 : 0.025);

    const dmgMult = meta.damageMult ?? (isHeavy ? 3.05 : 2.15);
    const stunDur = meta.stunDuration ?? (isHeavy ? 3.2 : 2.3);
    const kbMult = meta.knockbackMult ?? (isHeavy ? 1.85 : 1.4);
    const scaleFactor = Math.max(1, visualScale * 0.76);
    const reach = stats.meleeReach * scaleFactor * (isHeavy ? 1.68 : 1.38);
    const totalDmg = baseDmg * dmgMult;
    const runicId = meta.id ?? '';
    const targetX = this.player.x + fx * Math.min(18, reach * 0.55);
    const targetZ = this.player.z + fz * Math.min(18, reach * 0.55);

    this.addFloatingText(this.player.x, (isHeavy ? 9.0 : 7.6) + this.player.y, this.player.z, `${meta.name.toUpperCase()}!`, meta.colorCss);

    if (archetype === 'spin') {
      this.kratosRunicSpinTimer = 0.92;
      const spinGrp = new THREE.Group();
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(Math.max(4.5, reach * 0.55), 0.28, 8, 32),
        new THREE.MeshBasicMaterial({ color: meta.colorHex, transparent: true, opacity: 0.85 }),
      );
      ringA.rotation.x = Math.PI / 2 + 0.28;
      const ringB = new THREE.Mesh(
        new THREE.TorusGeometry(Math.max(3.2, reach * 0.38), 0.22, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
      );
      ringB.rotation.x = Math.PI / 2 - 0.32;
      spinGrp.add(ringA, ringB);
      spinGrp.position.set(this.player.x, this.player.y + 2.2, this.player.z);
      this.fxGroup.add(spinGrp);
      this.kratosActiveRunics.push({
        kind: 'spin',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 0.92,
        maxLife: 0.92,
        tickTimer: 0,
        tickInterval: 0.17,
        stepCount: 0,
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: spinGrp,
      });
    } else if (archetype === 'slam') {
      // Leap upward and crash down with radial elemental pillars!
      this.player.vy = 22;
      this.player.grounded = false;
      this.spawnShockwaveRing(this.player.x, 0.35 + this.player.y, this.player.z, meta.colorHex, 6.5, 0.24);
      this.kratosActiveRunics.push({
        kind: 'slam',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 1.05,
        maxLife: 1.05,
        tickTimer: 0.22,
        tickInterval: 0.22,
        stepCount: 0,
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: null,
      });
    } else if (archetype === 'beam') {
      const beamLen = Math.max(36, reach * 1.45);
      let beamGrp: THREE.Group | null = null;
      if (kId !== 'draupnir_spear') {
        beamGrp = new THREE.Group();
        const outerMat = new THREE.MeshBasicMaterial({
          color: meta.colorHex,
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        });
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        });
        const outer = new THREE.Mesh(
          new THREE.CylinderGeometry(isHeavy ? 1.5 : 1.15, isHeavy ? 2.1 : 1.5, beamLen, 12, 1, true),
          outerMat,
        );
        outer.rotation.x = Math.PI / 2;
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.65, beamLen, 8),
          coreMat,
        );
        core.rotation.x = Math.PI / 2;
        beamGrp.add(outer, core);
        beamGrp.position.set(
          this.player.x + fx * (beamLen * 0.5 + 1.5),
          this.player.y + 2.6,
          this.player.z + fz * (beamLen * 0.5 + 1.5),
        );
        beamGrp.rotation.y = baseAng;
        this.fxGroup.add(beamGrp);
      }
      this.kratosActiveRunics.push({
        kind: 'beam',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 0.85,
        maxLife: 0.85,
        tickTimer: 0,
        tickInterval: kId === 'draupnir_spear' ? 0.11 : 0.14,
        stepCount: 0,
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: beamGrp,
      });
    } else if (archetype === 'dash') {
      this.kratosRunicDashTimer = 0.34;
      this.kratosRunicDashAngle = baseAng;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.4);
      this.spawnShockwaveRing(this.player.x, 0.4 + this.player.y, this.player.z, meta.colorHex, 8.5, 0.28);
      this.kratosActiveRunics.push({
        kind: 'dash',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 0.34,
        maxLife: 0.34,
        tickTimer: 0,
        tickInterval: 0.085,
        stepCount: 0,
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: null,
      });
    } else if (archetype === 'vortex') {
      const vortexGrp = new THREE.Group();
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(Math.max(3.5, reach * (0.35 + rIdx * 0.24)), 0.22, 8, 28),
          new THREE.MeshBasicMaterial({
            color: rIdx === 1 ? 0xffffff : meta.colorHex,
            transparent: true,
            opacity: 0.82 - rIdx * 0.14,
          }),
        );
        ring.rotation.x = Math.PI / 2 + (rIdx - 1) * 0.16;
        ring.position.y = 0.8 + rIdx * 2.1;
        vortexGrp.add(ring);
      }
      const funnel = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(4.0, reach * 0.65), 11, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: meta.colorHex,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      funnel.rotation.x = Math.PI;
      funnel.position.y = 5.5;
      vortexGrp.add(funnel);
      vortexGrp.position.set(targetX, 0.3, targetZ);
      this.fxGroup.add(vortexGrp);
      this.kratosActiveRunics.push({
        kind: 'vortex',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 2.15,
        maxLife: 2.15,
        tickTimer: 0,
        tickInterval: 0.24,
        stepCount: 0,
        x: targetX,
        y: 0,
        z: targetZ,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: vortexGrp,
      });
    } else if (archetype === 'rain') {
      const subTargets: NonNullable<(typeof this.kratosActiveRunics)[number]['subTargets']> = [];
      const count = 12;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const dist = (0.2 + (i % 3) * 0.32) * reach;
        const rx = targetX + Math.sin(a) * dist;
        const rz = targetZ + Math.cos(a) * dist;
        let projMesh: THREE.Object3D;
        if (kId === 'draupnir_spear') {
          projMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.26, 6.5, 6),
            new THREE.MeshBasicMaterial({ color: 0xfef08a }),
          );
        } else if (kId === 'blade_of_olympus') {
          projMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.95, 14, 8),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe0f2fe : meta.colorHex, transparent: true, opacity: 0.92 }),
          );
        } else if (kId === 'leviathan_axe') {
          projMesh = new THREE.Mesh(
            new THREE.ConeGeometry(1.15, 4.5, 5),
            new THREE.MeshBasicMaterial({ color: 0xbae6fd }),
          );
          projMesh.rotation.x = Math.PI;
        } else {
          projMesh = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.35, 0),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : meta.colorHex }),
          );
        }
        projMesh.position.set(rx, 46, rz);
        projMesh.visible = false;
        this.fxGroup.add(projMesh);

        const warnRing = new THREE.Mesh(
          this.shockwaveRingGeo,
          new THREE.MeshBasicMaterial({
            color: meta.colorHex,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        warnRing.rotation.x = -Math.PI / 2;
        warnRing.position.set(rx, 0.35, rz);
        this.fxGroup.add(warnRing);

        subTargets.push({
          x: rx,
          y: 46,
          z: rz,
          vy: -108,
          delay: i * 0.11,
          detonated: false,
          mesh: projMesh,
          ringMesh: warnRing,
        });
      }
      this.kratosActiveRunics.push({
        kind: 'rain',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 1.95,
        maxLife: 1.95,
        tickTimer: 0,
        tickInterval: 0.1,
        stepCount: 0,
        x: targetX,
        y: 0,
        z: targetZ,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: null,
        subTargets,
      });
    } else if (archetype === 'throw') {
      const axeGrp = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.45, 1.8),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd }),
      );
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.18, 6, 18),
        new THREE.MeshBasicMaterial({ color: meta.colorHex, transparent: true, opacity: 0.85 }),
      );
      aura.rotation.x = Math.PI / 2;
      axeGrp.add(head, aura);
      axeGrp.position.set(this.player.x + fx * 2.5, 2.5 + this.player.y, this.player.z + fz * 2.5);
      this.fxGroup.add(axeGrp);
      this.kratosActiveRunics.push({
        kind: 'throw',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 1.65,
        maxLife: 1.65,
        tickTimer: 0,
        tickInterval: 0.05,
        stepCount: 0,
        x: this.player.x + fx * 2.5,
        y: 2.5 + this.player.y,
        z: this.player.z + fz * 2.5,
        vx: fx * 86,
        vz: fz * 86,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: axeGrp,
      });
    } else if (archetype === 'barrage') {
      if (runicId === 'hades_retribution' || runicId === 'violent_maelstrom') {
        const subTargets: NonNullable<(typeof this.kratosActiveRunics)[number]['subTargets']> = [];
        const bombCount = 8;
        for (let b = 0; b < bombCount; b++) {
          const ang =
            runicId === 'violent_maelstrom'
              ? (Math.PI * 2 * b) / bombCount
              : baseAng + ((b / (bombCount - 1)) - 0.5) * 1.45;
          const dist = runicId === 'violent_maelstrom' ? reach * 0.72 : 10 + (b % 3) * 6;
          const bx = this.player.x + Math.sin(ang) * dist;
          const bz = this.player.z + Math.cos(ang) * dist;
          const bombMesh =
            kId === 'draupnir_spear'
              ? new THREE.Mesh(
                  new THREE.CylinderGeometry(0.16, 0.24, 5.2, 6),
                  new THREE.MeshBasicMaterial({ color: 0xfef08a }),
                )
              : new THREE.Mesh(
                  new THREE.OctahedronGeometry(0.95, 0),
                  new THREE.MeshBasicMaterial({ color: meta.colorHex }),
                );
          bombMesh.position.set(bx, kId === 'draupnir_spear' ? 2.4 : 1.1, bz);
          this.fxGroup.add(bombMesh);
          subTargets.push({
            x: bx,
            y: 1.1,
            z: bz,
            vy: 0,
            delay: 0.36 + b * 0.06,
            detonated: false,
            mesh: bombMesh,
          });
        }
        this.kratosActiveRunics.push({
          kind: 'barrage',
          runicId,
          weaponId: kId,
          level: lvl,
          colorHex: meta.colorHex,
          colorCss: meta.colorCss,
          life: 1.1,
          maxLife: 1.1,
          tickTimer: 0,
          tickInterval: 0.08,
          stepCount: 0,
          x: this.player.x,
          y: 0,
          z: this.player.z,
          vx: 0,
          vz: 0,
          angle: baseAng,
          reach,
          damage: totalDmg,
          stunDuration: stunDur,
          knockbackMult: kbMult,
          isHeavy,
          hitTargets: new Set(),
          mesh: null,
          subTargets,
        });
      } else {
        this.kratosActiveRunics.push({
          kind: 'barrage',
          runicId,
          weaponId: kId,
          level: lvl,
          colorHex: meta.colorHex,
          colorCss: meta.colorCss,
          life: 0.75,
          maxLife: 0.75,
          tickTimer: 0,
          tickInterval: 0.08,
          stepCount: 0,
          x: this.player.x,
          y: 0,
          z: this.player.z,
          vx: 0,
          vz: 0,
          angle: baseAng,
          reach,
          damage: totalDmg,
          stunDuration: stunDur,
          knockbackMult: kbMult,
          isHeavy,
          hitTargets: new Set(),
          mesh: null,
        });
      }
    } else if (archetype === 'siphon') {
      const sphereGrp = new THREE.Group();
      const sphereRad = Math.max(8, reach * 0.85);
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(sphereRad, 18, 14),
        new THREE.MeshBasicMaterial({
          color: meta.colorHex,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(sphereRad * 1.01, 14, 10),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        }),
      );
      sphereGrp.add(shell, wire);
      sphereGrp.position.set(this.player.x, this.player.y + 2.4, this.player.z);
      this.fxGroup.add(sphereGrp);
      this.clearBullets(this.enemyBullets);
      this.kratosActiveRunics.push({
        kind: 'siphon',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 2.15,
        maxLife: 2.15,
        tickTimer: 0,
        tickInterval: 0.25,
        stepCount: 0,
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        vx: 0,
        vz: 0,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: sphereGrp,
      });
    } else {
      // 'wave': Advancing ground wave / tornado / fissure
      const waveGrp = new THREE.Group();
      if (runicId === 'finger_of_ruin') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(4.5, 11, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: meta.colorHex, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
        );
        cone.rotation.x = Math.PI;
        cone.position.y = 4.5;
        waveGrp.add(cone);
      } else {
        const crescent = new THREE.Mesh(
          new THREE.RingGeometry(2.2, isHeavy ? 5.8 : 4.2, 18, 1, -Math.PI * 0.42, Math.PI * 0.84),
          new THREE.MeshBasicMaterial({ color: meta.colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
        );
        crescent.rotation.order = 'YXZ';
        crescent.rotation.y = baseAng + Math.PI / 2;
        crescent.rotation.x = -Math.PI / 2;
        waveGrp.add(crescent);
      }
      waveGrp.position.set(this.player.x + fx * 3, 1.8 + this.player.y, this.player.z + fz * 3);
      this.fxGroup.add(waveGrp);
      this.kratosActiveRunics.push({
        kind: 'wave',
        runicId,
        weaponId: kId,
        level: lvl,
        colorHex: meta.colorHex,
        colorCss: meta.colorCss,
        life: 0.62,
        maxLife: 0.62,
        tickTimer: 0,
        tickInterval: 0.11,
        stepCount: 0,
        x: this.player.x + fx * 3,
        y: 0,
        z: this.player.z + fz * 3,
        vx: fx * 58,
        vz: fz * 58,
        angle: baseAng,
        reach,
        damage: totalDmg,
        stunDuration: stunDur,
        knockbackMult: kbMult,
        isHeavy,
        hitTargets: new Set(),
        mesh: waveGrp,
      });
    }

    if (this.gameMode === 'multiplayer') {
      this.net.sendSkill(slot, targetX, targetZ);
    }
    this.emitHudSnapshot();
  }

  public triggerKratosSpecial(): void {
    if (this.status !== 'PLAYING' || this.isSoloPaused() || (this.gameMode === 'multiplayer' && !this.netAlive)) return;
    if (!this.isKratosActive() || this.player.kratosThrowCooldown > 0) return;

    const kId = this.player.kratosWeapon;
    const lvl = this.player.kratosLevels[kId] ?? 1;
    const stats = getKratosWeaponStats(kId, lvl);
    const def = stats.def;

    this.player.kratosThrowCooldown = def.throwable ? 0.55 : 0.72;
    this.player.kratosSwingTimer = 0.26;
    this.player.kratosSwingDuration = 0.26;
    this.sound.playKratosAttack(kId);
    this.fpRecoil = 1.0;

    const isFpsAim = this.cameraMode === 'first_person' && !(this.gameMode === 'solo' && this.soloAutoAim);
    const visualScale = this.getPlayerVisualScale();
    const rageActive = this.player.kratosRunics.r4.active > 0;
    const relicMult =
      (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) *
      (rageActive ? 1.5 : 1.0) *
      this.getSoloDamageMult();
    const dmg =
      this.gameMode === 'solo' && this.soloOneHitKill ? 999999 : stats.damage * relicMult;

    if (!def.throwable) {
      // Blades of Chaos / Blade of Olympus: Spartan Dash Slam (100% corpo a corpo)
      this.player.dashTimer = 0.22;
      const fx = Math.sin(this.player.aimAngle);
      const fz = Math.cos(this.player.aimAngle);
      const slamReach = stats.meleeReach * Math.max(1, visualScale * 0.78) * 1.15;
      this.createParticles(this.player.x, 1.8 + this.player.y, this.player.z, def.colorHex, 16, 22);
      this.applyKratosMeleeHit(kId, lvl, slamReach, -1, dmg * 1.35, fx, 0, fz, true, 1.35, 1.5);
      return;
    }

    // Leviathan Axe & Draupnir Spear: Lore-accurate ranged throw on Shift!
    const lowGrav =
      (this.gameMode === 'multiplayer' && this.netLowGravity) ||
      (this.gameMode === 'solo' && this.soloLowGravity);
    const hoverY = this.player.y + (lowGrav && this.player.grounded ? 0.65 + Math.abs(Math.sin(this.elapsed * 3.5)) * 1.15 : 0);
    if (isFpsAim) {
      this.camera.getWorldDirection(_v3A);
    }

    const muzzleDist = isFpsAim ? Math.max(1.2, visualScale * 0.9) : this.getPlayerRadius() * 1.15;
    const baseAng = this.player.aimAngle;
    const muzzleY = isFpsAim
      ? hoverY + visualScale * 2.85
      : hoverY + (this.gameMode === 'solo' && this.phase >= 3 ? 5.2 : 2.6);

    let vx: number;
    let vy: number;
    let vz: number;
    let bx: number;
    let by = muzzleY;
    let bz: number;
    if (isFpsAim) {
      let dx = _v3A.x;
      let dy = _v3A.y + (def.gravity > 0 ? 0.04 : 0);
      let dz = _v3A.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;
      bx = this.camera.position.x + dx * muzzleDist;
      by = this.camera.position.y + dy * muzzleDist;
      bz = this.camera.position.z + dz * muzzleDist;
      vx = dx * stats.projectileSpeed;
      vy = dy * stats.projectileSpeed;
      vz = dz * stats.projectileSpeed;
    } else {
      bx = this.player.x + Math.sin(baseAng) * muzzleDist;
      bz = this.player.z + Math.cos(baseAng) * muzzleDist;
      vx = Math.sin(baseAng) * stats.projectileSpeed;
      vy = def.gravity > 0 ? def.gravity * 0.42 : 0;
      vz = Math.cos(baseAng) * stats.projectileSpeed;
    }

    this.spawnProjectile(
      this.playerBullets,
      bx,
      by,
      bz,
      vx,
      vy,
      vz,
      dmg,
      def.colorHex,
      true,
      def.projectileRadius,
      def.life,
      false,
      def.pierce,
      {
        gravity: def.gravity,
        kratosWeapon: kId,
        kratosLevel: lvl,
        explosiveRadius: stats.explosiveRadius,
      },
    );
    if (this.gameMode === 'multiplayer') {
      this.net.sendShoot({
        x: bx,
        y: by,
        z: bz,
        vx,
        vy,
        vz,
        damage: Math.round(dmg),
        colorHex: def.colorHex,
        explosive: true,
        pierce: def.pierce,
        gravity: def.gravity,
        kratosWeapon: kId,
        kratosLevel: lvl,
        radius: def.projectileRadius,
        life: def.life,
      });
    }
  }

  private raycastPlayerHitscan(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
    dmg: number,
    pierce: boolean,
    precisionShot: boolean,
    knockback?: number,
    emp?: boolean,
  ): { hitDist: number; hitX: number; hitY: number; hitZ: number } {
    type RayHit = {
      dist: number;
      kind: 'hunter' | 'vehicle' | 'sponge' | 'boss' | 'remote';
      index: number;
      id?: string;
      hx: number;
      hy: number;
      hz: number;
    };
    const hits: RayHit[] = [];

    const checkSphere = (
      tx: number,
      ty: number,
      tz: number,
      r: number,
      kind: RayHit['kind'],
      index: number,
      id?: string,
    ) => {
      const rx = tx - ox;
      const ry = ty - oy;
      const rz = tz - oz;
      const proj = rx * dx + ry * dy + rz * dz;
      if (proj < 0 || proj > maxDist) return;
      const hx = ox + dx * proj;
      const hy = oy + dy * proj;
      const hz = oz + dz * proj;
      const perpSq = (tx - hx) * (tx - hx) + (ty - hy) * (ty - hy) + (tz - hz) * (tz - hz);
      if (perpSq <= r * r) {
        hits.push({ dist: proj, kind, index, id, hx, hy, hz });
      }
    };

    for (let i = 0; i < this.hunters.length; i++) {
      const h = this.hunters[i];
      const hy = h.type === 'drone' ? 3.2 : Math.max(1.8, h.radius * 1.15);
      checkSphere(h.x, hy, h.z, h.radius + 0.55, 'hunter', i);
    }

    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : v.type === 'mecha' ? 3.6 : 2.2;
        checkSphere(v.x, vy, v.z, v.radius + 0.85, 'vehicle', i);
      }
    }

    const isSwarmMode =
      this.gameMode === 'solo' &&
      this.phase >= 3 &&
      PHASE_META[this.phase].objectiveMode === 'devour_swarm';
    if (isSwarmMode) {
      for (let i = 0; i < this.sponges.length; i++) {
        const s = this.sponges[i];
        checkSphere(s.x, 2.2, s.z, s.radius + 0.6, 'sponge', i);
      }
    }

    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        checkSphere(rp.x, (rp.y || 0) + Math.max(1.8, rRad * 0.9), rp.z, rRad + 0.5, 'remote', 0, rp.id);
      }
    }

    if (this.boss) {
      checkSphere(this.boss.x, Math.max(3.5, this.boss.radius * 0.72), this.boss.z, this.boss.radius + 0.65, 'boss', 0);
    }

    const wallHit = this.raycastBuildings(ox, oy, oz, dx, dy, dz, maxDist, 0.2);
    const effectiveMaxDist = wallHit ? wallHit.dist + 0.25 : maxDist;

    hits.sort((a, b) => a.dist - b.dist);
    const unblockedHits = hits.filter((h) => h.dist <= effectiveMaxDist);
    const chosen = pierce ? unblockedHits : unblockedHits.slice(0, 1);

    const deadHunters: number[] = [];
    const deadVehicles: number[] = [];
    const deadSponges: number[] = [];
    let anyKill = false;

    for (const hit of chosen) {
      this.createParticles(
        hit.hx,
        Math.max(0.8, hit.hy),
        hit.hz,
        precisionShot ? 0x34d399 : 0xfacc15,
        precisionShot ? 9 : 5,
        14,
      );
      if (hit.kind === 'hunter') {
        const h = this.hunters[hit.index];
        if (!h) continue;
        const shieldReduced = h.type === 'riot_shield' && !pierce ? 0.45 : 1.0;
        h.hp -= dmg * shieldReduced;
        h.hitFlash = 0.1;
        if (this.gameMode === 'solo' && this.soloVampireMode) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
        }
        if (emp) h.stunTimer = Math.max(h.stunTimer, 2.2);
        if (knockback && knockback > 0) {
          const d = Math.hypot(h.x - ox, h.z - oz) || 1;
          h.vx = ((h.x - ox) / d) * knockback;
          h.vz = ((h.z - oz) / d) * knockback;
        }
        if (precisionShot) this.addFloatingText(h.x, 5.2, h.z, 'PRECISÃO!', '#34d399');
        if (h.hp <= 0) {
          anyKill = true;
          deadHunters.push(hit.index);
        }
      } else if (hit.kind === 'vehicle') {
        const v = this.vehicles[hit.index];
        if (!v) continue;
        v.hp -= dmg * this.furyMultiplier;
        v.hitFlash = 0.12;
        if (precisionShot) this.addFloatingText(v.x, 5.5, v.z, 'PRECISÃO!', '#34d399');
        if (v.hp <= 0) {
          anyKill = true;
          deadVehicles.push(hit.index);
        }
      } else if (hit.kind === 'sponge') {
        anyKill = true;
        deadSponges.push(hit.index);
      } else if (hit.kind === 'boss' && this.boss) {
        if (precisionShot) this.addFloatingText(this.boss.x, 8, this.boss.z, 'TIRO DE PRECISÃO!', '#34d399');
        if (this.boss.hp - dmg <= 0) anyKill = true;
        this.damageBoss(dmg);
      } else if (hit.kind === 'remote' && hit.id) {
        this.net.sendHit(hit.id, Math.round(dmg), 'weapon');
      }
    }

    if (chosen.length > 0) {
      this.triggerEnemyHitmarker(anyKill);
    }

    if (wallHit && (pierce || chosen.length === 0)) {
      this.spawnWallImpactFx(
        wallHit.hx,
        wallHit.hy,
        wallHit.hz,
        wallHit.nx,
        wallHit.ny,
        wallHit.nz,
        chosen.length === 0,
      );
      this.damageBuildingFromImpact(wallHit.building, dmg, false);
    }

    deadHunters.sort((a, b) => b - a).forEach((idx) => {
      const h = this.hunters[idx];
      if (h) this.registerPhase2Kill(h, idx);
    });
    deadVehicles.sort((a, b) => b - a).forEach((idx) => {
      const v = this.vehicles[idx];
      if (v) this.destroyVehicle(v, idx);
    });
    deadSponges.sort((a, b) => b - a).forEach((idx) => {
      const s = this.sponges[idx];
      if (s) {
        this.createParticles(s.x, 3.2, s.z, 0x34d399, 14, 18);
        this.actorsGroup.remove(s.mesh);
        this.sponges.splice(idx, 1);
        this.player.kills++;
        this.furyMultiplier = Number((this.furyMultiplier + 0.08).toFixed(2));
        this.sound.playEat(6);
        this.advancePhaseObjective(1);
      }
    });

    if (!pierce && chosen.length > 0) {
      const first = chosen[0];
      return { hitDist: Math.max(2, first.dist), hitX: first.hx, hitY: first.hy, hitZ: first.hz };
    }
    if (wallHit) {
      return {
        hitDist: Math.max(1.5, wallHit.dist),
        hitX: wallHit.hx,
        hitY: wallHit.hy,
        hitZ: wallHit.hz,
      };
    }
    return {
      hitDist: maxDist,
      hitX: ox + dx * maxDist,
      hitY: oy + dy * maxDist,
      hitZ: oz + dz * maxDist,
    };
  }

  private firePlayerWeapon(): void {
    if (!this.isWeaponsUnlocked() || this.player.fireCooldown > 0) return;
    if (this.gameMode === 'multiplayer' && (!this.netAlive || this.netFrozenTimer > 0)) return;
    if (this.isKratosActive()) {
      this.fireKratosWeapon();
      return;
    }
    if (WEAPONS[this.player.weaponIndex]?.adminOnly && !this.canUseAdminWeapon()) {
      this.player.weaponIndex = HEAVY_FALLBACK_WEAPON_INDEX;
      this.updateWeaponVisual();
      this.emitHudSnapshot();
      return;
    }
    const w = WEAPONS[this.player.weaponIndex];
    const isSniper = w.category === 'snipers';
    const isAdsNow = this.isAdsActive();
    const isScopedFps = this.cameraMode === 'first_person' && isAdsNow;
    const precisionShot = isSniper || isScopedFps;

    const overdriveActive = this.player.skills.overdrive.active > 0;
    const cooldownMult =
      (overdriveActive ? 0.45 : 1.0) * (this.gameMode === 'solo' && this.soloUnlimitedDash ? 0.5 : 1.0);
    this.player.fireCooldown = w.cooldown * cooldownMult;
    this.sound.playSkill(`shoot_${w.id}`);

    const isFpsAim = this.cameraMode === 'first_person' && !(this.gameMode === 'solo' && this.soloAutoAim);
    const visualScale = this.getPlayerVisualScale();
    const lowGrav =
      (this.gameMode === 'multiplayer' && this.netLowGravity) ||
      (this.gameMode === 'solo' && this.soloLowGravity);
    const hoverY = this.player.y + (lowGrav && this.player.grounded ? 0.65 + Math.abs(Math.sin(this.elapsed * 3.5)) * 1.15 : 0);

    if (isFpsAim) {
      this.fpRecoil = isScopedFps && isSniper ? 0.45 : 1.0;
      this.camera.getWorldDirection(_v3A);
    }

    const muzzleDist = isFpsAim ? Math.max(1.2, visualScale * 0.9) : this.getPlayerRadius() * 1.15;
    const baseAng = this.player.aimAngle;
    const relicMult = (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) * this.getSoloDamageMult();
    const precisionDmgMult = isSniper && isScopedFps ? 1.35 : 1.0;
    const muzzleY = isFpsAim
      ? precisionShot
        ? this.camera.position.y + _v3A.y * muzzleDist
        : hoverY + visualScale * 2.85
      : hoverY + (this.gameMode === 'solo' && this.phase >= 3 ? 5.2 : 2.6);
    const colorHex = new THREE.Color(w.color).getHex();

    this.muzzleFlashLight.color.setHex(colorHex);
    this.muzzleFlashLight.intensity = 6.5;
    this.muzzleFlashLight.position.set(
      this.player.x + Math.sin(baseAng) * muzzleDist,
      muzzleY + (isFpsAim ? 0.1 : 1),
      this.player.z + Math.cos(baseAng) * muzzleDist,
    );
    this.muzzleFlashTimer = 0.055;

    const hitscan = isHitscanFirearm(w) && !w.explosive && !w.firework && !w.homing;
    const projSpeed = hitscan ? 460 : isSniper ? Math.max(w.speed, isScopedFps ? 265 : 235) : w.speed;
    const baseLife = w.life ?? (w.pierce ? 1.8 : 1.5);
    const life = isSniper ? Math.max(baseLife, 2.35) : baseLife;
    const rad = w.radius ?? (w.explosive ? 0.9 : w.pierce ? 0.62 : 0.45);
    const dmg =
      this.gameMode === 'solo' && this.soloOneHitKill
        ? 999999
        : w.damage * relicMult * precisionDmgMult;
    const baseSpread = isSniper
      ? isAdsNow
        ? 0
        : 0.014
      : isScopedFps
        ? w.spread * 0.15
        : isAdsNow
          ? w.spread * 0.42
          : w.spread;
    const effectiveSpread = baseSpread + this.recoilBloom * (isAdsNow ? 0.028 : 0.065);
    const recoilKick = isSniper ? 0.34 : w.explosive ? 0.28 : w.cooldown >= 0.3 ? 0.2 : 0.11;
    this.recoilBloom = Math.min(1.0, this.recoilBloom + recoilKick);
    if (isFpsAim) {
      this.fpPitch = Math.min(0.85, this.fpPitch + recoilKick * (isAdsNow ? 0.036 : 0.06));
    } else if (!this.isFixedCameraMode() && !this.touchMove.aimActive) {
      this.camPitch = Math.max(-0.82, this.camPitch - recoilKick * (isAdsNow ? 0.018 : 0.03));
    }

    const ballisticGravity = w.ballisticGravity ?? (w.firework ? 8 : 0);
    const isGrenadeArc = Boolean(w.ballisticGravity && w.ballisticGravity > 12);

    for (let i = 0; i < w.count; i++) {
      let dx: number;
      let dy: number;
      let dz: number;
      let bx: number;
      let by = muzzleY;
      let bz: number;
      if (isFpsAim) {
        const yawOff = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread : 0;
        const pitchOff = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread * 0.45 : 0;
        const sinY = Math.sin(yawOff);
        const cosY = Math.cos(yawOff);
        dx = _v3A.x * cosY + _v3A.z * sinY;
        dz = -_v3A.x * sinY + _v3A.z * cosY;
        dy = _v3A.y + pitchOff;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        dx /= dLen;
        dy /= dLen;
        dz /= dLen;
        if (precisionShot) {
          bx = this.camera.position.x + dx * muzzleDist;
          by = this.camera.position.y + dy * muzzleDist;
          bz = this.camera.position.z + dz * muzzleDist;
        } else {
          bx = this.player.x + dx * muzzleDist;
          bz = this.player.z + dz * muzzleDist;
        }
      } else if (
        this.thirdPersonAimPoint &&
        !(this.gameMode === 'solo' && this.soloAutoAim) &&
        !this.isFixedCameraMode()
      ) {
        bx = this.player.x + Math.sin(baseAng) * muzzleDist;
        bz = this.player.z + Math.cos(baseAng) * muzzleDist;
        const aimDx = this.thirdPersonAimPoint.x - bx;
        const aimDy = this.thirdPersonAimPoint.y - by;
        const aimDz = this.thirdPersonAimPoint.z - bz;
        const aimHoriz = Math.hypot(aimDx, aimDz);
        const baseDx = aimHoriz > 1.2 ? aimDx : Math.sin(baseAng);
        const baseDy = aimHoriz > 1.2 ? aimDy : 0;
        const baseDz = aimHoriz > 1.2 ? aimDz : Math.cos(baseAng);
        const baseLen = Math.hypot(baseDx, baseDy, baseDz) || 1;
        const ux = baseDx / baseLen;
        const uy = baseDy / baseLen;
        const uz = baseDz / baseLen;
        const yawOff = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread : 0;
        const pitchOff = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread * 0.45 : 0;
        const sinY = Math.sin(yawOff);
        const cosY = Math.cos(yawOff);
        dx = ux * cosY + uz * sinY;
        dz = -ux * sinY + uz * cosY;
        dy = uy + pitchOff;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        dx /= dLen;
        dy /= dLen;
        dz /= dLen;
      } else {
        const ang = baseAng + (effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread : 0);
        bx = this.player.x + Math.sin(ang) * muzzleDist;
        bz = this.player.z + Math.cos(ang) * muzzleDist;
        dx = Math.sin(ang);
        dy = 0;
        dz = Math.cos(ang);
      }

      if (hitscan) {
        const maxDist = isSniper ? 260 : 145;
        const rayRes = this.raycastPlayerHitscan(
          bx,
          by,
          bz,
          dx,
          dy,
          dz,
          maxDist,
          dmg,
          Boolean(w.pierce),
          isSniper && isScopedFps,
          w.knockback,
          w.emp,
        );
        const tracerLen = Math.min(24, Math.max(8, rayRes.hitDist * 0.35));
        const tracerLife = Math.max(0.035, Math.min(0.28, rayRes.hitDist / projSpeed));
        const vx = dx * projSpeed;
        const vy = dy * projSpeed;
        const vz = dz * projSpeed;
        this.spawnProjectile(
          this.playerBullets,
          bx,
          by,
          bz,
          vx,
          vy,
          vz,
          0,
          colorHex,
          false,
          rad,
          tracerLife,
          false,
          false,
          { hitscanTracer: true, tracerLen },
        );
        if (this.gameMode === 'multiplayer' && i === 0) {
          this.net.sendShoot({
            x: bx,
            y: by,
            z: bz,
            vx,
            vy,
            vz,
            damage: Math.round(dmg),
            colorHex,
            explosive: false,
            pierce: Boolean(w.pierce),
            hitscan: true,
            tracerLen,
            radius: rad,
            life: tracerLife,
          });
        }
        continue;
      }

      let vx = dx * projSpeed;
      let vy = dy * projSpeed;
      let vz = dz * projSpeed;
      let projLife = life;
      if (w.throwableKind && ballisticGravity > 0) {
        const maxThrowRange = w.throwableKind === 'mine' ? 34 : 56;
        const throwCruise = w.throwableKind === 'mine' ? 28 : 38;
        let hasTargetPt = false;
        let tx = bx + dx * 22;
        let ty = 0.25;
        let tz = bz + dz * 22;

        if (isFpsAim) {
          const camO = this.camera.position;
          let bestThrowT = maxThrowRange + 1;
          const wallThrowHit = this.raycastBuildings(
            camO.x,
            camO.y,
            camO.z,
            _v3A.x,
            _v3A.y,
            _v3A.z,
            maxThrowRange,
            0.5,
          );
          if (wallThrowHit) {
            bestThrowT = wallThrowHit.dist;
            tx = wallThrowHit.hx;
            ty = wallThrowHit.hy;
            tz = wallThrowHit.hz;
            hasTargetPt = true;
          }
          if (_v3A.y < -0.02) {
            const gDist = (0.25 - camO.y) / _v3A.y;
            if (gDist > 0.5 && gDist < bestThrowT) {
              bestThrowT = gDist;
              tx = camO.x + _v3A.x * gDist;
              ty = 0.25;
              tz = camO.z + _v3A.z * gDist;
              hasTargetPt = true;
            }
          }
        } else if (
          this.thirdPersonAimPoint &&
          !(this.gameMode === 'solo' && this.soloAutoAim) &&
          !this.isFixedCameraMode() &&
          this.thirdPersonAimKind !== 'sky'
        ) {
          tx = this.thirdPersonAimPoint.x;
          tz = this.thirdPersonAimPoint.z;
          ty = this.thirdPersonAimKind === 'surface' ? this.thirdPersonAimPoint.y : 0.25;
          hasTargetPt = true;
        } else if (this.isFixedCameraMode() && this.pointerActive) {
          tx = this.aimReticleMesh.position.x;
          tz = this.aimReticleMesh.position.z;
          ty = 0.25;
          hasTargetPt = true;
        } else if (this.gameMode === 'solo' && this.soloAutoAim) {
          hasTargetPt = true;
        }

        if (hasTargetPt) {
          let dxH = tx - bx;
          let dzH = tz - bz;
          let horizDist = Math.hypot(dxH, dzH);
          if (horizDist > maxThrowRange) {
            const s = maxThrowRange / horizDist;
            dxH *= s;
            dzH *= s;
            horizDist = maxThrowRange;
            ty = Math.min(ty, by + 12);
          }
          const dyT = ty - by;
          const flightT = THREE.MathUtils.clamp(
            horizDist / throwCruise + 0.1 + Math.max(0, dyT) * 0.022,
            0.2,
            1.22,
          );
          const spreadJitterX = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread * 10 : 0;
          const spreadJitterZ = effectiveSpread > 0 ? (Math.random() - 0.5) * effectiveSpread * 10 : 0;
          vx = dxH / flightT + spreadJitterX;
          vz = dzH / flightT + spreadJitterZ;
          vy = dyT / flightT + 0.5 * ballisticGravity * flightT;
          if (
            w.throwableKind === 'frag' ||
            w.throwableKind === 'smoke' ||
            w.throwableKind === 'emp' ||
            w.throwableKind === 'cluster'
          ) {
            projLife = Math.max(life, flightT + 0.34);
          }
        } else {
          vx = dx * throwCruise;
          vy = dy * throwCruise + 3.2;
          vz = dz * throwCruise;
        }
      } else if (isGrenadeArc) {
        vy += isFpsAim ? 8.5 : 14.5;
      } else if (w.firework) {
        vy += isFpsAim ? 6.5 : 11.5;
      }

      const bounceLeft =
        w.id.includes('granadas') ||
        w.throwableKind === 'frag' ||
        w.throwableKind === 'smoke' ||
        w.throwableKind === 'emp' ||
        w.throwableKind === 'cluster'
          ? 1
          : 0;

      this.spawnProjectile(
        this.playerBullets,
        bx,
        by,
        bz,
        vx,
        vy,
        vz,
        dmg,
        colorHex,
        Boolean(w.explosive),
        rad,
        projLife,
        false,
        Boolean(w.pierce),
        {
          homing: w.homing,
          emp: w.emp,
          knockback: w.knockback,
          firework: w.firework,
          precisionShot: isSniper && isScopedFps,
          gravity: ballisticGravity,
          airBurstDist: w.airBurstDist,
          bounceLeft,
          explosiveRadius: w.explosiveRadius,
          throwableKind: w.throwableKind,
          burnDuration: w.burnDuration,
          smokeDuration: w.smokeDuration,
          flamePool: w.flamePool,
        },
      );
      if (this.gameMode === 'multiplayer' && i === 0) {
        this.net.sendShoot({
          x: bx,
          y: by,
          z: bz,
          vx,
          vy,
          vz,
          damage: Math.round(dmg),
          colorHex,
          explosive: Boolean(w.explosive),
          pierce: Boolean(w.pierce),
          gravity: ballisticGravity || undefined,
          firework: w.firework,
          airBurstDist: w.airBurstDist,
          homing: w.homing,
          throwableKind: w.throwableKind,
          explosiveRadius: w.explosiveRadius,
          burnDuration: w.burnDuration,
          smokeDuration: w.smokeDuration,
          radius: rad,
          life: projLife,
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
    pierce = false,
    extra?: {
      homing?: boolean;
      emp?: boolean;
      knockback?: number;
      firework?: boolean;
      precisionShot?: boolean;
      gravity?: number;
      airBurstDist?: number;
      bounceLeft?: number;
      hitscanTracer?: boolean;
      tracerLen?: number;
      kratosWeapon?: KratosWeaponId;
      kratosLevel?: number;
      explosiveRadius?: number;
      throwableKind?: ThrowableKind;
      burnDuration?: number;
      smokeDuration?: number;
      flamePool?: boolean;
    },
  ): void {
    const isTracer = Boolean(extra?.hitscanTracer);
    const mesh = isTracer
      ? new THREE.Mesh(
          this.tracerGeo,
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.92,
          }),
        )
      : new THREE.Mesh(
          this.bulletGeo,
          new THREE.MeshBasicMaterial({ color: colorHex }),
        );
    mesh.position.set(x, y, z);
    if (isTracer) {
      const len = extra?.tracerLen ?? 14;
      mesh.scale.set(Math.max(0.75, radius * 1.8), Math.max(0.75, radius * 1.8), len);
      mesh.lookAt(x + vx, y + vy, z + vz);
    } else if (extra?.kratosWeapon === 'blade_of_olympus') {
      mesh.scale.set(radius * 3.8, radius * 0.75, radius * 2.2);
      mesh.lookAt(x + vx, y + vy, z + vz);
    } else if (extra?.kratosWeapon === 'draupnir_spear') {
      mesh.scale.set(0.65, 0.65, 3.8);
      mesh.lookAt(x + vx, y + vy, z + vz);
    } else if (extra?.homing) {
      mesh.scale.set(1.1, 1.1, 2.8);
      mesh.lookAt(x + vx, y + vy, z + vz);
    } else if (extra?.throwableKind === 'sticky' || extra?.throwableKind === 'mine') {
      mesh.scale.set(radius * 1.9, radius * 0.85, radius * 1.9);
    } else {
      mesh.scale.setScalar(radius * 1.6);
    }
    this.fxGroup.add(mesh);

    list.push({
      x,
      y,
      z,
      vx,
      vy,
      vz,
      damage,
      explosive,
      pierce,
      hitIds: pierce ? new Set<number | string>() : undefined,
      radius,
      life,
      isBossShot,
      homing: extra?.homing,
      emp: extra?.emp,
      knockback: extra?.knockback,
      firework: extra?.firework,
      precisionShot: extra?.precisionShot,
      gravity: extra?.gravity,
      airBurstDist: extra?.airBurstDist,
      distTraveled: 0,
      bounceLeft: extra?.bounceLeft,
      hitscanTracer: isTracer,
      kratosWeapon: extra?.kratosWeapon,
      kratosLevel: extra?.kratosLevel,
      explosiveRadius: extra?.explosiveRadius,
      throwableKind: extra?.throwableKind,
      burnDuration: extra?.burnDuration,
      smokeDuration: extra?.smokeDuration,
      flamePool: extra?.flamePool,
      mesh,
    });
  }

  private clearBullets(list: BulletEntity[]): void {
    for (const b of list) {
      this.fxGroup.remove(b.mesh);
      (b.mesh.material as THREE.Material).dispose();
    }
    list.length = 0;
  }

  private clearThrowables(): void {
    for (const sb of this.stickyBombs) {
      this.fxGroup.remove(sb.mesh);
    }
    this.stickyBombs = [];
    for (const pm of this.proximityMines) {
      this.fxGroup.remove(pm.mesh);
    }
    this.proximityMines = [];
    for (const hz of this.hazardZones) {
      this.fxGroup.remove(hz.mesh);
    }
    this.hazardZones = [];
    this.smokeObscured = false;
  }

  private spawnStickyBomb(
    x: number,
    y: number,
    z: number,
    damage: number,
    radius: number,
    ownerId: string,
    isLocal: boolean,
    attach?: {
      hunter?: HunterEntity;
      vehicle?: VehicleEntity;
      boss?: boolean;
      remoteId?: string;
      localPlayer?: boolean;
      offX?: number;
      offY?: number;
      offZ?: number;
    },
  ): void {
    if (isLocal) {
      const localBombs = this.stickyBombs.filter((s) => s.isLocal);
      if (localBombs.length >= 16) {
        const oldest = localBombs[0];
        this.fxGroup.remove(oldest.mesh);
        const idx = this.stickyBombs.indexOf(oldest);
        if (idx >= 0) this.stickyBombs.splice(idx, 1);
      }
    }
    const g = new THREE.Group();
    const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.68), packMat);
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 }),
    );
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), ledMat);
    led.position.set(0.22, 0.24, 0.14);
    g.add(pack, strap, led);
    g.position.set(x, Math.max(0.22, y), z);
    this.fxGroup.add(g);

    this.stickyBombs.push({
      id: `c4_${this.stickySeq++}`,
      ownerId,
      isLocal,
      x,
      y: Math.max(0.22, y),
      z,
      damage,
      radius,
      life: 120,
      blinkPhase: 0,
      mesh: g,
      ledMat,
      attachedHunter: attach?.hunter,
      attachedVehicle: attach?.vehicle,
      attachedBoss: attach?.boss,
      attachedRemoteId: attach?.remoteId,
      attachedLocalPlayer: attach?.localPlayer,
      attachOffX: attach?.offX,
      attachOffY: attach?.offY,
      attachOffZ: attach?.offZ,
    });
    if (isLocal) {
      this.sound.playStickyBeep();
      this.emitHudSnapshot();
    }
  }

  private spawnProximityMine(
    x: number,
    z: number,
    damage: number,
    radius: number,
    ownerId: string,
    isLocal: boolean,
  ): void {
    if (isLocal) {
      const localMines = this.proximityMines.filter((m) => m.isLocal);
      if (localMines.length >= 18) {
        const oldest = localMines[0];
        this.fxGroup.remove(oldest.mesh);
        const idx = this.proximityMines.indexOf(oldest);
        if (idx >= 0) this.proximityMines.splice(idx, 1);
      }
    }
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.88, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }),
    );
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.14, 8), ledMat);
    beacon.position.y = 0.16;
    g.add(disc, beacon);
    g.position.set(x, 0.16, z);
    this.fxGroup.add(g);

    this.proximityMines.push({
      id: `mine_${this.stickySeq++}`,
      ownerId,
      isLocal,
      x,
      y: 0.16,
      z,
      damage,
      radius,
      armTimer: 0.75,
      life: 45,
      blinkPhase: 0,
      mesh: g,
      ledMat,
    });
    if (isLocal) {
      this.sound.playMineArm();
      this.emitHudSnapshot();
    }
  }

  private spawnHazardZone(
    kind: 'smoke' | 'fire',
    x: number,
    y: number,
    z: number,
    radius: number,
    duration: number,
    damage: number,
    ownerId: string,
    isLocal: boolean,
  ): void {
    if (this.hazardZones.length >= 24) {
      const oldest = this.hazardZones.shift();
      if (oldest) this.fxGroup.remove(oldest.mesh);
    }
    const g = new THREE.Group();
    if (kind === 'smoke') {
      const ring = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 20),
        new THREE.MeshBasicMaterial({
          color: 0x64748b,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI * 0.5;
      g.add(ring);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.72, 12, 8),
        new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        }),
      );
      dome.scale.y = 0.55;
      dome.position.y = radius * 0.25;
      g.add(dome);
      this.sound.playSmokeHiss();
    } else {
      const pool = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 20),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      pool.rotation.x = -Math.PI * 0.5;
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.55, 16),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      core.rotation.x = -Math.PI * 0.5;
      core.position.y = 0.04;
      g.add(pool, core);
    }
    g.position.set(x, Math.max(0.14, y), z);
    this.fxGroup.add(g);

    this.hazardZones.push({
      kind,
      ownerId,
      isLocal,
      x,
      y: Math.max(0.14, y),
      z,
      radius,
      damage,
      life: duration,
      maxLife: duration,
      tickTimer: 0,
      emitTimer: 0,
      mesh: g,
    });
  }

  private spawnClusterBomblets(
    x: number,
    y: number,
    z: number,
    damage: number,
    radius: number,
    isLocal: boolean,
  ): void {
    const targetList = isLocal ? this.playerBullets : this.remoteBullets;
    for (let i = 0; i < 5; i++) {
      const ang = (Math.PI * 2 * i) / 5 + (Math.random() - 0.5) * 0.35;
      const spd = 14 + Math.random() * 7;
      this.spawnProjectile(
        targetList,
        x,
        Math.max(0.9, y + 0.5),
        z,
        Math.cos(ang) * spd,
        11 + Math.random() * 4,
        Math.sin(ang) * spd,
        damage * 0.55,
        0xfacc15,
        true,
        0.48,
        0.85,
        false,
        false,
        {
          gravity: 34,
          explosiveRadius: Math.max(7, radius * 0.8),
        },
      );
    }
  }

  private resolveThrowableImpact(
    b: BulletEntity,
    ix: number,
    iy: number,
    iz: number,
    isLocal: boolean,
  ): void {
    const kind = b.throwableKind;
    const ownerId = isLocal ? (this.netPlayerId || 'local') : 'remote';
    const expRad = b.explosiveRadius ?? 11.5;

    if (kind === 'sticky') {
      this.spawnStickyBomb(ix, iy, iz, b.damage, expRad, ownerId, isLocal);
      return;
    }
    if (kind === 'mine') {
      this.spawnProximityMine(ix, iz, b.damage, expRad, ownerId, isLocal);
      return;
    }
    if (kind === 'smoke') {
      this.spawnHazardZone('smoke', ix, 0.16, iz, expRad, b.smokeDuration ?? 9.5, 0, ownerId, isLocal);
      return;
    }
    if (kind === 'molotov') {
      this.triggerExplosion(ix, Math.max(0.6, iy), iz, expRad * 0.72, isLocal ? b.damage : 0, 0xfb923c, {
        dealDamage: isLocal,
      });
      this.spawnHazardZone('fire', ix, 0.16, iz, expRad, b.burnDuration ?? 7.5, b.damage * 0.42, ownerId, isLocal);
      return;
    }
    if (kind === 'cluster') {
      this.triggerExplosion(ix, Math.max(0.8, iy), iz, expRad, isLocal ? b.damage : 0, 0xfacc15, {
        dealDamage: isLocal,
      });
      this.spawnClusterBomblets(ix, iy, iz, isLocal ? b.damage : 0, expRad, isLocal);
      return;
    }
    if (kind === 'emp') {
      this.triggerExplosion(ix, Math.max(0.8, iy), iz, expRad, isLocal ? b.damage : 0, 0x38bdf8, {
        emp: true,
        dealDamage: isLocal,
      });
      return;
    }
    if (kind === 'frag') {
      this.triggerExplosion(ix, Math.max(0.8, iy), iz, expRad, isLocal ? b.damage : 0, 0x84cc16, {
        dealDamage: isLocal,
      });
      return;
    }
    if (b.flamePool) {
      this.spawnHazardZone('fire', ix, 0.16, iz, 4.6, b.burnDuration ?? 3.0, b.damage * 0.9, ownerId, isLocal);
    }
  }

  public detonateStickyBombs(ownerFilter?: string): void {
    let detonated = 0;
    for (let i = this.stickyBombs.length - 1; i >= 0; i--) {
      const sb = this.stickyBombs[i];
      if (ownerFilter && sb.ownerId !== ownerFilter) continue;
      if (!ownerFilter && !sb.isLocal) continue;
      this.fxGroup.remove(sb.mesh);
      this.stickyBombs.splice(i, 1);
      detonated++;
      this.triggerExplosion(
        sb.x,
        Math.max(0.8, sb.y),
        sb.z,
        sb.radius,
        sb.isLocal ? sb.damage : 0,
        0xf43f5e,
        { dealDamage: sb.isLocal },
      );
    }
    if (detonated > 0 && !ownerFilter) {
      this.sound.playStickyDetonate();
      this.triggerHaptic(28);
      if (this.gameMode === 'multiplayer') {
        this.net.sendDetonateSticky();
      }
      this.emitHudSnapshot();
    }
  }

  private growMonster(amount: number, customText?: string): void {
    if (this.gameMode === 'solo' && this.phase >= 2) return;
    const prevIdx = STAGES.findIndex((s) => this.player.meters >= s.min && this.player.meters < s.max);
    const scaleFactor = this.player.meters < 10 ? 1 : 1 + Math.min(120, this.player.meters) * 0.085;
    const maxCap = this.gameMode === 'multiplayer' ? 250 : Infinity;
    this.player.meters = Math.min(maxCap, this.player.meters + amount * scaleFactor);
    this.player.eaten++;
    this.player.biteTimer = 0.24;
    this.syncPlayerScale();

    if (this.gameMode === 'multiplayer') {
      if (customText) {
        this.addFloatingText(this.player.x, 6, this.player.z, customText, '#fde047');
      }
      return;
    }

    if (!this.boss) {
      for (let idx = this.phase1BossMilestones.length - 1; idx >= 0; idx--) {
        const m = this.phase1BossMilestones[idx];
        if (this.player.meters >= m && !this.spawnedPhase1Bosses[m]) {
          for (let prev = 0; prev <= idx; prev++) {
            this.spawnedPhase1Bosses[this.phase1BossMilestones[prev]] = true;
          }
          const num = idx + 1;
          this.spawnBoss({
            tier: `p1_boss_${m}`,
            bossKind: 'forest_alpha',
            name: `CAÇADOR ALFA DA FLORESTA (${m}m · ${num}/3)`,
            hp: 820 + m * 18,
            radius: 7.5 + num * 1.1,
            speed: 14 + num * 1.0,
            colorHex: 0x34d399,
            rewardMeters: 7.0,
          });
          break;
        }
      }
    }

    if (this.player.meters >= 100.0 && this.unlockedNextPhase !== 2) {
      this.tryUnlockNextPhase();
      if ((this.unlockedNextPhase as number | null) === 2) return;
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
    if (!this.boss || this.boss.hp <= 0) return;
    if (this.gameMode === 'multiplayer') {
      if (!this.netAlive) return;
      const relicMult = this.equippedRelic === 'relic_crown' ? 1.35 : 1.0;
      const finalDmg = Math.max(1, Math.round(dmg * relicMult));
      this.boss.hitFlash = 0.12;
      this.boss.hp = Math.max(1, this.boss.hp - finalDmg);
      this.netBossHitAccum += finalDmg;
      const nowMs = performance.now();
      if (this.netBossHitAccum >= 25 || finalDmg >= 40 || nowMs - this.netBossHitLastSentAt >= 65) {
        this.net.sendBossHit(this.netBossHitAccum);
        this.netBossHitAccum = 0;
        this.netBossHitLastSentAt = nowMs;
      }
      this.createParticles(this.boss.x, 4, this.boss.z, 0xef4444, 8, 14);
      if (finalDmg >= 8) {
        this.addFloatingText(this.boss.x, 11, this.boss.z, `-${finalDmg}`, '#fca5a5');
      }
      return;
    }

    const relicMult = this.equippedRelic === 'relic_crown' ? 1.35 : 1.0;
    const finalDmg = this.gameMode === 'solo' && this.soloOneHitKill ? 999999 : Math.round(dmg * relicMult);
    this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
    if (this.gameMode === 'solo' && this.soloVampireMode) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
    }
    this.boss.hitFlash = 0.14;
    this.createParticles(this.boss.x, 4, this.boss.z, 0xef4444, 12, 18);
    this.addFloatingText(this.boss.x, 11, this.boss.z, `-${finalDmg}`, '#fca5a5');

    if (this.boss.hp <= 0) {
      const defeated = this.boss;
      this.actorsGroup.remove(defeated.mesh);
      this.boss = null;
      this.bossSpawned = true;
      this.sound.playMilestone();
      this.screenShake = 2.2;
      this.hitstopTimer = 0.06;
      this.createParticles(defeated.x, 5, defeated.z, 0xfacc15, 40, 28);
      this.spawnLootDrop(defeated.x, defeated.z, defeated.tier === 'p2_boss2' ? 'relic_crown' : 'burger');
      if (this.ownerUnlocked) {
        const gowMats: KratosUpgradeItemId[] = ['chama_congelada', 'chama_caos', 'vento_draupnir', 'essencia_olimpo'];
        for (let k = 0; k < 2; k++) {
          const matId = gowMats[Math.floor(Math.random() * gowMats.length)];
          this.spawnLootDrop(defeated.x + (k === 0 ? -4 : 4), defeated.z + 3, matId);
        }
      }

      if (this.phase === 1) {
        if (defeated.tier.startsWith('p1_boss_')) {
          const milestone = Number(defeated.tier.replace('p1_boss_', ''));
          if (Number.isFinite(milestone)) {
            this.defeatedPhase1Bosses[milestone] = true;
          }
          if (milestone >= 75 || defeated.tier === 'p1_boss_manual') {
            this.bossDefeated = true;
          }
        } else {
          this.bossDefeated = true;
        }
        this.addFloatingText(defeated.x, 10, defeated.z, `${defeated.name} DEVORADO! +7m!`, '#fde047');
        this.growMonster(defeated.rewardMeters || 7.0);
        this.tryUnlockNextPhase();
      } else if (defeated.tier === 'p2_general') {
        this.bossDefeated = true;
        this.phase2BossStage = 0;
        this.addFloatingText(defeated.x, 10, defeated.z, 'GENERAL COMANDANTE DERROTADO!', '#fde047');
        this.tryUnlockNextPhase();
      } else if (defeated.tier === 'p2_boss1') {
        this.phase2BossStage = 2;
        this.clearBossTimers();
        this.addFloatingText(defeated.x, 10, defeated.z, 'CHEFÃO 1 DERROTADO! PREPARE-SE PARA EXU BOLINHA!', '#f87171');
        this.phase2BossTimeout = window.setTimeout(() => {
          this.phase2BossTimeout = null;
          if (this.status === 'PLAYING' && this.phase === 2) {
            this.spawnBoss({
              tier: 'p2_boss2',
              bossKind: 'exu_bolinha',
              isExuBolinha: true,
              name: 'CHEFÃO FINAL 2/2: EXU BOLINHA',
              hp: 3400,
              radius: 9.5,
              speed: 17,
              colorHex: 0x0c0c0e,
            });
          }
        }, 1200);
      } else if (defeated.tier === 'p2_boss2') {
        this.bossDefeated = true;
        this.phase2BossStage = 0;
        this.addFloatingText(defeated.x, 10, defeated.z, 'EXU BOLINHA DERROTADO!', '#fde047');
        this.tryUnlockNextPhase();
      } else if (defeated.tier.startsWith('p')) {
        this.bossDefeated = true;
        this.player.hp = this.player.maxHp;
        this.furyMultiplier = Number((this.furyMultiplier + 1.25).toFixed(2));
        this.addFloatingText(defeated.x, 14, defeated.z, `${defeated.name} DERROTADO! +FÚRIA!`, '#fde047');
        if (this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'boss_rush') {
          this.phaseProgress = PHASE_META[this.phase].goal;
          if (this.phase >= 20) {
            this.showBanner(
              'VITÓRIA SUPREMA: PAPA-PAU ETERNO!',
              'VOCÊ CONQUISTOU TODAS AS 20 FASES E DERROTOU ZEUS, REI DO OLIMPO!',
              20,
              6500,
            );
          }
        }
        this.tryUnlockNextPhase();
      }
      this.emitHudSnapshot();
    }
  }

  private advancePhaseObjective(amount = 1): void {
    if (this.gameMode === 'multiplayer' || this.phase < 3) return;
    const meta = PHASE_META[this.phase];
    if (meta.objectiveMode === 'boss_rush') return;

    this.phaseProgress += amount;
    const bossTrigger = Math.max(4, Math.floor(meta.goal / 2));
    if (this.phase >= 3 && this.phaseProgress >= bossTrigger && !this.bossSpawned && !this.boss && !this.bossDefeated) {
      this.spawnPhaseBoss(this.phase);
    }
    this.tryUnlockNextPhase();
  }

  private registerPhase2Kill(h: HunterEntity, idx: number): void {
    this.actorsGroup.remove(h.mesh);
    this.hunters.splice(idx, 1);
    this.player.kills++;
    if (this.gameMode === 'solo' && this.soloVampireMode) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
    }
    this.sound.playEat(5);
    this.createParticles(h.x, 2, h.z, 0xef4444, 14, 18);
    this.addFloatingText(h.x, 4.5, h.z, 'ELIMINADO! +1', '#facc15');
    if (Math.random() < 0.35) {
      this.spawnLootDrop(h.x, h.z);
    }
    if (this.gameMode === 'solo' && this.phase === 2) {
      this.tryUnlockNextPhase();
    } else if (this.gameMode === 'solo' && this.phase >= 3) {
      this.furyMultiplier = Number((this.furyMultiplier + 0.1).toFixed(2));
      const mode = PHASE_META[this.phase].objectiveMode;
      if (mode === 'hunt_fleet' || mode === 'survival_waves') {
        this.advancePhaseObjective(1);
      }
    }
  }

  private destroyVehicle(v: VehicleEntity, idx: number): void {
    this.actorsGroup.remove(v.mesh);
    this.vehicles.splice(idx, 1);
    this.player.kills++;
    this.sound.playExplosion(1.15);
    const isAir = v.type === 'jet' || v.type === 'attack_heli';
    this.createParticles(v.x, isAir ? 10.5 : 2.8, v.z, 0xf97316, 22, 24);
    const labelMap: Record<VehicleEntity['type'], string> = {
      jet: 'CAÇA DESTRUÍDO!',
      attack_heli: 'HELICÓPTERO ABATIDO!',
      mecha: 'MECHA DESTRUÍDO!',
      tank: 'TANQUE PISOTEADO!',
    };
    this.addFloatingText(v.x, isAir ? 12 : 5.5, v.z, labelMap[v.type], '#fde047');
    if (this.phase >= 3) {
      this.furyMultiplier = Number((this.furyMultiplier + 0.15).toFixed(2));
      const mode = PHASE_META[this.phase].objectiveMode;
      if (mode === 'hunt_fleet' || mode === 'survival_waves' || mode === 'devour_swarm') {
        this.advancePhaseObjective(1);
      }
    }
  }

  private demolishBuilding(b: BuildingEntity): void {
    if (b.demolished) return;
    b.demolished = true;
    b.mesh.visible = false;

    const rubble = new THREE.Mesh(this.rubbleGeo, this.rubbleMat);
    rubble.position.set(b.x, b.mesh.position.y + 1.5, b.z);
    const rx = this.phase >= 3 ? Math.max(2.4, b.w * 0.16) : 2.8;
    const rz = this.phase >= 3 ? Math.max(2.4, b.d * 0.16) : 2.8;
    rubble.scale.set(rx, 0.7, rz);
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
    this.addFloatingText(b.x, 9, b.z, `DEMOLIDO! FÚRIA ${this.furyMultiplier.toFixed(1)}x`, '#facc15');

    if (this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'demolish') {
      this.advancePhaseObjective(1);
    }
  }

  private triggerEnemyHitmarker(isKill: boolean): void {
    const wasActive = this.hitmarkerTimer > 0.02;
    this.hitmarkerTimer = isKill ? 0.22 : 0.14;
    this.hitmarkerIsKill = isKill || (wasActive && this.hitmarkerIsKill);
    this.sound.playHitmarker(isKill);
  }

  private spawnWallImpactFx(
    hx: number,
    hy: number,
    hz: number,
    nx: number,
    ny: number,
    nz: number,
    playAudio = true,
  ): void {
    const px = hx + nx * 0.28;
    const py = Math.max(0.35, hy + ny * 0.28);
    const pz = hz + nz * 0.28;
    this.createParticles(px, py, pz, 0xcbd5e1, 4, 11, {
      gravity: 22,
      upBoost: 3,
      baseScale: 0.72,
      minLife: 0.18,
      maxLife: 0.35,
    });
    this.createParticles(px, py, pz, 0xfbbf24, 2, 13, {
      gravity: 24,
      upBoost: 2,
      baseScale: 0.55,
      minLife: 0.1,
      maxLife: 0.22,
    });
    if (playAudio) {
      const now = performance.now();
      if (now - this.wallImpactSoundAt >= 55) {
        this.wallImpactSoundAt = now;
        this.sound.playWallImpact();
      }
    }
  }

  private damageBuildingFromImpact(b: BuildingEntity, dmg: number, explosive = false): void {
    if (b.demolished || this.gameMode !== 'solo' || this.phase < 3) return;
    if (typeof b.hp !== 'number') {
      b.maxHp = Math.round(220 + b.h * 9 + (b.w + b.d) * 3);
      b.hp = b.maxHp;
    }
    b.hp -= dmg * (explosive ? 2.4 : 0.68);
    if (b.hp <= 0) {
      this.demolishBuilding(b);
    }
  }

  private raycastBuildings(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
    minDist = 0.05,
  ): {
    dist: number;
    hx: number;
    hy: number;
    hz: number;
    nx: number;
    ny: number;
    nz: number;
    building: BuildingEntity;
  } | null {
    let bestT = maxDist;
    let bestHit: {
      dist: number;
      hx: number;
      hy: number;
      hz: number;
      nx: number;
      ny: number;
      nz: number;
      building: BuildingEntity;
    } | null = null;

    const isCylTrees = this.phase === 1;
    for (const b of this.buildings) {
      if (b.demolished) continue;
      if (isCylTrees) {
        const r = Math.max(0.85, b.trunkRadius * 0.72);
        const rx = ox - b.x;
        const rz = oz - b.z;
        const a = dx * dx + dz * dz;
        if (a > 1e-8) {
          const halfB = rx * dx + rz * dz;
          const c = rx * rx + rz * rz - r * r;
          const disc = halfB * halfB - a * c;
          if (disc >= 0) {
            const sqrtD = Math.sqrt(disc);
            let t = (-halfB - sqrtD) / a;
            if (t < minDist) {
              const t2 = (-halfB + sqrtD) / a;
              if (t2 >= minDist && t < 0 && c < 0) t = t2;
            }
            if (t >= minDist && t < bestT) {
              const hy = oy + dy * t;
              if (hy >= 0 && hy <= b.h) {
                const hx = ox + dx * t;
                const hz = oz + dz * t;
                const nx = (hx - b.x) / r;
                const nz = (hz - b.z) / r;
                bestT = t;
                bestHit = { dist: t, hx, hy, hz, nx, ny: 0, nz, building: b };
              }
            }
          }
        }
        continue;
      }

      const minX = b.x - b.w * 0.5;
      const maxX = b.x + b.w * 0.5;
      const minY = 0;
      const maxY = b.h;
      const minZ = b.z - b.d * 0.5;
      const maxZ = b.z + b.d * 0.5;

      let tMin = -Infinity;
      let tMax = Infinity;
      let hitNx = 0;
      let hitNy = 0;
      let hitNz = 0;

      // X slab
      if (Math.abs(dx) < 1e-8) {
        if (ox < minX || ox > maxX) continue;
      } else {
        const invX = 1 / dx;
        let t1 = (minX - ox) * invX;
        let t2 = (maxX - ox) * invX;
        let nx = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          nx = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          hitNx = nx;
          hitNy = 0;
          hitNz = 0;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) continue;
      }

      // Y slab
      if (Math.abs(dy) < 1e-8) {
        if (oy < minY || oy > maxY) continue;
      } else {
        const invY = 1 / dy;
        let t1 = (minY - oy) * invY;
        let t2 = (maxY - oy) * invY;
        let ny = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          ny = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          hitNx = 0;
          hitNy = ny;
          hitNz = 0;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) continue;
      }

      // Z slab
      if (Math.abs(dz) < 1e-8) {
        if (oz < minZ || oz > maxZ) continue;
      } else {
        const invZ = 1 / dz;
        let t1 = (minZ - oz) * invZ;
        let t2 = (maxZ - oz) * invZ;
        let nz = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          nz = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          hitNx = 0;
          hitNy = 0;
          hitNz = nz;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) continue;
      }

      if (tMin >= minDist && tMin < bestT) {
        bestT = tMin;
        bestHit = {
          dist: tMin,
          hx: ox + dx * tMin,
          hy: oy + dy * tMin,
          hz: oz + dz * tMin,
          nx: hitNx,
          ny: hitNy,
          nz: hitNz,
          building: b,
        };
      }
    }
    return bestHit;
  }

  private hasLineOfSightToPlayer(ox: number, oy: number, oz: number): boolean {
    const tx = this.player.x;
    const ty = this.player.y + Math.max(1.5, this.getPlayerVisualScale() * 1.8);
    const tz = this.player.z;
    const dx = tx - ox;
    const dy = ty - oy;
    const dz = tz - oz;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1.5) return true;
    const hit = this.raycastBuildings(ox, oy, oz, dx / dist, dy / dist, dz / dist, dist - 0.8, 0.4);
    return hit === null;
  }

  private getBuildingFloorHeightAt(x: number, z: number, curY: number, radius: number): number {
    let highest = 0;
    const canStandOnBuildings =
      this.gameMode === 'multiplayer' || this.phase >= 2 || this.player.meters < 6.5;
    if (!canStandOnBuildings) return 0;

    for (const b of this.buildings) {
      if (b.demolished || b.h <= highest) continue;
      if (curY < b.h - 0.85) continue;
      if (this.phase === 1) {
        const r = Math.max(0.85, b.trunkRadius * 0.85) + radius * 0.5;
        if (Math.hypot(x - b.x, z - b.z) <= r) {
          highest = Math.max(highest, b.h);
        }
      } else {
        const pad = radius * 0.55;
        if (
          x >= b.x - b.w * 0.5 - pad &&
          x <= b.x + b.w * 0.5 + pad &&
          z >= b.z - b.d * 0.5 - pad &&
          z <= b.z + b.d * 0.5 + pad
        ) {
          highest = Math.max(highest, b.h);
        }
      }
    }
    return highest;
  }

  private resolveBuildingCollision(entity: { x: number; z: number }, radius: number, entityY = 0): void {
    for (const b of this.buildings) {
      if (b.demolished) continue;
      if (entityY >= b.h - 0.85) continue;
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

  private createParticles(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number,
    opts?: {
      gravity?: number;
      growRate?: number;
      bounceFloor?: boolean;
      baseScale?: number;
      minLife?: number;
      maxLife?: number;
      upBoost?: number;
    },
  ): void {
    const density = this.graphicsSettings.particleDensity;
    if (density === 'off') return;
    const mult = this.potatoMode
      ? 0.4
      : density === 'low'
        ? 0.45
        : density === 'high'
          ? 1.5
          : 1.0;
    const finalCount = Math.max(1, Math.round(count * mult));
    const maxParticles = this.potatoMode
      ? 45
      : density === 'low'
        ? 65
        : density === 'high'
          ? 280
          : 180;
    if (this.particles.length >= maxParticles) return;

    let mat = this.particleMaterials.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.particleMaterials.set(colorHex, mat);
    }
    const allowed = Math.min(finalCount, maxParticles - this.particles.length);
    const minL = opts?.minLife ?? 0.4;
    const maxL = opts?.maxLife ?? 0.75;
    const upBoost = opts?.upBoost ?? 3;
    const baseScale = opts?.baseScale ?? 1.0;
    for (let i = 0; i < allowed; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(baseScale);
      this.fxGroup.add(mesh);
      const life = minL + Math.random() * Math.max(0.05, maxL - minL);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: upBoost + Math.random() * 10,
        vz: Math.sin(ang) * spd,
        life,
        maxLife: life,
        gravity: opts?.gravity,
        growRate: opts?.growRate,
        bounceFloor: opts?.bounceFloor,
        baseScale,
        mesh,
      });
    }
  }

  private spawnShockwaveRing(x: number, y: number, z: number, colorHex: number, endScale: number, maxLife = 0.36): void {
    const ring = new THREE.Mesh(
      this.shockwaveRingGeo,
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, Math.max(0.28, y), z);
    ring.scale.setScalar(0.8);
    this.fxGroup.add(ring);
    this.explosionRings.push({ mesh: ring, life: maxLife, maxLife, endScale });
  }

  private spawnFlashLight(x: number, y: number, z: number, colorHex: number, maxIntensity: number, range: number): void {
    if (this.potatoMode || this.explosionFlashes.length >= 4) return;
    const light = new THREE.PointLight(colorHex, maxIntensity, range, 1.5);
    light.position.set(x, Math.max(1.2, y), z);
    this.fxGroup.add(light);
    this.explosionFlashes.push({ light, life: 0.22, maxLife: 0.22, maxIntensity });
  }

  private triggerFireworkExplosion(
    x: number,
    y: number,
    z: number,
    damage: number,
    dealDamage = true,
    directHitId?: string,
  ): void {
    this.sound.playFireworkBurst();
    this.spawnFlashLight(x, y, z, 0xfde047, 11, 52);
    this.spawnShockwaveRing(x, Math.max(0.4, y * 0.4), z, 0xf472b6, 13, 0.38);

    const palette = [0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399, 0xa855f7, 0xffffff];
    for (const c of palette) {
      this.createParticles(x, Math.max(1.5, y), z, c, 9, 28, {
        gravity: 16,
        upBoost: 8,
        baseScale: 1.35,
        minLife: 0.55,
        maxLife: 1.05,
        bounceFloor: true,
      });
    }

    const distToCam = Math.hypot(x - this.player.x, z - this.player.z);
    const shakeFactor = Math.max(0, 1 - distToCam / 130);
    this.screenShake = Math.max(this.screenShake, shakeFactor * 0.95);

    if (!dealDamage || damage <= 0) return;
    const radius = 15;
    let expHit = false;
    let expKill = false;
    for (let k = this.hunters.length - 1; k >= 0; k--) {
      const other = this.hunters[k];
      if (Math.hypot(x - other.x, z - other.z) <= radius + other.radius) {
        expHit = true;
        other.hp -= damage * 0.85;
        other.hitFlash = 0.12;
        if (other.hp <= 0) {
          expKill = true;
          this.registerPhase2Kill(other, k);
        }
      }
    }
    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
        const v = this.vehicles[vi];
        if (Math.hypot(x - v.x, z - v.z) <= radius + v.radius) {
          expHit = true;
          v.hp -= damage * 0.85 * this.furyMultiplier;
          v.hitFlash = 0.12;
          if (v.hp <= 0) {
            expKill = true;
            this.destroyVehicle(v, vi);
          }
        }
      }
      for (const b of this.buildings) {
        if (b.demolished) continue;
        if (Math.hypot(x - b.x, z - b.z) <= radius + b.trunkRadius) {
          this.damageBuildingFromImpact(b, damage * 0.7, true);
        }
      }
    }
    if (this.boss && Math.hypot(x - this.boss.x, z - this.boss.z) <= radius + this.boss.radius) {
      expHit = true;
      if (this.boss.hp - damage * 0.8 <= 0) expKill = true;
      this.damageBoss(damage * 0.8);
    }
    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive || rp.id === directHitId) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        if (Math.hypot(x - rp.x, z - rp.z) <= radius + rRad) {
          expHit = true;
          this.net.sendHit(rp.id, Math.round(damage * 0.75), 'weapon');
        }
      }
    }
    if (expHit) this.triggerEnemyHitmarker(expKill);
  }

  private triggerExplosion(
    x: number,
    y: number,
    z: number,
    radius: number,
    damage: number,
    colorHex: number,
    opts?: {
      emp?: boolean;
      firework?: boolean;
      frost?: boolean;
      olympus?: boolean;
      dealDamage?: boolean;
      directHitId?: string;
      skipHunterIdx?: number;
    },
  ): void {
    if (opts?.firework) {
      this.triggerFireworkExplosion(x, y, z, damage, opts.dealDamage !== false, opts.directHitId);
      return;
    }

    const boomScale = Math.min(1.9, Math.max(0.75, radius / 12));
    this.sound.playExplosion(boomScale);

    const flashHex = opts?.frost ? 0x67e8f9 : opts?.olympus ? 0x60a5fa : opts?.emp ? 0x22d3ee : 0xffaa33;
    this.spawnFlashLight(x, Math.max(1.4, y), z, flashHex, 14, radius * 4.2);
    this.spawnShockwaveRing(x, Math.max(0.28, y * 0.35), z, colorHex || flashHex, Math.max(4.5, radius * 1.15), 0.34);

    // Core flash + fireball + rising smoke + bouncing shrapnel
    this.createParticles(x, Math.max(0.8, y), z, 0xfef9c3, 6, 12, {
      gravity: 0,
      growRate: 3.4,
      baseScale: 1.9,
      minLife: 0.14,
      maxLife: 0.24,
    });
    this.createParticles(x, Math.max(0.8, y), z, opts?.frost ? 0x38bdf8 : opts?.olympus ? 0x60a5fa : 0xf97316, 14, 24, {
      gravity: -3,
      growRate: 2.8,
      baseScale: 1.5,
      minLife: 0.28,
      maxLife: 0.52,
    });
    this.createParticles(x, Math.max(1.0, y + 0.6), z, opts?.frost ? 0xe0f2fe : 0xef4444, 10, 28, {
      gravity: 26,
      bounceFloor: true,
      baseScale: 1.1,
      minLife: 0.35,
      maxLife: 0.65,
    });
    this.createParticles(x, Math.max(1.1, y + 0.8), z, 0x334155, 8, 12, {
      gravity: -8.5,
      growRate: 2.4,
      baseScale: 1.6,
      upBoost: 6,
      minLife: 0.55,
      maxLife: 0.95,
    });

    const distToCam = Math.hypot(x - this.player.x, z - this.player.z);
    const shakeFactor = Math.max(0, 1 - distToCam / 145);
    this.screenShake = Math.max(this.screenShake, shakeFactor * Math.min(2.4, 0.75 + radius * 0.08));

    if (opts?.dealDamage === false || damage <= 0) return;

    let expHit = false;
    let expKill = false;
    for (let k = this.hunters.length - 1; k >= 0; k--) {
      if (k === opts?.skipHunterIdx) continue;
      const other = this.hunters[k];
      const d = Math.hypot(x - other.x, z - other.z);
      if (d <= radius + other.radius) {
        expHit = true;
        const falloff = Math.max(0.4, 1 - d / (radius + other.radius + 4));
        other.hp -= damage * falloff;
        other.hitFlash = 0.12;
        if (opts?.emp) other.stunTimer = Math.max(other.stunTimer, 2.4);
        if (opts?.frost) other.stunTimer = Math.max(other.stunTimer, 1.5);
        if (other.hp <= 0) {
          expKill = true;
          this.registerPhase2Kill(other, k);
        }
      }
    }

    if (this.gameMode === 'solo' && this.phase >= 3) {
      for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
        const v = this.vehicles[vi];
        const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : 2.5;
        const d = Math.hypot(x - v.x, y - vy, z - v.z);
        if (d <= radius + v.radius + 2.5) {
          expHit = true;
          const falloff = Math.max(0.45, 1 - d / (radius + v.radius + 5));
          v.hp -= damage * falloff * this.furyMultiplier;
          v.hitFlash = 0.14;
          if (v.hp <= 0) {
            expKill = true;
            this.destroyVehicle(v, vi);
          }
        }
      }
      for (const b of this.buildings) {
        if (b.demolished) continue;
        if (Math.hypot(x - b.x, z - b.z) <= radius + b.trunkRadius) {
          this.damageBuildingFromImpact(b, damage * 0.75, true);
        }
      }
    }

    if (this.boss && Math.hypot(x - this.boss.x, z - this.boss.z) <= radius + this.boss.radius) {
      expHit = true;
      if (this.boss.hp - damage * 0.78 <= 0) expKill = true;
      this.damageBoss(damage * 0.78);
    }

    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive || rp.id === opts?.directHitId) continue;
        const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
        if (Math.hypot(x - rp.x, z - rp.z) <= radius + rRad) {
          expHit = true;
          this.net.sendHit(rp.id, Math.round(damage * 0.72), 'weapon');
        }
      }
    }
    if (expHit) this.triggerEnemyHitmarker(expKill);
  }

  private addFloatingText(x: number, y: number, z: number, text: string, color: string): void {
    if (!this.graphicsSettings.floatingTextsEnabled) return;
    const maxTexts = this.potatoMode ? 10 : 28;
    if (this.floatingTexts.length >= maxTexts) {
      this.floatingTexts.shift();
    }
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
    this.cursorReleased = false;
    this.weaponWheelUiOpen = false;
    this.exitPointerLock(true);
    this.emitHudSnapshot();
  }

  private updateThirdPersonSniperLaser(): void {
    if (
      this.status === 'PLAYING' &&
      this.cameraMode !== 'first_person' &&
      this.isSniperEquipped() &&
      (this.gameMode !== 'multiplayer' || this.netAlive)
    ) {
      const startDist = this.getPlayerRadius() * 1.15;
      const sx = this.player.x + Math.sin(this.player.aimAngle) * startDist;
      const sz = this.player.z + Math.cos(this.player.aimAngle) * startDist;
      const ly = this.player.y + (this.gameMode === 'solo' && this.phase >= 3 ? 5.2 : 2.6);

      let lx = Math.sin(this.player.aimAngle);
      let lyDir = 0;
      let lz = Math.cos(this.player.aimAngle);
      if (this.thirdPersonAimPoint && !this.isFixedCameraMode()) {
        const dx = this.thirdPersonAimPoint.x - sx;
        const dy = this.thirdPersonAimPoint.y - ly;
        const dz = this.thirdPersonAimPoint.z - sz;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        if (Math.hypot(dx, dz) > 1.2) {
          lx = dx / dLen;
          lyDir = dy / dLen;
          lz = dz / dLen;
        }
      }

      let bestDist = 150;
      const wallHit = this.raycastBuildings(sx, ly, sz, lx, lyDir, lz, bestDist, 0.25);
      if (wallHit && wallHit.dist < bestDist) {
        bestDist = wallHit.dist;
      }
      const checkRayHit = (tx: number, ty: number, tz: number, r: number) => {
        const dx = tx - sx;
        const dy = ty - ly;
        const dz = tz - sz;
        const proj = dx * lx + dy * lyDir + dz * lz;
        if (proj <= 0 || proj >= bestDist) return;
        const perp = Math.hypot(
          tx - (sx + lx * proj),
          ty - (ly + lyDir * proj),
          tz - (sz + lz * proj),
        );
        if (perp <= r + 0.7) bestDist = proj;
      };
      if (this.boss) {
        checkRayHit(this.boss.x, Math.max(3.5, this.boss.radius * 0.72), this.boss.z, this.boss.radius);
      }
      for (const h of this.hunters) {
        checkRayHit(h.x, h.type === 'drone' ? 3.2 : Math.max(1.8, h.radius * 1.15), h.z, h.radius);
      }
      if (this.gameMode === 'solo' && this.phase >= 3) {
        for (const v of this.vehicles) {
          const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : v.type === 'mecha' ? 3.6 : 2.2;
          checkRayHit(v.x, vy, v.z, v.radius);
        }
      }
      if (this.gameMode === 'multiplayer') {
        for (const rp of this.remotePlayers.values()) {
          if (rp.state.alive) checkRayHit(rp.x, (rp.y || 0) + 2.0, rp.z, 2.2);
        }
      }

      const ex = sx + lx * bestDist;
      const ey = Math.max(0.3, ly + lyDir * bestDist);
      const ez = sz + lz * bestDist;
      const posAttr = this.sniperLaserLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, sx, ly, sz);
      posAttr.setXYZ(1, ex, ey, ez);
      posAttr.needsUpdate = true;
      this.sniperLaserLine.visible = true;
      this.sniperLaserDot.position.set(ex, ey, ez);
      this.sniperLaserDot.visible = true;
    } else {
      this.sniperLaserLine.visible = false;
      this.sniperLaserDot.visible = false;
    }
  }

  private updateAimAngle(): void {
    this.thirdPersonAimPoint = null;
    if (!this.isWeaponsUnlocked()) {
      this.player.aimAngle = this.player.facingAngle;
      this.sniperLaserLine.visible = false;
      this.sniperLaserDot.visible = false;
      return;
    }

    const forceAutoAim = this.gameMode === 'solo' && this.soloAutoAim;
    if (!forceAutoAim && this.cameraMode === 'first_person') {
      this.player.aimAngle = Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
      this.sniperLaserLine.visible = false;
      this.sniperLaserDot.visible = false;
      return;
    }

    if (
      !forceAutoAim &&
      this.touchMove.aimActive &&
      (Math.abs(this.touchMove.aimDx) > 0.08 || Math.abs(this.touchMove.aimDy) > 0.08)
    ) {
      const moveYaw = this.getEffectiveMovementYaw();
      const cosY = Math.cos(moveYaw);
      const sinY = Math.sin(moveYaw);
      const aimWx = this.touchMove.aimDx * cosY + this.touchMove.aimDy * sinY;
      const aimWz = -this.touchMove.aimDx * sinY + this.touchMove.aimDy * cosY;
      this.player.aimAngle = Math.atan2(aimWx, aimWz);
      this.aimReticleMesh.position.set(
        this.player.x + Math.sin(this.player.aimAngle) * 26,
        0.16,
        this.player.z + Math.cos(this.player.aimAngle) * 26,
      );
      this.updateThirdPersonSniperLaser();
      return;
    }

    if (!forceAutoAim && !this.touchMove.active && !this.touchMove.aimActive) {
      if (!this.isFixedCameraMode()) {
        // 3rd-person GTA mouse-look: always aim through center crosshair in 3D space
        this.camera.updateMatrixWorld();
        _ndc.x = 0;
        _ndc.y = 0;
        _raycaster.setFromCamera(_ndc, this.camera);
        const rayO = _raycaster.ray.origin;
        const rayD = _raycaster.ray.direction;
        const fwdX = -Math.sin(this.camYaw);
        const fwdZ = -Math.cos(this.camYaw);
        const camToPlayerT =
          (this.player.x - rayO.x) * rayD.x +
          (this.player.y + 1.5 - rayO.y) * rayD.y +
          (this.player.z - rayO.z) * rayD.z;
        const minEntityT = Math.max(1.0, camToPlayerT + 1.5);

        let bestT = Infinity;
        let hitX = 0;
        let hitY = 2.0;
        let hitZ = 0;

        const wallAimHit = this.raycastBuildings(
          rayO.x,
          rayO.y,
          rayO.z,
          rayD.x,
          rayD.y,
          rayD.z,
          240,
          minEntityT,
        );
        if (wallAimHit) {
          bestT = wallAimHit.dist;
          hitX = wallAimHit.hx;
          hitY = wallAimHit.hy;
          hitZ = wallAimHit.hz;
        }

        const checkCenterRayEntity = (tx: number, ty: number, tz: number, r: number) => {
          const rx = tx - rayO.x;
          const ry = ty - rayO.y;
          const rz = tz - rayO.z;
          const proj = rx * rayD.x + ry * rayD.y + rz * rayD.z;
          if (proj < minEntityT || proj >= bestT || proj > 240) return;
          const px = rayO.x + rayD.x * proj;
          const py = rayO.y + rayD.y * proj;
          const pz = rayO.z + rayD.z * proj;
          const perpSq = (tx - px) * (tx - px) + (ty - py) * (ty - py) + (tz - pz) * (tz - pz);
          if (perpSq <= r * r) {
            bestT = proj;
            hitX = tx;
            hitY = ty;
            hitZ = tz;
          }
        };

        if (this.boss) {
          checkCenterRayEntity(
            this.boss.x,
            Math.max(3.5, this.boss.radius * 0.72),
            this.boss.z,
            this.boss.radius + 1.2,
          );
        }
        for (const h of this.hunters) {
          const hy = h.type === 'drone' ? 3.2 : Math.max(1.8, h.radius * 1.15);
          checkCenterRayEntity(h.x, hy, h.z, h.radius + 1.0);
        }
        if (this.gameMode === 'solo' && this.phase >= 3) {
          for (const v of this.vehicles) {
            const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : v.type === 'mecha' ? 3.6 : 2.2;
            checkCenterRayEntity(v.x, vy, v.z, v.radius + 1.25);
          }
          if (PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
            for (const s of this.sponges) {
              checkCenterRayEntity(s.x, 2.2, s.z, s.radius + 0.9);
            }
          }
        }
        if (this.gameMode === 'multiplayer') {
          for (const rp of this.remotePlayers.values()) {
            if (!rp.state.alive) continue;
            const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
            checkCenterRayEntity(rp.x, (rp.y || 0) + Math.max(1.8, rRad * 0.9), rp.z, rRad + 0.9);
          }
        }

        if (bestT < Infinity) {
          this.thirdPersonAimPointVec.set(hitX, hitY, hitZ);
          this.thirdPersonAimPoint = this.thirdPersonAimPointVec;
          this.thirdPersonAimKind = 'surface';
          this.player.aimAngle = Math.atan2(hitX - this.player.x, hitZ - this.player.z);
          this.aimReticleMesh.position.set(hitX, 0.16, hitZ);
          this.updateThirdPersonSniperLaser();
          return;
        }

        const fallbackAimY = this.player.y + (this.gameMode === 'solo' && this.phase >= 3 ? 3.0 : 1.6);
        if (_raycaster.ray.intersectPlane(_groundPlane, _intersectPt)) {
          const forwardDot =
            (_intersectPt.x - this.player.x) * fwdX + (_intersectPt.z - this.player.z) * fwdZ;
          const gDist = Math.hypot(_intersectPt.x - this.player.x, _intersectPt.z - this.player.z);
          if (forwardDot > 1.0 && gDist <= 220) {
            this.thirdPersonAimPointVec.set(_intersectPt.x, fallbackAimY, _intersectPt.z);
            this.thirdPersonAimPoint = this.thirdPersonAimPointVec;
            this.thirdPersonAimKind = 'ground';
            this.player.aimAngle = Math.atan2(
              _intersectPt.x - this.player.x,
              _intersectPt.z - this.player.z,
            );
            this.aimReticleMesh.position.set(_intersectPt.x, 0.16, _intersectPt.z);
            this.updateThirdPersonSniperLaser();
            return;
          }
        }

        const farT = Math.max(12, camToPlayerT) + 120;
        const farX = rayO.x + rayD.x * farT;
        const farY = Math.max(fallbackAimY, rayO.y + rayD.y * farT);
        const farZ = rayO.z + rayD.z * farT;
        this.thirdPersonAimPointVec.set(farX, farY, farZ);
        this.thirdPersonAimPoint = this.thirdPersonAimPointVec;
        this.thirdPersonAimKind = 'sky';
        this.player.aimAngle = Math.atan2(farX - this.player.x, farZ - this.player.z);
        this.aimReticleMesh.position.set(
          this.player.x + Math.sin(this.player.aimAngle) * 32,
          0.16,
          this.player.z + Math.cos(this.player.aimAngle) * 32,
        );
        this.updateThirdPersonSniperLaser();
        return;
      }

      if (this.pointerActive) {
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
          this.updateThirdPersonSniperLaser();
          return;
        }
      }
    }

    const assistStrength = this.graphicsSettings.aimAssistStrength;
    if (!forceAutoAim && !this.touchMove.active && assistStrength === 'off') {
      this.player.aimAngle = this.player.facingAngle;
      this.aimReticleMesh.position.set(
        this.player.x + Math.sin(this.player.aimAngle) * 26,
        0.16,
        this.player.z + Math.cos(this.player.aimAngle) * 26,
      );
      this.updateThirdPersonSniperLaser();
      return;
    }

    // Auto-aim fallback for touch / keyboard / Solo Auto-Aim
    const assistMult = forceAutoAim ? 1.35 : assistStrength === 'strong' ? 1.3 : 1.0;
    const autoRange = (this.gameMode === 'solo' && this.phase >= 3 ? 125 : 95) * assistMult;
    let bestDist = Infinity;
    let targetX = this.player.x + Math.sin(this.player.facingAngle) * 24;
    let targetZ = this.player.z + Math.cos(this.player.facingAngle) * 24;
    if (this.gameMode === 'multiplayer') {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) continue;
        const d = Math.hypot(rp.x - this.player.x, rp.z - this.player.z);
        if (d < bestDist && d < autoRange) {
          bestDist = d;
          targetX = rp.x;
          targetZ = rp.z;
        }
      }
    }
    if (this.boss) {
      const d = Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z);
      if (d < bestDist && d < autoRange) {
        bestDist = d;
        targetX = this.boss.x;
        targetZ = this.boss.z;
      }
    }
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < bestDist && d < autoRange) {
        bestDist = d;
        targetX = v.x;
        targetZ = v.z;
      }
    }
    for (const h of this.hunters) {
      const d = Math.hypot(h.x - this.player.x, h.z - this.player.z);
      if (d < bestDist && d < autoRange) {
        bestDist = d;
        targetX = h.x;
        targetZ = h.z;
      }
    }
    if (this.gameMode === 'solo' && this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
      for (const s of this.sponges) {
        const d = Math.hypot(s.x - this.player.x, s.z - this.player.z);
        if (d < bestDist && d < autoRange) {
          bestDist = d;
          targetX = s.x;
          targetZ = s.z;
        }
      }
    }
    this.player.aimAngle = Math.atan2(targetX - this.player.x, targetZ - this.player.z);
    this.aimReticleMesh.position.set(targetX, 0.16, targetZ);
    this.updateThirdPersonSniperLaser();
  }

  private updateSimulation(dt: number, realDt = dt): void {
    if (!this.isSoloPaused()) {
      this.elapsed += realDt;
    }

    if (this.potatoMode) {
      if (this.starfieldPoints.visible) this.starfieldPoints.visible = false;
      if (this.fireflyPoints.visible) this.fireflyPoints.visible = false;
    }

    // Animate ambient fireflies (Phase 1), rising volcanic embers (Phase 5), or cosmic dust (Phase 6+)
    if (!this.potatoMode && this.fireflyPoints.visible) {
      const posAttr = this.fireflyPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = this.fireflyBasePos[i * 3];
        const by = this.fireflyBasePos[i * 3 + 1];
        const bz = this.fireflyBasePos[i * 3 + 2];
        const rise = this.phase === 5 ? ((this.elapsed * 3.2 + i * 0.4) % 16) : 0;
        posAttr.setXYZ(
          i,
          bx + Math.sin(this.elapsed * 0.9 + i) * 2.4,
          by + rise + Math.sin(this.elapsed * 1.4 + i * 0.7) * 0.85,
          bz + Math.cos(this.elapsed * 0.8 + i) * 2.4,
        );
      }
      posAttr.needsUpdate = true;
    }

    // Gentle ocean swell UV scroll in Cayo Perico (Phase 4)
    if (this.phase === 4) {
      this.cayoOceanTex.offset.x = (this.elapsed * 0.014) % 1;
      this.cayoOceanTex.offset.y = (this.elapsed * 0.009) % 1;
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

      // Gentle idle animation on Papa-Pau + live thematic diorama animations
      this.playerRig.jaw.rotation.x = this.playerRig.skinControls.monsterMawGroup.visible
        ? 0.18 + Math.sin(this.elapsed * 2.2) * 0.08
        : 0;
      this.playerRig.leftArm.rotation.x = Math.sin(this.elapsed * 1.6) * 0.08;
      this.playerRig.rightArm.rotation.x = -Math.sin(this.elapsed * 1.6) * 0.08;
      if (this.playerRig.stormHaloGroup.visible) {
        this.playerRig.stormHaloGroup.rotation.z += dt * 1.1;
      }
      this.stepThematicAnimationsAndParticles(dt, 0, 0);
      this.stepParticles(dt);
      return;
    }

    if (this.isSoloPaused()) {
      this.updatePlayCamera(dt, true);
      return;
    }

    // Real-time cooldowns & status timers tick with realDt before hitstop return!
    const sk = this.player.skills;
    if (this.hitmarkerTimer > 0) this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - realDt);
    if (this.recoilBloom > 0) this.recoilBloom = Math.max(0, this.recoilBloom - realDt * 2.4);
    if (this.player.biteTimer > 0) this.player.biteTimer = Math.max(0, this.player.biteTimer - realDt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - realDt);
    if (this.player.dashTimer > 0) this.player.dashTimer = Math.max(0, this.player.dashTimer - realDt);
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - realDt);
    if (this.player.fireCooldown > 0) this.player.fireCooldown = Math.max(0, this.player.fireCooldown - realDt);
    if (this.player.kratosSwingTimer > 0) this.player.kratosSwingTimer = Math.max(0, this.player.kratosSwingTimer - realDt);
    if (this.player.kratosThrowCooldown > 0) this.player.kratosThrowCooldown = Math.max(0, this.player.kratosThrowCooldown - realDt);
    (['r1', 'r2', 'r3', 'r4'] as KratosRunicSlot[]).forEach((rs) => {
      if (this.player.kratosRunics[rs].cd > 0) {
        this.player.kratosRunics[rs].cd = Math.max(0, this.player.kratosRunics[rs].cd - realDt);
      }
    });
    if (this.player.kratosRunics.r4.active > 0) {
      this.player.kratosRunics.r4.active = Math.max(0, this.player.kratosRunics.r4.active - realDt);
    }
    if (this.freezeEnemiesTimer > 0) this.freezeEnemiesTimer = Math.max(0, this.freezeEnemiesTimer - realDt);
    if (this.soloTimeSlowTimer > 0) this.soloTimeSlowTimer = Math.max(0, this.soloTimeSlowTimer - realDt);
    if (this.soloInvisibleTimer > 0) this.soloInvisibleTimer = Math.max(0, this.soloInvisibleTimer - realDt);
    if (this.netInvisibleTimer > 0) this.netInvisibleTimer = Math.max(0, this.netInvisibleTimer - realDt);
    if (this.netFrozenTimer > 0) this.netFrozenTimer = Math.max(0, this.netFrozenTimer - realDt);
    if (this.gameMode === 'solo' && (this.soloUnlimitedDash || this.noCooldownMode)) this.player.dashCooldown = 0;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - realDt);
      if (this.muzzleFlashTimer === 0) this.muzzleFlashLight.intensity = 0;
    }
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - realDt * 5.2);

    Object.values(sk).forEach((skill) => {
      if (skill.cd > 0) skill.cd = Math.max(0, skill.cd - realDt);
    });
    if (sk.vortex.active > 0) sk.vortex.active = Math.max(0, sk.vortex.active - realDt);
    if (sk.fury.active > 0) sk.fury.active = Math.max(0, sk.fury.active - realDt);
    if (sk.magnet.active > 0) sk.magnet.active = Math.max(0, sk.magnet.active - realDt);
    if (sk.bulletStorm.active > 0) sk.bulletStorm.active = Math.max(0, sk.bulletStorm.active - realDt);
    if (sk.energyShield.active > 0) sk.energyShield.active = Math.max(0, sk.energyShield.active - realDt);
    if (sk.overdrive.active > 0) sk.overdrive.active = Math.max(0, sk.overdrive.active - realDt);
    if (sk.regen.active > 0) {
      sk.regen.active = Math.max(0, sk.regen.active - realDt);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15 * realDt);
    }
    if (sk.eclipse.active > 0) sk.eclipse.active = Math.max(0, sk.eclipse.active - realDt);
    if (sk.sentinelDrones.active > 0) sk.sentinelDrones.active = Math.max(0, sk.sentinelDrones.active - realDt);
    if (sk.blackHole.active > 0) sk.blackHole.active = Math.max(0, sk.blackHole.active - realDt);
    if (sk.orbitalStrike.timer > 0) {
      sk.orbitalStrike.timer = Math.max(0, sk.orbitalStrike.timer - realDt);
      if (sk.orbitalStrike.timer === 0) this.orbitalBeamMesh.visible = false;
    }
    if (sk.surge.active > 0) {
      sk.surge.active = Math.max(0, sk.surge.active - realDt);
      if (sk.surge.active === 0 && sk.surge.swallowed > 0) {
        this.addFloatingText(this.player.x, 7, this.player.z, `ÍMPETO SUGOU ${sk.surge.swallowed}!`, '#fde047');
      }
    }

    if (this.gameMode === 'multiplayer' && !this.netAlive) {
      this.netRespawnTimer = Math.max(0, this.netRespawnTimer - realDt);
    }

    if (this.infiniteFury) sk.fury.active = Math.max(sk.fury.active, 0.25);
    if (this.infiniteShield) sk.energyShield.active = Math.max(sk.energyShield.active, 0.25);
    if (this.megaMagnet) sk.magnet.active = Math.max(sk.magnet.active, 0.25);

    if (this.adminGodMode || (this.gameMode === 'solo' && this.noCooldownMode)) {
      if (this.adminGodMode) {
        this.player.hp = this.player.maxHp;
        this.player.invulnTimer = 0.2;
      }
      Object.values(this.player.skills).forEach((s) => {
        s.cd = 0;
      });
      this.player.kratosRunics.r1.cd = 0;
      this.player.kratosRunics.r2.cd = 0;
      this.player.kratosRunics.r3.cd = 0;
      this.player.kratosRunics.r4.cd = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      return;
    }

    if (sk.scream.waveRadius > 0) {
      sk.scream.waveRadius += dt * 78;
      if (sk.scream.waveRadius > this.getPlayerRadius() * 4.5 + 26) {
        sk.scream.waveRadius = 0;
      }
    }

    if (sk.bulletStorm.active > 0) {
      const spinAng = this.elapsed * 16;
      const relicMult = (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) * this.getSoloDamageMult();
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

    if (sk.energyShield.active > 0) {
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

    if (sk.quake.waveRadius > 0) {
      sk.quake.waveRadius += dt * 76;
      if (sk.quake.waveRadius > this.getPlayerRadius() * 3.8 + 24) {
        sk.quake.waveRadius = 0;
      }
    }

    if (sk.thorns.waveRadius > 0) {
      sk.thorns.waveRadius += dt * 80;
      if (sk.thorns.waveRadius > this.getPlayerRadius() * 3.8 + 28) {
        sk.thorns.waveRadius = 0;
      }
    }

    if (sk.colossusRoar.waveRadius > 0) {
      sk.colossusRoar.waveRadius += dt * 96;
      if (sk.colossusRoar.waveRadius > this.getPlayerRadius() * 5.0 + 44) {
        sk.colossusRoar.waveRadius = 0;
      }
    }

    if (sk.supernova.waveRadius > 0) {
      sk.supernova.waveRadius += dt * 110;
      if (sk.supernova.waveRadius > this.getPlayerRadius() * 4.2 + 56) {
        sk.supernova.waveRadius = 0;
      }
    }

    if (sk.emp.waveRadius > 0) {
      sk.emp.waveRadius += dt * 95;
      if (sk.emp.waveRadius > this.getPlayerRadius() * 3.8 + 38) {
        sk.emp.waveRadius = 0;
      }
    }

    if (sk.sentinelDrones.active > 0) {
      this.droneFireTimer -= realDt;
      if (this.droneFireTimer <= 0) {
        this.droneFireTimer = 0.28;
        const aim = this.player.aimAngle;
        const pRad = this.getPlayerRadius();
        for (let d = 0; d < 3; d++) {
          const ang = aim + (d - 1) * 0.22;
          this.spawnProjectile(
            this.playerBullets,
            this.player.x + Math.sin(ang) * (pRad + 1.5),
            3.6,
            this.player.z + Math.cos(ang) * (pRad + 1.5),
            Math.sin(ang) * 96,
            0,
            Math.cos(ang) * 96,
            42 * this.getSoloDamageMult(),
            0x38bdf8,
            false,
            0.55,
            1.2,
          );
        }
      }
    }

    if (sk.blackHole.active > 0) {
      const bx = sk.blackHole.x;
      const bz = sk.blackHole.z;
      const pullRad = 48;
      const dmgMult = this.getSoloDamageMult();
      for (let i = this.hunters.length - 1; i >= 0; i--) {
        const h = this.hunters[i];
        const dx = bx - h.x;
        const dz = bz - h.z;
        const d = Math.hypot(dx, dz);
        if (d < pullRad && d > 0.2) {
          h.x += (dx / d) * 32 * dt;
          h.z += (dz / d) * 32 * dt;
          h.hp -= 120 * dt * dmgMult;
          if (h.hp <= 0) this.registerPhase2Kill(h, i);
        }
      }
      for (let i = this.vehicles.length - 1; i >= 0; i--) {
        const v = this.vehicles[i];
        const dx = bx - v.x;
        const dz = bz - v.z;
        const d = Math.hypot(dx, dz);
        if (d < pullRad && d > 0.2) {
          v.x += (dx / d) * 24 * dt;
          v.z += (dz / d) * 24 * dt;
          v.hp -= 180 * dt * dmgMult;
          if (v.hp <= 0) this.destroyVehicle(v, i);
        }
      }
      if (this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'devour_swarm') {
        for (let i = this.sponges.length - 1; i >= 0; i--) {
          const s = this.sponges[i];
          const dx = bx - s.x;
          const dz = bz - s.z;
          const d = Math.hypot(dx, dz);
          if (d < pullRad && d > 0.2) {
            s.x += (dx / d) * 44 * dt;
            s.z += (dz / d) * 44 * dt;
            if (d < 8.5) {
              this.actorsGroup.remove(s.mesh);
              this.sponges.splice(i, 1);
              this.player.kills++;
              this.advancePhaseObjective(1);
            }
          }
        }
      }
      if (this.boss) {
        const dx = bx - this.boss.x;
        const dz = bz - this.boss.z;
        const d = Math.hypot(dx, dz);
        if (d < pullRad + this.boss.radius) {
          this.damageBoss(160 * dt * dmgMult);
        }
      }
    }

    if (sk.overdrive.active > 0) {
      sk.overdrive.beamTimer -= realDt;
      if (sk.overdrive.beamTimer <= 0) {
        sk.overdrive.beamTimer = 0.08;
        const pRad = this.getPlayerRadius();
        const aim = this.player.aimAngle;
        const muzzleY = this.phase >= 3 ? 5.2 : 2.6;
        const bx = this.player.x + Math.sin(aim) * (pRad + 1.2);
        const bz = this.player.z + Math.cos(aim) * (pRad + 1.2);
        this.spawnProjectile(
          this.playerBullets,
          bx,
          muzzleY,
          bz,
          Math.sin(aim) * 118,
          0,
          Math.cos(aim) * 118,
          44 * (this.equippedRelic === 'relic_crown' ? 1.35 : 1.0) * this.getSoloDamageMult(),
          0xf472b6,
          false,
          0.65,
          1.35,
          false,
          true,
        );
      }
    }

    if ((this.gameMode === 'multiplayer' && !this.netAlive) || (this.gameMode === 'multiplayer' && this.netFrozenTimer > 0)) {
      this.player.vx = 0;
      this.player.vz = 0;
      if (this.netAlive && this.netFrozenTimer > 0) {
        const scLocal = this.playerRig.skinControls;
        _tmpColor.setHex(scLocal.baseSkinHex).lerp(_furyTint.setHex(0x38bdf8), 0.6);
        scLocal.skinMat.color.copy(_tmpColor);
      }
    } else {
      // Player Movement
      const pRadius = this.getPlayerRadius();
      const isSurging = sk.surge.active > 0;
      const furyBoost = sk.fury.active > 0 ? 1.42 : sk.magnet.active > 0 ? 1.25 : 1.0;
      const dashBoost = this.player.dashTimer > 0 ? 2.1 : 1.0;
      const relicSpeed = this.equippedRelic === 'relic_fang' ? 1.22 : 1.0;
      const adminSpeed = (this.adminSpeedBoost ? 1.85 : 1.0) * (this.gameMode === 'solo' ? this.soloSpeedMult : 1.0);
      const mpSpeedMult = this.gameMode === 'multiplayer' && this.netSpeedArena ? 2.0 : 1.0;
      const lowGrav =
        (this.gameMode === 'multiplayer' && this.netLowGravity) ||
        (this.gameMode === 'solo' && this.soloLowGravity);
      const gravSpeedMult = lowGrav ? 1.35 : 1.0;
      const effMeters =
        this.gameMode === 'multiplayer'
          ? Math.min(45, this.player.meters * 0.45)
          : this.phase >= 3
            ? 82
            : this.phase === 2
              ? 22
              : Math.min(60, this.player.meters);
      const sprintMult = this.graphicsSettings.autoSprint ? 1.16 : 1.0;
      const moveSpeed = (28 + effMeters * 0.72) * furyBoost * dashBoost * relicSpeed * adminSpeed * mpSpeedMult * gravSpeedMult * sprintMult;

      if (this.cameraMode === 'first_person' && this.touchMove.aimActive) {
        const zoomLookMult = Math.max(
          0.18,
          this.camera.fov / Math.max(20, this.graphicsSettings.firstPersonFov),
        );
        this.camYaw -= this.touchMove.aimDx * dt * 2.2 * zoomLookMult;
        this.fpPitch = Math.max(
          -0.85,
          Math.min(0.85, this.fpPitch - this.touchMove.aimDy * dt * 1.45 * zoomLookMult),
        );
      }

      if (this.kratosRunicDashTimer > 0) {
        const dashSpd = moveSpeed * 2.4 + 48;
        this.player.vx = Math.sin(this.kratosRunicDashAngle) * dashSpd;
        this.player.vz = Math.cos(this.kratosRunicDashAngle) * dashSpd;
        this.player.facingAngle = this.kratosRunicDashAngle;
        this.player.walkCycle += dt * 26;
      } else if (isSurging) {
        const surgeSpd = moveSpeed * 2.8 + 42;
        this.player.vx = Math.sin(sk.surge.angle) * surgeSpd;
        this.player.vz = Math.cos(sk.surge.angle) * surgeSpd;
        this.player.facingAngle = sk.surge.angle;
        this.player.walkCycle += dt * 24;
        this.player.biteTimer = 0.14;
      } else {
        let mx = 0;
        let mz = 0;
        const kb = this.getKeybinds();
        if (this.keys[kb.moveUp] || this.keys['ArrowUp']) mz -= 1;
        if (this.keys[kb.moveDown] || this.keys['ArrowDown']) mz += 1;
        if (this.keys[kb.moveLeft] || this.keys['ArrowLeft']) mx -= 1;
        if (this.keys[kb.moveRight] || this.keys['ArrowRight']) mx += 1;

        if (this.touchMove.active) {
          mx = this.touchMove.dx;
          mz = this.touchMove.dy;
        }

        const moveYaw = this.getEffectiveMovementYaw();
        const cosY = Math.cos(moveYaw);
        const sinY = Math.sin(moveYaw);
        const rmx = mx * cosY + mz * sinY;
        const rmz = -mx * sinY + mz * cosY;

        const len = Math.hypot(rmx, rmz);
        if (len > 0.05) {
          const nx = rmx / Math.max(1, len);
          const nz = rmz / Math.max(1, len);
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
      if (this.isWeaponsUnlocked() && (this.pointerDown || this.touchMove.firing)) {
        this.firePlayerWeapon();
      }

      this.player.x += this.player.vx * dt;
      this.player.z += this.player.vz * dt;

      // Vertical jump physics (real gravity + ground/roof landing)
      const grav = lowGrav ? 18 : 48;
      const floorY = this.getBuildingFloorHeightAt(this.player.x, this.player.z, this.player.y, pRadius * 0.55);
      if (this.player.grounded && this.player.y > floorY + 0.15) {
        this.player.grounded = false;
      }
      if (!this.player.grounded || this.player.vy !== 0) {
        this.player.vy -= grav * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y <= floorY) {
          if (this.player.vy < -14) {
            this.sound.playLand(Math.min(1.5, Math.abs(this.player.vy) / 22));
            this.createParticles(this.player.x, floorY + 0.25, this.player.z, 0x94a3b8, 7, 10);
          }
          this.player.y = floorY;
          this.player.vy = 0;
          this.player.grounded = true;
        }
      } else if (floorY > this.player.y) {
        this.player.y = floorY;
      }

      if (this.gameMode === 'solo' && this.phase >= 3) {
        for (const b of this.buildings) {
          if (b.demolished) continue;
          if (this.player.y >= b.h - 0.85) continue;
          if (Math.hypot(this.player.x - b.x, this.player.z - b.z) < pRadius + b.trunkRadius) {
            this.demolishBuilding(b);
          }
        }
      } else if (this.gameMode === 'multiplayer' || this.phase === 2 || this.player.meters < 6.5) {
        this.resolveBuildingCollision(this.player, pRadius * 0.65, this.player.y);
      }

      this.player.x = Math.max(-HALF_WORLD + pRadius, Math.min(HALF_WORLD - pRadius, this.player.x));
      this.player.z = Math.max(-HALF_WORLD + pRadius, Math.min(HALF_WORLD - pRadius, this.player.z));

      // Animate Papa-Pau 3D Rig
      const hoverY = this.player.y + (lowGrav && this.player.grounded ? 0.65 + Math.abs(Math.sin(this.elapsed * 3.5)) * 1.15 : 0);
      this.playerRig.group.position.set(this.player.x, hoverY, this.player.z);
      const armedNow = this.isWeaponsUnlocked();
      const displayRot = armedNow ? this.player.aimAngle : this.player.facingAngle;
      this.playerRig.group.rotation.y =
        displayRot + (this.kratosRunicSpinTimer > 0 ? this.kratosRunicSpinTimer * 28 : 0);
      this.stepKratosRunics(dt);

      const movingMag = Math.min(1, Math.hypot(this.player.vx, this.player.vz) / 14);
      const swing = this.player.grounded ? Math.sin(this.player.walkCycle) * 0.65 * movingMag : 0.25;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      const isKratosSwing = armedNow && this.isKratosActive() && this.player.kratosSwingTimer > 0;
      if (isKratosSwing) {
        const swingP = 1 - this.player.kratosSwingTimer / Math.max(0.08, this.player.kratosSwingDuration);
        const dir = this.player.kratosSwingCombo % 2 === 0 ? 1 : -1;
        const arcWave = Math.sin(swingP * Math.PI);
        if (this.player.kratosWeapon === 'draupnir_spear') {
          this.playerRig.rightArm.rotation.set(-1.35 - arcWave * 0.45, 0, 0);
          this.playerRig.leftArm.rotation.set(-swing * 0.7, 0, 0);
        } else if (this.player.kratosWeapon === 'blades_of_chaos') {
          this.playerRig.rightArm.rotation.set(-1.05 - arcWave * 0.85, (swingP - 0.5) * 1.6 * dir, -0.35 * dir);
          this.playerRig.leftArm.rotation.set(-1.05 - arcWave * 0.85, -(swingP - 0.5) * 1.6 * dir, 0.35 * dir);
        } else {
          this.playerRig.rightArm.rotation.set(-1.15 - arcWave * 1.05, (swingP - 0.5) * 1.35 * dir, -0.45 * dir);
          this.playerRig.leftArm.rotation.set(-swing * 0.7, 0, 0);
        }
      } else {
        this.playerRig.leftArm.rotation.set(
          armedNow && this.isKratosActive() && this.player.kratosWeapon === 'blades_of_chaos'
            ? -0.95
            : -swing * 0.7,
          0,
          0,
        );
        this.playerRig.rightArm.rotation.set(armedNow ? -1.15 : swing * 0.7, 0, 0);
      }
      this.playerRig.jaw.rotation.x = this.playerRig.skinControls.monsterMawGroup.visible
        ? this.player.biteTimer > 0
          ? 0.68
          : 0.14 + Math.sin(this.elapsed * 3) * 0.05
        : 0;
      if (this.playerRig.stormHaloGroup.visible) {
        this.playerRig.stormHaloGroup.rotation.z += dt * 1.1;
      }
      if (this.playerRig.skinControls.propSeraphRingsGroup.visible) {
        this.playerRig.skinControls.propSeraphRingsGroup.rotation.y += dt * 0.9;
      }

      if (armedNow && !this.isKratosActive() && WEAPONS[this.player.weaponIndex]?.spinBarrels) {
        const spinGroup = this.playerRig.weaponSpinGroups.get(this.player.weaponIndex);
        if (spinGroup) {
          const firing = this.pointerDown || this.touchMove.firing;
          const isAdminGun = Boolean(WEAPONS[this.player.weaponIndex]?.adminOnly);
          spinGroup.rotation.z += dt * (firing ? (isAdminGun ? 48 : 28) : isAdminGun ? 8 : 3.5);
        }
      }

      const furyOnLocal =
        sk.fury.active > 0 ||
        sk.overdrive.active > 0 ||
        sk.eclipse.active > 0 ||
        this.player.kratosRunics.r4.active > 0;
      const scLocal = this.playerRig.skinControls;
      this.playerRig.furyAura.visible = furyOnLocal;
      if ((this.gameMode === 'solo' && this.soloInvisibleTimer > 0) || (this.gameMode === 'multiplayer' && this.netInvisibleTimer > 0)) {
        _tmpColor.setHex(scLocal.baseSkinHex).lerp(_furyTint.setHex(0x22d3ee), 0.55);
        scLocal.skinMat.color.copy(_tmpColor);
        scLocal.eyeMat.emissive.setHex(0x67e8f9);
      } else if (furyOnLocal) {
        this.playerRig.furyAura.rotation.z = this.elapsed * 3;
        const tintHex = sk.overdrive.active > 0 ? 0xa855f7 : sk.eclipse.active > 0 ? 0x6b21a8 : 0xef4444;
        _tmpColor.setHex(scLocal.baseSkinHex).lerp(_furyTint.setHex(tintHex), 0.42);
        scLocal.skinMat.color.copy(_tmpColor);
        scLocal.eyeMat.emissive.setHex(sk.overdrive.active > 0 ? 0x22d3ee : 0xf87171);
      } else {
        scLocal.skinMat.color.setHex(scLocal.baseSkinHex);
        scLocal.eyeMat.color.setHex(scLocal.baseEyeColorHex);
        scLocal.eyeMat.emissive.setHex(scLocal.baseEyeEmissiveHex);
      }
      this.playerRig.shieldMesh.visible = sk.energyShield.active > 0;
      if (sk.energyShield.active > 0) {
        this.playerRig.shieldMesh.rotation.y = this.elapsed * 1.8;
      }
    }

    const pRadius = this.getPlayerRadius();
    const isSurging = this.netAlive && sk.surge.active > 0;
    const furyOn = this.netAlive && (sk.fury.active > 0 || sk.eclipse.active > 0);
    const enemyDt = this.gameMode === 'solo' && this.soloTimeSlowTimer > 0 ? dt * 0.25 : dt;

    // Animate & collide Remote Multiplayer Papa-Paus (Open Arena, no phases)
    if (this.gameMode === 'multiplayer') {
      const nowMs = performance.now();
      for (const rp of this.remotePlayers.values()) {
        if (!rp.state.alive) {
          rp.rig.group.visible = false;
          continue;
        }
        rp.rig.group.visible = true;
        rp.x = THREE.MathUtils.damp(rp.x, rp.state.x, 12, dt);
        rp.y = THREE.MathUtils.damp(rp.y, rp.state.y ?? 0, 14, dt);
        rp.z = THREE.MathUtils.damp(rp.z, rp.state.z, 12, dt);
        const targetRot = rp.state.aimAngle;
        let rotDiff = targetRot - rp.rotY;
        while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
        while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
        rp.rotY += rotDiff * Math.min(1, dt * 14);

        const rHoverY = rp.y + (this.netLowGravity && rp.y < 0.05 ? 0.65 + Math.abs(Math.sin(this.elapsed * 3.5 + rp.walkCycle)) * 1.15 : 0);
        rp.rig.group.position.set(rp.x, rHoverY, rp.z);
        rp.rig.group.rotation.y = rp.rotY;
        const sc = this.getPlayerVisualScaleFor(1, rp.state.meters);
        rp.rig.group.scale.setScalar(sc);

        rp.walkCycle += dt * (11 * rp.state.walkSpeed);
        const swing = rp.y > 0.2 ? 0.25 : Math.sin(rp.walkCycle) * 0.65 * rp.state.walkSpeed;
        rp.rig.leftLeg.rotation.x = swing;
        rp.rig.rightLeg.rotation.x = -swing;
        const remoteIsKratos = Boolean(rp.state.isOwner) && isKratosSkin(rp.skinId);
        rp.rig.leftArm.rotation.x =
          remoteIsKratos && rp.state.kratosWeapon === 'blades_of_chaos' ? -0.95 : -swing * 0.7;
        rp.rig.rightArm.rotation.x = -1.15;
        rp.rig.jaw.rotation.x = rp.rig.skinControls.monsterMawGroup.visible
          ? rp.state.biteTimer > 0
            ? 0.68
            : 0.14 + Math.sin(this.elapsed * 3) * 0.05
          : 0;
        if (rp.rig.stormHaloGroup.visible) {
          rp.rig.stormHaloGroup.rotation.z += dt * 1.1;
        }
        if (rp.rig.skinControls.propSeraphRingsGroup.visible) {
          rp.rig.skinControls.propSeraphRingsGroup.rotation.y += dt * 0.9;
        }

        rp.rig.weaponMount.visible = true;
        if (remoteIsKratos && rp.state.kratosWeapon) {
          syncRigKratosWeapon(rp.rig, rp.state.kratosWeapon, rp.state.kratosLevel ?? 1);
        } else {
          syncRigWeaponVisual(rp.rig, rp.state.weaponIndex, Boolean(rp.state.isOwner));
          if (WEAPONS[rp.state.weaponIndex]?.spinBarrels) {
            const rSpin = rp.rig.weaponSpinGroups.get(rp.state.weaponIndex);
            if (rSpin) {
              rSpin.rotation.z += dt * (WEAPONS[rp.state.weaponIndex]?.adminOnly ? 36 : 20);
            }
          }
        }
        const rsc = rp.rig.skinControls;
        rp.rig.furyAura.visible = rp.state.furyActive;
        if (rp.state.frozen) {
          _tmpColor.setHex(rsc.baseSkinHex).lerp(_furyTint.setHex(0x38bdf8), 0.6);
          rsc.skinMat.color.copy(_tmpColor);
          rsc.eyeMat.emissive.setHex(0x67e8f9);
        } else if (rp.state.furyActive) {
          rp.rig.furyAura.rotation.z = this.elapsed * 3;
          _tmpColor.setHex(rsc.baseSkinHex).lerp(_furyTint.setHex(0xef4444), 0.42);
          rsc.skinMat.color.copy(_tmpColor);
          rsc.eyeMat.emissive.setHex(0xf87171);
        } else {
          rsc.skinMat.color.setHex(rsc.baseSkinHex);
          rsc.eyeMat.color.setHex(rsc.baseEyeColorHex);
          rsc.eyeMat.emissive.setHex(rsc.baseEyeEmissiveHex);
        }
        rp.rig.shieldMesh.visible = rp.state.shieldActive;
        if (rp.state.shieldActive) rp.rig.shieldMesh.rotation.y = this.elapsed * 1.8;

        // PvP Chomp / Contact combat
        if (this.netAlive) {
          const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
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
    this.vortexRingMesh.visible = sk.vortex.active > 0 || sk.magnet.active > 0;
    if (this.vortexRingMesh.visible) {
      this.vortexRingMesh.position.set(this.player.x, 0.15, this.player.z);
      const vr = (pRadius * 2.5 + 14) / 16;
      this.vortexRingMesh.scale.setScalar(vr);
      this.vortexRingMesh.rotation.z = -this.elapsed * 4.5;
      (this.vortexRingMesh.material as THREE.MeshBasicMaterial).color.setHex(
        sk.magnet.active > 0 ? 0xa78bfa : 0x34d399,
      );
    }

    this.screamRingMesh.visible = sk.scream.waveRadius > 0;
    if (sk.scream.waveRadius > 0) {
      this.screamRingMesh.position.set(this.player.x, 0.3, this.player.z);
      this.screamRingMesh.scale.setScalar(sk.scream.waveRadius);
    }

    this.quakeRingMesh.visible = sk.quake.waveRadius > 0;
    if (sk.quake.waveRadius > 0) {
      this.quakeRingMesh.position.set(this.player.x, 0.3, this.player.z);
      this.quakeRingMesh.scale.setScalar(sk.quake.waveRadius);
    }

    this.empRingMesh.visible = sk.emp.waveRadius > 0;
    if (sk.emp.waveRadius > 0) {
      this.empRingMesh.position.set(this.player.x, 0.35, this.player.z);
      this.empRingMesh.scale.setScalar(sk.emp.waveRadius);
    }

    const thornsOrRoar = Math.max(sk.thorns.waveRadius, sk.colossusRoar.waveRadius);
    this.thornsRingMesh.visible = thornsOrRoar > 0;
    if (thornsOrRoar > 0) {
      this.thornsRingMesh.position.set(this.player.x, 0.32, this.player.z);
      this.thornsRingMesh.scale.setScalar(thornsOrRoar);
      (this.thornsRingMesh.material as THREE.MeshBasicMaterial).color.setHex(
        sk.colossusRoar.waveRadius > 0 ? 0xfde047 : 0x84cc16,
      );
    }

    this.blackHoleMesh.visible = sk.blackHole.active > 0;
    if (sk.blackHole.active > 0) {
      this.blackHoleMesh.position.set(sk.blackHole.x, 3.2, sk.blackHole.z);
      this.blackHoleMesh.rotation.y = this.elapsed * 3.5;
    }

    this.supernovaRingMesh.visible = sk.supernova.waveRadius > 0;
    if (sk.supernova.waveRadius > 0) {
      this.supernovaRingMesh.position.set(this.player.x, 0.38, this.player.z);
      this.supernovaRingMesh.scale.setScalar(sk.supernova.waveRadius);
    }

    this.sentinelDroneGroup.visible = sk.sentinelDrones.active > 0;
    if (sk.sentinelDrones.active > 0) {
      this.sentinelDroneGroup.position.set(this.player.x, 0, this.player.z);
      this.sentinelDroneGroup.rotation.y = this.elapsed * 2.8;
    }

    // Animate Base / Cayo Perico radars, helicopter rotors & watchtower searchlights
    if (this.baseRotors.length > 0 || this.baseSpotlights.length > 0 || this.phase === 2 || this.phase === 4) {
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

    // Update Camera (GTA Distances, First-Person View & Fixed Perspectives)
    this.updatePlayCamera(dt, false);

    // Update Sponges / Prey (Phase 1, Multiplayer Open Arena, or Phase 3+ devour_swarm mode)
    const vortexActive = sk.vortex.active > 0 || sk.magnet.active > 0;
    const vortexRange = (pRadius * (sk.magnet.active > 0 ? 5.0 : 3.5) + 16) * (this.gameMode === 'solo' ? this.soloMagnetMult : 1.0);
    const surgeRange = pRadius * 2.5 + 12;
    const isSwarmMode = this.gameMode === 'solo' && this.phase >= 3 && PHASE_META[this.phase].objectiveMode === 'devour_swarm';
    const biteReachMult = (this.gameMode === 'solo' && this.soloGiantBite ? 3.0 : 1.2) * (this.gameMode === 'solo' ? this.soloBiteReachMult : 1.0);

    if (this.gameMode === 'multiplayer' || this.phase === 1 || isSwarmMode) {
      for (let i = this.sponges.length - 1; i >= 0; i--) {
        const s = this.sponges[i];
        const dx = this.player.x - s.x;
        const dz = this.player.z - s.z;
        const dist = Math.hypot(dx, dz);
        s.animPhase += dt * (isSwarmMode ? 12 : 10);

        if (isSurging && dist < surgeRange && dist > 0.1) {
          s.panicked = true;
          s.vx = (dx / dist) * 90;
          s.vz = (dz / dist) * 90;
        } else if (vortexActive && dist < vortexRange && dist > 0.1) {
          s.panicked = true;
          s.vx = (dx / dist) * (sk.magnet.active > 0 ? 64 : 52);
          s.vz = (dz / dist) * (sk.magnet.active > 0 ? 64 : 52);
        } else if (isSwarmMode && dist < 130 && dist > 0.1) {
          // Aggressive swarm converges on the giant player
          s.panicked = true;
          const rushSpd = s.kind === 'wolf' ? 26 : 21;
          s.vx = (dx / dist) * rushSpd;
          s.vz = (dz / dist) * rushSpd;
        } else if (!isSwarmMode && dist < pRadius * 2.6 + 12 && dist > 0.1) {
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
            const wanderSpd = isSwarmMode ? 16 : s.kind === 'wolf' ? 10.5 : 6.5;
            s.vx = Math.cos(ang) * wanderSpd;
            s.vz = Math.sin(ang) * wanderSpd;
          }
        }

        s.x += s.vx * dt;
        s.z += s.vz * dt;
        this.resolveBuildingCollision(s, s.radius);
        s.x = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, s.x));
        s.z = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, s.z));

        const hopH = (s.kind === 'mushroom_imp' ? 0.78 : 0.45) * (isSwarmMode ? 2.1 : 1);
        s.mesh.position.set(s.x, Math.abs(Math.sin(s.animPhase)) * hopH, s.z);
        if (Math.hypot(s.vx, s.vz) > 0.5) {
          s.mesh.rotation.y = Math.atan2(s.vx, s.vz);
        }

        if (this.netAlive && dist < pRadius * biteReachMult + s.radius * 0.85) {
          if (isSurging) sk.surge.swallowed++;
          this.sound.playEat(this.player.meters);
          const fxColor = s.kind === 'mushroom_imp' ? 0xa855f7 : s.kind === 'wolf' ? 0xf59e0b : 0xfacc15;
          this.createParticles(s.x, isSwarmMode ? 3.5 : 1.5, s.z, fxColor, isSwarmMode ? 15 : 9, isSwarmMode ? 20 : 15);
          this.actorsGroup.remove(s.mesh);
          this.sponges.splice(i, 1);
          if (isSwarmMode) {
            this.player.kills++;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
            this.furyMultiplier = Number((this.furyMultiplier + 0.08).toFixed(2));
            this.addFloatingText(s.x, 7.5, s.z, 'ENXAME DEVORADO! +3 HP', '#34d399');
            this.advancePhaseObjective(1);
          } else if (s.kind === 'mushroom_imp') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
            this.growMonster(0.22, '+0.22m +HP');
          } else if (s.kind === 'wolf') {
            this.growMonster(0.26, '+0.26m');
          } else {
            this.growMonster(0.16, '+0.16m');
          }
        }
      }
      const baseSpongeCap = isSwarmMode
        ? this.isTouchDevice
          ? 32
          : 42
        : this.gameMode === 'multiplayer'
          ? this.isTouchDevice
            ? 36
            : 48
          : this.isTouchDevice
            ? 68
            : 92;
      const spongeCap = this.potatoMode ? Math.round(baseSpongeCap * 0.52) : baseSpongeCap;
      if (this.sponges.length < spongeCap && Math.random() < (isSwarmMode ? 0.38 : 0.35)) {
        this.spawnSponge(isSwarmMode);
      }
    }

    // Animate Global Thematic 3D Props, Fireworks & Ambient Particles
    this.stepThematicAnimationsAndParticles(dt, this.player.x, this.player.z);

    // Update Boss (Server-synced in MP; Local simulation in Solo)
    if (this.boss && (this.gameMode === 'multiplayer' || this.freezeEnemiesTimer <= 0)) {
      const b = this.boss;
      if (b.hitFlash > 0) {
        b.hitFlash -= enemyDt;
        const flashing = b.hitFlash > 0;
        if (b.rig) {
          const c = b.rig.skinControls;
          const flashHex = flashing ? 0xef4444 : 0x000000;
          const flashInt = flashing ? 0.55 : 0;
          for (const mat of [c.skinMat, c.suitMat, c.armorMat, c.hatMat]) {
            mat.emissive.setHex(flashHex);
            mat.emissiveIntensity = flashInt;
          }
        } else {
          b.flashMat.color.setHex(flashing ? 0xffffff : b.baseColorHex);
        }
      }
      b.animPhase += enemyDt * 5;
      if (b.rig) {
        b.rig.leftLeg.rotation.x = Math.sin(b.animPhase) * 0.55;
        b.rig.rightLeg.rotation.x = -Math.sin(b.animPhase) * 0.55;
        b.rig.leftArm.rotation.x = -Math.sin(b.animPhase) * 0.4;
        b.rig.rightArm.rotation.x = Math.sin(b.animPhase) * 0.4;
        b.rig.jaw.rotation.x = b.rig.skinControls.monsterMawGroup.visible
          ? 0.14 + Math.sin(b.animPhase * 1.4) * 0.14
          : 0;
        if (b.rig.skinControls.propSeraphRingsGroup.visible) {
          b.rig.skinControls.propSeraphRingsGroup.rotation.y += enemyDt * 1.1;
        }
        if (b.rig.skinControls.wingsGroup.visible) {
          b.rig.skinControls.wingsGroup.rotation.x = Math.sin(b.animPhase * 1.5) * 0.12;
        }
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
      if (b.coreMesh) {
        b.coreMesh.rotation.y = this.elapsed * 3.2;
      }
      if (b.haloGroup && b.haloGroup.visible) {
        b.haloGroup.rotation.z = -this.elapsed * 1.9;
      }

      if (this.gameMode === 'multiplayer') {
        const tx = typeof b.netTargetX === 'number' ? b.netTargetX : b.x;
        const tz = typeof b.netTargetZ === 'number' ? b.netTargetZ : b.z;
        b.x = THREE.MathUtils.damp(b.x, tx, 11, dt);
        b.z = THREE.MathUtils.damp(b.z, tz, 11, dt);
        b.mesh.position.set(b.x, 0, b.z);
        if (typeof b.netTargetRot === 'number') {
          let rdiff = b.netTargetRot - b.mesh.rotation.y;
          while (rdiff > Math.PI) rdiff -= Math.PI * 2;
          while (rdiff < -Math.PI) rdiff += Math.PI * 2;
          b.mesh.rotation.y += rdiff * Math.min(1, dt * 12);
        }
        const bdist = Math.hypot(this.player.x - b.x, this.player.z - b.z);
        if (this.netAlive && bdist < pRadius + b.radius * 0.85) {
          const isAttacking = isSurging || furyOn || this.player.dashTimer > 0;
          if (isAttacking && b.hitFlash <= 0) {
            const dmg = isSurging ? 380 : furyOn ? 260 : 180;
            this.damageBoss(dmg);
          }
        }
      } else {
        b.attackTimer -= enemyDt;

        const bdx = this.player.x - b.x;
        const bdz = this.player.z - b.z;
        const bdist = Math.hypot(bdx, bdz);

        if (bdist > 0.1) {
          const spdMult = b.chargeTimer > 0 ? 2.1 : 1.0;
          if (b.chargeTimer > 0) b.chargeTimer -= enemyDt;
          b.vx = (bdx / bdist) * b.speed * spdMult;
          b.vz = (bdz / bdist) * b.speed * spdMult;
        }

        b.x = Math.max(-HALF_WORLD + b.radius, Math.min(HALF_WORLD - b.radius, b.x + b.vx * enemyDt));
        b.z = Math.max(-HALF_WORLD + b.radius, Math.min(HALF_WORLD - b.radius, b.z + b.vz * enemyDt));
        b.mesh.position.set(b.x, 0, b.z);
        if (bdist > 0.1) {
          b.mesh.rotation.y = Math.atan2(bdx, bdz);
        }

        if (b.attackTimer <= 0 && bdist > 0.1 && !(this.gameMode === 'solo' && this.soloInvisibleTimer > 0)) {
          const isFinal = b.tier === 'p2_boss2' || b.tier === 'p5_boss' || b.tier === 'p6_boss' || this.phase >= 7;
          b.attackTimer = b.tier === 'p20_boss' ? 0.95 : b.tier === 'p6_boss' || this.phase >= 7 ? 1.15 : isFinal ? 1.5 : 2.05;
          b.chargeTimer = isFinal ? 0.85 : 0.65;
          const baseAng = Math.atan2(bdx, bdz);
          const spreadCount = b.tier === 'p20_boss' ? 6 : b.tier === 'p6_boss' || this.phase >= 7 ? 5 : isFinal ? 4 : 2;
          const shotColor =
            b.bossKind === 'zeus'
              ? 0xfef08a
              : b.bossKind === 'el_rubio'
                ? 0xfacc15
                : b.bossKind === 'kaiju'
                  ? 0x38bdf8
                  : b.bossKind === 'forest_alpha'
                    ? 0x34d399
                    : b.tier === 'p6_boss'
                      ? 0x22d3ee
                      : b.tier === 'p5_boss'
                        ? 0xf97316
                        : isFinal
                          ? 0xef4444
                          : 0xf97316;
          for (let sp = -spreadCount; sp <= spreadCount; sp++) {
            const shotAng = baseAng + sp * 0.19;
            const shotSpd = b.tier === 'p6_boss' || this.phase >= 7 ? 48 : isFinal ? 42 : 36;
            this.spawnProjectile(
              this.enemyBullets,
              b.x + Math.sin(shotAng) * b.radius * 0.85,
              3.0,
              b.z + Math.cos(shotAng) * b.radius * 0.85,
              Math.sin(shotAng) * shotSpd,
              0,
              Math.cos(shotAng) * shotSpd,
              isFinal ? 20 : 16,
              shotColor,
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
          } else if (!isAttacking && this.player.invulnTimer <= 0 && !(this.gameMode === 'solo' && this.soloInvisibleTimer > 0)) {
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
    }

    // Update Hunters (paused while frozen)
    const armedAi = this.gameMode === 'solo' && this.phase >= 2;
    if (this.freezeEnemiesTimer <= 0) {
      const playerInvisible = this.gameMode === 'solo' && this.soloInvisibleTimer > 0;
      for (let i = this.hunters.length - 1; i >= 0; i--) {
        const h = this.hunters[i];
        if (h.hitFlash > 0) {
          h.hitFlash -= enemyDt;
          h.bodyMat.color.setHex(h.hitFlash > 0 ? 0xffffff : h.baseColorHex);
        }
        if (h.rotorGroup) {
          h.rotorGroup.rotation.y += enemyDt * 22;
        }

        const dx = this.player.x - h.x;
        const dz = this.player.z - h.z;
        const dist = Math.hypot(dx, dz);

        const reqSize = h.type === 'lumberjack' ? 5.2 : h.type === 'executive' ? 4.5 : 3.2;
        const canBeEaten = (this.gameMode === 'multiplayer' || this.phase === 1) && (this.player.meters >= reqSize || furyOn || isSurging);
        const isMelee = h.type === 'ranger_dog' || h.type === 'lumberjack' || h.type === 'riot_shield';

        if (h.stunTimer > 0) {
          h.stunTimer -= enemyDt;
          h.x += h.vx * enemyDt;
          h.z += h.vz * enemyDt;
        } else if (playerInvisible) {
          h.vx *= 0.9;
          h.vz *= 0.9;
          h.x += h.vx * enemyDt;
          h.z += h.vz * enemyDt;
        } else if (isMelee) {
          if (dist > 0.1) {
            h.vx = (dx / dist) * h.speed;
            h.vz = (dz / dist) * h.speed;
          }
          h.x += h.vx * enemyDt;
          h.z += h.vz * enemyDt;
        } else if (armedAi) {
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
          h.x += h.vx * enemyDt;
          h.z += h.vz * enemyDt;
        } else {
          if (dist > 14 && dist > 0.1) {
            h.vx = (dx / dist) * h.speed;
            h.vz = (dz / dist) * h.speed;
          } else {
            h.vx *= 0.85;
            h.vz *= 0.85;
          }
          h.x += h.vx * enemyDt;
          h.z += h.vz * enemyDt;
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
        if (!playerInvisible && h.type !== 'ranger_dog' && h.type !== 'lumberjack' && h.stunTimer <= 0 && dist < maxShotRange && dist > 0.1) {
          h.shootTimer -= enemyDt;
          const shooterEyeY = h.type === 'drone' ? 3.0 : 1.9;
          if (h.shootTimer <= 0 && this.hasLineOfSightToPlayer(h.x, shooterEyeY, h.z)) {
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

        const hunterEatDist = (this.gameMode === 'solo' && this.soloGiantBite ? pRadius * 2.8 : pRadius) + h.radius * 0.8;
        if (this.netAlive && dist < hunterEatDist) {
          if (canBeEaten) {
            if (isSurging) sk.surge.swallowed++;
            this.sound.playEat(this.player.meters);
            this.createParticles(h.x, 1.5, h.z, 0xef4444, 14, 18);
            this.actorsGroup.remove(h.mesh);
            this.hunters.splice(i, 1);
            const gain = h.type === 'lumberjack' ? 0.65 : h.type === 'executive' ? 0.55 : h.type === 'ranger_dog' ? 0.35 : 0.4;
            this.growMonster(gain, `+${gain.toFixed(2)}m`);
          } else if (armedAi && (isSurging || furyOn || this.player.dashTimer > 0)) {
            this.registerPhase2Kill(h, i);
          } else if (!playerInvisible && this.player.invulnTimer <= 0 && sk.energyShield.active <= 0) {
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
    }

    const modeP3Plus = this.gameMode === 'solo' && this.phase >= 3 ? PHASE_META[this.phase].objectiveMode : null;
    const isMpCap = this.gameMode === 'multiplayer';
    const baseTargetHunters =
      isMpCap
        ? 8
        : this.phase === 1
          ? 22
          : this.phase === 2
            ? 26
            : modeP3Plus === 'survival_waves'
              ? 22
              : modeP3Plus === 'hunt_fleet'
                ? 12
                : modeP3Plus === 'devour_swarm'
                  ? 8
                  : modeP3Plus === 'boss_rush'
                    ? 6
                    : 0;
    const targetHunters =
      this.potatoMode && baseTargetHunters > 0
        ? Math.max(4, Math.round(baseTargetHunters * 0.55))
        : baseTargetHunters;
    if (targetHunters > 0 && this.hunters.length < targetHunters && Math.random() < (armedAi ? 0.12 : 0.065)) {
      this.spawnHunter(armedAi);
    }

    // Update Phase 3+ Vehicles (Solo only, paused while frozen)
    if (this.gameMode === 'solo' && this.phase >= 3 && this.freezeEnemiesTimer <= 0) {
      for (let i = this.vehicles.length - 1; i >= 0; i--) {
        const v = this.vehicles[i];
        if (v.hitFlash > 0) {
          v.hitFlash -= enemyDt;
          v.bodyMat.color.setHex(v.hitFlash > 0 ? 0xffffff : v.baseColorHex);
        }
        if (v.rotor) {
          v.rotor.rotation.y += enemyDt * 18;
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

        v.x = Math.max(-HALF_WORLD + 5, Math.min(HALF_WORLD - 5, v.x + v.vx * enemyDt));
        v.z = Math.max(-HALF_WORLD + 5, Math.min(HALF_WORLD - 5, v.z + v.vz * enemyDt));
        const posY =
          v.type === 'jet'
            ? 14 + Math.sin(this.elapsed * 3 + i) * 0.8
            : v.type === 'attack_heli'
              ? 11 + Math.sin(this.elapsed * 4 + i) * 0.6
              : 0;
        v.mesh.position.set(v.x, posY, v.z);
        v.mesh.rotation.y = v.angle;

        v.shootTimer -= enemyDt;
        if (v.shootTimer <= 0 && dist < 115 && dist > 0.1 && !(this.gameMode === 'solo' && this.soloInvisibleTimer > 0)) {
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
              v.type === 'jet' ? 12 : 2.2,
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
      const baseTargetVehicles =
        modeP3Plus === 'hunt_fleet'
          ? isMpCap ? 14 : 24
          : modeP3Plus === 'survival_waves'
            ? isMpCap ? 9 : 15
            : modeP3Plus === 'boss_rush'
              ? isMpCap ? 4 : 8
              : modeP3Plus === 'devour_swarm'
                ? isMpCap ? 4 : 6
                : 18;
      const targetVehicles = this.potatoMode
        ? Math.max(3, Math.round(baseTargetVehicles * 0.55))
        : baseTargetVehicles;
      if (this.vehicles.length < targetVehicles && Math.random() < 0.095) this.spawnCityVehicle();
    }

    // Update Player Bullets
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const pb = this.playerBullets[i];

      if (pb.homing) {
        let bestX: number | null = null;
        let bestY = 2.2;
        let bestZ: number | null = null;
        let bestScore = Infinity;
        const speedMag = Math.hypot(pb.vx, pb.vy, pb.vz) || 1;
        const curDx = pb.vx / speedMag;
        const curDy = pb.vy / speedMag;
        const curDz = pb.vz / speedMag;

        const considerHoming = (tx: number, ty: number, tz: number, weight = 1.0) => {
          const d = Math.hypot(tx - pb.x, ty - pb.y, tz - pb.z);
          if (d > 190 || d < 0.2) return;
          const dot = ((tx - pb.x) * curDx + (ty - pb.y) * curDy + (tz - pb.z) * curDz) / d;
          const anglePenalty = (1 - Math.max(-0.5, dot)) * 35;
          const score = (d + anglePenalty) * weight;
          if (score < bestScore) {
            bestScore = score;
            bestX = tx;
            bestY = ty;
            bestZ = tz;
          }
        };

        if (this.boss) {
          considerHoming(this.boss.x, Math.max(3.5, this.boss.radius * 0.65), this.boss.z, 0.85);
        }
        for (const h of this.hunters) {
          considerHoming(h.x, h.type === 'drone' ? 3.2 : 2.0, h.z, 1.0);
        }
        if (this.gameMode === 'solo' && this.phase >= 3) {
          for (const v of this.vehicles) {
            const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : 2.5;
            considerHoming(v.x, vy, v.z, v.type === 'jet' || v.type === 'attack_heli' ? 0.85 : 0.95);
          }
        }
        if (this.gameMode === 'multiplayer') {
          for (const rp of this.remotePlayers.values()) {
            if (!rp.state.alive) continue;
            considerHoming(rp.x, (rp.y || 0) + 2.2, rp.z, 0.95);
          }
        }

        if (bestX !== null && bestZ !== null) {
          const tdx = bestX - pb.x;
          const tdy = bestY - pb.y;
          const tdz = bestZ - pb.z;
          const tdLen = Math.hypot(tdx, tdy, tdz) || 1;
          const desiredDx = tdx / tdLen;
          const desiredDy = tdy / tdLen;
          const desiredDz = tdz / tdLen;
          const blend = Math.min(1, dt * 7.8);
          let nx = THREE.MathUtils.lerp(curDx, desiredDx, blend);
          let ny = THREE.MathUtils.lerp(curDy, desiredDy, blend);
          let nz = THREE.MathUtils.lerp(curDz, desiredDz, blend);
          const nLen = Math.hypot(nx, ny, nz) || 1;
          pb.vx = (nx / nLen) * speedMag;
          pb.vy = (ny / nLen) * speedMag;
          pb.vz = (nz / nLen) * speedMag;
          pb.mesh.lookAt(pb.x + pb.vx, pb.y + pb.vy, pb.z + pb.vz);
        }

        if (Math.random() < 0.75) {
          this.createParticles(pb.x, pb.y, pb.z, 0xe2e8f0, 1, 3, {
            gravity: -3,
            growRate: 1.8,
            baseScale: 0.75,
            upBoost: 0.5,
            minLife: 0.18,
            maxLife: 0.32,
          });
        }
      }

      const isTimedThrowable =
        pb.throwableKind === 'frag' ||
        pb.throwableKind === 'smoke' ||
        pb.throwableKind === 'emp' ||
        pb.throwableKind === 'cluster';
      const isNonImpactThrowable =
        isTimedThrowable || pb.throwableKind === 'sticky' || pb.throwableKind === 'mine';
      const isRestingTimed = isTimedThrowable && pb.y <= 0.27 && Math.abs(pb.vy) < 0.05;

      if (pb.gravity && pb.gravity > 0 && !isRestingTimed) {
        pb.vy -= pb.gravity * dt;
      }

      const prevX = pb.x;
      const prevY = pb.y;
      const prevZ = pb.z;
      pb.x += pb.vx * dt;
      pb.y += pb.vy * dt;
      pb.z += pb.vz * dt;
      const stepDist = Math.hypot(pb.x - prevX, pb.y - prevY, pb.z - prevZ);
      pb.distTraveled = (pb.distTraveled ?? 0) + stepDist;
      pb.life -= dt;
      pb.mesh.position.set(pb.x, pb.y, pb.z);

      if (pb.kratosWeapon === 'leviathan_axe') {
        pb.mesh.rotation.x += dt * 18;
        pb.mesh.rotation.y += dt * 9;
      } else if (pb.kratosWeapon === 'blades_of_chaos') {
        pb.mesh.rotation.z += dt * 22;
      } else if (pb.hitscanTracer || pb.kratosWeapon === 'draupnir_spear' || pb.kratosWeapon === 'blade_of_olympus') {
        pb.mesh.lookAt(pb.x + pb.vx, pb.y + pb.vy, pb.z + pb.vz);
      } else if (isTimedThrowable) {
        const spd = Math.hypot(pb.vx, pb.vy, pb.vz);
        if (spd > 1.2) {
          pb.mesh.rotation.x += dt * 9;
          pb.mesh.rotation.z += dt * 6;
        }
        if (pb.life < 0.65) {
          const pulse = 1 + 0.32 * Math.abs(Math.sin(pb.life * 24));
          pb.mesh.scale.setScalar(pb.radius * 1.6 * pulse);
        }
      }

      // Firework mid-air detonation after traveling airBurstDist meters
      if (pb.firework && pb.distTraveled >= (pb.airBurstDist ?? 24)) {
        this.triggerFireworkExplosion(pb.x, Math.max(2.5, pb.y), pb.z, pb.damage, true);
        this.fxGroup.remove(pb.mesh);
        (pb.mesh.material as THREE.Material).dispose();
        this.playerBullets.splice(i, 1);
        continue;
      }

      if (pb.hitscanTracer) {
        if (pb.life <= 0 || Math.abs(pb.x) > HALF_WORLD || Math.abs(pb.z) > HALF_WORLD) {
          this.fxGroup.remove(pb.mesh);
          (pb.mesh.material as THREE.Material).dispose();
          this.playerBullets.splice(i, 1);
        }
        continue;
      }

      if (stepDist > 0.001) {
        const segDx = (pb.x - prevX) / stepDist;
        const segDy = (pb.y - prevY) / stepDist;
        const segDz = (pb.z - prevZ) / stepDist;
        const wallHit = this.raycastBuildings(prevX, prevY, prevZ, segDx, segDy, segDz, stepDist, 0);
        if (wallHit) {
          if (isTimedThrowable || pb.throwableKind === 'mine' || (pb.bounceLeft && pb.bounceLeft > 0)) {
            if (!isTimedThrowable && pb.throwableKind !== 'mine' && pb.bounceLeft) {
              pb.bounceLeft -= 1;
            }
            const dotN = pb.vx * wallHit.nx + pb.vy * wallHit.ny + pb.vz * wallHit.nz;
            pb.vx = (pb.vx - 2 * dotN * wallHit.nx) * 0.58;
            pb.vy = (pb.vy - 2 * dotN * wallHit.ny) * 0.58;
            pb.vz = (pb.vz - 2 * dotN * wallHit.nz) * 0.58;
            pb.x = wallHit.hx + wallHit.nx * 0.32;
            pb.y = Math.max(0.28, wallHit.hy + wallHit.ny * 0.32);
            pb.z = wallHit.hz + wallHit.nz * 0.32;
            pb.mesh.position.set(pb.x, pb.y, pb.z);
            this.spawnWallImpactFx(wallHit.hx, wallHit.hy, wallHit.hz, wallHit.nx, wallHit.ny, wallHit.nz, true);
            continue;
          }
          const expCol = (pb.mesh.material as THREE.MeshBasicMaterial).color.getHex();
          this.spawnWallImpactFx(wallHit.hx, wallHit.hy, wallHit.hz, wallHit.nx, wallHit.ny, wallHit.nz, true);
          if (pb.throwableKind || pb.flamePool) {
            this.resolveThrowableImpact(
              pb,
              wallHit.hx + wallHit.nx * 0.35,
              Math.max(0.35, wallHit.hy),
              wallHit.hz + wallHit.nz * 0.35,
              true,
            );
          } else if (pb.explosive || pb.firework) {
            this.triggerExplosion(
              wallHit.hx + wallHit.nx * 0.35,
              Math.max(0.8, wallHit.hy),
              wallHit.hz + wallHit.nz * 0.35,
              pb.explosiveRadius ?? 14,
              pb.damage * 0.85,
              expCol,
              {
                emp: pb.emp,
                firework: pb.firework,
                frost: pb.kratosWeapon === 'leviathan_axe',
                olympus: pb.kratosWeapon === 'blade_of_olympus',
              },
            );
            this.damageBuildingFromImpact(wallHit.building, pb.damage, true);
          } else {
            this.damageBuildingFromImpact(wallHit.building, pb.damage, false);
          }
          this.fxGroup.remove(pb.mesh);
          (pb.mesh.material as THREE.Material).dispose();
          this.playerBullets.splice(i, 1);
          continue;
        }
      }

      if (pb.life <= 0 || Math.abs(pb.x) > HALF_WORLD || Math.abs(pb.z) > HALF_WORLD) {
        if (pb.firework) {
          this.triggerFireworkExplosion(pb.x, Math.max(2.5, pb.y), pb.z, pb.damage, true);
        } else if ((pb.throwableKind || pb.flamePool) && pb.life <= 0) {
          this.resolveThrowableImpact(pb, pb.x, Math.max(0.35, pb.y), pb.z, true);
        } else if (pb.explosive && pb.life <= 0 && !isNonImpactThrowable) {
          const expCol = (pb.mesh.material as THREE.MeshBasicMaterial).color.getHex();
          this.triggerExplosion(pb.x, Math.max(0.8, pb.y), pb.z, pb.explosiveRadius ?? 13, pb.damage * 0.75, expCol, {
            emp: pb.emp,
            frost: pb.kratosWeapon === 'leviathan_axe',
            olympus: pb.kratosWeapon === 'blade_of_olympus',
          });
        }
        this.fxGroup.remove(pb.mesh);
        (pb.mesh.material as THREE.Material).dispose();
        this.playerBullets.splice(i, 1);
        continue;
      }

      if (pb.y <= 0.25 && pb.vy <= 0) {
        if (isTimedThrowable) {
          if (Math.abs(pb.vy) > 4.2) {
            pb.y = 0.28;
            pb.vy = Math.abs(pb.vy) * 0.32;
            pb.vx *= 0.36;
            pb.vz *= 0.36;
            this.createParticles(pb.x, 0.35, pb.z, 0x94a3b8, 4, 8);
          } else {
            pb.y = 0.25;
            pb.vy = 0;
            const drag = Math.pow(0.03, dt);
            pb.vx *= drag;
            pb.vz *= drag;
          }
          pb.mesh.position.set(pb.x, pb.y, pb.z);
          continue;
        }
        if (pb.bounceLeft && pb.bounceLeft > 0) {
          pb.bounceLeft -= 1;
          pb.y = 0.28;
          pb.vy = Math.abs(pb.vy) * 0.45;
          pb.vx *= 0.68;
          pb.vz *= 0.68;
          this.createParticles(pb.x, 0.35, pb.z, 0x94a3b8, 4, 8);
          continue;
        }
        const expCol = (pb.mesh.material as THREE.MeshBasicMaterial).color.getHex();
        if (pb.throwableKind || pb.flamePool) {
          this.resolveThrowableImpact(pb, pb.x, 0.28, pb.z, true);
        } else if (pb.explosive) {
          this.triggerExplosion(pb.x, 0.5, pb.z, pb.explosiveRadius ?? 14, pb.damage * 0.85, expCol, {
            emp: pb.emp,
            firework: pb.firework,
            frost: pb.kratosWeapon === 'leviathan_axe',
            olympus: pb.kratosWeapon === 'blade_of_olympus',
          });
        } else {
          this.createParticles(pb.x, 0.25, pb.z, 0xfacc15, 5, 14);
        }
        this.fxGroup.remove(pb.mesh);
        (pb.mesh.material as THREE.Material).dispose();
        this.playerBullets.splice(i, 1);
        continue;
      }

      const deflectThrowableFromTarget = (tx: number, tz: number, hitR: number, targetKey: string) => {
        if (!pb.hitIds) pb.hitIds = new Set<number | string>();
        if (pb.hitIds.has(targetKey)) return;
        pb.hitIds.add(targetKey);
        const speed = Math.hypot(pb.vx, pb.vy, pb.vz);
        if (speed < 2.5) return;
        let nx = pb.x - tx;
        let nz = pb.z - tz;
        const nLen = Math.hypot(nx, nz) || 1;
        nx /= nLen;
        nz /= nLen;
        const vn = pb.vx * nx + pb.vz * nz;
        if (vn < 0) {
          pb.vx -= 1.55 * vn * nx;
          pb.vz -= 1.55 * vn * nz;
        }
        pb.vx *= 0.55;
        pb.vz *= 0.55;
        pb.vy = pb.throwableKind === 'mine' ? Math.min(pb.vy * 0.35, -3) : Math.max(pb.vy * 0.45, 2.2);
        pb.x = tx + nx * (hitR + 0.18);
        pb.z = tz + nz * (hitR + 0.18);
        pb.mesh.position.set(pb.x, pb.y, pb.z);
        this.createParticles(pb.x, Math.max(0.6, pb.y), pb.z, 0x94a3b8, 3, 6);
      };

      const triggerSpecialImpact = (
        ix: number,
        iy: number,
        iz: number,
        opts?: { skipHunterIdx?: number; directHitId?: string },
      ) => {
        const expCol = (pb.mesh.material as THREE.MeshBasicMaterial).color.getHex();
        if (pb.explosive || pb.firework) {
          this.triggerExplosion(
            ix,
            Math.max(1.0, iy),
            iz,
            pb.explosiveRadius ?? 14,
            pb.damage * 0.78,
            expCol,
            {
              emp: pb.emp,
              firework: pb.firework,
              frost: pb.kratosWeapon === 'leviathan_axe',
              olympus: pb.kratosWeapon === 'blade_of_olympus',
              skipHunterIdx: opts?.skipHunterIdx,
              directHitId: opts?.directHitId,
            },
          );
        }
        if (pb.emp && !pb.explosive) {
          this.createParticles(ix, iy, iz, 0x22d3ee, 14, 20);
          for (const other of this.hunters) {
            if (Math.hypot(ix - other.x, iz - other.z) < 16) {
              other.stunTimer = Math.max(other.stunTimer, 2.2);
            }
          }
        }
        if (pb.knockback && pb.knockback > 0) {
          const kb = pb.knockback;
          this.createParticles(ix, iy, iz, 0xa855f7, 16, 28);
          for (const other of this.hunters) {
            const dx = other.x - ix;
            const dz = other.z - iz;
            const d = Math.hypot(dx, dz);
            if (d < 18) {
              const safe = d || 0.1;
              other.vx = (dx / safe) * kb;
              other.vz = (dz / safe) * kb;
              other.stunTimer = Math.max(other.stunTimer, 0.75);
            }
          }
        }
      };

      let hit = false;
      for (let j = this.hunters.length - 1; j >= 0; j--) {
        const h = this.hunters[j];
        const hid = `h_${j}`;
        if (pb.pierce && pb.hitIds?.has(hid)) continue;
        if (pb.vy !== 0) {
          const maxHitY = h.type === 'drone' ? 28 : Math.max(9, h.radius * 3.5 + 3.5);
          if (pb.y < -1 || pb.y > maxHitY) continue;
        } else if (pb.y > 16 + pRadius && h.type !== 'drone') {
          continue;
        }
        const hitR = h.radius + pb.radius;
        if (distSqPointToSegment2D(h.x, h.z, prevX, prevZ, pb.x, pb.z) <= hitR * hitR) {
          if (pb.throwableKind === 'sticky') {
            this.spawnStickyBomb(
              pb.x,
              Math.max(0.55, pb.y),
              pb.z,
              pb.damage,
              pb.explosiveRadius ?? 12.5,
              this.netPlayerId || 'local',
              true,
              {
                hunter: h,
                offX: pb.x - h.x,
                offY: Math.max(0.55, pb.y),
                offZ: pb.z - h.z,
              },
            );
            hit = true;
            break;
          }
          if (isNonImpactThrowable) {
            deflectThrowableFromTarget(h.x, h.z, hitR, hid);
            continue;
          }
          if (pb.throwableKind === 'molotov') {
            this.resolveThrowableImpact(pb, h.x, Math.max(0.5, pb.y), h.z, true);
            hit = true;
            break;
          }

          if (pb.pierce) pb.hitIds?.add(hid);
          else hit = true;

          const shieldReduced = h.type === 'riot_shield' && !pb.explosive && !pb.pierce ? 0.45 : 1.0;
          h.hp -= pb.damage * shieldReduced;
          h.hitFlash = 0.1;
          if (this.gameMode === 'solo' && this.soloVampireMode) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
          }
          this.createParticles(
            h.x,
            Math.max(1.5, pb.y),
            h.z,
            pb.precisionShot ? 0x34d399 : shieldReduced < 1 ? 0x38bdf8 : 0xfacc15,
            pb.precisionShot ? 10 : 6,
            pb.precisionShot ? 18 : 12,
          );
          if (pb.precisionShot) {
            this.addFloatingText(h.x, 5.2, h.z, 'PRECISÃO!', '#34d399');
          }
          triggerSpecialImpact(h.x, pb.y, h.z, { skipHunterIdx: j });

          const killed = h.hp <= 0;
          this.triggerEnemyHitmarker(killed);
          if (killed) this.registerPhase2Kill(h, j);
          if (!pb.pierce) break;
        }
      }

      if (!hit && this.gameMode === 'solo' && this.phase >= 3) {
        for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
          const v = this.vehicles[vi];
          const vid = `v_${vi}`;
          if (pb.pierce && pb.hitIds?.has(vid)) continue;
          const vy = v.type === 'jet' ? 14 : v.type === 'attack_heli' ? 11 : 2.5;
          if (Math.abs(pb.y - vy) > (v.type === 'jet' || v.type === 'attack_heli' ? 7.5 : 8.5)) continue;
          const vHitR = v.radius + pb.radius + 1.0;
          if (distSqPointToSegment2D(v.x, v.z, prevX, prevZ, pb.x, pb.z) <= vHitR * vHitR) {
            if (pb.throwableKind === 'sticky') {
              this.spawnStickyBomb(
                pb.x,
                Math.max(0.85, pb.y),
                pb.z,
                pb.damage,
                pb.explosiveRadius ?? 12.5,
                this.netPlayerId || 'local',
                true,
                {
                  vehicle: v,
                  offX: pb.x - v.x,
                  offY: Math.max(0.85, pb.y),
                  offZ: pb.z - v.z,
                },
              );
              hit = true;
              break;
            }
            if (isNonImpactThrowable) {
              deflectThrowableFromTarget(v.x, v.z, vHitR, vid);
              continue;
            }
            if (pb.throwableKind === 'molotov') {
              this.resolveThrowableImpact(pb, v.x, Math.max(0.5, pb.y), v.z, true);
              hit = true;
              break;
            }

            if (pb.pierce) pb.hitIds?.add(vid);
            else hit = true;
            v.hp -= pb.damage * this.furyMultiplier;
            v.hitFlash = 0.12;
            this.createParticles(v.x, Math.max(1.5, pb.y), v.z, pb.precisionShot ? 0x34d399 : 0xfacc15, 7, 14);
            if (pb.precisionShot) {
              this.addFloatingText(v.x, 5.5, v.z, 'PRECISÃO!', '#34d399');
            }
            triggerSpecialImpact(v.x, pb.y, v.z);
            const vKilled = v.hp <= 0;
            this.triggerEnemyHitmarker(vKilled);
            if (vKilled) this.destroyVehicle(v, vi);
            if (!pb.pierce) break;
          }
        }
      }

      if (!hit && isSwarmMode && !isNonImpactThrowable) {
        for (let si = this.sponges.length - 1; si >= 0; si--) {
          const s = this.sponges[si];
          const sid = `s_${si}`;
          if (pb.pierce && pb.hitIds?.has(sid)) continue;
          const sHitR = s.radius + pb.radius;
          if (distSqPointToSegment2D(s.x, s.z, prevX, prevZ, pb.x, pb.z) <= sHitR * sHitR) {
            if (pb.pierce) pb.hitIds?.add(sid);
            else hit = true;
            this.createParticles(s.x, 3.2, s.z, 0x34d399, 14, 18);
            this.actorsGroup.remove(s.mesh);
            this.sponges.splice(si, 1);
            this.player.kills++;
            this.furyMultiplier = Number((this.furyMultiplier + 0.08).toFixed(2));
            this.sound.playEat(6);
            this.triggerEnemyHitmarker(true);
            this.advancePhaseObjective(1);
            if (!pb.pierce) break;
          }
        }
      }

      if (!hit && this.gameMode === 'multiplayer') {
        for (const rp of this.remotePlayers.values()) {
          if (!rp.state.alive) continue;
          if (pb.pierce && pb.hitIds?.has(rp.id)) continue;
          const rRad = this.getPlayerRadiusFor(1, rp.state.meters);
          const rpHitR = rRad + pb.radius;
          if (distSqPointToSegment2D(rp.x, rp.z, prevX, prevZ, pb.x, pb.z) <= rpHitR * rpHitR) {
            if (pb.throwableKind === 'sticky') {
              this.spawnStickyBomb(
                pb.x,
                Math.max(0.7, pb.y),
                pb.z,
                pb.damage,
                pb.explosiveRadius ?? 12.5,
                this.netPlayerId || 'local',
                true,
                {
                  remoteId: rp.id,
                  offX: pb.x - rp.x,
                  offY: Math.max(0.7, pb.y),
                  offZ: pb.z - rp.z,
                },
              );
              hit = true;
              break;
            }
            if (isNonImpactThrowable) {
              deflectThrowableFromTarget(rp.x, rp.z, rpHitR, rp.id);
              continue;
            }
            if (pb.throwableKind === 'molotov') {
              this.resolveThrowableImpact(pb, rp.x, Math.max(0.5, pb.y), rp.z, true);
              hit = true;
              break;
            }

            if (pb.pierce) pb.hitIds?.add(rp.id);
            else hit = true;
            this.createParticles(rp.x, Math.max(1.5, pb.y), rp.z, pb.precisionShot ? 0x34d399 : 0xfacc15, 8, 14);
            triggerSpecialImpact(rp.x, pb.y, rp.z, { directHitId: rp.id });
            this.triggerEnemyHitmarker(false);
            this.net.sendHit(rp.id, Math.round(pb.damage), 'weapon');
            if (!pb.pierce) break;
          }
        }
      }

      if (!hit && this.boss && !(pb.pierce && pb.hitIds?.has('boss'))) {
        const bHitR = this.boss.radius + pb.radius;
        if (distSqPointToSegment2D(this.boss.x, this.boss.z, prevX, prevZ, pb.x, pb.z) <= bHitR * bHitR) {
          if (pb.throwableKind === 'sticky') {
            this.spawnStickyBomb(
              pb.x,
              Math.max(1.0, pb.y),
              pb.z,
              pb.damage,
              pb.explosiveRadius ?? 12.5,
              this.netPlayerId || 'local',
              true,
              {
                boss: true,
                offX: pb.x - this.boss.x,
                offY: Math.max(1.0, pb.y),
                offZ: pb.z - this.boss.z,
              },
            );
            hit = true;
          } else if (isNonImpactThrowable) {
            deflectThrowableFromTarget(this.boss.x, this.boss.z, bHitR, 'boss');
          } else if (pb.throwableKind === 'molotov') {
            this.resolveThrowableImpact(pb, this.boss.x, Math.max(0.6, pb.y), this.boss.z, true);
            hit = true;
          } else {
            if (pb.pierce) pb.hitIds?.add('boss');
            else hit = true;
            if (pb.precisionShot) {
              this.addFloatingText(this.boss.x, 8, this.boss.z, 'TIRO DE PRECISÃO!', '#34d399');
            }
            triggerSpecialImpact(this.boss.x, pb.y, this.boss.z);
            this.triggerEnemyHitmarker(this.boss.hp - pb.damage <= 0);
            this.damageBoss(pb.damage);
          }
        }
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
      const isRemoteTimed =
        rb.throwableKind === 'frag' ||
        rb.throwableKind === 'smoke' ||
        rb.throwableKind === 'emp' ||
        rb.throwableKind === 'cluster';
      const isRemoteResting = isRemoteTimed && rb.y <= 0.27 && Math.abs(rb.vy) < 0.05;
      if (rb.gravity && rb.gravity > 0 && !isRemoteResting) {
        rb.vy -= rb.gravity * dt;
      }
      const rPrevX = rb.x;
      const rPrevY = rb.y;
      const rPrevZ = rb.z;
      rb.x += rb.vx * dt;
      rb.y += rb.vy * dt;
      rb.z += rb.vz * dt;
      const rStep = Math.hypot(rb.x - rPrevX, rb.y - rPrevY, rb.z - rPrevZ);
      rb.distTraveled = (rb.distTraveled ?? 0) + rStep;
      rb.life -= dt;
      rb.mesh.position.set(rb.x, rb.y, rb.z);
      if (rb.kratosWeapon === 'leviathan_axe') {
        rb.mesh.rotation.x += dt * 18;
      } else if (rb.hitscanTracer) {
        rb.mesh.lookAt(rb.x + rb.vx, rb.y + rb.vy, rb.z + rb.vz);
      } else if (isRemoteTimed) {
        const spd = Math.hypot(rb.vx, rb.vy, rb.vz);
        if (spd > 1.2) {
          rb.mesh.rotation.x += dt * 9;
          rb.mesh.rotation.z += dt * 6;
        }
      }

      if (rb.firework && rb.distTraveled >= (rb.airBurstDist ?? 24)) {
        this.triggerFireworkExplosion(rb.x, Math.max(2.5, rb.y), rb.z, 0, false);
        this.fxGroup.remove(rb.mesh);
        (rb.mesh.material as THREE.Material).dispose();
        this.remoteBullets.splice(i, 1);
        continue;
      }

      let hitWall = false;
      if (!rb.hitscanTracer && rStep > 0.001) {
        const wallHit = this.raycastBuildings(
          rPrevX,
          rPrevY,
          rPrevZ,
          (rb.x - rPrevX) / rStep,
          (rb.y - rPrevY) / rStep,
          (rb.z - rPrevZ) / rStep,
          rStep,
          0,
        );
        if (wallHit) {
          if (isRemoteTimed || rb.throwableKind === 'mine') {
            const dotN = rb.vx * wallHit.nx + rb.vy * wallHit.ny + rb.vz * wallHit.nz;
            rb.vx = (rb.vx - 2 * dotN * wallHit.nx) * 0.58;
            rb.vy = (rb.vy - 2 * dotN * wallHit.ny) * 0.58;
            rb.vz = (rb.vz - 2 * dotN * wallHit.nz) * 0.58;
            rb.x = wallHit.hx + wallHit.nx * 0.32;
            rb.y = Math.max(0.28, wallHit.hy + wallHit.ny * 0.32);
            rb.z = wallHit.hz + wallHit.nz * 0.32;
            rb.mesh.position.set(rb.x, rb.y, rb.z);
            this.spawnWallImpactFx(wallHit.hx, wallHit.hy, wallHit.hz, wallHit.nx, wallHit.ny, wallHit.nz, false);
            continue;
          }
          hitWall = true;
          this.spawnWallImpactFx(wallHit.hx, wallHit.hy, wallHit.hz, wallHit.nx, wallHit.ny, wallHit.nz, false);
        }
      }

      const hitSelf = !rb.hitscanTracer && this.netAlive && Math.hypot(this.player.x - rb.x, this.player.z - rb.z) < pRadius + rb.radius;
      if (hitSelf && (isRemoteTimed || rb.throwableKind === 'mine')) {
        if (!rb.hitIds) rb.hitIds = new Set<number | string>();
        if (!rb.hitIds.has('self')) {
          rb.hitIds.add('self');
          if (Math.hypot(rb.vx, rb.vy, rb.vz) >= 2.5) {
            let nx = rb.x - this.player.x;
            let nz = rb.z - this.player.z;
            const nLen = Math.hypot(nx, nz) || 1;
            nx /= nLen;
            nz /= nLen;
            const vn = rb.vx * nx + rb.vz * nz;
            if (vn < 0) {
              rb.vx -= 1.55 * vn * nx;
              rb.vz -= 1.55 * vn * nz;
            }
            rb.vx *= 0.55;
            rb.vz *= 0.55;
            rb.vy = rb.throwableKind === 'mine' ? Math.min(rb.vy * 0.35, -3) : Math.max(rb.vy * 0.45, 2.2);
            rb.x = this.player.x + nx * (pRadius + rb.radius + 0.18);
            rb.z = this.player.z + nz * (pRadius + rb.radius + 0.18);
            rb.mesh.position.set(rb.x, rb.y, rb.z);
          }
        }
      } else if (hitSelf && rb.throwableKind === 'sticky') {
        this.spawnStickyBomb(
          rb.x,
          Math.max(0.7, rb.y),
          rb.z,
          rb.damage,
          rb.explosiveRadius ?? 12.5,
          'remote',
          false,
          {
            localPlayer: true,
            offX: rb.x - this.player.x,
            offY: Math.max(0.7, rb.y),
            offZ: rb.z - this.player.z,
          },
        );
        this.fxGroup.remove(rb.mesh);
        (rb.mesh.material as THREE.Material).dispose();
        this.remoteBullets.splice(i, 1);
        continue;
      }

      const hitFloorRaw = !rb.hitscanTracer && rb.y <= 0.25 && rb.vy <= 0;
      if (hitFloorRaw && isRemoteTimed) {
        if (Math.abs(rb.vy) > 4.2) {
          rb.y = 0.28;
          rb.vy = Math.abs(rb.vy) * 0.44;
          rb.vx *= 0.66;
          rb.vz *= 0.66;
        } else {
          rb.y = 0.25;
          rb.vy = 0;
          const drag = Math.pow(0.05, dt);
          rb.vx *= drag;
          rb.vz *= drag;
        }
        rb.mesh.position.set(rb.x, rb.y, rb.z);
      }

      const hitFloor = hitFloorRaw && !isRemoteTimed;
      const hitSelfResolved = hitSelf && !isRemoteTimed && rb.throwableKind !== 'mine' && rb.throwableKind !== 'sticky';
      const outOfBounds = Math.abs(rb.x) > HALF_WORLD || Math.abs(rb.z) > HALF_WORLD;
      if (hitWall || hitSelfResolved || hitFloor || rb.life <= 0 || outOfBounds) {
        if (rb.firework) {
          this.triggerFireworkExplosion(rb.x, Math.max(2.5, rb.y), rb.z, 0, false);
        } else if (rb.throwableKind) {
          if (isRemoteTimed) {
            if (rb.life <= 0 && !outOfBounds) {
              this.resolveThrowableImpact(rb, rb.x, Math.max(0.28, rb.y), rb.z, false);
            }
          } else if (!outOfBounds && (hitWall || hitSelfResolved || hitFloor)) {
            this.resolveThrowableImpact(rb, rb.x, Math.max(0.28, rb.y), rb.z, false);
          }
        } else if (rb.explosive && (hitWall || hitSelfResolved || hitFloor)) {
          const expCol = (rb.mesh.material as THREE.MeshBasicMaterial).color.getHex();
          this.triggerExplosion(rb.x, Math.max(0.6, rb.y), rb.z, 12, 0, expCol, {
            dealDamage: false,
            frost: rb.kratosWeapon === 'leviathan_axe',
            olympus: rb.kratosWeapon === 'blade_of_olympus',
          });
        } else if (hitSelfResolved) {
          this.createParticles(rb.x, rb.y, rb.z, 0xfacc15, 6, 12);
        }
        this.fxGroup.remove(rb.mesh);
        (rb.mesh.material as THREE.Material).dispose();
        this.remoteBullets.splice(i, 1);
      }
    }

    // Update Sticky Bombs (C4), Proximity Mines, and Hazard Zones (Smoke / Fire)
    for (let i = this.stickyBombs.length - 1; i >= 0; i--) {
      const sb = this.stickyBombs[i];
      if (sb.attachedHunter) {
        if (sb.attachedHunter.hp > 0 && this.hunters.includes(sb.attachedHunter)) {
          sb.x = sb.attachedHunter.x + (sb.attachOffX ?? 0);
          sb.y = sb.attachOffY ?? 1.2;
          sb.z = sb.attachedHunter.z + (sb.attachOffZ ?? 0);
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        } else {
          sb.attachedHunter = undefined;
          sb.y = 0.25;
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        }
      } else if (sb.attachedVehicle) {
        if (sb.attachedVehicle.hp > 0 && this.vehicles.includes(sb.attachedVehicle)) {
          sb.x = sb.attachedVehicle.x + (sb.attachOffX ?? 0);
          sb.y = sb.attachOffY ?? 1.4;
          sb.z = sb.attachedVehicle.z + (sb.attachOffZ ?? 0);
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        } else {
          sb.attachedVehicle = undefined;
          sb.y = 0.25;
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        }
      } else if (sb.attachedBoss) {
        if (this.boss && this.boss.hp > 0) {
          sb.x = this.boss.x + (sb.attachOffX ?? 0);
          sb.y = sb.attachOffY ?? 1.6;
          sb.z = this.boss.z + (sb.attachOffZ ?? 0);
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        } else {
          sb.attachedBoss = false;
          sb.y = 0.25;
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        }
      } else if (sb.attachedRemoteId) {
        const rp = this.remotePlayers.get(sb.attachedRemoteId);
        if (rp && rp.state.alive) {
          sb.x = rp.x + (sb.attachOffX ?? 0);
          sb.y = sb.attachOffY ?? 1.1;
          sb.z = rp.z + (sb.attachOffZ ?? 0);
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        } else {
          sb.attachedRemoteId = undefined;
          sb.y = 0.25;
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        }
      } else if (sb.attachedLocalPlayer) {
        if (this.netAlive) {
          sb.x = this.player.x + (sb.attachOffX ?? 0);
          sb.y = sb.attachOffY ?? 1.1;
          sb.z = this.player.z + (sb.attachOffZ ?? 0);
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        } else {
          sb.attachedLocalPlayer = false;
          sb.y = 0.25;
          sb.mesh.position.set(sb.x, sb.y, sb.z);
        }
      }
      sb.life -= realDt;
      sb.blinkPhase += realDt * 7.5;
      sb.ledMat.color.setHex(Math.sin(sb.blinkPhase) > 0 ? 0xf43f5e : 0x7f1d1d);
      if (sb.life <= 0) {
        this.fxGroup.remove(sb.mesh);
        this.stickyBombs.splice(i, 1);
        if (sb.isLocal) this.emitHudSnapshot();
      }
    }

    for (let i = this.proximityMines.length - 1; i >= 0; i--) {
      const pm = this.proximityMines[i];
      pm.life -= realDt;
      pm.armTimer = Math.max(0, pm.armTimer - realDt);
      pm.blinkPhase += realDt * (pm.armTimer > 0 ? 3 : 10);
      pm.ledMat.color.setHex(pm.armTimer > 0 ? 0x64748b : Math.sin(pm.blinkPhase) > 0 ? 0xf59e0b : 0x78350f);

      let triggered = false;
      if (pm.armTimer <= 0) {
        const trigR = 5.2;
        if (pm.isLocal) {
          for (const h of this.hunters) {
            if (Math.hypot(h.x - pm.x, h.z - pm.z) <= trigR + h.radius) {
              triggered = true;
              break;
            }
          }
          if (!triggered && this.boss && Math.hypot(this.boss.x - pm.x, this.boss.z - pm.z) <= trigR + this.boss.radius) {
            triggered = true;
          }
          if (!triggered && this.gameMode === 'solo' && this.phase >= 3) {
            for (const v of this.vehicles) {
              if (Math.hypot(v.x - pm.x, v.z - pm.z) <= trigR + v.radius) {
                triggered = true;
                break;
              }
            }
          }
          if (!triggered && this.gameMode === 'multiplayer') {
            for (const rp of this.remotePlayers.values()) {
              if (rp.state.alive && Math.hypot(rp.x - pm.x, rp.z - pm.z) <= trigR + 2.5) {
                triggered = true;
                break;
              }
            }
          }
        } else if (this.gameMode === 'multiplayer' && this.netAlive) {
          if (Math.hypot(this.player.x - pm.x, this.player.z - pm.z) <= trigR + pRadius) {
            triggered = true;
          }
        }
      }

      if (triggered || pm.life <= 0) {
        this.fxGroup.remove(pm.mesh);
        this.proximityMines.splice(i, 1);
        if (triggered) {
          this.triggerExplosion(pm.x, 0.7, pm.z, pm.radius, pm.isLocal ? pm.damage : 0, 0xf59e0b, {
            dealDamage: pm.isLocal,
          });
        }
        if (pm.isLocal) this.emitHudSnapshot();
      }
    }

    let inSmoke = false;
    for (let i = this.hazardZones.length - 1; i >= 0; i--) {
      const hz = this.hazardZones[i];
      hz.life -= realDt;
      hz.emitTimer -= realDt;
      hz.tickTimer -= realDt;

      if (hz.kind === 'smoke') {
        if (Math.hypot(this.player.x - hz.x, this.player.z - hz.z) <= hz.radius * 0.9) {
          inSmoke = true;
        }
        if (hz.emitTimer <= 0 && !this.potatoMode) {
          hz.emitTimer = 0.18;
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * hz.radius * 0.72;
          this.createParticles(
            hz.x + Math.cos(ang) * dist,
            1.4 + Math.random() * 2.2,
            hz.z + Math.sin(ang) * dist,
            0xcbd5e1,
            2,
            4,
            { gravity: -1.8, growRate: 2.2, baseScale: 2.6, minLife: 0.65, maxLife: 1.15 },
          );
        }
      } else {
        if (hz.emitTimer <= 0) {
          hz.emitTimer = this.potatoMode ? 0.25 : 0.11;
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * hz.radius * 0.75;
          this.createParticles(
            hz.x + Math.cos(ang) * dist,
            0.6 + Math.random() * 1.1,
            hz.z + Math.sin(ang) * dist,
            Math.random() < 0.5 ? 0xf97316 : 0xfacc15,
            2,
            8,
            { gravity: -4.5, growRate: 1.4, baseScale: 1.35, minLife: 0.28, maxLife: 0.55 },
          );
        }
        if (hz.isLocal && hz.tickTimer <= 0) {
          hz.tickTimer = 0.35;
          const tickDmg = hz.damage * 0.35;
          for (let k = this.hunters.length - 1; k >= 0; k--) {
            const h = this.hunters[k];
            if (Math.hypot(h.x - hz.x, h.z - hz.z) <= hz.radius + h.radius) {
              h.hp -= tickDmg;
              h.hitFlash = 0.08;
              if (h.hp <= 0) this.registerPhase2Kill(h, k);
            }
          }
          if (this.gameMode === 'solo' && this.phase >= 3) {
            for (let vi = this.vehicles.length - 1; vi >= 0; vi--) {
              const v = this.vehicles[vi];
              if (Math.hypot(v.x - hz.x, v.z - hz.z) <= hz.radius + v.radius) {
                v.hp -= tickDmg * this.furyMultiplier;
                v.hitFlash = 0.08;
                if (v.hp <= 0) this.destroyVehicle(v, vi);
              }
            }
          }
          if (this.boss && Math.hypot(this.boss.x - hz.x, this.boss.z - hz.z) <= hz.radius + this.boss.radius) {
            this.damageBoss(tickDmg);
          }
          if (this.gameMode === 'multiplayer') {
            for (const rp of this.remotePlayers.values()) {
              if (rp.state.alive && Math.hypot(rp.x - hz.x, rp.z - hz.z) <= hz.radius + 2.2) {
                this.net.sendHit(rp.id, Math.round(tickDmg), 'weapon');
              }
            }
          }
        }
      }

      if (hz.life <= 0) {
        this.fxGroup.remove(hz.mesh);
        this.hazardZones.splice(i, 1);
      }
    }
    if (inSmoke !== this.smokeObscured) {
      this.smokeObscured = inSmoke;
      this.emitHudSnapshot();
    }

    // Update Enemy Bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      const ePrevX = b.x;
      const ePrevY = b.y;
      const ePrevZ = b.z;
      b.x += b.vx * enemyDt;
      b.y = Math.max(1.2, b.y + b.vy * enemyDt);
      b.z += b.vz * enemyDt;
      b.life -= enemyDt;
      b.mesh.position.set(b.x, b.y, b.z);

      const eStep = Math.hypot(b.x - ePrevX, b.y - ePrevY, b.z - ePrevZ);
      if (eStep > 0.001) {
        const wallHit = this.raycastBuildings(
          ePrevX,
          ePrevY,
          ePrevZ,
          (b.x - ePrevX) / eStep,
          (b.y - ePrevY) / eStep,
          (b.z - ePrevZ) / eStep,
          eStep,
          0,
        );
        if (wallHit) {
          this.spawnWallImpactFx(wallHit.hx, wallHit.hy, wallHit.hz, wallHit.nx, wallHit.ny, wallHit.nz, false);
          this.fxGroup.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          this.enemyBullets.splice(i, 1);
          continue;
        }
      }

      if (b.life <= 0 || Math.abs(b.x) > HALF_WORLD || Math.abs(b.z) > HALF_WORLD) {
        this.fxGroup.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.enemyBullets.splice(i, 1);
        continue;
      }

      if (this.netAlive && Math.hypot(this.player.x - b.x, this.player.z - b.z) < pRadius + b.radius) {
        if (this.player.invulnTimer <= 0 && !isSurging && !furyOn && sk.energyShield.active <= 0 && !(this.gameMode === 'solo' && this.soloInvisibleTimer > 0)) {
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

    // Update Loot Drops (with Aura Magnética pull in Phase 1)
    const nowLootMs = performance.now();
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      ld.bobPhase += dt * 3.5;
      if ((sk.magnet.active > 0 || this.soloMagnetMult > 1) && this.gameMode === 'solo') {
        const ldx = this.player.x - ld.x;
        const ldz = this.player.z - ld.z;
        const ldist = Math.hypot(ldx, ldz);
        const pullMax = (sk.magnet.active > 0 ? 85 : 28) * this.soloMagnetMult;
        if (ldist < pullMax && ldist > 0.2) {
          ld.x += (ldx / ldist) * 34 * dt;
          ld.z += (ldz / ldist) * 34 * dt;
          ld.mesh.position.x = ld.x;
          ld.mesh.position.z = ld.z;
        }
      }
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
    if (this.gameMode === 'solo' && this.lootDrops.length < 12 && Math.random() < 0.025) {
      this.spawnLootDrop();
    }

    // Update Particles
    this.stepParticles(dt);

    // Update Projected 3D Floating Labels & Remote Player Nametags
    this.labelEmitTimer += dt;
    const emitLabelsNow = !this.potatoMode || this.labelEmitTimer >= 0.066;
    if (emitLabelsNow) {
      this.labelEmitTimer = 0;
    }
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
      if (!emitLabelsNow) continue;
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
    if (emitLabelsNow && (projected.length > 0 || this.hadLabelsLastFrame)) {
      this.hadLabelsLastFrame = projected.length > 0;
      this.callbacks.onLabelsUpdate(projected);
    }

    if (emitLabelsNow && this.gameMode === 'multiplayer' && this.callbacks.onRemoteTagsUpdate) {
      if (!this.graphicsSettings.showPlayerTags) {
        if (this.hadRemoteTagsLastFrame) {
          this.hadRemoteTagsLastFrame = false;
          this.callbacks.onRemoteTagsUpdate([]);
        }
      } else {
        const tags: RemoteTagLabel[] = [];
        for (const rp of this.remotePlayers.values()) {
          if (!rp.state.alive) continue;
          const sc = this.getPlayerVisualScaleFor(1, rp.state.meters);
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
        this.hadRemoteTagsLastFrame = tags.length > 0;
        this.callbacks.onRemoteTagsUpdate(tags);
      }
    }

    // Roblox-style overhead speech bubbles for local & remote players in multiplayer
    if (this.gameMode === 'multiplayer' && this.callbacks.onChatBubblesUpdate) {
      if (!this.graphicsSettings.showChatBubbles) {
        if (this.hadBubblesLastFrame) {
          this.hadBubblesLastFrame = false;
          this.callbacks.onChatBubblesUpdate([]);
        }
      } else {
        const nowMs = Date.now();
        const BUBBLE_TTL = 5500;
        const bubbles: ChatBubbleLabel[] = [];

        for (const [pid, list] of this.chatBubblesByPlayer.entries()) {
          const fresh = list.filter((b) => nowMs - b.createdAt < BUBBLE_TTL);
          if (fresh.length === 0) {
            this.chatBubblesByPlayer.delete(pid);
            continue;
          }
          if (fresh.length !== list.length) {
            this.chatBubblesByPlayer.set(pid, fresh);
          }

          let wx = 0;
          let wy = 0;
          let wz = 0;
          let visible = false;

          if (pid === this.netPlayerId && this.netAlive) {
            const sc = this.getPlayerVisualScaleFor(1, this.player.meters);
            wx = this.player.x;
            wy = sc * 4.35 + 1.25;
            wz = this.player.z;
            visible = true;
          } else {
            const rp = this.remotePlayers.get(pid);
            if (rp && rp.state.alive) {
              const sc = this.getPlayerVisualScaleFor(1, rp.state.meters);
              wx = rp.x;
              wy = sc * 4.2 + 2.05;
              wz = rp.z;
              visible = true;
            }
          }

          if (!visible) continue;
          _v3B.set(wx, wy, wz).project(this.camera);
          if (_v3B.z >= 1 || _v3B.z <= -1) continue;

          const baseX = Math.max(88, Math.min(w - 88, (_v3B.x * 0.5 + 0.5) * w));
          const baseY = Math.max(54, Math.min(h - 60, (-_v3B.y * 0.5 + 0.5) * h));
          for (let idx = 0; idx < fresh.length; idx++) {
            const entry = fresh[idx];
            const stackFromBottom = fresh.length - 1 - idx;
            const remaining = BUBBLE_TTL - (nowMs - entry.createdAt);
            const alpha = remaining < 900 ? Math.max(0, remaining / 900) : 1;
            bubbles.push({
              id: entry.id,
              playerId: pid,
              x: baseX,
              y: baseY - stackFromBottom * 34,
              text: entry.text,
              isAdmin: entry.isAdmin,
              isOwner: entry.isOwner,
              colorCss: entry.colorCss,
              alpha,
            });
          }
        }
        this.hadBubblesLastFrame = bubbles.length > 0;
        this.callbacks.onChatBubblesUpdate(bubbles);
      }
    }

    // 20 Hz Network Outbound State Sync (Open Arena = phase 1 locked)
    if (this.gameMode === 'multiplayer' && this.netConnected && this.netAlive) {
      this.netSyncTimer += dt;
      if (this.netSyncTimer >= 0.05) {
        this.netSyncTimer = 0;
        const moveMag = Math.min(1, Math.hypot(this.player.vx, this.player.vz) / 14);
        this.net.sendPlayerState({
          x: this.player.x,
          y: this.player.y,
          z: this.player.z,
          facingAngle: this.player.facingAngle,
          aimAngle: this.player.aimAngle,
          meters: this.player.meters,
          phase: 1,
          eaten: this.player.eaten,
          weaponIndex: this.player.weaponIndex,
          kratosWeapon: this.isKratosActive() ? this.player.kratosWeapon : undefined,
          kratosLevel: this.isKratosActive() ? (this.player.kratosLevels[this.player.kratosWeapon] ?? 1) : undefined,
          walkSpeed: moveMag,
          biteTimer: Math.max(0, this.player.biteTimer),
          furyActive: furyOn,
          shieldActive: sk.energyShield.active > 0,
          skinId: this.currentSkinId,
          ...(this.currentSkinId === CUSTOM_SKIN_ID ? { customSkin: this.customSkinConfig } : {}),
        });
      }
    }

    this.hudEmitTimer += dt;
    const hudInterval = this.potatoMode ? 0.14 : 0.08;
    if (this.hudEmitTimer >= hudInterval) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private emitHudSnapshot(): void {
    const p = this.player;
    const sk = p.skills;
    const isMp = this.gameMode === 'multiplayer';
    const isKratos = this.isKratosActive();
    const kStats = getKratosWeaponStats(p.kratosWeapon, p.kratosLevels[p.kratosWeapon] ?? 1);
    const activeWeaponLabel = isKratos ? `${kStats.levelName} (Nv.${kStats.level})` : WEAPONS[p.weaponIndex].name;
    const currentStage =
      STAGES.find((s) => p.meters >= s.min && p.meters < s.max) ?? STAGES[STAGES.length - 1];
    const nextBoss = this.phase1BossMilestones.find((m) => !this.spawnedPhase1Bosses[m]);

    let stageName = currentStage.name;
    let nextStageLabel = this.boss
      ? `Derrote ${this.boss.name}!`
      : p.meters >= 100 && !this.bossDefeated && !this.defeatedPhase1Bosses[75]
        ? 'Derrote o Chefão para Fase 2!'
        : nextBoss
          ? `Chefão em ${nextBoss}m · Fase 2: 100m`
          : this.unlockedNextPhase === 2
            ? 'Fase 2 Liberada!'
            : 'Fase 2 em 100m';
    let growthPct = Math.max(
      0,
      Math.min(100, ((p.meters - currentStage.min) / (currentStage.max - currentStage.min)) * 100),
    );

    let phaseProgress = Math.floor(p.meters);
    let phaseGoal = 100;
    let phaseObjectiveLabel = 'evolução';

    if (isMp) {
      phaseProgress = p.kills;
      phaseGoal = Math.max(10, p.kills + 5);
      phaseObjectiveLabel = 'eliminados';
      stageName = `Arena Aberta · ${activeWeaponLabel}`;
      nextStageLabel = `${p.kills} eliminados · ${p.eaten} devorados`;
      growthPct = Math.min(100, (p.meters / 100) * 100);
    } else if (this.phase === 2) {
      phaseProgress = p.kills;
      phaseGoal = p.phase2Goal;
      phaseObjectiveLabel = 'inimigos armados';
      stageName = `Fase 2: Exterminador · ${activeWeaponLabel}`;
      nextStageLabel = this.boss
        ? this.boss.name
        : this.bossDefeated
          ? this.unlockedNextPhase === 3
            ? 'Fase 3 Liberada!'
            : `Faltam ${Math.max(0, p.phase2Goal - p.kills)} abates!`
          : `Chefão em ${p.phase2Goal} abates`;
      growthPct = this.boss || this.bossDefeated ? 100 : Math.min(100, (p.kills / p.phase2Goal) * 100);
    } else if (this.phase >= 3) {
      const meta = PHASE_META[this.phase];
      const goal = meta.goal;
      phaseProgress = Math.min(goal, this.phaseProgress);
      phaseGoal = goal;
      phaseObjectiveLabel = meta.objectiveLabel;
      stageName = `Fase ${this.phase}: ${meta.title} · ${p.kills} abates`;
      nextStageLabel = this.boss
        ? `${this.boss.name} (${this.boss.hp}/${this.boss.maxHp})`
        : phaseProgress >= goal && !this.bossDefeated
          ? 'Derrote o Chefão da Área!'
          : this.unlockedNextPhase
            ? `Fase ${this.unlockedNextPhase} Liberada!`
            : `Fúria ${this.furyMultiplier.toFixed(1)}x · ${phaseProgress}/${goal} ${meta.objectiveLabel}`;
      growthPct = Math.min(100, (phaseProgress / Math.max(1, goal)) * 100);
    }

    const isArmed = this.isWeaponsUnlocked();
    const allUnl = this.skillsAllUnlocked;

    this.callbacks.onHudUpdate({
      status: this.status,
      phase: isMp ? 1 : this.phase,
      skinId: this.currentSkinId,
      meters: p.meters,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      eaten: p.eaten,
      kills: p.kills,
      phase2Goal: p.phase2Goal,
      demolishedCount: this.demolishedCount,
      totalBuildings: this.buildings.length,
      phaseProgress,
      phaseGoal,
      phaseObjectiveLabel,
      furyMultiplier: this.furyMultiplier,
      stageName,
      nextStageLabel,
      growthPct,
      weaponIndex: p.weaponIndex,
      weaponName: activeWeaponLabel,
      weaponCategory: WEAPONS[p.weaponIndex].category,
      weaponsUnlocked: isArmed,
      isKratos,
      kratosWeaponId: p.kratosWeapon,
      kratosLevels: { ...p.kratosLevels },
      kratosEquippedRunics: {
        leviathan_axe: { ...p.kratosEquippedRunics.leviathan_axe },
        blades_of_chaos: { ...p.kratosEquippedRunics.blades_of_chaos },
        draupnir_spear: { ...p.kratosEquippedRunics.draupnir_spear },
        blade_of_olympus: { ...p.kratosEquippedRunics.blade_of_olympus },
      },
      kratosRunics: {
        r1: {
          cd: p.kratosRunics.r1.cd,
          maxCd: getKratosRunicDef(p.kratosWeapon, 'r1', p.kratosEquippedRunics).cd,
          active: false,
        },
        r2: {
          cd: p.kratosRunics.r2.cd,
          maxCd: getKratosRunicDef(p.kratosWeapon, 'r2', p.kratosEquippedRunics).cd,
          active: false,
        },
        r3: {
          cd: p.kratosRunics.r3.cd,
          maxCd: getKratosRunicDef(p.kratosWeapon, 'r3', p.kratosEquippedRunics).cd,
          active: false,
        },
        r4: {
          cd: p.kratosRunics.r4.cd,
          maxCd: p.kratosRunics.r4.maxCd,
          active: p.kratosRunics.r4.active > 0,
        },
      },
      spartanRageLeft: p.kratosRunics.r4.active,
      playerGrounded: p.grounded,
      unlockedNextPhase: isMp ? null : this.unlockedNextPhase,
      phasePromptOpen: isMp ? false : this.phasePromptOpen,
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
          unlocked: isArmed || allUnl || p.meters >= sk.vortex.unlockMeters,
          unlockMeters: sk.vortex.unlockMeters,
          active: isArmed ? sk.bulletStorm.active > 0 : sk.vortex.active > 0,
        },
        s2: {
          cd: isArmed ? sk.grenadeRing.cd : sk.scream.cd,
          maxCd: isArmed ? sk.grenadeRing.maxCd : sk.scream.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.scream.unlockMeters,
          unlockMeters: sk.scream.unlockMeters,
          active: false,
        },
        s3: {
          cd: isArmed ? sk.energyShield.cd : sk.fury.cd,
          maxCd: isArmed ? sk.energyShield.maxCd : sk.fury.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.fury.unlockMeters,
          unlockMeters: sk.fury.unlockMeters,
          active: isArmed ? sk.energyShield.active > 0 : sk.fury.active > 0,
        },
        s4: {
          cd: isArmed ? sk.orbitalStrike.cd : sk.surge.cd,
          maxCd: isArmed ? sk.orbitalStrike.maxCd : sk.surge.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.surge.unlockMeters,
          unlockMeters: sk.surge.unlockMeters,
          active: isArmed ? sk.orbitalStrike.timer > 0 : sk.surge.active > 0,
        },
        s5: {
          cd: isArmed ? sk.emp.cd : sk.quake.cd,
          maxCd: isArmed ? sk.emp.maxCd : sk.quake.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.quake.unlockMeters,
          unlockMeters: sk.quake.unlockMeters,
          active: false,
        },
        s6: {
          cd: isArmed ? sk.overdrive.cd : sk.magnet.cd,
          maxCd: isArmed ? sk.overdrive.maxCd : sk.magnet.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.magnet.unlockMeters,
          unlockMeters: sk.magnet.unlockMeters,
          active: isArmed ? sk.overdrive.active > 0 : sk.magnet.active > 0,
        },
        s7: {
          cd: isArmed ? sk.homingMissiles.cd : sk.thorns.cd,
          maxCd: isArmed ? sk.homingMissiles.maxCd : sk.thorns.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.thorns.unlockMeters,
          unlockMeters: sk.thorns.unlockMeters,
          active: isArmed ? false : sk.thorns.waveRadius > 0,
        },
        s8: {
          cd: isArmed ? sk.sentinelDrones.cd : sk.regen.cd,
          maxCd: isArmed ? sk.sentinelDrones.maxCd : sk.regen.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.regen.unlockMeters,
          unlockMeters: sk.regen.unlockMeters,
          active: isArmed ? sk.sentinelDrones.active > 0 : sk.regen.active > 0,
        },
        s9: {
          cd: isArmed ? sk.blackHole.cd : sk.eclipse.cd,
          maxCd: isArmed ? sk.blackHole.maxCd : sk.eclipse.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.eclipse.unlockMeters,
          unlockMeters: sk.eclipse.unlockMeters,
          active: isArmed ? sk.blackHole.active > 0 : sk.eclipse.active > 0,
        },
        s10: {
          cd: isArmed ? sk.supernova.cd : sk.colossusRoar.cd,
          maxCd: isArmed ? sk.supernova.maxCd : sk.colossusRoar.maxCd,
          unlocked: isArmed || allUnl || p.meters >= sk.colossusRoar.unlockMeters,
          unlockMeters: sk.colossusRoar.unlockMeters,
          active: isArmed ? sk.supernova.waveRadius > 0 : sk.colossusRoar.waveRadius > 0,
        },
      },
      inventory: this.inventory.map((item) => ({ ...item })),
      equippedRelic: this.equippedRelic,
      godMode: this.adminGodMode,
      speedBoost: this.adminSpeedBoost,
      adminUnlocked: this.adminUnlocked,
      ownerUnlocked: this.ownerUnlocked,
      lentAdminMinigun: this.lentAdminMinigun,
      superDamage: this.superDamage,
      megaMagnet: this.megaMagnet,
      infiniteFury: this.infiniteFury,
      infiniteShield: this.infiniteShield,
      skillsAllUnlocked: this.skillsAllUnlocked,
      oneHitKill: this.soloOneHitKill,
      autoAim: this.soloAutoAim,
      vampireMode: this.soloVampireMode,
      lowGravity: this.soloLowGravity,
      giantBite: this.soloGiantBite,
      timeSlowLeft: this.soloTimeSlowTimer,
      invisibleLeft: this.soloInvisibleTimer,
      unlimitedDash: this.soloUnlimitedDash,
      weaponsPhase1: this.soloWeaponsPhase1,
      panelToggles: { ...this.panelToggles },
      cameraMode: this.cameraMode,
      pointerLocked: this.pointerLocked,
      adsActive: this.isAdsActive(),
      adsZoomMult: Number(
        (this.cameraMode === 'first_person' || (!this.isFixedCameraMode() && this.isWeaponsUnlocked() && !this.isKratosActive())
          ? THREE.MathUtils.lerp(1, this.getDesiredAdsZoom(), Math.max(this.adsBlend, this.isAdsActive() ? 1 : 0))
          : 1
        ).toFixed(1),
      ),
      isSniperScoped:
        this.status === 'PLAYING' &&
        this.cameraMode === 'first_person' &&
        this.isSniperEquipped() &&
        (this.isAdsActive() || this.adsBlend > 0.45),
      sniperRangeMeters: this.computeSniperRangeMeters(),
      hitmarker: {
        active: this.hitmarkerTimer > 0,
        kill: this.hitmarkerIsKill,
      },
      crosshairBloom: Number(
        Math.min(
          1,
          (this.recoilBloom * 0.72 +
            Math.min(0.45, Math.hypot(p.vx, p.vz) / 85) +
            (!p.grounded ? 0.35 : 0)) *
            (this.isAdsActive() ? 0.35 : 1),
        ).toFixed(2),
      ),
      frozenCursor: this.orbitPointerLockActive
        ? { active: true, x: this.orbitLockOriginX, y: this.orbitLockOriginY }
        : null,
      cursorReleased: this.cursorReleased,
      fps: this.currentFps,
      globalTheme: this.globalTheme,
      activeStickyCount: this.stickyBombs.filter((s) => s.isLocal).length,
      activeMineCount: this.proximityMines.filter((m) => m.isLocal).length,
      smokeObscured: this.smokeObscured,
      multiplayer: {
        mode: this.gameMode,
        connected: this.netConnected,
        connecting: this.netConnecting,
        roomCode: this.netRoomCode,
        playerId: this.netPlayerId,
        playersOnline: this.netLeaderboard.length || (this.netConnected ? 1 : 0),
        leaderboard: this.netLeaderboard.slice(0, 16),
        killFeed: this.netKillFeed,
        chatMessages: this.netChatMessages,
        chatMuted: this.netChatMuted || this.netChatMutedAll,
        respawnTimer: this.netRespawnTimer,
        eliminatedBy: this.netEliminatedBy,
        error: this.netError,
        pvpEnabled: this.netPvpEnabled,
        damageMult: this.netDamageMult,
        speedArena: this.netSpeedArena,
        lowGravity: this.netLowGravity,
        vampirePvp: this.netVampirePvp,
        chatMutedAll: this.netChatMutedAll,
        visibility: this.netVisibility,
        roomTier: this.netRoomTier,
        roomLocked: this.netRoomLocked,
        slowChat: this.netSlowChat,
        fastRespawn: this.netFastRespawn,
        hostName: this.netHostName,
        activeEvent: this.netActiveEvent,
        freeAdminActive: this.netFreeAdminActive || (this.netFreeAdminEndsAt > Date.now()),
        freeAdminEndsAt: this.netFreeAdminEndsAt,
      },
    });
  }

  private getEffectiveMovementYaw(): number {
    if (this.cameraMode === 'fixed_top') return 0;
    if (this.cameraMode === 'fixed_iso') return Math.PI * 0.25;
    if (this.cameraMode === 'fixed_rear') return this.fixedRearYaw;
    return this.camYaw;
  }

  public setTouchInput(
    dx: number,
    dy: number,
    active: boolean,
    firing?: boolean,
    aimDx?: number,
    aimDy?: number,
    aimActive?: boolean,
  ): void {
    this.touchMove.dx = dx;
    this.touchMove.dy = dy;
    this.touchMove.active = active;
    if (firing !== undefined) this.touchMove.firing = firing;
    if (aimDx !== undefined) this.touchMove.aimDx = aimDx;
    if (aimDy !== undefined) this.touchMove.aimDy = aimDy;
    if (aimActive !== undefined) this.touchMove.aimActive = aimActive;
  }

  private getKeybinds() {
    return this.graphicsSettings.keybinds ?? DEFAULT_KEYBINDS;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // Do not intercept typing inside modal or chat inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (this.isSoloPaused()) return;

    const kb = this.getKeybinds();
    this.keys[e.code] = true;
    if (e.code === kb.jump) {
      e.preventDefault();
      if (!e.repeat && this.status === 'PLAYING') {
        this.triggerJump();
      }
    }
    if (e.code === kb.dash && !e.repeat) {
      if (this.status === 'PLAYING' && !this.isWeaponsUnlocked()) {
        this.triggerDash();
      }
    }
    if (this.status !== 'PLAYING') return;
    if (e.code === kb.toggleCursor && !e.repeat) {
      e.preventDefault();
      this.toggleCursorRelease();
      return;
    }
    if (e.code === 'Escape' && this.cameraMode === 'first_person' && !this.cursorReleased) {
      e.preventDefault();
      this.fpLockDesired = true;
      this.renderer.domElement.style.cursor = 'none';
      if (!this.pointerLocked) {
        this.requestCanvasPointerLock('fps');
      }
      return;
    }
    if (
      e.code !== kb.cameraMode &&
      this.cameraMode === 'first_person' &&
      this.fpLockDesired &&
      !this.pointerLocked &&
      !this.cursorReleased
    ) {
      this.renderer.domElement.style.cursor = 'none';
      this.requestCanvasPointerLock('fps');
    }

    if (this.isKratosActive()) {
      if (e.code === kb.kratosLight && !e.repeat) {
        this.triggerKratosLightAttack();
      } else if (e.code === kb.kratosHeavy && !e.repeat) {
        this.triggerKratosHeavyAttack();
      }
      if (!e.repeat) {
        if (e.code === kb.runicLight || e.code === 'Digit1') this.useKratosRunic('r1');
        else if (e.code === kb.runicHeavy || e.code === 'Digit2') this.useKratosRunic('r2');
        else if (e.code === kb.runicSpecial || e.code === 'Digit3') this.useKratosRunic('r3');
        else if (e.code === kb.spartanRage || e.code === 'Digit4') this.useKratosRunic('r4');
      }
    } else if (this.gameMode === 'solo') {
      const skillSlots: SkillSlot[] = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'];
      let matched = false;
      for (const slot of skillSlots) {
        if (e.code === kb[slot]) {
          this.useSkill(slot);
          matched = true;
        }
      }
      if (!matched) {
        const digitFallback: Record<string, SkillSlot> = {
          Digit1: 's1',
          Digit2: 's2',
          Digit3: 's3',
          Digit4: 's4',
          Digit5: 's5',
          Digit6: 's6',
          Digit7: 's7',
          Digit8: 's8',
          Digit9: 's9',
          Digit0: 's10',
        };
        const fbSlot = digitFallback[e.code];
        if (fbSlot) this.useSkill(fbSlot);
      }
    }

    if (e.code === kb.cameraMode) this.toggleCameraMode();
    if (e.code === kb.weaponWheel) {
      e.preventDefault();
      if (!e.repeat && this.isWeaponsUnlocked() && !this.tabHeld) {
        this.tabHeld = true;
        this.tabWheelOpened = false;
        if (this.tabHoldTimer !== null) {
          window.clearTimeout(this.tabHoldTimer);
        }
        this.tabHoldTimer = window.setTimeout(() => {
          this.tabHoldTimer = null;
          if (!this.tabHeld || this.disposed || this.status !== 'PLAYING' || !this.isWeaponsUnlocked()) {
            return;
          }
          this.tabWheelOpened = true;
          this.orbitFreeMoveInitialized = false;
          this.clearInputHeldState();
          this.callbacks.onSetWeaponWheelOpen?.(true);
        }, 160);
      }
    }
    if (e.code === kb.cycleWeapon) {
      e.preventDefault();
      if (!e.repeat) {
        this.cycleWeapon();
      }
    }
    if (e.code === kb.detonateSticky && !e.repeat) {
      this.detonateStickyBombs();
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    if (e.shiftKey && this.isWeaponsUnlocked()) {
      this.cycleWeapon(e.deltaY > 0 ? 1 : -1);
      return;
    }
    if (this.cameraMode === 'first_person') {
      if (this.isSniperEquipped() && this.isAdsActive()) {
        const step = e.deltaY < 0 ? 0.5 : -0.5;
        const nextZoom = Math.max(2.0, Math.min(8.5, Number((this.sniperZoomMult + step).toFixed(1))));
        if (nextZoom !== this.sniperZoomMult) {
          this.sniperZoomMult = nextZoom;
          this.emitHudSnapshot();
        }
      }
      return;
    }
    const factor = e.deltaY > 0 ? 1.1 : 0.91;
    this.camZoom = Math.max(0.38, Math.min(3.2, this.camZoom * factor));
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const kb = this.getKeybinds();
    this.keys[e.code] = false;
    if (
      e.code === 'Escape' &&
      this.status === 'PLAYING' &&
      this.cameraMode === 'first_person' &&
      !this.isSoloPaused() &&
      !this.cursorReleased
    ) {
      e.preventDefault();
      this.fpLockDesired = true;
      this.renderer.domElement.style.cursor = 'none';
      if (!this.pointerLocked) {
        this.requestCanvasPointerLock('fps');
      }
    } else if (
      e.code !== kb.cameraMode &&
      e.code !== kb.toggleCursor &&
      this.status === 'PLAYING' &&
      this.cameraMode === 'first_person' &&
      this.fpLockDesired &&
      !this.pointerLocked &&
      !this.isSoloPaused() &&
      !this.cursorReleased
    ) {
      this.requestCanvasPointerLock('fps');
    }
    if (e.code === kb.weaponWheel) {
      if (this.tabHoldTimer !== null) {
        window.clearTimeout(this.tabHoldTimer);
        this.tabHoldTimer = null;
      }
      if (this.tabHeld) {
        this.tabHeld = false;
        if (this.tabWheelOpened) {
          this.tabWheelOpened = false;
          this.callbacks.onSetWeaponWheelOpen?.(false);
        } else if (this.status === 'PLAYING' && this.isWeaponsUnlocked()) {
          this.quickSwitchWeapon();
        }
      }
    }
  };

  private onBlur = (): void => {
    this.keys = {};
    this.pointerDown = false;
    this.adsHeldMouse = false;
    this.endRobloxOrbitDrag();
    this.activeCanvasTouches.clear();
    this.pinchStartDist = 0;
    this.touchMove.active = false;
    this.touchMove.firing = false;
    if (this.tabHoldTimer !== null) {
      window.clearTimeout(this.tabHoldTimer);
      this.tabHoldTimer = null;
    }
    this.tabHeld = false;
    this.weaponWheelUiOpen = false;
    if (this.tabWheelOpened) {
      this.tabWheelOpened = false;
      this.callbacks.onSetWeaponWheelOpen?.(false);
    }
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.orbitFreeMoveInitialized = false;
    if (!locked) {
      this.orbitPointerLockActive = false;
      this.orbitDragActive = false;
      if (this.pointerLockReason === 'roblox_orbit') {
        this.pointerLockReason = 'none';
      }
    }
    if (
      !locked &&
      this.cameraMode === 'first_person' &&
      this.fpLockDesired &&
      this.status === 'PLAYING' &&
      !this.isSoloPaused() &&
      !this.cursorReleased
    ) {
      // Browser forced pointer unlock (e.g. Escape); keep cursor hidden and re-request FPS lock
      this.renderer.domElement.style.cursor = 'none';
      this.fpFreeMoveInitialized = false;
      this.requestCanvasPointerLock('fps');
    } else if (!locked) {
      if (this.cursorReleased) {
        this.renderer.domElement.style.cursor = 'default';
      } else if (this.cameraMode !== 'first_person' || !this.fpLockDesired) {
        this.renderer.domElement.style.cursor = '';
      }
    } else {
      this.renderer.domElement.style.cursor = 'none';
      if (this.cameraMode !== 'first_person') {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointerClientX = rect.left + rect.width * 0.5;
        this.pointerClientY = rect.top + rect.height * 0.5;
        this.pointerActive = true;
      }
    }
    if (this.pointerLocked !== locked) {
      this.pointerLocked = locked;
      this.emitHudSnapshot();
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.status === 'PLAYING') {
      e.preventDefault();
    }
  };

  private isSyntheticMouseAfterTouch(e: MouseEvent): boolean {
    const caps = (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } })
      .sourceCapabilities;
    if (caps?.firesTouchEvents) return true;
    return performance.now() - this.lastCanvasTouchAt < 450;
  }

  private onMouseMove = (e: MouseEvent): void => {
    if (this.isSyntheticMouseAfterTouch(e)) return;
    if (!this.pointerLocked && typeof e.buttons === 'number') {
      if ((e.buttons & 1) === 0 && this.pointerDown) this.pointerDown = false;
      if ((e.buttons & 2) === 0 && this.adsHeldMouse) {
        this.adsHeldMouse = false;
        this.emitHudSnapshot();
      }
    }
    if (this.pointerLocked && this.cameraMode !== 'first_person') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerClientX = rect.left + rect.width * 0.5;
      this.pointerClientY = rect.top + rect.height * 0.5;
    } else {
      this.pointerClientX = e.clientX;
      this.pointerClientY = e.clientY;
    }
    this.pointerActive = true;
    if (
      this.status !== 'PLAYING' ||
      this.isSoloPaused() ||
      this.uiOverlayOpen ||
      this.tabWheelOpened ||
      this.weaponWheelUiOpen ||
      this.cursorReleased
    ) {
      this.orbitFreeMoveInitialized = false;
      this.fpFreeMoveInitialized = false;
      return;
    }

    const adsSensMult = this.isAdsActive() ? this.graphicsSettings.adsSensitivityMult : 1.0;
    const mouseSens = this.graphicsSettings.mouseSensitivity * adsSensMult;
    const ySign = this.graphicsSettings.invertLookY ? -1 : 1;

    if (this.cameraMode === 'first_person') {
      const zoomLookMult = Math.max(
        0.18,
        this.camera.fov / Math.max(20, this.graphicsSettings.firstPersonFov),
      );
      if (this.pointerLocked) {
        const dx = Math.max(-120, Math.min(120, e.movementX || 0));
        const dy = Math.max(-120, Math.min(120, e.movementY || 0)) * ySign;
        this.camYaw -= dx * 0.0024 * mouseSens * zoomLookMult;
        this.fpPitch = Math.max(
          -0.85,
          Math.min(0.85, this.fpPitch - dy * 0.0022 * mouseSens * zoomLookMult),
        );
        return;
      }
      if (this.fpLockDesired || this.adsHeldMouse || this.orbitDragActive) {
        this.renderer.domElement.style.cursor = 'none';
        if (!this.fpFreeMoveInitialized && !this.adsHeldMouse && !this.orbitDragActive) {
          this.orbitDragLastX = e.clientX;
          this.orbitDragLastY = e.clientY;
          this.fpFreeMoveInitialized = true;
          return;
        }
        const rawDx = e.movementX ? e.movementX : e.clientX - this.orbitDragLastX;
        const rawDy = e.movementY ? e.movementY : e.clientY - this.orbitDragLastY;
        this.orbitDragLastX = e.clientX;
        this.orbitDragLastY = e.clientY;
        const dx = Math.max(-120, Math.min(120, rawDx));
        const dy = Math.max(-120, Math.min(120, rawDy)) * ySign;
        this.camYaw -= dx * 0.0046 * mouseSens * zoomLookMult;
        this.fpPitch = Math.max(
          -0.85,
          Math.min(0.85, this.fpPitch - dy * 0.0042 * mouseSens * zoomLookMult),
        );
        return;
      }
      return;
    }

    if (!this.isFixedCameraMode()) {
      const tpsZoomMult = Math.max(0.45, 1 - this.adsBlend * 0.42);
      if (this.pointerLocked) {
        const dx = Math.max(-120, Math.min(120, e.movementX || 0));
        const dy = Math.max(-120, Math.min(120, e.movementY || 0)) * ySign;
        this.camYaw -= dx * 0.0058 * mouseSens * tpsZoomMult;
        this.camPitch = Math.max(-0.82, Math.min(1.42, this.camPitch + dy * 0.0048 * mouseSens * tpsZoomMult));
        return;
      }
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (
        e.target !== this.renderer.domElement ||
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT'
      ) {
        this.orbitFreeMoveInitialized = false;
        return;
      }
      if (!this.orbitFreeMoveInitialized) {
        this.orbitDragLastX = e.clientX;
        this.orbitDragLastY = e.clientY;
        this.orbitFreeMoveInitialized = true;
        return;
      }
      const rawDx = e.movementX ? e.movementX : e.clientX - this.orbitDragLastX;
      const rawDy = e.movementY ? e.movementY : e.clientY - this.orbitDragLastY;
      this.orbitDragLastX = e.clientX;
      this.orbitDragLastY = e.clientY;
      const dx = Math.max(-120, Math.min(120, rawDx));
      const dy = Math.max(-120, Math.min(120, rawDy)) * ySign;
      this.camYaw -= dx * 0.0058 * mouseSens * tpsZoomMult;
      this.camPitch = Math.max(-0.82, Math.min(1.42, this.camPitch + dy * 0.0048 * mouseSens * tpsZoomMult));
    }
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (
      this.isSyntheticMouseAfterTouch(e) ||
      this.status !== 'PLAYING' ||
      this.isSoloPaused() ||
      this.tabWheelOpened ||
      this.weaponWheelUiOpen
    ) {
      return;
    }
    const kb = this.getKeybinds();
    const mouseCode = `Mouse${e.button}`;
    if (this.isKratosActive() && kb.kratosHeavy === mouseCode) {
      this.triggerKratosHeavyAttack();
      return;
    }
    if (this.isKratosActive() && kb.kratosLight === mouseCode && e.button !== 0) {
      this.triggerKratosLightAttack();
      return;
    }
    if (e.button === 2) {
      if (this.cameraMode === 'first_person') {
        this.adsHeldMouse = true;
        this.orbitDragLastX = e.clientX;
        this.orbitDragLastY = e.clientY;
        if (!this.pointerLocked && !this.cursorReleased) {
          this.requestCanvasPointerLock('fps');
        }
        this.emitHudSnapshot();
        return;
      }
      if (!this.isFixedCameraMode() && this.isWeaponsUnlocked() && !this.isKratosActive()) {
        this.adsHeldMouse = true;
        this.emitHudSnapshot();
      }
      return;
    }
    if (e.button === 0) {
      if (!this.cursorReleased) {
        if (this.cameraMode === 'first_person' && !this.pointerLocked) {
          this.requestCanvasPointerLock('fps');
        } else if (
          !this.isFixedCameraMode() &&
          !this.pointerLocked &&
          !this.uiOverlayOpen &&
          !this.tabWheelOpened
        ) {
          this.requestCanvasPointerLock('roblox_orbit');
        }
      }
      this.pointerDown = true;
      this.pointerActive = true;
      if (!this.pointerLocked) {
        this.pointerClientX = e.clientX;
        this.pointerClientY = e.clientY;
      }
      if (this.isWeaponsUnlocked()) this.firePlayerWeapon();
      else this.triggerDash();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (this.isSyntheticMouseAfterTouch(e)) return;
    if (e.button === 0) {
      this.pointerDown = false;
    }
    if (e.button === 2) {
      if (this.adsHeldMouse) {
        this.adsHeldMouse = false;
        this.emitHudSnapshot();
      }
      if (this.orbitPointerLockActive) {
        this.endRobloxOrbitDrag();
      }
    }
    if ((e.buttons & 2) === 0 && (e.buttons & 4) === 0) {
      this.orbitDragActive = false;
    }
  };

  private onCanvasTouchStart = (e: TouchEvent): void => {
    this.lastCanvasTouchAt = performance.now();
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      this.activeCanvasTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
    if (this.activeCanvasTouches.size === 2) {
      const pts = Array.from(this.activeCanvasTouches.values());
      this.pinchStartDist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      this.pinchStartZoom = this.camZoom;
    }
  };

  private onCanvasTouchMove = (e: TouchEvent): void => {
    this.lastCanvasTouchAt = performance.now();
    if (this.status !== 'PLAYING' || this.isSoloPaused()) return;
    e.preventDefault();
    const touchSens = this.graphicsSettings.touchSensitivity;
    const ySign = this.graphicsSettings.invertLookY ? -1 : 1;
    if (this.activeCanvasTouches.size === 1) {
      const zoomLookMult =
        this.cameraMode === 'first_person'
          ? Math.max(0.18, this.camera.fov / Math.max(20, this.graphicsSettings.firstPersonFov))
          : 1;
      for (const t of Array.from(e.changedTouches)) {
        const prev = this.activeCanvasTouches.get(t.identifier);
        if (prev) {
          const dx = t.clientX - prev.x;
          const dy = (t.clientY - prev.y) * ySign;
          prev.x = t.clientX;
          prev.y = t.clientY;
          if (this.cameraMode === 'first_person') {
            this.camYaw -= dx * 0.0065 * touchSens * zoomLookMult;
            this.fpPitch = Math.max(
              -0.85,
              Math.min(0.85, this.fpPitch - dy * 0.0055 * touchSens * zoomLookMult),
            );
          } else if (!this.isFixedCameraMode()) {
            this.camYaw -= dx * 0.0075 * touchSens;
            this.camPitch = Math.max(-0.82, Math.min(1.42, this.camPitch + dy * 0.006 * touchSens));
          }
        }
      }
    } else if (this.activeCanvasTouches.size >= 2) {
      for (const t of Array.from(e.changedTouches)) {
        const entry = this.activeCanvasTouches.get(t.identifier);
        if (entry) {
          entry.x = t.clientX;
          entry.y = t.clientY;
        }
      }
      if (this.cameraMode !== 'first_person') {
        const pts = Array.from(this.activeCanvasTouches.values());
        if (pts.length >= 2 && this.pinchStartDist > 0) {
          const curDist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
          this.camZoom = Math.max(0.38, Math.min(3.2, this.pinchStartZoom * (this.pinchStartDist / curDist)));
        }
      }
    }
  };

  private onCanvasTouchEnd = (e: TouchEvent): void => {
    this.lastCanvasTouchAt = performance.now();
    for (const t of Array.from(e.changedTouches)) {
      this.activeCanvasTouches.delete(t.identifier);
    }
    if (this.activeCanvasTouches.size < 2) {
      this.pinchStartDist = 0;
    }
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateRendererPixelRatio();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('touchstart', this.onCanvasTouchStart, { passive: false });
    this.renderer.domElement.addEventListener('touchmove', this.onCanvasTouchMove, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onCanvasTouchEnd);
    this.renderer.domElement.addEventListener('touchcancel', this.onCanvasTouchEnd);
    window.addEventListener('mouseup', this.onMouseUp);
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

  private updatePlayCamera(dt: number, pausedMode = false): void {
    const visualScale = this.getPlayerVisualScale();
    const shakeMult = pausedMode ? 0 : this.graphicsSettings.cameraShakeScale;
    const shakeX = this.screenShake > 0 && shakeMult > 0 ? (Math.random() - 0.5) * this.screenShake * shakeMult : 0;
    const shakeZ = this.screenShake > 0 && shakeMult > 0 ? (Math.random() - 0.5) * this.screenShake * shakeMult : 0;
    const lowGravCam =
      (this.gameMode === 'multiplayer' && this.netLowGravity) ||
      (this.gameMode === 'solo' && this.soloLowGravity);
    const hoverCamY =
      this.player.y +
      (lowGravCam && this.player.grounded ? 0.65 + Math.abs(Math.sin(this.elapsed * 3.5)) * 1.15 : 0);

    this.syncCameraVisibility();

    if (this.cameraMode === 'first_person') {
      const targetAds = this.isAdsActive() ? 1 : 0;
      this.adsBlend = THREE.MathUtils.damp(this.adsBlend, targetAds, 14, dt);
      if (this.adsBlend < 0.002 && targetAds === 0) this.adsBlend = 0;

      const baseFov = this.graphicsSettings.firstPersonFov;
      const desiredFov = baseFov / THREE.MathUtils.lerp(1, this.getDesiredAdsZoom(), this.adsBlend);
      if (Math.abs(this.camera.fov - desiredFov) > 0.04) {
        this.camera.fov = desiredFov;
        this.camera.updateProjectionMatrix();
      }
      this.syncCameraVisibility();

      const eyeY = hoverCamY + visualScale * 3.15;
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const eyeX = this.player.x + forwardX * visualScale * 0.18 + shakeX * 0.25;
      const eyeZ = this.player.z + forwardZ * visualScale * 0.18 + shakeZ * 0.25;

      this.camPos.set(eyeX, eyeY, eyeZ);
      const lookDist = 40;
      const cosP = Math.cos(this.fpPitch);
      this.camLook.set(
        eyeX + forwardX * cosP * lookDist,
        eyeY + Math.sin(this.fpPitch) * lookDist,
        eyeZ + forwardZ * cosP * lookDist,
      );

      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      if (!pausedMode) {
        this.fpRecoil = THREE.MathUtils.damp(this.fpRecoil, 0, 14, dt);
        if (this.fpWeaponAnchor.visible) {
          const moveMag = Math.min(1, Math.hypot(this.player.vx, this.player.vz) / 14);
          const bobScale = 1 - this.adsBlend * 0.72;
          const bobX = Math.cos(this.player.walkCycle * 0.5) * 0.022 * moveMag * bobScale;
          const bobY = Math.abs(Math.sin(this.player.walkCycle)) * 0.024 * moveMag * bobScale;
          const basePosX = THREE.MathUtils.lerp(0.44, 0.0, this.adsBlend);
          const basePosY = THREE.MathUtils.lerp(-0.34, -0.21, this.adsBlend);
          const basePosZ = THREE.MathUtils.lerp(-0.78, -0.58, this.adsBlend);
          const isKratosSwingFp = this.isKratosActive() && this.player.kratosSwingTimer > 0;
          if (isKratosSwingFp) {
            const swingP = 1 - this.player.kratosSwingTimer / Math.max(0.08, this.player.kratosSwingDuration);
            const dir = this.player.kratosSwingCombo % 2 === 0 ? 1 : -1;
            const arcWave = Math.sin(swingP * Math.PI);
            if (this.player.kratosWeapon === 'draupnir_spear') {
              this.fpWeaponAnchor.position.set(
                basePosX + bobX,
                basePosY - bobY,
                basePosZ - arcWave * 0.42,
              );
              this.fpWeaponAnchor.rotation.set(-arcWave * 0.15, 0, 0);
            } else {
              this.fpWeaponAnchor.position.set(
                basePosX + bobX - arcWave * 0.24 * dir,
                basePosY - bobY + arcWave * 0.08,
                basePosZ - arcWave * 0.22,
              );
              this.fpWeaponAnchor.rotation.set(-arcWave * 0.85, arcWave * 0.9 * dir, 0.55 * dir * arcWave);
            }
          } else {
            this.fpWeaponAnchor.position.set(
              basePosX + bobX,
              basePosY - bobY + this.fpRecoil * 0.025,
              basePosZ + this.fpRecoil * 0.11,
            );
            this.fpWeaponAnchor.rotation.set(this.fpRecoil * 0.12, 0, -bobX * 0.8);
          }
          if (this.fpWeaponSpinGroup && !this.isKratosActive()) {
            const firing = this.pointerDown || this.touchMove.firing;
            const isAdminGun = Boolean(WEAPONS[this.player.weaponIndex]?.adminOnly);
            this.fpWeaponSpinGroup.rotation.z += dt * (firing ? (isAdminGun ? 48 : 28) : isAdminGun ? 8 : 3.5);
          }
        }
      }

      this.keyLight.position.set(this.player.x + 65, 130, this.player.z + 45);
      this.keyLight.target.position.set(this.player.x, 0, this.player.z);
    } else {
      const targetTpsAds =
        !this.isFixedCameraMode() && this.isWeaponsUnlocked() && !this.isKratosActive() && this.isAdsActive()
          ? 1
          : 0;
      this.adsBlend = THREE.MathUtils.damp(this.adsBlend, targetTpsAds, 14, dt);
      if (this.adsBlend < 0.002 && targetTpsAds === 0) this.adsBlend = 0;

      const baseThirdFov = this.graphicsSettings.thirdPersonFov;
      const desiredThirdFov = baseThirdFov / THREE.MathUtils.lerp(1, this.getDesiredAdsZoom(), this.adsBlend);
      if (Math.abs(this.camera.fov - desiredThirdFov) > 0.04) {
        this.camera.fov = desiredThirdFov;
        this.camera.updateProjectionMatrix();
      }
      let targetYaw = this.camYaw;
      let targetPitch = this.camPitch;
      let baseDist = (23 + visualScale * 6.5) * this.camZoom;
      let shoulderRight = 0;
      let lookAhead = 0;
      let lookYOffset = visualScale * 1.5;

      if (this.cameraMode === 'gta_very_close') {
        baseDist = (8.8 + visualScale * 3.1) * this.camZoom;
        targetPitch = Math.max(-0.78, Math.min(0.95, this.camPitch * 0.72));
        shoulderRight = visualScale * 1.65;
        lookAhead = visualScale * 6.0;
        lookYOffset = visualScale * 2.55;
      } else if (this.cameraMode === 'gta_close') {
        baseDist = (13.5 + visualScale * 4.4) * this.camZoom;
        targetPitch = Math.max(-0.78, Math.min(1.12, this.camPitch * 0.8));
        shoulderRight = visualScale * 1.45;
        lookAhead = visualScale * 6.5;
        lookYOffset = visualScale * 2.45;
      } else if (this.cameraMode === 'gta_medium') {
        baseDist = (23 + visualScale * 6.5) * this.camZoom;
        targetPitch = Math.max(-0.78, Math.min(1.28, this.camPitch * 0.92));
        shoulderRight = visualScale * 1.35;
        lookAhead = visualScale * 7.0;
        lookYOffset = visualScale * 2.35;
      } else if (this.cameraMode === 'gta_far') {
        baseDist = (37 + visualScale * 10.0) * this.camZoom;
        targetPitch = Math.max(-0.78, Math.min(1.36, this.camPitch * 1.02));
        shoulderRight = visualScale * 1.25;
        lookAhead = visualScale * 7.5;
        lookYOffset = visualScale * 2.2;
      } else if (this.cameraMode === 'gta_ultra_far') {
        baseDist = (55 + visualScale * 14.0) * this.camZoom;
        targetPitch = Math.max(-0.78, Math.min(1.42, this.camPitch * 1.12));
        shoulderRight = visualScale * 1.1;
        lookAhead = visualScale * 8.0;
        lookYOffset = visualScale * 2.0;
      } else if (this.cameraMode === 'fixed_rear') {
        const displayRot = this.isWeaponsUnlocked() ? this.player.aimAngle : this.player.facingAngle;
        const desiredYaw = displayRot + Math.PI;
        let diff = desiredYaw - this.fixedRearYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.fixedRearYaw += diff * Math.min(1, dt * 4.8);
        targetYaw = this.fixedRearYaw;
        targetPitch = 0.36;
        baseDist = (19 + visualScale * 5.8) * this.camZoom;
        lookAhead = visualScale * 1.8;
        lookYOffset = visualScale * 2.0;
      } else if (this.cameraMode === 'fixed_iso') {
        targetYaw = Math.PI * 0.25;
        targetPitch = 0.78;
        baseDist = (32 + visualScale * 8.5) * this.camZoom;
      } else if (this.cameraMode === 'fixed_top') {
        targetYaw = 0;
        targetPitch = 1.44;
        baseDist = (46 + visualScale * 11.5) * this.camZoom;
      }

      if (!this.isFixedCameraMode()) {
        // Pull camera slightly tighter over the shoulder when holding RMB ADS
        if (this.adsBlend > 0.001) {
          baseDist *= THREE.MathUtils.lerp(1, 0.72, this.adsBlend);
          shoulderRight *= THREE.MathUtils.lerp(1, 1.18, this.adsBlend);
        }
        // Smoothly follow player position while keeping mouse rotation instantaneous and parallax-accurate
        if (Math.hypot(this.camAnchor.x - this.player.x, this.camAnchor.z - this.player.z) > 40) {
          this.camAnchor.set(this.player.x, hoverCamY, this.player.z);
        } else {
          const camDamp = 18.0 / Math.max(0.4, this.graphicsSettings.cameraSmoothness);
          this.camAnchor.x = THREE.MathUtils.damp(this.camAnchor.x, this.player.x, camDamp, dt);
          this.camAnchor.y = THREE.MathUtils.damp(this.camAnchor.y, hoverCamY, camDamp, dt);
          this.camAnchor.z = THREE.MathUtils.damp(this.camAnchor.z, this.player.z, camDamp, dt);
        }

        const pivotCamY = this.camAnchor.y + lookYOffset;
        const horizDist = Math.cos(targetPitch) * baseDist;
        const rawCamY = pivotCamY + Math.sin(targetPitch) * baseDist;
        const minGroundCamY = Math.max(0.65, this.camAnchor.y + 0.65);
        const camHeight = Math.max(minGroundCamY, rawCamY);
        const clampedUpOffset = Math.max(0, camHeight - rawCamY);
        const lookY =
          targetPitch < 0
            ? pivotCamY + clampedUpOffset - Math.sin(targetPitch) * (lookAhead + baseDist * 0.28)
            : pivotCamY;
        const offsetX = Math.sin(targetYaw) * horizDist + Math.cos(targetYaw) * shoulderRight;
        const offsetZ = Math.cos(targetYaw) * horizDist - Math.sin(targetYaw) * shoulderRight;
        const lookX =
          this.camAnchor.x - Math.sin(targetYaw) * lookAhead + Math.cos(targetYaw) * (shoulderRight * 0.88);
        const lookZ =
          this.camAnchor.z - Math.cos(targetYaw) * lookAhead - Math.sin(targetYaw) * (shoulderRight * 0.88);

        let desiredCamX = this.camAnchor.x + offsetX + shakeX;
        let desiredCamY = camHeight;
        let desiredCamZ = this.camAnchor.z + offsetZ + shakeZ;

        // Real TPS camera collision against buildings so camera never clips inside walls
        const pivotY = this.camAnchor.y + Math.max(1.8, visualScale * 2.1);
        const camRayDx = desiredCamX - this.camAnchor.x;
        const camRayDy = desiredCamY - pivotY;
        const camRayDz = desiredCamZ - this.camAnchor.z;
        const camRayLen = Math.hypot(camRayDx, camRayDy, camRayDz);
        if (camRayLen > 2.4) {
          const camWallHit = this.raycastBuildings(
            this.camAnchor.x,
            pivotY,
            this.camAnchor.z,
            camRayDx / camRayLen,
            camRayDy / camRayLen,
            camRayDz / camRayLen,
            camRayLen,
            0.35,
          );
          if (camWallHit) {
            const safeT = Math.max(2.2, camWallHit.dist - 0.85) / camRayLen;
            desiredCamX = this.camAnchor.x + camRayDx * safeT;
            desiredCamY = Math.max(0.65, pivotY + camRayDy * safeT);
            desiredCamZ = this.camAnchor.z + camRayDz * safeT;
          }
        }

        this.camPos.set(desiredCamX, desiredCamY, desiredCamZ);
        this.camLook.set(lookX, lookY, lookZ);
      } else {
        const horizDist = Math.cos(targetPitch) * baseDist;
        const camHeight = hoverCamY + Math.max(2.5, Math.sin(targetPitch) * baseDist + visualScale * 1.5);
        const lookY = hoverCamY + lookYOffset;
        const offsetX = Math.sin(targetYaw) * horizDist + Math.cos(targetYaw) * shoulderRight;
        const offsetZ = Math.cos(targetYaw) * horizDist - Math.sin(targetYaw) * shoulderRight;
        const lookX = this.player.x - Math.sin(targetYaw) * lookAhead + Math.cos(targetYaw) * (shoulderRight * 0.65);
        const lookZ = this.player.z - Math.cos(targetYaw) * lookAhead - Math.sin(targetYaw) * (shoulderRight * 0.65);

        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, this.player.x + offsetX + shakeX, 10.0, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, camHeight, 10.0, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, this.player.z + offsetZ + shakeZ, 10.0, dt);

        this.camLook.x = THREE.MathUtils.damp(this.camLook.x, lookX, 11.0, dt);
        this.camLook.y = THREE.MathUtils.damp(this.camLook.y, lookY, 11.0, dt);
        this.camLook.z = THREE.MathUtils.damp(this.camLook.z, lookZ, 11.0, dt);
      }

      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.updateMatrixWorld();

      this.keyLight.position.set(this.player.x + 65, 130, this.player.z + 45);
      this.keyLight.target.position.set(this.player.x, 0, this.player.z);
    }

    this.playerLight.position.set(this.player.x, 4 + visualScale * 2.5, this.player.z);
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
    const minFrameMs =
      this.cap30Fps || this.graphicsSettings.fpsLimit === '30'
        ? 31
        : this.graphicsSettings.fpsLimit === '60'
          ? 15.2
          : 0;
    if (minFrameMs > 0 && !this.isSoftwareGl && this.lastRenderTime > 0 && now - this.lastRenderTime < minFrameMs) {
      this.scheduleNextFrame();
      return;
    }
    this.lastRenderTime = now;
    this.fpsFrames++;
    if (this.fpsLastSampleAt === 0) {
      this.fpsLastSampleAt = now;
    } else if (now - this.fpsLastSampleAt >= 450) {
      this.currentFps = Math.max(1, Math.round((this.fpsFrames * 1000) / (now - this.fpsLastSampleAt)));
      this.fpsFrames = 0;
      this.fpsLastSampleAt = now;
    }
    if (!this.lastTime) this.lastTime = now;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const realDt = Math.min(0.5, Math.max(0.001, rawDt));
    const dt = Math.min(0.05, realDt);

    this.updateSimulation(dt, realDt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private stepParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.vy -= (pt.gravity ?? 22) * dt;
      pt.y += pt.vy * dt;
      if (pt.y <= 0.2) {
        pt.y = 0.2;
        if (pt.bounceFloor && pt.vy < -2) {
          pt.vy = Math.abs(pt.vy) * 0.42;
          pt.vx *= 0.72;
          pt.vz *= 0.72;
        } else {
          pt.vy = 0;
        }
      }
      pt.z += pt.vz * dt;
      pt.life -= dt;
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      const tNorm = Math.max(0.01, pt.life / pt.maxLife);
      const scaleVal = pt.growRate
        ? (pt.baseScale ?? 1) * (1 + (1 - tNorm) * pt.growRate) * Math.min(1, tNorm * 2.2)
        : (pt.baseScale ?? 1) * tNorm;
      pt.mesh.scale.setScalar(Math.max(0.01, scaleVal));
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.explosionRings.length - 1; i >= 0; i--) {
      const er = this.explosionRings[i];
      er.life -= dt;
      const p = 1 - Math.max(0, er.life / er.maxLife);
      er.mesh.scale.setScalar(0.8 + p * er.endScale);
      const mat = er.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - p) * 0.85);
      if (er.life <= 0) {
        this.fxGroup.remove(er.mesh);
        mat.dispose();
        this.explosionRings.splice(i, 1);
      }
    }

    for (let i = this.explosionFlashes.length - 1; i >= 0; i--) {
      const ef = this.explosionFlashes[i];
      ef.life -= dt;
      ef.light.intensity = Math.max(0, ef.maxIntensity * (ef.life / ef.maxLife));
      if (ef.life <= 0) {
        this.fxGroup.remove(ef.light);
        this.explosionFlashes.splice(i, 1);
      }
    }
  }

  private stepThematicAnimationsAndParticles(dt: number, anchorX: number, anchorZ: number): void {
    if (this.thematicAnimatedMeshes.length > 0) {
      for (const item of this.thematicAnimatedMeshes) {
        if (item.kind === 'spin') {
          item.mesh.rotation.y = this.elapsed * 1.6 + item.phase;
        } else if (item.kind === 'bob') {
          item.mesh.position.y = item.baseY + Math.sin(this.elapsed * 2.1 + item.phase) * 0.85;
          item.mesh.rotation.y = this.elapsed * 0.9 + item.phase;
        } else if (item.kind === 'flicker') {
          const pulse = 0.88 + Math.sin(this.elapsed * 11 + item.phase * 3) * 0.16;
          item.mesh.scale.set(pulse, 0.9 + (pulse - 0.88) * 1.6, pulse);
        }
      }
    }

    const themeId = this.globalTheme?.id;
    const hasFireworks =
      themeId === 'ano_novo' ||
      themeId === 'carnaval' ||
      themeId === 'independencia' ||
      themeId === 'copa' ||
      themeId === 'dia_criancas' ||
      themeId === 'pascoa' ||
      themeId === 'proclamacao' ||
      themeId === 'olimpiadas_ouro' ||
      themeId === 'velho_egito' ||
      themeId === 'reino_doce';

    if (hasFireworks && !this.netActiveEvent && !this.potatoMode) {
      this.thematicFireworkTimer -= dt;
      if (this.thematicFireworkTimer <= 0) {
        this.thematicFireworkTimer = 1.35;
        const fxX = anchorX + (Math.random() - 0.5) * 110;
        const fxZ = anchorZ + (Math.random() - 0.5) * 110;
        const isBrazilTheme = themeId === 'independencia' || themeId === 'copa' || themeId === 'proclamacao';
        const fwPalette = isBrazilTheme
          ? [0x22c55e, 0xfacc15, 0x3b82f6, 0xffffff]
          : themeId === 'pascoa' || themeId === 'reino_doce'
            ? [0xf472b6, 0x5eead4, 0xfde047, 0x38bdf8]
            : themeId === 'olimpiadas_ouro' || themeId === 'velho_egito'
              ? [0xfacc15, 0xfef08a, 0x38bdf8, 0xf59e0b]
              : [0xfacc15, 0x38bdf8, 0xf472b6, 0x34d399, 0xa855f7];
        const fwColor = fwPalette[Math.floor(Math.random() * fwPalette.length)];
        this.createParticles(fxX, 22 + Math.random() * 14, fxZ, fwColor, 14, 22);
      }
    }

    if (this.currentParticleMode !== 'none') {
      this.eventParticleTimer -= dt;
      if (this.eventParticleTimer <= 0) {
        this.eventParticleTimer = this.potatoMode ? 0.45 : 0.13;
        const px = anchorX + (Math.random() - 0.5) * 85;
        const pz = anchorZ + (Math.random() - 0.5) * 85;
        const py = this.currentParticleMode === 'fire' ? 1.5 : 18 + Math.random() * 14;
        const paletteMap: Record<AbuseParticleMode, number[]> = {
          none: [0xffffff],
          snow: [0xe0f2fe, 0xffffff],
          confetti: [0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399, 0xa855f7],
          fire: [0xf97316, 0xef4444, 0xfacc15],
          bats: [0x9333ea, 0x18181b, 0xf97316],
          toxic: [0xa3e635, 0x4d7c0f],
          stars: [0xfef08a, 0x38bdf8, 0xc084fc],
          lightning: [0x38bdf8, 0x22d3ee, 0xfef08a],
        };
        const colors = paletteMap[this.currentParticleMode] || [0xffffff];
        const chosenColor = colors[Math.floor(Math.random() * colors.length)];
        this.createParticles(
          px,
          py,
          pz,
          chosenColor,
          this.potatoMode ? 1 : 2,
          this.currentParticleMode === 'snow' ? 5 : 11,
        );
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearBossTimers();
    if (this.tabHoldTimer !== null) {
      window.clearTimeout(this.tabHoldTimer);
      this.tabHoldTimer = null;
    }
    this.tabHeld = false;
    this.tabWheelOpened = false;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);

    this.exitPointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('touchstart', this.onCanvasTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onCanvasTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onCanvasTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.onCanvasTouchEnd);
    window.removeEventListener('mouseup', this.onMouseUp);

    this.net.disconnect();
    this.sound.dispose();
    this.clearBullets(this.enemyBullets);
    this.clearBullets(this.playerBullets);
    this.clearBullets(this.remoteBullets);
    this.clearThrowables();
    this.clearKratosRunics();
    this.envRT?.dispose();
    this.shadowTex.dispose();
    this.surfaceBumpTex.dispose();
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
    this.cayoOceanTex.dispose();
    this.volcanicFloorTex.dispose();
    this.volcanicEmissiveTex.dispose();
    this.spaceFloorTex.dispose();
    this.spaceEmissiveTex.dispose();
    this.thematicFloorCache.forEach((set) => {
      set.map.dispose();
      set.emissiveMap?.dispose();
    });
    this.thematicFloorCache.clear();
    this.particleMaterials.forEach((m) => m.dispose());
    this.particleMaterials.clear();
    this.bulletGeo.dispose();
    this.tracerGeo.dispose();
    this.shockwaveRingGeo.dispose();
    this.meleeSlashGeo.dispose();
    this.fireballGeo.dispose();
    this.particleGeo.dispose();
    this.rubbleGeo.dispose();
    this.rubbleMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
