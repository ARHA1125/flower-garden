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
import type { SumiThemePresetKey } from "@/templates/sumi-vows/config/wedding";

export interface SumiCanvasStageHandle {
  setScrollProgress: (progress: number) => void;
  triggerCelebrationChime: () => void;
}

interface SumiCanvasStageProps {
  calmMotion: boolean;
  presetKey?: SumiThemePresetKey;
}

export const SumiCanvasStage = forwardRef<
  SumiCanvasStageHandle,
  SumiCanvasStageProps
>(function SumiCanvasStage({ calmMotion, presetKey = "vermilion" }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SumiStageEngine | null>(null);
  const scrollProgressRef = useRef(0);
  const calmMotionRef = useRef(calmMotion);
  const presetKeyRef = useRef<SumiThemePresetKey>(presetKey);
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
    return (
      <div className="sumi-stage sumi-stage--fallback" aria-hidden="true">
        <div className="sumi-stage__archival-wash" />
      </div>
    );
  }

  return <div ref={containerRef} className="sumi-stage" aria-hidden="true" />;
});
