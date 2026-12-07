"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  KeyRound,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { apiFetch, type PublicAccessStatus } from "@/lib/api";

interface DeviceLockGateProps {
  mode: Exclude<PublicAccessStatus, "unlocked">;
  slug: string;
  guestCode?: string;
  guestName?: string;
  coupleNames: string;
  eventDate?: string;
  location?: string;
  customNotice?: string;
  lockedDeviceLabel?: string | null;
  lockedAt?: string | null;
}

export default function DeviceLockGate({
  mode,
  slug,
  guestCode,
  guestName,
  coupleNames,
  eventDate,
  location,
  customNotice,
  lockedDeviceLabel,
  lockedAt,
}: DeviceLockGateProps) {
  const router = useRouter();
  const [claiming, setClaiming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [privateWarning, setPrivateWarning] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "needs_claim") return;
    let active = true;

    const inspectBrowserContext = async () => {
      const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
      const isInAppWebView =
        /FBAN|FBAV|Instagram|Line\/|WhatsApp|MicroMessenger/i.test(ua);

      if (isInAppWebView) {
        if (active) {
          setPrivateWarning(
            "Anda sedang membuka tautan melalui browser internal aplikasi. Disarankan membukanya di Chrome atau Safari utama agar akses perangkat tersimpan permanen."
          );
        }
        return;
      }

      if (navigator.storage?.estimate) {
        try {
          const { quota } = await navigator.storage.estimate();
          if (active && typeof quota === "number" && quota > 0 && quota < 120 * 1024 * 1024) {
            setPrivateWarning(
              "Mode Incognito/Private terdeteksi. Gunakan browser reguler agar kunci perangkat tidak hilang saat tab ditutup."
            );
          }
        } catch {
          // Storage estimation unavailable; skip warning.
        }
      }
    };

    void inspectBrowserContext();
    return () => {
      active = false;
    };
  }, [mode]);

  const handleClaim = async () => {
    if (!guestCode || claiming) return;
    setClaiming(true);
    setErrorText(null);

    try {
      const res = await apiFetch(
        `/api/public/invitations/${encodeURIComponent(slug)}/claim`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestCode }),
        }
      );

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;
        setErrorText(
          payload?.message ||
            payload?.error ||
            "Undangan tidak dapat dibuka di perangkat ini."
        );
        if (res.status === 409) {
          router.refresh();
        }
        return;
      }

      router.refresh();
    } catch {
      setErrorText("Koneksi terganggu. Silakan coba beberapa saat lagi.");
    } finally {
      setClaiming(false);
    }
  };

  const formattedLockDate = (() => {
    if (!lockedAt) return null;
    const parsed = new Date(lockedAt);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  })();

  return (
    <main className="min-h-screen bg-[#f6f2ea] px-4 py-12 text-stone-900 flex items-center justify-center">
      <section className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9 space-y-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-stone-700">
            {mode === "needs_claim" ? (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            )}
            <span>
              {mode === "needs_claim"
                ? "Verifikasi Perangkat Pertama"
                : mode === "invite_required"
                  ? "Akses Undangan Personal"
                  : "Undangan Eksklusif Terkunci"}
            </span>
          </div>
          <span className="text-[11px] font-medium text-stone-400">
            /{slug}
          </span>
        </div>

        <div className="space-y-2 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
            Undangan Pernikahan
          </p>
          <h1 className="font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">
            {coupleNames}
          </h1>
          {(eventDate || location) && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-xs text-stone-500">
              {eventDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {eventDate}
                </span>
              )}
              {location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {location}
                </span>
              )}
            </div>
          )}
        </div>

        {guestName && (
          <div className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-center">
            <p className="text-[11px] uppercase tracking-wider text-stone-500">
              Kepada Yth.
            </p>
            <p className="mt-0.5 text-sm font-semibold text-stone-900">
              {guestName}
            </p>
          </div>
        )}

        {mode === "needs_claim" && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-stone-600 text-center">
              {customNotice?.trim() ||
                "Undangan ini dilindungi kunci perangkat pertama. Setelah dikonfirmasi, tautan hanya dapat diakses kembali melalui browser perangkat ini."}
            </p>

            {privateWarning && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{privateWarning}</span>
              </div>
            )}

            {errorText && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {errorText}
              </div>
            )}

            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
            >
              {claiming ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {claiming
                  ? "Mengonfirmasi Akses..."
                  : "Buka Undangan di Perangkat Ini"}
              </span>
            </button>
          </div>
        )}

        {mode === "locked" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-center space-y-2">
              <p className="text-xs font-medium leading-relaxed text-stone-800">
                {customNotice?.trim() ||
                  "Undangan ini bersifat eksklusif dan hanya dapat diakses oleh pemilik asli pada perangkat pertama yang membukanya."}
              </p>
              {(lockedDeviceLabel || formattedLockDate) && (
                <p className="inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-stone-600">
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Terikat pada {lockedDeviceLabel || "perangkat lain"}
                    {formattedLockDate ? ` (${formattedLockDate})` : ""}
                  </span>
                </p>
              )}
            </div>
            <p className="text-center text-[11px] leading-relaxed text-stone-500">
              Jika Anda adalah tamu terundang dan berganti browser atau perangkat, hubungi pihak mempelai untuk mereset kunci akses Anda.
            </p>
          </div>
        )}

        {mode === "invite_required" && (
          <div className="space-y-3 text-center">
            <p className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed text-stone-600">
              Undangan ini bersifat privat dan hanya dapat dibuka menggunakan tautan personal (<span className="font-mono">?to=kode-tamu</span>) yang dibagikan oleh mempelai.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
