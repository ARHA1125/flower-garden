"use client";

import Image from "next/image";
import { MailOpen } from "lucide-react";
import {
  KOREAN_SCRAPBOOK_CONFIG,
  PD_ASSET_BASE,
} from "@/templates/polaroid-doodle/config/wedding";

export type EnvelopeGatePhase = "sealed" | "opening" | "opened";

interface PolaroidOpeningGateProps {
  phase: EnvelopeGatePhase;
  guestName: string;
  coupleShort?: string;
  dateDisplay?: string;
  locationDisplay?: string;
  calmMotion: boolean;
  onOpen: () => void;
}

export function PolaroidOpeningGate({
  phase,
  guestName,
  coupleShort,
  dateDisplay,
  locationDisplay,
  calmMotion,
  onOpen,
}: PolaroidOpeningGateProps) {
  if (phase === "opened") return null;

  const isOpening = phase === "opening";
  const sealSrc = calmMotion
    ? `${PD_ASSET_BASE}/animations/doodle-seal-float-poster.png`
    : `${PD_ASSET_BASE}/animations/doodle-seal-float.webp`;

  return (
    <div
      className={`ks-envelope-stage ${isOpening ? "is-opening" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ks-envelope-title"
    >
      <div className="ks-envelope-desk">
        <p className="ks-envelope-bismillah" dir="rtl" lang="ar">
          {KOREAN_SCRAPBOOK_CONFIG.basmalah}
        </p>

        {/* Interactive 3D Folding Korean Stationery Envelope */}
        <div className="ks-envelope-wrap">
          {/* Inner Invitation Slip + Mini Polaroid that glides UP out of the pocket */}
          <div className="ks-envelope-letter" aria-hidden="true">
            <div className="ks-envelope-letter__photo">
              <Image
                src={KOREAN_SCRAPBOOK_CONFIG.heroPoster.leftPolaroid.src}
                alt=""
                fill
                sizes="160px"
                priority
                unoptimized
                className="ks-img-cover"
              />
            </div>
            <span className="ks-envelope-letter__names">
              {coupleShort || KOREAN_SCRAPBOOK_CONFIG.coupleShort}
            </span>
            <span className="ks-envelope-letter__date">
              {KOREAN_SCRAPBOOK_CONFIG.dateStamp}
            </span>
          </div>

          {/* Envelope Body & Address Label */}
          <div className="ks-envelope-body">
            <div className="ks-envelope-postmark">
              <span>BDG · ID</span>
              <span>{KOREAN_SCRAPBOOK_CONFIG.dateStamp}</span>
            </div>

            <div className="ks-envelope-pocket">
              <p className="ks-envelope-eyebrow">Undangan Walimatul &apos;Urs</p>
              <h1 id="ks-envelope-title" className="ks-envelope-couple">
                {coupleShort || KOREAN_SCRAPBOOK_CONFIG.coupleShort}
              </h1>

              <div className="ks-envelope-recipient">
                <span className="ks-envelope-recipient__label">
                  Kepada Yth.
                </span>
                <strong className="ks-envelope-recipient__name">
                  {guestName || "Tamu Undangan"}
                </strong>
              </div>
            </div>

            {/* 3D Folding Top Flap */}
            <div className="ks-envelope-flap" aria-hidden="true">
              <svg
                viewBox="0 0 420 155"
                preserveAspectRatio="none"
                className="ks-envelope-flap__svg"
              >
                <path
                  d="M 2 2 L 210 142 L 418 2 Z"
                  fill="#F7F2E8"
                  stroke="#1F242D"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M 24 12 L 210 128 L 396 12"
                  fill="none"
                  stroke="#8BAAD4"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
              </svg>
            </div>

            {/* Clickable AniCraft Scalloped Postage Wax Seal */}
            <button
              type="button"
              className="ks-envelope-seal"
              onClick={onOpen}
              disabled={isOpening}
              aria-label="Ketuk segel untuk membuka undangan"
            >
              <Image
                src={sealSrc}
                alt=""
                width={82}
                height={82}
                unoptimized
                className="ks-envelope-seal__img"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="ks-btn-ink ks-envelope-cta"
          onClick={onOpen}
          disabled={isOpening}
        >
          <MailOpen className="ks-icon" aria-hidden="true" />
          <span>
            {isOpening ? "Membuka Amplop..." : "Buka Amplop Undangan"}
          </span>
        </button>

        <p className="ks-envelope-hint">
          {dateDisplay || KOREAN_SCRAPBOOK_CONFIG.dateDisplay} ·{" "}
          {locationDisplay || KOREAN_SCRAPBOOK_CONFIG.locationShort}
        </p>
      </div>
    </div>
  );
}
