"use client";

import { MapPin, Clock, Calendar, Shirt, ExternalLink } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import {
  EventCalendarButtons,
  LiveStreamPanel,
} from "@/components/EventExtras";
import type { InvitationLiveStreamContent } from "@/lib/api";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface EventInfo {
  date: string;
  time: string;
  endTime: string;
  venue: string;
  address: string;
  mapsUrl: string;
  dressCode?: string;
}

function EventTimelineBlock({
  stepNumber,
  title,
  event,
  coupleNames,
  filename,
  side,
  editSection,
}: {
  stepNumber: string;
  title: string;
  event: EventInfo;
  coupleNames: string;
  filename: string;
  side: "left" | "right";
  editSection: "akad" | "resepsi";
}) {
  const formattedDate = new Date(event.date).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hasValidMap = Boolean(
    event.mapsUrl &&
      event.mapsUrl !== "#" &&
      (event.mapsUrl.startsWith("http://") || event.mapsUrl.startsWith("https://"))
  );

  return (
    <article
      data-reveal="bifold"
      data-reveal-delay={side === "right" ? "140" : "0"}
      className={`relative rounded-2xl p-6 sm:p-9 ${
        side === "right" ? "md:mt-16" : ""
      }`}
      style={{
        backgroundColor: "color-mix(in srgb, var(--surface-elevated) 92%, transparent)",
        border: "1px solid var(--border-strong)",
      }}
    >
      <div
        className="flex items-baseline justify-between gap-4 border-b pb-4"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h3
          className="display-heading font-semibold"
          style={{
            fontSize: "clamp(1.75rem, 3.5vw, 2.4rem)",
            color: "var(--ink-strong)",
          }}
        >
          {title}
        </h3>
        <div className="flex items-center gap-2">
          <VisualEditTrigger
            section={editSection}
            label={editSection === "akad" ? "Edit Akad" : "Edit Resepsi"}
          />
          <span
            className="font-display text-lg font-semibold tabular-nums"
            style={{ color: "var(--accent-ink)" }}
          >
            {stepNumber}
          </span>
        </div>
      </div>

      <div className="mt-6 flex items-baseline gap-3">
        <Clock
          className="h-4 w-4 shrink-0 translate-y-0.5"
          style={{ color: "var(--accent-ink)" }}
          aria-hidden="true"
        />
        <p
          className="font-display text-2xl font-semibold tabular-nums sm:text-3xl"
          style={{ color: "var(--ink-strong)" }}
        >
          {event.time} - {event.endTime}{" "}
          <span
            className="font-body text-sm font-normal"
            style={{ color: "var(--ink-muted)" }}
          >
            WIB
          </span>
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex items-start gap-3">
          <Calendar
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ color: "var(--accent-ink)" }}
            aria-hidden="true"
          />
          <p
            className="font-body text-sm font-medium sm:text-base"
            style={{ color: "var(--ink-strong)" }}
          >
            {formattedDate}
          </p>
        </div>

        <div className="flex items-start gap-3">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ color: "var(--accent-ink)" }}
            aria-hidden="true"
          />
          <div>
            <p
              className="font-body text-sm font-semibold sm:text-base"
              style={{ color: "var(--ink-strong)" }}
            >
              {event.venue}
            </p>
            <p
              className="font-body mt-1 text-sm leading-relaxed"
              style={{ color: "var(--ink-muted)" }}
            >
              {event.address}
            </p>
          </div>
        </div>

        {event.dressCode && (
          <div className="flex items-start gap-3">
            <Shirt
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: "var(--accent-ink)" }}
              aria-hidden="true"
            />
            <p className="font-body text-sm" style={{ color: "var(--ink-muted)" }}>
              <span className="font-semibold" style={{ color: "var(--ink-strong)" }}>
                Busana:{" "}
              </span>
              {event.dressCode}
            </p>
          </div>
        )}
      </div>

      {hasValidMap && (
        <a
          href={event.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-7 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-body text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
          style={{
            backgroundColor: "var(--cover-bg-mid)",
            color: "var(--cover-text)",
            border: "1px solid var(--primary-light)",
          }}
        >
          Buka Peta Lokasi
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      )}

      <EventCalendarButtons
        variant="royal"
        filename={filename}
        event={{
          title: `${title} — ${coupleNames}`,
          date: event.date,
          startTime: event.time,
          endTime: event.endTime,
          location: [event.venue, event.address].filter(Boolean).join(", "),
          fallbackIso: event.date,
        }}
      />
    </article>
  );
}

export default function EventSection({
  akad,
  resepsi,
  coupleNames = "Mempelai",
  liveStream,
  chapterNumber = "04",
}: {
  akad: EventInfo;
  resepsi: EventInfo;
  coupleNames?: string;
  liveStream?: InvitationLiveStreamContent;
  chapterNumber?: string;
}) {
  return (
    <section
      id="chapter-events"
      data-chapter-id="events"
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg) 78%, transparent)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/r3Fok.webp`}
        alt=""
        aria-hidden="true"
        width={1480}
        height={840}
        loading="lazy"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover opacity-[0.14]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/zWi0a.svg`}
        alt=""
        aria-hidden="true"
        data-motion="arch-expand"
        data-motion-centered="true"
        width={240}
        height={296}
        loading="lazy"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[620px] w-auto -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.12] sm:h-[760px]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/zWi0a.svg`}
        alt=""
        aria-hidden="true"
        data-motion="arch-expand"
        data-motion-centered="true"
        width={240}
        height={296}
        loading="lazy"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[440px] w-auto -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.18] sm:h-[540px]"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <ChapterFolio
          number={chapterNumber}
          label="Rangkaian Acara"
          heading="Waktu & Tempat"
          align="center"
        />

        <div className="relative mt-12 md:mt-16">
          <div
            aria-hidden="true"
            data-motion="timeline-spine"
            data-motion-centered="true"
            className="pointer-events-none absolute bottom-8 left-1/2 top-8 hidden w-px origin-top -translate-x-1/2 md:block"
            style={{ backgroundColor: "var(--border-strong)" }}
          />

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-14">
            <EventTimelineBlock
              stepNumber="01"
              title="Akad Nikah"
              event={akad}
              coupleNames={coupleNames}
              filename="akad-nikah.ics"
              side="left"
              editSection="akad"
            />
            <EventTimelineBlock
              stepNumber="02"
              title="Resepsi"
              event={resepsi}
              coupleNames={coupleNames}
              filename="resepsi.ics"
              side="right"
              editSection="resepsi"
            />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex justify-end">
              <VisualEditTrigger section="livestream" label="Edit Live Stream" />
            </div>
            <LiveStreamPanel
              variant="royal"
              liveStream={liveStream}
              coupleNames={coupleNames}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
