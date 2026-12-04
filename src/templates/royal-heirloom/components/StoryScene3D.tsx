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
  verse: { camPos: [-0.8, -6.4, 5.8], lookAt: [0, -6.5, 0] },
  couple: { camPos: [0.4, -13.0, 6.4], lookAt: [0, -13.0, 0] },
  events: { camPos: [0, -19.2, 6.8], lookAt: [0, -19.5, -2.4] },
  countdown: { camPos: [-0.5, -26.0, 6.2], lookAt: [0, -26.0, 0] },
  gallery: { camPos: [0.6, -32.2, 7.0], lookAt: [0, -32.5, 0] },
  gift: { camPos: [-0.4, -33.2, 7.2], lookAt: [0, -33.0, 0] },
  rsvp: { camPos: [0.2, -34.0, 7.4], lookAt: [0, -33.6, 0] },
  guestbook: { camPos: [0, -34.6, 7.6], lookAt: [0, -34.2, 0] },
};

const CULL_DISTANCE = 11.5;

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

function CameraChoreography({ isOpen }: { isOpen: boolean }) {
  const currentPos = useRef(new THREE.Vector3(0, 0.2, 6.2));
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));
  const targetPos = useRef(new THREE.Vector3(0, 0.2, 6.2));
  const targetLook = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const smooth = 1 - Math.exp(-delta * 4.2);

    if (!isOpen) {
      targetPos.current.set(0, 0.2, 6.2);
      targetLook.current.set(0, 0, 0);
    } else {
      const waypoint =
        STATION_WAYPOINTS[storyScrollState.activeId] ?? STATION_WAYPOINTS.opening;
      const progressDrift = (storyScrollState.chapterProgress - 0.5) * 1.1;
      const parallaxX = Math.sin(storyScrollState.globalProgress * Math.PI * 3) * 0.55;

      targetPos.current.set(
        waypoint.camPos[0] + (storyScrollState.reducedMotion ? 0 : parallaxX),
        waypoint.camPos[1] - (storyScrollState.reducedMotion ? 0 : progressDrift),
        waypoint.camPos[2]
      );
      targetLook.current.set(
        waypoint.lookAt[0],
        waypoint.lookAt[1] - (storyScrollState.reducedMotion ? 0 : progressDrift * 0.5),
        waypoint.lookAt[2]
      );
    }

    currentPos.current.lerp(targetPos.current, smooth);
    currentLook.current.lerp(targetLook.current, smooth);

    const bank = isOpen
      ? THREE.MathUtils.clamp(storyScrollState.velocity * 0.0012, -0.032, 0.032)
      : 0;

    applyCameraPose(
      state.camera,
      currentPos.current,
      currentLook.current,
      bank,
      smooth,
      !storyScrollState.reducedMotion
    );
  });

  return null;
}

function OpeningRingsStation({
  materials,
  isMobile,
  isOpen,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
  isOpen: boolean;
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
    const smooth = 1 - Math.exp(-delta * 4.5);
    const t = state.clock.elapsedTime;
    const isOpening = storyScrollState.activeId === "opening";
    const spread = isOpening ? storyScrollState.chapterProgress * 0.85 : 1.05;

    if (!storyScrollState.reducedMotion) {
      groupRef.current.rotation.y =
        Math.sin(t * 0.24) * 0.3 + storyScrollState.globalProgress * 1.4;
    }
    if (leftRing.current) {
      leftRing.current.position.x = THREE.MathUtils.lerp(
        leftRing.current.position.x,
        -0.68 - spread * 0.65,
        smooth
      );
      leftRing.current.position.y = THREE.MathUtils.lerp(
        leftRing.current.position.y,
        0.16,
        smooth
      );
      if (!storyScrollState.reducedMotion) {
        leftRing.current.rotation.x = 0.52 + Math.sin(t * 0.4) * 0.14;
      }
    }
    if (rightRing.current) {
      rightRing.current.position.x = THREE.MathUtils.lerp(
        rightRing.current.position.x,
        0.68 + spread * 0.65,
        smooth
      );
      rightRing.current.position.y = THREE.MathUtils.lerp(
        rightRing.current.position.y,
        -0.16,
        smooth
      );
      if (!storyScrollState.reducedMotion) {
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
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const lanternGroupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!rootRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -6.5) < CULL_DISTANCE;
    rootRef.current.visible = isNear;
    if (!isNear || storyScrollState.reducedMotion) return;

    const t = state.clock.elapsedTime;
    const scrollBoost =
      storyScrollState.activeId === "verse"
        ? storyScrollState.chapterProgress * Math.PI * 0.65
        : 0;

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
          reducedMotion={storyScrollState.reducedMotion}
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
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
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
    const isCouple = storyScrollState.activeId === "couple";
    const converge = isCouple ? storyScrollState.chapterProgress : 0.5;
    const targetOffset = THREE.MathUtils.lerp(2.45, 0.92, converge);
    const smooth = 1 - Math.exp(-delta * 4.5);

    if (leftOrbit.current) {
      leftOrbit.current.position.x = THREE.MathUtils.lerp(
        leftOrbit.current.position.x,
        -targetOffset,
        smooth
      );
      if (!storyScrollState.reducedMotion) {
        leftOrbit.current.rotation.y = 0.4 + Math.sin(t * 0.3) * 0.25;
      }
    }
    if (rightOrbit.current) {
      rightOrbit.current.position.x = THREE.MathUtils.lerp(
        rightOrbit.current.position.x,
        targetOffset,
        smooth
      );
      if (!storyScrollState.reducedMotion) {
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

function PavilionArchStation({ materials }: { materials: HeirloomMaterialSet }) {
  const archesRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    if (!archesRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -19.5) < CULL_DISTANCE;
    archesRef.current.visible = isNear;
    if (!isNear || storyScrollState.reducedMotion) return;

    const delta = Math.min(rawDelta, 0.05);
    const isEvents = storyScrollState.activeId === "events";
    const forwardShift = isEvents ? storyScrollState.chapterProgress * 2.1 : 0;
    archesRef.current.position.z = THREE.MathUtils.lerp(
      archesRef.current.position.z,
      -1.3 + forwardShift,
      1 - Math.exp(-delta * 4)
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
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const watchRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!rootRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -26.0) < CULL_DISTANCE;
    rootRef.current.visible = isNear;
    if (!isNear || !watchRef.current || storyScrollState.reducedMotion) return;

    const t = state.clock.elapsedTime;
    const boost =
      storyScrollState.activeId === "countdown"
        ? (storyScrollState.chapterProgress - 0.5) * 0.7
        : 0;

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
          reducedMotion={storyScrollState.reducedMotion}
        />
      </group>
    </group>
  );
}

function GalleryFramesStation({
  materials,
  isMobile,
}: {
  materials: HeirloomMaterialSet;
  isMobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const isNear = Math.abs(state.camera.position.y - -32.8) < CULL_DISTANCE + 2;
    groupRef.current.visible = isNear;
    if (!isNear || storyScrollState.reducedMotion) return;

    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = Math.sin(t * 0.2) * 0.14;
    groupRef.current.position.y = -32.8 + Math.sin(t * 0.45) * 0.14;
  });

  return (
    <group ref={groupRef} position={[0, -32.8, -1.6]} scale={isMobile ? 0.75 : 1}>
      <group position={[-2.4, 0.7, -0.4]} rotation={[0.16, 0.42, 0.08]} scale={0.95}>
        <SculptedEnvelope3D materials={materials} />
      </group>
      <group position={[2.45, -0.55, -0.7]} rotation={[-0.12, -0.44, -0.08]} scale={0.9}>
        <SculptedEnvelope3D materials={materials} />
      </group>
    </group>
  );
}

function CorridorParticles({
  palette,
  isMobile,
}: {
  palette: LiveThemePalette;
  isMobile: boolean;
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
    if (!ref.current || storyScrollState.reducedMotion) return;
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
}: {
  palette: LiveThemePalette;
  isMobile: boolean;
  isOpen: boolean;
  mountStoryStations: boolean;
}) {
  const materials = useHeirloomMaterials(palette);

  return (
    <>
      <CameraChoreography isOpen={isOpen} />
      <OpeningRingsStation
        materials={materials}
        isMobile={isMobile}
        isOpen={isOpen}
      />

      {mountStoryStations && (
        <>
          <VerseLanternStation materials={materials} isMobile={isMobile} />
          <CoupleConvergenceStation materials={materials} isMobile={isMobile} />
          <PavilionArchStation materials={materials} />
          <AstrolabeStation materials={materials} isMobile={isMobile} />
          <GalleryFramesStation materials={materials} isMobile={isMobile} />
        </>
      )}

      <CorridorParticles palette={palette} isMobile={isMobile} />
    </>
  );
}

interface StoryScene3DProps {
  themeKey?: string;
  isOpen?: boolean;
  coverVisible?: boolean;
  mountStoryStations?: boolean;
  animateLoop?: boolean;
}

export default function StoryScene3D({
  themeKey,
  isOpen = true,
  coverVisible = false,
  mountStoryStations = true,
  animateLoop = true,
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
        dpr={1}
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
        />
      </Canvas>
    </div>
  );
}
