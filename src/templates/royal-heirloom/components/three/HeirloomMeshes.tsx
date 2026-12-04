"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LiveThemePalette } from "@/templates/royal-heirloom/lib/story-scroll";

/**
 * Generates a lightweight 256x256 procedural studio-lit MatCap sphere texture on an offscreen canvas.
 * Gives rich 18k gold, burnished bronze, faceted diamond, and ivory silk shading using a SINGLE
 * texture lookup per pixel (MeshMatcapMaterial): zero scene lights, zero PMREM cubemap, ~10x lighter on GPU.
 */
function createProceduralMatcapTexture(
  stops: Array<[number, string]>,
  specColor = "#FFFDF6"
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.5;

    const baseGrad = ctx.createRadialGradient(
      size * 0.36,
      size * 0.3,
      size * 0.04,
      cx,
      cy,
      r
    );
    for (const [offset, color] of stops) {
      baseGrad.addColorStop(offset, color);
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    const specGrad = ctx.createRadialGradient(
      size * 0.33,
      size * 0.27,
      1,
      size * 0.33,
      size * 0.27,
      size * 0.22
    );
    specGrad.addColorStop(0, specColor);
    specGrad.addColorStop(0.45, "rgba(255, 250, 232, 0.35)");
    specGrad.addColorStop(1, "rgba(255, 250, 232, 0)");
    ctx.fillStyle = specGrad;
    ctx.fillRect(0, 0, size, size);

    const rimGrad = ctx.createRadialGradient(
      size * 0.72,
      size * 0.76,
      1,
      size * 0.72,
      size * 0.76,
      size * 0.26
    );
    rimGrad.addColorStop(0, "rgba(255, 234, 176, 0.38)");
    rimGrad.addColorStop(1, "rgba(255, 234, 176, 0)");
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface HeirloomMaterialSet {
  goldLight: THREE.MeshMatcapMaterial;
  goldPrimary: THREE.MeshMatcapMaterial;
  goldDark: THREE.MeshMatcapMaterial;
  sage: THREE.MeshMatcapMaterial;
  diamond: THREE.MeshMatcapMaterial;
  ivory: THREE.MeshMatcapMaterial;
  amberGlass: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function useHeirloomMaterials(palette: LiveThemePalette): HeirloomMaterialSet {
  const set = useMemo<HeirloomMaterialSet>(() => {
    const lightGoldTex = createProceduralMatcapTexture([
      [0, "#FFF9E4"],
      [0.22, palette.primaryLight],
      [0.58, palette.primary],
      [0.86, palette.primaryDark],
      [1, "#2A1D06"],
    ]);

    const primaryGoldTex = createProceduralMatcapTexture([
      [0, "#FBEAB8"],
      [0.24, palette.primary],
      [0.62, palette.primaryDark],
      [0.9, "#3C2A09"],
      [1, "#1D1404"],
    ]);

    const darkGoldTex = createProceduralMatcapTexture([
      [0, "#E7C97B"],
      [0.28, palette.primaryDark],
      [0.68, "#4A350C"],
      [1, "#1B1204"],
    ]);

    const sageTex = createProceduralMatcapTexture(
      [
        [0, "#E4EEDB"],
        [0.32, palette.secondary],
        [0.74, "#4A5740"],
        [1, "#242B1F"],
      ],
      "#F6FAF2"
    );

    const diamondTex = createProceduralMatcapTexture(
      [
        [0, "#FFFFFF"],
        [0.24, "#E9F4FF"],
        [0.52, "#B8D0E8"],
        [0.78, "#FFFFFF"],
        [1, "#6C7D94"],
      ],
      "#FFFFFF"
    );

    const ivoryTex = createProceduralMatcapTexture(
      [
        [0, "#FFFFFF"],
        [0.45, "#FAF4E6"],
        [0.82, "#DFD3B8"],
        [1, "#A6987B"],
      ],
      "#FFFFFF"
    );

    const goldLight = new THREE.MeshMatcapMaterial({ matcap: lightGoldTex });
    const goldPrimary = new THREE.MeshMatcapMaterial({ matcap: primaryGoldTex });
    const goldDark = new THREE.MeshMatcapMaterial({ matcap: darkGoldTex });
    const sage = new THREE.MeshMatcapMaterial({ matcap: sageTex });
    const diamond = new THREE.MeshMatcapMaterial({
      matcap: diamondTex,
      flatShading: true,
    });
    const ivory = new THREE.MeshMatcapMaterial({ matcap: ivoryTex });
    const amberGlass = new THREE.MeshBasicMaterial({
      color: "#FFE3A1",
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    return {
      goldLight,
      goldPrimary,
      goldDark,
      sage,
      diamond,
      ivory,
      amberGlass,
      dispose: () => {
        lightGoldTex.dispose();
        primaryGoldTex.dispose();
        darkGoldTex.dispose();
        sageTex.dispose();
        diamondTex.dispose();
        ivoryTex.dispose();
        goldLight.dispose();
        goldPrimary.dispose();
        goldDark.dispose();
        sage.dispose();
        diamond.dispose();
        ivory.dispose();
        amberGlass.dispose();
      },
    };
  }, [palette.primary, palette.primaryLight, palette.primaryDark, palette.secondary]);

  useEffect(() => {
    return () => set.dispose();
  }, [set]);

  return set;
}

function createBeveledBandGeometry(
  innerRadius: number,
  thickness: number,
  width: number,
  segments: number
): THREE.LatheGeometry {
  const halfW = width / 2;
  const bevel = thickness * 0.28;
  const rIn = innerRadius;
  const rOut = innerRadius + thickness;

  const profile: THREE.Vector2[] = [
    new THREE.Vector2(rIn + thickness * 0.14, -halfW),
    new THREE.Vector2(rOut - bevel, -halfW),
    new THREE.Vector2(rOut, -halfW + bevel),
    new THREE.Vector2(rOut, halfW - bevel),
    new THREE.Vector2(rOut - bevel, halfW),
    new THREE.Vector2(rIn + thickness * 0.14, halfW),
    new THREE.Vector2(rIn + thickness * 0.03, halfW * 0.55),
    new THREE.Vector2(rIn, 0),
    new THREE.Vector2(rIn + thickness * 0.03, -halfW * 0.55),
    new THREE.Vector2(rIn + thickness * 0.14, -halfW),
  ];

  const geo = new THREE.LatheGeometry(profile, segments);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createBrilliantDiamondGeometry(radius: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -radius * 0.92),
    new THREE.Vector2(radius * 0.98, -radius * 0.06),
    new THREE.Vector2(radius, radius * 0.06),
    new THREE.Vector2(radius * 0.62, radius * 0.44),
    new THREE.Vector2(0.001, radius * 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

export function SculptedWeddingBand3D({
  material,
  radius = 1.05,
  thickness = 0.11,
  width = 0.23,
  isMobile = false,
}: {
  material: THREE.Material;
  radius?: number;
  thickness?: number;
  width?: number;
  isMobile?: boolean;
}) {
  const segments = isMobile ? 32 : 48;

  const bandGeo = useMemo(
    () => createBeveledBandGeometry(radius, thickness, width, segments),
    [radius, thickness, width, segments]
  );

  useEffect(() => {
    return () => bandGeo.dispose();
  }, [bandGeo]);

  return <mesh geometry={bandGeo} material={material} />;
}

export function SculptedSolitaireRing3D({
  materials,
  radius = 1.02,
  isMobile = false,
}: {
  materials: HeirloomMaterialSet;
  radius?: number;
  isMobile?: boolean;
}) {
  const segments = isMobile ? 32 : 48;
  const bandThickness = 0.085;
  const bandWidth = 0.16;
  const gemRadius = 0.27;
  const crownY = radius + bandThickness + gemRadius * 0.72;

  const { bandGeo, diamondGeo } = useMemo(
    () => ({
      bandGeo: createBeveledBandGeometry(radius, bandThickness, bandWidth, segments),
      diamondGeo: createBrilliantDiamondGeometry(gemRadius),
    }),
    [radius, segments]
  );

  useEffect(() => {
    return () => {
      bandGeo.dispose();
      diamondGeo.dispose();
    };
  }, [bandGeo, diamondGeo]);

  const prongAngles = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3);

  return (
    <group>
      <mesh geometry={bandGeo} material={materials.goldLight} />

      <group position={[0, crownY, 0]}>
        <mesh
          position={[0, -gemRadius * 0.45, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.goldLight}
        >
          <torusGeometry args={[gemRadius * 0.56, 0.026, 8, 24]} />
        </mesh>

        {prongAngles.map((angle, idx) => (
          <group key={idx} rotation={[0, -angle, 0]}>
            <mesh
              position={[gemRadius * 0.74, -gemRadius * 0.18, 0]}
              rotation={[0, 0, -0.34]}
              material={materials.goldLight}
            >
              <cylinderGeometry args={[0.022, 0.03, gemRadius * 0.95, 6]} />
            </mesh>
            <mesh
              position={[gemRadius * 0.88, gemRadius * 0.2, 0]}
              material={materials.goldLight}
            >
              <sphereGeometry args={[0.028, 8, 8]} />
            </mesh>
          </group>
        ))}

        <mesh
          geometry={diamondGeo}
          material={materials.diamond}
          position={[0, gemRadius * 0.06, 0]}
        />
      </group>
    </group>
  );
}

export function SculptedLantern3D({
  materials,
  isMobile = false,
  reducedMotion = false,
}: {
  materials: HeirloomMaterialSet;
  isMobile?: boolean;
  reducedMotion?: boolean;
}) {
  const flameRef = useRef<THREE.Mesh>(null);
  const segs = isMobile ? 16 : 24;

  const { baseGeo, domeGeo } = useMemo(() => {
    const basePts = [
      new THREE.Vector2(0.001, -0.32),
      new THREE.Vector2(0.72, -0.32),
      new THREE.Vector2(0.78, -0.24),
      new THREE.Vector2(0.64, -0.14),
      new THREE.Vector2(0.7, -0.04),
      new THREE.Vector2(0.62, 0.04),
      new THREE.Vector2(0.001, 0.04),
    ];
    const domePts = [
      new THREE.Vector2(0.7, 0),
      new THREE.Vector2(0.76, 0.08),
      new THREE.Vector2(0.66, 0.16),
      new THREE.Vector2(0.58, 0.36),
      new THREE.Vector2(0.34, 0.62),
      new THREE.Vector2(0.14, 0.78),
      new THREE.Vector2(0.08, 0.88),
      new THREE.Vector2(0.11, 0.94),
      new THREE.Vector2(0.04, 1.04),
      new THREE.Vector2(0.001, 1.12),
    ];
    const bGeo = new THREE.LatheGeometry(basePts, segs);
    const dGeo = new THREE.LatheGeometry(domePts, segs);
    bGeo.computeVertexNormals();
    dGeo.computeVertexNormals();
    return { baseGeo: bGeo, domeGeo: dGeo };
  }, [segs]);

  useEffect(() => {
    return () => {
      baseGeo.dispose();
      domeGeo.dispose();
    };
  }, [baseGeo, domeGeo]);

  useFrame((state) => {
    if (!flameRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    flameRef.current.scale.y = 1 + Math.sin(t * 5.2) * 0.09;
  });

  const pillarAngles = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3);

  return (
    <group>
      <mesh geometry={baseGeo} material={materials.goldPrimary} position={[0, -0.95, 0]} />

      {pillarAngles.map((angle, i) => (
        <mesh
          key={i}
          position={[Math.cos(angle) * 0.6, 0, Math.sin(angle) * 0.6]}
          material={materials.goldLight}
        >
          <cylinderGeometry args={[0.032, 0.036, 1.85, 6]} />
        </mesh>
      ))}

      <mesh
        position={[0, 0.88, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.goldLight}
      >
        <torusGeometry args={[0.62, 0.035, 8, 24]} />
      </mesh>
      <mesh
        position={[0, -0.88, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.goldPrimary}
      >
        <torusGeometry args={[0.62, 0.035, 8, 24]} />
      </mesh>

      <mesh material={materials.amberGlass}>
        <cylinderGeometry args={[0.53, 0.53, 1.72, 6]} />
      </mesh>

      <mesh position={[0, -0.45, 0]} material={materials.ivory}>
        <cylinderGeometry args={[0.17, 0.18, 0.82, 14]} />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.1, 0]}>
        <coneGeometry args={[0.065, 0.24, 10]} />
        <meshBasicMaterial color="#FFE9A8" />
      </mesh>

      <mesh geometry={domeGeo} material={materials.goldLight} position={[0, 0.9, 0]} />
      <mesh position={[0, 2.15, 0]} material={materials.goldLight}>
        <torusGeometry args={[0.16, 0.024, 8, 20]} />
      </mesh>
    </group>
  );
}

export function SculptedBotanicalMedallion3D({
  ringMaterial,
  leafMaterial,
  isMobile = false,
}: {
  ringMaterial: THREE.Material;
  leafMaterial: THREE.Material;
  isMobile?: boolean;
}) {
  const leafGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.11, 0.1, 0.12, 0.28, 0, 0.42);
    s.bezierCurveTo(-0.12, 0.28, -0.11, 0.1, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8,
    });
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => leafGeo.dispose();
  }, [leafGeo]);

  const leafSlots = [
    { angle: -0.95, tilt: 0.42 },
    { angle: -0.55, tilt: -0.38 },
    { angle: -0.15, tilt: 0.4 },
    { angle: 0.25, tilt: -0.35 },
    { angle: 0.65, tilt: 0.38 },
  ];

  return (
    <group>
      <SculptedWeddingBand3D
        material={ringMaterial}
        radius={1.0}
        thickness={0.07}
        width={0.14}
        isMobile={isMobile}
      />
      {leafSlots.map((slot, idx) => (
        <mesh
          key={idx}
          geometry={leafGeo}
          material={leafMaterial}
          position={[Math.cos(slot.angle) * 1.04, Math.sin(slot.angle) * 1.04, 0.02]}
          rotation={[0.25, 0.2, slot.angle - Math.PI / 2 + slot.tilt]}
          scale={0.72}
        />
      ))}
    </group>
  );
}

export function SculptedArchway3D({
  material,
}: {
  material: THREE.Material;
}) {
  const archGeo = useMemo(() => {
    const outerW = 2.05;
    const innerW = 1.72;
    const pillarH = 1.1;

    const shape = new THREE.Shape();
    shape.moveTo(-outerW, -pillarH);
    shape.lineTo(-outerW, 0.55);
    shape.bezierCurveTo(-outerW, 1.85, -0.75, 2.45, 0, 2.75);
    shape.bezierCurveTo(0.75, 2.45, outerW, 1.85, outerW, 0.55);
    shape.lineTo(outerW, -pillarH);
    shape.lineTo(innerW, -pillarH);
    shape.lineTo(innerW, 0.52);
    shape.bezierCurveTo(innerW, 1.62, 0.62, 2.12, 0, 2.38);
    shape.bezierCurveTo(-0.62, 2.12, -innerW, 1.62, -innerW, 0.52);
    shape.lineTo(-innerW, -pillarH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.translate(0, -0.5, -0.07);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => archGeo.dispose();
  }, [archGeo]);

  return (
    <group>
      <mesh geometry={archGeo} material={material} />
      <mesh position={[0, 2.45, 0]} material={material}>
        <octahedronGeometry args={[0.14, 0]} />
      </mesh>
    </group>
  );
}

export function SculptedTimepiece3D({
  materials,
  isMobile = false,
  reducedMotion = false,
}: {
  materials: HeirloomMaterialSet;
  isMobile?: boolean;
  reducedMotion?: boolean;
}) {
  const secondHandRef = useRef<THREE.Group>(null);
  const minuteHandRef = useRef<THREE.Group>(null);
  const segs = isMobile ? 24 : 36;

  const caseGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.001, -0.22),
      new THREE.Vector2(1.12, -0.2),
      new THREE.Vector2(1.34, -0.08),
      new THREE.Vector2(1.38, 0.04),
      new THREE.Vector2(1.3, 0.16),
      new THREE.Vector2(1.16, 0.16),
      new THREE.Vector2(1.14, 0.06),
      new THREE.Vector2(0.001, 0.06),
    ];
    const geo = new THREE.LatheGeometry(pts, segs);
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, [segs]);

  useEffect(() => {
    return () => caseGeo.dispose();
  }, [caseGeo]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (secondHandRef.current) secondHandRef.current.rotation.z = -t * 0.55;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = -0.7 - t * 0.045;
  });

  const hours = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

  return (
    <group>
      <mesh geometry={caseGeo} material={materials.goldLight} />

      <mesh position={[0, 0, 0.075]} material={materials.ivory}>
        <circleGeometry args={[1.12, segs]} />
      </mesh>

      {hours.map((angle, idx) => {
        const isCardinal = idx % 3 === 0;
        const r = 0.94;
        return (
          <mesh
            key={idx}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.095]}
            rotation={[0, 0, -angle]}
            material={materials.goldDark}
          >
            <boxGeometry
              args={[isCardinal ? 0.045 : 0.024, isCardinal ? 0.16 : 0.1, 0.022]}
            />
          </mesh>
        );
      })}

      <group position={[0, 0, 0.115]} rotation={[0, 0, 0.65]}>
        <mesh position={[0, 0.22, 0]} material={materials.goldDark}>
          <boxGeometry args={[0.042, 0.56, 0.015]} />
        </mesh>
      </group>
      <group ref={minuteHandRef} position={[0, 0, 0.13]} rotation={[0, 0, -0.7]}>
        <mesh position={[0, 0.34, 0]} material={materials.goldDark}>
          <boxGeometry args={[0.028, 0.82, 0.014]} />
        </mesh>
      </group>
      <group ref={secondHandRef} position={[0, 0, 0.145]}>
        <mesh position={[0, 0.36, 0]} material={materials.goldPrimary}>
          <boxGeometry args={[0.014, 0.9, 0.01]} />
        </mesh>
      </group>
      <mesh
        position={[0, 0, 0.155]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.goldLight}
      >
        <cylinderGeometry args={[0.06, 0.06, 0.04, 12]} />
      </mesh>

      <mesh position={[0, 1.48, 0]} material={materials.goldPrimary}>
        <cylinderGeometry args={[0.14, 0.1, 0.26, 12]} />
      </mesh>
      <mesh position={[0, 1.72, 0]} material={materials.goldLight}>
        <torusGeometry args={[0.28, 0.042, 8, 24]} />
      </mesh>

      <group position={[-1.25, 0.2, 0.06]} rotation={[0.18, -1.05, 0.1]}>
        <mesh
          position={[-1.12, 0, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.goldPrimary}
        >
          <cylinderGeometry args={[1.22, 1.26, 0.08, segs]} />
        </mesh>
      </group>
    </group>
  );
}

export function SculptedEnvelope3D({
  materials,
}: {
  materials: HeirloomMaterialSet;
}) {
  const { bodyGeo, flapGeo, sealGeo } = useMemo(() => {
    const w = 1.95;
    const h = 1.32;
    const r = 0.06;

    const rect = new THREE.Shape();
    rect.moveTo(-w / 2 + r, -h / 2);
    rect.lineTo(w / 2 - r, -h / 2);
    rect.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    rect.lineTo(w / 2, h / 2 - r);
    rect.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    rect.lineTo(-w / 2 + r, h / 2);
    rect.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    rect.lineTo(-w / 2, -h / 2 + r);
    rect.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

    const bGeo = new THREE.ExtrudeGeometry(rect, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 1,
    });
    bGeo.translate(0, 0, -0.0375);

    const flap = new THREE.Shape();
    flap.moveTo(-w / 2 + 0.04, h / 2 - 0.02);
    flap.lineTo(w / 2 - 0.04, h / 2 - 0.02);
    flap.lineTo(0, -0.06);
    flap.closePath();

    const fGeo = new THREE.ExtrudeGeometry(flap, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    fGeo.translate(0, 0, 0.052);

    const sealPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.26, 0.035),
      new THREE.Vector2(0.22, 0.062),
      new THREE.Vector2(0.17, 0.042),
      new THREE.Vector2(0.13, 0.054),
      new THREE.Vector2(0.001, 0.054),
    ];
    const sGeo = new THREE.LatheGeometry(sealPts, 20);
    sGeo.rotateX(Math.PI / 2);

    bGeo.computeVertexNormals();
    fGeo.computeVertexNormals();
    sGeo.computeVertexNormals();
    return { bodyGeo: bGeo, flapGeo: fGeo, sealGeo: sGeo };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      flapGeo.dispose();
      sealGeo.dispose();
    };
  }, [bodyGeo, flapGeo, sealGeo]);

  return (
    <group>
      <mesh geometry={bodyGeo} material={materials.ivory} />
      <mesh geometry={flapGeo} material={materials.ivory} />
      <mesh position={[0, -0.04, 0]} material={materials.sage}>
        <boxGeometry args={[2.0, 0.14, 0.135]} />
      </mesh>
      <mesh position={[0, 0, 0]} material={materials.sage}>
        <boxGeometry args={[0.14, 1.38, 0.138]} />
      </mesh>
      <mesh geometry={sealGeo} material={materials.goldPrimary} position={[0, -0.05, 0.072]} />
    </group>
  );
}
