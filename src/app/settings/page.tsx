"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErpShell } from "@/components/ErpShell";
import {
  COLOR_THEMES,
  type FontFamilyKey,
  useTheme,
} from "@/components/ThemeProvider";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/lib/i18n";

const FONT_OPTIONS: FontFamilyKey[] = [
  "Inter",
  "Poppins",
  "Roboto",
  "Plus Jakarta Sans",
  "DM Sans",
];

export default function SettingsPage() {
  const router = useRouter();
  const { settings, updateSettings, setDarkMode, activeTheme } = useTheme();

  const avatarInitial =
    (settings.profile.name || "Admin User").trim().charAt(0).toUpperCase() || "A";

  function handleCloseOtherTabs() {
    localStorage.setItem("nexora_open_tabs", JSON.stringify(["Settings"]));
    router.refresh();
  }

  return (
    <ErpShell pageKey="settings">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-5">
        Settings
      </h1>

      {/* Row 1: Profile | Theme | Fonts (matching Image 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* 1. Profile Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-5">
              Profile
            </h2>
            <div className="flex items-center gap-4">
              {settings.profile.avatarDataUrl ? (
                <img
                  src={settings.profile.avatarDataUrl}
                  alt={settings.profile.name}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <div
                  style={{ background: activeTheme.background }}
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"
                >
                  {avatarInitial}
                </div>
              )}

              <div className="min-w-0">
                <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {settings.profile.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {settings.profile.email}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {settings.profile.role}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              href="/profile"
              style={{
                borderColor: activeTheme.primary,
                color: activeTheme.primary,
              }}
              className="rounded-md border px-5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Manage Profile
            </Link>
          </div>
        </div>

        {/* 2. Theme Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Theme
          </h2>

          {/* Color Swatches (12 circles in 2 rows) */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
              Color
            </div>
            <div className="grid grid-cols-6 gap-2.5 max-w-[250px]">
              {COLOR_THEMES.map((theme) => {
                const selected = settings.colorThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.label}
                    onClick={() => updateSettings({ colorThemeId: theme.id })}
                    style={{ background: theme.swatchBg }}
                    className={`h-8 w-8 rounded-full transition cursor-pointer ${
                      selected
                        ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105"
                        : "hover:scale-105 border border-black/10"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Mode Toggle */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Mode
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setDarkMode(false)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.darkMode
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(true)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.darkMode
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                Dark Mode
              </button>
            </div>
          </div>

          {/* Sidebar 3D hover effect */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Sidebar 3D hover effect
            </div>
            <div className="flex items-center gap-5 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sidebar3d"
                  checked={settings.sidebar3dHover}
                  onChange={() => updateSettings({ sidebar3dHover: true })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>On</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sidebar3d"
                  checked={!settings.sidebar3dHover}
                  onChange={() => updateSettings({ sidebar3dHover: false })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>Off</span>
              </label>
            </div>
          </div>

          {/* Sidebar icon colors */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Sidebar icon colors
            </div>
            <div className="flex items-center gap-5 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sidebarColors"
                  checked={settings.sidebarIconColors}
                  onChange={() => updateSettings({ sidebarIconColors: true })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>On</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sidebarColors"
                  checked={!settings.sidebarIconColors}
                  onChange={() => updateSettings({ sidebarIconColors: false })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>Off</span>
              </label>
            </div>
          </div>
        </div>

        {/* 3. Fonts Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Fonts
          </h2>

          {/* Sidebar font */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sidebar font
            </div>
            <fieldset className="rounded-md border border-slate-300 px-3 pb-2 pt-0.5 dark:border-slate-700">
              <legend className="px-1 text-[10px] font-medium text-slate-400">
                Sidebar font
              </legend>
              <select
                value={settings.sidebarFont}
                onChange={(e) =>
                  updateSettings({
                    sidebarFont: e.target.value as FontFamilyKey,
                  })
                }
                className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none dark:text-slate-100 dark:bg-slate-900"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </fieldset>

            <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
              {(["bold", "italic", "underline"] as const).map((flag) => {
                const active = settings.sidebarFontStyle[flag];
                const label = flag === "bold" ? "B" : flag === "italic" ? "I" : "U";
                return (
                  <button
                    key={flag}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        sidebarFontStyle: {
                          ...settings.sidebarFontStyle,
                          [flag]: !active,
                        },
                      })
                    }
                    style={
                      active
                        ? {
                            backgroundColor: activeTheme.softBg,
                            color: activeTheme.primary,
                          }
                        : undefined
                    }
                    className={`px-3 py-1.5 text-xs border-r last:border-r-0 border-slate-200 dark:border-slate-700 cursor-pointer ${
                      flag === "bold"
                        ? "font-bold"
                        : flag === "italic"
                        ? "italic font-serif"
                        : "underline"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body font */}
          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Body font (dashboard &amp; all pages)
            </div>
            <fieldset className="rounded-md border border-slate-300 px-3 pb-2 pt-0.5 dark:border-slate-700">
              <legend className="px-1 text-[10px] font-medium text-slate-400">
                Body font
              </legend>
              <select
                value={settings.bodyFont}
                onChange={(e) =>
                  updateSettings({ bodyFont: e.target.value as FontFamilyKey })
                }
                className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none dark:text-slate-100 dark:bg-slate-900"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </fieldset>

            <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
              {(["bold", "italic", "underline"] as const).map((flag) => {
                const active = settings.bodyFontStyle[flag];
                const label = flag === "bold" ? "B" : flag === "italic" ? "I" : "U";
                return (
                  <button
                    key={flag}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        bodyFontStyle: {
                          ...settings.bodyFontStyle,
                          [flag]: !active,
                        },
                      })
                    }
                    style={
                      active
                        ? {
                            backgroundColor: activeTheme.softBg,
                            color: activeTheme.primary,
                          }
                        : undefined
                    }
                    className={`px-3 py-1.5 text-xs border-r last:border-r-0 border-slate-200 dark:border-slate-700 cursor-pointer ${
                      flag === "bold"
                        ? "font-bold"
                        : flag === "italic"
                        ? "italic font-serif"
                        : "underline"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Language | Tabs | Developer Settings (matching Image 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* 4. Language Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Language
          </h2>
          <fieldset
            style={{ borderColor: activeTheme.primary }}
            className="rounded-md border-2 px-3 pb-2.5 pt-0.5"
          >
            <legend
              style={{ color: activeTheme.primary }}
              className="px-1.5 text-[11px] font-medium"
            >
              Language
            </legend>
            <select
              value={settings.language}
              onChange={(e) =>
                updateSettings({ language: e.target.value as LanguageCode })
              }
              className="w-full bg-transparent text-sm font-medium text-slate-800 outline-none dark:text-slate-100 dark:bg-slate-900"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.fullLabel}
                </option>
              ))}
            </select>
          </fieldset>
        </div>

        {/* 5. Tabs Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Tabs
            </h2>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
              Max open tabs: {settings.maxOpenTabs}
            </div>
            <input
              type="range"
              min={3}
              max={12}
              value={settings.maxOpenTabs}
              onChange={(e) =>
                updateSettings({ maxOpenTabs: Number(e.target.value) })
              }
              style={{ accentColor: activeTheme.primary }}
              className="w-full cursor-pointer"
            />
          </div>

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={handleCloseOtherTabs}
              className="rounded-md border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Close Other Tabs
            </button>
          </div>
        </div>

        {/* 6. Developer Settings Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Developer Settings
          </h2>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Smart Add (asset documents)
            </div>
            <div className="flex items-center gap-5 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="smartAdd"
                  checked={settings.smartAdd}
                  onChange={() => updateSettings({ smartAdd: true })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>On</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="smartAdd"
                  checked={!settings.smartAdd}
                  onChange={() => updateSettings({ smartAdd: false })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>Off</span>
              </label>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Master Quick Link (Asset/Location/Category icon)
            </div>
            <div className="flex items-center gap-5 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="masterQuickLink"
                  checked={settings.masterQuickLink}
                  onChange={() => updateSettings({ masterQuickLink: true })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>On</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="masterQuickLink"
                  checked={!settings.masterQuickLink}
                  onChange={() => updateSettings({ masterQuickLink: false })}
                  style={{ accentColor: activeTheme.primary }}
                />
                <span>Off</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: E-Way Bill / Asset Compliance Settings */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            E-Invoice / E-Way Bill &amp; Asset Compliance
          </h2>
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Enabled
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.ewayIntegration}
              onClick={() =>
                updateSettings({ ewayIntegration: !settings.ewayIntegration })
              }
              style={
                settings.ewayIntegration
                  ? { background: activeTheme.primary }
                  : undefined
              }
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition cursor-pointer ${
                settings.ewayIntegration
                  ? ""
                  : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  settings.ewayIntegration ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </label>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Connects Asset Transfer &amp; Disposal e-Way Bill generation to TaxPro
          GSP (NIC e-Invoice System) and Indian Companies Act / IT Act
          depreciation compliance records.
        </p>
      </div>
    </ErpShell>
  );
}
