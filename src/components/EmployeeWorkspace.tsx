"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { formatINR } from "@/lib/asset-modules";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

type Emp360Tab =
  | "profile"
  | "assets"
  | "transfers"
  | "maintenance"
  | "approvals";

interface Emp360Payload {
  employee: RecordRow | null;
  linkedAssetTags: string[];
  tabs: {
    assignments: RecordRow[];
    masterAssets: RecordRow[];
    transfers: RecordRow[];
    locationHistory: RecordRow[];
    workOrders: RecordRow[];
    maintenance: RecordRow[];
    verifications: RecordRow[];
    approvals: RecordRow[];
    purchaseRequests: RecordRow[];
    goodsReceipts: RecordRow[];
    auditLogs: RecordRow[];
  };
}

export function EmployeeWorkspace() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [rows, setRows] = useState<RecordRow[]>([]);
  const [locations, setLocations] = useState<RecordRow[]>([]);
  const [assets, setAssets] = useState<RecordRow[]>([]);
  const [assignments, setAssignments] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [notice, setNotice] = useState("");

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<RecordRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState<Record<string, string>>({});

  // Employee 360° Interlink Drawer/Modal
  const [selectedEmp, setSelectedEmp] = useState<RecordRow | null>(null);
  const [emp360, setEmp360] = useState<Emp360Payload | null>(null);
  const [emp360Loading, setEmp360Loading] = useState(false);
  const [activeTab, setActiveTab] = useState<Emp360Tab>("assets");
  const [quickAssignTag, setQuickAssignTag] = useState("");
  const [assignSaving, setAssignSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, locRes, astRes, asnRes] = await Promise.all([
        fetch("/api/modules/EmployeeMaster").then((r) => r.json()),
        fetch("/api/modules/AssetLocation").then((r) => r.json()),
        fetch("/api/modules/AssetMaster").then((r) => r.json()),
        fetch("/api/modules/AssetAssignment").then((r) => r.json()),
      ]);
      setRows(Array.isArray(empRes.rows) ? empRes.rows : []);
      setLocations(Array.isArray(locRes.rows) ? locRes.rows : []);
      const astList = Array.isArray(astRes.rows) ? astRes.rows : [];
      setAssets(astList);
      setAssignments(Array.isArray(asnRes.rows) ? asnRes.rows : []);
      if (astList.length > 0 && !quickAssignTag) {
        setQuickAssignTag(String(astList[0].asset_tag ?? ""));
      }
    } finally {
      setLoading(false);
    }
  }, [quickAssignTag]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.department) set.add(String(r.department));
    }
    return ["All", ...Array.from(set)];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (deptFilter !== "All" && String(r.department ?? "") !== deptFilter) {
        return false;
      }
      if (!q) return true;
      return Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [rows, deptFilter, search]);

  async function openEmployee360(emp: RecordRow, defaultTab: Emp360Tab = "assets") {
    setSelectedEmp(emp);
    setActiveTab(defaultTab);
    setEmp360Loading(true);
    try {
      const res = await fetch(
        `/api/employee-360/${encodeURIComponent(String(emp.employee_id ?? ""))}`
      );
      const data = await res.json();
      setEmp360(data);
    } finally {
      setEmp360Loading(false);
    }
  }

  function openCreateModal() {
    setEditingRow(null);
    const defaultLoc = locations[0];
    setFormState({
      employee_id: `EMP-${1050 + rows.length}`,
      employee_name: "",
      designation: "",
      department: "Precision Machining",
      location_code: String(defaultLoc?.location_code ?? "LOC-PUN-01"),
      plant_branch: String(
        defaultLoc?.plant_name ?? "Chakan Manufacturing Unit I"
      ),
      cost_center: "CC-PUN-CNC-01",
      reporting_manager: "Arvind Mehta (Plant Head)",
      email: "",
      phone: "",
      employment_type: "Permanent",
      joining_date: new Date().toISOString().slice(0, 10),
      status: "Active",
    });
    setModalOpen(true);
  }

  useAiNewTrigger("EmployeeMaster", openCreateModal);

  function openEditModal(row: RecordRow) {
    setEditingRow(row);
    setFormState({
      employee_id: String(row.employee_id ?? ""),
      employee_name: String(row.employee_name ?? ""),
      designation: String(row.designation ?? ""),
      department: String(row.department ?? ""),
      location_code: String(row.location_code ?? ""),
      plant_branch: String(row.plant_branch ?? ""),
      cost_center: String(row.cost_center ?? ""),
      reporting_manager: String(row.reporting_manager ?? ""),
      email: String(row.email ?? ""),
      phone: String(row.phone ?? ""),
      employment_type: String(row.employment_type ?? "Permanent"),
      joining_date: String(row.joining_date ?? ""),
      status: String(row.status ?? "Active"),
    });
    setModalOpen(true);
  }

  async function handleSaveEmployee(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/modules/EmployeeMaster", {
        method: editingRow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingRow ? { id: editingRow.id, ...formState } : formState
        ),
      });
      if (res.ok) {
        setModalOpen(false);
        setNotice(
          `${editingRow ? "Updated" : "Created"} employee ${
            formState.employee_id
          } (${formState.employee_name}).`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEmployee(id: string) {
    await fetch(`/api/modules/EmployeeMaster?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  }

  async function handleQuickAssignAsset() {
    if (!selectedEmp || !quickAssignTag) return;
    const asset = assets.find((a) => String(a.asset_tag) === quickAssignTag);
    if (!asset) return;
    setAssignSaving(true);
    try {
      const res = await fetch("/api/modules/AssetAssignment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignment_no: `ASN-2026-${100 + assignments.length + 1}`,
          asset_tag: String(asset.asset_tag),
          asset_name: String(asset.asset_name),
          employee_id: String(selectedEmp.employee_id),
          employee_name: String(selectedEmp.employee_name),
          department: String(selectedEmp.department),
          assigned_date: new Date().toISOString().slice(0, 10),
          status: "Assigned",
        }),
      });
      if (res.ok) {
        setNotice(
          `Assigned ${asset.asset_tag} to ${selectedEmp.employee_name}.`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadAll();
        await openEmployee360(selectedEmp, "assets");
      }
    } finally {
      setAssignSaving(false);
    }
  }

  function handleExportCsv() {
    if (rows.length === 0) return;
    const headers = [
      "employee_id",
      "employee_name",
      "designation",
      "department",
      "location_code",
      "plant_branch",
      "cost_center",
      "reporting_manager",
      "email",
      "phone",
      "status",
    ];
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
    a.download = "EmployeeMaster_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeCount = rows.filter((r) => String(r.status) === "Active").length;
  const assignedAssetCount = assignments.filter(
    (a) => String(a.status) === "Assigned"
  ).length;

  return (
    <ErpShell activeModuleId="EmployeeMaster">
      {/* Header Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <Users className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {t.modules.EmployeeMaster?.name ?? "Employee Master"}
                </h1>
                <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                  5 Interlink Tabs
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Central directory for Employee IDs, Custodians, Assignments,
                Work Orders, Audits &amp; Auto-Fill across all Asset Modules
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

            <button
              type="button"
              onClick={openCreateModal}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Employee</span>
            </button>
          </div>
        </div>

        {/* Interlink Architecture Overview Strip */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-400">
            <Link2 className="h-3 w-3" />
            Required Employee Interlink Tabs:
          </span>
          {[
            "01 Profile & Org",
            "02 Assigned Assets & Custody",
            "03 Transfers & Locations",
            "04 Maintenance & Work Orders",
            "05 Audits & Approvals",
          ].map((tabLabel) => (
            <span
              key={tabLabel}
              className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {tabLabel}
            </span>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {[
          { label: "Total Employees", val: String(rows.length) },
          { label: "Active Staff & Custodians", val: String(activeCount) },
          { label: "Active Asset Assignments", val: String(assignedAssetCount) },
          { label: "Departments Linked", val: String(departments.length - 1) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {kpi.val}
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

      {/* Employee Directory Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search EMP ID, name, plant..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === "All" ? "All Departments" : d}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Showing <strong>{filteredRows.length}</strong> of {rows.length}{" "}
            employees
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Employee &amp; Designation</th>
                <th className="px-4 py-3">Department &amp; Cost Center</th>
                <th className="px-4 py-3">Plant Location</th>
                <th className="px-4 py-3">Assigned Assets</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Loading employee directory...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No employee records match your filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((emp) => {
                  const empAsn = assignments.filter(
                    (a) =>
                      String(a.employee_id ?? "").toLowerCase() ===
                        String(emp.employee_id ?? "").toLowerCase() ||
                      String(a.employee_name ?? "").toLowerCase() ===
                        String(emp.employee_name ?? "").toLowerCase()
                  );
                  return (
                    <tr
                      key={String(emp.id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-[#7a1818] dark:text-rose-400 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEmployee360(emp)}
                          className="hover:underline cursor-pointer"
                        >
                          {String(emp.employee_id)}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {String(emp.employee_name)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {String(emp.designation)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {String(emp.department)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {String(emp.cost_center ?? "-")}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">
                          {String(emp.location_code)}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {String(emp.plant_branch ?? "")}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEmployee360(emp, "assets")}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"
                        >
                          <Boxes className="h-3 w-3" />
                          <span>{empAsn.length} Linked</span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[11px] text-slate-700 dark:text-slate-300">
                          {String(emp.phone ?? "-")}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {String(emp.email ?? "")}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {String(emp.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEmployee360(emp)}
                            className="rounded-md p-1.5 text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60 cursor-pointer"
                            title="Employee 360° Interlink Tabs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEmployee(String(emp.id))}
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

      {/* EMPLOYEE 360 INTERLINK MODAL (5 TABS) */}
      {selectedEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800 flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-bold text-[#7a1818] dark:bg-slate-800 dark:text-rose-400">
                    {String(selectedEmp.employee_id)}
                  </span>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {String(selectedEmp.employee_name)} — Employee 360° Interlink
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {String(selectedEmp.designation)} •{" "}
                  {String(selectedEmp.department)} •{" "}
                  {String(selectedEmp.location_code)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmp(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 5 Interlink Tabs */}
            <div className="border-b border-slate-100 px-6 py-2.5 flex flex-wrap gap-2 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              {(
                [
                  { id: "profile", label: "01 Profile & Org", icon: Users },
                  {
                    id: "assets",
                    label: `02 Assigned Assets (${
                      (emp360?.tabs.assignments.length ?? 0) +
                      (emp360?.tabs.masterAssets.length ?? 0)
                    })`,
                    icon: Boxes,
                  },
                  {
                    id: "transfers",
                    label: `03 Transfers & Locations (${
                      (emp360?.tabs.transfers.length ?? 0) +
                      (emp360?.tabs.locationHistory.length ?? 0)
                    })`,
                    icon: ArrowLeftRight,
                  },
                  {
                    id: "maintenance",
                    label: `04 Maintenance & WO (${
                      (emp360?.tabs.workOrders.length ?? 0) +
                      (emp360?.tabs.maintenance.length ?? 0)
                    })`,
                    icon: ClipboardList,
                  },
                  {
                    id: "approvals",
                    label: `05 Audits & Approvals (${
                      (emp360?.tabs.verifications.length ?? 0) +
                      (emp360?.tabs.approvals.length ?? 0) +
                      (emp360?.tabs.purchaseRequests.length ?? 0)
                    })`,
                    icon: UserCheck,
                  },
                ] as const
              ).map((tb) => {
                const Icon = tb.icon;
                const active = activeTab === tb.id;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setActiveTab(tb.id)}
                    style={
                      active ? { background: activeTheme.background } : undefined
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tb.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
              {emp360Loading ? (
                <div className="py-12 text-center text-slate-400">
                  Loading cross-module employee links...
                </div>
              ) : (
                <>
                  {/* TAB 1: PROFILE & ORG */}
                  {activeTab === "profile" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        ["Employee ID", selectedEmp.employee_id],
                        ["Full Name", selectedEmp.employee_name],
                        ["Designation", selectedEmp.designation],
                        ["Department", selectedEmp.department],
                        ["Cost Center", selectedEmp.cost_center],
                        ["Plant Location Code", selectedEmp.location_code],
                        ["Plant / Branch", selectedEmp.plant_branch],
                        ["Reporting Manager", selectedEmp.reporting_manager],
                        ["Employment Type", selectedEmp.employment_type],
                        ["Email", selectedEmp.email],
                        ["Phone", selectedEmp.phone],
                        ["Joining Date", selectedEmp.joining_date],
                      ].map(([k, v]) => (
                        <div
                          key={String(k)}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                        >
                          <div className="text-[10px] font-semibold uppercase text-slate-400">
                            {String(k)}
                          </div>
                          <div className="mt-1 font-bold text-slate-800 dark:text-slate-100">
                            {String(v ?? "-")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* TAB 2: ASSIGNED ASSETS & CUSTODY */}
                  {activeTab === "assets" && (
                    <div className="space-y-4">
                      {/* Quick Assign Bar */}
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Assign Asset to {String(selectedEmp.employee_name)}:
                        </span>
                        <select
                          value={quickAssignTag}
                          onChange={(e) => setQuickAssignTag(e.target.value)}
                          className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {assets.map((a) => (
                            <option
                              key={String(a.asset_tag)}
                              value={String(a.asset_tag)}
                            >
                              {String(a.asset_tag)} — {String(a.asset_name)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleQuickAssignAsset}
                          disabled={assignSaving}
                          style={{ background: activeTheme.background }}
                          className="rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                        >
                          {assignSaving ? "Assigning..." : "+ Assign Asset"}
                        </button>
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-2">
                          AssetAssignment Records (
                          {emp360?.tabs.assignments.length ?? 0})
                        </h3>
                        {(emp360?.tabs.assignments.length ?? 0) === 0 ? (
                          <p className="text-slate-400">
                            No formal AssetAssignment rows yet.
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-slate-50 dark:bg-slate-950/60 text-[10px] uppercase text-slate-500">
                                  <th className="px-3 py-2">Assignment No.</th>
                                  <th className="px-3 py-2">Asset Tag</th>
                                  <th className="px-3 py-2">Asset Name</th>
                                  <th className="px-3 py-2">Assigned Date</th>
                                  <th className="px-3 py-2">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {emp360?.tabs.assignments.map((r) => (
                                  <tr key={String(r.id)}>
                                    <td className="px-3 py-2 font-mono font-semibold">
                                      {String(r.assignment_no)}
                                    </td>
                                    <td className="px-3 py-2">
                                      <Link
                                        href={`/modules/AssetMaster?asset_tag=${encodeURIComponent(
                                          String(r.asset_tag)
                                        )}`}
                                        className="font-mono font-bold text-[#7a1818] hover:underline dark:text-rose-400"
                                      >
                                        {String(r.asset_tag)}
                                      </Link>
                                    </td>
                                    <td className="px-3 py-2">
                                      {String(r.asset_name)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {String(r.assigned_date)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {String(r.status)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-2">
                          AssetMaster Custody &amp; Responsibility (
                          {emp360?.tabs.masterAssets.length ?? 0})
                        </h3>
                        {(emp360?.tabs.masterAssets.length ?? 0) === 0 ? (
                          <p className="text-slate-400">
                            No AssetMaster records list this employee as user or
                            custodian.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {emp360?.tabs.masterAssets.map((a) => (
                              <Link
                                key={String(a.id)}
                                href={`/modules/AssetMaster?asset_tag=${encodeURIComponent(
                                  String(a.asset_tag)
                                )}`}
                                className="rounded-xl border border-slate-200 p-3 hover:border-[#7a1818] dark:border-slate-800 transition"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono font-bold text-[#7a1818] dark:text-rose-400">
                                    {String(a.asset_tag)}
                                  </span>
                                  <span className="font-bold">
                                    {formatINR(
                                      Number(a.current_book_value_inr || 0)
                                    )}
                                  </span>
                                </div>
                                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                                  {String(a.asset_name)}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  Location: {String(a.location_code)} •
                                  Custodian: {String(a.custodian ?? "-")}
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: TRANSFERS & LOCATION HISTORY */}
                  {activeTab === "transfers" && (
                    <div className="space-y-4">
                      <h3 className="font-bold text-slate-800 dark:text-white">
                        Linked Asset Transfers ({emp360?.tabs.transfers.length ?? 0})
                      </h3>
                      {(emp360?.tabs.transfers.length ?? 0) === 0 ? (
                        <p className="text-slate-400">
                          No transfer events found for this employee&apos;s plant or
                          assets.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {emp360?.tabs.transfers.map((tr) => (
                            <div
                              key={String(tr.id)}
                              className="rounded-lg border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 dark:border-slate-800"
                            >
                              <div>
                                <span className="font-mono font-bold text-[#7a1818] dark:text-rose-400 mr-2">
                                  {String(tr.transfer_no)}
                                </span>
                                <span className="font-semibold">
                                  {String(tr.asset_tag)} — {String(tr.asset_name)}
                                </span>
                                <div className="text-[11px] text-slate-500">
                                  {String(tr.from_location)} →{" "}
                                  {String(tr.to_location)} ({String(tr.transfer_date)})
                                </div>
                              </div>
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold dark:bg-slate-800">
                                {String(tr.status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: MAINTENANCE & WORK ORDERS */}
                  {activeTab === "maintenance" && (
                    <div className="space-y-4">
                      <h3 className="font-bold text-slate-800 dark:text-white">
                        Assigned Repair Work Orders (
                        {emp360?.tabs.workOrders.length ?? 0})
                      </h3>
                      {(emp360?.tabs.workOrders.length ?? 0) === 0 ? (
                        <p className="text-slate-400">
                          No work orders linked to this employee.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {emp360?.tabs.workOrders.map((wo) => (
                            <div
                              key={String(wo.id)}
                              className="rounded-lg border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 dark:border-slate-800"
                            >
                              <div>
                                <span className="font-mono font-bold text-[#7a1818] dark:text-rose-400 mr-2">
                                  {String(wo.work_order_no)}
                                </span>
                                <span className="font-semibold">
                                  {String(wo.asset_tag)} — {String(wo.issue_summary)}
                                </span>
                                <div className="text-[11px] text-slate-500">
                                  Priority: {String(wo.priority)} • Est. Cost:{" "}
                                  {formatINR(Number(wo.estimated_cost_inr || 0))} •
                                  Target: {String(wo.target_date)}
                                </div>
                              </div>
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                                {String(wo.status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: AUDITS, VERIFICATIONS & APPROVALS */}
                  {activeTab === "approvals" && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-2">
                          Physical Verifications (
                          {emp360?.tabs.verifications.length ?? 0})
                        </h3>
                        {(emp360?.tabs.verifications.length ?? 0) === 0 ? (
                          <p className="text-slate-400">
                            No floor audit verifications recorded.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {emp360?.tabs.verifications.map((v) => (
                              <div
                                key={String(v.id)}
                                className="rounded-lg border border-slate-200 p-2.5 flex justify-between dark:border-slate-800"
                              >
                                <span>
                                  <strong>{String(v.verification_no)}</strong> •{" "}
                                  {String(v.asset_tag)} ({String(v.audit_cycle)})
                                </span>
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {String(v.status)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white mb-2">
                          Approvals &amp; Purchase Requests (
                          {(emp360?.tabs.approvals.length ?? 0) +
                            (emp360?.tabs.purchaseRequests.length ?? 0)}
                          )
                        </h3>
                        <div className="space-y-2">
                          {emp360?.tabs.approvals.map((ap) => (
                            <div
                              key={String(ap.id)}
                              className="rounded-lg border border-slate-200 p-2.5 flex justify-between dark:border-slate-800"
                            >
                              <span>
                                <strong>{String(ap.approval_no)}</strong> •{" "}
                                {String(ap.request_type)} ({String(ap.asset_tag)})
                                — {formatINR(Number(ap.amount_inr || 0))}
                              </span>
                              <span className="font-semibold">
                                {String(ap.status)}
                              </span>
                            </div>
                          ))}
                          {emp360?.tabs.purchaseRequests.map((pr) => (
                            <div
                              key={String(pr.id)}
                              className="rounded-lg border border-slate-200 p-2.5 flex justify-between dark:border-slate-800"
                            >
                              <span>
                                <strong>{String(pr.pr_no)}</strong> •{" "}
                                {String(pr.asset_description)} —{" "}
                                {formatINR(Number(pr.estimated_cost_inr || 0))}
                              </span>
                              <span className="font-semibold">
                                {String(pr.status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT EMPLOYEE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRow ? "Edit Employee" : "Create Employee Master"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Employees created here become selectable across Asset Master,
                  Assignments, Work Orders &amp; Approvals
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
              onSubmit={handleSaveEmployee}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ["employee_id", "Employee ID *", true],
                  ["employee_name", "Employee Name *", true],
                  ["designation", "Designation *", true],
                  ["department", "Department *", true],
                  ["cost_center", "Cost Center", false],
                  ["reporting_manager", "Reporting Manager", false],
                  ["email", "Corporate Email", false],
                  ["phone", "Phone", false],
                ].map(([key, label, req]) => (
                  <div key={String(key)}>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {String(label)}
                    </label>
                    <input
                      type="text"
                      required={Boolean(req)}
                      value={formState[String(key)] ?? ""}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [String(key)]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Plant Location Code *
                  </label>
                  <select
                    value={formState.location_code ?? ""}
                    onChange={(e) => {
                      const locObj = locations.find(
                        (l) => String(l.location_code) === e.target.value
                      );
                      setFormState((prev) => ({
                        ...prev,
                        location_code: e.target.value,
                        plant_branch: locObj
                          ? String(locObj.plant_name ?? "")
                          : prev.plant_branch,
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {locations.map((l) => (
                      <option
                        key={String(l.location_code)}
                        value={String(l.location_code)}
                      >
                        {String(l.location_code)} — {String(l.plant_name)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formState.status ?? "Active"}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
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
                  {saving ? "Saving..." : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
