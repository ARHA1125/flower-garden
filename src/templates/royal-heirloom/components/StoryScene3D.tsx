"use client";

import { useRef, useMemo, useState, useEffect, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  storyScrollState,
  readLiveThemePalette,
  type LiveThemePalette,
  type StoryStationKey,
} from "@/templates/royal-heirloom/lib/story-scroll";
import {
  useHeirloomMaterials,
  type HeirloomMaterialSet,
  SculptedSolitaireRing3D,
  SculptedWeddingBand3D,
  SculptedLantern3D,
  SculptedBotanicalMedallion3D,
  SculptedArchway3D,
  SculptedTimepiece3D,
  SculptedEnvelope3D,
} from "./three/HeirloomMeshes";

interface StationWaypoint {
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

const STATION_WAYPOINTS: Record<StoryStationKey, StationWaypoint> = {
  opening: { camPos: [0, 0.2, 6.2], lookAt: [0, 0, 0] },
  verse: { camPos: [-0.65, -6.4, 5.8], lookAt: [0, -6.5, 0] },
  couple: { camPos: [0.35, -13.0, 6.4], lookAt: [0, -13.0, 0] },
  events: { camPos: [0, -19.2, 6.8], lookAt: [0, -19.5, -2.4] },
  countdown: { camPos: [-0.45, -26.0, 6.2], lookAt: [0, -26.0, 0] },
  gallery: { camPos: [0.5, -32.2, 7.0], lookAt: [0, -32.5, 0] },
  gift: { camPos: [-0.35, -33.2, 7.2], lookAt: [0, -33.0, 0] },
  rsvp: { camPos: [0.2, -34.0, 7.4], lookAt: [0, -33.6, 0] },
  guestbook: { camPos: [0, -34.6, 7.6], lookAt: [0, -34.2, 0] },
};

const CULL_DISTANCE = 11.5;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function computeResponsiveFov(aspect: number): number {
  if (aspect < 0.85) {
    return Math.min(64, 46 + (0.85 - aspect) * 38);
  }
  return 46;
}

/**
 * Computes a continuous 0..1 progress through a chapter's actual DOM span
 * from smoothScroll so 3D station animations never snap when crossing boundaries.
 */
function getStationLocalProgress(
  id: StoryStationKey,
  smoothP: number,
  fallback = 0
): number {
  const anchors = storyScrollState.chapterAnchors;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    if (a.id === id) {
      return clamp01((smoothP - a.startP) / Math.max(0.001, a.endP - a.startP));
    }
  }
  return fallback;
}

/**
 * Evaluates a smooth cubic-eased camera pose anchored directly to each chapter's
 * real measured DOM position — zero chapter-boundary jumps, exact 3D framing.
 */
function sampleAnchoredPose(
  p: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
): void {
  const anchors = storyScrollState.chapterAnchors;
  if (anchors.length === 0) {
    const wp = STATION_WAYPOINTS.opening;
    outPos.set(wp.camPos[0], wp.camPos[1], wp.camPos[2]);
    outLook.set(wp.lookAt[0], wp.lookAt[1], wp.lookAt[2]);
    return;
  }

  if (p <= anchors[0].anchorP) {
    const wp = STATION_WAYPOINTS[anchors[0].id] ?? STATION_WAYPOINTS.opening;
    outPos.set(wp.camPos[0], wp.camPos[1], wp.camPos[2]);
    outLook.set(wp.lookAt[0], wp.lookAt[1], wp.lookAt[2]);
    return;
  }

  const last = anchors[anchors.length - 1];
  if (p >= last.anchorP) {
    const wp = STATION_WAYPOINTS[last.id] ?? STATION_WAYPOINTS.gallery;
    outPos.set(wp.camPos[0], wp.camPos[1], wp.camPos[2]);
    outLook.set(wp.lookAt[0], wp.lookAt[1], wp.lookAt[2]);
    return;
  }

  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (p >= a.anchorP && p <= b.anchorP) {
      const span = Math.max(0.0001, b.anchorP - a.anchorP);
      const t = smoothstep01((p - a.anchorP) / span);
      const wpA = STATION_WAYPOINTS[a.id] ?? STATION_WAYPOINTS.opening;
      const wpB = STATION_WAYPOINTS[b.id] ?? STATION_WAYPOINTS.opening;

      outPos.set(
        THREE.MathUtils.lerp(wpA.camPos[0], wpB.camPos[0], t),
        THREE.MathUtils.lerp(wpA.camPos[1], wpB.camPos[1], t),
        THREE.MathUtils.lerp(wpA.camPos[2], wpB.camPos[2], t)
      );
      outLook.set(
        THREE.MathUtils.lerp(wpA.lookAt[0], wpB.lookAt[0], t),
        THREE.MathUtils.lerp(wpA.lookAt[1], wpB.lookAt[1], t),
        THREE.MathUtils.lerp(wpA.lookAt[2], wpB.lookAt[2], t)
      );
      return;
    }
  }
}

let cachedWebglSupport: boolean | null = null;

function getWebGLSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const canvas = document.createElement("canvas");
    cachedWebglSupport = Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    cachedWebglSupport = false;
  }
  return cachedWebglSupport;
}

function subscribeNoop(): () => void {
  return () => {};
}

function subscribeViewport(cb: () => void): () => void {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function getIsMobileSnapshot(): boolean {
  return window.innerWidth < 768;
}

function palettesEqual(a: LiveThemePalette, b: LiveThemePalette): boolean {
  return (
    a.primary === b.primary &&
    a.primaryLight === b.primaryLight &&
    a.primaryDark === b.primaryDark &&
    a.secondary === b.secondary &&
    a.bg === b.bg &&
    a.bgAlt === b.bgAlt &&
    a.particle === b.particle
  );
}

function syncCameraFov(camera: THREE.Camera, width: number, height: number) {
  if (!(camera instanceof THREE.PerspectiveCamera)) return;
  const aspect = Math.max(1, width) / Math.max(1, height);
  const nextFov = computeResponsiveFov(aspect);
  if (Math.abs(camera.fov - nextFov) > 0.01) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}

function applyCameraPose(
  camera: THREE.Camera,
  pos: THREE.Vector3,
  look: THREE.Vector3,
  bank: number,
  smooth: number,
  applyBank: boolean
) {
  camera.position.copy(pos);
  camera.lookAt(look);
  if (applyBank) {
    camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, bank, smooth);
  }
}

function CameraChoreography({
  isOpen,
  calmMotion,
  isMobile,
}: {
  isOpen: boolean;
  calmMotion: boolean;
  isMobile: boolean;
}) {
  const smoothScroll = useRef(0);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const smoothPointer = useRef({ x: 0, y: 0 });
  const sampledPos = useRef(new THREE.Vector3(0, 0.2, 6.2));
  const sampledLook = useRef(new THREE.Vector3(0, 0, 0));
  const currentPos = useRef(new THREE.Vector3(0, 0.2, 6.2));
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (isMobile) return;
    const onPointerMove = (event: PointerEvent) => {
      if (calmMotion || event.pointerType === "touch") return;
      pointerTarget.current.x =
        (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerTarget.current.y =
        (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [calmMotion, isMobile]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const lerpSpeed = calmMotion ? 10 : isMobile ? 8.5 : 6.0;
    const targetScroll = isOpen ? storyScrollState.globalProgress : 0;
    smoothScroll.current +=
      (targetScroll - smoothScroll.current) * Math.min(1, dt * lerpSpeed);
    storyScrollState.smoothProgress = smoothScroll.current;

    const targetPX = calmMotion || isMobile ? 0 : pointerTarget.current.x;
    const targetPY = calmMotion || isMobile ? 0 : pointerTarget.current.y;
    smoothPointer.current.x +=
      (targetPX - smoothPointer.current.x) * Math.min(1, dt * 3.5);
    smoothPointer.current.y +=
      (targetPY - smoothPointer.current.y) * Math.min(1, dt * 3.5);

    const p = smoothScroll.current;
    if (!isOpen) {
      sampledPos.current.set(0, 0.2, 6.2);
      sampledLook.current.set(0, 0, 0);
    } else {
      sampleAnchoredPose(p, sampledPos.current, sampledLook.current);
    }

    const driftX = calmMotion
      ? 0
      : Math.sin(p * Math.PI * 3) * (isMobile ? 0.14 : 0.28);
    const xScale = isMobile ? 0.55 : 1;
    const zBoost = isMobile ? 0.85 : 0;

    currentPos.current.set(
      sampledPos.current.x * xScale + driftX + smoothPointer.current.x * 0.42,
      sampledPos.current.y - smoothPointer.current.y * 0.24,
      sampledPos.current.z + zBoost
    );
    currentLook.current.set(
      sampledLook.current.x + smoothPointer.current.x * 0.14,
      sampledLook.current.y,
      sampledLook.current.z
    );

    const bank =
      isOpen && !calmMotion && !isMobile
        ? THREE.MathUtils.clamp(storyScrollState.velocity * 0.001, -0.028, 0.028)
        : 0;

    syncCameraFov(state.camera, state.size.width, state.size.height);
    applyCameraPose(
      state.camera,
      currentPos.current,
      currentLook.current,
      bank,
      Math.min(1, dt * 5.5),
      !calmMotion && !isMobile
    );
  });

  return null;
}

function OpeningRingsStation({
  materials,
  isMobile,
  isOpen,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  isOpen: boolean;
  calmMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const leftRing = useRef<THREE.Group>(null);
  const rightRing = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    if (!groupRef.current) return;
    const isNear = !isOpen || Math.abs(state.camera.position.y - 0.1) < CULL_DISTANCE;
    groupRef.current.visible = isNear;
    if (!isNear) return;

    const delta = Math.min(rawDelta, 0.05);
    const smooth = 1 - Math.exp(-delta * 5);
    const t = state.clock.elapsedTime;
    const p = storyScrollState.smoothProgress;
    const xScale = isMobile ? 0.65 : 1;
    const spread = getStationLocalProgress("opening", p, 0) * (isMobile ? 0.55 : 0.95);

    if (!calmMotion) {
      groupRef.current.rotation.y = Math.sin(t * 0.24) * 0.3 + p * 1.4;
    }
    if (leftRing.current) {
      leftRing.current.position.x = THREE.MathUtils.lerp(
        leftRing.current.position.x,
        (-0.68 - spread * 0.65) * xScale,
        smooth
      );
      leftRing.current.position.y = THREE.MathUtils.lerp(
        leftRing.current.position.y,
        0.16,
        smooth
      );
      if (!calmMotion) {
        leftRing.current.rotation.x = 0.52 + Math.sin(t * 0.4) * 0.14;
      }
    }
    if (rightRing.current) {
      rightRing.current.position.x = THREE.MathUtils.lerp(
        rightRing.current.position.x,
        (0.68 + spread * 0.65) * xScale,
        smooth
      );
      rightRing.current.position.y = THREE.MathUtils.lerp(
        rightRing.current.position.y,
        -0.16,
        smooth
      );
      if (!calmMotion) {
        rightRing.current.rotation.x = -0.42 + Math.cos(t * 0.36) * 0.14;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.1, -1.35]} scale={isMobile ? 0.72 : 0.92}>
      <group
        ref={leftRing}
        position={[-0.68, 0.16, 0]}
        rotation={[0.52, 0.45, -0.2]}
      >
        <SculptedSolitaireRing3D
          materials={materials}
          radius={1.04}
          isMobile={isMobile}
        />
      </group>
      <group
        ref={rightRing}
        position={[0.68, -0.16, -0.22]}
        rotation={[-0.42, -0.4, 0.24]}
      >
        <SculptedWeddingBand3D
          material={materials.goldPrimary}
          radius={1.06}
          thickness={0.11}
          width={0.22}
          isMobile={isMobile}
        />
      </group>
    </group>
  );
}

function VerseLanternStation({
  materials,
  isMobile,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  calmMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const lanternGroupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!rootRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -6.5) < CULL_DISTANCE;
    rootRef.current.visible = isNear;
    if (!isNear || calmMotion) return;

    const t = state.clock.elapsedTime;
    const localP = getStationLocalProgress("verse", storyScrollState.smoothProgress);
    const scrollBoost = localP * Math.PI * 0.75;

    if (lanternGroupRef.current) {
      lanternGroupRef.current.rotation.y = t * 0.16 + scrollBoost;
      lanternGroupRef.current.position.y = Math.sin(t * 0.6) * 0.12;
    }
    if (haloRef.current) {
      haloRef.current.rotation.z = -t * 0.06 - scrollBoost * 0.3;
    }
  });

  return (
    <group ref={rootRef} position={[0, -6.5, -2.0]} scale={isMobile ? 0.82 : 1}>
      <group ref={lanternGroupRef} scale={0.92}>
        <SculptedLantern3D
          materials={materials}
          isMobile={isMobile}
          reducedMotion={calmMotion}
        />
      </group>

      <mesh ref={haloRef} position={[0, 0.1, -0.5]} material={materials.goldLight}>
        <torusGeometry args={[2.25, 0.018, 8, 40]} />
      </mesh>
    </group>
  );
}

function CoupleConvergenceStation({
  materials,
  isMobile,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  calmMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const leftOrbit = useRef<THREE.Group>(null);
  const rightOrbit = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    if (!rootRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -13.0) < CULL_DISTANCE;
    rootRef.current.visible = isNear;
    if (!isNear) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const converge = smoothstep01(
      getStationLocalProgress("couple", storyScrollState.smoothProgress, 0.5)
    );
    const targetOffset = THREE.MathUtils.lerp(
      isMobile ? 1.55 : 2.45,
      isMobile ? 0.68 : 0.92,
      converge
    );
    const smooth = 1 - Math.exp(-delta * 5);

    if (leftOrbit.current) {
      leftOrbit.current.position.x = THREE.MathUtils.lerp(
        leftOrbit.current.position.x,
        -targetOffset,
        smooth
      );
      if (!calmMotion) {
        leftOrbit.current.rotation.y = 0.4 + Math.sin(t * 0.3) * 0.25;
      }
    }
    if (rightOrbit.current) {
      rightOrbit.current.position.x = THREE.MathUtils.lerp(
        rightOrbit.current.position.x,
        targetOffset,
        smooth
      );
      if (!calmMotion) {
        rightOrbit.current.rotation.y = -0.4 - Math.sin(t * 0.3) * 0.25;
      }
    }
  });

  return (
    <group ref={rootRef} position={[0, -13.0, -1.9]} scale={isMobile ? 0.78 : 1}>
      <group ref={leftOrbit} position={[-2.1, 0.3, 0]} rotation={[0.3, 0.4, 0.15]}>
        <SculptedBotanicalMedallion3D
          ringMaterial={materials.goldLight}
          leafMaterial={materials.sage}
          isMobile={isMobile}
        />
      </group>
      <group ref={rightOrbit} position={[2.1, -0.3, -0.2]} rotation={[-0.3, -0.4, -0.15]}>
        <SculptedBotanicalMedallion3D
          ringMaterial={materials.goldPrimary}
          leafMaterial={materials.goldLight}
          isMobile={isMobile}
        />
      </group>
    </group>
  );
}

function PavilionArchStation({
  materials,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  calmMotion: boolean;
}) {
  const archesRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    if (!archesRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -19.5) < CULL_DISTANCE;
    archesRef.current.visible = isNear;
    if (!isNear || calmMotion) return;

    const delta = Math.min(rawDelta, 0.05);
    const forwardShift =
      getStationLocalProgress("events", storyScrollState.smoothProgress) * 2.1;
    archesRef.current.position.z = THREE.MathUtils.lerp(
      archesRef.current.position.z,
      -1.3 + forwardShift,
      1 - Math.exp(-delta * 4.5)
    );
  });

  const archConfigs = [
    { z: 0, material: materials.goldLight },
    { z: -2.0, material: materials.goldPrimary },
    { z: -4.0, material: materials.goldDark },
  ];

  return (
    <group ref={archesRef} position={[0, -19.5, -1.3]}>
      {archConfigs.map((arch, idx) => (
        <group key={arch.z} position={[0, -0.35, arch.z]} scale={1 + idx * 0.15}>
          <SculptedArchway3D material={arch.material} />
        </group>
      ))}
    </group>
  );
}

function AstrolabeStation({
  materials,
  isMobile,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  calmMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const watchRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!rootRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -26.0) < CULL_DISTANCE;
    rootRef.current.visible = isNear;
    if (!isNear || !watchRef.current || calmMotion) return;

    const t = state.clock.elapsedTime;
    const localP = getStationLocalProgress(
      "countdown",
      storyScrollState.smoothProgress,
      0.5
    );
    const boost = (localP - 0.5) * 0.75;

    watchRef.current.rotation.y = Math.sin(t * 0.28) * 0.34 + boost;
    watchRef.current.rotation.x = 0.18 + Math.cos(t * 0.22) * 0.08;
    watchRef.current.position.y = Math.sin(t * 0.5) * 0.12;
  });

  return (
    <group ref={rootRef} position={[0, -26.0, -1.7]} scale={isMobile ? 0.78 : 1.02}>
      <group ref={watchRef} rotation={[0.18, -0.22, -0.06]}>
        <SculptedTimepiece3D
          materials={materials}
          isMobile={isMobile}
          reducedMotion={calmMotion}
        />
      </group>
    </group>
  );
}

function GalleryFramesStation({
  materials,
  isMobile,
  calmMotion,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  calmMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -32.8) < CULL_DISTANCE + 2;
    groupRef.current.visible = isNear;
    if (!isNear || calmMotion) return;

    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = Math.sin(t * 0.2) * 0.14;
    groupRef.current.position.y = -32.8 + Math.sin(t * 0.45) * 0.14;
  });

  const envelopeX = isMobile ? 1.45 : 2.4;

  return (
    <group ref={groupRef} position={[0, -32.8, -1.6]} scale={isMobile ? 0.72 : 1}>
      <group position={[-envelopeX, 0.7, -0.4]} rotation={[0.16, 0.42, 0.08]} scale={0.95}>
        <SculptedEnvelope3D materials={materials} />
      </group>
      <group position={[envelopeX, -0.55, -0.7]} rotation={[-0.12, -0.44, -0.08]} scale={0.9}>
        <SculptedEnvelope3D materials={materials} />
      </group>
    </group>
  );
}

function CorridorParticles({
  palette,
  isMobile,
  calmMotion,
}: {
  palette: LiveThemePalette;
  isMobile: boolean;
  calmMotion: boolean;
}) {
  const count = isMobile ? 28 : 56;
  const ref = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 12.9898;
      const rx = Math.sin(seed) * 43758.5453;
      const ry = Math.sin(seed * 1.7) * 24634.6345;
      const rz = Math.sin(seed * 2.3) * 18345.1234;
      const nx = rx - Math.floor(rx);
      const ny = ry - Math.floor(ry);
      const nz = rz - Math.floor(rz);

      pos[i * 3] = (nx - 0.5) * 12;
      pos[i * 3 + 1] = 3.5 - ny * 42;
      pos[i * 3 + 2] = -0.5 - nz * 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (!ref.current || calmMotion) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.015;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={isMobile ? 0.05 : 0.042}
        color={palette.particle}
        transparent
        opacity={0.48}
        sizeAttenuation
      />
    </points>
  );
}

function StoryCorridor({
  palette,
  isMobile,
  isOpen,
  mountStoryStations,
  calmMotion,
}: {
  palette: LiveThemePalette;
  isMobile: boolean;
  isOpen: boolean;
  mountStoryStations: boolean;
  calmMotion: boolean;
}) {
  const materials = useHeirloomMaterials(palette);

  return (
    <>
      <CameraChoreography
        isOpen={isOpen}
        calmMotion={calmMotion}
        isMobile={isMobile}
      />
      <OpeningRingsStation
        materials={materials}
        isMobile={isMobile}
        isOpen={isOpen}
        calmMotion={calmMotion}
      />

      {mountStoryStations && (
        <>
          <VerseLanternStation
            materials={materials}
            isMobile={isMobile}
            calmMotion={calmMotion}
          />
          <CoupleConvergenceStation
            materials={materials}
            isMobile={isMobile}
            calmMotion={calmMotion}
          />
          <PavilionArchStation materials={materials} calmMotion={calmMotion} />
          <AstrolabeStation
            materials={materials}
            isMobile={isMobile}
            calmMotion={calmMotion}
          />
          <GalleryFramesStation
            materials={materials}
            isMobile={isMobile}
            calmMotion={calmMotion}
          />
        </>
      )}

      <CorridorParticles
        palette={palette}
        isMobile={isMobile}
        calmMotion={calmMotion}
      />
    </>
  );
}

interface StoryScene3DProps {
  themeKey?: string;
  isOpen?: boolean;
  coverVisible?: boolean;
  mountStoryStations?: boolean;
  animateLoop?: boolean;
  calmMotion?: boolean;
}

export default function StoryScene3D({
  themeKey,
  isOpen = true,
  coverVisible = false,
  mountStoryStations = true,
  animateLoop = true,
  calmMotion = false,
}: StoryScene3DProps) {
  const webglReady = useSyncExternalStore(
    subscribeNoop,
    getWebGLSnapshot,
    () => false
  );
  const isMobile = useSyncExternalStore(
    subscribeViewport,
    getIsMobileSnapshot,
    () => false
  );
  const [canvasReady, setCanvasReady] = useState(false);
  const [palette, setPalette] = useState<LiveThemePalette>(() =>
    readLiveThemePalette()
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const next = readLiveThemePalette();
      setPalette((prev) => (palettesEqual(prev, next) ? prev : next));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [themeKey]);

  if (!webglReady) {
    return null;
  }

  const frameloopMode = animateLoop || coverVisible ? "always" : "demand";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 transition-opacity duration-300 ${
        coverVisible ? "z-[35]" : "z-0"
      } ${
        canvasReady
          ? coverVisible
            ? "opacity-95"
            : "opacity-65 sm:opacity-80"
          : "opacity-0"
      }`}
    >
      <Canvas
        frameloop={frameloopMode}
        camera={{ position: [0, 0.2, 6.2], fov: 46, near: 0.1, far: 45 }}
        dpr={isMobile ? 1 : [1, 1.5]}
        gl={{
          antialias: !isMobile,
          alpha: true,
          stencil: false,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        onCreated={() => setCanvasReady(true)}
        style={{ pointerEvents: "none" }}
      >
        <StoryCorridor
          palette={palette}
          isMobile={isMobile}
          isOpen={isOpen}
          mountStoryStations={mountStoryStations}
          calmMotion={calmMotion}
        />
      </Canvas>
    </div>
  );
}
