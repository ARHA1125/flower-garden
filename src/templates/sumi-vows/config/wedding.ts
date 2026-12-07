export type SumiThemePresetKey =
  | "vermilion"
  | "indigo-ink"
  | "gold-sumi"
  | "moss";

export const SUMI_THEME_PRESETS: Record<
  SumiThemePresetKey,
  {
    label: string;
    accentHex: string;
    bloomHex: string;
    horizonRgb: [number, number, number];
  }
> = {
  vermilion: {
    label: "Hanko Vermilion",
    accentHex: "#b83b28",
    bloomHex: "#c24530",
    horizonRgb: [0.07, 0.028, 0.015],
  },
  "indigo-ink": {
    label: "Aizome Indigo",
    accentHex: "#254b7c",
    bloomHex: "#315f99",
    horizonRgb: [0.018, 0.036, 0.068],
  },
  "gold-sumi": {
    label: "Kintsugi Gold",
    accentHex: "#a87620",
    bloomHex: "#c28e32",
    horizonRgb: [0.065, 0.048, 0.014],
  },
  moss: {
    label: "Kyoto Moss",
    accentHex: "#355e43",
    bloomHex: "#447856",
    horizonRgb: [0.022, 0.052, 0.032],
  },
};

export function isSumiThemePresetKey(
  value?: string | null
): value is SumiThemePresetKey {
  return Boolean(value && value in SUMI_THEME_PRESETS);
}

export interface SumiChapterMeta {
  id: string;
  numeral: string;
  label: string;
}

export type SumiFallbackMotif = "cranes" | "blossom" | "pavilion" | "lanterns";

export interface SumiStoryBeat {
  id: string;
  numeral: string;
  year: string;
  title: string;
  body: string;
  note: string;
  photo: string;
  photoAlt: string;
  fallbackMotif: SumiFallbackMotif;
  align: "left" | "right";
  motion: "slide-left" | "slide-right" | "rise-parallax" | "zoom-surge";
  panelStyle: "deckled" | "etched" | "wash";
}

export interface SumiGalleryPlate {
  id: string;
  plateNumber: string;
  title: string;
  location: string;
  year: string;
  caption: string;
  photo: string;
  photoAlt: string;
  layout: "wide" | "tall" | "standard";
  motif: SumiFallbackMotif;
}

export interface SumiGiftAccount {
  id: string;
  bank: string;
  accountNumber: string;
  accountHolder: string;
}

export const SUMI_VECTOR_BASE = "/templates/sumi-vows/vectors";
// Default demo photographs reuse the local verified pre-wedding set; swap this base or individual paths for each couple.
export const SUMI_PHOTO_BASE = "/templates/royal-heirloom/images";

export const SUMI_CHAPTERS: readonly SumiChapterMeta[] = [
  { id: "cover", numeral: "01", label: "Pembuka" },
  { id: "story", numeral: "02", label: "Kisah Kami" },
  { id: "couple", numeral: "03", label: "Mempelai" },
  { id: "events", numeral: "04", label: "Acara" },
  { id: "chime", numeral: "05", label: "Doa & Waktu" },
  { id: "gallery", numeral: "06", label: "Galeri" },
  { id: "rsvp", numeral: "07", label: "RSVP & Doa" },
] as const;

export const SUMI_WEDDING_CONFIG = {
  basmalah: "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ",
  salamPembuka: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
  salamPenutup: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
  doaBarakallah:
    "Barakallahu laka wa baraka 'alaika wa jama'a bainakuma fi khair.",
  editionLabel: "Walimatul 'Urs / Edisi Lukis Tinta",
  coupleShort: "Raka & Kirana",
  coverPhoto: {
    src: `${SUMI_PHOTO_BASE}/r2k2ze.webp`,
    alt: "Potret Raka dan Kirana tersenyum bersama di tepi pantai saat senja",
    caption: "Potret Senja / Yogyakarta",
  },
  groom: {
    firstName: "Raka",
    fullName: "Raka Pratama Wijaya, S.Ars.",
    monogram: "R",
    photo: `${SUMI_PHOTO_BASE}/l3oaT.webp`,
    photoAlt: "Potret mempelai pria Raka Pratama Wijaya",
    birthOrder: "Putra pertama dari",
    parents: "Bapak Hendra Wijaya & Ibu Lestari Handayani",
    origin: "Yogyakarta",
    bio: "Arsitek dan pecinta seni cetak yang gemar menyeduh kopi pagi, menulis catatan di buku sketsa, dan menikmati teduhnya beranda rumah.",
    handle: "@rakapratama",
  },
  bride: {
    firstName: "Kirana",
    fullName: "Kirana Larasati Putri, M.Ds.",
    monogram: "K",
    photo: `${SUMI_PHOTO_BASE}/eS8Ib.webp`,
    photoAlt: "Potret mempelai wanita Kirana Larasati Putri",
    birthOrder: "Putri kedua dari",
    parents: "Bapak Darmawan Kusuma & Ibu Ratna Puspita",
    origin: "Bandung",
    bio: "Ilustrator botani yang mencintai kelopak melati, keramik buatan tangan, dan ketenangan pagi bersama keluarga tercinta.",
    handle: "@kiranalarasati",
  },
  weddingDateISO: "2026-10-18T09:00:00+07:00",
  dateDisplay: "Minggu, 18 Oktober 2026",
  locationShort: "Pendopo Taman Sari, Yogyakarta",
  hashtag: "#RakaKirana2026",
  music: {
    // Supports any YouTube link/ID or local audio file (e.g. "/templates/sumi-vows/audio/wedding.mp3")
    src: "https://www.youtube.com/watch?v=OVlxbGND20A",
    title: "Musik Latar Pernikahan",
  },
  coverLead:
    "Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri tasyakuran dan mendoakan awal ibadah panjang kami.",
  openingVerse: {
    eyebrow: "Firman Allah SWT",
    quote:
      "Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.",
    source: "QS. Ar-Rum: 21",
  },
  storyBeats: [
    {
      id: "beat-first-sketch",
      numeral: "I",
      year: "Oktober 2021",
      title: "Pertemuan pertama yang sederhana",
      body: "Berawal dari sebuah lokakarya seni grafis di Yogyakarta, perkenalan singkat atas izin Allah SWT perlahan tumbuh menjadi percakapan hangat tentang harapan, keluarga, dan masa depan.",
      note: "Lembar I: Awal perkenalan di Kotagede",
      photo: `${SUMI_PHOTO_BASE}/F9OAFG.webp`,
      photoAlt: "Raka dan Kirana berjalan bersama di taman yang teduh",
      fallbackMotif: "blossom",
      align: "left",
      motion: "slide-left",
      panelStyle: "deckled",
    },
    {
      id: "beat-long-walks",
      numeral: "II",
      year: "Mei 2023",
      title: "Saling menguatkan dalam doa",
      body: "Menjalani hari-hari antara Bandung dan Yogyakarta mengajarkan kami arti kesabaran, saling menjaga niat baik, serta memantapkan hati untuk melangkah menuju ikatan yang diridhoi-Nya.",
      note: "Lembar II: Memantapkan langkah bersama",
      photo: `${SUMI_PHOTO_BASE}/jKXk7.webp`,
      photoAlt: "Pasangan melangkah berdampingan di bawah cahaya sore",
      fallbackMotif: "cranes",
      align: "right",
      motion: "slide-right",
      panelStyle: "etched",
    },
    {
      id: "beat-proposal",
      numeral: "III",
      year: "Januari 2026",
      title: "Khitbah & restu kedua keluarga",
      body: "Di hadapan keluarga besar dalam suasana penuh syukur, kami mengikat janji khitbah dan memohon keberkahan Allah SWT menuju hari akad nikah yang kami nantikan.",
      note: "Lembar III: Silaturahmi & khitbah",
      photo: `${SUMI_PHOTO_BASE}/sfC2J.webp`,
      photoAlt: "Momen bahagia penuh syukur menjelang hari pernikahan",
      fallbackMotif: "pavilion",
      align: "left",
      motion: "zoom-surge",
      panelStyle: "wash",
    },
  ] satisfies readonly SumiStoryBeat[],
  events: {
    akad: {
      index: "01",
      eyebrow: "Ijab & Qabul",
      title: "Akad Nikah",
      date: "Minggu, 18 Oktober 2026",
      time: "09.00 s.d. 10.30 WIB",
      venue: "Pendopo Agung Taman Sari",
      address: "Jl. Nogosari No. 14, Kraton, Yogyakarta",
      dressCode: "Putih gading, linen hangat, atau batik klasik",
      mapsUrl: "https://maps.google.com/?q=Taman+Sari+Yogyakarta",
    },
    reception: {
      index: "02",
      eyebrow: "Tasyakuran",
      title: "Resepsi & Walimah",
      date: "Minggu, 18 Oktober 2026",
      time: "11.30 s.d. 14.30 WIB",
      venue: "Paviliun Taman & Kolam Sutra",
      address: "Jl. Nogosari No. 14, Kraton, Yogyakarta",
      dressCode: "Monokrom elegan, krem, atau aksen merah bata",
      mapsUrl: "https://maps.google.com/?q=Taman+Sari+Yogyakarta",
    },
  },
  chime: {
    eyebrow: "Doa & Harapan",
    title: "Kirimkan Gema Doa Restu",
    description:
      "Ketuk tombol di bawah ini untuk memancarkan riak merah bata di atas kolam 3D sekaligus mengirimkan doa keberkahan bagi keluarga sakinah, mawaddah, warahmah kami.",
    buttonLabel: "Kirim Gema Doa",
    initialRings: 108,
  },
  galleryPlates: [
    {
      id: "plate-01",
      plateNumber: "Bingkai 01",
      title: "Cahaya Senja di Pesisir",
      location: "Pesisir Selatan",
      year: "2026",
      caption:
        "Sinar sore yang hangat menyapa langkah kami dengan rasa syukur yang tenang.",
      photo: `${SUMI_PHOTO_BASE}/r2k2ze.webp`,
      photoAlt: "Potret pasangan berlatar cahaya senja di pantai",
      layout: "wide",
      motif: "cranes",
    },
    {
      id: "plate-02",
      plateNumber: "Bingkai 02",
      title: "Malam Penuh Syukur",
      location: "Pelataran Kraton",
      year: "2026",
      caption:
        "Senyum bahagia di bawah untaian bunga dan cahaya lembut pelataran.",
      photo: `${SUMI_PHOTO_BASE}/l3oaT.webp`,
      photoAlt: "Potret pasangan tersenyum di taman bunga malam",
      layout: "tall",
      motif: "lanterns",
    },
    {
      id: "plate-03",
      plateNumber: "Bingkai 03",
      title: "Teduhnya Taman Pagi",
      location: "Taman Kaliurang",
      year: "2025",
      caption:
        "Langkah ringan di antara bunga bermekaran menyambut hari baru.",
      photo: `${SUMI_PHOTO_BASE}/F9OAFG.webp`,
      photoAlt: "Pasangan berfoto di tengah taman bunga yang asri",
      layout: "standard",
      motif: "blossom",
    },
    {
      id: "plate-04",
      plateNumber: "Bingkai 04",
      title: "Melangkah Berdampingan",
      location: "Kotagede",
      year: "2025",
      caption:
        "Menjaga langkah seiring sejalan menuju gerbang kehidupan berumah tangga.",
      photo: `${SUMI_PHOTO_BASE}/jKXk7.webp`,
      photoAlt: "Pasangan berjalan berdampingan dengan penuh kehangatan",
      layout: "standard",
      motif: "pavilion",
    },
    {
      id: "plate-05",
      plateNumber: "Bingkai 05",
      title: "Anggun dalam Putih",
      location: "Studio Bandung",
      year: "2026",
      caption:
        "Cahaya alami jendela pagi membingkai kesederhanaan yang bersahaja.",
      photo: `${SUMI_PHOTO_BASE}/eS8Ib.webp`,
      photoAlt: "Potret anggun mempelai wanita",
      layout: "tall",
      motif: "blossom",
    },
    {
      id: "plate-06",
      plateNumber: "Bingkai 06",
      title: "Di Tepi Cakrawala",
      location: "Pantai Selatan",
      year: "2026",
      caption:
        "Angin sore yang lembut menjadi pengingat indahnya ketenangan bersama.",
      photo: `${SUMI_PHOTO_BASE}/YX8Ct.webp`,
      photoAlt: "Pasangan berdiri tenang di tepi laut",
      layout: "wide",
      motif: "cranes",
    },
    {
      id: "plate-07",
      plateNumber: "Bingkai 07",
      title: "Siluet Kasih Sayang",
      location: "Paviliun Senja",
      year: "2026",
      caption:
        "Keheningan senja yang merangkum doa-doa baik sebelum hari akad tiba.",
      photo: `${SUMI_PHOTO_BASE}/f2xqUk.webp`,
      photoAlt: "Potret siluet romantis kedua mempelai",
      layout: "standard",
      motif: "lanterns",
    },
    {
      id: "plate-08",
      plateNumber: "Bingkai 08",
      title: "Tawa Penuh Bahagia",
      location: "Teras Taman Sari",
      year: "2026",
      caption:
        "Senyum tulus yang menggambarkan sukacita kami menyambut hari yang dinanti.",
      photo: `${SUMI_PHOTO_BASE}/sfC2J.webp`,
      photoAlt: "Pasangan tertawa bahagia bersama",
      layout: "standard",
      motif: "pavilion",
    },
  ] satisfies readonly SumiGalleryPlate[],
  gifts: {
    intro:
      "Kehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan karunia yang sangat berarti bagi kami. Apabila berkenan memberikan tanda kasih, dapat disalurkan melalui rekening berikut.",
    accounts: [
      {
        id: "bca",
        bank: "Bank Central Asia (BCA)",
        accountNumber: "8024 5519 20",
        accountHolder: "Raka Pratama Wijaya",
      },
      {
        id: "bsi",
        bank: "Bank Syariah Indonesia (BSI)",
        accountNumber: "7182 4091 35",
        accountHolder: "Kirana Larasati Putri",
      },
    ] satisfies readonly SumiGiftAccount[],
  },
} as const;
