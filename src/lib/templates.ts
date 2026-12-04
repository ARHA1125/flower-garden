export interface ThemeItem {
  id: string;
  slug: string; // Digunakan untuk URL preview: /preview/tema-1
  title: string;
  previewImage: string;
  demoUrl?: string;
  available: boolean;
}

export const WHATSAPP_NUMBER = '6282334354865';

export const THEMES: ThemeItem[] = [
  {
    id: 'tema-1',
    slug: 'tema-1',
    title: 'Royal Heirloom 3D (Premium)',
    previewImage: '/images/template1.png',
    demoUrl: '/templates/royal-heirloom',
    available: true,
  },
  {
    id: 'tema-2',
    slug: 'tema-2',
    title: 'Tema 2',
    previewImage: '/images/tema-2.jpg',
    available: false,
  },
  {
    id: 'tema-3',
    slug: 'tema-3',
    title: 'Tema 3',
    previewImage: '/images/tema-3.jpg',
    available: true,
  },
  {
    id: 'tema-4',
    slug: 'tema-4',
    title: 'Tema 4',
    previewImage: '/images/tema-4.jpg',
    available: true,
  },
];

// Helper untuk membuat link WhatsApp otomatis per tema
export function getOrderWhatsAppUrl(themeTitle: string) {
  const message = `Halo Admin Flower Garden, saya tertarik memesan undangan digital *${themeTitle}*. Boleh minta info detailnya?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}