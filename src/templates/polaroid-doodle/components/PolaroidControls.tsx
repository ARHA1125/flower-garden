"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Maximize2, Minus, Plus, RotateCw } from "lucide-react";
import type { PolaroidDeckPhoto } from "@/templates/polaroid-doodle/config/wedding";

export function PolaroidPhotoWindow({
  src,
  alt,
  sizes = "(max-width: 768px) 90vw, 440px",
  priority = false,
  objectPosition = "center 22%",
  className = "",
}: {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  objectPosition?: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  return (
    <div className={`ks-photo-win ${className}`.trim()}>
      {showFallback ? (
        <div className="ks-photo-fallback" aria-hidden="true">
          <svg viewBox="0 0 240 280" className="ks-photo-fallback__svg">
            <rect width="240" height="280" fill="#F4EFE6" />
            <circle
              cx="120"
              cy="126"
              r="38"
              fill="#DCE7F5"
              stroke="#1F242D"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
            <path
              d="M 88 188 Q 120 166 152 188"
              fill="none"
              stroke="#1F242D"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          className="ks-photo-win__img"
          style={{ objectPosition }}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}

interface InteractivePolaroidDeckProps {
  photos: readonly PolaroidDeckPhoto[];
  onOpenLightbox: (index: number) => void;
  onCardFlip?: () => void;
}

export function InteractivePolaroidDeck({
  photos,
  onOpenLightbox,
  onCardFlip,
}: InteractivePolaroidDeckProps) {
  const [topIndex, setTopIndex] = useState(0);
  const [flipping, setFlipping] = useState(false);

  const total = photos.length;
  const activePhoto = photos[topIndex] ?? photos[0];

  const handleNext = () => {
    if (flipping) return;
    setFlipping(true);
    onCardFlip?.();
    window.setTimeout(() => {
      setTopIndex((prev) => (prev + 1) % total);
      setFlipping(false);
    }, 240);
  };

  return (
    <div className="ks-deck">
      <div className="ks-deck-stage">
        {photos.map((photo, idx) => {
          const offset = (idx - topIndex + total) % total;
          const isTop = offset === 0;
          const zIndex = total - offset;
          const stackX = offset * 10;
          const stackY = offset * 7;
          const stackRot =
            offset === 0 ? photo.tilt : (offset % 2 === 0 ? -1 : 1) * (offset * 3.2);
          const scale = Math.max(0.88, 1 - offset * 0.04);

          return (
            <div
              key={photo.id}
              className={`ks-deck-card ${isTop ? "is-top" : ""} ${
                isTop && flipping ? "is-flipping" : ""
              }`}
              style={{
                zIndex,
                transform:
                  isTop && flipping
                    ? "translate3d(115%, -14px, 0) rotate(14deg)"
                    : `translate3d(${stackX}px, ${stackY}px, 0) rotate(${stackRot}deg) scale(${scale})`,
                opacity: offset > 3 ? 0 : 1 - offset * 0.14,
              }}
              onClick={isTop ? handleNext : undefined}
              role={isTop ? "button" : undefined}
              tabIndex={isTop ? 0 : -1}
              aria-label={
                isTop
                  ? `${photo.title}. Ketuk untuk membalik ke Polaroid berikutnya`
                  : undefined
              }
              onKeyDown={
                isTop
                  ? (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleNext();
                      }
                    }
                  : undefined
              }
            >
              <PolaroidPhotoWindow
                src={photo.photo}
                alt={photo.photoAlt}
                sizes="(max-width: 768px) 80vw, 340px"
                objectPosition={photo.objectPosition}
                className="ks-deck-card__photo"
              />
              <div className="ks-deck-card__foot">
                <span className="ks-deck-card__handwriting">
                  {photo.handwrittenCaption}
                </span>
                <span className="ks-deck-card__meta">
                  {photo.frameCode} · {photo.location}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="ks-deck-controls">
        <div className="ks-deck-info">
          <span className="ks-eyebrow">
            {topIndex + 1} / {total} · {activePhoto.location}
          </span>
          <h3 className="ks-deck-title">{activePhoto.title}</h3>
          <p className="ks-deck-note">
            Ketuk tumpukan Polaroid di atas atau tekan tombol berikut untuk
            membalik lembar foto seperti di meja sketsa.
          </p>
        </div>

        <div className="ks-deck-actions">
          <button
            type="button"
            className="ks-btn-ink"
            onClick={handleNext}
          >
            <RotateCw className="ks-icon-sm" aria-hidden="true" />
            <span>Balik Foto Berikutnya</span>
            <ArrowRight className="ks-icon-sm" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="ks-btn-outline"
            onClick={() => onOpenLightbox(topIndex)}
          >
            <Maximize2 className="ks-icon-sm" aria-hidden="true" />
            <span>Perbesar</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface KoreanSegmentedControlProps {
  id: string;
  label: string;
  value: "hadir" | "tidak";
  onChange: (value: "hadir" | "tidak") => void;
}

export function KoreanSegmentedControl({
  id,
  label,
  value,
  onChange,
}: KoreanSegmentedControlProps) {
  return (
    <div className="ks-field">
      <span id={`${id}-lbl`} className="ks-label">
        {label}
      </span>
      <div
        className="ks-segmented"
        role="radiogroup"
        aria-labelledby={`${id}-lbl`}
      >
        <button
          type="button"
          role="radio"
          aria-checked={value === "hadir"}
          className={`ks-segmented__btn ${value === "hadir" ? "is-selected" : ""}`}
          onClick={() => onChange("hadir")}
        >
          InsyaAllah Hadir
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={value === "tidak"}
          className={`ks-segmented__btn ${value === "tidak" ? "is-selected" : ""}`}
          onClick={() => onChange("tidak")}
        >
          Berhalangan Hadir
        </button>
      </div>
    </div>
  );
}

interface KoreanGuestStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

export function KoreanGuestStepper({
  value,
  min = 1,
  max = 4,
  onChange,
}: KoreanGuestStepperProps) {
  return (
    <div className="ks-field">
      <span className="ks-label">Jumlah Tamu Hadir</span>
      <div className="ks-stepper" role="group" aria-label="Jumlah tamu">
        <button
          type="button"
          className="ks-stepper__btn"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label="Kurangi jumlah tamu"
        >
          <Minus className="ks-icon-sm" aria-hidden="true" />
        </button>
        <span className="ks-stepper__val">{value} Tamu</span>
        <button
          type="button"
          className="ks-stepper__btn"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label="Tambah jumlah tamu"
        >
          <Plus className="ks-icon-sm" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
