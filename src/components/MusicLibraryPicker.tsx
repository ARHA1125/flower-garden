'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Link2,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
  Trash2,
  X,
} from 'lucide-react';
import { resolveApiMediaUrl, type MusicTrack } from '@/lib/api';

type SourceTab = 'library' | 'custom';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function isYouTubeUrl(url: string): boolean {
  return /(?:youtube\.com|youtu\.be)/i.test(url);
}

interface MusicLibraryPickerProps {
  mode?: 'picker' | 'admin';
  value?: string;
  onChange?: (nextUrl: string) => void;
  onDelete?: (filename: string) => void;
  tracks: MusicTrack[];
  loading?: boolean;
  onRefresh?: () => void;
}

export default function MusicLibraryPicker({
  mode = 'picker',
  value = '',
  onChange,
  onDelete,
  tracks,
  loading = false,
  onRefresh,
}: MusicLibraryPickerProps) {
  const isAdmin = mode === 'admin';
  const trimmedValue = value.trim();
  const matchedTrack = useMemo(
    () => tracks.find((t) => t.url === trimmedValue) ?? null,
    [tracks, trimmedValue]
  );

  const [sourceTab, setSourceTab] = useState<SourceTab>(() =>
    trimmedValue && !tracks.some((t) => t.url === trimmedValue)
      ? 'custom'
      : 'library'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Shared single-audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<{
    url: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.filename.toLowerCase().includes(q)
    );
  }, [tracks, searchQuery]);

  // Keep volume & mute synced with the underlying audio element
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = isMuted;
    el.volume = volume;
  }, [isMuted, volume]);

  // Pause & reset cleanly on unmount
  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) {
        el.pause();
      }
    };
  }, []);

  const playOrToggleAudio = async (track: {
    url: string;
    title: string;
    subtitle: string;
  }) => {
    const el = audioRef.current;
    if (!el) return;

    setAudioError(null);

    if (activeTrack?.url === track.url) {
      if (isPlaying) {
        el.pause();
        setIsPlaying(false);
      } else {
        try {
          setIsBuffering(true);
          await el.play();
          setIsPlaying(true);
        } catch {
          setAudioError('Gagal memutar audio. Periksa file atau koneksi.');
          setIsPlaying(false);
        } finally {
          setIsBuffering(false);
        }
      }
      return;
    }

    el.pause();
    el.src = resolveApiMediaUrl(track.url);
    el.currentTime = 0;
    setActiveTrack(track);
    setCurrentTime(0);
    setDuration(0);
    setIsBuffering(true);

    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setAudioError('Gagal memutar audio. Pastikan format MP3/OGG/WAV valid.');
      setIsPlaying(false);
    } finally {
      setIsBuffering(false);
    }
  };

  const handleSeek = (nextTime: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(nextTime)) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const customUrlIsAudio =
    Boolean(trimmedValue) && !isYouTubeUrl(trimmedValue);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
      {/* Hidden native audio engine */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setIsBuffering(false);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          setAudioError('File audio tidak dapat diputar.');
        }}
      />

      {/* Header & Source Switcher */}
      <div className="border-b border-stone-200 bg-stone-50/70 px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-800">
              <Music className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
              {isAdmin
                ? `Daftar Lagu Tersedia (${tracks.length})`
                : 'Musik Latar Undangan'}
            </h3>
            <p className="mt-0.5 text-[11px] text-stone-500">
              {isAdmin
                ? 'Putar pratinjau audio atau hapus lagu yang diunggah ke server.'
                : 'Pilih lagu dari perpustakaan Flower Garden atau gunakan link YouTube / MP3 sendiri.'}
            </p>
          </div>

          {!isAdmin && (
            <div
              role="tablist"
              aria-label="Sumber musik latar"
              className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sourceTab === 'library'}
                onClick={() => setSourceTab('library')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  sourceTab === 'library'
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Perpustakaan ({tracks.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sourceTab === 'custom'}
                onClick={() => setSourceTab('custom')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  sourceTab === 'custom'
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Link YouTube / MP3
              </button>
            </div>
          )}
        </div>

        {/* Active Selection Summary */}
        {!isAdmin && trimmedValue && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-emerald-950">
                  {matchedTrack ? matchedTrack.title : trimmedValue}
                </p>
                <p className="text-[10px] text-emerald-800">
                  {matchedTrack
                    ? matchedTrack.mimeType === 'video/youtube'
                      ? 'Terpilih dari Perpustakaan (YouTube)'
                      : 'Terpilih dari Perpustakaan Server'
                    : isYouTubeUrl(trimmedValue)
                      ? 'Link YouTube Kustom'
                      : 'Link MP3 / Audio Kustom'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange?.('')}
              aria-label="Hapus pilihan musik latar"
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Kosongkan
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Server Music Library */}
      {sourceTab === 'library' && (
        <div>
          {/* Search & Refresh Toolbar */}
          <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-2.5">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul lagu..."
                aria-label="Cari judul lagu"
                className="w-full rounded-lg border border-stone-200 bg-stone-50/60 py-1.5 pl-8 pr-7 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian lagu"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:text-stone-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
            {onRefresh && (
              <button
                type="button"
                disabled={loading}
                onClick={onRefresh}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Muat Ulang
              </button>
            )}
          </div>

          {/* Track List */}
          {tracks.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-medium text-stone-600">
                Belum ada lagu di perpustakaan server.
              </p>
              <p className="mt-1 text-[11px] text-stone-400">
                Gunakan tab Link YouTube / MP3 untuk menempelkan URL musik Anda sendiri.
              </p>
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs text-stone-500">
                Tidak ada lagu yang cocok dengan &ldquo;{searchQuery}&rdquo;.
              </p>
            </div>
          ) : (
            <ul className="max-h-72 divide-y divide-stone-100 overflow-y-auto">
              {filteredTracks.map((track) => {
                const isSelected = trimmedValue === track.url;
                const isYouTube = track.mimeType === 'video/youtube';
                const isCurrentAudio = !isYouTube && activeTrack?.url === track.url;
                const isTrackPlaying = isCurrentAudio && isPlaying;
                const subtitle = isYouTube
                  ? 'YouTube Audio'
                  : `${(track.sizeBytes / (1024 * 1024)).toFixed(2)} MB`;

                return (
                  <li
                    key={track.filename}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 transition ${
                      isSelected
                        ? 'bg-stone-50'
                        : isCurrentAudio
                          ? 'bg-rose-50/40'
                          : 'hover:bg-stone-50/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {isYouTube ? (
                        <a
                          href={track.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buka pratinjau YouTube ${track.title}`}
                          title="Buka pratinjau di YouTube"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            void playOrToggleAudio({
                              url: track.url,
                              title: track.title,
                              subtitle,
                            })
                          }
                          aria-label={
                            isTrackPlaying
                              ? `Jeda ${track.title}`
                              : `Putar ${track.title}`
                          }
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                            isCurrentAudio
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-white text-stone-800 hover:border-stone-900 hover:bg-stone-900 hover:text-white'
                          }`}
                        >
                          {isCurrentAudio && isBuffering ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : isTrackPlaying ? (
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Play
                              className="ml-0.5 h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-stone-900">
                          {track.title}
                        </p>
                        <p className="truncate text-[11px] text-stone-400 tabular-nums">
                          {subtitle}
                        </p>
                      </div>
                    </div>

                    {isAdmin ? (
                      !track.filename.startsWith('preset-') && onDelete ? (
                        <button
                          type="button"
                          onClick={() => onDelete(track.filename)}
                          aria-label={`Hapus ${track.filename}`}
                          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white p-2 text-stone-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        onClick={() => onChange?.(track.url)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'border border-stone-200 bg-white text-stone-700 hover:border-stone-900 hover:bg-stone-900 hover:text-white'
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        )}
                        {isSelected ? 'Dipilih' : 'Pilih Lagu'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Tab 2: Custom YouTube / MP3 URL */}
      {sourceTab === 'custom' && (
        <div className="p-4 space-y-3">
          <div>
            <label
              htmlFor="custom-music-url"
              className="mb-1.5 block text-xs font-medium text-stone-700"
            >
              URL YouTube atau File Audio (.mp3 / .ogg / .wav)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Link2
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <input
                  id="custom-music-url"
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=... atau https://.../lagu.mp3"
                  value={value}
                  onChange={(e) => onChange?.(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                />
              </div>
              {customUrlIsAudio && (
                <button
                  type="button"
                  onClick={() =>
                    void playOrToggleAudio({
                      url: trimmedValue,
                      title: 'Audio URL Kustom',
                      subtitle: 'Tautan MP3 / Audio',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
                >
                  {activeTrack?.url === trimmedValue && isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Jeda Pratinjau
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Putar Pratinjau
                    </>
                  )}
                </button>
              )}
              {trimmedValue && isYouTubeUrl(trimmedValue) && (
                <a
                  href={trimmedValue}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Buka YouTube
                </a>
              )}
            </div>
          </div>
          <p className="text-[11px] text-stone-500">
            Kosongkan kolom jika tidak ingin memakai musik latar pada undangan.
          </p>
        </div>
      )}

      {/* Shared Custom Mini-Player Bar */}
      {activeTrack && (
        <div className="border-t border-stone-200 bg-stone-900 px-4 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void playOrToggleAudio(activeTrack)}
              aria-label={
                isPlaying
                  ? `Jeda ${activeTrack.title}`
                  : `Putar ${activeTrack.title}`
              }
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-stone-900 transition hover:bg-stone-100"
            >
              {isBuffering ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-white">
                  {activeTrack.title}
                </p>
                <span className="shrink-0 font-mono text-[10px] text-stone-300 tabular-nums">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Custom Progress Scrubber */}
              <div className="relative flex h-4 items-center">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-700">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-[width] duration-100"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? duration : 0}
                  step={0.1}
                  value={Math.min(currentTime, duration || 0)}
                  disabled={duration <= 0}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Posisi pemutaran audio"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Volume Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                className="rounded-md p-1.5 text-stone-300 transition hover:bg-stone-800 hover:text-white"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <div className="relative hidden h-4 w-16 items-center sm:flex">
                <div className="h-1 w-full overflow-hidden rounded-full bg-stone-700">
                  <div
                    className="h-full rounded-full bg-stone-200"
                    style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value);
                    setVolume(nextVol);
                    if (nextVol > 0 && isMuted) setIsMuted(false);
                  }}
                  aria-label="Volume audio"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
          </div>

          {audioError && (
            <p className="mt-2 text-[11px] text-rose-300">{audioError}</p>
          )}
        </div>
      )}
    </div>
  );
}
