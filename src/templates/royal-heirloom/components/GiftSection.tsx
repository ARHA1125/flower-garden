"use client";

import { useState } from "react";
import { CreditCard, Gift, Copy, Check } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface GiftInfo {
  type: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  label?: string;
  address?: string;
  phone?: string;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      setTimeout(() => setStatus("idle"), 2200);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Salin ${label}`}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-body text-xs font-medium transition-transform duration-150 active:scale-[0.98]"
      style={{
        backgroundColor: status === "copied" ? "var(--cover-bg-mid)" : "var(--bg-alt)",
        color: status === "copied" ? "var(--cover-text)" : "var(--ink-strong)",
        border: `1px solid ${
          status === "copied" ? "var(--primary-light)" : "var(--border-strong)"
        }`,
      }}
    >
      {status === "copied" ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Tersalin
        </>
      ) : status === "error" ? (
        "Gagal menyalin"
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Salin Nomor
        </>
      )}
    </button>
  );
}

export default function GiftSection({
  gifts,
  chapterNumber = "07",
}: {
  gifts: GiftInfo[];
  chapterNumber?: string;
}) {
  return (
    <section
      id="chapter-gift"
      data-chapter-id="gift"
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--bg) 88%, transparent) 0%, color-mix(in srgb, var(--bg-alt) 86%, transparent) 100%)",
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
        className="pointer-events-none absolute right-3 top-3 z-0 h-28 w-28 -scale-x-100 select-none opacity-35 sm:right-6 sm:top-6 sm:h-40 sm:w-40"
      />

      <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <ChapterFolio
            number={chapterNumber}
            label="Amplop Digital"
            heading="Tanda Kasih"
            align="left"
          />
          <div className="mt-4">
            <VisualEditTrigger section="gifts" label="Edit Amplop & Kado" />
          </div>
          <p
            data-reveal="card"
            data-reveal-delay="100"
            className="font-body mt-6 text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--ink-muted)" }}
          >
            Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Jika
            Anda berkenan menyampaikan tanda kasih, dapat melalui rekening atau
            alamat berikut.
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/wqt9M.svg`}
            alt=""
            aria-hidden="true"
            data-motion="depth"
            data-depth="-14"
            width={280}
            height={153}
            loading="lazy"
            className="pointer-events-none mt-8 hidden h-40 w-auto select-none opacity-90 lg:block"
          />
        </div>

        <div className="space-y-5 lg:col-span-7">
          {gifts.map((gift, index) => (
            <div
              key={index}
              data-reveal="slip"
              data-reveal-side={index % 2 === 0 ? "left" : "right"}
              data-reveal-delay={String(index * 110)}
            >
              <div
                className="rounded-xl p-6 shadow-sm"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--surface-elevated) 95%, transparent)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                {gift.type === "qris" && gift.address ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <p
                      className="font-body text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--accent-ink)" }}
                    >
                      {gift.label || "Scan QRIS"}
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gift.address}
                      alt="QRIS Amplop Digital"
                      className="h-44 w-44 rounded-lg border border-stone-200 bg-white object-contain p-2"
                    />
                  </div>
                ) : gift.type === "bank" ? (
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-4">
                      <CreditCard
                        className="mt-1 h-5 w-5 shrink-0"
                        style={{ color: "var(--accent-ink)" }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-body text-xs font-semibold" style={{ color: "var(--accent-ink)" }}>
                          {gift.bankName}
                        </p>
                        <p
                          className="font-display mt-1 text-2xl font-semibold tabular-nums"
                          style={{ color: "var(--ink-strong)" }}
                        >
                          {gift.accountNumber}
                        </p>
                        <p className="font-body mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
                          a.n. {gift.accountHolder}
                        </p>
                      </div>
                    </div>

                    {gift.accountNumber && (
                      <div className="shrink-0">
                        <CopyButton
                          text={gift.accountNumber}
                          label={`rekening ${gift.bankName || ""}`}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-4">
                    <Gift
                      className="mt-1 h-5 w-5 shrink-0"
                      style={{ color: "var(--accent-ink)" }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-xl font-semibold" style={{ color: "var(--ink-strong)" }}>
                        {gift.label}
                      </p>
                      <p className="font-body mt-1.5 text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                        {gift.address}
                      </p>
                      {gift.phone && (
                        <p className="font-body mt-2 text-sm font-medium" style={{ color: "var(--accent-ink)" }}>
                          {gift.phone}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
