"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { getTheme, type ThemeColors } from "@/templates/royal-heirloom/config/wedding";

const ThemeContext = createContext<ThemeColors>(getTheme());

export function useTheme() {
  return useContext(ThemeContext);
}

const THEME_CSS_KEYS = [
  "--primary",
  "--primary-light",
  "--primary-dark",
  "--secondary",
  "--secondary-light",
  "--bg",
  "--bg-alt",
  "--bg-dark",
  "--text",
  "--text-light",
  "--cover-bg",
  "--cover-bg-mid",
  "--cover-text",
  "--particle",
] as const;

export function ThemeProvider({
  presetKey,
  children,
}: {
  presetKey?: string | null;
  children: React.ReactNode;
}) {
  const theme = useMemo(() => getTheme(presetKey), [presetKey]);

  useEffect(() => {
    const target =
      document.querySelector<HTMLElement>(".template-royal-heirloom") ??
      document.documentElement;

    target.style.setProperty("--primary", theme.primary);
    target.style.setProperty("--primary-light", theme.primaryLight);
    target.style.setProperty("--primary-dark", theme.primaryDark);
    target.style.setProperty("--secondary", theme.secondary);
    target.style.setProperty("--secondary-light", theme.secondaryLight);
    target.style.setProperty("--bg", theme.background);
    target.style.setProperty("--bg-alt", theme.backgroundAlt);
    target.style.setProperty("--bg-dark", theme.backgroundDark);
    target.style.setProperty("--text", theme.text);
    target.style.setProperty("--text-light", theme.textLight);
    target.style.setProperty("--cover-bg", theme.coverBg);
    target.style.setProperty("--cover-bg-mid", theme.coverBgMid);
    target.style.setProperty("--cover-text", theme.coverText);
    target.style.setProperty("--particle", theme.particle);

    return () => {
      for (const key of THEME_CSS_KEYS) {
        target.style.removeProperty(key);
      }
    };
  }, [theme]);

  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}
