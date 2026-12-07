'use client';

import { useEffect, useState } from 'react';
import {
  BookHeart,
  CalendarHeart,
  Check,
  Gift,
  HeartHandshake,
  Images,
  Music,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  apiFetch,
  resolveApiMediaUrl,
  type InvitationContent,
  type InvitationCoupleContent,
  type InvitationEventDetails,
  type InvitationFeaturesContent,
  type InvitationGalleryItem,
  type InvitationGiftBank,
  type InvitationLiveStreamContent,
  type InvitationQuoteItem,
  type InvitationRecord,
  type InvitationStoryItem,
  type MusicTrack,
} from '@/lib/api';
import { deleteUploadedMediaIfManaged } from '@/lib/image-upload';
import ImageUploadField from '@/components/ImageUploadField';

type EditorSubTab =
  | 'couple'
  | 'events'
  | 'story'
  | 'gallery'
  | 'gifts'
  | 'features';

const SUB_TABS: Array<{
  id: EditorSubTab;
  label: string;
  icon: typeof HeartHandshake;
}> = [
  { id: 'couple', label: 'Mempelai & Orang Tua', icon: HeartHandshake },
  { id: 'events', label: 'Akad & Resepsi', icon: CalendarHeart },
  { id: 'story', label: 'Kisah & Kutipan', icon: BookHeart },
  { id: 'gallery', label: 'Galeri & Musik', icon: Images },
  { id: 'gifts', label: 'Amplop Digital', icon: Gift },
  { id: 'features', label: 'Kontrol Fitur', icon: SlidersHorizontal },
];

const FEATURE_CONTROLS: Array<{
  key: keyof InvitationFeaturesContent;
  label: string;
  description: string;
}> = [
  {
    key: 'music',
    label: 'Musik Latar',
    description: 'Putar pemutar audio / YouTube latar belakang pada undangan.',
  },
  {
    key: 'threeD',
    label: 'Efek & Adegan 3D',
    description: 'Aktifkan kanvas WebGL 3D interaktif pada template.',
  },
  {
    key: 'particles',
    label: 'Partikel & Ornamen Gerak',
    description: 'Tampilkan efek kelopak atau cahaya partikel halus.',
  },
  {
    key: 'countdown',
    label: 'Hitung Mundur Acara',
    description: 'Tampilkan timer hitung mundur menuju hari pernikahan.',
  },
  {
    key: 'gallery',
    label: 'Galeri Foto',
    description: 'Tampilkan bagian galeri momen pre-wedding.',
  },
  {
    key: 'gifts',
    label: 'Amplop Digital & Kado',
    description: 'Tampilkan rekening transfer, QRIS, dan alamat kirim kado.',
  },
  {
    key: 'rsvp',
    label: 'Formulir RSVP',
    description: 'Izinkan tamu mengonfirmasi kehadiran dan jumlah tamu.',
  },
  {
    key: 'guestBook',
    label: 'Buku Tamu & Ucapan',
    description: 'Tampilkan papan doa dan ucapan selamat dari tamu.',
  },
];

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none';
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-stone-700';

export default function InvitationContentEditor({
  invitation,
  onChange,
  onSubmit,
  saving,
}: {
  invitation: InvitationRecord;
  onChange: (next: InvitationRecord) => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
}) {
  const [subTab, setSubTab] = useState<EditorSubTab>('couple');
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>([]);
  const [loadingMusic, setLoadingMusic] = useState(false);

  const loadMusicTracks = async () => {
    setLoadingMusic(true);
    try {
      const res = await apiFetch('/api/music');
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
    let active = true;
    void apiFetch('/api/music')
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as { tracks?: MusicTrack[] };
        if (active) setMusicTracks(data.tracks ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const content: InvitationContent = invitation.content ?? {};
  const couple: InvitationCoupleContent = content.couple ?? {};
  const akad: InvitationEventDetails = content.events?.akad ?? {};
  const resepsi: InvitationEventDetails = content.events?.resepsi ?? {};
  const liveStream: InvitationLiveStreamContent = content.liveStream ?? {};
  const story: InvitationStoryItem[] = content.story ?? [];
  const quotes: InvitationQuoteItem[] = content.quotes ?? [];
  const gallery: InvitationGalleryItem[] = content.gallery ?? [];
  const gifts = content.gifts ?? {};
  const banks: InvitationGiftBank[] = gifts.banks ?? [];
  const giftAddress = gifts.address ?? {};
  const features: InvitationFeaturesContent = content.features ?? {};

  const updateContent = (patch: Partial<InvitationContent>) => {
    onChange({
      ...invitation,
      content: {
        ...content,
        ...patch,
      },
    });
  };

  const updateCouple = (patch: Partial<InvitationCoupleContent>) => {
    updateContent({
      couple: {
        ...couple,
        ...patch,
      },
    });
  };

  const updateAkad = (patch: Partial<InvitationEventDetails>) => {
    const nextAkad = { ...akad, ...patch };
    const nextDate =
      patch.date !== undefined ? patch.date : invitation.event_date;
    const nextTime =
      patch.startTime !== undefined ? patch.startTime : invitation.event_time;
    const nextLocation =
      patch.address !== undefined ? patch.address : invitation.location;
    const nextMaps =
      patch.mapsUrl !== undefined ? patch.mapsUrl : invitation.maps_url;

    onChange({
      ...invitation,
      event_date: nextDate,
      event_time: nextTime,
      location: nextLocation,
      maps_url: nextMaps,
      content: {
        ...content,
        events: {
          ...content.events,
          akad: nextAkad,
        },
      },
    });
  };

  const updateResepsi = (patch: Partial<InvitationEventDetails>) => {
    updateContent({
      events: {
        ...content.events,
        resepsi: {
          ...resepsi,
          ...patch,
        },
      },
    });
  };

  const updateLiveStream = (patch: Partial<InvitationLiveStreamContent>) => {
    updateContent({
      liveStream: {
        ...liveStream,
        ...patch,
      },
    });
  };

  const handleCopyAkadToResepsi = () => {
    updateResepsi({
      date: akad.date ?? invitation.event_date,
      venue: akad.venue ?? '',
      address: akad.address ?? invitation.location,
      mapsUrl: akad.mapsUrl ?? invitation.maps_url,
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-stone-200 bg-white p-6 space-y-6"
    >
      {/* Header + Draft/Published Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">
            Edit Data Undangan
          </h2>
          <p className="text-xs text-stone-500">
            Data otomatis tampil pada undangan publik /{invitation.slug} untuk
            seluruh 3 template.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['published', 'draft'] as const).map((statusOption) => (
            <button
              key={statusOption}
              type="button"
              onClick={() => onChange({ ...invitation, status: statusOption })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                invitation.status === statusOption
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-600'
              }`}
            >
              {statusOption}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Bagian konten undangan"
        className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1.5"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                active
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'text-stone-600 hover:bg-white hover:text-stone-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. MEMPELAI & ORANG TUA */}
      {subTab === 'couple' && (
        <div className="space-y-6">
          <ImageUploadField
            label="Foto Sampul Utama (Opsional)"
            invitationId={invitation.id}
            slot="cover"
            value={couple.coverPhoto || ''}
            onChange={(nextUrl) => updateCouple({ coverPhoto: nextUrl })}
            placeholder="https://... atau /templates/royal-heirloom/images/..."
          />

          {/* Groom */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Data Mempelai Pria
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <label className={LABEL_CLASS}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={invitation.groom_full_name || ''}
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
                  placeholder="Bapak ..."
                  value={couple.groomFather || ''}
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
                  placeholder="Ibu ..."
                  value={couple.groomMother || ''}
                  onChange={(e) =>
                    updateCouple({ groomMother: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Urutan Anak</label>
                <input
                  type="text"
                  placeholder="Putra pertama dari"
                  value={couple.groomChildOrder || ''}
                  onChange={(e) =>
                    updateCouple({ groomChildOrder: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Instagram &amp; Kota Asal</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="@username"
                    value={couple.groomInstagram || ''}
                    onChange={(e) =>
                      updateCouple({ groomInstagram: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Kota asal"
                    value={couple.groomOrigin || ''}
                    onChange={(e) =>
                      updateCouple({ groomOrigin: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ImageUploadField
                label="Foto Mempelai Pria"
                invitationId={invitation.id}
                slot="groom"
                value={couple.groomPhoto || ''}
                onChange={(nextUrl) => updateCouple({ groomPhoto: nextUrl })}
              />
              <div>
                <label className={LABEL_CLASS}>Bio Singkat (Opsional)</label>
                <input
                  type="text"
                  placeholder="Deskripsi singkat tentang mempelai pria"
                  value={couple.groomBio || ''}
                  onChange={(e) => updateCouple({ groomBio: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* Bride */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Data Mempelai Wanita
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <label className={LABEL_CLASS}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={invitation.bride_full_name || ''}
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
                  placeholder="Bapak ..."
                  value={couple.brideFather || ''}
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
                  placeholder="Ibu ..."
                  value={couple.brideMother || ''}
                  onChange={(e) =>
                    updateCouple({ brideMother: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Urutan Anak</label>
                <input
                  type="text"
                  placeholder="Putri kedua dari"
                  value={couple.brideChildOrder || ''}
                  onChange={(e) =>
                    updateCouple({ brideChildOrder: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Instagram &amp; Kota Asal</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="@username"
                    value={couple.brideInstagram || ''}
                    onChange={(e) =>
                      updateCouple({ brideInstagram: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Kota asal"
                    value={couple.brideOrigin || ''}
                    onChange={(e) =>
                      updateCouple({ brideOrigin: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ImageUploadField
                label="Foto Mempelai Wanita"
                invitationId={invitation.id}
                slot="bride"
                value={couple.bridePhoto || ''}
                onChange={(nextUrl) => updateCouple({ bridePhoto: nextUrl })}
              />
              <div>
                <label className={LABEL_CLASS}>Bio Singkat (Opsional)</label>
                <input
                  type="text"
                  placeholder="Deskripsi singkat tentang mempelai wanita"
                  value={couple.brideBio || ''}
                  onChange={(e) => updateCouple({ brideBio: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. AKAD & RESEPSI */}
      {subTab === 'events' && (
        <div className="space-y-6">
          {/* Akad Nikah */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Sesi 1: Akad Nikah (Acara Utama &amp; Hitung Mundur)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Tanggal Akad</label>
                <input
                  type="date"
                  value={akad.date ?? invitation.event_date}
                  onChange={(e) => updateAkad({ date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Jam Mulai</label>
                <input
                  type="text"
                  placeholder="08:00 WIB"
                  value={akad.startTime ?? invitation.event_time}
                  onChange={(e) => updateAkad({ startTime: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Jam Selesai</label>
                <input
                  type="text"
                  placeholder="09:30 WIB"
                  value={akad.endTime || ''}
                  onChange={(e) => updateAkad({ endTime: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Nama Venue / Masjid</label>
                <input
                  type="text"
                  placeholder="Masjid Agung Al-Azhar"
                  value={akad.venue || ''}
                  onChange={(e) => updateAkad({ venue: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Link Google Maps Akad</label>
                <input
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={akad.mapsUrl ?? invitation.maps_url}
                  onChange={(e) => updateAkad({ mapsUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Alamat Lengkap Akad</label>
              <textarea
                rows={2}
                value={akad.address ?? invitation.location}
                onChange={(e) => updateAkad({ address: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Resepsi */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Sesi 2: Resepsi / Walimah
              </h3>
              <button
                type="button"
                onClick={handleCopyAkadToResepsi}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
              >
                Samakan Tanggal &amp; Lokasi dengan Akad
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Tanggal Resepsi</label>
                <input
                  type="date"
                  value={resepsi.date || ''}
                  onChange={(e) => updateResepsi({ date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Jam Mulai</label>
                <input
                  type="text"
                  placeholder="11:00 WIB"
                  value={resepsi.startTime || ''}
                  onChange={(e) => updateResepsi({ startTime: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Jam Selesai</label>
                <input
                  type="text"
                  placeholder="14:00 WIB"
                  value={resepsi.endTime || ''}
                  onChange={(e) => updateResepsi({ endTime: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Nama Venue / Gedung</label>
                <input
                  type="text"
                  placeholder="Balai Kartini"
                  value={resepsi.venue || ''}
                  onChange={(e) => updateResepsi({ venue: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Dress Code</label>
                <input
                  type="text"
                  placeholder="Formal / Batik"
                  value={resepsi.dressCode || ''}
                  onChange={(e) => updateResepsi({ dressCode: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Link Google Maps Resepsi</label>
                <input
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={resepsi.mapsUrl || ''}
                  onChange={(e) => updateResepsi({ mapsUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Alamat Lengkap Resepsi</label>
              <textarea
                rows={2}
                value={resepsi.address || ''}
                onChange={(e) => updateResepsi({ address: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Live Streaming */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Live Streaming Acara (Opsional)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Sematkan tayangan langsung YouTube atau tautan Instagram Live / Zoom untuk tamu jarak jauh.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateLiveStream({ enabled: !liveStream.enabled })
                }
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  liveStream.enabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                }`}
              >
                {liveStream.enabled ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>

            {liveStream.enabled && (
              <div className="space-y-4">
                <div>
                  <label className={LABEL_CLASS}>Platform Streaming</label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'youtube', label: 'YouTube Live' },
                        { id: 'instagram', label: 'Instagram Live' },
                        { id: 'zoom', label: 'Zoom Meeting' },
                      ] as const
                    ).map((plat) => {
                      const active =
                        (liveStream.platform ?? 'youtube') === plat.id;
                      return (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() =>
                            updateLiveStream({ platform: plat.id })
                          }
                          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {plat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>
                      URL Siaran Langsung (https://)
                    </label>
                    <input
                      type="url"
                      placeholder="https://youtube.com/watch?v=... atau https://zoom.us/j/..."
                      value={liveStream.url || ''}
                      onChange={(e) =>
                        updateLiveStream({ url: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>
                      Label Waktu Tayang (opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Sabtu, 28 Nov · 09:00 WIB"
                      value={liveStream.timeLabel || ''}
                      onChange={(e) =>
                        updateLiveStream({ timeLabel: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Catatan untuk Tamu Online (opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    placeholder="Saksikan prosesi Akad Nikah secara langsung dari mana saja."
                    value={liveStream.note || ''}
                    onChange={(e) => updateLiveStream({ note: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. KISAH & KUTIPAN */}
      {subTab === 'story' && (
        <div className="space-y-6">
          {/* Quotes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Kutipan / Ayat Pembuka ({quotes.length}/5)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Kosongkan untuk menggunakan ayat bawaan template.
                </p>
              </div>
              {quotes.length < 5 && (
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      quotes: [...quotes, { text: '', source: '' }],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Kutipan
                </button>
              )}
            </div>
            {quotes.map((q, idx) => (
              <div
                key={`quote-${idx}`}
                className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700">
                    Kutipan #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        quotes: quotes.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label={`Hapus kutipan ${idx + 1}`}
                    className="rounded-md p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Isi kutipan atau ayat..."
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
          </div>

          {/* Story Beats */}
          <div className="space-y-3 border-t border-stone-100 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Perjalanan Cinta / Love Story ({story.length}/8)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Digunakan oleh template Sumi Vows &amp; Polaroid Doodle.
                </p>
              </div>
              {story.length < 8 && (
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      story: [
                        ...story,
                        {
                          id: `story-${Date.now()}`,
                          phaseLabel: '',
                          title: '',
                          description: '',
                          photo: '',
                          note: '',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Babak
                </button>
              )}
            </div>
            {story.map((item, idx) => (
              <div
                key={item.id || `story-${idx}`}
                className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700">
                    Babak #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteUploadedMediaIfManaged(item.photo);
                      updateContent({
                        story: story.filter((_, i) => i !== idx),
                      });
                    }}
                    aria-label={`Hapus babak ${idx + 1}`}
                    className="rounded-md p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Tahun / Momen (cth: Oktober 2022)"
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
                </div>
                <textarea
                  rows={2}
                  placeholder="Ceritakan momen singkat..."
                  value={item.description}
                  onChange={(e) => {
                    const next = [...story];
                    next[idx] = { ...item, description: e.target.value };
                    updateContent({ story: next });
                  }}
                  className={INPUT_CLASS}
                />
                <div className="space-y-3">
                  <ImageUploadField
                    label="Foto Momen (Opsional)"
                    invitationId={invitation.id}
                    slot="story"
                    value={item.photo || ''}
                    onChange={(nextUrl) => {
                      const next = [...story];
                      next[idx] = { ...item, photo: nextUrl };
                      updateContent({ story: next });
                    }}
                  />
                  <div>
                    <label className={LABEL_CLASS}>Catatan Kaki / Caption</label>
                    <input
                      type="text"
                      placeholder="Catatan kaki / Caption singkat"
                      value={item.note || ''}
                      onChange={(e) => {
                        const next = [...story];
                        next[idx] = { ...item, note: e.target.value };
                        updateContent({ story: next });
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GALERI & MUSIK */}
      {subTab === 'gallery' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>
                Link Musik Latar (YouTube / MP3)
              </label>
              <input
                type="text"
                placeholder="https://www.youtube.com/watch?v=..."
                value={invitation.music_url || ''}
                onChange={(e) =>
                  onChange({ ...invitation, music_url: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Hashtag Acara</label>
              <input
                type="text"
                placeholder="#RakaKirana2026"
                value={invitation.hashtag || ''}
                onChange={(e) =>
                  onChange({ ...invitation, hashtag: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700">
                  <Music className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                  Perpustakaan Musik Flower Garden ({musicTracks.length})
                </h3>
                <p className="text-[11px] text-stone-500">
                  Putar pratinjau lalu klik Pilih Lagu, atau tempel URL YouTube / MP3 sendiri di atas.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingMusic}
                onClick={() => void loadMusicTracks()}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingMusic ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Muat Ulang
              </button>
            </div>

            {musicTracks.length === 0 ? (
              <p className="text-xs text-stone-400">
                Belum ada lagu di perpustakaan server. Anda tetap dapat menempelkan link YouTube atau MP3 di kolom di atas.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {musicTracks.map((track) => {
                  const isSelected =
                    (invitation.music_url || '').trim() === track.url;
                  return (
                    <div
                      key={track.filename}
                      className={`rounded-lg border p-3 space-y-2 transition ${
                        isSelected
                          ? 'border-stone-900 bg-white ring-1 ring-stone-900/15'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-stone-900">
                            {track.title}
                          </p>
                          <p className="truncate font-mono text-[10px] text-stone-400">
                            {track.mimeType === 'video/youtube'
                              ? 'YouTube Audio'
                              : `${track.filename} · ${(track.sizeBytes / (1024 * 1024)).toFixed(2)} MB`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({ ...invitation, music_url: track.url })
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : 'border border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-900 hover:text-white'
                          }`}
                        >
                          {isSelected && (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          )}
                          {isSelected ? 'Dipilih' : 'Pilih Lagu'}
                        </button>
                      </div>
                      {track.mimeType === 'video/youtube' ? (
                        <a
                          href={track.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-[11px] font-medium text-rose-700 hover:underline"
                        >
                          Buka pratinjau di YouTube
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
            )}
          </div>

          <div>
            <label className={LABEL_CLASS}>Teks Footer Penutup</label>
            <input
              type="text"
              placeholder="With Love, Raka & Kirana"
              value={invitation.footer_text || ''}
              onChange={(e) =>
                onChange({ ...invitation, footer_text: e.target.value })
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-3 border-t border-stone-100 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Daftar Foto Galeri ({gallery.length}/12)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Unggah foto hingga 5 MB per gambar atau tempel URL langsung;
                  kosongkan untuk memakai galeri demo.
                </p>
              </div>
              {gallery.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      gallery: [
                        ...gallery,
                        { url: '', caption: '', location: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Foto
                </button>
              )}
            </div>

            {gallery.map((photo, idx) => (
              <div
                key={`gallery-${idx}`}
                className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700">
                    Foto #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteUploadedMediaIfManaged(photo.url);
                      updateContent({
                        gallery: gallery.filter((_, i) => i !== idx),
                      });
                    }}
                    aria-label={`Hapus foto ${idx + 1}`}
                    className="rounded-md p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <ImageUploadField
                  label={`Gambar Foto #${idx + 1}`}
                  invitationId={invitation.id}
                  slot="gallery"
                  value={photo.url}
                  onChange={(nextUrl) => {
                    const next = [...gallery];
                    next[idx] = { ...photo, url: nextUrl };
                    updateContent({ gallery: next });
                  }}
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Judul / Caption foto"
                    value={photo.caption}
                    onChange={(e) => {
                      const next = [...gallery];
                      next[idx] = { ...photo, caption: e.target.value };
                      updateContent({ gallery: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Lokasi (opsional)"
                    value={photo.location || ''}
                    onChange={(e) => {
                      const next = [...gallery];
                      next[idx] = { ...photo, location: e.target.value };
                      updateContent({ gallery: next });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. AMPLOP DIGITAL */}
      {subTab === 'gifts' && (
        <div className="space-y-6">
          <div>
            <label className={LABEL_CLASS}>Pesan Pembuka Amplop Digital</label>
            <textarea
              rows={2}
              placeholder="Doa restu dan kehadiran Anda merupakan karunia terindah..."
              value={gifts.intro || ''}
              onChange={(e) =>
                updateContent({
                  gifts: { ...gifts, intro: e.target.value },
                })
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Rekening Bank / E-Wallet ({banks.length}/6)
              </h3>
              {banks.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      gifts: {
                        ...gifts,
                        banks: [
                          ...banks,
                          { bankName: '', accountNumber: '', accountHolder: '' },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Rekening
                </button>
              )}
            </div>

            {banks.map((bank, idx) => (
              <div
                key={`bank-${idx}`}
                className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700">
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
                    aria-label={`Hapus rekening ${idx + 1}`}
                    className="rounded-md p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Nama Bank / E-Wallet (cth: BCA / GoPay)"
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
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              QRIS &amp; Alamat Kirim Kado Fisik (Opsional)
            </h3>
            <ImageUploadField
              label="Gambar QRIS Amplop Digital"
              invitationId={invitation.id}
              slot="qris"
              value={gifts.qrisUrl || ''}
              onChange={(nextUrl) =>
                updateContent({
                  gifts: { ...gifts, qrisUrl: nextUrl },
                })
              }
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Label Alamat</label>
                <input
                  type="text"
                  placeholder="Kirim Kado ke Rumah Mempelai"
                  value={giftAddress.label || ''}
                  onChange={(e) =>
                    updateContent({
                      gifts: {
                        ...gifts,
                        address: { ...giftAddress, label: e.target.value },
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>No. Telepon Penerima</label>
                <input
                  type="text"
                  placeholder="0812-3456-7890"
                  value={giftAddress.phone || ''}
                  onChange={(e) =>
                    updateContent({
                      gifts: {
                        ...gifts,
                        address: { ...giftAddress, phone: e.target.value },
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Alamat Pengiriman</label>
              <textarea
                rows={2}
                placeholder="Alamat lengkap pengiriman hadiah..."
                value={giftAddress.address || ''}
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
        </div>
      )}

      {/* 6. KONTROL FITUR */}
      {subTab === 'features' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURE_CONTROLS.map((ctrl) => {
            const enabled = features[ctrl.key] !== false;
            return (
              <button
                key={ctrl.key}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() =>
                  updateContent({
                    features: {
                      ...features,
                      [ctrl.key]: !enabled,
                    },
                  })
                }
                className="flex items-start justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4 text-left hover:border-stone-300 transition"
              >
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    {ctrl.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    {ctrl.description}
                  </p>
                </div>
                <span
                  className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                    enabled ? 'bg-stone-900' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                      enabled ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
        <p className="text-[11px] text-stone-500">
          Klik simpan setelah selesai mengubah tab mana pun.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-stone-900 px-6 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-stone-800 disabled:opacity-50 transition"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </form>
  );
}
