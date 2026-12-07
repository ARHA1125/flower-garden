"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  useSyncExternalStore,
} from "react";
import Lenis from "lenis";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";
import type { InvitationLiveStreamContent } from "@/lib/api";
import {
  buildStoryChapters,
  storyScrollState,
  type ChapterScrollAnchor,
  type StoryStationKey,
} from "@/templates/royal-heirloom/lib/story-scroll";
import { useScrollChoreography } from "@/templates/royal-heirloom/hooks/useScrollChoreography";
import Cover from "./Cover";
import StoryScene3D from "./StoryScene3D";
import HeroSection from "./HeroSection";
import QuoteSection from "./QuoteSection";
import CoupleSection from "./CoupleSection";
import EventSection from "./EventSection";
import CountdownSection from "./CountdownSection";
import GallerySection from "./GallerySection";
import GiftSection from "./GiftSection";
import RSVPSection from "./RSVPSection";
import GuestBookSection from "./GuestBookSection";
import FooterSection from "./FooterSection";
import MusicPlayer, { type MusicPlayerHandle } from "./MusicPlayer";
import Particles from "./Particles";
import ChapterNav from "./ChapterNav";
import { useVisualEdit, VisualEditTrigger } from "@/components/VisualEditContext";

export interface InvitationExperienceData {
  invitationId?: string;
  guestName?: string;
  themeKey?: string;
  openingGreeting?: string;
  openingDescription?: string;
  groom: {
    name: string;
    fullName: string;
    father: string;
    mother: string;
    childOrder: string;
    photo: string;
    instagram: string;
  };
  bride: {
    name: string;
    fullName: string;
    father: string;
    mother: string;
    childOrder: string;
    photo: string;
    instagram: string;
  };
  akad: {
    date: string;
    time: string;
    endTime: string;
    venue: string;
    address: string;
    mapsUrl: string;
  };
  resepsi: {
    date: string;
    time: string;
    endTime: string;
    venue: string;
    address: string;
    mapsUrl: string;
    dressCode?: string;
  };
  quotes: Array<{ text: string; source: string }>;
  gallery: Array<{ src: string; alt: string }>;
  gifts: Array<{
    type: string;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    label?: string;
    address?: string;
    phone?: string;
  }>;
  hashtag: string;
  footerText: string;
  hidePoweredBy?: boolean;
  customFooterCredit?: string;
  musicUrl?: string;
  musicTitle?: string;
  guestCode?: string;
  guestMaxPax?: number | null;
  guestMessages?: GuestMessage[];
  liveStream?: InvitationLiveStreamContent;
  features: {
    music: boolean;
    particles: boolean;
    threeD: boolean;
    rsvp: boolean;
    gifts: boolean;
    gallery: boolean;
    countdown: boolean;
    guestBook: boolean;
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

function getGuestNameSnapshot(): string {
  const params = new URLSearchParams(window.location.search);
  const to = params.get("to");
  return to ? decodeURIComponent(to) : "Tamu Undangan";
}

function subscribeReducedMotion(cb: () => void): () => void {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function InvitationExperience({
  data,
}: {
  data: InvitationExperienceData;
}) {
  const { enabled: visualEditEnabled } = useVisualEdit();
  const [coverPhase, setCoverPhase] = useState<"closed" | "opening" | "open">(
    visualEditEnabled ? "open" : "closed"
  );
  const isOpen = coverPhase !== "closed";
  const coverExited = coverPhase === "open";
  const urlGuestName = useSyncExternalStore(
    subscribeNoop,
    getGuestNameSnapshot,
    () => "Tamu Undangan"
  );
  const guestName = data.guestName?.trim() || urlGuestName;
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const [calmMotionOverride, setCalmMotionOverride] = useState<boolean | null>(
    null
  );
  const calmMotion = calmMotionOverride ?? reducedMotion;

  const [activeChapterId, setActiveChapterId] =
    useState<StoryStationKey>("opening");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [deepStationsReady, setDeepStationsReady] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const autoPlayRafRef = useRef<number | null>(null);
  const musicControlRef = useRef<MusicPlayerHandle | null>(null);

  const chapters = useMemo(
    () =>
      buildStoryChapters({
        hasQuotes: data.quotes.length > 0,
        hasCountdown: data.features.countdown,
        hasGallery: data.features.gallery && data.gallery.length > 0,
        hasGifts: data.features.gifts && data.gifts.length > 0,
        hasRsvp: data.features.rsvp,
        hasGuestBook: Boolean(data.features.guestBook && data.invitationId),
      }),
    [
      data.quotes.length,
      data.features.countdown,
      data.features.gallery,
      data.gallery.length,
      data.features.gifts,
      data.gifts.length,
      data.features.rsvp,
      data.features.guestBook,
      data.invitationId,
    ]
  );

  const chapterNumberMap = useMemo(() => {
    const map = new Map<StoryStationKey, string>();
    chapters.forEach((ch) => map.set(ch.id, ch.number));
    return map;
  }, [chapters]);

  useScrollChoreography(calmMotion, coverExited, stageRef);

  useEffect(() => {
    storyScrollState.reducedMotion = calmMotion;
  }, [calmMotion]);

  useEffect(() => {
    if (!coverExited) return;
    const timer = window.setTimeout(() => setDeepStationsReady(true), 180);
    return () => window.clearTimeout(timer);
  }, [coverExited]);

  const handleOpen = useCallback(() => {
    musicControlRef.current?.play();
    setCoverPhase((prev) => (prev === "closed" ? "opening" : prev));
    if (window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
  }, []);

  const handleOpenComplete = useCallback(() => {
    setCoverPhase("open");
  }, []);

  // Lightweight Lenis desktop-only wheel smoothing (native momentum preserved on touch/mobile)
  useEffect(() => {
    const isTouchOrMobile =
      window.innerWidth < 768 ||
      window.matchMedia("(pointer: coarse)").matches;

    if (!coverExited || calmMotion || isTouchOrMobile) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", (instance) => {
      storyScrollState.velocity = instance.velocity;
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [coverExited, calmMotion]);

  // Single passive rAF-throttled scroll tracker & DOM chapter anchor publisher
  useEffect(() => {
    if (!coverExited || !stageRef.current) return;

    interface ChapterMeasure {
      id: StoryStationKey;
      top: number;
      height: number;
    }

    let chapterMeasures: ChapterMeasure[] = [];
    let maxScroll = 1;
    let ticking = false;
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let prevActiveId: StoryStationKey = "opening";

    const measureLayout = () => {
      const vh = Math.max(1, window.innerHeight);
      maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - vh
      );
      chapterMeasures = chapters
        .map((ch) => {
          const el = document.getElementById(`chapter-${ch.id}`);
          if (!el) return null;
          return {
            id: ch.id,
            top: el.offsetTop,
            height: Math.max(1, el.offsetHeight),
          };
        })
        .filter((item): item is ChapterMeasure => item !== null);

      const anchors: ChapterScrollAnchor[] = chapterMeasures.map((m, idx) => {
        const startP = Math.max(0, Math.min(1, m.top / maxScroll));
        const endP = Math.max(
          startP + 0.001,
          Math.min(1, (m.top + m.height) / maxScroll)
        );
        const anchorY =
          idx === 0
            ? 0
            : m.top + Math.max(0, m.height - vh) * 0.45;
        const anchorP = Math.max(0, Math.min(1, anchorY / maxScroll));
        return { id: m.id, anchorP, startP, endP };
      });
      storyScrollState.chapterAnchors = anchors;
    };

    const syncScroll = () => {
      ticking = false;
      const now = performance.now();
      const dt = Math.max(0.004, Math.min(0.1, (now - lastTime) / 1000));
      const y = window.scrollY;
      if (!lenisRef.current) {
        const rawVelocity = (y - lastY) / dt;
        storyScrollState.velocity = Math.max(-2400, Math.min(2400, rawVelocity)) * 0.016;
      }
      lastY = y;
      lastTime = now;

      const progress = Math.max(0, Math.min(1, y / maxScroll));
      storyScrollState.globalProgress = progress;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const viewportMid = y + window.innerHeight * 0.42;
      let activeIdx = 0;
      for (let i = 0; i < chapterMeasures.length; i++) {
        if (chapterMeasures[i].top <= viewportMid) {
          activeIdx = i;
        }
      }

      const active = chapterMeasures[activeIdx];
      if (active) {
        const chProg = Math.max(
          0,
          Math.min(1, (viewportMid - active.top) / active.height)
        );
        storyScrollState.activeIndex = activeIdx;
        storyScrollState.activeId = active.id;
        storyScrollState.chapterProgress = chProg;

        if (active.id !== prevActiveId) {
          prevActiveId = active.id;
          setActiveChapterId(active.id);
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(syncScroll);
      }
    };

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (nextW === lastW && Math.abs(nextH - lastH) < 120) return;
      lastW = nextW;
      lastH = nextH;
      measureLayout();
      onScroll();
    };

    const onOrientationChange = () => {
      window.setTimeout(() => {
        lastW = window.innerWidth;
        lastH = window.innerHeight;
        measureLayout();
        onScroll();
      }, 120);
    };

    measureLayout();
    syncScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onOrientationChange);
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureLayout();
        onScroll();
      });
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrientationChange);
    };
  }, [coverExited, chapters]);

  // Smooth auto-scroll mode (yields immediately on wheel, touch, or key navigation)
  useEffect(() => {
    if (!isAutoPlaying || !isOpen) {
      if (autoPlayRafRef.current !== null) {
        window.cancelAnimationFrame(autoPlayRafRef.current);
        autoPlayRafRef.current = null;
      }
      return;
    }

    let lastTime = performance.now();

    const stopAuto = () => {
      setIsAutoPlaying(false);
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 2) {
        setIsAutoPlaying(false);
        return;
      }

      const pxPerSecond = calmMotion ? 56 : 74;
      const nextY = window.scrollY + pxPerSecond * dt;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(nextY, { immediate: true });
      } else {
        window.scrollBy({ top: pxPerSecond * dt, behavior: "auto" });
      }
      autoPlayRafRef.current = window.requestAnimationFrame(step);
    };

    const onKeyInterrupt = (event: KeyboardEvent) => {
      if (
        [
          "ArrowDown",
          "ArrowUp",
          "PageDown",
          "PageUp",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      ) {
        stopAuto();
      }
    };

    window.addEventListener("wheel", stopAuto, { passive: true });
    window.addEventListener("touchstart", stopAuto, { passive: true });
    window.addEventListener("keydown", onKeyInterrupt);
    autoPlayRafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (autoPlayRafRef.current !== null) {
        window.cancelAnimationFrame(autoPlayRafRef.current);
        autoPlayRafRef.current = null;
      }
      window.removeEventListener("wheel", stopAuto);
      window.removeEventListener("touchstart", stopAuto);
      window.removeEventListener("keydown", onKeyInterrupt);
    };
  }, [isAutoPlaying, calmMotion, isOpen]);

  const scrollToChapter = useCallback(
    (id: StoryStationKey) => {
      setIsAutoPlaying(false);
      const target = document.getElementById(`chapter-${id}`);
      if (!target) return;

      if (lenisRef.current && !calmMotion) {
        lenisRef.current.scrollTo(target, { duration: 1.15 });
      } else {
        target.scrollIntoView({
          behavior: calmMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    },
    [calmMotion]
  );

  const handleToggleAutoPlay = useCallback(() => {
    setIsAutoPlaying((prev) => !prev);
  }, []);

  const handleToggleCalmMotion = useCallback(() => {
    setCalmMotionOverride((prev) => !(prev ?? reducedMotion));
  }, [reducedMotion]);

  const nextAfterOpening = chapters[1]?.id ?? "couple";

  return (
    <main className="relative min-h-[100dvh]">
      {data.features.threeD && (
        <StoryScene3D
          themeKey={data.themeKey}
          isOpen={coverExited}
          coverVisible={false}
          mountStoryStations={deepStationsReady}
          animateLoop={coverExited}
          calmMotion={calmMotion}
        />
      )}

      {coverPhase !== "open" && (
        <Cover
          groomName={data.groom.name}
          brideName={data.bride.name}
          guestName={guestName}
          date={data.akad.date}
          isOpening={coverPhase === "opening"}
          reducedMotion={calmMotion}
          onOpen={handleOpen}
          onOpenComplete={handleOpenComplete}
        />
      )}

      {data.features.music && data.musicUrl && (
        <MusicPlayer
          src={data.musicUrl}
          title={data.musicTitle}
          autoStart={isOpen}
          visible={coverExited}
          controlRef={musicControlRef}
        />
      )}

      {coverExited && (
        <VisualEditTrigger
          section="music"
          label="Edit Musik"
          className="fixed bottom-5 left-5"
        />
      )}

      <div
        ref={stageRef}
        aria-hidden={!isOpen || undefined}
        className={`relative ${!isOpen ? "pointer-events-none select-none" : ""}`}
      >
        {coverExited &&
          data.features.particles &&
          !calmMotion && <Particles />}

        {coverExited && (
          <ChapterNav
            chapters={chapters}
            activeId={activeChapterId}
            progressBarRef={progressBarRef}
            isAutoPlaying={isAutoPlaying}
            calmMotion={calmMotion}
            onSelectChapter={scrollToChapter}
            onToggleAutoPlay={handleToggleAutoPlay}
            onToggleCalmMotion={handleToggleCalmMotion}
          />
        )}

        <HeroSection
          groomName={data.groom.name}
          brideName={data.bride.name}
          date={data.akad.date}
          openingGreeting={data.openingGreeting}
          openingDescription={data.openingDescription}
          chapterNumber={chapterNumberMap.get("opening")}
          onExploreNext={
            isOpen ? () => scrollToChapter(nextAfterOpening) : undefined
          }
        />

        {coverExited && (
          <>
            {data.quotes.length > 0 && (
              <QuoteSection
                quotes={data.quotes}
                chapterNumber={chapterNumberMap.get("verse")}
              />
            )}

            <CoupleSection
              groom={data.groom}
              bride={data.bride}
              chapterNumber={chapterNumberMap.get("couple")}
            />

            <EventSection
              akad={data.akad}
              resepsi={data.resepsi}
              coupleNames={`${data.groom.name} & ${data.bride.name}`}
              liveStream={data.liveStream}
              chapterNumber={chapterNumberMap.get("events")}
            />

            {data.features.countdown && (
              <CountdownSection
                date={data.akad.date}
                chapterNumber={chapterNumberMap.get("countdown")}
              />
            )}

            {data.features.gallery && data.gallery.length > 0 && (
              <GallerySection
                images={data.gallery}
                chapterNumber={chapterNumberMap.get("gallery")}
              />
            )}

            {data.features.gifts && data.gifts.length > 0 && (
              <GiftSection
                gifts={data.gifts}
                chapterNumber={chapterNumberMap.get("gift")}
              />
            )}

            {data.features.rsvp && (
              <RSVPSection
                groomName={data.groom.name}
                brideName={data.bride.name}
                invitationId={data.invitationId}
                guestCode={data.guestCode}
                maxPax={data.guestMaxPax}
                chapterNumber={chapterNumberMap.get("rsvp")}
              />
            )}

            {data.features.guestBook && data.invitationId && (
              <GuestBookSection
                invitationId={data.invitationId}
                initialMessages={data.guestMessages ?? []}
                chapterNumber={chapterNumberMap.get("guestbook")}
              />
            )}

            <FooterSection
              hashtag={data.hashtag}
              footerText={data.footerText}
              hidePoweredBy={data.hidePoweredBy}
              customFooterCredit={data.customFooterCredit}
              onBackToTop={() => scrollToChapter("opening")}
            />
          </>
        )}
      </div>
    </main>
  );
}
