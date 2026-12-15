"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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
import { ASSET_MODULES } from "@/lib/asset-modules";
import { ModuleIcon } from "@/components/ModuleIcon";
import { NexoraLogo } from "@/components/NexoraLogo";

interface ErpShellProps {
  children: React.ReactNode;
  activeModuleId?: string;
}

export function ErpShell({ children, activeModuleId }: ErpShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Live sidebar clock matching Screenshot 2
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Track opened document tabs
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
    <div
      className={`min-h-screen flex ${
        darkMode ? "bg-slate-900 text-slate-100" : "bg-[#f4f6f9] text-slate-800"
      }`}
    >
      {/* Left Sidebar */}
      <aside
        className={`relative flex flex-col border-r transition-all duration-200 shrink-0 ${
          collapsed ? "w-[74px]" : "w-[244px]"
        } ${
          darkMode
            ? "bg-slate-950 border-slate-800"
            : "bg-white border-slate-200"
        }`}
      >
        {/* Sidebar Top Brand & Collapse Toggle */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100">
          {!collapsed ? (
            <Link href="/dashboard" className="flex items-center">
              <NexoraLogo
                variant={darkMode ? "dark-bg" : "compact"}
              />
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="mx-auto text-sm font-extrabold text-orange-500"
            >
              NX
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50 cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition ${
              isDashboard
                ? "bg-[#7a1818] text-white shadow-sm"
                : darkMode
                ? "text-slate-300 hover:bg-slate-800"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Dashboard</span>}
          </Link>

          {!collapsed && (
            <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Document Pages (16)
            </div>
          )}

          {ASSET_MODULES.map((mod) => {
            const active = activeModuleId === mod.id;
            return (
              <Link
                key={mod.id}
                href={`/modules/${mod.id}`}
                title={`${mod.id} — ${mod.purpose}`}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition ${
                  active
                    ? "bg-[#7a1818] text-white shadow-sm"
                    : darkMode
                    ? "text-slate-300 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span
                  className={`shrink-0 ${
                    active ? "text-white" : mod.tintText
                  }`}
                >
                  <ModuleIcon name={mod.iconName} className="h-4 w-4" />
                </span>
                {!collapsed && (
                  <span className="truncate">{mod.id}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Live Clock matching Screenshot 2 */}
        <div
          className={`border-t px-3 py-3 text-center ${
            darkMode ? "border-slate-800" : "border-slate-200 bg-slate-50/70"
          }`}
        >
          {!collapsed ? (
            <>
              <div className="text-lg font-bold tracking-wide text-[#7a1818]">
                {formattedTime}
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                {formattedDate}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                v1.0.0.2.4
              </div>
            </>
          ) : (
            <div className="text-[10px] font-bold text-[#7a1818]">v1.0</div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header
          className={`h-14 border-b px-4 sm:px-6 flex items-center justify-between gap-4 ${
            darkMode
              ? "bg-slate-950 border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          {/* Left: Plant icon + Search menus */}
          <div className="flex items-center gap-3 flex-1 max-w-md relative">
            <Building2 className="h-5 w-5 text-slate-500 shrink-0 hidden sm:block" />
            <div className="relative flex-1">
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                  darkMode
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-slate-50/80 border-slate-200 text-slate-700"
                }`}
              >
                <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menus, tables, features..."
                  className="w-full bg-transparent outline-none placeholder-slate-400"
                />
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </div>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl text-slate-800">
                  {filteredModules.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-400">
                      No matching asset tables
                    </div>
                  ) : (
                    filteredModules.map((mod) => (
                      <Link
                        key={mod.id}
                        href={`/modules/${mod.id}`}
                        className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-md ${mod.tintBg} ${mod.tintText}`}
                          >
                            <ModuleIcon name={mod.iconName} className="h-3.5 w-3.5" />
                          </span>
                          <div>
                            <div className="font-semibold text-slate-800">
                              {mod.id}
                            </div>
                            <div className="text-[11px] text-slate-500">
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

          {/* Right: Current Company + Icons + Admin User */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden md:flex items-center gap-2 border-r border-slate-200 pr-4">
              <Building2 className="h-4 w-4 text-slate-500" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">
                  Current Company
                </div>
                <div className="text-xs font-bold tracking-wide">
                  TECHCONZ NEXORA PVT LTD
                </div>
              </div>
            </div>

            <button
              type="button"
              title="Region: India (INR ₹)"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <Globe className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Enterprise Theme: Nexora Maroon"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <Palette className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              title="Toggle Dark Mode"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#7a1818]" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-40 text-slate-800">
                  <div className="text-xs font-bold text-slate-900 mb-2">
                    Asset Alerts
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-lg bg-amber-50 p-2 text-amber-900">
                      <strong>AssetInsurance:</strong> Policy POL-NIA-55190 due
                      for renewal on 31 Dec 2026.
                    </div>
                    <div className="rounded-lg bg-rose-50 p-2 text-rose-900">
                      <strong>AssetApproval:</strong> Work Order MWO-2026-077
                      (₹46,000) pending Plant Head sign-off.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-slate-100/70 transition cursor-pointer"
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
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-40 text-slate-800 text-xs">
                  <div className="px-3 py-1.5 border-b border-slate-100 text-[11px] text-slate-500">
                    Signed in as Admin@nexora.com
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Tab Strip & Breadcrumb */}
        <div
          className={`border-b px-4 sm:px-6 ${
            darkMode
              ? "bg-slate-900 border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pt-1.5">
              <Link
                href="/dashboard"
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                  isDashboard
                    ? "border-[#7a1818] text-[#7a1818]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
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
                        ? "border-[#7a1818] text-[#7a1818] font-semibold"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Link href={`/modules/${tabId}`}>{tabId}</Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenTabs((prev) => prev.filter((t) => t !== tabId));
                        if (isTabActive) router.push("/dashboard");
                      }}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                      aria-label={`Close ${tabId} tab`}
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
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="px-4 sm:px-6 pt-3 pb-1 flex items-center gap-2 text-xs text-slate-500">
          <Link href="/dashboard" className="hover:text-slate-800 flex items-center gap-1">
            <Home className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>
          {activeModuleId && (
            <>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                {activeModuleId}
              </span>
            </>
          )}
        </div>

        {/* Main Scrollable Page Body */}
        <main className="flex-1 px-4 sm:px-6 py-4">{children}</main>
      </div>

      {/* Floating Maroon Quick Assistant Button matching Screenshot 2 */}
      <button
        type="button"
        onClick={() => setAssistantOpen((v) => !v)}
        aria-label="Asset Assistant"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#7a1818] text-white shadow-xl hover:bg-[#631212] transition cursor-pointer"
      >
        <MessageSquare className="h-5 w-5" />
      </button>

      {assistantOpen && (
        <div className="fixed bottom-20 right-5 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl text-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#7a1818]">
              Nexora Asset Assistant
            </span>
            <button
              type="button"
              onClick={() => setAssistantOpen(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Jump directly to any of the 16 Asset Management tables using the
            dashboard tiles, left sidebar, or top search bar. All INR values
            follow Indian Companies Act &amp; IT Act formatting.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["AssetMaster", "AssetDepreciation", "AssetApproval"].map((id) => (
              <Link
                key={id}
                href={`/modules/${id}`}
                onClick={() => setAssistantOpen(false)}
                className="rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-[#7a1818] hover:bg-rose-100"
              >
                {id}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
