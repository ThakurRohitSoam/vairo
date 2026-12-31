import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ProductItem } from '../../types';
import {
  GarmentMaterialType,
  PrintTechniqueType,
  LoadedProductModel,
  MATERIAL_PRESETS,
  createSurfaceMaps,
  loadProductModel,
  resolveModelManifest,
} from './productModels';

export type LightingPreset = 'studio' | 'warm' | 'darkroom';
export type CameraPreset = 'front' | 'back' | 'side' | 'three-quarter' | 'reset';

export interface ProductScene3DHandle {
  captureSnapshot: () => string | null;
  setCameraPreset: (preset: CameraPreset) => void;
}

export interface ProductScene3DProps {
  product: ProductItem;
  colorHex: string;
  materialType: GarmentMaterialType;
  printTechnique: PrintTechniqueType;
  lightingPreset: LightingPreset;
  autoRotate?: boolean;
  frontCanvas?: HTMLCanvasElement | null;
  backCanvas?: HTMLCanvasElement | null;
  /** Bump this counter when canvas contents change in-place so textures re-upload */
  textureRevision?: number;
  fallbackArtworkUrl?: string;
  onModelLoaded?: (info: { source: 'glb' | 'procedural'; modelPath: string; label: string }) => void;
  className?: string;
}

interface LightingConfig {
  bg: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  floorTint: number;
  floorOpacity: number;
}

const LIGHTING_CONFIGS: Record<LightingPreset, LightingConfig> = {
  studio: {
    bg: 0xeef2f6,
    fog: 0xeef2f6,
    hemiSky: 0xffffff,
    hemiGround: 0xcbd5e1,
    hemiIntensity: 1.05,
    keyColor: 0xfff8f0,
    keyIntensity: 2.3,
    rimColor: 0xdbeafe,
    rimIntensity: 0.95,
    exposure: 1.08,
    floorTint: 0x0f172a,
    floorOpacity: 0.14,
  },
  warm: {
    bg: 0xf4eee6,
    fog: 0xf4eee6,
    hemiSky: 0xfff6e8,
    hemiGround: 0xd6c7b4,
    hemiIntensity: 1.0,
    keyColor: 0xffd7a8,
    keyIntensity: 2.6,
    rimColor: 0xfde68a,
    rimIntensity: 0.75,
    exposure: 1.1,
    floorTint: 0x451a03,
    floorOpacity: 0.14,
  },
  darkroom: {
    bg: 0x0f172a,
    fog: 0x0f172a,
    hemiSky: 0x94a3b8,
    hemiGround: 0x020617,
    hemiIntensity: 0.75,
    keyColor: 0xf8fafc,
    keyIntensity: 2.5,
    rimColor: 0x60a5fa,
    rimIntensity: 1.35,
    exposure: 1.04,
    floorTint: 0x000000,
    floorOpacity: 0.36,
  },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  front: { pos: [0, 1.02, 3.25], target: [0, 0.92, 0] },
  back: { pos: [0, 1.02, -3.25], target: [0, 0.92, 0] },
  side: { pos: [3.15, 1.02, 0.1], target: [0, 0.92, 0] },
  'three-quarter': { pos: [1.95, 1.18, 2.7], target: [0, 0.92, 0] },
  reset: { pos: [0.85, 1.12, 3.2], target: [0, 0.92, 0] },
};

function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.92)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export const ProductScene3D = forwardRef<ProductScene3DHandle, ProductScene3DProps>(
  (
    {
      product,
      colorHex,
      materialType,
      printTechnique,
      lightingPreset,
      autoRotate = false,
      frontCanvas,
      backCanvas,
      textureRevision = 0,
      fallbackArtworkUrl,
      onModelLoaded,
      className = '',
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextError, setContextError] = useState<string | null>(null);
    const [isModelLoading, setIsModelLoading] = useState<boolean>(true);

    // Refs to keep Three.js instance accessible from reactive prop effects
    const sceneRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      hemiLight: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      rimLight: THREE.DirectionalLight;
      shadowMat: THREE.MeshBasicMaterial;
      modelRoot: THREE.Group;
      currentModel: LoadedProductModel | null;
      frontTex: THREE.Texture | null;
      backTex: THREE.Texture | null;
      surfaceMaps: { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null;
      isSoftwareGl: boolean;
      maxAnisotropy: number;
      requestRender: () => void;
      applyPreset: (preset: CameraPreset) => void;
    } | null>(null);

    const requestRenderRef = useRef<() => void>(() => {});
    const autoRotateRef = useRef<boolean>(autoRotate);
    autoRotateRef.current = autoRotate;

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const ctx = sceneRef.current;
        if (!ctx) return null;
        try {
          ctx.renderer.render(ctx.scene, ctx.camera);
          return ctx.renderer.domElement.toDataURL('image/png');
        } catch {
          return null;
        }
      },
      setCameraPreset: (preset: CameraPreset) => {
        sceneRef.current?.applyPreset(preset);
      },
    }));

    // 1. Mount WebGL scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
      } catch {
        setContextError('WebGL is not available in this browser or device.');
        return;
      }

      const gl = renderer.getContext();
      const isSoftwareGl = detectSoftwareGl(gl);
      const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = LIGHTING_CONFIGS.studio.exposure;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(LIGHTING_CONFIGS.studio.bg);
      scene.fog = new THREE.Fog(LIGHTING_CONFIGS.studio.fog, 7.5, 16);

      // RoomEnvironment for realistic cloth sheen and ceramic reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.85;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
      camera.position.set(...CAMERA_PRESETS.reset.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...CAMERA_PRESETS.reset.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = true;
      controls.panSpeed = 0.65;
      controls.minDistance = 1.65;
      controls.maxDistance = 6.2;
      controls.maxPolarAngle = Math.PI * 0.51; // Keep camera above floor
      controls.minPolarAngle = 0.18;
      controls.update();

      // 3-point studio lighting
      const hemiLight = new THREE.HemisphereLight(
        LIGHTING_CONFIGS.studio.hemiSky,
        LIGHTING_CONFIGS.studio.hemiGround,
        LIGHTING_CONFIGS.studio.hemiIntensity
      );
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(
        LIGHTING_CONFIGS.studio.keyColor,
        LIGHTING_CONFIGS.studio.keyIntensity
      );
      keyLight.position.set(3.2, 4.8, 3.8);
      keyLight.castShadow = !isSoftwareGl;
      if (!isSoftwareGl) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 14;
        const d = 2.4;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.radius = 4;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(
        LIGHTING_CONFIGS.studio.rimColor,
        LIGHTING_CONFIGS.studio.rimIntensity
      );
      rimLight.position.set(-3.4, 3.0, -3.2);
      scene.add(rimLight);

      // Soft studio contact shadow plane at y=0
      const shadowTex = createRadialContactShadowTexture();
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        color: LIGHTING_CONFIGS.studio.floorTint,
        transparent: true,
        opacity: LIGHTING_CONFIGS.studio.floorOpacity,
        depthWrite: false,
      });
      const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.002;
      scene.add(shadowPlane);

      const modelRoot = new THREE.Group();
      scene.add(modelRoot);

      // Smooth preset lerp state
      let presetGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
      let rafId = 0;
      let timeoutId = 0;
      let disposed = false;

      const scheduleFrame = () => {
        if (disposed || rafId || timeoutId) return;
        if (isSoftwareGl) {
          timeoutId = window.setTimeout(() => {
            timeoutId = 0;
            if (!disposed) rafId = window.requestAnimationFrame(drawFrame);
          }, 16);
        } else {
          rafId = window.requestAnimationFrame(drawFrame);
        }
      };

      const drawFrame = () => {
        rafId = 0;
        if (disposed) return;

        let needsMore = false;

        if (presetGoal) {
          const alpha = isSoftwareGl ? 0.35 : 0.14;
          camera.position.lerp(presetGoal.pos, alpha);
          controls.target.lerp(presetGoal.target, alpha);
          if (
            camera.position.distanceTo(presetGoal.pos) < 0.015 &&
            controls.target.distanceTo(presetGoal.target) < 0.015
          ) {
            camera.position.copy(presetGoal.pos);
            controls.target.copy(presetGoal.target);
            presetGoal = null;
          } else {
            needsMore = true;
          }
        }

        if (autoRotateRef.current && !isSoftwareGl && !presetGoal) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 1.6;
          needsMore = true;
        } else {
          controls.autoRotate = false;
        }

        const changed = controls.update();
        if (changed && !isSoftwareGl) {
          needsMore = true;
        }

        renderer.render(scene, camera);

        if (needsMore) {
          scheduleFrame();
        }
      };

      const requestRender = () => {
        scheduleFrame();
      };
      requestRenderRef.current = requestRender;

      const applyPreset = (preset: CameraPreset) => {
        const cfg = CAMERA_PRESETS[preset];
        presetGoal = {
          pos: new THREE.Vector3(...cfg.pos),
          target: new THREE.Vector3(...cfg.target),
        };
        requestRender();
      };

      const onControlStart = () => {
        presetGoal = null;
        requestRender();
      };
      const onControlChange = () => {
        requestRender();
      };
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('change', onControlChange);

      // WebGL context loss safety
      const onContextLost = (e: Event) => {
        e.preventDefault();
        setContextError('3D graphics context paused. Restoring...');
      };
      const onContextRestored = () => {
        setContextError(null);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Resize observer
      const ro = new ResizeObserver(() => {
        if (!container || disposed) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      });
      ro.observe(container);

      sceneRef.current = {
        renderer,
        scene,
        camera,
        controls,
        hemiLight,
        keyLight,
        rimLight,
        shadowMat,
        modelRoot,
        currentModel: null,
        frontTex: null,
        backTex: null,
        surfaceMaps: null,
        isSoftwareGl,
        maxAnisotropy,
        requestRender,
        applyPreset,
      };

      requestRender();

      return () => {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (timeoutId) clearTimeout(timeoutId);
        ro.disconnect();
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('change', onControlChange);
        controls.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        const ctx = sceneRef.current;
        if (ctx) {
          ctx.currentModel?.dispose();
          ctx.frontTex?.dispose();
          ctx.backTex?.dispose();
          ctx.surfaceMaps?.bumpMap.dispose();
          ctx.surfaceMaps?.roughnessMap.dispose();
        }
        shadowTex.dispose();
        shadowMat.dispose();
        shadowPlane.geometry.dispose();
        envRT.dispose();
        renderer.dispose();
        sceneRef.current = null;
      };
    }, []);

    // 2. Load product model when product changes
    const manifest = resolveModelManifest(product);
    useEffect(() => {
      let cancelled = false;
      const ctx = sceneRef.current;
      if (!ctx) return;

      setIsModelLoading(true);
      loadProductModel(manifest, colorHex, materialType).then((loaded) => {
        if (cancelled || !sceneRef.current) {
          loaded.dispose();
          return;
        }
        const cur = sceneRef.current;
        if (cur.currentModel) {
          cur.modelRoot.remove(cur.currentModel.group);
          cur.currentModel.dispose();
        }
        cur.currentModel = loaded;
        cur.modelRoot.add(loaded.group);

        // Apply active surface maps and textures
        applyMaterials(cur, colorHex, materialType);
        applyPrintTextures(cur, frontCanvas ?? null, backCanvas ?? null, fallbackArtworkUrl, printTechnique);

        // Frame model softly based on its bounding box
        const box = new THREE.Box3().setFromObject(loaded.group);
        const center = new THREE.Vector3();
        box.getCenter(center);
        cur.controls.target.set(0, Math.max(0.55, center.y), 0);
        cur.controls.update();

        onModelLoaded?.({
          source: loaded.source,
          modelPath: loaded.modelPath,
          label: manifest.label,
        });
        setIsModelLoading(false);
        cur.requestRender();
      });

      return () => {
        cancelled = true;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [manifest.kind, manifest.glbPath]);

    // 3. Update lighting preset
    useEffect(() => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      const cfg = LIGHTING_CONFIGS[lightingPreset];
      ctx.scene.background = new THREE.Color(cfg.bg);
      ctx.scene.fog = new THREE.Fog(cfg.fog, 7.5, 16);
      ctx.hemiLight.color.setHex(cfg.hemiSky);
      ctx.hemiLight.groundColor.setHex(cfg.hemiGround);
      ctx.hemiLight.intensity = cfg.hemiIntensity;
      ctx.keyLight.color.setHex(cfg.keyColor);
      ctx.keyLight.intensity = cfg.keyIntensity;
      ctx.rimLight.color.setHex(cfg.rimColor);
      ctx.rimLight.intensity = cfg.rimIntensity;
      ctx.shadowMat.color.setHex(cfg.floorTint);
      ctx.shadowMat.opacity = cfg.floorOpacity;
      ctx.renderer.toneMappingExposure = cfg.exposure;
      ctx.requestRender();
    }, [lightingPreset]);

    // 4. Update garment color & material weave maps
    useEffect(() => {
      const ctx = sceneRef.current;
      if (!ctx || !ctx.currentModel) return;
      applyMaterials(ctx, colorHex, materialType);
      ctx.requestRender();
    }, [colorHex, materialType]);

    // 5. Update print textures (canvas or fallback URL) & print finish PBR response
    useEffect(() => {
      const ctx = sceneRef.current;
      if (!ctx || !ctx.currentModel) return;
      applyPrintTextures(ctx, frontCanvas ?? null, backCanvas ?? null, fallbackArtworkUrl, printTechnique);
      ctx.requestRender();
    }, [frontCanvas, backCanvas, textureRevision, fallbackArtworkUrl, printTechnique]);

    // 6. Trigger animation loop when autoRotate changes
    useEffect(() => {
      requestRenderRef.current();
    }, [autoRotate]);

    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {isModelLoading && !contextError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-medium text-slate-600 bg-white/85 px-3 py-1.5 rounded-lg border border-slate-200">
              Loading 3D model...
            </span>
          </div>
        )}

        {contextError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-white p-6 text-center">
            <div className="max-w-sm space-y-2">
              <p className="text-sm font-semibold">3D preview unavailable</p>
              <p className="text-xs text-slate-300">{contextError}</p>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ProductScene3D.displayName = 'ProductScene3D';

function applyMaterials(
  ctx: {
    currentModel: LoadedProductModel | null;
    surfaceMaps: { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null;
    maxAnisotropy: number;
  },
  colorHex: string,
  materialType: GarmentMaterialType
) {
  if (!ctx.currentModel) return;
  const preset = MATERIAL_PRESETS[materialType];

  ctx.surfaceMaps?.bumpMap.dispose();
  ctx.surfaceMaps?.roughnessMap.dispose();
  ctx.surfaceMaps = createSurfaceMaps(materialType, ctx.maxAnisotropy);

  ctx.currentModel.baseMaterials.forEach((mat) => {
    mat.color.set(colorHex);
    mat.roughness = preset.roughness;
    mat.metalness = preset.metalness;
    mat.sheen = preset.sheen;
    mat.sheenRoughness = preset.sheenRoughness;
    mat.clearcoat = preset.clearcoat;
    mat.bumpMap = ctx.surfaceMaps!.bumpMap;
    mat.bumpScale = preset.bumpScale;
    mat.roughnessMap = ctx.surfaceMaps!.roughnessMap;
    mat.needsUpdate = true;
  });
}

function configurePrintFinish(mat: THREE.MeshPhysicalMaterial, technique: PrintTechniqueType) {
  switch (technique) {
    case 'foil':
      mat.roughness = 0.2;
      mat.metalness = 0.82;
      mat.clearcoat = 0.65;
      mat.clearcoatRoughness = 0.18;
      break;
    case 'puff':
      mat.roughness = 0.82;
      mat.metalness = 0.0;
      mat.clearcoat = 0.08;
      break;
    case 'embroidery':
      mat.roughness = 0.92;
      mat.metalness = 0.05;
      mat.sheen = 0.45;
      mat.sheenRoughness = 0.6;
      break;
    case 'dtg':
    default:
      mat.roughness = 0.72;
      mat.metalness = 0.0;
      mat.clearcoat = 0.0;
      break;
  }
  mat.needsUpdate = true;
}

function applyPrintTextures(
  ctx: {
    currentModel: LoadedProductModel | null;
    frontTex: THREE.Texture | null;
    backTex: THREE.Texture | null;
    maxAnisotropy: number;
    requestRender: () => void;
  },
  frontCanvas: HTMLCanvasElement | null,
  backCanvas: HTMLCanvasElement | null,
  fallbackUrl: string | undefined,
  printTechnique: PrintTechniqueType
) {
  const model = ctx.currentModel;
  if (!model) return;

  const setMeshCanvas = (
    mesh: THREE.Mesh | null,
    canvas: HTMLCanvasElement | null,
    slot: 'frontTex' | 'backTex'
  ) => {
    if (!mesh) return;
    const mat = mesh.material as THREE.MeshPhysicalMaterial;
    configurePrintFinish(mat, printTechnique);

    if (canvas) {
      if (ctx[slot] && (ctx[slot] as THREE.CanvasTexture).image === canvas) {
        ctx[slot]!.needsUpdate = true;
      } else {
        ctx[slot]?.dispose();
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = ctx.maxAnisotropy;
        tex.needsUpdate = true;
        ctx[slot] = tex;
        mat.map = tex;
      }
      mesh.visible = true;
      mat.needsUpdate = true;
      return;
    }

    if (slot === 'frontTex' && fallbackUrl) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      loader.load(
        fallbackUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = ctx.maxAnisotropy;
          ctx[slot]?.dispose();
          ctx[slot] = tex;
          mat.map = tex;
          mesh.visible = true;
          mat.needsUpdate = true;
          ctx.requestRender();
        },
        undefined,
        () => {
          mesh.visible = false;
        }
      );
      return;
    }

    mesh.visible = false;
  };

  setMeshCanvas(model.frontPrintMesh, frontCanvas, 'frontTex');
  setMeshCanvas(model.backPrintMesh, backCanvas, 'backTex');
}
