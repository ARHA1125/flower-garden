"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { Send, CheckCircle2, ChevronDown, Check, AlertCircle, Calendar, Users } from "lucide-react";
import ChapterFolio from "./ChapterFolio";
import { TEMPLATE_ASSET_BASE } from "@/templates/royal-heirloom/config/wedding";

interface SelectOption {
  value: string;
  label: string;
}

function CustomSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIdx((i) => (i + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIdx((i) => (i - 1 + options.length) % options.length);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) {
        onChange(options[activeIdx].value);
        setOpen(false);
      } else {
        setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)));
        setOpen(true);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="font-body mb-2 block text-sm font-medium"
        style={{ color: "var(--ink-strong)" }}
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-listbox`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        className="flex min-h-[46px] w-full items-center justify-between rounded-lg px-4 py-2.5 text-left font-body text-sm transition-colors"
        style={{
          backgroundColor: "var(--bg)",
          color: "var(--ink-strong)",
          border: `1px solid ${open ? "var(--primary-dark)" : "var(--border-strong)"}`,
        }}
      >
        <span>{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          style={{ color: "var(--accent-ink)" }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl py-1 shadow-lg"
          style={{
            backgroundColor: "var(--surface-elevated)",
            border: "1px solid var(--border-strong)",
          }}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === activeIdx;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex min-h-[44px] items-center justify-between px-4 py-2 font-body text-sm transition-colors"
                style={{
                  backgroundColor: isHighlighted ? "var(--bg-alt)" : "transparent",
                  color: "var(--ink-strong)",
                  fontWeight: isSelected ? 600 : 400,
                }}
              >
                <span>{opt.label}</span>
                {isSelected && (
                  <Check
                    className="h-4 w-4"
                    style={{ color: "var(--accent-ink)" }}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const ATTENDANCE_OPTIONS: SelectOption[] = [
  { value: "hadir", label: "Hadir" },
  { value: "tidak", label: "Tidak Hadir" },
  { value: "mungkin", label: "Masih Ragu" },
];

const GUEST_COUNT_OPTIONS: SelectOption[] = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: `${n} Orang`,
}));

export default function RSVPSection({
  groomName,
  brideName,
  invitationId,
  guestCode,
  maxPax,
  chapterNumber = "08",
}: {
  groomName: string;
  brideName: string;
  invitationId?: string;
  guestCode?: string;
  maxPax?: number | null;
  chapterNumber?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const effectiveMaxPax =
    typeof maxPax === "number" && maxPax >= 1 ? maxPax : 5;
  const guestCountOptions = Array.from(
    { length: effectiveMaxPax },
    (_, idx) => ({
      value: String(idx + 1),
      label: `${idx + 1} Orang`,
    })
  );
  const [formData, setFormData] = useState({
    name: "",
    attendance: "hadir",
    guests: "1",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg("Mohon tuliskan nama lengkap Anda terlebih dahulu.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const clampedGuests = String(
        Math.min(Math.max(1, Number(formData.guests) || 1), effectiveMaxPax)
      );
      const res = await apiFetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          guests: clampedGuests,
          invitation_id: invitationId,
          guestCode,
          website: honeypot,
        }),
      });

      if (res.ok) {
        setSubmitted(true);
      } else {
        const errData = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setErrorMsg(
          errData?.message ||
            "Gagal mengirim konfirmasi saat ini. Silakan coba kembali."
        );
      }
    } catch {
      setErrorMsg("Koneksi terganggu. Silakan periksa jaringan lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    backgroundColor: "var(--bg)",
    border: "1px solid var(--border-strong)",
    color: "var(--ink-strong)",
  };

  return (
    <section
      id="chapter-rsvp"
      data-chapter-id="rsvp"
      className="chapter-surface relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-28 lg:px-16 lg:py-32"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--bg-alt) 84%, transparent) 0%, color-mix(in srgb, var(--bg) 88%, transparent) 100%)",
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
        className="pointer-events-none right-3 top-3 absolute z-0 h-28 w-28 -scale-x-100 select-none opacity-25 sm:right-6 sm:top-6 sm:h-40 sm:w-40"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${TEMPLATE_ASSET_BASE}/k4458.svg`}
        alt=""
        aria-hidden="true"
        width={280}
        height={280}
        loading="lazy"
        className="pointer-events-none absolute bottom-3 left-3 z-0 h-28 w-28 -scale-y-100 select-none opacity-35 sm:bottom-6 sm:left-6 sm:h-40 sm:w-40"
      />

      <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-5">
          <ChapterFolio
            number={chapterNumber}
            label="Konfirmasi Tamu"
            heading="Konfirmasi Kehadiran"
            align="left"
          />

          <p
            data-reveal="card"
            data-reveal-delay="100"
            className="font-body mt-5 max-w-[65ch] text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--ink-muted)" }}
          >
            Kehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan kehormatan
            dan kebahagiaan bagi{" "}
            <strong style={{ color: "var(--ink-strong)", fontWeight: 600 }}>
              {groomName} &amp; {brideName}
            </strong>
            . Mohon kesediaannya mengonfirmasi kehadiran agar kami dapat
            mempersiapkan penyambutan terbaik.
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
            alt=""
            aria-hidden="true"
            width={320}
            height={96}
            loading="lazy"
            className="pointer-events-none mt-6 h-7 w-auto select-none opacity-80"
          />

          <ul
            data-reveal="card"
            data-reveal-delay="140"
            className="mt-6 space-y-3 border-t pt-5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <li className="flex items-start gap-3">
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--surface-elevated) 92%, transparent)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                <Calendar className="h-3.5 w-3.5" style={{ color: "var(--accent-ink)" }} aria-hidden="true" />
              </span>
              <p className="font-body text-xs leading-relaxed sm:text-sm" style={{ color: "var(--ink-muted)" }}>
                Konfirmasi dapat diperbarui kapan saja apabila terdapat perubahan
                rencana sebelum hari pelaksanaan.
              </p>
            </li>
            <li className="flex items-start gap-3">
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--surface-elevated) 92%, transparent)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                <Users className="h-3.5 w-3.5" style={{ color: "var(--accent-ink)" }} aria-hidden="true" />
              </span>
              <p className="font-body text-xs leading-relaxed sm:text-sm" style={{ color: "var(--ink-muted)" }}>
                Cantumkan jumlah tamu yang hadir bersama Anda untuk penataan meja
                dan jamuan keluarga.
              </p>
            </li>
          </ul>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TEMPLATE_ASSET_BASE}/wqt9M.svg`}
            alt=""
            aria-hidden="true"
            data-motion="depth"
            data-depth="-12"
            width={280}
            height={153}
            loading="lazy"
            className="pointer-events-none mt-7 hidden h-36 w-auto select-none opacity-90 lg:block"
          />
        </div>

        <div
          data-reveal="slip"
          data-reveal-delay="120"
          className="rounded-2xl p-6 sm:p-9 lg:col-span-7"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface-elevated) 96%, transparent)",
            border: "1px solid var(--border-strong)",
          }}
        >
          {!submitted && (
            <div
              className="mb-6 flex items-center justify-between gap-3 border-b pb-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div>
                <p
                  className="font-display text-xl font-semibold sm:text-2xl"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Kartu Reservasi
                </p>
                <p className="font-body mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
                  Isi data kehadiran Anda di bawah ini
                </p>
              </div>
              <span
                className="font-display rounded-full px-3 py-1 text-xs font-semibold tracking-wider uppercase"
                style={{
                  backgroundColor: "var(--bg-alt)",
                  color: "var(--accent-ink)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                RSVP
              </span>
            </div>
          )}
          {submitted ? (
            <div className="py-6 text-center" role="status" aria-live="polite">
              <CheckCircle2
                className="mx-auto h-12 w-12"
                style={{ color: "var(--secondary)" }}
                aria-hidden="true"
              />
              <h3
                className="font-display mt-4 text-3xl font-semibold"
                style={{ color: "var(--ink-strong)" }}
              >
                Terima Kasih
              </h3>
              <p
                className="font-body mt-2 text-sm leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                Konfirmasi kehadiran atas nama{" "}
                <strong style={{ color: "var(--ink-strong)" }}>{formData.name}</strong>{" "}
                telah kami terima. Kami menantikan kehadiran Anda.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 py-2 font-body text-sm font-medium"
                style={{
                  backgroundColor: "var(--bg-alt)",
                  color: "var(--ink-strong)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                Ubah Konfirmasi
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <input
                type="text"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-9999px",
                  width: "1px",
                  height: "1px",
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
                  style={{
                    backgroundColor: "color-mix(in srgb, #b91c1c 10%, var(--bg))",
                    border: "1px solid color-mix(in srgb, #b91c1c 40%, transparent)",
                    color: "#7f1d1d",
                  }}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="font-body">{errorMsg}</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="rsvp-name"
                  className="font-body mb-2 block text-sm font-medium"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Nama Lengkap
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="min-h-[46px] w-full rounded-lg px-4 py-2.5 font-body text-sm"
                  style={fieldStyle}
                  placeholder="Nama lengkap Anda"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <CustomSelect
                  id="rsvp-attendance"
                  label="Kehadiran"
                  value={formData.attendance}
                  options={ATTENDANCE_OPTIONS}
                  onChange={(val) => setFormData({ ...formData, attendance: val })}
                />

                <div>
                  <CustomSelect
                    id="rsvp-guests"
                    label="Jumlah Tamu"
                    value={String(
                      Math.min(
                        Math.max(1, Number(formData.guests) || 1),
                        effectiveMaxPax
                      )
                    )}
                    options={
                      guestCountOptions.length > 0
                        ? guestCountOptions
                        : GUEST_COUNT_OPTIONS
                    }
                    onChange={(val) => setFormData({ ...formData, guests: val })}
                  />
                  {typeof maxPax === "number" && maxPax >= 1 && (
                    <p
                      className="font-body mt-1.5 text-xs"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      Kuota maksimal {maxPax} tamu untuk undangan ini.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="rsvp-message"
                  className="font-body mb-2 block text-sm font-medium"
                  style={{ color: "var(--ink-strong)" }}
                >
                  Ucapan &amp; Doa
                </label>
                <textarea
                  id="rsvp-message"
                  rows={3}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full resize-none rounded-lg px-4 py-3 font-body text-sm"
                  style={fieldStyle}
                  placeholder={`Tuliskan ucapan dan doa untuk ${groomName} & ${brideName}`}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-body text-sm font-medium transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50"
                style={{
                  backgroundColor: "var(--cover-bg-mid)",
                  color: "var(--cover-text)",
                  border: "1px solid var(--primary-light)",
                }}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {loading ? "Mengirim konfirmasi..." : "Kirim Konfirmasi"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
