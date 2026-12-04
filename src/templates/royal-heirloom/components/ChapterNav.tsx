"use client";

import { useState, useEffect, type RefObject } from "react";
import { Play, Pause, BookOpen, X, Wind } from "lucide-react";
import type {
  StoryChapter,
  StoryStationKey,
} from "@/templates/royal-heirloom/lib/story-scroll";

interface ChapterNavProps {
  chapters: StoryChapter[];
  activeId: StoryStationKey;
  progressBarRef?: RefObject<HTMLDivElement | null>;
  isAutoPlaying: boolean;
  calmMotion: boolean;
  onSelectChapter: (id: StoryStationKey) => void;
  onToggleAutoPlay: () => void;
  onToggleCalmMotion: () => void;
}

export default function ChapterNav({
  chapters,
  activeId,
  progressBarRef,
  isAutoPlaying,
  calmMotion,
  onSelectChapter,
  onToggleAutoPlay,
  onToggleCalmMotion,
}: ChapterNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeId)
  );
  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const chapterRailProgress =
    chapters.length > 1 ? activeIndex / (chapters.length - 1) : 0;

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [drawerOpen]);

  const handleJump = (id: StoryStationKey) => {
    setDrawerOpen(false);
    onSelectChapter(id);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-40 h-[3px]"
        style={{
          backgroundColor: "color-mix(in srgb, var(--primary) 16%, transparent)",
        }}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left will-change-transform"
          style={{
            backgroundColor: "var(--primary)",
            transform: "scaleX(0)",
          }}
        />
      </div>

      <nav
        aria-label="Navigasi bab cerita"
        className="pointer-events-none fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex"
      >
        <div
          className="pointer-events-auto rounded-md px-2.5 py-1 text-right"
          style={{
            backgroundColor: "var(--surface-elevated)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <p
            className="font-display text-xs font-semibold tabular-nums"
            style={{ color: "var(--accent-ink)" }}
          >
            {activeChapter?.number} / {String(chapters.length).padStart(2, "0")}
          </p>
        </div>

        <div className="relative flex flex-col items-end">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[22px] right-0 top-[22px] flex w-11 justify-center"
          >
            <div
              className="relative h-full w-px"
              style={{ backgroundColor: "var(--border-hairline)" }}
            >
              <div
                className="h-full w-full origin-top transition-transform duration-300 ease-out"
                style={{
                  backgroundColor: "var(--primary-dark)",
                  transform: `scaleY(${chapterRailProgress})`,
                }}
              />
            </div>
          </div>

          {chapters.map((chapter, index) => {
            const isActive = chapter.id === activeId;
            const isVisited = index < activeIndex;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleJump(chapter.id)}
                aria-label={`Bab ${chapter.number}: ${chapter.title}`}
                aria-current={isActive ? "location" : undefined}
                className="group pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] active:scale-95"
              >
                <span
                  className={`pointer-events-none absolute right-full top-1/2 mr-2.5 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-xs shadow-sm transition-all duration-200 ${
                    isActive
                      ? "translate-x-0 opacity-100"
                      : "translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  }`}
                  style={{
                    backgroundColor: "var(--surface-elevated)",
                    border: `1px solid ${
                      isActive ? "var(--border-strong)" : "var(--border-hairline)"
                    }`,
                  }}
                >
                  <span
                    className="font-display font-semibold tabular-nums"
                    style={{ color: "var(--accent-ink)" }}
                  >
                    {chapter.number}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px w-2.5"
                    style={{ backgroundColor: "var(--border-strong)" }}
                  />
                  <span
                    className={`font-body ${isActive ? "font-semibold" : "font-medium"}`}
                    style={{
                      color: isActive ? "var(--ink-strong)" : "var(--ink-muted)",
                    }}
                  >
                    {chapter.title}
                  </span>
                </span>

                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full transition-colors duration-200"
                    style={{
                      backgroundColor: "var(--bg)",
                      border: "1.5px solid var(--primary-dark)",
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: "var(--primary-dark)" }}
                    />
                  </span>
                ) : isVisited ? (
                  <span
                    aria-hidden="true"
                    className="relative z-10 h-2.5 w-2.5 rounded-full transition-transform duration-200 group-hover:scale-125"
                    style={{
                      backgroundColor: "var(--primary)",
                      boxShadow: "0 0 0 2px var(--bg)",
                    }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="relative z-10 h-2.5 w-2.5 rounded-full transition-transform duration-200 group-hover:scale-125"
                    style={{
                      backgroundColor: "var(--bg)",
                      border: "1.5px solid var(--primary)",
                      boxShadow: "0 0 0 2px var(--bg)",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onToggleAutoPlay}
            aria-pressed={isAutoPlaying}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-body text-xs font-medium shadow-sm transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            style={{
              backgroundColor: isAutoPlaying
                ? "var(--cover-bg-mid)"
                : "var(--surface-elevated)",
              color: isAutoPlaying ? "var(--cover-text)" : "var(--ink-strong)",
              border: `1px solid ${
                isAutoPlaying ? "var(--primary-light)" : "var(--border-strong)"
              }`,
            }}
          >
            {isAutoPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Jeda Cerita
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Putar Cerita
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCalmMotion}
            aria-pressed={calmMotion}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 font-body text-xs font-medium shadow-sm transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            style={{
              backgroundColor: calmMotion
                ? "var(--cover-bg-mid)"
                : "var(--surface-elevated)",
              color: calmMotion ? "var(--cover-text)" : "var(--ink-muted)",
              border: `1px solid ${
                calmMotion ? "var(--primary-light)" : "var(--border-hairline)"
              }`,
            }}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            {calmMotion ? "Gerak Tenang" : "Gerak Penuh"}
          </button>
        </div>
      </nav>

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-40 flex max-w-[calc(100vw-5.25rem)] items-center gap-1.5 sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:left-4 sm:gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="mobile-chapter-drawer"
          className="inline-flex min-h-[44px] min-w-0 items-center gap-2 rounded-full px-3 py-2 shadow-md transition-transform active:scale-[0.98] sm:gap-2.5 sm:px-4"
          style={{
            backgroundColor: "var(--cover-bg-mid)",
            color: "var(--cover-text)",
            border: "1px solid var(--primary-light)",
          }}
        >
          <BookOpen
            className="h-4 w-4 shrink-0"
            style={{ color: "var(--primary-light)" }}
            aria-hidden="true"
          />
          <span className="font-display text-xs font-semibold tabular-nums" style={{ color: "var(--primary-light)" }}>
            {activeChapter?.number}
          </span>
          <span className="font-body max-w-[82px] truncate text-xs font-medium sm:max-w-[130px]">
            {activeChapter?.title}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoPlay}
          aria-pressed={isAutoPlaying}
          aria-label={isAutoPlaying ? "Jeda cerita otomatis" : "Putar cerita otomatis"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition-transform active:scale-[0.96]"
          style={{
            backgroundColor: isAutoPlaying
              ? "var(--primary-dark)"
              : "color-mix(in srgb, var(--bg) 95%, #ffffff)",
            color: isAutoPlaying ? "#ffffff" : "var(--ink-strong)",
            border: `1px solid ${
              isAutoPlaying ? "var(--primary-light)" : "var(--border-strong)"
            }`,
          }}
        >
          {isAutoPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCalmMotion}
          aria-pressed={calmMotion}
          aria-label={calmMotion ? "Aktifkan gerak penuh" : "Aktifkan mode gerak tenang"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition-transform active:scale-[0.96]"
          style={{
            backgroundColor: calmMotion
              ? "var(--cover-bg-mid)"
              : "color-mix(in srgb, var(--bg) 95%, #ffffff)",
            color: calmMotion ? "var(--cover-text)" : "var(--ink-strong)",
            border: `1px solid ${
              calmMotion ? "var(--primary-light)" : "var(--border-strong)"
            }`,
          }}
        >
          <Wind className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daftar Bab Cerita"
          id="mobile-chapter-drawer"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl p-5 shadow-xl"
            style={{
              backgroundColor: "var(--bg)",
              border: "1px solid var(--border-strong)",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
              <div>
                <p className="font-display text-lg font-semibold" style={{ color: "var(--ink-strong)" }}>
                  Daftar Bab
                </p>
                <p className="font-body text-xs" style={{ color: "var(--ink-muted)" }}>
                  Pilih bagian cerita yang ingin dibuka
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup daftar bab"
                className="flex h-11 w-11 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--bg-alt)",
                  color: "var(--ink-strong)",
                }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid max-h-[55vh] grid-cols-1 gap-1.5 overflow-y-auto">
              {chapters.map((chapter) => {
                const isActive = chapter.id === activeId;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => handleJump(chapter.id)}
                    aria-current={isActive ? "location" : undefined}
                    className="flex min-h-[46px] items-center justify-between rounded-xl px-4 py-2.5 text-left transition-colors"
                    style={{
                      backgroundColor: isActive ? "var(--cover-bg-mid)" : "var(--bg-alt)",
                      color: isActive ? "var(--cover-text)" : "var(--ink-strong)",
                      border: `1px solid ${
                        isActive ? "var(--primary-light)" : "transparent"
                      }`,
                    }}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="font-display text-sm font-semibold tabular-nums"
                        style={{
                          color: isActive ? "var(--primary-light)" : "var(--accent-ink)",
                        }}
                      >
                        {chapter.number}
                      </span>
                      <span className="font-body text-sm font-medium">
                        {chapter.title}
                      </span>
                    </span>
                    <span
                      className="font-body text-xs"
                      style={{
                        color: isActive ? "var(--cover-ink-muted)" : "var(--ink-muted)",
                      }}
                    >
                      {chapter.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
