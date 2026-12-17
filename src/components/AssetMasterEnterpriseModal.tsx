"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Layers,
  QrCode,
  X,
} from "lucide-react";
import {
  ASSET_MASTER_SECTIONS,
  CONNECTED_ASSET_MASTER_MODULES,
  formatINR,
  getModuleById,
  getModuleDisplayName,
} from "@/lib/asset-modules";
import { useTheme } from "@/components/ThemeProvider";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

interface AssetMasterEnterpriseModalProps {
  open: boolean;
  mode: "create" | "edit" | "view";
  initialRow: RecordRow | null;
  defaultAssetTag: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function AssetMasterEnterpriseModal({
  open,
  mode,
  initialRow,
  defaultAssetTag,
  onClose,
  onSaved,
}: AssetMasterEnterpriseModalProps) {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [activeSectionCode, setActiveSectionCode] = useState<string>("01");
  const [showAllSections, setShowAllSections] = useState(false);
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [connectedData, setConnectedData] = useState<
    Record<string, RecordRow[]>
  >({});
  const [employees, setEmployees] = useState<RecordRow[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setActiveSectionCode("01");
    setShowAllSections(mode === "view");
    fetch("/api/modules/EmployeeMaster")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.rows)) setEmployees(d.rows);
      })
      .catch(() => {});

    const init: Record<string, string> = {};
    for (const sec of ASSET_MASTER_SECTIONS) {
      for (const f of sec.fields) {
        if (initialRow && initialRow[f.key] !== undefined && initialRow[f.key] !== null) {
          init[f.key] = String(initialRow[f.key]);
        } else if (f.key === "asset_tag" && !initialRow) {
          init[f.key] = defaultAssetTag;
        } else if (f.key === "asset_code" && !initialRow) {
          init[f.key] = defaultAssetTag.replace("AST", "AM");
        } else if (f.type === "select" && f.options?.length) {
          init[f.key] = f.options[0];
        } else if (f.type === "date" && !initialRow && f.required) {
          init[f.key] = new Date().toISOString().slice(0, 10);
        } else if (!init[f.key]) {
          init[f.key] = "";
        }
      }
    }
    setFormState(init);

    const tag = String(initialRow?.asset_tag ?? "");
    if (tag) {
      fetch(`/api/asset-360/${encodeURIComponent(tag)}`)
        .then((r) => r.json())
        .then((data) => {
          if (data?.connected) {
            setConnectedData(data.connected);
            // Pre-populate linked section fields if empty on AssetMaster
            setFormState((prev) => {
              const merged = { ...prev };
              const fin = (data.connected.AssetFinancial?.[0] ?? {}) as RecordRow;
              const acc = (data.connected.AssetAccounting?.[0] ?? {}) as RecordRow;
              const locH = (data.connected.AssetLocationHistory?.[0] ?? {}) as RecordRow;
              const wrn = (data.connected.AssetWarranty?.[0] ?? {}) as RecordRow;
              const ins = (data.connected.AssetInsurance?.[0] ?? {}) as RecordRow;
              const mnt = (data.connected.AssetMaintenance?.[0] ?? {}) as RecordRow;

              const overlay: Record<string, unknown> = {
                capitalized_cost_inr: fin.capitalized_cost_inr,
                additional_cost_inr: fin.additional_cost_inr,
                salvage_value_inr: fin.salvage_value_inr,
                useful_life_years: fin.useful_life_years,
                depreciation_area: fin.depreciation_area,
                depreciation_method: fin.depreciation_method,
                accumulated_depreciation_inr: fin.accumulated_depreciation_inr,
                dep_start_date: fin.dep_start_date,
                dep_frequency: fin.frequency,
                dep_convention: fin.convention,
                fiscal_year: fin.fiscal_year,
                asset_gl_account: acc.asset_gl_account,
                accumulated_dep_account: acc.accumulated_dep_account,
                depreciation_expense_account: acc.depreciation_expense_account,
                disposal_account: acc.disposal_account,
                cost_center: acc.cost_center,
                profit_center: acc.profit_center,
                branch: acc.branch ?? locH.branch,
                company: locH.company,
                building: locH.building,
                floor: locH.floor,
                room: locH.room,
                department: locH.department,
                warehouse: locH.warehouse,
                bin_location: locH.bin_location,
                gps_coordinates: locH.gps_coordinates,
                warranty_provider: wrn.warranty_provider,
                warranty_start_date: wrn.warranty_start_date,
                warranty_end_date: wrn.warranty_end_date,
                warranty_period: wrn.warranty_period,
                warranty_document: wrn.warranty_document,
                service_contact: wrn.service_contact,
                insurer_name: ins.insurer_name,
                policy_no: ins.policy_no,
                sum_insured_inr: ins.sum_insured_inr,
                premium_inr: ins.premium_inr,
                ins_start_date: ins.start_date,
                ins_expiry_date: ins.expiry_date,
                insurance_documents: ins.insurance_documents,
                maintenance_type: mnt.maintenance_type,
                service_interval: mnt.service_interval,
                last_service_date: mnt.last_service_date,
                next_service_date: mnt.scheduled_date,
                maintenance_vendor: mnt.technician_vendor,
                maintenance_cost_inr: mnt.cost_inr,
              };

              for (const [k, v] of Object.entries(overlay)) {
                if (v !== undefined && v !== null && !merged[k]) {
                  merged[k] = String(v);
                }
              }
              return merged;
            });
          }
        })
        .catch(() => {});
    } else {
      setConnectedData({});
    }
  }, [open, mode, initialRow, defaultAssetTag]);

  if (!open) return null;

  const isReadOnly = mode === "view";
  const assetTag = formState.asset_tag || defaultAssetTag;
  const assetName = formState.asset_name || "New Industrial Asset";

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    try {
      const payload: Record<string, string | number> = {};
      for (const sec of ASSET_MASTER_SECTIONS) {
        for (const f of sec.fields) {
          const val = formState[f.key] ?? "";
          if (f.type === "currency" || f.type === "number") {
            payload[f.key] = Number(val || 0);
          } else {
            payload[f.key] = val;
          }
        }
      }

      const method = mode === "edit" && initialRow?.id ? "PUT" : "POST";
      const body =
        method === "PUT" ? { id: initialRow?.id, ...payload } : payload;

      const res = await fetch("/api/modules/AssetMaster", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        // Auto-sync connected sub-modules on new creation when key fields are provided
        if (method === "POST") {
          const syncCalls: Promise<unknown>[] = [];
          if (formState.purchase_value_inr || formState.capitalized_cost_inr) {
            syncCalls.push(
              fetch("/api/modules/AssetFinancial", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  financial_no: `FIN-${Date.now().toString().slice(-5)}`,
                  asset_tag: assetTag,
                  asset_name: assetName,
                  purchase_cost_inr: Number(formState.purchase_value_inr || 0),
                  capitalized_cost_inr: Number(
                    formState.capitalized_cost_inr ||
                      formState.purchase_value_inr ||
                      0
                  ),
                  additional_cost_inr: Number(formState.additional_cost_inr || 0),
                  salvage_value_inr: Number(formState.salvage_value_inr || 0),
                  useful_life_years: Number(formState.useful_life_years || 10),
                  depreciation_area:
                    formState.depreciation_area || "Companies Act (Book)",
                  depreciation_method: formState.depreciation_method || "WDV",
                  accumulated_depreciation_inr: Number(
                    formState.accumulated_depreciation_inr || 0
                  ),
                  net_book_value_inr: Number(
                    formState.current_book_value_inr ||
                      formState.purchase_value_inr ||
                      0
                  ),
                  dep_start_date:
                    formState.dep_start_date ||
                    formState.capitalization_date ||
                    new Date().toISOString().slice(0, 10),
                  frequency: formState.dep_frequency || "Monthly",
                  convention: formState.dep_convention || "Pro-Rata Daily",
                  fiscal_year: formState.fiscal_year || "FY 2026-27",
                  status: "Active",
                }),
              })
            );
          }

          if (formState.asset_gl_account) {
            syncCalls.push(
              fetch("/api/modules/AssetAccounting", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  accounting_no: `ACC-${Date.now().toString().slice(-5)}`,
                  asset_tag: assetTag,
                  asset_name: assetName,
                  asset_gl_account: formState.asset_gl_account,
                  accumulated_dep_account:
                    formState.accumulated_dep_account || "GL-14900-ACC-DEP",
                  depreciation_expense_account:
                    formState.depreciation_expense_account || "GL-54100-DEP-EXP",
                  disposal_account:
                    formState.disposal_account || "GL-49200-ASSET-DISP",
                  cost_center: formState.cost_center || "CC-MAIN-01",
                  profit_center: formState.profit_center || "PC-MFG-01",
                  branch: formState.branch || "Main Plant",
                  status: "Mapped",
                }),
              })
            );
          }

          if (formState.building || formState.branch) {
            syncCalls.push(
              fetch("/api/modules/AssetLocationHistory", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  history_no: `LH-${Date.now().toString().slice(-5)}`,
                  asset_tag: assetTag,
                  asset_name: assetName,
                  company: formState.company || "NEXORA ASSET ONE PVT LTD",
                  branch: formState.branch || "Main Plant",
                  building: formState.building || "Production Hall",
                  floor: formState.floor || "Ground Floor",
                  room: formState.room || "",
                  department: formState.department || "Operations",
                  warehouse: formState.warehouse || "",
                  bin_location: formState.bin_location || "",
                  gps_coordinates: formState.gps_coordinates || "",
                  effective_date: new Date().toISOString().slice(0, 10),
                  status: "Current",
                }),
              })
            );
          }

          if (formState.warranty_provider) {
            syncCalls.push(
              fetch("/api/modules/AssetWarranty", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  warranty_no: `WRN-${Date.now().toString().slice(-5)}`,
                  asset_tag: assetTag,
                  asset_name: assetName,
                  warranty_provider: formState.warranty_provider,
                  warranty_start_date:
                    formState.warranty_start_date ||
                    new Date().toISOString().slice(0, 10),
                  warranty_end_date:
                    formState.warranty_end_date ||
                    new Date().toISOString().slice(0, 10),
                  warranty_period: formState.warranty_period || "12 Months",
                  warranty_document: formState.warranty_document || "",
                  service_contact: formState.service_contact || "OEM Support",
                  status: "Active",
                }),
              })
            );
          }

          await Promise.all(syncCalls);
        }

        await onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  const visibleSections = showAllSections
    ? ASSET_MASTER_SECTIONS
    : ASSET_MASTER_SECTIONS.filter((s) => s.code === activeSectionCode);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Top Modal Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {mode === "create"
                    ? "New Asset Master — 18-Section Enterprise Structure"
                    : mode === "edit"
                    ? `Edit Asset Master: ${assetTag}`
                    : `360° Asset Profile: ${assetTag}`}
                </h2>
                {formState.qr_code && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <QrCode className="h-3 w-3" />
                    {formState.qr_code}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {assetName} • Net Book Value:{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatINR(Number(formState.current_book_value_inr || 0))}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllSections((v) => !v)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              {showAllSections ? "Section-by-Section View" : "View All 18 Sections"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Connected 8 Asset Master Modules Strip */}
        <div className="shrink-0 border-b border-slate-200 bg-slate-50/80 px-6 py-2.5 dark:border-slate-800 dark:bg-slate-950/60 overflow-x-auto">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Connected Modules:
            </span>
            {CONNECTED_ASSET_MASTER_MODULES.map((modId) => {
              const modCfg = getModuleById(modId);
              const count = connectedData[modId]?.length ?? 0;
              const label = t.modules[modId]?.name ?? getModuleDisplayName(modId);
              return (
                <Link
                  key={modId}
                  href={
                    modId === "AssetMaster"
                      ? "/modules/AssetMaster"
                      : `/modules/${modId}?asset_tag=${encodeURIComponent(assetTag)}`
                  }
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 shrink-0 transition"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      modCfg?.tintBg ?? "bg-slate-200"
                    }`}
                    style={{ backgroundColor: modCfg?.accentHex }}
                  />
                  <span>{label}</span>
                  {initialRow && (
                    <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {count}
                    </span>
                  )}
                  <ExternalLink className="h-2.5 w-2.5 text-slate-400" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Body: Left 18-Section Index + Right Fields */}
        <form
          onSubmit={handleSaveAll}
          className="flex flex-1 min-h-0 flex-col md:flex-row"
        >
          {/* Left 18-Section Navigator */}
          <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-3 space-y-1 bg-slate-50/40 dark:bg-slate-950/30">
            {ASSET_MASTER_SECTIONS.map((sec) => {
              const isSelected = !showAllSections && activeSectionCode === sec.code;
              const filledCount = sec.fields.filter(
                (f) => String(formState[f.key] ?? "").trim() !== ""
              ).length;

              return (
                <button
                  key={sec.code}
                  type="button"
                  onClick={() => {
                    setShowAllSections(false);
                    setActiveSectionCode(sec.code);
                  }}
                  style={
                    isSelected
                      ? {
                          background: activeTheme.background,
                          backgroundColor: activeTheme.primary,
                          color: "#ffffff",
                        }
                      : undefined
                  }
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition cursor-pointer ${
                    isSelected
                      ? "text-white font-semibold shadow-sm"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="truncate">
                    <span className="font-mono opacity-75 mr-1.5">
                      {sec.code}
                    </span>
                    {sec.title}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {filledCount}/{sec.fields.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Form Fields Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {visibleSections.map((sec) => (
              <div
                key={sec.code}
                className="rounded-xl border border-slate-200/90 p-5 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ background: activeTheme.background }}
                      className="rounded-md px-2 py-0.5 text-[11px] font-mono font-bold text-white"
                    >
                      {sec.code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {sec.title}
                    </h3>
                  </div>

                  {sec.linkedModule && sec.linkedModule !== "AssetMaster" && (
                    <Link
                      href={`/modules/${sec.linkedModule}?asset_tag=${encodeURIComponent(
                        assetTag
                      )}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:underline dark:text-sky-400"
                    >
                      <span>
                        Module:{" "}
                        {t.modules[sec.linkedModule]?.name ??
                          getModuleDisplayName(sec.linkedModule)}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>

                {sec.code === "08" && !isReadOnly && employees.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Quick Auto-Fill from Employee Master
                    </label>
                    <select
                      value={formState.employee_id ?? ""}
                      onChange={(e) => {
                        const emp = employees.find(
                          (item) => String(item.employee_id) === e.target.value
                        );
                        if (!emp) return;
                        setFormState((prev) => ({
                          ...prev,
                          employee_id: String(emp.employee_id ?? ""),
                          employee_name: String(emp.employee_name ?? ""),
                          assigned_department: String(emp.department ?? ""),
                          custodian: String(emp.employee_name ?? ""),
                          responsible_person: String(
                            emp.reporting_manager ?? prev.responsible_person ?? ""
                          ),
                        }));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">
                        -- Select Employee from Employee Master --
                      </option>
                      {employees.map((emp) => (
                        <option
                          key={String(emp.employee_id)}
                          value={String(emp.employee_id)}
                        >
                          {String(emp.employee_id)} — {String(emp.employee_name)}{" "}
                          ({String(emp.department)} • {String(emp.location_code)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sec.fields.map((field) => (
                    <div key={`${sec.code}-${field.key}`}>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 ml-0.5">*</span>
                        )}
                      </label>
                      {field.type === "select" ? (
                        <select
                          disabled={isReadOnly}
                          value={formState[field.key] ?? ""}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-900"
                        >
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          disabled={isReadOnly}
                          type={
                            field.type === "currency" || field.type === "number"
                              ? "number"
                              : field.type === "date"
                              ? "date"
                              : "text"
                          }
                          step={
                            field.type === "currency" || field.type === "number"
                              ? "any"
                              : undefined
                          }
                          value={formState[field.key] ?? ""}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          required={field.required && !isReadOnly}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-900"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="shrink-0 flex items-center justify-between border-t border-slate-200 px-6 py-3.5 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>
              Connected across all 8 Asset Master modules (18 sections)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {isReadOnly ? t.close : t.cancelLabel}
            </button>
            {!isReadOnly && (
              <button
                type="button"
                onClick={handleSaveAll}
                disabled={saving}
                style={{ background: activeTheme.background }}
                className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? t.savingLabel
                  : mode === "edit"
                  ? t.updateRecordLabel
                  : t.saveRecordLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
