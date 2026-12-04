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

export interface PolaroidCanvasStageHandle {
  setScrollProgress: (progress: number) => void;
  triggerCelebrationRipple: () => void;
}

interface PolaroidCanvasStageProps {
  calmMotion: boolean;
}

export const PolaroidCanvasStage = forwardRef<
  PolaroidCanvasStageHandle,
  PolaroidCanvasStageProps
>(function PolaroidCanvasStage({ calmMotion }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PolaroidStageEngine | null>(null);
  const scrollProgressRef = useRef(0);
  const calmMotionRef = useRef(calmMotion);
  const [fallbackMode, setFallbackMode] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      setScrollProgress(progress: number) {
        scrollProgressRef.current = progress;
        engineRef.current?.setState({
          scrollProgress: progress,
          calmMotion: calmMotionRef.current,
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
    engineRef.current?.setState({
      scrollProgress: scrollProgressRef.current,
      calmMotion,
    });
  }, [calmMotion]);

  if (fallbackMode) {
    return <div className="ks-stage ks-stage--fallback" aria-hidden="true" />;
  }

  return <div ref={containerRef} className="ks-stage" aria-hidden="true" />;
});
