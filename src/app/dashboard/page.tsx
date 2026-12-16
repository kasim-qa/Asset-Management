"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Database,
  Layers,
  ShieldCheck,
  Wrench,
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

export default function DashboardPage() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);
  const [selectedGroup, setSelectedGroup] = useState<"All" | ModuleGroup>("All");
  const [metrics, setMetrics] = useState<Record<string, MetricEntry> | null>(null);
  const [dataSource, setDataSource] = useState<"supabase" | "local">("local");
  const [fyFilter, setFyFilter] = useState("FY 2026-27");
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((data) => {
        if (data?.metrics) setMetrics(data.metrics);
        if (data?.source) setDataSource(data.source);
      })
      .catch(() => {});
  }, []);

  const visibleGroups = useMemo(() => {
    if (selectedGroup === "All") return GROUP_ORDER;
    return [selectedGroup];
  }, [selectedGroup]);

  const totalBookValue = metrics?.AssetMaster?.totalAmount ?? 11177500;
  const totalAssets = metrics?.AssetMaster?.count ?? 4;
  const totalLocations = metrics?.AssetLocation?.count ?? 3;
  const totalWorkOrders = metrics?.MaintenanceWorkOrder?.count ?? 2;
  const totalApprovals = metrics?.AssetApproval?.count ?? 2;
  const totalInsured = metrics?.AssetInsurance?.totalAmount ?? 8000000;

  return (
    <ErpShell>
      {/* Top Heading + Group Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.dashboard}
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
              dataSource === "supabase"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
            }`}
          >
            <Database className="h-3 w-3" />
            {dataSource === "supabase" ? t.supabaseBadge : t.localStoreBadge}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {GROUPS.map((grp) => {
            const active = selectedGroup === grp;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedGroup(grp)}
                style={
                  active ? { background: activeTheme.background } : undefined
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
                }`}
              >
                {grp === "All" ? t.allModules : t.groups[grp] ?? grp}
              </button>
            );
          })}
        </div>
      </div>

      {/* Separated Display Tiles for all 16 Asset Management Tables */}
      <div className="space-y-6">
        {visibleGroups.map((groupName) => {
          const groupModules = ASSET_MODULES.filter(
            (m) => m.group === groupName
          );
          return (
            <section key={groupName} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.groups[groupName] ?? groupName} ({groupModules.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                      className="group relative flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:border-slate-300 transition dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${mod.tintBg} ${mod.tintText}`}
                        >
                          <ModuleIcon name={mod.iconName} className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-sm font-bold text-slate-900 group-hover:text-[#7a1818] dark:text-white dark:group-hover:text-rose-400 transition">
                              {displayName}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-[#7a1818] dark:text-slate-600 dark:group-hover:text-rose-400 transition" />
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {displayPurpose}
                          </p>
                          <div className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                            {displayValue}
                          </div>
                        </div>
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
        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.capitalizationOverview}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t.capitalizationSub}
              </p>
            </div>
            <select
              value={fyFilter}
              onChange={(e) => setFyFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option>FY 2026-27</option>
              <option>FY 2025-26</option>
            </select>
          </div>

          <div className="mt-5 h-36 flex items-end gap-2">
            {MONTHLY_CAPITALIZATION_LAKHS.map((item) => {
              const heightPct = Math.max(
                12,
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
                  className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition">
                    ₹{item.value}L
                  </span>
                  <div className="w-full h-24 flex items-end">
                    <div
                      style={{
                        height: `${heightPct}%`,
                        background: isSelected
                          ? activeTheme.background
                          : undefined,
                      }}
                      className={`w-full rounded-t-md transition ${
                        isSelected
                          ? ""
                          : "bg-rose-200 group-hover:bg-[#7a1818]/80 dark:bg-rose-900/70 dark:group-hover:bg-rose-500"
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {item.month}
                  </span>
                </button>
              );
            })}
          </div>
          {activeMonth && (
            <div className="mt-2 rounded-md bg-rose-50 px-2.5 py-1 text-[11px] text-[#7a1818] font-medium dark:bg-rose-950/60 dark:text-rose-300">
              {activeMonth} ({fyFilter}): ₹
              {
                MONTHLY_CAPITALIZATION_LAKHS.find(
                  (m) => m.month === activeMonth
                )?.value
              }{" "}
              Lakhs
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.maintenanceOverview}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t.maintenanceSub}
              </p>
            </div>
            <span className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
              {fyFilter}
            </span>
          </div>

          <div className="mt-5 h-36 flex items-end gap-2">
            {MONTHLY_MAINTENANCE_LAKHS.map((item) => {
              const heightPct = Math.max(
                15,
                Math.round((item.value / 3) * 100)
              );
              return (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center gap-1.5 group"
                >
                  <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition">
                    ₹{item.value}L
                  </span>
                  <div className="w-full h-24 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-md bg-sky-200 group-hover:bg-sky-600 dark:bg-sky-900/70 dark:group-hover:bg-sky-500 transition"
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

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
    </ErpShell>
  );
}
