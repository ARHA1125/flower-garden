"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Pencil } from "lucide-react";

export type VisualEditSectionId =
  | "cover"
  | "quote"
  | "groom"
  | "bride"
  | "akad"
  | "resepsi"
  | "livestream"
  | "story"
  | "gallery"
  | "gifts"
  | "music"
  | "footer";

interface VisualEditContextValue {
  enabled: boolean;
  activeSection: VisualEditSectionId | null;
  openEditor: (section: VisualEditSectionId) => void;
  closeEditor: () => void;
}

const DEFAULT_VALUE: VisualEditContextValue = {
  enabled: false,
  activeSection: null,
  openEditor: () => {},
  closeEditor: () => {},
};

const VisualEditContext =
  createContext<VisualEditContextValue>(DEFAULT_VALUE);

export function VisualEditProvider({
  enabled = true,
  children,
}: {
  enabled?: boolean;
  children: ReactNode;
}) {
  const [activeSection, setActiveSection] =
    useState<VisualEditSectionId | null>(null);

  const openEditor = useCallback(
    (section: VisualEditSectionId) => {
      if (!enabled) return;
      setActiveSection(section);
    },
    [enabled]
  );

  const closeEditor = useCallback(() => {
    setActiveSection(null);
  }, []);

  const value = useMemo<VisualEditContextValue>(
    () => ({
      enabled,
      activeSection: enabled ? activeSection : null,
      openEditor,
      closeEditor,
    }),
    [enabled, activeSection, openEditor, closeEditor]
  );

  return (
    <VisualEditContext.Provider value={value}>
      {children}
    </VisualEditContext.Provider>
  );
}

export function useVisualEdit(): VisualEditContextValue {
  return useContext(VisualEditContext);
}

export function VisualEditTrigger({
  section,
  label,
  className = "",
}: {
  section: VisualEditSectionId;
  label: string;
  className?: string;
}) {
  const { enabled, activeSection, openEditor } = useVisualEdit();
  if (!enabled) return null;

  const isActive = activeSection === section;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openEditor(section);
      }}
      title={`Edit ${label}`}
      aria-label={`Edit ${label}`}
      className={`group/pen pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-sm transition-all duration-150 hover:scale-105 active:scale-95 ${
        isActive
          ? "border-rose-700 bg-rose-700 text-white"
          : "border-stone-300/90 bg-white/95 text-stone-900 hover:border-stone-900 hover:bg-stone-900 hover:text-white"
      } ${className}`}
      style={{ zIndex: 45 }}
    >
      <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
