import * as THREE from 'three';
import type { SkinId } from './types';

export interface PapaPauSkinControls {
  baseSkinHex: number;
  baseEyeColorHex: number;
  baseEyeEmissiveHex: number;
  skinMat: THREE.MeshStandardMaterial;
  clothMat: THREE.MeshStandardMaterial;
  clawMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  mawMat: THREE.MeshStandardMaterial;
  suitMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  tieMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  hatBandMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  facialHairMat: THREE.MeshStandardMaterial;
  loinclothMesh: THREE.Mesh;
  hairSpikesGroup: THREE.Group;
  ribGroup: THREE.Group;
  monsterEyesGroup: THREE.Group;
  humanEyesGroup: THREE.Group;
  skullEyesGroup: THREE.Group;
  monsterMawGroup: THREE.Group;
  humanFaceGroup: THREE.Group;
  mustacheMesh: THREE.Mesh;
  skullSmileGroup: THREE.Group;
  clawGroups: THREE.Group[];
  handGroups: THREE.Group[];
  monsterFootMeshes: THREE.Mesh[];
  dressShoeMeshes: THREE.Mesh[];
  suitGroup: THREE.Group;
  glassesGroup: THREE.Group;
  fedoraGroup: THREE.Group;
  blondeHairGroup: THREE.Group;
  capeGroup: THREE.Group;
  crowGroup: THREE.Group;
}

export interface PapaPauRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  jaw: THREE.Group;
  weaponMount: THREE.Group;
  microSmgMesh: THREE.Group;
  smgMesh: THREE.Group;
  shotgunMesh: THREE.Group;
  minigunMesh: THREE.Group;
  minigunBarrels: THREE.Group;
  plasmaMesh: THREE.Group;
  rocketMesh: THREE.Group;
  adminMinigunMesh: THREE.Group;
  adminMinigunBarrels: THREE.Group;
  skinMats: THREE.MeshStandardMaterial[];
  eyeMats: THREE.MeshStandardMaterial[];
  skinControls: PapaPauSkinControls;
  furyAura: THREE.Mesh;
  shieldMesh: THREE.Mesh;
}

export function createPapaPauRig(shadowTex: THREE.Texture): PapaPauRig {
  const group = new THREE.Group();

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  group.add(shadowPlane);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x8e9093,
    roughness: 0.82,
    metalness: 0.05,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0e,
    roughness: 0.94,
    metalness: 0.02,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.28,
    metalness: 0.35,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0xa3e635,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.1,
  });
  const mawMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x450a0a,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.05,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.22,
    metalness: 0.25,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
  });
  const humanMouthMat = new THREE.MeshStandardMaterial({
    color: 0x4a251d,
    roughness: 0.7,
  });
  const facialHairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
  });
  const skullCavityMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
  });

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const monsterFootMeshes: THREE.Mesh[] = [];
  const dressShoeMeshes: THREE.Mesh[] = [];

  // Left & Right articulated legs (pivoted at hip y = 1.45)
  const buildLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 1.45, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), skinMat);
    thigh.position.y = -0.35;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.65, 6, 10), skinMat);
    shin.position.y = -0.95;
    shin.castShadow = true;
    leg.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.55), clawMat);
    foot.position.set(0, -1.36, 0.14);
    foot.castShadow = true;
    monsterFootMeshes.push(foot);
    leg.add(foot);

    const dressShoe = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.2, 0.58), shoeMat);
    dressShoe.position.set(0, -1.36, 0.15);
    dressShoe.castShadow = true;
    dressShoe.visible = false;
    dressShoeMeshes.push(dressShoe);
    leg.add(dressShoe);

    return leg;
  };

  const leftLeg = buildLeg(-0.34);
  const rightLeg = buildLeg(0.34);
  bodyGroup.add(leftLeg, rightLeg);

  // Gaunt Ribbed Torso (y = 1.45 .. 2.75)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.38, 1.32, 10), skinMat);
  torso.position.y = 2.1;
  torso.scale.set(1.12, 1, 0.72);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Tattered dark loincloth (hidden when wearing suits)
  const loincloth = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.64, 0.72, 7), clothMat);
  loincloth.position.y = 1.38;
  loincloth.scale.set(1.05, 1, 0.76);
  loincloth.castShadow = true;
  bodyGroup.add(loincloth);

  // Rib ridges on chest (grouped for skin toggling)
  const ribGroup = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.42 - r * 0.04, 0.04, 6, 14, Math.PI), clawMat);
    rib.position.set(0, 2.38 - r * 0.22, 0.25);
    rib.rotation.x = Math.PI * 0.15;
    ribGroup.add(rib);
  }
  bodyGroup.add(ribGroup);

  // Head + Skull + Hair Tufts + Modular Eyes & Mouths
  const head = new THREE.Group();
  head.position.set(0, 3.05, 0.08);
  bodyGroup.add(head);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.92, 0.82), skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  // Three wild top hair spikes
  const hairSpikesGroup = new THREE.Group();
  for (let h = -1; h <= 1; h++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 5), clothMat);
    spike.position.set(h * 0.18, 0.58, 0);
    spike.rotation.z = -h * 0.25;
    hairSpikesGroup.add(spike);
  }
  head.add(hairSpikesGroup);

  // Monster eye sockets + bulging glowing pupils
  const monsterEyesGroup = new THREE.Group();
  [-0.22, 0.22].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), clothMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.set(ex, 0.12, 0.39);
    monsterEyesGroup.add(socket);

    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyeMat);
    glow.position.set(ex, 0.12, 0.42);
    monsterEyesGroup.add(glow);
  });
  head.add(monsterEyesGroup);

  // Clean recessed human eyes (sit safely behind sunglasses when glasses are active)
  const humanEyesGroup = new THREE.Group();
  [-0.19, 0.19].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.03), scleraMat);
    sclera.position.set(ex, 0.13, 0.402);
    humanEyesGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    iris.position.set(ex, 0.13, 0.408);
    humanEyesGroup.add(iris);
  });
  humanEyesGroup.visible = false;
  head.add(humanEyesGroup);

  // Exu Caveira dark skull eye sockets + glowing pupils
  const skullEyesGroup = new THREE.Group();
  [-0.2, 0.2].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.05, 12), skullCavityMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.set(ex, 0.13, 0.395);
    skullEyesGroup.add(socket);

    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    ember.position.set(ex, 0.13, 0.415);
    skullEyesGroup.add(ember);
  });
  skullEyesGroup.visible = false;
  head.add(skullEyesGroup);

  // Monster Maw (upper lip + articulated jaw with fangs) - hidden on non-monster skins
  const monsterMawGroup = new THREE.Group();
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.14), mawMat);
  upperLip.position.set(0, -0.18, 0.4);
  monsterMawGroup.add(upperLip);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.26, 0.28);
  monsterMawGroup.add(jaw);

  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.28), mawMat);
  lowerJaw.position.set(0, -0.06, 0.08);
  jaw.add(lowerJaw);

  [-0.16, 0, 0.16].forEach((tx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), toothMat);
    fang.position.set(tx, 0.08, 0.18);
    jaw.add(fang);
  });
  head.add(monsterMawGroup);

  // Clean human closed mouth & optional mustache
  const humanFaceGroup = new THREE.Group();
  const noseHint = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.06), skinMat);
  noseHint.position.set(0, 0.0, 0.42);
  const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.03), humanMouthMat);
  mouthLine.position.set(0, -0.22, 0.41);
  const mustacheMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.045), facialHairMat);
  mustacheMesh.position.set(0, -0.13, 0.415);
  humanFaceGroup.add(noseHint, mouthLine, mustacheMesh);
  humanFaceGroup.visible = false;
  head.add(humanFaceGroup);

  // Exu Caveira crisp recessed skull grin
  const skullSmileGroup = new THREE.Group();
  const skullJawCavity = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.04), skullCavityMat);
  skullJawCavity.position.set(0, -0.2, 0.402);
  skullSmileGroup.add(skullJawCavity);
  [-0.14, -0.05, 0.05, 0.14].forEach((sx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.105, 0.05), toothMat);
    tooth.position.set(sx, -0.2, 0.412);
    skullSmileGroup.add(tooth);
  });
  const skullNose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 3), skullCavityMat);
  skullNose.position.set(0, -0.03, 0.415);
  skullSmileGroup.add(skullNose);
  skullSmileGroup.visible = false;
  head.add(skullSmileGroup);

  const clawGroups: THREE.Group[] = [];
  const handGroups: THREE.Group[] = [];

  // Arms + Claws + Human Hands
  const buildArm = (xOffset: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 2.55, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.65, 6, 10), skinMat);
    upper.position.y = -0.35;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.65, 6, 10), skinMat);
    forearm.position.set(0, -0.92, 0.22);
    forearm.rotation.x = -0.45;
    forearm.castShadow = true;
    arm.add(forearm);

    const claws = new THREE.Group();
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 4), clawMat);
      claw.position.set(c * 0.07, -1.32, 0.44);
      claw.rotation.x = Math.PI * 0.85;
      claws.add(claw);
    }
    clawGroups.push(claws);
    arm.add(claws);

    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), skinMat);
    palm.position.set(0, -1.24, 0.37);
    palm.castShadow = true;
    hand.add(palm);
    hand.visible = false;
    handGroups.push(hand);
    arm.add(hand);

    return arm;
  };

  const leftArm = buildArm(-0.74);
  const rightArm = buildArm(0.74);
  bodyGroup.add(leftArm, rightArm);

  // Weapon Mount (visible in Phase 2 & 3)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0.08, -1.05, 0.38);
  weaponMount.rotation.x = 0.35;
  weaponMount.visible = false;
  rightArm.add(weaponMount);

  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.24 });
  const gunDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.3 });
  const gunAccent = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.32 });
  const plasmaGlow = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const rocketAccent = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.38 });

  // 0: Micro-SMG (compact tactical machine pistol)
  const microSmgMesh = new THREE.Group();
  const uziBody = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.65), gunDark);
  uziBody.position.z = 0.32;
  const uziBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), gunMetal);
  uziBarrel.rotation.x = Math.PI / 2;
  uziBarrel.position.z = 0.82;
  const uziClip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.14), plasmaGlow);
  uziClip.position.set(0, -0.3, 0.34);
  const uziSight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.16), plasmaGlow);
  uziSight.position.set(0, 0.16, 0.34);
  microSmgMesh.add(uziBody, uziBarrel, uziClip, uziSight);

  // 1: SMG
  const smgMesh = new THREE.Group();
  const smgBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 1.05), gunMetal);
  smgBody.position.z = 0.45;
  const smgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), gunMetal);
  smgBarrel.rotation.x = Math.PI / 2;
  smgBarrel.position.z = 1.15;
  const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.18), gunAccent);
  smgMag.position.set(0, -0.24, 0.5);
  smgMesh.add(smgBody, smgBarrel, smgMag);

  // 2: Shotgun
  const shotgunMesh = new THREE.Group();
  const sgBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 1.25), gunMetal);
  sgBody.position.z = 0.55;
  const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.45), gunAccent);
  sgPump.position.set(0, -0.06, 0.85);
  shotgunMesh.add(sgBody, sgPump);

  // 3: Heavy Rotary Minigun
  const minigunMesh = new THREE.Group();
  const mgHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.72, 10), gunDark);
  mgHousing.rotation.x = Math.PI / 2;
  mgHousing.position.z = 0.38;
  const mgDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), gunAccent);
  mgDrum.position.set(-0.22, -0.18, 0.4);
  const minigunBarrels = new THREE.Group();
  minigunBarrels.position.z = 1.05;
  for (let b = 0; b < 6; b++) {
    const a = (Math.PI * 2 * b) / 6;
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.95, 6), gunMetal);
    brl.rotation.x = Math.PI / 2;
    brl.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0);
    minigunBarrels.add(brl);
  }
  const mgClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), gunAccent);
  mgClamp.rotation.x = Math.PI / 2;
  mgClamp.position.z = 0.32;
  minigunBarrels.add(mgClamp);
  minigunMesh.add(mgHousing, mgDrum, minigunBarrels);

  // 4: Plasma Cannon
  const plasmaMesh = new THREE.Group();
  const plBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.35), gunDark);
  plBody.position.z = 0.58;
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 12), plasmaGlow);
    coil.position.z = 0.62 + c * 0.32;
    plasmaMesh.add(coil);
  }
  const plCore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.15, 8), plasmaGlow);
  plCore.rotation.x = Math.PI / 2;
  plCore.position.z = 0.9;
  plasmaMesh.add(plBody, plCore);

  // 5: Rocket Launcher
  const rocketMesh = new THREE.Group();
  const rlTube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.75, 12), gunMetal);
  rlTube.rotation.x = Math.PI / 2;
  rlTube.position.z = 0.55;
  const rlWarhead = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 10), rocketAccent);
  rlWarhead.rotation.x = Math.PI / 2;
  rlWarhead.position.z = 1.55;
  rocketMesh.add(rlTube, rlWarhead);

  // 6: Admin Minigun (8-barrel crimson-gold super Gatling)
  const adminMinigunMesh = new THREE.Group();
  const adminGlow = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.0,
    roughness: 0.18,
  });
  const amHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.9, 12), gunDark);
  amHousing.rotation.x = Math.PI / 2;
  amHousing.position.z = 0.42;
  const amCore = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.56), adminGlow);
  amCore.position.set(0, 0.14, 0.48);
  const amDrumL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 12), gunAccent);
  amDrumL.position.set(-0.34, -0.18, 0.45);
  const amDrumR = amDrumL.clone();
  amDrumR.position.x = 0.34;
  const adminMinigunBarrels = new THREE.Group();
  adminMinigunBarrels.position.z = 1.25;
  for (let b = 0; b < 8; b++) {
    const a = (Math.PI * 2 * b) / 8;
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.25, 6), b % 2 === 0 ? gunAccent : gunMetal);
    brl.rotation.x = Math.PI / 2;
    brl.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0);
    adminMinigunBarrels.add(brl);
  }
  const amRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 14), adminGlow);
  amRing.position.z = 0.46;
  adminMinigunBarrels.add(amRing);
  adminMinigunMesh.add(amHousing, amCore, amDrumL, amDrumR, adminMinigunBarrels);

  weaponMount.add(microSmgMesh, smgMesh, shotgunMesh, minigunMesh, plasmaMesh, rocketMesh, adminMinigunMesh);

  // --- Skin Modular Accessories ---
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.55, metalness: 0.1 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.55, metalness: 0.08 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.2 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.9, roughness: 0.12 });
  const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.55 });

  // Suit outfit (jacket, shirt, tie, pocket square, angled upper+forearm sleeves, cuffs, trousers overlay)
  const suitGroup = new THREE.Group();
  const suitJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 1.38, 10), suitMat);
  suitJacket.position.y = 2.08;
  suitJacket.scale.set(1.16, 1, 0.78);
  suitJacket.castShadow = true;
  const suitShirt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.12), shirtMat);
  suitShirt.position.set(0, 2.22, 0.42);
  const suitTie = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.92, 0.14), tieMat);
  suitTie.position.set(0, 2.15, 0.46);
  const suitPocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.08), tieMat);
  suitPocket.position.set(0.32, 2.42, 0.43);
  suitGroup.add(suitJacket, suitShirt, suitTie, suitPocket);

  const buildSuitSleeve = (): THREE.Group => {
    const sleeve = new THREE.Group();
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.74, 8), suitMat);
    upperSleeve.position.y = -0.35;
    upperSleeve.castShadow = true;
    const foreSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.68, 8), suitMat);
    foreSleeve.position.set(0, -0.89, 0.21);
    foreSleeve.rotation.x = -0.45;
    foreSleeve.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.144, 0.1, 8), shirtMat);
    cuff.position.set(0, -1.16, 0.33);
    cuff.rotation.x = -0.45;
    sleeve.add(upperSleeve, foreSleeve, cuff);
    return sleeve;
  };

  const sleeveL = buildSuitSleeve();
  leftArm.add(sleeveL);
  const sleeveR = buildSuitSleeve();
  rightArm.add(sleeveR);
  const pantL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.175, 1.28, 8), suitMat);
  pantL.position.y = -0.68;
  leftLeg.add(pantL);
  const pantR = pantL.clone();
  rightLeg.add(pantR);
  suitGroup.visible = false;
  sleeveL.visible = false;
  sleeveR.visible = false;
  pantL.visible = false;
  pantR.visible = false;
  bodyGroup.add(suitGroup);

  // Sync arm/leg overlays with suitGroup visibility cleanly via proxy
  const updateSuitAttachmentVisibility = (visible: boolean) => {
    suitJacket.visible = visible;
    suitShirt.visible = visible;
    suitTie.visible = visible;
    suitPocket.visible = visible;
    sleeveL.visible = visible;
    sleeveR.visible = visible;
    pantL.visible = visible;
    pantR.visible = visible;
  };
  Object.defineProperty(suitGroup, 'visible', {
    get() {
      return suitJacket.visible;
    },
    set(val: boolean) {
      updateSuitAttachmentVisibility(val);
    },
  });
  updateSuitAttachmentVisibility(false);

  // Sunglasses (El Rubio & Men in Suits) — positioned cleanly in front of humanEyesGroup
  const glassesGroup = new THREE.Group();
  const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), lensMat);
  lensL.position.set(-0.21, 0.13, 0.475);
  const lensR = lensL.clone();
  lensR.position.x = 0.21;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), goldTrimMat);
  bridge.position.set(0, 0.16, 0.485);
  const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.52), goldTrimMat);
  templeL.position.set(-0.43, 0.16, 0.22);
  const templeR = templeL.clone();
  templeR.position.x = 0.43;
  glassesGroup.add(lensL, lensR, bridge, templeL, templeR);
  glassesGroup.visible = false;
  head.add(glassesGroup);

  // Fedora / Panamá / Cartola Hat (Exu Bolinha, Exu Caveira, Zé Pilintra)
  const fedoraGroup = new THREE.Group();
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 18), hatMat);
  hatBrim.position.set(0, 0.48, 0);
  hatBrim.rotation.z = -0.05;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.46, 14), hatMat);
  hatCrown.position.set(0, 0.72, 0);
  hatCrown.rotation.z = -0.05;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.55, 0.11, 14), hatBandMat);
  hatBand.position.set(0, 0.54, 0);
  hatBand.rotation.z = -0.05;
  fedoraGroup.add(hatBrim, hatCrown, hatBand);
  fedoraGroup.visible = false;
  head.add(fedoraGroup);

  // El Rubio Blonde Hair + Gold Chain
  const blondeHairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.88), blondeMat);
  hairTop.position.set(0, 0.52, -0.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 0.22), blondeMat);
  hairBack.position.set(0, 0.2, -0.38);
  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 6, 16), goldTrimMat);
  goldChain.rotation.x = Math.PI * 0.46;
  goldChain.position.set(0, -0.52, 0.1);
  blondeHairGroup.add(hairTop, hairBack, goldChain);
  blondeHairGroup.visible = false;
  head.add(blondeHairGroup);

  // Exu Caveira Mystic Cape
  const capeGroup = new THREE.Group();
  const capeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.35, 10, 1, true), hatMat);
  capeMesh.position.set(0, 1.68, -0.35);
  capeMesh.rotation.x = 0.18;
  capeMesh.material.side = THREE.DoubleSide;
  capeGroup.add(capeMesh);
  capeGroup.visible = false;
  bodyGroup.add(capeGroup);

  // Corvo #67 Beak & Crest
  const crowGroup = new THREE.Group();
  const crowBeak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 6), goldTrimMat);
  crowBeak.rotation.x = Math.PI / 2;
  crowBeak.position.set(0, -0.04, 0.68);
  const crowCrest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 5), goldTrimMat);
  crowCrest.position.set(0, 0.62, -0.05);
  crowCrest.rotation.x = -0.35;
  crowGroup.add(crowBeak, crowCrest);
  crowGroup.visible = false;
  head.add(crowGroup);

  // Fury Aura Ring
  const furyAura = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.65, 28),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  furyAura.rotation.x = -Math.PI / 2;
  furyAura.position.y = 0.08;
  furyAura.visible = false;
  group.add(furyAura);

  // Energy Shield Dome
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.85;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  return {
    group,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    jaw,
    weaponMount,
    microSmgMesh,
    smgMesh,
    shotgunMesh,
    minigunMesh,
    minigunBarrels,
    plasmaMesh,
    rocketMesh,
    adminMinigunMesh,
    adminMinigunBarrels,
    skinMats: [skinMat],
    eyeMats: [eyeMat],
    skinControls: {
      baseSkinHex: 0x8e9093,
      baseEyeColorHex: 0xbef264,
      baseEyeEmissiveHex: 0xa3e635,
      skinMat,
      clothMat,
      clawMat,
      eyeMat,
      mawMat,
      suitMat,
      shirtMat,
      tieMat,
      hatMat,
      hatBandMat,
      shoeMat,
      facialHairMat,
      loinclothMesh: loincloth,
      hairSpikesGroup,
      ribGroup,
      monsterEyesGroup,
      humanEyesGroup,
      skullEyesGroup,
      monsterMawGroup,
      humanFaceGroup,
      mustacheMesh,
      skullSmileGroup,
      clawGroups,
      handGroups,
      monsterFootMeshes,
      dressShoeMeshes,
      suitGroup,
      glassesGroup,
      fedoraGroup,
      blondeHairGroup,
      capeGroup,
      crowGroup,
    },
    furyAura,
    shieldMesh,
  };
}

export function applySkinToPapaPauRig(rig: PapaPauRig, skinId: SkinId): void {
  const c = rig.skinControls;
  c.hairSpikesGroup.visible = false;
  c.ribGroup.visible = false;
  c.suitGroup.visible = false;
  c.glassesGroup.visible = false;
  c.fedoraGroup.visible = false;
  c.blondeHairGroup.visible = false;
  c.capeGroup.visible = false;
  c.crowGroup.visible = false;
  c.monsterEyesGroup.visible = false;
  c.humanEyesGroup.visible = false;
  c.skullEyesGroup.visible = false;
  c.monsterMawGroup.visible = false;
  c.humanFaceGroup.visible = false;
  c.mustacheMesh.visible = false;
  c.skullSmileGroup.visible = false;

  const setMonsterLimbs = (isMonsterLimbs: boolean) => {
    c.clawGroups.forEach((g) => (g.visible = isMonsterLimbs));
    c.handGroups.forEach((g) => (g.visible = !isMonsterLimbs));
    c.monsterFootMeshes.forEach((m) => (m.visible = isMonsterLimbs));
    c.dressShoeMeshes.forEach((m) => (m.visible = !isMonsterLimbs));
    c.loinclothMesh.visible = isMonsterLimbs;
  };

  const setColors = (skinHex: number, eyeHex: number, eyeEmissiveHex: number) => {
    c.baseSkinHex = skinHex;
    c.baseEyeColorHex = eyeHex;
    c.baseEyeEmissiveHex = eyeEmissiveHex;
    c.skinMat.color.setHex(skinHex);
    c.eyeMat.color.setHex(eyeHex);
    c.eyeMat.emissive.setHex(eyeEmissiveHex);
  };

  switch (skinId) {
    case 'papa_crimson':
      setColors(0x991b1b, 0xfca5a5, 0xef4444);
      c.clothMat.color.setHex(0x1f0707);
      c.clawMat.color.setHex(0x18181b);
      c.mawMat.color.setHex(0x7f1d1d);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'papa_gold':
      setColors(0xeab308, 0xfef9c3, 0xfde047);
      c.clothMat.color.setHex(0x451a03);
      c.clawMat.color.setHex(0x78350f);
      c.mawMat.color.setHex(0x92400e);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'papa_cyber':
      setColors(0x334155, 0x67e8f9, 0x22d3ee);
      c.clothMat.color.setHex(0x020617);
      c.clawMat.color.setHex(0x06b6d4);
      c.mawMat.color.setHex(0x0f172a);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'papa_toxic':
      setColors(0x65a30d, 0xd9f99d, 0xa3e635);
      c.clothMat.color.setHex(0x3b0764);
      c.clawMat.color.setHex(0x581c87);
      c.mawMat.color.setHex(0x4c1d95);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'el_rubio':
      setColors(0xe8be96, 0x1e293b, 0x000000);
      c.suitMat.color.setHex(0xf8fafc);
      c.shirtMat.color.setHex(0x0ea5e9);
      c.tieMat.color.setHex(0xfacc15);
      c.shoeMat.color.setHex(0x78350f);
      c.facialHairMat.color.setHex(0xd97706);
      c.suitGroup.visible = true;
      c.glassesGroup.visible = true;
      c.blondeHairGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      setMonsterLimbs(false);
      break;
    case 'suit_black':
      setColors(0xd4a373, 0x18181b, 0x000000);
      c.suitMat.color.setHex(0x09090b);
      c.shirtMat.color.setHex(0xf8fafc);
      c.tieMat.color.setHex(0xdc2626);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'suit_white':
      setColors(0xd4a373, 0x18181b, 0x000000);
      c.suitMat.color.setHex(0xf8fafc);
      c.shirtMat.color.setHex(0x18181b);
      c.tieMat.color.setHex(0xf59e0b);
      c.shoeMat.color.setHex(0x18181b);
      c.suitGroup.visible = true;
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'exu_bolinha':
      setColors(0x52311d, 0xfef08a, 0xeab308);
      c.suitMat.color.setHex(0x0c0c0e);
      c.shirtMat.color.setHex(0xf8fafc);
      c.tieMat.color.setHex(0xdc2626);
      c.hatMat.color.setHex(0x0c0c0e);
      c.hatBandMat.color.setHex(0xdc2626);
      c.shoeMat.color.setHex(0x09090b);
      c.facialHairMat.color.setHex(0x18181b);
      c.suitGroup.visible = true;
      c.fedoraGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      setMonsterLimbs(false);
      break;
    case 'exu_caveira':
      setColors(0xe5e7eb, 0xfca5a5, 0xef4444);
      c.suitMat.color.setHex(0x111827);
      c.shirtMat.color.setHex(0x4c1d95);
      c.tieMat.color.setHex(0xdc2626);
      c.hatMat.color.setHex(0x09090b);
      c.hatBandMat.color.setHex(0x9333ea);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      c.fedoraGroup.visible = true;
      c.capeGroup.visible = true;
      c.skullEyesGroup.visible = true;
      c.skullSmileGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'ze_pilintra':
      setColors(0x5c3a21, 0xfef08a, 0xca8a04);
      c.suitMat.color.setHex(0xf8fafc);
      c.shirtMat.color.setHex(0xdc2626);
      c.tieMat.color.setHex(0x18181b);
      c.hatMat.color.setHex(0xf8fafc);
      c.hatBandMat.color.setHex(0xe11d48);
      c.shoeMat.color.setHex(0xf8fafc);
      c.facialHairMat.color.setHex(0x18181b);
      c.suitGroup.visible = true;
      c.fedoraGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      setMonsterLimbs(false);
      break;
    case 'corvo_67':
      setColors(0x581c87, 0xfef08a, 0xfacc15);
      c.clothMat.color.setHex(0x3b0764);
      c.clawMat.color.setHex(0xfacc15);
      c.suitMat.color.setHex(0x6b21a8);
      c.shirtMat.color.setHex(0xfacc15);
      c.tieMat.color.setHex(0xfef08a);
      c.shoeMat.color.setHex(0x3b0764);
      c.suitGroup.visible = true;
      c.crowGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'papa_pau':
    default:
      setColors(0x8e9093, 0xbef264, 0xa3e635);
      c.clothMat.color.setHex(0x0b0b0e);
      c.clawMat.color.setHex(0x18181b);
      c.mawMat.color.setHex(0x991b1b);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
  }
}

export function createSpongeRig(spongeTex: THREE.Texture, shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const spongeMat = new THREE.MeshStandardMaterial({ map: spongeTex, roughness: 0.85, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25, metalness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.55), spongeMat);
  body.position.y = 1.25;
  body.castShadow = true;
  group.add(body);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.2, 0.57), shirtMat);
  shirt.position.y = 0.68;
  group.add(shirt);

  const pants = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.34, 0.57), pantsMat);
  pants.position.y = 0.42;
  pants.castShadow = true;
  group.add(pants);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.08), tieMat);
  tie.position.set(0, 0.54, 0.3);
  group.add(tie);

  [-0.24, 0.24].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), spongeMat);
    leg.position.set(x, 0.18, 0);
    group.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), shoeMat);
    shoe.position.set(x, 0.07, 0.06);
    group.add(shoe);

    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), shirtMat);
    eyeWhite.position.set(x, 1.38, 0.28);
    group.add(eyeWhite);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2 }),
    );
    pupil.position.set(x, 1.38, 0.42);
    group.add(pupil);
  });

  // Buck teeth
  [-0.1, 0.1].forEach((tx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), shirtMat);
    tooth.position.set(tx, 1.02, 0.3);
    group.add(tooth);
  });

  return group;
}

export function createForestWolfRig(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const furMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 1.45), furMat);
  body.position.set(0, 0.78, 0);
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.65), furMat);
  head.position.set(0, 1.05, 0.78);
  head.castShadow = true;
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.36), darkMat);
  snout.position.set(0, 0.96, 1.2);
  group.add(snout);

  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), darkMat);
    ear.position.set(ex, 1.4, 0.68);
    group.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
    eye.position.set(ex * 0.9, 1.12, 1.11);
    group.add(eye);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 6), furMat);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.set(0, 0.92, -0.92);
  group.add(tail);

  [
    [-0.22, 0.45],
    [0.22, 0.45],
    [-0.22, -0.45],
    [0.22, -0.45],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.56, 6), darkMat);
    leg.position.set(lx, 0.28, lz);
    group.add(leg);
  });

  return group;
}

export function createMushroomImpRig(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x6b21a8,
    emissiveIntensity: 0.65,
    roughness: 0.45,
  });
  const spotMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
  });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.85, 10), stemMat);
  stem.position.y = 0.52;
  stem.castShadow = true;
  group.add(stem);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), capMat);
  cap.position.y = 0.86;
  cap.castShadow = true;
  group.add(cap);

  [
    [0.32, 1.32, 0.32],
    [-0.35, 1.28, 0.25],
    [0, 1.48, -0.25],
  ].forEach(([sx, sy, sz]) => {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), spotMat);
    spot.position.set(sx, sy, sz);
    group.add(spot);
  });

  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), spotMat);
    eye.position.set(ex, 0.62, 0.36);
    group.add(eye);
  });

  return group;
}

export type HunterType =
  | 'police'
  | 'executive'
  | 'ranger_dog'
  | 'lumberjack'
  | 'soldier'
  | 'heavy_gunner'
  | 'sniper'
  | 'grenadier'
  | 'drone'
  | 'riot_shield';

export function createHunterRig(
  type: HunterType,
  shadowTex: THREE.Texture,
): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseColorHex: number;
  rotorGroup?: THREE.Group;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(type === 'heavy_gunner' ? 2.4 : 1.9, type === 'heavy_gunner' ? 2.4 : 1.9),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const colorMap: Record<HunterType, number> = {
    police: 0x1d4ed8,
    executive: 0x111113,
    ranger_dog: 0x451a03,
    lumberjack: 0xb91c1c,
    soldier: 0x14532d,
    heavy_gunner: 0x7f1d1d,
    sniper: 0x064e3b,
    grenadier: 0xc2410c,
    drone: 0x1e293b,
    riot_shield: 0x0f172a,
  };
  const baseColorHex = colorMap[type];
  const bodyMat = new THREE.MeshStandardMaterial({ color: baseColorHex, roughness: 0.65, metalness: 0.14 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.35, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.8 });

  // Specialized Drone Enemy (hovering quad-rotor)
  if (type === 'drone') {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), bodyMat);
    hull.scale.set(1.2, 0.55, 1.2);
    hull.position.y = 3.1;
    hull.castShadow = true;
    group.add(hull);

    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0 }),
    );
    lens.position.set(0, 3.0, 0.64);
    group.add(lens);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 3.25;
    [
      [-0.85, -0.85],
      [0.85, -0.85],
      [-0.85, 0.85],
      [0.85, 0.85],
    ].forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.25), steelMat);
      arm.position.set(rx * 0.5, -0.1, rz * 0.5);
      arm.rotation.y = Math.atan2(rx, rz);
      group.add(arm);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.12), darkMat);
      blade.position.set(rx, 0, rz);
      rotorGroup.add(blade);
    });
    group.add(rotorGroup);
    return { group, bodyMat, baseColorHex, rotorGroup };
  }

  // Specialized Armored Guard Dog (quadruped rusher)
  if (type === 'ranger_dog') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 1.55), bodyMat);
    body.position.y = 0.82;
    body.castShadow = true;
    group.add(body);

    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2 }),
    );
    collar.position.set(0, 0.92, 0.62);
    group.add(collar);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.68), bodyMat);
    head.position.set(0, 1.08, 0.88);
    group.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.14, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.6 }),
    );
    visor.position.set(0, 1.15, 1.2);
    group.add(visor);

    [
      [-0.24, 0.5],
      [0.24, 0.5],
      [-0.24, -0.5],
      [0.24, -0.5],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.6, 6), darkMat);
      leg.position.set(lx, 0.3, lz);
      group.add(leg);
    });
    return { group, bodyMat, baseColorHex };
  }

  // Bipedal Hunter Base
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.85, 8), darkMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  const torsoW = type === 'heavy_gunner' || type === 'lumberjack' ? 1.02 : 0.86;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 1.08, 0.56), bodyMat);
  torso.position.y = 1.35;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), skinMat);
  head.position.y = 2.18;
  head.castShadow = true;
  group.add(head);

  // Class-specific Headgear & Equipment
  if (type === 'sniper') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.82, 8), bodyMat);
    hood.position.y = 2.35;
    group.add(hood);
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.95), darkMat);
    rifle.position.set(0.45, 1.48, 0.85);
    const scope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }),
    );
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0.45, 1.63, 0.7);
    group.add(rifle, scope);
  } else if (type === 'grenadier') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.4 }),
    );
    helmet.position.y = 2.24;
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.82, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
    );
    pack.position.set(0, 1.42, -0.44);
    const launcher = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.15, 10), steelMat);
    launcher.rotation.x = Math.PI / 2;
    launcher.position.set(0.5, 1.5, 0.45);
    group.add(helmet, pack, launcher);
  } else if (type === 'riot_shield') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), darkMat);
    helm.position.y = 2.24;
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.75, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.75 }),
    );
    shield.position.set(-0.18, 1.25, 0.62);
    const visorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.22, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4 }),
    );
    visorBar.position.set(-0.18, 1.72, 0.64);
    const baton = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.85), darkMat);
    baton.position.set(0.55, 1.42, 0.48);
    group.add(helm, shield, visorBar, baton);
  } else if (type === 'lumberjack') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }),
    );
    beanie.position.y = 2.26;
    const sawMotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.34, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
    );
    sawMotor.position.set(0.55, 1.38, 0.35);
    const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.95), steelMat);
    sawBlade.position.set(0.55, 1.38, 1.0);
    group.add(beanie, sawMotor, sawBlade);
  } else if (type === 'heavy_gunner') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.4 }),
    );
    helm.position.y = 2.24;
    const minigun = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.45, 8), steelMat);
    minigun.rotation.x = Math.PI / 2;
    minigun.position.set(0.55, 1.4, 0.65);
    group.add(helm, minigun);
    group.scale.setScalar(1.24);
  } else {
    const hatColor = type === 'police' ? 0x1e3a8a : type === 'soldier' ? 0x052e16 : 0x09090b;
    const hat = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5, metalness: 0.2 }),
    );
    hat.position.y = 2.24;
    const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.95), darkMat);
    weapon.position.set(0.45, 1.45, 0.45);
    group.add(hat, weapon);
  }

  return { group, bodyMat, baseColorHex };
}

export function createLakersCrowRig(
  jerseyTex: THREE.Texture,
  shadowTex: THREE.Texture,
): {
  group: THREE.Group;
  wingLeft: THREE.Group;
  wingRight: THREE.Group;
  basketball: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const featherMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.78, metalness: 0.08 });
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.55, metalness: 0.05 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.3, metalness: 0.3 });

  // Legs
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 1.7, 8), beakMat);
    leg.position.set(lx, 0.85, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  // Jersey torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.25, 2.8, 16), jerseyMat);
  torso.position.y = 3.0;
  torso.rotation.y = -Math.PI / 2;
  torso.castShadow = true;
  group.add(torso);

  // Crow head & sharp beak
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 14), featherMat);
  head.position.set(0, 5.15, 0.15);
  head.castShadow = true;
  group.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.35, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 5.05, 1.35);
  group.add(beak);

  // Glowing purple eyes
  const crowEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  [-0.45, 0.45].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), crowEyeMat);
    eye.position.set(ex, 5.35, 0.95);
    group.add(eye);
  });

  // Wings
  const wingLeft = new THREE.Group();
  wingLeft.position.set(-1.55, 3.4, 0);
  const wlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 1.2), featherMat);
  wlMesh.position.set(-0.2, -0.7, 0);
  wingLeft.add(wlMesh);

  const wingRight = new THREE.Group();
  wingRight.position.set(1.55, 3.4, 0);
  const wrMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 1.2), featherMat);
  wrMesh.position.set(0.2, -0.7, 0);
  wingRight.add(wrMesh);
  group.add(wingLeft, wingRight);

  // Basketball dribbling alongside right wing
  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65, metalness: 0.05 }),
  );
  basketball.position.set(2.45, 1.1, 0.8);
  basketball.castShadow = true;
  group.add(basketball);

  return { group, wingLeft, wingRight, basketball, bodyMat: featherMat };
}

export function createExuBolinhaRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  caneGroup: THREE.Group;
  auraRing: THREE.Mesh;
  suitMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.58, metalness: 0.12 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  // Mystic rotating crimson aura ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.4, 32),
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  group.add(auraRing);

  // Trousers & polished dress shoes
  [-0.7, 0.7].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.2, 10), suitMat);
    leg.position.set(lx, 1.15, 0);
    leg.castShadow = true;
    group.add(leg);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.32, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.18, metalness: 0.4 }),
    );
    shoe.position.set(lx, 0.16, 0.25);
    group.add(shoe);
  });

  // Suit Jacket + White Shirt V + Red Tie + Pocket Square
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.4, 3.0, 12), suitMat);
  jacket.position.y = 3.65;
  jacket.scale.set(1.15, 1, 0.78);
  jacket.castShadow = true;
  group.add(jacket);

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.12), shirtMat);
  shirtFront.position.set(0, 3.9, 1.12);
  group.add(shirtFront);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.85, 0.14), crimsonMat);
  tie.position.set(0, 3.8, 1.18);
  group.add(tie);

  const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), crimsonMat);
  pocketSq.position.set(0.8, 4.35, 1.14);
  group.add(pocketSq);

  // Left arm
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.9, 6, 10), suitMat);
  leftArm.position.set(-1.95, 3.7, 0);
  leftArm.rotation.z = 0.15;
  leftArm.castShadow = true;
  group.add(leftArm);

  // Right arm + Golden-Knobbed Cane
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.75, 6, 10), suitMat);
  rightArm.position.set(1.95, 3.85, 0.25);
  rightArm.rotation.x = -0.35;
  rightArm.castShadow = true;
  group.add(rightArm);

  const caneGroup = new THREE.Group();
  caneGroup.position.set(2.05, 2.85, 0.85);
  const caneShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 3.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2, metalness: 0.6 }),
  );
  caneShaft.position.y = -1.35;
  const caneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), goldMat);
  caneKnob.position.y = 0.2;
  caneGroup.add(caneShaft, caneKnob);
  group.add(caneGroup);

  // Head + Glowing Eyes + Mustache + Fedora with Red Band
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 16), skinMat);
  head.position.y = 5.95;
  head.castShadow = true;
  group.add(head);

  [-0.38, 0.38].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), eyeMat);
    eye.position.set(ex, 6.08, 0.92);
    group.add(eye);
  });

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.12, 20), suitMat);
  brim.position.set(0, 6.72, 0);
  brim.rotation.z = -0.06;
  group.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.95, 16), suitMat);
  crown.position.set(0, 7.22, 0);
  crown.rotation.z = -0.06;
  crown.castShadow = true;
  group.add(crown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.16, 0.2, 16), crimsonMat);
  hatBand.position.set(0, 6.86, 0);
  hatBand.rotation.z = -0.06;
  group.add(hatBand);

  return { group, caneGroup, auraRing, suitMat };
}

export function createPineTreeGroup(variant = 0): THREE.Group {
  const tree = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? 0x0d2117 : 0x10281d,
    roughness: 0.86,
  });
  const leafMid = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? 0x143223 : 0x183c2a,
    roughness: 0.81,
  });
  const leafTop = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? 0x1d4732 : 0x22523a,
    roughness: 0.76,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.88, 5.6, 8), trunkMat);
  trunk.position.y = 2.8;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.8, 9), leafDark);
  tier1.position.y = 6.0;
  tier1.castShadow = true;
  tree.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(3.5, 5.2, 9), leafMid);
  tier2.position.y = 9.0;
  tier2.castShadow = true;
  tree.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.6, 9), leafTop);
  tier3.position.y = 11.9;
  tier3.castShadow = true;
  tree.add(tier3);

  const tier4 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 8), leafTop);
  tier4.position.y = 14.2;
  tier4.castShadow = true;
  tree.add(tier4);

  return tree;
}

export function createForestFallenLogGroup(): THREE.Group {
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x2d1f16, roughness: 0.94 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x1b4328, roughness: 0.88 });

  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 6.2, 8), barkMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.58;
  log.castShadow = true;
  log.receiveShadow = true;
  group.add(log);

  const moss = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 0.9), mossMat);
  moss.position.set(-0.4, 1.18, 0);
  group.add(moss);

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 1.3, 8), barkMat);
  stump.position.set(3.8, 0.65, 0.6);
  group.add(stump);

  return group;
}

export function createMilitaryCommandHQ(bunkerWallTex: THREE.Texture): {
  group: THREE.Group;
  radar: THREE.Group;
} {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.85, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x232922, roughness: 0.8, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 });
  const radarMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x15803d,
    emissiveIntensity: 0.8,
    roughness: 0.3,
    metalness: 0.65,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Ground floor fortified block (24 x 18)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 18), concreteMat);
  lower.position.y = 3.75;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  // Upper tactical bridge
  const upper = new THREE.Mesh(new THREE.BoxGeometry(15, 4.8, 12), concreteMat);
  upper.position.set(0, 9.9, -1);
  upper.castShadow = true;
  group.add(upper);

  // Roof deck & HVAC units
  const roof = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.5, 18.6), roofMat);
  roof.position.y = 7.6;
  group.add(roof);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 2.4), steelMat);
  hvac.position.set(7.5, 8.5, 3.5);
  group.add(hvac);

  // Entrance overhang
  const porch = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 3.5), steelMat);
  porch.position.set(0, 3.8, 10.5);
  group.add(porch);

  // Tall comms mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 9, 8), steelMat);
  mast.position.set(5, 16.5, -2);
  group.add(mast);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), beaconMat);
  beacon.position.set(5, 21.1, -2);
  group.add(beacon);

  // Rotating Radar Dish
  const radar = new THREE.Group();
  radar.position.set(-4.5, 12.6, -1);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.8, 8), steelMat);
  pedestal.position.y = 0.9;
  const dish = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.95, 12), radarMat);
  dish.rotation.x = Math.PI * 0.4;
  dish.position.y = 2.0;
  radar.add(pedestal, dish);
  group.add(radar);

  return { group, radar };
}

export function createMilitaryHangarGroup(corrugatedTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    map: corrugatedTex,
    roughness: 0.62,
    metalness: 0.45,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e241d, roughness: 0.7, metalness: 0.4 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x262b24, roughness: 0.9 });

  // Foundation slab (22 x 26)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.4, 26.4), padMat);
  slab.position.y = 0.2;
  slab.receiveShadow = true;
  group.add(slab);

  // Quonset arched roof (half cylinder along Z)
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 10.8, 25, 18, 1, false, 0, Math.PI),
    metalMat,
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.y = 0.4;
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  // Front & back recessed steel doors
  [-12.4, 12.4].forEach((zOff) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(15, 7.6, 0.5), doorMat);
    door.position.set(0, 4.1, zOff);
    group.add(door);
  });

  // Yellow floodlight bar above front door
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.35, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  lightBar.position.set(0, 8.2, 12.6);
  group.add(lightBar);

  return group;
}

export function createMilitaryBarracksGroup(bunkerWallTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.84, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b4434, roughness: 0.75, metalness: 0.25 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x181c17, roughness: 0.65, metalness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(20, 5.2, 9.5), wallMat);
  body.position.y = 2.6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Pitched metal roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.8, 2.6, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.45, 1, 0.72);
  roof.position.y = 6.5;
  roof.castShadow = true;
  group.add(roof);

  // Doors along front
  [-5.5, 0, 5.5].forEach((dx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.3), doorMat);
    door.position.set(dx, 1.5, 4.8);
    group.add(door);
  });

  return group;
}

export function createFuelDepotGroup(): THREE.Group {
  const group = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x262925, roughness: 0.9 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x3f4d36, roughness: 0.42, metalness: 0.55 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.3, metalness: 0.8 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 14), padMat);
  pad.position.y = 0.3;
  pad.receiveShadow = true;
  group.add(pad);

  // 3 cylindrical horizontal fuel silos
  [-4.4, 0, 4.4].forEach((tz) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 13, 16), tankMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0, 2.8, tz);
    tank.castShadow = true;
    group.add(tank);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 1.1, 16), hazardMat);
    stripe.rotation.z = Math.PI / 2;
    stripe.position.set(3.5, 2.8, tz);
    group.add(stripe);
  });

  const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 10, 8), pipeMat);
  manifold.rotation.x = Math.PI / 2;
  manifold.position.set(-7.2, 2.4, 0);
  group.add(manifold);

  return group;
}

export function createGuardTowerGroup(): {
  group: THREE.Group;
  spotlightPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.45, metalness: 0.72 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x2e362b, roughness: 0.82 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // 4 steel support legs
  [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 9.2, 6), steelMat);
    leg.position.set(lx, 4.6, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Observation deck + cabin + roof
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 5.2), steelMat);
  deck.position.y = 9.2;
  group.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.8, 4.0), cabinMat);
  cabin.position.y = 10.8;
  cabin.castShadow = true;
  group.add(cabin);

  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.9, 4.1), glassMat);
  windowBand.position.y = 11.2;
  group.add(windowBand);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), cabinMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 13.0;
  group.add(roof);

  // Sweeping searchlight cone
  const spotlightPivot = new THREE.Group();
  spotlightPivot.position.set(0, 12.2, 0);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 22, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.rotation.x = Math.PI * 0.36;
  beam.position.set(0, -5.5, 9.5);
  spotlightPivot.add(beam);
  group.add(spotlightPivot);

  return { group, spotlightPivot };
}

export function createMilitaryHelicopterGroup(shadowTex: THREE.Texture): {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x36442c, roughness: 0.55, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
    roughness: 0.12,
    metalness: 0.3,
  });

  // Skids
  [-1.2, 1.2].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.8, 6), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.15, 0.2);
    group.add(skid);
  });

  // Fuselage
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 5.6), oliveMat);
  body.position.set(0, 1.85, 0);
  body.castShadow = true;
  group.add(body);

  // Nose cockpit
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), glassMat);
  nose.scale.set(0.95, 0.85, 1.25);
  nose.position.set(0, 1.8, 2.6);
  group.add(nose);

  // Tail boom
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 5.2, 8), oliveMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 2.1, -5.0);
  tail.castShadow = true;
  group.add(tail);

  // Main Rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.25, 0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 0.42), darkMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 10.5), darkMat);
  mainRotor.add(blade1, blade2);
  group.add(mainRotor);

  // Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.45, 2.3, -7.4);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.28), darkMat);
  tailRotor.add(tb);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}

export function createMilitaryTruckGroup(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 8.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b4a2b, roughness: 0.65, metalness: 0.25 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x4b5336, roughness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.9 });

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.9, 2.2), oliveMat);
  cab.position.set(0, 1.45, 2.1);
  cab.castShadow = true;
  group.add(cab);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 4.4), canvasMat);
  bed.position.set(0, 1.65, -1.3);
  bed.castShadow = true;
  group.add(bed);

  [-2.6, -0.4, 2.1].forEach((wz) => {
    [-1.35, 1.35].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 10), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.55, wz);
      group.add(wheel);
    });
  });

  return group;
}

export function createBaseWallSegment(w: number, d: number, h = 4.6): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x3b4039, roughness: 0.88, metalness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55 });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concreteMat);
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), stripeMat);
  baseTrim.position.y = 0.35;
  group.add(baseTrim);

  return group;
}

export function createSkyscraperGroup(
  winTex: THREE.Texture,
  neonColor: number,
  w: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.25 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.62,
    roughness: 0.35,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.4,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Ground podium & illuminated entrance lobby
  const podiumH = Math.min(5.2, h * 0.2);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, podiumH, d * 1.12), podiumMat);
  podium.position.y = podiumH / 2;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 2.2, d * 1.15), trimMat);
  lobbyGlow.position.y = 1.2;
  group.add(lobbyGlow);

  // Main shaft
  const midH = h * 0.62;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(w, midH, d), facadeMat);
  tower.position.y = podiumH + midH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Setback upper tier
  const topH = h - podiumH - midH;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, topH, d * 0.72), facadeMat);
  upper.position.y = podiumH + midH + topH / 2;
  upper.castShadow = true;
  group.add(upper);

  // Neon belts & rooftop HVAC units
  const midCrown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), trimMat);
  midCrown.position.y = podiumH + midH;
  group.add(midCrown);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74 + 0.4, 0.65, d * 0.74 + 0.4), trimMat);
  crown.position.y = h + 0.3;
  group.add(crown);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, 1.5, d * 0.28), podiumMat);
  hvac.position.set(w * 0.14, h + 1.0, -d * 0.12);
  group.add(hvac);

  // Spire + red aviation beacon
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 5.5, 6), podiumMat);
  spire.position.set(-w * 0.1, h + 3.2, 0);
  group.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
  beacon.position.set(-w * 0.1, h + 6.1, 0);
  group.add(beacon);

  return group;
}

export function createTwinBridgeTowersGroup(
  winTex: THREE.Texture,
  neonColor: number,
  spanW: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.35 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.58,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.4,
  });

  // Shared concourse deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.8, d), baseMat);
  deck.position.y = 1.4;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const towerW = spanW * 0.36;
  const towerD = d * 0.88;
  const offsetX = spanW * 0.3;

  [-offsetX, offsetX].forEach((tx) => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(towerW, h - 2.8, towerD), facadeMat);
    shaft.position.set(tx, 2.8 + (h - 2.8) / 2, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.5, 0.6, towerD + 0.5), neonMat);
    cap.position.set(tx, h + 0.3, 0);
    group.add(cap);
  });

  // Illuminated horizontal Skybridge at 64% height
  const bridgeY = h * 0.64;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(spanW * 0.5, 2.6, towerD * 0.52), baseMat);
  bridge.position.y = bridgeY;
  bridge.castShadow = true;
  group.add(bridge);

  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(spanW * 0.46, 1.3, towerD * 0.56), neonMat);
  bridgeGlass.position.y = bridgeY;
  group.add(bridgeGlass);

  return group;
}

export function createCommercialPlazaGroup(
  winTex: THREE.Texture,
  neonColor: number,
  w: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.18 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.32,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // Wide lower mall body
  const lowerH = h * 0.58;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), facadeMat);
  body.position.y = lowerH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Canopy awning
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.55, d + 2.2), concreteMat);
  canopy.position.y = 3.2;
  group.add(canopy);

  // Upper stepped studio block
  const upperH = h * 0.42;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, upperH, d * 0.68), facadeMat);
  upper.position.set(-w * 0.1, lowerH + upperH / 2, 0);
  upper.castShadow = true;
  group.add(upper);

  // Giant rooftop Holo-Billboard
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.5, 6), concreteMat);
  poleL.position.set(-w * 0.24, h + 2.0, d * 0.22);
  const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.5, 6), concreteMat);
  poleR.position.set(w * 0.14, h + 2.0, d * 0.22);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 3.8, 0.45), concreteMat);
  boardFrame.position.set(-w * 0.05, h + 3.4, d * 0.22);
  const boardScreen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 3.1, 0.54), neonMat);
  boardScreen.position.set(-w * 0.05, h + 3.4, d * 0.22);
  group.add(poleL, poleR, boardFrame, boardScreen);

  return group;
}

export function createStadiumStandGroup(): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.85, metalness: 0.15 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.6, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 });
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  // 3 stepped bleacher tiers (width 34, depth 7)
  for (let t = 0; t < 3; t++) {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(34 - t * 1.2, 2.0, 7.0 - t * 1.8),
      t % 2 === 0 ? purpleMat : concreteMat,
    );
    tier.position.set(0, 1.0 + t * 2.0, -t * 0.8);
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
  }

  // Gold top banner rail
  const banner = new THREE.Mesh(new THREE.BoxGeometry(32, 0.55, 0.6), goldMat);
  banner.position.set(0, 6.2, -1.6);
  group.add(banner);

  // Two towering Stadium Floodlight Pylons
  [-14.5, 14.5].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 13, 8), steelMat);
    pole.position.set(px, 6.5, -2.5);
    pole.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.8), floodMat);
    head.position.set(px, 13.0, -2.1);
    head.rotation.x = 0.35;
    group.add(pole, head);
  });

  return group;
}

export function createTankRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const treadMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.3 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.55, metalness: 0.35 });

  [-1.35, 1.35].forEach((tx) => {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 4.4), treadMat);
    tread.position.set(tx, 0.45, 0);
    tread.castShadow = true;
    group.add(tread);
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.0, 3.8), bodyMat);
  hull.position.y = 0.85;
  hull.castShadow = true;
  group.add(hull);

  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.8, 10), bodyMat);
  turret.position.y = 1.65;
  group.add(turret);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.7, 8), treadMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.65, 1.85);
  group.add(barrel);

  return { group, bodyMat };
}

export function createJetRig(): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.78 });
  const cockpitMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.8,
    roughness: 0.1,
    metalness: 0.2,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.65, 4.4, 8), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  group.add(fuselage);

  const wings = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 1.6), bodyMat);
  wings.position.set(0, 0, -0.4);
  wings.castShadow = true;
  group.add(wings);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.9), bodyMat);
  tail.position.set(0, 0.55, -1.6);
  group.add(tail);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), cockpitMat);
  canopy.scale.set(0.8, 0.7, 1.8);
  canopy.position.set(0, 0.42, 0.55);
  group.add(canopy);

  const burner = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.1, 8), flameMat);
  burner.rotation.x = -Math.PI / 2;
  burner.position.set(0, 0, -2.6);
  group.add(burner);

  return { group, bodyMat };
}

export function createAttackHeliRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  rotor: THREE.Group;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 6.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.4 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -8.9;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.6,
    roughness: 0.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4, metalness: 0.7 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 4.8), bodyMat);
  hull.castShadow = true;
  group.add(hull);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), glassMat);
  canopy.scale.set(0.85, 0.75, 1.4);
  canopy.position.set(0, 0.15, 2.0);
  group.add(canopy);

  const podWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 1.1), bodyMat);
  podWing.position.set(0, -0.1, 0.4);
  group.add(podWing);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 4.2, 8), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.2, -3.8);
  group.add(tail);

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.1, 0.2);
  rotor.add(
    new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.08, 0.34), darkMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 7.8), darkMat),
  );
  group.add(rotor);

  return { group, bodyMat, rotor };
}

export function createMechaWalkerRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5, metalness: 0.65 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.6,
  });

  [-1.05, 1.05].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.5, 1.0), darkMat);
    leg.position.set(lx, 1.25, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.2), bodyMat);
  torso.position.y = 3.5;
  torso.castShadow = true;
  group.add(torso);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), coreMat);
  core.position.set(0, 3.5, 1.05);
  group.add(core);

  [-1.85, 1.85].forEach((ax) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 2.2), darkMat);
    pod.position.set(ax, 3.85, 0.55);
    group.add(pod);
  });

  return { group, bodyMat };
}

export function createLootCrateGroup(accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.45,
    metalness: 0.4,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat);
  box.position.y = 1.0;
  box.castShadow = true;
  group.add(box);

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 1.38), glowMat);
  band.position.y = 1.0;
  group.add(band);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 20),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  return group;
}

// ============================================================
// PHASE 4: CAYO PERICO ISLAND LANDMARKS (3-12 part composite groups)
// ============================================================

export function createCayoAirstripHangarGroup(corrugatedTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: corrugatedTex,
    color: 0xd6d3d1,
    roughness: 0.68,
    metalness: 0.38,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.55, metalness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.2 });
  const darkBayMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 11.5), roofMat);
  foundation.position.y = 0.25;
  foundation.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.4, 10.6), wallMat);
  body.position.y = 2.95;
  body.castShadow = true;
  body.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 13.8, 12, 1, false, 0, Math.PI), roofMat);
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.38, 1, 1);
  roof.position.y = 5.6;
  roof.castShadow = true;

  const bayOpening = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 0.35), darkBayMat);
  bayOpening.position.set(0, 2.35, 5.25);

  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.65, 10.8), trimMat);
  redStripe.position.y = 5.35;

  group.add(foundation, body, roof, bayOpening, redStripe);
  return group;
}

export function createCayoControlTowerGroup(): { group: THREE.Group; radar: THREE.Group } {
  const group = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.85, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.4,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.4, 5.8), stuccoMat);
  base.position.y = 0.7;
  base.castShadow = true;

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 3.8), stuccoMat);
  shaft.position.y = 5.2;
  shaft.castShadow = true;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 6.4), roofMat);
  deck.position.y = 9.2;

  const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.3, 2.1, 8), glassMat);
  cab.position.y = 10.4;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.5, 8), roofMat);
  cap.position.y = 12.1;

  const radar = new THREE.Group();
  radar.position.set(0, 13.3, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6), steelMat);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 0.24), steelMat);
  bar.position.y = 0.55;
  radar.add(mast, bar);

  group.add(base, shaft, deck, cab, cap, radar);
  return { group, radar };
}

export function createCayoMansionGroup(): THREE.Group {
  const group = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, metalness: 0.05 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7, metalness: 0.1 });
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });

  // Plinth & main villa body
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 0.9, 17), trimMat);
  plinth.position.y = 0.45;
  plinth.receiveShadow = true;

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 10.5), stuccoMat);
  mainHall.position.set(0, 4.0, -1.5);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.2, 4), terracottaMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.25, 1, 0.9);
  mainRoof.position.set(0, 8.6, -1.5);
  mainRoof.castShadow = true;

  // Left & Right colonnade wings
  [-9.5, 9.5].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.8, 12), stuccoMat);
    wing.position.set(wx, 3.3, 0.5);
    wing.castShadow = true;
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 12.6), terracottaMat);
    wingRoof.position.set(wx, 6.1, 0.5);
    group.add(wing, wingRoof);
  });

  // Front courtyard infinity pool + gold balcony finial
  const pool = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 4.4), poolMat);
  pool.position.set(0, 0.95, 5.8);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), goldMat);
  finial.position.set(0, 10.35, -1.5);

  group.add(plinth, mainHall, mainRoof, pool, finial);
  return group;
}

export function createCayoLighthouseGroup(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.08 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, metalness: 0.12 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.1, 1.4, 12), whiteMat);
  base.position.y = 0.7;
  base.castShadow = true;

  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 4.0, 12), redMat);
  seg1.position.y = 3.4;
  seg1.castShadow = true;

  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 4.0, 12), whiteMat);
  seg2.position.y = 7.4;
  seg2.castShadow = true;

  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.2, 12), redMat);
  seg3.position.y = 11.0;

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.45, 12), whiteMat);
  gallery.position.y = 12.7;

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10), beaconMat);
  lantern.position.y = 13.8;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.5, 10), redMat);
  cap.position.y = 15.4;

  group.add(base, seg1, seg2, seg3, gallery, lantern, cap);
  return group;
}

export function createCayoDockWarehouseGroup(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.86, metalness: 0.06 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55, metalness: 0.4 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, metalness: 0.08 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 8.6), woodMat);
  deck.position.y = 0.27;
  deck.receiveShadow = true;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.4, 7.2), wallMat);
  hull.position.y = 2.75;
  hull.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 8.0), roofMat);
  roof.position.y = 5.25;
  roof.castShadow = true;

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), crateMat);
  crate.position.set(5.4, 1.2, 2.6);

  group.add(deck, hull, roof, crate);
  return group;
}

export function createCayoBoatGroup(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.2 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.6 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 6.4), hullMat);
  hull.position.y = 0.55;
  hull.castShadow = true;

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.4, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.65);
  bow.position.set(0, 0.55, 4.1);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.25, 6.2), stripeMat);
  trim.position.y = 0.85;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 2.4), cabinMat);
  cabin.position.set(0, 1.45, -0.3);

  group.add(hull, bow, trim, cabin);
  return group;
}

export function createCayoBeachStageGroup(): THREE.Group {
  const group = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85, metalness: 0.06 });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const neonPink = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const neonCyan = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const stage = new THREE.Mesh(new THREE.BoxGeometry(12.0, 1.1, 7.6), deckMat);
  stage.position.y = 0.55;
  stage.castShadow = true;

  [-5.2, 5.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.4, 0.65), trussMat);
    pillar.position.set(px, 3.6, -2.5);
    const speaker = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.2), trussMat);
    speaker.position.set(px * 0.78, 2.2, -1.9);
    group.add(pillar, speaker);
  });

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.85, 0.9), neonPink);
  topBeam.position.set(0, 6.2, -2.5);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 1.6), neonCyan);
  booth.position.set(0, 1.8, 0.8);

  group.add(stage, topBeam, booth);
  return group;
}

export function createCayoCommsTowerGroup(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.72 });
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75, metalness: 0.2 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const shelter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 4.2), shelterMat);
  shelter.position.set(0, 1.2, 2.2);
  shelter.castShadow = true;

  const lowerMast = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.65, 9.0, 6), steelMat);
  lowerMast.position.set(0, 4.5, -0.8);
  lowerMast.castShadow = true;

  const upperMast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.95, 8.5, 6), steelMat);
  upperMast.position.set(0, 13.0, -0.8);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.9, 10), shelterMat);
  dish.rotation.x = Math.PI / 2;
  dish.position.set(0, 10.5, 0.1);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), beaconMat);
  beacon.position.set(0, 17.6, -0.8);

  group.add(shelter, lowerMast, upperMast, dish, beacon);
  return group;
}

export function createCayoWeedShedGroup(): THREE.Group {
  const group = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65, metalness: 0.25 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.8, 6.4), timberMat);
  walls.position.y = 1.9;
  walls.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.15, 1, 0.85);
  roof.position.y = 4.9;
  roof.castShadow = true;

  const bales = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.5), leafMat);
  bales.position.set(3.2, 0.65, 3.6);

  group.add(walls, roof, bales);
  return group;
}

export function createCayoIslandHouseGroup(accentColor = 0xfb7185): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.78, metalness: 0.06 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7, metalness: 0.1 });
  const porchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

  const porch = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 7.2), porchMat);
  porch.position.y = 0.22;

  const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 5.8), wallMat);
  body.position.y = 2.25;
  body.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.05;
  roof.castShadow = true;

  group.add(porch, body, roof);
  return group;
}

export function createCayoSmugglerPlaneGroup(): THREE.Group {
  const group = new THREE.Group();
  const fuselageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 6.2, 10), fuselageMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.45;
  body.castShadow = true;

  const wing = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 1.55), fuselageMat);
  wing.position.set(0, 1.95, 0.35);
  wing.castShadow = true;

  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.9), stripeMat);
  tailWing.position.set(0, 1.8, -2.5);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 1.1), stripeMat);
  fin.position.set(0, 2.35, -2.45);

  const prop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.12), darkMat);
  prop.position.set(0, 1.45, 3.25);

  group.add(body, wing, tailWing, fin, prop);
  return group;
}

// ============================================================
// PHASE 5: VULCÃO ABISSAL LANDMARKS & BOSS
// ============================================================

export function createObsidianReactorGroup(): THREE.Group {
  const group = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1c1417, roughness: 0.72, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3f2e2b, roughness: 0.45, metalness: 0.7 });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
    roughness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.0, 2.6, 8), obsidianMat);
  plinth.position.y = 1.3;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const coreCol = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 17, 12), magmaMat);
  coreCol.position.y = 11.0;

  const cageMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const ang = (Math.PI * i) / 2;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 20, 2.2), steelMat);
    pylon.position.set(Math.cos(ang) * 7.2, 11.5, Math.sin(ang) * 7.2);
    pylon.castShadow = true;
    group.add(pylon);
  }

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.7, 8, 20), cageMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 8.5;

  const ring2 = ring1.clone();
  ring2.position.y = 15.5;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(8.2, 5.2, 8), obsidianMat);
  cap.position.y = 22.8;
  cap.castShadow = true;

  group.add(plinth, coreCol, ring1, ring2, cap);
  return group;
}

export function createVolcanoSpireGroup(height = 38): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x221718, roughness: 0.92, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xdc2626,
    emissiveIntensity: 1.2,
    roughness: 0.4,
  });

  const baseCone = new THREE.Mesh(new THREE.ConeGeometry(16, height, 9, 1, true), rockMat);
  baseCone.position.y = height * 0.5;
  baseCone.castShadow = true;
  baseCone.receiveShadow = true;

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 12.2, height * 0.42, 8), rockMat);
  shoulder.position.y = height * 0.21;
  shoulder.castShadow = true;

  const caldera = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.8, 1.4, 12), rimMat);
  caldera.position.y = height * 0.88;

  const plumeGlow = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), rimMat);
  plumeGlow.position.y = height * 0.96;

  group.add(shoulder, baseCone, caldera, plumeGlow);
  return group;
}

export function createBasaltBunkerGroup(): THREE.Group {
  const group = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x292021, roughness: 0.88, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    roughness: 0.4,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(20, 7.5, 16), basaltMat);
  hull.position.y = 3.75;
  hull.castShadow = true;
  hull.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 2.4, 13), basaltMat);
  roof.position.y = 8.6;
  roof.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 16.4), trimMat);
  visor.position.y = 5.4;

  const ventL = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 5.2, 8), basaltMat);
  ventL.position.set(-5.2, 11.8, 0);
  const ventR = ventL.clone();
  ventR.position.x = 5.2;

  group.add(hull, roof, visor, ventL, ventR);
  return group;
}

export function createLavaCrystalClusterGroup(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1f1718, roughness: 0.9 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.3,
  });

  const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 0), baseMat);
  mound.scale.set(1.2, 0.55, 1.2);
  mound.position.y = 1.1;
  group.add(mound);

  const offsets: [number, number, number, number, number][] = [
    [0, 12, 0, 0, 0],
    [-2.4, 8.5, 1.5, 0.28, -0.22],
    [2.5, 9.2, -1.2, -0.24, 0.26],
    [1.4, 7.0, 2.4, 0.3, 0.2],
  ];
  offsets.forEach(([ox, h, oz, rx, rz]) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1.65, h, 5), crystalMat);
    shard.position.set(ox, h * 0.45 + 1.2, oz);
    shard.rotation.set(rx, ox, rz);
    shard.castShadow = true;
    group.add(shard);
  });
  return group;
}

export function createMagmaTitanRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2c1410,
    emissive: 0x9a3412,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    metalness: 0.35,
  });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf97316,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4, metalness: 0.65 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), bodyMat);
  torso.scale.set(1.15, 1.25, 0.95);
  torso.position.y = 3.8;
  torso.castShadow = true;

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), magmaMat);
  coreMesh.position.set(0, 3.9, 1.5);

  const head = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.7), bodyMat);
  head.position.set(0, 6.7, 0.25);

  const eyeGeo = new THREE.BoxGeometry(0.42, 0.26, 0.2);
  const eyeL = new THREE.Mesh(eyeGeo, magmaMat);
  eyeL.position.set(-0.45, 6.85, 1.05);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.45;

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.1, 6), hornMat);
  hornL.position.set(-1.1, 7.8, 0);
  hornL.rotation.z = 0.42;
  const hornR = hornL.clone();
  hornR.position.x = 1.1;
  hornR.rotation.z = -0.42;

  const shoulderL = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), bodyMat);
  shoulderL.position.set(-3.1, 4.9, 0);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 3.1;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 3.3, 1.25), bodyMat);
  armL.position.set(-3.3, 2.7, 0.4);
  const armR = armL.clone();
  armR.position.x = 3.3;

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 2.4, 7), bodyMat);
  legL.position.set(-1.3, 1.2, 0);
  const legR = legL.clone();
  legR.position.x = 1.3;

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 5.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, torso, coreMesh, head, eyeL, eyeR, hornL, hornR, shoulderL, shoulderR, armL, armR, legL, legR, auraRing);
  return { group, auraRing, coreMesh, bodyMat };
}

// ============================================================
// PHASE 6: BASE ORBITAL ESPACIAL LANDMARKS & BOSS
// ============================================================

export function createOrbitalCoreTowerGroup(height = 46): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 2.5, 8), panelMat);
  pad.position.y = 1.25;
  pad.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, height, 8), hullMat);
  shaft.position.y = height * 0.5 + 2;
  shaft.castShadow = true;

  const energyStrip = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, height * 0.7, 8), cyanMat);
  energyStrip.position.y = height * 0.52;

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.7, 8, 24), cyanMat);
  halo1.rotation.x = Math.PI / 2;
  halo1.position.y = height * 0.68;

  const crown = new THREE.Mesh(new THREE.ConeGeometry(5.5, 9.5, 6), hullMat);
  crown.position.y = height + 6.5;
  crown.castShadow = true;

  group.add(pad, shaft, energyStrip, halo1, crown);
  return group;
}

export function createAlienMonolithGroup(height = 36): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
  const violetMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 14), stoneMat);
  plinth.position.y = 1.2;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, height, 3.2), stoneMat);
  slab.position.y = height * 0.5 + 2.4;
  slab.castShadow = true;

  const runeBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, height * 0.76, 3.5), violetMat);
  runeBar.position.y = height * 0.52 + 2.4;

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), violetMat);
  orb.position.y = height + 6.8;

  group.add(plinth, slab, runeBar, orb);
  return group;
}

export function createSpaceSolarArrayGroup(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 });
  const cellMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.55,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 3.0, 8), frameMat);
  base.position.y = 1.5;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 11.5, 8), frameMat);
  mast.position.y = 7.2;
  mast.castShadow = true;

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.35, 6.2), cellMat);
  wingL.position.set(-7.6, 11.2, 0);
  wingL.rotation.x = 0.35;
  wingL.castShadow = true;

  const wingR = wingL.clone();
  wingR.position.x = 7.6;

  const hub = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), frameMat);
  hub.position.y = 11.2;

  group.add(base, mast, hub, wingL, wingR);
  return group;
}

export function createCosmicEmperorRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.78,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.85 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  const robe = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.4, 8), bodyMat);
  robe.position.y = 2.8;
  robe.castShadow = true;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 1.9), bodyMat);
  chest.position.y = 4.6;

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), cyanMat);
  chestCore.position.set(0, 4.7, 1.05);

  const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), bodyMat);
  head.position.set(0, 6.8, 0.1);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 5), goldMat);
  crown.position.set(0, 8.2, 0.1);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.25), cyanMat);
  eyeL.position.set(-0.38, 6.85, 1.05);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.38;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.2, 0.95), bodyMat);
  armL.position.set(-2.35, 4.2, 0.3);
  armL.rotation.z = 0.25;
  const armR = armL.clone();
  armR.position.x = 2.35;
  armR.rotation.z = -0.25;

  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 5.2, -0.8);
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.24, 8, 28), cyanMat);
  haloGroup.add(haloRing);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), goldMat);
    node.position.set(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0);
    haloGroup.add(node);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.4, 32),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, robe, chest, chestCore, head, crown, eyeL, eyeR, armL, armR, haloGroup, auraRing);
  return { group, auraRing, haloGroup, bodyMat };
}

export type BiomeLandmarkStyle =
  | 'hydro_dome'
  | 'cyber_pyramid'
  | 'cryo_spire'
  | 'neon_tower'
  | 'toxic_vat'
  | 'prism_monolith'
  | 'lunar_habitat'
  | 'mars_dome'
  | 'asteroid_rig'
  | 'pulsar_pylon'
  | 'warp_gate'
  | 'dyson_forge'
  | 'chaos_obelisk'
  | 'eternal_temple';

export function createBiomeLandmarkGroup(
  style: BiomeLandmarkStyle,
  accentHex: number,
  seed: number,
): { group: THREE.Group; height: number; radius: number } {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: style === 'cryo_spire' ? 0xcffafe : style === 'eternal_temple' ? 0xfef3c7 : 0x1e293b,
    roughness: style === 'cryo_spire' ? 0.25 : 0.72,
    metalness: style === 'cyber_pyramid' || style === 'dyson_forge' ? 0.78 : 0.28,
  });
  const midMat = new THREE.MeshStandardMaterial({
    color: style === 'mars_dome' ? 0x9a3412 : style === 'toxic_vat' ? 0x365314 : 0x334155,
    roughness: 0.55,
    metalness: 0.45,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.35,
  });

  const scale = 0.9 + (seed % 5) * 0.14;
  let height = 18 * scale;
  let radius = 7.5 * scale;

  if (style === 'hydro_dome' || style === 'lunar_habitat' || style === 'mars_dome') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * scale, 8.2 * scale, 2.2, 12), baseMat);
    pad.position.y = 1.1;
    pad.castShadow = true;
    pad.receiveShadow = true;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(6.2 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      midMat,
    );
    dome.position.y = 2.0;
    dome.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.25 * scale, 0.35, 8, 24), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.2;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 6.5 * scale, 8), glowMat);
    spire.position.y = 2.0 + 6.2 * scale;
    group.add(pad, dome, ring, spire);
    height = 14 * scale;
    radius = 8 * scale;
  } else if (style === 'cyber_pyramid' || style === 'chaos_obelisk') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(12 * scale, 2.4, 12 * scale), baseMat);
    plinth.position.y = 1.2;
    plinth.castShadow = true;
    const pyr = new THREE.Mesh(
      new THREE.ConeGeometry(7.5 * scale, 16 * scale, 4),
      style === 'chaos_obelisk' ? baseMat : midMat,
    );
    pyr.position.y = 2.4 + 8 * scale;
    pyr.rotation.y = Math.PI / 4;
    pyr.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.8 * scale, 0.38, 8, 16), glowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 12 * scale;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(1.6 * scale, 0), glowMat);
    tip.position.y = 20 * scale;
    group.add(plinth, pyr, halo, tip);
    height = 21 * scale;
    radius = 8.4 * scale;
  } else if (style === 'warp_gate' || style === 'dyson_forge') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(11 * scale, 2.6, 7 * scale), baseMat);
    plinth.position.y = 1.3;
    plinth.castShadow = true;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(6.8 * scale, 0.9 * scale, 10, 28), midMat);
    arch.position.y = 9.2 * scale;
    arch.castShadow = true;
    const portal = new THREE.Mesh(new THREE.TorusGeometry(5.3 * scale, 0.32 * scale, 8, 28), glowMat);
    portal.position.y = 9.2 * scale;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.0 * scale, 0), glowMat);
    core.position.y = 9.2 * scale;
    group.add(plinth, arch, portal, core);
    height = 17 * scale;
    radius = 7.2 * scale;
  } else {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6 * scale, 6.8 * scale, 2.4, 8), baseMat);
    plinth.position.y = 1.2;
    plinth.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(7.6 * scale, 18 * scale, 7.6 * scale), midMat);
    shaft.position.y = 2.4 + 9 * scale;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(5.2 * scale, 5.5 * scale, 6), glowMat);
    crown.position.y = 2.4 + 20.5 * scale;
    for (let b = 0; b < 3; b++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(8.2 * scale, 0.7, 8.2 * scale), glowMat);
      band.position.y = 6 * scale + b * 5.2 * scale;
      group.add(band);
    }
    group.add(plinth, shaft, crown);
    height = 24 * scale;
    radius = 7.4 * scale;
  }

  return { group, height, radius };
}

export function createPhaseBossRig(accentHex: number, shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.34,
    metalness: 0.74,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.2, 5.2, 8), bodyMat);
  torso.position.y = 3.0;
  torso.castShadow = true;

  const chest = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), glowMat);
  chest.position.set(0, 3.8, 2.35);

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), bodyMat);
  head.position.set(0, 6.6, 0.2);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.0, 6), glowMat);
  crown.position.set(0, 8.4, 0.2);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 1.1), bodyMat);
  armL.position.set(-2.9, 3.8, 0.3);
  armL.rotation.z = 0.22;
  const armR = armL.clone();
  armR.position.x = 2.9;
  armR.rotation.z = -0.22;

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.8, 32),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, torso, chest, head, crown, armL, armR, auraRing);
  return { group, auraRing, bodyMat };
}


