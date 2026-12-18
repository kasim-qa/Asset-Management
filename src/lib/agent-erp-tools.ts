import {
  ASSET_MODULES,
  formatINR,
  getModuleDisplayName,
} from "@/lib/asset-modules";
import { listTableRecords } from "@/lib/server-store";
import type { RecordRow } from "@/lib/seed-data";

export const ALL_ERP_TABLES = [
  ...ASSET_MODULES.map((m) => m.id),
  "AssetPurchaseRequest",
  "AssetPurchaseOrder",
  "AssetGoodsReceipt",
  "AssetPurchaseInvoice",
  "AssetVendorPayment",
] as const;

export type FullErpDataset = Record<string, RecordRow[]>;

export async function loadFullErpDataset(): Promise<FullErpDataset> {
  const uniqueTables = Array.from(new Set(ALL_ERP_TABLES));
  const results = await Promise.all(
    uniqueTables.map(async (tbl) => {
      const { rows } = await listTableRecords(tbl);
      return [tbl, rows] as const;
    })
  );
  return Object.fromEntries(results);
}

export interface GlobalErpMatch {
  table: string;
  tableDisplayName: string;
  recordRef: string;
  snippet: string;
  row: RecordRow;
}

export function searchAcrossAllErpTables(
  dataset: FullErpDataset,
  query: string,
  limit = 10
): GlobalErpMatch[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 3 &&
        ![
          "the",
          "and",
          "for",
          "with",
          "what",
          "show",
          "find",
          "check",
          "tell",
          "about",
          "from",
          "this",
          "that",
          "all",
          "our",
          "data",
          "real",
          "world",
          "draft",
          "write",
          "email",
          "memo",
          "report",
          "compare",
          "erp",
          "summary",
          "risks",
          "risk",
          "look",
          "rules",
          "rule",
        ].includes(t)
    );

  if (tokens.length === 0) return [];

  const matches: { score: number; match: GlobalErpMatch }[] = [];

  for (const [table, rows] of Object.entries(dataset)) {
    const mod = ASSET_MODULES.find((m) => m.id === table);
    const codeKey = mod?.codeField || "id";
    const display = getModuleDisplayName(table);

    for (const row of rows) {
      const joined = Object.values(row)
        .map((v) => String(v ?? ""))
        .join(" ")
        .toLowerCase();

      let score = 0;
      for (const tok of tokens) {
        if (joined.includes(tok)) {
          score += tok.includes("-") ? 4 : 1;
        }
      }
      if (score > 0) {
        const ref = String(row[codeKey] ?? row.asset_tag ?? row.id ?? table);
        const label =
          row.asset_name ||
          row.category_name ||
          row.plant_name ||
          row.employee_name ||
          row.document_title ||
          row.issue_summary ||
          row.summary ||
          row.vendor_name ||
          "";
        matches.push({
          score,
          match: {
            table,
            tableDisplayName: display,
            recordRef: ref,
            snippet: label ? `${ref} — ${String(label)}` : ref,
            row,
          },
        });
      }
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((m) => m.match);
}

export interface HistoryItem {
  role: "user" | "assistant";
  text: string;
}

export function extractEntityReferences(
  query: string,
  history: HistoryItem[],
  currentPath: string,
  dataset: FullErpDataset
) {
  const assets = dataset.AssetMaster ?? [];
  const employees = dataset.EmployeeMaster ?? [];
  const categories = dataset.AssetCategory ?? [];

  // Search current query first, then recent conversation history (Meta AI multi-turn memory)
  const combinedTexts = [
    query,
    currentPath,
    ...history.slice(-4).reverse().map((h) => h.text),
  ];

  let matchedAsset: RecordRow | undefined;
  for (const txt of combinedTexts) {
    const tagMatch = txt.match(/AST-[A-Z]+-\d+/i);
    if (tagMatch) {
      matchedAsset = assets.find(
        (a) =>
          String(a.asset_tag ?? "").toLowerCase() === tagMatch[0].toLowerCase()
      );
      if (matchedAsset) break;
    }
    const qLower = txt.toLowerCase();
    const byName = assets.find((a) => {
      const name = String(a.asset_name ?? "").toLowerCase();
      return name
        .split(/\s+/)
        .some((w) => w.length >= 5 && qLower.includes(w));
    });
    if (byName) {
      matchedAsset = byName;
      break;
    }
  }

  let matchedEmployee: RecordRow | undefined;
  for (const txt of combinedTexts) {
    const empMatch = txt.match(/EMP-\d+/i);
    if (empMatch) {
      matchedEmployee = employees.find(
        (e) =>
          String(e.employee_id ?? "").toLowerCase() ===
          empMatch[0].toLowerCase()
      );
      if (matchedEmployee) break;
    }
    const qLower = txt.toLowerCase();
    const byName = employees.find((e) => {
      const name = String(e.employee_name ?? "").toLowerCase();
      return (
        name &&
        name.split(/\s+/).some((part) => part.length >= 4 && qLower.includes(part))
      );
    });
    if (byName) {
      matchedEmployee = byName;
      break;
    }
  }

  let matchedCategory: RecordRow | undefined;
  for (const txt of combinedTexts) {
    const catMatch = txt.match(/CAT-[A-Z]+/i);
    if (catMatch) {
      matchedCategory = categories.find(
        (c) =>
          String(c.category_code ?? "").toLowerCase() ===
          catMatch[0].toLowerCase()
      );
      if (matchedCategory) break;
    }
  }

  // Detect active module from current route
  const modMatch = currentPath.match(/\/modules\/([^/?#]+)/i);
  const currentModuleId = modMatch ? modMatch[1] : undefined;

  return {
    matchedAsset,
    matchedEmployee,
    matchedCategory,
    currentModuleId,
  };
}

export interface GeneratedDraft {
  title: string;
  kind: "email" | "sop" | "memo" | "executive_summary";
  content: string;
}

export function generateErpDraft(
  query: string,
  dataset: FullErpDataset,
  matchedAsset?: RecordRow,
  matchedEmployee?: RecordRow
): GeneratedDraft {
  const q = query.toLowerCase();
  const assets = dataset.AssetMaster ?? [];
  const insRows = dataset.AssetInsurance ?? [];
  const wrnRows = dataset.AssetWarranty ?? [];
  const depRows = dataset.AssetDepreciation ?? [];
  const aprRows = dataset.AssetApproval ?? [];

  if (q.includes("sop") || q.includes("checklist") || q.includes("maintenance plan")) {
    const ast = matchedAsset ?? assets[0];
    const tag = String(ast?.asset_tag ?? "AST-PUN-001");
    const name = String(ast?.asset_name ?? "Industrial Asset");
    return {
      kind: "sop",
      title: `Preventive Maintenance SOP — ${tag}`,
      content: `STANDARD OPERATING PROCEDURE (SOP): PREVENTIVE MAINTENANCE\nAsset: ${tag} — ${name}\nOEM / Manufacturer: ${String(ast?.manufacturer ?? "OEM")}\nLocation: ${String(ast?.location_code ?? "LOC-PUN-01")} | Custodian: ${String(ast?.custodian ?? matchedEmployee?.employee_name ?? "Plant Maintenance")}\n\n1. PRE-CHECK & LOCKOUT-TAGOUT (LOTO)\n   - Isolate main 415V 3-phase isolator & apply LOTO tag.\n   - Verify power rating specs (${String(ast?.power_rating ?? "Rated industrial supply")}) and zero-energy state.\n\n2. MECHANICAL & SAFETY INSPECTION\n   - Inspect critical wear components, seals, lubrication levels, and safety interlocks.\n   - Confirm compliance certificate (${String(ast?.safety_certificate ?? "ISO-45001")}) validity.\n\n3. CALIBRATION & TEST RUN\n   - Perform dry run test cycle and log vibration/temperature readings in Asset Maintenance.\n   - Update Verification & Next Service Date in NEXORA Asset One.`,
    };
  }

  if (q.includes("memo") || q.includes("capex") || q.includes("justification")) {
    const ast = matchedAsset ?? assets[0];
    const cost = Number(ast?.purchase_value_inr || 4850000);
    return {
      kind: "memo",
      title: `CapEx & Asset Valuation Memo — ${String(ast?.asset_tag ?? "Portfolio")}`,
      content: `INTERNAL CAPEX & STATUTORY COMPLIANCE MEMORANDUM\nTo: CFO Finance Desk & Plant Leadership\nFrom: NEXORA Asset Management Desk\nSubject: Capitalization & Valuation Review — ${String(ast?.asset_tag)} (${String(ast?.asset_name)})\n\n1. ASSET FINANCIAL PROFILE\n   - Acquisition Cost: ${formatINR(cost)} | Current Net Book Value: ${formatINR(Number(ast?.current_book_value_inr || cost))}\n   - Category: ${String(ast?.category_code)} (${String(ast?.asset_type)})\n\n2. STATUTORY ACCOUNTING TREATMENT\n   - Tangible assets follow Companies Act 2013 Schedule II (5% residual floor) and Income Tax Act Sec. 32 block WDV.\n   - Intangible software/IP assets follow Ind AS 38 / AS 26 amortisation over finite useful life (0% residual value).\n\n3. RECOMMENDATION\n   - Maintain insurance coverage parity with replacement value and verify physical custody annually via Asset Verification.`,
    };
  }

  if (q.includes("board") || q.includes("executive summary") || q.includes("summary report")) {
    const totalCap = assets.reduce((s, a) => s + Number(a.purchase_value_inr || 0), 0);
    const totalNbv = assets.reduce((s, a) => s + Number(a.current_book_value_inr || 0), 0);
    const totalDep = depRows.reduce((s, d) => s + Number(d.depreciation_amount_inr || 0), 0);
    const totalIns = insRows.reduce((s, i) => s + Number(i.sum_insured_inr || 0), 0);
    return {
      kind: "executive_summary",
      title: "Executive Asset Management Summary (FY 2026-27)",
      content: `NEXORA ASSET ONE PVT LTD — EXECUTIVE PORTFOLIO BRIEFING\n\n• Total Capitalized Portfolio Cost: ${formatINR(totalCap)} across ${assets.length} active industrial & intangible assets.\n• Aggregate Net Book Value (NBV): ${formatINR(totalNbv)}.\n• Current Period Depreciation & Amortisation Posted: ${formatINR(totalDep)} (${depRows.length} transactions).\n• Active Insurance Coverage: ${formatINR(totalIns)} (${insRows.length} policies).\n• Governance Queue: ${aprRows.filter((a) => String(a.status) === "Pending").length} pending approval sign-off(s).\n\nNext Action: Review expiring warranties/insurance policies in Maintenance & Compliance workspaces before quarter close.`,
    };
  }

  // Default Email Draft (Insurance Renewal / Warranty / Audit / Vendor Notice)
  const insDue = insRows.find((i) => String(i.status).toLowerCase().includes("renewal")) ?? insRows[0];
  const wrnSoon = wrnRows.find((w) => String(w.status).toLowerCase().includes("expir")) ?? wrnRows[0];
  const target = matchedAsset;

  // Insurance & Warranty Renewal Email Draft (prioritize over stale multi-turn asset match)
  if (q.includes("insurance") || q.includes("warranty") || q.includes("renewal")) {
    return {
      kind: "email",
      title: "Draft Insurance & Warranty Renewal Notice",
      content: `Subject: Urgent Renewal Request — Policy ${String(insDue?.policy_no ?? "POL-NIA-55190")} & Warranty ${String(wrnSoon?.warranty_no ?? "WRN-2026-002")}\n\nDear Partner / Underwriting Desk,\n\nWe are initiating the FY 2026-27 renewal review for NEXORA Asset One Pvt Ltd:\n\n1. Insurance Policy: ${String(insDue?.policy_no ?? "POL-NIA-55190")} (${String(insDue?.insurer_name ?? "Insurer")}) for ${String(insDue?.asset_tag ?? "")} — Coverage ${formatINR(Number(insDue?.sum_insured_inr || 0))}, Expiry ${String(insDue?.expiry_date ?? "")}.\n2. OEM Warranty Check: ${String(wrnSoon?.warranty_no ?? "WRN-2026-002")} (${String(wrnSoon?.warranty_provider ?? "OEM")}) expiring ${String(wrnSoon?.warranty_end_date ?? "")}.\n\nKindly share the renewal quote, endorsement terms, and GST tax invoice at your earliest convenience.\n\nRegards,\nFinance & Asset Operations — NEXORA ASSET ONE PVT LTD`,
    };
  }

  if (target) {
    return {
      kind: "email",
      title: `Draft Communication — ${String(target.asset_tag)}`,
      content: `Subject: Action Required: Asset Service / Compliance Review for ${String(target.asset_tag)} (${String(target.asset_name)})\n\nDear ${String(matchedEmployee?.employee_name ?? target.custodian ?? target.vendor_name ?? "Team")},\n\nThis is an automated notice from NEXORA Asset One regarding asset ${String(target.asset_tag)} (${String(target.asset_name)}) located at ${String(target.location_code)}.\n\nKey Details:\n- Current Net Book Value: ${formatINR(Number(target.current_book_value_inr || 0))}\n- Status / Condition: ${String(target.status)} (${String(target.asset_condition ?? "Good")})\n- Category: ${String(target.category_code)}\n\nPlease confirm preventive maintenance readiness, custody verification, and compliance documentation by end of week.\n\nRegards,\nAsset Governance Desk — NEXORA ASSET ONE PVT LTD`,
    };
  }

  return {
    kind: "email",
    title: "Draft Insurance & Warranty Renewal Notice",
    content: `Subject: Urgent Renewal Request — Policy ${String(insDue?.policy_no ?? "POL-NIA-55190")} & Warranty ${String(wrnSoon?.warranty_no ?? "WRN-2026-002")}\n\nDear Partner / Underwriting Desk,\n\nWe are initiating the FY 2026-27 renewal review for NEXORA Asset One Pvt Ltd:\n\n1. Insurance Policy: ${String(insDue?.policy_no ?? "N/A")} (${String(insDue?.insurer_name ?? "Insurer")}) for ${String(insDue?.asset_tag ?? "")} — Coverage ${formatINR(Number(insDue?.sum_insured_inr || 0))}, Expiry ${String(insDue?.expiry_date ?? "")}.\n2. OEM Warranty Check: ${String(wrnSoon?.warranty_no ?? "N/A")} (${String(wrnSoon?.warranty_provider ?? "OEM")}) expiring ${String(wrnSoon?.warranty_end_date ?? "")}.\n\nKindly share the renewal quote, endorsement terms, and GST tax invoice at your earliest convenience.\n\nRegards,\nFinance & Asset Operations — NEXORA ASSET ONE PVT LTD`,
  };
}

const MODULE_ALIASES: Record<string, string[]> = {
  AssetMaster: ["asset master", "asset registry", "assets", "master"],
  AssetCategory: ["asset category", "asset categories", "category", "categories", "tangible", "intangible"],
  AssetLocation: ["asset location", "asset locations", "plant location", "location", "locations", "plant"],
  AssetLocationHistory: ["asset location history", "location history", "gps history"],
  AssetAssignment: ["asset assignment", "asset assignments", "assignment", "assignments"],
  EmployeeMaster: ["employee master", "employees", "employee directory", "employee", "staff"],
  AssetTransfer: ["asset transfer", "asset transfers", "transfer", "transfers"],
  AssetFinancial: ["asset financial", "financials", "financial information", "financial"],
  AssetAccounting: ["asset accounting", "gl mapping", "accounting"],
  AssetAcquisition: ["asset acquisition", "acquisition", "acquisitions", "purchase request", "purchase order", "goods receipt", "purchase invoice", "vendor payment"],
  AssetDepreciation: ["depreciation and amortisation", "depreciation & amortisation", "asset depreciation", "depreciation", "amortisation", "amortization"],
  DepreciationSchedule: ["depreciation schedule", "dep. & amort. schedule", "dep schedule", "schedule"],
  AssetWarranty: ["asset warranty", "warranty", "warranties"],
  AssetMaintenance: ["asset maintenance", "maintenance"],
  MaintenanceWorkOrder: ["maintenance work order", "work order", "work orders", "repair order"],
  AssetVerification: ["asset verification", "verification", "verifications", "physical verification"],
  AssetDisposal: ["asset disposal", "asset disposals", "disposal", "disposals", "scrap sale"],
  AssetDocuments: ["asset documents", "asset document", "documents", "document", "attachments"],
  AssetInsurance: ["asset insurance", "insurance", "policies", "policy"],
  AssetApproval: ["asset approval", "asset approvals", "approval", "approvals"],
  AssetAuditLog: ["asset audit log", "audit log", "audit logs", "audit trail", "change history", "audit"],
};

export function resolveModuleFromText(text: string): { id: string; label: string } | null {
  const q = text.toLowerCase().trim();
  // Exact module ID check first
  for (const mod of ASSET_MODULES) {
    if (q.includes(mod.id.toLowerCase())) {
      return { id: mod.id, label: getModuleDisplayName(mod.id) };
    }
  }
  // Check aliases ordered longest phrase first so "location history" matches before "location" and "employee master" before "master"
  const candidates: { id: string; alias: string }[] = [];
  for (const [id, aliases] of Object.entries(MODULE_ALIASES)) {
    for (const alias of aliases) {
      candidates.push({ id, alias });
    }
  }
  candidates.sort((a, b) => b.alias.length - a.alias.length);
  for (const c of candidates) {
    if (q.includes(c.alias)) {
      return { id: c.id, label: getModuleDisplayName(c.id) };
    }
  }
  return null;
}

export function resolveNavigationCommand(
  text: string
): { href: string; label: string; isNew?: boolean; moduleId?: string } | null {
  const q = text.toLowerCase().trim();
  const isNavVerb =
    /\b(open|go to|navigate to|navigate|launch|switch to|take me to|show page|visit|create|add|new)\b/.test(
      q
    );
  if (!isNavVerb) return null;

  // Avoid stealing explicit work-order ticket creation with AST tag or issue description
  if (q.includes("work order") && /\b(for|ast-|inspect|repair)\b/.test(q)) {
    return null;
  }

  const isNew =
    /\b(open new|create new|add new|create|add|new)\b/.test(q) &&
    !q.includes("new conversation");

  if (!isNew) {
    if (q.includes("setting")) {
      return { href: "/settings", label: "Settings" };
    }
    if (q.includes("profile")) {
      return { href: "/profile", label: "Profile" };
    }
    if (q.includes("dashboard") || q.includes("home")) {
      return { href: "/dashboard", label: "Dashboard" };
    }
  }

  const mod = resolveModuleFromText(q);
  if (!mod) return null;

  const tagMatch = text.match(/AST-[A-Z]+-\d+/i);
  const params = new URLSearchParams();
  if (tagMatch) params.set("asset_tag", tagMatch[0].toUpperCase());
  if (isNew) params.set("action", "new");
  const qs = params.toString();
  const href = qs ? `/modules/${mod.id}?${qs}` : `/modules/${mod.id}`;
  return {
    href,
    label: isNew ? `New ${mod.label}` : mod.label,
    isNew,
    moduleId: mod.id,
  };
}

export function resolveExportCsvCommand(
  text: string,
  currentModuleId?: string
): { moduleId: string; moduleName: string } | null {
  const q = text.toLowerCase().trim();
  const wantsExport =
    /\b(export|download)\b/.test(q) && /\b(csv|excel|sheet|file)\b/.test(q);
  if (!wantsExport) return null;

  const explicitMod = resolveModuleFromText(q);
  const targetId = explicitMod?.id || currentModuleId || "AssetMaster";
  return {
    moduleId: targetId,
    moduleName: getModuleDisplayName(targetId),
  };
}

export function buildModuleCsvExport(
  moduleId: string,
  dataset: FullErpDataset
): {
  moduleId: string;
  moduleName: string;
  filename: string;
  content: string;
  rowCount: number;
} {
  const rows = dataset[moduleId] ?? [];
  const mod = ASSET_MODULES.find((m) => m.id === moduleId);
  const headerKeys =
    rows.length > 0
      ? Array.from(
          new Set([
            ...(mod?.fields.map((f) => f.key) ?? []),
            ...Object.keys(rows[0]).filter((k) => k !== "id"),
          ])
        )
      : mod?.fields.map((f) => f.key) ?? ["id"];

  const csvLines = [
    headerKeys.join(","),
    ...rows.map((r) =>
      headerKeys
        .map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];

  return {
    moduleId,
    moduleName: getModuleDisplayName(moduleId),
    filename: `${moduleId}_export.csv`,
    content: csvLines.join("\n"),
    rowCount: rows.length,
  };
}

export interface ModuleReportResult {
  moduleId: string;
  moduleName: string;
  summaryText: string;
  reportCard: {
    title: string;
    rows: { label: string; value: string }[];
  };
  copyableReport: GeneratedDraft;
}

export function buildModuleSpecificReport(
  moduleId: string,
  dataset: FullErpDataset
): ModuleReportResult {
  const mod = ASSET_MODULES.find((m) => m.id === moduleId);
  const moduleName = getModuleDisplayName(moduleId);
  const rows = dataset[moduleId] ?? [];

  // Status distribution
  const statusMap = new Map<string, number>();
  for (const r of rows) {
    const st = String(r.status ?? r.action ?? "Active");
    statusMap.set(st, (statusMap.get(st) ?? 0) + 1);
  }
  const statusBreakdown =
    Array.from(statusMap.entries())
      .map(([k, v]) => `${k}: ${v}`)
      .join(" | ") || "No rows";

  // Currency total if module tracks money
  const amountField = mod?.metricField;
  const totalAmount = amountField
    ? rows.reduce((s, r) => s + Number(r[amountField] ?? 0), 0)
    : 0;

  const cardRows: { label: string; value: string }[] = [
    { label: "Analyzed Module", value: `${moduleName} (${moduleId})` },
    { label: "Total Records", value: String(rows.length) },
    { label: "Status Breakdown", value: statusBreakdown },
  ];

  if (amountField) {
    cardRows.push({
      label: mod?.metricLabel || "Total Value",
      value: formatINR(totalAmount),
    });
    if (rows.length > 0) {
      cardRows.push({
        label: "Average per Record",
        value: formatINR(Math.round(totalAmount / rows.length)),
      });
    }
  }

  // Tailored deep insights for particular modules
  const insights: string[] = [];

  if (moduleId === "AssetCategory") {
    const tangible = rows.filter((r) => r.asset_nature !== "Intangible").length;
    const intangible = rows.filter((r) => r.asset_nature === "Intangible").length;
    cardRows.push({
      label: "Classification Split",
      value: `${tangible} Tangible (Dep.) / ${intangible} Intangible (Amort.)`,
    });
    insights.push(
      `Contains ${tangible} Tangible depreciation classes and ${intangible} Intangible Ind AS 38 amortisation classes.`
    );
  } else if (moduleId === "AssetDepreciation" || moduleId === "DepreciationSchedule") {
    const field =
      moduleId === "AssetDepreciation"
        ? "depreciation_amount_inr"
        : "projected_depreciation_inr";
    const tangTotal = rows
      .filter(
        (r) =>
          r.asset_nature !== "Intangible" &&
          !String(r.depreciation_no ?? r.schedule_no ?? "").startsWith("AM")
      )
      .reduce((s, r) => s + Number(r[field] ?? 0), 0);
    const intangTotal = rows
      .filter(
        (r) =>
          r.asset_nature === "Intangible" ||
          String(r.depreciation_no ?? r.schedule_no ?? "").startsWith("AM")
      )
      .reduce((s, r) => s + Number(r[field] ?? 0), 0);
    cardRows.push({
      label: "Tangible Dep. / Intangible Amort.",
      value: `${formatINR(tangTotal)} / ${formatINR(intangTotal)}`,
    });
    insights.push(
      `Tangible Depreciation totals ${formatINR(tangTotal)} while Intangible Amortisation totals ${formatINR(intangTotal)}.`
    );
  } else if (moduleId === "AssetAcquisition") {
    const prCount = (dataset.AssetPurchaseRequest ?? []).length;
    const poCount = (dataset.AssetPurchaseOrder ?? []).length;
    const grnCount = (dataset.AssetGoodsReceipt ?? []).length;
    const invCount = (dataset.AssetPurchaseInvoice ?? []).length;
    const payCount = (dataset.AssetVendorPayment ?? []).length;
    const gstTotal = rows.reduce((s, r) => s + Number(r.gst_amount_inr ?? 0), 0);
    cardRows.push({
      label: "Procurement Pipeline",
      value: `${prCount} PR • ${poCount} PO • ${grnCount} GRN • ${invCount} Inv • ${payCount} Pay`,
    });
    cardRows.push({ label: "Total GST Recorded", value: formatINR(gstTotal) });
    insights.push(
      `Full procure-to-capitalize funnel spans ${prCount} PRs, ${poCount} POs, ${grnCount} GRNs, ${invCount} Invoices, and ${payCount} Vendor Payments.`
    );
  } else if (moduleId === "AssetDisposal") {
    const netGain = rows.reduce((s, r) => s + Number(r.gain_loss_inr ?? 0), 0);
    cardRows.push({ label: "Net Disposal Gain / Loss", value: formatINR(netGain) });
  } else if (moduleId === "EmployeeMaster") {
    const depts = new Set(rows.map((r) => String(r.department ?? ""))).size;
    const asnCount = (dataset.AssetAssignment ?? []).length;
    cardRows.push({ label: "Departments / Assignments", value: `${depts} Depts • ${asnCount} Asset Assignments` });
  }

  // Flag warnings for overdue / pending / expiring rows in this module
  const flagged = rows.filter((r) =>
    /overdue|pending|expir|renewal|critical|discrepancy|damaged|missing/i.test(
      String(r.status ?? r.priority ?? "")
    )
  );
  if (flagged.length > 0) {
    const codeKey = mod?.codeField || "id";
    cardRows.push({
      label: "Attention Needed",
      value: `${flagged.length} item(s): ${flagged
        .slice(0, 3)
        .map((r) => String(r[codeKey] ?? r.asset_tag ?? r.id))
        .join(", ")}`,
    });
    insights.push(`${flagged.length} record(s) require action or review.`);
  }

  const codeKey = mod?.codeField || "id";
  const topItems = rows
    .slice(0, 4)
    .map(
      (r) =>
        `• ${String(r[codeKey] ?? r.id)} — ${String(
          r.asset_name ??
            r.category_name ??
            r.plant_name ??
            r.employee_name ??
            r.document_title ??
            r.issue_summary ??
            r.summary ??
            r.status ??
            ""
        )} (${String(r.status ?? "")})`
    )
    .join("\n");

  const summaryText = `**${moduleName} — Module Page Report**\nAnalyzed **${rows.length}** record(s)${
    amountField ? ` totaling **${formatINR(totalAmount)}**` : ""
  }. Status mix: **${statusBreakdown}**.${
    insights.length > 0 ? ` ${insights.join(" ")}` : ""
  }`;

  const copyableReport: GeneratedDraft = {
    kind: "executive_summary",
    title: `${moduleName} — Live Module Report`,
    content: `NEXORA ASSET ONE PVT LTD — ${moduleName.toUpperCase()} REPORT\nGenerated: ${new Date().toISOString().slice(0, 10)}\n\n${cardRows
      .map((c) => `- ${c.label}: ${c.value}`)
      .join("\n")}\n\nKey Records:\n${topItems || "• No records found."}`,
  };

  return {
    moduleId,
    moduleName,
    summaryText,
    reportCard: {
      title: `${moduleName} Analytics Report`,
      rows: cardRows,
    },
    copyableReport,
  };
}
