import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { apiUrl, type InvitationRecord } from "@/lib/api";
import { formatDisplayDate } from "@/lib/invitation-helpers";

interface PublicInvitationPayload {
  invitation: InvitationRecord;
  guestName?: string;
}

interface OgPalette {
  bg: string;
  surface: string;
  border: string;
  accent: string;
  text: string;
  muted: string;
  label: string;
}

const TEMPLATE_PALETTES: Record<string, OgPalette> = {
  "sumi-vows": {
    bg: "#f4efe6",
    surface: "#faf7f2",
    border: "#d8cfc2",
    accent: "#b93a2b",
    text: "#1c1917",
    muted: "#57534e",
    label: "THE WEDDING CELEBRATION",
  },
  "polaroid-doodle": {
    bg: "#eef2ee",
    surface: "#fbfaf6",
    border: "#c8d3c9",
    accent: "#4b6455",
    text: "#242926",
    muted: "#59635d",
    label: "SAVE THE DATE",
  },
  "royal-heirloom": {
    bg: "#090f1d",
    surface: "#111a2e",
    border: "#8c6f32",
    accent: "#d4af37",
    text: "#f8f4ea",
    muted: "#cbd5e1",
    label: "WEDDING INVITATION",
  },
};

const SUMI_PRESET_ACCENTS: Record<string, { accent: string; bg: string; border: string }> = {
  vermilion: { accent: "#b93a2b", bg: "#f4efe6", border: "#d8cfc2" },
  "indigo-ink": { accent: "#254b7c", bg: "#f4f5f7", border: "#cbd4e1" },
  "gold-sumi": { accent: "#8f6218", bg: "#f7f2e6", border: "#dfd1b4" },
  moss: { accent: "#355e43", bg: "#f2f4ee", border: "#cbd4c1" },
};

const POLAROID_PRESET_ACCENTS: Record<string, { accent: string; bg: string; border: string }> = {
  sage: { accent: "#4b6455", bg: "#eef2ee", border: "#c8d3c9" },
  butter: { accent: "#8a6421", bg: "#f9f2df", border: "#dfd0ab" },
  "dusty-rose": { accent: "#914756", bg: "#f7eceb", border: "#dfbfc5" },
  sky: { accent: "#375e8a", bg: "#eef3fa", border: "#c3d5ec" },
};

function getPalette(templateId?: string, themePreset?: string): OgPalette {
  if (templateId === "sumi-vows") {
    const base = TEMPLATE_PALETTES["sumi-vows"];
    const preset = themePreset && SUMI_PRESET_ACCENTS[themePreset];
    return preset ? { ...base, ...preset } : base;
  }
  if (templateId === "polaroid-doodle") {
    const base = TEMPLATE_PALETTES["polaroid-doodle"];
    const preset = themePreset && POLAROID_PRESET_ACCENTS[themePreset];
    return preset ? { ...base, ...preset } : base;
  }
  return TEMPLATE_PALETTES["royal-heirloom"];
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const slug = searchParams.get("slug")?.trim() || "";
  const queryGuest = searchParams.get("to")?.trim() || "";

  let payload: PublicInvitationPayload | null = null;
  if (slug) {
    const toQuery = queryGuest ? `?to=${encodeURIComponent(queryGuest)}` : "";
    try {
      const res = await fetch(
        apiUrl(`/api/public/invitations/${encodeURIComponent(slug)}${toQuery}`),
        { cache: "no-store" }
      );
      if (res.ok) {
        payload = (await res.json()) as PublicInvitationPayload;
      }
    } catch {
      payload = null;
    }
  }

  const inv = payload?.invitation;
  const palette = getPalette(inv?.template_id, inv?.theme_preset);
  const truncate = (text: string, max: number) =>
    text.length > max ? `${text.slice(0, max - 3)}...` : text;
  const groom = truncate(inv?.groom_name?.trim() || "Flower", 24);
  const bride = truncate(inv?.bride_name?.trim() || "Garden", 24);
  const rawGuest = (payload?.guestName || queryGuest || "").trim();
  const guestName = rawGuest ? truncate(rawGuest, 36) : "";
  const displayDate = inv?.event_date
    ? formatDisplayDate(inv.event_date, inv.event_date)
    : "Digital Wedding Invitation";
  const location = truncate(
    inv?.location?.trim() || "Celebrate With Us",
    68
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: palette.bg,
          padding: "44px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: palette.surface,
            border: `2px solid ${palette.border}`,
            borderRadius: "24px",
            padding: "48px 56px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                color: palette.accent,
                fontSize: "18px",
                letterSpacing: "4px",
                fontFamily: "sans-serif",
                fontWeight: 700,
              }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke={palette.accent}
                strokeWidth="1.8"
              >
                <path d="M12 3v18M3 12h18M6.5 6.5l11 11M17.5 6.5l-11 11" />
              </svg>
              <span>{palette.label}</span>
            </div>

            {guestName ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 20px",
                  borderRadius: "999px",
                  border: `1.5px solid ${palette.accent}`,
                  color: palette.text,
                  fontSize: "20px",
                  fontFamily: "sans-serif",
                }}
              >
                <span>Kepada Yth. {guestName}</span>
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "24px",
                fontSize: "74px",
                fontWeight: 700,
                color: palette.text,
                lineHeight: 1.1,
              }}
            >
              <span>{groom}</span>
              <span style={{ color: palette.accent, fontWeight: 400 }}>&amp;</span>
              <span>{bride}</span>
            </div>

            <div
              style={{
                width: "120px",
                height: "2px",
                backgroundColor: palette.accent,
                display: "flex",
              }}
            />

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                fontFamily: "sans-serif",
              }}
            >
              <span
                style={{
                  fontSize: "26px",
                  color: palette.text,
                  fontWeight: 600,
                }}
              >
                {displayDate}
              </span>
              <span
                style={{
                  fontSize: "21px",
                  color: palette.muted,
                }}
              >
                {location}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: `1px solid ${palette.border}`,
              paddingTop: "20px",
              fontFamily: "sans-serif",
              fontSize: "18px",
              color: palette.muted,
            }}
          >
            <span>Flower Garden Digital Invitation</span>
            <span style={{ color: palette.accent }}>
              {inv?.hashtag?.trim() || (slug ? `/${slug}` : "flower-garden")}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control":
          "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
