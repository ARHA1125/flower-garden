"use client";

import { useMemo, useCallback, useSyncExternalStore } from "react";

interface ParticleData {
  id: number;
  x: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
  type: "circle" | "diamond";
}

function subscribeParticleCount(cb: () => void): () => void {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  window.addEventListener("resize", cb);
  mq.addEventListener("change", cb);
  return () => {
    window.removeEventListener("resize", cb);
    mq.removeEventListener("change", cb);
  };
}

function getParticleCountSnapshot(): number {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return 0;
  }
  return window.innerWidth < 768 ? 10 : 18;
}

function seededUnit(seed: number): number {
  const raw = Math.sin(seed * 12.9898) * 43758.5453;
  return raw - Math.floor(raw);
}

function buildParticles(count: number): ParticleData[] {
  const types: ParticleData["type"][] = ["circle", "diamond"];
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: seededUnit(i + 1) * 100,
    size: seededUnit(i + 37) * 4 + 2.5,
    delay: seededUnit(i + 73) * 14,
    duration: seededUnit(i + 109) * 18 + 16,
    opacity: seededUnit(i + 149) * 0.28 + 0.12,
    type: types[i % types.length],
  }));
}

export default function Particles() {
  const count = useSyncExternalStore(
    subscribeParticleCount,
    getParticleCountSnapshot,
    () => 0
  );

  const particles = useMemo(() => buildParticles(count), [count]);

  const renderShape = useCallback((type: ParticleData["type"], size: number) => {
    if (type === "diamond") {
      return (
        <div
          style={{
            width: size,
            height: size,
            transform: "rotate(45deg)",
            background: "var(--particle)",
          }}
        />
      );
    }
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: "var(--particle)",
        }}
      />
    );
  }, []);

  if (particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={{
            left: `${p.x}%`,
            bottom: `-${p.size * 2}px`,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        >
          {renderShape(p.type, p.size)}
        </div>
      ))}
    </div>
  );
}
