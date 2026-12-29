import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SunMedium,
  X,
} from 'lucide-react';
import { CYBER_MAT_BLUEPRINT_IMAGE } from '../data/limitedEdition';
import {
  createContactShadowTexture,
  createTurntableTexture,
} from '../three/aura01Textures';
import {
  buildCyberMatModel,
  CyberMatModelBundle,
  CyberMatRgbMode,
} from '../three/buildCyberMatModel';

export type CyberMatMode = 'mat' | 'crossSection' | 'module';

type CameraPresetKey = 'iso' | 'top' | 'bottom' | 'front' | 'side';

const CAMERA_PRESETS: Record<
  CyberMatMode,
  Record<
    CameraPresetKey,
    { pos: [number, number, number]; target: [number, number, number]; label: string }
  >
> = {
  mat: {
    iso: { pos: [3.2, 2.7, 4.15], target: [0, 0.08, -0.08], label: '3D ไอโซเมตริก' },
    top: { pos: [0, 5.8, 0.12], target: [0, 0.04, -0.08], label: 'ด้านบน 900×400' },
    bottom: { pos: [0, -5.2, 0.35], target: [0, 0, -0.05], label: 'ด้านล่างกันลื่น' },
    front: { pos: [0, 0.85, 5.1], target: [0, 0.05, 0], label: 'ด้านหน้า 4mm' },
    side: { pos: [5.0, 1.05, -0.25], target: [0, 0.08, -0.1], label: 'ด้านข้าง' },
  },
  crossSection: {
    iso: { pos: [2.9, 2.5, 3.0], target: [0, 0.35, 0], label: 'แยกชั้น 3D' },
    top: { pos: [0, 4.3, 0.25], target: [0, 0.28, 0], label: 'ผิว Micro-Weave' },
    bottom: { pos: [0, -3.5, 0.45], target: [0, 0.08, 0], label: 'ฐานยางกันลื่น' },
    front: { pos: [0, 0.72, 3.9], target: [0, 0.28, 0], label: 'ขอบไฟ RGB' },
    side: { pos: [3.8, 0.75, 0], target: [0, 0.28, 0], label: 'ตะเข็บเย็บ' },
  },
  module: {
    iso: { pos: [2.6, 1.9, -2.95], target: [0, 0.22, -0.35], label: '3D โมดูล' },
    top: { pos: [0, 3.65, -0.45], target: [0, 0.18, -0.35], label: 'ด้านบน' },
    bottom: { pos: [0, -2.6, -1.6], target: [0, 0.1, -0.2], label: 'ด้านล่าง' },
    front: { pos: [0, 0.68, -3.6], target: [0, 0.22, -0.35], label: 'พอร์ต USB-C' },
    side: { pos: [3.35, 0.85, -0.35], target: [0, 0.2, -0.35], label: 'ข้าง/สายถัก' },
  },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

interface ControlTargetState {
  mode: CyberMatMode;
  explode: number;
  rgbMode: CyberMatRgbMode;
  autoRotate: boolean;
  cameraGoal: { pos: [number, number, number]; target: [number, number, number] } | null;
}

export const CyberMatModelViewer: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CyberMatMode>('mat');
  const [explode, setExplode] = useState<number>(0);
  const [rgbMode, setRgbMode] = useState<CyberMatRgbMode>('dual');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('iso');
  const [webglError, setWebglError] = useState<boolean>(false);
  const [blueprintZoomOpen, setBlueprintZoomOpen] = useState<boolean>(false);

  const targetsRef = useRef<ControlTargetState>({
    mode: 'mat',
    explode: 0,
    rgbMode: 'dual',
    autoRotate: true,
    cameraGoal: null,
  });

  const wakeRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    targetsRef.current.mode = mode;
    targetsRef.current.explode = explode;
    targetsRef.current.rgbMode = rgbMode;
    targetsRef.current.autoRotate = autoRotate;
    wakeRenderRef.current?.();
  }, [mode, explode, rgbMode, autoRotate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBlueprintZoomOpen(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!blueprintZoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [blueprintZoomOpen]);

  const handleSelectMode = (nextMode: CyberMatMode) => {
    setMode(nextMode);
    setActivePreset('iso');
    setExplode(nextMode === 'crossSection' ? 0.6 : 0);
    targetsRef.current.cameraGoal = CAMERA_PRESETS[nextMode].iso;
    wakeRenderRef.current?.();
  };

  const handlePreset = (presetKey: CameraPresetKey) => {
    setActivePreset(presetKey);
    targetsRef.current.cameraGoal = CAMERA_PRESETS[mode][presetKey];
    wakeRenderRef.current?.();
  };

  const handleReset = () => {
    setActivePreset('iso');
    setExplode(mode === 'crossSection' ? 0.6 : 0);
    setRgbMode('dual');
    targetsRef.current.cameraGoal = CAMERA_PRESETS[mode].iso;
    wakeRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071323);
    scene.fog = new THREE.FogExp2(0x071323, 0.052);

    // Mandatory studio environment reflection map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.mat.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.mat.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 9.5;
    // Allow full 360° orbit including underside inspection of anti-slip rubber pattern
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI - 0.12;
    controls.autoRotate = !isSoftwareGl && targetsRef.current.autoRotate;
    controls.autoRotateSpeed = 0.78;
    controls.update();

    // Warm/cool 3-point studio rig
    const hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x0b1628, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    keyLight.position.set(4.8, 6.5, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.8;
      keyLight.shadow.camera.right = 3.8;
      keyLight.shadow.camera.top = 3.8;
      keyLight.shadow.camera.bottom = -3.8;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimCyan.position.set(-4.6, 3.0, -3.5);
    scene.add(rimCyan);

    const rimMagenta = new THREE.DirectionalLight(0xd946ef, 0.68);
    rimMagenta.position.set(4.4, 2.2, -3.8);
    scene.add(rimMagenta);

    const undersideFill = new THREE.DirectionalLight(0x94a3b8, 0.85);
    undersideFill.position.set(0, -4.5, 1.5);
    scene.add(undersideFill);

    // GPU studio softbox panels
    const softboxes: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topPanel = new THREE.RectAreaLight(0xffffff, 1.65, 6.0, 2.4);
      topPanel.position.set(0, 5.4, 1.2);
      topPanel.lookAt(0, 0.1, 0);
      scene.add(topPanel);
      softboxes.push(topPanel);

      const accentPanel = new THREE.RectAreaLight(0xfde68a, 0.9, 3.4, 1.2);
      accentPanel.position.set(3.8, 2.1, 2.8);
      accentPanel.lookAt(0, 0.1, 0);
      scene.add(accentPanel);
      softboxes.push(accentPanel);
    }

    // Turntable ring & soft contact shadow
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const turntableTex = createTurntableTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    const turntableGeo = new THREE.PlaneGeometry(6.4, 6.4);
    const turntableMat = new THREE.MeshBasicMaterial({
      map: turntableTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const turntableMesh = new THREE.Mesh(turntableGeo, turntableMat);
    turntableMesh.rotation.x = -Math.PI / 2;
    turntableMesh.position.y = -0.025;
    scene.add(turntableMesh);

    const shadowGeo = new THREE.PlaneGeometry(5.8, 3.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -0.015;
    scene.add(shadowMesh);

    const stageDiskGeo = new THREE.CylinderGeometry(3.45, 3.58, 0.08, 64);
    const stageDiskMat = new THREE.MeshStandardMaterial({
      color: 0x0b1a2e,
      metalness: 0.52,
      roughness: 0.66,
    });
    const stageDisk = new THREE.Mesh(stageDiskGeo, stageDiskMat);
    stageDisk.position.y = -0.072;
    stageDisk.receiveShadow = true;
    scene.add(stageDisk);

    // Build all 3 Cyber-Mat procedural 3D modes
    const model: CyberMatModelBundle = buildCyberMatModel(maxAniso, isSoftwareGl);
    scene.add(model.matRoot, model.crossSectionRoot, model.moduleRoot);
    model.crossSectionRoot.visible = false;
    model.moduleRoot.visible = false;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let curExplode = targetsRef.current.explode;
    let lastRgbMode: CyberMatRgbMode = targetsRef.current.rgbMode;
    let lastMode: CyberMatMode = targetsRef.current.mode;

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let needsContinuous = false;

    const cancelCameraGoal = () => {
      targetsRef.current.cameraGoal = null;
    };
    controls.addEventListener('start', cancelCameraGoal);

    const stepSimulation = (dt: number, elapsed: number): boolean => {
      const target = targetsRef.current;
      let active = false;

      // Hide solid floor disk/shadow when orbiting underneath so anti-slip pattern is completely unobstructed
      const aboveFloor = camera.position.y > -0.02;
      stageDisk.visible = aboveFloor;
      turntableMesh.visible = aboveFloor;
      shadowMesh.visible = aboveFloor;

      if (target.mode !== lastMode) {
        lastMode = target.mode;
        model.matRoot.visible = target.mode === 'mat';
        model.crossSectionRoot.visible = target.mode === 'crossSection';
        model.moduleRoot.visible = target.mode === 'module';
        shadowMesh.scale.set(
          target.mode === 'mat' ? 1 : target.mode === 'crossSection' ? 0.65 : 0.72,
          target.mode === 'mat' ? 1 : target.mode === 'crossSection' ? 0.92 : 0.85,
          1
        );
        active = true;
      }

      if (target.rgbMode !== lastRgbMode) {
        lastRgbMode = target.rgbMode;
        model.setRgbMode(target.rgbMode);
        active = true;
      }

      // Smooth damped exploded-view layer separation
      const nextExplode = THREE.MathUtils.damp(curExplode, target.explode, 7.2, dt);
      if (Math.abs(nextExplode - target.explode) > 0.002) active = true;
      curExplode = Math.abs(nextExplode - target.explode) <= 0.002 ? target.explode : nextExplode;

      // Full mat layers explode vertically
      model.matRubberLayer.position.y = -curExplode * 0.24;
      model.matFiberLayer.position.y = curExplode * 0.16;
      model.matFabricLayer.position.y = curExplode * 0.56;
      model.matModuleLayer.position.set(0, curExplode * 0.18, -curExplode * 0.22);

      // Cross-section corner hero explodes exactly like blueprint diagram 1 / 2 / 3
      model.csRubberLayer.position.y = -curExplode * 0.28;
      model.csFiberLayer.position.y = curExplode * 0.24;
      model.csFabricLayer.position.y = curExplode * 0.72;

      // Module hero slides detachable braided USB-C plug outward
      model.modCablePlugGroup.position.z = -curExplode * 0.62;

      // Smooth camera preset glide
      if (target.cameraGoal) {
        _targetPos.set(...target.cameraGoal.pos);
        _targetLook.set(...target.cameraGoal.target);
        const factor = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(_targetPos, factor);
        controls.target.lerp(_targetLook, factor);
        if (
          camera.position.distanceTo(_targetPos) < 0.02 &&
          controls.target.distanceTo(_targetLook) < 0.02
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          target.cameraGoal = null;
        } else {
          active = true;
        }
      }

      controls.autoRotate = !isSoftwareGl && target.autoRotate && !target.cameraGoal;
      if (controls.autoRotate) active = true;

      if (!isSoftwareGl && target.rgbMode === 'dual') {
        model.updatePulse(elapsed);
        active = true;
      }

      return active;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, clock.getDelta() || 0.016);
        const elapsed = clock.getElapsedTime();
        needsContinuous = stepSimulation(dt, elapsed);
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsContinuous)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    wakeRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      wakeRenderRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.removeEventListener('start', cancelCameraGoal);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      model.dispose();
      turntableGeo.dispose();
      turntableMat.dispose();
      turntableTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      contactShadowTex.dispose();
      stageDiskGeo.dispose();
      stageDiskMat.dispose();
      softboxes.forEach((l) => l.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentPresets = CAMERA_PRESETS[mode];
  const presetEntries = Object.entries(currentPresets) as [
    CameraPresetKey,
    { label: string }
  ][];

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#D6B45A]/45 bg-[#071323] lg:flex-row">
      {/* Left: Live 360° Interactive Three.js Viewport */}
      <div className="relative h-[480px] flex-1 overflow-hidden bg-[#071323] sm:h-[580px] lg:h-[640px]">
        <div
          ref={mountRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="โมเดล 3 มิติ CYBER-MAT Extended Gaming Desk Mat หมุนได้ 360 องศา"
        />

        {webglError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#071323] p-6 text-center">
            <img
              src={CYBER_MAT_BLUEPRINT_IMAGE}
              alt="CYBER-MAT Extended Gaming Desk Mat Blueprint"
              className="max-h-[75%] w-auto rounded-xl border border-[#D6B45A]/40 object-contain"
            />
            <p className="mt-4 text-sm text-[#CBD5E1]">
              เบราว์เซอร์ของคุณไม่รองรับการแสดงผล 3D WebGL แสดงภาพแปลนพิมพ์เขียวความละเอียดสูงแทน
            </p>
          </div>
        )}

        {/* Minimal Top-Left Identity */}
        <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1">
          <span className="font-mono-num text-[11px] font-semibold tracking-wider text-[#D6B45A]">
            001 / 150 · WORLDWIDE LIMITED
          </span>
          <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
            CYBER-MAT Extended RGB
          </h2>
          <span className="text-xs text-[#94A3B8]">
            ลากเพื่อหมุน 360° · พลิกดูฐานกันลื่นด้านล่างได้ · เลื่อนล้อเมาส์ซูม
          </span>
        </div>

        {/* Collapsible Unified Bottom Control Dock (NO backdrop-filter over WebGL!) */}
        <div className="absolute bottom-4 left-1/2 z-20 w-[min(900px,calc(100%-24px))] -translate-x-1/2">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 border-[#D6B45A]/40 bg-[#0A182B]/94 px-3.5 py-1.5 text-[11px] font-semibold text-[#D6B45A] transition-colors hover:bg-[#10243E] hover:text-white"
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>ซ่อนแถบควบคุม (H)</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>แสดงแถบควบคุม 3D (H)</span>
                </>
              )}
            </button>
          </div>

          <div
            className={`overflow-hidden rounded-2xl border border-[#D6B45A]/35 bg-[#0A182B]/95 shadow-[0_18px_48px_rgba(0,0,0,0.65)] transition-[transform,opacity] duration-200 ${
              dockOpen
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-[115%] opacity-0'
            }`}
          >
            <div className="flex flex-col gap-3 p-3 sm:p-3.5">
              {/* Row 1: Model Mode Switcher + Camera Presets */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="เลือกชิ้นส่วนโมเดลแผ่นรองเมาส์ 3 มิติ"
                  className="flex flex-wrap items-center gap-1 rounded-lg bg-[#060F1C] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'mat'}
                    onClick={() => handleSelectMode('mat')}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'mat'
                        ? 'bg-[#D6B45A] text-[#071323]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    แผ่นรองเมาส์ 900×400
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'crossSection'}
                    onClick={() => handleSelectMode('crossSection')}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'crossSection'
                        ? 'bg-[#D6B45A] text-[#071323]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    ตัดขวาง 3 ชั้น
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'module'}
                    onClick={() => handleSelectMode('module')}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'module'
                        ? 'bg-[#D6B45A] text-[#071323]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    โมดูล USB-C
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {presetEntries.map(([key, info]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handlePreset(key)}
                      className={`cursor-pointer whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        activePreset === key
                          ? 'border-[#00E5FF] bg-[#122944] text-[#00E5FF]'
                          : 'border-white/10 bg-[#060F1C] text-[#CBD5E1] hover:border-[#D6B45A] hover:text-white'
                      }`}
                    >
                      {info.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Exploded Layer Slider + Playback / RGB / Reset */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                <div className="flex min-w-[200px] flex-1 flex-wrap items-center gap-4">
                  <label className="flex min-w-[160px] flex-1 items-center gap-2.5 text-[11px] font-semibold text-[#CBD5E1]">
                    <Layers className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                    <span className="whitespace-nowrap">
                      {mode === 'module' ? 'ถอดสาย USB-C' : 'แยกชั้นวัสดุ'}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(explode * 100)}
                      onChange={(e) => setExplode(Number(e.target.value) / 100)}
                      className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#152A42] accent-[#00E5FF]"
                    />
                    <span className="font-mono-num w-9 text-right text-[#00E5FF]">
                      {Math.round(explode * 100)}%
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRgbMode((prev) =>
                        prev === 'dual' ? 'gold' : prev === 'gold' ? 'off' : 'dual'
                      )
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#060F1C] px-2.5 text-[11px] font-semibold text-[#CBD5E1] transition-colors hover:border-[#D6B45A] hover:text-white"
                  >
                    <SunMedium className="h-3.5 w-3.5 text-[#D6B45A]" />
                    <span>
                      ไฟ: {rgbMode === 'dual' ? 'Dual-Zone' : rgbMode === 'gold' ? 'Gold' : 'ปิด'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoRotate((prev) => !prev)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                      autoRotate
                        ? 'border-[#00E5FF] bg-[#122944] text-[#00E5FF]'
                        : 'border-white/15 bg-[#060F1C] text-[#CBD5E1] hover:border-[#D6B45A] hover:text-white'
                    }`}
                  >
                    {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{autoRotate ? 'หยุดหมุน' : 'หมุน 360°'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="รีเซ็ตมุมมอง 3 มิติ"
                    className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-white/15 bg-[#060F1C] px-2.5 text-[11px] font-semibold text-[#CBD5E1] transition-colors hover:border-[#D6B45A] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>รีเซ็ต</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Framed Cyber-Mat Blueprint Reference Image inside the 360° Container */}
      <aside
        aria-label="ภาพแปลนต้นแบบ CYBER-MAT Extended Gaming Desk Mat"
        className="flex shrink-0 flex-col justify-between border-t border-[#D6B45A]/30 bg-[#0A182B] p-4 lg:w-[350px] lg:border-t-0 lg:border-l xl:w-[400px]"
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="font-mono-num text-[11px] font-semibold text-[#D6B45A]">
                900 × 400 × 4 มม. · R=15mm
              </p>
              <h3 className="font-display text-sm font-bold text-white">
                แบบอ้างอิงแผ่นรองเมาส์ CYBER-MAT
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setBlueprintZoomOpen(true)}
              aria-label="ขยายดูรูปแปลนแผ่นรองเมาส์แบบเต็มตา"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-white/15 bg-[#060F1C] px-2.5 text-[11px] font-semibold text-[#00E5FF] transition-colors hover:border-[#D6B45A] hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ขยายรูป</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBlueprintZoomOpen(true)}
            className="group relative mt-3 block w-full cursor-pointer overflow-hidden rounded-xl border border-[#D6B45A]/45 bg-[#060F1C] p-1.5 transition-colors hover:border-[#00E5FF]"
          >
            <img
              src={CYBER_MAT_BLUEPRINT_IMAGE}
              alt="แปลนวิศวกรรม CYBER-MAT Extended Gaming Desk Mat 900x400x4 มม."
              referrerPolicy="no-referrer"
              className="h-auto w-full rounded-lg object-contain transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </button>

          <dl className="mt-4 divide-y divide-white/10 text-xs">
            <div className="flex items-center justify-between gap-2 py-2">
              <dt className="text-[#94A3B8]">ชั้นที่ 1 (บน)</dt>
              <dd className="font-semibold text-white">Micro-Weave กันน้ำ</dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2">
              <dt className="text-[#94A3B8]">ชั้นที่ 2 (ขอบ)</dt>
              <dd className="font-semibold text-[#D6B45A]">Dual-Zone RGB + เย็บกันลุ่ย</dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2">
              <dt className="text-[#94A3B8]">ชั้นที่ 3 (ฐาน)</dt>
              <dd className="font-semibold text-white">ยางกันลื่น 4 มม. + USB-C</dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          onClick={() => handleSelectMode('crossSection')}
          className={`mt-4 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
            mode === 'crossSection'
              ? 'border-[#D6B45A] bg-[#D6B45A] text-[#071323]'
              : 'border-[#D6B45A]/60 bg-[#12263F] text-[#F5DE96] hover:border-[#00E5FF] hover:text-white'
          }`}
        >
          {mode === 'crossSection'
            ? 'กำลังแสดงโมเดลตัดขวาง 3 ชั้น'
            : 'สลับไปดูภาพตัดขวาง 3 ชั้นแบบ 3D'}
        </button>
      </aside>

      {/* Full-Viewport Zoom Lightbox for Cyber-Mat Blueprint */}
      {blueprintZoomOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ภาพแปลน CYBER-MAT Extended Gaming Desk Mat ขนาดเต็ม"
            onClick={() => setBlueprintZoomOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#D6B45A]/50 bg-[#071323] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    CYBER-MAT Extended Gaming Desk Mat · Technical Plan &amp; Engineering Spec
                  </h3>
                  <p className="font-mono-num text-xs text-[#D6B45A]">
                    LIMITED 150 UNITS WORLDWIDE · 900 × 400 × 4 MM · R=15MM
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBlueprintZoomOpen(false)}
                  aria-label="ปิดหน้าต่างดูภาพขยาย"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#10243E] text-white transition-colors hover:border-[#D6B45A] hover:text-[#D6B45A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto bg-[#050C17] p-4">
                <img
                  src={CYBER_MAT_BLUEPRINT_IMAGE}
                  alt="ภาพแปลน CYBER-MAT Extended Gaming Desk Mat ขนาดเต็ม"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-[78vh] w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
