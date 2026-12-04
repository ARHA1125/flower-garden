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
] as const;
