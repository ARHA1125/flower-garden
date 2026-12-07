"use client";

import { CalendarPlus, Download, ExternalLink, Radio, Video } from "lucide-react";
import type { InvitationLiveStreamContent } from "@/lib/api";
import {
  buildGoogleCalendarUrl,
  downloadEventIcs,
  parseYouTubeEmbedUrl,
  type CalendarEventInput,
} from "@/lib/invitation-helpers";

type CalendarVariant = "royal" | "sumi" | "sumi-dark" | "polaroid";

export function EventCalendarButtons({
  event,
  filename,
  variant = "royal",
}: {
  event: CalendarEventInput;
  filename: string;
  variant?: CalendarVariant;
}) {
  const googleUrl = buildGoogleCalendarUrl(event);

  const btnStyle =
    variant === "royal"
      ? {
          border: "1px solid var(--border-strong)",
          color: "var(--text)",
          backgroundColor: "color-mix(in srgb, var(--bg-soft) 75%, transparent)",
        }
      : variant === "sumi-dark"
        ? {
            border: "1px solid var(--sumi-dark-hairline)",
            color: "var(--sumi-dark-text)",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
          }
        : variant === "sumi"
          ? {
              border: "1px solid var(--ink-hairline)",
              color: "var(--ink-primary)",
              backgroundColor: "var(--paper-elevated)",
            }
          : {
              border: "1.5px solid var(--ks-ink-border)",
              color: "var(--ks-ink)",
              backgroundColor: "var(--ks-paper)",
            };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={btnStyle}
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-80"
      >
        <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Google Calendar</span>
      </a>
      <button
        type="button"
        onClick={() => downloadEventIcs(event, filename)}
        style={btnStyle}
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-80"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Simpan .ICS</span>
      </button>
    </div>
  );
}

export function LiveStreamPanel({
  liveStream,
  coupleNames,
  variant = "royal",
}: {
  liveStream?: InvitationLiveStreamContent;
  coupleNames: string;
  variant?: "royal" | "sumi" | "polaroid";
}) {
  const rawUrl = liveStream?.url?.trim();
  if (!liveStream?.enabled || !rawUrl) return null;

  const embedUrl = parseYouTubeEmbedUrl(rawUrl);
  const platformLabel =
    liveStream.platform === "instagram"
      ? "Instagram Live"
      : liveStream.platform === "zoom"
        ? "Zoom Meeting"
        : "YouTube Live";

  const cardClass =
    variant === "royal"
      ? "mt-10 rounded-3xl p-6 sm:p-8"
      : variant === "sumi"
        ? "mt-10 rounded-2xl p-6 sm:p-8"
        : "mt-8 rounded-3xl p-6 sm:p-8";

  const cardStyle =
    variant === "royal"
      ? {
          backgroundColor: "color-mix(in srgb, var(--bg-soft) 92%, transparent)",
          border: "1px solid var(--border)",
          color: "var(--text)",
        }
      : variant === "sumi"
        ? {
            backgroundColor: "var(--paper-plate)",
            border: "1px solid var(--ink-hairline)",
            color: "var(--ink-primary)",
          }
        : {
            backgroundColor: "var(--ks-paper)",
            border: "2px solid var(--ks-ink-border)",
            color: "var(--ks-ink)",
            boxShadow: "var(--ks-shadow)",
          };

  const accentColor =
    variant === "royal"
      ? "var(--primary-dark)"
      : variant === "sumi"
        ? "var(--vermilion-accent)"
        : "var(--ks-coral)";

  return (
    <section
      aria-label="Live Streaming Acara"
      className={cardClass}
      style={cardStyle}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="space-y-1">
          <p
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: accentColor }}
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Streaming · {platformLabel}</span>
          </p>
          <h3 className="text-lg font-semibold sm:text-xl">
            Saksikan Pernikahan {coupleNames}
          </h3>
          {liveStream.timeLabel && (
            <p className="text-xs opacity-75">{liveStream.timeLabel}</p>
          )}
        </div>

        <a
          href={rawUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-85"
          style={
            variant === "royal"
              ? {
                  backgroundColor: "var(--cover-bg-mid)",
                  color: "var(--cover-text)",
                  border: "1px solid var(--primary-light)",
                }
              : variant === "sumi"
                ? {
                    backgroundColor: "var(--vermilion-fill)",
                    color: "#ffffff",
                  }
                : {
                    backgroundColor: "var(--ks-ink)",
                    color: "var(--ks-cotton)",
                  }
          }
        >
          <Video className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tonton Live Streaming</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      {liveStream.note && (
        <p className="mb-4 text-xs leading-relaxed opacity-80">
          {liveStream.note}
        </p>
      )}

      {embedUrl && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-black/10 bg-black">
          <iframe
            src={embedUrl}
            title={`Live Streaming ${coupleNames}`}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      )}
    </section>
  );
}
