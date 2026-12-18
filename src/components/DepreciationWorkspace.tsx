"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { formatINR } from "@/lib/asset-modules";
import {
  calculatePeriodDepreciation,
  computeSuggestedRate,
  DEPRECIATION_RULE_PRESETS,
  generateDepreciationSchedule,
  getChargeTypeForNature,
  getDefaultRuleForNature,
  isIntangibleRule,
  type AssetNature,
  type ChargeType,
  type DepreciationConvention,
  type DepreciationFrequency,
  type DepreciationMethod,
  type DepreciationRule,
} from "@/lib/depreciation-engine";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

type DepTab = "transactions" | "calculator" | "schedule" | "reports";

interface DepreciationWorkspaceProps {
  initialTab: DepTab;
  activeModuleId: "AssetDepreciation" | "DepreciationSchedule";
  assetTagFilter?: string;
}

export function DepreciationWorkspace({
  initialTab,
  activeModuleId,
  assetTagFilter = "",
}: DepreciationWorkspaceProps) {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [tab, setTab] = useState<DepTab>(initialTab);
  const [depRows, setDepRows] = useState<RecordRow[]>([]);
  const [scheduleRows, setScheduleRows] = useState<RecordRow[]>([]);
  const [assets, setAssets] = useState<RecordRow[]>([]);
  const [categories, setCategories] = useState<RecordRow[]>([]);
  const [financials, setFinancials] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("All");
  const [natureFilter, setNatureFilter] = useState<"All" | AssetNature>("All");
  const [notice, setNotice] = useState("");

  // Create / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<RecordRow | null>(null);
  const [saving, setSaving] = useState(false);

  // Engine / Form Parameters
  const [selectedAssetTag, setSelectedAssetTag] = useState("");
  const [assetName, setAssetName] = useState("");
  const [assetNature, setAssetNature] = useState<AssetNature>("Tangible");
  const [rule, setRule] = useState<DepreciationRule>(
    "Companies Act 2013 (Schedule II)"
  );
  const [method, setMethod] = useState<DepreciationMethod>("WDV");
  const [frequency, setFrequency] = useState<DepreciationFrequency>("Monthly");
  const [convention, setConvention] =
    useState<DepreciationConvention>("Pro-Rata Daily");
  const [fiscalYear, setFiscalYear] = useState("FY 2026-27");
  const [periodMonth, setPeriodMonth] = useState("Dec 2026");
  const [capitalizedCost, setCapitalizedCost] = useState(4850000);
  const [openingWdv, setOpeningWdv] = useState(4122500);
  const [scrapValue, setScrapValue] = useState(242500);
  const [salesValue, setSalesValue] = useState(3950000);
  const [usefulLifeYears, setUsefulLifeYears] = useState(15);
  const [ratePercent, setRatePercent] = useState(18.1);
  const [totalUnits, setTotalUnits] = useState(100000);
  const [unitsProduced, setUnitsProduced] = useState(2500);
  const [status, setStatus] = useState("Posted");

  const chargeType: ChargeType = getChargeTypeForNature(assetNature);
  const isIntangible = assetNature === "Intangible";

  function getRowNature(r: RecordRow): AssetNature {
    if (
      r.asset_nature === "Intangible" ||
      String(r.charge_type) === "Amortisation" ||
      isIntangibleRule(String(r.depreciation_rule ?? "")) ||
      String(r.depreciation_no ?? "").startsWith("AMT") ||
      String(r.schedule_no ?? "").startsWith("AMS")
    ) {
      return "Intangible";
    }
    return "Tangible";
  }

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [depRes, schRes, astRes, catRes, finRes] = await Promise.all([
        fetch("/api/modules/AssetDepreciation").then((r) => r.json()),
        fetch("/api/modules/DepreciationSchedule").then((r) => r.json()),
        fetch("/api/modules/AssetMaster").then((r) => r.json()),
        fetch("/api/modules/AssetCategory").then((r) => r.json()),
        fetch("/api/modules/AssetFinancial").then((r) => r.json()),
      ]);
      setDepRows(Array.isArray(depRes.rows) ? depRes.rows : []);
      setScheduleRows(Array.isArray(schRes.rows) ? schRes.rows : []);
      const loadedAssets = Array.isArray(astRes.rows) ? astRes.rows : [];
      const loadedCats = Array.isArray(catRes.rows) ? catRes.rows : [];
      setAssets(loadedAssets);
      setCategories(loadedCats);
      setFinancials(Array.isArray(finRes.rows) ? finRes.rows : []);
      if (loadedAssets.length > 0 && !selectedAssetTag) {
        const first =
          (assetTagFilter &&
            loadedAssets.find(
              (a: RecordRow) =>
                String(a.asset_tag).toLowerCase() === assetTagFilter.toLowerCase()
            )) ||
          loadedAssets[0];
        const firstCat = loadedCats.find(
          (c: RecordRow) =>
            String(c.category_code) === String(first.category_code)
        );
        const initNature: AssetNature =
          firstCat?.asset_nature === "Intangible" ||
          String(first.asset_type ?? "").toLowerCase().includes("intangible")
            ? "Intangible"
            : "Tangible";
        setSelectedAssetTag(String(first.asset_tag ?? ""));
        setAssetName(String(first.asset_name ?? ""));
        setAssetNature(initNature);
        if (initNature === "Intangible") {
          setRule("Ind AS 38 / AS 26 (Intangible Amortisation)");
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAssetTag, assetTagFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function applyAssetDefaults(tag: string) {
    setSelectedAssetTag(tag);
    const asset = assets.find((a) => String(a.asset_tag) === tag);
    if (!asset) return;

    const cost = Number(asset.purchase_value_inr || 0);
    const book = Number(asset.current_book_value_inr || cost);
    const fin = financials.find((f) => String(f.asset_tag) === tag);
    const cat = categories.find(
      (c) => String(c.category_code) === String(asset.category_code)
    );

    const detectedNature: AssetNature =
      cat?.asset_nature === "Intangible" ||
      String(asset.asset_type ?? "").toLowerCase().includes("intangible")
        ? "Intangible"
        : "Tangible";

    const catMethod =
      (fin?.depreciation_method as DepreciationMethod) ||
      (cat?.depreciation_method as DepreciationMethod) ||
      (detectedNature === "Intangible" ? "SLM" : "WDV");
    const life = Number(
      fin?.useful_life_years ??
        cat?.useful_life_years ??
        (detectedNature === "Intangible" ? 5 : 15)
    );
    const defaultSalvagePercent =
      cat?.residual_scrap_percent != null
        ? Number(cat.residual_scrap_percent) / 100
        : detectedNature === "Intangible"
        ? 0
        : 0.05;
    const salvage = Number(
      fin?.salvage_value_inr ?? Math.round(cost * defaultSalvagePercent)
    );
    const rate =
      Number(cat?.companies_act_rate ?? 0) ||
      computeSuggestedRate(catMethod, cost, salvage, life);

    const nextRule: DepreciationRule =
      detectedNature === "Intangible"
        ? catMethod === "WDV"
          ? "Income Tax Act Sec. 32(1)(ii) (Intangible Block)"
          : catMethod === "Unit of Production"
          ? "Ind AS 38 — Usage / Revenue-Based Amortisation"
          : "Ind AS 38 / AS 26 (Intangible Amortisation)"
        : "Companies Act 2013 (Schedule II)";

    setAssetNature(detectedNature);
    setRule(nextRule);
    setAssetName(String(asset.asset_name ?? ""));
    setCapitalizedCost(cost);
    setOpeningWdv(book);
    setScrapValue(salvage);
    setSalesValue(detectedNature === "Intangible" ? 0 : Math.round(book * 0.96));
    setUsefulLifeYears(life);
    setMethod(catMethod);
    setRatePercent(rate);
  }

  function applyNatureSwitch(nextNature: AssetNature) {
    setAssetNature(nextNature);
    const nextRule = getDefaultRuleForNature(nextNature);
    applyRulePreset(nextRule);
  }

  function applyRulePreset(nextRule: DepreciationRule) {
    setRule(nextRule);
    const preset = DEPRECIATION_RULE_PRESETS.find((p) => p.rule === nextRule);
    if (!preset) return;
    setAssetNature(preset.assetNature);
    setMethod(preset.defaultMethod);
    setConvention(preset.defaultConvention);
    const nextScrap = Math.round(
      capitalizedCost * (preset.residualPercent / 100)
    );
    setScrapValue(nextScrap);
    if (preset.defaultMethod !== "Unit of Production") {
      setRatePercent(
        nextRule === "Income Tax Act 1961 (WDV)"
          ? 15
          : nextRule === "Income Tax Act Sec. 32(1)(ii) (Intangible Block)"
          ? 25
          : computeSuggestedRate(
              preset.defaultMethod,
              capitalizedCost,
              nextScrap,
              usefulLifeYears
            )
      );
    }
  }

  const calcResult = useMemo(
    () =>
      calculatePeriodDepreciation({
        method,
        rule,
        assetNature,
        capitalizedCost,
        openingWdv,
        scrapValue,
        salesValue,
        usefulLifeYears,
        ratePercent,
        frequency,
        convention,
        totalUnits,
        unitsProduced,
      }),
    [
      method,
      rule,
      assetNature,
      capitalizedCost,
      openingWdv,
      scrapValue,
      salesValue,
      usefulLifeYears,
      ratePercent,
      frequency,
      convention,
      totalUnits,
      unitsProduced,
    ]
  );

  const liveSchedule = useMemo(
    () =>
      generateDepreciationSchedule(
        {
          method,
          rule,
          capitalizedCost,
          openingWdv,
          scrapValue,
          salesValue,
          usefulLifeYears,
          ratePercent,
          frequency: "Annually",
          convention,
          totalUnits,
          unitsProduced,
        },
        2026,
        6
      ),
    [
      method,
      rule,
      capitalizedCost,
      openingWdv,
      scrapValue,
      salesValue,
      usefulLifeYears,
      ratePercent,
      convention,
      totalUnits,
      unitsProduced,
    ]
  );

  function openCreateModal() {
    setEditingRow(null);
    setStatus("Posted");
    if (assets.length > 0) {
      applyAssetDefaults(assetTagFilter || String(assets[0].asset_tag));
    }
    setModalOpen(true);
  }

  useAiNewTrigger(activeModuleId, openCreateModal);

  function openEditModal(row: RecordRow) {
    const rowNature = getRowNature(row);
    setEditingRow(row);
    setAssetNature(rowNature);
    setSelectedAssetTag(String(row.asset_tag ?? ""));
    setAssetName(String(row.asset_name ?? ""));
    setRule(
      (row.depreciation_rule as DepreciationRule) ||
        getDefaultRuleForNature(rowNature)
    );
    setMethod((row.method as DepreciationMethod) || "WDV");
    setFiscalYear(String(row.fiscal_year ?? "FY 2026-27"));
    setPeriodMonth(String(row.period_month ?? "Dec 2026"));
    setCapitalizedCost(
      Number(row.capitalized_cost_inr || row.opening_wdv_inr || 0)
    );
    setOpeningWdv(Number(row.opening_wdv_inr || 0));
    setScrapValue(Number(row.scrap_value_inr || 0));
    setSalesValue(Number(row.sales_value_inr || 0));
    setUsefulLifeYears(Number(row.useful_life_years || 15));
    setRatePercent(Number(row.rate_percent || 18.1));
    setTotalUnits(Number(row.total_units || 100000));
    setUnitsProduced(Number(row.units_produced || 2500));
    setConvention((row.convention as DepreciationConvention) || "Pro-Rata Daily");
    setStatus(String(row.status ?? "Posted"));
    setModalOpen(true);
  }

  async function handleSaveTransaction(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedAssetTag) return;
    setSaving(true);
    try {
      const txnPrefix = assetNature === "Intangible" ? "AMT" : "DEP";
      const payload = {
        depreciation_no:
          editingRow?.depreciation_no ??
          `${txnPrefix}-2627-${String(depRows.length + 101)}`,
        asset_tag: selectedAssetTag,
        asset_name: assetName,
        asset_nature: assetNature,
        charge_type: chargeType,
        depreciation_rule: rule,
        fiscal_year: fiscalYear,
        period_month: periodMonth,
        method,
        rate_percent: calcResult.effectiveRatePercent,
        useful_life_years: usefulLifeYears,
        capitalized_cost_inr: capitalizedCost,
        opening_wdv_inr: openingWdv,
        depreciation_amount_inr: calcResult.periodDepreciation,
        closing_wdv_inr: calcResult.closingWdv,
        accumulated_dep_inr: calcResult.accumulatedDep,
        scrap_value_inr: scrapValue,
        sales_value_inr: salesValue,
        total_units: method === "Unit of Production" ? totalUnits : 0,
        units_produced: method === "Unit of Production" ? unitsProduced : 0,
        convention,
        status,
      };

      const res = await fetch("/api/modules/AssetDepreciation", {
        method: editingRow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingRow ? { id: editingRow.id, ...payload } : payload
        ),
      });

      if (res.ok) {
        setModalOpen(false);
        setNotice(
          `Saved ${method} ${chargeType.toLowerCase()} (${assetNature}) for ${selectedAssetTag} (${formatINR(
            calcResult.periodDepreciation
          )}).`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateScheduleToDb() {
    if (!selectedAssetTag || liveSchedule.length === 0) return;
    setSaving(true);
    try {
      const schPrefix = assetNature === "Intangible" ? "AMS" : "DSC";
      for (const item of liveSchedule.slice(0, 4)) {
        await fetch("/api/modules/DepreciationSchedule", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            schedule_no: `${schPrefix}-${selectedAssetTag.slice(-3)}-${item.fiscalYear.slice(
              3,
              7
            )}-${Math.floor(10 + Math.random() * 89)}`,
            asset_tag: selectedAssetTag,
            asset_name: assetName,
            asset_nature: assetNature,
            charge_type: chargeType,
            fiscal_year: item.fiscalYear,
            method: item.method,
            rate_percent: item.ratePercent,
            projected_opening_inr: item.openingWdv,
            projected_depreciation_inr: item.depreciationAmount,
            projected_closing_inr: item.closingWdv,
            scrap_value_inr: item.scrapValue,
            sales_value_inr: item.estimatedSalesValue,
            status: "Scheduled",
          }),
        });
      }
      setNotice(
        `Generated multi-year ${method} ${chargeType.toLowerCase()} schedule for ${selectedAssetTag}.`
      );
      setTimeout(() => setNotice(""), 4000);
      await loadAll();
      setTab("schedule");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteDep(id: string) {
    await fetch(`/api/modules/AssetDepreciation?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  }

  async function handleDeleteSchedule(id: string) {
    await fetch(
      `/api/modules/DepreciationSchedule?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    await loadAll();
  }

  const filteredDepRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return depRows.filter((r) => {
      if (
        assetTagFilter &&
        String(r.asset_tag ?? "").toLowerCase() !== assetTagFilter.toLowerCase()
      ) {
        return false;
      }
      if (natureFilter !== "All" && getRowNature(r) !== natureFilter) {
        return false;
      }
      if (methodFilter !== "All" && String(r.method) !== methodFilter) {
        return false;
      }
      if (!q) return true;
      return Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [depRows, assetTagFilter, natureFilter, methodFilter, search]);

  const filteredScheduleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scheduleRows.filter((r) => {
      if (
        assetTagFilter &&
        String(r.asset_tag ?? "").toLowerCase() !== assetTagFilter.toLowerCase()
      ) {
        return false;
      }
      if (natureFilter !== "All" && getRowNature(r) !== natureFilter) {
        return false;
      }
      if (!q) return true;
      return Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [scheduleRows, assetTagFilter, natureFilter, search]);

  // Report Aggregations
  const reportStats = useMemo(() => {
    const totalCapCost = assets.reduce(
      (s, a) => s + Number(a.purchase_value_inr || 0),
      0
    );
    const totalBookVal = assets.reduce(
      (s, a) => s + Number(a.current_book_value_inr || 0),
      0
    );
    const tangibleRows = depRows.filter((d) => getRowNature(d) === "Tangible");
    const intangibleRows = depRows.filter(
      (d) => getRowNature(d) === "Intangible"
    );
    const totalTangibleDep = tangibleRows.reduce(
      (s, d) => s + Number(d.depreciation_amount_inr || 0),
      0
    );
    const totalIntangibleAmort = intangibleRows.reduce(
      (s, d) => s + Number(d.depreciation_amount_inr || 0),
      0
    );
    const totalPostedDep = depRows.reduce(
      (s, d) => s + Number(d.depreciation_amount_inr || 0),
      0
    );
    const totalScrap = depRows.reduce(
      (s, d) => s + Number(d.scrap_value_inr || 0),
      0
    );
    const totalSales = depRows.reduce(
      (s, d) => s + Number(d.sales_value_inr || 0),
      0
    );
    const totalClosingWdv = depRows.reduce(
      (s, d) => s + Number(d.closing_wdv_inr || 0),
      0
    );

    const byNature = (["Tangible", "Intangible"] as const).map((n) => {
      const subset = n === "Tangible" ? tangibleRows : intangibleRows;
      return {
        nature: n,
        chargeLabel: getChargeTypeForNature(n),
        count: subset.length,
        chargeTotal: subset.reduce(
          (s, d) => s + Number(d.depreciation_amount_inr || 0),
          0
        ),
        closingTotal: subset.reduce(
          (s, d) => s + Number(d.closing_wdv_inr || 0),
          0
        ),
        scrapTotal: subset.reduce(
          (s, d) => s + Number(d.scrap_value_inr || 0),
          0
        ),
      };
    });

    const byMethod = (["SLM", "WDV", "Unit of Production"] as const).map(
      (m) => {
        const subset = depRows.filter((d) => String(d.method) === m);
        return {
          method: m,
          count: subset.length,
          depTotal: subset.reduce(
            (s, d) => s + Number(d.depreciation_amount_inr || 0),
            0
          ),
          scrapTotal: subset.reduce(
            (s, d) => s + Number(d.scrap_value_inr || 0),
            0
          ),
          salesTotal: subset.reduce(
            (s, d) => s + Number(d.sales_value_inr || 0),
            0
          ),
        };
      }
    );

    return {
      totalCapCost,
      totalBookVal,
      totalPostedDep,
      totalTangibleDep,
      totalIntangibleAmort,
      totalScrap,
      totalSales,
      projectedGainLoss: totalSales - totalClosingWdv,
      byNature,
      byMethod,
    };
  }, [assets, depRows]);

  function handleExportReportCsv() {
    const headers = [
      "depreciation_no",
      "asset_tag",
      "asset_name",
      "asset_nature",
      "charge_type",
      "depreciation_rule",
      "method",
      "fiscal_year",
      "period_month",
      "opening_wdv_inr",
      "depreciation_amount_inr",
      "closing_wdv_inr",
      "scrap_value_inr",
      "sales_value_inr",
      "status",
    ];
    const lines = [
      headers.join(","),
      ...filteredDepRows.map((r) =>
        headers
          .map((h) => {
            const val =
              h === "asset_nature"
                ? r.asset_nature ?? getRowNature(r)
                : h === "charge_type"
                ? r.charge_type ?? getChargeTypeForNature(getRowNature(r))
                : r[h];
            return `"${String(val ?? "").replace(/"/g, '""')}"`;
          })
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Depreciation_Amortisation_Report_${fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ErpShell activeModuleId={activeModuleId}>
      {/* Header Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {activeModuleId === "DepreciationSchedule"
                    ? t.modules.DepreciationSchedule?.name ??
                      "Dep. & Amort. Schedule"
                    : t.modules.AssetDepreciation?.name ??
                      "Depreciation & Amortisation"}
                </h1>
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                  SLM • WDV • Unit of Production
                </span>
                <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                  Tangible &amp; Intangible (Ind AS 38)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Combined Tangible Depreciation (Companies Act / Income Tax)
                &amp; Intangible Amortisation (Ind AS 38 / AS 26) — Calculation
                Engine, Schedule &amp; Valuation Reports
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.backToDashboard}</span>
            </Link>

            <button
              type="button"
              onClick={handleExportReportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Dep. / Amort.</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-4 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
          {(
            [
              {
                id: "transactions",
                label: "Dep. & Amort. Ledger",
                icon: FileSpreadsheet,
              },
              {
                id: "calculator",
                label: "Calculation Engine & Rules",
                icon: Calculator,
              },
              {
                id: "schedule",
                label: "Dep. & Amort. Schedule",
                icon: CalendarClock,
              },
              {
                id: "reports",
                label: "Dep. & Amort. Reports",
                icon: BarChart3,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                style={
                  active ? { background: activeTheme.background } : undefined
                }
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: TRANSACTIONS */}
      {tab === "transactions" && (
        <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search asset tag, name, FY..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="All">All Methods</option>
                <option value="SLM">SLM</option>
                <option value="WDV">WDV</option>
                <option value="Unit of Production">Unit of Production</option>
              </select>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                {(
                  [
                    { id: "All", label: "All" },
                    { id: "Tangible", label: "Tangible (Dep.)" },
                    { id: "Intangible", label: "Intangible (Amort.)" },
                  ] as const
                ).map((nf) => (
                  <button
                    key={nf.id}
                    type="button"
                    onClick={() => setNatureFilter(nf.id)}
                    style={
                      natureFilter === nf.id
                        ? { background: activeTheme.background }
                        : undefined
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      natureFilter === nf.id
                        ? "text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    {nf.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Showing <strong>{filteredDepRows.length}</strong> of{" "}
              {depRows.length} entries
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">Txn No.</th>
                  <th className="px-4 py-3">Asset Item</th>
                  <th className="px-4 py-3">Nature / Charge</th>
                  <th className="px-4 py-3">Rule / Method</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Opening Value</th>
                  <th className="px-4 py-3">Dep. / Amort.</th>
                  <th className="px-4 py-3">Closing Value</th>
                  <th className="px-4 py-3">Residual / Scrap</th>
                  <th className="px-4 py-3">Est. Sales Value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                      Loading depreciation &amp; amortisation records...
                    </td>
                  </tr>
                ) : filteredDepRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                      No depreciation or amortisation records match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredDepRows.map((r) => {
                    const rowNature = getRowNature(r);
                    const rowCharge =
                      String(r.charge_type || getChargeTypeForNature(rowNature));
                    return (
                    <tr
                      key={String(r.id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-[#7a1818] dark:text-rose-400 whitespace-nowrap">
                        {String(r.depreciation_no)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {String(r.asset_tag)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {String(r.asset_name)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            rowNature === "Intangible"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                          }`}
                        >
                          {rowNature} • {rowCharge}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                          {String(r.method)}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]">
                          {String(r.depreciation_rule ?? "Companies Act 2013")}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div>{String(r.period_month)}</div>
                        <div className="text-[10px] text-slate-400">
                          {String(r.fiscal_year)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatINR(Number(r.opening_wdv_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        {formatINR(Number(r.depreciation_amount_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatINR(Number(r.closing_wdv_inr || 0))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {formatINR(Number(r.scrap_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(Number(r.sales_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {String(r.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDep(String(r.id))}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CALCULATION ENGINE & RULES */}
      {tab === "calculator" && (
        <div className="space-y-5">
          {/* Statutory Rule Cards — Tangible Depreciation & Intangible Amortisation */}
          <div className="space-y-3">
            {(["Tangible", "Intangible"] as const).map((natureGroup) => {
              const groupPresets = DEPRECIATION_RULE_PRESETS.filter(
                (p) => p.assetNature === natureGroup
              );
              return (
                <div key={natureGroup} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          natureGroup === "Intangible"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        }`}
                      >
                        {natureGroup === "Intangible"
                          ? "Intangible Assets — Amortisation Rules (Ind AS 38 / AS 26 / IT Act)"
                          : "Tangible Assets — Depreciation Rules (Companies Act / IT Act / Ind AS)"}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {groupPresets.map((preset) => {
                      const selected = rule === preset.rule;
                      return (
                        <button
                          key={preset.rule}
                          type="button"
                          onClick={() => applyRulePreset(preset.rule)}
                          style={
                            selected
                              ? {
                                  borderColor: activeTheme.primary,
                                  backgroundColor: activeTheme.softBg,
                                }
                              : undefined
                          }
                          className={`text-left rounded-xl border p-4 transition cursor-pointer ${
                            selected
                              ? "shadow-sm"
                              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {preset.rule}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                              {preset.defaultMethod}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            {preset.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Engine Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-orange-500" />
                  <span>
                    {isIntangible
                      ? "Amortisation Parameters & Intangible Asset Picker"
                      : "Depreciation Parameters & Asset Master Picker"}
                  </span>
                </h2>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(["Tangible", "Intangible"] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => applyNatureSwitch(n)}
                      style={
                        assetNature === n
                          ? { background: activeTheme.background }
                          : undefined
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        assetNature === n
                          ? "text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                      }`}
                    >
                      {n === "Tangible"
                        ? "Tangible (Dep.)"
                        : "Intangible (Amort.)"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Asset Master Picker */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Select Asset Master Item * (auto-detects Tangible vs Intangible)
                </label>
                <select
                  value={selectedAssetTag}
                  onChange={(e) => applyAssetDefaults(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {assets.map((a) => (
                    <option key={String(a.asset_tag)} value={String(a.asset_tag)}>
                      {String(a.asset_tag)} — {String(a.asset_name)} [
                      {String(a.asset_type ?? "Tangible")}] (Book:{" "}
                      {formatINR(Number(a.current_book_value_inr || 0))})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {isIntangible ? "Amortisation Method" : "Depreciation Method"}
                  </label>
                  <select
                    value={method}
                    onChange={(e) => {
                      const nextM = e.target.value as DepreciationMethod;
                      setMethod(nextM);
                      if (nextM !== "Unit of Production") {
                        setRatePercent(
                          computeSuggestedRate(
                            nextM,
                            capitalizedCost,
                            scrapValue,
                            usefulLifeYears
                          )
                        );
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="SLM">SLM (Straight Line)</option>
                    <option value="WDV">WDV (Written Down Value)</option>
                    <option value="Unit of Production">Unit of Production</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(e.target.value as DepreciationFrequency)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Annually">Annually</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Convention
                  </label>
                  <select
                    value={convention}
                    onChange={(e) =>
                      setConvention(e.target.value as DepreciationConvention)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Pro-Rata Daily">Pro-Rata Daily</option>
                    <option value="Full Month">Full Month</option>
                    <option value="Half-Year (180 Days)">
                      Half-Year (180 Days)
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Capitalized Cost (₹)
                  </label>
                  <input
                    type="number"
                    value={capitalizedCost}
                    onChange={(e) => setCapitalizedCost(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Opening WDV (₹)
                  </label>
                  <input
                    type="number"
                    value={openingWdv}
                    onChange={(e) => setOpeningWdv(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Scrap / Salvage Value (₹)
                  </label>
                  <input
                    type="number"
                    value={scrapValue}
                    onChange={(e) => setScrapValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Expected Sales Value (₹)
                  </label>
                  <input
                    type="number"
                    value={salesValue}
                    onChange={(e) => setSalesValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Useful Life (Years)
                  </label>
                  <input
                    type="number"
                    value={usefulLifeYears}
                    onChange={(e) => setUsefulLifeYears(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                {method !== "Unit of Production" ? (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={ratePercent}
                      onChange={(e) => setRatePercent(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Total Estimated Units
                      </label>
                      <input
                        type="number"
                        value={totalUnits}
                        onChange={(e) => setTotalUnits(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Units Produced (Period)
                      </label>
                      <input
                        type="number"
                        value={unitsProduced}
                        onChange={(e) =>
                          setUnitsProduced(Number(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveTransaction()}
                  disabled={saving}
                  style={{ background: activeTheme.background }}
                  className="rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
                >
                  {saving ? "Posting..." : `Post ${chargeType} Entry`}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateScheduleToDb}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Save Multi-Year Schedule
                </button>
              </div>
            </div>

            {/* Live Calculation Output Panel */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Live {chargeType} Result
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isIntangible
                      ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                  }`}
                >
                  {assetNature} • {chargeType}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-rose-50/80 p-3.5 dark:bg-rose-950/40">
                  <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    Period {chargeType}
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-rose-900 dark:text-white">
                    {formatINR(calcResult.periodDepreciation)}
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50/80 p-3.5 dark:bg-sky-950/40">
                  <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    Closing Book Value
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-sky-900 dark:text-white">
                    {formatINR(calcResult.closingWdv)}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isIntangible
                      ? "Amortisable Base (Cost − Residual)"
                      : "Depreciable Base (Cost − Scrap)"}
                  </span>
                  <span className="font-semibold">
                    {formatINR(calcResult.depreciableBase)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    {method === "Unit of Production"
                      ? `${chargeType} per Unit`
                      : "Effective Annual Rate"}
                  </span>
                  <span className="font-semibold">
                    {method === "Unit of Production"
                      ? `₹${calcResult.depPerUnit} / unit`
                      : `${calcResult.effectiveRatePercent}%`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Accumulated {chargeType}
                  </span>
                  <span className="font-semibold">
                    {formatINR(calcResult.accumulatedDep)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Scrap / Salvage Floor
                  </span>
                  <span className="font-semibold">{formatINR(scrapValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Expected Sales Value
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatINR(salesValue)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Projected Gain / (Loss) on Sale
                  </span>
                  <span
                    className={`font-bold ${
                      calcResult.projectedGainLossOnSale >= 0
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-red-600 dark:text-rose-400"
                    }`}
                  >
                    {calcResult.projectedGainLossOnSale >= 0 ? "+" : ""}
                    {formatINR(calcResult.projectedGainLossOnSale)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEPRECIATION SCHEDULE */}
      {tab === "schedule" && (
        <div className="space-y-5">
          {/* Live Projected Schedule Preview */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Multi-Year {chargeType} Projection (
                  {selectedAssetTag || "Select Asset"} • {assetNature} • {method})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Includes Opening Value, Annual {chargeType}, Residual / Scrap
                  Value &amp; Estimated Sales Value
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateScheduleToDb}
                disabled={saving}
                style={{ background: activeTheme.background }}
                className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                Persist Schedule to Table
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th className="px-4 py-2.5">Fiscal Year</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Rate %</th>
                    <th className="px-4 py-2.5">Opening Value</th>
                    <th className="px-4 py-2.5">Projected {chargeType}</th>
                    <th className="px-4 py-2.5">Accumulated</th>
                    <th className="px-4 py-2.5">Closing Value</th>
                    <th className="px-4 py-2.5">Residual / Scrap</th>
                    <th className="px-4 py-2.5">Est. Sales Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {liveSchedule.map((row) => (
                    <tr key={row.fiscalYear}>
                      <td className="px-4 py-2.5 font-semibold">
                        {row.fiscalYear}
                      </td>
                      <td className="px-4 py-2.5">{row.method}</td>
                      <td className="px-4 py-2.5">{row.ratePercent}%</td>
                      <td className="px-4 py-2.5">{formatINR(row.openingWdv)}</td>
                      <td className="px-4 py-2.5 font-semibold text-rose-700 dark:text-rose-400">
                        {formatINR(row.depreciationAmount)}
                      </td>
                      <td className="px-4 py-2.5">
                        {formatINR(row.accumulatedDep)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {formatINR(row.closingWdv)}
                      </td>
                      <td className="px-4 py-2.5">{formatINR(row.scrapValue)}</td>
                      <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        {formatINR(row.estimatedSalesValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Saved Schedule Records */}
          <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Saved Schedule Records ({filteredScheduleRows.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th className="px-4 py-3">Schedule No.</th>
                    <th className="px-4 py-3">Asset</th>
                    <th className="px-4 py-3">Nature / Charge</th>
                    <th className="px-4 py-3">FY</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Proj. Charge</th>
                    <th className="px-4 py-3">Proj. Closing</th>
                    <th className="px-4 py-3">Residual / Scrap</th>
                    <th className="px-4 py-3">Est. Sales</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredScheduleRows.map((s) => {
                    const rowNature = getRowNature(s);
                    const rowCharge =
                      String(s.charge_type || getChargeTypeForNature(rowNature));
                    return (
                    <tr key={String(s.id)}>
                      <td className="px-4 py-3 font-mono font-semibold text-[#7a1818] dark:text-rose-400">
                        {String(s.schedule_no)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{String(s.asset_tag)}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {String(s.asset_name)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            rowNature === "Intangible"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                          }`}
                        >
                          {rowNature} • {rowCharge}
                        </span>
                      </td>
                      <td className="px-4 py-3">{String(s.fiscal_year)}</td>
                      <td className="px-4 py-3">{String(s.method)}</td>
                      <td className="px-4 py-3 font-semibold text-rose-700 dark:text-rose-400">
                        {formatINR(Number(s.projected_depreciation_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatINR(Number(s.projected_closing_inr || 0))}
                      </td>
                      <td className="px-4 py-3">
                        {formatINR(Number(s.scrap_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 text-emerald-700 dark:text-emerald-400 font-semibold">
                        {formatINR(Number(s.sales_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSchedule(String(s.id))}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DEPRECIATION REPORTS */}
      {tab === "reports" && (
        <div className="space-y-5">
          <div className="flex justify-end gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Report</span>
            </button>
            <button
              type="button"
              onClick={handleExportReportCsv}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV Report</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
            {[
              {
                label: "Capitalized Cost",
                val: formatINR(reportStats.totalCapCost),
              },
              {
                label: "Net Book Value",
                val: formatINR(reportStats.totalBookVal),
              },
              {
                label: "Tangible Depreciation",
                val: formatINR(reportStats.totalTangibleDep),
              },
              {
                label: "Intangible Amortisation",
                val: formatINR(reportStats.totalIntangibleAmort),
              },
              {
                label: "Combined Dep. & Amort.",
                val: formatINR(reportStats.totalPostedDep),
              },
              {
                label: "Total Scrap / Residual",
                val: formatINR(reportStats.totalScrap),
              },
              {
                label: "Projected Sale Gain / Loss",
                val: formatINR(reportStats.projectedGainLoss),
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </div>
                <div className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          {/* Breakdown by Asset Nature (Tangible vs Intangible) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Tangible Depreciation vs. Intangible Amortisation Breakdown
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th className="px-4 py-3">Asset Nature</th>
                    <th className="px-4 py-3">Charge Type</th>
                    <th className="px-4 py-3">Entries</th>
                    <th className="px-4 py-3">Total Period Charge</th>
                    <th className="px-4 py-3">Total Closing Book Value</th>
                    <th className="px-4 py-3">Residual / Scrap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportStats.byNature.map((item) => (
                    <tr key={item.nature}>
                      <td className="px-4 py-3 font-bold">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.nature === "Intangible"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                          }`}
                        >
                          {item.nature}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {item.chargeLabel}
                      </td>
                      <td className="px-4 py-3">{item.count}</td>
                      <td className="px-4 py-3 font-semibold text-rose-700 dark:text-rose-400">
                        {formatINR(item.chargeTotal)}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatINR(item.closingTotal)}
                      </td>
                      <td className="px-4 py-3">{formatINR(item.scrapTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Combined Depreciation &amp; Amortisation by Method (SLM / WDV /
              Unit of Production)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Entries</th>
                    <th className="px-4 py-3">Total Depreciation</th>
                    <th className="px-4 py-3">Total Scrap Floor</th>
                    <th className="px-4 py-3">Total Est. Sales Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportStats.byMethod.map((m) => (
                    <tr key={m.method}>
                      <td className="px-4 py-3 font-bold">{m.method}</td>
                      <td className="px-4 py-3">{m.count}</td>
                      <td className="px-4 py-3 font-semibold text-rose-700 dark:text-rose-400">
                        {formatINR(m.depTotal)}
                      </td>
                      <td className="px-4 py-3">{formatINR(m.scrapTotal)}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(m.salesTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT DEPRECIATION MODAL WITH ASSET MASTER PICKER */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRow
                    ? `Edit ${chargeType} Transaction`
                    : `Create ${chargeType} from Asset Master`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Supports Tangible Depreciation (Companies Act / IT Act) &amp;
                  Intangible Amortisation (Ind AS 38 / AS 26)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveTransaction}
              className="p-6 space-y-4 max-h-[78vh] overflow-y-auto"
            >
              {/* Nature Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    Asset Nature &amp; Accounting Charge
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Auto-set when selecting an asset, or switch manually
                  </div>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(["Tangible", "Intangible"] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => applyNatureSwitch(n)}
                      style={
                        assetNature === n
                          ? { background: activeTheme.background }
                          : undefined
                      }
                      className={`rounded-md px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        assetNature === n
                          ? "text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                      }`}
                    >
                      {n === "Tangible"
                        ? "Tangible — Depreciation"
                        : "Intangible — Amortisation"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Asset Master Picker */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Asset Master Item *
                </label>
                <select
                  value={selectedAssetTag}
                  onChange={(e) => applyAssetDefaults(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">-- Select an Asset Master Item --</option>
                  {assets.map((a) => (
                    <option key={String(a.asset_tag)} value={String(a.asset_tag)}>
                      {String(a.asset_tag)} — {String(a.asset_name)} [
                      {String(a.asset_type ?? "Tangible")}] (Cost:{" "}
                      {formatINR(Number(a.purchase_value_inr || 0))}, Book:{" "}
                      {formatINR(Number(a.current_book_value_inr || 0))})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {isIntangible ? "Amortisation Rule" : "Depreciation Rule"}
                  </label>
                  <select
                    value={rule}
                    onChange={(e) =>
                      applyRulePreset(e.target.value as DepreciationRule)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <optgroup label="Tangible Assets — Depreciation">
                      {DEPRECIATION_RULE_PRESETS.filter(
                        (p) => p.assetNature === "Tangible"
                      ).map((p) => (
                        <option key={p.rule} value={p.rule}>
                          {p.rule}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Intangible Assets — Amortisation">
                      {DEPRECIATION_RULE_PRESETS.filter(
                        (p) => p.assetNature === "Intangible"
                      ).map((p) => (
                        <option key={p.rule} value={p.rule}>
                          {p.rule}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Method
                  </label>
                  <select
                    value={method}
                    onChange={(e) =>
                      setMethod(e.target.value as DepreciationMethod)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="SLM">SLM</option>
                    <option value="WDV">WDV</option>
                    <option value="Unit of Production">Unit of Production</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Convention
                  </label>
                  <select
                    value={convention}
                    onChange={(e) =>
                      setConvention(e.target.value as DepreciationConvention)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Pro-Rata Daily">Pro-Rata Daily</option>
                    <option value="Full Month">Full Month</option>
                    <option value="Half-Year (180 Days)">
                      Half-Year (180 Days)
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Fiscal Year
                  </label>
                  <input
                    type="text"
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Period Month
                  </label>
                  <input
                    type="text"
                    value={periodMonth}
                    onChange={(e) => setPeriodMonth(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(e.target.value as DepreciationFrequency)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Annually">Annually</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Capitalized Cost (₹)
                  </label>
                  <input
                    type="number"
                    value={capitalizedCost}
                    onChange={(e) => setCapitalizedCost(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Opening WDV (₹)
                  </label>
                  <input
                    type="number"
                    value={openingWdv}
                    onChange={(e) => setOpeningWdv(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Scrap Value (₹)
                  </label>
                  <input
                    type="number"
                    value={scrapValue}
                    onChange={(e) => setScrapValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Expected Sales Value (₹)
                  </label>
                  <input
                    type="number"
                    value={salesValue}
                    onChange={(e) => setSalesValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Useful Life (Years)
                  </label>
                  <input
                    type="number"
                    value={usefulLifeYears}
                    onChange={(e) => setUsefulLifeYears(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                {method !== "Unit of Production" ? (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={ratePercent}
                      onChange={(e) => setRatePercent(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Total Estimated Units
                      </label>
                      <input
                        type="number"
                        value={totalUnits}
                        onChange={(e) => setTotalUnits(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Units Produced (Period)
                      </label>
                      <input
                        type="number"
                        value={unitsProduced}
                        onChange={(e) =>
                          setUnitsProduced(Number(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Live Preview Box */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-slate-500">
                    Calculated {chargeType}:
                  </span>{" "}
                  <strong className="text-rose-700 dark:text-rose-400">
                    {formatINR(calcResult.periodDepreciation)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Closing Book Value:</span>{" "}
                  <strong>{formatINR(calcResult.closingWdv)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Est. Sale Gain/Loss:</span>{" "}
                  <strong
                    className={
                      calcResult.projectedGainLossOnSale >= 0
                        ? "text-emerald-700"
                        : "text-red-600"
                    }
                  >
                    {formatINR(calcResult.projectedGainLossOnSale)}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: activeTheme.background }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  {saving ? "Saving..." : `Save ${chargeType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
