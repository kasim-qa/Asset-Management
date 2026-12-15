"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  Globe,
  Home,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { ASSET_MODULES, getModuleDisplayName } from "@/lib/asset-modules";
import { ModuleIcon } from "@/components/ModuleIcon";
import { NexoraLogo } from "@/components/NexoraLogo";
import { useTheme } from "@/components/ThemeProvider";

interface ErpShellProps {
  children: React.ReactNode;
  activeModuleId?: string;
}

export function ErpShell({ children, activeModuleId }: ErpShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeModuleId) {
      setOpenTabs((prev) => {
        if (prev.includes(activeModuleId)) return prev;
        return [...prev.slice(-6), activeModuleId];
      });
    }
  }, [activeModuleId]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ASSET_MODULES;
    return ASSET_MODULES.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        getModuleDisplayName(m.id).toLowerCase().includes(q) ||
        m.purpose.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const formattedTime = now
    ? now.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "02:15:35 PM";

  const formattedDate = now
    ? now.toLocaleDateString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "Tue, Dec 15";

  const isDashboard = pathname === "/dashboard";

  function handleLogout() {
    localStorage.removeItem("nexora_user");
    router.push("/login");
  }

  return (
    <div className="h-screen w-full overflow-hidden flex bg-[#f4f6f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* Stationary Left Sidebar — stays locked on the left, clock fixed at bottom-left */}
      <aside className="w-[252px] shrink-0 h-full flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 select-none">
        {/* Top Brand Header */}
        <div className="h-14 shrink-0 px-4 flex items-center border-b border-slate-100 dark:border-slate-800">
          <Link href="/dashboard" className="flex items-center">
            <NexoraLogo variant="compact" />
          </Link>
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition ${
              isDashboard
                ? "bg-[#7a1818] text-white shadow-sm"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span>Dashboard</span>
          </Link>

          <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Asset Modules (16)
          </div>

          {ASSET_MODULES.map((mod) => {
            const active = activeModuleId === mod.id;
            const displayLabel = getModuleDisplayName(mod.id);
            return (
              <Link
                key={mod.id}
                href={`/modules/${mod.id}`}
                title={`${displayLabel} — ${mod.purpose}`}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition ${
                  active
                    ? "bg-[#7a1818] text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <span
                  className={`shrink-0 ${
                    active
                      ? "text-white"
                      : `${mod.tintText} dark:brightness-125`
                  }`}
                >
                  <ModuleIcon name={mod.iconName} className="h-4 w-4" />
                </span>
                <span className="truncate">{displayLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* Clock Fixed at Left Bottom */}
        <div className="shrink-0 border-t border-slate-200 bg-slate-50/90 px-3 py-3 text-center dark:border-slate-800 dark:bg-slate-950/80">
          <div className="text-lg font-bold tracking-wide text-[#7a1818] dark:text-rose-400">
            {formattedTime}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {formattedDate}
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
            v1.0.0.2.4
          </div>
        </div>
      </aside>

      {/* Right Main Shell (scrolls independently without moving left sidebar) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Utility Header */}
        <header className="h-14 shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 flex-1 max-w-md relative">
            <Building2 className="h-5 w-5 text-slate-500 dark:text-slate-400 shrink-0 hidden sm:block" />
            <div className="relative flex-1">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menus, tables, features..."
                  className="w-full bg-transparent outline-none placeholder-slate-400 dark:placeholder-slate-500"
                />
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </div>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  {filteredModules.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-400">
                      No matching asset tables
                    </div>
                  ) : (
                    filteredModules.map((mod) => (
                      <Link
                        key={mod.id}
                        href={`/modules/${mod.id}`}
                        className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-md ${mod.tintBg} ${mod.tintText}`}
                          >
                            <ModuleIcon name={mod.iconName} className="h-3.5 w-3.5" />
                          </span>
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-100">
                              {getModuleDisplayName(mod.id)}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {mod.purpose}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {mod.group}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden md:flex items-center gap-2 border-r border-slate-200 dark:border-slate-700 pr-4">
              <Building2 className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">
                  Current Company
                </div>
                <div className="text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100">
                  NEXORA ENTERPRISES PVT LTD
                </div>
              </div>
            </div>

            <button
              type="button"
              title="Region: India (INR ₹)"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Globe className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Enterprise Theme: Nexora Maroon"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Palette className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-amber-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#7a1818]" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-40 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <div className="text-xs font-bold mb-2">Asset Alerts</div>
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-lg bg-amber-50 p-2 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                      <strong>Asset Insurance:</strong> Policy POL-NIA-55190 due
                      for renewal on 31 Dec 2026.
                    </div>
                    <div className="rounded-lg bg-rose-50 p-2 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
                      <strong>Asset Approval:</strong> Work Order MWO-2026-077
                      (₹46,000) pending Plant Head sign-off.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7a1818] text-xs font-bold text-white">
                  A
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold">Admin User</div>
                  <div className="text-[11px] text-slate-400">admin</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-40 text-slate-800 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    Signed in as Admin@nexora.com
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Tab Strip */}
        <div className="shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pt-1.5">
              <Link
                href="/dashboard"
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                  isDashboard
                    ? "border-[#7a1818] text-[#7a1818] dark:border-rose-400 dark:text-rose-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                Dashboard
              </Link>
              {openTabs.map((tabId) => {
                const isTabActive = activeModuleId === tabId;
                return (
                  <div
                    key={tabId}
                    className={`group flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition ${
                      isTabActive
                        ? "border-[#7a1818] text-[#7a1818] font-semibold dark:border-rose-400 dark:text-rose-400"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    <Link href={`/modules/${tabId}`}>
                      {getModuleDisplayName(tabId)}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenTabs((prev) => prev.filter((t) => t !== tabId));
                        if (isTabActive) router.push("/dashboard");
                      }}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={`Close ${getModuleDisplayName(tabId)} tab`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {openTabs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setOpenTabs([]);
                  router.push("/dashboard");
                }}
                title="Close all module tabs"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Independently Scrollable Right Content Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="px-4 sm:px-6 pt-3 pb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              href="/dashboard"
              className="hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
            {activeModuleId && (
              <>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {getModuleDisplayName(activeModuleId)}
                </span>
              </>
            )}
          </div>

          <main className="px-4 sm:px-6 py-4">{children}</main>
        </div>
      </div>

      {/* Floating Maroon Quick Assistant Button */}
      <button
        type="button"
        onClick={() => setAssistantOpen((v) => !v)}
        aria-label="Asset Assistant"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#7a1818] text-white shadow-xl hover:bg-[#631212] transition cursor-pointer"
      >
        <MessageSquare className="h-5 w-5" />
      </button>

      {assistantOpen && (
        <div className="fixed bottom-20 right-5 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#7a1818] dark:text-rose-400">
              NEXORA Enterprises Assistant
            </span>
            <button
              type="button"
              onClick={() => setAssistantOpen(false)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Jump directly to any of the 16 Asset Management modules using the
            dashboard tiles, left sidebar, or top search bar.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["AssetMaster", "AssetDepreciation", "AssetApproval"].map((id) => (
              <Link
                key={id}
                href={`/modules/${id}`}
                onClick={() => setAssistantOpen(false)}
                className="rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-[#7a1818] hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {getModuleDisplayName(id)}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
