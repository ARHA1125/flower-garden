'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  KeyRound,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch, type InvitationRecord } from '@/lib/api';
import type { ShareableGuest } from '@/lib/guest-share';

interface VenueStats {
  totalInvited: number;
  checkedInGuests: number;
  totalPaxArrived: number;
}

interface CheckinInvitationMeta {
  id: string;
  slug: string;
  title: string;
  groom_name: string;
  bride_name: string;
  event_date: string;
  location: string;
}

interface CheckinStatsPayload {
  invitation: CheckinInvitationMeta;
  stats: VenueStats;
  recentArrivals: ShareableGuest[];
  guests: ShareableGuest[];
  error?: string;
  message?: string;
}

interface ScanFeedback {
  status: 'checked_in' | 'already_checked_in' | 'invalid' | 'wrong_event';
  message: string;
  guest?: ShareableGuest;
  payloadScanned: string;
  paxUsed: number;
}

interface BarcodeDetectorLike {
  detect: (
    source: HTMLCanvasElement | HTMLVideoElement
  ) => Promise<Array<{ rawValue?: string }>>;
}

export default function ReceptionCheckinPage() {
  const [loading, setLoading] = useState(true);
  const [ownerInvitations, setOwnerInvitations] = useState<InvitationRecord[]>(
    []
  );
  const [selectedInvitationId, setSelectedInvitationId] = useState('');
  const [woSlug, setWoSlug] = useState('');
  const [woPin, setWoPin] = useState('');
  const [unlockedMeta, setUnlockedMeta] =
    useState<CheckinInvitationMeta | null>(null);
  const [stats, setStats] = useState<VenueStats>({
    totalInvited: 0,
    checkedInGuests: 0,
    totalPaxArrived: 0,
  });
  const [guests, setGuests] = useState<ShareableGuest[]>([]);
  const [recentArrivals, setRecentArrivals] = useState<ShareableGuest[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  // Scanner & Check-in state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [paxCount, setPaxCount] = useState(1);
  const [manualInput, setManualInput] = useState('');
  const [guestFilter, setGuestFilter] = useState('');
  const [scanningBusy, setScanningBusy] = useState(false);
  const [scanResult, setScanResult] = useState<ScanFeedback | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{ value: string; at: number }>({
    value: '',
    at: 0,
  });
  const busyRef = useRef(false);

  const loadStats = useCallback(
    async (opts: { invitationId?: string; slug?: string; pin?: string }) => {
      setAuthError(null);
      try {
        const res = await apiFetch('/api/checkin/stats', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(opts),
        });
        const payload = (await res.json().catch(() => null)) as
          | CheckinStatsPayload
          | null;

        if (!res.ok || !payload?.invitation) {
          setUnlockedMeta(null);
          setAuthError(
            payload?.message ||
              payload?.error ||
              'Gagal membuka akses resepsionis. Periksa slug dan PIN WO Anda.'
          );
          return false;
        }

        setUnlockedMeta(payload.invitation);
        setStats(payload.stats);
        setRecentArrivals(payload.recentArrivals ?? []);
        setGuests(payload.guests ?? []);
        return true;
      } catch {
        setAuthError('Gagal terhubung ke server check-in.');
        return false;
      }
    },
    []
  );

  useEffect(() => {
    const bootstrap = async () => {
      const params = new URLSearchParams(window.location.search);
      const querySlug = params.get('slug')?.trim() || '';
      const queryInvId = params.get('invitationId')?.trim() || '';
      if (querySlug) setWoSlug(querySlug);

      try {
        const invRes = await apiFetch('/api/invitations');
        if (invRes.ok) {
          const invPayload = (await invRes.json()) as {
            invitations?: InvitationRecord[];
            invitation?: InvitationRecord | null;
          };
          const list =
            invPayload.invitations ??
            (invPayload.invitation ? [invPayload.invitation] : []);
          setOwnerInvitations(list);

          const matched =
            list.find((item) => item.id === queryInvId) ||
            list.find(
              (item) =>
                querySlug && item.slug.toLowerCase() === querySlug.toLowerCase()
            ) ||
            list[0];

          if (matched) {
            setSelectedInvitationId(matched.id);
            await loadStats({ invitationId: matched.id });
          }
        }
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, [loadStats]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const submitScanPayload = useCallback(
    async (
      rawPayload: string,
      opts: { paxOverride?: number; confirmDuplicate?: boolean } = {}
    ) => {
      const trimmed = rawPayload.trim();
      if (!trimmed || !unlockedMeta) return;

      busyRef.current = true;
      setScanningBusy(true);
      const effectivePax = opts.paxOverride ?? paxCount;

      try {
        const res = await apiFetch('/api/checkin/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invitationId: selectedInvitationId || unlockedMeta.id,
            slug: unlockedMeta.slug,
            pin: woPin.trim() || undefined,
            payload: trimmed,
            paxCount: effectivePax,
            confirmDuplicate: opts.confirmDuplicate === true,
          }),
        });

        const data = (await res.json().catch(() => null)) as {
          status?: ScanFeedback['status'];
          message?: string;
          guest?: ShareableGuest;
          stats?: VenueStats;
          error?: string;
        } | null;

        if (!res.ok || !data?.status) {
          setScanResult({
            status: 'invalid',
            message:
              data?.message || data?.error || 'Gagal memproses check-in QR.',
            payloadScanned: trimmed,
            paxUsed: effectivePax,
          });
          return;
        }

        setScanResult({
          status: data.status,
          message: data.message ?? '',
          guest: data.guest,
          payloadScanned: trimmed,
          paxUsed: effectivePax,
        });

        if (data.stats) {
          setStats(data.stats);
        }
        if (data.status === 'checked_in') {
          await loadStats(
            selectedInvitationId
              ? { invitationId: selectedInvitationId }
              : { slug: unlockedMeta.slug, pin: woPin.trim() }
          );
          setManualInput('');
        }
      } catch {
        setScanResult({
          status: 'invalid',
          message: 'Koneksi terganggu saat mengirim data check-in.',
          payloadScanned: trimmed,
          paxUsed: effectivePax,
        });
      } finally {
        busyRef.current = false;
        setScanningBusy(false);
      }
    },
    [loadStats, paxCount, selectedInvitationId, unlockedMeta, woPin]
  );

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Browser ini tidak mendukung akses kamera. Gunakan input kode manual di bawah.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: {
            formats: string[];
          }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;
      const detector = BarcodeDetectorCtor
        ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
        : null;

      let lastFrameCheck = 0;

      const tick = async (ts: number) => {
        if (!streamRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (
          video &&
          canvas &&
          video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA &&
          ts - lastFrameCheck >= 180 &&
          !busyRef.current
        ) {
          lastFrameCheck = ts;
          const width = video.videoWidth || 640;
          const height = video.videoHeight || 480;
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }

          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);

            let detectedText: string | null = null;
            if (detector) {
              try {
                const hits = await detector.detect(canvas);
                const first = hits.find((h) => Boolean(h.rawValue?.trim()));
                detectedText = first?.rawValue?.trim() ?? null;
              } catch {
                // Fallback to jsQR below.
              }
            }

            if (!detectedText) {
              const imageData = ctx.getImageData(0, 0, width, height);
              const decoded = jsQR(imageData.data, width, height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded?.data?.trim()) {
                detectedText = decoded.data.trim();
              }
            }

            if (detectedText) {
              const now = Date.now();
              const isSameRecent =
                lastScanRef.current.value === detectedText &&
                now - lastScanRef.current.at < 2600;
              if (!isSameRecent) {
                lastScanRef.current = { value: detectedText, at: now };
                void submitScanPayload(detectedText);
              }
            }
          }
        }

        rafRef.current = window.requestAnimationFrame((nextTs) => {
          void tick(nextTs);
        });
      };

      window.requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => {});
        }
        rafRef.current = window.requestAnimationFrame((nextTs) => {
          void tick(nextTs);
        });
      });
    } catch {
      stopCamera();
      setCameraError(
        'Izin kamera ditolak atau kamera tidak tersedia. Gunakan pencarian manual di bawah.'
      );
    }
  };

  const handleWoPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!woSlug.trim() || !woPin.trim()) {
      setAuthError('Slug undangan dan PIN Resepsionis wajib diisi.');
      return;
    }
    setLoading(true);
    await loadStats({ slug: woSlug.trim(), pin: woPin.trim() });
    setLoading(false);
  };

  const handleOwnerSelectInvitation = async (invId: string) => {
    setSelectedInvitationId(invId);
    setScanResult(null);
    await loadStats({ invitationId: invId });
  };

  const filteredDirectory = guests.filter(
    (g) =>
      g.guest_name.toLowerCase().includes(guestFilter.toLowerCase()) ||
      g.guest_code.toLowerCase().includes(guestFilter.toLowerCase()) ||
      (g.table_label ?? '').toLowerCase().includes(guestFilter.toLowerCase())
  );

  if (loading) {
    return (
      <main className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-stone-600 text-sm">
        Memuat mode resepsionis check-in...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 pb-16 text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Client Area
            </Link>
            <div>
              <h1 className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 sm:text-base">
                <QrCode className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Check-In Resepsionis (WO)
              </h1>
              {unlockedMeta && (
                <p className="text-xs text-stone-500">
                  {unlockedMeta.groom_name} &amp; {unlockedMeta.bride_name} · /
                  {unlockedMeta.slug}
                </p>
              )}
            </div>
          </div>

          {ownerInvitations.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {ownerInvitations.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => void handleOwnerSelectInvitation(inv.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selectedInvitationId === inv.id
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  /{inv.slug}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
        {!unlockedMeta ? (
          <form
            onSubmit={handleWoPinSubmit}
            className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2 text-stone-900">
              <KeyRound className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <h2 className="text-base font-semibold">
                Masuk Scanner Resepsionis (WO)
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              Masukkan slug undangan dan PIN WO yang diberikan oleh mempelai, atau login ke Client Area terlebih dahulu.
            </p>

            {authError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {authError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Slug Undangan
              </label>
              <input
                type="text"
                required
                placeholder="mis. raka-kirana"
                value={woSlug}
                onChange={(e) => setWoSlug(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                PIN Resepsionis (WO)
              </label>
              <input
                type="password"
                required
                placeholder="Masukkan PIN WO"
                value={woPin}
                onChange={(e) => setWoPin(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Buka Scanner Check-In
            </button>
          </form>
        ) : (
          <>
            {/* Live Venue Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Hadir di Lokasi
                </p>
                <p className="mt-1 text-2xl font-semibold text-stone-900">
                  {stats.checkedInGuests}{' '}
                  <span className="text-sm font-normal text-stone-500">
                    / {stats.totalInvited} Undangan
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                  <Users className="h-3.5 w-3.5 text-stone-600" aria-hidden="true" />
                  Total Tamu Masuk (Pax)
                </p>
                <p className="mt-1 text-2xl font-semibold text-emerald-700">
                  {stats.totalPaxArrived} Orang
                </p>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4">
                <div>
                  <p className="text-xs text-stone-500">Jumlah Pax Scan Ini</p>
                  <p className="mt-0.5 text-lg font-semibold text-stone-900">
                    {paxCount} Orang
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaxCount((p) => Math.max(1, p - 1))}
                    aria-label="Kurangi jumlah pax"
                    className="rounded-lg border border-stone-200 bg-stone-50 p-2 text-stone-700 hover:bg-stone-100"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaxCount((p) => Math.min(20, p + 1))}
                    aria-label="Tambah jumlah pax"
                    className="rounded-lg border border-stone-200 bg-stone-50 p-2 text-stone-700 hover:bg-stone-100"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Instant Feedback Banner */}
            {scanResult && (
              <div
                className={`rounded-2xl border p-4 space-y-2 ${
                  scanResult.status === 'checked_in'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : scanResult.status === 'already_checked_in'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-red-300 bg-red-50 text-red-950'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {scanResult.status === 'checked_in' ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                    ) : scanResult.status === 'already_checked_in' ? (
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="text-sm font-semibold">
                        {scanResult.status === 'checked_in'
                          ? 'Check-In Berhasil'
                          : scanResult.status === 'already_checked_in'
                            ? 'Perhatian: Tamu Sudah Check-In'
                            : scanResult.status === 'wrong_event'
                              ? 'Tiket QR Salah Acara'
                              : 'Tiket QR Tidak Valid'}
                      </p>
                      <p className="text-xs mt-0.5">{scanResult.message}</p>
                      {scanResult.guest && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium">
                          <span className="rounded-full bg-white/80 px-2.5 py-0.5">
                            Kategori: {scanResult.guest.category}
                          </span>
                          {scanResult.guest.table_label && (
                            <span className="rounded-full bg-white/80 px-2.5 py-0.5">
                              Meja: {scanResult.guest.table_label}
                            </span>
                          )}
                          <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-mono">
                            {scanResult.guest.guest_code}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {scanResult.status === 'already_checked_in' && (
                    <button
                      type="button"
                      disabled={scanningBusy}
                      onClick={() =>
                        void submitScanPayload(scanResult.payloadScanned, {
                          paxOverride: paxCount,
                          confirmDuplicate: true,
                        })
                      }
                      className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                    >
                      Perbarui ke {paxCount} Pax
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Camera Scanner & Manual Entry */}
              <section className="lg:col-span-6 space-y-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Kamera Pemindai QR
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        cameraActive ? stopCamera() : void startCamera()
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                        cameraActive
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-stone-900 text-white hover:bg-stone-800'
                      }`}
                    >
                      {cameraActive ? (
                        <>
                          <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Matikan Kamera
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          Aktifkan Kamera QR
                        </>
                      )}
                    </button>
                  </div>

                  {cameraError && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      {cameraError}
                    </div>
                  )}

                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-950 flex items-center justify-center">
                    {cameraActive ? (
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        autoPlay
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-6 text-stone-400 space-y-2">
                        <QrCode
                          className="mx-auto h-10 w-10 text-stone-600"
                          aria-hidden="true"
                        />
                        <p className="text-xs">
                          Tekan &ldquo;Aktifkan Kamera QR&rdquo; untuk memindai Kartu Akses tamu.
                        </p>
                      </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitScanPayload(manualInput);
                    }}
                    className="space-y-2 pt-2 border-t border-stone-100"
                  >
                    <label className="block text-xs font-medium text-stone-700">
                      Input Kode Tamu Manual
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Masukkan kode tamu (cth: a8k2p9)"
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                      />
                      <button
                        type="submit"
                        disabled={scanningBusy || !manualInput.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {scanningBusy ? (
                          <RefreshCw
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Check-In
                      </button>
                    </div>
                  </form>
                </div>
              </section>

              {/* Recent Check-Ins & Quick Guest Lookup */}
              <section className="lg:col-span-6 space-y-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-stone-900">
                    Kedatangan Terbaru ({recentArrivals.length})
                  </h2>
                  {recentArrivals.length === 0 ? (
                    <p className="py-4 text-center text-xs text-stone-400">
                      Belum ada tamu yang melakukan check-in.
                    </p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto divide-y divide-stone-100">
                      {recentArrivals.map((guest) => (
                        <div
                          key={guest.id}
                          className="flex items-center justify-between gap-3 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-stone-900">
                              {guest.guest_name}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {guest.category}
                              {guest.table_label
                                ? ` · Meja ${guest.table_label}`
                                : ''}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              {guest.checked_in_count || 1} Pax
                            </span>
                            {guest.checked_in_at && (
                              <p className="mt-0.5 text-[10px] text-stone-400">
                                {new Date(guest.checked_in_at).toLocaleTimeString(
                                  'id-ID',
                                  { hour: '2-digit', minute: '2-digit' }
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-stone-900">
                      Cari Tamu Cepat
                    </h2>
                    <div className="relative w-full sm:w-52">
                      <Search
                        className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Nama / kode / meja..."
                        value={guestFilter}
                        onChange={(e) => setGuestFilter(e.target.value)}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-stone-900"
                      />
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-stone-100">
                    {filteredDirectory.slice(0, 30).map((guest) => (
                      <div
                        key={guest.id}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-stone-900">
                            {guest.guest_name}
                          </p>
                          <p className="text-[11px] text-stone-400">
                            {guest.guest_code}
                            {guest.table_label
                              ? ` · Meja ${guest.table_label}`
                              : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={scanningBusy}
                          onClick={() => void submitScanPayload(guest.guest_code)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                            guest.checked_in_at
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-stone-900 text-white hover:bg-stone-800'
                          }`}
                        >
                          {guest.checked_in_at ? 'Sudah Hadir' : 'Check-In'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
