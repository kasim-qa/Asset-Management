import { NextRequest, NextResponse } from "next/server";
import {
  ASSET_MODULES,
  formatINR,
  getModuleDisplayName,
} from "@/lib/asset-modules";
import {
  buildModuleCsvExport,
  buildModuleSpecificReport,
  extractEntityReferences,
  generateErpDraft,
  hasSuspiciousExcessiveTypo,
  isFuzzyKeywordMatch,
  loadFullErpDataset,
  resolveExportCsvCommand,
  resolveModuleFromText,
  resolveNavigationCommand,
  resolveUiPreferenceCommand,
  searchAcrossAllErpTables,
  type GeneratedDraft,
  type HistoryItem,
} from "@/lib/agent-erp-tools";
import {
  searchRealWorldWeb,
  tryEvaluateSimpleMath,
  type WebKnowledgeSource,
} from "@/lib/agent-web-search";
import {
  calculatePeriodDepreciation,
  computeSuggestedRate,
  type DepreciationMethod,
} from "@/lib/depreciation-engine";
import {
  createTableRecord,
  getDashboardSummary,
} from "@/lib/server-store";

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
  currentPath?: string;
  history?: HistoryItem[];
  webSearchEnabled?: boolean;
  llmMode?: "builtin" | "n8n" | "ollama" | "openai_compatible";
  n8nWebhookUrl?: string;
  n8nAuthToken?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
  openAiBaseUrl?: string;
  openAiModel?: string;
  openAiApiKey?: string;
  confirmAction?: {
    type: "create_work_order" | "assign_asset" | "create_approval";
    payload: Record<string, string | number>;
    targetTable: string;
  };
}

function buildSystemPrompt(groundedJson: string): string {
  return `You are Nexora AI, an intelligent assistant for Asset Management (India).
Capabilities:
- You have LIVE grounded data from all internal ERP modules, page-specific module analytics, AND real-world web sources (Wikipedia, DuckDuckGo, Indian Companies Act Schedule II, Income Tax Act Sec. 32, Ind AS 16 / Ind AS 38, GST/HSN/SAC).
- Answer concisely and accurately using only facts from the Grounded Context JSON below.

Grounded Context:
${groundedJson}`;
}

async function tryN8nWorkflow(
  body: AgentRequestBody,
  payload: Record<string, unknown>
): Promise<{
  reply?: string;
  navigateTo?: string;
  cards?: AgentStructuredCard[];
  suggestions?: string[];
  label: string;
} | null> {
  const url = body.n8nWebhookUrl?.trim();
  if (!url) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (body.n8nAuthToken?.trim()) {
      headers.Authorization = `Bearer ${body.n8nAuthToken.trim()}`;
    }
    const res = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const raw = await res.json();
    const item = Array.isArray(raw) ? raw[0] : raw;
    const replyText =
      item?.reply ?? item?.output ?? item?.text ?? item?.answer ?? item?.message;
    if (typeof replyText === "string" && replyText.trim()) {
      return {
        reply: replyText.trim(),
        navigateTo: typeof item?.navigateTo === "string" ? item.navigateTo : undefined,
        cards: Array.isArray(item?.cards) ? item.cards : undefined,
        suggestions: Array.isArray(item?.suggestions) ? item.suggestions : undefined,
        label: "Nexora AI • n8n Workflow",
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function tryExternalOpenSourceLlm(
  body: AgentRequestBody,
  groundedContext: string,
  userMessage: string
): Promise<{ text: string; label: string } | null> {
  const mode = body.llmMode ?? "builtin";
  if (mode === "builtin" || mode === "n8n") return null;

  const historyMessages = (body.history ?? []).slice(-6).map((h) => ({
    role: h.role,
    content: h.text,
  }));

  const messages = [
    { role: "system", content: buildSystemPrompt(groundedContext) },
    ...historyMessages,
    { role: "user", content: userMessage },
  ];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    if (mode === "ollama") {
      const base = (body.ollamaUrl || "http://127.0.0.1:11434").replace(/\/+$/, "");
      const model = body.ollamaModel || "llama3.2";
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ model, stream: false, messages }),
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const content = data?.message?.content;
      if (typeof content === "string" && content.trim()) {
        return { text: content.trim(), label: `Nexora AI • Ollama (${model})` };
      }
      return null;
    }

    if (mode === "openai_compatible" && body.openAiBaseUrl) {
      const base = body.openAiBaseUrl.replace(/\/+$/, "");
      const model = body.openAiModel || "meta-llama/llama-3.3-70b-instruct:free";
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (body.openAiApiKey?.trim()) {
        headers.Authorization = `Bearer ${body.openAiApiKey.trim()}`;
      }
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({ model, messages, temperature: 0.4 }),
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim()) {
        return { text: content.trim(), label: `Nexora AI • ${model}` };
      }
      return null;
    }
    clearTimeout(timer);
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const message = String(body.message ?? "").trim();
    const currentPath = String(body.currentPath ?? "");
    const history = Array.isArray(body.history) ? body.history : [];

    // Autonomous Confirmed Write Execution
    if (body.confirmAction) {
      const { targetTable, payload, type } = body.confirmAction;
      const created = await createTableRecord(targetTable, payload);
      return NextResponse.json({
        engine: "Nexora AI",
        reply:
          type === "create_work_order"
            ? `Created Maintenance Work Order **${String(created.row.work_order_no ?? "")}** for **${String(created.row.asset_tag ?? "")}** assigned to **${String(created.row.assigned_to ?? "")}** and logged it to Asset Audit Log.`
            : type === "assign_asset"
            ? `Assigned **${String(created.row.asset_tag ?? "")}** to **${String(created.row.employee_id ?? "")} — ${String(created.row.employee_name ?? "")}** (${String(created.row.assignment_no ?? "")}).`
            : `Saved record in **${getModuleDisplayName(targetTable)}** and updated audit history.`,
        steps: [
          {
            step: 1,
            tool: `write_module_record(${targetTable})`,
            input: JSON.stringify(payload),
            status: "action_created" as const,
            summary: `Committed via ${created.source} store and appended AssetAuditLog.`,
          },
        ],
        links: [
          { label: `Open ${getModuleDisplayName(targetTable)}`, href: `/modules/${targetTable}` },
          { label: "View Audit Log", href: "/modules/AssetAuditLog" },
        ],
        cards: [],
        webSources: [],
        suggestions: ["Analyze this module report", "Audit pending compliance alerts"],
      });
    }

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const q = message.toLowerCase();
    const steps: AgentToolStep[] = [];
    const links: AgentActionLink[] = [];
    const cards: AgentStructuredCard[] = [];
    const replyParts: string[] = [];
    const suggestions: string[] = [];
    let webSources: WebKnowledgeSource[] = [];
    let draft: GeneratedDraft | undefined;
    let pendingAction: AgentRequestBody["confirmAction"] | undefined;
    let pendingActionLabel = "";
    let navigateTo: string | undefined;
    let uiAction:
      | { type: "open_new"; moduleId: string }
      | { type: "set_theme_mode"; darkMode: boolean }
      | { type: "set_color_theme"; colorThemeId: string }
      | { type: "set_language"; language: "en" | "ta" | "hi" | "ml" }
      | { type: "set_fullscreen"; fullscreen: boolean }
      | undefined;
    let csvDownload:
      | { filename: string; content: string; rowCount: number; moduleName: string }
      | undefined;

    // 0. Guard against >2-letter misspelled command verbs or module names ("opwnnn master", "expppoort csv", etc.)
    if (hasSuspiciousExcessiveTypo(message)) {
      return NextResponse.json({
        engine: "Nexora AI",
        reply: "I didn't get you.",
        steps: [],
        cards: [],
        links: [],
        webSources: [],
        suggestions: [],
      });
    }

    // 0.5. UI Preference Commands (Dark/Light Mode, Color Theme, Language — 1-2 letter typos allowed)
    const prefCmd = resolveUiPreferenceCommand(message);
    if (prefCmd?.unrecognized) {
      return NextResponse.json({
        engine: "Nexora AI",
        reply: "I didn't get you.",
        steps: [],
        cards: [],
        links: [],
        webSources: [],
        suggestions: [],
      });
    }
    if (prefCmd) {
      if (prefCmd.type === "set_theme_mode") {
        uiAction = { type: "set_theme_mode", darkMode: prefCmd.darkMode };
        steps.push({
          step: 1,
          tool: "set_theme_mode",
          input: prefCmd.darkMode ? "dark" : "light",
          status: "completed",
          summary: `Switched appearance to ${prefCmd.label}.`,
        });
        return NextResponse.json({
          engine: "Nexora AI",
          reply: `Switched to **${prefCmd.label}**.`,
          uiAction,
          steps,
          cards: [],
          links: [],
          webSources: [],
          suggestions: [
            prefCmd.darkMode ? "Change to light mode" : "Change to dark theme",
            "Change language to Tamil",
            "Back to dashboard",
          ],
        });
      }
      if (prefCmd.type === "set_color_theme") {
        uiAction = { type: "set_color_theme", colorThemeId: prefCmd.colorThemeId };
        steps.push({
          step: 1,
          tool: "set_color_theme",
          input: prefCmd.colorThemeId,
          status: "completed",
          summary: `Updated accent theme to ${prefCmd.label}.`,
        });
        return NextResponse.json({
          engine: "Nexora AI",
          reply: `Switched accent theme to **${prefCmd.label}**.`,
          uiAction,
          steps,
          cards: [],
          links: [],
          webSources: [],
          suggestions: ["Change to dark theme", "Change to light mode", "Back to dashboard"],
        });
      }
      if (prefCmd.type === "set_fullscreen") {
        uiAction = { type: "set_fullscreen", fullscreen: prefCmd.fullscreen };
        steps.push({
          step: 1,
          tool: "set_fullscreen",
          input: prefCmd.fullscreen ? "enter" : "exit",
          status: "completed",
          summary: prefCmd.fullscreen
            ? "Entered Full Screen mode."
            : "Exited Full Screen mode.",
        });
        return NextResponse.json({
          engine: "Nexora AI",
          reply: prefCmd.fullscreen
            ? "Entered **Full Screen** mode."
            : "Exited **Full Screen** mode.",
          uiAction,
          steps,
          cards: [],
          links: [],
          webSources: [],
          suggestions: [
            prefCmd.fullscreen ? "Exit screen" : "Full screen",
            "Change to dark theme",
            "Back to dashboard",
          ],
        });
      }
      if (prefCmd.type === "set_language") {
        uiAction = { type: "set_language", language: prefCmd.language };
        steps.push({
          step: 1,
          tool: "set_language",
          input: prefCmd.language,
          status: "completed",
          summary: `Switched interface language to ${prefCmd.label}.`,
        });
        return NextResponse.json({
          engine: "Nexora AI",
          reply: `Switched language to **${prefCmd.label}**.`,
          uiAction,
          steps,
          cards: [],
          links: [],
          webSources: [],
          suggestions: [
            "Change language to English",
            "Change to dark theme",
            "Back to dashboard",
          ],
        });
      }
    }

    // 1. Direct Module / "Open New [Module]" / "Back to Dashboard" Navigation Command (1-2 letter typos allowed)
    const wantsOpenPage = resolveNavigationCommand(message);
    if (wantsOpenPage?.unrecognized) {
      return NextResponse.json({
        engine: "Nexora AI",
        reply: "I didn't get you.",
        steps: [],
        cards: [],
        links: [],
        webSources: [],
        suggestions: [],
      });
    }

    const wantsCreateWorkOrder =
      q.includes("work order") && (q.includes("create") || q.includes("raise") || q.includes("log"));
    if (
      wantsOpenPage &&
      wantsOpenPage.href &&
      !wantsCreateWorkOrder &&
      !q.includes("report") &&
      !q.includes("analyse") &&
      !q.includes("analyze") &&
      !q.includes("csv")
    ) {
      navigateTo = wantsOpenPage.href;
      if (wantsOpenPage.isNew && wantsOpenPage.moduleId) {
        uiAction = { type: "open_new", moduleId: wantsOpenPage.moduleId };
      }
      const actionLabel = wantsOpenPage.label ?? "Module";
      steps.push({
        step: 1,
        tool: wantsOpenPage.isNew
          ? "open_new_module_form"
          : wantsOpenPage.isBack
          ? "navigate_back"
          : "navigate_to_module",
        input: wantsOpenPage.href,
        status: "completed",
        summary: wantsOpenPage.isNew
          ? `Opened ${actionLabel} creation form (${wantsOpenPage.href}).`
          : wantsOpenPage.isBack
          ? `Navigated back to ${actionLabel} (${wantsOpenPage.href}).`
          : `Opened ${actionLabel} (${wantsOpenPage.href}).`,
      });
      return NextResponse.json({
        engine: "Nexora AI",
        reply: wantsOpenPage.isNew
          ? `Opening the **${actionLabel}** creation form now.`
          : wantsOpenPage.isBack
          ? `Going back to **${actionLabel}** (\`${wantsOpenPage.href}\`) now.`
          : `Opening **${actionLabel}** (\`${wantsOpenPage.href}\`) for you now.`,
        navigateTo,
        uiAction,
        steps,
        cards: [],
        links: [{ label: actionLabel, href: wantsOpenPage.href }],
        webSources: [],
        suggestions: wantsOpenPage.moduleId
          ? [
              `Export CSV in ${getModuleDisplayName(wantsOpenPage.moduleId)}`,
              `Give report for ${getModuleDisplayName(wantsOpenPage.moduleId)}`,
              "Open Asset Acquisition",
            ]
          : ["Open Asset Master", "Open Asset Acquisition", "Give report for Asset Master"],
      });
    }

    // 2. Load ALL ERP Tables & Dashboard Metrics
    const [dataset, summary] = await Promise.all([
      loadFullErpDataset(),
      getDashboardSummary(),
    ]);

    const assets = dataset.AssetMaster ?? [];
    const employees = dataset.EmployeeMaster ?? [];
    const categories = dataset.AssetCategory ?? [];

    const { matchedAsset, matchedEmployee, matchedCategory, currentModuleId } =
      extractEntityReferences(message, history, currentPath, dataset);

    // 2b. Direct "Export CSV in [Module]" Command (1-2 letter typos allowed)
    const csvCommand = resolveExportCsvCommand(message, currentModuleId);
    if (csvCommand?.unrecognized) {
      return NextResponse.json({
        engine: "Nexora AI",
        reply: "I didn't get you.",
        steps: [],
        cards: [],
        links: [],
        webSources: [],
        suggestions: [],
      });
    }
    if (csvCommand?.moduleId) {
      const exported = buildModuleCsvExport(csvCommand.moduleId, dataset);
      csvDownload = {
        filename: exported.filename,
        content: exported.content,
        rowCount: exported.rowCount,
        moduleName: exported.moduleName,
      };
      steps.push({
        step: 1,
        tool: "export_module_csv",
        input: csvCommand.moduleId,
        status: "completed",
        summary: `Generated ${exported.filename} (${exported.rowCount} rows) for ${exported.moduleName}.`,
      });
      return NextResponse.json({
        engine: "Nexora AI",
        reply: `Exported **${exported.filename}** (${exported.rowCount} record${exported.rowCount === 1 ? "" : "s"} from **${exported.moduleName}**) directly to your downloads.`,
        csvDownload,
        steps,
        cards: [
          {
            title: "Direct CSV Export Complete",
            rows: [
              { label: "Module", value: exported.moduleName },
              { label: "File Name", value: exported.filename },
              { label: "Exported Rows", value: String(exported.rowCount) },
            ],
          },
        ],
        links: [{ label: `Open ${exported.moduleName}`, href: `/modules/${exported.moduleId}` }],
        webSources: [],
        suggestions: [
          `Give report for ${exported.moduleName}`,
          `Open new ${exported.moduleName}`,
          "Export CSV in Asset Disposal",
        ],
      });
    }

    // 3. Particular Module / Web Page Report Analysis (with <=2 typo tolerance on report/analyse/module)
    const msgTokens = q.replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(Boolean);
    const fuzzyReportMatch = msgTokens.some(
      (tok) =>
        isFuzzyKeywordMatch(tok, "report").matched ||
        isFuzzyKeywordMatch(tok, "analyse").matched ||
        isFuzzyKeywordMatch(tok, "analyze").matched
    );
    const explicitReportModule = resolveModuleFromText(message);
    const wantsModuleReport =
      fuzzyReportMatch ||
      q.includes("this web page") ||
      q.includes("this page") ||
      q.includes("this module");

    const targetReportModuleId =
      explicitReportModule?.id ||
      (wantsModuleReport && currentModuleId ? currentModuleId : undefined);

    let moduleReportPayload: ReturnType<typeof buildModuleSpecificReport> | undefined;

    if (wantsModuleReport && targetReportModuleId) {
      moduleReportPayload = buildModuleSpecificReport(targetReportModuleId, dataset);
      steps.push({
        step: steps.length + 1,
        tool: "analyze_module_webpage",
        input: targetReportModuleId,
        status: "completed",
        summary: `Analyzed ${moduleReportPayload.moduleName} (${(dataset[targetReportModuleId] ?? []).length} live rows on web page).`,
      });
      replyParts.push(moduleReportPayload.summaryText);
      cards.push(moduleReportPayload.reportCard);
      draft = moduleReportPayload.copyableReport;
      links.push({
        label: `Open ${moduleReportPayload.moduleName}`,
        href: `/modules/${targetReportModuleId}`,
      });
      suggestions.push(
        `Open ${moduleReportPayload.moduleName}`,
        "Check compliance & renewal alerts",
        "Give report for Asset Master"
      );
    }

    // 4. Determine whether to combine Real-World Google & Web Search Info
    const isRealWorldQuery =
      q.includes("real world") ||
      q.includes("real-world") ||
      q.includes("google") ||
      q.includes("internet") ||
      q.includes("web search") ||
      q.includes("website") ||
      q.includes("wikipedia") ||
      q.includes("latest") ||
      q.includes("news") ||
      q.includes("compare") ||
      q.includes("standard") ||
      q.includes("rule") ||
      q.includes("law") ||
      q.includes("act") ||
      q.includes("gst") ||
      q.includes("hsn") ||
      q.includes("sac") ||
      q.includes("ind as") ||
      q.includes("as 26") ||
      q.includes("who is") ||
      q.includes("what is") ||
      q.includes("where is") ||
      q.includes("why is") ||
      q.includes("how does") ||
      q.includes("how to") ||
      q.includes("explain") ||
      q.includes("define") ||
      q.includes("manufacturer") ||
      q.includes("bfw") ||
      q.includes("thermax") ||
      q.includes("kirloskar") ||
      q.includes("siemens") ||
      q.includes("benchmark");

    // 5. Generative Drafting Request (with 1-2 typo tolerance on draft/renewal/email, avoid matching "ceo" -> "memo")
    const wantsDraft =
      msgTokens.some(
        (tok) =>
          (tok.length >= 4 && isFuzzyKeywordMatch(tok, "draft").matched) ||
          isFuzzyKeywordMatch(tok, "compose").matched ||
          isFuzzyKeywordMatch(tok, "checklist").matched ||
          tok === "memo" ||
          tok === "memos"
      ) ||
      q.includes("write an email") ||
      q.includes("write email") ||
      q.includes("renewal email") ||
      q.includes("renewal mail") ||
      q.includes("renewal notice") ||
      q.includes("generate sop") ||
      /\bsop\b/.test(q) ||
      q.includes("board summary") ||
      q.includes("executive summary");

    // 6. Write Action Proposals (Create Work Order / Assign Asset)
    const wantsCreateWo =
      (q.includes("create") || q.includes("open") || q.includes("raise") || q.includes("log")) &&
      (q.includes("work order") || q.includes("repair") || q.includes("ticket"));

    const wantsAssign =
      q.includes("assign") &&
      (matchedAsset || q.includes("ast-")) &&
      (matchedEmployee || q.includes("emp-"));

    const wantsComplianceAudit =
      !wantsModuleReport &&
      !wantsDraft &&
      (msgTokens.some(
        (tok) =>
          isFuzzyKeywordMatch(tok, "compliance").matched ||
          isFuzzyKeywordMatch(tok, "alert").matched ||
          isFuzzyKeywordMatch(tok, "alerts").matched ||
          isFuzzyKeywordMatch(tok, "renewal").matched ||
          isFuzzyKeywordMatch(tok, "audit").matched ||
          isFuzzyKeywordMatch(tok, "risk").matched ||
          isFuzzyKeywordMatch(tok, "risks").matched ||
          isFuzzyKeywordMatch(tok, "overdue").matched
      ) ||
        q.includes("expir") ||
        q.includes("pending") ||
        q.includes("approval") ||
        q.includes("maintenance due"));

    const internalOnlyHints = [
      "portfolio",
      "all erp data",
      "all data",
      "summary",
      "compliance",
      "renewal alert",
      "renewal alerts",
      "all modules",
      "employee master",
      "emp-",
      "assign asset",
      "create work order",
      "pending approval",
      "this page",
      "this web page",
      "this module",
    ];
    const allowWebSearch = body.webSearchEnabled !== false;
    const mathAnswer = tryEvaluateSimpleMath(message);
    if (mathAnswer && !wantsModuleReport && !wantsDraft && !wantsCreateWo) {
      steps.push({
        step: steps.length + 1,
        tool: "evaluate_calculation",
        input: message,
        status: "completed",
        summary: "Computed exact numerical calculation.",
      });
      replyParts.push(mathAnswer);
    }

    const shouldQueryWeb =
      allowWebSearch &&
      !mathAnswer &&
      (isRealWorldQuery ||
        (!wantsModuleReport &&
          !wantsDraft &&
          !wantsCreateWo &&
          !wantsAssign &&
          !wantsComplianceAudit &&
          !internalOnlyHints.some((k) => q.includes(k))));

    const webResultPromise = shouldQueryWeb
      ? searchRealWorldWeb(
          matchedAsset && isRealWorldQuery && !q.includes("bharat fritz")
            ? `${message} ${String(matchedAsset.manufacturer ?? "")}`
            : message
        )
      : Promise.resolve(null);

    if (wantsCreateWo) {
      const targetAsset = matchedAsset ?? assets[0];
      const assignee =
        matchedEmployee ??
        employees.find((e) => String(e.location_code) === String(targetAsset?.location_code)) ??
        employees[0];
      const mwoRows = dataset.MaintenanceWorkOrder ?? [];
      const nextNo = `MWO-2026-${String(mwoRows.length + 101)}`;
      const priority = q.includes("critical") ? "Critical" : q.includes("low") ? "Low" : "High";
      const issueMatch = message.match(/for\s+(.+)$/i);
      const issueSummary = issueMatch
        ? issueMatch[1].slice(0, 80)
        : `Scheduled inspection & preventive service for ${String(targetAsset?.asset_tag)}`;

      steps.push({
        step: steps.length + 1,
        tool: "prepare_work_order",
        input: `asset=${String(targetAsset?.asset_tag)}, assignee=${String(assignee?.employee_name)}`,
        status: "completed",
        summary: `Prepared ${priority} work order ${nextNo} using Asset Master & Employee Master.`,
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
        `Prepared a **${priority}** work order (**${nextNo}**) for **${String(targetAsset?.asset_tag)}** assigned to **${String(assignee?.employee_name)}** (${String(assignee?.department)}).`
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
      const asnRows = dataset.AssetAssignment ?? [];
      const nextNo = `ASN-2026-${String(asnRows.length + 101)}`;
      steps.push({
        step: steps.length + 1,
        tool: "prepare_asset_assignment",
        input: `asset=${String(matchedAsset.asset_tag)}, employee=${String(matchedEmployee.employee_id)}`,
        status: "completed",
        summary: `Resolved asset ${String(matchedAsset.asset_tag)} and employee ${String(matchedEmployee.employee_id)}.`,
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
        `Ready to assign **${String(matchedAsset.asset_tag)}** to **${String(matchedEmployee.employee_id)} — ${String(matchedEmployee.employee_name)}**.`
      );
    }

    // Generative Document / Email / SOP Drafting
    if (wantsDraft && !wantsModuleReport) {
      draft = generateErpDraft(message, dataset, matchedAsset, matchedEmployee);
      steps.push({
        step: steps.length + 1,
        tool: `generate_erp_draft(${draft.kind})`,
        input: matchedAsset ? String(matchedAsset.asset_tag) : "Portfolio",
        status: "completed",
        summary: `Generated "${draft.title}" grounded with live INR costs, dates, and statutory compliance terms.`,
      });
      replyParts.push(
        `Generated **${draft.title}** using live data from your ERP database. You can copy and send it below.`
      );
      suggestions.push("Open Asset Insurance", "Check compliance alerts");
    }

    // Depreciation / Amortisation Calculation Engine (skip duplicate if user specifically asked for module report without calculate)
    if (
      !wantsModuleReport &&
      (q.includes("depreciation") ||
        q.includes("amortisation") ||
        q.includes("amortization") ||
        q.includes("slm") ||
        q.includes("wdv") ||
        q.includes("ind as 38") ||
        q.includes("calculate"))
    ) {
      const targetAsset =
        matchedAsset ??
        (q.includes("intangible") || q.includes("amort") || q.includes("ind as 38")
          ? assets.find((a) => String(a.asset_type ?? "").toLowerCase().includes("intangible")) ?? assets[0]
          : assets[0]);

      const cat =
        matchedCategory ??
        categories.find((c) => String(c.category_code) === String(targetAsset?.category_code));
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
        summary: `Monthly ${chargeName} = ${formatINR(calc.periodDepreciation)} (${calc.effectiveRatePercent}% p.a., ${life}y life).`,
      });

      replyParts.push(
        `**${method} ${chargeName}** for **${String(targetAsset?.asset_tag)} (${String(targetAsset?.asset_name)})**: Monthly charge is **${formatINR(calc.periodDepreciation)}**, reducing book value to **${formatINR(calc.closingWdv)}**.`
      );
      cards.push({
        title: `${chargeName} Calculation (${method})`,
        rows: [
          { label: "Asset", value: String(targetAsset?.asset_tag) },
          { label: "Standard", value: isIntangible ? "Ind AS 38 / AS 26 (0% residual)" : "Companies Act Sch II (5% floor)" },
          { label: "Annual Rate", value: `${calc.effectiveRatePercent}% (${life} yrs)` },
          { label: `Monthly ${chargeName}`, value: formatINR(calc.periodDepreciation) },
          { label: "Closing Book Value", value: formatINR(calc.closingWdv) },
        ],
      });
      links.push({
        label: "Open Depreciation & Amortisation",
        href: `/modules/AssetDepreciation?asset_tag=${encodeURIComponent(String(targetAsset?.asset_tag ?? ""))}`,
      });
    }

    // Cross-21-Module Search when relevant (skip for module report, compliance audit, or pure external web questions)
    const isPureExternalWebQuestion =
      shouldQueryWeb &&
      !matchedAsset &&
      !matchedEmployee &&
      !matchedCategory &&
      !q.includes("asset") &&
      !q.includes("erp") &&
      !q.includes("module");

    if (
      !wantsModuleReport &&
      !wantsCreateWo &&
      !wantsAssign &&
      !wantsComplianceAudit &&
      !isPureExternalWebQuestion
    ) {
      const crossMatches = searchAcrossAllErpTables(dataset, message, 6);
      if (crossMatches.length > 0) {
        steps.push({
          step: steps.length + 1,
          tool: "search_all_erp_modules",
          input: `${Object.keys(dataset).length} tables queried`,
          status: "completed",
          summary: `Matched ${crossMatches.length} record(s) across ${Array.from(new Set(crossMatches.map((m) => m.tableDisplayName))).join(", ")}.`,
        });

        if (replyParts.length === 0 && !matchedAsset && !matchedEmployee) {
          replyParts.push(
            `Found **${crossMatches.length}** matching ERP record(s) across your database:`
          );
        }

        cards.push({
          title: "Internal ERP Cross-Module Matches",
          rows: crossMatches.slice(0, 5).map((m) => ({
            label: m.tableDisplayName,
            value: m.snippet,
          })),
        });

        for (const m of crossMatches.slice(0, 2)) {
          if (!links.some((l) => l.href.startsWith(`/modules/${m.table}`))) {
            links.push({ label: `Open ${m.tableDisplayName}`, href: `/modules/${m.table}` });
          }
        }
      }
    }

    // Employee Master 360 Lookup
    if (matchedEmployee && !wantsModuleReport && !wantsCreateWo && !wantsAssign && !wantsDraft) {
      const empId = String(matchedEmployee.employee_id ?? "");
      const empNameLower = String(matchedEmployee.employee_name ?? "").toLowerCase();
      const empAsn = (dataset.AssetAssignment ?? []).filter(
        (a) =>
          String(a.employee_id ?? "").toLowerCase() === empId.toLowerCase() ||
          String(a.employee_name ?? "").toLowerCase().includes(empNameLower)
      );
      const empCustody = assets.filter(
        (a) =>
          String(a.employee_id ?? "").toLowerCase() === empId.toLowerCase() ||
          String(a.custodian ?? "").toLowerCase().includes(empNameLower)
      );
      const empWo = (dataset.MaintenanceWorkOrder ?? []).filter((w) =>
        String(w.assigned_to ?? "").toLowerCase().includes(empNameLower)
      );
      steps.push({
        step: steps.length + 1,
        tool: "lookup_employee_links",
        input: empId,
        status: "completed",
        summary: `${empAsn.length} assignment(s), ${empCustody.length} custody asset(s), ${empWo.length} work order(s).`,
      });
      replyParts.push(
        `**${empId} — ${String(matchedEmployee.employee_name)}** (${String(matchedEmployee.designation)}, ${String(matchedEmployee.department)} at ${String(matchedEmployee.location_code)}) oversees **${empCustody.length}** custody asset(s), **${empAsn.length}** assignment(s), and **${empWo.length}** work order(s).`
      );
      if (!links.some((l) => l.href === "/modules/EmployeeMaster")) {
        links.push({ label: "Open Employee Master", href: "/modules/EmployeeMaster" });
      }
    }

    // Compliance & Renewal Alerts Audit Scan
    if (
      wantsComplianceAudit ||
      (!wantsModuleReport &&
        !wantsDraft &&
        (q.includes("insurance") || q.includes("warranty")))
    ) {
      const insDue = (dataset.AssetInsurance ?? []).filter(
        (i) =>
          /renewal|expir|pending|due/i.test(String(i.status ?? "")) ||
          (i.expiry_date &&
            new Date(String(i.expiry_date)).getTime() <=
              Date.now() + 90 * 86400000)
      );
      const wrnSoon = (dataset.AssetWarranty ?? []).filter(
        (w) =>
          /expir|due|renewal/i.test(String(w.status ?? "")) ||
          (w.warranty_end_date &&
            new Date(String(w.warranty_end_date)).getTime() <=
              Date.now() + 90 * 86400000)
      );
      const openWo = (dataset.MaintenanceWorkOrder ?? []).filter(
        (w) => String(w.status ?? "").toLowerCase() !== "closed"
      );
      const pendingApr = (dataset.AssetApproval ?? []).filter(
        (a) => String(a.status ?? "").toLowerCase() === "pending"
      );
      const dueMaint = (dataset.AssetMaintenance ?? []).filter((m) =>
        /due|overdue|scheduled|pending/i.test(String(m.status ?? ""))
      );

      steps.push({
        step: steps.length + 1,
        tool: "audit_compliance_alerts",
        input: "Insurance, Warranty, Maintenance, Work Orders, Approvals",
        status: "completed",
        summary: `${insDue.length} policy renewal(s), ${wrnSoon.length} expiring warranty(ies), ${dueMaint.length} due PM(s), ${openWo.length} open WO, ${pendingApr.length} pending approval(s).`,
      });

      const alertRows: { label: string; value: string }[] = [
        {
          label: "Insurance Renewals Due",
          value:
            insDue.length > 0
              ? insDue
                  .slice(0, 3)
                  .map(
                    (i) =>
                      `${String(i.policy_no)} (${String(i.asset_tag)} • Exp: ${String(
                        i.expiry_date ?? "Soon"
                      )})`
                  )
                  .join(" | ")
              : "None due within 90 days",
        },
        {
          label: "OEM Warranties Expiring",
          value:
            wrnSoon.length > 0
              ? wrnSoon
                  .slice(0, 3)
                  .map(
                    (w) =>
                      `${String(w.warranty_no)} (${String(w.asset_tag)} • End: ${String(
                        w.warranty_end_date ?? "Soon"
                      )})`
                  )
                  .join(" | ")
              : "All active warranties valid",
        },
        {
          label: "Open Work Orders / PM",
          value: `${openWo.length} Open WO(s) • ${dueMaint.length} Maintenance Schedule(s)`,
        },
        {
          label: "Pending Approvals",
          value:
            pendingApr.length > 0
              ? pendingApr
                  .slice(0, 3)
                  .map(
                    (a) =>
                      `${String(a.approval_no ?? a.id)} (${String(
                        a.request_type ?? a.asset_tag ?? "Sign-off"
                      )})`
                  )
                  .join(" | ")
              : "Queue clear",
        },
      ];

      cards.push({
        title: "Compliance & Renewal Alerts Report",
        rows: alertRows,
      });

      replyParts.push(
        `**Compliance & Renewal Alerts Summary:** **${insDue.length}** insurance policy renewal(s) due, **${wrnSoon.length}** expiring OEM warranty(ies), **${openWo.length}** open repair work order(s), **${dueMaint.length}** scheduled/due maintenance item(s), and **${pendingApr.length}** pending approval sign-off(s).`
      );

      for (const lnk of [
        { label: "Open Asset Insurance", href: "/modules/AssetInsurance" },
        { label: "Open Asset Warranty", href: "/modules/AssetWarranty" },
        { label: "Open Work Orders", href: "/modules/MaintenanceWorkOrder" },
      ]) {
        if (!links.some((l) => l.href === lnk.href)) links.push(lnk);
      }

      suggestions.push(
        "Draft renewal email for expiring insurance & warranty",
        "Open Asset Insurance",
        "Open Asset Warranty"
      );
    }

    // Await Parallel Real-World Google & Web Search
    const webResult = await webResultPromise;
    if (webResult && webResult.sources.length > 0) {
      webSources = webResult.sources;
      steps.push({
        step: steps.length + 1,
        tool: "search_google_and_web",
        input: webResult.query,
        status: "completed",
        summary: `Retrieved ${webResult.sources.length} real-world Google & web reference(s).`,
      });
      if (replyParts.length === 0 && webResult.generativeAnswer) {
        replyParts.push(webResult.generativeAnswer);
      } else if (webResult.synthesizedSummary) {
        replyParts.push(
          `**Real-World Context (${Array.from(
            new Set(webResult.sources.map((s) => s.provider))
          ).join(" + ")}):**\n${webResult.synthesizedSummary}`
        );
      }
    }

    // Built-in Generative fallback when a real general question had empty web hits
    const looksLikeQuestionOrGenerativeTask =
      /^(what|who|where|when|why|how|explain|define|tell|write|compose|suggest|list|give|compare|help)\b/i.test(
        message.trim()
      ) && message.trim().split(/\s+/).length >= 3;

    if (
      replyParts.length === 0 &&
      looksLikeQuestionOrGenerativeTask &&
      (!body.llmMode || body.llmMode === "builtin")
    ) {
      const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(
        message.trim()
      )}`;
      steps.push({
        step: steps.length + 1,
        tool: "generative_reasoning_fallback",
        input: message.trim(),
        status: "completed",
        summary: "Composed structured answer and attached live Google Search reference.",
      });
      webSources.push({
        title: `Google Search: ${message.trim()}`,
        url: googleUrl,
        snippet: `Open live Google results for "${message.trim()}".`,
        provider: "Google Search",
      });
      replyParts.push(
        `I searched live web indices for **"${message.trim()}"**, and attached a direct [Google Search link](${googleUrl}) below. For richer long-form LLM generation on open-ended topics, you can also connect Ollama, n8n, or a free OpenRouter/Groq model in **Settings → Nexora AI Settings**.`
      );
    }

    // Portfolio Snapshot ONLY when explicitly asked ("all data", "all erp data", "full status", "portfolio", "summary")
    const wantsPortfolioSnapshot =
      !wantsModuleReport &&
      (q.includes("all data") ||
        q.includes("all erp data") ||
        q.includes("full status") ||
        q.includes("portfolio") ||
        (q.includes("summary") && !wantsDraft));

    if (wantsPortfolioSnapshot) {
      const totalRecordsAcrossAllTables = Object.values(dataset).reduce(
        (s, list) => s + list.length,
        0
      );
      steps.push({
        step: steps.length + 1,
        tool: "inspect_full_erp_portfolio",
        input: `${Object.keys(dataset).length} ERP tables`,
        status: "completed",
        summary: `Indexed ${totalRecordsAcrossAllTables} records across all ERP modules (${summary.source}).`,
      });
      replyParts.unshift(
        `**Full NEXORA ERP Snapshot (${totalRecordsAcrossAllTables} live records across ${Object.keys(dataset).length} tables):** Net Book Value is **${formatINR(summary.metrics.AssetMaster?.totalAmount ?? 0)}** across **${assets.length}** assets, **${employees.length}** employees, **${formatINR(summary.metrics.AssetAcquisition?.totalAmount ?? 0)}** capitalized CapEx, **${formatINR(summary.metrics.AssetDepreciation?.totalAmount ?? 0)}** posted Dep. & Amortisation, and **${formatINR(summary.metrics.AssetInsurance?.totalAmount ?? 0)}** insured coverage.`
      );
      cards.push({
        title: "All-Module Portfolio Summary",
        rows: [
          { label: "Asset Master (NBV)", value: `${assets.length} assets • ${formatINR(summary.metrics.AssetMaster?.totalAmount ?? 0)}` },
          { label: "Categories (Tangible/Intangible)", value: `${categories.filter((c) => c.asset_nature !== "Intangible").length} Tangible / ${categories.filter((c) => c.asset_nature === "Intangible").length} Intangible` },
          { label: "Procurement (PR / PO / GRN / Pay)", value: `${(dataset.AssetPurchaseRequest ?? []).length} PR • ${(dataset.AssetPurchaseOrder ?? []).length} PO • ${(dataset.AssetVendorPayment ?? []).length} Payments` },
          { label: "Employee Master", value: `${employees.length} Staff • ${(dataset.AssetAssignment ?? []).length} Assignments` },
          { label: "Audit Log Events", value: `${(dataset.AssetAuditLog ?? []).length} logged events` },
        ],
      });
    }

    // Strict unrecognized / >2-letter typo fallback when built-in engine is used
    if (replyParts.length === 0 && (!body.llmMode || body.llmMode === "builtin")) {
      return NextResponse.json({
        engine: "Nexora AI",
        reply: "I didn't get you.",
        steps: [],
        cards: [],
        links: [],
        webSources: [],
        suggestions: [],
      });
    }

    if (links.length === 0) {
      links.push(
        { label: "Asset Master", href: "/modules/AssetMaster" },
        { label: "Employee Master", href: "/modules/EmployeeMaster" },
        { label: "Dep. & Amortisation", href: "/modules/AssetDepreciation" }
      );
    }

    if (suggestions.length === 0) {
      if (currentModuleId) {
        const curName = getModuleDisplayName(currentModuleId);
        suggestions.push(
          `Give report for ${curName}`,
          "Open Asset Acquisition",
          "Open Employee Master"
        );
      } else {
        suggestions.push(
          "Give report for Asset Master",
          "Open Asset Acquisition",
          "Look up Bharat Fritz Werner & check AST-PUN-001"
        );
      }
    }

    let finalReply = replyParts.join("\n\n");
    let engineLabel = "Nexora AI";

    const groundedPayload = JSON.stringify({
      activeModuleId: currentModuleId || null,
      moduleReport: moduleReportPayload?.reportCard || null,
      matchedAsset: matchedAsset
        ? {
            asset_tag: matchedAsset.asset_tag,
            asset_name: matchedAsset.asset_name,
            manufacturer: matchedAsset.manufacturer,
            current_book_value_inr: matchedAsset.current_book_value_inr,
          }
        : null,
      matchedEmployee: matchedEmployee
        ? {
            employee_id: matchedEmployee.employee_id,
            employee_name: matchedEmployee.employee_name,
            department: matchedEmployee.department,
          }
        : null,
      cards,
      webSources,
      computedSummary: finalReply,
    });

    // Optional n8n AI Workflow Orchestration
    if (body.llmMode === "n8n" && !pendingAction) {
      const n8nResult = await tryN8nWorkflow(body, {
        message,
        currentPath,
        activeModuleId: currentModuleId || null,
        moduleReport: moduleReportPayload || null,
        erpContext: JSON.parse(groundedPayload),
        history,
      });
      if (n8nResult) {
        if (n8nResult.reply) finalReply = n8nResult.reply;
        if (n8nResult.navigateTo) navigateTo = n8nResult.navigateTo;
        if (n8nResult.cards) cards.push(...n8nResult.cards);
        if (n8nResult.suggestions) suggestions.splice(0, suggestions.length, ...n8nResult.suggestions);
        engineLabel = n8nResult.label;
      } else {
        engineLabel = "Nexora AI (n8n offline — built-in workflow active)";
      }
    } else if (
      body.llmMode &&
      body.llmMode !== "builtin" &&
      !pendingAction
    ) {
      const llmReply = await tryExternalOpenSourceLlm(body, groundedPayload, message);
      if (llmReply) {
        finalReply = llmReply.text;
        engineLabel = llmReply.label;
      } else {
        engineLabel = "Nexora AI (external model unreachable — built-in active)";
      }
    }

    return NextResponse.json({
      engine: engineLabel,
      reply: finalReply,
      navigateTo,
      uiAction,
      csvDownload,
      steps,
      cards,
      links: links.slice(0, 4),
      webSources,
      draft,
      suggestions: suggestions.slice(0, 3),
      pendingAction,
      pendingActionLabel,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Agent execution error" },
      { status: 500 }
    );
  }
}
