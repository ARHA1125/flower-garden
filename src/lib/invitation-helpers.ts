/**
 * Builds an ISO-8601 timestamp (+07:00) from a date string (`YYYY-MM-DD`) and
 * optional time string (`08:00` or `09.00 s.d. 10.30 WIB`), falling back if invalid.
 */
export function resolveEventIsoTimestamp(
  dateStr: string | undefined,
  timeStr: string | undefined,
  fallbackIso: string
): string {
  const cleanDate = dateStr?.trim();
  if (!cleanDate || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return fallbackIso;
  }

  let hh = "09";
  let mm = "00";
  const timeMatch = timeStr?.match(/(\d{1,2})[:.](\d{2})/);
  if (timeMatch) {
    const hNum = Math.min(23, Math.max(0, Number(timeMatch[1])));
    const mNum = Math.min(59, Math.max(0, Number(timeMatch[2])));
    hh = String(hNum).padStart(2, "0");
    mm = String(mNum).padStart(2, "0");
  }

  const candidate = `${cleanDate}T${hh}:${mm}:00+07:00`;
  return Number.isNaN(Date.parse(candidate)) ? fallbackIso : candidate;
}

/**
 * Formats a `YYYY-MM-DD` string into an Indonesian long date display.
 */
export function formatDisplayDate(
  dateStr: string | undefined,
  fallbackDisplay: string
): string {
  const clean = dateStr?.trim();
  if (!clean) return fallbackDisplay;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;

  const parsed = new Date(`${clean}T09:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return clean;

  return parsed.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Combines start and optional end time into a readable range.
 */
export function formatTimeRange(
  startTime: string | undefined,
  endTime: string | undefined,
  fallback: string
): string {
  const start = startTime?.trim();
  const end = endTime?.trim();
  if (start && end) return `${start} - ${end}`;
  if (start) return start;
  return fallback;
}

export interface CalendarEventInput {
  title: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  description?: string;
  fallbackIso?: string;
}

function formatUtcIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildCalendarBounds(input: CalendarEventInput): {
  start: Date;
  end: Date;
} {
  const normalizedDate =
    input.date && /^\d{4}-\d{2}-\d{2}/.test(input.date.trim())
      ? input.date.trim().slice(0, 10)
      : input.date;

  const startIso = resolveEventIsoTimestamp(
    normalizedDate,
    input.startTime,
    input.fallbackIso ||
      (input.date && !Number.isNaN(Date.parse(input.date))
        ? input.date
        : "2026-11-28T09:00:00+07:00")
  );
  const start = new Date(startIso);
  const safeStart = Number.isNaN(start.getTime())
    ? new Date("2026-11-28T09:00:00+07:00")
    : start;

  let end = new Date(safeStart.getTime() + 2 * 60 * 60 * 1000);
  if (input.endTime?.trim()) {
    const candidateEndIso = resolveEventIsoTimestamp(
      normalizedDate,
      input.endTime,
      ""
    );
    if (candidateEndIso) {
      const candidateEnd = new Date(candidateEndIso);
      if (
        !Number.isNaN(candidateEnd.getTime()) &&
        candidateEnd.getTime() > safeStart.getTime()
      ) {
        end = candidateEnd;
      }
    }
  }

  return { start: safeStart, end };
}

export function buildGoogleCalendarUrl(input: CalendarEventInput): string {
  const { start, end } = buildCalendarBounds(input);
  const dates = `${formatUtcIcsDate(start)}/${formatUtcIcsDate(end)}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates,
    ctz: "Asia/Jakarta",
  });
  if (input.location?.trim()) {
    params.set("location", input.location.trim());
  }
  if (input.description?.trim()) {
    params.set("details", input.description.trim());
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function downloadEventIcs(
  input: CalendarEventInput,
  filename = "wedding-event.ics"
): void {
  const { start, end } = buildCalendarBounds(input);
  const nowStamp = formatUtcIcsDate(new Date());
  const uid = `${formatUtcIcsDate(start)}-${Math.random().toString(36).slice(2, 8)}@flowergarden`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Flower Garden//Wedding Invitation//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatUtcIcsDate(start)}`,
    `DTEND:${formatUtcIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
  ];

  if (input.location?.trim()) {
    lines.push(`LOCATION:${escapeIcsText(input.location.trim())}`);
  }
  if (input.description?.trim()) {
    lines.push(`DESCRIPTION:${escapeIcsText(input.description.trim())}`);
  }
  lines.push("END:VEVENT", "END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Extracts a safe `youtube-nocookie.com/embed/...` URL from standard YouTube links.
 */
export function parseYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl?.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId = "";

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v") ?? "";
      } else if (
        parsed.pathname.startsWith("/live/") ||
        parsed.pathname.startsWith("/embed/") ||
        parsed.pathname.startsWith("/shorts/")
      ) {
        videoId = parsed.pathname.split("/")[2] ?? "";
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
}
