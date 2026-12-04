export type StoryStationKey =
  | "opening"
  | "verse"
  | "couple"
  | "events"
  | "countdown"
  | "gallery"
  | "gift"
  | "rsvp"
  | "guestbook";

export interface StoryChapter {
  id: StoryStationKey;
  number: string;
  title: string;
  subtitle: string;
}

export interface ChapterScrollAnchor {
  id: StoryStationKey;
  anchorP: number;
  startP: number;
  endP: number;
}

export interface StoryScrollState {
  globalProgress: number;
  smoothProgress: number;
  activeIndex: number;
  activeId: StoryStationKey;
  chapterProgress: number;
  velocity: number;
  reducedMotion: boolean;
  chapterAnchors: ChapterScrollAnchor[];
}

/**
 * Mutable scroll state updated by a single rAF scroll tracker
 * and read directly inside Three.js at 60fps without React re-renders.
 */
export const storyScrollState: StoryScrollState = {
  globalProgress: 0,
  smoothProgress: 0,
  activeIndex: 0,
  activeId: "opening",
  chapterProgress: 0,
  velocity: 0,
  reducedMotion: false,
  chapterAnchors: [],
};

export interface LiveThemePalette {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  bg: string;
  bgAlt: string;
  particle: string;
}

export function readLiveThemePalette(): LiveThemePalette {
  if (typeof window === "undefined") {
    return {
      primary: "#B8860B",
      primaryLight: "#D4A843",
      primaryDark: "#8B6914",
      secondary: "#7C8C6E",
      bg: "#FEFCF6",
      bgAlt: "#FAF3E0",
      particle: "#D4A843",
    };
  }

  const rootEl =
    document.querySelector<HTMLElement>(".template-royal-heirloom") ??
    document.documentElement;
  const styles = getComputedStyle(rootEl);
  const read = (prop: string, fallback: string) =>
    styles.getPropertyValue(prop).trim() || fallback;

  return {
    primary: read("--primary", "#B8860B"),
    primaryLight: read("--primary-light", "#D4A843"),
    primaryDark: read("--primary-dark", "#8B6914"),
    secondary: read("--secondary", "#7C8C6E"),
    bg: read("--bg", "#FEFCF6"),
    bgAlt: read("--bg-alt", "#FAF3E0"),
    particle: read("--particle", "#D4A843"),
  };
}

export interface ChapterFeatureFlags {
  hasQuotes: boolean;
  hasCountdown: boolean;
  hasGallery: boolean;
  hasGifts: boolean;
  hasRsvp: boolean;
  hasGuestBook: boolean;
}

export function buildStoryChapters(flags: ChapterFeatureFlags): StoryChapter[] {
  const list: Omit<StoryChapter, "number">[] = [
    { id: "opening", title: "Pembukaan", subtitle: "Undangan Pernikahan" },
  ];

  if (flags.hasQuotes) {
    list.push({ id: "verse", title: "Ayat & Doa", subtitle: "Tanda Kebesaran" });
  }

  list.push(
    { id: "couple", title: "Mempelai", subtitle: "Dua Jiwa Bertemu" },
    { id: "events", title: "Waktu & Tempat", subtitle: "Akad & Resepsi" }
  );

  if (flags.hasCountdown) {
    list.push({ id: "countdown", title: "Menuju Hari", subtitle: "Hitung Mundur" });
  }
  if (flags.hasGallery) {
    list.push({ id: "gallery", title: "Galeri", subtitle: "Rekam Jejak" });
  }
  if (flags.hasGifts) {
    list.push({ id: "gift", title: "Tanda Kasih", subtitle: "Amplop Digital" });
  }
  if (flags.hasRsvp) {
    list.push({ id: "rsvp", title: "Kehadiran", subtitle: "Konfirmasi Tamu" });
  }
  if (flags.hasGuestBook) {
    list.push({ id: "guestbook", title: "Ucapan", subtitle: "Doa Restu" });
  }

  return list.map((item, index) => ({
    ...item,
    number: String(index + 1).padStart(2, "0"),
  }));
}
