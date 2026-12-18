"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArchiveX,
  ArrowLeft,
  BadgeIndianRupee,
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { formatINR } from "@/lib/asset-modules";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

type DisposalTab = "sales" | "disposal";

export function DisposalWorkspace() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [tab, setTab] = useState<DisposalTab>("sales");
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [assets, setAssets] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<RecordRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [disposalNo, setDisposalNo] = useState("");
  const [segment, setSegment] = useState<"Sales" | "Disposal">("Sales");
  const [selectedTag, setSelectedTag] = useState("");
  const [assetName, setAssetName] = useState("");
  const [method, setMethod] = useState("Direct Sale");
  const [buyerName, setBuyerName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [saleInvoiceNo, setSaleInvoiceNo] = useState("");
  const [disposalDate, setDisposalDate] = useState("");
  const [originalCost, setOriginalCost] = useState(0);
  const [depreciationPrice, setDepreciationPrice] = useState(0);
  const [bookValue, setBookValue] = useState(0);
  const [saleProceeds, setSaleProceeds] = useState(0);
  const [gstRate, setGstRate] = useState(18);
  const [status, setStatus] = useState("Completed");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dspR, astR] = await Promise.all([
        fetch("/api/modules/AssetDisposal").then((r) => r.json()),
        fetch("/api/modules/AssetMaster").then((r) => r.json()),
      ]);
      setRows(Array.isArray(dspR.rows) ? dspR.rows : []);
      setAssets(Array.isArray(astR.rows) ? astR.rows : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function applyAssetFromMaster(tag: string) {
    setSelectedTag(tag);
    const asset = assets.find((a) => String(a.asset_tag) === tag);
    if (!asset) return;
    const orig = Number(asset.purchase_value_inr || 0);
    const currentBook = Number(asset.current_book_value_inr || orig);
    const depPrice = Math.max(0, orig - currentBook);
    setAssetName(String(asset.asset_name ?? ""));
    setOriginalCost(orig);
    setDepreciationPrice(depPrice);
    setBookValue(currentBook);
    if (!editingRow) {
      setSaleProceeds(currentBook);
    }
  }

  function openCreate(defaultSeg: "Sales" | "Disposal") {
    setEditingRow(null);
    setSegment(defaultSeg);
    const today = new Date().toISOString().slice(0, 10);
    setDisposalNo(
      `${defaultSeg === "Sales" ? "SAL" : "DSP"}-2026-${String(
        rows.length + 101
      )}`
    );
    setMethod(defaultSeg === "Sales" ? "Direct Sale" : "Scrap Sale");
    setBuyerName("");
    setBuyerGstin("");
    setSaleInvoiceNo(`INV/SAL/26-27/${String(rows.length + 101)}`);
    setDisposalDate(today);
    setGstRate(18);
    setStatus("Completed");
    if (assets.length > 0) {
      applyAssetFromMaster(String(assets[0].asset_tag));
    }
    setModalOpen(true);
  }

  useAiNewTrigger("AssetDisposal", () => openCreate("Sales"));

  function openEdit(row: RecordRow) {
    setEditingRow(row);
    const seg =
      String(row.disposal_segment || "Disposal") === "Sales"
        ? "Sales"
        : "Disposal";
    setSegment(seg);
    setDisposalNo(String(row.disposal_no ?? ""));
    setSelectedTag(String(row.asset_tag ?? ""));
    setAssetName(String(row.asset_name ?? ""));
    setMethod(String(row.disposal_method ?? "Direct Sale"));
    setBuyerName(String(row.buyer_name ?? ""));
    setBuyerGstin(String(row.buyer_gstin ?? ""));
    setSaleInvoiceNo(String(row.sale_invoice_no ?? ""));
    setDisposalDate(String(row.disposal_date ?? ""));
    setOriginalCost(Number(row.original_cost_inr || 0));
    setDepreciationPrice(Number(row.depreciation_price_inr || 0));
    setBookValue(Number(row.book_value_inr || 0));
    setSaleProceeds(Number(row.sale_proceeds_inr || 0));
    setGstRate(Number(row.gst_rate_percent ?? 18));
    setStatus(String(row.status ?? "Completed"));
    setModalOpen(true);
  }

  const computedDepreciatedBook = Math.max(
    0,
    originalCost > 0 ? originalCost - depreciationPrice : bookValue
  );
  const computedGstAmount = Math.round(saleProceeds * (gstRate / 100));
  const computedTotalInvoice = saleProceeds + computedGstAmount;
  const computedGainLoss = saleProceeds - computedDepreciatedBook;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        disposal_no: disposalNo,
        disposal_segment: segment,
        asset_tag: selectedTag,
        asset_name: assetName,
        disposal_method: method,
        buyer_name: buyerName,
        buyer_gstin: buyerGstin,
        sale_invoice_no: saleInvoiceNo,
        disposal_date: disposalDate,
        original_cost_inr: originalCost,
        depreciation_price_inr: depreciationPrice,
        book_value_inr: computedDepreciatedBook,
        sale_proceeds_inr: saleProceeds,
        gst_rate_percent: gstRate,
        gst_amount_inr: computedGstAmount,
        total_sale_invoice_inr: computedTotalInvoice,
        gain_loss_inr: computedGainLoss,
        status,
      };

      const res = await fetch("/api/modules/AssetDisposal", {
        method: editingRow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingRow ? { id: editingRow.id, ...payload } : payload
        ),
      });

      if (res.ok) {
        setModalOpen(false);
        setNotice(
          `Saved ${segment} record ${disposalNo} (Depreciation Price: ${formatINR(
            depreciationPrice
          )}, Sale Value: ${formatINR(saleProceeds)}).`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/modules/AssetDisposal?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  }

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const seg =
        String(r.disposal_segment || "").toLowerCase() === "sales" ||
        String(r.disposal_method || "").toLowerCase() === "direct sale"
          ? "sales"
          : "disposal";
      if (tab === "sales" && seg !== "sales") return false;
      if (tab === "disposal" && seg !== "disposal") return false;
      if (!q) return true;
      return Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [rows, tab, search]);

  const kpis = useMemo(() => {
    const totalOrig = rows.reduce(
      (s, r) => s + Number(r.original_cost_inr || 0),
      0
    );
    const totalDep = rows.reduce(
      (s, r) => s + Number(r.depreciation_price_inr || 0),
      0
    );
    const totalWdv = rows.reduce((s, r) => s + Number(r.book_value_inr || 0), 0);
    const totalSales = rows.reduce(
      (s, r) => s + Number(r.sale_proceeds_inr || 0),
      0
    );
    const totalGain = rows.reduce(
      (s, r) => s + Number(r.gain_loss_inr || 0),
      0
    );
    return { totalOrig, totalDep, totalWdv, totalSales, totalGain };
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
    a.download = "AssetDisposal_Sales.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ErpShell activeModuleId="AssetDisposal">
      {/* Header Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <BadgeIndianRupee className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {t.modules.AssetDisposal?.name ?? "Asset Disposal"}
                </h1>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Sales Segment with Depreciation Price
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Asset Sales, Scrap / Auction Disposals, Depreciation Price
                Deduction &amp; Net Gain/Loss Valuation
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
              onClick={() => openCreate(tab === "sales" ? "Sales" : "Disposal")}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tab === "sales" ? "New Asset Sale" : "New Disposal"}</span>
            </button>
          </div>
        </div>

        {/* Segment Switcher */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("sales")}
            style={
              tab === "sales"
                ? { background: activeTheme.background }
                : undefined
            }
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === "sales"
                ? "text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <BadgeIndianRupee className="h-3.5 w-3.5" />
            <span>Asset Sales (with Depreciation Price)</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("disposal")}
            style={
              tab === "disposal"
                ? { background: activeTheme.background }
                : undefined
            }
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === "disposal"
                ? "text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <ArchiveX className="h-3.5 w-3.5" />
            <span>Scrap, Auction &amp; Write-Offs</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        {[
          { label: "Original Asset Cost", val: formatINR(kpis.totalOrig) },
          { label: "Depreciation Price Deducted", val: formatINR(kpis.totalDep) },
          { label: "Depreciated Book Value (WDV)", val: formatINR(kpis.totalWdv) },
          { label: "Total Sales / Scrap Proceeds", val: formatINR(kpis.totalSales) },
          { label: "Net Gain / (Loss)", val: formatINR(kpis.totalGain) },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {k.label}
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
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

      {/* Data Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset tag, buyer, invoice..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="text-xs text-slate-500">
            Showing <strong>{visibleRows.length}</strong> records
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3">Ref No.</th>
                <th className="px-4 py-3">Asset Item</th>
                <th className="px-4 py-3">Buyer / Agency</th>
                <th className="px-4 py-3">Original Cost</th>
                <th className="px-4 py-3">Depreciation Price</th>
                <th className="px-4 py-3">Depreciated WDV</th>
                <th className="px-4 py-3">Sale Price</th>
                <th className="px-4 py-3">Invoice Total (incl. GST)</th>
                <th className="px-4 py-3">Gain / Loss</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No records in this segment.
                  </td>
                </tr>
              ) : (
                visibleRows.map((r) => {
                  const gain = Number(r.gain_loss_inr || 0);
                  return (
                    <tr
                      key={String(r.id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#7a1818] dark:text-rose-400 whitespace-nowrap">
                        <div>{String(r.disposal_no)}</div>
                        <div className="text-[10px] font-sans text-slate-400">
                          {String(r.disposal_method)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {String(r.asset_tag)}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {String(r.asset_name)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{String(r.buyer_name || "-")}</div>
                        <div className="text-[10px] text-slate-400">
                          {String(r.sale_invoice_no || r.disposal_date)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatINR(Number(r.original_cost_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        − {formatINR(Number(r.depreciation_price_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap">
                        {formatINR(Number(r.book_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatINR(Number(r.sale_proceeds_inr || 0))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatINR(
                          Number(
                            r.total_sale_invoice_inr || r.sale_proceeds_inr || 0
                          )
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">
                        <span
                          className={
                            gain >= 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-red-600 dark:text-rose-400"
                          }
                        >
                          {gain >= 0 ? "+" : ""}
                          {formatINR(gain)}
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

      {/* CREATE / EDIT SALE OR DISPOSAL MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRow
                    ? `Edit ${segment}: ${disposalNo}`
                    : segment === "Sales"
                    ? "New Asset Sale (with Depreciation Price)"
                    : "New Asset Disposal / Scrap"}
                </h2>
                <p className="text-xs text-slate-500">
                  Select an existing Asset Master item to pull Original Cost &amp;
                  Depreciation Price automatically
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
              {/* Asset Master Picker */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Select Asset from Asset Master *
                </label>
                <select
                  value={selectedTag}
                  onChange={(e) => applyAssetFromMaster(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">-- Select Existing Asset --</option>
                  {assets.map((a) => (
                    <option key={String(a.asset_tag)} value={String(a.asset_tag)}>
                      {String(a.asset_tag)} — {String(a.asset_name)} (Cost:{" "}
                      {formatINR(Number(a.purchase_value_inr || 0))}, Book:{" "}
                      {formatINR(Number(a.current_book_value_inr || 0))})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Segment
                  </label>
                  <select
                    value={segment}
                    onChange={(e) =>
                      setSegment(e.target.value as "Sales" | "Disposal")
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Sales">Sales (with Depreciation Price)</option>
                    <option value="Disposal">Disposal / Scrap / Write-Off</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Reference No. *
                  </label>
                  <input
                    required
                    value={disposalNo}
                    onChange={(e) => setDisposalNo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Method
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Direct Sale</option>
                    <option>Auction</option>
                    <option>Buyback</option>
                    <option>Scrap Sale</option>
                    <option>Write-Off</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Asset Tag *
                  </label>
                  <input
                    required
                    value={selectedTag}
                    onChange={(e) => setSelectedTag(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Asset Name *
                  </label>
                  <input
                    required
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* Depreciation Price & Sales Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Original Cost (₹)
                  </label>
                  <input
                    type="number"
                    value={originalCost}
                    onChange={(e) => setOriginalCost(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1 text-rose-700 dark:text-rose-400">
                    Depreciation Price (₹)
                  </label>
                  <input
                    type="number"
                    value={depreciationPrice}
                    onChange={(e) =>
                      setDepreciationPrice(Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Sale Price / Proceeds (₹)
                  </label>
                  <input
                    type="number"
                    value={saleProceeds}
                    onChange={(e) => setSaleProceeds(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    GST %
                  </label>
                  <input
                    type="number"
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Buyer Name
                  </label>
                  <input
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Buyer GSTIN
                  </label>
                  <input
                    value={buyerGstin}
                    onChange={(e) => setBuyerGstin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Sale Invoice No.
                  </label>
                  <input
                    value={saleInvoiceNo}
                    onChange={(e) => setSaleInvoiceNo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* Live Calculation Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Depreciated Book Value:</span>{" "}
                  <strong>{formatINR(computedDepreciatedBook)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">GST ({gstRate}%):</span>{" "}
                  <strong>{formatINR(computedGstAmount)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Total Sale Invoice:</span>{" "}
                  <strong>{formatINR(computedTotalInvoice)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Gain / (Loss):</span>{" "}
                  <strong
                    className={
                      computedGainLoss >= 0 ? "text-emerald-700" : "text-red-600"
                    }
                  >
                    {computedGainLoss >= 0 ? "+" : ""}
                    {formatINR(computedGainLoss)}
                  </strong>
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
                  {saving ? "Saving..." : `Save ${segment}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
