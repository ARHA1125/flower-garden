import * as XLSX from "xlsx";
import type {
  InvitationShareMessageContent,
  ShareMessagePreset,
} from "@/lib/api";

export type InvitedChannel = "whatsapp" | "manual";
export type DeviceLockOverride = "inherit" | "locked" | "unlocked";

export interface ShareableGuest {
  id: string;
  guest_name: string;
  whatsapp: string | null;
  category: string;
  guest_code: string;
  invited_at?: string | null;
  invited_channel?: InvitedChannel | null;
  device_locked_at?: string | null;
  device_label?: string | null;
  device_lock_override?: DeviceLockOverride;
  checked_in_at?: string | null;
  checked_in_count?: number;
  table_label?: string | null;
  first_opened_at?: string | null;
  last_opened_at?: string | null;
  open_count?: number;
  max_pax?: number | null;
}

export interface ExportRsvpRecord {
  id: string;
  name: string;
  attendance: "hadir" | "tidak" | "mungkin";
  guests: number;
  message: string | null;
  created_at: string;
}

export interface ExportRsvpSummary {
  total: number;
  hadir: number;
  tidak: number;
  mungkin: number;
  totalGuests: number;
  data: ExportRsvpRecord[];
}

export interface ExportGuestMessage {
  id: string;
  name: string;
  message: string;
  is_visible: boolean;
  created_at: string;
}

export const SHARE_PLACEHOLDERS = [
  "{guest_name}",
  "{couple_name}",
  "{event_date}",
  "{location}",
  "{link}",
] as const;

export const SHARE_PRESET_TEMPLATES: Record<
  Exclude<ShareMessagePreset, "custom">,
  { label: string; template: string }
> = {
  formal: {
    label: "Formal",
    template:
      "Kepada Yth. Bapak/Ibu/Saudara/i *{guest_name}*,\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri acara pernikahan *{couple_name}* pada {event_date} di {location}.\n\nInfo lengkap dan konfirmasi kehadiran:\n{link}\n\nMerupakan suatu kehormatan bagi kami apabila Anda berkenan hadir. Terima kasih.",
  },
  casual: {
    label: "Kasual",
    template:
      "Halo *{guest_name}*! Kami mau berbagi kabar bahagia nih.\n\nKami, *{couple_name}*, akan melangsungkan pernikahan pada {event_date} di {location}. Yuk cek detail acara dan kirim doa di link undangan ini:\n{link}\n\nDitunggu kehadirannya ya!",
  },
  islami: {
    label: "Islami",
    template:
      "Assalamu'alaikum Wr. Wb.\nKepada Yth. *{guest_name}*,\n\nDengan memohon rahmat dan ridho Allah SWT, kami bermaksud mengundang Anda pada acara pernikahan *{couple_name}* pada {event_date} bertempat di {location}.\n\nTautan undangan digital:\n{link}\n\nWassalamu'alaikum Wr. Wb.",
  },
};

export function resolveShareTemplate(
  shareMessage?: InvitationShareMessageContent
): string {
  const custom = shareMessage?.template?.trim();
  if (custom) return custom;
  const preset = shareMessage?.preset;
  if (preset && preset !== "custom" && preset in SHARE_PRESET_TEMPLATES) {
    return SHARE_PRESET_TEMPLATES[preset].template;
  }
  return SHARE_PRESET_TEMPLATES.formal.template;
}

export function renderShareMessage(
  template: string,
  params: {
    guestName: string;
    coupleName: string;
    eventDate: string;
    location: string;
    link: string;
  }
): string {
  const source = template.trim() || SHARE_PRESET_TEMPLATES.formal.template;
  return source
    .replaceAll("{guest_name}", params.guestName)
    .replaceAll("{couple_name}", params.coupleName)
    .replaceAll("{event_date}", params.eventDate)
    .replaceAll("{location}", params.location)
    .replaceAll("{link}", params.link);
}

/**
 * Normalizes Indonesian or international phone numbers into bare `wa.me` digits (e.g. `62812...`).
 */
export function normalizeWhatsAppNumber(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  let normalized = digits;
  if (normalized.startsWith("00")) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  }

  if (normalized.length < 9 || normalized.length > 16) {
    return null;
  }
  return normalized;
}

export function buildWhatsAppShareUrl(
  normalizedPhone: string,
  message: string
): string {
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

function safeExcelCell(value: string | number | null | undefined): string | number {
  if (typeof value === "number") return value;
  const text = (value ?? "").toString();
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function formatExportDateTime(iso?: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function exportGuestsToExcel(params: {
  slug: string;
  origin: string;
  guests: ShareableGuest[];
}): void {
  const rows = params.guests.map((guest, index) => ({
    No: index + 1,
    "Nama Tamu": safeExcelCell(guest.guest_name),
    Kategori: safeExcelCell(guest.category || "Umum"),
    "No WhatsApp": safeExcelCell(guest.whatsapp || "-"),
    "Kode Tamu": safeExcelCell(guest.guest_code),
    "Link Personal": `${params.origin}/${params.slug}?to=${guest.guest_code}`,
    "Status Kirim": guest.invited_at ? "Sudah Dikirim" : "Belum Dikirim",
    Channel:
      guest.invited_channel === "whatsapp"
        ? "WhatsApp"
        : guest.invited_channel === "manual"
          ? "Salin / Manual"
          : "-",
    "Waktu Dikirim": formatExportDateTime(guest.invited_at),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daftar Tamu");
  XLSX.writeFile(wb, `Daftar_Tamu_${params.slug}.xlsx`);
}

export function exportRsvpRecapToExcel(params: {
  slug: string;
  coupleName: string;
  rsvpSummary: ExportRsvpSummary;
  messages: ExportGuestMessage[];
}): void {
  const summaryRows = [
    { Metrik: "Mempelai", Nilai: safeExcelCell(params.coupleName) },
    { Metrik: "Total Respons RSVP", Nilai: params.rsvpSummary.total },
    { Metrik: "Akan Hadir (Entri)", Nilai: params.rsvpSummary.hadir },
    {
      Metrik: "Estimasi Tamu Hadir (Orang)",
      Nilai: params.rsvpSummary.totalGuests,
    },
    { Metrik: "Masih Ragu", Nilai: params.rsvpSummary.mungkin },
    { Metrik: "Tidak Hadir", Nilai: params.rsvpSummary.tidak },
    { Metrik: "Total Ucapan Buku Tamu", Nilai: params.messages.length },
  ];

  const rsvpRows = params.rsvpSummary.data.map((row, index) => ({
    No: index + 1,
    Nama: safeExcelCell(row.name),
    Status:
      row.attendance === "hadir"
        ? "Hadir"
        : row.attendance === "mungkin"
          ? "Masih Ragu"
          : "Tidak Hadir",
    "Jumlah Tamu": row.guests,
    Pesan: safeExcelCell(row.message || "-"),
    "Waktu Kirim": formatExportDateTime(row.created_at),
  }));

  const messageRows = params.messages.map((msg, index) => ({
    No: index + 1,
    Nama: safeExcelCell(msg.name),
    Ucapan: safeExcelCell(msg.message),
    Visibilitas: msg.is_visible ? "Ditampilkan" : "Disembunyikan",
    "Waktu Kirim": formatExportDateTime(msg.created_at),
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(summaryRows),
    "Ringkasan"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      rsvpRows.length > 0 ? rsvpRows : [{ Info: "Belum ada data RSVP." }]
    ),
    "Daftar RSVP"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      messageRows.length > 0
        ? messageRows
        : [{ Info: "Belum ada ucapan buku tamu." }]
    ),
    "Ucapan Buku Tamu"
  );

  XLSX.writeFile(wb, `Rekap_RSVP_${params.slug}.xlsx`);
}
