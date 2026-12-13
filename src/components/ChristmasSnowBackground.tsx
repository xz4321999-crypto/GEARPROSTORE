import React, { useEffect, useId, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  kind: 'pellet' | 'glow-pellet' | 'crystal';
  tint: string;
  rotation: number;
  spin: number;
  windFactor: number;
  stormOnly: boolean;
  active: boolean;
  fade: number;
}

type WeatherMode = 'calm' | 'wind-left' | 'wind-right' | 'blizzard';

interface WeatherPhase {
  mode: WeatherMode;
  durationSec: number;
  targetWind: number;
  targetStorm: number;
}

function createSnowflake(
  width: number,
  height: number,
  layer: 'back' | 'front',
  randomY: boolean,
  stormOnly: boolean,
  windHint = 0
): Snowflake {
  const isFront = layer === 'front';
  const roll = Math.random();

  const kind: Snowflake['kind'] = isFront
    ? roll < 0.18
      ? 'crystal'
      : roll < 0.45
        ? 'glow-pellet'
        : 'pellet'
    : roll < 0.22
      ? 'glow-pellet'
      : roll < 0.36
        ? 'crystal'
        : 'pellet';

  const radius = isFront
    ? kind === 'crystal'
      ? 3.2 + Math.random() * 2.2
      : 1.8 + Math.random() * 2.6
    : kind === 'glow-pellet'
      ? 3.5 + Math.random() * 4.5
      : kind === 'crystal'
        ? 3.2 + Math.random() * 2.8
        : 2.0 + Math.random() * 3.0;

  const tintRoll = Math.random();
  const tint =
    tintRoll < 0.8
      ? '255, 255, 255'
      : tintRoll < 0.95
        ? '214, 243, 255'
        : '254, 240, 185';

  const alpha = isFront
    ? kind === 'glow-pellet'
      ? 0.55 + Math.random() * 0.3
      : 0.62 + Math.random() * 0.33
    : kind === 'glow-pellet'
      ? 0.26 + Math.random() * 0.24
      : 0.52 + Math.random() * 0.42;

  const spawnX =
    Math.abs(windHint) > 35 && !randomY
      ? Math.random() * (width + 320) - 160
      : Math.random() * width;

  return {
    x: spawnX,
    y: randomY ? Math.random() * height : -radius * 3 - Math.random() * 60,
    radius,
    speedY: isFront
      ? 48 + Math.random() * 44
      : kind === 'glow-pellet'
        ? 24 + Math.random() * 24
        : 34 + Math.random() * 42,
    speedX: -8 + Math.random() * 16,
    swayAmp: isFront ? 10 + Math.random() * 16 : 9 + Math.random() * 18,
    swayFreq: 0.55 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    alpha,
    kind,
    tint,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.75,
    windFactor: isFront ? 1.0 + Math.random() * 0.45 : 0.7 + Math.random() * 0.6,
    stormOnly,
    active: !stormOnly,
    fade: stormOnly ? 0 : 1,
  };
}

function pickNextWeather(prevMode: WeatherMode, stepCount: number): WeatherPhase {
  if (stepCount === 1) {
    return {
      mode: 'wind-right',
      durationSec: 6.5,
      targetWind: 165,
      targetStorm: 0.28,
    };
  }
  if (stepCount === 2) {
    return {
      mode: 'wind-left',
      durationSec: 6.5,
      targetWind: -175,
      targetStorm: 0.32,
    };
  }
  if (stepCount === 3) {
    return {
      mode: 'blizzard',
      durationSec: 8.5,
      targetWind: -290,
      targetStorm: 1,
    };
  }

  const r = Math.random();
  if (prevMode === 'blizzard') {
    return {
      mode: 'calm',
      durationSec: 8 + Math.random() * 5,
      targetWind: (Math.random() - 0.5) * 20,
      targetStorm: 0,
    };
  }

  if (r < 0.28) {
    return {
      mode: 'calm',
      durationSec: 7 + Math.random() * 5,
      targetWind: (Math.random() - 0.5) * 20,
      targetStorm: 0,
    };
  }
  if (r < 0.55) {
    return {
      mode: 'wind-left',
      durationSec: 6.5 + Math.random() * 4,
      targetWind: -(130 + Math.random() * 75),
      targetStorm: 0.25 + Math.random() * 0.2,
    };
  }
  if (r < 0.82) {
    return {
      mode: 'wind-right',
      durationSec: 6.5 + Math.random() * 4,
      targetWind: 130 + Math.random() * 75,
      targetStorm: 0.25 + Math.random() * 0.2,
    };
  }

  const blizzardDir = Math.random() < 0.5 ? -1 : 1;
  return {
    mode: 'blizzard',
    durationSec: 7.5 + Math.random() * 4.5,
    targetWind: blizzardDir * (250 + Math.random() * 100),
    targetStorm: 1,
  };
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  tint: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(${tint}, ${alpha})`;
  ctx.lineWidth = Math.max(1, r * 0.24);
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
  }

  ctx.fillStyle = `rgba(${tint}, ${Math.min(1, alpha + 0.15)})`;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.85, r * 0.26), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlake(
  ctx: CanvasRenderingContext2D,
  flake: Snowflake,
  drawX: number,
  effectiveAlpha: number,
  windSpeed: number,
  stormIntensity: number
) {
  if (effectiveAlpha <= 0.01) return;

  const totalHorizSpeed = Math.abs(windSpeed) * flake.windFactor;
  if (flake.kind === 'pellet' && stormIntensity > 0.35 && totalHorizSpeed > 130) {
    const streakScale = Math.min(1, (totalHorizSpeed - 130) / 180) * stormIntensity;
    const dx = Math.sign(windSpeed) * (3 + streakScale * 10);
    const dy = 3 + streakScale * 5;
    ctx.strokeStyle = `rgba(${flake.tint}, ${effectiveAlpha * 0.85})`;
    ctx.lineWidth = Math.max(1.2, flake.radius * 0.95);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(drawX - dx, flake.y - dy);
    ctx.lineTo(drawX, flake.y);
    ctx.stroke();
    return;
  }

  if (flake.kind === 'crystal') {
    drawCrystal(ctx, drawX, flake.y, flake.radius, flake.rotation, flake.tint, effectiveAlpha);
    return;
  }

  if (flake.kind === 'glow-pellet') {
    const outerRadius = flake.radius * 1.6;
    const grad = ctx.createRadialGradient(drawX, flake.y, 0, drawX, flake.y, outerRadius);
    grad.addColorStop(0, `rgba(${flake.tint}, ${effectiveAlpha})`);
    grad.addColorStop(0.45, `rgba(${flake.tint}, ${effectiveAlpha * 0.65})`);
    grad.addColorStop(1, `rgba(${flake.tint}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(drawX, flake.y, outerRadius, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.fillStyle = `rgba(${flake.tint}, ${effectiveAlpha})`;
  ctx.beginPath();
  ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
  ctx.fill();
}

const GARLAND_BULBS = [
  { x: 35, y: 12, color: '#FDE047', delay: '0s' },
  { x: 92, y: 20, color: '#EF4444', delay: '0.4s' },
  { x: 150, y: 14, color: '#10B981', delay: '0.8s' },
  { x: 210, y: 12, color: '#38BDF8', delay: '1.2s' },
  { x: 270, y: 21, color: '#FDE047', delay: '0.2s' },
  { x: 330, y: 13, color: '#EF4444', delay: '0.9s' },
  { x: 390, y: 13, color: '#10B981', delay: '1.5s' },
  { x: 450, y: 21, color: '#38BDF8', delay: '0.5s' },
  { x: 510, y: 13, color: '#FDE047', delay: '1.1s' },
  { x: 570, y: 13, color: '#EF4444', delay: '0.3s' },
  { x: 630, y: 21, color: '#10B981', delay: '1.7s' },
  { x: 690, y: 13, color: '#38BDF8', delay: '0.7s' },
  { x: 750, y: 13, color: '#FDE047', delay: '1.3s' },
  { x: 810, y: 21, color: '#EF4444', delay: '0.1s' },
  { x: 870, y: 13, color: '#10B981', delay: '0.6s' },
  { x: 930, y: 13, color: '#38BDF8', delay: '1.4s' },
  { x: 990, y: 21, color: '#FDE047', delay: '0.8s' },
  { x: 1050, y: 13, color: '#EF4444', delay: '1.0s' },
  { x: 1110, y: 13, color: '#10B981', delay: '0.25s' },
  { x: 1170, y: 21, color: '#38BDF8', delay: '1.6s' },
  { x: 1230, y: 13, color: '#FDE047', delay: '0.45s' },
  { x: 1290, y: 13, color: '#EF4444', delay: '1.25s' },
  { x: 1350, y: 21, color: '#10B981', delay: '0.65s' },
  { x: 1410, y: 12, color: '#38BDF8', delay: '1.35s' },
];

const SIDE_BULBS = [
  { top: '16%', color: '#FDE047', delay: '0.1s' },
  { top: '28%', color: '#EF4444', delay: '0.6s' },
  { top: '40%', color: '#10B981', delay: '1.1s' },
  { top: '52%', color: '#38BDF8', delay: '0.3s' },
  { top: '64%', color: '#FDE047', delay: '0.9s' },
  { top: '76%', color: '#EF4444', delay: '1.4s' },
  { top: '88%', color: '#10B981', delay: '0.5s' },
];

const SantaSleighSilhouette: React.FC = () => {
  const gradId = useId();
  return (
  <svg
    viewBox="0 0 360 110"
    className="h-14 w-auto drop-shadow-[0_0_12px_rgba(253,224,71,0.35)] sm:h-20"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FDE047" stopOpacity="0" />
        <stop offset="65%" stopColor="#FDE047" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.7" />
      </linearGradient>
    </defs>

    {/* Magic stardust trail */}
    <path
      d="M4 72 Q 46 68 88 76"
      stroke={`url(#${gradId})`}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray="4 6"
    />
    <circle cx="24" cy="64" r="1.6" fill="#FDE047" opacity="0.75" />
    <circle cx="44" cy="79" r="1.8" fill="#BAE6FD" opacity="0.7" />
    <circle cx="62" cy="63" r="2" fill="#FDE047" opacity="0.85" />
    <circle cx="78" cy="80" r="1.5" fill="#FFFFFF" opacity="0.7" />

    {/* Sleigh silhouette */}
    <g fill="#050D1A" stroke="#D6B45A" strokeOpacity="0.55" strokeWidth="1.2">
      {/* Sleigh runners */}
      <path
        d="M84 82 C 102 88 152 88 172 78 C 178 75 182 70 179 66"
        fill="none"
        stroke="#FDE047"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line x1="106" y1="74" x2="104" y2="83" stroke="#D6B45A" strokeWidth="1.8" />
      <line x1="146" y1="74" x2="146" y2="83" stroke="#D6B45A" strokeWidth="1.8" />

      {/* Sleigh body */}
      <path d="M88 52 C 94 72 108 75 148 75 C 164 75 170 64 166 54 C 154 58 142 60 128 58 C 114 56 100 46 88 52 Z" />

      {/* Gift sack & Santa */}
      <circle cx="108" cy="48" r="10" />
      <ellipse cx="129" cy="48" rx="11" ry="12" />
      <circle cx="131" cy="34" r="7" />
      {/* Santa hat */}
      <path d="M124 31 L130 20 L138 30 Z" />
      <circle cx="122" cy="23" r="2.3" fill="#F8FAFC" stroke="none" />
    </g>

    {/* Reins connecting sleigh to reindeer */}
    <path
      d="M164 56 Q 225 60 318 46"
      stroke="#FDE047"
      strokeOpacity="0.45"
      strokeWidth="1.1"
      fill="none"
    />

    {/* Back Reindeer */}
    <g transform="translate(202, 34)" fill="#050D1A" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1">
      <ellipse cx="22" cy="26" rx="14" ry="7" />
      <path d="M32 23 L38 11 L46 12 L42 18 L34 26 Z" />
      {/* Legs */}
      <path d="M12 31 L6 43 M18 32 L21 44 M29 31 L36 41 M33 30 L42 36" stroke="#050D1A" strokeWidth="2.4" strokeLinecap="round" />
      {/* Antlers */}
      <path d="M38 11 L35 2 M38 7 L42 3" stroke="#D6B45A" strokeWidth="1.3" strokeLinecap="round" />
    </g>

    {/* Lead Reindeer (Rudolph) */}
    <g transform="translate(278, 26)" fill="#050D1A" stroke="#93C5FD" strokeOpacity="0.55" strokeWidth="1">
      <ellipse cx="22" cy="26" rx="15" ry="7.2" />
      <path d="M33 23 L40 10 L49 12 L44 18 L35 26 Z" />
      {/* Legs */}
      <path d="M11 31 L5 43 M18 32 L22 44 M30 31 L38 41 M34 30 L44 35" stroke="#050D1A" strokeWidth="2.5" strokeLinecap="round" />
      {/* Antlers */}
      <path d="M39 10 L36 1 M39 6 L44 2" stroke="#D6B45A" strokeWidth="1.4" strokeLinecap="round" />
      {/* Glowing Rudolph red nose */}
      <circle cx="50" cy="13" r="3.6" fill="#EF4444" fillOpacity="0.38" stroke="none" />
      <circle cx="50" cy="13" r="2.1" fill="#FF3B3B" stroke="none" />
    </g>
  </svg>
  );
};

export const ChristmasTopGarland: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none relative z-30 h-7 w-full overflow-hidden border-b border-white/5 bg-[#081323]/65 select-none"
  >
    <svg
      viewBox="0 0 1440 32"
      preserveAspectRatio="none"
      className="h-full w-full"
    >
      {/* Draped evergreen fairy-light wire */}
      <path
        d="M0 4 Q 90 26 180 4 T 360 4 T 540 4 T 720 4 T 900 4 T 1080 4 T 1260 4 T 1440 4"
        fill="none"
        stroke="#1E3A5A"
        strokeWidth="1.6"
      />
      {GARLAND_BULBS.map((bulb, idx) => (
        <g
          key={idx}
          className="christmas-bulb"
          style={{ animationDelay: bulb.delay }}
        >
          <circle cx={bulb.x} cy={bulb.y} r="7.5" fill={bulb.color} opacity="0.22" />
          <rect x={bulb.x - 1.5} y={bulb.y - 5.5} width="3" height="2.8" rx="0.6" fill="#334155" />
          <circle cx={bulb.x} cy={bulb.y} r="3.2" fill={bulb.color} />
          <circle cx={bulb.x - 0.8} cy={bulb.y - 0.9} r="1" fill="#FFFFFF" opacity="0.85" />
        </g>
      ))}
    </svg>
  </div>
);

export const ChristmasSnowBackground: React.FC = () => {
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stormMistRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return;

    let width = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 1280);
    let height = Math.max(320, window.innerHeight || document.documentElement.clientHeight || 800);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 1280);
      height = Math.max(320, window.innerHeight || document.documentElement.clientHeight || 800);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const canvas of [backCanvas, frontCanvas]) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const baseBackCount = width < 640 ? 75 : 130;
    const stormExtraBackCount = width < 640 ? 85 : 160;
    const baseFrontCount = width < 640 ? 36 : 64;
    const stormExtraFrontCount = width < 640 ? 36 : 64;

    const backFlakes: Snowflake[] = [
      ...Array.from({ length: baseBackCount }, () =>
        createSnowflake(width, height, 'back', true, false)
      ),
      ...Array.from({ length: stormExtraBackCount }, () =>
        createSnowflake(width, height, 'back', false, true)
      ),
    ];

    const frontFlakes: Snowflake[] = [
      ...Array.from({ length: baseFrontCount }, () =>
        createSnowflake(width, height, 'front', true, false)
      ),
      ...Array.from({ length: stormExtraFrontCount }, () =>
        createSnowflake(width, height, 'front', false, true)
      ),
    ];

    let weatherStep = 0;
    let phase: WeatherPhase = {
      mode: 'calm',
      durationSec: 4.5,
      targetWind: 0,
      targetStorm: 0,
    };
    let phaseElapsed = 0;
    let currentWind = 0;
    let stormIntensity = 0;

    const updateLayer = (
      ctx: CanvasRenderingContext2D,
      flakes: Snowflake[],
      layer: 'back' | 'front',
      elapsedSec: number,
      dt: number,
      effectiveWind: number
    ) => {
      const fallMultiplier = 1 + stormIntensity * 1.25;
      const swayDamp = Math.max(0.25, 1 - stormIntensity * 0.55);

      for (const flake of flakes) {
        if (flake.stormOnly) {
          if (stormIntensity > 0.3 && !flake.active) {
            if (Math.random() < dt * 3.2 * stormIntensity) {
              Object.assign(
                flake,
                createSnowflake(width, height, layer, false, true, effectiveWind)
              );
              flake.active = true;
              flake.fade = 0.08;
            }
          }
          if (!flake.active) continue;

          if (stormIntensity > 0.3) {
            flake.fade = Math.min(1, flake.fade + dt * 2.0);
          } else {
            flake.fade = Math.max(0, flake.fade - dt * 1.1);
            if (flake.fade <= 0.01) {
              flake.active = false;
              continue;
            }
          }
        }

        const turbulence =
          stormIntensity > 0.2
            ? Math.sin(elapsedSec * 3.2 + flake.phase * 2.1) * 44 * stormIntensity
            : 0;

        flake.y += flake.speedY * fallMultiplier * dt;
        flake.x += (flake.speedX + effectiveWind * flake.windFactor + turbulence) * dt;
        flake.rotation += flake.spin * (1 + stormIntensity * 2.2) * dt;

        const swayOffset =
          Math.sin(elapsedSec * flake.swayFreq + flake.phase) * flake.swayAmp * swayDamp;
        let drawX = flake.x + swayOffset;

        if (drawX < -40) flake.x += width + 80;
        if (drawX > width + 40) flake.x -= width + 80;
        drawX = flake.x + swayOffset;

        if (flake.y > height + flake.radius * 4) {
          if (flake.stormOnly && stormIntensity <= 0.3) {
            flake.active = false;
            continue;
          }
          const keepActive = !flake.stormOnly || stormIntensity > 0.3;
          Object.assign(
            flake,
            createSnowflake(width, height, layer, false, flake.stormOnly, effectiveWind)
          );
          flake.active = keepActive;
          flake.fade = 1;
        }

        const stormBoostAlpha = flake.stormOnly
          ? flake.alpha * flake.fade * (0.75 + 0.25 * stormIntensity)
          : flake.alpha * (1 + stormIntensity * 0.1);

        drawFlake(
          ctx,
          flake,
          drawX,
          Math.min(0.96, stormBoostAlpha),
          effectiveWind,
          stormIntensity
        );
      }
    };

    const renderFrame = (elapsedSec: number, dt: number) => {
      phaseElapsed += dt;
      if (phaseElapsed >= phase.durationSec) {
        weatherStep += 1;
        phase = pickNextWeather(phase.mode, weatherStep);
        phaseElapsed = 0;
      }

      const gustWave =
        phase.mode === 'calm'
          ? Math.sin(elapsedSec * 0.65) * 16
          : Math.sin(elapsedSec * 1.5) * (phase.mode === 'blizzard' ? 68 : 34);

      const targetWindWithGust = phase.targetWind + gustWave;
      const windSmooth = 1 - Math.exp(-dt * (phase.mode === 'blizzard' ? 1.9 : 1.25));
      const stormSmooth = 1 - Math.exp(-dt * 1.0);

      currentWind += (targetWindWithGust - currentWind) * windSmooth;
      stormIntensity += (phase.targetStorm - stormIntensity) * stormSmooth;

      if (stormMistRef.current) {
        stormMistRef.current.style.opacity = (stormIntensity * 0.48).toFixed(3);
      }

      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      updateLayer(backCtx, backFlakes, 'back', elapsedSec, dt, currentWind);
      updateLayer(frontCtx, frontFlakes, 'front', elapsedSec, dt, currentWind * 1.18);
    };

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      if (!document.hidden) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        const elapsedSec = (now - startTime) / 1000;
        renderFrame(elapsedSec, dt);
      }
      lastTime = now;
      rafId = requestAnimationFrame(tick);
    };

    renderFrame(0, 0.016);
    rafId = requestAnimationFrame(tick);

    const handleVisibilityChange = () => {
      lastTime = performance.now();
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <>
      {/* Back Christmas Winter Sky & Snowfall Backdrop */}
      <div
        aria-hidden="true"
        className="christmas-winter-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div className="christmas-winter-aurora" />

        {/* Subtle Winter Full Moon glow for Santa silhouette contrast */}
        <div
          style={{
            background:
              'radial-gradient(circle, rgba(254, 249, 195, 0.22) 0%, rgba(186, 230, 253, 0.08) 45%, transparent 72%)',
          }}
          className="absolute top-16 right-8 h-48 w-48 rounded-full sm:top-20 sm:right-20 sm:h-64 sm:w-64"
        />

        <div
          ref={stormMistRef}
          style={{
            opacity: 0,
            background:
              'radial-gradient(ellipse 95% 65% at 50% 45%, rgba(186, 230, 253, 0.25) 0%, rgba(148, 197, 255, 0.12) 50%, transparent 100%)',
          }}
          className="absolute inset-0 transition-opacity duration-500"
        />

        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute right-0 bottom-0 left-0 h-32 w-full opacity-45 sm:h-44"
        >
          <defs>
            <linearGradient id="christmas-pine-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#123836" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#061322" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="christmas-snow-drift" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#081628" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path
            d="M0 168 Q 180 128 360 156 T 720 144 T 1080 158 T 1440 136 L 1440 200 L 0 200 Z"
            fill="url(#christmas-snow-drift)"
          />
          <path
            d="M0 200 L0 170 L32 132 L54 156 L86 108 L118 152 L144 126 L176 168 L220 140 L248 164 L292 114 L328 162 L370 138 L402 172 L456 122 L492 164 L540 146 L582 174 L634 118 L672 164 L720 142 L768 170 L816 116 L856 164 L904 134 L948 172 L996 120 L1038 164 L1088 144 L1132 170 L1182 112 L1224 162 L1274 136 L1318 168 L1368 118 L1406 160 L1440 140 L1440 200 Z"
            fill="url(#christmas-pine-grad)"
          />
        </svg>

        <canvas ref={backCanvasRef} className="absolute inset-0 h-full w-full" />
      </div>

      {/* Subtle Side & Bottom Decorative Fairy Lights */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-2 z-[34] hidden xl:block select-none"
      >
        <div className="relative h-full w-3">
          <div className="absolute inset-y-16 left-1/2 w-[1px] -translate-x-1/2 bg-white/10" />
          {SIDE_BULBS.map((bulb, idx) => (
            <span
              key={idx}
              style={{
                top: bulb.top,
                backgroundColor: bulb.color,
                boxShadow: `0 0 10px 2px ${bulb.color}`,
                animationDelay: bulb.delay,
              }}
              className="christmas-bulb absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
            />
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-2 z-[34] hidden xl:block select-none"
      >
        <div className="relative h-full w-3">
          <div className="absolute inset-y-16 left-1/2 w-[1px] -translate-x-1/2 bg-white/10" />
          {SIDE_BULBS.map((bulb, idx) => (
            <span
              key={idx}
              style={{
                top: bulb.top,
                backgroundColor: bulb.color,
                boxShadow: `0 0 10px 2px ${bulb.color}`,
                animationDelay: `${0.35 + idx * 0.2}s`,
              }}
              className="christmas-bulb absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
            />
          ))}
        </div>
      </div>

      {/* Santa Claus & Reindeer Silhouette flying smoothly across the upper sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-24 z-[36] overflow-hidden select-none sm:top-28"
      >
        <div className="santa-flight-ltr inline-block">
          <SantaSleighSilhouette />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-32 z-[36] overflow-hidden select-none sm:top-36"
      >
        <div className="santa-flight-rtl inline-block">
          <SantaSleighSilhouette />
        </div>
      </div>

      {/* Clearly visible falling snow pellets & snowflakes across viewport (non-blocking) */}
      <canvas
        ref={frontCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[45] h-full w-full select-none"
      />
    </>
  );
};
