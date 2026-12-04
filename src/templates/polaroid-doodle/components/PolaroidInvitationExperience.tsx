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
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Heart,
  MapPin,
  Send,
  X,
} from "lucide-react";
import {
  CALENDAR_WEEKDAYS,
  KOREAN_SCRAPBOOK_CONFIG,
  NOVEMBER_2026_DAYS,
  PD_ASSET_BASE,
  SCRAPBOOK_TABS,
  type StickyWish,
} from "@/templates/polaroid-doodle/config/wedding";
import { usePolaroidScroll } from "@/templates/polaroid-doodle/hooks/usePolaroidScroll";
import {
  PolaroidCanvasStage,
  type PolaroidCanvasStageHandle,
} from "@/templates/polaroid-doodle/components/PolaroidCanvasStage";
import {
  PolaroidOpeningGate,
  type EnvelopeGatePhase,
} from "@/templates/polaroid-doodle/components/PolaroidOpeningGate";
import { PolaroidChrome } from "@/templates/polaroid-doodle/components/PolaroidChrome";
import {
  InteractivePolaroidDeck,
  KoreanGuestStepper,
  KoreanSegmentedControl,
  PolaroidPhotoWindow,
} from "@/templates/polaroid-doodle/components/PolaroidControls";
import {
  DoodleMusicPlayer,
  type DoodleMusicHandle,
} from "@/templates/polaroid-doodle/components/DoodleMusicPlayer";

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const SECTION_IDS: readonly string[] = SCRAPBOOK_TABS.map((t) => t.id);

function revealStyle(delayMs = 0, tiltDeg?: number): CSSProperties {
  const style: Record<string, string> = {
    "--ks-delay": `${delayMs}ms`,
  };
  if (tiltDeg !== undefined) {
    style["--ks-tilt"] = `${tiltDeg}deg`;
  }
  return style as CSSProperties;
}

function computeCountdown(targetIso: string): CountdownParts {
  const target = new Date(targetIso).getTime();
  const diff = Math.max(0, target - Date.now());
  const totalSec = Math.floor(diff / 1000);
  return {
    days: String(Math.floor(totalSec / 86400)).padStart(2, "0"),
    hours: String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0"),
    seconds: String(totalSec % 60).padStart(2, "0"),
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

export function PolaroidInvitationExperience() {
  const mainRef = useRef<HTMLElement | null>(null);
  const timelineTrackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<PolaroidCanvasStageHandle | null>(null);
  const musicRef = useRef<DoodleMusicHandle | null>(null);
  const progressFillRef = useRef<HTMLSpanElement | null>(null);
  const openTimerRef = useRef<number | null>(null);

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

  const [gatePhase, setGatePhase] = useState<EnvelopeGatePhase>("sealed");
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeTabId, setActiveTabId] = useState<string>(SCRAPBOOK_TABS[0].id);
  const [countdown, setCountdown] = useState<CountdownParts | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState<"hadir" | "tidak">(
    "hadir"
  );
  const [rsvpGuests, setRsvpGuests] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<{
    kind: "idle" | "error" | "success";
    text: string;
  }>({ kind: "idle", text: "" });
  const [wishes, setWishes] = useState<StickyWish[]>([
    ...KOREAN_SCRAPBOOK_CONFIG.initialWishes,
  ]);

  const handleScrollProgress = useCallback((progress: number) => {
    stageRef.current?.setScrollProgress(progress);
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }, []);

  const handleActiveChapterChange = useCallback((chapterId: string) => {
    setActiveTabId(chapterId);
  }, []);

  usePolaroidScroll({
    containerRef: mainRef,
    timelineTrackRef,
    chapterIds: SECTION_IDS,
    enabled: gatePhase === "opened",
    calmMotion,
    onScrollProgress: handleScrollProgress,
    onActiveChapterChange: handleActiveChapterChange,
  });

  useEffect(() => {
    const locked = gatePhase !== "opened";
    document.documentElement.classList.toggle("ks-scroll-locked", locked);
    document.body.classList.toggle("ks-scroll-locked", locked);
    if (locked) window.scrollTo(0, 0);
    return () => {
      document.documentElement.classList.remove("ks-scroll-locked");
      document.body.classList.remove("ks-scroll-locked");
    };
  }, [gatePhase]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setCountdown(computeCountdown(KOREAN_SCRAPBOOK_CONFIG.weddingDateISO));
    });
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(KOREAN_SCRAPBOOK_CONFIG.weddingDateISO));
    }, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const total = KOREAN_SCRAPBOOK_CONFIG.deckPhotos.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % total));
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + total) % total
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex]);

  const handleOpenEnvelope = useCallback(() => {
    if (gatePhase !== "sealed") return;
    setGatePhase("opening");
    stageRef.current?.triggerCelebrationRipple();
    musicRef.current?.play();
    if (!calmMotion) {
      musicRef.current?.playPaperChime();
    }

    const durationMs = calmMotion ? 220 : 1080;
    openTimerRef.current = window.setTimeout(() => {
      setGatePhase("opened");
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => {
        mainRef.current?.focus({ preventScroll: true });
      });
    }, durationMs);
  }, [gatePhase, calmMotion]);

  const handleJumpToSection = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({
        behavior: calmMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [calmMotion]
  );

  const handleToggleMusic = useCallback(() => {
    musicRef.current?.toggle();
  }, []);

  const handleToggleCalmMotion = useCallback(() => {
    setCalmOverride((prev) => !(prev ?? prefersReducedMotion));
  }, [prefersReducedMotion]);

  const handleCardFlip = useCallback(() => {
    stageRef.current?.triggerCelebrationRipple();
  }, []);

  const handleCopyAccount = useCallback(
    async (id: string, number: string) => {
      const clean = number.replace(/\s+/g, "");
      try {
        await navigator.clipboard.writeText(clean);
        setCopiedId(id);
        window.setTimeout(() => {
          setCopiedId((cur) => (cur === id ? null : cur));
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
        text: "Mohon isi nama lengkap Anda terlebih dahulu.",
      });
      return;
    }

    setRsvpSubmitting(true);
    setRsvpStatus({ kind: "idle", text: "" });

    const noteText =
      rsvpMessage.trim() ||
      "Barakallahu lakuma, semoga menjadi keluarga sakinah mawaddah warahmah.";

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          attendance: rsvpAttendance,
          guests: rsvpAttendance === "hadir" ? rsvpGuests : 0,
          message: noteText,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          data?.error || "Maaf, ucapan belum dapat disimpan saat ini."
        );
      }

      const tones: StickyWish["tone"][] = ["butter", "sky", "blush", "sage"];
      const nextWish: StickyWish = {
        id: `wish-${Date.now()}`,
        name: trimmedName,
        attendance: rsvpAttendance,
        message: noteText,
        tone: tones[wishes.length % tones.length],
        tilt: wishes.length % 2 === 0 ? -1.4 : 1.6,
      };
      setWishes((prev) => [nextWish, ...prev]);
      stageRef.current?.triggerCelebrationRipple();
      setRsvpStatus({
        kind: "success",
        text: `Terima kasih, ${trimmedName}. Konfirmasi dan catatan doa Anda telah ditempel pada papan ucapan.`,
      });
      setRsvpMessage("");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Maaf, ucapan belum dapat disimpan saat ini.";
      setRsvpStatus({ kind: "error", text: msg });
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const activeLightbox =
    lightboxIndex !== null
      ? KOREAN_SCRAPBOOK_CONFIG.deckPhotos[lightboxIndex]
      : null;

  return (
    <div className="ks-shell">
      {gatePhase === "opened" && (
        <a href="#story" className="ks-skip-link">
          Lewati ke kisah mempelai
        </a>
      )}

      {/* Interactive Three.js 3D Cross-Hatched Studio Stage */}
      <PolaroidCanvasStage ref={stageRef} calmMotion={calmMotion} />

      {/* Standalone Background Audio Engine */}
      <DoodleMusicPlayer
        ref={musicRef}
        src={KOREAN_SCRAPBOOK_CONFIG.music.src}
        onPlayingChange={setMusicPlaying}
      />

      {/* 3D Folding Korean Stationery Envelope Opening Gate */}
      <PolaroidOpeningGate
        phase={gatePhase}
        guestName={guestName}
        calmMotion={calmMotion}
        onOpen={handleOpenEnvelope}
      />

      {gatePhase !== "sealed" && (
        <>
          <PolaroidChrome
            activeTabId={activeTabId}
            musicPlaying={musicPlaying}
            calmMotion={calmMotion}
            progressFillRef={progressFillRef}
            onToggleMusic={handleToggleMusic}
            onToggleCalmMotion={handleToggleCalmMotion}
            onJumpToSection={handleJumpToSection}
          />

          <main
            ref={mainRef}
            tabIndex={-1}
            className={`ks-main ${
              gatePhase === "opening" ? "ks-main--entering" : ""
            }`}
          >
            {/* SPREAD 01: KOREAN MINIMALIST ILLUSTRATION POSTER */}
            <section id="cover" className="ks-section ks-section--poster">
              <div className="ks-poster-card" data-reveal="sketch-pop">
                <div className="ks-poster-head">
                  <span className="ks-eyebrow">
                    {KOREAN_SCRAPBOOK_CONFIG.editionTag}
                  </span>
                  <p className="ks-arabic" dir="rtl" lang="ar">
                    {KOREAN_SCRAPBOOK_CONFIG.basmalah}
                  </p>
                </div>

                {guestName && (
                  <div className="ks-guest-sticker">
                    <span>Teruntuk</span>
                    <strong>{guestName}</strong>
                  </div>
                )}

                <div className="ks-poster-stage">
                  {/* Left Tilted Taped Polaroid */}
                  <figure
                    className="ks-polaroid ks-polaroid--side ks-polaroid--left"
                    data-reveal="polaroid-swing"
                    style={revealStyle(120, -4.2)}
                  >
                    <Image
                      src={`${PD_ASSET_BASE}/vectors/washi-tape.svg`}
                      alt=""
                      width={116}
                      height={28}
                      unoptimized
                      className="ks-washi-strip"
                      aria-hidden="true"
                    />
                    <PolaroidPhotoWindow
                      src={KOREAN_SCRAPBOOK_CONFIG.heroPoster.leftPolaroid.src}
                      alt={KOREAN_SCRAPBOOK_CONFIG.heroPoster.leftPolaroid.alt}
                      sizes="(max-width: 900px) 44vw, 240px"
                      priority
                      objectPosition="50% 20%"
                      className="ks-polaroid__img"
                    />
                    <figcaption className="ks-polaroid__hand">
                      {KOREAN_SCRAPBOOK_CONFIG.heroPoster.leftPolaroid.caption}
                    </figcaption>
                  </figure>

                  {/* Centerpiece: Bespoke VectorCraft Korean Couple Doodle */}
                  <div className="ks-poster-center">
                    <div
                      className="ks-couple-doodle-wrap"
                      data-reveal="sketch-pop"
                      style={revealStyle(60)}
                    >
                      <Image
                        src={`${PD_ASSET_BASE}/vectors/doodle-couple.svg`}
                        alt="Ilustrasi doodle minimalis mempelai Nadia dan Fajar"
                        width={260}
                        height={292}
                        priority
                        unoptimized
                        className="ks-couple-doodle"
                      />
                    </div>

                    <h1 className="ks-poster-title">
                      {KOREAN_SCRAPBOOK_CONFIG.bride.firstName}
                      <span className="ks-poster-amp" aria-hidden="true">
                        &amp;
                      </span>
                      {KOREAN_SCRAPBOOK_CONFIG.groom.firstName}
                    </h1>

                    <p className="ks-poster-date">
                      {KOREAN_SCRAPBOOK_CONFIG.dateDisplay} ·{" "}
                      {KOREAN_SCRAPBOOK_CONFIG.locationShort}
                    </p>
                  </div>

                  {/* Right Tilted Taped Polaroid */}
                  <figure
                    className="ks-polaroid ks-polaroid--side ks-polaroid--right"
                    data-reveal="polaroid-swing"
                    style={revealStyle(200, 4.0)}
                  >
                    <Image
                      src={`${PD_ASSET_BASE}/vectors/washi-tape.svg`}
                      alt=""
                      width={116}
                      height={28}
                      unoptimized
                      className="ks-washi-strip ks-washi-strip--warm"
                      aria-hidden="true"
                    />
                    <PolaroidPhotoWindow
                      src={KOREAN_SCRAPBOOK_CONFIG.heroPoster.rightPolaroid.src}
                      alt={KOREAN_SCRAPBOOK_CONFIG.heroPoster.rightPolaroid.alt}
                      sizes="(max-width: 900px) 44vw, 240px"
                      priority
                      objectPosition="50% 22%"
                      className="ks-polaroid__img"
                    />
                    <figcaption className="ks-polaroid__hand">
                      {KOREAN_SCRAPBOOK_CONFIG.heroPoster.rightPolaroid.caption}
                    </figcaption>
                  </figure>
                </div>

                <p className="ks-poster-lead">
                  {KOREAN_SCRAPBOOK_CONFIG.heroPoster.subtitle}
                </p>

                <button
                  type="button"
                  className="ks-scroll-cue"
                  onClick={() => handleJumpToSection("story")}
                >
                  <span>Gulir Buku Kenangan</span>
                  <ArrowDown className="ks-icon-sm" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* SPREAD 02: AYAT, MEMPELAI MEDALLIONS & SCROLL-DRAWN SCRAPBOOK TIMELINE */}
            <section id="story" className="ks-section">
              <div className="ks-container">
                {/* Stationery Verse Slip */}
                <div className="ks-verse-slip" data-reveal="sketch-pop">
                  <p className="ks-salam">
                    {KOREAN_SCRAPBOOK_CONFIG.salamPembuka}
                  </p>
                  <blockquote className="ks-verse-quote">
                    &ldquo;{KOREAN_SCRAPBOOK_CONFIG.verse.quote}&rdquo;
                  </blockquote>
                  <span className="ks-verse-ref">
                    {KOREAN_SCRAPBOOK_CONFIG.verse.label}
                  </span>
                </div>

                {/* Circular Botanical Medallion Profile Slips */}
                <div className="ks-medallion-grid">
                  <article
                    className="ks-profile-slip"
                    data-reveal="slide-left"
                  >
                    <div className="ks-medallion-frame">
                      <PolaroidPhotoWindow
                        src={KOREAN_SCRAPBOOK_CONFIG.bride.photo}
                        alt={KOREAN_SCRAPBOOK_CONFIG.bride.photoAlt}
                        sizes="180px"
                        objectPosition={
                          KOREAN_SCRAPBOOK_CONFIG.bride.objectPosition
                        }
                        className="ks-medallion-photo"
                      />
                    </div>
                    <div className="ks-profile-copy">
                      <span className="ks-eyebrow">
                        Mempelai Wanita · {KOREAN_SCRAPBOOK_CONFIG.bride.origin}
                      </span>
                      <h2 className="ks-profile-name">
                        {KOREAN_SCRAPBOOK_CONFIG.bride.fullName}
                      </h2>
                      <p className="ks-profile-parents">
                        {KOREAN_SCRAPBOOK_CONFIG.bride.birthOrder}{" "}
                        <strong>{KOREAN_SCRAPBOOK_CONFIG.bride.parents}</strong>
                      </p>
                      <p className="ks-profile-bio">
                        {KOREAN_SCRAPBOOK_CONFIG.bride.bio}
                      </p>
                      <span className="ks-handle-tag">
                        {KOREAN_SCRAPBOOK_CONFIG.bride.handle}
                      </span>
                    </div>
                  </article>

                  <article
                    className="ks-profile-slip ks-profile-slip--sky"
                    data-reveal="slide-right"
                    style={revealStyle(100)}
                  >
                    <div className="ks-medallion-frame ks-medallion-frame--sky">
                      <PolaroidPhotoWindow
                        src={KOREAN_SCRAPBOOK_CONFIG.groom.photo}
                        alt={KOREAN_SCRAPBOOK_CONFIG.groom.photoAlt}
                        sizes="180px"
                        objectPosition={
                          KOREAN_SCRAPBOOK_CONFIG.groom.objectPosition
                        }
                        className="ks-medallion-photo"
                      />
                    </div>
                    <div className="ks-profile-copy">
                      <span className="ks-eyebrow">
                        Mempelai Pria · {KOREAN_SCRAPBOOK_CONFIG.groom.origin}
                      </span>
                      <h2 className="ks-profile-name">
                        {KOREAN_SCRAPBOOK_CONFIG.groom.fullName}
                      </h2>
                      <p className="ks-profile-parents">
                        {KOREAN_SCRAPBOOK_CONFIG.groom.birthOrder}{" "}
                        <strong>{KOREAN_SCRAPBOOK_CONFIG.groom.parents}</strong>
                      </p>
                      <p className="ks-profile-bio">
                        {KOREAN_SCRAPBOOK_CONFIG.groom.bio}
                      </p>
                      <span className="ks-handle-tag ks-handle-tag--sky">
                        {KOREAN_SCRAPBOOK_CONFIG.groom.handle}
                      </span>
                    </div>
                  </article>
                </div>

                {/* Scroll-Scrubbed Scrapbook Journey with Self-Drawing Dashed Path */}
                <div className="ks-story-header" data-reveal="sketch-pop">
                  <span className="ks-eyebrow">Lembar Perjalanan</span>
                  <h2 className="ks-heading">
                    Jejak Kecil Menuju Hari Akad
                  </h2>
                </div>

                <div ref={timelineTrackRef} className="ks-journey-track">
                  <svg
                    className="ks-journey-line"
                    viewBox="0 0 120 900"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      className="ks-journey-line__ghost"
                      d="M 60 12 C 14 170 106 310 60 450 C 14 590 106 730 60 888"
                    />
                    <path
                      className="ks-journey-line__ink"
                      pathLength={1}
                      d="M 60 12 C 14 170 106 310 60 450 C 14 590 106 730 60 888"
                    />
                  </svg>

                  {KOREAN_SCRAPBOOK_CONFIG.timeline.map((item, idx) => {
                    const isEven = idx % 2 === 1;
                    return (
                      <article
                        key={item.id}
                        className={`ks-memory-row ${
                          isEven ? "ks-memory-row--flip" : ""
                        }`}
                      >
                        <figure
                          className="ks-polaroid ks-polaroid--memory"
                          data-reveal="polaroid-swing"
                          style={revealStyle(60, item.tilt)}
                        >
                          <Image
                            src={`${PD_ASSET_BASE}/vectors/washi-tape.svg`}
                            alt=""
                            width={116}
                            height={28}
                            unoptimized
                            className="ks-washi-strip"
                            aria-hidden="true"
                          />
                          <PolaroidPhotoWindow
                            src={item.photo}
                            alt={item.photoAlt}
                            sizes="(max-width: 820px) 84vw, 320px"
                            objectPosition={item.objectPosition}
                            className="ks-memory-photo"
                          />
                          <figcaption className="ks-polaroid__hand">
                            {item.handwrittenNote}
                          </figcaption>
                        </figure>

                        <div
                          className={`ks-sticky-story ks-sticky-story--${item.noteColor}`}
                          data-reveal={isEven ? "slide-left" : "slide-right"}
                          style={revealStyle(120)}
                        >
                          <div className="ks-sticky-story__head">
                            <span className="ks-step-chip">{item.step}</span>
                            <span className="ks-eyebrow">{item.dateLabel}</span>
                          </div>
                          <h3 className="ks-sticky-story__title">
                            {item.title}
                          </h3>
                          <p className="ks-sticky-story__body">{item.body}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* SPREAD 03: KOREAN MONTHLY CALENDAR + PERFORATED WEDDING TICKET STUB */}
            <section id="events" className="ks-section">
              <div className="ks-container">
                <div className="ks-story-header" data-reveal="sketch-pop">
                  <span className="ks-eyebrow">Simpan Tanggal Bahagia</span>
                  <h2 className="ks-heading">
                    Kalender &amp; Tiket Kehadiran
                  </h2>
                </div>

                <div className="ks-calendar-ticket-grid">
                  {/* Left: Minimalist November 2026 Korean Calendar with VectorCraft Coral Circle */}
                  <div className="ks-calendar-sheet" data-reveal="slide-left">
                    <div className="ks-calendar-sheet__head">
                      <div>
                        <span className="ks-eyebrow">November</span>
                        <h3 className="ks-calendar-year">2026</h3>
                      </div>
                      <span className="ks-calendar-note">
                        Hari akad dilingkari!
                      </span>
                    </div>

                    <div className="ks-calendar-grid" role="grid" aria-label="Kalender November 2026">
                      {CALENDAR_WEEKDAYS.map((day) => (
                        <span key={day} className="ks-calendar-weekday">
                          {day}
                        </span>
                      ))}
                      {NOVEMBER_2026_DAYS.map((day, i) => {
                        const isWeddingDay = day === 28;
                        return (
                          <span
                            key={`day-${i}`}
                            className={`ks-calendar-cell ${
                              isWeddingDay ? "is-wedding-day" : ""
                            }`}
                          >
                            {day ?? ""}
                            {isWeddingDay && (
                              <Image
                                src={`${PD_ASSET_BASE}/vectors/doodle-calendar-ring.svg`}
                                alt="Tanggal pernikahan 28 November 2026"
                                width={46}
                                height={46}
                                unoptimized
                                className="ks-calendar-ring"
                              />
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {/* Minimalist Inline Countdown Strip */}
                    <div
                      className="ks-mini-countdown"
                      aria-label="Hitung mundur menuju hari pernikahan"
                    >
                      {[
                        { label: "Hari", val: countdown?.days ?? "--" },
                        { label: "Jam", val: countdown?.hours ?? "--" },
                        { label: "Menit", val: countdown?.minutes ?? "--" },
                        { label: "Detik", val: countdown?.seconds ?? "--" },
                      ].map((unit) => (
                        <div key={unit.label} className="ks-mini-countdown__box">
                          <strong>{unit.val}</strong>
                          <span>{unit.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Buttercream Perforated Wedding Ticket Stub */}
                  <div
                    className="ks-ticket"
                    data-reveal="slide-right"
                    style={revealStyle(100)}
                  >
                    <div className="ks-ticket__main">
                      <div className="ks-ticket__top">
                        <span className="ks-ticket__code">
                          TIKET KEHADIRAN · {KOREAN_SCRAPBOOK_CONFIG.ticketCode}
                        </span>
                        <span className="ks-ticket__date-pill">
                          28 NOV 2026
                        </span>
                      </div>

                      <h3 className="ks-ticket__venue">
                        {KOREAN_SCRAPBOOK_CONFIG.events.venueName}
                      </h3>
                      <p className="ks-ticket__addr">
                        <MapPin className="ks-icon-sm" aria-hidden="true" />
                        <span>{KOREAN_SCRAPBOOK_CONFIG.events.venueAddress}</span>
                      </p>

                      <div className="ks-ticket__sessions">
                        {KOREAN_SCRAPBOOK_CONFIG.events.sessions.map((s) => (
                          <div key={s.id} className="ks-ticket-session">
                            <span className="ks-ticket-session__tag">
                              {s.tag}
                            </span>
                            <h4>{s.title}</h4>
                            <p className="ks-ticket-session__time">
                              <Clock className="ks-icon-xs" aria-hidden="true" />
                              <span>{s.time}</span>
                            </p>
                            <p className="ks-ticket-session__note">{s.note}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Perforated Tear Line */}
                    <div className="ks-ticket__perf" aria-hidden="true" />

                    <div className="ks-ticket__stub">
                      <div className="ks-dress-row">
                        <span className="ks-label">Nuansa Busana</span>
                        <div className="ks-swatches">
                          {KOREAN_SCRAPBOOK_CONFIG.events.dressPalette.map(
                            (sw) => (
                              <span
                                key={sw.label}
                                className="ks-swatch"
                                title={sw.label}
                              >
                                <i style={{ backgroundColor: sw.hex }} />
                                {sw.label}
                              </span>
                            )
                          )}
                        </div>
                      </div>

                      <a
                        href={KOREAN_SCRAPBOOK_CONFIG.events.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ks-btn-ink ks-ticket__maps"
                      >
                        <span>Buka Lokasi di Google Maps</span>
                        <ExternalLink
                          className="ks-icon-sm"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SPREAD 04: INTERACTIVE POLAROID PHOTO DECK & SCRAPBOOK CONTACT STRIP */}
            <section id="gallery" className="ks-section">
              <div className="ks-container">
                <div className="ks-gallery-banner" data-reveal="sketch-pop">
                  <div className="ks-gallery-banner__head">
                    <Image
                      src={`${PD_ASSET_BASE}/vectors/doodle-camera.svg`}
                      alt="Ilustrasi kamera Polaroid instan"
                      width={112}
                      height={100}
                      unoptimized
                      className="ks-camera-doodle"
                    />
                    <div>
                      <span className="ks-eyebrow">Album Polaroid Interaktif</span>
                      <h2 className="ks-heading">
                        Tumpukan Foto di Meja Sketsa
                      </h2>
                    </div>
                  </div>

                  <InteractivePolaroidDeck
                    photos={KOREAN_SCRAPBOOK_CONFIG.deckPhotos}
                    onOpenLightbox={(idx) => setLightboxIndex(idx)}
                    onCardFlip={handleCardFlip}
                  />
                </div>

                {/* Clean 4-Frame Contact Filmstrip */}
                <div className="ks-contact-strip">
                  {KOREAN_SCRAPBOOK_CONFIG.deckPhotos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      className="ks-contact-card"
                      data-reveal="polaroid-swing"
                      style={revealStyle(idx * 70, photo.tilt * 0.7)}
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Lihat ${photo.title} ukuran penuh`}
                    >
                      <PolaroidPhotoWindow
                        src={photo.photo}
                        alt={photo.photoAlt}
                        sizes="(max-width: 680px) 46vw, 240px"
                        objectPosition={photo.objectPosition}
                        className="ks-contact-card__photo"
                      />
                      <span className="ks-contact-card__cap">
                        {photo.handwrittenCaption}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* SPREAD 05: FOLDED AMPLOP DIGITAL, POSTCARD RSVP & STICKY-NOTE WISH WALL */}
            <section id="rsvp" className="ks-section">
              <div className="ks-container">
                <div className="ks-rsvp-layout">
                  {/* Left: Folded Mini-Envelope Digital Gift Cards */}
                  <div className="ks-amplop-col" data-reveal="slide-left">
                    <span className="ks-eyebrow">Amplop Digital</span>
                    <h2 className="ks-heading">Tanda Kasih &amp; Doa</h2>
                    <p className="ks-amplop-intro">
                      {KOREAN_SCRAPBOOK_CONFIG.gifts.intro}
                    </p>

                    <div className="ks-amplop-stack">
                      {KOREAN_SCRAPBOOK_CONFIG.gifts.accounts.map((acc) => {
                        const isCopied = copiedId === acc.id;
                        return (
                          <div
                            key={acc.id}
                            className={`ks-amplop-card ks-amplop-card--${acc.tone}`}
                          >
                            <div className="ks-amplop-card__flap" aria-hidden="true" />
                            <span className="ks-amplop-card__bank">
                              {acc.bank}
                            </span>
                            <p className="ks-amplop-card__num">{acc.number}</p>
                            <p className="ks-amplop-card__holder">
                              a.n. {acc.holder}
                            </p>
                            <button
                              type="button"
                              className="ks-copy-pill"
                              onClick={() =>
                                handleCopyAccount(acc.id, acc.number)
                              }
                            >
                              {isCopied ? (
                                <Check className="ks-icon-xs" aria-hidden="true" />
                              ) : (
                                <Copy className="ks-icon-xs" aria-hidden="true" />
                              )}
                              <span>
                                {isCopied ? "Tersalin" : "Salin Rekening"}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Handwritten Postcard RSVP Form */}
                  <form
                    className="ks-postcard-form"
                    onSubmit={handleRsvpSubmit}
                    noValidate
                    data-reveal="slide-right"
                    style={revealStyle(90)}
                  >
                    <div className="ks-postcard-head">
                      <div>
                        <span className="ks-eyebrow">Kartu Pos Konfirmasi</span>
                        <h3 className="ks-postcard-title">
                          Kirim Konfirmasi &amp; Doa
                        </h3>
                      </div>
                      <Image
                        src={`${PD_ASSET_BASE}/vectors/doodle-envelope-wax.svg`}
                        alt=""
                        width={54}
                        height={54}
                        unoptimized
                        aria-hidden="true"
                      />
                    </div>

                    <div className="ks-field">
                      <label htmlFor="ks-rsvp-name" className="ks-label">
                        Nama Lengkap
                      </label>
                      <input
                        id="ks-rsvp-name"
                        type="text"
                        required
                        value={rsvpName}
                        onChange={(e) => setRsvpName(e.target.value)}
                        placeholder={guestName || "Contoh: Aisyah Putri"}
                        className="ks-input"
                        autoComplete="name"
                      />
                    </div>

                    <KoreanSegmentedControl
                      id="ks-rsvp-attendance"
                      label="Kehadiran"
                      value={rsvpAttendance}
                      onChange={setRsvpAttendance}
                    />

                    {rsvpAttendance === "hadir" && (
                      <KoreanGuestStepper
                        value={rsvpGuests}
                        onChange={setRsvpGuests}
                      />
                    )}

                    <div className="ks-field">
                      <label htmlFor="ks-rsvp-msg" className="ks-label">
                        Tulis Catatan Doa (Ditempel di Papan Ucapan)
                      </label>
                      <textarea
                        id="ks-rsvp-msg"
                        rows={3}
                        value={rsvpMessage}
                        onChange={(e) => setRsvpMessage(e.target.value)}
                        placeholder="Tuliskan doa hangat untuk Nadia & Fajar..."
                        className="ks-textarea"
                      />
                    </div>

                    <button
                      type="submit"
                      className="ks-btn-ink ks-btn-ink--full"
                      disabled={rsvpSubmitting}
                    >
                      <Send className="ks-icon-sm" aria-hidden="true" />
                      <span>
                        {rsvpSubmitting
                          ? "Menempelkan Ucapan..."
                          : "Kirim & Tempel di Papan Doa"}
                      </span>
                    </button>

                    {rsvpStatus.kind !== "idle" && (
                      <p
                        role="status"
                        aria-live="polite"
                        className={`ks-status ks-status--${rsvpStatus.kind}`}
                      >
                        {rsvpStatus.text}
                      </p>
                    )}
                  </form>
                </div>

                {/* Live Pastel Sticky-Note Wish Corkboard */}
                <div className="ks-wish-board" data-reveal="sketch-pop">
                  <div className="ks-wish-board__head">
                    <Heart className="ks-icon-sm" aria-hidden="true" />
                    <span>Papan Catatan Doa ({wishes.length})</span>
                  </div>
                  <div className="ks-sticky-grid">
                    {wishes.map((wish) => (
                      <article
                        key={wish.id}
                        className={`ks-sticky-note ks-sticky-note--${wish.tone}`}
                        style={{ transform: `rotate(${wish.tilt}deg)` }}
                      >
                        <div className="ks-sticky-note__top">
                          <strong>{wish.name}</strong>
                          <span className="ks-sticky-note__badge">
                            {wish.attendance === "hadir"
                              ? "Hadir"
                              : "Kirim Doa"}
                          </span>
                        </div>
                        <p className="ks-sticky-note__msg">{wish.message}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* MINIMALIST STATIONERY CLOSING FOOTER */}
            <footer className="ks-footer">
              <div className="ks-footer-card" data-reveal="sketch-pop">
                <p className="ks-footer-doa">
                  &ldquo;{KOREAN_SCRAPBOOK_CONFIG.doaBarakallah}&rdquo;
                </p>
                <p className="ks-salam ks-salam--footer">
                  {KOREAN_SCRAPBOOK_CONFIG.salamPenutup}
                </p>
                <p className="ks-footer-couple">
                  {KOREAN_SCRAPBOOK_CONFIG.coupleShort}
                </p>
                <p className="ks-footer-meta">
                  {KOREAN_SCRAPBOOK_CONFIG.dateDisplay} ·{" "}
                  {KOREAN_SCRAPBOOK_CONFIG.hashtag}
                </p>
                <button
                  type="button"
                  className="ks-back-top"
                  onClick={() => handleJumpToSection("cover")}
                >
                  <ArrowUp className="ks-icon-xs" aria-hidden="true" />
                  <span>Kembali ke Sampul</span>
                </button>
              </div>
            </footer>
          </main>
        </>
      )}

      {/* POLAROID LIGHTBOX */}
      {activeLightbox && lightboxIndex !== null && (
        <div
          className="ks-lightbox-backdrop"
          role="presentation"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="ks-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={activeLightbox.title}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ks-lightbox__head">
              <div>
                <span className="ks-eyebrow">
                  {activeLightbox.frameCode} · {activeLightbox.location}
                </span>
                <h3 className="ks-lightbox__title">{activeLightbox.title}</h3>
              </div>
              <button
                type="button"
                className="ks-close-btn"
                aria-label="Tutup pratinjau foto"
                onClick={() => setLightboxIndex(null)}
              >
                <X className="ks-icon-sm" aria-hidden="true" />
              </button>
            </div>

            <div className="ks-lightbox__frame">
              <PolaroidPhotoWindow
                src={activeLightbox.photo}
                alt={activeLightbox.photoAlt}
                sizes="(max-width: 820px) 92vw, 680px"
                objectPosition={activeLightbox.objectPosition}
                className="ks-lightbox__photo"
              />
            </div>

            <p className="ks-lightbox__hand">
              {activeLightbox.handwrittenCaption}
            </p>

            <div className="ks-lightbox__nav">
              <button
                type="button"
                className="ks-btn-outline"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex -
                      1 +
                      KOREAN_SCRAPBOOK_CONFIG.deckPhotos.length) %
                      KOREAN_SCRAPBOOK_CONFIG.deckPhotos.length
                  )
                }
              >
                <ChevronLeft className="ks-icon-sm" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="ks-lightbox__counter">
                {lightboxIndex + 1} /{" "}
                {KOREAN_SCRAPBOOK_CONFIG.deckPhotos.length}
              </span>
              <button
                type="button"
                className="ks-btn-outline"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex + 1) %
                      KOREAN_SCRAPBOOK_CONFIG.deckPhotos.length
                  )
                }
              >
                <span>Berikutnya</span>
                <ChevronRight className="ks-icon-sm" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
