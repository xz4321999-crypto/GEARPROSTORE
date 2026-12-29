import * as THREE from 'three';

function createCanvas(
  width: number,
  height: number
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function drawGearIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  lineWidth = 3
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  const teeth = 8;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const p1 = a0 + step * 0.12;
    const p2 = a0 + step * 0.22;
    const p3 = a0 + step * 0.56;
    const p4 = a0 + step * 0.66;
    if (i === 0) ctx.moveTo(Math.cos(p1) * innerR, Math.sin(p1) * innerR);
    else ctx.lineTo(Math.cos(p1) * innerR, Math.sin(p1) * innerR);
    ctx.lineTo(Math.cos(p2) * outerR, Math.sin(p2) * outerR);
    ctx.lineTo(Math.cos(p3) * outerR, Math.sin(p3) * outerR);
    ctx.lineTo(Math.cos(p4) * innerR, Math.sin(p4) * innerR);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates double-sleeved Techflex PET black diamond mesh over Midnight Navy paracord
 * with subtle neon cyan/magenta reflective tracer shimmer peeking through.
 */
export function createTechflexCableTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const S = 256;
  const [albedo, aCtx] = createCanvas(S, S);
  const [bump, bCtx] = createCanvas(S, S);
  const [em, eCtx] = createCanvas(S, S);

  // Inner midnight navy paracord base
  aCtx.fillStyle = '#0F1C30';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, S, S);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, S, S);

  // Subtle neon cyan / magenta tracer specks on inner paracord visible inside mesh openings
  const tracerCoords = [
    [22, 34, '#00E5FF'],
    [76, 92, '#D946EF'],
    [136, 48, '#38BDF8'],
    [194, 118, '#EC4899'],
    [48, 176, '#D946EF'],
    [118, 214, '#00E5FF'],
    [172, 186, '#38BDF8'],
    [228, 232, '#D946EF'],
    [88, 146, '#00E5FF'],
    [206, 60, '#EC4899'],
    [26, 128, '#38BDF8'],
    [148, 134, '#D946EF'],
  ] as const;

  tracerCoords.forEach(([x, y, col]) => {
    aCtx.fillStyle = col;
    aCtx.beginPath();
    aCtx.ellipse(x, y, 16, 7, 0.78, 0, Math.PI * 2);
    aCtx.fill();

    eCtx.fillStyle = col;
    eCtx.beginPath();
    eCtx.ellipse(x, y, 14, 6, 0.78, 0, Math.PI * 2);
    eCtx.fill();
  });

  // Crisp matte black Techflex PET double-mesh diagonal weave crisscrossing over the paracord
  const drawStrand = (ctx: CanvasRenderingContext2D, color: string, width: number, dir: 1 | -1) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let i = -S; i < S * 2; i += 24) {
      ctx.beginPath();
      if (dir === 1) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i + S, S);
      } else {
        ctx.moveTo(i + S, 0);
        ctx.lineTo(i, S);
      }
      ctx.stroke();
    }
  };

  drawStrand(aCtx, '#11161F', 11, 1);
  drawStrand(aCtx, '#1F2836', 4, 1);
  drawStrand(aCtx, '#0D1118', 11, -1);
  drawStrand(aCtx, '#243041', 4, -1);

  drawStrand(bCtx, '#D8D8D8', 10, 1);
  drawStrand(bCtx, '#E8E8E8', 10, -1);

  // Mask emissive lightly under dark PET strands so shimmer reads authentically beneath mesh
  drawStrand(eCtx, 'rgba(0,0,0,0.88)', 11, 1);
  drawStrand(eCtx, 'rgba(0,0,0,0.88)', 11, -1);

  const map = finalizeTexture(albedo, maxAnisotropy, true);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = finalizeTexture(bump, maxAnisotropy, false);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = finalizeTexture(em, maxAnisotropy, true);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap, emissiveMap };
}

/**
 * Inner Layer 2 Midnight Navy paracord with brighter cyan/magenta reflective tracer fibers
 */
export function createParacordTracerTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 256;
  const [albedo, aCtx] = createCanvas(S, S);
  const [bump, bCtx] = createCanvas(S, S);

  aCtx.fillStyle = '#14243B';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#686868';
  bCtx.fillRect(0, 0, S, S);

  for (let i = -S; i < S * 2; i += 20) {
    aCtx.strokeStyle = i % 60 === 0 ? '#00E5FF' : i % 40 === 0 ? '#D946EF' : '#1E3557';
    aCtx.lineWidth = i % 40 === 0 ? 5 : 8;
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + S, S);
    aCtx.stroke();

    aCtx.strokeStyle = '#122238';
    aCtx.lineWidth = 6;
    aCtx.beginPath();
    aCtx.moveTo(i + S, 0);
    aCtx.lineTo(i, S);
    aCtx.stroke();

    bCtx.strokeStyle = '#CFCFCF';
    bCtx.lineWidth = 6;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + S, S);
    bCtx.moveTo(i + S, 0);
    bCtx.lineTo(i, S);
    bCtx.stroke();
  }

  const map = finalizeTexture(albedo, maxAnisotropy, true);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);

  const bumpMap = finalizeTexture(bump, maxAnisotropy, false);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 2);

  return { map, bumpMap };
}

/**
 * Generates crisp diamond knurling bump texture for the GX16 gold locking collar
 */
export function createKnurledGoldBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  ctx.fillStyle = '#303030';
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#EFEFEF';
  ctx.lineWidth = 5;
  for (let i = -S; i < S * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.moveTo(i + S, 0);
    ctx.lineTo(i, S);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas, maxAnisotropy, false);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

/**
 * Generates laser-etched GEAR PRO logo on brushed #D6B45A metallic gold surface
 */
export function createLaserEtchedGoldTexture(
  label: string,
  showGear: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const [canvas, ctx] = createCanvas(W, H);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#E8CB78');
  grad.addColorStop(0.5, '#D6B45A');
  grad.addColorStop(1, '#B38E39');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal brushed streaks
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, W, 1);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#241C0A';

  if (showGear) {
    drawGearIcon(ctx, W / 2, H * 0.36, 44, 31, '#241C0A', 6);
    ctx.font = '800 44px "Outfit", sans-serif';
    ctx.fillText(label, W / 2, H * 0.72);
  } else {
    ctx.font = '800 54px "Outfit", sans-serif';
    ctx.fillText(label, W / 2, H / 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates matte dark collector tin box lid art matching blueprint bottom-center panel.
 */
export function createCollectorTinLidTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 640;
  const [canvas, ctx] = createCanvas(W, H);

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#141B26');
  bg.addColorStop(0.5, '#1D2634');
  bg.addColorStop(1, '#0F151E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer double gold frame
  ctx.strokeStyle = '#D6B45A';
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, W - 64, H - 64);
  ctx.strokeStyle = 'rgba(214, 180, 90, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, W - 100, H - 100);

  // Gear emblem
  drawGearIcon(ctx, W / 2, 188, 62, 44, '#D6B45A', 7);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E5C76F';
  ctx.font = '800 40px "Outfit", sans-serif';
  ctx.fillText('GEAR PRO', W / 2, 294);

  ctx.fillStyle = '#F5DE96';
  ctx.font = '900 84px "Outfit", sans-serif';
  ctx.fillText('GOLD-CORE', W / 2, 392);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText('CUSTOM COILED AVIATOR CABLE', W / 2, 468);

  // Gold lines flanking LIMITED EDITION
  ctx.strokeStyle = '#D6B45A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(180, 526);
  ctx.lineTo(350, 526);
  ctx.moveTo(W - 350, 526);
  ctx.lineTo(W - 180, 526);
  ctx.stroke();

  ctx.fillStyle = '#D6B45A';
  ctx.font = '700 26px "Outfit", sans-serif';
  ctx.fillText('LIMITED EDITION', W / 2, 528);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates Certificate of Authenticity card (No. 01/80)
 */
export function createCertificateCardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const [canvas, ctx] = createCanvas(W, H);

  ctx.fillStyle = '#121923';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#D6B45A';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E5C76F';
  ctx.font = '700 22px "Outfit", sans-serif';
  ctx.fillText('GEAR PRO STORE', W / 2, 58);

  ctx.fillStyle = '#F5DE96';
  ctx.font = '800 30px "Outfit", sans-serif';
  ctx.fillText('Certificate of Authenticity', W / 2, 108);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('GOLD-CORE COILED AVIATOR', W / 2, 152);
  ctx.fillText('4-PIN GX16 · 24AWG COPPER', W / 2, 182);

  // Number box
  ctx.fillStyle = '#090F17';
  ctx.fillRect(146, 212, 220, 62);
  ctx.strokeStyle = '#D6B45A';
  ctx.lineWidth = 3;
  ctx.strokeRect(146, 212, 220, 62);

  ctx.fillStyle = '#F5DE96';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.fillText('No. 01 / 80', W / 2, 254);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates crinkled aluminum foil shielding texture for cable cross-section Layer 1
 */
export function createFoilShieldTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 256;
  const [albedo, aCtx] = createCanvas(S, S);
  const [bump, bCtx] = createCanvas(S, S);

  aCtx.fillStyle = '#CBD5E1';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 6 + Math.random() * 18;
    const bright = 140 + Math.floor(Math.random() * 100);
    aCtx.fillStyle = `rgba(${bright},${bright},${bright + 5},0.35)`;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + r, y + r * 0.4);
    aCtx.lineTo(x + r * 0.3, y + r);
    aCtx.closePath();
    aCtx.fill();

    const bv = 60 + Math.floor(Math.random() * 160);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + r, y + r * 0.4);
    bCtx.lineTo(x + r * 0.3, y + r);
    bCtx.closePath();
    bCtx.fill();
  }

  return {
    map: finalizeTexture(albedo, maxAnisotropy, true),
    bumpMap: finalizeTexture(bump, maxAnisotropy, false),
  };
}
