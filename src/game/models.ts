import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';
import { MonsterId, WorldId } from './types';

export interface AdventurerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  scarfTail: THREE.Mesh;
  backSword: THREE.Group;
  handSword: THREE.Group;
  slashArc: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  weatherWearMaterials: THREE.MeshStandardMaterial[];
}

export interface GuardianRig {
  root: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  coreMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
}

export interface TempleGateRig {
  group: THREE.Group;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  sealRing: THREE.Mesh;
  portalGroup: THREE.Group;
  floatingRunes: THREE.Group;
  treasureRelic: THREE.Group;
  treasureGlowLight: THREE.PointLight;
}

/**
 * Builds an anatomically proportioned real-world male adventurer matching the reference art:
 * weathered olive-charcoal expedition canvas jacket (PBR fabric weave & creases), rolled linen
 * under-sleeves, draped crimson explorer scarf, distressed stitched full-grain leather backpack
 * with rolled bedroll & brass canteen, rugged field trousers, laced hiking boots, articulated
 * elbows & knees for natural walking/running/swimming/climbing, and realistic human facial anatomy.
 */
export function createAdventurerModel(textures: ProceduralTexturePack): AdventurerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x5c6358,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.04,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xb7b4a8,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.025,
    roughness: 0.84,
    metalness: 0.02,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0x922b26,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.03,
    roughness: 0.8,
    metalness: 0.03,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x8e694d,
    map: textures.leatherMap,
    bumpMap: textures.leatherBump,
    bumpScale: 0.045,
    roughness: 0.56,
    metalness: 0.1,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x524f49,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.03,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x5c4230,
    map: textures.leatherMap,
    bumpMap: textures.leatherBump,
    bumpScale: 0.04,
    roughness: 0.48,
    metalness: 0.14,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc99875,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1d1714,
    roughness: 0.78,
    metalness: 0.06,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.2, metalness: 0.1 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd3d8, roughness: 0.2, metalness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a94e, roughness: 0.26, metalness: 0.86 });

  const hitFlashMaterials = [jacketMat, scarfMat, leatherMat, trouserMat];
  const weatherWearMaterials = [jacketMat, sleeveMat, scarfMat, leatherMat, trouserMat, bootMat];

  // Grounding contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  // Sculpted anatomical pelvis & field utility belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.2, 0.22, 16), trouserMat);
  pelvis.scale.set(1.06, 1, 0.72);
  pelvis.position.y = 0.9;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.075, 16), leatherMat);
  belt.scale.set(1.07, 1, 0.76);
  belt.position.y = 0.99;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.04), goldMat);
  buckle.position.set(0, 0.99, 0.16);
  const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.07), leatherMat);
  hipPouch.position.set(-0.22, 0.94, 0.04);
  bodyGroup.add(buckle, hipPouch);

  // Tapered athletic torso & weathered expedition jacket with lapels & chest seam
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.18, 0.56, 16), jacketMat);
  torso.scale.set(1.08, 1, 0.72);
  torso.position.y = 1.28;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const chestPectoral = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), jacketMat);
  chestPectoral.scale.set(1.12, 0.72, 0.78);
  chestPectoral.position.set(0, 1.38, 0.02);
  bodyGroup.add(chestPectoral);

  // Diagonal stitched leather sword baldric strap
  const baldric = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.62, 0.34), leatherMat);
  baldric.position.set(0, 1.28, 0);
  baldric.rotation.z = -0.5;
  bodyGroup.add(baldric);

  // Natural sloped human shoulders & trapezius collar
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 8, 14), jacketMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 1.51, 0);
  shoulders.castShadow = true;
  bodyGroup.add(shoulders);

  // Layered weathered jacket coattail hem
  const tunicMat = jacketMat.clone();
  tunicMat.side = THREE.DoubleSide;
  const tunicFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.24, 0.35, 14, 1, true, Math.PI * 0.58, Math.PI * 0.84),
    tunicMat
  );
  tunicFlap.position.set(0, 0.8, -0.02);
  bodyGroup.add(tunicFlap);

  // Draped crimson explorer scarf with fabric weave
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.052, 10, 22), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2 + 0.12;
  scarfCollar.position.set(0, 1.56, -0.01);
  bodyGroup.add(scarfCollar);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.03), scarfMat);
  scarfTail.position.set(0.14, 1.26, -0.17);
  scarfTail.rotation.z = -0.14;
  scarfTail.rotation.x = 0.15;
  scarfTail.castShadow = true;
  bodyGroup.add(scarfTail);

  // Distressed Full-Grain Leather Backpack + Canvas Bedroll + Brass Canteen + Climbing Rope
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 1.26, -0.2);
  const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.138, 0.22, 8, 14), leatherMat);
  packMain.scale.set(1.22, 1.0, 0.66);
  packMain.castShadow = true;
  packGroup.add(packMain);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.12, 0.14), leatherMat);
  packFlap.position.set(0, 0.14, -0.01);
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.26, 0.03), bootMat);
  strapL.position.set(-0.08, 0.02, -0.09);
  const strapR = strapL.clone();
  strapR.position.x = 0.08;
  packGroup.add(packFlap, strapL, strapR);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.36, 14), sleeveMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.24, 0.01);
  packGroup.add(bedroll);

  const canteen = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 12), goldMat);
  canteen.position.set(-0.2, -0.08, 0.02);
  const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.019, 8, 16), goldMat);
  ropeCoil.position.set(0.18, -0.06, 0.03);
  ropeCoil.rotation.y = Math.PI / 2;
  packGroup.add(canteen, ropeCoil);
  bodyGroup.add(packGroup);

  // Sculpted Realistic Human Head Group (natural jaw, nose, ears, brows, eyes, layered hair & ponytail)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.12, 12), skinMat);
  neck.position.y = 1.61;
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.75, 0.01);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.122, 18, 16), skinMat);
  cranium.scale.set(0.9, 1.06, 0.98);
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.062, 0.095, 12), skinMat);
  jaw.scale.set(0.96, 1, 0.95);
  jaw.position.set(0, -0.075, 0.025);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skinMat);
  earL.scale.set(0.45, 1.1, 0.7);
  earL.position.set(-0.11, -0.01, -0.005);
  const earR = earL.clone();
  earR.position.x = 0.11;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 8), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.018, 0.124);

  const eyeGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.042, 0.012, 0.106);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.042, 0.012, 0.106);

  const browGeo = new THREE.BoxGeometry(0.038, 0.01, 0.014);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.042, 0.038, 0.112);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.position.set(0.042, 0.038, 0.112);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.128, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  hairCrown.scale.set(0.94, 1.07, 1.03);
  hairCrown.position.set(0, 0.012, -0.01);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), hairMat);
  hairBack.scale.set(0.95, 0.92, 0.72);
  hairBack.position.set(0, -0.025, -0.055);

  const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.21, 10), hairMat);
  ponytail.position.set(0, -0.08, -0.145);
  ponytail.rotation.x = -0.34;

  headGroup.add(cranium, jaw, earL, earR, nose, eyeL, eyeR, browL, browR, hairCrown, hairBack, ponytail);
  bodyGroup.add(headGroup);

  const buildSword = () => {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.98, 0.016), steelMat);
    blade.position.y = 0.56;
    blade.castShadow = true;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.046), goldMat);
    guard.position.y = 0.08;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.22, 10), leatherMat);
    grip.position.y = -0.05;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldMat);
    pommel.position.y = -0.17;
    g.add(blade, guard, grip, pommel);
    return g;
  };

  const backSword = buildSword();
  backSword.position.set(0.04, 1.04, -0.31);
  backSword.rotation.z = -0.38;
  backSword.rotation.x = 0.08;
  bodyGroup.add(backSword);

  // Articulated Human Arms (Upper Arm + Elbow Forearm Pivot + Leather Bracer + Sculpted Hand)
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.265, 1.49, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 8, 12), jacketMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.28, 0);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.19, 8, 12), sleeveMat);
    lower.position.y = -0.12;
    lower.castShadow = true;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.12, 12), leatherMat);
    bracer.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
    hand.scale.set(0.85, 1.1, 0.72);
    hand.position.y = -0.295;
    forearm.add(lower, bracer, hand);
    arm.add(forearm);
    return { arm, forearm };
  };

  const leftArmRig = makeArm(-1);
  const rightArmRig = makeArm(1);
  bodyGroup.add(leftArmRig.arm, rightArmRig.arm);

  const handSword = buildSword();
  handSword.position.set(0, -0.3, 0.08);
  handSword.rotation.x = Math.PI * 0.48;
  handSword.visible = false;
  rightArmRig.forearm.add(handSword);

  const slashGeo = new THREE.RingGeometry(1.15, 2.55, 28, 1, -Math.PI * 0.4, Math.PI * 0.8);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffd773,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.set(0, 1.15, 0.6);
  bodyGroup.add(slashArc);

  // Articulated Human Legs (Anatomical Thigh + Knee Shin Pivot + Sculpted Laced Hiking Boot)
  const makeLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.118, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.29, 8, 12), trouserMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.41, 0);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.049, 0.34, 12), trouserMat);
    calf.position.y = -0.17;
    calf.castShadow = true;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.13, 12), bootMat);
    bootShaft.position.y = -0.34;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.12, 6, 10), bootMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1.05, 1.0, 0.75);
    bootFoot.position.set(0, -0.41, 0.045);
    bootFoot.castShadow = true;
    shin.add(calf, bootShaft, bootFoot);
    leg.add(shin);
    return { leg, shin };
  };

  const leftLegRig = makeLeg(-1);
  const rightLegRig = makeLeg(1);
  bodyGroup.add(leftLegRig.leg, rightLegRig.leg);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm: leftArmRig.arm,
    rightArm: rightArmRig.arm,
    leftForearm: leftArmRig.forearm,
    rightForearm: rightArmRig.forearm,
    leftLeg: leftLegRig.leg,
    rightLeg: rightLegRig.leg,
    leftShin: leftLegRig.shin,
    rightShin: rightLegRig.shin,
    scarfTail,
    backSword,
    handSword,
    slashArc,
    hitFlashMaterials,
    weatherWearMaterials,
  };
}

/**
 * Builds the distinct fantasy Guardian boss model tailored to each of the 5 worlds:
 * - Jungle Guardian (mossy stone-and-root sentinel, emerald runic core, antler horns)
 * - Cave Stalker (obsidian crystal predator, glowing violet crystal dorsal spines)
 * - Stone Guardian (colossal gilded granite warrior with rune shield & crested helm)
 * - Ice Beast (frost-armored glacial behemoth with translucent ice horns & blue core)
 * - Ancient King (crowned golden sovereign with crimson royal cape & runic greatsword)
 */
export function createWorldMonsterModel(
  monsterId: MonsterId,
  textures: ProceduralTexturePack,
  scale = 1.0
): GuardianRig {
  const root = new THREE.Group();

  const palette = {
    jungle_guardian: {
      body: 0xd8d4c4,
      accent: 0x3b5828,
      trim: 0x3c2d20,
      rune: 0x67e8a2,
      runeEmissive: 0x26b96c,
      ring: 0xf59e0b,
    },
    sand_sentinel: {
      body: 0xe3c28d,
      accent: 0xb8742e,
      trim: 0x6e4720,
      rune: 0xffb347,
      runeEmissive: 0xd97706,
      ring: 0xf59e0b,
    },
    reef_stalker: {
      body: 0x34515e,
      accent: 0x1e606b,
      trim: 0x1a303b,
      rune: 0x5eead4,
      runeEmissive: 0x0d9488,
      ring: 0x2dd4bf,
    },
    stone_guardian: {
      body: 0xd9c2a3,
      accent: 0x8f6737,
      trim: 0x5c4632,
      rune: 0x67e8f9,
      runeEmissive: 0x0891b2,
      ring: 0x38bdf8,
    },
    ice_beast: {
      body: 0xdbeafe,
      accent: 0x7dd3fc,
      trim: 0x475569,
      rune: 0x38bdf8,
      runeEmissive: 0x0284c7,
      ring: 0x38bdf8,
    },
    ancient_king: {
      body: 0x2b2623,
      accent: 0xe5b953,
      trim: 0x8c1d18,
      rune: 0xffe082,
      runeEmissive: 0xeab308,
      ring: 0xfacc15,
    },
  }[monsterId];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: palette.body,
    map: monsterId === 'ancient_king' ? null : textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: monsterId === 'ancient_king' ? 0.32 : monsterId === 'ice_beast' ? 0.28 : 0.82,
    metalness: monsterId === 'ancient_king' ? 0.78 : monsterId === 'ice_beast' ? 0.25 : 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: monsterId === 'ancient_king' ? 0.24 : 0.72,
    metalness: monsterId === 'ancient_king' ? 0.88 : 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.78,
    metalness: 0.12,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: palette.rune,
    emissive: palette.runeEmissive,
    emissiveIntensity: 1.75,
    roughness: 0.2,
    metalness: 0.35,
  });

  const hitFlashMaterials = [stoneMat, accentMat, trimMat];

  // Contact shadow
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Ground telegraph ring
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 3.8, 32),
    new THREE.MeshBasicMaterial({
      color: palette.ring,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;
  root.add(telegraphRing);

  const torso = new THREE.Group();
  torso.position.y = 1.6;
  root.add(torso);

  const isAgile = monsterId === 'reef_stalker';
  const chestW = isAgile ? 1.2 : 1.58;
  const chestH = isAgile ? 1.15 : 1.38;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestW, chestH, 0.94), stoneMat);
  chest.position.y = 0.55;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Distinct shoulders
  const pauldronGeo =
    monsterId === 'ice_beast' || monsterId === 'reef_stalker'
      ? new THREE.OctahedronGeometry(0.56, 0)
      : new THREE.DodecahedronGeometry(0.54, 0);
  const leftPauldron = new THREE.Mesh(pauldronGeo, accentMat);
  leftPauldron.position.set(-(chestW * 0.62), 1.05, 0);
  leftPauldron.castShadow = true;
  const rightPauldron = new THREE.Mesh(pauldronGeo, accentMat);
  rightPauldron.position.set(chestW * 0.62, 1.05, 0);
  rightPauldron.castShadow = true;
  torso.add(leftPauldron, rightPauldron);

  // Glowing runic energy core
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), runeMat);
  coreMesh.position.set(0, 0.58, 0.5);
  torso.add(coreMesh);

  // Head + World-specific Crown / Horns / Spines
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.64), stoneMat);
  head.position.set(0, 1.54, 0.12);
  head.castShadow = true;
  torso.add(head);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.08), runeMat);
  eyeL.position.set(-0.16, 1.58, 0.45);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.08), runeMat);
  eyeR.position.set(0.16, 1.58, 0.45);
  torso.add(eyeL, eyeR);

  if (monsterId === 'ancient_king') {
    // Spiked Golden Royal Crown + Flowing Crimson Cape
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.22, 8), accentMat);
    crownBand.position.set(0, 1.98, 0.12);
    torso.add(crownBand);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 5), accentMat);
      spike.position.set(Math.cos(a) * 0.36, 2.24, 0.12 + Math.sin(a) * 0.36);
      torso.add(spike);
    }
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.1, 0.08), trimMat);
    cape.position.set(0, 0.18, -0.54);
    cape.rotation.x = 0.14;
    torso.add(cape);
  } else if (monsterId === 'reef_stalker') {
    // Glowing Turquoise Coral Dorsal Spines
    for (let i = 0; i < 4; i++) {
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85 - i * 0.1, 5), runeMat);
      crystal.position.set(0, 1.5 - i * 0.32, -0.45);
      crystal.rotation.x = -0.6;
      torso.add(crystal);
    }
  } else if (monsterId === 'stone_guardian' || monsterId === 'sand_sentinel') {
    // Crested Temple Warrior Helm / Pharaoh Headdress
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.78), accentMat);
    crest.position.set(0, 2.08, 0.1);
    torso.add(crest);
  } else {
    // Horned crown for Jungle Guardian & Ice Beast
    const hornMat = monsterId === 'ice_beast' ? runeMat : trimMat;
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.82, 6), hornMat);
      horn.position.set(side * 0.44, 2.06, 0.05);
      horn.rotation.z = -side * 0.4;
      horn.rotation.x = -0.18;
      torso.add(horn);
    }
  }

  // Arms
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * (chestW * 0.72), 0.92, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.42), trimMat);
    upper.position.y = -0.4;
    upper.castShadow = true;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.56), stoneMat);
    fist.position.y = -1.08;
    fist.castShadow = true;
    const runeBand = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.12, 0.59), runeMat);
    runeBand.position.y = -0.88;
    arm.add(upper, fist, runeBand);

    // Ancient King carries a radiant runic greatsword in right hand; Stone Guardian carries a rune shield in left!
    if (monsterId === 'ancient_king' && side === 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.06), runeMat);
      blade.position.set(0, -1.6, 0.95);
      blade.rotation.x = Math.PI * 0.44;
      arm.add(blade);
    } else if (monsterId === 'stone_guardian' && side === -1) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 1.15), accentMat);
      shield.position.set(-0.36, -0.95, 0.15);
      arm.add(shield);
    }
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Heavy Legs
  const makeLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.46, 1.45, 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.5), stoneMat);
    pillar.position.y = -0.68;
    pillar.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.74), accentMat);
    foot.position.set(0, -1.28, 0.1);
    foot.castShadow = true;
    leg.add(pillar, foot);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  root.scale.setScalar(scale);

  return {
    root,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coreMesh,
    telegraphRing,
    hitFlashMaterials,
  };
}

/**
 * Khmer/Angkor-inspired weathered tiered sandstone stupa matching the reference image.
 */
export function createAncientStupa(
  stoneMat: THREE.Material,
  accentMat: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 4.4), stoneMat);
  base1.position.y = 0.6;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 3.4), stoneMat);
  base2.position.y = 1.75;
  base2.castShadow = true;
  base2.receiveShadow = true;

  const accentTrim = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.18, 3.54), accentMat);
  accentTrim.position.y = 2.34;

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.38, 16, 12), stoneMat);
  dome.scale.set(1, 0.92, 1);
  dome.position.y = 3.35;
  dome.castShadow = true;

  const spire1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.82, 1.1, 10), stoneMat);
  spire1.position.y = 4.7;
  spire1.castShadow = true;

  const spire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.44, 1.0, 10), stoneMat);
  spire2.position.y = 5.65;
  spire2.castShadow = true;

  const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 8), stoneMat);
  spireTip.position.y = 6.5;

  g.add(base1, base2, accentTrim, dome, spire1, spire2, spireTip);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Glowing crystal cluster formation for Lost Caves & Frozen Mountain.
 */
export function createCrystalSpireCluster(
  crystalHex: number,
  emissiveHex: number,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: crystalHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.25,
  });

  const spikes = [
    { x: 0, z: 0, r: 0.65, h: 5.2, rx: 0.05, rz: -0.08 },
    { x: 0.72, z: 0.35, r: 0.46, h: 3.6, rx: 0.28, rz: -0.34 },
    { x: -0.68, z: -0.25, r: 0.42, h: 3.1, rx: -0.22, rz: 0.38 },
    { x: 0.18, z: -0.65, r: 0.35, h: 2.4, rx: -0.36, rz: -0.1 },
  ];
  for (const sp of spikes) {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(sp.r, sp.h, 6), mat);
    mesh.position.set(sp.x, sp.h * 0.45, sp.z);
    mesh.rotation.set(sp.rx, sp.x, sp.rz);
    mesh.castShadow = true;
    g.add(mesh);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Carved ancient obelisk / royal banner column for Forgotten City & Treasure Kingdom.
 */
export function createMonumentObelisk(
  stoneMat: THREE.Material,
  accentMat: THREE.Material,
  withBanner: boolean,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 2.6), stoneMat);
  base.position.y = 0.55;
  base.castShadow = true;
  base.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 8.2, 4), stoneMat);
  shaft.position.y = 5.1;
  shaft.rotation.y = Math.PI / 4;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.4, 4), accentMat);
  cap.position.y = 9.9;
  cap.rotation.y = Math.PI / 4;
  g.add(base, shaft, cap);

  if (withBanner) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.08), accentMat);
    banner.position.set(0, 5.2, 0.85);
    g.add(banner);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Main Hidden Temple Sanctuary + Sliding Monolith Gate + Inner Treasure Chamber.
 */
export function createTempleSanctuary(
  stoneMat: THREE.Material,
  accentMat: THREE.Material,
  worldId: WorldId
): TempleGateRig {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: worldId === 'mystery_island' ? 0x5eead4 : worldId === 'frozen_mountain' ? 0x93c5fd : 0xe3b450,
    emissive: worldId === 'mystery_island' ? 0x0f766e : worldId === 'frozen_mountain' ? 0x1d4ed8 : 0x6b460a,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.86,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: worldId === 'frozen_mountain' ? 0x526b82 : worldId === 'mystery_island' ? 0x263b42 : 0x3b3932,
    roughness: 0.88,
    metalness: 0.08,
  });

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(26, 2.6, 28), stoneMat);
  terrace.position.set(0, -1.3, -9);
  terrace.receiveShadow = true;
  group.add(terrace);

  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10.5 + i * 0.45, 0.34, 1.25), stoneMat);
    step.position.set(0, -0.18 - i * 0.3, 5.2 + i * 1.15);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  const leftBastion = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.5, 4.2), stoneMat);
  leftBastion.position.set(-7.1, 4.75, 0);
  leftBastion.castShadow = true;
  leftBastion.receiveShadow = true;

  const rightBastion = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.5, 4.2), stoneMat);
  rightBastion.position.set(7.1, 4.75, 0);
  rightBastion.castShadow = true;
  rightBastion.receiveShadow = true;

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(23.5, 2.4, 4.6), stoneMat);
  lintel.position.set(0, 8.6, 0);
  lintel.castShadow = true;

  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 4.2), stoneMat);
  tier2.position.set(0, 10.9, -0.4);
  tier2.castShadow = true;

  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(12, 2.0, 3.8), stoneMat);
  tier3.position.set(0, 13.0, -0.8);
  tier3.castShadow = true;

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(23.8, 0.38, 4.8), accentMat);
  roofTrim.position.set(0, 9.88, 0);

  group.add(leftBastion, rightBastion, lintel, tier2, tier3, roofTrim);

  // Crown the sanctuary roof with biome-native silhouette landmarks
  if (worldId === 'mystery_island' || worldId === 'frozen_mountain') {
    const cHex = worldId === 'mystery_island' ? 0x5eead4 : 0xbae6fd;
    const eHex = worldId === 'mystery_island' ? 0x0d9488 : 0x0284c7;
    const centerCrystal = createCrystalSpireCluster(cHex, eHex, 1.5);
    centerCrystal.position.set(0, 14.0, -1.0);
    const leftCrystal = createCrystalSpireCluster(cHex, eHex, 1.0);
    leftCrystal.position.set(-8.2, 9.5, 0);
    const rightCrystal = createCrystalSpireCluster(cHex, eHex, 1.0);
    rightCrystal.position.set(8.2, 9.5, 0);
    group.add(centerCrystal, leftCrystal, rightCrystal);
  } else {
    const centerStupa = createAncientStupa(stoneMat, accentMat, 1.35);
    centerStupa.position.set(0, 14.0, -1.0);
    const leftStupa = createAncientStupa(stoneMat, accentMat, 0.95);
    leftStupa.position.set(-8.2, 9.5, 0);
    const rightStupa = createAncientStupa(stoneMat, accentMat, 0.95);
    rightStupa.position.set(8.2, 9.5, 0);
    group.add(centerStupa, leftStupa, rightStupa);
  }

  // Sliding Double Monolith Stone Doors
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.85, 7.4, 1.35), darkStoneMat);
  leftDoor.position.set(-1.42, 3.7, 0);
  leftDoor.castShadow = true;
  leftDoor.receiveShadow = true;

  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(2.85, 7.4, 1.35), darkStoneMat);
  rightDoor.position.set(1.42, 3.7, 0);
  rightDoor.castShadow = true;
  rightDoor.receiveShadow = true;
  group.add(leftDoor, rightDoor);

  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 12, 28), goldMat);
  sealRing.position.set(0, 3.6, 0.85);
  group.add(sealRing);

  // Inner Treasure Chamber walls
  const chamberLeft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 20), stoneMat);
  chamberLeft.position.set(-10.2, 4.5, -11);
  chamberLeft.receiveShadow = true;

  const chamberRight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.0, 20), stoneMat);
  chamberRight.position.set(10.2, 4.5, -11);
  chamberRight.receiveShadow = true;

  const chamberBack = new THREE.Mesh(new THREE.BoxGeometry(22.8, 9.5, 2.4), stoneMat);
  chamberBack.position.set(0, 4.75, -20.5);
  chamberBack.receiveShadow = true;

  const chamberRoof = new THREE.Mesh(new THREE.BoxGeometry(22.5, 1.2, 19.5), stoneMat);
  chamberRoof.position.set(0, 9.3, -11);
  group.add(chamberLeft, chamberRight, chamberBack, chamberRoof);

  // Golden Treasure Pedestal & Relic Chest inside the chamber
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.0, 8), stoneMat);
  altarBase.position.set(0, 0.5, -13);
  altarBase.receiveShadow = true;
  group.add(altarBase);

  const treasureRelic = new THREE.Group();
  treasureRelic.position.set(0, 1.35, -13);

  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 0.92), goldMat);
  chestBody.castShadow = true;
  const chestLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.42, 12, 1, false, 0, Math.PI),
    goldMat
  );
  chestLid.rotation.z = Math.PI / 2;
  chestLid.position.y = 0.41;

  const mapScroll = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe49a,
      emissive: 0xf5b83d,
      emissiveIntensity: 1.7,
      roughness: 0.15,
      metalness: 0.75,
    })
  );
  mapScroll.position.y = 1.45;
  treasureRelic.add(chestBody, chestLid, mapScroll);
  group.add(treasureRelic);

  // Blazing Concentric Golden Stasis Portal (inside chamber & framed through the temple doorway)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 4.1, -17.8);
  const portalColor = worldId === 'mystery_island' ? 0x38e8ff : worldId === 'frozen_mountain' ? 0x93c5fd : 0xffcb52;
  const portalCoreMat = new THREE.MeshBasicMaterial({
    color: portalColor,
    transparent: true,
    opacity: worldId === 'treasure_kingdom' ? 0.52 : 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalCore = new THREE.Mesh(new THREE.CircleGeometry(3.3, 32), portalCoreMat);
  const ringMatOuter = new THREE.MeshStandardMaterial({
    color: portalColor,
    emissive: portalColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.7,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.16, 10, 36), ringMatOuter);
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.11, 10, 32), ringMatOuter);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 10, 28), ringMatOuter);
  portalGroup.add(portalCore, outerRing, midRing, innerRing);
  group.add(portalGroup);

  // Floating Ancient Mystic Rune Glyphs rising gently along the temple steps
  const floatingRunes = new THREE.Group();
  const runeMat = new THREE.MeshBasicMaterial({
    color: worldId === 'mystery_island' ? 0x38f2ff : worldId === 'frozen_mountain' ? 0xbbe8ff : 0xffcf64,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const runeGeo = new THREE.OctahedronGeometry(0.16, 0);
  const runeCoords = [
    { x: -3.2, y: 1.4, z: 6.2 },
    { x: 3.1, y: 1.8, z: 6.8 },
    { x: -2.1, y: 2.3, z: 4.5 },
    { x: 2.3, y: 2.7, z: 4.9 },
    { x: -3.8, y: 3.6, z: 2.8 },
    { x: 3.7, y: 3.9, z: 2.6 },
    { x: -1.4, y: 4.8, z: 2.2 },
    { x: 1.5, y: 5.1, z: 2.1 },
    { x: -4.6, y: 5.8, z: 2.4 },
    { x: 4.5, y: 6.1, z: 2.3 },
  ];
  runeCoords.forEach((rc, idx) => {
    const rune = new THREE.Mesh(runeGeo, runeMat);
    rune.position.set(rc.x, rc.y, rc.z);
    rune.scale.set(0.85, 1.45, 0.45);
    rune.userData = { baseY: rc.y, phase: idx * 0.9 };
    floatingRunes.add(rune);
  });
  group.add(floatingRunes);

  const treasureGlowLight = new THREE.PointLight(portalColor, 8.5, 24, 1.4);
  treasureGlowLight.position.set(0, 4.2, -13);
  group.add(treasureGlowLight);

  return {
    group,
    leftDoor,
    rightDoor,
    sealRing,
    portalGroup,
    floatingRunes,
    treasureRelic,
    treasureGlowLight,
  };
}

/**
 * Ancient Clue Shrine (carved pedestal + floating golden rune tablet + light beacon).
 */
export function createClueShrine(stoneMat: THREE.Material, beaconHex = 0xf2ca6d): {
  group: THREE.Group;
  tablet: THREE.Group;
  beacon: THREE.Mesh;
} {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), stoneMat);
  plinth.position.y = 0.25;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.95), stoneMat);
  pillar.position.y = 1.05;
  pillar.castShadow = true;
  pillar.receiveShadow = true;

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 1.25), stoneMat);
  cap.position.y = 1.72;

  const tablet = new THREE.Group();
  tablet.position.y = 2.45;

  const goldRuneMat = new THREE.MeshStandardMaterial({
    color: beaconHex,
    emissive: beaconHex,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.8,
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.12), goldRuneMat);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: beaconHex, transparent: true, opacity: 0.82 })
  );
  tablet.add(slab, halo);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.55, 12, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: beaconHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 6.5;

  group.add(plinth, pillar, cap, tablet, beacon);
  return { group, tablet, beacon };
}

/**
 * Realistic gnarled ancient banyan tree with spreading roots, gnarled boughs, hanging vines,
 * and alpha-tested tropical leaf-cluster cards (matches the reference photo's iconic foreground tree!).
 */
export function createHeroJungleTree(
  barkMat: THREE.Material,
  leafCardMat: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 1.12, 6.4, 10), barkMat);
  trunk.position.y = 3.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Spreading buttress roots gripping the earth
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.25;
    const rootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 2.3, 7), barkMat);
    rootMesh.position.set(Math.cos(angle) * 0.95, 0.8, Math.sin(angle) * 0.95);
    rootMesh.rotation.y = -angle;
    rootMesh.rotation.z = 0.55;
    rootMesh.castShadow = true;
    g.add(rootMesh);
  }

  // Gnarled overhanging branches + crossed alpha-cutout tropical leaf clusters
  const limbs = [
    { x: -2.4, y: 6.6, z: 0.9, rx: 0.22, rz: 0.78, s: 4.8 },
    { x: 2.3, y: 7.0, z: -0.7, rx: -0.2, rz: -0.72, s: 5.0 },
    { x: 0.3, y: 8.2, z: 1.5, rx: 0.42, rz: 0.08, s: 4.6 },
    { x: -0.6, y: 7.8, z: -1.9, rx: -0.38, rz: -0.1, s: 4.4 },
    { x: -3.4, y: 7.4, z: -0.3, rx: 0.1, rz: 0.95, s: 4.2 },
  ];

  const cardGeo = new THREE.PlaneGeometry(1, 1);

  for (const l of limbs) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.44, 4.2, 7), barkMat);
    branch.position.set(l.x * 0.55, l.y - 1.1, l.z * 0.55);
    branch.rotation.set(l.rx, 0, l.rz);
    branch.castShadow = true;
    g.add(branch);

    // 3 intersecting angled leaf-cluster cards per bough for dense realistic foliage silhouette
    for (let c = 0; c < 3; c++) {
      const card = new THREE.Mesh(cardGeo, leafCardMat);
      card.position.set(l.x, l.y + 0.5 + c * 0.18, l.z);
      card.rotation.set(0.28 * (c - 1), (c / 3) * Math.PI, 0.18 * (c - 1));
      card.scale.set(l.s, l.s * 0.82, 1);
      g.add(card);
    }
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Snow-laden alpine evergreen tree for Frozen Mountain.
 */
export function createSnowPineTree(barkMat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x223c33, roughness: 0.88 });
  const pineDarkMat = new THREE.MeshStandardMaterial({ color: 0x182d26, roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xdfeef8, roughness: 0.76 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 6.8, 8), barkMat);
  trunk.position.y = 3.4;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers = [
    { y: 2.3, r: 2.45, count: 7 },
    { y: 3.6, r: 2.05, count: 7 },
    { y: 4.8, r: 1.65, count: 6 },
    { y: 5.9, r: 1.2, count: 6 },
    { y: 6.9, r: 0.78, count: 5 },
  ];
  tiers.forEach((tier, tierIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + tierIdx * 0.55;
      const boughGroup = new THREE.Group();
      boughGroup.position.set(0, tier.y, 0);
      boughGroup.rotation.y = angle;

      const bough = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * 0.42, tier.r * 1.18, 5),
        i % 2 === 0 ? pineMat : pineDarkMat
      );
      bough.rotation.z = -Math.PI * 0.36;
      bough.position.set(tier.r * 0.52, -0.22, 0);
      bough.scale.set(1, 1, 0.72);
      bough.castShadow = true;

      const snow = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * 0.33, tier.r * 0.88, 5),
        snowMat
      );
      snow.rotation.z = -Math.PI * 0.36;
      snow.position.set(tier.r * 0.52, -0.05, 0);
      snow.scale.set(0.9, 0.9, 0.52);

      boughGroup.add(bough, snow);
      g.add(boughGroup);
    }
  });

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 6), pineMat);
  spire.position.y = 7.6;
  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 6), snowMat);
  spireSnow.position.y = 7.85;
  g.add(spire, spireSnow);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Floating Cyan Geometric Hologram Matrix — ancient Solari memory-crystal projection
 * inspired by the vanished dynasty's colossal statue ruins.
 */
export function createCyanHoloMatrix(scale = 1): THREE.Group {
  const g = new THREE.Group();

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x38f2ff,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.85,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const outerOcta = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), wireMat);
  const innerOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 8, 24), ringMat);
  ringA.rotation.x = Math.PI / 3;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 8, 24), ringMat);
  ringB.rotation.y = Math.PI / 3;

  g.add(outerOcta, innerOcta, ringA, ringB);
  g.scale.setScalar(scale);
  return g;
}

export interface NpcRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  beacon: THREE.Mesh;
  weatherWearMaterials: THREE.MeshStandardMaterial[];
}

/**
 * Interactive Human Explorer NPC — Dr. Elena Vance (Expedition Archaeologist)
 * Lifelike human proportions, weathered canvas field jacket, stitched leather satchel & boots,
 * sculpted jawline/ears/eyes/nose, and warm brass expedition lantern matching her 35mm portrait.
 */
export function createNpcExplorerModel(textures: ProceduralTexturePack): NpcRig {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xb6a488,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.032,
    roughness: 0.88,
    metalness: 0.03,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x5c5346,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.025,
    roughness: 0.86,
    metalness: 0.03,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0xa47a56,
    map: textures.leatherMap,
    bumpMap: textures.leatherBump,
    bumpScale: 0.036,
    roughness: 0.72,
    metalness: 0.08,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0x3f7b7a,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.022,
    roughness: 0.84,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd3a481,
    roughness: 0.56,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2a1c14,
    roughness: 0.76,
    metalness: 0.04,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xede8df, roughness: 0.28 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2c241d, roughness: 0.16, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c96b,
    emissive: 0xd99b26,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xa3854c,
    roughness: 0.36,
    metalness: 0.78,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 20),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Realistic legs & laced leather field boots
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.44, 10), trouserMat);
    thigh.position.set(side * 0.115, 0.68, 0);
    thigh.castShadow = true;

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.38, 10), trouserMat);
    shin.position.set(side * 0.115, 0.32, 0);
    shin.castShadow = true;

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.18, 10), leatherMat);
    bootShaft.position.set(side * 0.115, 0.15, 0);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.24), leatherMat);
    bootFoot.position.set(side * 0.115, 0.045, 0.045);
    bootFoot.castShadow = true;

    root.add(thigh, shin, bootShaft, bootFoot);
  }

  // Natural anatomical torso, weathered khaki field coat, leather belt & cross-strap
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.205, 0.22, 12), coatMat);
  hips.scale.set(1.12, 1, 0.78);
  hips.position.y = 0.94;
  hips.castShadow = true;

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.18, 0.24, 12), coatMat);
  waist.scale.set(1.1, 1, 0.76);
  waist.position.y = 1.13;
  waist.castShadow = true;

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.17, 0.3, 12), coatMat);
  chest.scale.set(1.16, 1, 0.78);
  chest.position.y = 1.35;
  chest.castShadow = true;

  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.235, 0.28, 12, 1, true), coatMat);
  coatSkirt.scale.set(1.14, 1, 0.82);
  coatSkirt.position.y = 0.84;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.06, 14), leatherMat);
  belt.scale.set(1.12, 1, 0.78);
  belt.position.y = 1.02;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.03), brassMat);
  buckle.position.set(0, 1.02, 0.155);

  const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.34), leatherMat);
  crossStrap.position.set(0, 1.24, 0);
  crossStrap.rotation.z = -0.58;

  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.22), leatherMat);
  satchel.position.set(0.22, 0.94, -0.02);
  satchel.castShadow = true;

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.045, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 1.49, 0.01);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 10), skinMat);
  neck.position.set(0, 1.54, 0.01);

  root.add(hips, waist, chest, coatSkirt, belt, buckle, crossStrap, satchel, scarf, neck);

  // Articulated arms & warm glowing brass field lantern held in left hand
  const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), coatMat);
  leftShoulder.position.set(-0.24, 1.42, 0);
  const leftUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.28, 10), coatMat);
  leftUpperArm.position.set(-0.26, 1.28, 0.04);
  leftUpperArm.rotation.x = -0.28;
  const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.26, 10), coatMat);
  leftForearm.position.set(-0.28, 1.12, 0.18);
  leftForearm.rotation.x = -1.05;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  leftHand.position.set(-0.28, 1.06, 0.3);

  const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), coatMat);
  rightShoulder.position.set(0.24, 1.42, 0);
  const rightUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.28, 10), coatMat);
  rightUpperArm.position.set(0.26, 1.28, 0.02);
  rightUpperArm.rotation.x = -0.14;
  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.26, 10), coatMat);
  rightForearm.position.set(0.27, 1.04, 0.08);
  rightForearm.rotation.x = -0.3;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  rightHand.position.set(0.27, 0.91, 0.12);

  root.add(
    leftShoulder,
    leftUpperArm,
    leftForearm,
    leftHand,
    rightShoulder,
    rightUpperArm,
    rightForearm,
    rightHand
  );

  // Brass field lantern
  const lanternCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.06, 8), brassMat);
  lanternCap.position.set(-0.28, 0.99, 0.31);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.15, 10), goldMat);
  lanternGlass.position.set(-0.28, 0.89, 0.31);
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.05, 8), brassMat);
  lanternBase.position.set(-0.28, 0.8, 0.31);
  root.add(lanternCap, lanternGlass, lanternBase);

  // Anatomically proportioned sculpted human head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.68, 0.01);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), skinMat);
  cranium.scale.set(0.88, 1.04, 0.95);
  cranium.position.y = 0.02;
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 0.105, 12), skinMat);
  jaw.scale.set(0.9, 1, 0.96);
  jaw.position.set(0, -0.055, 0.014);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.139, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCrown.scale.set(0.92, 1.03, 0.99);
  hairCrown.position.set(0, 0.032, -0.008);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), hairMat);
  hairBack.position.set(0, -0.005, -0.055);
  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), hairMat);
  hairBun.position.set(0, 0.01, -0.145);

  const earGeo = new THREE.SphereGeometry(0.025, 8, 6);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.45, 1.15, 0.8);
  leftEar.position.set(-0.114, -0.005, -0.004);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.scale.set(0.45, 1.15, 0.8);
  rightEar.position.set(0.114, -0.005, -0.004);

  // Natural sclera + dark iris eyes
  const scleraGeo = new THREE.SphereGeometry(0.018, 8, 6);
  const leftSclera = new THREE.Mesh(scleraGeo, scleraMat);
  leftSclera.position.set(-0.044, 0.012, 0.112);
  const rightSclera = new THREE.Mesh(scleraGeo, scleraMat);
  rightSclera.position.set(0.044, 0.012, 0.112);

  const irisGeo = new THREE.SphereGeometry(0.011, 8, 6);
  const leftEye = new THREE.Mesh(irisGeo, irisMat);
  leftEye.position.set(-0.044, 0.012, 0.124);
  const rightEye = new THREE.Mesh(irisGeo, irisMat);
  rightEye.position.set(0.044, 0.012, 0.124);

  const browGeo = new THREE.BoxGeometry(0.04, 0.009, 0.014);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.044, 0.036, 0.118);
  leftBrow.rotation.z = 0.08;
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.044, 0.036, 0.118);
  rightBrow.rotation.z = -0.08;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.042, 6), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.012, 0.128);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.009, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x9b5a4d, roughness: 0.65 })
  );
  mouth.position.set(0, -0.058, 0.115);

  headGroup.add(
    cranium,
    jaw,
    hairCrown,
    hairBack,
    hairBun,
    leftEar,
    rightEar,
    leftSclera,
    rightSclera,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    nose,
    mouth
  );
  root.add(headGroup);

  // Floating subtle amber quest/dialogue diamond above Dr. Elena Vance
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
  beacon.position.set(0, 2.26, 0);
  root.add(beacon);

  return {
    root,
    headGroup,
    leftEye,
    rightEye,
    beacon,
    weatherWearMaterials: [coatMat, trouserMat, leatherMat, scarfMat],
  };
}

/**
 * Abandoned Ancient Village Explorer Camp (weathered shelter hut, stone hearth campfire, supply crates).
 */
export function createAbandonedVillageOutpost(
  stoneMat: THREE.Material,
  barkMat: THREE.Material,
  accentMat: THREE.Material
): { group: THREE.Group; fireFlame: THREE.Mesh; fireLight: THREE.PointLight } {
  const group = new THREE.Group();

  // Weathered ruined stone-and-timber village hut
  const hutBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 3.6), stoneMat);
  hutBase.position.set(2.4, 1.25, -2.2);
  hutBase.castShadow = true;
  hutBase.receiveShadow = true;

  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), accentMat);
  hutRoof.position.set(2.4, 3.35, -2.2);
  hutRoof.rotation.y = Math.PI / 4;
  hutRoof.castShadow = true;

  const doorOpening = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.85, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.95 })
  );
  doorOpening.position.set(2.4, 0.92, -0.35);

  const postLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 7), barkMat);
  postLeft.position.set(0.5, 1.3, -0.2);
  const postRight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 7), barkMat);
  postRight.position.set(4.3, 1.3, -0.2);

  group.add(hutBase, hutRoof, doorOpening, postLeft, postRight);

  // Stone campfire ring & flickering flame
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cobble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
    cobble.position.set(-1.35 + Math.cos(a) * 0.65, 0.16, 1.0 + Math.sin(a) * 0.65);
    group.add(cobble);
  }
  const logA = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 6), barkMat);
  logA.rotation.z = Math.PI / 2;
  logA.rotation.y = 0.4;
  logA.position.set(-1.35, 0.14, 1.0);
  const logB = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 6), barkMat);
  logB.rotation.z = Math.PI / 2;
  logB.rotation.y = -0.6;
  logB.position.set(-1.35, 0.18, 1.0);
  group.add(logA, logB);

  const fireFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.85, 6),
    new THREE.MeshBasicMaterial({ color: 0xff9b38, transparent: true, opacity: 0.92 })
  );
  fireFlame.position.set(-1.35, 0.52, 1.0);
  group.add(fireFlame);

  const fireLight = new THREE.PointLight(0xff9438, 6.5, 16, 1.6);
  fireLight.position.set(-1.35, 1.3, 1.0);
  group.add(fireLight);

  return { group, fireFlame, fireLight };
}

/**
 * Destructible Ancient Solari Ceramic Urn (shatters on fantasy blade strike!).
 */
export function createDestructibleUrn(stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0x9c623d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const goldBandMat = new THREE.MeshStandardMaterial({
    color: 0xe6be63,
    emissive: 0x8a5b10,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.8,
  });

  const points = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.32, 0.05),
    new THREE.Vector2(0.46, 0.42),
    new THREE.Vector2(0.42, 0.76),
    new THREE.Vector2(0.24, 0.96),
    new THREE.Vector2(0.32, 1.12),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(points, 12), clayMat);
  body.castShadow = true;
  body.receiveShadow = true;

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 18), goldBandMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.56;

  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.14, 8), stoneMat);
  basePlinth.position.y = 0.07;

  g.add(basePlinth, body, band);
  return g;
}

export interface JeepRig {
  root: THREE.Group;
  body: THREE.Group;
  wheelMeshes: THREE.Object3D[];
  frontSteerGroups: THREE.Group[];
  headlightGlow: THREE.Mesh[];
  seatAnchor: THREE.Vector3;
}

/**
 * Interactive Overland 4x4 Expedition Jeep for seamless cross-region travel.
 */
export function createJeepModel(textures: ProceduralTexturePack): JeepRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x4c5942,
    roughness: 0.56,
    metalness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x222624,
    roughness: 0.68,
    metalness: 0.35,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x6b4d34,
    map: textures.leatherMap,
    roughness: 0.72,
    metalness: 0.08,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x8db6c4,
    roughness: 0.12,
    metalness: 0.3,
    transparent: true,
    opacity: 0.45,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b1c1d,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa39b,
    roughness: 0.35,
    metalness: 0.72,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c4,
    emissive: 0xffd573,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  // Grounding shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  // Lower frame + engine hood (faces +Z forward)
  const lowerTub = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.25), chassisMat);
  lowerTub.position.set(0, 0.92, 0);
  lowerTub.castShadow = true;
  lowerTub.receiveShadow = true;
  body.add(lowerTub);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.48, 1.55), chassisMat);
  hood.position.set(0, 1.42, 1.25);
  hood.castShadow = true;
  body.add(hood);

  // Front grille & rugged steel bull-bar bumper
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.16), trimMat);
  grille.position.set(0, 1.22, 2.08);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 0.28), trimMat);
  bumper.position.set(0, 0.84, 2.24);
  body.add(grille, bumper);

  // Headlights
  const headlightGlow: THREE.Mesh[] = [];
  for (const sx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), lampMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 1.24, 2.12);
    body.add(hl);
    headlightGlow.push(hl);
  }

  // Windshield frame & glass
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.76, 0.12), trimMat);
  wsFrame.position.set(0, 1.92, 0.56);
  wsFrame.rotation.x = -0.22;
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.14), glassMat);
  wsGlass.position.set(0, 1.92, 0.56);
  wsGlass.rotation.x = -0.22;
  body.add(wsFrame, wsGlass);

  // Roll-cage bars + expedition roof rack
  const pillarGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.02, 8);
  for (const sx of [-0.94, 0.94]) {
    const midPillar = new THREE.Mesh(pillarGeo, trimMat);
    midPillar.position.set(sx, 1.82, -0.58);
    const rearPillar = new THREE.Mesh(pillarGeo, trimMat);
    rearPillar.position.set(sx, 1.82, -1.86);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 8), trimMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 2.3, -0.68);
    body.add(midPillar, rearPillar, rail);
  }
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.92, 8), trimMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 2.3, -1.86);
  body.add(crossBar);

  // Dashboard, steering wheel, and 4 expedition seats
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.32, 0.42), trimMat);
  dash.position.set(0, 1.38, 0.45);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 18), trimMat);
  steerWheel.position.set(-0.46, 1.48, 0.22);
  steerWheel.rotation.x = -0.4;
  body.add(dash, steerWheel);

  const seatCoords: Array<[number, number]> = [
    [-0.48, -0.22],
    [0.48, -0.22],
    [-0.48, -1.18],
    [0.48, -1.18],
  ];
  for (const [sx, sz] of seatCoords) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.62), seatMat);
    cushion.position.set(sx, 1.24, sz);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.14), seatMat);
    back.position.set(sx, 1.56, sz - 0.25);
    back.rotation.x = -0.14;
    body.add(cushion, back);
  }

  // Rear spare tire & expedition supply jerrycan
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 16), rubberMat);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0.25, 1.28, -2.22);
  const jerryCan = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.52, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x9e3226, roughness: 0.55 })
  );
  jerryCan.position.set(-0.56, 1.25, -2.2);
  body.add(spareTire, jerryCan);

  // 4 Rugged Off-Road Wheels (front pair steerable)
  const wheelMeshes: THREE.Object3D[] = [];
  const frontSteerGroups: THREE.Group[] = [];
  const wheelCoords: Array<{ x: number; z: number; front: boolean }> = [
    { x: -1.14, z: 1.4, front: true },
    { x: 1.14, z: 1.4, front: true },
    { x: -1.14, z: -1.35, front: false },
    { x: 1.14, z: -1.35, front: false },
  ];

  for (const wc of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, 0.54, wc.z);
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.36, 18), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.39, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.44, 0.08), trimMat);
    wheelGroup.add(tire, hub, spoke);
    pivot.add(wheelGroup);
    root.add(pivot);
    wheelMeshes.push(wheelGroup);
    if (wc.front) frontSteerGroups.push(pivot);
  }

  return {
    root,
    body,
    wheelMeshes,
    frontSteerGroups,
    headlightGlow,
    seatAnchor: new THREE.Vector3(-0.46, 0.72, -0.2),
  };
}

export interface BoatRig {
  root: THREE.Group;
  hull: THREE.Group;
  propellerMesh: THREE.Mesh;
  bowLight: THREE.Mesh;
  seatAnchor: THREE.Vector3;
}

/**
 * Interactive Expedition Motor Boat for navigating Emerald Cove and sailing to Mystery Island.
 */
export function createBoatModel(textures: ProceduralTexturePack): BoatRig {
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c1,
    roughness: 0.42,
    metalness: 0.14,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x1c596b,
    roughness: 0.45,
    metalness: 0.2,
  });
  const deckWoodMat = new THREE.MeshStandardMaterial({
    color: 0x7a5436,
    map: textures.barkMap,
    roughness: 0.74,
    metalness: 0.06,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x2a3136,
    roughness: 0.38,
    metalness: 0.75,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd166,
    emissiveIntensity: 1.5,
  });

  // Main boat hull + pointed bow (+Z forward)
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 4.4), hullMat);
  mainHull.position.set(0, 0.26, -0.2);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;

  const bowCone = new THREE.Mesh(new THREE.ConeGeometry(1.56, 2.25, 4), hullMat);
  bowCone.rotation.x = Math.PI / 2;
  bowCone.rotation.z = Math.PI / 4;
  bowCone.scale.set(1.04, 1.0, 0.44);
  bowCone.position.set(0, 0.28, 3.05);
  bowCone.castShadow = true;

  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 4.42), stripeMat);
  sideStripe.position.set(0, 0.56, -0.2);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 4.15), deckWoodMat);
  deck.position.set(0, 0.74, -0.15);
  deck.receiveShadow = true;

  // Helm console & windshield
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.65), hullMat);
  consoleBox.position.set(0, 1.2, 0.45);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 16), metalMat);
  wheel.position.set(0, 1.48, 0.12);
  wheel.rotation.x = -0.35;
  const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lampMat);
  bowLight.position.set(0, 0.88, 3.35);

  // Wooden benches
  const benchMid = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 0.52), deckWoodMat);
  benchMid.position.set(0, 1.05, -0.58);
  const benchRear = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 0.52), deckWoodMat);
  benchRear.position.set(0, 1.05, -1.68);

  // Outboard engine & spinning propeller
  const motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.96, 0.48), metalMat);
  motorHousing.position.set(0, 0.74, -2.56);
  const propellerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.08), lampMat);
  propellerMesh.position.set(0, 0.16, -2.84);

  hull.add(
    mainHull,
    bowCone,
    sideStripe,
    deck,
    consoleBox,
    wheel,
    bowLight,
    benchMid,
    benchRear,
    motorHousing,
    propellerMesh
  );

  return {
    root,
    hull,
    propellerMesh,
    bowLight,
    seatAnchor: new THREE.Vector3(0, 0.62, -0.55),
  };
}

/**
 * Weathered explorer galleon shipwreck resting on Mystery Island coral shoals.
 */
export function createShipwreckModel(barkMat: THREE.Material, stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xc9bfa8,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 11.5), barkMat);
  hull.position.set(0, 1.2, 0);
  hull.rotation.z = 0.24;
  hull.castShadow = true;
  hull.receiveShadow = true;

  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.8, 4), barkMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.position.set(0.3, 1.4, 7.6);
  bow.rotation.y = 0.08;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 11.2, 8), barkMat);
  mast.position.set(-0.3, 6.2, 0.6);
  mast.rotation.z = 0.28;
  mast.castShadow = true;

  const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6.4, 7), barkMat);
  yardArm.position.set(-1.3, 8.2, 0.6);
  yardArm.rotation.z = Math.PI / 2 + 0.28;

  const tatteredSail = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), sailMat);
  tatteredSail.position.set(-1.2, 6.5, 0.72);
  tatteredSail.rotation.z = 0.28;

  const reefRock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), stoneMat);
  reefRock.position.set(2.4, 0.3, 2.2);
  reefRock.scale.set(1.2, 0.6, 1.4);

  g.add(hull, bow, mast, yardArm, tatteredSail, reefRock);
  return g;
}

/**
 * Dramatic open-world Cave Entrance arch with dark interior and glowing crystal veins.
 */
export function createCaveEntranceModel(stoneMat: THREE.Material, glowHex = 0x38e8ff): THREE.Group {
  const g = new THREE.Group();
  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1017,
    roughness: 0.98,
  });
  const leftRock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 1), stoneMat);
  leftRock.position.set(-4.2, 3.0, 0);
  leftRock.scale.set(0.95, 1.35, 1.2);
  leftRock.castShadow = true;

  const rightRock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 1), stoneMat);
  rightRock.position.set(4.2, 3.0, 0);
  rightRock.scale.set(0.95, 1.35, 1.2);
  rightRock.castShadow = true;

  const archTop = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 1), stoneMat);
  archTop.position.set(0, 6.4, -0.4);
  archTop.scale.set(1.65, 0.78, 1.15);
  archTop.castShadow = true;

  const cavity = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.4, 2.4), darkInteriorMat);
  cavity.position.set(0, 2.7, -2.0);

  const crystals = createCrystalSpireCluster(glowHex, glowHex, 0.75);
  crystals.position.set(-2.5, 0.2, 1.6);

  g.add(leftRock, rightRock, archTop, cavity, crystals);
  return g;
}

/**
 * Tropical / Oasis Palm Tree for Mystery Island beaches & Lost Desert oasis.
 */
export function createPalmTree(
  barkMat: THREE.Material,
  leafCardMat: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.8, 7), barkMat);
  seg1.position.set(0, 1.9, 0);
  seg1.rotation.z = 0.08;
  seg1.castShadow = true;

  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.6, 7), barkMat);
  seg2.position.set(-0.35, 5.3, 0.1);
  seg2.rotation.z = 0.16;
  seg2.castShadow = true;
  g.add(seg1, seg2);

  const frondGeo = new THREE.PlaneGeometry(3.8, 1.35);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, leafCardMat);
    frond.position.set(-0.65 + Math.cos(a) * 1.4, 7.0, 0.15 + Math.sin(a) * 1.4);
    frond.rotation.y = -a;
    frond.rotation.x = -Math.PI * 0.34;
    g.add(frond);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Soaring open-world coastal/jungle bird with flapping wings.
 */
export function createWildlifeBird(): { root: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh } {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xeae6dc, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 5), mat);
  body.rotation.x = Math.PI / 2;
  const wingGeo = new THREE.BoxGeometry(0.75, 0.04, 0.28);
  const leftWing = new THREE.Mesh(wingGeo, mat);
  leftWing.position.set(-0.4, 0, 0);
  const rightWing = new THREE.Mesh(wingGeo, mat);
  rightWing.position.set(0.4, 0, 0);
  root.add(body, leftWing, rightWing);
  return { root, leftWing, rightWing };
}

/**
 * Roaming open-world stag/deer grazing in peaceful glades.
 */
export function createWildlifeDeer(): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd4c3a3, roughness: 0.7 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 6, 10), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.y = 1.15;
  torso.castShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.62, 8), coatMat);
  neck.position.set(0, 1.56, 0.56);
  neck.rotation.x = 0.35;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.42), coatMat);
  head.position.set(0, 1.84, 0.78);
  const antlerL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.45, 5), antlerMat);
  antlerL.position.set(-0.14, 2.08, 0.72);
  antlerL.rotation.z = 0.32;
  const antlerR = antlerL.clone();
  antlerR.position.x = 0.14;
  antlerR.rotation.z = -0.32;
  g.add(torso, neck, head, antlerL, antlerR);
  for (const [lx, lz] of [
    [-0.18, 0.42],
    [0.18, 0.42],
    [-0.18, -0.42],
    [0.18, -0.42],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 1.02, 6), coatMat);
    leg.position.set(lx, 0.52, lz);
    g.add(leg);
  }
  return g;
}

/**
 * Interactive Expedition Base Camp Command Table + Artifact Vault Chest + Canvas Awning.
 */
export function createBaseCampCommandTable(
  stoneMat: THREE.Material,
  barkMat: THREE.Material
): { group: THREE.Group; lanternGlow: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();

  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0xd6c7a8,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5a8,
    roughness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a94e,
    roughness: 0.28,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf80,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // Heavy timber table top & 4 corner legs
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.65), barkMat);
  tabletop.position.set(0, 1.02, 0);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  for (const [lx, lz] of [
    [-1.2, -0.65],
    [1.2, -0.65],
    [-1.2, 0.65],
    [1.2, 0.65],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), barkMat);
    leg.position.set(lx, 0.5, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  // Spread Open-World parchment map + brass compass + rolled chart tube
  const mapSheet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.025, 1.15), parchmentMat);
  mapSheet.position.set(-0.2, 1.115, 0);
  const compassDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), brassMat);
  compassDisc.position.set(0.82, 1.13, 0.34);
  const scrollRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.72, 10), parchmentMat);
  scrollRoll.rotation.z = Math.PI / 2;
  scrollRoll.rotation.y = 0.25;
  scrollRoll.position.set(0.86, 1.15, -0.35);

  // Brass Expedition Lantern on table corner
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 12), brassMat);
  lanternBase.position.set(-1.12, 1.14, -0.52);
  const lanternGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), glowMat);
  lanternGlow.position.set(-1.12, 1.28, -0.52);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 10), brassMat);
  lanternCap.position.set(-1.12, 1.44, -0.52);

  // Artifact Vault Chest beside the table
  const vaultBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.72), stoneMat);
  vaultBase.position.set(2.15, 0.31, -0.15);
  vaultBase.castShadow = true;
  const vaultTrim = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.12, 0.76), brassMat);
  vaultTrim.position.set(2.15, 0.56, -0.15);

  // Canvas expedition canopy posts & pitched shade awning
  for (const [px, pz] of [
    [-1.7, -1.15],
    [1.7, -1.15],
    [-1.7, 1.15],
    [1.7, 1.15],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 3.05, 7), barkMat);
    post.position.set(px, 1.52, pz);
    post.castShadow = true;
    group.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.08, 2.75), canvasMat);
  awning.position.set(0, 3.04, 0);
  awning.rotation.x = 0.08;
  awning.castShadow = true;

  // Subtle floating interaction beacon ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.035, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xf6cf74, transparent: true, opacity: 0.78 })
  );
  ring.position.set(0, 2.1, 0);
  ring.rotation.x = Math.PI / 2;

  group.add(
    mapSheet,
    compassDisc,
    scrollRoll,
    lanternBase,
    lanternGlow,
    lanternCap,
    vaultBase,
    vaultTrim,
    awning,
    ring
  );
  return { group, lanternGlow, ring };
}

/**
 * Discoverable Living Village Cluster (2 composite huts, trading stall canopy, lantern hearth).
 */
export function createVillageCluster(
  barkMat: THREE.Material,
  stoneMat: THREE.Material,
  accentHex: number
): THREE.Group {
  const g = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xccb89c, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.92 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  const buildHut = (hx: number, hz: number, rotY: number, scale = 1) => {
    const hut = new THREE.Group();
    hut.position.set(hx, 0, hz);
    hut.rotation.y = rotY;
    hut.scale.setScalar(scale);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.55, 4.2), stoneMat);
    foundation.position.y = 0.275;
    foundation.receiveShadow = true;

    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 3.8), wallMat);
    walls.position.y = 1.9;
    walls.castShadow = true;
    walls.receiveShadow = true;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 2.15, 4), roofMat);
    roof.position.y = 4.25;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.18), barkMat);
    doorFrame.position.set(0, 1.55, 1.92);

    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.14), warmWinMat);
    winL.position.set(-1.35, 2.1, 1.9);
    const winR = winL.clone();
    winR.position.x = 1.35;

    const porchPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.7, 7), barkMat);
    porchPostL.position.set(-2.1, 1.65, 2.55);
    const porchPostR = porchPostL.clone();
    porchPostR.position.x = 2.1;
    const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.1, 1.45), canopyMat);
    porchAwning.position.set(0, 3.05, 2.35);
    porchAwning.rotation.x = 0.22;

    hut.add(foundation, walls, roof, doorFrame, winL, winR, porchPostL, porchPostR, porchAwning);
    return hut;
  };

  g.add(buildHut(-6.8, -4.2, 0.42, 1.05));
  g.add(buildHut(6.4, -3.5, -0.52, 0.96));

  // Village Market Stall + Crates
  const stall = new THREE.Group();
  stall.position.set(-0.6, 0, -6.2);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.15), barkMat);
  counter.position.y = 0.5;
  counter.castShadow = true;
  const stallRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.85), canopyMat);
  stallRoof.position.set(0, 2.65, 0);
  stallRoof.rotation.x = 0.15;
  for (const sx of [-1.55, 1.55]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.7, 7), barkMat);
    pole.position.set(sx, 1.35, 0);
    stall.add(pole);
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), barkMat);
  crate.position.set(2.1, 0.36, 0.2);
  stall.add(counter, stallRoof, crate);
  g.add(stall);

  // Central Village Lantern Post & Stone Hearth
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.32, 10), stoneMat);
  hearth.position.set(0, 0.16, 1.4);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), barkMat);
  lampPost.position.set(2.8, 1.8, 1.8);
  const lampOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), warmWinMat);
  lampOrb.position.set(2.8, 3.72, 1.8);
  g.add(hearth, lampPost, lampOrb);

  return g;
}

/**
 * Cascading 3D Jungle Waterfall with cliff rock flanks, translucent water sheet, and animated foam pool.
 */
export function createWaterfallRig(
  stoneMat: THREE.Material,
  height = 11,
  width = 6.2
): { group: THREE.Group; curtain: THREE.Mesh; foamRing: THREE.Mesh; mistGroup: THREE.Group } {
  const group = new THREE.Group();

  // Framing mossy cliff boulders
  const leftCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(width * 0.62, 1), stoneMat);
  leftCliff.scale.set(1.1, height / (width * 0.9), 1.0);
  leftCliff.position.set(-width * 0.72, height * 0.45, -1.2);
  leftCliff.castShadow = true;
  leftCliff.receiveShadow = true;

  const rightCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(width * 0.62, 1), stoneMat);
  rightCliff.scale.set(1.1, height / (width * 0.9), 1.0);
  rightCliff.position.set(width * 0.72, height * 0.45, -1.2);
  rightCliff.castShadow = true;
  rightCliff.receiveShadow = true;

  const ledgeRock = new THREE.Mesh(new THREE.BoxGeometry(width * 1.45, 2.2, 4.2), stoneMat);
  ledgeRock.position.set(0, height - 0.6, -2.4);
  ledgeRock.receiveShadow = true;

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0e7490,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  });

  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 6, 8), waterMat);
  curtain.position.set(0, height * 0.5, 0.1);
  curtain.rotation.x = -0.1;

  const innerSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.78, height * 0.96),
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  innerSheet.position.set(0, height * 0.48, 0.36);
  innerSheet.rotation.x = -0.1;

  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(width * 0.25, width * 0.78, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.set(0, 0.18, 0.9);

  const mistGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xdcf4ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + i * 0.25, 10, 8), mistMat);
    puff.position.set((i - 1.5) * 1.45, 0.9 + (i % 2) * 0.5, 1.15);
    mistGroup.add(puff);
  }

  group.add(leftCliff, rightCliff, ledgeRock, curtain, innerSheet, foamRing, mistGroup);
  return { group, curtain, foamRing, mistGroup };
}

/**
 * Underwater Exploration Site (Submerged Colonnade Ruins, Flooded Shipwreck Vault, or Bioluminescent Coral Cavern)
 * with a glowing collectible submerged relic pedestal and soft caustic beacon.
 */
export function createUnderwaterRuinsSite(
  kind: 'submerged_ruins' | 'shipwreck' | 'underwater_cave',
  stoneMat: THREE.Material,
  barkMat: THREE.Material
): { group: THREE.Group; artifactMesh: THREE.Group; beaconMesh: THREE.Mesh } {
  const group = new THREE.Group();

  const coralMat = new THREE.MeshStandardMaterial({
    color: 0x38f2ff,
    emissive: 0x0d9488,
    emissiveIntensity: 1.15,
    roughness: 0.28,
  });
  const goldRelicMat = new THREE.MeshStandardMaterial({
    color: 0xffd970,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.88,
  });

  if (kind === 'submerged_ruins') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.5, 8), stoneMat);
    pad.position.y = 0.25;
    group.add(pad);
    const colPos = [
      [-2.8, -2.2, 3.6],
      [2.8, -2.2, 3.4],
      [-2.6, 2.4, 2.2],
      [2.6, 2.4, 2.9],
    ];
    for (const [cx, cz, ch] of colPos) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, ch, 10), stoneMat);
      col.position.set(cx, ch * 0.5, cz);
      group.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.65, 1.1), stoneMat);
    lintel.position.set(0, 3.65, -2.2);
    group.add(lintel);
  } else if (kind === 'shipwreck') {
    const hullFloor = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 8.6), barkMat);
    hullFloor.position.y = 0.22;
    group.add(hullFloor);
    for (let i = -3; i <= 3; i += 2) {
      const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 0.32), barkMat);
      ribL.position.set(-2.25, 1.4, i);
      ribL.rotation.z = -0.22;
      const ribR = ribL.clone();
      ribR.position.x = 2.25;
      ribR.rotation.z = 0.22;
      group.add(ribL, ribR);
    }
    const captainChest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.9), barkMat);
    captainChest.position.set(0, 0.6, 0);
    group.add(captainChest);
  } else {
    // Bioluminescent Underwater Coral Cavern Arch
    const leftRock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), stoneMat);
    leftRock.position.set(-3.2, 1.8, 0);
    const rightRock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), stoneMat);
    rightRock.position.set(3.2, 1.8, 0);
    const archSpan = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), stoneMat);
    archSpan.scale.set(1.6, 0.65, 0.95);
    archSpan.position.set(0, 4.0, 0);
    group.add(leftRock, rightRock, archSpan);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const coral = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35 + (i % 2) * 0.45, 5), coralMat);
      coral.position.set(Math.cos(a) * 2.5, 0.7, Math.sin(a) * 2.5);
      coral.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
      group.add(coral);
    }
  }

  // Collectible Submerged Artifact Pedestal + Spinning Relic
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 0.85, 8), stoneMat);
  pedestal.position.y = 0.5;
  group.add(pedestal);

  const artifactMesh = new THREE.Group();
  artifactMesh.position.set(0, 1.55, 0);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldRelicMat);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 24), goldRelicMat);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 24), coralMat);
  ringB.rotation.x = Math.PI / 2;
  artifactMesh.add(core, ringA, ringB);
  group.add(artifactMesh);

  // Soft vertical turquoise-gold caustic shaft reaching toward surface so divers can locate it
  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 1.15, 7.5, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beaconMesh.position.y = 4.2;
  group.add(beaconMesh);

  return { group, artifactMesh, beaconMesh };
}

/**
 * Soft additive Volumetric Sunbeam Cone for atmospheric jungle canopy & temple god-rays.
 */
export function createVolumetricSunbeam(
  height = 24,
  radius = 4.2,
  hex = 0xffe4a1
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.085,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius, height, 14, 1, true), mat);
  cone.rotation.z = 0.26;
  cone.rotation.x = 0.14;
  return cone;
}

/**
 * Dynamic Open-World Exploration Event Relic Cache + Golden Sky-Beam Beacon.
 */
export function createDynamicEventBeacon(hex = 0xfbbf24): {
  group: THREE.Group;
  chestMesh: THREE.Group;
  beamMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.85,
  });

  const chestMesh = new THREE.Group();
  chestMesh.position.y = 1.15;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 0.72), goldMat);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
  orb.position.y = 0.82;
  chestMesh.add(body, orb);

  const beamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 1.35, 42, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beamMesh.position.y = 21;

  group.add(chestMesh, beamMesh);
  return { group, chestMesh, beamMesh };
}

/**
 * Lifelike Village NPC (Kaelen the Boatwright, Sura the Dune Merchant, Elder Taro)
 * with distinct clothing palette, lantern, and interaction ring.
 */
export function createVillageNpcModel(
  textures: ProceduralTexturePack,
  palette: { jacketHex: number; scarfHex: number; skinHex: number; hairHex: number; beaconHex: number }
): NpcRig {
  const root = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({
    color: palette.jacketHex,
    map: textures.fabricMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.03,
    roughness: 0.84,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: palette.scarfHex,
    map: textures.fabricMap,
    roughness: 0.8,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x3b3834,
    map: textures.fabricMap,
    roughness: 0.88,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skinHex, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hairHex, roughness: 0.76 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.2 });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.65, 20),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.86, 12), trouserMat);
  legs.position.y = 0.43;
  legs.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.68, 14), jacketMat);
  torso.position.y = 1.18;
  torso.castShadow = true;

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2 + 0.1;
  scarf.position.y = 1.5;

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 10), jacketMat);
  leftArm.position.set(-0.27, 1.2, 0);
  leftArm.rotation.z = 0.12;
  const rightArm = leftArm.clone();
  rightArm.position.x = 0.27;
  rightArm.rotation.z = -0.12;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat);
  skull.scale.set(0.92, 1.06, 0.98);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hair.position.set(0, 0.012, -0.01);
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
  leftEye.position.set(-0.04, 0.012, 0.105);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.04;
  headGroup.add(skull, hair, leftEye, rightEye);

  const beacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.032, 8, 20),
    new THREE.MeshBasicMaterial({ color: palette.beaconHex, transparent: true, opacity: 0.82 })
  );
  beacon.position.y = 2.25;
  beacon.rotation.x = Math.PI / 2;

  root.add(legs, torso, scarf, leftArm, rightArm, headGroup, beacon);
  return {
    root,
    headGroup,
    leftEye,
    rightEye,
    beacon,
    weatherWearMaterials: [jacketMat, scarfMat, trouserMat],
  };
}

