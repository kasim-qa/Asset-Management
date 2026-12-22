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
    const flaggedIns = insRows.filter(
      (i) =>
        /renewal|expir|pending|due/i.test(String(i.status ?? "")) ||
        (i.expiry_date &&
          new Date(String(i.expiry_date)).getTime() <=
            Date.now() + 90 * 86400000)
    );
    const insList = flaggedIns.length > 0 ? flaggedIns : insRows.slice(0, 2);

    const flaggedWrn = wrnRows.filter(
      (w) =>
        /expir|due|renewal/i.test(String(w.status ?? "")) ||
        (w.warranty_end_date &&
          new Date(String(w.warranty_end_date)).getTime() <=
            Date.now() + 90 * 86400000)
    );
    const wrnList = flaggedWrn.length > 0 ? flaggedWrn : wrnRows.slice(0, 2);

    const getAssetName = (tag: string) => {
      const a = assets.find(
        (x) => String(x.asset_tag ?? "").toLowerCase() === tag.toLowerCase()
      );
      return a ? String(a.asset_name ?? tag) : tag;
    };

    const insSection =
      insList.length > 0
        ? insList
            .map(
              (ins, idx) =>
                `   ${idx + 1}. Policy ${String(ins.policy_no ?? "POL-N/A")} — ${String(
                  ins.insurer_name ?? "Insurance Provider"
                )}\n      Asset: ${String(ins.asset_tag ?? "N/A")} (${getAssetName(
                  String(ins.asset_tag ?? "")
                )})\n      Coverage: ${formatINR(
                  Number(ins.sum_insured_inr || 0)
                )} | Expiry Date: ${String(ins.expiry_date ?? "Upcoming")} | Status: ${String(
                  ins.status ?? "Renewal Due"
                )}`
            )
            .join("\n")
        : "   - No active insurance policies flagged.";

    const wrnSection =
      wrnList.length > 0
        ? wrnList
            .map(
              (wrn, idx) =>
                `   ${idx + 1}. Warranty ${String(
                  wrn.warranty_no ?? "WRN-N/A"
                )} — ${String(wrn.warranty_provider ?? "OEM Provider")}\n      Asset: ${String(
                  wrn.asset_tag ?? "N/A"
                )} (${getAssetName(String(wrn.asset_tag ?? ""))})\n      Valid Until: ${String(
                  wrn.warranty_end_date ?? "Upcoming"
                )} | Support: ${String(
                  wrn.service_contact ?? "OEM Service Desk"
                )} | Status: ${String(wrn.status ?? "Expiring Soon")}`
            )
            .join("\n")
        : "   - No active OEM warranties flagged.";

    const firstPol = String(insList[0]?.policy_no ?? "POL-NIA-55190");
    const firstWrn = String(wrnList[0]?.warranty_no ?? "WRN-2026-002");

    return {
      kind: "email",
      title: `Draft Insurance & Warranty Renewal Notice (${insList.length} Policy, ${wrnList.length} Warranty)`,
      content: `Subject: Urgent FY 2026-27 Renewal Request — Policy ${firstPol} & Warranty ${firstWrn} (NEXORA Asset One)\nTo: Underwriting & OEM AMC Desk\nCC: Finance & Asset Governance (alerts@nexora.com)\n\nDear Partner / Underwriting & OEM Support Team,\n\nWe are initiating our scheduled compliance and renewal cycle for NEXORA Asset One Pvt Ltd and request formal renewal quotes for the following expiring coverages:\n\nA. EXPIRING / DUE INSURANCE POLICIES (${insList.length}):\n${insSection}\n\nB. EXPIRING / DUE OEM WARRANTIES (${wrnList.length}):\n${wrnSection}\n\nAction Requested:\n1. Please issue updated renewal quotation(s), endorsement schedule, and uninterrupted coverage confirmation prior to expiry.\n2. Include GST-compliant Tax Invoice with HSN/SAC codes for Input Tax Credit (ITC) verification.\n\nWarm regards,\nAsset Governance & Finance Desk\nNEXORA ASSET ONE PVT LTD`,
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

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function commonCharCount(a: string, b: string): number {
  const setB = new Set(b.split(""));
  let count = 0;
  for (const ch of new Set(a.split(""))) {
    if (setB.has(ch)) count++;
  }
  return count;
}

export function isFuzzyKeywordMatch(
  token: string,
  target: string
): { matched: boolean; distance: number } {
  const t = token.toLowerCase();
  const k = target.toLowerCase();
  if (t === k) return { matched: true, distance: 0 };
  if (k.length <= 2) return { matched: false, distance: 99 };

  const dist = damerauLevenshtein(t, k);
  if (k.length === 3) {
    // Length-3 words (new, csv, add): allow 1 typo, or 2 only if length>=3 & same first letter (e.g. neew -> new)
    if (dist <= 1) return { matched: true, distance: dist };
    if (dist === 2 && t.length >= 3 && t[0] === k[0] && commonCharCount(t, k) >= 2) {
      return { matched: true, distance: dist };
    }
    return { matched: false, distance: dist };
  }

  if (k.length === 4) {
    // Length-4 words (open, work, logs): allow up to 2 typos if overlap >= 2 & length >= 3 (e.g. opwn, oprn, oepn, owpn, oopn)
    if (dist <= 2 && t.length >= 3 && commonCharCount(t, k) >= 2) {
      return { matched: true, distance: dist };
    }
    return { matched: false, distance: dist };
  }

  // Length >= 5: allow single or double letter mistake (distance <= 2)
  if (dist <= 2 && t.length >= Math.max(3, k.length - 2)) {
    return { matched: true, distance: dist };
  }
  return { matched: false, distance: dist };
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function findFuzzyVerb(
  tokens: string[],
  verbs: string[]
): { verb: string; token: string; distance: number; index: number } | null {
  let best: { verb: string; token: string; distance: number; index: number } | null =
    null;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    for (const v of verbs) {
      const res = isFuzzyKeywordMatch(tok, v);
      if (res.matched) {
        if (!best || res.distance < best.distance) {
          best = { verb: v, token: tok, distance: res.distance, index: i };
        }
      }
    }
  }
  return best;
}

const COMMAND_STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "in",
  "on",
  "of",
  "to",
  "for",
  "from",
  "into",
  "my",
  "this",
  "that",
  "please",
  "pls",
  "kindly",
  "me",
  "page",
  "module",
  "tab",
  "file",
  "record",
  "form",
  "and",
  "it",
  "off",
  "out",
]);

export function resolveModuleFromText(text: string): { id: string; label: string; distance: number } | null {
  const q = text.toLowerCase().trim();
  // Exact module ID check first
  for (const mod of ASSET_MODULES) {
    if (q.includes(mod.id.toLowerCase())) {
      return { id: mod.id, label: getModuleDisplayName(mod.id), distance: 0 };
    }
  }

  const candidates: { id: string; alias: string; words: string[] }[] = [];
  for (const [id, aliases] of Object.entries(MODULE_ALIASES)) {
    for (const alias of aliases) {
      candidates.push({ id, alias, words: alias.split(/\s+/) });
    }
  }
  candidates.sort((a, b) => b.alias.length - a.alias.length);

  // 1. Exact phrase match
  for (const c of candidates) {
    if (q.includes(c.alias)) {
      return { id: c.id, label: getModuleDisplayName(c.id), distance: 0 };
    }
  }

  // 2. Fuzzy 1-2 letter match over tokens
  const tokens = tokenizeWords(q);
  let bestMatch: { id: string; label: string; distance: number; aliasLen: number } | null =
    null;

  for (const c of candidates) {
    const wLen = c.words.length;
    if (tokens.length < wLen) continue;
    for (let start = 0; start <= tokens.length - wLen; start++) {
      let totalDist = 0;
      let allMatched = true;
      for (let j = 0; j < wLen; j++) {
        const res = isFuzzyKeywordMatch(tokens[start + j], c.words[j]);
        if (!res.matched) {
          allMatched = false;
          break;
        }
        totalDist += res.distance;
      }
      if (allMatched && totalDist <= 2) {
        if (
          !bestMatch ||
          totalDist < bestMatch.distance ||
          (totalDist === bestMatch.distance && c.alias.length > bestMatch.aliasLen)
        ) {
          bestMatch = {
            id: c.id,
            label: getModuleDisplayName(c.id),
            distance: totalDist,
            aliasLen: c.alias.length,
          };
        }
      }
    }
  }

  return bestMatch
    ? { id: bestMatch.id, label: bestMatch.label, distance: bestMatch.distance }
    : null;
}

export function hasSuspiciousExcessiveTypo(text: string): boolean {
  // Native-script Tamil, Hindi, or Malayalam inputs are valid language requests.
  if (/[\u0B80-\u0BFF\u0900-\u097F\u0D00-\u0D7F]/.test(text)) {
    return false;
  }
  const tokens = tokenizeWords(text);
  if (tokens.length === 0) return true;

  const qLower = text.toLowerCase().trim();
  const isGeneralQuestionOrGenPrompt =
    /^(what|who|where|when|why|how|explain|define|search|google|compare|calculate|compute|tell me|write|compose|generate|draft|check|compliance|list|look up|lookup|latest|current|today|news)\b/.test(
      qLower
    );

  // Skip excessive-typo command rejection for genuine informational/web/ERP lookup queries
  if (isGeneralQuestionOrGenPrompt && !tokens.some((t) => /([a-z])\1{2,}/.test(t))) {
    return false;
  }

  // Only treat messages with no question words as potential command phrases; protect proper nouns like "Thermax"
  const startsWithCommandIntent = coreCommandStarters(tokens);
  function coreCommandStarters(toks: string[]): boolean {
    const first = toks[0] ?? "";
    const commandVerbs = [
      "open",
      "export",
      "download",
      "create",
      "new",
      "change",
      "switch",
      "turn",
      "enable",
      "disable",
      "back",
      "return",
      "full",
      "exit",
      "go",
      "take",
    ];
    return commandVerbs.some((v) => damerauLevenshtein(first, v) <= 4);
  }

  const coreCommands = [
    "open",
    "export",
    "download",
    "create",
    "report",
    "analyse",
    "analyze",
    "change",
    "switch",
    "turn",
    "enable",
    "disable",
    "translate",
    "fullscreen",
    "screen",
    "dark",
    "light",
    "theme",
    "language",
    "tamil",
    "malayalam",
    "hindi",
    "english",
    "dashboard",
    "settings",
    "profile",
    "master",
    "disposal",
    "transfer",
    "acquisition",
    "depreciation",
    "amortisation",
    "category",
    "location",
    "assignment",
    "employee",
    "financial",
    "accounting",
    "warranty",
    "insurance",
    "maintenance",
    "verification",
    "approval",
    "documents",
    "schedule",
    "compliance",
    "renewal",
  ];

  const validVocabulary = new Set<string>([
    ...coreCommands,
    "new",
    "add",
    "launch",
    "navigate",
    "visit",
    "go",
    "take",
    "set",
    "make",
    "use",
    "apply",
    "mode",
    "color",
    "colour",
    "lang",
    "csv",
    "excel",
    "sheet",
    "home",
    "asset",
    "full",
    "exit",
    "leave",
    "close",
    "normal",
    "enter",
    "app",
    "ui",
    "web",
    "webpage",
    "website",
    "site",
    "system",
    "now",
    "can",
    "you",
    "want",
    "need",
    "entire",
    "whole",
  ]);
  for (const aliases of Object.values(MODULE_ALIASES)) {
    for (const a of aliases) {
      for (const w of a.split(/\s+/)) validVocabulary.add(w);
    }
  }

  // Guard obvious single-token keyboard-smash gibberish (e.g. "asdfghjkl", "qwertyuiop")
  if (tokens.length === 1) {
    const only = tokens[0];
    const vowelCount = (only.match(/[aeiou]/g) ?? []).length;
    const isCommonShortErp =
      Boolean(resolveModuleFromText(only)) ||
      ["back", "dark", "light", "tamil", "hindi", "english", "malayalam", "fullscreen"].some(
        (w) => isFuzzyKeywordMatch(only, w).matched
      );
    if (
      !isCommonShortErp &&
      only.length >= 6 &&
      (/asdf|qwer|zxcv|hjkl/i.test(only) || vowelCount <= 1)
    ) {
      return true;
    }
  }
  const hasScreenLike = tokens.some(
    (t) => isFuzzyKeywordMatch(t, "screen").matched || damerauLevenshtein(t, "screen") <= 4
  );
  const fullCommands = hasScreenLike ? [...coreCommands, "full", "exit"] : coreCommands;

  for (const tok of tokens) {
    if (COMMAND_STOP_WORDS.has(tok) || tok.length <= 2) continue;
    if (/^ast-|^emp-|^cat-|^loc-|\d/.test(tok)) continue;

    // Never flag normal questions unless a token is a stretched repeat typo of a command word
    if (isGeneralQuestionOrGenPrompt && !/([a-z])\1{2,}/.test(tok)) {
      continue;
    }

    // Only check distance 3..4 typo misses when token has stretched repeats or message is a command
    const hasRepeatStretch = /([a-z])\1{2,}/.test(tok);
    if (!hasRepeatStretch && !startsWithCommandIntent) {
      continue;
    }

    // Check if token is already within <= 2 of ANY valid command/module/alias word
    let withinTwo = false;
    for (const kv of Array.from(validVocabulary)) {
      if (isFuzzyKeywordMatch(tok, kv).matched) {
        withinTwo = true;
        break;
      }
    }
    if (withinTwo) continue;

    // Flag near-miss >2-letter typo (distance 3..4 from a distinct command/module word)
    for (const kv of fullCommands) {
      const dist = damerauLevenshtein(tok, kv);
      if (
        dist >= 3 &&
        dist <= 4 &&
        commonCharCount(tok, kv) >= Math.min(3, kv.length - 1)
      ) {
        return true;
      }
    }
  }
  return false;
}

export type UiPreferenceCommand =
  | { type: "set_language"; language: "en" | "ta" | "hi" | "ml"; label: string; unrecognized?: false }
  | { type: "set_theme_mode"; darkMode: boolean; label: string; unrecognized?: false }
  | { type: "set_color_theme"; colorThemeId: string; label: string; unrecognized?: false }
  | { type: "set_fullscreen"; fullscreen: boolean; label: string; unrecognized?: false }
  | { unrecognized: true };

const PREF_COMMAND_VERBS = [
  "change",
  "switch",
  "turn",
  "enable",
  "disable",
  "set",
  "make",
  "translate",
  "use",
  "apply",
];

const PREF_ALLOWED_FILLERS = new Set([
  ...COMMAND_STOP_WORDS,
  "i",
  "can",
  "you",
  "want",
  "need",
  "would",
  "like",
  "should",
  "now",
  "again",
  "back",
  "go",
  "as",
  "be",
  "on",
  "all",
  "app",
  "ui",
  "web",
  "webpage",
  "website",
  "site",
  "screen",
  "application",
  "system",
  "entire",
  "whole",
  "display",
  "interface",
  "page",
]);

const LANGUAGE_TARGETS: { code: "en" | "ta" | "hi" | "ml"; word: string; label: string }[] = [
  { code: "ta", word: "tamil", label: "தமிழ் (Tamil)" },
  { code: "ml", word: "malayalam", label: "മലയാളം (Malayalam)" },
  { code: "hi", word: "hindi", label: "हिन्दी (Hindi)" },
  { code: "en", word: "english", label: "English" },
];

const COLOR_THEME_TARGETS: { id: string; word: string; label: string }[] = [
  { id: "orange", word: "orange", label: "Orange" },
  { id: "blue", word: "blue", label: "Blue" },
  { id: "green", word: "green", label: "Green" },
  { id: "red", word: "red", label: "Red" },
  { id: "purple", word: "purple", label: "Purple" },
  { id: "maroon", word: "maroon", label: "Maroon" },
];

const NON_DARK_WORDS = new Set([
  "back",
  "return",
  "mark",
  "park",
  "pack",
  "lack",
  "hack",
  "work",
  "bank",
  "desk",
  "disk",
  "dock",
  "data",
  "date",
]);
const NON_LIGHT_WORDS = new Set([
  "right",
  "night",
  "sight",
  "might",
  "tight",
  "fight",
  "limit",
  "write",
]);
const NON_PREF_VERB_WORDS = new Set([
  "take",
  "name",
  "date",
  "sale",
  "rate",
  "late",
  "gate",
  "get",
  "see",
  "let",
  "net",
  "sent",
  "user",
  "due",
  "more",
  "move",
  "code",
  "node",
]);
const NON_LANG_WORDS = new Set(["india", "indian", "email", "mail", "find", "kind", "bind", "mind"]);

function matchesPrefVerb(tokens: string[]): boolean {
  return tokens.some((tok) => {
    if (NON_PREF_VERB_WORDS.has(tok)) return false;
    return PREF_COMMAND_VERBS.some((v) => isFuzzyKeywordMatch(tok, v).matched);
  });
}

function matchesDarkToken(tok: string): boolean {
  if (NON_DARK_WORDS.has(tok)) return false;
  if (tok === "dark") return true;
  const dist = damerauLevenshtein(tok, "dark");
  if (dist === 1 && tok.length >= 3) return true;
  return dist === 2 && tok.startsWith("d") && tok.length >= 3 && commonCharCount(tok, "dark") >= 2;
}

function matchesLightToken(tok: string): boolean {
  if (NON_LIGHT_WORDS.has(tok)) return false;
  if (tok === "light" || tok === "white") return true;
  return (
    isFuzzyKeywordMatch(tok, "light").matched ||
    (tok !== "write" && isFuzzyKeywordMatch(tok, "white").matched)
  );
}

export function resolveUiPreferenceCommand(text: string): UiPreferenceCommand | null {
  const q = text.toLowerCase().trim();
  const tokens = tokenizeWords(q);

  // Skip informational / external search queries like "what is dark mode?" or "search google for..."
  const isQuestion =
    /^(what|why|how|who|where|when|explain|describe|tell me about|difference|search|google)\b/.test(
      q
    );
  if (isQuestion) return null;

  const hasVerb = matchesPrefVerb(tokens);
  const hasTranslateVerb = Boolean(findFuzzyVerb(tokens, ["translate"]));
  const hasLangWord =
    Boolean(findFuzzyVerb(tokens, ["language"])) || tokens.includes("lang");
  const hasThemeWord = tokens.some(
    (t) =>
      t !== "these" &&
      t !== "there" &&
      t !== "three" &&
      t !== "time" &&
      t !== "home" &&
      isFuzzyKeywordMatch(t, "theme").matched
  );
  const hasModeWord = tokens.some(
    (t) =>
      !NON_PREF_VERB_WORDS.has(t) && isFuzzyKeywordMatch(t, "mode").matched
  );
  const hasColorWord = Boolean(findFuzzyVerb(tokens, ["color", "colour"]));
  const hasDarkWordExact = tokens.includes("dark");
  const hasLightWordExact = tokens.includes("light") || tokens.includes("white");
  const hasDarkWord = tokens.some(matchesDarkToken);
  const hasLightWord = tokens.some(matchesLightToken);
  const isOffWord = tokens.some(
    (t) => t === "off" || isFuzzyKeywordMatch(t, "disable").matched
  );
  const isOnWord = tokens.some(
    (t) => t === "on" || isFuzzyKeywordMatch(t, "enable").matched
  );

  // 1. Check native-script language targets first (Tamil / Hindi / Malayalam)
  let matchedLang: { code: "en" | "ta" | "hi" | "ml"; word: string; label: string } | null = null;
  let matchedLangExact = false;
  if (q.includes("தமிழ்")) {
    matchedLang = LANGUAGE_TARGETS[0];
    matchedLangExact = true;
  } else if (q.includes("മലയാളം")) {
    matchedLang = LANGUAGE_TARGETS[1];
    matchedLangExact = true;
  } else if (q.includes("हिन्दी") || q.includes("हिंदी")) {
    matchedLang = LANGUAGE_TARGETS[2];
    matchedLangExact = true;
  } else {
    for (const target of LANGUAGE_TARGETS) {
      if (tokens.includes(target.word)) {
        matchedLang = target;
        matchedLangExact = true;
        break;
      }
      const filteredLangTokens = tokens.filter((t) => !NON_LANG_WORDS.has(t));
      if (findFuzzyVerb(filteredLangTokens, [target.word])) {
        matchedLang = target;
        break;
      }
    }
  }

  const hasLanguageIntent =
    hasTranslateVerb ||
    hasLangWord ||
    Boolean(
      matchedLang &&
        (hasVerb || (matchedLangExact && tokens.length <= 2))
    );

  if (hasLanguageIntent) {
    if (!matchedLang) {
      return { unrecognized: true };
    }
    // Validate no stray unknown words (e.g. "change language to tamil xyz")
    const allowedWords = new Set<string>([
      ...PREF_COMMAND_VERBS,
      "language",
      "lang",
      matchedLang.word,
    ]);
    for (const tok of tokens) {
      if (PREF_ALLOWED_FILLERS.has(tok)) continue;
      const ok = Array.from(allowedWords).some(
        (w) => isFuzzyKeywordMatch(tok, w).matched || (w === "lang" && tok === "lang")
      );
      if (!ok) return { unrecognized: true };
    }
    return {
      type: "set_language",
      language: matchedLang.code,
      label: matchedLang.label,
    };
  }

  // 1.5. Full Screen / Exit Screen intent ("full screen", "exit screen", "exit full screen", 1-2 typos allowed)
  const hasScreenWord = Boolean(findFuzzyVerb(tokens, ["screen"]));
  const hasFullscreenToken = Boolean(findFuzzyVerb(tokens, ["fullscreen"]));
  const hasFullWord = tokens.some(
    (t) =>
      t !== "all" &&
      t !== "file" &&
      t !== "fill" &&
      isFuzzyKeywordMatch(t, "full").matched
  );
  const hasExitFsWord = tokens.some(
    (t) =>
      t !== "edit" &&
      (isFuzzyKeywordMatch(t, "exit").matched ||
        isFuzzyKeywordMatch(t, "leave").matched ||
        isFuzzyKeywordMatch(t, "close").matched ||
        isFuzzyKeywordMatch(t, "normal").matched)
  );
  const hasFullscreenIntent = Boolean(
    hasFullscreenToken || (hasScreenWord && (hasFullWord || hasExitFsWord))
  );
  if (hasFullscreenIntent) {
    const allowedWords = new Set<string>([
      ...PREF_COMMAND_VERBS,
      "open",
      "enter",
      "exit",
      "leave",
      "close",
      "normal",
      "full",
      "screen",
      "fullscreen",
      "mode",
    ]);
    for (const tok of tokens) {
      if (PREF_ALLOWED_FILLERS.has(tok)) continue;
      const ok = Array.from(allowedWords).some((w) => isFuzzyKeywordMatch(tok, w).matched);
      if (!ok) return { unrecognized: true };
    }
    const wantsFullscreen = !(hasExitFsWord || (isOffWord && !isOnWord));
    return {
      type: "set_fullscreen",
      fullscreen: wantsFullscreen,
      label: wantsFullscreen ? "Full Screen" : "Exit Full Screen",
    };
  }

  // 2. Dark / Light theme mode intent
  const hasThemeIntent =
    ((hasDarkWord || hasLightWord) && (hasVerb || hasThemeWord || hasModeWord)) ||
    ((hasDarkWordExact || hasLightWordExact) && tokens.length <= 3);
  if (hasThemeIntent && !(hasDarkWord && hasLightWord)) {
    const allowedWords = new Set<string>([
      ...PREF_COMMAND_VERBS,
      "dark",
      "light",
      "white",
      "theme",
      "mode",
      "color",
      "colour",
    ]);
    for (const tok of tokens) {
      if (PREF_ALLOWED_FILLERS.has(tok)) continue;
      const ok = Array.from(allowedWords).some((w) => isFuzzyKeywordMatch(tok, w).matched);
      if (!ok) return { unrecognized: true };
    }
    let darkMode = hasDarkWord;
    if (isOffWord && !isOnWord) {
      darkMode = !darkMode;
    }
    return {
      type: "set_theme_mode",
      darkMode,
      label: darkMode ? "Dark Mode" : "Light Mode",
    };
  }

  // 3. Solid color theme intent ("change theme color to blue", "change to purple theme")
  if (hasVerb && (hasThemeWord || hasColorWord)) {
    let matchedColor: { id: string; word: string; label: string } | null = null;
    // Exact color match first so verbs like "change" (distance 2 to "orange") cannot hijack.
    for (const c of COLOR_THEME_TARGETS) {
      if (tokens.includes(c.word)) {
        matchedColor = c;
        break;
      }
    }
    if (!matchedColor) {
      const nonColorTokens = tokens.filter(
        (t) =>
          !PREF_ALLOWED_FILLERS.has(t) &&
          !PREF_COMMAND_VERBS.some((v) => isFuzzyKeywordMatch(t, v).matched) &&
          !isFuzzyKeywordMatch(t, "theme").matched &&
          !isFuzzyKeywordMatch(t, "mode").matched &&
          !isFuzzyKeywordMatch(t, "color").matched &&
          !isFuzzyKeywordMatch(t, "colour").matched
      );
      for (const c of COLOR_THEME_TARGETS) {
        if (
          c.word.length <= 3
            ? nonColorTokens.some((t) => damerauLevenshtein(t, c.word) === 1)
            : Boolean(findFuzzyVerb(nonColorTokens, [c.word]))
        ) {
          matchedColor = c;
          break;
        }
      }
    }
    if (!matchedColor) {
      return { unrecognized: true };
    }
    const allowedWords = new Set<string>([
      ...PREF_COMMAND_VERBS,
      "theme",
      "mode",
      "color",
      "colour",
      matchedColor.word,
    ]);
    for (const tok of tokens) {
      if (PREF_ALLOWED_FILLERS.has(tok)) continue;
      const ok = Array.from(allowedWords).some((w) => isFuzzyKeywordMatch(tok, w).matched);
      if (!ok) return { unrecognized: true };
    }
    return {
      type: "set_color_theme",
      colorThemeId: matchedColor.id,
      label: `${matchedColor.label} Theme`,
    };
  }

  // Bare "change theme" / "change mode" without specifying light/dark/color
  if (hasVerb && (hasThemeWord || hasModeWord)) {
    return { unrecognized: true };
  }

  return null;
}

export function resolveNavigationCommand(
  text: string
): {
  href?: string;
  label?: string;
  isNew?: boolean;
  isBack?: boolean;
  moduleId?: string;
  unrecognized?: boolean;
} | null {
  const q = text.toLowerCase().trim();
  const tokens = tokenizeWords(q);

  // Skip informational queries, web searches, and asset/web lookups
  if (
    /^(what|why|how|who|where|when|explain|describe|tell me|search|google|look up|lookup|latest|current)\b/.test(
      q
    ) ||
    tokens.includes("news")
  ) {
    return null;
  }

  // Avoid stealing explicit work-order ticket creation with AST tag or issue description
  if (q.includes("work order") && /\b(for|ast-|inspect|repair)\b/.test(q)) {
    return null;
  }

  const openVerb = findFuzzyVerb(tokens, [
    "open",
    "launch",
    "navigate",
    "switch",
    "visit",
    "back",
    "return",
  ]);
  const nonCreateWords = new Set(["rate", "date", "gate", "late", "state", "plate"]);
  const newVerb = findFuzzyVerb(
    tokens.filter((t) => !nonCreateWords.has(t)),
    ["new", "create", "add"]
  );
  const goToMatch = /\b(go to|take me to|show page|go back)\b/.test(q);
  const isBack =
    Boolean(findFuzzyVerb(tokens, ["back", "return"])) || /\bgo back\b/.test(q);

  // Also avoid hijacking if "export" / "report" verb is present
  const exportVerb = findFuzzyVerb(tokens, ["export", "download"]);
  const reportVerb = findFuzzyVerb(tokens, ["report", "analyse", "analyze"]);
  if (exportVerb || reportVerb) return null;

  if (!openVerb && !newVerb && !goToMatch) {
    return null;
  }

  // If "new" only appears in "new conversation" skip
  if (!openVerb && !goToMatch && q.includes("new conversation")) {
    return null;
  }

  const isNew = Boolean(newVerb);
  const usedVerbs = new Set([
    "open",
    "launch",
    "navigate",
    "switch",
    "visit",
    "new",
    "create",
    "add",
    "go",
    "take",
    "back",
    "return",
  ]);

  const validateNonModuleTokens = (allowedTargets: string[]): boolean => {
    for (const tok of tokens) {
      if (COMMAND_STOP_WORDS.has(tok) || /^ast-/i.test(tok)) continue;
      const isVerbTok = Array.from(usedVerbs).some(
        (v) => isFuzzyKeywordMatch(tok, v).matched
      );
      const isTargetTok = allowedTargets.some(
        (t) =>
          t === "home" ? tok === "home" : isFuzzyKeywordMatch(tok, t).matched
      );
      if (!isVerbTok && !isTargetTok) {
        return false;
      }
    }
    return true;
  };

  if (!isNew) {
    if (findFuzzyVerb(tokens, ["settings", "setting"])) {
      return validateNonModuleTokens(["settings", "setting"])
        ? { href: "/settings", label: "Settings", isBack }
        : { unrecognized: true };
    }
    if (findFuzzyVerb(tokens, ["profile"])) {
      return validateNonModuleTokens(["profile"])
        ? { href: "/profile", label: "Profile", isBack }
        : { unrecognized: true };
    }
    // Match "home" only strictly (never fuzzy) so "theme" cannot collide with "home".
    if (findFuzzyVerb(tokens, ["dashboard"]) || tokens.includes("home")) {
      return validateNonModuleTokens(["dashboard", "home"])
        ? { href: "/dashboard", label: "Dashboard", isBack }
        : { unrecognized: true };
    }
    // Bare "back" / "go back" / "return" defaults to Dashboard.
    if (isBack && validateNonModuleTokens([])) {
      return { href: "/dashboard", label: "Dashboard", isBack: true };
    }
  }

  const mod = resolveModuleFromText(q);
  if (!mod) {
    // Explicit open/create/new command was given, but target module could not be resolved within <= 2 typos
    if (openVerb || isNew || goToMatch) {
      return { unrecognized: true };
    }
    return null;
  }

  // Ensure there are no extra unrecognized gibberish words alongside the command
  const matchedModuleWords = new Set<string>(
    (MODULE_ALIASES[mod.id] ?? []).flatMap((a) => a.split(/\s+/))
  );
  matchedModuleWords.add(mod.id.toLowerCase());
  for (const tok of tokens) {
    if (COMMAND_STOP_WORDS.has(tok) || /^ast-/i.test(tok)) continue;
    const isVerbTok = Array.from(usedVerbs).some((v) => isFuzzyKeywordMatch(tok, v).matched);
    const isModTok = Array.from(matchedModuleWords).some((m) => isFuzzyKeywordMatch(tok, m).matched);
    if (!isVerbTok && !isModTok) {
      return { unrecognized: true };
    }
  }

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
    isBack,
    moduleId: mod.id,
  };
}

export function resolveExportCsvCommand(
  text: string,
  currentModuleId?: string
): { moduleId?: string; moduleName?: string; unrecognized?: boolean } | null {
  const q = text.toLowerCase().trim();
  const tokens = tokenizeWords(q);
  const exportVerb = findFuzzyVerb(tokens, ["export", "download"]);
  const csvWord = findFuzzyVerb(tokens, ["csv", "excel", "sheet"]);
  if (!exportVerb && !csvWord) return null;

  // Require at least one of export or csv clearly matched within <=2 letters
  if (!exportVerb) return null;

  // Strip verb & csv keywords to see if the user named a target module (or unknown gibberish)
  const remainingTokens = tokens.filter((tok) => {
    if (COMMAND_STOP_WORDS.has(tok)) return false;
    if (isFuzzyKeywordMatch(tok, "export").matched) return false;
    if (isFuzzyKeywordMatch(tok, "download").matched) return false;
    if (isFuzzyKeywordMatch(tok, "csv").matched) return false;
    if (isFuzzyKeywordMatch(tok, "excel").matched) return false;
    if (isFuzzyKeywordMatch(tok, "sheet").matched) return false;
    return true;
  });

  if (remainingTokens.length === 0) {
    const targetId = currentModuleId || "AssetMaster";
    return {
      moduleId: targetId,
      moduleName: getModuleDisplayName(targetId),
    };
  }

  const explicitMod = resolveModuleFromText(remainingTokens.join(" "));
  if (!explicitMod) {
    return { unrecognized: true };
  }

  return {
    moduleId: explicitMod.id,
    moduleName: explicitMod.label,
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
