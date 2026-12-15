"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2 } from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { getTranslations } from "@/lib/i18n";

export default function ProfilePage() {
  const router = useRouter();
  const { settings, updateProfile, activeTheme } = useTheme();
  const t = getTranslations(settings.language);
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"profile" | "security">("profile");
  const [name, setName] = useState(settings.profile.name);
  const [email, setEmail] = useState(settings.profile.email);
  const [avatarPreview, setAvatarPreview] = useState(
    settings.profile.avatarDataUrl
  );
  const [savedNotice, setSavedNotice] = useState("");

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [secMsg, setSecMsg] = useState("");

  const avatarInitial = (name || "A").trim().charAt(0).toUpperCase() || "A";

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      avatarDataUrl: avatarPreview,
    });
    setSavedNotice("Profile updated successfully.");
    setTimeout(() => setSavedNotice(""), 3000);
  }

  function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPwd || !newPwd) {
      setSecMsg("Please fill in your current and new password.");
      return;
    }
    if (newPwd !== confirmPwd) {
      setSecMsg("New password and confirmation do not match.");
      return;
    }
    setSecMsg("Password updated for this session.");
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
  }

  return (
    <ErpShell pageKey="profile">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
        {t.profile}
      </h1>

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center gap-6 border-b border-slate-200 px-6 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab("profile")}
            style={
              tab === "profile"
                ? {
                    borderBottomColor: activeTheme.primary,
                    color: activeTheme.primary,
                  }
                : undefined
            }
            className={`py-3.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
              tab === "profile"
                ? ""
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            {t.profile}
          </button>
          <button
            type="button"
            onClick={() => setTab("security")}
            style={
              tab === "security"
                ? {
                    borderBottomColor: activeTheme.primary,
                    color: activeTheme.primary,
                  }
                : undefined
            }
            className={`py-3.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
              tab === "security"
                ? ""
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            {t.security}
          </button>
        </div>

        {tab === "profile" ? (
          <form onSubmit={handleSaveProfile} className="p-6 max-w-xl space-y-5">
            <div className="relative inline-block">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={name}
                  className="h-20 w-20 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div
                  style={{ background: activeTheme.background }}
                  className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-white"
                >
                  {avatarInitial}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Upload profile photo"
                className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{savedNotice}</span>
              </div>
            )}

            <fieldset className="rounded-md border border-slate-300 px-3 pb-2.5 pt-0.5 focus-within:border-slate-600 dark:border-slate-700">
              <legend className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.nameLabel}
              </legend>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 outline-none dark:text-slate-100"
              />
            </fieldset>

            <fieldset className="rounded-md border border-slate-300 px-3 pb-2.5 pt-0.5 focus-within:border-slate-600 dark:border-slate-700">
              <legend className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.emailLabel}
              </legend>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 outline-none dark:text-slate-100"
              />
            </fieldset>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                style={{ background: activeTheme.background }}
                className="rounded-md px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
              >
                {t.saveLabel}
              </button>
              <button
                type="button"
                onClick={() => router.push("/settings")}
                className="rounded-md border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {t.cancelLabel}
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleUpdatePassword}
            className="p-6 max-w-xl space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-800 dark:text-white">
              {t.changePassword}
            </h2>

            {secMsg && (
              <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                {secMsg}
              </div>
            )}

            <fieldset className="rounded-md border border-slate-300 px-3 pb-2.5 pt-0.5 dark:border-slate-700">
              <legend className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.currentPassword}
              </legend>
              <input
                type="password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="w-full bg-transparent text-sm outline-none dark:text-slate-100"
              />
            </fieldset>

            <fieldset className="rounded-md border border-slate-300 px-3 pb-2.5 pt-0.5 dark:border-slate-700">
              <legend className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.newPassword}
              </legend>
              <input
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="w-full bg-transparent text-sm outline-none dark:text-slate-100"
              />
            </fieldset>

            <fieldset className="rounded-md border border-slate-300 px-3 pb-2.5 pt-0.5 dark:border-slate-700">
              <legend className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.confirmPassword}
              </legend>
              <input
                type="password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="w-full bg-transparent text-sm outline-none dark:text-slate-100"
              />
            </fieldset>

            <button
              type="submit"
              style={{ background: activeTheme.background }}
              className="rounded-md px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              {t.updatePassword}
            </button>
          </form>
        )}
      </div>
    </ErpShell>
  );
}
