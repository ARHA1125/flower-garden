"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { resolveApiMediaUrl } from "@/lib/api";

export interface SumiMusicHandle {
  play: () => void;
  toggle: () => void;
  playChimeTone: () => void;
}

interface SumiMusicPlayerProps {
  src: string;
  title: string;
  onStateChange?: (state: { isPlaying: boolean; isReady: boolean }) => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: number;
      height?: number;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^[a-zA-Z0-9_-]{11}$/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return match[1] ?? match[0];
  }
  return null;
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube API unavailable"));
      }
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Failed to load YouTube IFrame API"));
      };
      document.body.appendChild(script);
    }
  });

  return ytApiPromise;
}

function synthesizeCourtyardChime(ctx: AudioContext): void {
  const now = ctx.currentTime;
  // Warm major pentatonic wind-chime triad (C5, E5, G5, B5)
  const notes = [523.25, 659.25, 783.99, 987.77];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.055);

    const start = now + idx * 0.055;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045 / (idx * 0.35 + 1), start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.55);
  });
}

export const SumiMusicPlayer = forwardRef<SumiMusicHandle, SumiMusicPlayerProps>(
  function SumiMusicPlayer({ src, title, onStateChange }, ref) {
    const youtubeId = useMemo(() => extractYouTubeId(src), [src]);
    const [playerState, setPlayerState] = useState({
      forSrc: src,
      isPlaying: false,
      isReady: false,
    });

    const isPlaying = playerState.forSrc === src && playerState.isPlaying;
    const isReady = playerState.forSrc === src && playerState.isReady;

    const ytContainerRef = useRef<HTMLDivElement | null>(null);
    const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
    const ytReadyRef = useRef(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const webAudioRef = useRef<AudioContext | null>(null);
    const pendingPlayRef = useRef(false);
    const onStateChangeRef = useRef(onStateChange);

    useEffect(() => {
      onStateChangeRef.current = onStateChange;
    }, [onStateChange]);

    useEffect(() => {
      onStateChangeRef.current?.({ isPlaying, isReady });
    }, [isPlaying, isReady]);

    const playChimeTone = useCallback(() => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        if (!webAudioRef.current) {
          webAudioRef.current = new AudioCtx();
        }
        const ctx = webAudioRef.current;
        if (ctx.state === "suspended") {
          ctx.resume().then(() => synthesizeCourtyardChime(ctx)).catch(() => {});
        } else {
          synthesizeCourtyardChime(ctx);
        }
      } catch {
        // Ignore audio restrictions silently
      }
    }, []);

    const playMusic = useCallback(() => {
      if (youtubeId) {
        const player = ytPlayerRef.current;
        if (
          ytReadyRef.current &&
          player &&
          typeof player.playVideo === "function"
        ) {
          try {
            if (typeof player.unMute === "function") player.unMute();
            if (typeof player.setVolume === "function") player.setVolume(42);
            player.playVideo();
          } catch {
            // Ignore transient iframe playback errors
          }
          pendingPlayRef.current = false;
        } else {
          pendingPlayRef.current = true;
        }
        return;
      }

      const audio = audioRef.current;
      if (audio) {
        audio
          .play()
          .then(() =>
            setPlayerState((prev) => ({
              ...prev,
              forSrc: src,
              isPlaying: true,
              isReady: true,
            }))
          )
          .catch(() => {});
      }
    }, [youtubeId, src]);

    const toggleMusic = useCallback(() => {
      if (youtubeId) {
        const player = ytPlayerRef.current;
        if (
          !ytReadyRef.current ||
          !player ||
          typeof player.playVideo !== "function"
        ) {
          pendingPlayRef.current = !pendingPlayRef.current;
          return;
        }
        try {
          if (isPlaying) {
            if (typeof player.pauseVideo === "function") player.pauseVideo();
            setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: false }));
          } else {
            if (typeof player.unMute === "function") player.unMute();
            if (typeof player.setVolume === "function") player.setVolume(42);
            player.playVideo();
            setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: true }));
          }
        } catch {
          // Ignore transient iframe playback errors
        }
        return;
      }

      const audio = audioRef.current;
      if (!audio) return;
      if (isPlaying) {
        audio.pause();
        setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: false }));
      } else {
        audio
          .play()
          .then(() =>
            setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: true }))
          )
          .catch(() => {});
      }
    }, [youtubeId, isPlaying, src]);

    useImperativeHandle(
      ref,
      () => ({
        play: playMusic,
        toggle: toggleMusic,
        playChimeTone,
      }),
      [playMusic, toggleMusic, playChimeTone]
    );

    useEffect(() => {
      if (!youtubeId) return;
      let cancelled = false;

      loadYouTubeIframeAPI()
        .then((YT) => {
          if (cancelled || !ytContainerRef.current) return;
          ytContainerRef.current.innerHTML = "";
          const mountEl = document.createElement("div");
          ytContainerRef.current.appendChild(mountEl);

          const player = new YT.Player(mountEl, {
            videoId: youtubeId,
            width: 200,
            height: 200,
            playerVars: {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              fs: 0,
              iv_load_policy: 3,
              loop: 1,
              modestbranding: 1,
              playsinline: 1,
              playlist: youtubeId,
              rel: 0,
              origin: window.location.origin,
            },
            events: {
              onReady: (event) => {
                if (cancelled) return;
                ytPlayerRef.current = event.target;
                ytReadyRef.current = true;
                if (typeof event.target.setVolume === "function") {
                  event.target.setVolume(42);
                }

                const iframe = ytContainerRef.current?.querySelector("iframe");
                if (iframe) {
                  iframe.setAttribute("tabindex", "-1");
                  iframe.setAttribute("aria-hidden", "true");
                  iframe.setAttribute("title", title);
                  iframe.setAttribute("allow", "autoplay; encrypted-media");
                }

                setPlayerState({
                  forSrc: src,
                  isReady: true,
                  isPlaying: false,
                });

                if (pendingPlayRef.current) {
                  pendingPlayRef.current = false;
                  try {
                    if (typeof event.target.unMute === "function") {
                      event.target.unMute();
                    }
                    if (typeof event.target.playVideo === "function") {
                      event.target.playVideo();
                    }
                  } catch {
                    // Ignore transient iframe playback errors
                  }
                }
              },
              onStateChange: (event) => {
                if (cancelled) return;
                if (event.data === YT.PlayerState.PLAYING) {
                  setPlayerState({
                    forSrc: src,
                    isReady: true,
                    isPlaying: true,
                  });
                } else if (
                  event.data === YT.PlayerState.PAUSED ||
                  event.data === YT.PlayerState.ENDED
                ) {
                  setPlayerState((prev) => ({
                    ...prev,
                    forSrc: src,
                    isPlaying: false,
                  }));
                }
              },
            },
          });

          ytPlayerRef.current = player;
        })
        .catch(() => {});

      return () => {
        cancelled = true;
        ytReadyRef.current = false;
        if (ytPlayerRef.current) {
          try {
            if (typeof ytPlayerRef.current.destroy === "function") {
              ytPlayerRef.current.destroy();
            }
          } catch {
            // Already destroyed
          }
          ytPlayerRef.current = null;
        }
      };
    }, [youtubeId, title, src]);

    useEffect(() => {
      if (youtubeId) return;

      const audio = new Audio();
      audio.volume = 0.36;
      audio.loop = true;
      audio.preload = "auto";

      const onCanPlay = () =>
        setPlayerState((prev) => ({ ...prev, forSrc: src, isReady: true }));

      audio.addEventListener("canplay", onCanPlay);
      audio.src = resolveApiMediaUrl(src);
      audioRef.current = audio;

      return () => {
        audio.removeEventListener("canplay", onCanPlay);
        audio.pause();
        audio.src = "";
        audioRef.current = null;
      };
    }, [src, youtubeId]);

    useEffect(() => {
      return () => {
        if (webAudioRef.current) {
          webAudioRef.current.close().catch(() => {});
          webAudioRef.current = null;
        }
      };
    }, []);

    if (!youtubeId) return null;

    return (
      <div
        ref={ytContainerRef}
        aria-hidden="true"
        className="sumi-music-hidden"
      />
    );
  }
);
