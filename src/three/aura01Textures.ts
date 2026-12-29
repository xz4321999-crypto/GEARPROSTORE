import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
 * Generates brushed anodized metallic roughness/bump variation map
 */
export function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const shade = 112 + Math.floor((Math.sin(y * 0.7) * 0.5 + 0.5) * 32 + (Math.random() - 0.5) * 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = finalizeTexture(canvas, maxAnisotropy, false);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates the signature 6.25u Cyber Circuit Spacebar texture (albedo + emissive)
 * closely matching the Spacebar Detail blueprint.
 */
export function createSpacebarTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 200;
  const [albedoCanvas, aCtx] = createCanvas(W, H);
  const [emCanvas, eCtx] = createCanvas(W, H);

  // Albedo dark PBT background
  const bg = aCtx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#121D31');
  bg.addColorStop(0.5, '#19263D');
  bg.addColorStop(1, '#1A1C33');
  aCtx.fillStyle = bg;
  aCtx.fillRect(0, 0, W, H);

  // Emissive black base
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  const drawCircuitTraces = (ctx: CanvasRenderingContext2D, glowBoost: boolean) => {
    const grad = ctx.createLinearGradient(40, 0, W - 40, 0);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.32, '#38BDF8');
    grad.addColorStop(0.52, '#818CF8');
    grad.addColorStop(0.76, '#D946EF');
    grad.addColorStop(1, '#EC4899');

    ctx.save();
    ctx.strokeStyle = grad;
    ctx.fillStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (glowBoost) {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 14;
    }

    // Outer technical frame
    ctx.lineWidth = glowBoost ? 3 : 2.5;
    ctx.strokeRect(22, 20, W - 44, H - 40);

    // Symmetrical cyber PCB trace paths radiating from center
    const cx = W / 2;
    const cy = H / 2;
    ctx.lineWidth = glowBoost ? 4 : 3.5;

    for (const dir of [-1, 1]) {
      const branches = [
        [
          [cx + dir * 48, cy],
          [cx + dir * 130, cy],
          [cx + dir * 165, cy - 36],
          [cx + dir * 320, cy - 36],
          [cx + dir * 365, cy - 12],
          [cx + dir * 440, cy - 12],
        ],
        [
          [cx + dir * 48, cy],
          [cx + dir * 120, cy],
          [cx + dir * 155, cy + 40],
          [cx + dir * 290, cy + 40],
          [cx + dir * 335, cy + 16],
          [cx + dir * 420, cy + 16],
        ],
        [
          [cx + dir * 36, cy - 28],
          [cx + dir * 95, cy - 62],
          [cx + dir * 260, cy - 62],
          [cx + dir * 290, cy - 46],
        ],
        [
          [cx + dir * 36, cy + 28],
          [cx + dir * 95, cy + 62],
          [cx + dir * 240, cy + 62],
          [cx + dir * 270, cy + 46],
        ],
        [
          [cx + dir * 190, cy],
          [cx + dir * 285, cy],
          [cx + dir * 310, cy - 20],
          [cx + dir * 395, cy - 20],
        ],
        [
          [cx + dir * 365, cy + 36],
          [cx + dir * 410, cy + 56],
          [cx + dir * 455, cy + 56],
        ],
      ];

      branches.forEach((pts) => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Solder pad nodes
        const last = pts[pts.length - 1];
        ctx.beginPath();
        ctx.arc(last[0], last[1], 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0B1324';
        ctx.beginPath();
        ctx.arc(last[0], last[1], 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = grad;
      });
    }

    // Center Gear-Core Cyber Emblem
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Inner polygon diamond
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 16);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawCircuitTraces(aCtx, false);
  drawCircuitTraces(eCtx, true);

  // Subtle gold hairline & 001 / 100 serial engraving on right
  aCtx.strokeStyle = 'rgba(214,180,90,0.8)';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(8, 8, W - 16, H - 16);

  aCtx.font = '700 22px "JetBrains Mono", monospace';
  aCtx.fillStyle = '#E5C76F';
  aCtx.textAlign = 'right';
  aCtx.fillText('001 / 100', W - 36, H - 28);

  eCtx.font = '700 22px "JetBrains Mono", monospace';
  eCtx.fillStyle = '#8F7331';
  eCtx.textAlign = 'right';
  eCtx.fillText('001 / 100', W - 36, H - 28);

  return {
    map: finalizeTexture(albedoCanvas, maxAnisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, maxAnisotropy, true),
  };
}

/**
 * Generates individual crisp keycap legend texture
 */
export function createKeycapLegendTexture(
  legend: string,
  subLegend: string | undefined,
  maxAnisotropy: number,
  accentHex = '#00E5FF'
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  const bg = ctx.createRadialGradient(128, 118, 24, 128, 128, 180);
  bg.addColorStop(0, '#22314A');
  bg.addColorStop(1, '#121D30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Fine gold/slate key bevel hint
  ctx.strokeStyle = 'rgba(214, 180, 90, 0.25)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 220, 220);

  // Main legend
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F1F5F9';

  const isLong = legend.length > 3;
  const isMed = legend.length > 1;
  const fontSize = isLong ? 42 : isMed ? 54 : 84;
  ctx.font = `700 ${fontSize}px "Outfit", "JetBrains Mono", sans-serif`;
  ctx.fillText(legend, 128, subLegend ? 110 : 128);

  if (subLegend) {
    ctx.fillStyle = accentHex;
    ctx.font = '600 32px "JetBrains Mono", sans-serif';
    ctx.fillText(subLegend, 128, 174);
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates the luminous cyan -> violet -> magenta RGB lightbar strip texture
 */
export function createRgbStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 64);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#00E5FF');
  grad.addColorStop(0.28, '#38BDF8');
  grad.addColorStop(0.55, '#818CF8');
  grad.addColorStop(0.82, '#D946EF');
  grad.addColorStop(1, '#EC4899');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 64);
  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates the engraved brushed-gold limited plate on the lid & underside
 */
export function createSerialPlateTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 256);

  // Anodized dark navy plate
  const bg = ctx.createLinearGradient(0, 0, 1024, 256);
  bg.addColorStop(0, '#0E1C31');
  bg.addColorStop(0.5, '#182C4A');
  bg.addColorStop(1, '#0C182B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);

  // Double gold frame
  ctx.strokeStyle = '#D6B45A';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 988, 220);
  ctx.strokeStyle = 'rgba(214,180,90,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, 960, 192);

  // Corner screw dots
  const corners = [
    [48, 48],
    [976, 48],
    [48, 208],
    [976, 208],
  ];
  corners.forEach(([x, y]) => {
    ctx.fillStyle = '#D6B45A';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5DE96';
  ctx.font = '800 54px "Outfit", sans-serif';
  ctx.fillText(title, 512, 114);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '600 32px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 512, 174);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates PCB circuit board surface revealed during Exploded View
 */
export function createPcbTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const [albedo, aCtx] = createCanvas(1024, 420);
  const [em, eCtx] = createCanvas(1024, 420);

  aCtx.fillStyle = '#091527';
  aCtx.fillRect(0, 0, 1024, 420);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 1024, 420);

  const grad = aCtx.createLinearGradient(0, 0, 1024, 420);
  grad.addColorStop(0, '#00E5FF');
  grad.addColorStop(0.5, '#38BDF8');
  grad.addColorStop(1, '#D946EF');

  aCtx.strokeStyle = 'rgba(0,229,255,0.45)';
  eCtx.strokeStyle = grad;

  for (let i = 0; i < 36; i++) {
    const x = 32 + i * 28;
    aCtx.lineWidth = 2;
    aCtx.beginPath();
    aCtx.moveTo(x, 20);
    aCtx.lineTo(x + (i % 2 === 0 ? 12 : -12), 210);
    aCtx.lineTo(x, 400);
    aCtx.stroke();

    eCtx.lineWidth = 2.5;
    eCtx.beginPath();
    eCtx.moveTo(x, 20);
    eCtx.lineTo(x + (i % 2 === 0 ? 12 : -12), 210);
    eCtx.lineTo(x, 400);
    eCtx.stroke();
  }

  // Horizontal bus lines
  for (let r = 0; r < 6; r++) {
    const y = 44 + r * 66;
    aCtx.strokeStyle = '#D6B45A';
    aCtx.lineWidth = 2;
    aCtx.beginPath();
    aCtx.moveTo(20, y);
    aCtx.lineTo(1004, y);
    aCtx.stroke();
  }

  // Gold solder pads grid
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 15; c++) {
      const px = 44 + c * 66;
      const py = 44 + r * 66;
      aCtx.fillStyle = '#D6B45A';
      aCtx.beginPath();
      aCtx.arc(px, py, 6, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.fillStyle = '#091527';
      aCtx.beginPath();
      aCtx.arc(px, py, 2.5, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  return {
    map: finalizeTexture(albedo, maxAnisotropy, true),
    emissiveMap: finalizeTexture(em, maxAnisotropy, true),
  };
}

/**
 * Generates radial blueprint turntable ring & degree markings on the studio floor
 */
export function createTurntableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 1024);
  const cx = 512;
  const cy = 512;

  ctx.clearRect(0, 0, 1024, 1024);

  // Outer blueprint dashed ring
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.34)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 460, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Secondary solid gold hairline ring
  ctx.strokeStyle = 'rgba(214, 180, 90, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 420, 0, Math.PI * 2);
  ctx.stroke();

  // Inner concentric technical circle
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 320, 0, Math.PI * 2);
  ctx.stroke();

  // Degree tick marks every 5 degrees
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 90 === 0;
    const isMid = deg % 30 === 0;
    const rIn = isMajor ? 404 : isMid ? 412 : 418;
    const rOut = isMajor ? 442 : isMid ? 432 : 426;
    ctx.strokeStyle = isMajor ? 'rgba(214,180,90,0.85)' : isMid ? 'rgba(0,229,255,0.65)' : 'rgba(148,163,184,0.3)';
    ctx.lineWidth = isMajor ? 4 : isMid ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn);
    ctx.lineTo(cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut);
    ctx.stroke();
  }

  // Cardinal degree labels
  const labels = [
    { deg: 90, text: '0° FRONT' },
    { deg: 0, text: '90° RIGHT' },
    { deg: 270, text: '180° REAR' },
    { deg: 180, text: '270° LEFT' },
  ];
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(214,180,90,0.85)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach(({ deg, text }) => {
    const rad = (deg * Math.PI) / 180;
    ctx.save();
    ctx.translate(cx + Math.cos(rad) * 488, cy + Math.sin(rad) * 488);
    ctx.rotate(rad + Math.PI / 2);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  // Subtle crosshairs
  ctx.strokeStyle = 'rgba(0,229,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 390, cy);
  ctx.lineTo(cx + 390, cy);
  ctx.moveTo(cx, cy - 390);
  ctx.lineTo(cx, cy + 390);
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, true);
}

/**
 * Soft radial contact shadow sprite texture
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 248);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
