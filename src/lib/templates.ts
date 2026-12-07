import { TEMPLATE_REGISTRY, type TemplateSlug } from "@/templates/registry";

export interface ThemeItem {
  id: TemplateSlug;
  slug: TemplateSlug;
  title: string;
  tagline: string;
  previewImage: string;
  demoUrl: string;
  presets: readonly string[];
  highlights: readonly string[];
  available: boolean;
}

export const WHATSAPP_NUMBER = "6282334354865";

export const THEMES: ThemeItem[] = TEMPLATE_REGISTRY.map((tpl) => ({
  id: tpl.slug,
  slug: tpl.slug,
  title: tpl.name,
  tagline: tpl.tagline,
  previewImage: tpl.previewImage,
  demoUrl: tpl.route,
  presets: tpl.presets,
  highlights: tpl.highlights,
  available: true,
}));

export function getOrderWhatsAppUrl(themeTitle: string) {
  const message = `Halo Admin Flower Garden, saya tertarik memesan undangan digital *${themeTitle}*. Boleh minta info detailnya?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
