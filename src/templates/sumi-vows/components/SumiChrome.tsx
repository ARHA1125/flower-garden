"use client";

import { useEffect, type RefObject } from "react";
import Image from "next/image";
import {
  Bell,
  Menu,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import {
  SUMI_CHAPTERS,
  SUMI_VECTOR_BASE,
  SUMI_WEDDING_CONFIG,
} from "@/templates/sumi-vows/config/wedding";

interface SumiChromeProps {
  activeChapterId: string;
  autoScroll: boolean;
  calmMotion: boolean;
  musicPlaying: boolean;
  drawerOpen: boolean;
  progressBarRef: RefObject<HTMLSpanElement | null>;
  mobileProgressBarRef: RefObject<HTMLSpanElement | null>;
  onToggleAutoScroll: () => void;
  onToggleCalmMotion: () => void;
  onToggleMusic: () => void;
  onTriggerChime: () => void;
  onToggleDrawer: () => void;
  onCloseDrawer: () => void;
  onJumpToChapter: (id: string) => void;
}

export function SumiChrome({
  activeChapterId,
  autoScroll,
  calmMotion,
  musicPlaying,
  drawerOpen,
  progressBarRef,
  mobileProgressBarRef,
  onToggleAutoScroll,
  onToggleCalmMotion,
  onToggleMusic,
  onTriggerChime,
  onToggleDrawer,
  onCloseDrawer,
  onJumpToChapter,
}: SumiChromeProps) {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  const activeChapter =
    SUMI_CHAPTERS.find((chapter) => chapter.id === activeChapterId) ??
    SUMI_CHAPTERS[0];

  return (
    <>
      <header className="sumi-topbar">
        <a
          href="#cover"
          className="sumi-brand"
          onClick={(event) => {
            event.preventDefault();
            onJumpToChapter("cover");
          }}
        >
          <Image
            src={`${SUMI_VECTOR_BASE}/hanko-wedding-seal.svg`}
            alt=""
            width={30}
            height={30}
            unoptimized
            className="sumi-brand__seal"
            aria-hidden="true"
          />
          <span className="sumi-brand__text">
            <span className="sumi-brand__title">
              {SUMI_WEDDING_CONFIG.coupleShort}
            </span>
            <span className="sumi-brand__meta">
              {activeChapter.numeral} / {activeChapter.label}
            </span>
          </span>
        </a>

        <div className="sumi-controls">
          <button
            type="button"
            className="sumi-btn"
            aria-pressed={musicPlaying}
            onClick={onToggleMusic}
            aria-label={
              musicPlaying
                ? `Matikan musik latar: ${SUMI_WEDDING_CONFIG.music.title}`
                : `Putar musik latar: ${SUMI_WEDDING_CONFIG.music.title}`
            }
          >
            {musicPlaying ? (
              <span className="sumi-eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <VolumeX className="sumi-icon" aria-hidden="true" />
            )}
            <span className="sumi-btn__label">
              {musicPlaying ? "Musik: Hidup" : "Musik"}
            </span>
          </button>

          <button
            type="button"
            className="sumi-btn"
            aria-pressed={autoScroll}
            onClick={onToggleAutoScroll}
          >
            {autoScroll ? (
              <Pause className="sumi-icon" aria-hidden="true" />
            ) : (
              <Play className="sumi-icon" aria-hidden="true" />
            )}
            <span className="sumi-btn__label">
              {autoScroll ? "Jeda" : "Gulir Otomatis"}
            </span>
          </button>

          <button
            type="button"
            className="sumi-btn"
            aria-pressed={calmMotion}
            onClick={onToggleCalmMotion}
          >
            <Wind className="sumi-icon" aria-hidden="true" />
            <span className="sumi-btn__label">
              {calmMotion ? "Tenang: Aktif" : "Mode Tenang"}
            </span>
          </button>

          <button
            type="button"
            className="sumi-btn sumi-btn--accent"
            onClick={onTriggerChime}
            aria-label="Kirim gema doa pada kolam 3D"
          >
            <Bell className="sumi-icon" aria-hidden="true" />
            <span className="sumi-btn__label">Gema Doa</span>
          </button>

          <button
            type="button"
            className="sumi-btn sumi-btn--menu"
            aria-expanded={drawerOpen}
            aria-controls="sumi-chapter-drawer"
            onClick={onToggleDrawer}
          >
            <Menu className="sumi-icon" aria-hidden="true" />
            <span className="sumi-btn__label">Daftar Bab</span>
          </button>
        </div>

        <span className="sumi-topbar__track" aria-hidden="true">
          <span ref={progressBarRef} className="sumi-topbar__fill" />
        </span>
      </header>

      <nav className="sumi-scrubber" aria-label="Navigasi bagian undangan">
        <ul className="sumi-scrubber__list">
          {SUMI_CHAPTERS.map((chapter) => {
            const isActive = chapter.id === activeChapterId;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  className="sumi-scrubber__item"
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => onJumpToChapter(chapter.id)}
                >
                  <span className="sumi-scrubber__label">{chapter.label}</span>
                  <span className="sumi-scrubber__num">{chapter.numeral}</span>
                  <span className="sumi-scrubber__dot" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sumi-mobile-dock" role="toolbar" aria-label="Kontrol cepat">
        <span className="sumi-mobile-dock__track" aria-hidden="true">
          <span ref={mobileProgressBarRef} className="sumi-mobile-dock__fill" />
        </span>

        <button
          type="button"
          className="sumi-dock-btn"
          aria-pressed={musicPlaying}
          onClick={onToggleMusic}
          aria-label={
            musicPlaying ? "Matikan musik latar" : "Putar musik latar"
          }
        >
          {musicPlaying ? (
            <Volume2 className="sumi-icon" aria-hidden="true" />
          ) : (
            <VolumeX className="sumi-icon" aria-hidden="true" />
          )}
          <span>{musicPlaying ? "Musik" : "Senyap"}</span>
        </button>

        <button
          type="button"
          className="sumi-dock-btn"
          aria-pressed={autoScroll}
          onClick={onToggleAutoScroll}
        >
          {autoScroll ? (
            <Pause className="sumi-icon" aria-hidden="true" />
          ) : (
            <Play className="sumi-icon" aria-hidden="true" />
          )}
          <span>{autoScroll ? "Jeda" : "Otomatis"}</span>
        </button>

        <button
          type="button"
          className="sumi-dock-btn sumi-dock-btn--accent"
          onClick={onTriggerChime}
        >
          <Bell className="sumi-icon" aria-hidden="true" />
          <span>Doa</span>
        </button>

        <button
          type="button"
          className="sumi-dock-btn"
          aria-pressed={calmMotion}
          onClick={onToggleCalmMotion}
        >
          <Wind className="sumi-icon" aria-hidden="true" />
          <span>{calmMotion ? "Tenang" : "Gerak"}</span>
        </button>

        <button
          type="button"
          className="sumi-dock-btn"
          aria-expanded={drawerOpen}
          aria-controls="sumi-chapter-drawer"
          onClick={onToggleDrawer}
        >
          <Menu className="sumi-icon" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </div>

      {drawerOpen && (
        <div
          className="sumi-drawer-backdrop"
          role="presentation"
          onClick={onCloseDrawer}
        >
          <aside
            id="sumi-chapter-drawer"
            className="sumi-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Daftar bagian undangan"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sumi-drawer__head">
              <div>
                <p className="sumi-eyebrow">Daftar Bagian</p>
                <h2 className="sumi-drawer__title">
                  {SUMI_WEDDING_CONFIG.coupleShort}
                </h2>
              </div>
              <button
                type="button"
                className="sumi-icon-btn"
                aria-label="Tutup daftar bagian"
                onClick={onCloseDrawer}
              >
                <X className="sumi-icon" aria-hidden="true" />
              </button>
            </div>

            <ol className="sumi-drawer__list">
              {SUMI_CHAPTERS.map((chapter) => {
                const isActive = chapter.id === activeChapterId;
                return (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      className="sumi-drawer__link"
                      aria-current={isActive ? "location" : undefined}
                      onClick={() => {
                        onJumpToChapter(chapter.id);
                        onCloseDrawer();
                      }}
                    >
                      <span className="sumi-drawer__num">{chapter.numeral}</span>
                      <span className="sumi-drawer__label">{chapter.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      )}
    </>
  );
}
