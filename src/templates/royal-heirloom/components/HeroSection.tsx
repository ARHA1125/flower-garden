"use client";

import { ArrowDown } from "lucide-react";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface HeroProps {
  groomName: string;
  brideName: string;
  date: string;
  openingGreeting?: string;
  openingDescription?: string;
  chapterNumber?: string;
  onExploreNext?: () => void;
}

export default function HeroSection({
  groomName,
  brideName,
  date,
  openingGreeting,
  openingDescription,
  chapterNumber = "01",
  onExploreNext,
}: HeroProps) {
  const dateObj = new Date(date);
  const formattedDay = dateObj.toLocaleDateString("id-ID", {
    weekday: "long",
  });
  const formattedDate = dateObj.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section
      id="chapter-opening"
      data-chapter-id="opening"
      className="chapter-surface relative flex min-h-[100dvh] flex-col justify-between overflow-x-clip px-4 pb-24 pt-7 sm:px-8 sm:pb-20 sm:pt-10 lg:px-16"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--bg-alt) 82%, transparent) 0%, color-mix(in srgb, var(--bg) 74%, transparent) 100%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/r3Fok.webp`}
        alt=""
        aria-hidden="true"
        width={1480}
        height={840}
        decoding="async"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover opacity-[0.14]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        className="pointer-events-none absolute left-2 top-2 z-0 h-32 w-32 select-none opacity-45 sm:left-5 sm:top-5 sm:h-44 sm:w-44"
      />

      <header
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-3.5 sm:pb-4"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center gap-3">
          <span
            className="font-display text-sm font-semibold tabular-nums"
            style={{ color: "var(--accent-ink)" }}
          >
            Bab {chapterNumber}
          </span>
          <span
            aria-hidden="true"
            className="h-px w-8"
            style={{ backgroundColor: "var(--primary)" }}
          />
          <span className="font-body text-sm" style={{ color: "var(--ink-muted)" }}>
            Pembukaan
          </span>
        </div>

        <p
          className="font-body text-sm sm:text-base"
          style={{ color: "var(--ink-strong)" }}
          lang="ar"
          dir="rtl"
        >
          بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
        </p>
      </header>

      <div className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-end gap-10 py-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-8" data-motion="depth" data-depth="-18">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <p
              data-reveal="fade"
              className="font-body text-base font-medium sm:text-lg"
              style={{ color: "var(--accent-ink)" }}
            >
              {openingGreeting || "Assalamualaikum Warahmatullahi Wabarakatuh"}
            </p>
            <VisualEditTrigger section="cover" label="Edit Nama & Pembuka" />
          </div>

          <h1
            className="display-heading mt-4 font-semibold sm:mt-5"
            style={{
              fontSize: "clamp(2.35rem, 9.5vw, 6.75rem)",
              color: "var(--ink-strong)",
            }}
          >
            <span className="block overflow-hidden pb-1">
              <span data-reveal="mask" data-reveal-delay="80" className="block">
                {groomName}
              </span>
            </span>

            <span className="my-2 flex items-center gap-5 sm:my-3">
              <span
                aria-hidden="true"
                className="h-px w-14 sm:w-24"
                style={{ backgroundColor: "var(--primary)" }}
              />
              <span
                data-reveal="fade"
                data-reveal-delay="140"
                className="font-display font-normal italic"
                style={{
                  fontSize: "clamp(2rem, 5vw, 3.75rem)",
                  color: "var(--accent-ink)",
                }}
              >
                &amp;
              </span>
              <span
                aria-hidden="true"
                className="h-px flex-1 max-w-[140px]"
                style={{ backgroundColor: "var(--border-hairline)" }}
              />
            </span>

            <span className="block overflow-hidden pb-2">
              <span
                data-reveal="mask"
                data-reveal-delay="180"
                className="editorial-highlight block"
              >
                {brideName}
              </span>
            </span>
          </h1>
        </div>

        <div
          data-motion="depth"
          data-depth="16"
          className="flex flex-col justify-end border-l-0 pt-2 lg:col-span-4 lg:border-l lg:pl-8 lg:pt-0"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="space-y-2">
            <VisualEditTrigger section="cover" label="Edit Deskripsi" />
            <p
              data-reveal="card"
              data-reveal-delay="220"
              className="font-body text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--ink-muted)" }}
            >
              {openingDescription ||
                "Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk turut merayakan hari bahagia pernikahan kami."}
            </p>
          </div>

          <div
            data-reveal="card"
            data-reveal-delay="300"
            className="mt-7 rounded-xl px-5 py-4"
            style={{
              backgroundColor: "color-mix(in srgb, var(--surface-paper) 88%, transparent)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <p className="font-body text-xs font-medium" style={{ color: "var(--accent-ink)" }}>
              {formattedDay}
            </p>
            <p
              className="font-display mt-1 text-2xl font-semibold sm:text-3xl"
              style={{ color: "var(--ink-strong)" }}
            >
              {formattedDate}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-start gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-body text-xs sm:text-sm" style={{ color: "var(--ink-muted)" }}>
          Gulir ke bawah untuk mengikuti setiap bab cerita
        </p>

        {onExploreNext && (
          <button
            type="button"
            onClick={onExploreNext}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 font-body text-xs font-medium transition-transform duration-200 hover:translate-y-0.5 active:scale-[0.98] sm:text-sm"
            style={{
              backgroundColor: "var(--cover-bg-mid)",
              color: "var(--cover-text)",
              border: "1px solid var(--primary-light)",
            }}
          >
            Mulai Cerita
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
