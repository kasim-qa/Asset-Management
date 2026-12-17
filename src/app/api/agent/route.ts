import { NextRequest, NextResponse } from "next/server";
import {
  ASSET_MODULES,
  formatINR,
  getModuleDisplayName,
} from "@/lib/asset-modules";
import {
  calculatePeriodDepreciation,
  computeSuggestedRate,
  type DepreciationMethod,
} from "@/lib/depreciation-engine";
import {
  createTableRecord,
  getDashboardSummary,
  listTableRecords,
} from "@/lib/server-store";
import type { RecordRow } from "@/lib/seed-data";

export interface AgentToolStep {
  step: number;
  tool: string;
  input: string;
  status: "completed" | "action_created";
  summary: string;
}

export interface AgentActionLink {
  label: string;
  href: string;
}

export interface AgentStructuredCard {
  title: string;
  rows: { label: string; value: string }[];
}

interface AgentRequestBody {
  message: string;
  useOllama?: boolean;
  ollamaUrl?: string;
  ollamaModel?: string;
  confirmAction?: {
    type: "create_work_order" | "assign_asset" | "create_approval";
    payload: Record<string, string | number>;
    targetTable: string;
  };
}

function findMatchingAsset(assets: RecordRow[], query: string): RecordRow | undefined {
  const q = query.toLowerCase();
  const tagMatch = query.match(/AST-[A-Z]+-\d+/i);
  if (tagMatch) {
    const exact = assets.find(
      (a) => String(a.asset_tag ?? "").toLowerCase() === tagMatch[0].toLowerCase()
    );
    if (exact) return exact;
  }
  return assets.find((a) => {
    const name = String(a.asset_name ?? "").toLowerCase();
    const tag = String(a.asset_tag ?? "").toLowerCase();
    const words = q.split(/\s+/).filter((w) => w.length >= 3);
    return (
      (tag && q.includes(tag)) ||
      words.some((w) => name.includes(w) && !["asset", "show", "check", "calculate", "create", "about"].includes(w))
    );
  });
}

function findMatchingEmployee(employees: RecordRow[], query: string): RecordRow | undefined {
  const q = query.toLowerCase();
  const empMatch = query.match(/EMP-\d+/i);
  if (empMatch) {
    const exact = employees.find(
      (e) => String(e.employee_id ?? "").toLowerCase() === empMatch[0].toLowerCase()
    );
    if (exact) return exact;
  }
  return employees.find((e) => {
    const name = String(e.employee_name ?? "").toLowerCase();
    return name && (q.includes(name) || name.split(" ").some((part) => part.length >= 4 && q.includes(part)));
  });
}

async function tryOllamaSynthesis(
  ollamaUrl: string,
  ollamaModel: string,
  userMessage: string,
  groundedContext: string
): Promise<string | null> {
  try {
    const cleanUrl = ollamaUrl.replace(/\/+$/, "");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${cleanUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: ollamaModel || "llama3.2",
        stream: false,
        messages: [
          {
            role: "system",
            content:
              "You are NEXORA Agentic AI, an open-source enterprise Asset Management agent for Indian manufacturing industries (Ind AS 16 / Ind AS 38 / Companies Act 2013 / GST / INR). Use ONLY the grounded tool outputs below to give a crisp, accurate, actionable response. Do not invent numbers.",
          },
          {
            role: "user",
            content: `User Query: ${userMessage}\n\nGrounded ERP Tool Outputs:\n${groundedContext}`,
          },
        ],
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.message?.content;
    return typeof content === "string" && content.trim() ? content.trim() : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const message = String(body.message ?? "").trim();

    // Handle direct confirmed agent write execution
    if (body.confirmAction) {
      const { targetTable, payload, type } = body.confirmAction;
      const created = await createTableRecord(targetTable, payload);
      return NextResponse.json({
        engine: "Open-Source Tool Agent (Autonomous Write)",
        reply:
          type === "create_work_order"
            ? `Created Maintenance Work Order **${String(created.row.work_order_no ?? "")}** for **${String(created.row.asset_tag ?? "")}** assigned to **${String(created.row.assigned_to ?? "")}** and logged it to Asset Audit Log.`
            : type === "assign_asset"
            ? `Assigned **${String(created.row.asset_tag ?? "")}** to **${String(created.row.employee_id ?? "")} — ${String(created.row.employee_name ?? "")}** in Asset Assignment (${String(created.row.assignment_no ?? "")}).`
            : `Created record in **${getModuleDisplayName(targetTable)}** and recorded audit log.`,
        steps: [
          {
            step: 1,
            tool: `write_module_record(${targetTable})`,
            input: JSON.stringify(payload),
            status: "action_created" as const,
            summary: `Persisted record via ${created.source} store and appended AssetAuditLog.`,
          },
        ],
        links: [
          {
            label: `Open ${getModuleDisplayName(targetTable)}`,
            href: `/modules/${targetTable}`,
          },
          { label: "View Audit Log", href: "/modules/AssetAuditLog" },
        ],
        cards: [],
      });
    }

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const q = message.toLowerCase();
    const steps: AgentToolStep[] = [];
    const links: AgentActionLink[] = [];
    const cards: AgentStructuredCard[] = [];
    const replyParts: string[] = [];
    let pendingAction: AgentRequestBody["confirmAction"] | undefined;
    let pendingActionLabel = "";

    // Always gather base directory records quickly for autonomous reasoning
    const [summary, astRes, empRes, catRes] = await Promise.all([
      getDashboardSummary(),
      listTableRecords("AssetMaster"),
      listTableRecords("EmployeeMaster"),
      listTableRecords("AssetCategory"),
    ]);

    const assets = astRes.rows;
    const employees = empRes.rows;
    const categories = catRes.rows;

    const matchedAsset = findMatchingAsset(assets, message);
    const matchedEmployee = findMatchingEmployee(employees, message);

    // INTENT 1: Create Work Order or Assign Asset (Agentic Write Proposals)
    const wantsCreateWo =
      (q.includes("create") || q.includes("open") || q.includes("raise") || q.includes("log")) &&
      (q.includes("work order") || q.includes("repair") || q.includes("ticket") || q.includes("maintenance"));

    const wantsAssign =
      q.includes("assign") &&
      (matchedAsset || q.includes("ast-")) &&
      (matchedEmployee || q.includes("emp-"));

    if (wantsCreateWo) {
      const targetAsset = matchedAsset ?? assets[0];
      const assignee =
        matchedEmployee ??
        employees.find((e) => String(e.location_code) === String(targetAsset?.location_code)) ??
        employees[0];
      const mwoRes = await listTableRecords("MaintenanceWorkOrder");
      const nextNo = `MWO-2026-${String(mwoRes.rows.length + 101)}`;
      const priority = q.includes("critical")
        ? "Critical"
        : q.includes("low")
        ? "Low"
        : "High";
      const issueMatch = message.match(/for\s+(.+)$/i);
      const issueSummary = issueMatch
        ? issueMatch[1].slice(0, 80)
        : `Agent-scheduled inspection & preventive check for ${String(targetAsset?.asset_tag ?? "asset")}`;

      steps.push({
        step: steps.length + 1,
        tool: "prepare_work_order",
        input: `asset=${String(targetAsset?.asset_tag)}, assignee=${String(assignee?.employee_name)}`,
        status: "completed",
        summary: `Resolved asset ${String(targetAsset?.asset_tag)} and custodian ${String(assignee?.employee_name)} from Employee Master.`,
      });

      pendingAction = {
        type: "create_work_order",
        targetTable: "MaintenanceWorkOrder",
        payload: {
          work_order_no: nextNo,
          asset_tag: String(targetAsset?.asset_tag ?? "AST-PUN-001"),
          asset_name: String(targetAsset?.asset_name ?? ""),
          priority,
          issue_summary: issueSummary,
          assigned_to: String(assignee?.employee_name ?? "Rajesh Kulkarni"),
          estimated_cost_inr: 15000,
          target_date: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
          status: "Open",
        },
      };
      pendingActionLabel = `Confirm & Create ${nextNo}`;
      replyParts.push(
        `I prepared a **${priority}** priority repair work order (**${nextNo}**) for **${String(targetAsset?.asset_tag)}** assigned to **${String(assignee?.employee_name)}** (${String(assignee?.department)}). Click **${pendingActionLabel}** below to commit it to the database.`
      );
      cards.push({
        title: `Draft Work Order: ${nextNo}`,
        rows: [
          { label: "Asset", value: `${String(targetAsset?.asset_tag)} — ${String(targetAsset?.asset_name)}` },
          { label: "Assigned To", value: `${String(assignee?.employee_id)} • ${String(assignee?.employee_name)}` },
          { label: "Priority", value: priority },
          { label: "Issue", value: issueSummary },
        ],
      });
    } else if (wantsAssign && matchedAsset && matchedEmployee) {
      const asnRes = await listTableRecords("AssetAssignment");
      const nextNo = `ASN-2026-${String(asnRes.rows.length + 101)}`;
      steps.push({
        step: steps.length + 1,
        tool: "prepare_asset_assignment",
        input: `asset=${String(matchedAsset.asset_tag)}, employee=${String(matchedEmployee.employee_id)}`,
        status: "completed",
        summary: `Verified ${String(matchedAsset.asset_tag)} and ${String(matchedEmployee.employee_id)} (${String(matchedEmployee.employee_name)}).`,
      });
      pendingAction = {
        type: "assign_asset",
        targetTable: "AssetAssignment",
        payload: {
          assignment_no: nextNo,
          asset_tag: String(matchedAsset.asset_tag),
          asset_name: String(matchedAsset.asset_name),
          employee_id: String(matchedEmployee.employee_id),
          employee_name: String(matchedEmployee.employee_name),
          department: String(matchedEmployee.department),
          assigned_date: new Date().toISOString().slice(0, 10),
          status: "Assigned",
        },
      };
      pendingActionLabel = `Confirm Assignment ${nextNo}`;
      replyParts.push(
        `Ready to assign **${String(matchedAsset.asset_tag)} (${String(matchedAsset.asset_name)})** to **${String(matchedEmployee.employee_id)} — ${String(matchedEmployee.employee_name)}** (${String(matchedEmployee.department)}).`
      );
    }

    // INTENT 2: Depreciation / Amortisation Calculation Engine
    if (
      q.includes("depreciation") ||
      q.includes("amortisation") ||
      q.includes("amortization") ||
      q.includes("slm") ||
      q.includes("wdv") ||
      q.includes("ind as 38") ||
      q.includes("calculate")
    ) {
      const targetAsset =
        matchedAsset ??
        (q.includes("intangible") || q.includes("amort") || q.includes("ind as 38")
          ? assets.find((a) => String(a.asset_type ?? "").toLowerCase().includes("intangible")) ?? assets[0]
          : assets[0]);

      const cat = categories.find(
        (c) => String(c.category_code) === String(targetAsset?.category_code)
      );
      const isIntangible =
        cat?.asset_nature === "Intangible" ||
        String(targetAsset?.asset_type ?? "").toLowerCase().includes("intangible") ||
        q.includes("amort");

      const method: DepreciationMethod = q.includes("wdv")
        ? "WDV"
        : q.includes("unit")
        ? "Unit of Production"
        : isIntangible
        ? "SLM"
        : ((cat?.depreciation_method as DepreciationMethod) || "WDV");

      const cost = Number(targetAsset?.purchase_value_inr || 1500000);
      const book = Number(targetAsset?.current_book_value_inr || cost);
      const life = Number(cat?.useful_life_years || (isIntangible ? 5 : 15));
      const scrap = isIntangible ? 0 : Math.round(cost * 0.05);
      const rate =
        Number(cat?.companies_act_rate || 0) ||
        computeSuggestedRate(method, cost, scrap, life);

      const calc = calculatePeriodDepreciation({
        method,
        rule: isIntangible
          ? "Ind AS 38 / AS 26 (Intangible Amortisation)"
          : "Companies Act 2013 (Schedule II)",
        assetNature: isIntangible ? "Intangible" : "Tangible",
        capitalizedCost: cost,
        openingWdv: book,
        scrapValue: scrap,
        salesValue: isIntangible ? 0 : Math.round(book * 0.96),
        usefulLifeYears: life,
        ratePercent: rate,
        frequency: "Monthly",
        convention: "Pro-Rata Daily",
      });

      const chargeName = isIntangible ? "Amortisation" : "Depreciation";
      steps.push({
        step: steps.length + 1,
        tool: "compute_dep_or_amort",
        input: `tag=${String(targetAsset?.asset_tag)}, method=${method}, nature=${isIntangible ? "Intangible" : "Tangible"}`,
        status: "completed",
        summary: `Calculated monthly ${chargeName.toLowerCase()} = ${formatINR(calc.periodDepreciation)} at ${calc.effectiveRatePercent}% p.a.`,
      });

      replyParts.push(
        `Live **${method} ${chargeName}** computed for **${String(targetAsset?.asset_tag)} (${String(targetAsset?.asset_name)})**: Monthly charge is **${formatINR(calc.periodDepreciation)}**, bringing Closing Book Value to **${formatINR(calc.closingWdv)}**.`
      );
      cards.push({
        title: `${chargeName} Calculation (${method})`,
        rows: [
          { label: "Asset", value: String(targetAsset?.asset_tag) },
          { label: "Classification", value: isIntangible ? "Intangible (Ind AS 38)" : "Tangible (Schedule II)" },
          { label: "Annual Rate", value: `${calc.effectiveRatePercent}% (${life} yrs)` },
          { label: `Monthly ${chargeName}`, value: formatINR(calc.periodDepreciation) },
          { label: "Closing Book Value", value: formatINR(calc.closingWdv) },
          { label: "Residual / Scrap", value: formatINR(scrap) },
        ],
      });
      links.push({
        label: "Open Depreciation & Amortisation",
        href: `/modules/AssetDepreciation?asset_tag=${encodeURIComponent(String(targetAsset?.asset_tag ?? ""))}`,
      });
    }

    // INTENT 3: Employee Master 360 Lookup
    if (matchedEmployee && !wantsCreateWo && !wantsAssign) {
      const [asnRes, mwoRes, aprRes] = await Promise.all([
        listTableRecords("AssetAssignment"),
        listTableRecords("MaintenanceWorkOrder"),
        listTableRecords("AssetApproval"),
      ]);
      const empId = String(matchedEmployee.employee_id ?? "");
      const empNameLower = String(matchedEmployee.employee_name ?? "").toLowerCase();
      const empAsn = asnRes.rows.filter(
        (a) =>
          String(a.employee_id ?? "").toLowerCase() === empId.toLowerCase() ||
          String(a.employee_name ?? "").toLowerCase().includes(empNameLower)
      );
      const empCustody = assets.filter(
        (a) =>
          String(a.employee_id ?? "").toLowerCase() === empId.toLowerCase() ||
          String(a.custodian ?? "").toLowerCase().includes(empNameLower)
      );
      const empWo = mwoRes.rows.filter((w) =>
        String(w.assigned_to ?? "").toLowerCase().includes(empNameLower)
      );
      const empApr = aprRes.rows.filter(
        (ap) =>
          String(ap.requested_by ?? "").toLowerCase().includes(empNameLower) ||
          String(ap.approver_name ?? "").toLowerCase().includes(empNameLower)
      );

      steps.push({
        step: steps.length + 1,
        tool: "lookup_employee_links",
        input: `employee_id=${empId}`,
        status: "completed",
        summary: `Found ${empAsn.length} formal assignments, ${empCustody.length} custody assets, ${empWo.length} work orders.`,
      });

      replyParts.push(
        `**${empId} — ${String(matchedEmployee.employee_name)}** (${String(matchedEmployee.designation)}, ${String(matchedEmployee.department)} at ${String(matchedEmployee.location_code)}) holds **${empCustody.length}** custody asset(s), **${empAsn.length}** formal assignment(s), **${empWo.length}** work order(s), and **${empApr.length}** approval link(s).`
      );
      cards.push({
        title: `Employee 360: ${empId}`,
        rows: [
          { label: "Name & Role", value: `${String(matchedEmployee.employee_name)} (${String(matchedEmployee.designation)})` },
          { label: "Dept & Plant", value: `${String(matchedEmployee.department)} • ${String(matchedEmployee.location_code)}` },
          { label: "Cost Center", value: String(matchedEmployee.cost_center ?? "-") },
          { label: "Assigned Assets", value: empAsn.map((x) => x.asset_tag).join(", ") || "None" },
          { label: "Custody Assets", value: empCustody.map((x) => x.asset_tag).join(", ") || "None" },
        ],
      });
      links.push({
        label: "Open Employee Master",
        href: "/modules/EmployeeMaster",
      });
    }

    // INTENT 4: Asset 360 Lookup
    if (matchedAsset && !wantsCreateWo && !wantsAssign && !q.includes("calculate")) {
      const tag = String(matchedAsset.asset_tag ?? "");
      const [finRes, insRes, wrnRes] = await Promise.all([
        listTableRecords("AssetFinancial"),
        listTableRecords("AssetInsurance"),
        listTableRecords("AssetWarranty"),
      ]);
      const fin = finRes.rows.find((f) => String(f.asset_tag) === tag);
      const ins = insRes.rows.find((i) => String(i.asset_tag) === tag);
      const wrn = wrnRes.rows.find((w) => String(w.asset_tag) === tag);

      steps.push({
        step: steps.length + 1,
        tool: "lookup_asset_360",
        input: `asset_tag=${tag}`,
        status: "completed",
        summary: `Retrieved AssetMaster, Financial, Insurance, and Warranty details for ${tag}.`,
      });

      if (replyParts.length === 0) {
        replyParts.push(
          `**${tag} — ${String(matchedAsset.asset_name)}** (${String(matchedAsset.asset_type)}) is located at **${String(matchedAsset.location_code)}** with Net Book Value **${formatINR(Number(matchedAsset.current_book_value_inr || 0))}** (Custodian: ${String(matchedAsset.custodian ?? "Unassigned")}).`
        );
      }
      cards.push({
        title: `Asset 360: ${tag}`,
        rows: [
          { label: "Purchase Cost / NBV", value: `${formatINR(Number(matchedAsset.purchase_value_inr || 0))} / ${formatINR(Number(matchedAsset.current_book_value_inr || 0))}` },
          { label: "Category & Location", value: `${String(matchedAsset.category_code)} • ${String(matchedAsset.location_code)}` },
          { label: "Custodian", value: String(matchedAsset.custodian ?? matchedAsset.employee_name ?? "-") },
          { label: "Dep. Method", value: String(fin?.depreciation_method ?? "See Category") },
          { label: "Warranty / Insurance", value: `${String(wrn?.warranty_end_date ?? "N/A")} • ${String(ins?.policy_no ?? "Uninsured")}` },
        ],
      });
      links.push({
        label: `Inspect ${tag} in Asset Master`,
        href: `/modules/AssetMaster?asset_tag=${encodeURIComponent(tag)}`,
      });
    }

    // INTENT 5: Compliance, Expiring Warranties, Insurance, Approvals & Audits
    if (
      q.includes("alert") ||
      q.includes("expir") ||
      q.includes("insurance") ||
      q.includes("warranty") ||
      q.includes("approval") ||
      q.includes("pending") ||
      q.includes("audit") ||
      q.includes("risk") ||
      q.includes("due")
    ) {
      const [insRes, wrnRes, mwoRes, aprRes] = await Promise.all([
        listTableRecords("AssetInsurance"),
        listTableRecords("AssetWarranty"),
        listTableRecords("MaintenanceWorkOrder"),
        listTableRecords("AssetApproval"),
      ]);

      const insDue = insRes.rows.filter((i) =>
        String(i.status ?? "").toLowerCase().includes("renewal") ||
        String(i.status ?? "").toLowerCase().includes("expir")
      );
      const wrnSoon = wrnRes.rows.filter((w) =>
        String(w.status ?? "").toLowerCase().includes("expir")
      );
      const openWo = mwoRes.rows.filter(
        (w) => String(w.status ?? "").toLowerCase() !== "closed"
      );
      const pendingApr = aprRes.rows.filter(
        (a) => String(a.status ?? "").toLowerCase() === "pending"
      );

      steps.push({
        step: steps.length + 1,
        tool: "audit_compliance_alerts",
        input: "AssetInsurance, AssetWarranty, MaintenanceWorkOrder, AssetApproval",
        status: "completed",
        summary: `Scanned ${insRes.rows.length} policies, ${wrnRes.rows.length} warranties, ${openWo.length} open work orders, ${pendingApr.length} pending approvals.`,
      });

      replyParts.push(
        `Compliance scan complete: **${insDue.length}** insurance renewal(s), **${wrnSoon.length}** expiring warranty(ies), **${openWo.length}** open maintenance work order(s), and **${pendingApr.length}** pending approval sign-off(s).`
      );
      cards.push({
        title: "Compliance & Risk Alerts",
        rows: [
          {
            label: "Insurance Renewal",
            value:
              insDue.map((i) => `${i.policy_no} (${i.asset_tag}, exp ${i.expiry_date})`).join("; ") ||
              "All policies current",
          },
          {
            label: "Warranty Expiring",
            value:
              wrnSoon.map((w) => `${w.warranty_no} (${w.asset_tag}, exp ${w.warranty_end_date})`).join("; ") ||
              "No imminent expiry",
          },
          {
            label: "Open Work Orders",
            value:
              openWo.map((w) => `${w.work_order_no} (${w.priority} • ${w.asset_tag})`).join("; ") ||
              "None",
          },
          {
            label: "Pending Approvals",
            value:
              pendingApr.map((a) => `${a.approval_no} (${formatINR(Number(a.amount_inr || 0))})`).join("; ") ||
              "None",
          },
        ],
      });
      links.push(
        { label: "Asset Insurance", href: "/modules/AssetInsurance" },
        { label: "Asset Approval", href: "/modules/AssetApproval" }
      );
    }

    // INTENT 6: Navigation shortcut or General Portfolio Summary fallback
    const matchedNav = ASSET_MODULES.find((m) => {
      const disp = getModuleDisplayName(m.id).toLowerCase();
      return q.includes(m.id.toLowerCase()) || q.includes(disp);
    });
    if (matchedNav && !links.some((l) => l.href.includes(matchedNav.id))) {
      links.push({
        label: `Open ${getModuleDisplayName(matchedNav.id)}`,
        href: `/modules/${matchedNav.id}`,
      });
    }

    if (steps.length === 0) {
      const tangibleCats = categories.filter((c) => c.asset_nature !== "Intangible").length;
      const intangibleCats = categories.filter((c) => c.asset_nature === "Intangible").length;
      steps.push({
        step: 1,
        tool: "inspect_portfolio_summary",
        input: "All 21 Asset Management Modules",
        status: "completed",
        summary: `Aggregated ${assets.length} assets, ${employees.length} employees, ${summary.metrics.AssetDepreciation?.count ?? 0} dep/amort entries (${summary.source}).`,
      });
      replyParts.push(
        `Portfolio Summary (${summary.source === "supabase" ? "PostgreSQL" : "Local Store"}): **${assets.length}** registered assets totaling **${formatINR(summary.metrics.AssetMaster?.totalAmount ?? 0)}** Net Book Value across **${tangibleCats}** Tangible & **${intangibleCats}** Intangible classes, managed by **${employees.length}** employees.`
      );
      cards.push({
        title: "Live Enterprise Snapshot",
        rows: [
          { label: "Total Assets / NBV", value: `${assets.length} assets • ${formatINR(summary.metrics.AssetMaster?.totalAmount ?? 0)}` },
          { label: "Capitalized Value", value: formatINR(summary.metrics.AssetAcquisition?.totalAmount ?? 0) },
          { label: "Posted Dep. & Amort.", value: formatINR(summary.metrics.AssetDepreciation?.totalAmount ?? 0) },
          { label: "Insured Coverage", value: formatINR(summary.metrics.AssetInsurance?.totalAmount ?? 0) },
          { label: "Staff Directory", value: `${employees.length} active employees` },
        ],
      });
      if (links.length === 0) {
        links.push(
          { label: "Asset Master", href: "/modules/AssetMaster" },
          { label: "Employee Master", href: "/modules/EmployeeMaster" },
          { label: "Dep. & Amortisation", href: "/modules/AssetDepreciation" }
        );
      }
    }

    let finalReply = replyParts.join("\n\n");
    let engineLabel = "NEXORA Open-Source Tool Agent (Free Built-In)";

    // Optional Free Open-Source Ollama Local LLM synthesis (if user enabled it & local Ollama is running)
    if (body.useOllama && !pendingAction) {
      const grounded = JSON.stringify({ steps, cards, summary: finalReply });
      const ollamaAnswer = await tryOllamaSynthesis(
        body.ollamaUrl || "http://127.0.0.1:11434",
        body.ollamaModel || "llama3.2",
        message,
        grounded
      );
      if (ollamaAnswer) {
        finalReply = ollamaAnswer;
        engineLabel = `Ollama Open-Source (${body.ollamaModel || "llama3.2"}) + Tool Agent`;
      } else {
        engineLabel = "NEXORA Open-Source Tool Agent (Ollama offline — fallback)";
      }
    }

    return NextResponse.json({
      engine: engineLabel,
      reply: finalReply,
      steps,
      cards,
      links,
      pendingAction,
      pendingActionLabel,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Agent execution error",
      },
      { status: 500 }
    );
  }
}
