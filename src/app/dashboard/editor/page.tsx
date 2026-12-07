"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bodoni_Moda,
  Caveat,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Lora,
  Plus_Jakarta_Sans,
} from "next/font/google";
import {
  ArrowLeft,
  Monitor,
  Pencil,
  Save,
  Smartphone,
} from "lucide-react";
import "@/templates/royal-heirloom/styles/template.css";
import "@/templates/sumi-vows/styles/sumi-vows.css";
import "@/templates/polaroid-doodle/styles/polaroid-doodle.css";
import {
  apiFetch,
  type DynamicInvitationOverride,
  type InvitationRecord,
} from "@/lib/api";
import {
  TEMPLATE_REGISTRY,
  getTemplateEntry,
  type TemplateSlug,
} from "@/templates/registry";
import CustomSelect from "@/components/CustomSelect";
import { VisualEditProvider } from "@/components/VisualEditContext";
import VisualEditDrawer from "@/components/VisualEditDrawer";
import RoyalHeirloomPreview from "@/templates/royal-heirloom/RoyalHeirloomPreview";
import SumiVowsPreview from "@/templates/sumi-vows/SumiVowsPreview";
import PolaroidDoodlePreview from "@/templates/polaroid-doodle/PolaroidDoodlePreview";

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const lora = Lora({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-sumi-display",
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sumi-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-ks-display",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-ks-hand",
  weight: ["500", "600", "700"],
  display: "swap",
});
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-ks-body",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

function VisualEditorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id") || "";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [invitation, setInvitation] = useState<InvitationRecord | null>(null);
  const [penEnabled, setPenEnabled] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const authRes = await apiFetch("/api/auth/me");
        if (!authRes.ok) {
          router.push("/login");
          return;
        }
        const invRes = await apiFetch("/api/invitations");
        if (!invRes.ok) {
          router.push("/dashboard");
          return;
        }
        const data = (await invRes.json()) as {
          invitations?: InvitationRecord[];
        };
        const list = data.invitations ?? [];
        const target =
          list.find((item) => item.id === requestedId) || list[0] || null;
        if (!target) {
          router.push("/dashboard");
          return;
        }
        if (active) {
          setInvitation(target);
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [requestedId, router]);

  const handleSave = useCallback(async () => {
    if (!invitation) return;
    setSaving(true);
    setToast(null);
    try {
      const res = await apiFetch("/api/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: invitation.id,
          template_id: invitation.template_id,
          theme_preset: invitation.theme_preset,
          status: invitation.status,
          groom_name: invitation.groom_name,
          groom_full_name: invitation.groom_full_name ?? "",
          bride_name: invitation.bride_name,
          bride_full_name: invitation.bride_full_name ?? "",
          event_date: invitation.event_date,
          event_time: invitation.event_time,
          location: invitation.location,
          maps_url: invitation.maps_url,
          music_url: invitation.music_url ?? "",
          hashtag: invitation.hashtag ?? "",
          footer_text: invitation.footer_text ?? "",
          content: invitation.content ?? {},
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        invitation?: InvitationRecord;
        message?: string;
        error?: string;
      } | null;

      if (!res.ok) {
        setToast({
          kind: "error",
          text:
            payload?.message ||
            payload?.error ||
            "Gagal menyimpan perubahan.",
        });
      } else {
        if (payload?.invitation) setInvitation(payload.invitation);
        setToast({
          kind: "success",
          text: "Semua perubahan undangan berhasil disimpan!",
        });
      }
    } catch {
      setToast({
        kind: "error",
        text: "Gagal menyimpan: koneksi terganggu.",
      });
    } finally {
      setSaving(false);
    }
  }, [invitation]);

  if (loading || !invitation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 text-xs text-stone-500">
        Memuat Visual Template Editor...
      </div>
    );
  }

  const activeTemplate = getTemplateEntry(invitation.template_id);

  const override: DynamicInvitationOverride = {
    invitationId: invitation.id,
    planTier: invitation.plan_tier,
    guestName: "Budi & Partner",
    themePreset: invitation.theme_preset,
    groomName: invitation.groom_name,
    groomFullName: invitation.groom_full_name,
    brideName: invitation.bride_name,
    brideFullName: invitation.bride_full_name,
    eventDate: invitation.event_date,
    eventTime: invitation.event_time,
    location: invitation.location,
    mapsUrl: invitation.maps_url,
    musicUrl: invitation.music_url,
    hashtag: invitation.hashtag,
    footerText: invitation.footer_text,
    content: invitation.content,
  };

  return (
    <VisualEditProvider enabled={penEnabled}>
      <div className="min-h-screen bg-stone-900">
        <header className="sticky top-0 z-[80] border-b border-stone-200 bg-white/95 text-stone-900 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Client Area
              </Link>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-stone-900">
                  Visual Editor · /{invitation.slug}
                </p>
                <p className="text-[11px] text-stone-500">
                  Klik ikon pena pada foto atau teks untuk mengedit langsung
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <CustomSelect
                  compact
                  ariaLabel="Pilih Template"
                  value={invitation.template_id}
                  onChange={(val) => {
                    const entry = getTemplateEntry(val as TemplateSlug);
                    setInvitation({
                      ...invitation,
                      template_id: entry.slug,
                      theme_preset: entry.presets.includes(
                        invitation.theme_preset
                      )
                        ? invitation.theme_preset
                        : entry.presets[0],
                    });
                  }}
                  options={TEMPLATE_REGISTRY.map((t) => ({
                    value: t.slug,
                    label: t.name,
                  }))}
                />
              </div>

              <div className="w-32">
                <CustomSelect
                  compact
                  ariaLabel="Pilih Preset Warna"
                  value={invitation.theme_preset}
                  onChange={(val) =>
                    setInvitation({ ...invitation, theme_preset: val })
                  }
                  options={activeTemplate.presets.map((p) => ({
                    value: p,
                    label: p,
                  }))}
                />
              </div>

              <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-label="Tampilan Mobile"
                  className={`rounded-md p-1.5 ${
                    viewport === "mobile"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-label="Tampilan Desktop"
                  className={`rounded-md p-1.5 ${
                    viewport === "desktop"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPenEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  penEnabled
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-stone-200 bg-white text-stone-600"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                {penEnabled ? "Ikon Edit Aktif" : "Mode Pratinjau"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>

          {toast && (
            <div
              className={`border-t px-4 py-2 text-center text-xs font-medium ${
                toast.kind === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {toast.text}
            </div>
          )}
        </header>

        <div
          className={
            viewport === "mobile"
              ? "mx-auto my-6 max-w-[400px] overflow-x-hidden rounded-3xl border-4 border-stone-700 shadow-2xl"
              : "w-full"
          }
        >
          {invitation.template_id === "sumi-vows" ? (
            <div
              lang="id"
              className={`${cormorantGaramond.variable} ${dmSans.variable} template-sumi-vows antialiased`}
            >
              <SumiVowsPreview
                presetKey={invitation.theme_preset}
                override={override}
              />
            </div>
          ) : invitation.template_id === "polaroid-doodle" ? (
            <div
              lang="id"
              className={`${fraunces.variable} ${caveat.variable} ${plusJakartaSans.variable} template-polaroid-doodle antialiased`}
            >
              <PolaroidDoodlePreview
                presetKey={invitation.theme_preset}
                override={override}
              />
            </div>
          ) : (
            <div
              lang="id"
              className={`${bodoniModa.variable} ${lora.variable} template-royal-heirloom antialiased`}
            >
              <RoyalHeirloomPreview
                presetKey={invitation.theme_preset}
                override={override}
              />
            </div>
          )}
        </div>

        <VisualEditDrawer
          invitation={invitation}
          onChange={setInvitation}
          onSave={handleSave}
          saving={saving}
        />
      </div>
    </VisualEditProvider>
  );
}

export default function VisualEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-xs text-stone-500">
          Memuat Visual Template Editor...
        </div>
      }
    >
      <VisualEditorInner />
    </Suspense>
  );
}
