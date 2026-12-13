import React, { useEffect, useRef } from 'react';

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

  // Bright crisp snow white with subtle ice-blue tints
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

  // Crisp round snow pellet ("เม็ดๆ")
  ctx.fillStyle = `rgba(${flake.tint}, ${effectiveAlpha})`;
  ctx.beginPath();
  ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
  ctx.fill();
}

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

      {/* Clearly visible falling snow pellets & snowflakes across viewport (non-blocking) */}
      <canvas
        ref={frontCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[45] h-full w-full select-none"
      />
    </>
  );
};
