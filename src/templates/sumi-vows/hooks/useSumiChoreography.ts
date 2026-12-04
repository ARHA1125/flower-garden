"use client";

import { useEffect, type RefObject } from "react";
import Lenis from "lenis";

interface ParallaxTarget {
  el: HTMLElement;
  strength: number;
  baseTop: number;
  height: number;
}

interface ChapterAnchor {
  id: string;
  top: number;
}

export interface SumiScrollytellingOptions {
  containerRef: RefObject<HTMLElement | null>;
  chapterIds: readonly string[];
  enabled: boolean;
  calmMotion: boolean;
  onScrollProgress: (progress: number) => void;
  onActiveChapterChange: (chapterId: string) => void;
  onActiveStoryBeatChange: (beatIndex: number) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function useSumiChoreography({
  containerRef,
  chapterIds,
  enabled,
  calmMotion,
  onScrollProgress,
  onActiveChapterChange,
  onActiveStoryBeatChange,
}: SumiScrollytellingOptions): void {
  useEffect(() => {
    if (!enabled) return;
    const container = containerRef.current;
    if (!container) return;

    const revealNodes = Array.from(
      container.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    const parallaxNodes = Array.from(
      container.querySelectorAll<HTMLElement>("[data-parallax]")
    );
    const storyBeatNodes = Array.from(
      container.querySelectorAll<HTMLElement>("[data-story-beat]")
    );

    // 1. Scroll-Triggered Reveal Observer (uses data-revealed so React className updates never wipe it)
    if (calmMotion) {
      for (const el of revealNodes) {
        el.dataset.revealed = "true";
      }
      for (const el of parallaxNodes) {
        el.style.transform = "";
        el.style.willChange = "";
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
          {
            rootMargin: "0px 0px -6% 0px",
            threshold: 0.05,
          }
        );

    if (revealObserver) {
      for (const el of revealNodes) {
        if (el.dataset.revealed !== "true") {
          revealObserver.observe(el);
        }
      }
    }

    // 2. Parallax visibility gating (only compute GPU transforms for onscreen elements)
    const visibleParallax = new Set<HTMLElement>();
    const parallaxObserver = calmMotion
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const target = entry.target as HTMLElement;
              if (entry.isIntersecting) {
                visibleParallax.add(target);
                target.style.willChange = "transform";
              } else {
                visibleParallax.delete(target);
                target.style.willChange = "auto";
              }
            }
          },
          { rootMargin: "180px 0px 180px 0px", threshold: 0 }
        );

    if (parallaxObserver) {
      for (const el of parallaxNodes) {
        parallaxObserver.observe(el);
      }
    }

    // 3. Batched geometry measurements (zero getBoundingClientRect inside scroll loop)
    let vh = window.innerHeight || 900;
    let vw = window.innerWidth || 1280;
    let maxScroll = 1;
    let parallaxTargets: ParallaxTarget[] = [];
    let chapterAnchors: ChapterAnchor[] = [];
    let beatTops: Array<{ index: number; center: number }> = [];

    const measureAll = () => {
      vh = window.innerHeight || 900;
      vw = window.innerWidth || 1280;
      const doc = document.documentElement;
      maxScroll = Math.max(1, doc.scrollHeight - vh);
      const scrollY = window.scrollY;

      parallaxTargets = parallaxNodes.map((el) => {
        const prev = el.style.transform;
        el.style.transform = "none";
        const rect = el.getBoundingClientRect();
        el.style.transform = prev;
        return {
          el,
          strength: Number.parseFloat(el.dataset.parallax || "0") || 0,
          baseTop: rect.top + scrollY,
          height: rect.height || 240,
        };
      });

      chapterAnchors = chapterIds
        .map((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          return { id, top: el.getBoundingClientRect().top + scrollY };
        })
        .filter((item): item is ChapterAnchor => item !== null);

      beatTops = storyBeatNodes.map((el, fallbackIdx) => {
        const rect = el.getBoundingClientRect();
        const parsed = Number.parseInt(
          el.dataset.storyBeat || String(fallbackIdx),
          10
        );
        return {
          index: Number.isNaN(parsed) ? fallbackIdx : parsed,
          center: rect.top + scrollY + rect.height * 0.45,
        };
      });
    };

    measureAll();

    // 4. Lenis smooth scroll across desktop, DevTools mobile preview, and touch screens
    const useLenis = !calmMotion;

    let lenis: Lenis | null = null;
    if (useLenis) {
      lenis = new Lenis({
        lerp: vw < 768 ? 0.11 : 0.088,
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.14,
        touchMultiplier: 1.15,
        wheelMultiplier: 0.92,
      });
    }

    let lastChapterId = chapterIds[0] ?? "cover";
    let lastBeatIndex = 0;
    let lastAppliedScroll = -1;

    const applyScrollFrame = (scrollY: number, force = false) => {
      if (!force && Math.abs(scrollY - lastAppliedScroll) < 0.05) return;
      lastAppliedScroll = scrollY;
      const progress = clamp(scrollY / maxScroll, 0, 1);
      onScrollProgress(progress);

      // Update active chapter without layout reads
      const probeY = scrollY + vh * 0.36;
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

      // Update active scrollytelling story beat for sticky photo stage
      if (beatTops.length > 0) {
        // On mobile the sticky photo stage sits near the top, so focus the reading zone lower
        const viewMid = scrollY + vh * (vw <= 900 ? 0.62 : 0.5);
        let closestBeat = beatTops[0].index;
        let bestDist = Infinity;
        for (let i = 0; i < beatTops.length; i++) {
          const dist = Math.abs(beatTops[i].center - viewMid);
          if (dist < bestDist) {
            bestDist = dist;
            closestBeat = beatTops[i].index;
          }
        }
        if (closestBeat !== lastBeatIndex) {
          lastBeatIndex = closestBeat;
          onActiveStoryBeatChange(closestBeat);
        }
      }

      // Apply subtle GPU-only depth parallax across both desktop and mobile
      if (!calmMotion && parallaxTargets.length > 0) {
        const viewportFactor = vw < 768 ? 0.72 : 1;
        for (let i = 0; i < parallaxTargets.length; i++) {
          const item = parallaxTargets[i];
          if (!visibleParallax.has(item.el)) continue;
          const centerInView = item.baseTop - scrollY + item.height * 0.5;
          const normalized = clamp(
            (centerInView - vh * 0.5) / (vh * 0.75),
            -1.2,
            1.2
          );
          const offsetY = normalized * item.strength * 46 * viewportFactor;
          item.el.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
        }
      }
    };

    let rafId = 0;
    let active = true;
    let scrollTicking = false;

    const rafLoop = (time: number) => {
      if (!active) return;
      if (lenis) {
        lenis.raf(time);
        applyScrollFrame(lenis.scroll);
        rafId = window.requestAnimationFrame(rafLoop);
      }
    };

    const onNativeScroll = () => {
      if (lenis || scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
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
      }, 150);
    };

    const onOrientationChange = () => {
      window.setTimeout(() => {
        if (!active) return;
        measureAll();
        lenis?.resize();
        applyScrollFrame(lenis ? lenis.scroll : window.scrollY, true);
      }, 240);
    };

    let roRaf = 0;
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

    // Initial sync via rAF so we never trigger React setState synchronously in effect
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
    window.addEventListener("orientationchange", onOrientationChange);

    return () => {
      active = false;
      window.cancelAnimationFrame(initRaf);
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(roRaf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrientationChange);
      resizeObserver.disconnect();
      revealObserver?.disconnect();
      parallaxObserver?.disconnect();
      lenis?.destroy();
      for (const el of parallaxNodes) {
        el.style.willChange = "auto";
      }
    };
  }, [
    containerRef,
    chapterIds,
    enabled,
    calmMotion,
    onScrollProgress,
    onActiveChapterChange,
    onActiveStoryBeatChange,
  ]);
}
