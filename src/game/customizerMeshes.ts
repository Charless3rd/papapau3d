import * as THREE from 'three';

export interface CustomizerMeshContext {
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  skinMat: THREE.MeshPhysicalMaterial;
  suitMat: THREE.MeshPhysicalMaterial;
  shirtMat: THREE.MeshPhysicalMaterial;
  tieMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshPhysicalMaterial;
  hatBandMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
  goldTrimMat: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  gunDark: THREE.MeshStandardMaterial;
  gunWood: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  lensMat: THREE.MeshStandardMaterial;
  blondeMat: THREE.MeshStandardMaterial;
  facialHairMat: THREE.MeshStandardMaterial;
  beardMat: THREE.MeshStandardMaterial;
  toothMat: THREE.MeshStandardMaterial;
}

export interface ExtraCustomizerBundle {
  extraBodyGroups: Record<string, THREE.Group>;
  extraHairGroups: Record<string, THREE.Group>;
  extraFacialHairGroups: Record<string, THREE.Group>;
  extraHatGroups: Record<string, THREE.Group>;
  extraEyewearGroups: Record<string, THREE.Group>;
  extraBackGroups: Record<string, THREE.Group>;
  extraWingGroups: Record<string, THREE.Group>;
  extraHeadgearGroups: Record<string, THREE.Group>;
  extraPatternGroups: Record<string, THREE.Group>;
  extraPropGroups: Record<string, THREE.Group>;
  setAllHidden: () => void;
}

function linkArmLegOverlayGroup(
  controller: THREE.Group,
  primaryParts: THREE.Object3D[],
  extraParts: THREE.Object3D[],
): void {
  const safePrimary = primaryParts.filter((p) => p !== controller);
  const setVis = (v: boolean) => {
    for (const p of safePrimary) p.visible = v;
    for (const p of extraParts) p.visible = v;
  };
  let current = false;
  Object.defineProperty(controller, 'visible', {
    get() {
      return current;
    },
    set(val: boolean) {
      current = Boolean(val);
      setVis(current);
    },
  });
  setVis(false);
}

function makeSleevePair(
  leftArm: THREE.Group,
  rightArm: THREE.Group,
  mat: THREE.Material,
  cuffMat?: THREE.Material,
  radiusScale = 1,
): THREE.Object3D[] {
  const created: THREE.Object3D[] = [];
  for (const arm of [leftArm, rightArm]) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.19 * radiusScale, 10, 8), mat);
    const up = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175 * radiusScale, 0.16 * radiusScale, 0.72, 10),
      mat,
    );
    up.position.y = -0.35;
    const fore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155 * radiusScale, 0.135 * radiusScale, 0.64, 10),
      mat,
    );
    fore.position.set(0, -0.89, 0.21);
    fore.rotation.x = -0.45;
    g.add(sh, up, fore);
    if (cuffMat) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.148 * radiusScale, 0.145 * radiusScale, 0.12, 10),
        cuffMat,
      );
      cuff.position.set(0, -1.16, 0.33);
      cuff.rotation.x = -0.45;
      g.add(cuff);
    }
    arm.add(g);
    created.push(g);
  }
  return created;
}

function makePantPair(
  leftLeg: THREE.Group,
  rightLeg: THREE.Group,
  mat: THREE.Material,
  radiusScale = 1,
  trimMat?: THREE.Material,
): THREE.Object3D[] {
  const created: THREE.Object3D[] = [];
  for (const leg of [leftLeg, rightLeg]) {
    const g = new THREE.Group();
    const pant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.215 * radiusScale, 0.175 * radiusScale, 1.24, 10),
      mat,
    );
    pant.position.y = -0.66;
    g.add(pant);
    if (trimMat) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.185 * radiusScale, 0.185 * radiusScale, 0.12, 10),
        trimMat,
      );
      cuff.position.y = -1.24;
      g.add(cuff);
    }
    leg.add(g);
    created.push(g);
  }
  return created;
}

export function buildExtraCustomizerMeshes(ctx: CustomizerMeshContext): ExtraCustomizerBundle {
  const {
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    suitMat,
    shirtMat,
    tieMat,
    hatMat,
    hatBandMat,
    armorMat,
    accentMat,
    goldTrimMat,
    gunMetal,
    gunDark,
    gunWood,
    shoeMat,
    lensMat,
    blondeMat,
    facialHairMat,
    beardMat,
    toothMat,
  } = ctx;

  // =========================================================================
  // 1) EXTRA CLOTHES & ARMORS (13 new BodyVariants)
  // =========================================================================
  const extraBodyGroups: Record<string, THREE.Group> = {};

  // 1a. Hoodie
  {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.62, 1.38, 16), suitMat);
    torso.position.y = 2.08;
    torso.scale.set(1.12, 1, 0.8);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.14), suitMat);
    pocket.position.set(0, 1.66, 0.48);
    const hoodCowl = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.17, 10, 20, Math.PI * 1.45),
      suitMat,
    );
    hoodCowl.rotation.x = Math.PI * 0.42;
    hoodCowl.rotation.z = -Math.PI * 0.22;
    hoodCowl.position.set(0, 2.74, -0.08);
    [-0.14, 0.14].forEach((dx) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6), shirtMat);
      cord.position.set(dx, 2.48, 0.5);
      g.add(cord);
    });
    g.add(torso, pocket, hoodCowl);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, accentMat, 1.05),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.02, accentMat),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.hoodie = g;
  }

  // 1b. Trench Coat
  {
    const g = new THREE.Group();
    const coatUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.54, 1.16, 16), suitMat);
    coatUpper.position.y = 2.2;
    coatUpper.scale.set(1.15, 1, 0.8);
    const coatSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.82, 1.15, 16, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      suitMat,
    );
    coatSkirt.position.y = 1.08;
    coatSkirt.scale.set(1.12, 1, 0.82);
    coatSkirt.material.side = THREE.DoubleSide;
    const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.08, 0.16), shirtMat);
    innerShirt.position.set(0, 2.22, 0.42);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.13, 0.82), hatBandMat);
    belt.position.set(0, 1.72, 0);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), goldTrimMat);
    buckle.position.set(0, 1.72, 0.43);
    [-1, 1].forEach((side) => {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.12), suitMat);
      collar.position.set(side * 0.26, 2.68, 0.44);
      collar.rotation.z = side * 0.25;
      g.add(collar);
    });
    g.add(coatUpper, coatSkirt, innerShirt, belt, buckle);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, hatBandMat, 1.04),
      ...makePantPair(leftLeg, rightLeg, gunDark, 0.98),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.trench_coat = g;
  }

  // 1c. Ninja Gi
  {
    const g = new THREE.Group();
    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.54, 1.32, 14), suitMat);
    tunic.position.y = 2.08;
    tunic.scale.set(1.08, 1, 0.76);
    const crossL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.84, 0.14), accentMat);
    crossL.position.set(-0.08, 2.34, 0.44);
    crossL.rotation.z = -0.38;
    const crossR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.84, 0.14), accentMat);
    crossR.position.set(0.08, 2.34, 0.46);
    crossR.rotation.z = 0.38;
    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.55, 0.22, 14), hatBandMat);
    obi.position.y = 1.62;
    obi.scale.set(1.08, 1, 0.78);
    g.add(tunic, crossL, crossR, obi);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, armorMat, 0.98),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.0, accentMat),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.ninja_gi = g;
  }

  // 1d. Samurai Yoroi
  {
    const g = new THREE.Group();
    const doArmor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.98, 0.78), armorMat);
    doArmor.position.set(0, 2.2, 0.02);
    for (let r = 0; r < 3; r++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.82), goldTrimMat);
      band.position.set(0, 1.9 + r * 0.28, 0.02);
      g.add(band);
    }
    const kusazuri = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.74, 0.58, 8), suitMat);
    kusazuri.position.y = 1.44;
    kusazuri.scale.set(1.12, 1, 0.82);
    [-0.82, 0.82].forEach((sx) => {
      const sode = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.62), armorMat);
      sode.position.set(sx, 2.54, 0);
      sode.rotation.z = sx < 0 ? 0.32 : -0.32;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.64), goldTrimMat);
      trim.position.set(sx, 2.72, 0);
      trim.rotation.z = sx < 0 ? 0.32 : -0.32;
      g.add(sode, trim);
    });
    g.add(doArmor, kusazuri);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, armorMat, 1.04),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.04, goldTrimMat),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.samurai_yoroi = g;
  }

  // 1e. Mecha Suit
  {
    const g = new THREE.Group();
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.96, 0.86), armorMat);
    pod.position.set(0, 2.24, 0.02);
    [-0.24, 0.24].forEach((vx) => {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), accentMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(vx, 2.34, 0.44);
      g.add(core);
    });
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.46, 0.68), gunMetal);
    pelvis.position.set(0, 1.5, 0);
    [-0.84, 0.84].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 4), armorMat);
      pylon.position.set(px, 2.72, 0);
      pylon.rotation.z = px < 0 ? 0.45 : -0.45;
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.44), accentMat);
      vent.position.set(px * 0.94, 2.54, 0);
      g.add(pylon, vent);
    });
    g.add(pod, pelvis);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, gunMetal, accentMat, 1.08),
      ...makePantPair(leftLeg, rightLeg, armorMat, 1.08, gunMetal),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.mecha_suit = g;
  }

  // 1f. Hazmat Suit
  {
    const g = new THREE.Group();
    const overall = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.6, 1.44, 14), suitMat);
    overall.position.y = 2.06;
    overall.scale.set(1.12, 1, 0.82);
    const neckSeal = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 8, 18), gunMetal);
    neckSeal.rotation.x = Math.PI / 2;
    neckSeal.position.set(0, 2.75, 0.04);
    const zipStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.08), accentMat);
    zipStrip.position.set(0, 2.12, 0.5);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.78, 10), armorMat);
    tank.position.set(0, 2.18, -0.48);
    g.add(overall, neckSeal, zipStrip, tank);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, gunDark, 1.06),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.06, gunDark),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.hazmat_suit = g;
  }

  // 1g. Pirate Coat
  {
    const g = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.52, 1.24, 16), suitMat);
    coat.position.y = 2.14;
    coat.scale.set(1.14, 1, 0.8);
    const tail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.86, 0.88, 14, 1, true, Math.PI * 0.35, Math.PI * 1.3),
      suitMat,
    );
    tail.position.y = 1.18;
    tail.scale.set(1.1, 1, 0.8);
    tail.material.side = THREE.DoubleSide;
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 0.14), shirtMat);
    shirt.position.set(0, 2.26, 0.42);
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.57, 0.24, 14), hatBandMat);
    sash.position.y = 1.62;
    sash.scale.set(1.12, 1, 0.82);
    for (let b = 0; b < 3; b++) {
      [-0.22, 0.22].forEach((bx) => {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), goldTrimMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(bx, 2.48 - b * 0.24, 0.48);
        g.add(btn);
      });
    }
    g.add(coat, tail, shirt, sash);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, goldTrimMat, 1.04),
      ...makePantPair(leftLeg, rightLeg, gunDark, 0.98, goldTrimMat),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.pirate_coat = g;
  }

  // 1h. Lab Coat
  {
    const g = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 1.75, 16), shirtMat);
    coat.position.y = 1.88;
    coat.scale.set(1.12, 1, 0.78);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.24, 0.14), suitMat);
    inner.position.set(0, 2.15, 0.42);
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.75, 4), tieMat);
    tie.rotation.x = Math.PI;
    tie.scale.set(1, 1, 0.35);
    tie.position.set(0, 2.22, 0.49);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), shirtMat);
    pocket.position.set(0.3, 2.38, 0.48);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), accentMat);
    badge.position.set(-0.3, 2.42, 0.49);
    g.add(coat, inner, tie, pocket, badge);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, shirtMat, suitMat, 1.02),
      ...makePantPair(leftLeg, rightLeg, suitMat, 0.98),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.lab_coat = g;
  }

  // 1i. Leather Jacket
  {
    const g = new THREE.Group();
    const jkt = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.52, 1.22, 14), suitMat);
    jkt.position.y = 2.15;
    jkt.scale.set(1.14, 1, 0.78);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.04, 0.08), gunMetal);
    zip.position.set(0.08, 2.16, 0.48);
    zip.rotation.z = -0.14;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.55, 0.14, 14), shoeMat);
    belt.position.y = 1.58;
    belt.scale.set(1.12, 1, 0.78);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08), gunMetal);
    buckle.position.set(0, 1.58, 0.44);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.08), suitMat);
      lapel.position.set(side * 0.22, 2.54, 0.47);
      lapel.rotation.z = side * 0.35;
      g.add(lapel);
    });
    g.add(jkt, zip, belt, buckle);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, gunMetal, 1.04),
      ...makePantPair(leftLeg, rightLeg, gunDark, 1.0),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.leather_jacket = g;
  }

  // 1j. Street Bomber / Varsity Jersey
  {
    const g = new THREE.Group();
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 1.24, 14), suitMat);
    vest.position.y = 2.14;
    vest.scale.set(1.12, 1, 0.78);
    const hemTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.15, 14), accentMat);
    hemTrim.position.y = 1.58;
    hemTrim.scale.set(1.14, 1, 0.8);
    const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 8, 16), accentMat);
    collarTrim.rotation.x = Math.PI / 2;
    collarTrim.position.set(0, 2.74, 0.05);
    const chestPatch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.08), accentMat);
    chestPatch.position.set(0.24, 2.34, 0.48);
    g.add(vest, hemTrim, collarTrim, chestPatch);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, shirtMat, accentMat, 1.04),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.0, shirtMat),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.street_jersey = g;
  }

  // 1k. Gladiator Arena Armor
  {
    const g = new THREE.Group();
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 0.78), hatMat);
    strap.position.set(0, 2.26, 0.02);
    strap.rotation.z = 0.44;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.28, 12), armorMat);
    belt.position.y = 1.56;
    belt.scale.set(1.08, 1, 0.78);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 0.56, 12), suitMat);
    skirt.position.y = 1.24;
    skirt.scale.set(1.06, 1, 0.78);
    const pld = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), armorMat);
    pld.scale.set(1.15, 0.85, 1.05);
    pld.position.set(-0.78, 2.6, 0);
    for (let s = -1; s <= 1; s++) {
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), goldTrimMat);
      spk.position.set(-0.82, 2.86, s * 0.16);
      spk.rotation.z = 0.3;
      g.add(spk);
    }
    g.add(strap, belt, skirt, pld);
    bodyGroup.add(g);
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.46, 10), goldTrimMat);
    bracer.position.set(0, -0.92, 0.22);
    bracer.rotation.x = -0.45;
    leftArm.add(bracer);
    const greaves = makePantPair(leftLeg, rightLeg, armorMat, 0.96, goldTrimMat);
    linkArmLegOverlayGroup(g, [g, ...g.children], [bracer, ...greaves]);
    extraBodyGroups.gladiator = g;
  }

  // 1l. Space Suit EVA
  {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.08, 0.84), suitMat);
    torso.position.set(0, 2.16, 0);
    const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.14), gunMetal);
    chestBox.position.set(0, 2.26, 0.45);
    const chestLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), accentMat);
    chestLed.position.set(0, 2.34, 0.52);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 20), gunMetal);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 2.74, 0.04);
    const plss = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.36), shirtMat);
    plss.position.set(0, 2.24, -0.52);
    g.add(torso, chestBox, chestLed, collarRing, plss);
    bodyGroup.add(g);
    const limbs = [
      ...makeSleevePair(leftArm, rightArm, suitMat, gunMetal, 1.1),
      ...makePantPair(leftLeg, rightLeg, suitMat, 1.08, gunMetal),
    ];
    linkArmLegOverlayGroup(g, [g, ...g.children], limbs);
    extraBodyGroups.space_suit = g;
  }

  // 1m. Pharaoh Regalia
  {
    const g = new THREE.Group();
    for (let r = 0; r < 3; r++) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.48 + r * 0.12, 0.055, 8, 20),
        r % 2 === 0 ? goldTrimMat : accentMat,
      );
      collar.rotation.x = Math.PI * 0.44;
      collar.position.set(0, 2.66 - r * 0.09, 0.06);
      g.add(collar);
    }
    const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.72, 14), suitMat);
    kilt.position.y = 1.38;
    kilt.scale.set(1.05, 1, 0.78);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.76, 0.1), goldTrimMat);
    apron.position.set(0, 1.36, 0.44);
    const scarabBelt = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), accentMat);
    scarabBelt.position.set(0, 1.72, 0.46);
    g.add(kilt, apron, scarabBelt);
    bodyGroup.add(g);
    const brL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.4, 10), goldTrimMat);
    brL.position.set(0, -0.92, 0.22);
    brL.rotation.x = -0.45;
    const brR = brL.clone();
    leftArm.add(brL);
    rightArm.add(brR);
    const legs = makePantPair(leftLeg, rightLeg, goldTrimMat, 0.94);
    linkArmLegOverlayGroup(g, [g, ...g.children], [brL, brR, ...legs]);
    extraBodyGroups.pharaoh_regalia = g;
  }

  // =========================================================================
  // 2) EXTRA HAIRSTYLES (7 new HairStyles)
  // =========================================================================
  const extraHairGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      blondeMat,
    );
    cap.position.set(0, 0.25, -0.02);
    const pomp = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 6, 10), blondeMat);
    pomp.rotation.x = Math.PI * 0.32;
    pomp.position.set(0, 0.48, 0.26);
    g.add(cap, pomp);
    g.visible = false;
    head.add(g);
    extraHairGroups.pompadour = g;
  }

  {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.51, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      blondeMat,
    );
    cap.position.set(0, 0.26, -0.02);
    g.add(cap);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.2 + (Math.PI * 1.6 * i) / 9;
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.55, 4, 7), blondeMat);
      lock.position.set(Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45 - 0.04);
      lock.rotation.z = -Math.cos(a) * 0.22;
      lock.rotation.x = Math.sin(a) * 0.22;
      g.add(lock);
    }
    g.visible = false;
    head.add(g);
    extraHairGroups.dreads = g;
  }

  {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      blondeMat,
    );
    cap.position.set(0, 0.25, -0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), accentMat);
    band.position.set(0, 0.24, -0.49);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 8), blondeMat);
    tail.rotation.x = Math.PI * 0.85;
    tail.position.set(0, -0.04, -0.62);
    g.add(cap, band, tail);
    g.visible = false;
    head.add(g);
    extraHairGroups.ponytail = g;
  }

  {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      blondeMat,
    );
    cap.position.set(0, 0.25, -0.02);
    g.add(cap);
    [-1, 1].forEach((side) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), accentMat);
      tie.rotation.y = Math.PI / 2;
      tie.position.set(side * 0.48, 0.22, -0.05);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.64, 8), blondeMat);
      tail.position.set(side * 0.62, -0.06, -0.08);
      tail.rotation.z = side * 2.82;
      g.add(tie, tail);
    });
    g.visible = false;
    head.add(g);
    extraHairGroups.twin_tails = g;
  }

  {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.53, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      blondeMat,
    );
    dome.position.set(0, 0.22, -0.03);
    const curtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.54, 0.44, 14, 1, false, Math.PI * 0.35, Math.PI * 1.3),
      blondeMat,
    );
    curtain.position.set(0, 0.02, -0.04);
    g.add(dome, curtain);
    g.visible = false;
    head.add(g);
    extraHairGroups.bob_cut = g;
  }

  {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      blondeMat,
    );
    cap.position.set(0, 0.24, -0.02);
    g.add(cap);
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * 2 * i) / 9;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.54, 5), blondeMat);
      spike.position.set(Math.cos(a) * 0.38, 0.52 + (i % 2) * 0.08, Math.sin(a) * 0.38 - 0.04);
      spike.rotation.z = -Math.cos(a) * 0.55;
      spike.rotation.x = Math.sin(a) * 0.55;
      g.add(spike);
    }
    g.visible = false;
    head.add(g);
    extraHairGroups.anime_wild = g;
  }

  {
    const g = new THREE.Group();
    const buzz = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
      blondeMat,
    );
    buzz.scale.set(0.96, 0.98, 0.98);
    buzz.position.set(0, 0.22, -0.01);
    g.add(buzz);
    g.visible = false;
    head.add(g);
    extraHairGroups.bald_fade = g;
  }

  // =========================================================================
  // 3) EXTRA FACIAL HAIRS (5 new FacialHairs)
  // =========================================================================
  const extraFacialHairGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    [-0.14, 0.14].forEach((bx) => {
      const braid = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.78, 8), beardMat);
      braid.rotation.x = Math.PI;
      braid.position.set(bx, -0.44, 0.34);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), goldTrimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(bx, -0.62, 0.34);
      g.add(braid, ring);
    });
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 5, 8), beardMat);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, -0.14, 0.43);
    g.add(stache);
    g.visible = false;
    head.add(g);
    extraFacialHairGroups.viking_beard = g;
  }

  {
    const g = new THREE.Group();
    const stub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.27, 0.24, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      facialHairMat,
    );
    stub.position.set(0, -0.26, 0.08);
    g.add(stub);
    g.visible = false;
    head.add(g);
    extraFacialHairGroups.stubble = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 7), facialHairMat);
      wing.position.set(side * 0.15, -0.13, 0.43);
      wing.rotation.z = -side * 1.25;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.018, 6, 10, Math.PI * 1.3), facialHairMat);
      curl.position.set(side * 0.28, -0.1, 0.43);
      curl.rotation.z = side > 0 ? -0.4 : 2.1;
      g.add(wing, curl);
    });
    g.visible = false;
    head.add(g);
    extraFacialHairGroups.imperial_stache = g;
  }

  {
    const g = new THREE.Group();
    [-0.32, 0.32].forEach((cx) => {
      const chop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.24), facialHairMat);
      chop.position.set(cx, -0.12, 0.2);
      g.add(chop);
    });
    g.visible = false;
    head.add(g);
    extraFacialHairGroups.mutton_chops = g;
  }

  {
    const g = new THREE.Group();
    const patch = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 5), facialHairMat);
    patch.rotation.x = Math.PI;
    patch.position.set(0, -0.29, 0.42);
    g.add(patch);
    g.visible = false;
    head.add(g);
    extraFacialHairGroups.soul_patch = g;
  }

  // =========================================================================
  // 4) EXTRA HATS & HELMETS (10 new HatStyles)
  // =========================================================================
  const extraHatGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.51, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hatMat,
    );
    dome.position.set(0, 0.26, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 18), hatBandMat);
    cuff.position.set(0, 0.29, 0);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hatBandMat);
    pom.position.set(0, 0.78, 0);
    g.add(dome, cuff, pom);
    g.visible = false;
    head.add(g);
    extraHatGroups.beanie = g;
  }

  {
    const g = new THREE.Group();
    const cowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.7),
      hatMat,
    );
    cowl.position.set(0, 0.14, -0.06);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 4), hatMat);
    peak.rotation.x = Math.PI * 0.48;
    peak.rotation.y = Math.PI / 4;
    peak.position.set(0, 0.4, 0.44);
    g.add(cowl, peak);
    g.visible = false;
    head.add(g);
    extraHatGroups.hood = g;
  }

  {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.64, 18, 16), shirtMat);
    shell.position.set(0, 0.1, -0.02);
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 16, 12, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.22, Math.PI * 0.5),
      goldTrimMat,
    );
    visor.position.set(0, 0.1, 0.18);
    visor.rotation.y = Math.PI * 0.5;
    [-0.63, 0.63].forEach((px) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), gunMetal);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(px, 0.08, 0);
      g.add(pod);
    });
    g.add(shell, visor);
    g.visible = false;
    head.add(g);
    extraHatGroups.astronaut_helm = g;
  }

  {
    const g = new THREE.Group();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.22, 18), shirtMat);
    band.position.set(0, 0.36, 0);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 12), shirtMat);
    puff.scale.set(1.06, 0.78, 1.06);
    puff.position.set(0, 0.72, 0);
    g.add(band, puff);
    g.visible = false;
    head.add(g);
    extraHatGroups.chef_hat = g;
  }

  {
    const g = new THREE.Group();
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.24, 0.06, 26), hatMat);
    brim.position.set(0, 0.28, 0);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.04, 8, 26), accentMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, 0.3, 0);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.56, 18), hatMat);
    crown.position.set(0, 0.56, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 18), hatBandMat);
    band.position.set(0, 0.34, 0);
    g.add(brim, trim, crown, band);
    g.visible = false;
    head.add(g);
    extraHatGroups.sombrero = g;
  }

  {
    const g = new THREE.Group();
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.26, 18), hatMat);
    crown.position.set(0, 0.42, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.1, 18), hatBandMat);
    band.position.set(0, 0.33, 0);
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, 0.045, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      shoeMat,
    );
    visor.position.set(0, 0.28, 0.24);
    visor.rotation.x = 0.2;
    const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldTrimMat);
    shield.scale.set(1.1, 1.3, 0.4);
    shield.position.set(0, 0.46, 0.52);
    g.add(crown, band, visor, shield);
    g.visible = false;
    head.add(g);
    extraHatGroups.police_cap = g;
  }

  {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
      armorMat,
    );
    shell.position.set(0, 0.2, -0.02);
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.16, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      accentMat,
    );
    visor.position.set(0, 0.15, 0.06);
    [-0.54, 0.54].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.26), accentMat);
      fin.position.set(fx, 0.36, -0.08);
      fin.rotation.x = -0.35;
      g.add(fin);
    });
    g.add(shell, visor);
    g.visible = false;
    head.add(g);
    extraHatGroups.cyber_helm = g;
  }

  {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.24, 16), hatBandMat);
    outer.position.set(0, 0.36, 0);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.56, 14), goldTrimMat);
    inner.position.set(0, 0.68, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), accentMat);
    knob.position.set(0, 1.0, 0);
    g.add(outer, inner, knob);
    g.visible = false;
    head.add(g);
    extraHatGroups.pharaoh_crown = g;
  }

  {
    const g = new THREE.Group();
    const skullCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hatMat,
    );
    skullCap.position.set(0, 0.24, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.055, 0.95), hatMat);
    board.position.set(0, 0.52, 0);
    board.rotation.y = Math.PI / 4;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 0.42, 6), goldTrimMat);
    tassel.position.set(0.46, 0.32, 0.18);
    g.add(skullCap, board, tassel);
    g.visible = false;
    head.add(g);
    extraHatGroups.graduate_cap = g;
  }

  {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.51, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hatMat,
    );
    dome.position.set(0, 0.26, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 18), hatBandMat);
    cuff.position.set(0, 0.29, 0);
    [-0.24, 0.24].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 5, 8), hatMat);
      ear.position.set(ex, 0.86, 0);
      ear.rotation.z = ex < 0 ? 0.16 : -0.16;
      const inEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.34, 4, 6), hatBandMat);
      inEar.position.set(ex, 0.85, 0.06);
      inEar.rotation.z = ex < 0 ? 0.16 : -0.16;
      g.add(ear, inEar);
    });
    g.add(dome, cuff);
    g.visible = false;
    head.add(g);
    extraHatGroups.bunny_beanie = g;
  }

  // =========================================================================
  // 5) EXTRA EYEWEAR (7 new Eyewears)
  // =========================================================================
  const extraEyewearGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    [-0.19, 0.19].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), goldTrimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(gx, 0.13, 0.47);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), accentMat);
      lens.position.set(gx, 0.13, 0.515);
      g.add(rim, lens);
    });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.025, 6, 20), shoeMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.13, 0);
    g.add(strap);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.cyber_goggles = g;
  }

  {
    const g = new THREE.Group();
    [-0.19, 0.19].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 18), goldTrimMat);
      rim.position.set(gx, 0.13, 0.475);
      g.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), goldTrimMat);
    bridge.position.set(0, 0.14, 0.475);
    g.add(bridge);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.round_glasses = g;
  }

  {
    const g = new THREE.Group();
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.04, 12), shoeMat);
    patch.rotation.x = Math.PI / 2;
    patch.position.set(-0.19, 0.13, 0.47);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.018, 6, 20), shoeMat);
    strap.rotation.x = Math.PI / 2;
    strap.rotation.y = 0.28;
    strap.position.set(0, 0.14, 0);
    g.add(patch, strap);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.eyepatch = g;
  }

  {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.22), gunDark);
    box.position.set(0, 0.13, 0.46);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.04), accentMat);
    led.position.set(0, 0.13, 0.575);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.03, 6, 20), gunDark);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.14, 0);
    g.add(box, led, strap);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.vr_headset = g;
  }

  {
    const g = new THREE.Group();
    [-0.19, 0.19].forEach((gx) => {
      const starA = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.26, 3), accentMat);
      starA.position.set(gx, 0.14, 0.47);
      const starB = starA.clone();
      starB.rotation.z = Math.PI;
      starB.position.set(gx, 0.11, 0.47);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lensMat);
      center.scale.set(1, 1, 0.4);
      center.position.set(gx, 0.13, 0.49);
      g.add(starA, starB, center);
    });
    g.visible = false;
    head.add(g);
    extraEyewearGroups.star_shades = g;
  }

  {
    const g = new THREE.Group();
    const mask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.36, 0.32, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      armorMat,
    );
    mask.position.set(0, -0.18, 0.06);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), accentMat);
    vent.position.set(0, -0.18, 0.5);
    g.add(mask, vent);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.oni_half_mask = g;
  }

  {
    const g = new THREE.Group();
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.22), gunDark);
    ear.position.set(0.5, 0.13, 0.12);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.03), accentMat);
    glass.position.set(0.24, 0.13, 0.48);
    g.add(ear, glass);
    g.visible = false;
    head.add(g);
    extraEyewearGroups.scouter = g;
  }

  // =========================================================================
  // 6) EXTRA BACK ACCESSORIES (7 new BackAccessories)
  // =========================================================================
  const extraBackGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.86, 0.36), hatMat);
    pack.position.set(0, 2.12, -0.46);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.38), hatBandMat);
    flap.position.set(0, 2.46, -0.46);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10), accentMat);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, 2.66, -0.46);
    g.add(pack, flap, roll);
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.backpack = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const kat = new THREE.Group();
      const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1.9, 8), hatMat);
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), goldTrimMat);
      guard.position.y = 0.96;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.4, 8), accentMat);
      hilt.position.y = 1.18;
      kat.add(scabbard, guard, hilt);
      kat.position.set(0, 2.24, -0.44 - (side > 0 ? 0.04 : 0));
      kat.rotation.z = side * 0.56;
      g.add(kat);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.katana_pack = g;
  }

  {
    const g = new THREE.Group();
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.72, 8), hatBandMat);
    seg1.position.set(0, 1.12, -0.58);
    seg1.rotation.x = -0.95;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.72, 8), hatBandMat);
    seg2.position.set(0, 1.06, -1.04);
    seg2.rotation.x = 0.45;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), accentMat);
    tip.scale.set(1, 1, 0.35);
    tip.position.set(0, 1.38, -1.24);
    tip.rotation.x = 0.25;
    g.add(seg1, seg2, tip);
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.demon_tail = g;
  }

  {
    const g = new THREE.Group();
    [-0.58, 0.58].forEach((cx) => {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.36), gunDark);
      mount.position.set(cx, 2.66, -0.34);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.05, 10), gunMetal);
      barrel.rotation.x = Math.PI * 0.44;
      barrel.position.set(cx, 2.86, 0.08);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), accentMat);
      ring.position.set(cx, 2.94, 0.56);
      g.add(mount, barrel, ring);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.dual_cannons = g;
  }

  {
    const g = new THREE.Group();
    [-0.42, 0.42].forEach((fx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.85, 8), gunWood);
      pole.position.set(fx, 2.85, -0.44);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.15, 0.04), hatMat);
      banner.position.set(fx, 3.2, -0.48);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), accentMat);
      crest.position.set(fx, 3.3, -0.5);
      g.add(pole, banner, crest);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.banner_flags = g;
  }

  {
    const g = new THREE.Group();
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.055, 8, 28), accentMat);
    ringOuter.position.set(0, 2.42, -0.44);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 8, 24), goldTrimMat);
    ringInner.position.set(0, 2.42, -0.42);
    g.add(ringOuter, ringInner);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldTrimMat);
      orb.position.set(Math.cos(a) * 1.36, 2.42 + Math.sin(a) * 1.36, -0.44);
      g.add(orb);
    }
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.energy_halo_back = g;
  }

  {
    const g = new THREE.Group();
    const guitar = new THREE.Group();
    const bodyA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.14), hatBandMat);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.08), gunWood);
    neck.position.y = 0.85;
    const headStock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.08), goldTrimMat);
    headStock.position.y = 1.42;
    guitar.add(bodyA, neck, headStock);
    guitar.position.set(0.05, 2.1, -0.46);
    guitar.rotation.z = -0.52;
    g.add(guitar);
    g.visible = false;
    bodyGroup.add(g);
    extraBackGroups.guitar_back = g;
  }

  // =========================================================================
  // 7) EXTRA WING STYLES (4 new WingStyles attached directly to bodyGroup)
  // =========================================================================
  const extraWingGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.55, 7), armorMat);
      arm1.position.set(side * 0.82, 2.9, -0.45);
      arm1.rotation.z = -side * 0.98;
      const web1 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.58, 3), hatBandMat);
      web1.scale.set(1.0, 1.0, 0.06);
      web1.position.set(side * 0.92, 2.34, -0.47);
      web1.rotation.z = -side * 1.15;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), goldTrimMat);
      tip.position.set(side * 1.52, 3.32, -0.45);
      tip.rotation.z = -side * 0.8;
      g.add(arm1, web1, tip);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraWingGroups.dragon = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      for (let f = 0; f < 5; f++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.18 - f * 0.14, 0.16, 0.05), accentMat);
        blade.position.set(side * (0.9 + (4 - f) * 0.08), 2.86 - f * 0.22, -0.48);
        blade.rotation.z = side * (0.42 - f * 0.16);
        blade.rotation.y = -side * 0.2;
        g.add(blade);
      }
    });
    g.visible = false;
    bodyGroup.add(g);
    extraWingGroups.cyber_holo = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.45, 0.05, 14), accentMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(1.25, 1.0, 0.92);
      upper.position.set(side * 0.88, 2.66, -0.46);
      upper.rotation.z = side * 0.35;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 0.05, 14), hatBandMat);
      lower.rotation.x = Math.PI / 2;
      lower.position.set(side * 0.72, 1.98, -0.46);
      lower.rotation.z = -side * 0.3;
      g.add(upper, lower);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraWingGroups.butterfly = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.38, 7), toothMat);
      spine.position.set(side * 0.76, 2.74, -0.45);
      spine.rotation.z = -side * 1.04;
      for (let r = 0; r < 4; r++) {
        const rib = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.95 - r * 0.14, 5), toothMat);
        rib.position.set(side * (0.64 + r * 0.16), 2.48 - r * 0.16, -0.46);
        rib.rotation.z = side * (1.2 - r * 0.2);
        g.add(rib);
      }
      g.add(spine);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraWingGroups.bone_wings = g;
  }

  // =========================================================================
  // 8) EXTRA HEADGEAR EXTRAS (7 new HeadgearExtras)
  // =========================================================================
  const extraHeadgearGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.45, 8), accentMat);
      base.position.set(side * 0.38, 0.56, 0.02);
      base.rotation.z = -side * 0.65;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.58, 8), accentMat);
      tip.position.set(side * 0.6, 0.92, 0.16);
      tip.rotation.z = -side * 0.12;
      tip.rotation.x = 0.25;
      g.add(base, tip);
    });
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.devil_horns_long = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), hatMat);
      ear.position.set(side * 0.32, 0.54, 0.04);
      ear.rotation.z = -side * 0.24;
      ear.rotation.y = side * 0.2;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), accentMat);
      inner.position.set(side * 0.32, 0.52, 0.09);
      inner.rotation.z = -side * 0.24;
      g.add(ear, inner);
    });
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.cat_ears = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 5, 8), hatMat);
      ear.position.set(side * 0.22, 0.78, 0);
      ear.rotation.z = -side * 0.12;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.38, 4, 6), accentMat);
      inner.position.set(side * 0.22, 0.78, 0.06);
      inner.rotation.z = -side * 0.12;
      g.add(ear, inner);
    });
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.bunny_ears = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.2), gunMetal);
      fin.position.set(side * 0.5, 0.34, -0.04);
      fin.rotation.z = -side * 0.2;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.06), accentMat);
      strip.position.set(side * 0.52, 0.36, 0.04);
      strip.rotation.z = -side * 0.2;
      g.add(fin, strip);
    });
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.cyber_ears = g;
  }

  {
    const g = new THREE.Group();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.47, 0.16, 16), goldTrimMat);
    band.position.y = 0.39;
    g.add(band);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42 + (i % 2) * 0.14, 5), accentMat);
      flame.position.set(Math.cos(a) * 0.44, 0.64, Math.sin(a) * 0.44);
      flame.rotation.z = -Math.cos(a) * 0.18;
      g.add(flame);
    }
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.flaming_crown = g;
  }

  {
    const g = new THREE.Group();
    const setting = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 14), goldTrimMat);
    setting.position.set(0, 0.28, 0.46);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), accentMat);
    gem.position.set(0, 0.28, 0.47);
    g.add(setting, gem);
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.third_eye = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.38, 7), toothMat);
      horn.position.set(side * 0.2, 0.46, 0.34);
      horn.rotation.x = 0.58;
      horn.rotation.z = -side * 0.22;
      g.add(horn);
    });
    g.visible = false;
    head.add(g);
    extraHeadgearGroups.oni_horns = g;
  }

  // =========================================================================
  // 9) EXTRA PATTERN OVERLAYS (6 new SkinPatterns)
  // =========================================================================
  const extraPatternGroups: Record<string, THREE.Group> = {};

  {
    const g = new THREE.Group();
    for (let row = 0; row < 2; row++) {
      for (let col = -2; col <= 2; col++) {
        if ((row + col) % 2 !== 0) continue;
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), accentMat);
        sq.position.set(col * 0.2, 2.34 - row * 0.22, 0.47);
        g.add(sq);
      }
    }
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.checkered = g;
  }

  {
    const g = new THREE.Group();
    const topB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.08), accentMat);
    topB.position.set(0.05, 2.38, 0.48);
    topB.rotation.z = 0.42;
    const botB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.08), accentMat);
    botB.position.set(-0.05, 2.04, 0.48);
    botB.rotation.z = 0.42;
    g.add(topB, botB);
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.lightning = g;
  }

  {
    const g = new THREE.Group();
    [-1, 1].forEach((side) => {
      const chev = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.08), accentMat);
      chev.position.set(side * 0.22, 2.28, 0.48);
      chev.rotation.z = side * 0.46;
      const chev2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.08), accentMat);
      chev2.position.set(side * 0.2, 2.02, 0.48);
      chev2.rotation.z = side * 0.46;
      g.add(chev, chev2);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.tribal = g;
  }

  {
    const g = new THREE.Group();
    [
      [0, 2.34, 0.5],
      [-0.28, 2.12, 0.48],
      [0.28, 2.12, 0.48],
      [0, 1.88, 0.49],
    ].forEach(([sx, sy, sz]) => {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), accentMat);
      star.position.set(sx, sy, sz);
      g.add(star);
    });
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.starfield = g;
  }

  {
    const g = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.52, 0.07),
        i % 2 === 0 ? accentMat : gunDark,
      );
      bar.position.set(i * 0.16, 1.72, 0.48);
      bar.rotation.z = 0.45;
      g.add(bar);
    }
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.hazard = g;
  }

  {
    const g = new THREE.Group();
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.04, 0.34, 6), goldTrimMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 2.28, 0.48);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), accentMat);
    gem.position.set(0, 2.28, 0.52);
    g.add(crest, gem);
    g.visible = false;
    bodyGroup.add(g);
    extraPatternGroups.royal_crest = g;
  }

  // =========================================================================
  // 10) EXTRA UNIQUE PROPS (10 new SkinUniqueProps)
  // =========================================================================
  const extraPropGroups: Record<string, THREE.Group> = {};

  // Energy Sword (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.04, -1.24, 0.42);
    g.rotation.x = Math.PI * 0.42;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), gunDark);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.1), gunMetal);
    guard.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.45, 0.04), accentMat);
    blade.position.y = 0.98;
    g.add(hilt, guard, blade);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.energy_sword = g;
  }

  // Flame Sword (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.04, -1.24, 0.42);
    g.rotation.x = Math.PI * 0.42;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), gunWood);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.1), goldTrimMat);
    guard.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.55, 4), accentMat);
    blade.scale.set(1, 1, 0.32);
    blade.position.y = 1.0;
    g.add(hilt, guard, blade);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.flame_sword = g;
  }

  // Katana in Hand (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.04, -1.24, 0.42);
    g.rotation.x = Math.PI * 0.44;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.42, 8), hatBandMat);
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), goldTrimMat);
    tsuba.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.52, 0.08), gunMetal);
    blade.position.y = 1.0;
    g.add(hilt, tsuba, blade);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.katana_hand = g;
  }

  // Golden Mic (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.04, -1.22, 0.42);
    g.rotation.x = Math.PI * 0.35;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.48, 10), goldTrimMat);
    handle.position.y = 0.2;
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), accentMat);
    headBall.position.y = 0.5;
    g.add(handle, headBall);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.golden_mic = g;
  }

  // Angel Harp (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.08, -1.16, 0.44);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18, Math.PI * 1.45), goldTrimMat);
    frame.rotation.z = -0.35;
    for (let s = -2; s <= 2; s++) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 4), accentMat);
      str.position.set(s * 0.08, 0, 0);
      g.add(str);
    }
    g.add(frame);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.angel_harp = g;
  }

  // Lightning Orb (left hand)
  {
    const g = new THREE.Group();
    g.position.set(-0.04, -1.24, 0.48);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), accentMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 16), goldTrimMat);
    ring.rotation.x = 0.8;
    g.add(core, ring);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.lightning_orb = g;
  }

  // Boxing Gloves (BOTH hands!)
  {
    const controller = new THREE.Group();
    const gloveMeshes: THREE.Object3D[] = [];
    for (const arm of [leftArm, rightArm]) {
      const glove = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hatBandMat);
      pad.scale.set(1.05, 1.15, 1.15);
      pad.position.set(0, -1.26, 0.4);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10), accentMat);
      cuff.position.set(0, -1.12, 0.32);
      cuff.rotation.x = -0.45;
      glove.add(pad, cuff);
      arm.add(glove);
      gloveMeshes.push(glove);
    }
    bodyGroup.add(controller);
    linkArmLegOverlayGroup(controller, [], gloveMeshes);
    extraPropGroups.boxing_gloves = controller;
  }

  // Mech Claw (left hand)
  {
    const g = new THREE.Group();
    g.position.set(0, -1.22, 0.4);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.24, 10), gunMetal);
    base.rotation.x = -0.45;
    [-0.12, 0.12].forEach((cx) => {
      const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 5), accentMat);
      pincer.rotation.x = Math.PI * 0.72;
      pincer.position.set(cx, -0.22, 0.14);
      g.add(pincer);
    });
    g.add(base);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.mech_claw = g;
  }

  // Shield Aegis (left forearm)
  {
    const g = new THREE.Group();
    g.position.set(-0.24, -0.94, 0.26);
    g.rotation.y = -Math.PI / 2;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 0.08, 6), armorMat);
    plate.rotation.x = Math.PI / 2;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 6), goldTrimMat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
    gem.position.z = 0.06;
    g.add(plate, trim, gem);
    g.visible = false;
    leftArm.add(g);
    extraPropGroups.shield_aegis = g;
  }

  // Floating Pet Drone (beside right shoulder)
  {
    const g = new THREE.Group();
    g.position.set(1.18, 3.25, 0.05);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), armorMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), accentMat);
    eye.position.set(0, 0, 0.2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 16), goldTrimMat);
    ring.rotation.x = Math.PI / 2;
    g.add(sphere, eye, ring);
    g.visible = false;
    bodyGroup.add(g);
    extraPropGroups.floating_pet_drone = g;
  }

  const setAllHidden = () => {
    Object.values(extraBodyGroups).forEach((g) => (g.visible = false));
    Object.values(extraHairGroups).forEach((g) => (g.visible = false));
    Object.values(extraFacialHairGroups).forEach((g) => (g.visible = false));
    Object.values(extraHatGroups).forEach((g) => (g.visible = false));
    Object.values(extraEyewearGroups).forEach((g) => (g.visible = false));
    Object.values(extraBackGroups).forEach((g) => (g.visible = false));
    Object.values(extraWingGroups).forEach((g) => (g.visible = false));
    Object.values(extraHeadgearGroups).forEach((g) => (g.visible = false));
    Object.values(extraPatternGroups).forEach((g) => (g.visible = false));
    Object.values(extraPropGroups).forEach((g) => (g.visible = false));
  };

  setAllHidden();

  return {
    extraBodyGroups,
    extraHairGroups,
    extraFacialHairGroups,
    extraHatGroups,
    extraEyewearGroups,
    extraBackGroups,
    extraWingGroups,
    extraHeadgearGroups,
    extraPatternGroups,
    extraPropGroups,
    setAllHidden,
  };
}
