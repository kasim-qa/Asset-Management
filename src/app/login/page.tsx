"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Lock,
  ShieldCheck,
  User,
  Wrench,
} from "lucide-react";
import { NexoraLogo } from "@/components/NexoraLogo";
import { useTheme } from "@/components/ThemeProvider";
import { getTranslations, LANGUAGE_OPTIONS } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const { settings, updateSettings } = useTheme();
  const t = getTranslations(settings.language);

  const [username, setUsername] = useState("Admin@nexora.com");
  const [password, setPassword] = useState("Admin@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((l) => l.code === settings.language)?.nativeLabel ??
    "English";

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!username.trim() || !password.trim()) {
      setErrorMsg("Please enter both Username / Email and Password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.auth.signInWithPassword({
          email: username.trim(),
          password,
        });
        if (!error) {
          localStorage.setItem(
            "nexora_user",
            JSON.stringify({
              email: username.trim(),
              name: "Admin User",
              role: "admin",
              rememberMe,
            })
          );
          router.push("/dashboard");
          return;
        }
      }

      if (
        (username.trim().toLowerCase() === "admin@nexora.com" ||
          username.trim().toLowerCase() === "admin") &&
        password === "Admin@2026"
      ) {
        localStorage.setItem(
          "nexora_user",
          JSON.stringify({
            email: username.trim(),
            name: "Admin User",
            role: "admin",
            rememberMe,
          })
        );
        router.push("/dashboard");
        return;
      }

      setErrorMsg(
        "Invalid credentials. Use Admin@nexora.com / Admin@2026 for demo access."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0b1324] text-white flex items-center justify-center p-4 sm:p-8 lg:p-12">
      {/* Real-life Industrial Manufacturing Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      >
        <source src="/videos/factory-bg.mp4" type="video/mp4" />
        <source
          src="https://assets.mixkit.co/videos/14631/14631-720.mp4"
          type="video/mp4"
        />
      </video>

      {/* Dark industrial scrim + diagonal geometric accent overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-r from-[#071121]/85 via-[#0b192e]/70 to-[#0a1324]/55"
      >
        <div className="absolute top-[74%] left-0 right-0 h-px bg-gradient-to-r from-sky-400/50 via-sky-300/15 to-transparent" />
        <div
          className="absolute bottom-0 left-0 right-0 h-32 bg-slate-950/65"
          style={{ clipPath: "polygon(0 0, 100% 65%, 100% 100%, 0% 100%)" }}
        />
        <div
          className="absolute bottom-0 right-0 h-56 w-80 bg-gradient-to-tl from-[#0284c7] via-[#0369a1]/80 to-transparent opacity-90"
          style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
        />
      </div>

      {/* Top-Right Language Switcher */}
      <div className="absolute top-4 right-5 z-20">
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-md hover:bg-white transition cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            <span>{currentLangLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          </button>
          {langMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-white py-1 text-xs text-slate-700 shadow-lg ring-1 ring-slate-200">
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    updateSettings({ language: lang.code });
                    setLangMenuOpen(false);
                  }}
                  className={`block w-full px-3.5 py-2 text-left hover:bg-sky-50 cursor-pointer ${
                    settings.language === lang.code
                      ? "font-semibold text-sky-600 bg-sky-50/70"
                      : ""
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Split Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col lg:flex-row items-center justify-between gap-10 lg:gap-14">
        {/* Left Brand & Minimal Asset Slogan */}
        <div className="w-full lg:w-[54%] space-y-7">
          <NexoraLogo variant="dark-bg" showTagline />

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-sm">
              {t.loginTitleLeft}{" "}
              <span className="text-[#0ea5e9]">{t.loginTitleRight}</span>
            </h1>

            <p className="text-xl sm:text-2xl font-bold italic text-slate-100">
              {t.loginSlogan}
            </p>

            <p className="max-w-md text-sm sm:text-base leading-relaxed text-slate-100/95">
              {t.loginDesc}
            </p>

            <p className="pt-2 text-lg sm:text-xl font-semibold italic text-white">
              {t.loginSubheading}
            </p>
          </div>

          {/* 4 Minimal Asset Feature Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 pt-2 max-w-xl">
            <div className="flex flex-col gap-1.5">
              <Boxes className="h-5 w-5 text-white" />
              <span className="text-xs sm:text-[13px] font-medium text-slate-100">
                {t.featTracking}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <Wrench className="h-5 w-5 text-white" />
              <span className="text-xs sm:text-[13px] font-medium text-slate-100">
                {t.featMaintenance}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <BarChart3 className="h-5 w-5 text-white" />
              <span className="text-xs sm:text-[13px] font-medium text-slate-100">
                {t.featAnalytics}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <ShieldCheck className="h-5 w-5 text-white" />
              <span className="text-xs sm:text-[13px] font-medium text-slate-100">
                {t.featCompliance}
              </span>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="w-full max-w-[420px]">
          <div className="rounded-2xl bg-slate-100/92 backdrop-blur-md px-7 py-8 sm:px-9 sm:py-9 text-slate-800 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white/60">
            <div className="flex flex-col items-center text-center mb-6">
              <NexoraLogo variant="light-bg" />
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                {t.loginTitleLeft}{" "}
                <span className="text-[#0284c7]">{t.loginTitleRight}</span>
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {t.loginSubtitle}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-4">
              <fieldset className="rounded-md border border-slate-400/80 px-3 pb-2.5 pt-0.5 focus-within:border-[#0284c7] focus-within:ring-1 focus-within:ring-[#0284c7] transition bg-white/60">
                <legend className="px-1.5 text-[11px] font-medium text-slate-600">
                  {t.usernameLabel}
                </legend>
                <div className="flex items-center gap-2.5">
                  <User className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Admin@nexora.com"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
                    autoComplete="username"
                  />
                </div>
              </fieldset>

              <fieldset className="rounded-md border border-slate-400/80 px-3 pb-2.5 pt-0.5 focus-within:border-[#0284c7] focus-within:ring-1 focus-within:ring-[#0284c7] transition bg-white/60">
                <legend className="px-1.5 text-[11px] font-medium text-slate-600">
                  {t.passwordLabel}
                </legend>
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </fieldset>

              <div className="flex items-center justify-between pt-0.5 text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-400 text-[#0284c7] focus:ring-[#0284c7]"
                  />
                  <span>{t.rememberMe}</span>
                </label>

                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-medium text-[#0284c7] hover:underline cursor-pointer"
                >
                  {t.forgotPassword}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0088e8] hover:bg-[#0277cc] disabled:opacity-60 py-3 text-sm font-semibold text-white shadow-md transition cursor-pointer"
              >
                <span>{loading ? t.signingIn : t.signIn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-300" />
              <span className="text-[11px] font-medium text-slate-400">
                {t.orDivider}
              </span>
              <div className="h-px flex-1 bg-slate-300" />
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100/90 px-4 py-1 text-xs font-semibold text-emerald-700 shadow-[0_0_20px_rgba(52,211,153,0.65)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t.healthy}</span>
              </div>

              <span className="text-[11px] font-medium text-slate-400">
                v1.0.0
              </span>

              <p className="text-center text-[11px] text-slate-500">
                © 2026 NEXORA Asset One Pvt Ltd. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              {t.resetPasswordTitle}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              For enterprise plant accounts, contact your IT Plant Administrator
              or use the demo credentials{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                Admin@nexora.com
              </code>{" "}
              /{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                Admin@2026
              </code>
              .
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg bg-[#0088e8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0277cc] cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
