import * as THREE from "three";
import {
  POLAROID_THEME_PRESETS,
  type PolaroidThemePresetKey,
} from "@/templates/polaroid-doodle/config/wedding";
import {
  createSmoothHeartCharmGeometry,
  createSmoothPolaroidFrameGeometry,
} from "./doodlePainter";
import {
  CROSS_HATCH_FRAGMENT,
  CROSS_HATCH_VERTEX,
  PAPER_BACKDROP_FRAGMENT,
  PAPER_BACKDROP_VERTEX,
  PENCIL_DUST_FRAGMENT,
  PENCIL_DUST_VERTEX,
} from "./shaders";

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export interface PolaroidStageState {
  scrollProgress: number;
  calmMotion: boolean;
  presetKey?: PolaroidThemePresetKey;
}

interface FloatingSculpture {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  orbitSpeed: number;
  floatAmp: number;
  scrollParallaxY: number;
  scrollSpin: number;
  phase: number;
}

export class PolaroidStageEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly backdropMaterial: THREE.ShaderMaterial;
  private readonly hatchMaterials: THREE.ShaderMaterial[] = [];
  private readonly hatchSlots: Array<{
    material: THREE.ShaderMaterial;
    slot: "washA" | "washB" | "washC" | "washD";
  }> = [];
  private readonly dustMaterial: THREE.ShaderMaterial;
  private readonly cottonBaseColor = new THREE.Color(
    POLAROID_THEME_PRESETS.sage.cottonBase
  );
  private readonly washAColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.washA);
  private readonly washBColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.washB);
  private readonly washCColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.washC);
  private readonly gridInkColor = new THREE.Color(
    POLAROID_THEME_PRESETS.sage.gridInk
  );
  private readonly dustAColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.dustA);
  private readonly dustBColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.dustB);
  private readonly dustCColor = new THREE.Color(POLAROID_THEME_PRESETS.sage.dustC);
  private activePreset: PolaroidThemePresetKey = "sage";
  private readonly sculptures: FloatingSculpture[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private readonly lightDir = new THREE.Vector3(0.55, 0.72, 0.64).normalize();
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
  private celebrationSpin = 0;
  private disposed = false;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });

    const isMobile = window.innerWidth < 768;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(aspect),
      aspect,
      0.1,
      100
    );
    this.camera.position.set(0, 0.15, 9.8);

    // 1. Fullscreen cotton stationery paper & dot-grid backdrop
    const backdropGeo = new THREE.PlaneGeometry(2, 2);
    this.backdropMaterial = new THREE.ShaderMaterial({
      vertexShader: PAPER_BACKDROP_VERTEX,
      fragmentShader: PAPER_BACKDROP_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uResolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uCottonBase: { value: this.cottonBaseColor },
        uWashA: { value: this.washAColor },
        uWashB: { value: this.washBColor },
        uWashC: { value: this.washCColor },
        uGridInk: { value: this.gridInkColor },
      },
    });
    const backdropMesh = new THREE.Mesh(backdropGeo, this.backdropMaterial);
    backdropMesh.frustumCulled = false;
    backdropMesh.renderOrder = -10;
    this.scene.add(backdropMesh);
    this.geometries.push(backdropGeo);
    this.materials.push(this.backdropMaterial);

    // Palette tokens for GLSL cross-hatched sculptural objects
    const inkColor = new THREE.Color("#1F242D");
    const defaultPalette = POLAROID_THEME_PRESETS.sage;
    const periwinkle = new THREE.Color(defaultPalette.washA);
    const buttercream = new THREE.Color(defaultPalette.washB);
    const blush = new THREE.Color(defaultPalette.washC);
    const sageWash = new THREE.Color(defaultPalette.washD);

    const createHatchMat = (
      accent: THREE.Color,
      slot: "washA" | "washB" | "washC" | "washD",
      hatchScale = 1.0,
      opacity = 0.92
    ): THREE.ShaderMaterial => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: CROSS_HATCH_VERTEX,
        fragmentShader: CROSS_HATCH_FRAGMENT,
        transparent: true,
        uniforms: {
          uBaseColor: { value: this.cottonBaseColor },
          uInkColor: { value: inkColor.clone() },
          uAccentTint: { value: accent.clone() },
          uLightDir: { value: this.lightDir.clone() },
          uHatchScale: { value: hatchScale },
          uOpacity: { value: opacity },
          uTime: { value: 0 },
        },
      });
      this.hatchMaterials.push(mat);
      this.hatchSlots.push({ material: mat, slot });
      this.materials.push(mat);
      return mat;
    };

    const spreadX = isMobile ? 0.56 : 1.0;

    // 2. Intertwined Twin Wedding Rings Sculpture (smooth 48x128 torus)
    const ringGeo = new THREE.TorusGeometry(0.95, 0.135, 42, 120);
    this.geometries.push(ringGeo);
    const ringsGroup = new THREE.Group();
    const ringA = new THREE.Mesh(ringGeo, createHatchMat(buttercream, "washB", 1.05, 0.94));
    const ringB = new THREE.Mesh(ringGeo, createHatchMat(blush, "washC", 1.05, 0.94));
    ringA.position.set(-0.42, 0.08, 0);
    ringA.rotation.set(0.35, 0.4, 0.2);
    ringB.position.set(0.42, -0.08, 0.08);
    ringB.rotation.set(-0.42, -0.35, 0.95);
    ringsGroup.add(ringA, ringB);
    this.addSculpture(ringsGroup, {
      basePos: new THREE.Vector3(-4.4 * spreadX, 2.25, -1.2),
      baseRot: new THREE.Euler(0.18, 0.3, -0.14),
      orbitSpeed: 0.36,
      floatAmp: 0.24,
      scrollParallaxY: 2.2,
      scrollSpin: 1.8,
      phase: 0.2,
    });

    // 3. Smooth Sculpted Calligraphy Ribbon Knot (220x36 tubular smoothness)
    const knotGeo = new THREE.TorusKnotGeometry(
      1.18,
      0.165,
      isMobile ? 140 : 220,
      isMobile ? 24 : 36,
      2,
      3
    );
    this.geometries.push(knotGeo);
    const knotMesh = new THREE.Mesh(
      knotGeo,
      createHatchMat(periwinkle, "washA", 0.95, 0.86)
    );
    this.addSculpture(knotMesh, {
      basePos: new THREE.Vector3(4.55 * spreadX, -1.35, -2.4),
      baseRot: new THREE.Euler(0.4, -0.5, 0.2),
      orbitSpeed: 0.26,
      floatAmp: 0.28,
      scrollParallaxY: -2.4,
      scrollSpin: -1.5,
      phase: 1.5,
    });

    // 4. Floating 3D Sculpted Polaroid Frames (smooth beveled extrusions)
    const polaroidGeo = createSmoothPolaroidFrameGeometry(1.42, 1.72, 0.07);
    this.geometries.push(polaroidGeo);

    const frameTopRight = new THREE.Mesh(
      polaroidGeo,
      createHatchMat(periwinkle, "washA", 1.0, 0.88)
    );
    this.addSculpture(frameTopRight, {
      basePos: new THREE.Vector3(4.65 * spreadX, 2.45, -1.6),
      baseRot: new THREE.Euler(-0.14, -0.38, 0.16),
      orbitSpeed: 0.3,
      floatAmp: 0.22,
      scrollParallaxY: 1.7,
      scrollSpin: 1.1,
      phase: 2.4,
    });

    const frameBottomLeft = new THREE.Mesh(
      polaroidGeo,
      createHatchMat(sageWash, "washD", 1.0, 0.88)
    );
    frameBottomLeft.scale.setScalar(0.84);
    this.addSculpture(frameBottomLeft, {
      basePos: new THREE.Vector3(-4.55 * spreadX, -2.3, -1.9),
      baseRot: new THREE.Euler(0.16, 0.42, -0.18),
      orbitSpeed: 0.28,
      floatAmp: 0.2,
      scrollParallaxY: -1.9,
      scrollSpin: -1.2,
      phase: 3.8,
    });

    // 5. Smooth Sculpted Pencil-Hatched Heart Charm
    const heartGeo = createSmoothHeartCharmGeometry(0.68);
    this.geometries.push(heartGeo);
    const heartMesh = new THREE.Mesh(
      heartGeo,
      createHatchMat(blush, "washC", 1.1, 0.92)
    );
    this.addSculpture(heartMesh, {
      basePos: new THREE.Vector3(3.3 * spreadX, 0.55, -0.6),
      baseRot: new THREE.Euler(0.1, -0.32, 0.14),
      orbitSpeed: 0.42,
      floatAmp: 0.26,
      scrollParallaxY: 1.3,
      scrollSpin: 2.2,
      phase: 4.9,
    });

    // 6. Smooth Ceramic Botanical Pearls (48x48 spheres, zero low-poly facets)
    const pearlGeo = new THREE.SphereGeometry(0.38, 48, 48);
    this.geometries.push(pearlGeo);
    const pearlConfigs = [
      { pos: new THREE.Vector3(-3.1 * spreadX, -0.25, -0.8), tint: sageWash, slot: "washD" as const, scale: 0.82, phase: 0.9 },
      { pos: new THREE.Vector3(1.8 * spreadX, -3.1, -2.2), tint: buttercream, slot: "washB" as const, scale: 1.05, phase: 2.8 },
      { pos: new THREE.Vector3(-1.9 * spreadX, 3.3, -2.6), tint: periwinkle, slot: "washA" as const, scale: 0.92, phase: 5.1 },
    ];
    for (const cfg of pearlConfigs) {
      const pearl = new THREE.Mesh(pearlGeo, createHatchMat(cfg.tint, cfg.slot, 1.15, 0.9));
      pearl.scale.setScalar(cfg.scale);
      this.addSculpture(pearl, {
        basePos: cfg.pos,
        baseRot: new THREE.Euler(0, 0, 0),
        orbitSpeed: 0.34,
        floatAmp: 0.18,
        scrollParallaxY: 1.4,
        scrollSpin: 0.9,
        phase: cfg.phase,
      });
    }

    // 7. Delicate drifting pastel pencil sparkles & confetti dots
    const dustCount = isMobile ? 70 : 140;
    const positions = new Float32Array(dustCount * 3);
    const scales = new Float32Array(dustCount);
    const phases = new Float32Array(dustCount);
    const kinds = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 2] = -5 + Math.random() * 6;
      scales[i] = 0.65 + Math.random() * 0.95;
      phases[i] = Math.random();
      kinds[i] = Math.random();
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dustGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    dustGeo.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1));

    this.dustMaterial = new THREE.ShaderMaterial({
      vertexShader: PENCIL_DUST_VERTEX,
      fragmentShader: PENCIL_DUST_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCalm: { value: 0 },
        uColorA: { value: this.dustAColor },
        uColorB: { value: this.dustBColor },
        uColorC: { value: this.dustCColor },
      },
    });
    const dustPoints = new THREE.Points(dustGeo, this.dustMaterial);
    this.scene.add(dustPoints);
    this.geometries.push(dustGeo);
    this.materials.push(this.dustMaterial);

    window.addEventListener("resize", this.handleResize);
    window.addEventListener("pointermove", this.handlePointerMove, {
      passive: true,
    });

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private addSculpture(
    object: THREE.Object3D,
    cfg: Omit<FloatingSculpture, "object">
  ): void {
    object.position.copy(cfg.basePos);
    object.rotation.copy(cfg.baseRot);
    this.scene.add(object);
    this.sculptures.push({ object, ...cfg });
  }

  public setState(state: PolaroidStageState): void {
    this.targetScroll = clamp01(state.scrollProgress);
    this.calmMotion = state.calmMotion;
    if (state.presetKey && state.presetKey !== this.activePreset) {
      this.activePreset = state.presetKey;
      const palette = POLAROID_THEME_PRESETS[state.presetKey];
      this.cottonBaseColor.set(palette.cottonBase);
      this.washAColor.set(palette.washA);
      this.washBColor.set(palette.washB);
      this.washCColor.set(palette.washC);
      this.gridInkColor.set(palette.gridInk);
      this.dustAColor.set(palette.dustA);
      this.dustBColor.set(palette.dustB);
      this.dustCColor.set(palette.dustC);
      for (const entry of this.hatchSlots) {
        entry.material.uniforms.uAccentTint.value.set(palette[entry.slot]);
      }
    }
  }

  public triggerCelebrationRipple(): void {
    this.celebrationSpin = 1.0;
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect < 0.85) {
      return Math.min(62, 42 + (0.85 - aspect) * 38);
    }
    return 42;
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const isMobile = width < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    const aspect = width / height;

    this.camera.aspect = aspect;
    this.camera.fov = this.computeResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.backdropMaterial.uniforms.uResolution.value.set(
      width * dpr,
      height * dpr
    );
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

    const lerpRate = this.calmMotion ? 10 : 5.8;
    this.smoothScroll +=
      (this.targetScroll - this.smoothScroll) * Math.min(1, dt * lerpRate);

    const targetPX = this.calmMotion ? 0 : this.pointerX;
    const targetPY = this.calmMotion ? 0 : this.pointerY;
    this.smoothPointerX +=
      (targetPX - this.smoothPointerX) * Math.min(1, dt * 3.8);
    this.smoothPointerY +=
      (targetPY - this.smoothPointerY) * Math.min(1, dt * 3.8);

    this.celebrationSpin = Math.max(0, this.celebrationSpin - dt * 0.9);

    const p = this.smoothScroll;
    const motionMult = this.calmMotion ? 0 : 1;

    // Gentle sculptural camera orbit + pointer parallax
    this.camera.position.set(
      this.smoothPointerX * 0.42 + Math.sin(p * Math.PI * 2) * 0.35 * motionMult,
      0.15 - this.smoothPointerY * 0.28 + Math.cos(p * Math.PI) * 0.22 * motionMult,
      9.8 - Math.sin(p * Math.PI) * 0.95
    );
    this.camera.lookAt(0, 0, -1.6);

    // Interactive studio key light moves with cursor & scroll so cross-hatching shimmers alive
    this.lightDir
      .set(
        0.55 + this.smoothPointerX * 0.52 + Math.sin(p * Math.PI * 2) * 0.25,
        0.72 - this.smoothPointerY * 0.42,
        0.64
      )
      .normalize();

    this.backdropMaterial.uniforms.uTime.value = this.elapsed;
    this.backdropMaterial.uniforms.uScroll.value = p;
    this.backdropMaterial.uniforms.uPointer.value.set(
      this.smoothPointerX,
      this.smoothPointerY
    );

    this.dustMaterial.uniforms.uTime.value = this.elapsed;
    this.dustMaterial.uniforms.uCalm.value = this.calmMotion ? 1 : 0;

    for (let i = 0; i < this.hatchMaterials.length; i++) {
      const mat = this.hatchMaterials[i];
      mat.uniforms.uLightDir.value.copy(this.lightDir);
      mat.uniforms.uTime.value = this.elapsed;
    }

    // Animate each smooth 3D cross-hatched sculpture
    const spinBoost = this.celebrationSpin * 1.45 * motionMult;
    for (let i = 0; i < this.sculptures.length; i++) {
      const s = this.sculptures[i];
      const bobY =
        Math.sin(this.elapsed * s.orbitSpeed + s.phase) * s.floatAmp * motionMult;
      const swayX =
        Math.cos(this.elapsed * s.orbitSpeed * 0.72 + s.phase) *
        s.floatAmp *
        0.65 *
        motionMult;

      s.object.position.set(
        s.basePos.x + swayX,
        s.basePos.y + bobY + (p - 0.5) * s.scrollParallaxY,
        s.basePos.z
      );

      s.object.rotation.set(
        s.baseRot.x +
          Math.sin(this.elapsed * 0.38 + s.phase) * 0.14 * motionMult +
          p * s.scrollSpin * 0.42,
        s.baseRot.y +
          this.elapsed * 0.18 * s.orbitSpeed * motionMult +
          p * s.scrollSpin +
          spinBoost,
        s.baseRot.z +
          Math.cos(this.elapsed * 0.34 + s.phase) * 0.1 * motionMult
      );
    }

    this.renderer.render(this.scene, this.camera);
  };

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
