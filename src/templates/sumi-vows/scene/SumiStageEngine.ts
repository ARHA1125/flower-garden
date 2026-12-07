import * as THREE from "three";
import {
  SUMI_THEME_PRESETS,
  type SumiThemePresetKey,
} from "@/templates/sumi-vows/config/wedding";
import { createSumiWeddingTextures, type SumiWeddingTextures } from "./sumiPainter";
import {
  DIORAMA_FRAGMENT_SHADER,
  DIORAMA_VERTEX_SHADER,
  PETALS_FRAGMENT_SHADER,
  PETALS_VERTEX_SHADER,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
  WAVE_FRAGMENT_SHADER,
  WAVE_VERTEX_SHADER,
} from "./shaders";

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function bellCurve(
  x: number,
  start: number,
  peakIn: number,
  peakOut: number,
  end: number
): number {
  return smoothstep(start, peakIn, x) * (1 - smoothstep(peakOut, end, x));
}

export interface SumiStageState {
  scrollProgress: number;
  calmMotion: boolean;
  presetKey?: SumiThemePresetKey;
}

interface DioramaLayer {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  basePos: THREE.Vector3;
}

export class SumiStageEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: SumiWeddingTextures;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly waveMaterial: THREE.ShaderMaterial;
  private readonly petalsMaterial: THREE.ShaderMaterial;
  private readonly layers: Record<string, DioramaLayer>;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly accentColor = new THREE.Color(
    SUMI_THEME_PRESETS.vermilion.accentHex
  );
  private readonly bloomColor = new THREE.Color(
    SUMI_THEME_PRESETS.vermilion.bloomHex
  );
  private readonly horizonTint = new THREE.Vector3(
    ...SUMI_THEME_PRESETS.vermilion.horizonRgb
  );
  private activePreset: SumiThemePresetKey = "vermilion";

  private rafId = 0;
  private elapsed = 0;
  private lastTimestamp = 0;
  private targetScroll = 0;
  private smoothScroll = 0;
  private calmMotion = false;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private rippleTime = 99;
  private chimePulse = 0;
  private disposed = false;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });

    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
    );
    this.renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const initialAspect =
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(initialAspect),
      initialAspect,
      0.1,
      120
    );
    this.camera.position.set(0, 2.35, 8.6);

    this.textures = createSumiWeddingTextures();

    // 1. Bright archival cotton-paper sumi sky
    const skyGeo = new THREE.PlaneGeometry(90, 56, 1, 1);
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uGarden: { value: 0 },
        uCelebration: { value: 0 },
        uTwilight: { value: 0 },
        uChimeGlow: { value: 0 },
        uHorizonTint: { value: this.horizonTint },
      },
    });
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMaterial);
    skyMesh.position.set(0, 5.2, -34);
    this.scene.add(skyMesh);
    this.geometries.push(skyGeo);
    this.materials.push(this.skyMaterial);

    // 2. High-subdivision smooth organic silk-water wave plane (zero low-poly facets)
    const waveSegs = isMobile ? 104 : 172;
    const waveGeo = new THREE.PlaneGeometry(56, 48, waveSegs, waveSegs);
    waveGeo.rotateX(-Math.PI / 2);
    this.waveMaterial = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWaveAmp: { value: 0.34 },
        uCalm: { value: 0 },
        uCelebration: { value: 0 },
        uTwilight: { value: 0 },
        uChimeGlow: { value: 0 },
        uRippleTime: { value: 99 },
        uRippleCenter: { value: new THREE.Vector2(0, -4.5) },
        uCameraPos: { value: new THREE.Vector3() },
        uAccentColor: { value: this.accentColor },
      },
    });
    const waveMesh = new THREE.Mesh(waveGeo, this.waveMaterial);
    waveMesh.position.set(0, -0.55, -8);
    this.scene.add(waveMesh);
    this.geometries.push(waveGeo);
    this.materials.push(this.waveMaterial);

    // 3. Staggered sunlit sumi-e & copperplate wedding diorama planes
    this.layers = {
      hills: this.createDioramaLayer(
        this.textures.distantHills,
        42,
        18,
        new THREE.Vector3(0, 3.8, -25),
        0.03
      ),
      blossomLeft: this.createDioramaLayer(
        this.textures.blossomLeft,
        13.5,
        10.5,
        new THREE.Vector3(-4.2, 4.35, -4.5),
        0.16
      ),
      blossomRight: this.createDioramaLayer(
        this.textures.blossomRight,
        13.5,
        10.5,
        new THREE.Vector3(4.2, 4.55, -5.2),
        0.18
      ),
      cranes: this.createDioramaLayer(
        this.textures.twinCranes,
        16.5,
        10.2,
        new THREE.Vector3(0.4, 3.9, -11.5),
        0.12
      ),
      arch: this.createDioramaLayer(
        this.textures.courtyardArch,
        16.2,
        13.8,
        new THREE.Vector3(0, 2.55, -9.2),
        0.04
      ),
      lanterns: this.createDioramaLayer(
        this.textures.festiveLanterns,
        18.0,
        10.4,
        new THREE.Vector3(0, 4.1, -7.8),
        0.15
      ),
      chime: this.createDioramaLayer(
        this.textures.weddingChime,
        6.4,
        6.4,
        new THREE.Vector3(0.15, 2.35, -3.6),
        0.11
      ),
    };

    // 4. Floating sumi-ink & vermilion blossom petals particle field
    const petalCount = isMobile ? 160 : 340;
    const positions = new Float32Array(petalCount * 3);
    const scales = new Float32Array(petalCount);
    const phases = new Float32Array(petalCount);
    const tints = new Float32Array(petalCount);
    for (let i = 0; i < petalCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = -16 + Math.random() * 22;
      scales[i] = 0.65 + Math.random() * 1.1;
      phases[i] = Math.random();
      tints[i] = Math.random();
    }

    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    petalGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    petalGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    petalGeo.setAttribute("aTint", new THREE.BufferAttribute(tints, 1));

    this.petalsMaterial = new THREE.ShaderMaterial({
      vertexShader: PETALS_VERTEX_SHADER,
      fragmentShader: PETALS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCelebration: { value: 0 },
        uCalm: { value: 0 },
        uAccentColor: { value: this.bloomColor },
      },
    });
    const petals = new THREE.Points(petalGeo, this.petalsMaterial);
    this.scene.add(petals);
    this.geometries.push(petalGeo);
    this.materials.push(this.petalsMaterial);

    window.addEventListener("resize", this.handleResize);
    window.addEventListener("pointermove", this.handlePointerMove, {
      passive: true,
    });

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private createDioramaLayer(
    texture: THREE.CanvasTexture,
    width: number,
    height: number,
    basePos: THREE.Vector3,
    sway: number
  ): DioramaLayer {
    const geo = new THREE.PlaneGeometry(width, height, 16, 12);
    const mat = new THREE.ShaderMaterial({
      vertexShader: DIORAMA_VERTEX_SHADER,
      fragmentShader: DIORAMA_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uSway: { value: sway },
        uCalm: { value: 0 },
        uOpacity: { value: 0 },
        uCelebration: { value: 0 },
        uPulse: { value: 0 },
        uAccentColor: { value: this.bloomColor },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(basePos);
    this.scene.add(mesh);
    this.geometries.push(geo);
    this.materials.push(mat);
    return { mesh, material: mat, basePos };
  }

  public setState(state: SumiStageState): void {
    this.targetScroll = clamp01(state.scrollProgress);
    this.calmMotion = state.calmMotion;
    if (state.presetKey && state.presetKey !== this.activePreset) {
      this.activePreset = state.presetKey;
      const palette = SUMI_THEME_PRESETS[state.presetKey];
      this.accentColor.set(palette.accentHex);
      this.bloomColor.set(palette.bloomHex);
      this.horizonTint.set(...palette.horizonRgb);
    }
  }

  public triggerCelebrationChime(): void {
    this.rippleTime = 0.001;
    this.chimePulse = 1.0;
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect < 0.85) {
      return Math.min(66, 46 + (0.85 - aspect) * 42);
    }
    return 46;
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.calmMotion || event.pointerType === "touch") return;
    this.pointerX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.pointerY = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  private readonly loop = (timestamp: number): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.loop);

    const dt = Math.min(
      0.05,
      Math.max(0.001, (timestamp - this.lastTimestamp) / 1000)
    );
    this.lastTimestamp = timestamp;
    this.elapsed += dt;

    const lerpSpeed = this.calmMotion ? 10 : 6.0;
    this.smoothScroll +=
      (this.targetScroll - this.smoothScroll) * Math.min(1, dt * lerpSpeed);
    const targetPX = this.calmMotion ? 0 : this.pointerX;
    const targetPY = this.calmMotion ? 0 : this.pointerY;
    this.smoothPointerX +=
      (targetPX - this.smoothPointerX) * Math.min(1, dt * 3.5);
    this.smoothPointerY +=
      (targetPY - this.smoothPointerY) * Math.min(1, dt * 3.5);

    const p = this.smoothScroll;

    // Joyful narrative progression across the wedding day (0..1)
    const garden = bellCurve(p, 0.08, 0.24, 0.52, 0.68);
    const celebration = bellCurve(p, 0.38, 0.54, 0.78, 0.92);
    const chimeFocus = bellCurve(p, 0.52, 0.64, 0.80, 0.92);
    const twilight = smoothstep(0.78, 0.96, p);

    if (this.rippleTime < 6.5) {
      this.rippleTime += dt;
    }
    this.chimePulse = Math.max(0, this.chimePulse - dt * 0.72);

    const calmVal = this.calmMotion ? 1 : 0;
    const motionMult = this.calmMotion ? 0 : 1;

    // Smooth joyful camera glide above the silk pond and courtyard
    const baseY = 2.35 + garden * 0.55 - chimeFocus * 0.35 + twilight * 0.35;
    const baseZ = 8.6 - p * 2.6 - chimeFocus * 1.1 + twilight * 1.4;
    const gentleFloat = Math.sin(this.elapsed * 0.72) * 0.09 * motionMult;

    this.camera.position.set(
      this.smoothPointerX * 0.55 + Math.sin(p * Math.PI * 2) * 0.35 * motionMult,
      baseY + gentleFloat - this.smoothPointerY * 0.28,
      baseZ
    );
    this.camera.lookAt(
      this.smoothPointerX * 0.2,
      baseY - 0.45,
      -8.5
    );

    // Update sky uniforms
    this.skyMaterial.uniforms.uTime.value = this.elapsed;
    this.skyMaterial.uniforms.uScroll.value = p;
    this.skyMaterial.uniforms.uGarden.value = garden;
    this.skyMaterial.uniforms.uCelebration.value = celebration;
    this.skyMaterial.uniforms.uTwilight.value = twilight;
    this.skyMaterial.uniforms.uChimeGlow.value = this.chimePulse;

    // Update high-subdivision cross-hatched silk water uniforms
    this.waveMaterial.uniforms.uTime.value = this.elapsed;
    this.waveMaterial.uniforms.uWaveAmp.value = 0.26 + celebration * 0.16;
    this.waveMaterial.uniforms.uCalm.value = calmVal;
    this.waveMaterial.uniforms.uCelebration.value = celebration;
    this.waveMaterial.uniforms.uTwilight.value = twilight;
    this.waveMaterial.uniforms.uChimeGlow.value =
      chimeFocus * 0.35 + this.chimePulse * 0.9;
    this.waveMaterial.uniforms.uRippleTime.value = this.rippleTime;
    this.waveMaterial.uniforms.uCameraPos.value.copy(this.camera.position);

    // Update drifting blossom petals
    this.petalsMaterial.uniforms.uTime.value = this.elapsed;
    this.petalsMaterial.uniforms.uCelebration.value = celebration;
    this.petalsMaterial.uniforms.uCalm.value = calmVal;

    // Choreograph sumi-e 3D depth planes
    this.updateLayer("hills", 0.92, celebration, 0, calmVal);

    const blossomOp = 0.92 - smoothstep(0.44, 0.72, p) * 0.45;
    this.updateLayer("blossomLeft", blossomOp, celebration, 0, calmVal);
    this.layers.blossomLeft.mesh.position.x =
      this.layers.blossomLeft.basePos.x - p * 2.2;

    this.updateLayer("blossomRight", blossomOp, celebration, 0, calmVal);
    this.layers.blossomRight.mesh.position.x =
      this.layers.blossomRight.basePos.x + p * 2.2;

    const cranesOp = bellCurve(p, 0.05, 0.18, 0.44, 0.58);
    this.updateLayer("cranes", cranesOp, celebration, 0, calmVal);
    this.layers.cranes.mesh.position.x =
      this.layers.cranes.basePos.x + (p - 0.25) * 5.2 + Math.sin(this.elapsed * 0.45) * 0.45 * motionMult;
    this.layers.cranes.mesh.position.y =
      this.layers.cranes.basePos.y + Math.sin(this.elapsed * 0.9) * 0.18 * motionMult;

    const archOp = bellCurve(p, 0.24, 0.38, 0.66, 0.80);
    this.updateLayer("arch", archOp, celebration, 0, calmVal);
    this.layers.arch.mesh.position.z =
      this.layers.arch.basePos.z + (p - 0.45) * 3.2;

    const lanternsOp = smoothstep(0.48, 0.66, p) * 0.92;
    this.updateLayer("lanterns", lanternsOp, celebration, this.chimePulse * 0.4, calmVal);
    this.layers.lanterns.mesh.position.y =
      this.layers.lanterns.basePos.y + Math.sin(this.elapsed * 0.65) * 0.12 * motionMult;

    this.updateLayer("chime", chimeFocus * 0.95, celebration, this.chimePulse, calmVal);
    this.layers.chime.mesh.rotation.z =
      Math.sin(this.elapsed * 1.4) * (0.04 + this.chimePulse * 0.16) * motionMult;

    this.renderer.render(this.scene, this.camera);
  };

  private updateLayer(
    key: string,
    opacity: number,
    celebration: number,
    pulse: number,
    calmVal: number
  ): void {
    const layer = this.layers[key];
    if (!layer) return;
    const clamped = clamp01(opacity);
    layer.mesh.visible = clamped > 0.01;
    layer.material.uniforms.uTime.value = this.elapsed;
    layer.material.uniforms.uOpacity.value = clamped;
    layer.material.uniforms.uCelebration.value = celebration;
    layer.material.uniforms.uPulse.value = pulse;
    layer.material.uniforms.uCalm.value = calmVal;
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("pointermove", this.handlePointerMove);

    for (const geo of this.geometries) {
      geo.dispose();
    }
    for (const mat of this.materials) {
      mat.dispose();
    }
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}
