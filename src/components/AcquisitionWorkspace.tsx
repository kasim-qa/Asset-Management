"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  Landmark,
  PackageCheck,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { ErpShell } from "@/components/ErpShell";
import { useTheme } from "@/components/ThemeProvider";
import { useAiNewTrigger } from "@/lib/use-ai-new-trigger";
import { formatINR } from "@/lib/asset-modules";
import { getTranslations } from "@/lib/i18n";
import type { RecordRow } from "@/lib/seed-data";

type MainTab =
  | "lifecycle"
  | "purchase"
  | "recognition"
  | "capitalization";

type PurchaseStage = "pr" | "po" | "grn" | "invoice" | "payment";

interface StageConfig {
  id: PurchaseStage;
  table: string;
  label: string;
  short: string;
  codeField: string;
  prefix: string;
  nextLabel?: string;
  fields: {
    key: string;
    label: string;
    type: "text" | "number" | "currency" | "date" | "select";
    options?: string[];
    required?: boolean;
    showInTable?: boolean;
  }[];
}

const PURCHASE_STAGES: StageConfig[] = [
  {
    id: "pr",
    table: "AssetPurchaseRequest",
    label: "Purchase Request",
    short: "1. Purchase Request",
    codeField: "pr_no",
    prefix: "PR-2026",
    nextLabel: "Convert to PO",
    fields: [
      { key: "pr_no", label: "PR No.", type: "text", required: true, showInTable: true },
      { key: "requested_by", label: "Requested By", type: "text", required: true, showInTable: true },
      { key: "department", label: "Department", type: "text", required: true, showInTable: true },
      { key: "asset_description", label: "Asset Description", type: "text", required: true, showInTable: true },
      { key: "category_code", label: "Category", type: "text", required: true },
      { key: "quantity", label: "Qty", type: "number", required: true },
      { key: "estimated_cost_inr", label: "Est. Cost (₹)", type: "currency", required: true, showInTable: true },
      { key: "priority", label: "Priority", type: "select", options: ["Critical", "High", "Medium", "Low"], required: true, showInTable: true },
      { key: "pr_date", label: "PR Date", type: "date", required: true },
      { key: "justification", label: "Justification", type: "text" },
      { key: "status", label: "Status", type: "select", options: ["Draft", "Pending Approval", "Approved", "Converted to PO", "Rejected"], required: true, showInTable: true },
    ],
  },
  {
    id: "po",
    table: "AssetPurchaseOrder",
    label: "Purchase Order",
    short: "2. Purchase Order",
    codeField: "po_no",
    prefix: "PO-NX-2026",
    nextLabel: "Record GRN",
    fields: [
      { key: "po_no", label: "PO No.", type: "text", required: true, showInTable: true },
      { key: "pr_no", label: "Linked PR No.", type: "text", showInTable: true },
      { key: "vendor_name", label: "Vendor Name", type: "text", required: true, showInTable: true },
      { key: "vendor_gstin", label: "Vendor GSTIN", type: "text" },
      { key: "delivery_location", label: "Delivery Location", type: "text", required: true, showInTable: true },
      { key: "po_date", label: "PO Date", type: "date", required: true, showInTable: true },
      { key: "expected_delivery_date", label: "Expected Delivery", type: "date", required: true },
      { key: "po_amount_inr", label: "PO Amount (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Draft", "Issued", "Partially Received", "Received", "Closed"], required: true, showInTable: true },
    ],
  },
  {
    id: "grn",
    table: "AssetGoodsReceipt",
    label: "Goods Receipt",
    short: "3. Goods Receipt",
    codeField: "grn_no",
    prefix: "GRN-2026",
    nextLabel: "Post Invoice",
    fields: [
      { key: "grn_no", label: "GRN No.", type: "text", required: true, showInTable: true },
      { key: "po_no", label: "PO No.", type: "text", required: true, showInTable: true },
      { key: "received_date", label: "Received Date", type: "date", required: true, showInTable: true },
      { key: "received_by", label: "Received By", type: "text", required: true, showInTable: true },
      { key: "warehouse_location", label: "Warehouse / Bay", type: "text", required: true, showInTable: true },
      { key: "quantity_received", label: "Qty Received", type: "number", required: true },
      { key: "serial_batch_no", label: "Serial / Batch No.", type: "text" },
      { key: "condition_check", label: "QC Check", type: "select", options: ["Passed QC", "Minor Defect", "Rejected"], required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Pending QC", "Verified", "Invoiced"], required: true, showInTable: true },
    ],
  },
  {
    id: "invoice",
    table: "AssetPurchaseInvoice",
    label: "Purchase Invoice",
    short: "4. Purchase Invoice",
    codeField: "invoice_no",
    prefix: "INV/26-27",
    nextLabel: "Record Payment",
    fields: [
      { key: "invoice_no", label: "Invoice No.", type: "text", required: true, showInTable: true },
      { key: "grn_no", label: "GRN No.", type: "text", required: true, showInTable: true },
      { key: "po_no", label: "PO No.", type: "text", required: true },
      { key: "vendor_name", label: "Vendor Name", type: "text", required: true, showInTable: true },
      { key: "vendor_gstin", label: "Vendor GSTIN", type: "text" },
      { key: "invoice_date", label: "Invoice Date", type: "date", required: true },
      { key: "base_amount_inr", label: "Base Amount (₹)", type: "currency", required: true, showInTable: true },
      { key: "gst_rate_percent", label: "GST %", type: "number", required: true },
      { key: "gst_amount_inr", label: "GST Amount (₹)", type: "currency", required: true, showInTable: true },
      { key: "itc_eligible", label: "ITC Eligible", type: "select", options: ["Yes", "No", "Partial"], required: true },
      { key: "total_invoice_inr", label: "Total Invoice (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Draft", "Verified", "Posted", "Paid"], required: true, showInTable: true },
    ],
  },
  {
    id: "payment",
    table: "AssetVendorPayment",
    label: "Vendor Payment",
    short: "5. Vendor Payment",
    codeField: "payment_no",
    prefix: "PAY-2026",
    nextLabel: "Create Acquisition",
    fields: [
      { key: "payment_no", label: "Payment No.", type: "text", required: true, showInTable: true },
      { key: "invoice_no", label: "Invoice No.", type: "text", required: true, showInTable: true },
      { key: "vendor_name", label: "Vendor Name", type: "text", required: true, showInTable: true },
      { key: "payment_date", label: "Payment Date", type: "date", required: true, showInTable: true },
      { key: "payment_mode", label: "Mode", type: "select", options: ["NEFT", "RTGS", "Cheque", "Letter of Credit", "UPI Corporate"], required: true, showInTable: true },
      { key: "utr_reference", label: "UTR / Ref No.", type: "text" },
      { key: "gross_amount_inr", label: "Gross Amount (₹)", type: "currency", required: true },
      { key: "tds_deducted_inr", label: "TDS Deducted (₹)", type: "currency", required: true },
      { key: "net_paid_inr", label: "Net Paid (₹)", type: "currency", required: true, showInTable: true },
      { key: "status", label: "Status", type: "select", options: ["Scheduled", "Processing", "Paid", "On Hold"], required: true, showInTable: true },
    ],
  },
];

function badgeTone(val: string): string {
  const s = val.toLowerCase();
  if (
    s.includes("capitalized") ||
    s.includes("recognized") ||
    s.includes("registered") ||
    s.includes("approved") ||
    s.includes("received") ||
    s.includes("verified") ||
    s.includes("passed") ||
    s.includes("paid") ||
    s.includes("posted") ||
    s.includes("converted") ||
    s.includes("invoiced")
  ) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
  }
  if (s.includes("reject") || s.includes("hold")) {
    return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800";
  }
  return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
}

export function AcquisitionWorkspace() {
  const { settings, activeTheme } = useTheme();
  const t = getTranslations(settings.language);

  const [mainTab, setMainTab] = useState<MainTab>("lifecycle");
  const [purchaseStage, setPurchaseStage] = useState<PurchaseStage>("pr");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const [acquisitions, setAcquisitions] = useState<RecordRow[]>([]);
  const [masterAssets, setMasterAssets] = useState<RecordRow[]>([]);
  const [prs, setPrs] = useState<RecordRow[]>([]);
  const [pos, setPos] = useState<RecordRow[]>([]);
  const [grns, setGrns] = useState<RecordRow[]>([]);
  const [invoices, setInvoices] = useState<RecordRow[]>([]);
  const [payments, setPayments] = useState<RecordRow[]>([]);

  // 4-Stage Acquisition Modal
  const [acqModalOpen, setAcqModalOpen] = useState(false);
  const [acqStageTab, setAcqStageTab] = useState<1 | 2 | 3 | 4>(1);
  const [editingAcq, setEditingAcq] = useState<RecordRow | null>(null);
  const [acqForm, setAcqForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Purchase Stage Modal
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [editingStageRow, setEditingStageRow] = useState<RecordRow | null>(null);
  const [stageForm, setStageForm] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [acqR, prR, poR, grnR, invR, payR, astR] = await Promise.all([
        fetch("/api/modules/AssetAcquisition").then((r) => r.json()),
        fetch("/api/modules/AssetPurchaseRequest").then((r) => r.json()),
        fetch("/api/modules/AssetPurchaseOrder").then((r) => r.json()),
        fetch("/api/modules/AssetGoodsReceipt").then((r) => r.json()),
        fetch("/api/modules/AssetPurchaseInvoice").then((r) => r.json()),
        fetch("/api/modules/AssetVendorPayment").then((r) => r.json()),
        fetch("/api/modules/AssetMaster").then((r) => r.json()),
      ]);
      setAcquisitions(Array.isArray(acqR.rows) ? acqR.rows : []);
      setPrs(Array.isArray(prR.rows) ? prR.rows : []);
      setPos(Array.isArray(poR.rows) ? poR.rows : []);
      setGrns(Array.isArray(grnR.rows) ? grnR.rows : []);
      setInvoices(Array.isArray(invR.rows) ? invR.rows : []);
      setPayments(Array.isArray(payR.rows) ? payR.rows : []);
      setMasterAssets(Array.isArray(astR.rows) ? astR.rows : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const stageRowsMap: Record<PurchaseStage, RecordRow[]> = useMemo(
    () => ({
      pr: prs,
      po: pos,
      grn: grns,
      invoice: invoices,
      payment: payments,
    }),
    [prs, pos, grns, invoices, payments]
  );

  const activeStageConfig =
    PURCHASE_STAGES.find((s) => s.id === purchaseStage) ?? PURCHASE_STAGES[0];

  const activeStageRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = stageRowsMap[purchaseStage] ?? [];
    if (!q) return list;
    return list.filter((r) =>
      Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [stageRowsMap, purchaseStage, search]);

  const filteredAcquisitions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return acquisitions;
    return acquisitions.filter((r) =>
      Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [acquisitions, search]);

  function openAcqModal(row: RecordRow | null, initialStage: 1 | 2 | 3 | 4 = 1) {
    setEditingAcq(row);
    setAcqStageTab(initialStage);
    const today = new Date().toISOString().slice(0, 10);
    setAcqForm({
      acquisition_no: String(
        row?.acquisition_no ?? `ACQ-2026-${101 + acquisitions.length}`
      ),
      asset_tag: String(row?.asset_tag ?? `AST-2026-${101 + acquisitions.length}`),
      asset_name: String(row?.asset_name ?? ""),
      asset_category: String(row?.asset_category ?? "CAT-MCH"),
      location_code: String(row?.location_code ?? "LOC-PUN-01"),
      pr_no: String(row?.pr_no ?? prs[0]?.pr_no ?? ""),
      po_number: String(row?.po_number ?? pos[0]?.po_no ?? ""),
      grn_no: String(row?.grn_no ?? grns[0]?.grn_no ?? ""),
      invoice_number: String(row?.invoice_number ?? invoices[0]?.invoice_no ?? ""),
      payment_no: String(row?.payment_no ?? payments[0]?.payment_no ?? ""),
      vendor_name: String(row?.vendor_name ?? ""),
      vendor_gstin: String(row?.vendor_gstin ?? ""),
      recognition_standard: String(
        row?.recognition_standard ?? "Ind AS 16 / AS 10"
      ),
      recognition_date: String(row?.recognition_date ?? today),
      recognition_status: String(row?.recognition_status ?? "Recognized"),
      registration_status: String(row?.registration_status ?? "Registered"),
      base_cost_inr: String(row?.base_cost_inr ?? "0"),
      freight_install_inr: String(row?.freight_install_inr ?? "0"),
      gst_amount_inr: String(row?.gst_amount_inr ?? "0"),
      itc_gst_credit_inr: String(row?.itc_gst_credit_inr ?? "0"),
      capitalized_cost_inr: String(row?.capitalized_cost_inr ?? "0"),
      acquisition_date: String(row?.acquisition_date ?? today),
      put_to_use_date: String(row?.put_to_use_date ?? today),
      valuation_method: String(row?.valuation_method ?? "Historical Cost"),
      fair_market_value_inr: String(row?.fair_market_value_inr ?? "0"),
      salvage_value_inr: String(row?.salvage_value_inr ?? "0"),
      impairment_loss_inr: String(row?.impairment_loss_inr ?? "0"),
      valuer_name: String(row?.valuer_name ?? "Internal Valuation Desk"),
      valuation_date: String(row?.valuation_date ?? today),
      status: String(row?.status ?? "Capitalized"),
    });
    setAcqModalOpen(true);
  }

  useAiNewTrigger("AssetAcquisition", () => openAcqModal(null, 1));

  // Recompute net capitalized cost whenever cost inputs change inside Acq Modal
  function updateAcqCostField(key: string, val: string) {
    setAcqForm((prev) => {
      const next = { ...prev, [key]: val };
      const base = Number(next.base_cost_inr || 0);
      const freight = Number(next.freight_install_inr || 0);
      const gst = Number(next.gst_amount_inr || 0);
      const itc = Number(next.itc_gst_credit_inr || 0);
      const cap = Math.max(0, base + freight + Math.max(0, gst - itc));
      next.capitalized_cost_inr = String(cap);
      if (!prev.fair_market_value_inr || prev.fair_market_value_inr === "0") {
        next.fair_market_value_inr = String(cap);
      }
      if (!prev.salvage_value_inr || prev.salvage_value_inr === "0") {
        next.salvage_value_inr = String(Math.round(cap * 0.05));
      }
      return next;
    });
  }

  async function handleSaveAcquisition(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...acqForm,
        base_cost_inr: Number(acqForm.base_cost_inr || 0),
        freight_install_inr: Number(acqForm.freight_install_inr || 0),
        gst_amount_inr: Number(acqForm.gst_amount_inr || 0),
        itc_gst_credit_inr: Number(acqForm.itc_gst_credit_inr || 0),
        capitalized_cost_inr: Number(acqForm.capitalized_cost_inr || 0),
        fair_market_value_inr: Number(acqForm.fair_market_value_inr || 0),
        salvage_value_inr: Number(acqForm.salvage_value_inr || 0),
        impairment_loss_inr: Number(acqForm.impairment_loss_inr || 0),
      };

      const res = await fetch("/api/modules/AssetAcquisition", {
        method: editingAcq ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingAcq ? { id: editingAcq.id, ...payload } : payload
        ),
      });

      if (res.ok) {
        setAcqModalOpen(false);
        setNotice(
          `Saved ${acqForm.acquisition_no} (${acqForm.asset_tag}) across Recognition, Registration, Capitalization & Valuation.`
        );
        setTimeout(() => setNotice(""), 4000);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncToAssetMaster(row: RecordRow) {
    const capCost = Number(row.capitalized_cost_inr || row.base_cost_inr || 0);
    const res = await fetch("/api/modules/AssetMaster", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        asset_code: String(row.asset_tag).replace("AST", "AM"),
        asset_tag: String(row.asset_tag),
        asset_name: String(row.asset_name),
        asset_type: "Plant & Machinery",
        category_code: String(row.asset_category || "CAT-MCH"),
        location_code: String(row.location_code || "LOC-PUN-01"),
        vendor_name: String(row.vendor_name || ""),
        po_number: String(row.po_number || ""),
        supplier_invoice: String(row.invoice_number || ""),
        purchase_value_inr: capCost,
        current_book_value_inr: capCost,
        capitalization_date: String(
          row.put_to_use_date ||
            row.acquisition_date ||
            new Date().toISOString().slice(0, 10)
        ),
        ownership_type: "Owned",
        status: "Active",
      }),
    });
    if (res.ok) {
      setNotice(`Registered ${row.asset_tag} directly into Asset Master.`);
      setTimeout(() => setNotice(""), 4000);
    }
  }

  function openStageModal(row: RecordRow | null, prefill?: Record<string, string>) {
    setEditingStageRow(row);
    const today = new Date().toISOString().slice(0, 10);
    const list = stageRowsMap[purchaseStage] ?? [];
    const init: Record<string, string> = {};
    for (const f of activeStageConfig.fields) {
      if (row && row[f.key] !== undefined && row[f.key] !== null) {
        init[f.key] = String(row[f.key]);
      } else if (prefill && prefill[f.key]) {
        init[f.key] = prefill[f.key];
      } else if (f.key === activeStageConfig.codeField) {
        init[f.key] = `${activeStageConfig.prefix}-${String(list.length + 101)}`;
      } else if (f.type === "select" && f.options?.length) {
        init[f.key] = f.options[0];
      } else if (f.type === "date") {
        init[f.key] = today;
      } else if (f.type === "number" || f.type === "currency") {
        init[f.key] = f.key === "gst_rate_percent" ? "18" : f.key === "quantity" || f.key === "quantity_received" ? "1" : "0";
      } else {
        init[f.key] = "";
      }
    }
    setStageForm(init);
    setStageModalOpen(true);
  }

  async function handleSaveStage(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string | number> = {};
      for (const f of activeStageConfig.fields) {
        const raw = stageForm[f.key] ?? "";
        if (f.type === "currency" || f.type === "number") {
          payload[f.key] = Number(raw || 0);
        } else {
          payload[f.key] = raw;
        }
      }
      // Auto-calc Invoice GST & Total or Payment Net Paid
      if (purchaseStage === "invoice") {
        const base = Number(payload.base_amount_inr || 0);
        const rate = Number(payload.gst_rate_percent || 18);
        const gst = Math.round(base * (rate / 100));
        payload.gst_amount_inr = gst;
        payload.total_invoice_inr = base + gst;
      }
      if (purchaseStage === "payment") {
        const gross = Number(payload.gross_amount_inr || 0);
        const tds = Number(payload.tds_deducted_inr || 0);
        payload.net_paid_inr = Math.max(0, gross - tds);
      }

      const res = await fetch(`/api/modules/${activeStageConfig.table}`, {
        method: editingStageRow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingStageRow ? { id: editingStageRow.id, ...payload } : payload
        ),
      });

      if (res.ok) {
        setStageModalOpen(false);
        setNotice(`Saved ${activeStageConfig.label} record.`);
        setTimeout(() => setNotice(""), 3500);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  function handleAdvanceStage(row: RecordRow) {
    if (purchaseStage === "pr") {
      setPurchaseStage("po");
      openStageModal(null, {
        pr_no: String(row.pr_no ?? ""),
        po_amount_inr: String(row.estimated_cost_inr ?? "0"),
      });
    } else if (purchaseStage === "po") {
      setPurchaseStage("grn");
      openStageModal(null, {
        po_no: String(row.po_no ?? ""),
        warehouse_location: String(row.delivery_location ?? ""),
      });
    } else if (purchaseStage === "grn") {
      setPurchaseStage("invoice");
      const linkedPo = pos.find((p) => String(p.po_no) === String(row.po_no));
      openStageModal(null, {
        grn_no: String(row.grn_no ?? ""),
        po_no: String(row.po_no ?? ""),
        vendor_name: String(linkedPo?.vendor_name ?? ""),
        vendor_gstin: String(linkedPo?.vendor_gstin ?? ""),
        base_amount_inr: String(linkedPo?.po_amount_inr ?? "0"),
      });
    } else if (purchaseStage === "invoice") {
      setPurchaseStage("payment");
      openStageModal(null, {
        invoice_no: String(row.invoice_no ?? ""),
        vendor_name: String(row.vendor_name ?? ""),
        gross_amount_inr: String(row.total_invoice_inr ?? "0"),
        tds_deducted_inr: String(
          Math.round(Number(row.base_amount_inr || 0) * 0.01)
        ),
      });
    } else if (purchaseStage === "payment") {
      const inv = invoices.find(
        (i) => String(i.invoice_no) === String(row.invoice_no)
      );
      const po = pos.find((p) => String(p.po_no) === String(inv?.po_no));
      setMainTab("lifecycle");
      openAcqModal(
        {
          pr_no: String(po?.pr_no ?? ""),
          po_number: String(inv?.po_no ?? ""),
          grn_no: String(inv?.grn_no ?? ""),
          invoice_number: String(row.invoice_no ?? ""),
          payment_no: String(row.payment_no ?? ""),
          vendor_name: String(row.vendor_name ?? ""),
          vendor_gstin: String(inv?.vendor_gstin ?? ""),
          base_cost_inr: Number(inv?.base_amount_inr || 0),
          gst_amount_inr: Number(inv?.gst_amount_inr || 0),
          itc_gst_credit_inr: Number(inv?.gst_amount_inr || 0),
          capitalized_cost_inr: Number(inv?.base_amount_inr || 0),
          fair_market_value_inr: Number(inv?.base_amount_inr || 0),
          salvage_value_inr: Math.round(Number(inv?.base_amount_inr || 0) * 0.05),
        },
        1
      );
    }
  }

  async function handleDeleteStage(id: string) {
    await fetch(
      `/api/modules/${activeStageConfig.table}?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    await loadAll();
  }

  async function handleDeleteAcq(id: string) {
    await fetch(
      `/api/modules/AssetAcquisition?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    await loadAll();
  }

  function handleExportCsv() {
    if (acquisitions.length === 0) return;
    const keys = Object.keys(acquisitions[0]);
    const lines = [
      keys.join(","),
      ...acquisitions.map((r) =>
        keys
          .map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AssetAcquisition_Pipeline.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCapitalized = acquisitions.reduce(
    (s, a) => s + Number(a.capitalized_cost_inr || 0),
    0
  );
  const totalFairValue = acquisitions.reduce(
    (s, a) => s + Number(a.fair_market_value_inr || a.capitalized_cost_inr || 0),
    0
  );
  const totalItc = acquisitions.reduce(
    (s, a) => s + Number(a.itc_gst_credit_inr || 0),
    0
  );

  return (
    <ErpShell activeModuleId="AssetAcquisition">
      {/* Header & Top Pipeline */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm mb-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              style={{ background: activeTheme.background }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            >
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {t.modules.AssetAcquisition?.name ?? "Asset Acquisition"}
                </h1>
                <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  Recognition • Registration • Capitalization • Valuation
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                End-to-End Asset Purchase (PR → PO → GRN → Invoice → Payment) &amp;
                Statutory Capitalization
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
              onClick={() => openAcqModal(null, 1)}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Acquisition</span>
            </button>
          </div>
        </div>

        {/* Connected 5 Purchase + 4 Acquisition Summary Strip */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { id: "pr" as PurchaseStage, label: "Purchase Request", count: prs.length, icon: FileText },
            { id: "po" as PurchaseStage, label: "Purchase Order", count: pos.length, icon: ShoppingCart },
            { id: "grn" as PurchaseStage, label: "Goods Receipt", count: grns.length, icon: PackageCheck },
            { id: "invoice" as PurchaseStage, label: "Purchase Invoice", count: invoices.length, icon: Receipt },
            { id: "payment" as PurchaseStage, label: "Vendor Payment", count: payments.length, icon: CreditCard },
          ].map((s) => {
            const Icon = s.icon;
            const active = mainTab === "purchase" && purchaseStage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setMainTab("purchase");
                  setPurchaseStage(s.id);
                }}
                style={
                  active
                    ? {
                        borderColor: activeTheme.primary,
                        backgroundColor: activeTheme.softBg,
                      }
                    : undefined
                }
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 cursor-pointer transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span className="font-semibold truncate">{s.label}</span>
                </div>
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {s.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Primary Workspace Tabs */}
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              { id: "lifecycle", label: "Acquisition Lifecycle (4 Stages)", icon: Landmark },
              { id: "purchase", label: "Asset Purchase Pipeline (5 Stages)", icon: ShoppingCart },
              { id: "recognition", label: "Recognition & Registration", icon: ClipboardCheck },
              { id: "capitalization", label: "Capitalization & Valuation", icon: Scale },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mainTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMainTab(item.id)}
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

      {/* TAB 1: ACQUISITION LIFECYCLE OVERVIEW */}
      {mainTab === "lifecycle" && (
        <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search acquisition, PO, GRN, invoice..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-8 pr-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="text-xs text-slate-500">
              Total Capitalized:{" "}
              <strong className="text-slate-900 dark:text-white">
                {formatINR(totalCapitalized)}
              </strong>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">Acq. No. / Asset</th>
                  <th className="px-4 py-3">Purchase Trail</th>
                  <th className="px-4 py-3">1. Recognition</th>
                  <th className="px-4 py-3">2. Registration</th>
                  <th className="px-4 py-3">3. Capitalization</th>
                  <th className="px-4 py-3">4. Valuation</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Loading acquisitions...
                    </td>
                  </tr>
                ) : (
                  filteredAcquisitions.map((r) => (
                    <tr
                      key={String(r.id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-[#7a1818] dark:text-rose-400">
                          {String(r.acquisition_no)}
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {String(r.asset_tag)} — {String(r.asset_name)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {String(r.vendor_name)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>PR: {String(r.pr_no || "-")}</div>
                        <div>PO: {String(r.po_number || "-")}</div>
                        <div>GRN: {String(r.grn_no || "-")}</div>
                        <div>PAY: {String(r.payment_no || "-")}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeTone(
                            String(r.recognition_status || "Recognized")
                          )}`}
                        >
                          {String(r.recognition_status || "Recognized")}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {String(r.recognition_standard || "Ind AS 16")}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeTone(
                            String(r.registration_status || "Registered")
                          )}`}
                        >
                          {String(r.registration_status || "Registered")}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {String(r.asset_category || "CAT-MCH")}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {formatINR(Number(r.capitalized_cost_inr || 0))}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Base: {formatINR(Number(r.base_cost_inr || 0))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatINR(
                            Number(
                              r.fair_market_value_inr ||
                                r.capitalized_cost_inr ||
                                0
                            )
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {String(r.valuation_method || "Historical Cost")}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openAcqModal(r, 1)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Edit 4-Stage Acquisition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAcq(String(r.id))}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ASSET PURCHASE PIPELINE (5 STAGES) */}
      {mainTab === "purchase" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap gap-1.5">
              {PURCHASE_STAGES.map((st) => {
                const active = purchaseStage === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setPurchaseStage(st.id)}
                    style={
                      active ? { background: activeTheme.background } : undefined
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {st.short}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => openStageModal(null)}
              style={{ background: activeTheme.background }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New {activeStageConfig.label}</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    {activeStageConfig.fields
                      .filter((f) => f.showInTable !== false)
                      .map((f) => (
                        <th key={f.key} className="px-4 py-3 whitespace-nowrap">
                          {f.label}
                        </th>
                      ))}
                    <th className="px-4 py-3 text-right whitespace-nowrap">
                      Pipeline &amp; Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeStageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        No {activeStageConfig.label} records found.
                      </td>
                    </tr>
                  ) : (
                    activeStageRows.map((row) => (
                      <tr
                        key={String(row.id)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                      >
                        {activeStageConfig.fields
                          .filter((f) => f.showInTable !== false)
                          .map((f) => {
                            const val = row[f.key];
                            return (
                              <td
                                key={f.key}
                                className="px-4 py-3 whitespace-nowrap"
                              >
                                {f.type === "currency" ? (
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {formatINR(Number(val || 0))}
                                  </span>
                                ) : f.key === "status" ||
                                  f.key === "priority" ||
                                  f.key === "condition_check" ? (
                                  <span
                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeTone(
                                      String(val ?? "")
                                    )}`}
                                  >
                                    {String(val ?? "-")}
                                  </span>
                                ) : f.key === activeStageConfig.codeField ? (
                                  <span className="font-mono font-semibold text-[#7a1818] dark:text-rose-400">
                                    {String(val ?? "-")}
                                  </span>
                                ) : (
                                  String(val ?? "-")
                                )}
                              </td>
                            );
                          })}
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {activeStageConfig.nextLabel && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceStage(row)}
                                className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 cursor-pointer"
                              >
                                <span>{activeStageConfig.nextLabel}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openStageModal(row)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStage(String(row.id))}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ASSET RECOGNITION & REGISTRATION */}
      {mainTab === "recognition" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {acquisitions.map((r) => (
            <div
              key={String(r.id)}
              className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#7a1818] dark:text-rose-400">
                    {String(r.acquisition_no)} • {String(r.asset_tag)}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {String(r.asset_name)}
                  </h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeTone(
                    String(r.recognition_status || "Recognized")
                  )}`}
                >
                  {String(r.recognition_status || "Recognized")}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-slate-400">Recognition Standard</div>
                  <div className="font-semibold">
                    {String(r.recognition_standard || "Ind AS 16 / AS 10")}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Recognition Date</div>
                  <div className="font-semibold">
                    {String(r.recognition_date || r.acquisition_date)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Registration Status</div>
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {String(r.registration_status || "Registered")}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Category / Location</div>
                  <div className="font-semibold">
                    {String(r.asset_category || "CAT-MCH")} •{" "}
                    {String(r.location_code || "LOC-PUN-01")}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => openAcqModal(r, 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Edit Recognition &amp; Registration
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncToAssetMaster(r)}
                  style={{ background: activeTheme.background }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  <span>Sync to Asset Master</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: ASSET CAPITALIZATION & VALUATION */}
      {mainTab === "capitalization" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Total Capitalized Cost</div>
              <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {formatINR(totalCapitalized)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Total Fair Market Valuation</div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {formatINR(totalFairValue)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">GST Input Tax Credit (ITC)</div>
              <div className="mt-1 text-xl font-extrabold text-sky-700 dark:text-sky-400">
                {formatINR(totalItc)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th className="px-4 py-3">Asset</th>
                    <th className="px-4 py-3">Base Cost</th>
                    <th className="px-4 py-3">Freight &amp; Install</th>
                    <th className="px-4 py-3">GST / ITC</th>
                    <th className="px-4 py-3">Capitalized Cost</th>
                    <th className="px-4 py-3">Valuation Method</th>
                    <th className="px-4 py-3">Fair Market Value</th>
                    <th className="px-4 py-3">Salvage Value</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {acquisitions.map((r) => (
                    <tr key={String(r.id)}>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{String(r.asset_tag)}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {String(r.asset_name)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {formatINR(Number(r.base_cost_inr || 0))}
                      </td>
                      <td className="px-4 py-3">
                        {formatINR(Number(r.freight_install_inr || 0))}
                      </td>
                      <td className="px-4 py-3">
                        <div>{formatINR(Number(r.gst_amount_inr || 0))}</div>
                        <div className="text-[10px] text-emerald-600">
                          ITC: {formatINR(Number(r.itc_gst_credit_inr || 0))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        {formatINR(Number(r.capitalized_cost_inr || 0))}
                      </td>
                      <td className="px-4 py-3">
                        {String(r.valuation_method || "Historical Cost")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(Number(r.fair_market_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3">
                        {formatINR(Number(r.salvage_value_inr || 0))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAcqModal(r, 3)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4-STAGE ASSET ACQUISITION MODAL */}
      {acqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingAcq
                    ? `Edit Acquisition: ${acqForm.acquisition_no}`
                    : "New Asset Acquisition (4-Stage Lifecycle)"}
                </h2>
                <p className="text-xs text-slate-500">
                  Recognition → Registration → Capitalization → Valuation
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAcqModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 4 Stage Tabs inside Modal */}
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-6 py-2.5 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50">
              {[
                { id: 1 as const, label: "1. Asset Recognition" },
                { id: 2 as const, label: "2. Asset Registration" },
                { id: 3 as const, label: "3. Asset Capitalization" },
                { id: 4 as const, label: "4. Asset Valuation" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setAcqStageTab(st.id)}
                  style={
                    acqStageTab === st.id
                      ? { background: activeTheme.background }
                      : undefined
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    acqStageTab === st.id
                      ? "text-white"
                      : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSaveAcquisition}
              className="p-6 space-y-4 max-h-[68vh] overflow-y-auto"
            >
              {acqStageTab === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Acquisition No. *
                    </label>
                    <input
                      required
                      value={acqForm.acquisition_no ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          acquisition_no: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Recognition Standard
                    </label>
                    <select
                      value={acqForm.recognition_standard ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          recognition_standard: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option>Ind AS 16 / AS 10</option>
                      <option>Companies Act 2013</option>
                      <option>IFRS IAS 16</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Recognition Date
                    </label>
                    <input
                      type="date"
                      value={acqForm.recognition_date ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          recognition_date: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Recognition Status
                    </label>
                    <select
                      value={acqForm.recognition_status ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          recognition_status: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option>Recognized</option>
                      <option>Pending Recognition</option>
                      <option>Expensed (OpEx)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Linked PR / PO / GRN
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        placeholder="PR No."
                        value={acqForm.pr_no ?? ""}
                        onChange={(e) =>
                          setAcqForm((p) => ({ ...p, pr_no: e.target.value }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <input
                        placeholder="PO No."
                        value={acqForm.po_number ?? ""}
                        onChange={(e) =>
                          setAcqForm((p) => ({
                            ...p,
                            po_number: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <input
                        placeholder="GRN No."
                        value={acqForm.grn_no ?? ""}
                        onChange={(e) =>
                          setAcqForm((p) => ({ ...p, grn_no: e.target.value }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Invoice / Payment Ref
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Invoice No."
                        value={acqForm.invoice_number ?? ""}
                        onChange={(e) =>
                          setAcqForm((p) => ({
                            ...p,
                            invoice_number: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <input
                        placeholder="Payment No."
                        value={acqForm.payment_no ?? ""}
                        onChange={(e) =>
                          setAcqForm((p) => ({
                            ...p,
                            payment_no: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {acqStageTab === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold mb-1">
                      Select Existing Asset from Database (or type new below)
                    </label>
                    <select
                      value={
                        masterAssets.some(
                          (a) => String(a.asset_tag) === acqForm.asset_tag
                        )
                          ? acqForm.asset_tag
                          : ""
                      }
                      onChange={(e) => {
                        const found = masterAssets.find(
                          (a) => String(a.asset_tag) === e.target.value
                        );
                        if (!found) return;
                        const cost = Number(found.purchase_value_inr ?? 0);
                        const book = Number(found.current_book_value_inr ?? cost);
                        const salvage = Math.round(cost * 0.05);
                        setAcqForm((p) => ({
                          ...p,
                          asset_tag: String(found.asset_tag ?? ""),
                          asset_name: String(found.asset_name ?? ""),
                          asset_category: String(
                            found.category_code ?? p.asset_category ?? "CAT-MCH"
                          ),
                          location_code: String(
                            found.location_code ?? p.location_code ?? "LOC-PUN-01"
                          ),
                          vendor_name: String(
                            found.vendor_name ??
                              found.manufacturer ??
                              p.vendor_name ??
                              ""
                          ),
                          po_number: String(found.po_number ?? p.po_number ?? ""),
                          invoice_number: String(
                            found.supplier_invoice ?? p.invoice_number ?? ""
                          ),
                          base_cost_inr: String(cost),
                          capitalized_cost_inr: String(cost),
                          fair_market_value_inr: String(book || cost),
                          salvage_value_inr: String(salvage),
                          put_to_use_date: String(
                            found.capitalization_date ?? p.put_to_use_date ?? ""
                          ),
                        }));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">
                        -- Choose existing Asset Master item (Optional) --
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
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Asset Tag *
                    </label>
                    <input
                      required
                      value={acqForm.asset_tag ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({ ...p, asset_tag: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Asset Name *
                    </label>
                    <input
                      required
                      value={acqForm.asset_name ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({ ...p, asset_name: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Category Code
                    </label>
                    <input
                      value={acqForm.asset_category ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          asset_category: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Location Code
                    </label>
                    <input
                      value={acqForm.location_code ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          location_code: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Vendor Name
                    </label>
                    <input
                      value={acqForm.vendor_name ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          vendor_name: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Registration Status
                    </label>
                    <select
                      value={acqForm.registration_status ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          registration_status: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option>Registered</option>
                      <option>Pending Registration</option>
                    </select>
                  </div>
                </div>
              )}

              {acqStageTab === 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Base Cost (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.base_cost_inr ?? "0"}
                      onChange={(e) =>
                        updateAcqCostField("base_cost_inr", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Freight &amp; Installation Cost (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.freight_install_inr ?? "0"}
                      onChange={(e) =>
                        updateAcqCostField("freight_install_inr", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      GST Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.gst_amount_inr ?? "0"}
                      onChange={(e) =>
                        updateAcqCostField("gst_amount_inr", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      ITC GST Credit Claimed (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.itc_gst_credit_inr ?? "0"}
                      onChange={(e) =>
                        updateAcqCostField("itc_gst_credit_inr", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Net Capitalized Cost (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.capitalized_cost_inr ?? "0"}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          capitalized_cost_inr: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Put-to-Use Date
                    </label>
                    <input
                      type="date"
                      value={acqForm.put_to_use_date ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          put_to_use_date: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}

              {acqStageTab === 4 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Valuation Method
                    </label>
                    <select
                      value={acqForm.valuation_method ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          valuation_method: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option>Historical Cost</option>
                      <option>Fair Value</option>
                      <option>Revalued Model</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Fair Market Value (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.fair_market_value_inr ?? "0"}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          fair_market_value_inr: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Salvage / Scrap Value (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.salvage_value_inr ?? "0"}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          salvage_value_inr: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Impairment Loss (₹)
                    </label>
                    <input
                      type="number"
                      value={acqForm.impairment_loss_inr ?? "0"}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          impairment_loss_inr: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Valuer Name
                    </label>
                    <input
                      value={acqForm.valuer_name ?? ""}
                      onChange={(e) =>
                        setAcqForm((p) => ({
                          ...p,
                          valuer_name: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Overall Acquisition Status
                    </label>
                    <select
                      value={acqForm.status ?? "Capitalized"}
                      onChange={(e) =>
                        setAcqForm((p) => ({ ...p, status: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option>Draft</option>
                      <option>Pending Capitalization</option>
                      <option>Capitalized</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAcqModalOpen(false)}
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
                  {saving ? "Saving..." : "Save Acquisition"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PURCHASE STAGE MODAL (PR / PO / GRN / INVOICE / PAYMENT) */}
      {stageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden dark:bg-slate-900 dark:border dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingStageRow
                    ? `Edit ${activeStageConfig.label}`
                    : `New ${activeStageConfig.label}`}
                </h2>
                <p className="text-xs text-slate-500">
                  Connected Asset Purchase Pipeline inside Asset Acquisition
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStageModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveStage}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              {purchaseStage === "pr" && masterAssets.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Link Existing Asset (Optional — auto-fills description, category &amp; cost)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const found = masterAssets.find(
                        (a) => String(a.asset_tag) === e.target.value
                      );
                      if (!found) return;
                      setStageForm((p) => ({
                        ...p,
                        asset_description: String(found.asset_name ?? ""),
                        category_code: String(found.category_code ?? "CAT-MCH"),
                        department: String(
                          found.assigned_department ?? p.department ?? ""
                        ),
                        estimated_cost_inr: String(
                          found.purchase_value_inr ?? "0"
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="">
                      -- Select Existing Asset (Optional) --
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeStageConfig.fields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {f.label}
                      {f.required && (
                        <span className="text-red-500 ml-0.5">*</span>
                      )}
                    </label>
                    {f.type === "select" ? (
                      <select
                        value={stageForm[f.key] ?? ""}
                        onChange={(e) =>
                          setStageForm((p) => ({
                            ...p,
                            [f.key]: e.target.value,
                          }))
                        }
                        required={f.required}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {f.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={
                          f.type === "currency" || f.type === "number"
                            ? "number"
                            : f.type === "date"
                            ? "date"
                            : "text"
                        }
                        step={
                          f.type === "currency" || f.type === "number"
                            ? "any"
                            : undefined
                        }
                        value={stageForm[f.key] ?? ""}
                        onChange={(e) =>
                          setStageForm((p) => ({
                            ...p,
                            [f.key]: e.target.value,
                          }))
                        }
                        required={f.required}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setStageModalOpen(false)}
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
                  {saving ? "Saving..." : `Save ${activeStageConfig.label}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
