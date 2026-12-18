"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Eye,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { ModuleIcon } from "@/components/ModuleIcon";
import { AssetMasterEnterpriseModal } from "@/components/AssetMasterEnterpriseModal";
import { AcquisitionWorkspace } from "@/components/AcquisitionWorkspace";
import { CategoryWorkspace } from "@/components/CategoryWorkspace";
import { DepreciationWorkspace } from "@/components/DepreciationWorkspace";
import { DisposalWorkspace } from "@/components/DisposalWorkspace";
import { EmployeeWorkspace } from "@/components/EmployeeWorkspace";
import { buildAutoFillFromAsset360 } from "@/lib/asset-autofill";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { useTheme } from "@/components/ThemeProvider";
import { getTranslations } from "@/lib/i18n";
import {
  ASSET_MODULES,
  CONNECTED_ASSET_MASTER_MODULES,
  formatINR,
  getModuleById,
  getModuleDisplayName,
} from "@/lib/asset-modules";
import type { RecordRow } from "@/lib/seed-data";

function getStatusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (
    s.includes("active") ||
    s.includes("completed") ||
    s.includes("verified") ||
    s.includes("valid") ||
    s.includes("approved") ||
    s.includes("posted") ||
    s.includes("capitalized") ||
    s.includes("operational") ||
    s.includes("assigned") ||
    s.includes("mapped") ||
    s.includes("current")
  ) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
  }
  if (
    s.includes("pending") ||
    s.includes("scheduled") ||
    s.includes("progress") ||
    s.includes("transit") ||
    s.includes("renewal") ||
    s.includes("expiring") ||
    s.includes("open")
  ) {
    return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
  }
  if (
    s.includes("overdue") ||
    s.includes("rejected") ||
    s.includes("expired") ||
    s.includes("critical") ||
    s.includes("missing") ||
    s.includes("damaged")
  ) {
    return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800";
  }
  return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
}

function SearchAssetTagReader({
  onTag,
}: {
  onTag: (tag: string) => void;
}) {
  const sp = useSearchParams();
  const tag = sp.get("asset_tag") ?? "";
  useEffect(() => {
    onTag(tag);
  }, [tag, onTag]);
  return null;
}

export default function ModuleDocumentPage() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);
  const params = useParams<{ table: string }>();
  const router = useRouter();

  const mod = getModuleById(params.table ?? "");
  const [assetTagFilter, setAssetTagFilter] = useState("");

  const [rows, setRows] = useState<RecordRow[]>([]);
  const [masterAssets, setMasterAssets] = useState<RecordRow[]>([]);
  const [masterEmployees, setMasterEmployees] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<RecordRow | null>(null);
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // AssetMaster 18-Section Enterprise Modal state
  const [enterpriseOpen, setEnterpriseOpen] = useState(false);
  const [enterpriseMode, setEnterpriseMode] = useState<
    "create" | "edit" | "view"
  >("view");
  const [enterpriseRow, setEnterpriseRow] = useState<RecordRow | null>(null);
  const openCreateTriggerRef = useRef<() => void>(() => {});

  useAiNewTrigger(mod?.id ?? "", () => openCreateTriggerRef.current());

  const loadRecords = useCallback(async () => {
    if (!mod) return;
    setLoading(true);
    try {
      const [res, astRes, empRes] = await Promise.all([
        fetch(`/api/modules/${mod.id}`),
        fetch("/api/modules/AssetMaster"),
        fetch("/api/modules/EmployeeMaster"),
      ]);
      const data = await res.json();
      const astData = await astRes.json();
      const empData = await empRes.json();
      setRows(Array.isArray(data.rows) ? data.rows : []);
      setMasterAssets(Array.isArray(astData.rows) ? astData.rows : []);
      setMasterEmployees(Array.isArray(empData.rows) ? empData.rows : []);
    } finally {
      setLoading(false);
    }
  }, [mod]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const tableFields = useMemo(
    () => (mod ? mod.fields.filter((f) => f.showInTable !== false) : []),
    [mod]
  );

  const filteredRows = useMemo(() => {
    let base = rows;
    if (assetTagFilter) {
      const tagLower = assetTagFilter.toLowerCase();
      base = base.filter(
        (r) => String(r.asset_tag ?? "").toLowerCase() === tagLower
      );
    }
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter((row) =>
      Object.values(row).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [rows, search, assetTagFilter]);

  if (mod && mod.id === "AssetCategory") {
    return <CategoryWorkspace />;
  }

  if (mod && mod.id === "EmployeeMaster") {
    return <EmployeeWorkspace />;
  }

  if (mod && mod.id === "AssetDisposal") {
    return <DisposalWorkspace />;
  }

  if (mod && mod.id === "AssetAcquisition") {
    return (
      <>
        <Suspense fallback={null}>
          <SearchAssetTagReader onTag={setAssetTagFilter} />
        </Suspense>
        <AcquisitionWorkspace />
      </>
    );
  }

  if (mod && (mod.id === "AssetDepreciation" || mod.id === "DepreciationSchedule")) {
    return (
      <>
        <Suspense fallback={null}>
          <SearchAssetTagReader onTag={setAssetTagFilter} />
        </Suspense>
        <DepreciationWorkspace
          initialTab={
            mod.id === "DepreciationSchedule" ? "schedule" : "transactions"
          }
          activeModuleId={mod.id}
          assetTagFilter={assetTagFilter}
        />
      </>
    );
  }

  if (!mod) {
    return (
      <ErpShell>
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Module Not Found
          </h1>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {ASSET_MODULES.map((m) => (
              <Link
                key={m.id}
                href={`/modules/${m.id}`}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.modules[m.id]?.name ?? getModuleDisplayName(m.id)}
              </Link>
            ))}
          </div>
        </div>
      </ErpShell>
    );
  }

  const isAssetMaster = mod.id === "AssetMaster";
  const isConnectedModule = (
    CONNECTED_ASSET_MASTER_MODULES as readonly string[]
  ).includes(mod.id);

  const loc = t.modules[mod.id];
  const displayName = loc?.name ?? getModuleDisplayName(mod.id);
  const displayPurpose = loc?.purpose ?? mod.purpose;
  const displaySubLabel = loc?.subLabel ?? mod.subLabel;
  const displayGroup = t.groups[mod.group] ?? mod.group;

  function applyRelatedEmployeeDetails(empId: string) {
    if (!mod || !empId) return;
    const emp = masterEmployees.find((e) => String(e.employee_id) === empId);
    if (!emp) return;
    const fieldKeys = new Set(mod.fields.map((f) => f.key));
    const patch: Record<string, string> = {};
    if (fieldKeys.has("employee_id")) patch.employee_id = String(emp.employee_id ?? "");
    if (fieldKeys.has("employee_name")) patch.employee_name = String(emp.employee_name ?? "");
    if (fieldKeys.has("department")) patch.department = String(emp.department ?? "");
    if (fieldKeys.has("assigned_department")) patch.assigned_department = String(emp.department ?? "");
    if (fieldKeys.has("custodian_name")) patch.custodian_name = String(emp.employee_name ?? "");
    if (fieldKeys.has("assigned_to")) patch.assigned_to = String(emp.employee_name ?? "");
    if (fieldKeys.has("verified_by")) patch.verified_by = String(emp.employee_name ?? "");
    if (fieldKeys.has("requested_by")) patch.requested_by = String(emp.employee_name ?? "");
    if (fieldKeys.has("location_code")) patch.location_code = String(emp.location_code ?? "");
    setFormState((prev) => ({ ...prev, ...patch }));
  }

  async function applyRelatedAssetDetails(tag: string) {
    if (!mod || !tag) return;
    const found = masterAssets.find((a) => String(a.asset_tag) === tag);
    if (!found) return;
    try {
      const res = await fetch(`/api/asset-360/${encodeURIComponent(tag)}`);
      const data = await res.json();
      const auto = buildAutoFillFromAsset360(
        mod.id,
        found,
        (data?.connected ?? {}) as Record<string, RecordRow[]>
      );
      setFormState((prev) => ({ ...prev, ...auto }));
    } catch {
      const auto = buildAutoFillFromAsset360(mod.id, found, {});
      setFormState((prev) => ({ ...prev, ...auto }));
    }
  }

  function openCreateModal() {
    if (!mod) return;
    if (isAssetMaster) {
      setEnterpriseMode("create");
      setEnterpriseRow(null);
      setEnterpriseOpen(true);
      return;
    }

    const initial: Record<string, string> = {};
    for (const f of mod.fields) {
      if (f.key === mod.codeField) {
        initial[f.key] = `${mod.codePrefix}-2026-${String(rows.length + 101)}`;
      } else if (f.key === "asset_tag" && assetTagFilter) {
        initial[f.key] = assetTagFilter;
      } else if (f.type === "select" && f.options?.length) {
        initial[f.key] = f.options[0];
      } else if (f.type === "date") {
        initial[f.key] = new Date().toISOString().slice(0, 10);
      } else {
        initial[f.key] = "";
      }
    }
    setEditingRow(null);
    setFormState(initial);
    setModalOpen(true);
    if (assetTagFilter) {
      void applyRelatedAssetDetails(assetTagFilter);
    }
  }

  openCreateTriggerRef.current = openCreateModal;

  function openEditModal(row: RecordRow) {
    if (!mod) return;
    if (isAssetMaster) {
      setEnterpriseMode("edit");
      setEnterpriseRow(row);
      setEnterpriseOpen(true);
      return;
    }

    const initial: Record<string, string> = {};
    for (const f of mod.fields) {
      initial[f.key] = String(row[f.key] ?? "");
    }
    setEditingRow(row);
    setFormState(initial);
    setModalOpen(true);
  }

  function openView360(row: RecordRow) {
    setEnterpriseMode("view");
    setEnterpriseRow(row);
    setEnterpriseOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!mod) return;
    setSaving(true);
    try {
      const payload: Record<string, string | number> = {};
      for (const f of mod.fields) {
        const raw = formState[f.key] ?? "";
        if (f.type === "currency" || f.type === "number") {
          payload[f.key] = Number(raw || 0);
        } else {
          payload[f.key] = raw;
        }
      }

      const method = editingRow ? "PUT" : "POST";
      const body = editingRow ? { id: editingRow.id, ...payload } : payload;

      const res = await fetch(`/api/modules/${mod.id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setModalOpen(false);
        await loadRecords();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!mod) return;
    const res = await fetch(
      `/api/modules/${mod.id}?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await loadRecords();
    }
  }

  function handleExportCsv() {
    if (!mod || rows.length === 0) return;
    const headers = mod.fields.map((f) => f.key);
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        headers
          .map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${mod.id}_export.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ErpShell activeModuleId={mod.id}>
      <Suspense fallback={null}>
        <SearchAssetTagReader onTag={setAssetTagFilter} />
      </Suspense>
      {/* Document Header Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${mod.tintBg} ${mod.tintText}`}
            >
              <ModuleIcon name={mod.iconName} className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {displayName}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {displayGroup}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {displayPurpose} • {displaySubLabel}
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
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.exportCsv}</span>
            </button>

            {!mod.readOnly && (
              <button
                type="button"
                onClick={openCreateModal}
                style={{ background: activeTheme.background }}
                className="inline-flex items-center gap-1.5 rounded-lg hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-white shadow-sm cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {t.newRecordPrefix} {displayName}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Connected Asset Master 8-Module Navigation Strip */}
        {isConnectedModule && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              <Link2 className="h-3 w-3" />
              Connected:
            </span>
            {CONNECTED_ASSET_MASTER_MODULES.map((mId) => {
              const active = mId === mod.id;
              const href =
                mId === "AssetMaster" || !assetTagFilter
                  ? `/modules/${mId}`
                  : `/modules/${mId}?asset_tag=${encodeURIComponent(assetTagFilter)}`;
              return (
                <Link
                  key={mId}
                  href={href}
                  style={
                    active ? { background: activeTheme.background } : undefined
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {t.modules[mId]?.name ?? getModuleDisplayName(mId)}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter & Data Table Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`${t.searchRecordsPrefix} ${displayName}...`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#7a1818] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-rose-400"
              />
            </div>

            {assetTagFilter && (
              <button
                type="button"
                onClick={() => router.push(`/modules/${mod.id}`)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-[#7a1818] hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
              >
                <span>Asset: {assetTagFilter}</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t.showingLabel}{" "}
            <strong className="text-slate-800 dark:text-white">
              {filteredRows.length}
            </strong>{" "}
            {t.ofLabel} {rows.length} {t.recordsLabel}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                {tableFields.map((f) => (
                  <th key={f.key} className="px-4 py-3 whitespace-nowrap">
                    {f.label}
                  </th>
                ))}
                {!mod.readOnly && (
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    {t.actionsLabel}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={tableFields.length + 1}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    {t.loadingLabel}
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableFields.length + 1}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    {t.noRecordsLabel}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={String(row.id)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition"
                  >
                    {tableFields.map((f) => {
                      const val = row[f.key];
                      const isStatus =
                        f.key === "status" ||
                        f.key === "action" ||
                        f.key === "priority";

                      return (
                        <td
                          key={f.key}
                          className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300"
                        >
                          {f.type === "currency" ? (
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {formatINR(Number(val ?? 0))}
                            </span>
                          ) : isStatus ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                                String(val ?? "")
                              )}`}
                            >
                              {String(val ?? "-")}
                            </span>
                          ) : f.key === mod.codeField ? (
                            isAssetMaster ? (
                              <button
                                type="button"
                                onClick={() => openView360(row)}
                                className="font-mono font-semibold text-[#7a1818] hover:underline dark:text-rose-400 cursor-pointer"
                              >
                                {String(val ?? "-")}
                              </button>
                            ) : (
                              <span className="font-mono font-semibold text-[#7a1818] dark:text-rose-400">
                                {String(val ?? "-")}
                              </span>
                            )
                          ) : (
                            String(val ?? "-")
                          )}
                        </td>
                      );
                    })}
                    {!mod.readOnly && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isAssetMaster && (
                            <button
                              type="button"
                              onClick={() => openView360(row)}
                              className="rounded-md p-1.5 text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60 cursor-pointer"
                              title="360° Asset Profile (18 Sections)"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                            title={t.editLabel}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(String(row.id))}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AssetMaster 18-Section Enterprise Modal */}
      {isAssetMaster && (
        <AssetMasterEnterpriseModal
          open={enterpriseOpen}
          mode={enterpriseMode}
          initialRow={enterpriseRow}
          defaultAssetTag={`AST-2026-${String(rows.length + 101)}`}
          onClose={() => setEnterpriseOpen(false)}
          onSaved={loadRecords}
        />
      )}

      {/* Standard Create / Edit Modal for Sub-Modules */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRow
                    ? `${t.editLabel} ${displayName}`
                    : `${t.createLabel} ${displayName}`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {displayPurpose}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              {mod.fields.some((f) => f.key === "asset_tag") &&
                masterAssets.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Select Existing Asset from Database
                    </label>
                    <select
                      value={
                        masterAssets.some(
                          (a) => String(a.asset_tag) === formState.asset_tag
                        )
                          ? formState.asset_tag
                          : ""
                      }
                      onChange={(e) => {
                        void applyRelatedAssetDetails(e.target.value);
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">
                        -- Pick Existing Asset (auto-fills Tag &amp; Name) --
                      </option>
                      {masterAssets.map((a) => (
                        <option
                          key={String(a.asset_tag)}
                          value={String(a.asset_tag)}
                        >
                          {String(a.asset_tag)} — {String(a.asset_name)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              {mod.fields.some((f) =>
                [
                  "employee_id",
                  "employee_name",
                  "custodian_name",
                  "assigned_to",
                  "verified_by",
                  "requested_by",
                ].includes(f.key)
              ) &&
                masterEmployees.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Select Employee from Employee Master
                    </label>
                    <select
                      value={
                        masterEmployees.some(
                          (e) =>
                            String(e.employee_id) === formState.employee_id ||
                            String(e.employee_name) ===
                              (formState.employee_name ||
                                formState.custodian_name ||
                                formState.assigned_to ||
                                formState.verified_by ||
                                formState.requested_by)
                        )
                          ? String(
                              masterEmployees.find(
                                (e) =>
                                  String(e.employee_id) ===
                                    formState.employee_id ||
                                  String(e.employee_name) ===
                                    (formState.employee_name ||
                                      formState.custodian_name ||
                                      formState.assigned_to ||
                                      formState.verified_by ||
                                      formState.requested_by)
                              )?.employee_id ?? ""
                            )
                          : ""
                      }
                      onChange={(e) =>
                        applyRelatedEmployeeDetails(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">
                        -- Pick Employee from Master (auto-fills ID, Name &amp;
                        Dept) --
                      </option>
                      {masterEmployees.map((emp) => (
                        <option
                          key={String(emp.employee_id)}
                          value={String(emp.employee_id)}
                        >
                          {String(emp.employee_id)} — {String(emp.employee_name)}{" "}
                          ({String(emp.department)} •{" "}
                          {String(emp.location_code)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {mod.fields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {field.label}
                      {field.required && (
                        <span className="text-red-500 ml-0.5">*</span>
                      )}
                    </label>
                    {field.type === "select" ? (
                      <select
                        value={formState[field.key] ?? ""}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        required={field.required}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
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
                        required={field.required}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.cancelLabel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: activeTheme.background }}
                  className="rounded-lg hover:opacity-90 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {saving
                    ? t.savingLabel
                    : editingRow
                    ? t.updateRecordLabel
                    : t.saveRecordLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
