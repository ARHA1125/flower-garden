"use client";

import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface Quote {
  text: string;
  source: string;
}

interface QuoteSectionProps {
  quotes: Quote[];
  chapterNumber?: string;
}

export default function QuoteSection({
  quotes,
  chapterNumber = "02",
}: QuoteSectionProps) {
  return (
    <section
      id="chapter-verse"
      data-chapter-id="verse"
      className="chapter-surface surface-dark relative flex min-h-[78dvh] items-center overflow-x-clip px-4 py-16 sm:min-h-[92dvh] sm:px-8 sm:py-28 lg:py-32"
      style={{
        background:
          "radial-gradient(ellipse 75% 58% at 50% 42%, color-mix(in srgb, var(--primary-light) 18%, transparent), transparent 72%), linear-gradient(180deg, color-mix(in srgb, var(--cover-bg) 82%, transparent) 0%, color-mix(in srgb, var(--cover-bg-mid) 76%, transparent) 50%, color-mix(in srgb, var(--cover-bg) 86%, transparent) 100%)",
      }}
    >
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
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[560px] w-auto -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.2] sm:h-[700px]"
      />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute bottom-4 right-4 z-0 h-32 w-32 -scale-x-100 -scale-y-100 select-none opacity-35 sm:bottom-8 sm:right-8 sm:h-44 sm:w-44"
      />

      <span
        aria-hidden="true"
        data-motion="depth"
        data-depth="-28"
        data-motion-centered="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-display font-bold tabular-nums opacity-[0.07]"
        style={{
          fontSize: "clamp(10rem, 28vw, 22rem)",
          color: "var(--primary-light)",
          lineHeight: 0.85,
        }}
      >
        {chapterNumber}
      </span>

      <div className="relative z-10 mx-auto w-full max-w-3xl text-center">
        <ChapterFolio
          number={chapterNumber}
          label="Tanda Kebesaran"
          heading="Ayat & Doa"
          align="center"
          tone="dark"
        />
        <div className="mt-4 flex justify-center">
          <VisualEditTrigger section="quote" label="Edit Ayat & Kutipan" />
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
          alt=""
          aria-hidden="true"
          width={320}
          height={96}
          loading="lazy"
          className="pointer-events-none mx-auto mt-5 h-9 w-auto select-none opacity-90"
        />

        <div className="mt-10 space-y-10 sm:mt-14">
          {quotes.map((quote, index) => {
            const words = quote.text.trim().split(/\s+/);
            return (
              <figure
                key={index}
                data-motion="depth"
                data-depth="12"
                className="rounded-2xl px-6 py-9 sm:px-12 sm:py-12"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--cover-bg-mid) 78%, transparent)",
                  border:
                    "1px solid color-mix(in srgb, var(--primary-light) 34%, transparent)",
                }}
              >
                <blockquote
                  data-scrub-words
                  className="font-display text-xl font-medium leading-[1.6] sm:text-3xl sm:leading-[1.52]"
                  style={{ color: "var(--cover-text)" }}
                >
                  {words.map((word, wIdx) => (
                    <span
                      key={wIdx}
                      className="scrub-word scrub-word-dark mr-[0.28em]"
                    >
                      {word}
                    </span>
                  ))}
                </blockquote>

                <figcaption
                  data-reveal="fade"
                  data-reveal-delay="120"
                  className="mt-8 flex items-center justify-center gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="h-px w-8"
                    style={{ backgroundColor: "var(--primary-light)" }}
                  />
                  <span
                    className="font-body text-sm font-semibold"
                    style={{ color: "var(--primary-light)" }}
                  >
                    {quote.source}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px w-8"
                    style={{ backgroundColor: "var(--primary-light)" }}
                  />
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
