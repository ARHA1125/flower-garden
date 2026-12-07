"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { X, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";
import { VisualEditTrigger } from "@/components/VisualEditContext";

interface GalleryImage {
  src: string;
  alt: string;
}

function AlbumMatFrame({
  image,
  index,
  total,
  heightClass,
  onOpen,
}: {
  image: GalleryImage;
  index: number;
  total: number;
  heightClass: string;
  onOpen: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const numLabel = String(index + 1).padStart(2, "0");
  const totalLabel = String(total).padStart(2, "0");

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Buka foto ${index + 1}: ${image.alt}`}
      className={`group relative flex w-[260px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left transition-transform duration-300 hover:-translate-y-1 sm:w-[300px] sm:p-4 md:w-[320px] ${heightClass}`}
      style={{
        backgroundColor: "var(--surface-elevated)",
        border: "1px solid var(--border-strong)",
      }}
    >
      <div
        className="relative flex-1 overflow-hidden rounded-xl"
        style={{
          background: "linear-gradient(145deg, var(--bg-alt), var(--bg-dark))",
          border: "1px solid var(--border-hairline)",
        }}
      >
        {!imgFailed && image.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt={image.alt}
            width={600}
            height={750}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <span
              className="font-display text-5xl font-semibold tabular-nums"
              style={{ color: "var(--accent-ink)" }}
            >
              {numLabel}
            </span>
            <span
              className="font-body mt-2 text-xs sm:text-sm"
              style={{ color: "var(--ink-muted)" }}
            >
              {image.alt}
            </span>
          </div>
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{
            backgroundColor: "rgba(12, 10, 8, 0.72)",
            color: "#FFFFFF",
          }}
        >
          <Expand className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3 px-1">
        <span
          className="font-body truncate text-xs font-medium sm:text-sm"
          style={{ color: "var(--ink-strong)" }}
        >
          {image.alt}
        </span>
        <span
          className="font-display shrink-0 text-xs font-semibold tabular-nums"
          style={{ color: "var(--accent-ink)" }}
        >
          {numLabel} / {totalLabel}
        </span>
      </div>
    </button>
  );
}

export default function GallerySection({
  images,
  chapterNumber = "06",
}: {
  images: GalleryImage[];
  chapterNumber?: string;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxImgFailed, setLightboxImgFailed] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollAlbum = useCallback((direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const isScrollableX = el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflowX !== "clip";
    if (isScrollableX) {
      el.scrollBy({ left: direction * 340, behavior: "smooth" });
      return;
    }
    window.scrollBy({
      top: direction * Math.round(window.innerHeight * 0.42),
      behavior: "smooth",
    });
  }, []);

  const openLightbox = (index: number) => {
    setLightboxImgFailed(false);
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const nextImage = useCallback(() => {
    setLightboxImgFailed(false);
    setLightboxIndex((p) => (p !== null ? (p + 1) % images.length : null));
  }, [images.length]);

  const prevImage = useCallback(() => {
    setLightboxImgFailed(false);
    setLightboxIndex((p) =>
      p !== null ? (p - 1 + images.length) % images.length : null
    );
  }, [images.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, closeLightbox, nextImage, prevImage]);

  const heightPattern = [
    "h-[370px] sm:h-[430px]",
    "h-[330px] sm:h-[385px]",
    "h-[380px] sm:h-[445px]",
    "h-[340px] sm:h-[395px]",
  ];

  return (
    <>
      <section
        id="chapter-gallery"
        data-chapter-id="gallery"
        data-horizontal-gallery
        className="chapter-surface relative h-[220vh]"
      >
        <div
          className="sticky top-0 flex h-[100dvh] flex-col justify-center overflow-x-clip px-4 py-12 sm:px-8 sm:py-20 lg:px-16"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg-alt) 88%, transparent)",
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
            className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover opacity-[0.16]"
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <ChapterFolio
                number={chapterNumber}
                label="Rekam Jejak"
                heading="Moment Bahagia"
                align="left"
              />
              <div className="flex flex-wrap items-center gap-3">
                <VisualEditTrigger section="gallery" label="Edit Galeri Foto" />
                <p
                  className="font-body text-xs font-medium tracking-wide sm:text-sm"
                  style={{ color: "var(--accent-ink)" }}
                >
                  Geser atau gulir untuk membuka lembar album
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollAlbum(-1)}
                    aria-label="Geser album ke kiri"
                    className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      color: "var(--ink-strong)",
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollAlbum(1)}
                    aria-label="Geser album ke kanan"
                    className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      color: "var(--ink-strong)",
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div
              ref={scrollerRef}
              data-horizontal-viewport
              className="mt-8 overflow-x-clip pb-4 md:mt-12 md:pb-2"
            >
              <div
                data-horizontal-track
                className="flex w-max items-center gap-4 sm:gap-6 md:gap-8"
              >
                {images.map((image, index) => (
                  <AlbumMatFrame
                    key={`${image.src}-${index}`}
                    image={image}
                    index={index}
                    total={images.length}
                    heightClass={heightPattern[index % heightPattern.length]}
                    onOpen={() => openLightbox(index)}
                  />
                ))}
              </div>
            </div>

            <div
              aria-hidden="true"
              className="mt-6 h-[2px] w-full overflow-hidden rounded-full sm:mt-8"
              style={{ backgroundColor: "var(--border-hairline)" }}
            >
              <div
                data-album-progress
                className="h-full w-full origin-left scale-x-0"
                style={{ backgroundColor: "var(--primary-dark)" }}
              />
            </div>
          </div>
        </div>
      </section>

      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau foto ${lightboxIndex + 1} dari ${images.length}`}
          className="surface-dark fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 transition-opacity duration-200"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Tutup galeri"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6 sm:top-6"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prevImage();
            }}
            aria-label="Foto sebelumnya"
            className="absolute left-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>

          <div
            key={lightboxIndex}
            className="flex max-h-[80vh] w-full max-w-3xl flex-col items-center justify-center px-12 sm:px-16"
            onClick={(e) => e.stopPropagation()}
          >
            {!lightboxImgFailed && images[lightboxIndex]?.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[lightboxIndex].src}
                alt={images[lightboxIndex].alt}
                width={900}
                height={900}
                onError={() => setLightboxImgFailed(true)}
                className="max-h-[70vh] w-auto rounded-xl object-contain"
              />
            ) : (
              <div
                className="flex h-72 w-72 flex-col items-center justify-center rounded-xl p-6 text-center sm:h-96 sm:w-96"
                style={{
                  background: "linear-gradient(135deg, var(--bg-alt), var(--bg-dark))",
                }}
              >
                <span
                  className="font-display text-5xl font-semibold tabular-nums"
                  style={{ color: "var(--accent-ink)" }}
                >
                  {String(lightboxIndex + 1).padStart(2, "0")}
                </span>
                <p
                  className="font-body mt-3 text-base"
                  style={{ color: "var(--ink-strong)" }}
                >
                  {images[lightboxIndex]?.alt}
                </p>
              </div>
            )}

            <p className="font-body mt-4 text-sm text-white/90">
              {images[lightboxIndex]?.alt} ({lightboxIndex + 1} / {images.length})
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextImage();
            }}
            aria-label="Foto berikutnya"
            className="absolute right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
