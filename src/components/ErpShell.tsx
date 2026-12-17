"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  LayoutGrid,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  MoreVertical,
  Palette,
  Search,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { ASSET_MODULES, getModuleDisplayName } from "@/lib/asset-modules";
import { getTranslations, LANGUAGE_OPTIONS } from "@/lib/i18n";
import { ModuleIcon } from "@/components/ModuleIcon";
import { NexoraLogo } from "@/components/NexoraLogo";
import {
  COLOR_THEMES,
  fontKeyToCss,
  useTheme,
} from "@/components/ThemeProvider";

interface ErpShellProps {
  children: React.ReactNode;
  activeModuleId?: string;
  pageKey?: "dashboard" | "profile" | "settings" | "module";
}

function getTabLabel(tabKey: string, t: ReturnType<typeof getTranslations>) {
  if (tabKey === "Profile") return t.profile;
  if (tabKey === "Settings") return t.settings;
  return t.modules[tabKey]?.name ?? getModuleDisplayName(tabKey);
}

function getTabHref(tabKey: string) {
  if (tabKey === "Profile") return "/profile";
  if (tabKey === "Settings") return "/settings";
  return `/modules/${tabKey}`;
}

export function ErpShell({
  children,
  activeModuleId,
  pageKey = activeModuleId ? "module" : "dashboard",
}: ErpShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { darkMode, toggleDarkMode, settings, updateSettings, activeTheme } =
    useTheme();
  const t = getTranslations(settings.language);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("nexora_sidebar_collapsed") === "true";
  });
  const [sidebarScrolling, setSidebarScrolling] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [paletteMenuOpen, setPaletteMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [tabMenuOpen, setTabMenuOpen] = useState(false);
  const [tabLimitWarning, setTabLimitWarning] = useState("");
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const tabWarningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const activeAlerts = useMemo(() => {
    const notif = settings.notifications;
    if (!notif?.enabled || !notif.channels?.inApp) return [];
    const lead = notif.reminderLeadDays ?? 15;
    const pool = [
      {
        id: "alt-ins",
        categoryKey: "insuranceRenewal" as const,
        priority: "High" as const,
        title: t.modules.AssetInsurance?.name ?? "Asset Insurance",
        message: `Policy POL-NIA-55190 expires in 14 days (within ${lead}-day alert window).`,
        href: "/modules/AssetInsurance",
        tone: "amber",
      },
      {
        id: "alt-apr",
        categoryKey: "approvalRequests" as const,
        priority: "Critical" as const,
        title: t.modules.AssetApproval?.name ?? "Asset Approval",
        message: "Work Order MWO-2026-077 (₹46,000) pending Plant Head sign-off.",
        href: "/modules/AssetApproval",
        tone: "rose",
      },
      {
        id: "alt-mnt",
        categoryKey: "maintenanceDue" as const,
        priority: "High" as const,
        title: t.modules.AssetMaintenance?.name ?? "Asset Maintenance",
        message: "AST-PUN-009 Overhead Crane preventive calibration scheduled.",
        href: "/modules/AssetMaintenance",
        tone: "sky",
      },
      {
        id: "alt-wrn",
        categoryKey: "warrantyExpiry" as const,
        priority: "Medium" as const,
        title: t.modules.AssetWarranty?.name ?? "Asset Warranty",
        message: `WRN-2026-002 (Thermax Boiler) expiring soon (lead threshold: ${lead}d).`,
        href: "/modules/AssetWarranty",
        tone: "amber",
      },
      {
        id: "alt-dep",
        categoryKey: "depreciationPosted" as const,
        priority: "Medium" as const,
        title: t.modules.AssetDepreciation?.name ?? "Depreciation & Amortisation",
        message: "Dec 2026 Depreciation & Amortisation batch ready for posting.",
        href: "/modules/AssetDepreciation",
        tone: "sky",
      },
    ];
    return pool.filter((item) => {
      if (dismissedAlerts.includes(item.id)) return false;
      if (!notif.categories?.[item.categoryKey]) return false;
      if (notif.minPriority === "Critical Only" && item.priority !== "Critical") {
        return false;
      }
      if (
        notif.minPriority === "High & Critical" &&
        item.priority === "Medium"
      ) {
        return false;
      }
      return true;
    });
  }, [settings.notifications, dismissedAlerts, t.modules]);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      clearInterval(id);
      document.removeEventListener("fullscreenchange", onFsChange);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      if (tabWarningTimerRef.current) clearTimeout(tabWarningTimerRef.current);
    };
  }, []);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function setCollapsedPersisted(next: boolean) {
    setSidebarCollapsed(next);
    localStorage.setItem("nexora_sidebar_collapsed", String(next));
  }

  // Restore exact sidebar scrollTop synchronously before paint (no scroll-smooth jump)
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const savedScroll = Number(sessionStorage.getItem("nexora_sidebar_scroll") || "0");
    if (savedScroll > 0) {
      el.scrollTop = savedScroll;
    }
  }, [pathname]);

  function saveSidebarScroll() {
    if (navRef.current) {
      sessionStorage.setItem(
        "nexora_sidebar_scroll",
        String(navRef.current.scrollTop)
      );
    }
  }

  function handleSidebarScroll() {
    saveSidebarScroll();
    setSidebarScrolling(true);
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      setSidebarScrolling(false);
    }, 700);
  }

  useEffect(() => {
    function syncTabs() {
      let initial: string[] = [];
      try {
        const saved = localStorage.getItem("nexora_open_tabs");
        if (saved) initial = JSON.parse(saved) as string[];
      } catch {
        initial = [];
      }

      const currentTab =
        pageKey === "profile"
          ? "Profile"
          : pageKey === "settings"
          ? "Settings"
          : activeModuleId;

      if (currentTab && !initial.includes(currentTab)) {
        const totalOpenCount = 1 + initial.length;
        if (totalOpenCount < settings.maxOpenTabs) {
          initial = [...initial, currentTab];
        }
      }
      setOpenTabs(initial);
      localStorage.setItem("nexora_open_tabs", JSON.stringify(initial));
    }

    syncTabs();
    window.addEventListener("nexora-tabs-updated", syncTabs);
    return () => window.removeEventListener("nexora-tabs-updated", syncTabs);
  }, [activeModuleId, pageKey, settings.maxOpenTabs]);

  function resolveTargetTabFromHref(href: string): string | null {
    if (!href || href.startsWith("http")) return null;
    const cleanPath = href.split("?")[0].split("#")[0];
    if (cleanPath === "/dashboard") return "Dashboard";
    if (cleanPath === "/profile") return "Profile";
    if (cleanPath === "/settings") return "Settings";
    if (cleanPath.startsWith("/modules/")) {
      return cleanPath.replace("/modules/", "").split("/")[0] || null;
    }
    return null;
  }

  function showTabLimitNotice(targetTabKey: string) {
    const label = getTabLabel(targetTabKey, t);
    setTabLimitWarning(
      `Tab limit reached (${1 + openTabs.length}/${settings.maxOpenTabs}). Close an existing tab before opening "${label}".`
    );
    if (tabWarningTimerRef.current) clearTimeout(tabWarningTimerRef.current);
    tabWarningTimerRef.current = setTimeout(() => {
      setTabLimitWarning("");
    }, 4500);
  }

  function handleGlobalLinkCapture(e: React.MouseEvent<HTMLDivElement>) {
    const anchor = (e.target as HTMLElement | null)?.closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href") ?? "";
    const targetKey = resolveTargetTabFromHref(href);
    if (!targetKey || targetKey === "Dashboard") return;

    // Allow if tab is already open
    if (openTabs.includes(targetKey)) return;

    // Block opening new tab if limit is reached — keep existing tabs untouched
    if (1 + openTabs.length >= settings.maxOpenTabs) {
      e.preventDefault();
      e.stopPropagation();
      showTabLimitNotice(targetKey);
    }
  }

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ASSET_MODULES;
    return ASSET_MODULES.filter((m) => {
      const loc = t.modules[m.id];
      return (
        m.id.toLowerCase().includes(q) ||
        getModuleDisplayName(m.id).toLowerCase().includes(q) ||
        (loc?.name ?? "").toLowerCase().includes(q) ||
        (loc?.purpose ?? m.purpose).toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, t.modules]);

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
  const activeTabKey =
    pageKey === "profile"
      ? "Profile"
      : pageKey === "settings"
      ? "Settings"
      : activeModuleId ?? "";

  function closeAllMenus() {
    setLangMenuOpen(false);
    setPaletteMenuOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
    setTabMenuOpen(false);
  }

  function handleCloseTab(tabId: string) {
    const next = openTabs.filter((tab) => tab !== tabId);
    setOpenTabs(next);
    localStorage.setItem("nexora_open_tabs", JSON.stringify(next));
    if (activeTabKey === tabId) {
      router.push("/dashboard");
    }
  }

  function handleCloseOtherTabs() {
    const next = activeTabKey ? openTabs.filter((tId) => tId === activeTabKey) : [];
    setOpenTabs(next);
    localStorage.setItem("nexora_open_tabs", JSON.stringify(next));
    setTabMenuOpen(false);
  }

  function handleCloseAllTabs() {
    setOpenTabs([]);
    localStorage.setItem("nexora_open_tabs", "[]");
    setTabMenuOpen(false);
    router.push("/dashboard");
  }

  function handleLogout() {
    localStorage.removeItem("nexora_user");
    router.push("/login");
  }

  const sidebarFontStyleObj: React.CSSProperties = {
    fontFamily: fontKeyToCss(settings.sidebarFont),
    fontWeight: settings.sidebarFontStyle.bold ? 700 : undefined,
    fontStyle: settings.sidebarFontStyle.italic ? "italic" : undefined,
    textDecoration: settings.sidebarFontStyle.underline ? "underline" : undefined,
  };

  const bodyFontStyleObj: React.CSSProperties = {
    fontFamily: fontKeyToCss(settings.bodyFont),
    fontWeight: settings.bodyFontStyle.bold ? 600 : undefined,
    fontStyle: settings.bodyFontStyle.italic ? "italic" : undefined,
    textDecoration: settings.bodyFontStyle.underline ? "underline" : undefined,
  };

  const avatarInitial =
    (settings.profile.name || "Admin User").trim().charAt(0).toUpperCase() || "A";

  return (
    <div
      style={bodyFontStyleObj}
      onClickCapture={handleGlobalLinkCapture}
      className="h-screen w-full overflow-hidden flex bg-[#f4f6f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100"
    >
      {/* Stationary Left Sidebar — separate collapse button when open; hidden logo button expands when closed */}
      <aside
        style={{
          ...sidebarFontStyleObj,
          ["--nx-scroll-glow" as string]: activeTheme.primary,
        }}
        className={`${
          sidebarCollapsed ? "w-[74px]" : "w-[252px]"
        } shrink-0 h-full flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 select-none transition-[width] duration-200`}
      >
        {/* Header: separate Collapse button when open; touch Logo to open when closed */}
        <div className="h-14 shrink-0 px-3.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setCollapsedPersisted(false)}
              title="Open sidebar"
              aria-label="Open sidebar"
              className="mx-auto flex items-center justify-center rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <NexoraLogo variant="compact" iconOnly />
            </button>
          ) : (
            <>
              <Link href="/dashboard" className="flex items-center">
                <NexoraLogo variant="compact" />
              </Link>
              <button
                type="button"
                onClick={() => setCollapsedPersisted(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        <nav
          ref={navRef}
          onScroll={handleSidebarScroll}
          className={`flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-1 sidebar-nav-scroll ${
            sidebarScrolling ? "sidebar-nav-scrolling" : ""
          }`}
        >
          <Link
            href="/dashboard"
            onClick={saveSidebarScroll}
            title={t.dashboard}
            style={
              isDashboard
                ? { background: activeTheme.background }
                : undefined
            }
            className={`group flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium ${
              isDashboard
                ? "text-white shadow-sm"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            } ${settings.sidebar3dHover ? "sidebar-3d-item" : "transition"} ${
              sidebarCollapsed ? "justify-center px-2" : ""
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0 group-hover:scale-110 transition-transform" />
            {!sidebarCollapsed && (
              <>
                <span className="flex-1">{t.dashboard}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
              </>
            )}
          </Link>

          {!sidebarCollapsed && (
            <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t.assetModules}
            </div>
          )}

          {ASSET_MODULES.map((mod) => {
            const active = activeModuleId === mod.id;
            const loc = t.modules[mod.id];
            const displayLabel = loc?.name ?? getModuleDisplayName(mod.id);
            const displayPurpose = loc?.purpose ?? mod.purpose;
            return (
              <Link
                key={mod.id}
                href={`/modules/${mod.id}`}
                onClick={saveSidebarScroll}
                title={`${displayLabel} — ${displayPurpose}`}
                style={
                  active ? { background: activeTheme.background } : undefined
                }
                className={`group flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium ${
                  active
                    ? "text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                } ${settings.sidebar3dHover ? "sidebar-3d-item" : "transition"} ${
                  sidebarCollapsed ? "justify-center px-2" : ""
                }`}
              >
                <span
                  className={`shrink-0 group-hover:scale-110 transition-transform ${
                    active
                      ? "text-white"
                      : settings.sidebarIconColors
                      ? `${mod.tintText} dark:brightness-125`
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <ModuleIcon name={mod.iconName} className="h-4 w-4" />
                </span>
                {!sidebarCollapsed && (
                  <>
                    <span className="truncate flex-1">{displayLabel}</span>
                    <ChevronRight className="h-3.5 w-3.5 opacity-45 shrink-0" />
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Clock Fixed at Left Bottom */}
        <div className="shrink-0 border-t border-slate-200 bg-slate-50/90 px-3 py-3 text-center dark:border-slate-800 dark:bg-slate-950/80">
          {!sidebarCollapsed ? (
            <>
              <div
                style={{ color: darkMode ? undefined : activeTheme.primary }}
                className="text-lg font-bold tracking-wide text-[#7a1818] dark:text-rose-400"
              >
                {formattedTime}
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {formattedDate}
              </div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                v1.0.0.2.4
              </div>
            </>
          ) : (
            <div
              style={{ color: darkMode ? undefined : activeTheme.primary }}
              className="text-[11px] font-bold text-[#7a1818] dark:text-rose-400"
            >
              {formattedTime.replace(/:\d{2}\s/, " ")}
            </div>
          )}
        </div>
      </aside>

      {/* Right Main Shell */}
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
                  placeholder={t.searchPlaceholder}
                  className="w-full bg-transparent outline-none placeholder-slate-400 dark:placeholder-slate-500"
                />
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </div>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  {filteredModules.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-400">
                      {t.noMatchingTables}
                    </div>
                  ) : (
                    filteredModules.map((mod) => {
                      const loc = t.modules[mod.id];
                      return (
                        <Link
                          key={mod.id}
                          href={`/modules/${mod.id}`}
                          className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-md ${mod.tintBg} ${mod.tintText}`}
                            >
                              <ModuleIcon
                                name={mod.iconName}
                                className="h-3.5 w-3.5"
                              />
                            </span>
                            <div>
                              <div className="font-semibold text-slate-800 dark:text-slate-100">
                                {loc?.name ?? getModuleDisplayName(mod.id)}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {loc?.purpose ?? mod.purpose}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {t.groups[mod.group] ?? mod.group}
                          </span>
                        </Link>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {settings.masterQuickLink && (
              <div className="hidden xl:flex items-center gap-1">
                {["AssetMaster", "AssetLocation", "AssetCategory"].map((m) => (
                  <Link
                    key={m}
                    href={`/modules/${m}`}
                    title={t.modules[m]?.name ?? getModuleDisplayName(m)}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {m.replace("Asset", "")}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/settings#company"
              title="Edit Company Details in Settings"
              className="hidden md:flex items-center gap-2 border-r border-slate-200 dark:border-slate-700 pr-4 hover:opacity-80 transition"
            >
              <Building2 className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">
                  {t.currentCompany} ({settings.company.companyCode})
                </div>
                <div className="text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100">
                  {settings.company.companyName || "NEXORA ASSET ONE PVT LTD"}
                </div>
              </div>
            </Link>

            {/* 1. Globe Language Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !langMenuOpen;
                  closeAllMenus();
                  setLangMenuOpen(next);
                }}
                title={t.languageHeading}
                aria-label="Language selector"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Globe className="h-4 w-4" />
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-40 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-50 dark:border-slate-700 dark:bg-slate-900">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const selected = settings.language === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          updateSettings({ language: opt.code });
                          setLangMenuOpen(false);
                        }}
                        style={
                          selected
                            ? { backgroundColor: activeTheme.softBg }
                            : undefined
                        }
                        className={`block w-full px-4 py-2 text-left text-sm transition cursor-pointer ${
                          selected
                            ? "font-semibold text-slate-900 dark:text-white"
                            : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        {opt.nativeLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Palette Theme Color Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !paletteMenuOpen;
                  closeAllMenus();
                  setPaletteMenuOpen(next);
                }}
                title={t.themeHeading}
                aria-label="Theme color selector"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Palette className="h-4 w-4" />
              </button>

              {paletteMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-50 dark:border-slate-700 dark:bg-slate-900">
                  {COLOR_THEMES.map((theme) => {
                    const selected = settings.colorThemeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          updateSettings({ colorThemeId: theme.id });
                          setPaletteMenuOpen(false);
                        }}
                        style={
                          selected ? { backgroundColor: theme.softBg } : undefined
                        }
                        className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition cursor-pointer ${
                          selected
                            ? "font-semibold text-slate-900 dark:text-white"
                            : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full shrink-0 border border-black/10"
                          style={{ background: theme.swatchBg }}
                        />
                        <span>{theme.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? t.lightMode : t.darkMode}
              aria-label={darkMode ? t.lightMode : t.darkMode}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-amber-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* 4. Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  closeAllMenus();
                  setNotifOpen(next);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {activeAlerts.length > 0 && (
                  <span
                    style={{ background: activeTheme.primary }}
                    className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                  >
                    {activeAlerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl z-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div>
                      <div className="text-xs font-bold">{t.assetAlerts}</div>
                      <div className="text-[10px] text-slate-400">
                        {settings.notifications.digestFrequency} •{" "}
                        {settings.notifications.reminderLeadDays}d lead window
                      </div>
                    </div>
                    {activeAlerts.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDismissedAlerts(activeAlerts.map((a) => a.id))
                        }
                        className="text-[10px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {!settings.notifications.enabled ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                      Notifications are paused in Settings.
                    </div>
                  ) : activeAlerts.length === 0 ? (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 flex items-center justify-between">
                      <span>All caught up! No pending alerts.</span>
                      {dismissedAlerts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDismissedAlerts([])}
                          className="underline font-semibold cursor-pointer"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 text-[11px] max-h-64 overflow-y-auto">
                      {activeAlerts.map((a) => (
                        <Link
                          key={a.id}
                          href={a.href}
                          onClick={() => setNotifOpen(false)}
                          className={`block rounded-lg p-2.5 transition hover:opacity-90 ${
                            a.tone === "rose"
                              ? "bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                              : a.tone === "sky"
                              ? "bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200"
                              : "bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <strong>{a.title}</strong>
                            <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-white/70 dark:bg-black/30">
                              {a.priority}
                            </span>
                          </div>
                          <p className="mt-0.5 opacity-90">{a.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 truncate max-w-[140px]">
                      To: {settings.notifications.alertRecipientEmail}
                    </span>
                    <Link
                      href="/settings#notifications"
                      onClick={() => setNotifOpen(false)}
                      style={{ color: activeTheme.primary }}
                      className="font-semibold hover:underline"
                    >
                      Notification Settings →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Full Screen Toggle (between Notification & Settings) */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
              aria-label={isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* 6. Direct Settings Shortcut */}
            <Link
              href="/settings"
              title={t.settings}
              aria-label={t.settings}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" />
            </Link>

            {/* 5. Admin User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !userMenuOpen;
                  closeAllMenus();
                  setUserMenuOpen(next);
                }}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {settings.profile.avatarDataUrl ? (
                  <img
                    src={settings.profile.avatarDataUrl}
                    alt={settings.profile.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div
                    style={{ background: activeTheme.background }}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                  >
                    {avatarInitial}
                  </div>
                )}
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold">
                    {settings.profile.name}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {settings.profile.role}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-50 text-slate-800 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {settings.profile.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {settings.profile.email}
                    </div>
                  </div>

                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <span>{t.profile}</span>
                  </Link>

                  <Link
                    href="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <span>{t.settings}</span>
                  </Link>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.logout}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Tab Strip with 3-Dot Tab Options Menu matching uploaded screenshot */}
        <div className="shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pt-1.5">
              <Link
                href="/dashboard"
                style={
                  isDashboard
                    ? {
                        borderBottomColor: activeTheme.primary,
                        color: darkMode ? undefined : activeTheme.primary,
                      }
                    : undefined
                }
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                  isDashboard
                    ? "dark:text-rose-300"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                {t.dashboard}
              </Link>
              {openTabs.map((tabId) => {
                const isTabActive = activeTabKey === tabId;
                return (
                  <div
                    key={tabId}
                    style={
                      isTabActive
                        ? {
                            borderBottomColor: activeTheme.primary,
                            color: darkMode ? undefined : activeTheme.primary,
                          }
                        : undefined
                    }
                    className={`group flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition ${
                      isTabActive
                        ? "font-semibold dark:text-rose-300"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    <Link href={getTabHref(tabId)}>
                      {getTabLabel(tabId, t)}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCloseTab(tabId)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={`Close ${getTabLabel(tabId, t)} tab`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* 3-Dot Tab Actions Menu matching uploaded image */}
            <div className="relative py-1">
              <button
                type="button"
                onClick={() => {
                  const next = !tabMenuOpen;
                  closeAllMenus();
                  setTabMenuOpen(next);
                }}
                aria-label="Tab options"
                style={
                  tabMenuOpen
                    ? {
                        borderColor: activeTheme.primary,
                        color: activeTheme.primary,
                      }
                    : undefined
                }
                className={`flex h-7 w-7 items-center justify-center rounded-md border transition cursor-pointer ${
                  tabMenuOpen
                    ? "bg-white dark:bg-slate-800"
                    : "border-transparent text-slate-400 hover:border-slate-200 hover:text-slate-700 dark:hover:border-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {tabMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-50 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={handleCloseOtherTabs}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5 text-red-500" />
                    <span>{t.closeOtherTabs}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseAllTabs}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5 text-red-500" />
                    <span>{t.closeAllTabs}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Limit Reached Warning Banner */}
        {tabLimitWarning && (
          <div
            role="alert"
            className="shrink-0 flex items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 sm:px-6 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{tabLimitWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setTabLimitWarning("")}
              className="rounded p-0.5 hover:bg-amber-200/70 dark:hover:bg-amber-900 cursor-pointer"
              aria-label="Dismiss warning"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Independently Scrollable Right Content Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="px-4 sm:px-6 pt-3 pb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              href="/dashboard"
              className="hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
            >
              <Home className="h-3.5 w-3.5" />
              <span>{t.dashboard}</span>
            </Link>

            {pageKey === "settings" && (
              <>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {t.settings}
                </span>
              </>
            )}

            {pageKey === "profile" && (
              <>
                <ChevronRight className="h-3 w-3" />
                <Link
                  href="/settings"
                  className="hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {t.settings}
                </Link>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {t.profile}
                </span>
              </>
            )}

            {pageKey === "module" && activeModuleId && (
              <>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {t.modules[activeModuleId]?.name ??
                    getModuleDisplayName(activeModuleId)}
                </span>
              </>
            )}
          </div>

          <main className="px-4 sm:px-6 py-4">{children}</main>
        </div>
      </div>

      {/* Floating Assistant Button */}
      <button
        type="button"
        onClick={() => setAssistantOpen((v) => !v)}
        aria-label="Asset Assistant"
        style={{ background: activeTheme.background }}
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full text-white shadow-xl hover:opacity-90 transition cursor-pointer"
      >
        <MessageSquare className="h-5 w-5" />
      </button>

      {assistantOpen && (
        <div className="fixed bottom-20 right-5 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span
              style={{ color: darkMode ? undefined : activeTheme.primary }}
              className="text-xs font-bold dark:text-rose-400"
            >
              {t.assistantTitle}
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
            {t.assistantBody}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["AssetMaster", "AssetDepreciation", "AssetApproval"].map((id) => (
              <Link
                key={id}
                href={`/modules/${id}`}
                onClick={() => setAssistantOpen(false)}
                className="rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-[#7a1818] hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {t.modules[id]?.name ?? getModuleDisplayName(id)}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
