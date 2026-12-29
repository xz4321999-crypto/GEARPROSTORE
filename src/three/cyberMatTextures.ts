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

/**
 * Draws a crisp 8-tooth gear crest emblem used on the debossed stamp and bottom rubber pattern.
 */
function drawGearIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  lineWidth = 2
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

  // Inner ring & center hub
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates top micro-weave fabric surface (1800x800 matches true 900x400mm 2.25:1 aspect ratio)
 * featuring gold frame border, left & right cyber-circuit traces, IC chips, clean center zone,
 * and bottom-right debossed Gear-Crest / GEAR PRO STORE badge.
 */
export function createCyberMatTopTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 1800;
  const H = 800;
  const [albedoCanvas, aCtx] = createCanvas(W, H);
  const [emCanvas, eCtx] = createCanvas(W, H);
  const [bumpCanvas, bCtx] = createCanvas(W, H);

  // Deep Midnight Navy base gradient
  const bg = aCtx.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.5, W * 0.6);
  bg.addColorStop(0, '#14243B');
  bg.addColorStop(0.58, '#0D192B');
  bg.addColorStop(1, '#081220');
  aCtx.fillStyle = bg;
  aCtx.fillRect(0, 0, W, H);

  // Subtle micro-weave diagonal fabric texture on albedo & bump
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);

  aCtx.save();
  bCtx.save();
  for (let y = 0; y < H; y += 4) {
    aCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.05)';
    aCtx.fillRect(0, y, W, 2);
    bCtx.fillStyle = y % 8 === 0 ? '#939393' : '#6c6c6c';
    bCtx.fillRect(0, y, W, 2);
  }
  for (let x = 0; x < W; x += 6) {
    aCtx.fillStyle = x % 12 === 0 ? 'rgba(56,189,248,0.014)' : 'rgba(0,0,0,0.025)';
    aCtx.fillRect(x, 0, 2, H);
    bCtx.fillStyle = x % 12 === 0 ? '#8c8c8c' : '#747474';
    bCtx.fillRect(x, 0, 2, H);
  }
  aCtx.restore();
  bCtx.restore();

  // Emissive black base
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  // Helper to draw rounded rectangle path
  const roundedRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Outer fine gold border frame
  const drawFrame = (ctx: CanvasRenderingContext2D, color: string, width: number, inset: number, rad: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    roundedRect(ctx, inset, inset, W - inset * 2, H - inset * 2, rad);
    ctx.stroke();
    ctx.restore();
  };

  drawFrame(aCtx, 'rgba(214, 180, 90, 0.85)', 4, 28, 30);
  drawFrame(aCtx, 'rgba(56, 189, 248, 0.35)', 2, 42, 24);
  drawFrame(eCtx, 'rgba(130, 102, 34, 0.55)', 3, 28, 30);

  // Bold beveled gold architectural frame lines (matching top/bottom center cutout in blueprint)
  const drawGoldAccentRails = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Top armor line
    ctx.beginPath();
    ctx.moveTo(76, 120);
    ctx.lineTo(360, 120);
    ctx.lineTo(430, 56);
    ctx.lineTo(1370, 56);
    ctx.lineTo(1440, 120);
    ctx.lineTo(1724, 120);
    ctx.stroke();
    // Bottom armor line
    ctx.beginPath();
    ctx.moveTo(76, H - 120);
    ctx.lineTo(360, H - 120);
    ctx.lineTo(430, H - 56);
    ctx.lineTo(1340, H - 56);
    ctx.lineTo(1420, H - 124);
    ctx.lineTo(1420, H - 200);
    ctx.stroke();
    // Short inner gold bars left & right
    ctx.beginPath();
    ctx.moveTo(72, 275);
    ctx.lineTo(72, 525);
    ctx.moveTo(W - 72, 250);
    ctx.lineTo(W - 72, 525);
    ctx.stroke();
    ctx.restore();
  };

  drawGoldAccentRails(aCtx, '#D6B45A', 4.5);
  drawGoldAccentRails(eCtx, '#6E551C', 3.5);

  // Circuit trace paths helper
  const drawTraces = (
    ctx: CanvasRenderingContext2D,
    cyan: string,
    gold: string,
    glow: boolean
  ) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (glow) {
      ctx.shadowColor = '#00E5FF';
      ctx.shadowBlur = 10;
    }

    const leftCyanPaths: number[][][] = [
      [[48, 210], [185, 210], [235, 260], [450, 260]],
      [[48, 240], [160, 240], [200, 285], [380, 285]],
      [[64, 345], [220, 345], [270, 395], [460, 395]],
      [[48, 415], [140, 415], [180, 455], [350, 455]],
      [[48, 495], [190, 495], [250, 445], [430, 445]],
      [[48, 560], [210, 560], [280, 505], [465, 505]],
      [[75, 620], [240, 620], [310, 560], [500, 560]],
      [[125, 685], [290, 685], [360, 625], [535, 625]],
      [[120, 155], [290, 155], [345, 200], [490, 200]],
      [[265, 100], [320, 145], [465, 145]],
    ];

    const rightCyanPaths: number[][][] = [
      [[W - 48, 175], [W - 180, 175], [W - 240, 230], [W - 470, 230]],
      [[W - 48, 225], [W - 220, 225], [W - 280, 280], [W - 510, 280]],
      [[W - 64, 315], [W - 250, 315], [W - 300, 365], [W - 470, 365]],
      [[W - 48, 395], [W - 180, 395], [W - 230, 435], [W - 420, 435]],
      [[W - 48, 455], [W - 190, 455], [W - 245, 500], [W - 460, 500]],
      [[W - 64, 525], [W - 250, 525], [W - 320, 575], [W - 520, 575]],
      [[W - 95, 595], [W - 270, 595], [W - 340, 635], [W - 545, 635]],
      [[W - 360, 68], [W - 420, 128], [W - 540, 128]],
    ];

    const drawSet = (paths: number[][][], stroke: string, lw: number) => {
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = lw;
      paths.forEach((pts) => {
        ctx.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();

        // Solder pad node at inner endpoint
        const [ex, ey] = pts[pts.length - 1];
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0D192B';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = stroke;
      });
    };

    drawSet(leftCyanPaths, cyan, 2.5);
    drawSet(rightCyanPaths, cyan, 2.5);

    // Extra diagonal gold tech accents
    const goldPaths: number[][][] = [
      [[85, 650], [185, 550], [340, 550], [385, 515]],
      [[105, 195], [210, 195], [255, 148]],
      [[W - 85, 295], [W - 210, 295], [W - 270, 240], [W - 410, 240]],
      [[W - 140, 485], [W - 265, 485], [W - 320, 435]],
    ];
    drawSet(goldPaths, gold, 3);

    // Micro-chip IC squares matching blueprint (top-left & bottom-right)
    const drawChip = (cx: number, cy: number, size: number, pinCount: number) => {
      const half = size / 2;
      ctx.strokeStyle = cyan;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - half, cy - half, size, size);
      ctx.fillStyle = glow ? '#002838' : '#0B1A2D';
      ctx.fillRect(cx - half + 4, cy - half + 4, size - 8, size - 8);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - half + 12, cy - half + 12, size - 24, size - 24);

      // IC pins along all 4 sides
      ctx.strokeStyle = cyan;
      ctx.lineWidth = 2;
      for (let i = 0; i < pinCount; i++) {
        const offset = -half + (size / (pinCount + 1)) * (i + 1);
        ctx.beginPath();
        // Top & bottom pins
        ctx.moveTo(cx + offset, cy - half);
        ctx.lineTo(cx + offset, cy - half - 14);
        ctx.moveTo(cx + offset, cy + half);
        ctx.lineTo(cx + offset, cy + half + 14);
        // Left & right pins
        ctx.moveTo(cx - half, cy + offset);
        ctx.lineTo(cx - half - 14, cy + offset);
        ctx.moveTo(cx + half, cy + offset);
        ctx.lineTo(cx + half + 14, cy + offset);
        ctx.stroke();
      }
    };

    drawChip(505, 192, 68, 6);
    drawChip(1315, 536, 74, 7);

    // Subtle right tech indicator readout
    ctx.strokeStyle = 'rgba(56,189,248,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 180, 355, 76, 30);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = cyan;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01/150', W - 142, 370);

    ctx.restore();
  };

  drawTraces(aCtx, 'rgba(56, 189, 248, 0.72)', 'rgba(214, 180, 90, 0.78)', false);
  drawTraces(eCtx, 'rgba(0, 195, 255, 0.5)', 'rgba(130, 102, 34, 0.35)', true);

  // Subtle dark clean center play zone outline
  aCtx.save();
  aCtx.fillStyle = 'rgba(9, 18, 32, 0.45)';
  roundedRect(aCtx, 470, 118, 860, 564, 24);
  aCtx.fill();
  aCtx.strokeStyle = 'rgba(56,189,248,0.1)';
  aCtx.lineWidth = 2;
  aCtx.stroke();
  aCtx.restore();

  // Bottom-right Debossed Detail: Gear-Crest Emblem + GEAR PRO STORE / CYBER-MAT
  const bx = W - 265;
  const by = H - 118;
  drawGearIcon(aCtx, bx - 78, by, 30, 22, '#D6B45A', 3.5);
  aCtx.textAlign = 'left';
  aCtx.textBaseline = 'middle';
  aCtx.fillStyle = '#E5C76F';
  aCtx.font = '800 26px "Outfit", sans-serif';
  aCtx.fillText('GEAR PRO STORE', bx - 36, by - 12);
  aCtx.fillStyle = 'rgba(148, 163, 184, 0.85)';
  aCtx.font = '600 16px "JetBrains Mono", monospace';
  aCtx.fillText('CYBER-MAT · LTD 150', bx - 36, by + 16);

  // Mirror debossed stamp onto bump map for authentic embossed tactile catchlight
  drawGearIcon(bCtx, bx - 78, by, 30, 22, '#404040', 4);
  bCtx.textAlign = 'left';
  bCtx.textBaseline = 'middle';
  bCtx.fillStyle = '#404040';
  bCtx.font = '800 26px "Outfit", sans-serif';
  bCtx.fillText('GEAR PRO STORE', bx - 36, by - 12);
  bCtx.font = '600 16px "JetBrains Mono", monospace';
  bCtx.fillText('CYBER-MAT · LTD 150', bx - 36, by + 16);

  return {
    map: finalizeTexture(albedoCanvas, maxAnisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, maxAnisotropy, true),
    bumpMap: finalizeTexture(bumpCanvas, maxAnisotropy, false),
  };
}

/**
 * Generates bottom natural anti-slip rubber base pattern with repeating diagonal
 * GEAR PRO STORE wordmark + Gear-Crest icon (matching BOTTOM VIEW & BASE PATTERN).
 */
export function createCyberMatBottomTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 1800;
  const H = 800;
  const [albedo, aCtx] = createCanvas(W, H);
  const [bump, bCtx] = createCanvas(W, H);

  // Charcoal natural rubber base
  aCtx.fillStyle = '#1C2026';
  aCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);

  // Fine anti-slip diamond/herringbone micro-texture
  aCtx.fillStyle = 'rgba(255,255,255,0.032)';
  bCtx.fillStyle = '#999999';
  for (let y = 0; y < H; y += 8) {
    const offset = (y / 8) % 2 === 0 ? 0 : 4;
    for (let x = offset; x < W; x += 8) {
      aCtx.fillRect(x, y, 3, 3);
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  // Subtle rim border
  aCtx.strokeStyle = '#323842';
  aCtx.lineWidth = 10;
  aCtx.strokeRect(5, 5, W - 10, H - 10);

  // Diagonal repeating GEAR PRO STORE + gear icon watermark pattern
  const drawPattern = (ctx: CanvasRenderingContext2D, color: string) => {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.46);
    ctx.fillStyle = color;
    ctx.font = '800 28px "Outfit", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let row = -8; row <= 8; row++) {
      for (let col = -5; col <= 5; col++) {
        const x = col * 360 + (Math.abs(row) % 2 === 1 ? 180 : 0);
        const y = row * 128;
        drawGearIcon(ctx, x - 34, y, 21, 15, color, 2.8);
        ctx.fillText('GEAR PRO STORE', x, y + 1);
      }
    }
    ctx.restore();
  };

  drawPattern(aCtx, 'rgba(148, 163, 184, 0.24)');
  drawPattern(bCtx, '#525252');

  return {
    map: finalizeTexture(albedo, maxAnisotropy, true),
    bumpMap: finalizeTexture(bump, maxAnisotropy, false),
  };
}

/**
 * Generates seamless repeating Dual-Zone RGB optical fiber gradient texture
 * (Cyan -> Blue -> Violet -> Magenta -> Warm Gold -> Cyan).
 */
export function createDualZoneRgbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 64);
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0.0, '#00E5FF');
  grad.addColorStop(0.18, '#38BDF8');
  grad.addColorStop(0.36, '#818CF8');
  grad.addColorStop(0.54, '#D946EF');
  grad.addColorStop(0.72, '#EC4899');
  grad.addColorStop(0.86, '#F5C451');
  grad.addColorStop(1.0, '#00E5FF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 64);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates repeating braided nylon cable texture (albedo + bump)
 */
export function createBraidedCableTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [albedo, aCtx] = createCanvas(256, 256);
  const [bump, bCtx] = createCanvas(256, 256);

  aCtx.fillStyle = '#182230';
  aCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = -256; i < 512; i += 24) {
    aCtx.strokeStyle = i % 48 === 0 ? '#2E4059' : '#213044';
    aCtx.lineWidth = 10;
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + 256, 256);
    aCtx.stroke();

    aCtx.strokeStyle = i % 48 === 0 ? '#3A4F6B' : '#162131';
    aCtx.lineWidth = 9;
    aCtx.beginPath();
    aCtx.moveTo(i + 256, 0);
    aCtx.lineTo(i, 256);
    aCtx.stroke();

    bCtx.strokeStyle = '#c8c8c8';
    bCtx.lineWidth = 8;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + 256, 256);
    bCtx.moveTo(i + 256, 0);
    bCtx.lineTo(i, 256);
    bCtx.stroke();
  }

  const map = finalizeTexture(albedo, maxAnisotropy, true);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 2);

  const bumpMap = finalizeTexture(bump, maxAnisotropy, false);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 2);

  return { map, bumpMap };
}

/**
 * Generates close-up woven fabric texture with gold stitched edge for the 3-layer cutaway hero mode.
 */
export function createCrossSectionFabricTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 512;
  const [albedo, aCtx] = createCanvas(S, S);
  const [bump, bCtx] = createCanvas(S, S);

  aCtx.fillStyle = '#0F1D32';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 6) {
    for (let x = 0; x < S; x += 6) {
      const alt = ((x + y) / 6) % 2 === 0;
      aCtx.fillStyle = alt ? '#172A45' : '#0B1626';
      aCtx.fillRect(x, y, 5, 5);
      bCtx.fillStyle = alt ? '#B5B5B5' : '#4E4E4E';
      bCtx.fillRect(x, y, 5, 5);
    }
  }

  // Subtle gold inner border stitch near corner edges
  aCtx.strokeStyle = '#D6B45A';
  aCtx.lineWidth = 6;
  aCtx.strokeRect(20, 20, S - 40, S - 40);

  return {
    map: finalizeTexture(albedo, maxAnisotropy, true),
    bumpMap: finalizeTexture(bump, maxAnisotropy, false),
  };
}
