export interface TemplateCatalogEntry {
  slug: string;
  name: string;
  tier: "standard" | "premium";
  route: string;
  tagline: string;
  presets: readonly string[];
}

export const TEMPLATE_REGISTRY: readonly TemplateCatalogEntry[] = [
  {
    slug: "royal-heirloom",
    name: "Royal Heirloom 3D",
    tier: "premium",
    route: "/templates/royal-heirloom",
    tagline:
      "3D opening envelope, sculpted MatCap rings & lantern scenes, and multi-chapter storybook scroll.",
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
    tier: "premium",
    route: "/templates/sumi-vows",
    tagline:
      "Undangan pernikahan digital 3D bergaya lukis tinta sumi-e & ukiran modern bernuansa Islami dengan scrollytelling interaktif.",
    presets: ["vermilion"],
  },
  {
    slug: "polaroid-doodle",
    name: "Polaroid Doodle 3D (Korean Minimalist)",
    tier: "premium",
    route: "/templates/polaroid-doodle",
    tagline:
      "Undangan pernikahan 3D bergaya ilustrasi doodle minimalis & scrapbook Polaroid bernuansa Islami modern dengan latar arsiran pensil GLSL.",
    presets: ["sage"],
  },
] as const;
