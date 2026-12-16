"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import {
  COLOR_THEMES,
  type FontFamilyKey,
  useTheme,
} from "@/components/ThemeProvider";
import {
  getTranslations,
  LANGUAGE_OPTIONS,
  type LanguageCode,
} from "@/lib/i18n";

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
  const t = getTranslations(settings.language);

  const avatarInitial =
    (settings.profile.name || "Admin User").trim().charAt(0).toUpperCase() || "A";

  function handleCloseOtherTabs() {
    localStorage.setItem("nexora_open_tabs", JSON.stringify(["Settings"]));
    window.dispatchEvent(new Event("nexora-tabs-updated"));
  }

  function handleCloseAllTabs() {
    localStorage.setItem("nexora_open_tabs", JSON.stringify([]));
    window.dispatchEvent(new Event("nexora-tabs-updated"));
    router.push("/dashboard");
  }

  return (
    <ErpShell pageKey="settings">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-5">
        {t.settings}
      </h1>

      {/* Row 1: Profile | Theme | Fonts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* 1. Profile Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-5">
              {t.profile}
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
              {t.manageProfile}
            </Link>
          </div>
        </div>

        {/* 2. Theme Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.themeHeading}
          </h2>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
              {t.colorLabel}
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

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.modeLabel}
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
                {t.lightMode}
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
                {t.darkMode}
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.sidebar3dLabel}
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateSettings({ sidebar3dHover: true })}
                style={
                  settings.sidebar3dHover
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.sidebar3dHover
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ sidebar3dHover: false })}
                style={
                  !settings.sidebar3dHover
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.sidebar3dHover
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.sidebarColorsLabel}
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateSettings({ sidebarIconColors: true })}
                style={
                  settings.sidebarIconColors
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.sidebarIconColors
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ sidebarIconColors: false })}
                style={
                  !settings.sidebarIconColors
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.sidebarIconColors
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Fonts Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.fontsHeading}
          </h2>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.sidebarFontLabel}
            </div>
            <fieldset className="rounded-md border border-slate-300 px-3 pb-2 pt-0.5 dark:border-slate-700">
              <legend className="px-1 text-[10px] font-medium text-slate-400">
                {t.sidebarFontLabel}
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

          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.bodyFontLabel}
            </div>
            <fieldset className="rounded-md border border-slate-300 px-3 pb-2 pt-0.5 dark:border-slate-700">
              <legend className="px-1 text-[10px] font-medium text-slate-400">
                {t.bodyFontLabel}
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

      {/* Row 2: Language | Tabs | Developer Settings (E-Invoice / E-Way Bill removed) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 4. Language Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            {t.languageHeading}
          </h2>
          <fieldset
            style={{ borderColor: activeTheme.primary }}
            className="rounded-md border-2 px-3 pb-2.5 pt-0.5"
          >
            <legend
              style={{ color: activeTheme.primary }}
              className="px-1.5 text-[11px] font-medium"
            >
              {t.languageHeading}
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
              {t.tabsHeading}
            </h2>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3">
              {t.maxOpenTabsLabel}: {settings.maxOpenTabs} (incl. Dashboard)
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

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleCloseOtherTabs}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t.closeOtherTabs}</span>
            </button>
            <button
              type="button"
              onClick={handleCloseAllTabs}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t.closeAllTabs}</span>
            </button>
          </div>
        </div>

        {/* 6. Developer Settings Card */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.developerSettingsHeading}
          </h2>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.smartAddLabel}
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateSettings({ smartAdd: true })}
                style={
                  settings.smartAdd
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.smartAdd
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ smartAdd: false })}
                style={
                  !settings.smartAdd
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.smartAdd
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.masterQuickLinkLabel}
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateSettings({ masterQuickLink: true })}
                style={
                  settings.masterQuickLink
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.masterQuickLink
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ masterQuickLink: false })}
                style={
                  !settings.masterQuickLink
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.masterQuickLink
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ErpShell>
  );
}
