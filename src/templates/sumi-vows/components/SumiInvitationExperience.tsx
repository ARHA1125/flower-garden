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
  isSumiThemePresetKey,
  SUMI_CHAPTERS,
  SUMI_VECTOR_BASE,
  SUMI_WEDDING_CONFIG,
  type SumiGalleryPlate,
  type SumiGiftAccount,
  type SumiStoryBeat,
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
import { apiFetch, type DynamicInvitationOverride } from "@/lib/api";
import {
  formatDisplayDate,
  formatTimeRange,
  resolveEventIsoTimestamp,
} from "@/lib/invitation-helpers";
import {
  EventCalendarButtons,
  LiveStreamPanel,
} from "@/components/EventExtras";
import { useVisualEdit, VisualEditTrigger } from "@/components/VisualEditContext";
import type { GuestMessage } from "@/templates/royal-heirloom/lib/types";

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

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"] as const;
const MOTIF_CYCLE = ["blossom", "cranes", "pavilion", "lanterns"] as const;
const PANEL_STYLES = ["deckled", "etched", "wash"] as const;
const GALLERY_LAYOUTS = ["wide", "tall", "standard", "standard", "tall", "wide"] as const;

export function SumiInvitationExperience({
  presetKey,
  override,
  initialMessages,
}: {
  presetKey?: string;
  override?: DynamicInvitationOverride;
  initialMessages?: GuestMessage[];
} = {}) {
  const activePreset = isSumiThemePresetKey(presetKey)
    ? presetKey
    : isSumiThemePresetKey(override?.themePreset)
      ? override.themePreset
      : "vermilion";
  const storyRootRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<SumiCanvasStageHandle | null>(null);
  const musicRef = useRef<SumiMusicHandle | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const mobileProgressBarRef = useRef<HTMLSpanElement | null>(null);

  const urlGuestName = useSyncExternalStore(
    subscribeGuestName,
    getGuestNameSnapshot,
    getGuestNameServerSnapshot
  );
  const guestName = override?.guestName?.trim() || urlGuestName;

  const content = override?.content;
  const coupleContent = content?.couple;
  const akadContent = content?.events?.akad;
  const resepsiContent = content?.events?.resepsi;
  const featureFlags = content?.features;

  const featureMusic = featureFlags?.music ?? true;
  const featureThreeD = featureFlags?.threeD ?? true;
  const featureCountdown = featureFlags?.countdown ?? true;
  const featureGallery = featureFlags?.gallery ?? true;
  const featureGifts = featureFlags?.gifts ?? true;
  const featureRsvp = featureFlags?.rsvp ?? true;
  const featureGuestBook = featureFlags?.guestBook ?? true;

  const groomFirst =
    override?.groomName?.trim() || SUMI_WEDDING_CONFIG.groom.firstName;
  const groomFull =
    override?.groomFullName?.trim() ||
    override?.groomName?.trim() ||
    SUMI_WEDDING_CONFIG.groom.fullName;
  const groomParents =
    coupleContent?.groomFather || coupleContent?.groomMother
      ? [coupleContent.groomFather, coupleContent.groomMother]
          .filter(Boolean)
          .join(" & ")
      : SUMI_WEDDING_CONFIG.groom.parents;
  const groomBirthOrder =
    coupleContent?.groomChildOrder?.trim() ||
    SUMI_WEDDING_CONFIG.groom.birthOrder;
  const groomOrigin =
    coupleContent?.groomOrigin?.trim() || SUMI_WEDDING_CONFIG.groom.origin;
  const groomBio =
    coupleContent?.groomBio?.trim() || SUMI_WEDDING_CONFIG.groom.bio;
  const groomHandle =
    coupleContent?.groomInstagram?.trim() || SUMI_WEDDING_CONFIG.groom.handle;
  const groomPhoto =
    coupleContent?.groomPhoto?.trim() || SUMI_WEDDING_CONFIG.groom.photo;

  const brideFirst =
    override?.brideName?.trim() || SUMI_WEDDING_CONFIG.bride.firstName;
  const brideFull =
    override?.brideFullName?.trim() ||
    override?.brideName?.trim() ||
    SUMI_WEDDING_CONFIG.bride.fullName;
  const brideParents =
    coupleContent?.brideFather || coupleContent?.brideMother
      ? [coupleContent.brideFather, coupleContent.brideMother]
          .filter(Boolean)
          .join(" & ")
      : SUMI_WEDDING_CONFIG.bride.parents;
  const brideBirthOrder =
    coupleContent?.brideChildOrder?.trim() ||
    SUMI_WEDDING_CONFIG.bride.birthOrder;
  const brideOrigin =
    coupleContent?.brideOrigin?.trim() || SUMI_WEDDING_CONFIG.bride.origin;
  const brideBio =
    coupleContent?.brideBio?.trim() || SUMI_WEDDING_CONFIG.bride.bio;
  const brideHandle =
    coupleContent?.brideInstagram?.trim() || SUMI_WEDDING_CONFIG.bride.handle;
  const bridePhoto =
    coupleContent?.bridePhoto?.trim() || SUMI_WEDDING_CONFIG.bride.photo;

  const coverPhotoSrc =
    coupleContent?.coverPhoto?.trim() || SUMI_WEDDING_CONFIG.coverPhoto.src;

  const coupleShort =
    override?.groomName || override?.brideName
      ? `${groomFirst} & ${brideFirst}`
      : SUMI_WEDDING_CONFIG.coupleShort;

  const akadDateRaw =
    akadContent?.date?.trim() || override?.eventDate?.trim() || "";
  const dateDisplay = formatDisplayDate(
    akadDateRaw,
    SUMI_WEDDING_CONFIG.dateDisplay
  );
  const akadTimeDisplay = formatTimeRange(
    akadContent?.startTime?.trim() || override?.eventTime?.trim(),
    akadContent?.endTime?.trim(),
    SUMI_WEDDING_CONFIG.events.akad.time
  );
  const akadVenueDisplay =
    akadContent?.venue?.trim() ||
    override?.location?.trim() ||
    SUMI_WEDDING_CONFIG.events.akad.venue;
  const akadAddressDisplay =
    akadContent?.address?.trim() ||
    override?.location?.trim() ||
    SUMI_WEDDING_CONFIG.events.akad.address;
  const akadMapsDisplay =
    akadContent?.mapsUrl?.trim() ||
    override?.mapsUrl?.trim() ||
    SUMI_WEDDING_CONFIG.events.akad.mapsUrl;
  const akadDressCodeDisplay =
    akadContent?.dressCode?.trim() || SUMI_WEDDING_CONFIG.events.akad.dressCode;

  const resepsiDateRaw = resepsiContent?.date?.trim() || akadDateRaw;
  const resepsiDateDisplay = formatDisplayDate(
    resepsiDateRaw,
    SUMI_WEDDING_CONFIG.events.reception.date
  );
  const resepsiTimeDisplay = formatTimeRange(
    resepsiContent?.startTime?.trim() || override?.eventTime?.trim(),
    resepsiContent?.endTime?.trim(),
    SUMI_WEDDING_CONFIG.events.reception.time
  );
  const resepsiVenueDisplay =
    resepsiContent?.venue?.trim() ||
    override?.location?.trim() ||
    SUMI_WEDDING_CONFIG.events.reception.venue;
  const resepsiAddressDisplay =
    resepsiContent?.address?.trim() ||
    override?.location?.trim() ||
    SUMI_WEDDING_CONFIG.events.reception.address;
  const resepsiMapsDisplay =
    resepsiContent?.mapsUrl?.trim() ||
    override?.mapsUrl?.trim() ||
    SUMI_WEDDING_CONFIG.events.reception.mapsUrl;
  const resepsiDressCodeDisplay =
    resepsiContent?.dressCode?.trim() ||
    SUMI_WEDDING_CONFIG.events.reception.dressCode;

  const locationDisplay =
    akadContent?.venue?.trim() ||
    override?.location?.trim() ||
    SUMI_WEDDING_CONFIG.locationShort;
  const musicSrcDisplay =
    override?.musicUrl?.trim() || SUMI_WEDDING_CONFIG.music.src;
  const hashtagDisplay =
    override?.hashtag?.trim() || SUMI_WEDDING_CONFIG.hashtag;
  const countdownTargetIso = resolveEventIsoTimestamp(
    akadDateRaw,
    akadContent?.startTime?.trim() || override?.eventTime?.trim(),
    SUMI_WEDDING_CONFIG.weddingDateISO
  );

  const openingVerse =
    content?.quotes && content.quotes.length > 0 && content.quotes[0].text
      ? {
          eyebrow: SUMI_WEDDING_CONFIG.openingVerse.eyebrow,
          quote: content.quotes[0].text,
          source: content.quotes[0].source || "",
        }
      : SUMI_WEDDING_CONFIG.openingVerse;

  const storyBeats: readonly SumiStoryBeat[] =
    content?.story && content.story.length > 0
      ? content.story.map((item, idx) => ({
          id: item.id || `beat-${idx + 1}`,
          numeral: ROMAN_NUMERALS[idx] ?? String(idx + 1),
          year: item.phaseLabel || `Babak ${idx + 1}`,
          title: item.title || "Momen Spesial",
          body: item.description || "",
          note: item.note || item.phaseLabel || "",
          photo:
            item.photo?.trim() ||
            SUMI_WEDDING_CONFIG.storyBeats[
              idx % SUMI_WEDDING_CONFIG.storyBeats.length
            ].photo,
          photoAlt: item.title || `Momen kisah ${idx + 1}`,
          fallbackMotif: MOTIF_CYCLE[idx % MOTIF_CYCLE.length],
          align: idx % 2 === 0 ? "left" : "right",
          motion: idx % 2 === 0 ? "slide-left" : "slide-right",
          panelStyle: PANEL_STYLES[idx % PANEL_STYLES.length],
        }))
      : SUMI_WEDDING_CONFIG.storyBeats;

  const galleryPlates: readonly SumiGalleryPlate[] =
    content?.gallery && content.gallery.length > 0
      ? content.gallery.map((item, idx) => ({
          id: `plate-${idx + 1}`,
          plateNumber: `Bingkai ${String(idx + 1).padStart(2, "0")}`,
          title: item.caption || `Momen ${idx + 1}`,
          location: item.location || locationDisplay,
          year: akadDateRaw.slice(0, 4) || "2026",
          caption: item.caption || "",
          photo: item.url,
          photoAlt: item.caption || `Foto galeri ${idx + 1}`,
          layout: GALLERY_LAYOUTS[idx % GALLERY_LAYOUTS.length],
          motif: MOTIF_CYCLE[idx % MOTIF_CYCLE.length],
        }))
      : SUMI_WEDDING_CONFIG.galleryPlates;

  const giftAccounts: readonly SumiGiftAccount[] =
    content?.gifts?.banks && content.gifts.banks.length > 0
      ? content.gifts.banks.map((b, idx) => ({
          id: `bank-${idx + 1}`,
          bank: b.bankName,
          accountNumber: b.accountNumber,
          accountHolder: b.accountHolder,
        }))
      : SUMI_WEDDING_CONFIG.gifts.accounts;
  const giftsIntro =
    content?.gifts?.intro?.trim() || SUMI_WEDDING_CONFIG.gifts.intro;
  const giftQrisUrl = content?.gifts?.qrisUrl?.trim();
  const giftShipping = content?.gifts?.address;
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [calmOverride, setCalmOverride] = useState<boolean | null>(null);
  const calmMotion = calmOverride ?? prefersReducedMotion;

  const { enabled: visualEditEnabled } = useVisualEdit();
  const [gatePhase, setGatePhase] = useState<SumiGatePhase>(
    visualEditEnabled ? "opened" : "sealed"
  );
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
  const [wishes, setWishes] = useState<GuestMessage[]>(
    () => initialMessages ?? []
  );

  // RSVP state
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState("hadir");
  const [rsvpGuests, setRsvpGuests] = useState("1");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpHoneypot, setRsvpHoneypot] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<{
    kind: "idle" | "error" | "success";
    text: string;
  }>({ kind: "idle", text: "" });

  const effectiveMaxPax =
    typeof override?.guestMaxPax === "number" && override.guestMaxPax >= 1
      ? override.guestMaxPax
      : 4;
  const sumiGuestOptions: readonly SumiSelectOption[] =
    effectiveMaxPax <= 4
      ? GUEST_COUNT_OPTIONS.slice(0, effectiveMaxPax)
      : Array.from({ length: effectiveMaxPax }, (_, idx) => ({
          value: String(idx + 1),
          label: `${idx + 1} Tamu`,
          hint: GUEST_COUNT_OPTIONS[idx]?.hint ?? `Reservasi ${idx + 1} tamu`,
        }));
  const clampedRsvpGuests = String(
    Math.min(Math.max(1, Number(rsvpGuests) || 1), effectiveMaxPax)
  );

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
      setCountdown(computeCountdown(countdownTargetIso));
    });
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(countdownTargetIso));
    }, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, [countdownTargetIso]);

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
    const total = galleryPlates.length;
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
  }, [lightboxIndex, galleryPlates.length]);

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
      const response = await apiFetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: override?.invitationId,
          guestCode: override?.guestCode,
          name: trimmedName,
          attendance: rsvpAttendance,
          guests: rsvpAttendance === "hadir" ? Number(clampedRsvpGuests) : 0,
          message: rsvpMessage.trim(),
          website: rsvpHoneypot,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          message?: string;
          error?: string;
        } | null;
        throw new Error(
          data?.message ||
            data?.error ||
            "Maaf, konfirmasi belum dapat disimpan saat ini."
        );
      }

      stageRef.current?.triggerCelebrationChime();
      if (rsvpMessage.trim()) {
        setWishes((prev) => [
          {
            id: `wish-${Date.now()}`,
            invitation_id: override?.invitationId ?? "",
            name: trimmedName,
            message: rsvpMessage.trim(),
            is_visible: true,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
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

  const currentStoryBeat = storyBeats[activeStoryBeat] ?? storyBeats[0];

  const activeLightboxPlate =
    lightboxIndex !== null ? galleryPlates[lightboxIndex] : null;

  return (
    <div className="sumi-shell" data-sumi-preset={activePreset}>
      {gatePhase === "opened" && (
        <a href="#story" className="sumi-skip-link">
          Lewati ke kisah kami
        </a>
      )}

      {featureThreeD && (
        <SumiCanvasStage ref={stageRef} calmMotion={calmMotion} presetKey={activePreset} />
      )}

      {featureMusic && (
        <SumiMusicPlayer
          ref={musicRef}
          src={musicSrcDisplay}
          title={SUMI_WEDDING_CONFIG.music.title}
          onStateChange={handleMusicStateChange}
        />
      )}

      {gatePhase === "opened" && (
        <VisualEditTrigger
          section="music"
          label="Edit Musik"
          className="fixed bottom-5 left-5"
        />
      )}

      <SumiOpeningGate
        phase={gatePhase}
        guestName={guestName}
        groomName={groomFirst}
        brideName={brideFirst}
        dateDisplay={dateDisplay}
        locationDisplay={locationDisplay}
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
                    <span>{groomFirst}</span>
                    <span className="sumi-cover-title__amp" aria-hidden="true">
                      &amp;
                    </span>
                    <span>{brideFirst}</span>
                  </h1>

                  <div className="mb-3">
                    <VisualEditTrigger section="cover" label="Edit Pembuka & Deskripsi" />
                  </div>
                  <p
                    className="sumi-cover-lead"
                    data-reveal="line-rise"
                    style={revealDelayStyle(210)}
                  >
                    {content?.openingDescription?.trim() ||
                      SUMI_WEDDING_CONFIG.coverLead}
                  </p>

                  <div
                    className="sumi-cover-meta"
                    data-reveal="line-rise"
                    style={revealDelayStyle(260)}
                  >
                    <span className="sumi-meta-pill">
                      <Calendar className="sumi-icon-sm" aria-hidden="true" />
                      {dateDisplay}
                    </span>
                    <span className="sumi-meta-pill">
                      <MapPin className="sumi-icon-sm" aria-hidden="true" />
                      {locationDisplay}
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
                    src={coverPhotoSrc}
                    alt={`Potret ${coupleShort}`}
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
                  <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                    <p className="sumi-salam">
                      {content?.openingGreeting?.trim() ||
                        SUMI_WEDDING_CONFIG.salamPembuka}
                    </p>
                    <VisualEditTrigger section="quote" label="Edit Ayat & Kutipan" />
                  </div>
                  <p className="sumi-eyebrow">
                    {openingVerse.eyebrow}
                  </p>
                  <blockquote className="sumi-verse-callout__quote">
                    &ldquo;{openingVerse.quote}&rdquo;
                  </blockquote>
                  <p className="sumi-verse-callout__source">
                    {openingVerse.source}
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="sumi-eyebrow">02 / Perjalanan Cinta</p>
                    <VisualEditTrigger section="story" label="Edit Kisah Cinta" />
                  </div>
                  <h2 className="sumi-section-title">
                    Tiga Babak Menuju Ikatan Suci
                  </h2>
                </div>

                <div className="sumi-scrollytelling">
                  {/* Pinned Sticky Archival Photo Stage (Desktop & Mobile) */}
                  <div className="sumi-sticky-column">
                    <div className="sumi-sticky-stage" aria-live="polite">
                      <div className="sumi-sticky-stage__viewport">
                        {storyBeats.map((beat, idx) => (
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
                          {storyBeats.map((beat, idx) => (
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
                    {storyBeats.map((beat, idx) => {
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
                        src={groomPhoto}
                        alt={`Potret ${groomFull}`}
                        fallbackMotif="pavilion"
                        sizes="(max-width: 860px) 92vw, 460px"
                        objectPosition="center 18%"
                        className="sumi-portrait-photo"
                      />
                      <span className="sumi-portrait-badge" aria-hidden="true">
                        {groomFirst.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="sumi-portrait-card__copy">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="sumi-eyebrow">
                          Mempelai Pria / {groomOrigin}
                        </p>
                        <VisualEditTrigger section="groom" label="Edit Pria" />
                      </div>
                      <h3 className="sumi-portrait-card__name">
                        {groomFull}
                      </h3>
                      <p className="sumi-portrait-card__lineage">
                        {groomBirthOrder}{" "}
                        <strong>{groomParents}</strong>
                      </p>
                      <p className="sumi-portrait-card__bio">
                        {groomBio}
                      </p>
                      <span className="sumi-handle">
                        {groomHandle}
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
                        src={bridePhoto}
                        alt={`Potret ${brideFull}`}
                        fallbackMotif="blossom"
                        sizes="(max-width: 860px) 92vw, 460px"
                        objectPosition="center 18%"
                        className="sumi-portrait-photo"
                      />
                      <span
                        className="sumi-portrait-badge sumi-portrait-badge--vermilion"
                        aria-hidden="true"
                      >
                        {brideFirst.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="sumi-portrait-card__copy">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="sumi-eyebrow">
                          Mempelai Wanita / {brideOrigin}
                        </p>
                        <VisualEditTrigger section="bride" label="Edit Wanita" />
                      </div>
                      <h3 className="sumi-portrait-card__name">
                        {brideFull}
                      </h3>
                      <p className="sumi-portrait-card__lineage">
                        {brideBirthOrder}{" "}
                        <strong>{brideParents}</strong>
                      </p>
                      <p className="sumi-portrait-card__bio">
                        {brideBio}
                      </p>
                      <span className="sumi-handle">
                        {brideHandle}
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
                      <VisualEditTrigger section="akad" label="Edit Akad" />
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
                        <dd>{dateDisplay}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <Clock className="sumi-icon-sm" aria-hidden="true" />
                          Waktu
                        </dt>
                        <dd>{akadTimeDisplay}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <MapPin className="sumi-icon-sm" aria-hidden="true" />
                          Lokasi
                        </dt>
                        <dd>
                          <strong>{akadVenueDisplay}</strong>
                          <span>{akadAddressDisplay}</span>
                        </dd>
                      </div>
                    </dl>
                    <p className="sumi-event-card__dress">
                      Busana: {akadDressCodeDisplay}
                    </p>
                    <a
                      href={akadMapsDisplay}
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
                    <EventCalendarButtons
                      variant="sumi"
                      filename="akad-nikah.ics"
                      event={{
                        title: `Akad Nikah — ${groomFirst} & ${brideFirst}`,
                        date: akadDateRaw,
                        startTime:
                          akadContent?.startTime?.trim() ||
                          override?.eventTime?.trim(),
                        endTime: akadContent?.endTime?.trim(),
                        location: [akadVenueDisplay, akadAddressDisplay]
                          .filter(Boolean)
                          .join(", "),
                        fallbackIso: SUMI_WEDDING_CONFIG.weddingDateISO,
                      }}
                    />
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
                      <VisualEditTrigger section="resepsi" label="Edit Resepsi" />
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
                        <dd>{resepsiDateDisplay}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <Clock className="sumi-icon-sm" aria-hidden="true" />
                          Waktu
                        </dt>
                        <dd>{resepsiTimeDisplay}</dd>
                      </div>
                      <div className="sumi-event-detail">
                        <dt>
                          <MapPin className="sumi-icon-sm" aria-hidden="true" />
                          Lokasi
                        </dt>
                        <dd>
                          <strong>{resepsiVenueDisplay}</strong>
                          <span>{resepsiAddressDisplay}</span>
                        </dd>
                      </div>
                    </dl>
                    <p className="sumi-event-card__dress sumi-event-card__dress--dark">
                      Busana: {resepsiDressCodeDisplay}
                    </p>
                    <a
                      href={resepsiMapsDisplay}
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
                    <EventCalendarButtons
                      variant="sumi-dark"
                      filename="resepsi.ics"
                      event={{
                        title: `Resepsi — ${groomFirst} & ${brideFirst}`,
                        date: resepsiDateRaw,
                        startTime:
                          resepsiContent?.startTime?.trim() ||
                          override?.eventTime?.trim(),
                        endTime: resepsiContent?.endTime?.trim(),
                        location: [resepsiVenueDisplay, resepsiAddressDisplay]
                          .filter(Boolean)
                          .join(", "),
                        fallbackIso: SUMI_WEDDING_CONFIG.weddingDateISO,
                      }}
                    />
                  </article>
                </div>

                <div className="mt-6">
                  <div className="mb-2 flex justify-end">
                    <VisualEditTrigger section="livestream" label="Edit Live Stream" />
                  </div>
                  <LiveStreamPanel
                    variant="sumi"
                    liveStream={content?.liveStream}
                    coupleNames={`${groomFirst} & ${brideFirst}`}
                  />
                </div>
              </div>
            </section>

            {/* 05. HITUNG MUNDUR & GEMA DOA INTERAKTIF */}
            {featureCountdown && (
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
            )}

            <div className="sumi-chapter-break" aria-hidden="true">
              <span
                className="sumi-chapter-break__rule"
                data-reveal="rule-draw"
              />
            </div>

            {/* 06. ALBUM FOTO */}
            {featureGallery && (
            <section id="gallery" className="sumi-section">
              <div className="sumi-container">
                <div
                  className="sumi-section-head sumi-section-head--row"
                  data-reveal="line-rise"
                >
                  <div>
                    <p className="sumi-eyebrow">06 / Album Momen</p>
                    <h2 className="sumi-section-title">
                      Bingkai Menjelang Hari Akad
                    </h2>
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <VisualEditTrigger section="gallery" label="Edit Galeri Foto" />
                    <p className="sumi-section-sub">
                      Ketuk salah satu bingkai untuk melihat potret ukuran penuh.
                    </p>
                  </div>
                </div>

                <div className="sumi-album-grid">
                  {galleryPlates.map((plate, index) => (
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
            )}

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
                  {featureGifts && (
                  <div className="sumi-gift-column" data-reveal="split-left">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="sumi-eyebrow">07 / Tanda Kasih &amp; Ucapan</p>
                      <VisualEditTrigger section="gifts" label="Edit Amplop & Kado" />
                    </div>
                    <h2 className="sumi-section-title">
                      Doa Restu &amp; Kehadiran Anda
                    </h2>
                    <p className="sumi-gift-intro">
                      {giftsIntro}
                    </p>

                    <div className="sumi-gift-list">
                      {giftAccounts.map(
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
                      {giftQrisUrl && (
                        <div className="sumi-gift-card">
                          <div className="sumi-gift-card__head">
                            <Gift className="sumi-icon-sm" aria-hidden="true" />
                            <span className="sumi-gift-card__bank">QRIS Amplop Digital</span>
                          </div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={giftQrisUrl}
                            alt="QRIS Amplop Digital"
                            className="mt-2 h-40 w-40 rounded-lg border border-stone-200 bg-white object-contain p-2"
                          />
                        </div>
                      )}
                      {giftShipping?.address && (
                        <div className="sumi-gift-card">
                          <div className="sumi-gift-card__head">
                            <Gift className="sumi-icon-sm" aria-hidden="true" />
                            <span className="sumi-gift-card__bank">
                              {giftShipping.label || "Kirim Kado"}
                            </span>
                          </div>
                          <p className="sumi-gift-card__holder">{giftShipping.address}</p>
                          {giftShipping.phone && (
                            <p className="sumi-gift-card__holder">{giftShipping.phone}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {featureRsvp && (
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

                    <input
                      type="text"
                      name="website"
                      value={rsvpHoneypot}
                      onChange={(event) => setRsvpHoneypot(event.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "-9999px",
                        width: "1px",
                        height: "1px",
                        opacity: 0,
                        pointerEvents: "none",
                      }}
                    />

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
                      <div>
                        <SumiDropdown
                          id="sumi-rsvp-guests"
                          label="Jumlah Tamu"
                          value={clampedRsvpGuests}
                          options={sumiGuestOptions}
                          onChange={setRsvpGuests}
                        />
                        {typeof override?.guestMaxPax === "number" &&
                          override.guestMaxPax >= 1 && (
                            <p className="mt-1.5 text-xs opacity-75">
                              Kuota maksimal {override.guestMaxPax} tamu untuk undangan ini.
                            </p>
                          )}
                      </div>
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
                        placeholder={`Tuliskan doa keberkahan untuk ${coupleShort}...`}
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
                  )}
                </div>

                {featureGuestBook && wishes.length > 0 && (
                  <div className="mt-10 space-y-4 border-t border-black/10 pt-8">
                    <p className="sumi-eyebrow">
                      Ucapan &amp; Doa Tamu ({wishes.length})
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {wishes.map((wish) => (
                        <article key={wish.id} className="sumi-gift-card">
                          <div className="sumi-gift-card__head">
                            <Heart className="sumi-icon-sm" aria-hidden="true" />
                            <span className="sumi-gift-card__bank">
                              {wish.name}
                            </span>
                          </div>
                          <p className="sumi-gift-card__holder">
                            {wish.message}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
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
                <div className="mb-4 flex justify-center">
                  <VisualEditTrigger section="footer" label="Edit Penutup & Hashtag" />
                </div>
                <p className="sumi-footer__couple">
                  {coupleShort}
                </p>
                <p className="sumi-footer__meta">
                  {dateDisplay} / {hashtagDisplay}
                </p>
                <button
                  type="button"
                  className="sumi-footer__top"
                  onClick={() => handleJumpToChapter("cover")}
                >
                  Kembali ke Halaman Awal
                </button>
                {(!(
                  override?.planTier === "platinum" &&
                  content?.branding?.hidePoweredBy
                ) ||
                  content?.branding?.customFooterCredit?.trim()) && (
                  <p className="mt-6 text-[11px] tracking-wider opacity-60">
                    {override?.planTier === "platinum" &&
                    content?.branding?.hidePoweredBy
                      ? content?.branding?.customFooterCredit?.trim()
                      : "Powered by Flower Garden"}
                  </p>
                )}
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
                    (lightboxIndex - 1 + galleryPlates.length) %
                      galleryPlates.length
                  )
                }
              >
                <ChevronLeft className="sumi-icon" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="sumi-lightbox__counter">
                {lightboxIndex + 1} / {galleryPlates.length}
              </span>
              <button
                type="button"
                className="sumi-btn"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex + 1) % galleryPlates.length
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
