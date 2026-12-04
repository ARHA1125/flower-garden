"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";
import {
  buildStoryChapters,
  storyScrollState,
  type StoryStationKey,
} from "@/templates/royal-heirloom/lib/story-scroll";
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

export interface InvitationExperienceData {
  invitationId?: string;
  themeKey?: string;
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
  musicUrl?: string;
  musicTitle?: string;
  guestMessages?: GuestMessage[];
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
  const [coverPhase, setCoverPhase] = useState<"closed" | "opening" | "open">(
    "closed"
  );
  const isOpen = coverPhase !== "closed";
  const coverExited = coverPhase === "open";
  const guestName = useSyncExternalStore(
    subscribeNoop,
    getGuestNameSnapshot,
    () => "Tamu Undangan"
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const [activeChapterId, setActiveChapterId] =
    useState<StoryStationKey>("opening");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [deepStationsReady, setDeepStationsReady] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    storyScrollState.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (!coverExited) return;
    const timer = window.setTimeout(() => setDeepStationsReady(true), 240);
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

  useEffect(() => {
    if (!coverExited || !stageRef.current) return;

    let cancelled = false;
    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;
    let ctx: gsap.Context | null = null;

    const rafId = window.requestAnimationFrame(() => {
      if (cancelled || !stageRef.current) return;

      gsap.registerPlugin(ScrollTrigger);

      const isDesktop = window.innerWidth >= 768;
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      storyScrollState.reducedMotion = prefersReduced;

      if (!prefersReduced) {
        lenis = new Lenis({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.35,
        });
        lenisRef.current = lenis;

        lenis.on("scroll", (instance) => {
          storyScrollState.velocity = instance.velocity;
          ScrollTrigger.update();
        });

        tickerCallback = (time: number) => {
          lenis?.raf(time * 1000);
        };
        gsap.ticker.add(tickerCallback);
        gsap.ticker.lagSmoothing(0);
      }

      ctx = gsap.context(() => {
        const root = stageRef.current;
        if (!root) return;

        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            storyScrollState.globalProgress = self.progress;
            document.documentElement.style.setProperty(
              "--story-progress",
              self.progress.toFixed(4)
            );
          },
        });

        const chapterSections = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-chapter-id]")
        );

        chapterSections.forEach((section, idx) => {
          const chapterId = section.dataset.chapterId as StoryStationKey;
          if (!chapterId) return;

          ScrollTrigger.create({
            trigger: section,
            start: "top 58%",
            end: "bottom 42%",
            onEnter: () => {
              storyScrollState.activeId = chapterId;
              storyScrollState.activeIndex = idx;
              setActiveChapterId(chapterId);
            },
            onEnterBack: () => {
              storyScrollState.activeId = chapterId;
              storyScrollState.activeIndex = idx;
              setActiveChapterId(chapterId);
            },
            onUpdate: (self) => {
              if (storyScrollState.activeId === chapterId) {
                storyScrollState.chapterProgress = self.progress;
              }
            },
          });

          if (prefersReduced || chapterId === "opening") return;

          const staggerItems = section.querySelectorAll("[data-stagger-item]");
          if (staggerItems.length > 0) {
            gsap.from(staggerItems, {
              y: 26,
              opacity: 0,
              duration: 0.8,
              stagger: 0.1,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: section,
                start: "top 82%",
                once: true,
              },
            });
          }
        });

        if (prefersReduced) return;

        const masks = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll(
            "[data-chapter-id]:not([data-chapter-id='opening']) [data-reveal-mask]"
          )
        );
        masks.forEach((el) => {
          gsap.from(el, {
            yPercent: 105,
            opacity: 0,
            duration: 0.95,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        const archExpandEls = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-arch-expand]")
        );
        archExpandEls.forEach((el) => {
          gsap.fromTo(
            el,
            { scale: 0.86, opacity: 0.1 },
            {
              scale: 1.12,
              opacity: 0.26,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("section") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.7,
              },
            }
          );
        });

        const scrubBlocks = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-scrub-words]")
        );
        scrubBlocks.forEach((block) => {
          const words = block.querySelectorAll(".scrub-word");
          if (words.length === 0) return;
          gsap.to(words, {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: block,
              start: "top 80%",
              end: "bottom 46%",
              scrub: 0.6,
            },
          });
        });

        const leftSplits = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-split-left]")
        );
        const rightSplits = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-split-right]")
        );
        const spineCrests = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-spine-crest]")
        );

        if (isDesktop) {
          leftSplits.forEach((el) => {
            gsap.fromTo(
              el,
              { x: -44, rotateY: 7, opacity: 0.4 },
              {
                x: 0,
                rotateY: 0,
                opacity: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top 92%",
                  end: "center 55%",
                  scrub: 0.8,
                },
              }
            );
          });

          rightSplits.forEach((el) => {
            gsap.fromTo(
              el,
              { x: 44, rotateY: -7, opacity: 0.4 },
              {
                x: 0,
                rotateY: 0,
                opacity: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top 92%",
                  end: "center 55%",
                  scrub: 0.8,
                },
              }
            );
          });

          spineCrests.forEach((el) => {
            gsap.fromTo(
              el,
              { scale: 0.78, opacity: 0.2 },
              {
                scale: 1.04,
                opacity: 0.9,
                ease: "none",
                scrollTrigger: {
                  trigger: el.closest("section") ?? el,
                  start: "top 75%",
                  end: "center 45%",
                  scrub: 0.8,
                },
              }
            );
          });
        }

        const pavilionArches = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-arch-parallax]")
        );
        pavilionArches.forEach((el) => {
          const isInner = el.dataset.archParallax === "inner";
          gsap.fromTo(
            el,
            { scale: isInner ? 0.92 : 0.98 },
            {
              scale: isInner ? 1.18 : 1.1,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("section") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.7,
              },
            }
          );
        });

        const timelineSpines = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-timeline-spine]")
        );
        timelineSpines.forEach((el) => {
          gsap.fromTo(
            el,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("section") ?? el,
                start: "top 72%",
                end: "bottom 55%",
                scrub: 0.6,
              },
            }
          );
        });

        const bifoldCards = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-bifold-card]")
        );
        bifoldCards.forEach((el, idx) => {
          gsap.fromTo(
            el,
            { rotateX: -12, y: 32, opacity: 0 },
            {
              rotateX: 0,
              y: 0,
              opacity: 1,
              duration: 0.85,
              delay: idx * 0.12,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: el,
                start: "top 85%",
                once: true,
              },
            }
          );
        });

        const compassRings = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-compass-spin]")
        );
        compassRings.forEach((el) => {
          gsap.fromTo(
            el,
            { rotation: -24, scale: 0.92 },
            {
              rotation: 28,
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("section") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
              },
            }
          );
        });

        const timepieceDials = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-timepiece-zoom]")
        );
        timepieceDials.forEach((el) => {
          gsap.fromTo(
            el,
            { scale: 0.92, opacity: 0.6 },
            {
              scale: 1,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top 88%",
                end: "center 55%",
                scrub: 0.7,
              },
            }
          );
        });

        if (isDesktop) {
          const gallerySection = root.querySelector<HTMLElement>(
            "[data-horizontal-gallery]"
          );
          const track = gallerySection?.querySelector<HTMLElement>(
            "[data-horizontal-track]"
          );
          const progressBar = gallerySection?.querySelector<HTMLElement>(
            "[data-album-progress]"
          );

          if (gallerySection && track && track.parentElement) {
            const getDistance = () =>
              Math.max(
                0,
                track.scrollWidth - (track.parentElement?.clientWidth ?? 0)
              );

            if (getDistance() > 24) {
              const horizontalTl = gsap.timeline({
                scrollTrigger: {
                  trigger: gallerySection,
                  start: "top top",
                  end: () => `+=${Math.round(getDistance() * 1.15)}`,
                  pin: true,
                  scrub: 0.8,
                  invalidateOnRefresh: true,
                  anticipatePin: 1,
                },
              });

              horizontalTl.to(
                track,
                {
                  x: () => -getDistance(),
                  ease: "none",
                },
                0
              );

              if (progressBar) {
                horizontalTl.to(
                  progressBar,
                  {
                    scaleX: 1,
                    ease: "none",
                  },
                  0
                );
              }
            }
          }
        }

        const slipCards = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-slip-card]")
        );
        slipCards.forEach((el, idx) => {
          gsap.fromTo(
            el,
            { y: 44, rotateZ: idx % 2 === 0 ? -1.2 : 1.2, opacity: 0 },
            {
              y: 0,
              rotateZ: 0,
              opacity: 1,
              duration: 0.8,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            }
          );
        });

        const depthEls = gsap.utils.toArray<HTMLElement>(
          root.querySelectorAll("[data-depth]")
        );
        depthEls.forEach((el) => {
          const raw = Number(el.dataset.depth || 0);
          if (!raw) return;
          const shift = isDesktop ? raw : raw * 0.4;
          gsap.fromTo(
            el,
            { y: -shift },
            {
              y: shift,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      }, stageRef);

      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      document.documentElement.style.removeProperty("--story-progress");
      ctx?.revert();
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [coverExited, chapters]);

  useEffect(() => {
    if (!isAutoPlaying || reducedMotion || !isOpen) {
      if (autoPlayRafRef.current !== null) {
        cancelAnimationFrame(autoPlayRafRef.current);
        autoPlayRafRef.current = null;
      }
      return;
    }

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 4) {
        setIsAutoPlaying(false);
        return;
      }

      const nextY = window.scrollY + dt * 72;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(nextY, { immediate: true });
      } else {
        window.scrollTo(0, nextY);
      }

      autoPlayRafRef.current = requestAnimationFrame(step);
    };

    autoPlayRafRef.current = requestAnimationFrame(step);

    const stopOnManualInput = () => setIsAutoPlaying(false);
    window.addEventListener("wheel", stopOnManualInput, { passive: true });
    window.addEventListener("touchstart", stopOnManualInput, { passive: true });
    window.addEventListener("keydown", stopOnManualInput);

    return () => {
      if (autoPlayRafRef.current !== null) {
        cancelAnimationFrame(autoPlayRafRef.current);
        autoPlayRafRef.current = null;
      }
      window.removeEventListener("wheel", stopOnManualInput);
      window.removeEventListener("touchstart", stopOnManualInput);
      window.removeEventListener("keydown", stopOnManualInput);
    };
  }, [isAutoPlaying, reducedMotion, isOpen]);

  const scrollToChapter = useCallback(
    (id: StoryStationKey) => {
      setIsAutoPlaying(false);
      const target = document.getElementById(`chapter-${id}`);
      if (!target) return;

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(target, { duration: 1.25 });
      } else {
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    },
    [reducedMotion]
  );

  const handleToggleAutoPlay = useCallback(() => {
    setIsAutoPlaying((prev) => !prev);
  }, []);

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
        />
      )}

      {coverPhase !== "open" && (
        <Cover
          groomName={data.groom.name}
          brideName={data.bride.name}
          guestName={guestName}
          date={data.akad.date}
          isOpening={coverPhase === "opening"}
          reducedMotion={reducedMotion}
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

      <div
        ref={stageRef}
        aria-hidden={!isOpen || undefined}
        className={`relative ${!isOpen ? "pointer-events-none select-none" : ""}`}
      >
        {coverExited && data.features.particles && <Particles />}

        {coverExited && (
          <ChapterNav
            chapters={chapters}
            activeId={activeChapterId}
            isAutoPlaying={isAutoPlaying && !reducedMotion}
            reducedMotion={reducedMotion}
            onSelectChapter={scrollToChapter}
            onToggleAutoPlay={handleToggleAutoPlay}
          />
        )}

        <HeroSection
          groomName={data.groom.name}
          brideName={data.bride.name}
          date={data.akad.date}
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
              onBackToTop={() => scrollToChapter("opening")}
            />
          </>
        )}
      </div>
    </main>
  );
}
