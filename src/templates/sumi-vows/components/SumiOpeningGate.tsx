"use client";

import Image from "next/image";
import { Calendar, MailOpen, MapPin } from "lucide-react";
import {
  SUMI_VECTOR_BASE,
  SUMI_WEDDING_CONFIG,
} from "@/templates/sumi-vows/config/wedding";
import { SumiPhotoFrame } from "@/templates/sumi-vows/components/SumiEditorialPlates";

export type SumiGatePhase = "sealed" | "unsealing" | "opened";

interface SumiOpeningGateProps {
  phase: SumiGatePhase;
  guestName: string;
  groomName?: string;
  brideName?: string;
  dateDisplay?: string;
  locationDisplay?: string;
  onOpen: () => void;
}

export function SumiOpeningGate({
  phase,
  guestName,
  groomName,
  brideName,
  dateDisplay,
  locationDisplay,
  onOpen,
}: SumiOpeningGateProps) {
  if (phase === "opened") return null;

  const isUnsealing = phase === "unsealing";

  return (
    <div
      className={`sumi-gate ${isUnsealing ? "is-unsealing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sumi-gate-title"
    >
      {/* Left & Right Bi-Fold Archival Cotton-Paper Folio Doors */}
      <div className="sumi-gate__door sumi-gate__door--left" aria-hidden="true">
        <div className="sumi-gate__door-hatch" />
        <div className="sumi-gate__door-border" />
      </div>
      <div className="sumi-gate__door sumi-gate__door--right" aria-hidden="true">
        <div className="sumi-gate__door-hatch" />
        <div className="sumi-gate__door-border" />
      </div>

      {/* Central Vertical Seam Line */}
      <span className="sumi-gate__seam" aria-hidden="true" />

      {/* Center Invitation Folio Card */}
      <div className="sumi-gate__card">
        <button
          type="button"
          className="sumi-gate__seal-trigger"
          onClick={onOpen}
          disabled={isUnsealing}
          aria-label="Buka segel dan masuk ke undangan pernikahan"
        >
          <Image
            src={`${SUMI_VECTOR_BASE}/hanko-wedding-seal.svg`}
            alt=""
            width={58}
            height={58}
            unoptimized
            className="sumi-gate__seal-img"
            aria-hidden="true"
          />
        </button>

        <p className="sumi-arabic-phrase" dir="rtl" lang="ar">
          {SUMI_WEDDING_CONFIG.basmalah}
        </p>

        <p className="sumi-eyebrow">Walimatul &apos;Urs / Undangan Pernikahan</p>

        <h1 id="sumi-gate-title" className="sumi-gate__title">
          <span>{groomName || SUMI_WEDDING_CONFIG.groom.firstName}</span>
          <span className="sumi-gate__amp" aria-hidden="true">
            &amp;
          </span>
          <span>{brideName || SUMI_WEDDING_CONFIG.bride.firstName}</span>
        </h1>

        <div className="sumi-gate__portrait-mat">
          <SumiPhotoFrame
            src={SUMI_WEDDING_CONFIG.coverPhoto.src}
            alt={SUMI_WEDDING_CONFIG.coverPhoto.alt}
            fallbackMotif="cranes"
            sizes="(max-width: 600px) 76vw, 300px"
            priority
            objectPosition="center 22%"
            className="sumi-gate__portrait"
          />
        </div>

        <div className="sumi-gate__guest-box">
          <span className="sumi-gate__guest-label">
            Kepada Yth. Bapak/Ibu/Saudara/i
          </span>
          <strong className="sumi-gate__guest-name">
            {guestName || "Tamu Undangan"}
          </strong>
        </div>

        <div className="sumi-gate__meta">
          <span>
            <Calendar className="sumi-icon-sm" aria-hidden="true" />
            {dateDisplay || SUMI_WEDDING_CONFIG.dateDisplay}
          </span>
          <span>
            <MapPin className="sumi-icon-sm" aria-hidden="true" />
            {locationDisplay || "Yogyakarta"}
          </span>
        </div>

        <button
          type="button"
          className="sumi-cta-primary sumi-gate__open-btn"
          onClick={onOpen}
          disabled={isUnsealing}
        >
          <MailOpen className="sumi-icon" aria-hidden="true" />
          <span>{isUnsealing ? "Membuka Undangan..." : "Buka Undangan"}</span>
        </button>
      </div>
    </div>
  );
}
