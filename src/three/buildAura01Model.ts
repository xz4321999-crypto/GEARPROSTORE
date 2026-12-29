import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createKeycapLegendTexture,
  createPcbTexture,
  createRgbStripTexture,
  createSerialPlateTexture,
  createSpacebarTextures,
} from './aura01Textures';

export type RgbMode = 'cyber' | 'gold' | 'off';

export interface Aura01ModelBundle {
  keyboardRoot: THREE.Group;
  artisanHeroRoot: THREE.Group;
  spacebarHeroRoot: THREE.Group;
  lidPivot: THREE.Group;
  pcbLayer: THREE.Group;
  keycapsLayer: THREE.Group;
  artisanEscLayer: THREE.Group;
  spacebarLayer: THREE.Group;
  heroResinShell: THREE.Group;
  heroGearCore: THREE.Group;
  heroBaseStem: THREE.Group;
  artisanPedestal: THREE.Group;
  heroSpacebarTop: THREE.Group;
  heroSpacebarMounts: THREE.Group;
  setRgbMode: (mode: RgbMode) => void;
  updatePulse: (elapsed: number) => void;
  dispose: () => void;
}

interface KeyDef {
  label: string;
  sub?: string;
  w: number; // in u units
  x?: number; // override center x in u units
  isArtisan?: boolean;
  isSpacebar?: boolean;
  accent?: string;
}

const ROW_LAYOUT: KeyDef[][] = [
  // Row 0 (F-row, top back)
  [
    { label: 'ESC', w: 1, isArtisan: true },
    { label: 'F1', w: 1 },
    { label: 'F2', w: 1 },
    { label: 'F3', w: 1 },
    { label: 'F4', w: 1 },
    { label: 'F5', w: 1 },
    { label: 'F6', w: 1 },
    { label: 'F7', w: 1 },
    { label: 'F8', w: 1 },
    { label: 'F9', w: 1 },
    { label: 'F10', w: 1 },
    { label: 'F11', w: 1 },
    { label: 'F12', w: 1 },
    { label: 'PRT', w: 1 },
    { label: 'SCR', w: 1 },
    { label: 'PAU', w: 1 },
  ],
  // Row 1 (Number row)
  [
    { label: '`', sub: '~', w: 1 },
    { label: '1', sub: '!', w: 1 },
    { label: '2', sub: '@', w: 1 },
    { label: '3', sub: '#', w: 1 },
    { label: '4', sub: '$', w: 1 },
    { label: '5', sub: '%', w: 1 },
    { label: '6', sub: '^', w: 1 },
    { label: '7', sub: '&', w: 1 },
    { label: '8', sub: '*', w: 1 },
    { label: '9', sub: '(', w: 1 },
    { label: '0', sub: ')', w: 1 },
    { label: '-', sub: '_', w: 1 },
    { label: '=', sub: '+', w: 1 },
    { label: 'BKSP', w: 2 },
    { label: 'DEL', w: 1 },
  ],
  // Row 2 (QWERTY)
  [
    { label: 'TAB', w: 1.5 },
    { label: 'Q', w: 1 },
    { label: 'W', w: 1 },
    { label: 'E', w: 1 },
    { label: 'R', w: 1 },
    { label: 'T', w: 1 },
    { label: 'Y', w: 1 },
    { label: 'U', w: 1 },
    { label: 'I', w: 1 },
    { label: 'O', w: 1 },
    { label: 'P', w: 1 },
    { label: '[', sub: '{', w: 1 },
    { label: ']', sub: '}', w: 1 },
    { label: '\\', sub: '|', w: 1.5 },
    { label: 'PGUP', w: 1 },
  ],
  // Row 3 (ASDF)
  [
    { label: 'CAPS', w: 1.75 },
    { label: 'A', w: 1 },
    { label: 'S', w: 1 },
    { label: 'D', w: 1 },
    { label: 'F', w: 1 },
    { label: 'G', w: 1 },
    { label: 'H', w: 1 },
    { label: 'J', w: 1 },
    { label: 'K', w: 1 },
    { label: 'L', w: 1 },
    { label: ';', sub: ':', w: 1 },
    { label: "'", sub: '"', w: 1 },
    { label: 'ENTER', w: 2.25, accent: '#D6B45A' },
    { label: 'PGDN', w: 1 },
  ],
  // Row 4 (ZXCV)
  [
    { label: 'SHIFT', w: 2.25 },
    { label: 'Z', w: 1 },
    { label: 'X', w: 1 },
    { label: 'C', w: 1 },
    { label: 'V', w: 1 },
    { label: 'B', w: 1 },
    { label: 'N', w: 1 },
    { label: 'M', w: 1 },
    { label: ',', sub: '<', w: 1 },
    { label: '.', sub: '>', w: 1 },
    { label: '/', sub: '?', w: 1 },
    { label: 'SHF', w: 1.75 },
    { label: '▲', w: 1, accent: '#00E5FF' },
    { label: 'END', w: 1 },
  ],
  // Row 5 (Bottom modifiers + 6.25u Cyber Circuit Spacebar)
  [
    { label: 'CTRL', w: 1.25 },
    { label: 'WIN', w: 1.25 },
    { label: 'ALT', w: 1.25 },
    { label: 'SPACE', w: 6.25, isSpacebar: true },
    { label: 'ALT', w: 1 },
    { label: 'FN', w: 1, accent: '#D946EF' },
    { label: 'CTRL', w: 1 },
    { label: '◄', w: 1, accent: '#00E5FF' },
    { label: '▼', w: 1, accent: '#00E5FF' },
    { label: '►', w: 1, accent: '#00E5FF' },
  ],
];

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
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
 * Builds the exact AURA-01 Gear-Crest Core emblem (outer 8-tooth cog ring +
 * bottom-protruding central spear tail + symmetrical diagonal wings + inner
 * shield/eye crest loop + central vertical stamen tip), matching the closeup blueprint.
 */
function buildGearCrestCoreGroup(
  radius: number,
  thickness: number,
  goldMat: THREE.Material
): THREE.Group {
  const core = new THREE.Group();

  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: radius * 0.022,
    bevelSize: radius * 0.016,
    bevelSegments: 2,
    curveSegments: 16,
  };

  // 1. Outer 8-tooth Gear Ring (open center; flat notched teeth at 0°,45°,90°,135°,180°,225°,315°)
  const outerRingShape = new THREE.Shape();
  const rOut = radius * 0.96;
  const rRoot = radius * 0.77;
  const rIn = radius * 0.56;
  const teeth = 8;
  const step = (Math.PI * 2) / teeth;

  // Start at angle = 0° (3 o'clock) with tooth centered at each multiple of 45°
  for (let i = 0; i < teeth; i++) {
    const center = i * step;
    const isBottomSlot = i === 6; // 270° (6 o'clock) opens for the protruding spear tail
    const aRootStart = center - step * 0.5;
    const aRise0 = center - step * 0.25;
    const aRise1 = center - step * 0.16;
    const aFall0 = center + step * 0.16;
    const aFall1 = center + step * 0.25;
    const aRootEnd = center + step * 0.5;

    const addArcPoints = (a0: number, a1: number, r: number, segs: number, move = false) => {
      for (let s = 0; s <= segs; s++) {
        const a = a0 + ((a1 - a0) * s) / segs;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (move && s === 0) outerRingShape.moveTo(x, y);
        else outerRingShape.lineTo(x, y);
      }
    };

    if (isBottomSlot) {
      // Smooth continuous root arc across bottom where the central tail pierces cleanly through
      addArcPoints(aRootStart, aRootEnd, rRoot, 6, i === 0);
    } else {
      addArcPoints(aRootStart, aRise0, rRoot, 2, i === 0);
      outerRingShape.lineTo(Math.cos(aRise1) * rOut, Math.sin(aRise1) * rOut);
      addArcPoints(aRise1, aFall0, rOut, 2);
      outerRingShape.lineTo(Math.cos(aFall1) * rRoot, Math.sin(aFall1) * rRoot);
      addArcPoints(aFall1, aRootEnd, rRoot, 2);
    }
  }
  outerRingShape.closePath();

  // Inner circular opening
  const gearHole = new THREE.Path();
  gearHole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  outerRingShape.holes.push(gearHole);

  const ringGeo = new THREE.ExtrudeGeometry(outerRingShape, extrudeOpts);
  ringGeo.rotateX(-Math.PI / 2);
  ringGeo.translate(0, -thickness / 2, 0);
  const ringMesh = new THREE.Mesh(ringGeo, goldMat);
  ringMesh.castShadow = true;
  ringMesh.receiveShadow = true;
  core.add(ringMesh);

  // Subtle machined recessed flange on top of the gear rim for realistic multi-level depth
  const microRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.67, radius * 0.014, 10, 48),
    goldMat
  );
  microRing.rotation.x = Math.PI / 2;
  microRing.position.y = thickness * 0.56;
  core.add(microRing);

  // 2. Central vertical spear trunk & flanged bottom tail breaking past 6 o'clock
  const addShapeMesh = (shape: THREE.Shape, heightScale = 1.0, yOffset = 0) => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      ...extrudeOpts,
      depth: thickness * heightScale,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -(thickness * heightScale) / 2 + yOffset, 0);
    const m = new THREE.Mesh(geo, goldMat);
    m.castShadow = true;
    m.receiveShadow = true;
    core.add(m);
  };

  // Bottom tail + center trunk splitting into left & right crest arches (Y-shaped base)
  const trunkShape = new THREE.Shape();
  trunkShape.moveTo(-radius * 0.14, -radius * 1.06); // left tail foot flange
  trunkShape.lineTo(radius * 0.14, -radius * 1.06);  // right tail foot flange
  trunkShape.lineTo(radius * 0.11, -radius * 0.90);
  trunkShape.lineTo(radius * 0.095, -radius * 0.34);
  // Right sweeping wing arm out to ~2 o'clock / inner rim
  trunkShape.lineTo(radius * 0.44, -radius * 0.02);
  trunkShape.lineTo(radius * 0.60, radius * 0.14);
  trunkShape.lineTo(radius * 0.55, radius * 0.23);
  trunkShape.lineTo(radius * 0.38, radius * 0.08);
  trunkShape.lineTo(radius * 0.075, -radius * 0.16);
  // Right cheek curving into bottom of central eye shield
  trunkShape.lineTo(radius * 0.075, radius * 0.12);
  trunkShape.lineTo(-radius * 0.075, radius * 0.12);
  trunkShape.lineTo(-radius * 0.075, -radius * 0.16);
  // Left sweeping wing arm mirrored
  trunkShape.lineTo(-radius * 0.38, radius * 0.08);
  trunkShape.lineTo(-radius * 0.55, radius * 0.23);
  trunkShape.lineTo(-radius * 0.60, radius * 0.14);
  trunkShape.lineTo(-radius * 0.44, -radius * 0.02);
  trunkShape.lineTo(-radius * 0.095, -radius * 0.34);
  trunkShape.lineTo(-radius * 0.11, -radius * 0.90);
  trunkShape.closePath();
  addShapeMesh(trunkShape, 1.04, thickness * 0.02);

  // 3. Upper Symmetrical Gear-Crest Shield / Teardrop Loop (exact silhouette inside the ring!)
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, radius * 0.56); // Top pointed spear tip (12 o'clock)
  shieldShape.lineTo(radius * 0.14, radius * 0.40);
  shieldShape.quadraticCurveTo(radius * 0.33, radius * 0.30, radius * 0.33, radius * 0.10);
  shieldShape.quadraticCurveTo(radius * 0.32, -radius * 0.10, radius * 0.16, -radius * 0.20);
  shieldShape.lineTo(radius * 0.07, -radius * 0.26);
  shieldShape.lineTo(-radius * 0.07, -radius * 0.26);
  shieldShape.lineTo(-radius * 0.16, -radius * 0.20);
  shieldShape.quadraticCurveTo(-radius * 0.32, -radius * 0.10, -radius * 0.33, radius * 0.10);
  shieldShape.quadraticCurveTo(-radius * 0.33, radius * 0.30, -radius * 0.14, radius * 0.40);
  shieldShape.closePath();

  // Inner open teardrop/eye cutout
  const eyeHole = new THREE.Path();
  eyeHole.moveTo(0, radius * 0.36);
  eyeHole.quadraticCurveTo(radius * 0.19, radius * 0.24, radius * 0.18, radius * 0.08);
  eyeHole.quadraticCurveTo(radius * 0.16, -radius * 0.06, 0, -radius * 0.11);
  eyeHole.quadraticCurveTo(-radius * 0.16, -radius * 0.06, -radius * 0.18, radius * 0.08);
  eyeHole.quadraticCurveTo(-radius * 0.19, radius * 0.24, 0, radius * 0.36);
  eyeHole.closePath();
  shieldShape.holes.push(eyeHole);
  addShapeMesh(shieldShape, 1.08, thickness * 0.04);

  // 4. Central inner pointed spear tip rising inside the eye cutout (matches the closeup!)
  const innerTipShape = new THREE.Shape();
  innerTipShape.moveTo(0, radius * 0.18);
  innerTipShape.lineTo(radius * 0.065, -radius * 0.04);
  innerTipShape.lineTo(radius * 0.045, -radius * 0.18);
  innerTipShape.lineTo(-radius * 0.045, -radius * 0.18);
  innerTipShape.lineTo(-radius * 0.065, -radius * 0.04);
  innerTipShape.closePath();
  addShapeMesh(innerTipShape, 1.12, thickness * 0.05);

  // 5. Left & Right Lower Diagonal Accent Struts connecting shield shoulders to the gear inner rim
  for (const dir of [-1, 1]) {
    // Lower horizontal-angled bracket near 3/9 o'clock
    const sideStrut = new THREE.Shape();
    sideStrut.moveTo(dir * radius * 0.28, radius * 0.13);
    sideStrut.lineTo(dir * radius * 0.62, radius * 0.20);
    sideStrut.lineTo(dir * radius * 0.60, radius * 0.30);
    sideStrut.lineTo(dir * radius * 0.26, radius * 0.22);
    sideStrut.closePath();
    addShapeMesh(sideStrut, 0.96, 0);

    // Lower collar bar connecting shield bottom edge to outer gear ring (~4 / 8 o'clock)
    const lowerStrut = new THREE.Shape();
    lowerStrut.moveTo(dir * radius * 0.18, -radius * 0.24);
    lowerStrut.lineTo(dir * radius * 0.50, -radius * 0.42);
    lowerStrut.lineTo(dir * radius * 0.55, -radius * 0.32);
    lowerStrut.lineTo(dir * radius * 0.24, -radius * 0.14);
    lowerStrut.closePath();
    addShapeMesh(lowerStrut, 0.96, 0);
  }

  return core;
}

/**
 * Generates perimeter points around a rounded rectangle for lofted Cherry/OEM keycaps
 */
function sampleRoundedRectPerimeter(
  width: number,
  depth: number,
  cornerRadius: number,
  segsPerCorner = 5
): [number, number][] {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(cornerRadius, hw * 0.9, hd * 0.9);
  const corners: [number, number, number][] = [
    [hw - r, hd - r, 0],
    [-hw + r, hd - r, Math.PI * 0.5],
    [-hw + r, -hd + r, Math.PI],
    [hw - r, -hd + r, Math.PI * 1.5],
  ];
  const pts: [number, number][] = [];
  corners.forEach(([cx, cz, startAngle]) => {
    for (let s = 0; s <= segsPerCorner; s++) {
      const a = startAngle + ((Math.PI * 0.5) * s) / segsPerCorner;
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  });
  return pts;
}

/**
 * Builds a smooth rounded-square tapered Cherry/OEM keycap shell with a
 * subtle concave dished top surface (matching the 360° side elevations & cross-section!)
 */
function createRoundedDishedShellGeometry(
  topW: number,
  topD: number,
  baseW: number,
  baseD: number,
  height: number,
  baseCornerR: number,
  topCornerR: number,
  dishDepth: number
): THREE.BufferGeometry {
  const segsPerCorner = 5;
  const rings = 5;
  const baseRing = sampleRoundedRectPerimeter(baseW, baseD, baseCornerR, segsPerCorner);
  const topRing = sampleRoundedRectPerimeter(topW, topD, topCornerR, segsPerCorner);
  const ringLen = baseRing.length;

  const positions: number[] = [];
  const indices: number[] = [];

  // Helper for concave cylindrical dish along X (with slight Y bowl near center)
  const getDishY = (x: number, z: number): number => {
    const nx = Math.max(-1, Math.min(1, x / (topW * 0.5)));
    const nz = Math.max(-1, Math.min(1, z / (topD * 0.5)));
    return height - dishDepth * (1 - nx * nx) * (1 - 0.18 * nz * nz);
  };

  // Side loft rings from bottom to top
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    // Slight organic rounded shoulder right at the very top ring
    const ease = t < 0.85 ? t : 0.85 + Math.sin(((t - 0.85) / 0.15) * (Math.PI / 2)) * 0.15;
    const shrinkShoulder = t > 0.86 ? ((t - 0.86) / 0.14) * 0.035 : 0;

    for (let i = 0; i < ringLen; i++) {
      const bx = baseRing[i][0];
      const bz = baseRing[i][1];
      const tx = topRing[i][0];
      const tz = topRing[i][1];
      const x = THREE.MathUtils.lerp(bx, tx, ease) * (1 - shrinkShoulder);
      const z = THREE.MathUtils.lerp(bz, tz, ease) * (1 - shrinkShoulder);
      const y = t < 1 ? ease * height : getDishY(x, z);
      positions.push(x, y, z);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < ringLen; i++) {
      const next = (i + 1) % ringLen;
      const a = r * ringLen + i;
      const b = r * ringLen + next;
      const c = (r + 1) * ringLen + next;
      const d = (r + 1) * ringLen + i;
      // Outward-facing CCW winding
      indices.push(a, c, b, a, d, c);
    }
  }

  // Smooth concave dished top cap (outward +Y normal)
  const topRingStart = rings * ringLen;
  const topCenterIdx = positions.length / 3;
  positions.push(0, getDishY(0, 0), 0);
  for (let i = 0; i < ringLen; i++) {
    const next = (i + 1) % ringLen;
    indices.push(topRingStart + next, topRingStart + i, topCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to draw a crisp smooth rounded-rect edge highlight loop
 */
function createRoundedEdgeLoop(
  w: number,
  d: number,
  cornerR: number,
  yPos: number,
  mat: THREE.LineBasicMaterial,
  dishDepth = 0
): THREE.LineLoop {
  const ring = sampleRoundedRectPerimeter(w, d, cornerR, 5);
  const pts = ring.map(([x, z]) => {
    const nx = Math.max(-1, Math.min(1, x / (w * 0.5)));
    const nz = Math.max(-1, Math.min(1, z / (d * 0.5)));
    const dy = dishDepth > 0 ? -dishDepth * (1 - nx * nx) * (1 - 0.18 * nz * nz) : 0;
    return new THREE.Vector3(x, yPos + dy, z);
  });
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat);
}

/**
 * Creates sculpted tapered keycap geometry (wider base, slightly narrower dished top)
 */
function createSculptedKeycapGeometry(
  topW: number,
  topD: number,
  baseW: number,
  baseD: number,
  height: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const isTop = y > 0;
    pos.setXYZ(
      i,
      x * (isTop ? topW : baseW),
      (y + 0.5) * height,
      z * (isTop ? topD : baseD)
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a Cherry MX cross (+) mount stem
 */
function createCrossStemGroup(
  outerR: number,
  height: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const cylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR, outerR * 1.05, height, 20),
    mat
  );
  cylinder.position.y = height / 2;
  g.add(cylinder);

  const armMat = new THREE.MeshStandardMaterial({
    color: 0x050910,
    roughness: 0.7,
    metalness: 0.1,
  });
  const bar1 = new THREE.Mesh(
    new THREE.BoxGeometry(outerR * 1.38, height * 0.65, outerR * 0.34),
    armMat
  );
  bar1.position.y = height * 0.32;
  const bar2 = new THREE.Mesh(
    new THREE.BoxGeometry(outerR * 0.34, height * 0.65, outerR * 1.38),
    armMat
  );
  bar2.position.y = height * 0.32;
  g.add(bar1, bar2);
  return g;
}

/**
 * Builds a complete multi-part Artisan Keycap matching the user's exact 360° blueprint:
 *   1. Protective Resin: Rounded-square concave dished crystal-clear shell w/ soft lavender tint
 *   2. Embedded Gear-Crest Core: Exact 8-tooth gold cog ring + protruding spear + crest loop
 *   3. Base: Stepped hollow dark slate tray + central cylindrical post w/ embossed Cherry MX (+) mount
 */
function buildArtisanKeycapAssembly(
  size: number,
  height: number,
  tintColor: number,
  isSoftwareGl: boolean,
  goldMat: THREE.Material,
  darkBaseMat: THREE.Material
): {
  root: THREE.Group;
  shell: THREE.Group;
  core: THREE.Group;
  base: THREE.Group;
} {
  const root = new THREE.Group();

  // Subtle rim highlight line material (blueprint edge sheen)
  const shellEdgeMat = new THREE.LineBasicMaterial({
    color: tintColor === 0xa855f7 ? 0xd8b4fe : tintColor,
    transparent: true,
    opacity: 0.65,
  });
  const baseEdgeMat = new THREE.LineBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.42,
  });

  // 1. Stepped Hollow Base & Cherry MX (+) Mount Post (matching exploded "Base" diagram)
  const base = new THREE.Group();
  const baseH = height * 0.30;

  const baseFloor = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.86, baseH * 0.36, size * 0.86),
    darkBaseMat
  );
  baseFloor.position.y = baseH * 0.18;
  baseFloor.castShadow = true;
  baseFloor.receiveShadow = true;
  base.add(baseFloor);

  // Hollow stepped outer wall collar (recessed inner well matching diagram!)
  const wallOuter = createRoundedRectShape(size * 0.96, size * 0.96, size * 0.13);
  const wallHole = new THREE.Path();
  const hw = size * 0.38;
  wallHole.moveTo(-hw, -hw);
  wallHole.lineTo(hw, -hw);
  wallHole.lineTo(hw, hw);
  wallHole.lineTo(-hw, hw);
  wallHole.closePath();
  wallOuter.holes.push(wallHole);

  const wallGeo = new THREE.ExtrudeGeometry(wallOuter, {
    depth: baseH * 0.88,
    bevelEnabled: true,
    bevelThickness: size * 0.01,
    bevelSize: size * 0.01,
    bevelSegments: 2,
  });
  wallGeo.rotateX(-Math.PI / 2);
  const wallMesh = new THREE.Mesh(wallGeo, darkBaseMat);
  wallMesh.position.y = 0;
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  base.add(wallMesh);

  // Inner raised lip step where the clear resin shell snaps down
  const stepOuter = createRoundedRectShape(size * 0.84, size * 0.84, size * 0.08);
  const stepHole = new THREE.Path();
  const shw = size * 0.34;
  stepHole.moveTo(-shw, -shw);
  stepHole.lineTo(shw, -shw);
  stepHole.lineTo(shw, shw);
  stepHole.lineTo(-shw, shw);
  stepHole.closePath();
  stepOuter.holes.push(stepHole);
  const stepGeo = new THREE.ExtrudeGeometry(stepOuter, {
    depth: baseH * 0.34,
    bevelEnabled: false,
  });
  stepGeo.rotateX(-Math.PI / 2);
  const stepMesh = new THREE.Mesh(stepGeo, darkBaseMat);
  stepMesh.position.y = baseH * 0.78;
  base.add(stepMesh);

  base.add(createRoundedEdgeLoop(size * 0.96, size * 0.96, size * 0.13, 0.002, baseEdgeMat));
  base.add(createRoundedEdgeLoop(size * 0.96, size * 0.96, size * 0.13, baseH * 0.9, baseEdgeMat));

  // Raised central cylindrical Cherry MX stem post (visible BOTH inside top well & below!)
  const stemPostR = size * 0.175;
  const stemPostH = height * 0.68;
  const stemPost = new THREE.Mesh(
    new THREE.CylinderGeometry(stemPostR * 0.94, stemPostR, stemPostH, 28),
    darkBaseMat
  );
  stemPost.position.y = stemPostH * 0.5 - height * 0.08;
  stemPost.castShadow = true;
  base.add(stemPost);

  // Top & Bottom Cross (+) Mount Slots (Cherry MX signature!)
  const recessMat = new THREE.MeshStandardMaterial({
    color: 0x050911,
    roughness: 0.75,
    metalness: 0.1,
  });
  const topCapRing = new THREE.Mesh(
    new THREE.TorusGeometry(stemPostR * 0.78, size * 0.01, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
  );
  topCapRing.rotation.x = Math.PI / 2;
  topCapRing.position.y = stemPostH - height * 0.078;
  base.add(topCapRing);

  for (const sy of [stemPostH - height * 0.076, -height * 0.079]) {
    const bar1 = new THREE.Mesh(
      new THREE.BoxGeometry(stemPostR * 1.18, size * 0.018, stemPostR * 0.32),
      recessMat
    );
    bar1.position.y = sy;
    const bar2 = new THREE.Mesh(
      new THREE.BoxGeometry(stemPostR * 0.32, size * 0.018, stemPostR * 1.18),
      recessMat
    );
    bar2.position.y = sy;
    base.add(bar1, bar2);
  }

  // 2. Exact Embedded Brushed Gold Gear-Crest Core (NO purple octahedron!)
  const core = buildGearCrestCoreGroup(size * 0.33, height * 0.18, goldMat);
  core.position.y = height * 0.56;

  // 3. Rounded-Square Concave Clear Resin Shell (Protective Resin)
  const shell = new THREE.Group();
  const resinColor = tintColor === 0xa855f7 ? 0xd0bcff : tintColor;
  const resinMat = new THREE.MeshPhysicalMaterial({
    color: resinColor,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.54,
    thickness: size * 0.28,
    transmission: isSoftwareGl ? 0 : 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.62,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const shellH = height * 0.96;
  const dishD = height * 0.10;
  const domeGeo = createRoundedDishedShellGeometry(
    size * 0.78,
    size * 0.78,
    size * 0.98,
    size * 0.98,
    shellH,
    size * 0.14,
    size * 0.10,
    dishD
  );
  const domeMesh = new THREE.Mesh(domeGeo, resinMat);
  domeMesh.position.y = height * 0.02;
  domeMesh.renderOrder = 4;
  shell.add(domeMesh);

  // Subtle inner lavender glow skirt around bottom perimeter of resin shell
  const skirtGlowMat = new THREE.MeshStandardMaterial({
    color: resinColor,
    emissive: resinColor,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.22,
    roughness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerSkirt = new THREE.Mesh(
    createRoundedDishedShellGeometry(
      size * 0.70,
      size * 0.70,
      size * 0.90,
      size * 0.90,
      shellH * 0.82,
      size * 0.12,
      size * 0.09,
      dishD * 0.7
    ),
    skirtGlowMat
  );
  innerSkirt.position.y = height * 0.02;
  innerSkirt.renderOrder = 3;
  shell.add(innerSkirt);

  // Crisp smooth rounded perimeter edge highlights (top dished rim + bottom skirt)
  shell.add(
    createRoundedEdgeLoop(
      size * 0.98,
      size * 0.98,
      size * 0.14,
      height * 0.022,
      shellEdgeMat
    )
  );
  shell.add(
    createRoundedEdgeLoop(
      size * 0.753,
      size * 0.753,
      size * 0.095,
      height * 0.02 + shellH,
      shellEdgeMat,
      dishD
    )
  );

  root.add(base, core, shell);
  return { root, shell, core, base };
}

export function buildAura01Model(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): Aura01ModelBundle {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared Procedural Textures
  const brushedMap = track(createBrushedMetalTexture(maxAnisotropy));
  const rgbStripTex = track(createRgbStripTexture(maxAnisotropy));
  const spacebarTex = createSpacebarTextures(maxAnisotropy);
  track(spacebarTex.map);
  track(spacebarTex.emissiveMap);
  const pcbTex = createPcbTexture(maxAnisotropy);
  track(pcbTex.map);
  track(pcbTex.emissiveMap);
  const lidPlateTex = track(
    createSerialPlateTexture(
      'GEAR PRO STORE · AURA-01',
      'LIMITED EDITION · 001 / 100 · WORLDWIDE',
      maxAnisotropy
    )
  );
  const bottomPlateTex = track(
    createSerialPlateTexture(
      'AURA-01 VAULT CHASSIS',
      'SERIAL NO. 001 / 100  ·  CNC 6063 ALUMINUM',
      maxAnisotropy
    )
  );

  // Shared Calibrated PBR Materials (varied roughness & metalness)
  const navyMetalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x16243a,
      metalness: 0.72,
      roughness: 0.36,
      roughnessMap: brushedMap,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
    })
  );

  const darkDeckMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0c1524,
      metalness: 0.45,
      roughness: 0.58,
    })
  );

  const velvetLiningMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0e192d,
      metalness: 0.04,
      roughness: 0.92,
    })
  );

  const brushedGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfb960,
      metalness: 0.95,
      roughness: 0.22,
      roughnessMap: brushedMap,
      anisotropy: 0.72,
      clearcoat: 0.25,
    })
  );

  const keyBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x18253b,
      metalness: 0.08,
      roughness: 0.62,
    })
  );

  const rubberFootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090d14,
      metalness: 0.02,
      roughness: 0.94,
    })
  );

  const rgbEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rgbStripTex,
      emissive: 0xffffff,
      emissiveMap: rgbStripTex,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const switchGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.2,
    })
  );

  const spacebarTopMat = track(
    new THREE.MeshStandardMaterial({
      map: spacebarTex.map,
      emissive: 0xffffff,
      emissiveMap: spacebarTex.emissiveMap,
      emissiveIntensity: 1.15,
      roughness: 0.48,
      metalness: 0.15,
    })
  );

  // =========================================================================
  // 1. FULL KEYBOARD + HINGED COLLECTOR VAULT CASE (1 unit = 100mm)
  // =========================================================================
  const CASE_W = 3.10; // 310mm
  const CASE_D = 1.25; // 125mm
  const BASE_H = 0.28; // base shell height (~35mm incl. deck/feet)
  const LID_H = 0.22; // sleek vault lid depth

  const keyboardRoot = new THREE.Group();

  // Lower Vault Chassis
  const chassisShape = createRoundedRectShape(CASE_W, CASE_D, 0.08);
  const chassisGeo = track(
    new THREE.ExtrudeGeometry(chassisShape, {
      depth: BASE_H - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    })
  );
  chassisGeo.rotateX(Math.PI / 2);
  const chassisMesh = new THREE.Mesh(chassisGeo, navyMetalMat);
  chassisMesh.position.y = BASE_H + 0.02;
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  keyboardRoot.add(chassisMesh);

  // Recessed interior switch well border
  const innerRimW = CASE_W - 0.16;
  const innerRimD = CASE_D - 0.14;
  const innerWell = new THREE.Mesh(
    track(new THREE.BoxGeometry(innerRimW, 0.03, innerRimD)),
    darkDeckMat
  );
  innerWell.position.y = BASE_H + 0.032;
  innerWell.receiveShadow = true;
  keyboardRoot.add(innerWell);

  // Brushed Gold Perimeter Trim Rails (Top & Bottom Chamfers matching Blueprint)
  const createGoldPerimeter = (w: number, d: number, yPos: number, thickness = 0.016) => {
    const grp = new THREE.Group();
    const front = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, thickness), brushedGoldMat);
    front.position.set(0, yPos, d / 2);
    const back = front.clone();
    back.position.z = -d / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(thickness, thickness, d), brushedGoldMat);
    left.position.set(-w / 2, yPos, 0);
    const right = left.clone();
    right.position.x = w / 2;
    grp.add(front, back, left, right);
    return grp;
  };
  keyboardRoot.add(createGoldPerimeter(CASE_W + 0.048, CASE_D + 0.048, BASE_H + 0.026, 0.018));
  keyboardRoot.add(createGoldPerimeter(CASE_W + 0.05, CASE_D + 0.05, 0.06, 0.016));
  keyboardRoot.add(createGoldPerimeter(innerRimW + 0.02, innerRimD + 0.02, BASE_H + 0.046, 0.012));

  // Side vertical gold accent ribs matching Rear/Front/Side blueprints
  for (const xFrac of [-0.47, -0.34, 0.34, 0.47]) {
    const ribF = new THREE.Mesh(new THREE.BoxGeometry(0.014, BASE_H - 0.04, 0.018), brushedGoldMat);
    ribF.position.set(CASE_W * xFrac, BASE_H * 0.55, CASE_D / 2 + 0.026);
    const ribB = ribF.clone();
    ribB.position.z = -(CASE_D / 2 + 0.026);
    keyboardRoot.add(ribF, ribB);
  }

  // Front Luminous RGB Light Strip (left & right split + gold center badge)
  const frontStripL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.028, 0.018), rgbEmissiveMat);
  frontStripL.position.set(-0.98, 0.145, CASE_D / 2 + 0.028);
  const frontStripR = frontStripL.clone();
  frontStripR.position.x = 0.98;
  const frontCenterGold = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.036, 0.022), brushedGoldMat);
  frontCenterGold.position.set(0, 0.145, CASE_D / 2 + 0.028);
  keyboardRoot.add(frontStripL, frontStripR, frontCenterGold);

  // Side recessed gold trim bands
  for (const side of [-1, 1]) {
    const sideAccent = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.65), rgbEmissiveMat);
    sideAccent.position.set(side * (CASE_W / 2 + 0.026), 0.145, 0);
    keyboardRoot.add(sideAccent);
  }

  // Underside detail: 4 rubber feet + engraved limited serial plate + instanced hex screws
  const feetCoords: [number, number][] = [
    [-1.28, -0.45],
    [1.28, -0.45],
    [-1.28, 0.45],
    [1.28, 0.45],
  ];
  feetCoords.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.028, 20), rubberFootMat);
    foot.position.set(fx, 0.014, fz);
    keyboardRoot.add(foot);
  });

  const bottomPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.44),
    track(
      new THREE.MeshStandardMaterial({
        map: bottomPlateTex,
        metalness: 0.65,
        roughness: 0.34,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    )
  );
  bottomPlate.rotation.x = Math.PI / 2;
  bottomPlate.position.set(0, 0.012, 0);
  keyboardRoot.add(bottomPlate);

  // 8 Bottom case screws (InstancedMesh)
  const screwGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 6));
  const screwMesh = new THREE.InstancedMesh(screwGeo, brushedGoldMat, 8);
  const dummy = new THREE.Object3D();
  const screwPos: [number, number][] = [
    [-1.42, -0.52], [-0.48, -0.52], [0.48, -0.52], [1.42, -0.52],
    [-1.42, 0.52], [-0.48, 0.52], [0.48, 0.52], [1.42, 0.52],
  ];
  screwPos.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.015, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    screwMesh.setMatrixAt(i, dummy.matrix);
  });
  screwMesh.instanceMatrix.needsUpdate = true;
  screwMesh.computeBoundingSphere();
  keyboardRoot.add(screwMesh);

  // Precision Rear Heavy-Duty Brass/Gold Hinges (matching Rear Elevation blueprint)
  const hingeY = BASE_H + 0.025;
  const hingeZ = -CASE_D / 2 - 0.032;
  for (const hx of [-0.95, 0.95]) {
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(hx, hingeY, hingeZ);

    const lowerLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.022), brushedGoldMat);
    lowerLeaf.position.set(0, -0.07, 0);
    const upperLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.13, 0.022), brushedGoldMat);
    upperLeaf.position.set(0, 0.065, 0);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.34, 18),
      brushedGoldMat
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0, 0, -0.012);

    // 4 Rivets per hinge plate
    for (const rx of [-0.095, 0.095]) {
      for (const ry of [-0.105, -0.035, 0.035, 0.10]) {
        const rivet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.018, 12),
          darkDeckMat
        );
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(rx, ry, -0.012);
        hingeGroup.add(rivet);
      }
    }

    hingeGroup.add(lowerLeaf, upperLeaf, barrel);
    keyboardRoot.add(hingeGroup);
  }

  // Articulated Upper Clamshell Lid (rotates from 0° closed to 95° open!)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, BASE_H + 0.03, -CASE_D / 2 - 0.022);
  keyboardRoot.add(lidPivot);

  const lidShape = createRoundedRectShape(CASE_W, CASE_D, 0.08);
  const lidGeo = track(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: LID_H - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    })
  );
  lidGeo.rotateX(Math.PI / 2);

  const lidShell = new THREE.Mesh(lidGeo, navyMetalMat);
  lidShell.position.set(0, LID_H, CASE_D / 2 + 0.022);
  lidShell.castShadow = true;
  lidShell.receiveShadow = true;
  lidPivot.add(lidShell);

  // Lid exterior brushed gold perimeter & vertical ribs
  const lidTrimOuter = createGoldPerimeter(CASE_W + 0.048, CASE_D + 0.048, LID_H, 0.016);
  lidTrimOuter.position.z = CASE_D / 2 + 0.022;
  lidPivot.add(lidTrimOuter);

  const lidTrimLower = createGoldPerimeter(CASE_W + 0.048, CASE_D + 0.048, 0.04, 0.016);
  lidTrimLower.position.z = CASE_D / 2 + 0.022;
  lidPivot.add(lidTrimLower);

  // Lid exterior gold center badge plate
  const lidBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.44),
    track(
      new THREE.MeshStandardMaterial({
        map: lidPlateTex,
        metalness: 0.65,
        roughness: 0.34,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    )
  );
  lidBadge.rotation.set(-Math.PI / 2, 0, Math.PI);
  lidBadge.position.set(0, LID_H + 0.028, CASE_D / 2 + 0.022);
  lidPivot.add(lidBadge);

  // Lid front-edge glowing RGB strips (visible in Top View & Front View!)
  const lidRgbL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.024, 0.018), rgbEmissiveMat);
  lidRgbL.position.set(-0.98, LID_H * 0.56, CASE_D + 0.05);
  const lidRgbR = lidRgbL.clone();
  lidRgbR.position.x = 0.98;
  const lidCenterBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, 0.02), brushedGoldMat);
  lidCenterBar.position.set(0, LID_H * 0.56, CASE_D + 0.05);
  lidPivot.add(lidRgbL, lidRgbR, lidCenterBar);

  // Lid Exterior Gold Vertical Structural Ribs
  for (const xFrac of [-0.47, -0.34, 0.34, 0.47]) {
    const ribTop = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, CASE_D + 0.02), brushedGoldMat);
    ribTop.position.set(CASE_W * xFrac, LID_H + 0.025, CASE_D / 2 + 0.022);
    lidPivot.add(ribTop);
  }

  // Interior Lid Showcase Velvet Cradle holding 3 Mini Artisan Keycaps (Isometric blueprint!)
  const lidLining = new THREE.Mesh(
    new THREE.BoxGeometry(CASE_W - 0.16, 0.02, CASE_D - 0.14),
    velvetLiningMat
  );
  lidLining.position.set(0, 0.015, CASE_D / 2 + 0.022);
  lidPivot.add(lidLining);

  const showcaseTints = [0x00e5ff, 0xd946ef, 0xd6b45a];
  showcaseTints.forEach((tint, idx) => {
    const pedestalX = (idx - 1) * 0.58;
    const pedestalZ = CASE_D * 0.52;
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.21, 0.026, 24),
      brushedGoldMat
    );
    stand.position.set(pedestalX, -0.004, pedestalZ);
    lidPivot.add(stand);

    const showcaseCap = buildArtisanKeycapAssembly(
      0.22,
      0.13,
      tint,
      isSoftwareGl,
      brushedGoldMat,
      darkDeckMat
    );
    showcaseCap.root.rotation.x = Math.PI;
    showcaseCap.root.position.set(pedestalX, -0.02, pedestalZ);
    lidPivot.add(showcaseCap.root);
  });

  // =========================================================================
  // 2. PCB & ILLUMINATED SWITCH LAYER (Revealed on Exploded View)
  // =========================================================================
  const pcbLayer = new THREE.Group();
  pcbLayer.position.y = BASE_H + 0.05;
  keyboardRoot.add(pcbLayer);

  const pcbPlate = new THREE.Mesh(
    new THREE.BoxGeometry(innerRimW - 0.04, 0.026, innerRimD - 0.04),
    track(
      new THREE.MeshStandardMaterial({
        map: pcbTex.map,
        emissive: 0xffffff,
        emissiveMap: pcbTex.emissiveMap,
        emissiveIntensity: 0.72,
        metalness: 0.55,
        roughness: 0.32,
      })
    )
  );
  pcbLayer.add(pcbPlate);

  // Brass switch plate frame
  const switchFrame = createGoldPerimeter(innerRimW - 0.02, innerRimD - 0.02, 0.018, 0.012);
  pcbLayer.add(switchFrame);

  // Instanced RGB Switches
  const totalSwitches = ROW_LAYOUT.reduce((sum, row) => sum + row.length, 0);
  const swGeo = track(new THREE.BoxGeometry(0.125, 0.052, 0.125));
  const swInstances = new THREE.InstancedMesh(swGeo, switchGlowMat, totalSwitches);
  const stemGeo = track(new THREE.BoxGeometry(0.05, 0.032, 0.05));
  const stemInstances = new THREE.InstancedMesh(stemGeo, brushedGoldMat, totalSwitches);

  const UNIT = 0.172;
  const GAP = 0.014;
  const ROW_START_Z = -0.45;
  const ROW_STEP_Z = 0.176;
  const TOTAL_U = 16;
  const START_X = -(TOTAL_U * UNIT) / 2;

  let swIdx = 0;
  const swColor = new THREE.Color();

  // =========================================================================
  // 3. COMPLETE SCULPTED KEYCAP ARRAY (R1–R5 OEM/Cherry profile)
  // =========================================================================
  const keycapsLayer = new THREE.Group();
  keycapsLayer.position.y = BASE_H + 0.095;
  keyboardRoot.add(keycapsLayer);

  const artisanEscLayer = new THREE.Group();
  artisanEscLayer.position.y = BASE_H + 0.095;
  keyboardRoot.add(artisanEscLayer);

  const spacebarLayer = new THREE.Group();
  spacebarLayer.position.y = BASE_H + 0.095;
  keyboardRoot.add(spacebarLayer);

  // OEM / Cherry sculpted row heights & slopes (matching Side Elevation!)
  const rowHeights = [0.118, 0.112, 0.098, 0.092, 0.096, 0.102];
  const rowTilts = [0.09, 0.07, 0.02, -0.02, -0.05, -0.03];

  ROW_LAYOUT.forEach((row, rIdx) => {
    let cursorU = 0;
    const zPos = ROW_START_Z + rIdx * ROW_STEP_Z;
    const h = rowHeights[rIdx];
    const tilt = rowTilts[rIdx];

    row.forEach((key) => {
      const centerU = cursorU + key.w / 2;
      const xPos = START_X + centerU * UNIT;
      cursorU += key.w;

      // Place switch instance on PCB layer
      dummy.position.set(xPos, 0.036, zPos);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      swInstances.setMatrixAt(swIdx, dummy.matrix);

      // Gradient cyan -> purple -> magenta RGB across keyboard width
      const t = (xPos + 1.4) / 2.8;
      swColor.setHSL(0.54 + t * 0.30, 0.95, 0.6);
      swInstances.setColorAt(swIdx, swColor);

      dummy.position.set(xPos, 0.072, zPos);
      dummy.updateMatrix();
      stemInstances.setMatrixAt(swIdx, dummy.matrix);
      swIdx++;

      const capW = key.w * UNIT - GAP;
      const capD = UNIT - GAP;

      if (key.isArtisan) {
        const escCap = buildArtisanKeycapAssembly(
          capW,
          h * 1.15,
          0xa855f7,
          isSoftwareGl,
          brushedGoldMat,
          darkDeckMat
        );
        escCap.root.position.set(xPos, 0.008, zPos);
        escCap.root.rotation.x = tilt;
        artisanEscLayer.add(escCap.root);
        return;
      }

      if (key.isSpacebar) {
        const sbGroup = new THREE.Group();
        sbGroup.position.set(xPos, 0.002, zPos);
        sbGroup.rotation.x = tilt;

        const sbGeo = track(
          createSculptedKeycapGeometry(capW * 0.96, capD * 0.78, capW, capD, h * 0.94)
        );
        const sbMesh = new THREE.Mesh(sbGeo, keyBodyMat);
        sbMesh.castShadow = true;
        sbMesh.receiveShadow = true;
        sbGroup.add(sbMesh);

        // Top glowing Cyber Circuit surface
        const sbTop = new THREE.Mesh(
          new THREE.PlaneGeometry(capW * 0.95, capD * 0.77),
          spacebarTopMat
        );
        sbTop.rotation.x = -Math.PI / 2;
        sbTop.position.y = h * 0.942;
        sbGroup.add(sbTop);

        // Underside 3 mounts (center MX + 2x 12mm off-center stabilizer mounts)
        for (const offset of [-0.36, 0, 0.36]) {
          const mount = createCrossStemGroup(0.03, 0.042, darkDeckMat);
          mount.position.set(offset, -0.025, 0);
          sbGroup.add(mount);
        }

        spacebarLayer.add(sbGroup);
        return;
      }

      // Standard sculpted keycap with crisp legend decal
      const kGroup = new THREE.Group();
      kGroup.position.set(xPos, 0.002, zPos);
      kGroup.rotation.x = tilt;

      const kGeo = track(
        createSculptedKeycapGeometry(capW * 0.78, capD * 0.74, capW, capD, h)
      );
      const kMesh = new THREE.Mesh(kGeo, keyBodyMat);
      kMesh.castShadow = true;
      kMesh.receiveShadow = true;
      kGroup.add(kMesh);

      const tex = track(
        createKeycapLegendTexture(key.label, key.sub, maxAnisotropy, key.accent ?? '#00E5FF')
      );
      const legendPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(capW * 0.76, capD * 0.72),
        track(
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.56,
            metalness: 0.05,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      legendPlane.rotation.x = -Math.PI / 2;
      legendPlane.position.y = h + 0.001;
      kGroup.add(legendPlane);

      keycapsLayer.add(kGroup);
    });
  });

  swInstances.instanceMatrix.needsUpdate = true;
  if (swInstances.instanceColor) swInstances.instanceColor.needsUpdate = true;
  swInstances.computeBoundingSphere();
  stemInstances.instanceMatrix.needsUpdate = true;
  stemInstances.computeBoundingSphere();
  pcbLayer.add(swInstances, stemInstances);

  // =========================================================================
  // 4. HERO STANDALONE 360° ARTISAN KEYCAP MODEL (18mm × 18mm × 10mm)
  // =========================================================================
  const artisanHeroRoot = new THREE.Group();
  artisanHeroRoot.position.y = 0.28;
  // True 18mm × 18mm × 10mm proportions (height/width ≈ 0.556)
  const heroArtisan = buildArtisanKeycapAssembly(
    1.80,
    1.00,
    0xa855f7,
    isSoftwareGl,
    brushedGoldMat,
    navyMetalMat
  );
  // Subtle blueprint floating pedestal ring below the hero keycap
  const artisanPedestal = new THREE.Group();
  const heroBasePedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.25, 0.08, 48),
    darkDeckMat
  );
  heroBasePedestal.position.y = -0.26;
  heroBasePedestal.receiveShadow = true;
  const heroBaseGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.018, 12, 64),
    brushedGoldMat
  );
  heroBaseGoldRing.rotation.x = Math.PI / 2;
  heroBaseGoldRing.position.y = -0.22;
  artisanPedestal.add(heroBasePedestal, heroBaseGoldRing);

  artisanHeroRoot.add(artisanPedestal, heroArtisan.root);

  // =========================================================================
  // 5. HERO STANDALONE 6.25u CYBER CIRCUIT SPACEBAR MODEL
  // =========================================================================
  const spacebarHeroRoot = new THREE.Group();
  spacebarHeroRoot.position.y = 0.38;

  const sbW = 3.25;
  const sbD = 0.62;
  const sbH = 0.34;

  const heroSpacebarTop = new THREE.Group();
  const heroSbGeo = track(
    createSculptedKeycapGeometry(sbW * 0.96, sbD * 0.78, sbW, sbD, sbH)
  );
  const heroSbMesh = new THREE.Mesh(heroSbGeo, keyBodyMat);
  heroSbMesh.castShadow = true;
  heroSbMesh.receiveShadow = true;
  heroSpacebarTop.add(heroSbMesh);

  const heroSbTopFace = new THREE.Mesh(
    new THREE.PlaneGeometry(sbW * 0.955, sbD * 0.775),
    spacebarTopMat
  );
  heroSbTopFace.rotation.x = -Math.PI / 2;
  heroSbTopFace.position.y = sbH + 0.002;
  heroSpacebarTop.add(heroSbTopFace);

  // Gold edge bevel frame on hero spacebar
  const sbGoldFront = new THREE.Mesh(
    new THREE.BoxGeometry(sbW, 0.016, 0.016),
    brushedGoldMat
  );
  sbGoldFront.position.set(0, 0.012, sbD / 2);
  const sbGoldBack = sbGoldFront.clone();
  sbGoldBack.position.z = -sbD / 2;
  heroSpacebarTop.add(sbGoldFront, sbGoldBack);

  // Underside tray + 3 detailed Cherry MX / Stabilizer mounts (center + 2x 12mm off-center!)
  const heroSpacebarMounts = new THREE.Group();
  const mountPlate = new THREE.Mesh(
    new THREE.BoxGeometry(sbW * 0.92, 0.04, sbD * 0.86),
    darkDeckMat
  );
  mountPlate.position.y = -0.04;
  heroSpacebarMounts.add(mountPlate);

  const mountPositions = [-0.95, 0, 0.95];
  mountPositions.forEach((mx) => {
    const stem = createCrossStemGroup(0.11, 0.19, brushedGoldMat);
    stem.position.set(mx, -0.23, 0);
    heroSpacebarMounts.add(stem);
  });
  // Connecting gold stabilizer bar hint
  const stabBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.025, 0.025), brushedGoldMat);
  stabBar.position.set(0, -0.18, 0.12);
  heroSpacebarMounts.add(stabBar);

  // Inner technical rib dividers matching underside blueprint drawing
  for (const rx of [-1.25, -0.45, 0.45, 1.25]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, sbD * 0.72), brushedGoldMat);
    rib.position.set(rx, -0.10, 0);
    heroSpacebarMounts.add(rib);
  }

  spacebarHeroRoot.add(heroSpacebarTop, heroSpacebarMounts);

  // Initial open lid at 95 degrees matching blueprint Side Elevation!
  lidPivot.rotation.x = THREE.MathUtils.degToRad(-95);

  const setRgbMode = (mode: RgbMode) => {
    if (mode === 'cyber') {
      rgbEmissiveMat.emissive.setHex(0xffffff);
      rgbEmissiveMat.emissiveIntensity = 1.4;
      spacebarTopMat.emissive.setHex(0xffffff);
      spacebarTopMat.emissiveIntensity = 1.15;
      switchGlowMat.emissive.setHex(0x00e5ff);
      switchGlowMat.emissiveIntensity = 0.85;
    } else if (mode === 'gold') {
      rgbEmissiveMat.emissive.setHex(0xfbbf24);
      rgbEmissiveMat.emissiveIntensity = 1.1;
      spacebarTopMat.emissive.setHex(0xd6b45a);
      spacebarTopMat.emissiveIntensity = 0.85;
      switchGlowMat.emissive.setHex(0xd6b45a);
      switchGlowMat.emissiveIntensity = 0.75;
    } else {
      rgbEmissiveMat.emissiveIntensity = 0.08;
      spacebarTopMat.emissiveIntensity = 0.1;
      switchGlowMat.emissiveIntensity = 0.04;
    }
  };

  let currentRgbMode: RgbMode = 'cyber';
  const wrappedSetRgbMode = (mode: RgbMode) => {
    currentRgbMode = mode;
    setRgbMode(mode);
  };

  const updatePulse = (elapsed: number) => {
    if (currentRgbMode === 'off') return;
    const breath = 0.92 + Math.sin(elapsed * 2.1) * 0.14;
    rgbEmissiveMat.emissiveIntensity = (currentRgbMode === 'cyber' ? 1.38 : 1.05) * breath;
  };

  return {
    keyboardRoot,
    artisanHeroRoot,
    spacebarHeroRoot,
    lidPivot,
    pcbLayer,
    keycapsLayer,
    artisanEscLayer,
    spacebarLayer,
    heroResinShell: heroArtisan.shell,
    heroGearCore: heroArtisan.core,
    heroBaseStem: heroArtisan.base,
    artisanPedestal,
    heroSpacebarTop,
    heroSpacebarMounts,
    setRgbMode: wrappedSetRgbMode,
    updatePulse,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
