"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

type NatureFilter = "All" | "Tangible" | "Intangible";

const CATEGORY_PRESETS = [
  {
    label: "Software License (Intangible)",
    asset_nature: "Intangible" as const,
    charge_type: "Amortisation",
    hsn_sac_code: "997331",
    depreciation_method: "SLM",
    accounting_standard: "Ind AS 38 / AS 26 (Intangible Amortisation)",
    companies_act_rate: 20,
    income_tax_rate: 40,
    useful_life_years: 5,
    residual_scrap_percent: 0,
    gl_account_hint: "GL-15100-INTANG-SW",
  },
  {
    label: "Patents & Trademarks (Intangible)",
    asset_nature: "Intangible" as const,
    charge_type: "Amortisation",
    hsn_sac_code: "997333",
    depreciation_method: "SLM",
    accounting_standard: "Ind AS 38 / AS 26 (Intangible Amortisation)",
    companies_act_rate: 10,
    income_tax_rate: 25,
    useful_life_years: 10,
    residual_scrap_percent: 0,
    gl_account_hint: "GL-15200-INTANG-PAT",
  },
  {
    label: "Technical Know-How (Intangible)",
    asset_nature: "Intangible" as const,
    charge_type: "Amortisation",
    hsn_sac_code: "998399",
    depreciation_method: "WDV",
    accounting_standard: "Income Tax Act Sec. 32(1)(ii) / Ind AS 38",
    companies_act_rate: 12.5,
    income_tax_rate: 25,
    useful_life_years: 8,
    residual_scrap_percent: 0,
    gl_account_hint: "GL-15300-INTANG-KNH",
  },
  {
    label: "Plant & Machinery (Tangible)",
    asset_nature: "Tangible" as const,
    charge_type: "Depreciation",
    hsn_sac_code: "8457",
    depreciation_method: "WDV",
    accounting_standard: "Ind AS 16 / Companies Act Schedule II",
    companies_act_rate: 18.1,
    income_tax_rate: 15,
    useful_life_years: 15,
    residual_scrap_percent: 5,
    gl_account_hint: "GL-14100-PLANT-MCH",
  },
];

export function CategoryWorkspace() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [rows, setRows] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [natureFilter, setNatureFilter] = useState<NatureFilter>("All");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<RecordRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [categoryCode, setCategoryCode] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [assetNature, setAssetNature] = useState<"Tangible" | "Intangible">(
    "Tangible"
  );
  const [chargeType, setChargeType] = useState<"Depreciation" | "Amortisation">(
    "Depreciation"
  );
  const [hsnSacCode, setHsnSacCode] = useState("");
  const [method, setMethod] = useState("WDV");
  const [standard, setStandard] = useState(
    "Ind AS 16 / Companies Act Schedule II"
  );
  const [companiesRate, setCompaniesRate] = useState(18.1);
  const [itRate, setItRate] = useState(15);
  const [usefulLife, setUsefulLife] = useState(15);
  const [residualPercent, setResidualPercent] = useState(5);
  const [glHint, setGlHint] = useState("");
  const [status, setStatus] = useState("Active");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/modules/AssetCategory");
      const data = await res.json();
      setRows(Array.isArray(data.rows) ? data.rows : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function handleNatureSwitch(next: "Tangible" | "Intangible") {
    setAssetNature(next);
    if (next === "Intangible") {
      setChargeType("Amortisation");
      setMethod("SLM");
      setStandard("Ind AS 38 / AS 26 (Intangible Amortisation)");
      setResidualPercent(0);
      setCompaniesRate(20);
      setItRate(25);
      setUsefulLife(5);
      if (!hsnSacCode || hsnSacCode === "8457") setHsnSacCode("997331");
      if (!glHint || glHint.startsWith("GL-14")) setGlHint("GL-15100-INTANG");
    } else {
      setChargeType("Depreciation");
      setMethod("WDV");
      setStandard("Ind AS 16 / Companies Act Schedule II");
      setResidualPercent(5);
      setCompaniesRate(18.1);
      setItRate(15);
      setUsefulLife(15);
      if (!hsnSacCode || hsnSacCode.startsWith("99")) setHsnSacCode("8457");
      if (!glHint || glHint.startsWith("GL-15")) setGlHint("GL-14100-PLANT");
    }
  }

  function applyPreset(preset: (typeof CATEGORY_PRESETS)[number]) {
    setAssetNature(preset.asset_nature);
    setChargeType(
      preset.charge_type === "Amortisation" ? "Amortisation" : "Depreciation"
    );
    setHsnSacCode(preset.hsn_sac_code);
    setMethod(preset.depreciation_method);
    setStandard(preset.accounting_standard);
    setCompaniesRate(preset.companies_act_rate);
    setItRate(preset.income_tax_rate);
    setUsefulLife(preset.useful_life_years);
    setResidualPercent(preset.residual_scrap_percent);
    setGlHint(preset.gl_account_hint);
  }

  function openCreate(defaultNature: "Tangible" | "Intangible" = "Tangible") {
    setEditingRow(null);
    setCategoryCode(`CAT-${rows.length + 101}`);
    setCategoryName("");
    setStatus("Active");
    handleNatureSwitch(defaultNature);
    setModalOpen(true);
  }

  useAiNewTrigger("AssetCategory", () => openCreate("Tangible"));

  function openEdit(row: RecordRow) {
    setEditingRow(row);
    const nat =
      String(row.asset_nature || "Tangible") === "Intangible"
        ? "Intangible"
        : "Tangible";
    setCategoryCode(String(row.category_code ?? ""));
    setCategoryName(String(row.category_name ?? ""));
    setAssetNature(nat);
    setChargeType(
      String(row.charge_type || (nat === "Intangible" ? "Amortisation" : "Depreciation")) ===
        "Amortisation"
        ? "Amortisation"
        : "Depreciation"
    );
    setHsnSacCode(String(row.hsn_sac_code ?? ""));
    setMethod(String(row.depreciation_method ?? "WDV"));
    setStandard(
      String(
        row.accounting_standard ??
          (nat === "Intangible"
            ? "Ind AS 38 / AS 26 (Intangible Amortisation)"
            : "Ind AS 16 / Companies Act Schedule II")
      )
    );
    setCompaniesRate(Number(row.companies_act_rate ?? 0));
    setItRate(Number(row.income_tax_rate ?? 0));
    setUsefulLife(Number(row.useful_life_years ?? 10));
    setResidualPercent(
      Number(row.residual_scrap_percent ?? (nat === "Intangible" ? 0 : 5))
    );
    setGlHint(String(row.gl_account_hint ?? ""));
    setStatus(String(row.status ?? "Active"));
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        category_code: categoryCode,
        category_name: categoryName,
        asset_nature: assetNature,
        charge_type: chargeType,
        hsn_sac_code: hsnSacCode,
        depreciation_method: method,
        accounting_standard: standard,
        companies_act_rate: companiesRate,
        income_tax_rate: itRate,
        useful_life_years: usefulLife,
        residual_scrap_percent: residualPercent,
        gl_account_hint: glHint,
        status,
      };

      const res = await fetch("/api/modules/AssetCategory", {
        method: editingRow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingRow ? { id: editingRow.id, ...payload } : payload
        ),
      });

      if (res.ok) {
        setModalOpen(false);
        setNotice(
          `Saved ${assetNature} category ${categoryCode} (${chargeType} • ${method}).`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadCategories();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/modules/AssetCategory?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadCategories();
  }

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const nat = String(r.asset_nature || "Tangible");
      if (natureFilter !== "All" && nat !== natureFilter) return false;
      if (!q) return true;
      return Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [rows, natureFilter, search]);

  const counts = useMemo(() => {
    const tangible = rows.filter(
      (r) => String(r.asset_nature || "Tangible") === "Tangible"
    ).length;
    const intangible = rows.filter(
      (r) => String(r.asset_nature || "") === "Intangible"
    ).length;
    const active = rows.filter((r) => String(r.status) === "Active").length;
    return { total: rows.length, tangible, intangible, active };
  }, [rows]);

  function handleExportCsv() {
    if (rows.length === 0) return;
    const keys = Object.keys(rows[0]);
    const lines = [
      keys.join(","),
      ...rows.map((r) =>
        keys
          .map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AssetCategory_Tangible_Intangible.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ErpShell activeModuleId="AssetCategory">
      {/* Header Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <Tags className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {t.modules.AssetCategory?.name ?? "Asset Category"}
                </h1>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Tangible (Depreciation) • Intangible (Amortisation)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Classify Tangible &amp; Intangible Assets with HSN/SAC codes,
                Companies Act / Ind AS 38 rules, and default rates
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.backToDashboard}</span>
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openCreate(
                  natureFilter === "Intangible" ? "Intangible" : "Tangible"
                )
              }
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Category</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
          {(
            [
              { id: "All", label: `All Categories (${counts.total})`, icon: Layers },
              {
                id: "Tangible",
                label: `Tangible — Depreciation (${counts.tangible})`,
                icon: Cpu,
              },
              {
                id: "Intangible",
                label: `Intangible — Amortisation (${counts.intangible})`,
                icon: Sparkles,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = natureFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setNatureFilter(item.id)}
                style={
                  active ? { background: activeTheme.background } : undefined
                }
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { label: "Total Categories", val: counts.total },
          { label: "Tangible (Depreciation)", val: counts.tangible },
          { label: "Intangible (Amortisation)", val: counts.intangible },
          { label: "Active Classes", val: counts.active },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {k.label}
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {k.val}
            </div>
          </div>
        ))}
      </div>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Categories Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, name, HSN/SAC, rule..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="text-xs text-slate-500">
            Showing <strong>{filteredRows.length}</strong> of {rows.length}{" "}
            categories
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category Name</th>
                <th className="px-4 py-3">Nature</th>
                <th className="px-4 py-3">Charge Type</th>
                <th className="px-4 py-3">HSN / SAC</th>
                <th className="px-4 py-3">Method &amp; Rule</th>
                <th className="px-4 py-3">Book / IT Rate</th>
                <th className="px-4 py-3">Life / Scrap</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    Loading categories...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No asset categories found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => {
                  const nat = String(r.asset_nature || "Tangible");
                  const charge = String(
                    r.charge_type ||
                      (nat === "Intangible" ? "Amortisation" : "Depreciation")
                  );
                  return (
                    <tr
                      key={String(r.id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#7a1818] dark:text-rose-400 whitespace-nowrap">
                        {String(r.category_code)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        <div>{String(r.category_name)}</div>
                        {r.gl_account_hint && (
                          <div className="text-[10px] font-mono text-slate-400">
                            {String(r.gl_account_hint)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            nat === "Intangible"
                              ? "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800"
                              : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800"
                          }`}
                        >
                          {nat}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            charge === "Amortisation"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {charge}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        {String(r.hsn_sac_code)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">
                          {String(r.depreciation_method)}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[190px]">
                          {String(
                            r.accounting_standard ??
                              (nat === "Intangible"
                                ? "Ind AS 38 / AS 26"
                                : "Ind AS 16 / Schedule II")
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div>
                          Book: <strong>{String(r.companies_act_rate)}%</strong>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          IT Act: {String(r.income_tax_rate)}%
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div>{String(r.useful_life_years)} yrs</div>
                        <div className="text-[10px] text-slate-400">
                          Residual:{" "}
                          {String(
                            r.residual_scrap_percent ??
                              (nat === "Intangible" ? 0 : 5)
                          )}
                          %
                        </div>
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
                            onClick={() => openEdit(r)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(String(r.id))}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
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

      {/* CREATE / EDIT TANGIBLE & INTANGIBLE CATEGORY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRow
                    ? `Edit Category: ${categoryCode}`
                    : "Create Tangible / Intangible Asset Category"}
                </h2>
                <p className="text-xs text-slate-500">
                  Configure Depreciation (Tangible) or Amortisation (Intangible)
                  rules, rates &amp; HSN/SAC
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
              onSubmit={handleSave}
              className="p-6 space-y-4 max-h-[78vh] overflow-y-auto"
            >
              {/* Tangible vs Intangible Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">
                    Asset Nature &amp; Charge Type
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Tangible uses Depreciation; Intangible uses Amortisation
                  </div>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white dark:border-slate-700 dark:bg-slate-800">
                  {(["Tangible", "Intangible"] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleNatureSwitch(n)}
                      style={
                        assetNature === n
                          ? { background: activeTheme.background, color: "#fff" }
                          : undefined
                      }
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        assetNature === n
                          ? "shadow-sm"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {n === "Tangible"
                        ? "Tangible (Depreciation)"
                        : "Intangible (Amortisation)"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    + {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Category Code *
                  </label>
                  <input
                    required
                    value={categoryCode}
                    onChange={(e) => setCategoryCode(e.target.value)}
                    placeholder="CAT-SWL"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Category Name *
                  </label>
                  <input
                    required
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="Enterprise Software Licenses"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    {assetNature === "Intangible" ? "SAC Code *" : "HSN Code *"}
                  </label>
                  <input
                    required
                    value={hsnSacCode}
                    onChange={(e) => setHsnSacCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    {chargeType} Method *
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="SLM">SLM (Straight Line)</option>
                    <option value="WDV">WDV (Written Down Value)</option>
                    <option value="Unit of Production">
                      Unit of Production / Usage
                    </option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">
                    Accounting Rule / Standard
                  </label>
                  <input
                    value={standard}
                    onChange={(e) => setStandard(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Companies Act Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={companiesRate}
                    onChange={(e) => setCompaniesRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Income Tax Act Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={itRate}
                    onChange={(e) => setItRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Useful Life (Years)
                  </label>
                  <input
                    type="number"
                    value={usefulLife}
                    onChange={(e) => setUsefulLife(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Residual / Scrap Value (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={residualPercent}
                    onChange={(e) => setResidualPercent(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Default GL Account
                  </label>
                  <input
                    value={glHint}
                    onChange={(e) => setGlHint(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: activeTheme.background }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
