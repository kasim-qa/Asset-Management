"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CheckCircle2,
  Cpu,
  Globe,
  Mail,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { speakNexoraReply } from "@/lib/nexora-voice";
import { ErpShell } from "@/components/ErpShell";
import {
  COLOR_THEMES,
  type FontFamilyKey,
  type NotificationSettings,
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
  const {
    settings,
    updateSettings,
    updateCompany,
    updateNotifications,
    updateAiSettings,
    setDarkMode,
    activeTheme,
  } = useTheme();
  const t = getTranslations(settings.language);
  const [settingsNotice, setSettingsNotice] = useState("");

  function showNotice(msg: string) {
    setSettingsNotice(msg);
    setTimeout(() => setSettingsNotice(""), 3500);
  }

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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.settings}
        </h1>
        {settingsNotice && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{settingsNotice}</span>
          </div>
        )}
      </div>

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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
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

      {/* Dedicated Section: Nexora AI Settings Only */}
      <div
        id="nexora-ai"
        className="mb-5 rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              style={{ background: activeTheme.softBg, color: activeTheme.primary }}
              className="flex h-9 w-9 items-center justify-center rounded-lg"
            >
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Nexora AI Settings
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Dedicated controls for floating AI launcher, Tari &amp; Indian voice replies, Google/Web search, and LLM/n8n engines
              </p>
            </div>
          </div>
          <span
            style={{ backgroundColor: activeTheme.softBg, color: activeTheme.primary }}
            className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
          >
            Nexora AI Only
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Floating Bot Button */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Nexora AI Bot Button
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">
              Show or hide floating AI assistant on workspace pages
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateSettings({ aiAssistantEnabled: true })}
                style={
                  settings.aiAssistantEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.aiAssistantEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ aiAssistantEnabled: false })}
                style={
                  !settings.aiAssistantEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.aiAssistantEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>

          {/* 2. AI Voice Auto-Reply */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              <Volume2 className="h-3.5 w-3.5" />
              <span>AI Voice Replies</span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">
              Automatically speak Nexora AI answers after each prompt
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateAiSettings({ voiceEnabled: true })}
                style={
                  settings.ai.voiceEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.ai.voiceEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateAiSettings({ voiceEnabled: false })}
                style={
                  !settings.ai.voiceEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.ai.voiceEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                Muted
              </button>
            </div>
          </div>

          {/* 3. Voice Accent Switch (Global Tari vs Indian Accent) */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              <Mic className="h-3.5 w-3.5" />
              <span>AI Voice Accent</span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">
              Switch between Global Tari style &amp; Indian English accent
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => updateAiSettings({ voiceAccent: "tari" })}
                  style={
                    settings.ai.voiceAccent === "tari"
                      ? { background: activeTheme.background, color: "#ffffff" }
                      : undefined
                  }
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    settings.ai.voiceAccent === "tari"
                      ? "shadow-sm"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  }`}
                >
                  Global (Tari)
                </button>
                <button
                  type="button"
                  onClick={() => updateAiSettings({ voiceAccent: "indian" })}
                  style={
                    settings.ai.voiceAccent === "indian"
                      ? { background: activeTheme.background, color: "#ffffff" }
                      : undefined
                  }
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    settings.ai.voiceAccent === "indian"
                      ? "shadow-sm"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  }`}
                >
                  Indian Accent
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakNexoraReply(
                    settings.ai.voiceAccent === "indian"
                      ? "Namaste! I am Nexora AI speaking in the Indian English voice."
                      : "Hello! I am Nexora AI speaking in the Global Tari voice.",
                    {
                      language: settings.language,
                      accent: settings.ai.voiceAccent,
                    }
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Test Voice
              </button>
            </div>
          </div>

          {/* 4. Live Google & Web Search */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              <Globe className="h-3.5 w-3.5" />
              <span>Google &amp; Web Search</span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">
              Search Google &amp; external websites for questions outside ERP
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateAiSettings({ webSearchEnabled: true })}
                style={
                  settings.ai.webSearchEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.ai.webSearchEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateAiSettings({ webSearchEnabled: false })}
                style={
                  !settings.ai.webSearchEnabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.ai.webSearchEnabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>
        </div>

        {/* AI Engine & Workflow Endpoints */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <Cpu className="h-4 w-4 text-sky-600" />
              <span>Nexora AI Engine &amp; Orchestration Mode</span>
            </div>
            <select
              value={settings.ai.llmMode}
              onChange={(e) =>
                updateAiSettings({
                  llmMode: e.target.value as
                    | "builtin"
                    | "n8n"
                    | "ollama"
                    | "openai_compatible",
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="builtin">
                Built-In Generative + Agentic Engine
              </option>
              <option value="n8n">n8n AI Workflow Webhook</option>
              <option value="ollama">Local Ollama Open-Source LLM</option>
              <option value="openai_compatible">
                OpenAI-Compatible LLM (OpenRouter / Groq / Custom)
              </option>
            </select>
          </div>

          {settings.ai.llmMode === "n8n" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  n8n Webhook URL
                </label>
                <input
                  type="text"
                  value={settings.ai.n8nWebhookUrl}
                  onChange={(e) =>
                    updateAiSettings({ n8nWebhookUrl: e.target.value })
                  }
                  placeholder="http://localhost:5678/webhook/nexora-ai"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  n8n Auth Bearer Token (Optional)
                </label>
                <input
                  type="password"
                  value={settings.ai.n8nAuthToken}
                  onChange={(e) =>
                    updateAiSettings({ n8nAuthToken: e.target.value })
                  }
                  placeholder="Bearer token"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {settings.ai.llmMode === "ollama" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Ollama Base URL
                </label>
                <input
                  type="text"
                  value={settings.ai.ollamaUrl}
                  onChange={(e) =>
                    updateAiSettings({ ollamaUrl: e.target.value })
                  }
                  placeholder="http://127.0.0.1:11434"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Ollama Model
                </label>
                <input
                  type="text"
                  value={settings.ai.ollamaModel}
                  onChange={(e) =>
                    updateAiSettings({ ollamaModel: e.target.value })
                  }
                  placeholder="llama3.2"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {settings.ai.llmMode === "openai_compatible" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  API Base URL
                </label>
                <input
                  type="text"
                  value={settings.ai.openAiBaseUrl}
                  onChange={(e) =>
                    updateAiSettings({ openAiBaseUrl: e.target.value })
                  }
                  placeholder="https://openrouter.ai/api/v1"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Model Name
                </label>
                <input
                  type="text"
                  value={settings.ai.openAiModel}
                  onChange={(e) =>
                    updateAiSettings({ openAiModel: e.target.value })
                  }
                  placeholder="meta-llama/llama-3.3-70b-instruct:free"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  API Key (Optional)
                </label>
                <input
                  type="password"
                  value={settings.ai.openAiApiKey}
                  onChange={(e) =>
                    updateAiSettings({ openAiApiKey: e.target.value })
                  }
                  placeholder="sk-..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() =>
                showNotice(
                  `Nexora AI Settings saved (${
                    settings.ai.voiceAccent === "indian"
                      ? "Indian Accent"
                      : "Global Tari"
                  } voice, ${settings.ai.llmMode} engine).`
                )
              }
              style={{ background: activeTheme.background }}
              className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              Save Nexora AI Settings
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Company Details & Optimised Notification Settings */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 7. Company Details Card */}
        <div
          id="company"
          className="xl:col-span-5 rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                style={{ background: activeTheme.softBg, color: activeTheme.primary }}
                className="flex h-9 w-9 items-center justify-center rounded-lg"
              >
                <Building2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Company Details
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Statutory entity info synced to top bar &amp; reports
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {settings.company.companyCode}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Company Display Name
              </label>
              <input
                type="text"
                value={settings.company.companyName}
                onChange={(e) => updateCompany({ companyName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Registered Legal Entity Name
              </label>
              <input
                type="text"
                value={settings.company.legalEntityName}
                onChange={(e) =>
                  updateCompany({ legalEntityName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Company Code
              </label>
              <input
                type="text"
                value={settings.company.companyCode}
                onChange={(e) => updateCompany({ companyCode: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                GSTIN (India)
              </label>
              <input
                type="text"
                value={settings.company.gstin}
                onChange={(e) => updateCompany({ gstin: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                PAN
              </label>
              <input
                type="text"
                value={settings.company.pan}
                onChange={(e) => updateCompany({ pan: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                TAN
              </label>
              <input
                type="text"
                value={settings.company.tan}
                onChange={(e) => updateCompany({ tan: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                CIN (Corporate Identification Number)
              </label>
              <input
                type="text"
                value={settings.company.cin}
                onChange={(e) => updateCompany({ cin: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Fiscal Year Cycle
              </label>
              <select
                value={settings.company.fiscalYearStart}
                onChange={(e) =>
                  updateCompany({ fiscalYearStart: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="April (Apr – Mar)">April (Apr – Mar) India</option>
                <option value="January (Jan – Dec)">January (Jan – Dec)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Base Currency
              </label>
              <select
                value={settings.company.baseCurrency}
                onChange={(e) =>
                  updateCompany({ baseCurrency: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="INR (₹)">INR (₹)</option>
                <option value="USD ($)">USD ($)</option>
                <option value="EUR (€)">EUR (€)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={settings.company.phone}
                onChange={(e) => updateCompany({ phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Corporate Support Email
              </label>
              <input
                type="email"
                value={settings.company.supportEmail}
                onChange={(e) =>
                  updateCompany({ supportEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Website
              </label>
              <input
                type="text"
                value={settings.company.website}
                onChange={(e) => updateCompany({ website: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Registered Plant / Office Address
              </label>
              <textarea
                rows={2}
                value={settings.company.registeredAddress}
                onChange={(e) =>
                  updateCompany({ registeredAddress: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() =>
                showNotice(
                  `Company details updated (${settings.company.companyName}).`
                )
              }
              style={{ background: activeTheme.background }}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              Save Company Details
            </button>
          </div>
        </div>

        {/* 8. Optimised Notification Settings Card */}
        <div
          id="notifications"
          className="xl:col-span-7 rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                style={{ background: activeTheme.softBg, color: activeTheme.primary }}
                className="flex h-9 w-9 items-center justify-center rounded-lg"
              >
                <Bell className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Notification Settings &amp; Alert Rules
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Configure channels, lead-time thresholds, quiet hours &amp;
                  escalation recipients
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateNotifications({ enabled: true })}
                style={
                  settings.notifications.enabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  settings.notifications.enabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.onLabel}
              </button>
              <button
                type="button"
                onClick={() => updateNotifications({ enabled: false })}
                style={
                  !settings.notifications.enabled
                    ? { background: activeTheme.background, color: "#ffffff" }
                    : undefined
                }
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  !settings.notifications.enabled
                    ? "shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {t.offLabel}
              </button>
            </div>
          </div>

          {/* Delivery Channels */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Delivery Channels
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { key: "inApp", label: "In-App Bell", sub: "Live topbar" },
                  { key: "email", label: "Email Alerts", sub: "SMTP / Digest" },
                  { key: "sms", label: "SMS Critical", sub: "Plant escalation" },
                  {
                    key: "desktopPush",
                    label: "Desktop Push",
                    sub: "Browser toast",
                  },
                ] as const
              ).map((ch) => {
                const active = settings.notifications.channels[ch.key];
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() =>
                      updateNotifications({
                        channels: {
                          ...settings.notifications.channels,
                          [ch.key]: !active,
                        },
                      })
                    }
                    style={
                      active
                        ? {
                            borderColor: activeTheme.primary,
                            backgroundColor: activeTheme.softBg,
                          }
                        : undefined
                    }
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? ""
                        : "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {ch.label}
                      </span>
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          active ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {ch.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Alert Categories / Triggers */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Subscribed Asset &amp; Compliance Alerts
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {(
                [
                  {
                    key: "insuranceRenewal",
                    label: "Insurance Policy Renewal",
                  },
                  {
                    key: "warrantyExpiry",
                    label: "OEM Warranty Expiry",
                  },
                  {
                    key: "maintenanceDue",
                    label: "Preventive Maintenance Due",
                  },
                  {
                    key: "approvalRequests",
                    label: "Approval Workflow Sign-offs",
                  },
                  {
                    key: "verificationAudit",
                    label: "Floor Verification & Discrepancy",
                  },
                  {
                    key: "depreciationPosted",
                    label: "Depreciation & Amortisation Runs",
                  },
                  {
                    key: "disposalRequests",
                    label: "Disposal & Sale Settlements",
                  },
                ] as const
              ).map((cat) => {
                const checked = settings.notifications.categories[cat.key];
                return (
                  <label
                    key={cat.key}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 cursor-pointer hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateNotifications({
                          categories: {
                            ...settings.notifications.categories,
                            [cat.key]: e.target.checked,
                          },
                        })
                      }
                      style={{ accentColor: activeTheme.primary }}
                      className="h-3.5 w-3.5 rounded"
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-[11px]">
                      {cat.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Schedule, Threshold & Escalation Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Advance Reminder Lead Time
              </label>
              <select
                value={settings.notifications.reminderLeadDays}
                onChange={(e) =>
                  updateNotifications({
                    reminderLeadDays: Number(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={7}>7 Days Before Due</option>
                <option value={15}>15 Days Before Due</option>
                <option value={30}>30 Days Before Due</option>
                <option value={45}>45 Days Before Due</option>
                <option value={60}>60 Days Before Due</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Digest Frequency
              </label>
              <select
                value={settings.notifications.digestFrequency}
                onChange={(e) =>
                  updateNotifications({
                    digestFrequency: e.target
                      .value as NotificationSettings["digestFrequency"],
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Real-Time">Real-Time Instant</option>
                <option value="Hourly Digest">Hourly Digest</option>
                <option value="Daily Summary (9:00 AM)">
                  Daily Summary (9:00 AM)
                </option>
                <option value="Weekly Monday">Weekly Monday Summary</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Minimum Alert Priority
              </label>
              <select
                value={settings.notifications.minPriority}
                onChange={(e) =>
                  updateNotifications({
                    minPriority: e.target
                      .value as NotificationSettings["minPriority"],
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="All">All Alerts (Medium+)</option>
                <option value="High & Critical">High &amp; Critical Only</option>
                <option value="Critical Only">Critical Escalations Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span>Primary Alert Recipient Email</span>
              </label>
              <input
                type="email"
                value={settings.notifications.alertRecipientEmail}
                onChange={(e) =>
                  updateNotifications({ alertRecipientEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                <span>Escalation Email (Overdue / CFO)</span>
              </label>
              <input
                type="email"
                value={settings.notifications.escalationEmail}
                onChange={(e) =>
                  updateNotifications({ escalationEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Quiet Hours + Sound + Test */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifications.soundEnabled}
                  onChange={(e) =>
                    updateNotifications({ soundEnabled: e.target.checked })
                  }
                  style={{ accentColor: activeTheme.primary }}
                />
                <Volume2 className="h-3.5 w-3.5 text-slate-500" />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Alert Sound
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifications.quietHoursEnabled}
                  onChange={(e) =>
                    updateNotifications({ quietHoursEnabled: e.target.checked })
                  }
                  style={{ accentColor: activeTheme.primary }}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Quiet Hours
                </span>
              </label>

              {settings.notifications.quietHoursEnabled && (
                <div className="inline-flex items-center gap-1.5 text-[11px]">
                  <input
                    type="time"
                    value={settings.notifications.quietHoursStart}
                    onChange={(e) =>
                      updateNotifications({ quietHoursStart: e.target.value })
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={settings.notifications.quietHoursEnd}
                    onChange={(e) =>
                      updateNotifications({ quietHoursEnd: e.target.value })
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  showNotice(
                    `Test alert sent via ${settings.notifications.digestFrequency} to ${settings.notifications.alertRecipientEmail}.`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Test Alert</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  showNotice("Notification preferences saved and active.")
                }
                style={{ background: activeTheme.background }}
                className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      </div>
    </ErpShell>
  );
}
