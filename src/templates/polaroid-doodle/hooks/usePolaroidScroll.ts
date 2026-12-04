"use client";

import { useEffect, type RefObject } from "react";
import Lenis from "lenis";

interface ChapterAnchor {
  id: string;
  top: number;
}

export interface PolaroidScrollOptions {
  containerRef: RefObject<HTMLElement | null>;
  timelineTrackRef: RefObject<HTMLDivElement | null>;
  chapterIds: readonly string[];
  enabled: boolean;
  calmMotion: boolean;
  onScrollProgress: (progress: number) => void;
  onActiveChapterChange: (chapterId: string) => void;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function usePolaroidScroll({
  containerRef,
  timelineTrackRef,
  chapterIds,
  enabled,
  calmMotion,
  onScrollProgress,
  onActiveChapterChange,
}: PolaroidScrollOptions): void {
  useEffect(() => {
    if (!enabled) return;
    const container = containerRef.current;
    if (!container) return;

    const revealNodes = Array.from(
      container.querySelectorAll<HTMLElement>("[data-reveal]")
    );

    // 1. Scroll-Triggered Reveal via data-revealed="true" (immune to React className diffs)
    if (calmMotion) {
      for (const el of revealNodes) {
        el.dataset.revealed = "true";
      }
    } else {
      for (const el of revealNodes) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) {
          el.dataset.revealed = "true";
        }
      }
    }

    const revealObserver = calmMotion
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                const target = entry.target as HTMLElement;
                target.dataset.revealed = "true";
                revealObserver?.unobserve(target);
              }
            }
          },
          { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
        );

    if (revealObserver) {
      for (const el of revealNodes) {
        if (el.dataset.revealed !== "true") {
          revealObserver.observe(el);
        }
      }
    }

    // 2. Batched geometry measurement for chapter tracking & scroll-drawn timeline trail
    let vh = window.innerHeight || 900;
    let vw = window.innerWidth || 1280;
    let maxScroll = 1;
    let chapterAnchors: ChapterAnchor[] = [];
    let trackTop = 0;
    let trackHeight = 600;

    const measureAll = () => {
      vh = window.innerHeight || 900;
      vw = window.innerWidth || 1280;
      const doc = document.documentElement;
      maxScroll = Math.max(1, doc.scrollHeight - vh);
      const scrollY = window.scrollY;

      chapterAnchors = chapterIds
        .map((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          return { id, top: el.getBoundingClientRect().top + scrollY };
        })
        .filter((item): item is ChapterAnchor => item !== null);

      const trackEl = timelineTrackRef.current;
      if (trackEl) {
        const rect = trackEl.getBoundingClientRect();
        trackTop = rect.top + scrollY;
        trackHeight = Math.max(200, rect.height);
      }
    };

    measureAll();

    // 3. Smooth Lenis scroll on both desktop & mobile
    let lenis: Lenis | null = null;
    if (!calmMotion) {
      lenis = new Lenis({
        lerp: vw < 768 ? 0.11 : 0.09,
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.14,
        touchMultiplier: 1.15,
        wheelMultiplier: 0.94,
      });
    }

    let lastChapterId = chapterIds[0] ?? "cover";
    let lastAppliedScroll = -1;

    const applyScrollFrame = (scrollY: number, force = false) => {
      if (!force && Math.abs(scrollY - lastAppliedScroll) < 0.05) return;
      lastAppliedScroll = scrollY;

      const progress = clamp01(scrollY / maxScroll);
      onScrollProgress(progress);

      // Update active binder pill chapter
      const probeY = scrollY + vh * 0.38;
      let currentChapter = chapterAnchors[0]?.id ?? lastChapterId;
      for (let i = 0; i < chapterAnchors.length; i++) {
        if (chapterAnchors[i].top <= probeY) {
          currentChapter = chapterAnchors[i].id;
        }
      }
      if (currentChapter !== lastChapterId) {
        lastChapterId = currentChapter;
        onActiveChapterChange(currentChapter);
      }

      // Scrub the hand-drawn SVG timeline path as the user scrolls through the scrapbook story
      const trackEl = timelineTrackRef.current;
      if (trackEl) {
        const drawProgress = calmMotion
          ? 1
          : clamp01((scrollY + vh * 0.62 - trackTop) / trackHeight);
        trackEl.style.setProperty("--pd-path-draw", drawProgress.toFixed(4));
      }
    };

    let rafId = 0;
    let roRaf = 0;
    let active = true;
    let nativeTicking = false;

    const rafLoop = (time: number) => {
      if (!active) return;
      if (lenis) {
        lenis.raf(time);
        applyScrollFrame(lenis.scroll);
        rafId = window.requestAnimationFrame(rafLoop);
      }
    };

    const onNativeScroll = () => {
      if (lenis || nativeTicking) return;
      nativeTicking = true;
      window.requestAnimationFrame(() => {
        nativeTicking = false;
        if (!active) return;
        applyScrollFrame(window.scrollY);
      });
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!active) return;
        measureAll();
        lenis?.resize();
        applyScrollFrame(lenis ? lenis.scroll : window.scrollY, true);
      }, 140);
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!active || roRaf) return;
      roRaf = window.requestAnimationFrame(() => {
        roRaf = 0;
        if (!active) return;
        measureAll();
        lenis?.resize();
      });
    });
    resizeObserver.observe(container);

    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      fontsReady.then(() => {
        if (!active) return;
        measureAll();
        lenis?.resize();
        applyScrollFrame(lenis ? lenis.scroll : window.scrollY, true);
      });
    }

    const initRaf = window.requestAnimationFrame(() => {
      if (!active) return;
      measureAll();
      applyScrollFrame(window.scrollY, true);
      if (lenis) {
        rafId = window.requestAnimationFrame(rafLoop);
      }
    });

    window.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      active = false;
      window.cancelAnimationFrame(initRaf);
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(roRaf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("resize", onResize);
      resizeObserver.disconnect();
      revealObserver?.disconnect();
      lenis?.destroy();
    };
  }, [
    containerRef,
    timelineTrackRef,
    chapterIds,
    enabled,
    calmMotion,
    onScrollProgress,
    onActiveChapterChange,
  ]);
}
