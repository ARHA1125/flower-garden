"use client";

import { useEffect } from "react";

export type MotionPreset =
  | "split-left"
  | "split-right"
  | "spine-crest"
  | "arch-expand"
  | "compass-spin"
  | "timeline-spine"
  | "timepiece-zoom"
  | "depth";

interface TrackedNode {
  el: HTMLElement;
  preset: MotionPreset;
  depth: number;
  offsetTop: number;
  height: number;
  visible: boolean;
  centered: boolean;
}

interface TrackedScrubBlock {
  el: HTMLElement;
  words: HTMLElement[];
  offsetTop: number;
  height: number;
  visible: boolean;
}

interface TrackedStickyGallery {
  runway: HTMLElement;
  viewport: HTMLElement;
  track: HTMLElement;
  progressBar: HTMLElement | null;
  offsetTop: number;
  height: number;
  maxTravel: number;
  currentTx: number;
  targetTx: number;
  visible: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

/**
 * Single batched rAF choreography engine (zero GSAP, zero ScrollTrigger, zero per-frame DOM reads).
 * Combines:
 * 1. One-shot compositor CSS reveals via IntersectionObserver ([data-reveal])
 * 2. Continuous scroll-scrubbed depth, split-book, arch, compass, spine, and word illumination ([data-motion], [data-scrub-words])
 * 3. Native CSS position:sticky horizontal album glide ([data-horizontal-gallery])
 */
export function useScrollChoreography(
  calmMotion: boolean,
  enabled: boolean,
  rootRef: React.RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;

    const revealElements = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    const motionElements = Array.from(
      root.querySelectorAll<HTMLElement>("[data-motion]")
    );
    const scrubBlocksRaw = Array.from(
      root.querySelectorAll<HTMLElement>("[data-scrub-words]")
    );
    const galleryRunway = root.querySelector<HTMLElement>(
      "[data-horizontal-gallery]"
    );
    const galleryViewport = galleryRunway?.querySelector<HTMLElement>(
      "[data-horizontal-viewport]"
    );
    const galleryTrack = galleryRunway?.querySelector<HTMLElement>(
      "[data-horizontal-track]"
    );
    const galleryProgress = galleryRunway?.querySelector<HTMLElement>(
      "[data-album-progress]"
    );

    if (calmMotion) {
      for (const el of revealElements) {
        el.dataset.revealed = "true";
        el.style.transitionDelay = "";
      }
      for (const el of motionElements) {
        el.style.transform = "";
        el.style.opacity = "";
        el.style.willChange = "";
      }
      for (const block of scrubBlocksRaw) {
        const words = block.querySelectorAll<HTMLElement>(".scrub-word");
        words.forEach((word) => {
          word.style.opacity = "1";
          word.style.transform = "none";
        });
      }
      if (galleryRunway) {
        galleryRunway.style.height = "auto";
      }
      if (galleryViewport) {
        galleryViewport.style.overflowX = "auto";
      }
      if (galleryTrack) {
        galleryTrack.style.transform = "";
        galleryTrack.style.willChange = "";
      }
      if (galleryProgress) {
        galleryProgress.style.transform = "";
      }
      return;
    }

    if (galleryRunway) {
      galleryRunway.style.height = "";
    }
    if (galleryViewport) {
      galleryViewport.style.overflowX = "";
    }

    // 1. One-shot compositor reveals via IntersectionObserver (stay 100% solid once revealed)
    // Mask reveals translate 105% inside an overflow-hidden parent, so observe the parent box
    // to avoid zero-area ancestor clipping preventing IntersectionObserver from firing.
    const revealTargets = new Map<Element, HTMLElement[]>();
    const revealElement = (el: HTMLElement) => {
      const delay = Number(el.dataset.revealDelay || "0");
      if (delay > 0) {
        el.style.transitionDelay = `${delay}ms`;
      }
      el.dataset.revealed = "true";
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const targets = revealTargets.get(entry.target);
          if (targets) {
            targets.forEach(revealElement);
            revealTargets.delete(entry.target);
          }
          revealObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px -4% 0px" }
    );

    const vhInit = Math.max(1, window.innerHeight);
    for (const el of revealElements) {
      const observeTarget =
        el.dataset.reveal === "mask" && el.parentElement
          ? el.parentElement
          : el;
      const rect = observeTarget.getBoundingClientRect();
      if (rect.top < vhInit * 0.96) {
        revealElement(el);
      } else {
        const list = revealTargets.get(observeTarget) ?? [];
        list.push(el);
        revealTargets.set(observeTarget, list);
        if (list.length === 1) {
          revealObserver.observe(observeTarget);
        }
      }
    }

    // 2. Tracked scroll-scrubbed motion nodes
    const tracked: TrackedNode[] = motionElements.map((el) => ({
      el,
      preset: (el.dataset.motion as MotionPreset) || "depth",
      depth: Number(el.dataset.depth || "0"),
      offsetTop: 0,
      height: 0,
      visible: false,
      centered: el.dataset.motionCentered === "true",
    }));

    const trackedMap = new Map<Element, TrackedNode>();
    for (const item of tracked) {
      trackedMap.set(item.el, item);
    }

    const scrubBlocks: TrackedScrubBlock[] = scrubBlocksRaw
      .map((el) => ({
        el,
        words: Array.from(el.querySelectorAll<HTMLElement>(".scrub-word")),
        offsetTop: 0,
        height: 0,
        visible: false,
      }))
      .filter((b) => b.words.length > 0);

    const scrubMap = new Map<Element, TrackedScrubBlock>();
    for (const block of scrubBlocks) {
      scrubMap.set(block.el, block);
    }

    const stickyGallery: TrackedStickyGallery | null =
      galleryRunway && galleryViewport && galleryTrack
        ? {
            runway: galleryRunway,
            viewport: galleryViewport,
            track: galleryTrack,
            progressBar: galleryProgress ?? null,
            offsetTop: 0,
            height: 0,
            maxTravel: 0,
            currentTx: 0,
            targetTx: 0,
            visible: false,
          }
        : null;

    // Batched write -> read -> restore pass (zero layout thrash)
    const measureAll = () => {
      const scrollY = window.scrollY;
      const savedTransforms = tracked.map((item) => item.el.style.transform);
      const savedTrackTransform = stickyGallery
        ? stickyGallery.track.style.transform
        : "";

      for (const item of tracked) {
        if (item.centered && item.preset !== "timeline-spine") {
          item.el.style.transform = "translate3d(-50%, -50%, 0)";
        } else {
          item.el.style.transform = "none";
        }
      }
      if (stickyGallery) {
        stickyGallery.track.style.transform = "none";
      }

      for (const item of tracked) {
        const rect = item.el.getBoundingClientRect();
        item.offsetTop = rect.top + scrollY;
        item.height = Math.max(1, rect.height);
      }
      for (const block of scrubBlocks) {
        const rect = block.el.getBoundingClientRect();
        block.offsetTop = rect.top + scrollY;
        block.height = Math.max(1, rect.height);
      }
      if (stickyGallery) {
        const runwayRect = stickyGallery.runway.getBoundingClientRect();
        stickyGallery.offsetTop = runwayRect.top + scrollY;
        stickyGallery.height = Math.max(1, runwayRect.height);
        stickyGallery.maxTravel = Math.max(
          0,
          stickyGallery.track.scrollWidth - stickyGallery.viewport.clientWidth
        );
      }

      for (let i = 0; i < tracked.length; i++) {
        tracked[i].el.style.transform = savedTransforms[i];
      }
      if (stickyGallery) {
        stickyGallery.track.style.transform = savedTrackTransform;
      }
    };

    measureAll();

    let rafId = 0;
    let smoothScrollY = window.scrollY;
    let lastTime = performance.now();

    const applyFrame = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetY = window.scrollY;
      const vh = Math.max(1, window.innerHeight);
      const isDesktop = window.innerWidth >= 768;

      // On mobile/touch, lock 1:1 to native momentum scrolling; on desktop, apply subtle damping
      if (isDesktop) {
        smoothScrollY += (targetY - smoothScrollY) * Math.min(1, dt * 14);
      } else {
        smoothScrollY = targetY;
      }

      // Write-only loop 1: scrub motion nodes
      for (const item of tracked) {
        if (!item.visible) continue;

        const rectTop = item.offsetTop - smoothScrollY;
        const centerY = rectTop + item.height * 0.5;
        // 0 when top enters bottom of viewport, 1 when bottom leaves top
        const spanProgress = clamp(
          (vh - rectTop) / (vh + item.height),
          0,
          1
        );
        // 0 when entering bottom (94%), 1 when settled at center (50%)
        const settleProgress = easeOutCubic(
          (vh * 0.94 - centerY) / (vh * (isDesktop ? 0.44 : 0.36))
        );

        switch (item.preset) {
          case "split-left": {
            const rem = 1 - settleProgress;
            if (!isDesktop) {
              const ty = 22 * rem;
              const sc = 0.97 + settleProgress * 0.03;
              const op = 0.45 + settleProgress * 0.55;
              item.el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
              item.el.style.opacity = op.toFixed(3);
              break;
            }
            const tx = -42 * rem;
            const ry = 6.5 * rem;
            const op = 0.48 + settleProgress * 0.52;
            item.el.style.transform = `perspective(1100px) translate3d(${tx.toFixed(2)}px, 0, 0) rotateY(${ry.toFixed(2)}deg)`;
            item.el.style.opacity = op.toFixed(3);
            break;
          }
          case "split-right": {
            const rem = 1 - settleProgress;
            if (!isDesktop) {
              const ty = 22 * rem;
              const sc = 0.97 + settleProgress * 0.03;
              const op = 0.45 + settleProgress * 0.55;
              item.el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
              item.el.style.opacity = op.toFixed(3);
              break;
            }
            const tx = 42 * rem;
            const ry = -6.5 * rem;
            const op = 0.48 + settleProgress * 0.52;
            item.el.style.transform = `perspective(1100px) translate3d(${tx.toFixed(2)}px, 0, 0) rotateY(${ry.toFixed(2)}deg)`;
            item.el.style.opacity = op.toFixed(3);
            break;
          }
          case "spine-crest": {
            const sc = 0.78 + settleProgress * 0.26;
            const op = 0.2 + settleProgress * 0.7;
            item.el.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(4)})`;
            item.el.style.opacity = op.toFixed(3);
            break;
          }
          case "arch-expand": {
            const sc = isDesktop
              ? 0.86 + spanProgress * 0.26
              : 0.92 + spanProgress * 0.14;
            const op = 0.1 + spanProgress * 0.14;
            item.el.style.transform = item.centered
              ? `translate3d(-50%, -50%, 0) scale(${sc.toFixed(4)})`
              : `scale(${sc.toFixed(4)})`;
            item.el.style.opacity = op.toFixed(3);
            break;
          }
          case "compass-spin": {
            const rot = isDesktop
              ? -24 + spanProgress * 52
              : -16 + spanProgress * 32;
            const sc = isDesktop
              ? 0.92 + spanProgress * 0.16
              : 0.94 + spanProgress * 0.1;
            item.el.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
            break;
          }
          case "timeline-spine": {
            const draw = clamp((vh * 0.76 - rectTop) / Math.max(1, item.height * 0.85), 0, 1);
            item.el.style.transform = `translate3d(-50%, 0, 0) scaleY(${draw.toFixed(4)})`;
            break;
          }
          case "timepiece-zoom": {
            const sc = (isDesktop ? 0.93 : 0.96) + settleProgress * (isDesktop ? 0.07 : 0.04);
            const op = 0.68 + settleProgress * 0.32;
            item.el.style.transform = `scale(${sc.toFixed(4)})`;
            item.el.style.opacity = op.toFixed(3);
            break;
          }
          case "depth": {
            const shift = isDesktop ? item.depth : item.depth * 0.32;
            const ty = (spanProgress * 2 - 1) * shift;
            item.el.style.transform = item.centered
              ? `translate3d(-50%, -50%, 0) translate3d(0, ${ty.toFixed(2)}px, 0)`
              : `translate3d(0, ${ty.toFixed(2)}px, 0)`;
            break;
          }
        }
      }

      // Write-only loop 2: word-by-word verse illumination
      for (const block of scrubBlocks) {
        if (!block.visible) continue;
        const rectTop = block.offsetTop - smoothScrollY;
        const progress = clamp(
          (vh * 0.84 - rectTop) / Math.max(1, vh * 0.38 + block.height * 0.45),
          0,
          1
        );
        const count = block.words.length;
        for (let i = 0; i < count; i++) {
          const wordStart = (i / count) * 0.78;
          const wordProg = clamp((progress - wordStart) / 0.22, 0, 1);
          const op = 0.24 + wordProg * 0.76;
          const ty = (1 - wordProg) * 4;
          const wordEl = block.words[i];
          wordEl.style.opacity = op.toFixed(3);
          wordEl.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
        }
      }

      // Write-only loop 3: damped sticky horizontal gallery glide (all viewports)
      let gallerySettled = true;
      if (stickyGallery && stickyGallery.visible) {
        if (stickyGallery.maxTravel > 24) {
          const scrollSpan = Math.max(1, stickyGallery.height - vh);
          const progress = clamp(
            (smoothScrollY - stickyGallery.offsetTop) / scrollSpan,
            0,
            1
          );
          const targetTx = -progress * stickyGallery.maxTravel;
          stickyGallery.targetTx = targetTx;
          stickyGallery.currentTx +=
            (targetTx - stickyGallery.currentTx) * Math.min(1, dt * 11);
          if (Math.abs(targetTx - stickyGallery.currentTx) < 0.35) {
            stickyGallery.currentTx = targetTx;
          } else {
            gallerySettled = false;
          }
          const smoothProgress = clamp(
            -stickyGallery.currentTx / stickyGallery.maxTravel,
            0,
            1
          );
          stickyGallery.track.style.transform = `translate3d(${stickyGallery.currentTx.toFixed(2)}px, 0, 0)`;
          if (stickyGallery.progressBar) {
            stickyGallery.progressBar.style.transform = `scaleX(${smoothProgress.toFixed(4)})`;
          }
        } else {
          stickyGallery.currentTx = 0;
          stickyGallery.targetTx = 0;
          stickyGallery.track.style.transform = "";
          if (stickyGallery.progressBar) {
            stickyGallery.progressBar.style.transform = "scaleX(0)";
          }
        }
      }

      if (Math.abs(targetY - smoothScrollY) >= 0.35 || !gallerySettled) {
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    const scheduleFrame = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    const motionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const node = trackedMap.get(entry.target);
          if (node) {
            node.visible = entry.isIntersecting;
            node.el.style.willChange = entry.isIntersecting
              ? "transform, opacity"
              : "";
          }
          const scrub = scrubMap.get(entry.target);
          if (scrub) {
            scrub.visible = entry.isIntersecting;
          }
          if (stickyGallery && entry.target === stickyGallery.runway) {
            stickyGallery.visible = entry.isIntersecting;
            stickyGallery.track.style.willChange = entry.isIntersecting
              ? "transform"
              : "";
          }
        }
        scheduleFrame();
      },
      { rootMargin: "240px 0px 240px 0px" }
    );

    for (const item of tracked) {
      motionObserver.observe(item.el);
    }
    for (const block of scrubBlocks) {
      motionObserver.observe(block.el);
    }
    if (stickyGallery) {
      motionObserver.observe(stickyGallery.runway);
    }

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (nextW === lastW && Math.abs(nextH - lastH) < 120) return;
      lastW = nextW;
      lastH = nextH;
      measureAll();
      scheduleFrame();
    };

    const onOrientationChange = () => {
      window.setTimeout(() => {
        lastW = window.innerWidth;
        lastH = window.innerHeight;
        measureAll();
        scheduleFrame();
      }, 120);
    };

    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onOrientationChange);
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureAll();
        scheduleFrame();
      });
    }

    scheduleFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      revealObserver.disconnect();
      motionObserver.disconnect();
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrientationChange);
      for (const item of tracked) {
        item.el.style.transform = "";
        item.el.style.opacity = "";
        item.el.style.willChange = "";
      }
      for (const block of scrubBlocks) {
        for (const word of block.words) {
          word.style.opacity = "";
          word.style.transform = "";
        }
      }
      if (stickyGallery) {
        stickyGallery.runway.style.height = "";
        stickyGallery.viewport.style.overflowX = "";
        stickyGallery.track.style.transform = "";
        stickyGallery.track.style.willChange = "";
        if (stickyGallery.progressBar) {
          stickyGallery.progressBar.style.transform = "";
        }
      }
    };
  }, [calmMotion, enabled, rootRef]);
}
