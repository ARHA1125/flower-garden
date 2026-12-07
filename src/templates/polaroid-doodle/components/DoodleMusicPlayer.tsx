"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { resolveApiMediaUrl } from "@/lib/api";

export interface DoodleMusicHandle {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  playPaperChime: () => void;
}

interface DoodleMusicPlayerProps {
  src: string;
  onPlayingChange?: (playing: boolean) => void;
}

interface YTPlayerStub {
  playVideo?: () => void;
  pauseVideo?: () => void;
  unMute?: () => void;
  setVolume?: (volume: number) => void;
  destroy?: () => void;
}

interface YTWindow {
  YT?: {
    Player?: new (
      el: HTMLElement | string,
      opts: {
        videoId: string;
        width?: number;
        height?: number;
        playerVars?: Record<string, number | string>;
        events?: {
          onReady?: (event: { target: YTPlayerStub }) => void;
          onStateChange?: (event: { data: number }) => void;
          onError?: () => void;
        };
      }
    ) => YTPlayerStub;
  };
  onYouTubeIframeAPIReady?: () => void;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export const DoodleMusicPlayer = forwardRef<
  DoodleMusicHandle,
  DoodleMusicPlayerProps
>(function DoodleMusicPlayer({ src, onPlayingChange }, ref) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerStub | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readyRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const playingRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const notify = useCallback(
    (isPlaying: boolean) => {
      playingRef.current = isPlaying;
      onPlayingChange?.(isPlaying);
    },
    [onPlayingChange]
  );

  const playPaperChime = useCallback(() => {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }

      // Soft warm acoustic music-box arpeggio (C5 - E5 - G5)
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.08 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.9);
      });
    } catch {
      // Ignore restricted audio environments
    }
  }, []);

  const startPlayback = useCallback(() => {
    if (!src.trim()) return;
    const videoId = extractYouTubeId(src);
    if (!videoId) {
      const audio = audioRef.current;
      if (audio) {
        audio
          .play()
          .then(() => notify(true))
          .catch(() => notify(false));
      }
      return;
    }
    const player = playerRef.current;
    if (!player || !readyRef.current) {
      pendingPlayRef.current = true;
      return;
    }
    try {
      if (typeof player.unMute === "function") player.unMute();
      if (typeof player.setVolume === "function") player.setVolume(45);
      if (typeof player.playVideo === "function") {
        player.playVideo();
      }
    } catch {
      notify(false);
    }
  }, [notify, src]);

  const pausePlayback = useCallback(() => {
    pendingPlayRef.current = false;
    const videoId = extractYouTubeId(src);
    if (!videoId) {
      audioRef.current?.pause();
      notify(false);
      return;
    }
    const player = playerRef.current;
    if (player && readyRef.current && typeof player.pauseVideo === "function") {
      try {
        player.pauseVideo();
      } catch {
        // Ignore teardown race
      }
    }
    notify(false);
  }, [notify, src]);

  const togglePlayback = useCallback(() => {
    if (playingRef.current) {
      pausePlayback();
    } else {
      startPlayback();
    }
  }, [pausePlayback, startPlayback]);

  useImperativeHandle(
    ref,
    () => ({
      play: startPlayback,
      pause: pausePlayback,
      toggle: togglePlayback,
      playPaperChime,
    }),
    [startPlayback, pausePlayback, togglePlayback, playPaperChime]
  );

  useEffect(() => {
    if (!src.trim()) return;
    const videoId = extractYouTubeId(src);
    if (!videoId) {
      const audio = new Audio();
      audio.volume = 0.36;
      audio.loop = true;
      audio.preload = "auto";
      audio.src = resolveApiMediaUrl(src);
      audioRef.current = audio;
      return () => {
        audio.pause();
        audio.src = "";
        audioRef.current = null;
      };
    }
    if (!mountRef.current) return;

    let cancelled = false;
    const win = window as unknown as YTWindow;

    const initPlayer = () => {
      if (cancelled || !mountRef.current || !win.YT?.Player) return;
      const targetDiv = document.createElement("div");
      mountRef.current.innerHTML = "";
      mountRef.current.appendChild(targetDiv);

      playerRef.current = new win.YT.Player(targetDiv, {
        videoId,
        width: 200,
        height: 200,
        playerVars: {
          autoplay: 0,
          controls: 0,
          loop: 1,
          playlist: videoId,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            playerRef.current = event.target;
            readyRef.current = true;
            const iframe = mountRef.current?.querySelector("iframe");
            if (iframe) {
              iframe.setAttribute("tabindex", "-1");
              iframe.setAttribute("aria-hidden", "true");
              iframe.setAttribute("allow", "autoplay; encrypted-media");
            }
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              try {
                event.target.unMute?.();
                event.target.setVolume?.(45);
                event.target.playVideo?.();
              } catch {
                notify(false);
              }
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            if (event.data === 1) notify(true);
            else if (event.data === 2 || event.data === 0) notify(false);
          },
          onError: () => {
            if (cancelled) return;
            pendingPlayRef.current = false;
            notify(false);
          },
        },
      });
    };

    if (win.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      const prevReady = win.onYouTubeIframeAPIReady;
      win.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      cancelled = true;
      readyRef.current = false;
      pendingPlayRef.current = false;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore cleanup failure
      }
      playerRef.current = null;
    };
  }, [src, notify]);

  return (
    <div
      ref={mountRef}
      className="ks-audio-offscreen"
      aria-hidden="true"
    />
  );
});
