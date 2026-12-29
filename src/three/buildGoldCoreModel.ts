import * as THREE from 'three';
import {
  createCertificateCardTexture,
  createCollectorTinLidTexture,
  createFoilShieldTexture,
  createKnurledGoldBumpTexture,
  createLaserEtchedGoldTexture,
  createParacordTracerTextures,
  createTechflexCableTextures,
} from './goldCoreTextures';

export type GoldCoreFinishMode = 'neon' | 'gold' | 'stealth';

export interface GoldCoreModelBundle {
  cableRoot: THREE.Group;
  aviatorRoot: THREE.Group;
  crossSectionRoot: THREE.Group;
  // Animated / explodable sub-groups
  fullHostHalf: THREE.Group;
  tinLidPivot: THREE.Group;
  aviatorFemaleHero: THREE.Group;
  aviatorMaleHero: THREE.Group;
  csLayer3Techflex: THREE.Group;
  csLayer2Paracord: THREE.Group;
  csLayer1Foil: THREE.Group;
  csCoreCopper: THREE.Group;
  setFinishMode: (mode: GoldCoreFinishMode) => void;
  updatePulse: (elapsed: number) => void;
  dispose: () => void;
}

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function makeHollowRingExtrude(
  outerR: number,
  innerR: number,
  length: number,
  segments = 48
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: segments,
  });
  geo.rotateY(Math.PI / 2); // Extrusion along +X
  return geo;
}

function makeCapsuleShape(width: number, height: number): THREE.Shape {
  const r = height / 2;
  const hw = width / 2 - r;
  const s = new THREE.Shape();
  s.moveTo(-hw, -r);
  s.lineTo(hw, -r);
  s.absarc(hw, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-hw, r);
  s.absarc(-hw, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}

export function buildGoldCoreModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): GoldCoreModelBundle {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural PBR textures
  const techflexCoilTex = createTechflexCableTextures(maxAnisotropy);
  techflexCoilTex.map.repeat.set(38, 1);
  techflexCoilTex.bumpMap.repeat.set(38, 1);
  techflexCoilTex.emissiveMap.repeat.set(38, 1);

  const techflexLeadTex = createTechflexCableTextures(maxAnisotropy);
  techflexLeadTex.map.repeat.set(14, 1);
  techflexLeadTex.bumpMap.repeat.set(14, 1);
  techflexLeadTex.emissiveMap.repeat.set(14, 1);

  const paracordTex = createParacordTracerTextures(maxAnisotropy);
  const knurlBump = createKnurledGoldBumpTexture(maxAnisotropy);
  const etchedAviatorTex = createLaserEtchedGoldTexture('GEAR PRO', false, maxAnisotropy);
  const etchedUsbATex = createLaserEtchedGoldTexture('GEAR PRO', true, maxAnisotropy);
  const tinLidTex = createCollectorTinLidTexture(maxAnisotropy);
  const certTex = createCertificateCardTexture(maxAnisotropy);
  const foilTex = createFoilShieldTexture(maxAnisotropy);

  track(techflexCoilTex.map);
  track(techflexCoilTex.bumpMap);
  track(techflexCoilTex.emissiveMap);
  track(techflexLeadTex.map);
  track(techflexLeadTex.bumpMap);
  track(techflexLeadTex.emissiveMap);
  track(paracordTex.map);
  track(paracordTex.bumpMap);
  track(knurlBump);
  track(etchedAviatorTex);
  track(etchedUsbATex);
  track(tinLidTex);
  track(certTex);
  track(foilTex.map);
  track(foilTex.bumpMap);

  // Shared PBR Materials
  const matGoldMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6b45a,
      metalness: 0.94,
      roughness: 0.2,
      anisotropy: isSoftwareGl ? 0 : 0.72,
    })
  );

  const matKnurledGold = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6b45a,
      metalness: 0.92,
      roughness: 0.26,
      bumpMap: knurlBump,
      bumpScale: 0.025,
    })
  );

  const matAviatorLabel = track(
    new THREE.MeshStandardMaterial({
      map: etchedAviatorTex,
      metalness: 0.88,
      roughness: 0.24,
    })
  );

  const matUsbALabel = track(
    new THREE.MeshStandardMaterial({
      map: etchedUsbATex,
      metalness: 0.88,
      roughness: 0.24,
    })
  );

  const matSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.95,
      roughness: 0.18,
    })
  );

  const matHeatshrink = track(
    new THREE.MeshStandardMaterial({
      color: 0x161d28,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const matPhenolicDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x11151d,
      roughness: 0.82,
      metalness: 0.1,
    })
  );

  const matCoilCable = track(
    new THREE.MeshStandardMaterial({
      map: techflexCoilTex.map,
      bumpMap: techflexCoilTex.bumpMap,
      bumpScale: 0.022,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: techflexCoilTex.emissiveMap,
      emissiveIntensity: 0.85,
      roughness: 0.76,
      metalness: 0.14,
    })
  );

  const matLeadCable = track(
    new THREE.MeshStandardMaterial({
      map: techflexLeadTex.map,
      bumpMap: techflexLeadTex.bumpMap,
      bumpScale: 0.02,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: techflexLeadTex.emissiveMap,
      emissiveIntensity: 0.85,
      roughness: 0.76,
      metalness: 0.14,
    })
  );

  const matParacord = track(
    new THREE.MeshStandardMaterial({
      map: paracordTex.map,
      bumpMap: paracordTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.82,
      metalness: 0.12,
    })
  );

  const matFoil = track(
    new THREE.MeshStandardMaterial({
      map: foilTex.map,
      bumpMap: foilTex.bumpMap,
      bumpScale: 0.022,
      metalness: 0.9,
      roughness: 0.28,
    })
  );

  const matCopper = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97d48,
      metalness: 0.94,
      roughness: 0.2,
    })
  );

  const matTinBody = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x151e2b,
      metalness: 0.55,
      roughness: 0.42,
      clearcoat: 0.2,
      clearcoatRoughness: 0.45,
    })
  );

  const matTinLidArt = track(
    new THREE.MeshStandardMaterial({
      map: tinLidTex,
      metalness: 0.45,
      roughness: 0.4,
    })
  );

  const matFoam = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c2129,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const matCertCard = track(
    new THREE.MeshStandardMaterial({
      map: certTex,
      roughness: 0.48,
      metalness: 0.25,
    })
  );

  // Reusable GX16 Female/Male builder so both full-cable and zoomed-hero views match accurately!
  const buildGx16Pair = (scale: number) => {
    const female = new THREE.Group();
    const male = new THREE.Group();

    // Female half extends along -X from x=0
    const clampF = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.115 * scale, 0.115 * scale, 0.18 * scale, 24)),
      matGoldMetal
    );
    clampF.rotation.z = Math.PI / 2;
    clampF.position.x = -0.62 * scale;
    female.add(clampF);

    // Clamp screws
    for (const sy of [-1, 1]) {
      const screw = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.26 * scale, 12)),
        matSteel
      );
      screw.position.set(-0.62 * scale, sy * 0.02 * scale, 0);
      female.add(screw);
    }

    const tailCollarF = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.145 * scale, 0.125 * scale, 0.22 * scale, 28)),
      matGoldMetal
    );
    tailCollarF.rotation.z = Math.PI / 2;
    tailCollarF.position.x = -0.45 * scale;
    female.add(tailCollarF);

    const knurlF = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.165 * scale, 0.165 * scale, 0.16 * scale, 32)),
      matKnurledGold
    );
    knurlF.rotation.z = Math.PI / 2;
    knurlF.position.x = -0.28 * scale;
    female.add(knurlF);

    const bodyF = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.15 * scale, 0.15 * scale, 0.22 * scale, 32)),
      matAviatorLabel
    );
    bodyF.rotation.z = Math.PI / 2;
    bodyF.position.x = -0.11 * scale;
    female.add(bodyF);

    // Recessed phenolic socket face with 4 gold receptacles
    const socketFace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.125 * scale, 0.125 * scale, 0.04 * scale, 28)),
      matPhenolicDark
    );
    socketFace.rotation.z = Math.PI / 2;
    socketFace.position.x = -0.01 * scale;
    female.add(socketFace);

    const pinOffsets: [number, number][] = [
      [0.052, 0.048],
      [-0.052, 0.048],
      [0.052, -0.048],
      [-0.052, -0.048],
    ];
    pinOffsets.forEach(([py, pz]) => {
      const holeRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.02 * scale, 0.006 * scale, 8, 16)),
        matGoldMetal
      );
      holeRing.rotation.y = Math.PI / 2;
      holeRing.position.set(0.012 * scale, py * scale, pz * scale);
      female.add(holeRing);
    });

    // Male half extends along +X from x=0
    const steelBayonet = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.132 * scale, 0.132 * scale, 0.14 * scale, 28)),
      matSteel
    );
    steelBayonet.rotation.z = Math.PI / 2;
    steelBayonet.position.x = 0.03 * scale;
    male.add(steelBayonet);

    const insertM = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.116 * scale, 0.116 * scale, 0.04 * scale, 24)),
      matPhenolicDark
    );
    insertM.rotation.z = Math.PI / 2;
    insertM.position.x = 0.005 * scale;
    male.add(insertM);

    // 4 gleaming protruding gold pins inside bayonet!
    pinOffsets.forEach(([py, pz]) => {
      const pin = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.15 * scale, 12)),
        matGoldMetal
      );
      pin.rotation.z = Math.PI / 2;
      pin.position.set(-0.045 * scale, py * scale, pz * scale);
      male.add(pin);
    });

    // Large diamond-knurled locking ring
    const knurlM = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.19 * scale, 0.19 * scale, 0.24 * scale, 36)),
      matKnurledGold
    );
    knurlM.rotation.z = Math.PI / 2;
    knurlM.position.x = 0.2 * scale;
    male.add(knurlM);

    // Laser-etched GEAR PRO barrel
    const barrelM = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 0.26 * scale, 32)),
      matAviatorLabel
    );
    barrelM.rotation.z = Math.PI / 2;
    barrelM.position.x = 0.43 * scale;
    male.add(barrelM);

    // Rear strain clamp saddle with twin screws
    const clampM = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.118 * scale, 0.118 * scale, 0.2 * scale, 24)),
      matGoldMetal
    );
    clampM.rotation.z = Math.PI / 2;
    clampM.position.x = 0.65 * scale;
    male.add(clampM);

    for (const sy of [-1, 1]) {
      const screw = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.26 * scale, 12)),
        matSteel
      );
      screw.position.set(0.65 * scale, sy * 0.02 * scale, 0);
      male.add(screw);
    }

    return { female, male };
  };

  // ============================================================
  // 1. FULL CABLE & COLLECTOR TIN BOX MODE
  // ============================================================
  const cableRoot = new THREE.Group();

  // Tight helical coiled cable (150mm length proportional!)
  const coilPts: THREE.Vector3[] = [];
  const coilTurns = 16;
  const coilSamples = 260;
  const coilR = 0.17;
  const coilStartX = -1.78;
  const coilLen = 1.92;
  const coilY = coilR + 0.05;
  const coilZ = 0.22;

  for (let i = 0; i <= coilSamples; i++) {
    const t = i / coilSamples;
    const angle = t * coilTurns * Math.PI * 2;
    coilPts.push(
      new THREE.Vector3(
        coilStartX + t * coilLen,
        coilY + Math.sin(angle) * coilR,
        coilZ + Math.cos(angle) * coilR
      )
    );
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPts);
  const coilGeo = track(new THREE.TubeGeometry(coilCurve, 300, 0.052, 10, false));
  const coilMesh = new THREE.Mesh(coilGeo, matCoilCable);
  coilMesh.castShadow = !isSoftwareGl;
  cableRoot.add(coilMesh);

  // Device side straight lead -> Gold-plated USB-C connector
  const devCurve = new THREE.CatmullRomCurve3([
    coilPts[0].clone(),
    new THREE.Vector3(-1.98, 0.14, 0.36),
    new THREE.Vector3(-2.0, 0.08, 0.85),
    new THREE.Vector3(-1.98, 0.072, 1.48),
  ]);
  const devGeo = track(new THREE.TubeGeometry(devCurve, 44, 0.048, 12, false));
  const devMesh = new THREE.Mesh(devGeo, matLeadCable);
  devMesh.castShadow = !isSoftwareGl;
  cableRoot.add(devMesh);

  // Gold-plated USB-C housing assembly
  const usbCGroup = new THREE.Group();
  usbCGroup.position.set(-1.98, 0.072, 1.5);

  const cBoot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.08, 0.18, 16)),
    matHeatshrink
  );
  cBoot.rotation.x = Math.PI / 2;
  cBoot.position.z = 0.08;
  usbCGroup.add(cBoot);

  const cBodyGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.22, 0.125), {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  const cBody = new THREE.Mesh(cBodyGeo, matGoldMetal);
  cBody.position.z = 0.17;
  cBody.castShadow = !isSoftwareGl;
  usbCGroup.add(cBody);

  const cTipGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.16, 0.068), {
      depth: 0.15,
      bevelEnabled: false,
    })
  );
  const cTip = new THREE.Mesh(cTipGeo, matSteel);
  cTip.position.z = 0.52;
  usbCGroup.add(cTip);

  const cTongue = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.1, 0.014, 0.1)),
    matGoldMetal
  );
  cTongue.position.z = 0.57;
  usbCGroup.add(cTongue);
  cableRoot.add(usbCGroup);

  // Short lead from right end of coil to GX16 Female Connector
  const gxJunctionPos = new THREE.Vector3(0.95, 0.17, 0.22);
  const toGxCurve = new THREE.CatmullRomCurve3([
    coilPts[coilPts.length - 1].clone(),
    new THREE.Vector3(0.28, 0.17, 0.22),
    new THREE.Vector3(0.45, 0.17, 0.22),
  ]);
  const toGxMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(toGxCurve, 24, 0.05, 12, false)),
    matLeadCable
  );
  cableRoot.add(toGxMesh);

  // Full-scale GX16 Aviator pair (Male separates rightward cleanly on Explode!)
  const fullGx = buildGx16Pair(0.86);
  fullGx.female.position.copy(gxJunctionPos);
  cableRoot.add(fullGx.female);

  const fullHostHalf = new THREE.Group();
  fullGx.male.position.copy(gxJunctionPos);
  fullHostHalf.add(fullGx.male);

  // Host side sweeping braided loop -> Gold-plated USB-A connector
  const hostCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.56, 0.17, 0.22),
    new THREE.Vector3(2.08, 0.12, 0.28),
    new THREE.Vector3(2.26, 0.075, 0.72),
    new THREE.Vector3(2.05, 0.075, 1.15),
    new THREE.Vector3(1.62, 0.078, 1.38),
  ]);
  const hostMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(hostCurve, 56, 0.05, 12, false)),
    matLeadCable
  );
  hostMesh.castShadow = !isSoftwareGl;
  fullHostHalf.add(hostMesh);

  // Gold-plated USB-A Connector with laser-etched GEAR PRO badge
  const usbAGroup = new THREE.Group();
  usbAGroup.position.set(1.58, 0.078, 1.4);
  usbAGroup.rotation.y = -0.45; // Angled smoothly following cable tangent

  const aBoot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.095, 0.2, 16)),
    matHeatshrink
  );
  aBoot.rotation.x = Math.PI / 2;
  aBoot.position.z = 0.06;
  usbAGroup.add(aBoot);

  const aHousingGeo = track(new THREE.BoxGeometry(0.32, 0.15, 0.42));
  const aHousing = new THREE.Mesh(aHousingGeo, [
    matGoldMetal,
    matGoldMetal,
    matUsbALabel,
    matGoldMetal,
    matGoldMetal,
    matGoldMetal,
  ]);
  aHousing.position.z = 0.36;
  aHousing.castShadow = !isSoftwareGl;
  usbAGroup.add(aHousing);

  const aMetalTip = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.24, 0.095, 0.26)),
    matSteel
  );
  aMetalTip.position.z = 0.69;
  usbAGroup.add(aMetalTip);

  const aInner = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.2, 0.032, 0.22)),
    matGoldMetal
  );
  aInner.position.set(0, -0.012, 0.69);
  usbAGroup.add(aInner);

  fullHostHalf.add(usbAGroup);
  cableRoot.add(fullHostHalf);

  // Collector Tin Box & Certificate Card (positioned behind the coil, matching blueprint overview!)
  const tinGroup = new THREE.Group();
  tinGroup.position.set(-0.25, 0, -1.08);
  tinGroup.rotation.y = 0.12;

  const TIN_W = 2.1;
  const TIN_D = 1.32;
  const TIN_H = 0.36;
  const tinShape = makeRoundedRectShape(TIN_W, TIN_D, 0.14);

  const tinBaseGeo = track(
    new THREE.ExtrudeGeometry(tinShape, {
      depth: TIN_H,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  tinBaseGeo.rotateX(-Math.PI / 2);
  const tinBase = new THREE.Mesh(tinBaseGeo, matTinBody);
  tinBase.castShadow = !isSoftwareGl;
  tinBase.receiveShadow = !isSoftwareGl;
  tinGroup.add(tinBase);

  // Gold accent band around tin body
  const tinGoldBandGeo = track(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(TIN_W + 0.025, TIN_D + 0.025, 0.145), {
      depth: 0.035,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  tinGoldBandGeo.rotateX(-Math.PI / 2);
  const tinGoldBand = new THREE.Mesh(tinGoldBandGeo, matGoldMetal);
  tinGoldBand.position.y = TIN_H - 0.02;
  tinGroup.add(tinGoldBand);

  // Dark sculpted interior foam tray
  const foamGeo = track(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(TIN_W - 0.14, TIN_D - 0.14, 0.1), {
      depth: 0.06,
      bevelEnabled: false,
    })
  );
  foamGeo.rotateX(-Math.PI / 2);
  const foam = new THREE.Mesh(foamGeo, matFoam);
  foam.position.y = TIN_H - 0.015;
  tinGroup.add(foam);

  // Certificate of Authenticity card (No. 01/80) resting on foam tray
  const certMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 0.016, 0.72)),
    matCertCard
  );
  certMesh.position.set(0, TIN_H + 0.054, 0);
  tinGroup.add(certMesh);

  // Hinged Tin Box Lid
  const tinLidPivot = new THREE.Group();
  tinLidPivot.position.set(0, TIN_H + 0.025, -TIN_D / 2);

  const lidShellGeo = track(
    new THREE.ExtrudeGeometry(tinShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  lidShellGeo.rotateX(-Math.PI / 2);
  const lidShell = new THREE.Mesh(lidShellGeo, matTinBody);
  lidShell.position.set(0, 0, TIN_D / 2);
  lidShell.castShadow = !isSoftwareGl;
  tinLidPivot.add(lidShell);

  // Lid artwork decal plate on top face
  const lidArt = new THREE.Mesh(
    track(new THREE.PlaneGeometry(TIN_W - 0.1, TIN_D - 0.1)),
    matTinLidArt
  );
  lidArt.rotation.x = -Math.PI / 2;
  lidArt.position.set(0, 0.102, TIN_D / 2);
  tinLidPivot.add(lidArt);

  tinGroup.add(tinLidPivot);
  cableRoot.add(tinGroup);

  // ============================================================
  // 2. MAGNIFIED 4-PIN GX16 AVIATOR CONNECTOR HERO MODE
  // ============================================================
  const aviatorRoot = new THREE.Group();
  const heroGx = buildGx16Pair(2.35);

  const aviatorFemaleHero = new THREE.Group();
  aviatorFemaleHero.position.y = 0.78;
  aviatorFemaleHero.add(heroGx.female);
  const stubF = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.18, 1.3, 24)),
    matLeadCable
  );
  stubF.rotation.z = Math.PI / 2;
  stubF.position.x = -2.28;
  aviatorFemaleHero.add(stubF);
  aviatorRoot.add(aviatorFemaleHero);

  const aviatorMaleHero = new THREE.Group();
  aviatorMaleHero.position.y = 0.78;
  aviatorMaleHero.add(heroGx.male);
  const stubM = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.18, 1.3, 24)),
    matLeadCable
  );
  stubM.rotation.z = Math.PI / 2;
  stubM.position.x = 2.38;
  aviatorMaleHero.add(stubM);
  aviatorRoot.add(aviatorMaleHero);

  // ============================================================
  // 3. 4-LAYER CABLE CROSS-SECTION CUTAWAY HERO MODE
  // ============================================================
  const crossSectionRoot = new THREE.Group();
  crossSectionRoot.position.y = 0.92;

  // Layer 3: Outer matte black Techflex PET double-mesh sleeving
  const csLayer3Techflex = new THREE.Group();
  const l3Geo = track(makeHollowRingExtrude(0.68, 0.56, 2.2, 48));
  const l3Mesh = new THREE.Mesh(l3Geo, matLeadCable);
  l3Mesh.position.x = -1.75;
  csLayer3Techflex.add(l3Mesh);
  crossSectionRoot.add(csLayer3Techflex);

  // Layer 2: Midnight Navy paracord sleeve with neon cyan/magenta tracer fiber
  const csLayer2Paracord = new THREE.Group();
  const l2Geo = track(makeHollowRingExtrude(0.54, 0.43, 2.0, 48));
  const l2Mesh = new THREE.Mesh(l2Geo, matParacord);
  l2Mesh.position.x = -1.2;
  csLayer2Paracord.add(l2Mesh);
  crossSectionRoot.add(csLayer2Paracord);

  // Layer 1: Internal insulating sleeve & aluminum foil shielding
  const csLayer1Foil = new THREE.Group();
  const l1Geo = track(makeHollowRingExtrude(0.41, 0.34, 1.85, 48));
  const l1Mesh = new THREE.Mesh(l1Geo, matFoil);
  l1Mesh.position.x = -0.78;
  csLayer1Foil.add(l1Mesh);
  crossSectionRoot.add(csLayer1Foil);

  // Core: 4-Core 24AWG oxygen-free copper wire bundles!
  const csCoreCopper = new THREE.Group();
  const coreColors = [0x0ea5e9, 0xef4444, 0x10b981, 0xf1f5f9];
  const corePos: [number, number][] = [
    [0.145, 0.145],
    [-0.145, 0.145],
    [0.145, -0.145],
    [-0.145, -0.145],
  ];
  corePos.forEach(([cy, cz], idx) => {
    const jacketMat = track(
      new THREE.MeshStandardMaterial({
        color: coreColors[idx],
        roughness: 0.46,
        metalness: 0.08,
      })
    );
    const jacket = new THREE.Mesh(
      track(makeHollowRingExtrude(0.135, 0.095, 1.75, 24)),
      jacketMat
    );
    jacket.position.set(-0.38, cy, cz);
    csCoreCopper.add(jacket);

    // Inner gleaming copper multi-strand cluster
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const rOff = s === 0 ? 0 : 0.042;
      const strand = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.028, 0.028, 1.88, 10)),
        matCopper
      );
      strand.rotation.z = Math.PI / 2;
      strand.position.set(0.55, cy + Math.cos(a) * rOff, cz + Math.sin(a) * rOff);
      csCoreCopper.add(strand);
    }
  });
  crossSectionRoot.add(csCoreCopper);

  // ============================================================
  // Finish / Shimmer Control
  // ============================================================
  const setFinishMode = (mode: GoldCoreFinishMode) => {
    if (mode === 'neon') {
      matCoilCable.emissiveIntensity = 0.9;
      matLeadCable.emissiveIntensity = 0.9;
      matGoldMetal.color.setHex(0xd6b45a);
      matKnurledGold.color.setHex(0xd6b45a);
    } else if (mode === 'gold') {
      matCoilCable.emissiveIntensity = 0.25;
      matLeadCable.emissiveIntensity = 0.25;
      matGoldMetal.color.setHex(0xf5cf6e);
      matKnurledGold.color.setHex(0xf5cf6e);
    } else {
      matCoilCable.emissiveIntensity = 0.0;
      matLeadCable.emissiveIntensity = 0.0;
      matGoldMetal.color.setHex(0xa88f54);
      matKnurledGold.color.setHex(0xa88f54);
    }
  };

  const updatePulse = (elapsed: number) => {
    const breath = 0.72 + Math.sin(elapsed * 1.4) * 0.28;
    matCoilCable.emissiveIntensity = breath;
    matLeadCable.emissiveIntensity = breath;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    cableRoot,
    aviatorRoot,
    crossSectionRoot,
    fullHostHalf,
    tinLidPivot,
    aviatorFemaleHero,
    aviatorMaleHero,
    csLayer3Techflex,
    csLayer2Paracord,
    csLayer1Foil,
    csCoreCopper,
    setFinishMode,
    updatePulse,
    dispose,
  };
}
