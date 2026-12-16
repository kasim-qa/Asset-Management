"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { LanguageCode } from "@/lib/i18n";

export interface ColorThemeOption {
  id: string;
  label: string;
  primary: string;
  background: string;
  swatchBg: string;
  softBg: string;
}

export const COLOR_THEMES: ColorThemeOption[] = [
  {
    id: "orange",
    label: "Orange",
    primary: "#ea580c",
    background: "#ea580c",
    swatchBg: "#f97316",
    softBg: "rgba(249, 115, 22, 0.1)",
  },
  {
    id: "blue",
    label: "Blue",
    primary: "#2563eb",
    background: "#2563eb",
    swatchBg: "#2563eb",
    softBg: "rgba(37, 99, 235, 0.1)",
  },
  {
    id: "green",
    label: "Green",
    primary: "#16a34a",
    background: "#16a34a",
    swatchBg: "#22c55e",
    softBg: "rgba(22, 163, 74, 0.1)",
  },
  {
    id: "red",
    label: "Red",
    primary: "#dc2626",
    background: "#dc2626",
    swatchBg: "#ef4444",
    softBg: "rgba(220, 38, 38, 0.1)",
  },
  {
    id: "purple",
    label: "Purple",
    primary: "#9333ea",
    background: "#9333ea",
    swatchBg: "#9333ea",
    softBg: "rgba(147, 51, 234, 0.1)",
  },
  {
    id: "maroon",
    label: "Maroon",
    primary: "#7a1818",
    background: "#7a1818",
    swatchBg: "#7a1818",
    softBg: "rgba(122, 24, 24, 0.1)",
  },
  {
    id: "orange-purple",
    label: "Orange + Purple",
    primary: "#c026d3",
    background: "linear-gradient(135deg, #f97316 0%, #9333ea 100%)",
    swatchBg: "linear-gradient(135deg, #f97316 0%, #9333ea 100%)",
    softBg: "rgba(192, 38, 211, 0.1)",
  },
  {
    id: "blue-green",
    label: "Blue + Green",
    primary: "#0d9488",
    background: "linear-gradient(135deg, #2563eb 0%, #16a34a 100%)",
    swatchBg: "linear-gradient(135deg, #2563eb 0%, #16a34a 100%)",
    softBg: "rgba(13, 148, 136, 0.1)",
  },
  {
    id: "purple-orange",
    label: "Purple + Orange",
    primary: "#db2777",
    background: "linear-gradient(135deg, #9333ea 0%, #f97316 100%)",
    swatchBg: "linear-gradient(135deg, #9333ea 0%, #f97316 100%)",
    softBg: "rgba(219, 39, 119, 0.1)",
  },
  {
    id: "red-blue",
    label: "Red + Blue",
    primary: "#7c3aed",
    background: "linear-gradient(135deg, #dc2626 0%, #2563eb 100%)",
    swatchBg: "linear-gradient(135deg, #dc2626 0%, #2563eb 100%)",
    softBg: "rgba(124, 58, 237, 0.1)",
  },
  {
    id: "red-maroon",
    label: "Red + Maroon",
    primary: "#991b1b",
    background: "linear-gradient(135deg, #dc2626 0%, #631212 100%)",
    swatchBg: "linear-gradient(135deg, #dc2626 0%, #631212 100%)",
    softBg: "rgba(153, 27, 27, 0.1)",
  },
  {
    id: "green-purple",
    label: "Green + Purple",
    primary: "#6366f1",
    background: "linear-gradient(135deg, #16a34a 0%, #7e22ce 100%)",
    swatchBg: "linear-gradient(135deg, #16a34a 0%, #7e22ce 100%)",
    softBg: "rgba(99, 102, 241, 0.1)",
  },
];

export type FontFamilyKey =
  | "Inter"
  | "Poppins"
  | "Roboto"
  | "Plus Jakarta Sans"
  | "DM Sans";

export interface FontStyleFlags {
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatarDataUrl: string;
}

export interface AppSettingsState {
  darkMode: boolean;
  colorThemeId: string;
  sidebar3dHover: boolean;
  sidebarIconColors: boolean;
  sidebarFont: FontFamilyKey;
  sidebarFontStyle: FontStyleFlags;
  bodyFont: FontFamilyKey;
  bodyFontStyle: FontStyleFlags;
  language: LanguageCode;
  maxOpenTabs: number;
  smartAdd: boolean;
  masterQuickLink: boolean;
  profile: UserProfile;
}

const DEFAULT_SETTINGS: AppSettingsState = {
  darkMode: false,
  colorThemeId: "maroon",
  sidebar3dHover: true,
  sidebarIconColors: true,
  sidebarFont: "Inter",
  sidebarFontStyle: { bold: false, italic: false, underline: false },
  bodyFont: "Inter",
  bodyFontStyle: { bold: false, italic: false, underline: false },
  language: "en",
  maxOpenTabs: 10,
  smartAdd: true,
  masterQuickLink: false,
  profile: {
    name: "Admin User",
    email: "admin@nexora.com",
    role: "admin",
    avatarDataUrl: "",
  },
};

export function fontKeyToCss(font: FontFamilyKey): string {
  switch (font) {
    case "Poppins":
      return "'Poppins', 'Inter', system-ui, sans-serif";
    case "Roboto":
      return "'Roboto', 'Inter', system-ui, sans-serif";
    case "Plus Jakarta Sans":
      return "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
    case "DM Sans":
      return "'DM Sans', 'Inter', system-ui, sans-serif";
    default:
      return "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif";
  }
}

interface ThemeContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  settings: AppSettingsState;
  updateSettings: (patch: Partial<AppSettingsState>) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  activeTheme: ColorThemeOption;
}

const ThemeContext = createContext<ThemeContextValue>({
  darkMode: false,
  toggleDarkMode: () => {},
  setDarkMode: () => {},
  settings: DEFAULT_SETTINGS,
  updateSettings: () => {},
  updateProfile: () => {},
  activeTheme: COLOR_THEMES[5],
});

const STORAGE_KEY = "nexora_app_settings_v1";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettingsState>(DEFAULT_SETTINGS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const legacyDark = localStorage.getItem("nexora_dark_mode") === "true";
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettingsState>;
        const merged: AppSettingsState = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          sidebarFontStyle: {
            ...DEFAULT_SETTINGS.sidebarFontStyle,
            ...(parsed.sidebarFontStyle ?? {}),
          },
          bodyFontStyle: {
            ...DEFAULT_SETTINGS.bodyFontStyle,
            ...(parsed.bodyFontStyle ?? {}),
          },
          profile: {
            ...DEFAULT_SETTINGS.profile,
            ...(parsed.profile ?? {}),
          },
        };
        setSettings(merged);
        document.documentElement.classList.toggle("dark", merged.darkMode);
      } else if (legacyDark) {
        setSettings((prev) => ({ ...prev, darkMode: true }));
        document.documentElement.classList.toggle("dark", true);
      }
    } catch {
      // Ignore malformed storage
    }
    setMounted(true);
  }, []);

  function persist(next: AppSettingsState) {
    setSettings(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem("nexora_dark_mode", String(next.darkMode));
    document.documentElement.classList.toggle("dark", next.darkMode);
  }

  function updateSettings(patch: Partial<AppSettingsState>) {
    const next = { ...settings, ...patch };
    persist(next);
    if (patch.maxOpenTabs !== undefined) {
      try {
        const rawTabs = localStorage.getItem("nexora_open_tabs");
        const arr = rawTabs ? (JSON.parse(rawTabs) as string[]) : [];
        const limit = Math.max(1, Number(patch.maxOpenTabs) - 1);
        const trimmed = arr.slice(-limit);
        localStorage.setItem("nexora_open_tabs", JSON.stringify(trimmed));
        window.dispatchEvent(new Event("nexora-tabs-updated"));
      } catch {
        // Ignore storage error
      }
    }
  }

  function updateProfile(patch: Partial<UserProfile>) {
    persist({ ...settings, profile: { ...settings.profile, ...patch } });
  }

  function toggleDarkMode() {
    persist({ ...settings, darkMode: !settings.darkMode });
  }

  function setDarkMode(value: boolean) {
    persist({ ...settings, darkMode: value });
  }

  const activeTheme =
    COLOR_THEMES.find((t) => t.id === settings.colorThemeId) ?? COLOR_THEMES[5];

  return (
    <ThemeContext.Provider
      value={{
        darkMode: settings.darkMode,
        toggleDarkMode,
        setDarkMode,
        settings,
        updateSettings,
        updateProfile,
        activeTheme,
      }}
    >
      {mounted ? children : <div className="min-h-screen bg-[#0b1324]" />}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
