"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  QrCode,
  Tag,
  X,
} from "lucide-react";
import type { PublicGuestTicket } from "@/lib/api";

interface GuestQrPassModalProps {
  ticket: PublicGuestTicket;
  slug: string;
  coupleNames: string;
  eventDate?: string;
  location?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function GuestQrPassModal({
  ticket,
  slug,
  coupleNames,
  eventDate,
  location,
}: GuestQrPassModalProps) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    void QRCode.toCanvas(canvasRef.current, ticket.token, {
      width: 224,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#1c1917",
        light: "#ffffff",
      },
    });
  }, [open, ticket.token]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleDownloadPng = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const card = document.createElement("canvas");
      card.width = 720;
      card.height = 960;
      const ctx = card.getContext("2d");
      if (!ctx) return;

      // Background stationery card
      ctx.fillStyle = "#f6f2ea";
      ctx.fillRect(0, 0, card.width, card.height);

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#d6cfc3";
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 40, 40, 640, 880, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#78716c";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("KARTU AKSES TAMU · WEDDING PASS", 360, 110);

      ctx.fillStyle = "#1c1917";
      ctx.font = "700 44px Georgia, serif";
      ctx.fillText(coupleNames, 360, 175);

      ctx.fillStyle = "#57534e";
      ctx.font = "400 20px sans-serif";
      const metaLine = [eventDate, location].filter(Boolean).join(" · ");
      if (metaLine) {
        ctx.fillText(metaLine.slice(0, 56), 360, 220);
      }

      // QR Code container
      const qrCanvas = document.createElement("canvas");
      await QRCode.toCanvas(qrCanvas, ticket.token, {
        width: 340,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#1c1917", light: "#ffffff" },
      });

      ctx.fillStyle = "#faf8f5";
      ctx.strokeStyle = "#e7e5e4";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 160, 260, 400, 400, 24);
      ctx.fill();
      ctx.stroke();
      ctx.drawImage(qrCanvas, 190, 290, 340, 340);

      ctx.fillStyle = "#78716c";
      ctx.font = "600 16px sans-serif";
      ctx.fillText("KEPADA YTH.", 360, 720);

      ctx.fillStyle = "#1c1917";
      ctx.font = "700 32px Georgia, serif";
      ctx.fillText(ticket.guestName.slice(0, 34), 360, 765);

      ctx.fillStyle = "#57534e";
      ctx.font = "500 20px sans-serif";
      const seatInfo = ticket.tableLabel
        ? `${ticket.category} · Meja ${ticket.tableLabel}`
        : ticket.category;
      ctx.fillText(seatInfo, 360, 810);

      ctx.fillStyle = "#a8a29e";
      ctx.font = "600 16px monospace";
      ctx.fillText(`KODE: ${ticket.guestCode.toUpperCase()}`, 360, 860);

      const link = document.createElement("a");
      link.download = `Kartu_Akses_${slug}_${ticket.guestCode}.png`;
      link.href = card.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-stone-300/80 bg-white/95 px-3.5 py-2 text-xs font-semibold text-stone-900 shadow-lg backdrop-blur-sm transition hover:bg-stone-100"
      >
        <QrCode className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        <span>Kartu Akses QR</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kartu Akses QR Tamu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                  Kartu Akses Resepsi
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-semibold text-stone-900">
                  {coupleNames}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup Kartu Akses QR"
                onClick={() => setOpen(false)}
                className="rounded-full border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-stone-200 bg-[#faf8f4] p-4 space-y-3">
              <div className="rounded-xl border border-stone-200 bg-white p-2.5 shadow-xs">
                <canvas ref={canvasRef} className="block h-[224px] w-[224px]" />
              </div>

              <div className="text-center space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  Kepada Yth.
                </p>
                <p className="text-base font-semibold text-stone-900">
                  {ticket.guestName}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    {ticket.category}
                  </span>
                  {ticket.tableLabel && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Meja: {ticket.tableLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(eventDate || location) && (
              <div className="space-y-1 text-xs text-stone-600">
                {eventDate && (
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                    <span>{eventDate}</span>
                  </p>
                )}
                {location && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                    <span>{location}</span>
                  </p>
                )}
              </div>
            )}

            {ticket.checkedInAt && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Sudah Check-In ({Math.max(1, ticket.checkedInCount)} tamu)
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPng}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {downloading ? "Menyiapkan PNG..." : "Unduh Kartu Akses (PNG)"}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
