"use client";

import { ArrowUp } from "lucide-react";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

export default function FooterSection({
  hashtag,
  footerText,
  hidePoweredBy = false,
  customFooterCredit,
  onBackToTop,
}: {
  hashtag: string;
  footerText: string;
  hidePoweredBy?: boolean;
  customFooterCredit?: string;
  onBackToTop?: () => void;
}) {
  return (
    <footer className="chapter-surface surface-dark relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="h-20"
        style={{
          background:
            "linear-gradient(to bottom, color-mix(in srgb, var(--bg) 82%, transparent), color-mix(in srgb, var(--cover-bg-mid) 88%, transparent))",
        }}
      />

      <div
        className="relative px-5 pb-28 pt-16 text-center sm:px-8 lg:pb-20"
        style={{
          background:
            "radial-gradient(ellipse 72% 54% at 50% 38%, color-mix(in srgb, var(--primary-light) 16%, transparent) 0%, transparent 72%), linear-gradient(180deg, color-mix(in srgb, var(--cover-bg-mid) 88%, transparent) 0%, color-mix(in srgb, var(--cover-bg) 94%, transparent) 100%)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
          alt=""
          aria-hidden="true"
          width={280}
          height={280}
          loading="lazy"
          className="pointer-events-none absolute left-3 top-3 h-28 w-28 select-none opacity-35 sm:h-40 sm:w-40"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
          alt=""
          aria-hidden="true"
          width={280}
          height={280}
          loading="lazy"
          className="pointer-events-none absolute bottom-3 right-3 h-28 w-28 -scale-x-100 -scale-y-100 select-none opacity-35 sm:h-40 sm:w-40"
        />

        <div className="relative z-10 mx-auto max-w-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/uHa3u.svg`}
            alt=""
            aria-hidden="true"
            width={280}
            height={153}
            loading="lazy"
            className="pointer-events-none mx-auto mb-6 h-16 w-auto select-none opacity-85 sm:h-20"
          />

          <p
            className="font-body text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--cover-ink-muted)" }}
          >
            Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila
            Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.
          </p>

          <p
            className="font-body mt-7 text-base"
            style={{ color: "var(--primary-light)" }}
            lang="ar"
            dir="rtl"
          >
            اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ
          </p>

          <p
            className="font-body mt-4 text-sm font-medium"
            style={{ color: "var(--cover-ink-muted)" }}
          >
            Wassalamualaikum Warahmatullahi Wabarakatuh
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
            alt=""
            aria-hidden="true"
            width={320}
            height={96}
            loading="lazy"
            className="pointer-events-none mx-auto my-6 h-9 w-auto select-none opacity-85"
          />

          <div className="mb-4 flex justify-center">
            <VisualEditTrigger section="footer" label="Edit Penutup & Hashtag" />
          </div>

          <p
            className="display-heading font-semibold"
            style={{
              fontSize: "clamp(1.85rem, 5vw, 3rem)",
              color: "var(--cover-text)",
            }}
          >
            {footerText}
          </p>

          {hashtag && (
            <p
              className="font-body mt-3 text-sm font-medium"
              style={{ color: "var(--primary-light)" }}
            >
              {hashtag}
            </p>
          )}

          {onBackToTop && (
            <button
              type="button"
              onClick={onBackToTop}
              className="mt-9 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 font-body text-xs font-medium transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              style={{
                border: "1px solid var(--primary-light)",
                color: "var(--cover-text)",
                backgroundColor:
                  "color-mix(in srgb, var(--primary-light) 12%, transparent)",
              }}
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Pembukaan
            </button>
          )}

          {(!hidePoweredBy || customFooterCredit?.trim()) && (
            <p
              className="font-body mt-8 text-[11px] tracking-wider opacity-70"
              style={{ color: "var(--cover-ink-muted)" }}
            >
              {hidePoweredBy
                ? customFooterCredit?.trim()
                : "Powered by Flower Garden"}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
