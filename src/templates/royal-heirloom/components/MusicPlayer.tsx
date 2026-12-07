"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type RefObject,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import { resolveApiMediaUrl } from "@/lib/api";

export interface MusicPlayerHandle {
  play: () => void;
}

interface MusicPlayerProps {
  src: string;
  title?: string;
  autoStart?: boolean;
  visible?: boolean;
  controlRef?: RefObject<MusicPlayerHandle | null>;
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

export default function MusicPlayer({
  src,
  title,
  autoStart = true,
  visible = true,
  controlRef,
}: MusicPlayerProps) {
  const youtubeId = useMemo(() => extractYouTubeId(src), [src]);
  const [playerState, setPlayerState] = useState({
    forSrc: src,
    isPlaying: false,
    isReady: false,
    hasError: false,
  });

  const isPlaying = playerState.forSrc === src && playerState.isPlaying;
  const isReady = playerState.forSrc === src && playerState.isReady;
  const hasError = playerState.forSrc === src && playerState.hasError;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const hasAutoStartedRef = useRef(false);
  const pendingPlayRef = useRef(false);

  const playInternal = useCallback(() => {
    if (youtubeId) {
      const player = ytPlayerRef.current;
      if (player && typeof player.playVideo === "function") {
        if (typeof player.unMute === "function") {
          player.unMute();
        }
        if (typeof player.setVolume === "function") {
          player.setVolume(45);
        }
        player.playVideo();
        hasAutoStartedRef.current = true;
        pendingPlayRef.current = false;
      } else {
        pendingPlayRef.current = true;
      }
      return;
    }

    const audio = audioRef.current;
    if (audio) {
      hasAutoStartedRef.current = true;
      audio
        .play()
        .then(() =>
          setPlayerState((prev) => ({
            ...prev,
            forSrc: src,
            isPlaying: true,
          }))
        )
        .catch(() =>
          setPlayerState((prev) => ({
            ...prev,
            forSrc: src,
            isPlaying: false,
          }))
        );
    }
  }, [youtubeId, src]);

  useEffect(() => {
    if (!controlRef) return;
    controlRef.current = { play: playInternal };
    return () => {
      controlRef.current = null;
    };
  }, [controlRef, playInternal]);

  useEffect(() => {
    if (!youtubeId) return;
    let cancelled = false;

    hasAutoStartedRef.current = false;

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
              event.target.setVolume(45);

              const iframe = ytContainerRef.current?.querySelector("iframe");
              if (iframe) {
                iframe.setAttribute("tabindex", "-1");
                iframe.setAttribute("aria-hidden", "true");
                iframe.setAttribute("title", title || "Musik latar undangan");
                iframe.setAttribute("allow", "autoplay; encrypted-media");
              }

              setPlayerState({
                forSrc: src,
                isReady: true,
                isPlaying: false,
                hasError: false,
              });

              if (pendingPlayRef.current) {
                pendingPlayRef.current = false;
                hasAutoStartedRef.current = true;
                if (typeof event.target.unMute === "function") {
                  event.target.unMute();
                }
                if (typeof event.target.playVideo === "function") {
                  event.target.playVideo();
                }
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === YT.PlayerState.PLAYING) {
                setPlayerState((prev) => ({
                  ...prev,
                  forSrc: src,
                  isReady: true,
                  isPlaying: true,
                  hasError: false,
                }));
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
            onError: () => {
              if (cancelled) return;
              setPlayerState({
                forSrc: src,
                isReady: false,
                isPlaying: false,
                hasError: true,
              });
            },
          },
        });

        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setPlayerState({
            forSrc: src,
            isReady: false,
            isPlaying: false,
            hasError: true,
          });
        }
      });

    return () => {
      cancelled = true;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Player already torn down
        }
        ytPlayerRef.current = null;
      }
    };
  }, [youtubeId, title, src]);

  useEffect(() => {
    if (youtubeId) return;

    hasAutoStartedRef.current = false;

    const audio = new Audio();
    audio.volume = 0.35;
    audio.loop = true;
    audio.preload = "auto";

    const onCanPlay = () =>
      setPlayerState((prev) => ({
        ...prev,
        forSrc: src,
        isReady: true,
        hasError: false,
      }));
    const onError = () => {
      setPlayerState({
        forSrc: src,
        isReady: false,
        isPlaying: false,
        hasError: true,
      });
    };

    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("error", onError);
    audio.src = resolveApiMediaUrl(src);
    audioRef.current = audio;

    return () => {
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [src, youtubeId]);

  useEffect(() => {
    if (!autoStart || !isReady || hasAutoStartedRef.current) return;
    playInternal();
  }, [autoStart, isReady, playInternal]);

  const toggleMusic = useCallback(() => {
    if (!isReady || hasError) return;

    if (youtubeId) {
      const player = ytPlayerRef.current;
      if (!player) return;
      if (isPlaying) {
        player.pauseVideo();
        setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: false }));
      } else {
        player.unMute();
        player.setVolume(45);
        player.playVideo();
        setPlayerState((prev) => ({ ...prev, forSrc: src, isPlaying: true }));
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
  }, [isReady, hasError, youtubeId, isPlaying, src]);

  const trackSuffix = title ? `: ${title}` : "";

  return (
    <>
      {youtubeId && (
        <div
          ref={ytContainerRef}
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] overflow-hidden opacity-0"
        />
      )}

      {visible && isReady && !hasError && (
        <button
          type="button"
          onClick={toggleMusic}
          title={title}
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-40 flex h-11 w-11 items-center justify-center rounded-full shadow-md transition-transform duration-150 hover:scale-105 active:scale-95 sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-6 sm:h-12 sm:w-12 ${
            isPlaying ? "music-pulse" : ""
          }`}
          style={{
            backgroundColor: "var(--cover-bg-mid)",
            border: "1px solid var(--primary-light)",
            color: "var(--primary-light)",
          }}
          aria-label={
            isPlaying
              ? `Matikan musik latar${trackSuffix}`
              : `Nyalakan musik latar${trackSuffix}`
          }
          aria-pressed={isPlaying}
        >
          {isPlaying ? (
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          ) : (
            <VolumeX
              className="h-5 w-5"
              style={{ color: "var(--cover-ink-muted)" }}
              aria-hidden="true"
            />
          )}
        </button>
      )}
    </>
  );
}
