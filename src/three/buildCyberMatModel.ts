import * as THREE from 'three';
import {
  createBraidedCableTexture,
  createCrossSectionFabricTexture,
  createCyberMatBottomTextures,
  createCyberMatTopTextures,
  createDualZoneRgbTexture,
} from './cyberMatTextures';

export type CyberMatRgbMode = 'dual' | 'gold' | 'off';

export interface CyberMatModelBundle {
  matRoot: THREE.Group;
  crossSectionRoot: THREE.Group;
  moduleRoot: THREE.Group;
  // Explodable full-mat layers
  matFabricLayer: THREE.Group;
  matFiberLayer: THREE.Group;
  matRubberLayer: THREE.Group;
  matModuleLayer: THREE.Group;
  // Explodable cross-section corner hero layers
  csFabricLayer: THREE.Group;
  csFiberLayer: THREE.Group;
  csRubberLayer: THREE.Group;
  // Explodable USB-C module hero layers
  modCablePlugGroup: THREE.Group;
  setRgbMode: (mode: CyberMatRgbMode) => void;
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

/**
 * Normalizes planar XY UVs of a ShapeGeometry or ExtrudeGeometry built centered around (0,0)
 * so textures fill [0..1] edge-to-edge without repeating/stretching.
 */
function normalizePlanarUVs(geo: THREE.BufferGeometry, width: number, height: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const hw = width / 2;
  const hh = height / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + hw) / width, (y + hh) / height);
  }
  uv.needsUpdate = true;
}

/**
 * Builds a closed rounded-rectangle CatmullRomCurve3 in the XZ plane at y = 0.
 */
function buildRoundedPerimeterCurve(
  width: number,
  depth: number,
  radius: number,
  cornerSamples = 8
): THREE.CatmullRomCurve3 {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);
  const pts: THREE.Vector3[] = [];

  const pushArc = (cx: number, cz: number, startAngle: number, endAngle: number) => {
    for (let i = 0; i <= cornerSamples; i++) {
      const t = i / cornerSamples;
      const a = startAngle + (endAngle - startAngle) * t;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
    }
  };

  // Straight edges sampled lightly so corners stay super crisp
  const pushEdge = (x0: number, z0: number, x1: number, z1: number, steps: number) => {
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      pts.push(new THREE.Vector3(THREE.MathUtils.lerp(x0, x1, t), 0, THREE.MathUtils.lerp(z0, z1, t)));
    }
  };

  // Top-right corner (-Z, +X)
  pushArc(hw - r, -hd + r, -Math.PI / 2, 0);
  pushEdge(hw, -hd + r, hw, hd - r, 8);
  // Bottom-right corner (+Z, +X)
  pushArc(hw - r, hd - r, 0, Math.PI / 2);
  pushEdge(hw - r, hd, -hw + r, hd, 18);
  // Bottom-left corner (+Z, -X)
  pushArc(-hw + r, hd - r, Math.PI / 2, Math.PI);
  pushEdge(-hw, hd - r, -hw, -hd + r, 8);
  // Top-left corner (-Z, -X)
  pushArc(-hw + r, -hd + r, Math.PI, Math.PI * 1.5);
  pushEdge(-hw + r, -hd, hw - r, -hd, 18);

  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);
}

/**
 * Helper to create instanced anti-fray overlock stitching loops along a 3D curve.
 */
function buildOverlockStitches(
  curve: THREE.Curve<THREE.Vector3>,
  count: number,
  stitchRadius: number,
  stitchTube: number,
  stitchMat: THREE.MeshStandardMaterial
): THREE.InstancedMesh {
  const geo = new THREE.TorusGeometry(stitchRadius, stitchTube, 6, 12);
  const inst = new THREE.InstancedMesh(geo, stitchMat, count);

  const dummy = new THREE.Object3D();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const quat = new THREE.Quaternion();
  const colorA = new THREE.Color('#2E425D');
  const colorGold = new THREE.Color('#D6B45A');

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const pos = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    quat.setFromUnitVectors(zAxis, tangent);
    dummy.position.copy(pos);
    dummy.quaternion.copy(quat);
    dummy.rotateZ(0.32); // Slight diagonal overlock weave angle
    dummy.scale.set(1.05, 1.25, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, i % 6 === 0 ? colorGold : colorA);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Builds the chamfered USB-C oval receptacle shape (extrusion hole or shell)
 */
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

export function buildCyberMatModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): CyberMatModelBundle {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural PBR textures
  const topTex = createCyberMatTopTextures(maxAnisotropy);
  const bottomTex = createCyberMatBottomTextures(maxAnisotropy);
  const rgbTex = createDualZoneRgbTexture(maxAnisotropy);
  const braidTex = createBraidedCableTexture(maxAnisotropy);
  const csFabricTex = createCrossSectionFabricTexture(maxAnisotropy);

  track(topTex.map);
  track(topTex.emissiveMap);
  track(topTex.bumpMap);
  track(bottomTex.map);
  track(bottomTex.bumpMap);
  track(rgbTex);
  track(braidTex.map);
  track(braidTex.bumpMap);
  track(csFabricTex.map);
  track(csFabricTex.bumpMap);

  // Shared PBR Materials (distinct roughness/metalness contrast between adjacent parts!)
  const matTopFabric = track(
    new THREE.MeshStandardMaterial({
      map: topTex.map,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: topTex.emissiveMap,
      emissiveIntensity: 0.42,
      bumpMap: topTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  const matFabricEdge = track(
    new THREE.MeshStandardMaterial({
      color: 0x0e1c30,
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  const matRubberCore = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const matBottomDecal = track(
    new THREE.MeshStandardMaterial({
      map: bottomTex.map,
      bumpMap: bottomTex.bumpMap,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const matFiberRgb = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rgbTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: rgbTex,
      emissiveIntensity: 1.55,
      roughness: 0.22,
      metalness: 0.08,
    })
  );

  const matStitchThread = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.12,
    })
  );

  const matGoldTrim = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6b45a,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: isSoftwareGl ? 0 : 0.7,
    })
  );

  const matModuleBody = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x122238,
      metalness: 0.58,
      roughness: 0.36,
      clearcoat: 0.25,
      clearcoatRoughness: 0.45,
    })
  );

  const matSteelPort = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.2,
    })
  );

  const matPortDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x050911,
      metalness: 0.2,
      roughness: 0.85,
    })
  );

  const matBraidedCable = track(
    new THREE.MeshStandardMaterial({
      map: braidTex.map,
      bumpMap: braidTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.82,
      metalness: 0.1,
    })
  );

  const matStatusLed = track(
    new THREE.MeshStandardMaterial({
      color: 0xd946ef,
      emissive: new THREE.Color(0xd946ef),
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.1,
    })
  );

  const matCsFabric = track(
    new THREE.MeshStandardMaterial({
      map: csFabricTex.map,
      bumpMap: csFabricTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.06,
    })
  );

  // ============================================================
  // 1. FULL EXTENDED MAT MODE (900 × 400 × 4 mm proportional)
  // ============================================================
  const matRoot = new THREE.Group();
  const MAT_W = 4.5;
  const MAT_D = 2.0;
  const MAT_R = 0.075; // Exact R=15mm / 900mm ratio!

  const matShape = makeRoundedRectShape(MAT_W, MAT_D, MAT_R);

  // Layer 3: High-Density Natural Rubber Base (4mm visually scaled to 0.036)
  const matRubberLayer = new THREE.Group();
  const rubberGeo = track(
    new THREE.ExtrudeGeometry(matShape, {
      depth: 0.036,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  rubberGeo.rotateX(-Math.PI / 2);
  const rubberMesh = new THREE.Mesh(rubberGeo, matRubberCore);
  rubberMesh.castShadow = !isSoftwareGl;
  rubberMesh.receiveShadow = !isSoftwareGl;
  matRubberLayer.add(rubberMesh);

  // Bottom anti-slip pattern plane (facing -Y, readable when orbiting underneath!)
  const bottomFaceGeo = track(new THREE.ShapeGeometry(matShape, 16));
  normalizePlanarUVs(bottomFaceGeo, MAT_W, MAT_D);
  bottomFaceGeo.rotateX(Math.PI / 2); // Normal faces -Y
  const bottomFaceMesh = new THREE.Mesh(bottomFaceGeo, matBottomDecal);
  bottomFaceMesh.position.y = -0.001;
  matRubberLayer.add(bottomFaceMesh);

  // Layer 2: Stitched Dual-Zone RGB Optical Fiber Edge
  const matFiberLayer = new THREE.Group();
  const perimeterCurve = buildRoundedPerimeterCurve(MAT_W, MAT_D, MAT_R, 10);
  const fiberGeo = track(new THREE.TubeGeometry(perimeterCurve, 240, 0.024, 14, true));
  const fiberMesh = new THREE.Mesh(fiberGeo, matFiberRgb);
  fiberMesh.position.y = 0.032;
  matFiberLayer.add(fiberMesh);

  // Reinforced Anti-Fray Overlock Stitching along the perimeter (InstancedMesh = 1 draw call!)
  const overlockMesh = buildOverlockStitches(perimeterCurve, 240, 0.027, 0.0038, matStitchThread);
  track(overlockMesh.geometry);
  overlockMesh.position.y = 0.032;
  matFiberLayer.add(overlockMesh);

  // Subtle dark side seam collar connecting top-left fiber ends under USB-C module
  const seamCollarGeo = track(new THREE.BoxGeometry(0.12, 0.056, 0.062));
  const seamCollar = new THREE.Mesh(seamCollarGeo, matModuleBody);
  seamCollar.position.set(-1.46, 0.032, -MAT_D / 2);
  matFiberLayer.add(seamCollar);

  // Layer 1: Micro-Weave Speed/Control Fabric Surface
  const matFabricLayer = new THREE.Group();
  const fabricCoreGeo = track(
    new THREE.ExtrudeGeometry(matShape, {
      depth: 0.018,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  fabricCoreGeo.rotateX(-Math.PI / 2);
  const fabricCoreMesh = new THREE.Mesh(fabricCoreGeo, matFabricEdge);
  fabricCoreMesh.position.y = 0.036;
  fabricCoreMesh.receiveShadow = !isSoftwareGl;
  matFabricLayer.add(fabricCoreMesh);

  // Crisp top graphic decal (normalized planar UVs match 900×400 exactly!)
  const topGraphicGeo = track(new THREE.ShapeGeometry(matShape, 16));
  normalizePlanarUVs(topGraphicGeo, MAT_W, MAT_D);
  topGraphicGeo.rotateX(-Math.PI / 2);
  const topGraphicMesh = new THREE.Mesh(topGraphicGeo, matTopFabric);
  topGraphicMesh.position.y = 0.055;
  topGraphicMesh.receiveShadow = !isSoftwareGl;
  matFabricLayer.add(topGraphicMesh);

  // Top-Left USB-C Control Module & Braided Cable
  const matModuleLayer = new THREE.Group();
  const MOD_X = -1.46;
  const MOD_Z = -MAT_D / 2 + 0.015;

  const modShape = makeRoundedRectShape(0.46, 0.24, 0.045);
  const modBodyGeo = track(
    new THREE.ExtrudeGeometry(modShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    })
  );
  modBodyGeo.rotateX(-Math.PI / 2);
  const modBody = new THREE.Mesh(modBodyGeo, matModuleBody);
  modBody.position.set(MOD_X, 0.01, MOD_Z - 0.03);
  modBody.castShadow = !isSoftwareGl;
  matModuleLayer.add(modBody);

  // Gold perimeter bezel trim around control module
  const modTrimGeo = track(new THREE.BoxGeometry(0.48, 0.014, 0.26));
  const modTrim = new THREE.Mesh(modTrimGeo, matGoldTrim);
  modTrim.position.set(MOD_X, 0.072, MOD_Z - 0.03);
  matModuleLayer.add(modTrim);

  // Top indicator LED strip / mode switch dot (static!)
  const ledGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 18));
  const ledMesh = new THREE.Mesh(ledGeo, matStatusLed);
  ledMesh.position.set(MOD_X + 0.12, 0.136, MOD_Z - 0.02);
  matModuleLayer.add(ledMesh);

  // USB-C metal receptacle collar on rear face (-Z)
  const usbShellGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.145, 0.062), {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  const usbShell = new THREE.Mesh(usbShellGeo, matSteelPort);
  usbShell.position.set(MOD_X, 0.07, MOD_Z - 0.17);
  matModuleLayer.add(usbShell);

  const usbInnerGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.115, 0.038), {
      depth: 0.018,
      bevelEnabled: false,
    })
  );
  const usbInner = new THREE.Mesh(usbInnerGeo, matPortDark);
  usbInner.position.set(MOD_X, 0.07, MOD_Z - 0.172);
  matModuleLayer.add(usbInner);

  // Braided USB-C Cable plug boot + curving braided cord
  const plugBootGeo = track(new THREE.BoxGeometry(0.16, 0.072, 0.18));
  const plugBoot = new THREE.Mesh(plugBootGeo, matModuleBody);
  plugBoot.position.set(MOD_X, 0.07, MOD_Z - 0.25);
  matModuleLayer.add(plugBoot);

  const strainGeo = track(new THREE.CylinderGeometry(0.026, 0.036, 0.11, 14));
  strainGeo.rotateX(Math.PI / 2);
  const strainMesh = new THREE.Mesh(strainGeo, matGoldTrim);
  strainMesh.position.set(MOD_X, 0.07, MOD_Z - 0.37);
  matModuleLayer.add(strainMesh);

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(MOD_X, 0.07, MOD_Z - 0.41),
    new THREE.Vector3(MOD_X, 0.045, MOD_Z - 0.65),
    new THREE.Vector3(MOD_X + 0.18, 0.028, MOD_Z - 0.88),
    new THREE.Vector3(MOD_X + 0.62, 0.026, MOD_Z - 0.96),
  ]);
  const cableGeo = track(new THREE.TubeGeometry(cableCurve, 44, 0.022, 12, false));
  const cableMesh = new THREE.Mesh(cableGeo, matBraidedCable);
  cableMesh.castShadow = !isSoftwareGl;
  matModuleLayer.add(cableMesh);

  matRoot.add(matRubberLayer, matFiberLayer, matFabricLayer, matModuleLayer);

  // ============================================================
  // 2. CROSS-SECTION CORNER HERO MODE (Matches Blueprint Diagram!)
  // ============================================================
  const crossSectionRoot = new THREE.Group();
  const CS_SIZE = 2.05;
  const CS_R = 0.42;

  const csShape = makeRoundedRectShape(CS_SIZE, CS_SIZE, CS_R);

  // Layer 3: Thick 4mm High-Density Rubber Base
  const csRubberLayer = new THREE.Group();
  const csRubberGeo = track(
    new THREE.ExtrudeGeometry(csShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 22,
    })
  );
  csRubberGeo.rotateX(-Math.PI / 2);
  const csRubberMesh = new THREE.Mesh(csRubberGeo, matRubberCore);
  csRubberMesh.castShadow = !isSoftwareGl;
  csRubberMesh.receiveShadow = !isSoftwareGl;
  csRubberLayer.add(csRubberMesh);

  const csBotDecalGeo = track(new THREE.ShapeGeometry(csShape, 20));
  normalizePlanarUVs(csBotDecalGeo, CS_SIZE, CS_SIZE);
  csBotDecalGeo.rotateX(Math.PI / 2);
  const csBotDecal = new THREE.Mesh(csBotDecalGeo, matBottomDecal);
  csBotDecal.position.y = -0.015;
  csRubberLayer.add(csBotDecal);

  // Layer 2: Dual-Zone RGB Optical Fiber Loop + Dense Overlock Stitching
  const csFiberLayer = new THREE.Group();
  const csCurve = buildRoundedPerimeterCurve(CS_SIZE, CS_SIZE, CS_R, 14);
  const csFiberGeo = track(new THREE.TubeGeometry(csCurve, 160, 0.055, 16, true));
  const csFiberMesh = new THREE.Mesh(csFiberGeo, matFiberRgb);
  csFiberMesh.position.y = 0.18;
  csFiberLayer.add(csFiberMesh);

  const csStitches = buildOverlockStitches(csCurve, 128, 0.064, 0.012, matStitchThread);
  track(csStitches.geometry);
  csStitches.position.y = 0.18;
  csFiberLayer.add(csStitches);

  // Layer 1: Micro-Weave Fabric Surface (slightly curved peel edge at front corner!)
  const csFabricLayer = new THREE.Group();
  const csFabGeo = track(
    new THREE.ExtrudeGeometry(csShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 20,
    })
  );
  normalizePlanarUVs(csFabGeo, CS_SIZE, CS_SIZE);
  csFabGeo.rotateX(-Math.PI / 2);
  const csFabMesh = new THREE.Mesh(csFabGeo, matCsFabric);
  csFabMesh.position.y = 0.22;
  csFabMesh.castShadow = !isSoftwareGl;
  csFabricLayer.add(csFabMesh);

  // Gold inner stitch trim loop sitting on top of fabric corner
  const csTopTrimCurve = buildRoundedPerimeterCurve(CS_SIZE - 0.18, CS_SIZE - 0.18, CS_R - 0.08, 12);
  const csTopTrimGeo = track(new THREE.TubeGeometry(csTopTrimCurve, 120, 0.012, 8, true));
  const csTopTrim = new THREE.Mesh(csTopTrimGeo, matGoldTrim);
  csTopTrim.position.y = 0.295;
  csFabricLayer.add(csTopTrim);

  crossSectionRoot.add(csRubberLayer, csFiberLayer, csFabricLayer);

  // ============================================================
  // 3. USB-C CONTROL MODULE HERO MODE (Matches Side Elevations!)
  // ============================================================
  const moduleRoot = new THREE.Group();

  // Partial desk mat edge strip entering from +Z so user sees how housing clamps the 4mm edge
  const sampleEdgeGeo = track(new THREE.BoxGeometry(2.6, 0.11, 1.05));
  const sampleEdge = new THREE.Mesh(sampleEdgeGeo, matRubberCore);
  sampleEdge.position.set(0, 0.055, 0.62);
  moduleRoot.add(sampleEdge);

  const sampleTopGeo = track(new THREE.BoxGeometry(2.6, 0.04, 1.05));
  const sampleTop = new THREE.Mesh(sampleTopGeo, matCsFabric);
  sampleTop.position.set(0, 0.13, 0.62);
  moduleRoot.add(sampleTop);

  // Dual-zone fiber lightbar running along front seam into housing
  const sampleFiberGeo = track(new THREE.CylinderGeometry(0.068, 0.068, 2.6, 18));
  sampleFiberGeo.rotateZ(Math.PI / 2);
  const sampleFiber = new THREE.Mesh(sampleFiberGeo, matFiberRgb);
  sampleFiber.position.set(0, 0.1, 0.09);
  moduleRoot.add(sampleFiber);

  // Magnified anodized housing
  const hShape = makeRoundedRectShape(1.55, 0.78, 0.15);
  const hGeo = track(
    new THREE.ExtrudeGeometry(hShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.045,
      bevelSegments: 4,
    })
  );
  hGeo.rotateX(-Math.PI / 2);
  const hBody = new THREE.Mesh(hGeo, matModuleBody);
  hBody.position.set(0, 0.02, 0);
  hBody.castShadow = !isSoftwareGl;
  moduleRoot.add(hBody);

  // Gold chamfer waist band
  const hGoldGeo = track(new THREE.BoxGeometry(1.66, 0.055, 0.89));
  const hGold = new THREE.Mesh(hGoldGeo, matGoldTrim);
  hGold.position.set(0, 0.2, 0);
  moduleRoot.add(hGold);

  // Status indicator LED on top
  const hLedGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.045, 24));
  const hLed = new THREE.Mesh(hLedGeo, matStatusLed);
  hLed.position.set(0.42, 0.435, 0.05);
  moduleRoot.add(hLed);

  // Magnified USB-C oval receptacle on -Z face with inner tongue & gold pins!
  const bigShellGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.56, 0.22), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    })
  );
  const bigShell = new THREE.Mesh(bigShellGeo, matSteelPort);
  bigShell.position.set(0, 0.2, -0.46);
  moduleRoot.add(bigShell);

  const bigCavityGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.46, 0.145), {
      depth: 0.05,
      bevelEnabled: false,
    })
  );
  const bigCavity = new THREE.Mesh(bigCavityGeo, matPortDark);
  bigCavity.position.set(0, 0.2, -0.465);
  moduleRoot.add(bigCavity);

  // Internal gold contact tongue inside USB-C port
  const tongueGeo = track(new THREE.BoxGeometry(0.32, 0.028, 0.08));
  const tongue = new THREE.Mesh(tongueGeo, matGoldTrim);
  tongue.position.set(0, 0.2, -0.44);
  moduleRoot.add(tongue);

  // Detachable USB-C plug + braided cable (slides out on Explode!)
  const modCablePlugGroup = new THREE.Group();
  const metalTipGeo = track(
    new THREE.ExtrudeGeometry(makeCapsuleShape(0.43, 0.13), {
      depth: 0.2,
      bevelEnabled: false,
    })
  );
  const metalTip = new THREE.Mesh(metalTipGeo, matSteelPort);
  metalTip.position.set(0, 0.2, -0.66);
  modCablePlugGroup.add(metalTip);

  const bigBootGeo = track(new THREE.BoxGeometry(0.6, 0.27, 0.56));
  const bigBoot = new THREE.Mesh(bigBootGeo, matModuleBody);
  bigBoot.position.set(0, 0.2, -0.94);
  modCablePlugGroup.add(bigBoot);

  const bigBootRingGeo = track(new THREE.BoxGeometry(0.62, 0.29, 0.06));
  const bigBootRing = new THREE.Mesh(bigBootRingGeo, matGoldTrim);
  bigBootRing.position.set(0, 0.2, -0.72);
  modCablePlugGroup.add(bigBootRing);

  const bigStrainGeo = track(new THREE.CylinderGeometry(0.095, 0.125, 0.34, 18));
  bigStrainGeo.rotateX(Math.PI / 2);
  const bigStrain = new THREE.Mesh(bigStrainGeo, matGoldTrim);
  bigStrain.position.set(0, 0.2, -1.36);
  modCablePlugGroup.add(bigStrain);

  const bigCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, -1.52),
    new THREE.Vector3(0, 0.16, -2.05),
    new THREE.Vector3(0.42, 0.1, -2.5),
  ]);
  const bigCableGeo = track(new THREE.TubeGeometry(bigCableCurve, 32, 0.082, 16, false));
  const bigCable = new THREE.Mesh(bigCableGeo, matBraidedCable);
  modCablePlugGroup.add(bigCable);

  moduleRoot.add(modCablePlugGroup);

  // ============================================================
  // RGB Mode & Subtle Animation Controls
  // ============================================================
  const setRgbMode = (mode: CyberMatRgbMode) => {
    if (mode === 'dual') {
      matFiberRgb.color.setHex(0xffffff);
      matFiberRgb.map = rgbTex;
      matFiberRgb.emissive.setHex(0xffffff);
      matFiberRgb.emissiveMap = rgbTex;
      matFiberRgb.emissiveIntensity = 1.55;
      matTopFabric.emissiveIntensity = 0.42;
      matStatusLed.color.setHex(0xd946ef);
      matStatusLed.emissive.setHex(0xd946ef);
      matStatusLed.emissiveIntensity = 1.8;
    } else if (mode === 'gold') {
      matFiberRgb.color.setHex(0xf5c451);
      matFiberRgb.map = null;
      matFiberRgb.emissive.setHex(0xd6b45a);
      matFiberRgb.emissiveMap = null;
      matFiberRgb.emissiveIntensity = 1.35;
      matTopFabric.emissiveIntensity = 0.22;
      matStatusLed.color.setHex(0xf5c451);
      matStatusLed.emissive.setHex(0xf5c451);
      matStatusLed.emissiveIntensity = 1.5;
    } else {
      matFiberRgb.color.setHex(0x283648);
      matFiberRgb.map = null;
      matFiberRgb.emissive.setHex(0x000000);
      matFiberRgb.emissiveMap = null;
      matFiberRgb.emissiveIntensity = 0;
      matTopFabric.emissiveIntensity = 0.0;
      matStatusLed.color.setHex(0x1f2937);
      matStatusLed.emissive.setHex(0x000000);
      matStatusLed.emissiveIntensity = 0;
    }
    matFiberRgb.needsUpdate = true;
  };

  const updatePulse = (elapsed: number) => {
    // Gentle smooth optical fiber color drift around the mat perimeter
    rgbTex.offset.x = (elapsed * 0.055) % 1;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    matRoot,
    crossSectionRoot,
    moduleRoot,
    matFabricLayer,
    matFiberLayer,
    matRubberLayer,
    matModuleLayer,
    csFabricLayer,
    csFiberLayer,
    csRubberLayer,
    modCablePlugGroup,
    setRgbMode,
    updatePulse,
    dispose,
  };
}
