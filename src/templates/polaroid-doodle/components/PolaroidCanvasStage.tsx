"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  isWebGLAvailable,
  PolaroidStageEngine,
} from "@/templates/polaroid-doodle/scene/PolaroidStageEngine";
import type { PolaroidThemePresetKey } from "@/templates/polaroid-doodle/config/wedding";

export interface PolaroidCanvasStageHandle {
  setScrollProgress: (progress: number) => void;
  triggerCelebrationRipple: () => void;
}

interface PolaroidCanvasStageProps {
  calmMotion: boolean;
  presetKey?: PolaroidThemePresetKey;
}

export const PolaroidCanvasStage = forwardRef<
  PolaroidCanvasStageHandle,
  PolaroidCanvasStageProps
>(function PolaroidCanvasStage({ calmMotion, presetKey = "sage" }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PolaroidStageEngine | null>(null);
  const scrollProgressRef = useRef(0);
  const calmMotionRef = useRef(calmMotion);
  const presetKeyRef = useRef<PolaroidThemePresetKey>(presetKey);
  const [fallbackMode, setFallbackMode] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      setScrollProgress(progress: number) {
        scrollProgressRef.current = progress;
        engineRef.current?.setState({
          scrollProgress: progress,
          calmMotion: calmMotionRef.current,
          presetKey: presetKeyRef.current,
        });
      },
      triggerCelebrationRipple() {
        engineRef.current?.triggerCelebrationRipple();
      },
    }),
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (!isWebGLAvailable()) {
      const id = window.requestAnimationFrame(() => setFallbackMode(true));
      return () => window.cancelAnimationFrame(id);
    }

    let engine: PolaroidStageEngine | null = null;
    try {
      engine = new PolaroidStageEngine(el);
      engine.setState({
        scrollProgress: scrollProgressRef.current,
        calmMotion: calmMotionRef.current,
        presetKey: presetKeyRef.current,
      });
      engineRef.current = engine;
    } catch {
      const id = window.requestAnimationFrame(() => setFallbackMode(true));
      return () => window.cancelAnimationFrame(id);
    }

    return () => {
      engineRef.current = null;
      engine?.dispose();
    };
  }, []);

  useEffect(() => {
    calmMotionRef.current = calmMotion;
    presetKeyRef.current = presetKey;
    engineRef.current?.setState({
      scrollProgress: scrollProgressRef.current,
      calmMotion,
      presetKey,
    });
  }, [calmMotion, presetKey]);

  if (fallbackMode) {
    return <div className="ks-stage ks-stage--fallback" aria-hidden="true" />;
  }

  return <div ref={containerRef} className="ks-stage" aria-hidden="true" />;
});
