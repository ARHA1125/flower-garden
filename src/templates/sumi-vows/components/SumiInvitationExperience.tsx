"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
} from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import {
  SUMI_CHAPTERS,
  SUMI_VECTOR_BASE,
  SUMI_WEDDING_CONFIG,
} from "@/templates/sumi-vows/config/wedding";
import { useSumiChoreography } from "@/templates/sumi-vows/hooks/useSumiChoreography";
import {
  SumiCanvasStage,
  type SumiCanvasStageHandle,
} from "@/templates/sumi-vows/components/SumiCanvasStage";
import { SumiChrome } from "@/templates/sumi-vows/components/SumiChrome";
import {
  SumiDropdown,
  SumiPhotoFrame,
  type SumiSelectOption,
} from "@/templates/sumi-vows/components/SumiEditorialPlates";
import {
  SumiOpeningGate,
  type SumiGatePhase,
} from "@/templates/sumi-vows/components/SumiOpeningGate";
import {
  SumiMusicPlayer,
  type SumiMusicHandle,
} from "@/templates/sumi-vows/components/SumiMusicPlayer";

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const CHAPTER_IDS: readonly string[] = SUMI_CHAPTERS.map((c) => c.id);

const ATTENDANCE_OPTIONS: readonly SumiSelectOption[] = [
  {
    value: "hadir",
    label: "InsyaAllah Hadir",
    hint: "Kami akan hadir mendoakan dan merayakan di Yogyakarta",
  },
  {
    value: "tidak",
    label: "Berhalangan Hadir",
    hint: "Mengirimkan doa keberkahan dari jauh",
  },
];

const GUEST_COUNT_OPTIONS: readonly SumiSelectOption[] = [
  { value: "1", label: "1 Tamu", hint: "Reservasi 1 kursi tamu" },
  { value: "2", label: "2 Tamu", hint: "Reservasi pasangan atau pendamping" },
  { value: "3", label: "3 Tamu", hint: "Reservasi keluarga kecil" },
  { value: "4", label: "4 Tamu", hint: "Reservasi meja keluarga" },
];

function revealDelayStyle(ms: number): CSSProperties {
  return { "--reveal-delay": `${ms}ms` } as CSSProperties;
}

function computeCountdown(targetIso: string): CountdownParts {
  const target = new Date(targetIso).getTime();
  const diff = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

function subscribeGuestName(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getGuestNameSnapshot(): string {
  const raw = new URLSearchParams(window.location.search).get("to");
  return raw ? raw.trim() : "";
}

function getGuestNameServerSnapshot(): string {
  return "";
}

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export function SumiInvitationExperience() {
  const storyRootRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<SumiCanvasStageHandle | null>(null);
  const musicRef = useRef<SumiMusicHandle | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const mobileProgressBarRef = useRef<HTMLSpanElement | null>(null);

  const guestName = useSyncExternalStore(
    subscribeGuestName,
    getGuestNameSnapshot,
    getGuestNameServerSnapshot
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [calmOverride, setCalmOverride] = useState<boolean | null>(null);
  const calmMotion = calmOverride ?? prefersReducedMotion;

  const [gatePhase, setGatePhase] = useState<SumiGatePhase>("sealed");
  const openTimerRef = useRef<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [activeChapterId, setActiveChapterId] = useState<string>(
    SUMI_CHAPTERS[0].id
  );
  const [activeStoryBeat, setActiveStoryBeat] = useState(0);
  const [autoScroll, setAutoScroll] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [countdown, setCountdown] = useState<CountdownParts | null>(null);
  const [chimeCount, setChimeCount] = useState<number>(
    SUMI_WEDDING_CONFIG.chime.initialRings
  );
  const [chimeFeedback, setChimeFeedback] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // RSVP state
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState("hadir");
  const [rsvpGuests, setRsvpGuests] = useState("2");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<{
    kind: "idle" | "error" | "success";
    text: string;
  }>({ kind: "idle", text: "" });

  // Zero-rerender scroll progress sync straight to WebGL engine + GPU progress bars
  const handleScrollProgress = useCallback((progress: number) => {
    stageRef.current?.setScrollProgress(progress);
    const scaleTransform = `scaleX(${progress.toFixed(4)})`;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = scaleTransform;
    }
    if (mobileProgressBarRef.current) {
      mobileProgressBarRef.current.style.transform = scaleTransform;
    }
  }, []);

  const handleActiveChapterChange = useCallback((chapterId: string) => {
    setActiveChapterId(chapterId);
  }, []);

  const handleActiveStoryBeatChange = useCallback((beatIndex: number) => {
    setActiveStoryBeat(beatIndex);
  }, []);

  useSumiChoreography({
    containerRef: storyRootRef,
    chapterIds: CHAPTER_IDS,
    enabled: gatePhase === "opened",
    calmMotion,
    onScrollProgress: handleScrollProgress,
    onActiveChapterChange: handleActiveChapterChange,
    onActiveStoryBeatChange: handleActiveStoryBeatChange,
  });

  // Lock page scroll while the opening gate is sealed or unsealing
  useEffect(() => {
    const locked = gatePhase !== "opened";
    document.documentElement.classList.toggle("sumi-scroll-locked", locked);
    document.body.classList.toggle("sumi-scroll-locked", locked);
    if (locked) {
      window.scrollTo(0, 0);
    }
    return () => {
      document.documentElement.classList.remove("sumi-scroll-locked");
      document.body.classList.remove("sumi-scroll-locked");
    };
  }, [gatePhase]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const handleOpenInvitation = useCallback(() => {
    if (gatePhase !== "sealed") return;
    setGatePhase("unsealing");
    stageRef.current?.triggerCelebrationChime();
    musicRef.current?.play();
    if (!calmMotion) {
      musicRef.current?.playChimeTone();
    }

    const durationMs = calmMotion ? 220 : 1020;
    openTimerRef.current = window.setTimeout(() => {
      setGatePhase("opened");
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => {
        storyRootRef.current?.focus({ preventScroll: true });
      });
    }, durationMs);
  }, [gatePhase, calmMotion]);

  // Live hydration-safe countdown tick
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setCountdown(computeCountdown(SUMI_WEDDING_CONFIG.weddingDateISO));
    });
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(SUMI_WEDDING_CONFIG.weddingDateISO));
    }, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  // Native smooth auto-scroll (immediately yields to wheel, touch, or keyboard)
  useEffect(() => {
    if (!autoScroll) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (window.scrollY >= maxScroll - 2) {
        setAutoScroll(false);
        return;
      }

      const pxPerSec = calmMotion ? 56 : 82;
      window.scrollBy(0, pxPerSec * dt);
      rafId = window.requestAnimationFrame(step);
    };

    const cancelOnInteract = () => {
      setAutoScroll(false);
    };

    rafId = window.requestAnimationFrame(step);
    window.addEventListener("wheel", cancelOnInteract, { passive: true });
    window.addEventListener("touchstart", cancelOnInteract, { passive: true });
    window.addEventListener("keydown", cancelOnInteract);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", cancelOnInteract);
      window.removeEventListener("touchstart", cancelOnInteract);
      window.removeEventListener("keydown", cancelOnInteract);
    };
  }, [autoScroll, calmMotion]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const total = SUMI_WEDDING_CONFIG.galleryPlates.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % total
        );
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + total) % total
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex]);

  const handleJumpToChapter = useCallback(
    (id: string) => {
      setAutoScroll(false);
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({
        behavior: calmMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [calmMotion]
  );

  const handleJumpToStoryBeat = useCallback(
    (beatId: string, index: number) => {
      setAutoScroll(false);
      setActiveStoryBeat(index);
      const target = document.getElementById(beatId);
      if (!target) return;
      target.scrollIntoView({
        behavior: calmMotion ? "auto" : "smooth",
        block: "center",
      });
    },
    [calmMotion]
  );

  const handleTriggerChime = useCallback(() => {
    stageRef.current?.triggerCelebrationChime();
    if (!calmMotion) {
      musicRef.current?.playChimeTone();
    }
    setChimeCount((prev) => prev + 1);
    setChimeFeedback(
      "Jazakumullahu khairan. Gema doa Anda memancarkan riak di atas kolam sutra."
    );
  }, [calmMotion]);

  const handleToggleMusic = useCallback(() => {
    musicRef.current?.toggle();
  }, []);

  const handleMusicStateChange = useCallback(
    ({ isPlaying }: { isPlaying: boolean; isReady: boolean }) => {
      setMusicPlaying(isPlaying);
    },
    []
  );

  const handleToggleAutoScroll = useCallback(() => {
    setAutoScroll((prev) => !prev);
  }, []);

  const handleToggleCalmMotion = useCallback(() => {
    setCalmOverride((prev) => !(prev ?? prefersReducedMotion));
  }, [prefersReducedMotion]);

  const handleToggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handleCopyAccount = useCallback(
    async (id: string, accountNumber: string) => {
      const clean = accountNumber.replace(/\s+/g, "");
      try {
        await navigator.clipboard.writeText(clean);
        setCopiedId(id);
        window.setTimeout(() => {
          setCopiedId((current) => (current === id ? null : current));
        }, 2200);
      } catch {
        setCopiedId(null);
      }
    },
    []
  );

  const handleRsvpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = rsvpName.trim();
    if (!trimmedName) {
      setRsvpStatus({
        kind: "error",
        text: "Mohon isi nama lengkap Anda sebelum mengirim konfirmasi.",
      });
      return;
    }

    setRsvpSubmitting(true);
    setRsvpStatus({ kind: "idle", text: "" });

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          attendance: rsvpAttendance,
          guests: rsvpAttendance === "hadir" ? Number(rsvpGuests) : 0,
          message: rsvpMessage.trim(),
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          data?.error || "Maaf, konfirmasi belum dapat disimpan saat ini."
        );
      }

      stageRef.current?.triggerCelebrationChime();
      setRsvpStatus({
        kind: "success",
        text: `Jazakumullahu khairan, ${trimmedName}. Konfirmasi kehadiran dan doa Anda telah tersimpan.`,
      });
      setRsvpMessage("");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Maaf, konfirmasi belum dapat disimpan saat ini.";
      setRsvpStatus({ kind: "error", text: msg });
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const currentStoryBeat =
    SUMI_WEDDING_CONFIG.storyBeats[activeStoryBeat] ??
    SUMI_WEDDING_CONFIG.storyBeats[0];

  const activeLightboxPlate =
    lightboxIndex !== null
      ? SUMI_WEDDING_CONFIG.galleryPlates[lightboxIndex]
      : null;

  return (
    <div className="sumi-shell">
      {gatePhase === "opened" && (
        <a href="#story" className="sumi-skip-link">
          Lewati ke kisah kami
        </a>
      )}

      <SumiCanvasStage ref={stageRef} calmMotion={calmMotion} />

      <SumiMusicPlayer
        ref={musicRef}
        src={SUMI_WEDDING_CONFIG.music.src}
        title={SUMI_WEDDING_CONFIG.music.title}
        onStateChange={handleMusicStateChange}
      />

      <SumiOpeningGate
        phase={gatePhase}
        guestName={guestName}
        onOpen={handleOpenInvitation}
      />

      {gatePhase !== "sealed" && (
        <>
          <SumiChrome
            activeChapterId={activeChapterId}
            autoScroll={autoScroll}
            calmMotion={calmMotion}
            musicPlaying={musicPlaying}
            drawerOpen={drawerOpen}
            progressBarRef={progressBarRef}
            mobileProgressBarRef={mobileProgressBarRef}
            onToggleAutoScroll={handleToggleAutoScroll}
            onToggleCalmMotion={handleToggleCalmMotion}
            onToggleMusic={handleToggleMusic}
            onTriggerChime={handleTriggerChime}
            onToggleDrawer={handleToggleDrawer}
            onCloseDrawer={handleCloseDrawer}
            onJumpToChapter={handleJumpToChapter}
          />

          <main
            ref={storyRootRef}
            tabIndex={-1}
            className={`sumi-main ${
              gatePhase === "unsealing" ? "sumi-main--unsealing" : ""
            }`}
          >
            {/* 01. PEMBUKA DENGAN POTRET UTAMA */}
            <section id="cover" className="sumi-section sumi-section--cover">
              <div className="sumi-cover-plate" data-reveal="seal-stamp">
                <div className="sumi-cover-copy">
                  <div
                    className="sumi-cover-plate__head"
                    data-reveal="line-rise"
                    style={revealDelayStyle(60)}
                  >
                    <Image
                      src={`${SUMI_VECTOR_BASE}/hanko-wedding-seal.svg`}
                      alt="Segel pernikahan cincin kembar"
                      width={48}
                      height={48}
                      unoptimized
                      className="sumi-cover-plate__seal"
                    />
                    <span className="sumi-eyebrow">
                      {SUMI_WEDDING_CONFIG.editionLabel}
                    </span>
                  </div>

                  <p
                    className="sumi-arabic-phrase sumi-arabic-phrase--left"
                    dir="rtl"
                    lang="ar"
                    data-reveal="line-rise"
                    style={revealDelayStyle(95)}
                  >
                    {SUMI_WEDDING_CONFIG.basmalah}
                  </p>

                  {guestName && (
                    <p
                      className="sumi-guest-salutation"
                      data-reveal="line-rise"
                      style={revealDelayStyle(120)}
                    >
                      Teruntuk yang terhormat <strong>{guestName}</strong>
                    </p>
                  )}

                  <h1
                    className="sumi-cover-title"
                    data-reveal="line-rise"
                    style={revealDelayStyle(150)}
                  >
                    <span>{SUMI_WEDDING_CONFIG.groom.firstName}</span>
                    <span className="sumi-cover-title__amp" aria-hidden="true">
                      &amp;
                    </span>
                    <span>{SUMI_WEDDING_CONFIG.bride.firstName}</span>
                  </h1>

                  <p
                    className="sumi-cover-lead"
                    data-reveal="line-rise"
                    style={revealDelayStyle(210)}
                  >
                    {SUMI_WEDDING_CONFIG.coverLead}
                  </p>

                  <div
                    className="sumi-cover-meta"
                    data-reveal="line-rise"
                    style={revealDelayStyle(260)}
                  >
                    <span className="sumi-meta-pill">
                      <Calendar className="sumi-icon-sm" aria-hidden="true" />
                      {SUMI_WEDDING_CONFIG.dateDisplay}
                    </span>
                    <span className="sumi-meta-pill">
                      <MapPin className="sumi-icon-sm" aria-hidden="true" />
                      {SUMI_WEDDING_CONFIG.locationShort}
                    </span>
                  </div>

                  <div
                    className="sumi-cover-actions"
                    data-reveal="line-rise"
                    style={revealDelayStyle(320)}
                  >
                    <button
                      type="button"
                      className="sumi-cta-primary"
                      onClick={() => handleJumpToChapter("story")}
                    >
                      <span>Mulai Kisah Kami</span>
                      <ArrowDown className="sumi-icon" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sumi-cta-secondary"
                      onClick={() => {
                        setAutoScroll(true);
                        handleJumpToChapter("story");
                      }}
                    >
                      <span>Gulir Otomatis</span>
                      <ArrowRight className="sumi-icon" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <figure
                  className="sumi-cover-photo-mat"
                  data-reveal="photo-curtain"
                  data-parallax="-0.22"
                  style={revealDelayStyle(180)}
                >
                  <SumiPhotoFrame
                    src={SUMI_WEDDING_CONFIG.coverPhoto.src}
                    alt={SUMI_WEDDING_CONFIG.coverPhoto.alt}
                    fallbackMotif="cranes"
                    sizes="(max-width: 900px) 92vw, 420px"
                    priority
                    objectPosition="center 22%"
                    className="sumi-cover-photo"
                  />
                  <figcaption className="sumi-cover-photo-mat__caption">
                    <span>{SUMI_WEDDING_CONFIG.coverPhoto.caption}</span>
                    <span className="sumi-cover-photo-mat__num">Lembar 00</span>
                  </figcaption>
                </figure>
              </div>
            </section>

            {/* 02. SALAM, AYAT SUCI & SCROLLYTELLING KISAH KAMI */}
            <section id="story" className="sumi-section">
              <div className="sumi-container">
                <div className="sumi-verse-callout" data-reveal="seal-stamp">
                  <p className="sumi-salam">
                    {SUMI_WEDDING_CONFIG.salamPembuka}
                  </p>
                  <p className="sumi-eyebrow">
                    {SUMI_WEDDING_CONFIG.openingVerse.eyebrow}
                  </p>
                  <blockquote className="sumi-verse-callout__quote">
                    &ldquo;{SUMI_WEDDING_CONFIG.openingVerse.quote}&rdquo;
                  </blockquote>
                  <p className="sumi-verse-callout__source">
                    {SUMI_WEDDING_CONFIG.openingVerse.source}
                  </p>
                  <div className="sumi-rule-wrap" data-reveal="rule-draw">
                    <Image
                      src={`${SUMI_VECTOR_BASE}/copperplate-divider.svg`}
                      alt=""
                      width={260}
                      height={26}
                      unoptimized
                      className="sumi-divider-art"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="sumi-section-head" data-reveal="line-rise">
                  <p className="sumi-eyebrow">02 / Perjalanan Cinta</p>
                  <h2 className="sumi-section-title">
                    Tiga Babak Menuju Ikatan Suci
                  </h2>
                </div>

                <div className="sumi-scrollytelling">
                  {/* Pinned Sticky Archival Photo Stage (Desktop & Mobile) */}
                  <div className="sumi-sticky-column">
                    <div className="sumi-sticky-stage" aria-live="polite">
                      <div className="sumi-sticky-stage__viewport">
                        {SUMI_WEDDING_CONFIG.storyBeats.map((beat, idx) => (
                          <div
                            key={beat.id}
                            className={`sumi-sticky-stage__slide ${
                              idx === activeStoryBeat ? "is-active" : ""
                            }`}
                            aria-hidden={idx !== activeStoryBeat}
                          >
                            <SumiPhotoFrame
                              src={beat.photo}
                              alt={beat.photoAlt}
                              fallbackMotif={beat.fallbackMotif}
                              sizes="(max-width: 900px) 92vw, 480px"
                              objectPosition="center 25%"
                              className="sumi-sticky-stage__photo"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="sumi-sticky-stage__meta">
                        <div className="sumi-sticky-stage__caption">
                          <span className="sumi-eyebrow">
                            {currentStoryBeat.year}
                          </span>
                          <p className="sumi-sticky-stage__note">
                            {currentStoryBeat.note}
                          </p>
                        </div>
                        <div
                          className="sumi-sticky-rail"
                          role="tablist"
                          aria-label="Babak perjalanan cinta"
                        >
                          {SUMI_WEDDING_CONFIG.storyBeats.map((beat, idx) => (
                            <button
                              key={beat.id}
                              type="button"
                              role="tab"
                              aria-selected={idx === activeStoryBeat}
                              className={`sumi-sticky-rail__btn ${
                                idx === activeStoryBeat ? "is-active" : ""
                              }`}
                              onClick={() => handleJumpToStoryBeat(beat.id, idx)}
                            >
                              {beat.numeral}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Scrolling Story Beats */}
                  <div className="sumi-story-beats">
                    {SUMI_WEDDING_CONFIG.storyBeats.map((beat, idx) => {
                      const isActive = idx === activeStoryBeat;
                      return (
                        <article
                          key={beat.id}
                          id={beat.id}
                          data-story-beat={idx}
                          data-reveal="plate-rise"
                          style={revealDelayStyle(idx * 70)}
                          className={`sumi-panel sumi-panel--${beat.panelStyle} sumi-story-beat ${
                            isActive ? "is-active" : ""
                          }`}
                        >
                          <div className="sumi-panel__photo-wrap sumi-panel__photo-wrap--mobile-only">
                            <SumiPhotoFrame
                              src={beat.photo}
                              alt={beat.photoAlt}
                              fallbackMotif={beat.fallbackMotif}
                              sizes="(max-width: 900px) 92vw, 1vw"
                              objectPosition="center 28%"
                              className="sumi-panel__photo"
                            />
                          </div>
                          <div className="sumi-panel__content">
                            <div className="sumi-panel__meta">
                              <span className="sumi-panel__num">
                                {beat.numeral}
                              </span>
                              <span className="sumi-eyebrow">{beat.year}</span>
                            </div>
                            <h3 className="sumi-panel__title">{beat.title}</h3>
                            <p className="sumi-panel__body">{beat.body}</p>
                            <p className="sumi-panel__note">{beat.note}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <div className="sumi-chapter-break" aria-hidden="true">
              <span
                className="sumi-chapter-break__rule"
                data-reveal="rule-draw"
              />
            </div>

            {/* 03. MEMPELAI DENGAN POTRET 3:4 */}
            <section id="couple" className="sumi-section">
              <div className="sumi-container">
                <div className="sumi-section-head" data-reveal="line-rise">
                  <p className="sumi-eyebrow">03 / Mempelai</p>
                  <h2 className="sumi-section-title">
                    Dua Hati yang Dipersatukan dalam Ridho-Nya
                  </h2>
                </div>

                <div className="sumi-couple-grid">
                  <article className="sumi-portrait-card" data-reveal="split-left">
                    <div
                      className="sumi-portrait-mat"
                      data-reveal="photo-curtain"
                      data-parallax="0.16"
                    >
                      <SumiPhotoFrame
                        src={SUMI_WEDDING_CONFIG.groom.photo}
                        alt={SUMI_WEDDING_CONFIG.groom.photoAlt}
                        fallbackMotif="pavilion"
                        sizes="(max-width: 860px) 92vw, 460px"
                        objectPosition="center 18%"
                        className="sumi-portrait-photo"
                      />
                      <span className="sumi-portrait-badge" aria-hidden="true">
                        {SUMI_WEDDING_CONFIG.groom.monogram}
                      </span>
                    </div>
                    <div className="sumi-portrait-card__copy">
                      <p className="sumi-eyebrow">
                        Mempelai Pria / {SUMI_WEDDING_CONFIG.groom.origin}
                      </p>
                      <h3 className="sumi-portrait-card__name">
                        {SUMI_WEDDING_CONFIG.groom.fullName}
                      </h3>
                      <p className="sumi-portrait-card__lineage">
                        {SUMI_WEDDING_CONFIG.groom.birthOrder}{" "}
                        <strong>{SUMI_WEDDING_CONFIG.groom.parents}</strong>
                      </p>
                      <p className="sumi-portrait-card__bio">
                        {SUMI_WEDDING_CONFIG.groom.bio}
                      </p>
                      <span className="sumi-handle">
                        {SUMI_WEDDING_CONFIG.groom.handle}
                      </span>
                    </div>
                  </article>

                  <article
                    className="sumi-portrait-card sumi-portrait-card--offset"
                    data-reveal="split-right"
                    style={revealDelayStyle(120)}
                  >
                    <div
                      className="sumi-portrait-mat"
                      data-reveal="photo-curtain"
                      data-parallax="-0.16"
                      style={revealDelayStyle(140)}
                    >
                      <SumiPhotoFrame
                        src={SUMI_WEDDING_CONFIG.bride.photo}
                        alt={SUMI_WEDDING_CONFIG.bride.photoAlt}
                        fallbackMotif="blossom"
                        sizes="(max-width: 860px) 92vw, 460px"
                        objectPosition="center 18%"
                        className="sumi-portrait-photo"
                      />
                      <span
                        className="sumi-portrait-badge sumi-portrait-badge--vermilion"
                        aria-hidden="true"
                      >
                        {SUMI_WEDDING_CONFIG.bride.monogram}
                      </span>
                    </div>
                    <div className="sumi-portrait-card__copy">
                      <p className="sumi-eyebrow">
                        Mempelai Wanita / {SUMI_WEDDING_CONFIG.bride.origin}
                      </p>
                      <h3 className="sumi-portrait-card__name">
                        {SUMI_WEDDING_CONFIG.bride.fullName}
                      </h3>
                      <p className="sumi-portrait-card__lineage">
                        {SUMI_WEDDING_CONFIG.bride.birthOrder}{" "}
                        <strong>{SUMI_WEDDING_CONFIG.bride.parents}</strong>
                      </p>
                      <p className="sumi-portrait-card__bio">
                        {SUMI_WEDDING_CONFIG.bride.bio}
                      </p>
                      <span className="sumi-handle">
                        {SUMI_WEDDING_CONFIG.bride.handle}
                      </span>
                    </div>
                  </article>
                </div>
              </div>
            </section>

            <div className="sumi-chapter-break" aria-hidden="true">
              <span
                className="sumi-chapter-break__rule"
                data-reveal="rule-draw"
              />
            </div>

            {/* 04. RANGKAIAN ACARA */}
            <section id="events" className="sumi-section">
              <div className="sumi-container">
                <div className="sumi-section-head" data-reveal="line-rise">
                  <p className="sumi-eyebrow">04 / Rangkaian Acara</p>
                  <h2 className="sumi-section-title">
                    Akad Nikah &amp; Walimatul &apos;Urs
                  </h2>
                </div>

                <div className="sumi-events-grid">
                  {/* Light Cotton-Paper Akad Card */}
                  <article
                    className="sumi-event-card sumi-event-card--light"
                    data-reveal="split-left"
                  >
                    <div className="sumi-event-card__top">
                      <span className="sumi-event-card__num">
                        {SUMI_WEDDING_CONFIG.events.akad.index}
                      </span>
                      <span className="sumi-eyebrow">
                        {SUMI_WEDDING_CONFIG.events.akad.eyebrow}
                      </span>
                    </div>
                    <h3 className="sumi-event-card__title">
                      {SUMI_WEDDING_CONFIG.events.akad.title}
                    </h3>
                    <dl className="sumi-event-details">
                      <div className="sumi-event-detail">
                        <dt>
                          <Calendar
                            className="sumi-icon-sm"
                            aria-hidden="true"
                          />
                          Hari
                        </dt>
                        <dd>{SUMI_WEDDING_CONFIG.events.akad.date}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <Clock className="sumi-icon-sm" aria-hidden="true" />
                          Waktu
                        </dt>
                        <dd>{SUMI_WEDDING_CONFIG.events.akad.time}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <MapPin className="sumi-icon-sm" aria-hidden="true" />
                          Lokasi
                        </dt>
                        <dd>
                          <strong>
                            {SUMI_WEDDING_CONFIG.events.akad.venue}
                          </strong>
                          <span>{SUMI_WEDDING_CONFIG.events.akad.address}</span>
                        </dd>
                      </div>
                    </dl>
                    <p className="sumi-event-card__dress">
                      Busana: {SUMI_WEDDING_CONFIG.events.akad.dressCode}
                    </p>
                    <a
                      href={SUMI_WEDDING_CONFIG.events.akad.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sumi-event-link"
                    >
                      <span>Buka Petunjuk Arah</span>
                      <ExternalLink
                        className="sumi-icon-sm"
                        aria-hidden="true"
                      />
                    </a>
                  </article>

                  {/* Deep Sumi-Charcoal Reception Card */}
                  <article
                    className="sumi-event-card sumi-event-card--dark"
                    data-reveal="split-right"
                    style={revealDelayStyle(120)}
                  >
                    <div className="sumi-event-card__top">
                      <span className="sumi-event-card__num sumi-event-card__num--dark">
                        {SUMI_WEDDING_CONFIG.events.reception.index}
                      </span>
                      <span className="sumi-eyebrow sumi-eyebrow--dark">
                        {SUMI_WEDDING_CONFIG.events.reception.eyebrow}
                      </span>
                    </div>
                    <h3 className="sumi-event-card__title sumi-event-card__title--dark">
                      {SUMI_WEDDING_CONFIG.events.reception.title}
                    </h3>
                    <dl className="sumi-event-details sumi-event-details--dark">
                      <div className="sumi-event-detail">
                        <dt>
                          <Calendar
                            className="sumi-icon-sm"
                            aria-hidden="true"
                          />
                          Hari
                        </dt>
                        <dd>{SUMI_WEDDING_CONFIG.events.reception.date}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <Clock className="sumi-icon-sm" aria-hidden="true" />
                          Waktu
                        </dt>
                        <dd>{SUMI_WEDDING_CONFIG.events.reception.time}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <MapPin className="sumi-icon-sm" aria-hidden="true" />
                          Lokasi
                        </dt>
                        <dd>
                          <strong>
                            {SUMI_WEDDING_CONFIG.events.reception.venue}
                          </strong>
                          <span>
                            {SUMI_WEDDING_CONFIG.events.reception.address}
                          </span>
                        </dd>
                      </div>
                    </dl>
                    <p className="sumi-event-card__dress sumi-event-card__dress--dark">
                      Busana: {SUMI_WEDDING_CONFIG.events.reception.dressCode}
                    </p>
                    <a
                      href={SUMI_WEDDING_CONFIG.events.reception.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sumi-event-link sumi-event-link--dark"
                    >
                      <span>Buka Petunjuk Arah</span>
                      <ExternalLink
                        className="sumi-icon-sm"
                        aria-hidden="true"
                      />
                    </a>
                  </article>
                </div>
              </div>
            </section>

            {/* 05. HITUNG MUNDUR & GEMA DOA INTERAKTIF */}
            <section id="chime" className="sumi-section">
              <div className="sumi-container">
                <div className="sumi-chime-stage" data-reveal="seal-stamp">
                  <div className="sumi-chime-stage__countdown">
                    <p className="sumi-eyebrow">Menuju Hari Bahagia</p>
                    <div
                      className="sumi-countdown-grid"
                      aria-label="Hitung mundur hari pernikahan"
                    >
                      {[
                        { label: "Hari", value: countdown?.days ?? "--" },
                        { label: "Jam", value: countdown?.hours ?? "--" },
                        { label: "Menit", value: countdown?.minutes ?? "--" },
                        { label: "Detik", value: countdown?.seconds ?? "--" },
                      ].map((unit, idx) => (
                        <div
                          key={unit.label}
                          className="sumi-countdown-cell"
                          data-reveal="plate-rise"
                          style={revealDelayStyle(idx * 65)}
                        >
                          <span className="sumi-countdown-cell__value">
                            {unit.value}
                          </span>
                          <span className="sumi-countdown-cell__label">
                            {unit.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className="sumi-chime-stage__interactive"
                    data-reveal="line-rise"
                    style={revealDelayStyle(140)}
                  >
                    <p className="sumi-eyebrow">
                      {SUMI_WEDDING_CONFIG.chime.eyebrow}
                    </p>
                    <h2 className="sumi-chime-stage__title">
                      {SUMI_WEDDING_CONFIG.chime.title}
                    </h2>
                    <p className="sumi-chime-stage__desc">
                      {SUMI_WEDDING_CONFIG.chime.description}
                    </p>
                    <div className="sumi-chime-stage__actions">
                      <button
                        type="button"
                        className="sumi-cta-primary"
                        onClick={handleTriggerChime}
                      >
                        <Bell className="sumi-icon" aria-hidden="true" />
                        <span>{SUMI_WEDDING_CONFIG.chime.buttonLabel}</span>
                      </button>
                      <span className="sumi-chime-counter">
                        <Sparkles className="sumi-icon-sm" aria-hidden="true" />
                        <span>{chimeCount} doa restu telah dikirim</span>
                      </span>
                    </div>
                    <p
                      className="sumi-live-status"
                      role="status"
                      aria-live="polite"
                    >
                      {chimeFeedback}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <div className="sumi-chapter-break" aria-hidden="true">
              <span
                className="sumi-chapter-break__rule"
                data-reveal="rule-draw"
              />
            </div>

            {/* 06. ALBUM 8 FOTO */}
            <section id="gallery" className="sumi-section">
              <div className="sumi-container">
                <div
                  className="sumi-section-head sumi-section-head--row"
                  data-reveal="line-rise"
                >
                  <div>
                    <p className="sumi-eyebrow">06 / Album Momen</p>
                    <h2 className="sumi-section-title">
                      Delapan Bingkai Menjelang Hari Akad
                    </h2>
                  </div>
                  <p className="sumi-section-sub">
                    Ketuk salah satu bingkai untuk melihat potret ukuran penuh.
                  </p>
                </div>

                <div className="sumi-album-grid">
                  {SUMI_WEDDING_CONFIG.galleryPlates.map((plate, index) => (
                    <article
                      key={plate.id}
                      data-reveal="photo-curtain"
                      style={revealDelayStyle((index % 3) * 85)}
                      className={`sumi-folio-card sumi-folio-card--${plate.layout}`}
                    >
                      <button
                        type="button"
                        className="sumi-folio-card__trigger"
                        onClick={() => setLightboxIndex(index)}
                        aria-label={`Lihat foto ${plate.title} ukuran penuh`}
                      >
                        <div
                          className={`sumi-folio-card__art sumi-folio-card__art--${plate.layout}`}
                        >
                          <SumiPhotoFrame
                            src={plate.photo}
                            alt={plate.photoAlt}
                            fallbackMotif={plate.motif}
                            sizes={
                              plate.layout === "wide"
                                ? "(max-width: 860px) 94vw, 660px"
                                : "(max-width: 860px) 94vw, 340px"
                            }
                            objectPosition="center 24%"
                            className="sumi-folio-card__photo"
                          />
                        </div>
                        <div className="sumi-folio-card__body">
                          <div className="sumi-folio-card__meta">
                            <span className="sumi-eyebrow">
                              {plate.plateNumber}
                            </span>
                            <span className="sumi-folio-card__year">
                              {plate.location}, {plate.year}
                            </span>
                          </div>
                          <h3 className="sumi-folio-card__title">
                            {plate.title}
                          </h3>
                          <p className="sumi-folio-card__caption">
                            {plate.caption}
                          </p>
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            <div className="sumi-chapter-break" aria-hidden="true">
              <span
                className="sumi-chapter-break__rule"
                data-reveal="rule-draw"
              />
            </div>

            {/* 07. TANDA KASIH & RSVP */}
            <section id="rsvp" className="sumi-section">
              <div className="sumi-container">
                <div className="sumi-rsvp-grid">
                  <div className="sumi-gift-column" data-reveal="split-left">
                    <p className="sumi-eyebrow">07 / Tanda Kasih &amp; Ucapan</p>
                    <h2 className="sumi-section-title">
                      Doa Restu &amp; Kehadiran Anda
                    </h2>
                    <p className="sumi-gift-intro">
                      {SUMI_WEDDING_CONFIG.gifts.intro}
                    </p>

                    <div className="sumi-gift-list">
                      {SUMI_WEDDING_CONFIG.gifts.accounts.map(
                        (account, idx) => {
                          const isCopied = copiedId === account.id;
                          return (
                            <div
                              key={account.id}
                              className="sumi-gift-card"
                              data-reveal="plate-rise"
                              style={revealDelayStyle(idx * 90)}
                            >
                              <div className="sumi-gift-card__head">
                                <Gift
                                  className="sumi-icon-sm"
                                  aria-hidden="true"
                                />
                                <span className="sumi-gift-card__bank">
                                  {account.bank}
                                </span>
                              </div>
                              <p className="sumi-gift-card__number">
                                {account.accountNumber}
                              </p>
                              <p className="sumi-gift-card__holder">
                                a.n. {account.accountHolder}
                              </p>
                              <button
                                type="button"
                                className="sumi-copy-btn"
                                onClick={() =>
                                  handleCopyAccount(
                                    account.id,
                                    account.accountNumber
                                  )
                                }
                              >
                                {isCopied ? (
                                  <Check
                                    className="sumi-icon-sm"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Copy
                                    className="sumi-icon-sm"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {isCopied
                                    ? "Nomor Rekening Tersalin"
                                    : "Salin Nomor Rekening"}
                                </span>
                              </button>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <form
                    className="sumi-rsvp-form"
                    onSubmit={handleRsvpSubmit}
                    noValidate
                    data-reveal="split-right"
                    style={revealDelayStyle(100)}
                  >
                    <div className="sumi-rsvp-form__head">
                      <Heart className="sumi-icon-sm" aria-hidden="true" />
                      <span>Konfirmasi Kehadiran &amp; Ucapan</span>
                    </div>

                    <div className="sumi-field">
                      <label htmlFor="sumi-rsvp-name" className="sumi-label">
                        Nama Lengkap
                      </label>
                      <input
                        id="sumi-rsvp-name"
                        type="text"
                        required
                        value={rsvpName}
                        onChange={(event) => setRsvpName(event.target.value)}
                        placeholder={guestName || "Contoh: Nadia Kusuma"}
                        className="sumi-input"
                        autoComplete="name"
                      />
                    </div>

                    <SumiDropdown
                      id="sumi-rsvp-attendance"
                      label="Konfirmasi Kehadiran"
                      value={rsvpAttendance}
                      options={ATTENDANCE_OPTIONS}
                      onChange={setRsvpAttendance}
                    />

                    {rsvpAttendance === "hadir" && (
                      <SumiDropdown
                        id="sumi-rsvp-guests"
                        label="Jumlah Tamu"
                        value={rsvpGuests}
                        options={GUEST_COUNT_OPTIONS}
                        onChange={setRsvpGuests}
                      />
                    )}

                    <div className="sumi-field">
                      <label htmlFor="sumi-rsvp-message" className="sumi-label">
                        Ucapan &amp; Doa untuk Mempelai
                      </label>
                      <textarea
                        id="sumi-rsvp-message"
                        rows={4}
                        value={rsvpMessage}
                        onChange={(event) => setRsvpMessage(event.target.value)}
                        placeholder="Tuliskan doa keberkahan untuk Raka & Kirana..."
                        className="sumi-textarea"
                      />
                    </div>

                    <button
                      type="submit"
                      className="sumi-cta-primary sumi-cta-primary--full"
                      disabled={rsvpSubmitting}
                    >
                      <span>
                        {rsvpSubmitting
                          ? "Menyimpan Konfirmasi..."
                          : "Kirim Konfirmasi & Doa"}
                      </span>
                      <ArrowRight className="sumi-icon" aria-hidden="true" />
                    </button>

                    {rsvpStatus.kind !== "idle" && (
                      <p
                        role="status"
                        aria-live="polite"
                        className={`sumi-form-status sumi-form-status--${rsvpStatus.kind}`}
                      >
                        {rsvpStatus.text}
                      </p>
                    )}
                  </form>
                </div>
              </div>
            </section>

            {/* PENUTUP & DOA BARAKALLAH */}
            <footer className="sumi-footer">
              <div className="sumi-footer__inner" data-reveal="seal-stamp">
                <Image
                  src={`${SUMI_VECTOR_BASE}/hanko-wedding-seal.svg`}
                  alt=""
                  width={44}
                  height={44}
                  unoptimized
                  className="sumi-footer__seal"
                  aria-hidden="true"
                />
                <p className="sumi-footer__doa">
                  &ldquo;{SUMI_WEDDING_CONFIG.doaBarakallah}&rdquo;
                </p>
                <p className="sumi-salam sumi-salam--footer">
                  {SUMI_WEDDING_CONFIG.salamPenutup}
                </p>
                <p className="sumi-footer__couple">
                  {SUMI_WEDDING_CONFIG.coupleShort}
                </p>
                <p className="sumi-footer__meta">
                  {SUMI_WEDDING_CONFIG.dateDisplay} /{" "}
                  {SUMI_WEDDING_CONFIG.hashtag}
                </p>
                <button
                  type="button"
                  className="sumi-footer__top"
                  onClick={() => handleJumpToChapter("cover")}
                >
                  Kembali ke Halaman Awal
                </button>
              </div>
            </footer>
          </main>
        </>
      )}

      {/* LIGHTBOX ALBUM */}
      {activeLightboxPlate && lightboxIndex !== null && (
        <div
          className="sumi-lightbox-backdrop"
          role="presentation"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="sumi-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxPlate.title}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sumi-lightbox__head">
              <div>
                <p className="sumi-eyebrow">
                  {activeLightboxPlate.plateNumber} /{" "}
                  {activeLightboxPlate.location}
                </p>
                <h3 className="sumi-lightbox__title">
                  {activeLightboxPlate.title}
                </h3>
              </div>
              <button
                type="button"
                className="sumi-icon-btn"
                aria-label="Tutup pratinjau foto"
                onClick={() => setLightboxIndex(null)}
              >
                <X className="sumi-icon" aria-hidden="true" />
              </button>
            </div>

            <div className="sumi-lightbox__art">
              <SumiPhotoFrame
                src={activeLightboxPlate.photo}
                alt={activeLightboxPlate.photoAlt}
                fallbackMotif={activeLightboxPlate.motif}
                sizes="(max-width: 820px) 92vw, 760px"
                objectPosition="center 24%"
                className="sumi-lightbox__photo"
              />
            </div>

            <p className="sumi-lightbox__caption">
              {activeLightboxPlate.caption}
            </p>

            <div className="sumi-lightbox__nav">
              <button
                type="button"
                className="sumi-btn"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex -
                      1 +
                      SUMI_WEDDING_CONFIG.galleryPlates.length) %
                      SUMI_WEDDING_CONFIG.galleryPlates.length
                  )
                }
              >
                <ChevronLeft className="sumi-icon" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="sumi-lightbox__counter">
                {lightboxIndex + 1} / {SUMI_WEDDING_CONFIG.galleryPlates.length}
              </span>
              <button
                type="button"
                className="sumi-btn"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex + 1) %
                      SUMI_WEDDING_CONFIG.galleryPlates.length
                  )
                }
              >
                <span>Berikutnya</span>
                <ChevronRight className="sumi-icon" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
