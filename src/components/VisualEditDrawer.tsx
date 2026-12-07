"use client";

import { useEffect, useState } from "react";
import { Check, Music, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  apiFetch,
  resolveApiMediaUrl,
  type InvitationContent,
  type InvitationCoupleContent,
  type InvitationEventDetails,
  type InvitationGalleryItem,
  type InvitationGiftBank,
  type InvitationLiveStreamContent,
  type InvitationQuoteItem,
  type InvitationRecord,
  type InvitationStoryItem,
  type LiveStreamPlatform,
  type MusicTrack,
} from "@/lib/api";
import CustomSelect from "@/components/CustomSelect";
import ImageUploadField from "@/components/ImageUploadField";
import {
  useVisualEdit,
  type VisualEditSectionId,
} from "@/components/VisualEditContext";

const SECTION_TITLES: Record<VisualEditSectionId, string> = {
  cover: "Sampul & Judul Undangan",
  quote: "Ayat & Kutipan",
  groom: "Profil Mempelai Pria",
  bride: "Profil Mempelai Wanita",
  akad: "Acara Akad Nikah",
  resepsi: "Acara Resepsi",
  livestream: "Live Streaming",
  story: "Kisah Perjalanan Cinta",
  gallery: "Galeri Foto",
  gifts: "Amplop Digital & Kado",
  music: "Musik Latar",
  footer: "Penutup & Hashtag",
};

const INPUT_CLASS =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none";
const LABEL_CLASS = "mb-1 block text-[11px] font-semibold text-stone-700";

export default function VisualEditDrawer({
  invitation,
  onChange,
  onSave,
  saving,
}: {
  invitation: InvitationRecord;
  onChange: (next: InvitationRecord) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}) {
  const { activeSection, closeEditor } = useVisualEdit();
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>([]);
  const [loadingMusic, setLoadingMusic] = useState(false);

  const loadMusic = async () => {
    setLoadingMusic(true);
    try {
      const res = await apiFetch("/api/music");
      if (res.ok) {
        const data = (await res.json()) as { tracks?: MusicTrack[] };
        setMusicTracks(data.tracks ?? []);
      }
    } catch {
      // Ignore transient music fetch errors
    } finally {
      setLoadingMusic(false);
    }
  };

  useEffect(() => {
    if (activeSection !== "music" || musicTracks.length > 0) return;
    let active = true;
    void apiFetch("/api/music")
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as { tracks?: MusicTrack[] };
        if (active) setMusicTracks(data.tracks ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeSection, musicTracks.length]);

  if (!activeSection) return null;

  const content: InvitationContent = invitation.content ?? {};
  const couple: InvitationCoupleContent = content.couple ?? {};
  const akad: InvitationEventDetails = content.events?.akad ?? {};
  const resepsi: InvitationEventDetails = content.events?.resepsi ?? {};
  const liveStream: InvitationLiveStreamContent = content.liveStream ?? {};
  const quotes: InvitationQuoteItem[] = content.quotes ?? [];
  const story: InvitationStoryItem[] = content.story ?? [];
  const gallery: InvitationGalleryItem[] = content.gallery ?? [];
  const gifts = content.gifts ?? {};
  const banks: InvitationGiftBank[] = gifts.banks ?? [];
  const giftAddress = gifts.address ?? {};

  const updateContent = (patch: Partial<InvitationContent>) => {
    onChange({
      ...invitation,
      content: { ...content, ...patch },
    });
  };

  const updateCouple = (patch: Partial<InvitationCoupleContent>) => {
    updateContent({ couple: { ...couple, ...patch } });
  };

  const updateAkad = (patch: Partial<InvitationEventDetails>) => {
    const nextAkad = { ...akad, ...patch };
    onChange({
      ...invitation,
      event_date: patch.date !== undefined ? patch.date : invitation.event_date,
      event_time:
        patch.startTime !== undefined ? patch.startTime : invitation.event_time,
      location:
        patch.address !== undefined ? patch.address : invitation.location,
      maps_url:
        patch.mapsUrl !== undefined ? patch.mapsUrl : invitation.maps_url,
      content: {
        ...content,
        events: { ...content.events, akad: nextAkad },
      },
    });
  };

  const updateResepsi = (patch: Partial<InvitationEventDetails>) => {
    updateContent({
      events: { ...content.events, resepsi: { ...resepsi, ...patch } },
    });
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-black/35 backdrop-blur-[1px]"
      onClick={closeEditor}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${SECTION_TITLES[activeSection]}`}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white text-stone-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
              Edit Langsung
            </p>
            <h2 className="text-sm font-semibold text-stone-900">
              {SECTION_TITLES[activeSection]}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeEditor}
            aria-label="Tutup panel edit"
            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeSection === "cover" && (
            <>
              <ImageUploadField
                label="Foto Sampul Utama"
                invitationId={invitation.id}
                slot="cover"
                value={couple.coverPhoto || ""}
                onChange={(nextUrl) => updateCouple({ coverPhoto: nextUrl })}
              />
              <div>
                <label className={LABEL_CLASS}>Nama Panggilan Pria</label>
                <input
                  type="text"
                  value={invitation.groom_name}
                  onChange={(e) =>
                    onChange({ ...invitation, groom_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Panggilan Wanita</label>
                <input
                  type="text"
                  value={invitation.bride_name}
                  onChange={(e) =>
                    onChange({ ...invitation, bride_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Salam Pembuka</label>
                <input
                  type="text"
                  placeholder="Assalamualaikum Warahmatullahi Wabarakatuh"
                  value={content.openingGreeting || ""}
                  onChange={(e) =>
                    updateContent({ openingGreeting: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Deskripsi Pembuka</label>
                <textarea
                  rows={3}
                  placeholder="Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk turut merayakan hari bahagia pernikahan kami."
                  value={content.openingDescription || ""}
                  onChange={(e) =>
                    updateContent({ openingDescription: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Hashtag Acara</label>
                <input
                  type="text"
                  value={invitation.hashtag || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, hashtag: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "quote" && (
            <div className="space-y-3">
              {quotes.map((q, idx) => (
                <div
                  key={`q-${idx}`}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-600">
                      Kutipan #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          quotes: quotes.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Teks ayat atau kutipan..."
                    value={q.text}
                    onChange={(e) => {
                      const next = [...quotes];
                      next[idx] = { ...q, text: e.target.value };
                      updateContent({ quotes: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Sumber (cth: QS. Ar-Rum: 21)"
                    value={q.source}
                    onChange={(e) => {
                      const next = [...quotes];
                      next[idx] = { ...q, source: e.target.value };
                      updateContent({ quotes: next });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    quotes: [...quotes, { text: "", source: "" }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Kutipan
              </button>
            </div>
          )}

          {activeSection === "groom" && (
            <>
              <ImageUploadField
                label="Foto Mempelai Pria"
                invitationId={invitation.id}
                slot="groom"
                value={couple.groomPhoto || ""}
                onChange={(nextUrl) => updateCouple({ groomPhoto: nextUrl })}
              />
              <div>
                <label className={LABEL_CLASS}>Nama Panggilan</label>
                <input
                  type="text"
                  value={invitation.groom_name}
                  onChange={(e) =>
                    onChange({ ...invitation, groom_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={invitation.groom_full_name || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, groom_full_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Ayah</label>
                <input
                  type="text"
                  value={couple.groomFather || ""}
                  onChange={(e) =>
                    updateCouple({ groomFather: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Ibu</label>
                <input
                  type="text"
                  value={couple.groomMother || ""}
                  onChange={(e) =>
                    updateCouple({ groomMother: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Keterangan Anak</label>
                <input
                  type="text"
                  placeholder="Putra pertama dari..."
                  value={couple.groomChildOrder || ""}
                  onChange={(e) =>
                    updateCouple({ groomChildOrder: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Instagram</label>
                <input
                  type="text"
                  placeholder="@username"
                  value={couple.groomInstagram || ""}
                  onChange={(e) =>
                    updateCouple({ groomInstagram: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "bride" && (
            <>
              <ImageUploadField
                label="Foto Mempelai Wanita"
                invitationId={invitation.id}
                slot="bride"
                value={couple.bridePhoto || ""}
                onChange={(nextUrl) => updateCouple({ bridePhoto: nextUrl })}
              />
              <div>
                <label className={LABEL_CLASS}>Nama Panggilan</label>
                <input
                  type="text"
                  value={invitation.bride_name}
                  onChange={(e) =>
                    onChange({ ...invitation, bride_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={invitation.bride_full_name || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, bride_full_name: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Ayah</label>
                <input
                  type="text"
                  value={couple.brideFather || ""}
                  onChange={(e) =>
                    updateCouple({ brideFather: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Ibu</label>
                <input
                  type="text"
                  value={couple.brideMother || ""}
                  onChange={(e) =>
                    updateCouple({ brideMother: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Keterangan Anak</label>
                <input
                  type="text"
                  placeholder="Putri kedua dari..."
                  value={couple.brideChildOrder || ""}
                  onChange={(e) =>
                    updateCouple({ brideChildOrder: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Instagram</label>
                <input
                  type="text"
                  placeholder="@username"
                  value={couple.brideInstagram || ""}
                  onChange={(e) =>
                    updateCouple({ brideInstagram: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "akad" && (
            <>
              <div>
                <label className={LABEL_CLASS}>Tanggal Akad</label>
                <input
                  type="date"
                  value={akad.date || invitation.event_date || ""}
                  onChange={(e) => updateAkad({ date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Jam Mulai</label>
                  <input
                    type="text"
                    placeholder="08:00 WIB"
                    value={akad.startTime || invitation.event_time || ""}
                    onChange={(e) => updateAkad({ startTime: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Jam Selesai</label>
                  <input
                    type="text"
                    placeholder="10:00 WIB"
                    value={akad.endTime || ""}
                    onChange={(e) => updateAkad({ endTime: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Tempat / Gedung</label>
                <input
                  type="text"
                  value={akad.venue || ""}
                  onChange={(e) => updateAkad({ venue: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Alamat Lengkap</label>
                <textarea
                  rows={2}
                  value={akad.address || invitation.location || ""}
                  onChange={(e) => updateAkad({ address: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Link Google Maps</label>
                <input
                  type="url"
                  value={akad.mapsUrl || invitation.maps_url || ""}
                  onChange={(e) => updateAkad({ mapsUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "resepsi" && (
            <>
              <div>
                <label className={LABEL_CLASS}>Tanggal Resepsi</label>
                <input
                  type="date"
                  value={resepsi.date || akad.date || invitation.event_date || ""}
                  onChange={(e) => updateResepsi({ date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Jam Mulai</label>
                  <input
                    type="text"
                    placeholder="11:00 WIB"
                    value={resepsi.startTime || ""}
                    onChange={(e) =>
                      updateResepsi({ startTime: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Jam Selesai</label>
                  <input
                    type="text"
                    placeholder="14:00 WIB"
                    value={resepsi.endTime || ""}
                    onChange={(e) => updateResepsi({ endTime: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Tempat / Gedung</label>
                <input
                  type="text"
                  value={resepsi.venue || ""}
                  onChange={(e) => updateResepsi({ venue: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Alamat Lengkap</label>
                <textarea
                  rows={2}
                  value={resepsi.address || ""}
                  onChange={(e) => updateResepsi({ address: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Link Google Maps</label>
                <input
                  type="url"
                  value={resepsi.mapsUrl || ""}
                  onChange={(e) => updateResepsi({ mapsUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Dress Code</label>
                <input
                  type="text"
                  value={resepsi.dressCode || ""}
                  onChange={(e) => updateResepsi({ dressCode: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "livestream" && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-3">
                <span className="text-xs font-semibold text-stone-900">
                  Aktifkan Live Streaming
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      liveStream: {
                        ...liveStream,
                        enabled: !liveStream.enabled,
                      },
                    })
                  }
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    liveStream.enabled
                      ? "bg-emerald-600 text-white"
                      : "border border-stone-300 bg-white text-stone-600"
                  }`}
                >
                  {liveStream.enabled ? "Aktif" : "Nonaktif"}
                </button>
              </div>
              <div>
                <label className={LABEL_CLASS}>Platform</label>
                <CustomSelect
                  ariaLabel="Platform Live Streaming"
                  value={liveStream.platform || "youtube"}
                  onChange={(val) =>
                    updateContent({
                      liveStream: {
                        ...liveStream,
                        platform: val as LiveStreamPlatform,
                      },
                    })
                  }
                  options={[
                    { value: "youtube", label: "YouTube Live" },
                    { value: "instagram", label: "Instagram Live" },
                    { value: "zoom", label: "Zoom Meeting" },
                  ]}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Link Siaran</label>
                <input
                  type="url"
                  value={liveStream.url || ""}
                  onChange={(e) =>
                    updateContent({
                      liveStream: { ...liveStream, url: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Jadwal / Jam Tayang</label>
                <input
                  type="text"
                  value={liveStream.timeLabel || ""}
                  onChange={(e) =>
                    updateContent({
                      liveStream: { ...liveStream, timeLabel: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Catatan Tamu</label>
                <input
                  type="text"
                  value={liveStream.note || ""}
                  onChange={(e) =>
                    updateContent({
                      liveStream: { ...liveStream, note: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {activeSection === "story" && (
            <div className="space-y-3">
              {story.map((item, idx) => (
                <div
                  key={item.id || `story-${idx}`}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-600">
                      Babak #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          story: story.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <ImageUploadField
                    label="Foto Momen (Opsional)"
                    invitationId={invitation.id}
                    slot="story"
                    value={item.photo || ""}
                    onChange={(nextUrl) => {
                      const next = [...story];
                      next[idx] = { ...item, photo: nextUrl };
                      updateContent({ story: next });
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Label Fase (cth: Babak 01 · 2022)"
                    value={item.phaseLabel}
                    onChange={(e) => {
                      const next = [...story];
                      next[idx] = { ...item, phaseLabel: e.target.value };
                      updateContent({ story: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Judul Babak"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...story];
                      next[idx] = { ...item, title: e.target.value };
                      updateContent({ story: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <textarea
                    rows={2}
                    placeholder="Cerita singkat..."
                    value={item.description}
                    onChange={(e) => {
                      const next = [...story];
                      next[idx] = { ...item, description: e.target.value };
                      updateContent({ story: next });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    story: [
                      ...story,
                      {
                        id: `story-${Date.now()}`,
                        phaseLabel: `Babak ${story.length + 1}`,
                        title: "",
                        description: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Babak Kisah
              </button>
            </div>
          )}

          {activeSection === "gallery" && (
            <div className="space-y-3">
              {gallery.map((photo, idx) => (
                <div
                  key={`gal-${idx}`}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-600">
                      Foto #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          gallery: gallery.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <ImageUploadField
                    label={`Upload Foto #${idx + 1}`}
                    invitationId={invitation.id}
                    slot="gallery"
                    value={photo.url}
                    onChange={(nextUrl) => {
                      const next = [...gallery];
                      next[idx] = { ...photo, url: nextUrl };
                      updateContent({ gallery: next });
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Caption foto"
                    value={photo.caption}
                    onChange={(e) => {
                      const next = [...gallery];
                      next[idx] = { ...photo, caption: e.target.value };
                      updateContent({ gallery: next });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
              {gallery.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      gallery: [
                        ...gallery,
                        { url: "", caption: "", location: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Foto Galeri
                </button>
              )}
            </div>
          )}

          {activeSection === "gifts" && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Pesan Pembuka Hadiah</label>
                <textarea
                  rows={2}
                  value={gifts.intro || ""}
                  onChange={(e) =>
                    updateContent({ gifts: { ...gifts, intro: e.target.value } })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <ImageUploadField
                label="Gambar QRIS (Opsional)"
                invitationId={invitation.id}
                slot="qris"
                value={gifts.qrisUrl || ""}
                onChange={(nextUrl) =>
                  updateContent({ gifts: { ...gifts, qrisUrl: nextUrl } })
                }
              />
              {banks.map((bank, idx) => (
                <div
                  key={`bank-${idx}`}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-600">
                      Rekening #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          gifts: {
                            ...gifts,
                            banks: banks.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Bank (BCA / Mandiri)"
                    value={bank.bankName}
                    onChange={(e) => {
                      const next = [...banks];
                      next[idx] = { ...bank, bankName: e.target.value };
                      updateContent({ gifts: { ...gifts, banks: next } });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Nomor Rekening"
                    value={bank.accountNumber}
                    onChange={(e) => {
                      const next = [...banks];
                      next[idx] = { ...bank, accountNumber: e.target.value };
                      updateContent({ gifts: { ...gifts, banks: next } });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Atas Nama"
                    value={bank.accountHolder}
                    onChange={(e) => {
                      const next = [...banks];
                      next[idx] = { ...bank, accountHolder: e.target.value };
                      updateContent({ gifts: { ...gifts, banks: next } });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    gifts: {
                      ...gifts,
                      banks: [
                        ...banks,
                        { bankName: "", accountNumber: "", accountHolder: "" },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Rekening
              </button>
              <div>
                <label className={LABEL_CLASS}>Alamat Kirim Kado</label>
                <textarea
                  rows={2}
                  value={giftAddress.address || ""}
                  onChange={(e) =>
                    updateContent({
                      gifts: {
                        ...gifts,
                        address: { ...giftAddress, address: e.target.value },
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {activeSection === "music" && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>
                  Link Musik Latar (YouTube / MP3)
                </label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=... atau pilih di bawah"
                  value={invitation.music_url || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, music_url: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <Music className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                    Perpustakaan Musik ({musicTracks.length})
                  </span>
                  <button
                    type="button"
                    disabled={loadingMusic}
                    onClick={() => void loadMusic()}
                    className="inline-flex items-center gap-1 rounded border border-stone-200 px-2 py-1 text-[11px] text-stone-600 hover:bg-stone-100"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingMusic ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Muat Ulang
                  </button>
                </div>
                {musicTracks.map((track) => {
                  const isSelected =
                    (invitation.music_url || "").trim() === track.url;
                  return (
                    <div
                      key={track.filename}
                      className={`rounded-lg border p-2.5 space-y-2 ${
                        isSelected
                          ? "border-stone-900 bg-stone-50"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-stone-900">
                          {track.title}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({ ...invitation, music_url: track.url })
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                            isSelected
                              ? "bg-emerald-600 text-white"
                              : "border border-stone-200 bg-white text-stone-800 hover:bg-stone-900 hover:text-white"
                          }`}
                        >
                          {isSelected && (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          )}
                          {isSelected ? "Dipilih" : "Pilih"}
                        </button>
                      </div>
                      {track.mimeType === "video/youtube" ? (
                        <a
                          href={track.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-[11px] font-medium text-rose-700 hover:underline"
                        >
                          Pratinjau di YouTube
                        </a>
                      ) : (
                        <audio
                          controls
                          preload="none"
                          src={resolveApiMediaUrl(track.url)}
                          className="h-8 w-full"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === "footer" && (
            <>
              <div>
                <label className={LABEL_CLASS}>Teks Footer Penutup</label>
                <input
                  type="text"
                  placeholder="With Love, Raka & Kirana"
                  value={invitation.footer_text || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, footer_text: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Hashtag Acara</label>
                <input
                  type="text"
                  value={invitation.hashtag || ""}
                  onChange={(e) =>
                    onChange({ ...invitation, hashtag: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-5 py-3.5">
          <button
            type="button"
            onClick={closeEditor}
            className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            Selesai
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </aside>
    </div>
  );
}
