"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { Send, CheckCircle2, ChevronDown, Check, AlertCircle } from "lucide-react";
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
  chapterNumber = "08",
}: {
  groomName: string;
  brideName: string;
  invitationId?: string;
  chapterNumber?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
      const res = await apiFetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, invitation_id: invitationId }),
      });

      if (res.ok) {
        setSubmitted(true);
      } else {
        setErrorMsg("Gagal mengirim konfirmasi saat ini. Silakan coba kembali.");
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
        className="pointer-events-none absolute bottom-3 left-3 z-0 h-28 w-28 -scale-y-100 select-none opacity-35 sm:bottom-6 sm:left-6 sm:h-40 sm:w-40"
      />

      <div className="relative z-10 mx-auto max-w-xl">
        <ChapterFolio
          number={chapterNumber}
          label="Konfirmasi Tamu"
          heading="Konfirmasi Kehadiran"
          align="center"
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${TEMPLATE_ASSET_BASE}/J1Q1YU.svg`}
          alt=""
          aria-hidden="true"
          width={320}
          height={96}
          loading="lazy"
          className="pointer-events-none mx-auto mt-4 h-8 w-auto select-none opacity-80"
        />

        <div
          data-reveal="slip"
          data-reveal-delay="100"
          className="mt-8 rounded-2xl p-6 shadow-sm sm:mt-10 sm:p-9"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface-elevated) 96%, transparent)",
            border: "1px solid var(--border-strong)",
          }}
        >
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

                <CustomSelect
                  id="rsvp-guests"
                  label="Jumlah Tamu"
                  value={formData.guests}
                  options={GUEST_COUNT_OPTIONS}
                  onChange={(val) => setFormData({ ...formData, guests: val })}
                />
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
