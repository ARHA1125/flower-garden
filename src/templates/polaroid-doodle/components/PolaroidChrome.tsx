"use client";

import type { RefObject } from "react";
import Image from "next/image";
import { Pause, Play, Wind } from "lucide-react";
import {
  PD_ASSET_BASE,
  SCRAPBOOK_TABS,
} from "@/templates/polaroid-doodle/config/wedding";

interface PolaroidChromeProps {
  activeTabId: string;
  musicPlaying: boolean;
  calmMotion: boolean;
  progressFillRef: RefObject<HTMLSpanElement | null>;
  onToggleMusic: () => void;
  onToggleCalmMotion: () => void;
  onJumpToSection: (id: string) => void;
}

export function PolaroidChrome({
  activeTabId,
  musicPlaying,
  calmMotion,
  progressFillRef,
  onToggleMusic,
  onToggleCalmMotion,
  onJumpToSection,
}: PolaroidChromeProps) {
  const vinylSrc =
    musicPlaying && !calmMotion
      ? `${PD_ASSET_BASE}/animations/doodle-vinyl-spin.webp`
      : `${PD_ASSET_BASE}/animations/doodle-vinyl-spin-poster.png`;

  return (
    <>
      {/* Top-right floating vinyl disc + calm-motion capsule (no heavy navbar!) */}
      <div className="ks-corner-tools" role="toolbar" aria-label="Kontrol audio dan gerak">
        <button
          type="button"
          className="ks-vinyl-pill"
          aria-pressed={musicPlaying}
          onClick={onToggleMusic}
          aria-label={musicPlaying ? "Jeda musik latar" : "Putar musik latar"}
        >
          <Image
            src={vinylSrc}
            alt=""
            width={30}
            height={30}
            unoptimized
            className="ks-vinyl-pill__disc"
            aria-hidden="true"
          />
          <span className="ks-vinyl-pill__text">
            {musicPlaying ? "Musik Aktif" : "Putar Musik"}
          </span>
          {musicPlaying ? (
            <Pause className="ks-icon-xs" aria-hidden="true" />
          ) : (
            <Play className="ks-icon-xs" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className="ks-motion-dot"
          aria-pressed={calmMotion}
          onClick={onToggleCalmMotion}
          aria-label={calmMotion ? "Matikan mode gerak tenang" : "Aktifkan mode gerak tenang"}
          title={calmMotion ? "Mode Tenang Aktif" : "Mode Tenang"}
        >
          <Wind className="ks-icon-sm" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-center Korean Scrapbook Floating Binder Pill */}
      <nav className="ks-binder-nav" aria-label="Navigasi lembar undangan">
        <div className="ks-binder-pill">
          <div className="ks-binder-tabs">
            {SCRAPBOOK_TABS.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`ks-binder-tab ${isActive ? "is-active" : ""}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => onJumpToSection(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="ks-binder-progress" aria-hidden="true">
            <span ref={progressFillRef} className="ks-binder-progress__fill" />
          </span>
        </div>
      </nav>
    </>
  );
}
