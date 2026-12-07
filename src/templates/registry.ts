export type TemplateSlug = "royal-heirloom" | "sumi-vows" | "polaroid-doodle";

export interface TemplateCatalogEntry {
  slug: TemplateSlug;
  name: string;
  shortName: string;
  tier: "standard" | "premium";
  route: string;
  previewImage: string;
  tagline: string;
  highlights: readonly string[];
  presets: readonly string[];
}

export const TEMPLATE_REGISTRY: readonly TemplateCatalogEntry[] = [
  {
    slug: "royal-heirloom",
    name: "Royal Heirloom 3D",
    shortName: "Royal Heirloom",
    tier: "premium",
    route: "/templates/royal-heirloom",
    previewImage: "/images/template1.svg",
    tagline:
      "3D opening envelope, sculpted MatCap rings & lantern scenes, and multi-chapter storybook scroll.",
    highlights: ["Amplop 3D Interaktif", "8 Preset Warna", "Buku Tamu & RSVP"],
    presets: [
      "gold",
      "rose",
      "navy",
      "forest",
      "lavender",
      "monochrome",
      "rustic",
      "blush",
    ],
  },
  {
    slug: "sumi-vows",
    name: "Sumi Vows 3D (Islami Modern)",
    shortName: "Sumi Vows",
    tier: "premium",
    route: "/templates/sumi-vows",
    previewImage: "/images/template2.svg",
    tagline:
      "Undangan pernikahan digital 3D bergaya lukis tinta sumi-e & ukiran modern bernuansa Islami dengan scrollytelling interaktif.",
    highlights: ["Kanvas Sumi-e 3D", "Scrollytelling Babak", "Gema Doa & RSVP"],
    presets: ["vermilion", "indigo-ink", "gold-sumi", "moss"],
  },
  {
    slug: "polaroid-doodle",
    name: "Polaroid Doodle 3D (Korean Minimalist)",
    shortName: "Polaroid Doodle",
    tier: "premium",
    route: "/templates/polaroid-doodle",
    previewImage: "/images/template3.svg",
    tagline:
      "Undangan pernikahan 3D bergaya ilustrasi doodle minimalis & scrapbook Polaroid bernuansa Islami modern dengan latar arsiran pensil GLSL.",
    highlights: ["Deck Polaroid 3D", "Kalender & Tiket Acara", "Papan Catatan Doa"],
    presets: ["sage", "butter", "dusty-rose", "sky"],
  },
] as const;

export function getTemplateEntry(slug?: string | null): TemplateCatalogEntry {
  return (
    TEMPLATE_REGISTRY.find((tpl) => tpl.slug === slug) ?? TEMPLATE_REGISTRY[0]
  );
}
