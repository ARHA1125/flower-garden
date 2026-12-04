export const TEMPLATE_ASSET_BASE = "/templates/royal-heirloom/assets";
export const TEMPLATE_IMAGE_BASE = "/templates/royal-heirloom/images";

export const themePresets = {
  gold: {
    name: "Gold Classic",
    primary: "#B8860B",
    primaryLight: "#D4A843",
    primaryDark: "#8B6914",
    secondary: "#7C8C6E",
    secondaryLight: "#9AAB8C",
    background: "#FEFCF6",
    backgroundAlt: "#FAF3E0",
    backgroundDark: "#F0E6CC",
    text: "#2C2C2C",
    textLight: "#666666",
    coverBg: "#0a0a0a",
    coverBgMid: "#1a1a1a",
    coverText: "#FFFFFF",
    particle: "#D4A843",
  },
  rose: {
    name: "Rose Garden",
    primary: "#B76E79",
    primaryLight: "#D4919A",
    primaryDark: "#8B4A52",
    secondary: "#9AACB8",
    secondaryLight: "#B8C8D4",
    background: "#FFF9F9",
    backgroundAlt: "#FFF0F0",
    backgroundDark: "#FFE4E4",
    text: "#3D2B2B",
    textLight: "#6B5555",
    coverBg: "#1a0f0f",
    coverBgMid: "#2a1515",
    coverText: "#FFFFFF",
    particle: "#D4919A",
  },
  navy: {
    name: "Navy Elegance",
    primary: "#C9A96E",
    primaryLight: "#DFC494",
    primaryDark: "#A68B4B",
    secondary: "#8B9EB0",
    secondaryLight: "#A8B8C8",
    background: "#F8F9FC",
    backgroundAlt: "#EEF1F7",
    backgroundDark: "#DDE3EE",
    text: "#1B2A4A",
    textLight: "#4A5568",
    coverBg: "#0A1628",
    coverBgMid: "#152238",
    coverText: "#FFFFFF",
    particle: "#C9A96E",
  },
  forest: {
    name: "Forest Romance",
    primary: "#6B7F5E",
    primaryLight: "#8DA07E",
    primaryDark: "#4E6043",
    secondary: "#B8A98C",
    secondaryLight: "#D4C8AE",
    background: "#FAFAF5",
    backgroundAlt: "#F0F0E6",
    backgroundDark: "#E4E4D4",
    text: "#2C3325",
    textLight: "#5A6350",
    coverBg: "#0A0F08",
    coverBgMid: "#1A2215",
    coverText: "#FFFFFF",
    particle: "#8DA07E",
  },
  lavender: {
    name: "Lavender Dream",
    primary: "#8B7EC8",
    primaryLight: "#A99ADA",
    primaryDark: "#6B5EA8",
    secondary: "#C4A882",
    secondaryLight: "#D8C4A2",
    background: "#FAFAFF",
    backgroundAlt: "#F2F0FF",
    backgroundDark: "#E6E2F8",
    text: "#2D2840",
    textLight: "#5A5470",
    coverBg: "#0E0A1A",
    coverBgMid: "#1A1428",
    coverText: "#FFFFFF",
    particle: "#A99ADA",
  },
  monochrome: {
    name: "Monochrome",
    primary: "#888888",
    primaryLight: "#AAAAAA",
    primaryDark: "#555555",
    secondary: "#666666",
    secondaryLight: "#999999",
    background: "#FFFFFF",
    backgroundAlt: "#F5F5F5",
    backgroundDark: "#E8E8E8",
    text: "#1A1A1A",
    textLight: "#555555",
    coverBg: "#000000",
    coverBgMid: "#111111",
    coverText: "#FFFFFF",
    particle: "#AAAAAA",
  },
  rustic: {
    name: "Rustic Brown",
    primary: "#8B6F47",
    primaryLight: "#B08E60",
    primaryDark: "#6B5030",
    secondary: "#A4916A",
    secondaryLight: "#C4B490",
    background: "#FDF8F0",
    backgroundAlt: "#F5EDE0",
    backgroundDark: "#EAE0D0",
    text: "#3D2E1E",
    textLight: "#6B5840",
    coverBg: "#0F0A05",
    coverBgMid: "#1F1510",
    coverText: "#FFFFFF",
    particle: "#B08E60",
  },
  blush: {
    name: "Blush Peach",
    primary: "#D4836B",
    primaryLight: "#E8A48F",
    primaryDark: "#B06048",
    secondary: "#8AAFB0",
    secondaryLight: "#A8CDD0",
    background: "#FFFBF8",
    backgroundAlt: "#FFF0EA",
    backgroundDark: "#FFE4DA",
    text: "#3D2A22",
    textLight: "#6B5045",
    coverBg: "#150A05",
    coverBgMid: "#251510",
    coverText: "#FFFFFF",
    particle: "#E8A48F",
  },
} as const;

export type ThemePresetKey = keyof typeof themePresets;

export function isThemePresetKey(value: string | null | undefined): value is ThemePresetKey {
  return Boolean(value && value in themePresets);
}

export const config = {
  themePreset: "gold" as ThemePresetKey | null,

  customTheme: {
    name: "Custom",
    primary: "#B8860B",
    primaryLight: "#D4A843",
    primaryDark: "#8B6914",
    secondary: "#7C8C6E",
    secondaryLight: "#9AAB8C",
    background: "#FEFCF6",
    backgroundAlt: "#FAF3E0",
    backgroundDark: "#F0E6CC",
    text: "#2C2C2C",
    textLight: "#666666",
    coverBg: "#0a0a0a",
    coverBgMid: "#1a1a1a",
    coverText: "#FFFFFF",
    particle: "#D4A843",
  },

  groom: {
    name: "Ahmad Wahyu",
    fullName: "Ahmad Wahyu Pratama",
    father: "Bapak Surya Pratama",
    mother: "Ibu Dewi Lestari",
    childOrder: "Putra pertama",
    photo: `${TEMPLATE_IMAGE_BASE}/l3oaT.webp`,
    instagram: "@wahyupratama",
  },
  bride: {
    name: "Siti Aisyah",
    fullName: "Siti Aisyah Putri",
    father: "Bapak Muhammad Hasan",
    mother: "Ibu Fatimah Zahra",
    childOrder: "Putri kedua",
    photo: `${TEMPLATE_IMAGE_BASE}/eS8Ib.webp`,
    instagram: "@aisyahputri",
  },

  akad: {
    date: "2026-06-15",
    time: "08:00",
    endTime: "09:30",
    venue: "Masjid Agung Al-Azhar",
    address:
      "Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan, DKI Jakarta 12110",
    mapsUrl: "https://goo.gl/maps/example",
    mapsEmbed:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.0!2d106.8!3d-6.2!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1",
  },
  resepsi: {
    date: "2026-06-15",
    time: "11:00",
    endTime: "14:00",
    venue: "Balai Kartini",
    address:
      "Jl. Gatot Subroto Kav. 37, Kuningan, Jakarta Selatan, DKI Jakarta 12950",
    mapsUrl: "https://goo.gl/maps/example2",
    dressCode: "Formal: Sage Green & Gold",
  },

  quotes: [
    {
      text: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.",
      source: "QS. Ar-Rum: 21",
    },
  ],

  music: {
    src: "https://www.youtube.com/watch?v=OVlxbGND20A",
    title: "Made For Me - JVKE & ZVC",
  },

  gallery: [
    { src: `${TEMPLATE_IMAGE_BASE}/r2k2ze.webp`, alt: "Prewedding Senja" },
    { src: `${TEMPLATE_IMAGE_BASE}/F9OAFG.webp`, alt: "Taman Bunga" },
    { src: `${TEMPLATE_IMAGE_BASE}/jKXk7.webp`, alt: "Langkah Bersama" },
    { src: `${TEMPLATE_IMAGE_BASE}/YX8Ct.webp`, alt: "Tepi Pantai" },
    { src: `${TEMPLATE_IMAGE_BASE}/f2xqUk.webp`, alt: "Siluet Kasih" },
    { src: `${TEMPLATE_IMAGE_BASE}/sfC2J.webp`, alt: "Senyum Bahagia" },
  ],

  gifts: [
    {
      type: "bank",
      bankName: "Bank Central Asia (BCA)",
      accountNumber: "1234567890",
      accountHolder: "Ahmad Wahyu Pratama",
    },
    {
      type: "bank",
      bankName: "Bank Mandiri",
      accountNumber: "0987654321",
      accountHolder: "Siti Aisyah Putri",
    },
    {
      type: "address",
      label: "Kirim Hadiah",
      address:
        "Jl. Mawar No. 10, RT 05/RW 03, Kelurahan Menteng, Jakarta Pusat 10310",
      phone: "0812-3456-7890",
    },
  ],

  hashtag: "#WahyuAisyah2026",
  footerText: "With Love, Wahyu & Aisyah",

  features: {
    music: true,
    particles: true,
    threeD: true,
    rsvp: true,
    gifts: true,
    gallery: true,
    countdown: true,
    guestMessages: true,
  },
};

export interface ThemeColors {
  name: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  background: string;
  backgroundAlt: string;
  backgroundDark: string;
  text: string;
  textLight: string;
  coverBg: string;
  coverBgMid: string;
  coverText: string;
  particle: string;
}

export function getTheme(presetOverride?: string | null): ThemeColors {
  if (isThemePresetKey(presetOverride)) {
    return { ...themePresets[presetOverride] };
  }
  if (config.themePreset && themePresets[config.themePreset]) {
    return { ...themePresets[config.themePreset] };
  }
  return { ...config.customTheme };
}
