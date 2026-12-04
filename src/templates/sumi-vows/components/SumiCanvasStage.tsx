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
  SumiStageEngine,
} from "@/templates/sumi-vows/scene/SumiStageEngine";

export interface SumiCanvasStageHandle {
  setScrollProgress: (progress: number) => void;
  triggerCelebrationChime: () => void;
}

interface SumiCanvasStageProps {
  calmMotion: boolean;
}

export const SumiCanvasStage = forwardRef<
  SumiCanvasStageHandle,
  SumiCanvasStageProps
>(function SumiCanvasStage({ calmMotion }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SumiStageEngine | null>(null);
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
      triggerCelebrationChime() {
        engineRef.current?.triggerCelebrationChime();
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

    let engine: SumiStageEngine | null = null;
    try {
      engine = new SumiStageEngine(el);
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
    return (
      <div className="sumi-stage sumi-stage--fallback" aria-hidden="true">
        <div className="sumi-stage__archival-wash" />
      </div>
    );
  }

  return <div ref={containerRef} className="sumi-stage" aria-hidden="true" />;
});
