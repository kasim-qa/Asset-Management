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
