"use client";

import { useEffect, useRef } from "react";
import { MailOpen } from "lucide-react";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";

interface CoverProps {
  groomName: string;
  brideName: string;
  guestName: string;
  date: string;
  isOpening: boolean;
  reducedMotion?: boolean;
  onOpen: () => void;
  onOpenComplete: () => void;
}

interface EnvelopePalette {
  coverBg: string;
  coverBgMid: string;
  primaryLight: string;
  primary: string;
  bg: string;
  bgAlt: string;
}

function readEnvelopePalette(): EnvelopePalette {
  const rootEl =
    document.querySelector<HTMLElement>(".template-royal-heirloom") ??
    document.documentElement;
  const styles = getComputedStyle(rootEl);
  const get = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  return {
    coverBg: get("--cover-bg", "#0a0a0a"),
    coverBgMid: get("--cover-bg-mid", "#1a1a1a"),
    primaryLight: get("--primary-light", "#D4A843"),
    primary: get("--primary", "#B8860B"),
    bg: get("--bg", "#FEFCF6"),
    bgAlt: get("--bg-alt", "#FAF3E0"),
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function drawEnvelopeFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: EnvelopePalette,
  progress: number
) {
  ctx.clearRect(0, 0, w, h);

  const fadeP = clamp01((progress - 0.62) / 0.38);
  const masterAlpha = 1 - fadeP * fadeP;
  if (masterAlpha <= 0.002) return;

  const flapP = easeInOutCubic(clamp01(progress / 0.52));
  const cardP = easeOutCubic(clamp01((progress - 0.14) / 0.58));
  const zoomP = easeInOutCubic(clamp01((progress - 0.22) / 0.78));

  const scale = 1 + zoomP * 0.62;
  const cx = w * 0.5;
  const cy = h * 0.46;

  ctx.save();
  ctx.globalAlpha = masterAlpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  ctx.fillStyle = palette.coverBg;
  ctx.fillRect(0, 0, w, h);

  if (flapP > 0.01) {
    const cavityGrad = ctx.createRadialGradient(
      cx,
      h * 0.42,
      w * 0.04,
      cx,
      h * 0.45,
      Math.max(w, h) * 0.72
    );
    cavityGrad.addColorStop(0, palette.bg);
    cavityGrad.addColorStop(0.58, palette.bgAlt);
    cavityGrad.addColorStop(1, palette.coverBgMid);
    ctx.save();
    ctx.globalAlpha = masterAlpha * Math.min(1, flapP * 1.45);
    ctx.fillStyle = cavityGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (cardP > 0.01) {
    const cardW = Math.min(w - 48, 760);
    const cardX = (w - cardW) * 0.5;
    const cardTop = h * (0.58 - cardP * 0.46);
    const cardH = h - cardTop + 40;

    ctx.save();
    ctx.globalAlpha = masterAlpha * Math.min(1, cardP * 1.6);

    const cardGrad = ctx.createLinearGradient(0, cardTop, 0, cardTop + cardH);
    cardGrad.addColorStop(0, palette.bg);
    cardGrad.addColorStop(1, palette.bgAlt);
    ctx.fillStyle = cardGrad;
    ctx.fillRect(cardX, cardTop, cardW, cardH);

    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cardX + 0.5, cardTop + 0.5, cardW - 1, cardH);

    ctx.strokeStyle = palette.primaryLight;
    ctx.globalAlpha = masterAlpha * Math.min(1, cardP * 1.6) * 0.45;
    ctx.lineWidth = 1;
    ctx.strokeRect(cardX + 12, cardTop + 12, cardW - 24, cardH - 12);
    ctx.restore();
  }

  const leftGrad = ctx.createLinearGradient(0, 0, cx, h);
  leftGrad.addColorStop(0, palette.coverBgMid);
  leftGrad.addColorStop(1, palette.coverBg);
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cx, h * 0.52);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const rightGrad = ctx.createLinearGradient(w, 0, cx, h);
  rightGrad.addColorStop(0, palette.coverBgMid);
  rightGrad.addColorStop(1, palette.coverBg);
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(cx, h * 0.52);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const bottomGrad = ctx.createLinearGradient(0, h, 0, h * 0.47);
  bottomGrad.addColorStop(0, palette.coverBg);
  bottomGrad.addColorStop(1, palette.coverBgMid);
  ctx.fillStyle = bottomGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(cx, h * 0.47);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(cx, h * 0.47);
  ctx.lineTo(w, h);
  ctx.stroke();

  ctx.strokeStyle = palette.primaryLight;
  ctx.globalAlpha = masterAlpha * 0.34;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(cx, h * 0.47);
  ctx.lineTo(w, h);
  ctx.stroke();

  ctx.globalAlpha = masterAlpha * 0.2;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cx, h * 0.52);
  ctx.lineTo(w, 0);
  ctx.stroke();
  ctx.restore();

  const cosAngle = Math.cos(flapP * Math.PI);
  if (cosAngle > 0.005) {
    const tipY = h * 0.56 * cosAngle;

    ctx.save();
    ctx.globalAlpha = masterAlpha * 0.4 * cosAngle;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(cx, tipY + 14 * cosAngle);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const lidGrad = ctx.createLinearGradient(0, 0, 0, Math.max(1, tipY));
    lidGrad.addColorStop(0, palette.coverBgMid);
    lidGrad.addColorStop(1, palette.coverBg);
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = palette.primaryLight;
    ctx.globalAlpha = masterAlpha * 0.48;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cx, tipY);
    ctx.lineTo(w, 0);
    ctx.stroke();

    ctx.globalAlpha = masterAlpha * 0.22;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.03, 0);
    ctx.lineTo(cx, Math.max(0, tipY - 12 * cosAngle));
    ctx.lineTo(w * 0.97, 0);
    ctx.stroke();
    ctx.restore();
  } else {
    const rimDepth = Math.max(0, (1 - Math.abs(cosAngle)) * h * 0.12);
    if (rimDepth > 1) {
      ctx.save();
      ctx.fillStyle = palette.bgAlt;
      ctx.globalAlpha = masterAlpha * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(cx, rimDepth);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

export default function Cover({
  groomName,
  brideName,
  guestName,
  date,
  isOpening,
  reducedMotion = false,
  onOpen,
  onOpenComplete,
}: CoverProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const isOpeningRef = useRef(isOpening);

  useEffect(() => {
    isOpeningRef.current = isOpening;
  }, [isOpening]);

  const formattedDate = new Date(date).toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const groomInitial = groomName.trim().charAt(0).toUpperCase() || "A";
  const brideInitial = brideName.trim().charAt(0).toUpperCase() || "F";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const resizeAndPaint = () => {
      if (isOpeningRef.current) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawEnvelopeFrame(ctx, w, h, readEnvelopePalette(), 0);
    };

    resizeAndPaint();
    const themeSyncRaf = window.requestAnimationFrame(resizeAndPaint);
    window.addEventListener("resize", resizeAndPaint);
    return () => {
      window.cancelAnimationFrame(themeSyncRaf);
      window.removeEventListener("resize", resizeAndPaint);
    };
  }, []);

  useEffect(() => {
    if (!isOpening || completedRef.current) return;

    if (reducedMotion) {
      const timer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onOpenComplete();
        }
      }, 220);
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) {
      const fallback = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onOpenComplete();
        }
      }, 220);
      return () => window.clearTimeout(fallback);
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const palette = readEnvelopePalette();

    const durationMs = 920;
    let startTime: number | null = null;
    let rafId = 0;

    const tick = (now: number) => {
      if (startTime === null) {
        startTime = now;
      }
      const progress = clamp01((now - startTime) / durationMs);
      drawEnvelopeFrame(ctx, w, h, palette, progress);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onOpenComplete();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpening, reducedMotion, onOpenComplete]);

  return (
    <div
      className="surface-dark fixed inset-0 z-50 overflow-hidden select-none"
      style={
        reducedMotion
          ? {
              backgroundColor: "var(--cover-bg)",
              opacity: isOpening ? 0 : 1,
              transition: "opacity 200ms ease-out",
            }
          : {
              backgroundColor: isOpening ? "transparent" : "var(--cover-bg)",
            }
      }
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 z-20 sm:inset-7"
        style={{
          border:
            "1px solid color-mix(in srgb, var(--primary-light) 22%, transparent)",
          opacity: isOpening ? 0 : 1,
          transition: "opacity 180ms ease-out",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
          alt=""
          width={280}
          height={280}
          className="pointer-events-none absolute left-1 top-1 h-24 w-24 select-none opacity-60 sm:h-40 sm:w-40"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
          alt=""
          width={280}
          height={280}
          className="pointer-events-none absolute bottom-1 right-1 h-24 w-24 -scale-x-100 -scale-y-100 select-none opacity-60 sm:h-40 sm:w-40"
        />
      </div>

      <div
        className="relative z-30 flex h-[100dvh] w-full flex-col items-center justify-between overflow-y-auto px-4 py-6 text-center sm:px-5 sm:py-12"
        style={{
          opacity: isOpening ? 0 : 1,
          transition: "opacity 180ms ease-out",
        }}
      >
        <div className="mx-auto mt-auto w-full max-w-2xl pb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/uHa3u.svg`}
            alt=""
            aria-hidden="true"
            width={280}
            height={153}
            fetchPriority="high"
            className="pointer-events-none mx-auto mb-3 h-14 w-auto select-none opacity-90 sm:h-20"
          />

          <div className="flex items-center justify-center gap-3">
            <span
              aria-hidden="true"
              className="h-px w-8 sm:w-14"
              style={{ backgroundColor: "var(--primary-light)" }}
            />
            <p
              className="font-body text-xs tracking-[0.18em] uppercase sm:text-sm"
              style={{ color: "var(--primary-light)" }}
            >
              Undangan Pernikahan
            </p>
            <span
              aria-hidden="true"
              className="h-px w-8 sm:w-14"
              style={{ backgroundColor: "var(--primary-light)" }}
            />
          </div>

          <h1
            className="display-heading mt-3 font-semibold sm:mt-4"
            style={{
              fontSize: "clamp(2rem, 7.5vw, 5.25rem)",
              color: "var(--cover-text)",
            }}
          >
            <span>{groomName}</span>
            <span
              className="mx-3 inline-block font-display font-normal italic"
              style={{
                fontSize: "clamp(1.6rem, 4vw, 3rem)",
                color: "var(--primary-light)",
              }}
            >
              &amp;
            </span>
            <span>{brideName}</span>
          </h1>
        </div>

        <div className="my-3 flex flex-col items-center sm:my-4">
          <button
            type="button"
            disabled={isOpening}
            onClick={onOpen}
            aria-label="Buka segel amplop undangan"
            className="group relative flex h-20 w-20 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 sm:h-24 sm:w-24"
            style={{
              background:
                "radial-gradient(circle at 32% 28%, #F2D788 0%, var(--primary-light) 35%, var(--primary) 70%, var(--primary-dark) 100%)",
              boxShadow:
                "0 8px 20px rgba(0, 0, 0, 0.48), inset 0 2px 4px rgba(255, 248, 224, 0.5), inset 0 -4px 8px rgba(72, 48, 8, 0.6)",
              border: "2px solid color-mix(in srgb, #FFF3CC 45%, var(--primary))",
            }}
          >
            <span
              aria-hidden="true"
              className="flex h-[62px] w-[62px] items-center justify-center rounded-full sm:h-[74px] sm:w-[74px]"
              style={{
                border: "1px solid rgba(72, 48, 8, 0.45)",
                boxShadow: "inset 0 2px 6px rgba(72, 48, 8, 0.35)",
              }}
            >
              <span
                className="font-display text-lg font-semibold tracking-wider sm:text-xl"
                style={{ color: "#2D1E06" }}
              >
                {groomInitial}&amp;{brideInitial}
              </span>
            </span>
          </button>
        </div>

        <div className="mx-auto mb-auto w-full max-w-md pt-3">
          <p
            className="font-body text-xs sm:text-sm"
            style={{ color: "var(--cover-ink-muted)" }}
          >
            {formattedDate}
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
            alt=""
            aria-hidden="true"
            width={320}
            height={96}
            className="pointer-events-none mx-auto mt-3 h-8 w-auto select-none opacity-80"
          />

          <div className="mt-3">
            <p
              className="font-body text-xs sm:text-sm"
              style={{ color: "var(--cover-ink-muted)" }}
            >
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p
              className="font-display mt-1.5 text-2xl font-medium sm:text-3xl"
              style={{ color: "var(--cover-text)" }}
            >
              {guestName}
            </p>
          </div>

          <button
            type="button"
            disabled={isOpening}
            onClick={onOpen}
            className="group mt-6 inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full px-9 py-3.5 font-body text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            style={{
              backgroundColor: "var(--primary-light)",
              color: "var(--cover-bg)",
              border: "1px solid var(--primary-light)",
            }}
          >
            <MailOpen
              className="h-4 w-4 transition-transform duration-200 group-hover:scale-110"
              aria-hidden="true"
            />
            Buka Undangan
          </button>
        </div>
      </div>
    </div>
  );
}
