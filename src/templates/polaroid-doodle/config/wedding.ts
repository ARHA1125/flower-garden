export type PolaroidThemePresetKey = "sage" | "butter" | "dusty-rose" | "sky";

export const POLAROID_THEME_PRESETS: Record<
  PolaroidThemePresetKey,
  {
    label: string;
    cottonBase: string;
    washA: string;
    washB: string;
    washC: string;
    washD: string;
    gridInk: string;
    dustA: string;
    dustB: string;
    dustC: string;
  }
> = {
  sage: {
    label: "Botanical Sage",
    cottonBase: "#FDFBF7",
    washA: "#DCE7F5",
    washB: "#F6E5B2",
    washC: "#F4DCD8",
    washD: "#DDE8DF",
    gridInk: "#8BAAD4",
    dustA: "#8BAAD4",
    dustB: "#D67B73",
    dustC: "#6F8E78",
  },
  butter: {
    label: "Warm Buttercream",
    cottonBase: "#FEFCF5",
    washA: "#F5E6BF",
    washB: "#F7DE9C",
    washC: "#F5DFCE",
    washD: "#EDE4CC",
    gridInk: "#B59D6B",
    dustA: "#C7A049",
    dustB: "#CF7B50",
    dustC: "#8A6421",
  },
  "dusty-rose": {
    label: "Sakura Dusty Rose",
    cottonBase: "#FDF9F9",
    washA: "#F7D6DC",
    washB: "#F6E4D6",
    washC: "#EBDFEA",
    washD: "#F3DDE0",
    gridInk: "#B58FA8",
    dustA: "#B58FA8",
    dustB: "#CF7286",
    dustC: "#914756",
  },
  sky: {
    label: "Periwinkle Sky",
    cottonBase: "#FAFCFF",
    washA: "#D5E4F7",
    washB: "#E7EEF8",
    washC: "#E4E8F5",
    washD: "#DCE8F7",
    gridInk: "#7B9EC9",
    dustA: "#7B9EC9",
    dustB: "#6E94C4",
    dustC: "#375E8A",
  },
};

export function isPolaroidThemePresetKey(
  value?: string | null
): value is PolaroidThemePresetKey {
  return Boolean(value && value in POLAROID_THEME_PRESETS);
}

export interface ScrapbookTabItem {
  id: string;
  label: string;
}

export interface TimelineMemory {
  id: string;
  step: string;
  dateLabel: string;
  title: string;
  body: string;
  handwrittenNote: string;
  photo: string;
  photoAlt: string;
  objectPosition: string;
  tilt: number;
  noteColor: "butter" | "sky" | "blush";
}

export interface PolaroidDeckPhoto {
  id: string;
  frameCode: string;
  title: string;
  handwrittenCaption: string;
  location: string;
  photo: string;
  photoAlt: string;
  objectPosition: string;
  tilt: number;
}

export interface StickyWish {
  id: string;
  name: string;
  attendance: "hadir" | "tidak";
  message: string;
  tone: "butter" | "sky" | "blush" | "sage";
  tilt: number;
}

export const PD_ASSET_BASE = "/templates/polaroid-doodle";

export const SCRAPBOOK_TABS: readonly ScrapbookTabItem[] = [
  { id: "cover", label: "Sampul" },
  { id: "story", label: "Kisah" },
  { id: "events", label: "Acara" },
  { id: "gallery", label: "Galeri" },
  { id: "rsvp", label: "Ucapan" },
];

// November 2026 starts on Sunday (0 = Min, 6 = Sab). 30 days total, Wedding = 28 (Sabtu).
export const NOVEMBER_2026_DAYS: readonly (number | null)[] = [
  1, 2, 3, 4, 5, 6, 7,
  8, 9, 10, 11, 12, 13, 14,
  15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28,
  29, 30, null, null, null, null, null,
];

export const CALENDAR_WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

export const KOREAN_SCRAPBOOK_CONFIG = {
  basmalah: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ",
  salamPembuka: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
  salamPenutup: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
  doaBarakallah:
    "Barakallahu laka wa baraka 'alaika wa jama'a bainakuma fi khair.",
  editionTag: "Walimatul 'Urs · Edisi Scrapbook",
  coupleShort: "Nadia & Fajar",
  weddingDateISO: "2026-11-28T08:00:00+07:00",
  dateDisplay: "Sabtu, 28 November 2026",
  dateStamp: "28 · 11 · 2026",
  locationShort: "Dago Pakar, Bandung",
  hashtag: "#NadiaFajar2026",
  ticketCode: "NO. 281126-BDG",
  music: {
    title: "Maher Zain - Baraka Allahu Lakuma (Instrumental)",
    src: "https://www.youtube.com/watch?v=c3v0rJBsC2Y",
  },
  heroPoster: {
    subtitle:
      "Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Anda merayakan langkah baru kami dalam bingkai sederhana penuh doa.",
    leftPolaroid: {
      src: `${PD_ASSET_BASE}/images/polaroid-hero-graded.webp`,
      alt: "Potret studio Nadia dan Fajar mengenakan busana krem minimalis",
      caption: "Studio pagi, Bandung",
    },
    rightPolaroid: {
      src: `${PD_ASSET_BASE}/images/korean-walk-graded.webp`,
      alt: "Nadia dan Fajar berjalan bergandengan tangan di taman bunga putih",
      caption: "Langkah bersama",
    },
  },
  verse: {
    label: "QS. Ar-Rum : 21",
    quote:
      "Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.",
  },
  bride: {
    firstName: "Nadia",
    fullName: "Nadia Aulia Rahma, S.Ds.",
    birthOrder: "Putri pertama dari",
    parents: "Bpk. H. Ahmad Fauzi & Ibu Hj. Siti Aminah",
    origin: "Bandung",
    bio: "Ilustrator buku cerita dan penikmat kopi pagi yang selalu menyimpan tiket perjalanan di buku sketsa.",
    handle: "@nadia.aulia",
    photo: `${PD_ASSET_BASE}/images/polaroid-hero-graded.webp`,
    photoAlt: "Potret Nadia Aulia Rahma",
    objectPosition: "34% 20%",
  },
  groom: {
    firstName: "Fajar",
    fullName: "Fajar Ramadhan Putra, S.T.",
    birthOrder: "Putra kedua dari",
    parents: "Bpk. Hendra Wijaya & Ibu Ratna Dewi",
    origin: "Jakarta",
    bio: "Arsitek ruang hijau yang percaya bahwa rumah terbaik dibangun dari percakapan hangat dan doa setiap hari.",
    handle: "@fajar.rmdhn",
    photo: `${PD_ASSET_BASE}/images/polaroid-hero-graded.webp`,
    photoAlt: "Potret Fajar Ramadhan Putra",
    objectPosition: "64% 18%",
  },
  timeline: [
    {
      id: "mem-1",
      step: "01",
      dateLabel: "Oktober 2022",
      title: "Pertemuan di Pameran Buku Sketsa",
      body: "Berawal dari obrolan singkat tentang ilustrasi arsitektur di Braga, Allah mempertemukan dua langkah yang ternyata searah dalam mimpi dan tujuan.",
      handwrittenNote: "Kopi pertama + hujan sore di Bandung",
      photo: `${PD_ASSET_BASE}/images/korean-walk-graded.webp`,
      photoAlt: "Nadia dan Fajar tersenyum di taman bunga putih",
      objectPosition: "50% 22%",
      tilt: -2.4,
      noteColor: "butter",
    },
    {
      id: "mem-2",
      step: "02",
      dateLabel: "Maret 2025",
      title: "Saling Menguatkan dalam Doa",
      body: "Dua tahun berjalan penuh syukur, belajar saling mendengar, menghargai keluarga, dan memantapkan niat menuju ibadah terpanjang.",
      handwrittenNote: "Catatan kecil menuju hari baik",
      photo: `${PD_ASSET_BASE}/images/korean-hero-mono.webp`,
      photoAlt: "Potret hitam putih hangat Nadia dan Fajar di studio minimalis",
      objectPosition: "50% 20%",
      tilt: 2.2,
      noteColor: "sky",
    },
    {
      id: "mem-3",
      step: "03",
      dateLabel: "Februari 2026",
      title: "Khitbah & Restu Kedua Keluarga",
      body: "Dua keluarga besar bersilaturahmi dengan penuh kehangatan. Sepasang cincin sederhana menjadi tanda awal menuju akad suci.",
      handwrittenNote: "Alhamdulillah, menuju 28 Nov 2026",
      photo: `${PD_ASSET_BASE}/images/korean-rings-graded.webp`,
      photoAlt: "Sepasang cincin emas di atas kertas katun dengan bunga kamomil",
      objectPosition: "50% 48%",
      tilt: -1.8,
      noteColor: "blush",
    },
  ] satisfies readonly TimelineMemory[],
  events: {
    venueName: "Pendopo Taman Dago Pakar",
    venueAddress: "Jl. Resor Dago Pakar Utara No. 18, Mekarsaluyu, Bandung",
    mapsUrl: "https://maps.google.com/?q=Dago+Pakar+Bandung",
    dressPalette: [
      { label: "Ivory", hex: "#FDFBF7" },
      { label: "Oatmeal", hex: "#E6DAC8" },
      { label: "Sky Blue", hex: "#DCE7F5" },
      { label: "Sage", hex: "#6F8E78" },
    ],
    sessions: [
      {
        id: "akad",
        tag: "Sesi 01",
        title: "Akad Nikah",
        time: "08.00 - 10.00 WIB",
        note: "Khidmat bersama keluarga & kerabat dekat",
      },
      {
        id: "resepsi",
        tag: "Sesi 02",
        title: "Resepsi Taman",
        time: "11.00 - 14.30 WIB",
        note: "Ramah tamah & santap siang bernuansa taman",
      },
    ],
  },
  deckPhotos: [
    {
      id: "deck-1",
      frameCode: "FILM #01",
      title: "Cahaya Pagi Studio",
      handwrittenCaption: "Senyum tenang di bawah jendela timur",
      location: "Bandung Studio",
      photo: `${PD_ASSET_BASE}/images/polaroid-hero-graded.webp`,
      photoAlt: "Potret studio Nadia dan Fajar mengenakan busana krem",
      objectPosition: "50% 20%",
      tilt: -2.2,
    },
    {
      id: "deck-2",
      frameCode: "FILM #02",
      title: "Langkah di Taman Putih",
      handwrittenCaption: "Berjalan perlahan sambil tertawa kecil",
      location: "Taman Dago",
      photo: `${PD_ASSET_BASE}/images/korean-walk-graded.webp`,
      photoAlt: "Nadia dan Fajar berjalan bergandengan tangan di taman",
      objectPosition: "50% 24%",
      tilt: 2.5,
    },
    {
      id: "deck-3",
      frameCode: "FILM #03",
      title: "Janji Dua Cincin",
      handwrittenCaption: "Bunga kamomil & kertas katun putih",
      location: "Detail Khitbah",
      photo: `${PD_ASSET_BASE}/images/korean-rings-graded.webp`,
      photoAlt: "Sepasang cincin pernikahan di atas kertas katun dengan bunga",
      objectPosition: "50% 50%",
      tilt: -1.6,
    },
    {
      id: "deck-4",
      frameCode: "FILM #04",
      title: "Monokrom Hangat",
      handwrittenCaption: "Kenangan abadi dalam bingkai film 35mm",
      location: "Edisi Film B&W",
      photo: `${PD_ASSET_BASE}/images/korean-hero-mono.webp`,
      photoAlt: "Potret monokrom hangat Nadia dan Fajar di studio",
      objectPosition: "50% 20%",
      tilt: 1.8,
    },
  ] satisfies readonly PolaroidDeckPhoto[],
  gifts: {
    intro:
      "Doa restu dan kehadiran Anda adalah hadiah terindah bagi kami. Namun jika berkenan mengirimkan tanda kasih, amplop digital berikut dapat digunakan.",
    accounts: [
      {
        id: "bsi",
        bank: "Bank Syariah Indonesia (BSI)",
        number: "7182 4401 92",
        holder: "Nadia Aulia Rahma",
        tone: "sky" as const,
      },
      {
        id: "bca",
        bank: "Bank Central Asia (BCA)",
        number: "2810 7745 19",
        holder: "Fajar Ramadhan Putra",
        tone: "butter" as const,
      },
    ],
  },
  initialWishes: [
    {
      id: "w-1",
      name: "Rania & Dimas",
      attendance: "hadir",
      message:
        "MasyaAllah, selamat ya Nadia dan Fajar! Semoga selalu dilimpahi sakinah, mawaddah, warahmah sampai Jannah.",
      tone: "butter",
      tilt: -1.8,
    },
    {
      id: "w-2",
      name: "Ust. H. Ridwan",
      attendance: "hadir",
      message:
        "Barakallahu lakuma. Semoga rumah tangga ananda menjadi sumber ketenangan dan keberkahan bagi kedua keluarga.",
      tone: "sky",
      tilt: 1.5,
    },
    {
      id: "w-3",
      name: "Salsa Khairunnisa",
      attendance: "tidak",
      message:
        "Maaf belum bisa hadir langsung dari Surabaya, tapi doaku selalu menyertai hari bahagia kalian berdua!",
      tone: "blush",
      tilt: -1.1,
    },
  ] satisfies readonly StickyWish[],
} as const;
