"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  Download,
  Layers,
  Plus,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { ModuleIcon } from "@/components/ModuleIcon";
import { useTheme } from "@/components/ThemeProvider";
import { getTranslations } from "@/lib/i18n";
import {
  ASSET_MODULES,
  formatINR,
  getModuleDisplayName,
  type ModuleGroup,
} from "@/lib/asset-modules";

interface MetricEntry {
  count: number;
  totalAmount: number;
}

const GROUPS: ("All" | ModuleGroup)[] = [
  "All",
  "Core Registry",
  "Lifecycle & Finance",
  "Maintenance & Audit",
  "Compliance & Governance",
];

const GROUP_ORDER: ModuleGroup[] = [
  "Core Registry",
  "Lifecycle & Finance",
  "Maintenance & Audit",
  "Compliance & Governance",
];

const MONTHLY_CAPITALIZATION_LAKHS = [
  { month: "Apr", value: 48.5 },
  { month: "May", value: 12.0 },
  { month: "Jun", value: 28.4 },
  { month: "Jul", value: 8.5 },
  { month: "Aug", value: 19.2 },
  { month: "Sep", value: 15.0 },
  { month: "Oct", value: 22.8 },
  { month: "Nov", value: 11.4 },
  { month: "Dec", value: 34.5 },
];

const MONTHLY_MAINTENANCE_LAKHS = [
  { month: "Apr", value: 1.2 },
  { month: "May", value: 1.8 },
  { month: "Jun", value: 0.9 },
  { month: "Jul", value: 2.1 },
  { month: "Aug", value: 1.4 },
  { month: "Sep", value: 1.6 },
  { month: "Oct", value: 2.5 },
  { month: "Nov", value: 1.9 },
  { month: "Dec", value: 1.1 },
];

const MONTHLY_HIGHLIGHTS: Record<
  string,
  { focusPlant: string; keyActivity: string; workOrders: number; acquisitions: number }
> = {
  Apr: {
    focusPlant: "LOC-PUN-01 (Pune Chakan Unit I)",
    keyActivity: "BFW BMV-60+ CNC Capitalization & Siemens NX PLM Licensing",
    workOrders: 3,
    acquisitions: 2,
  },
  May: {
    focusPlant: "LOC-CHN-01 (Chennai Sriperumbudur)",
    keyActivity: "Electrical Substation Prep & DG Standby Overhaul",
    workOrders: 4,
    acquisitions: 1,
  },
  Jun: {
    focusPlant: "LOC-CHN-01 (Chennai Sriperumbudur)",
    keyActivity: "Kirloskar 500 kVA DG Set Commissioning & CPCB-IV+ Audit",
    workOrders: 2,
    acquisitions: 1,
  },
  Jul: {
    focusPlant: "LOC-BLR-01 (Bengaluru Peenya)",
    keyActivity: "Monsoon Waterproofing, Conveyor Calibration & Preventive AMC",
    workOrders: 5,
    acquisitions: 1,
  },
  Aug: {
    focusPlant: "LOC-PUN-01 (Pune Chakan Unit I)",
    keyActivity: "Godrej 5-Ton EOT Crane Bay Transfer & Structural Inspection",
    workOrders: 3,
    acquisitions: 1,
  },
  Sep: {
    focusPlant: "LOC-PUN-01 (Pune Chakan Unit I)",
    keyActivity: "CNC Spindle Precision Calibration & Q2 Physical Verification",
    workOrders: 3,
    acquisitions: 1,
  },
  Oct: {
    focusPlant: "LOC-BLR-01 (Bengaluru Peenya)",
    keyActivity: "Pre-Festive Plant Maintenance Overhaul & Utility Safety Checks",
    workOrders: 6,
    acquisitions: 2,
  },
  Nov: {
    focusPlant: "LOC-BLR-01 (Bengaluru Peenya)",
    keyActivity: "Thermax Steam Boiler Transfer Prep & Annual Calibration",
    workOrders: 4,
    acquisitions: 1,
  },
  Dec: {
    focusPlant: "All 3 Plants (Chakan • Chennai • Peenya)",
    keyActivity: "Q3 Asset Verification Cycle, Insurance Renewals & Year-End CapEx",
    workOrders: 2,
    acquisitions: 2,
  },
};

export default function DashboardPage() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);
  const [selectedGroup, setSelectedGroup] = useState<"All" | ModuleGroup>("All");
  const [tileFilter, setTileFilter] = useState("");
  const [compactTiles, setCompactTiles] = useState(false);
  const [metrics, setMetrics] = useState<Record<string, MetricEntry> | null>(null);
  const [fyFilter, setFyFilter] = useState("FY 2026-27");
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((data) => {
        if (data?.metrics) setMetrics(data.metrics);
      })
      .catch(() => {});
  }, []);

  const visibleGroups = useMemo(() => {
    if (selectedGroup === "All") return GROUP_ORDER;
    return [selectedGroup];
  }, [selectedGroup]);

  const tileQuery = tileFilter.trim().toLowerCase();

  const totalBookValue = metrics?.AssetMaster?.totalAmount ?? 12486500;
  const totalAssets = metrics?.AssetMaster?.count ?? 5;
  const totalLocations = metrics?.AssetLocation?.count ?? 3;
  const totalWorkOrders = metrics?.MaintenanceWorkOrder?.count ?? 2;
  const totalApprovals = metrics?.AssetApproval?.count ?? 2;
  const totalInsured = metrics?.AssetInsurance?.totalAmount ?? 8000000;
  const totalDepAmort = metrics?.AssetDepreciation?.totalAmount ?? 131300;
  const totalEmployees = metrics?.EmployeeMaster?.count ?? 6;

  return (
    <ErpShell>
      {/* SAP Fiori Launchpad Hero Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] mb-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.dashboard} — {settings.company.companyName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Welcome back, <strong>{settings.profile.name}</strong> • FY{" "}
              {settings.company.fiscalYearStart} • GSTIN{" "}
              <span className="font-mono">{settings.company.gstin}</span>
            </p>
          </div>

          {/* Fiori Quick Action Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/modules/AssetMaster"
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.modules.AssetMaster?.name ?? "Asset Master"}</span>
            </Link>
            <Link
              href="/modules/EmployeeMaster"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                {t.modules.EmployeeMaster?.name ?? "Employee Master"}
              </span>
            </Link>
            <Link
              href="/modules/AssetDepreciation"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Dep. &amp; Amortisation</span>
            </Link>
            <Link
              href="/modules/AssetApproval"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Inbox ({totalApprovals})</span>
            </Link>
          </div>
        </div>

        {/* SAP Fiori Executive KPI Strip */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.netBookValue}
            </div>
            <div
              style={{ color: activeTheme.primary }}
              className="mt-1 text-base font-extrabold dark:text-rose-400"
            >
              {formatINR(totalBookValue)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.registeredAssets}
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
              {totalAssets} Assets • {totalLocations} Plants
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.insuredCoverage}
            </div>
            <div className="mt-1 text-base font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatINR(totalInsured)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dep. &amp; Amort. Posted
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <TrendingDown className="h-4 w-4 text-orange-500" />
              <span>{formatINR(totalDepAmort)}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Custodians &amp; Work Orders
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
              {totalEmployees} Staff • {totalWorkOrders} WO
            </div>
          </div>
        </div>
      </div>

      {/* SAP Fiori Spaces Navigation Bar + Instant Tile Filter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1 overflow-x-auto">
          {GROUPS.map((grp) => {
            const active = selectedGroup === grp;
            const grpCount =
              grp === "All"
                ? ASSET_MODULES.length
                : ASSET_MODULES.filter((m) => m.group === grp).length;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedGroup(grp)}
                style={
                  active
                    ? {
                        borderBottomColor: activeTheme.primary,
                        color: activeTheme.primary,
                      }
                    : undefined
                }
                className={`whitespace-nowrap px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  active
                    ? "dark:text-rose-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                {grp === "All" ? t.allModules : t.groups[grp] ?? grp}{" "}
                <span className="ml-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {grpCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative w-52">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={tileFilter}
              onChange={(e) => setTileFilter(e.target.value)}
              placeholder="Filter launchpad tiles..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={() => setCompactTiles((v) => !v)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {compactTiles ? "Comfort" : "Compact"}
          </button>
        </div>
      </div>

      {/* Separated SAP Fiori Launchpad Spaces & App Tiles */}
      <div className="space-y-6">
        {visibleGroups.map((groupName) => {
          const groupModules = ASSET_MODULES.filter((m) => {
            if (m.group !== groupName) return false;
            if (!tileQuery) return true;
            const loc = t.modules[m.id];
            const dName = (loc?.name ?? getModuleDisplayName(m.id)).toLowerCase();
            const dPurp = (loc?.purpose ?? m.purpose).toLowerCase();
            return (
              dName.includes(tileQuery) ||
              dPurp.includes(tileQuery) ||
              m.id.toLowerCase().includes(tileQuery)
            );
          });
          if (groupModules.length === 0) return null;

          return (
            <section key={groupName} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.groups[groupName] ?? groupName} ({groupModules.length})
                </h2>
              </div>

              <div
                className={`grid gap-4 ${
                  compactTiles
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                }`}
              >
                {groupModules.map((mod) => {
                  const stat = metrics ? metrics[mod.id] : undefined;
                  const loc = t.modules[mod.id];
                  const displayName =
                    loc?.name ?? getModuleDisplayName(mod.id);
                  const displayPurpose = loc?.purpose ?? mod.purpose;
                  const displaySubLabel = loc?.subLabel ?? mod.subLabel;
                  const displayMetricLabel =
                    loc?.metricLabel ?? mod.metricLabel;

                  const displayValue = !metrics
                    ? "—"
                    : mod.metricMode === "currency"
                    ? formatINR(stat?.totalAmount ?? 0)
                    : `${stat?.count ?? 0} ${displayMetricLabel}`;

                  return (
                    <Link
                      key={mod.id}
                      href={`/modules/${mod.id}`}
                      className={`group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white ${
                        compactTiles ? "p-3.5" : "p-4"
                      } shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 transition overflow-hidden dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700`}
                    >
                      {/* Subtle SAP Fiori Top Accent Bar on Hover */}
                      <span
                        style={{ background: activeTheme.background }}
                        className="absolute inset-x-0 top-0 h-1 opacity-0 group-hover:opacity-100 transition"
                      />

                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-slate-900 group-hover:text-[#7a1818] dark:text-white dark:group-hover:text-rose-400 transition">
                              {displayName}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {displayPurpose}
                          </p>
                        </div>
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${mod.tintBg} ${mod.tintText}`}
                        >
                          <ModuleIcon name={mod.iconName} className="h-4.5 w-4.5" />
                        </div>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <div
                          className={`${
                            compactTiles ? "text-base" : "text-lg"
                          } font-extrabold tracking-tight text-slate-900 dark:text-white`}
                        >
                          {displayValue}
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-[#7a1818] dark:text-slate-600 dark:group-hover:text-rose-400 transition" />
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">{displaySubLabel}</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400 shrink-0 ml-2">
                          {metrics ? `${stat?.count ?? 0} ${t.rowsLabel}` : "…"}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Overview Charts & Asset Summary Row */}
      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. User-Friendly Capitalization Graph */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {t.capitalizationOverview}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                ₹ in Lakhs • Click any month bar for report
              </p>
            </div>
            <select
              value={fyFilter}
              onChange={(e) => setFyFilter(e.target.value)}
              className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option>FY 2026-27</option>
              <option>FY 2025-26</option>
            </select>
          </div>

          <div className="relative mt-4 pt-2">
            {/* Subtle horizontal guide lines */}
            <div className="pointer-events-none absolute inset-x-0 top-6 bottom-6 flex flex-col justify-between">
              <div className="border-t border-dashed border-slate-200/70 dark:border-slate-800" />
              <div className="border-t border-dashed border-slate-200/70 dark:border-slate-800" />
              <div className="border-t border-slate-200 dark:border-slate-800" />
            </div>

            <div className="relative z-10 h-36 flex items-end gap-1.5 w-full">
              {MONTHLY_CAPITALIZATION_LAKHS.map((item) => {
                const heightPct = Math.max(
                  14,
                  Math.round((item.value / 50) * 100)
                );
                const isSelected = activeMonth === item.month;
                return (
                  <button
                    key={item.month}
                    type="button"
                    onClick={() =>
                      setActiveMonth(isSelected ? null : item.month)
                    }
                    title={`${item.month} (${fyFilter}): ₹${item.value}L — Click for monthly report`}
                    className="flex-1 min-w-0 flex flex-col items-center gap-1 group cursor-pointer"
                  >
                    <span
                      className={`text-[9px] font-bold transition whitespace-nowrap ${
                        isSelected
                          ? "opacity-100 text-rose-700 dark:text-rose-300"
                          : "opacity-0 group-hover:opacity-100 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {item.value}L
                    </span>
                    <div className="w-full h-24 flex items-end px-0.5">
                      <div
                        style={{
                          height: `${heightPct}%`,
                          background: isSelected
                            ? activeTheme.background
                            : undefined,
                        }}
                        className={`w-full rounded-t-md transition-all ${
                          isSelected
                            ? "ring-2 ring-offset-1 ring-rose-400/70 dark:ring-offset-slate-900"
                            : "bg-rose-200/90 group-hover:bg-[#7a1818]/80 dark:bg-rose-900/70 dark:group-hover:bg-rose-500"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        isSelected
                          ? "text-rose-700 dark:text-rose-300"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {item.month}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. User-Friendly Maintenance Spend Graph */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {t.maintenanceOverview}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                ₹ in Lakhs • Click any month bar for report
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
              {fyFilter}
            </span>
          </div>

          <div className="relative mt-4 pt-2">
            <div className="pointer-events-none absolute inset-x-0 top-6 bottom-6 flex flex-col justify-between">
              <div className="border-t border-dashed border-slate-200/70 dark:border-slate-800" />
              <div className="border-t border-dashed border-slate-200/70 dark:border-slate-800" />
              <div className="border-t border-slate-200 dark:border-slate-800" />
            </div>

            <div className="relative z-10 h-36 flex items-end gap-1.5 w-full">
              {MONTHLY_MAINTENANCE_LAKHS.map((item) => {
                const heightPct = Math.max(
                  16,
                  Math.round((item.value / 3) * 100)
                );
                const isSelected = activeMonth === item.month;
                return (
                  <button
                    key={item.month}
                    type="button"
                    onClick={() =>
                      setActiveMonth(isSelected ? null : item.month)
                    }
                    title={`${item.month} (${fyFilter}): ₹${item.value}L — Click for monthly report`}
                    className="flex-1 min-w-0 flex flex-col items-center gap-1 group cursor-pointer"
                  >
                    <span
                      className={`text-[9px] font-bold transition whitespace-nowrap ${
                        isSelected
                          ? "opacity-100 text-sky-600 dark:text-sky-300"
                          : "opacity-0 group-hover:opacity-100 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {item.value}L
                    </span>
                    <div className="w-full h-24 flex items-end px-0.5">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-all ${
                          isSelected
                            ? "bg-sky-500 ring-2 ring-offset-1 ring-sky-400/70 dark:ring-offset-slate-900"
                            : "bg-sky-200/90 group-hover:bg-sky-600 dark:bg-sky-900/70 dark:group-hover:bg-sky-500"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        isSelected
                          ? "text-sky-600 dark:text-sky-300"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {item.month}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Asset Summary */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {t.assetSummary}
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-800">
                  <Building2 className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.activePlants}
                </span>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {totalLocations}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                  <Layers className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.registeredAssets}
                </span>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {totalAssets}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.insuredCoverage}
                </span>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {formatINR(totalInsured)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Wrench className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.workOrdersApprovals}
                </span>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {totalWorkOrders} / {totalApprovals}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.netBookValue}
              </span>
              <span
                style={{ color: activeTheme.primary }}
                className="text-sm font-extrabold dark:text-rose-400"
              >
                {formatINR(totalBookValue)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING INDIVIDUAL MONTH REPORT TAB (rendered ONLY when user clicks a month bar) */}
      {activeMonth &&
        (() => {
          const capIdx = MONTHLY_CAPITALIZATION_LAKHS.findIndex(
            (m) => m.month === activeMonth
          );
          const capItem = MONTHLY_CAPITALIZATION_LAKHS[capIdx] ?? {
            month: activeMonth,
            value: 0,
          };
          const mntItem = MONTHLY_MAINTENANCE_LAKHS[capIdx] ?? {
            month: activeMonth,
            value: 0,
          };
          const prevCap =
            capIdx > 0 ? MONTHLY_CAPITALIZATION_LAKHS[capIdx - 1].value : capItem.value;
          const capDeltaPct =
            prevCap > 0
              ? Number((((capItem.value - prevCap) / prevCap) * 100).toFixed(1))
              : 0;
          const totalCapLakhs = MONTHLY_CAPITALIZATION_LAKHS.reduce(
            (s, x) => s + x.value,
            0
          );
          const capSharePct =
            totalCapLakhs > 0
              ? Number(((capItem.value / totalCapLakhs) * 100).toFixed(1))
              : 0;
          const info = MONTHLY_HIGHLIGHTS[activeMonth] ?? {
            focusPlant: "All Plants",
            keyActivity: "Monthly Asset & Maintenance Summary",
            workOrders: 2,
            acquisitions: 1,
          };

          function exportMonthCsv() {
            const csv = [
              "Month,FiscalYear,Capitalization_Lakhs,Capitalization_INR,Maintenance_Lakhs,Maintenance_INR,Focus_Plant,Key_Activity,Acquisitions,WorkOrders",
              `"${activeMonth}","${fyFilter}",${capItem.value},${Math.round(
                capItem.value * 100000
              )},${mntItem.value},${Math.round(mntItem.value * 100000)},"${
                info.focusPlant
              }","${info.keyActivity}",${info.acquisitions},${info.workOrders}`,
            ].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `Monthly_Report_${activeMonth}_${fyFilter.replace(
              /\s+/g,
              "_"
            )}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }

          return (
            <div
              role="dialog"
              aria-label={`${activeMonth} Monthly Report`}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-2xl rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-2xl overflow-hidden dark:border-slate-700 dark:bg-slate-900/95"
            >
              {/* Floating Tab Top Bar */}
              <div
                style={{ background: activeTheme.background }}
                className="px-4 py-2.5 text-white flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-bold truncate">
                    {activeMonth} ({fyFilter}) — Individual Monthly Report
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={exportMonthCsv}
                    className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2.5 py-1 text-[10px] font-semibold hover:bg-white/30 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMonth(null)}
                    aria-label="Close monthly report"
                    className="rounded-md p-1 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick Month Tabs inside Floating Panel */}
              <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-1.5 flex items-center gap-1 overflow-x-auto dark:border-slate-800 dark:bg-slate-950/60">
                {MONTHLY_CAPITALIZATION_LAKHS.map((m) => (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => setActiveMonth(m.month)}
                    style={
                      activeMonth === m.month
                        ? { background: activeTheme.background }
                        : undefined
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      activeMonth === m.month
                        ? "text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    {m.month}
                  </button>
                ))}
              </div>

              {/* Monthly Report Body */}
              <div className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Capitalization
                    </div>
                    <div className="mt-1 text-base font-extrabold text-rose-700 dark:text-rose-400">
                      ₹{capItem.value}L
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatINR(Math.round(capItem.value * 100000))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Maintenance
                    </div>
                    <div className="mt-1 text-base font-extrabold text-sky-700 dark:text-sky-400">
                      ₹{mntItem.value}L
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatINR(Math.round(mntItem.value * 100000))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      MoM CapEx Trend
                    </div>
                    <div
                      className={`mt-1 text-base font-extrabold flex items-center gap-1 ${
                        capDeltaPct >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>
                        {capDeltaPct >= 0 ? "+" : ""}
                        {capDeltaPct}%
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {capSharePct}% of FY CapEx
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Activity Volume
                    </div>
                    <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                      {info.acquisitions} CapEx • {info.workOrders} WO
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {info.focusPlant}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 dark:border-slate-800 dark:bg-slate-950/50">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      Key Highlights:{" "}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {info.keyActivity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href="/modules/AssetAcquisition"
                      className="font-semibold text-rose-700 hover:underline dark:text-rose-400"
                    >
                      Acquisition →
                    </Link>
                    <Link
                      href="/modules/AssetMaintenance"
                      className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                    >
                      Maintenance →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </ErpShell>
  );
}
