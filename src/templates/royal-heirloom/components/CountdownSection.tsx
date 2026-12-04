"use client";

import { useState, useEffect } from "react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";

function getTimeLeft(targetDate: string) {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    finished: false,
  };
}

export default function CountdownSection({
  date,
  chapterNumber = "05",
}: {
  date: string;
  chapterNumber?: string;
}) {
  const [time, setTime] = useState<ReturnType<typeof getTimeLeft> | null>(null);

  useEffect(() => {
    const tick = () => setTime(getTimeLeft(date));
    const immediate = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [date]);

  const mounted = time !== null;
  const units = [
    { value: time?.days ?? 0, label: "Hari" },
    { value: time?.hours ?? 0, label: "Jam" },
    { value: time?.minutes ?? 0, label: "Menit" },
    { value: time?.seconds ?? 0, label: "Detik" },
  ];

  return (
    <section
      id="chapter-countdown"
      data-chapter-id="countdown"
      className="chapter-surface surface-dark relative flex min-h-[76dvh] items-center overflow-x-clip px-4 py-16 sm:min-h-[86dvh] sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        background:
          "radial-gradient(circle at 50% 48%, color-mix(in srgb, var(--primary-light) 16%, transparent) 0%, transparent 62%), linear-gradient(180deg, color-mix(in srgb, var(--cover-bg) 84%, transparent) 0%, color-mix(in srgb, var(--cover-bg-mid) 78%, transparent) 50%, color-mix(in srgb, var(--cover-bg) 86%, transparent) 100%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/TsUCv.svg`}
        alt=""
        aria-hidden="true"
        data-motion="compass-spin"
        data-motion-centered="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 select-none opacity-30 sm:h-[600px] sm:w-[600px]"
      />

      <div className="relative z-10 mx-auto w-full max-w-4xl text-center">
        <ChapterFolio
          number={chapterNumber}
          label="Hitung Mundur"
          heading="Menuju Hari Bahagia"
          align="center"
          tone="dark"
        />

        <div
          data-motion="timepiece-zoom"
          className="mt-12 grid grid-cols-2 rounded-2xl sm:mt-16 sm:grid-cols-4"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--cover-bg-mid) 78%, transparent)",
            border:
              "1px solid color-mix(in srgb, var(--primary-light) 42%, transparent)",
          }}
        >
          {units.map((unit, idx) => (
            <div
              key={unit.label}
              data-reveal="card"
              data-reveal-delay={String(idx * 80)}
              className={`px-4 py-8 sm:py-11 ${
                idx > 0 ? "sm:border-l" : ""
              } ${idx % 2 === 1 ? "border-l" : ""} ${
                idx >= 2 ? "border-t sm:border-t-0" : ""
              }`}
              style={{
                borderColor:
                  "color-mix(in srgb, var(--primary-light) 22%, transparent)",
              }}
            >
              <p
                className="font-display font-semibold tabular-nums leading-none"
                style={{
                  fontSize: "clamp(2.65rem, 7.5vw, 5rem)",
                  color: "var(--primary-light)",
                }}
              >
                {mounted ? String(unit.value).padStart(2, "0") : "--"}
              </p>
              <p
                className="font-body mt-3 text-xs font-medium tracking-wider uppercase sm:text-sm"
                style={{ color: "var(--cover-ink-muted)" }}
              >
                {unit.label}
              </p>
            </div>
          ))}
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
          alt=""
          aria-hidden="true"
          width={320}
          height={96}
          loading="lazy"
          className="pointer-events-none mx-auto mt-8 h-8 w-auto select-none opacity-80"
        />

        <p
          data-reveal="fade"
          data-reveal-delay="200"
          className="font-body mt-5 text-sm italic sm:text-base"
          style={{ color: "var(--cover-ink-muted)" }}
        >
          {mounted && time?.finished
            ? "Hari bahagia yang dinantikan telah tiba."
            : "Kehadiran serta doa restu Anda adalah kebahagiaan bagi kami."}
        </p>
      </div>
    </section>
  );
}
