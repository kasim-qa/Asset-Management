"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { getModuleDisplayName } from "@/lib/asset-modules";
import { useTheme } from "@/components/ThemeProvider";

interface ToolStep {
  step: number;
  tool: string;
  input: string;
  status: "completed" | "action_created";
  summary: string;
}

interface ActionLink {
  label: string;
  href: string;
}

interface StructuredCard {
  title: string;
  rows: { label: string; value: string }[];
}

interface WebSource {
  title: string;
  url: string;
  snippet: string;
  provider: "Wikipedia" | "DuckDuckGo" | "Statutory Knowledge Base";
}

interface GeneratedDraft {
  title: string;
  kind: string;
  content: string;
}

interface PendingAction {
  type: "create_work_order" | "assign_asset" | "create_approval";
  payload: Record<string, string | number>;
  targetTable: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  engine?: string;
  steps?: ToolStep[];
  cards?: StructuredCard[];
  links?: ActionLink[];
  webSources?: WebSource[];
  draft?: GeneratedDraft;
  suggestions?: string[];
  pendingAction?: PendingAction;
  pendingActionLabel?: string;
  actionExecuted?: boolean;
}

const STARTER_PROMPTS = [
  "Show all ERP data summary & risks",
  "Compare CAT-SWL with real-world Ind AS 38 & Sec. 32(1)(ii)",
  "Look up Bharat Fritz Werner & check AST-PUN-001",
  "Draft renewal email for expiring insurance & warranty",
  "Create work order for AST-PUN-009 crane inspection",
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, idx) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={idx} className="font-bold text-slate-900 dark:text-white">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{p}</React.Fragment>
    )
  );
}

export function AgenticAiAssistant() {
  const pathname = usePathname() || "/dashboard";
  const { activeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  // Open-source AI Engine Config (100% Free Built-In, Ollama OSS, or OpenAI-Compatible OSS)
  const [llmMode, setLlmMode] = useState<"builtin" | "ollama" | "openai_compatible">("builtin");
  const [ollamaUrl, setOllamaUrl] = useState("http://127.0.0.1:11434");
  const [ollamaModel, setOllamaModel] = useState("llama3.2");
  const [openAiBaseUrl, setOpenAiBaseUrl] = useState("https://openrouter.ai/api/v1");
  const [openAiModel, setOpenAiModel] = useState("meta-llama/llama-3.3-70b-instruct:free");
  const [openAiApiKey, setOpenAiApiKey] = useState("");

  const [expandedTraceIds, setExpandedTraceIds] = useState<Record<string, boolean>>({});

  const contextLabel = pathname.startsWith("/modules/")
    ? getModuleDisplayName(pathname.replace("/modules/", "").split("/")[0])
    : pathname === "/settings"
    ? "Settings"
    : "SAP Fiori Dashboard";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      engine: "NEXORA Meta-Style Open-Source Hybrid AI",
      text: "Hi! Ask me anything like Meta AI — I combine **all 21 Asset Management ERP tables** with **live real-world web knowledge** (Wikipedia, DuckDuckGo, Indian Companies Act Schedule II, Income Tax Sec. 32 & Ind AS 38). I can also **draft emails/SOPs/memos** and **execute work orders or asset assignments**.",
      links: [
        { label: "Asset Master", href: "/modules/AssetMaster" },
        { label: "Employee Master", href: "/modules/EmployeeMaster" },
        { label: "Dep. & Amortisation", href: "/modules/AssetDepreciation" },
      ],
      suggestions: [
        "Summarize this module",
        "Look up Thermax Limited & check AST-BLR-012",
        "Draft executive board summary of all ERP data",
      ],
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nexora_oss_ai_config");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.llmMode) setLlmMode(parsed.llmMode);
        if (parsed.ollamaUrl) setOllamaUrl(parsed.ollamaUrl);
        if (parsed.ollamaModel) setOllamaModel(parsed.ollamaModel);
        if (parsed.openAiBaseUrl) setOpenAiBaseUrl(parsed.openAiBaseUrl);
        if (parsed.openAiModel) setOpenAiModel(parsed.openAiModel);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "nexora_oss_ai_config",
        JSON.stringify({ llmMode, ollamaUrl, ollamaModel, openAiBaseUrl, openAiModel })
      );
    } catch {
      // Ignore storage error
    }
  }, [llmMode, ollamaUrl, ollamaModel, openAiBaseUrl, openAiModel]);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendQuery(promptText?: string) {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    const historySnapshot = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          currentPath: pathname,
          history: historySnapshot,
          llmMode,
          ollamaUrl,
          ollamaModel,
          openAiBaseUrl,
          openAiModel,
          openAiApiKey,
        }),
      });
      const data = await res.json();
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        engine: data.engine || "NEXORA Hybrid Open-Source AI",
        text: data.reply || data.error || "No response returned.",
        steps: data.steps,
        cards: data.cards,
        links: data.links,
        webSources: data.webSources,
        draft: data.draft,
        suggestions: data.suggestions,
        pendingAction: data.pendingAction,
        pendingActionLabel: data.pendingActionLabel,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "Could not reach the Agent API route. Please verify the app server is running.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function executePendingAction(msgId: string, action: PendingAction) {
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "confirm",
          confirmAction: action,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === msgId ? { ...m, actionExecuted: true } : m
        ),
        {
          id: `act-${Date.now()}`,
          role: "assistant",
          engine: data.engine,
          text: data.reply,
          steps: data.steps,
          links: data.links,
          suggestions: data.suggestions,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleCopyDraft(msgId: string, content: string) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(""), 2500);
  }

  function resetChat() {
    setMessages((prev) => [prev[0]]);
  }

  return (
    <>
      {/* Meta-Style Floating Open-Source Agentic & Generative AI Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open NEXORA Agentic AI"
        title="NEXORA Agentic + Generative AI (Open Source & Free)"
        style={{
          background:
            "linear-gradient(135deg, #0ea5e9 0%, #6366f1 50%, #ec4899 100%)",
        }}
        className="fixed bottom-5 right-5 z-40 group flex items-center gap-2 rounded-full pl-3 pr-4 py-2.5 text-white shadow-xl hover:scale-[1.04] transition cursor-pointer ring-2 ring-white/40 dark:ring-slate-900"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-bold tracking-wide hidden sm:inline">
          Ask NEXORA AI
        </span>
        <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[9px] font-extrabold uppercase">
          OSS
        </span>
      </button>

      {/* Meta-Style Hybrid Agentic + Generative AI Workspace */}
      {open && (
        <div
          className={`fixed bottom-20 right-4 sm:right-5 z-50 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden dark:border-slate-700 dark:bg-slate-900 ${
            expanded
              ? "w-[calc(100vw-2rem)] sm:w-[680px] h-[78vh]"
              : "w-[calc(100vw-2rem)] sm:w-[450px] h-[590px]"
          } transition-[width,height] duration-200`}
        >
          {/* Meta-Style Header */}
          <div
            style={{
              background:
                "linear-gradient(135deg, #0f172a 0%, #1e293b 40%, #4f46e5 100%)",
            }}
            className="shrink-0 px-4 py-3 text-white flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 50%, #ec4899 100%)",
                }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-0.5 shadow-md"
              >
                <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-950/70">
                  <Sparkles className="h-4 w-4 text-sky-300" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">
                    NEXORA Meta-Style AI
                  </span>
                  <span className="rounded-full bg-emerald-500/25 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-200">
                    Open Source • Free
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 truncate flex items-center gap-1.5">
                  <span>All 21 ERP Modules + Real-World Web</span>
                  <span>•</span>
                  <span className="text-sky-300 font-semibold">
                    {contextLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setConfigOpen((v) => !v)}
                title="Open-Source LLM & Web Engine Settings"
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <Settings2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="New conversation"
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Compact view" : "Expand panel"}
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer hidden sm:flex"
              >
                {expanded ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Agentic AI"
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Open-Source Engine Config Collapsible */}
          {configOpen && (
            <div className="shrink-0 border-b border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                  <Cpu className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Open-Source Generative + Agentic Engine</span>
                </div>
                <select
                  value={llmMode}
                  onChange={(e) =>
                    setLlmMode(
                      e.target.value as "builtin" | "ollama" | "openai_compatible"
                    )
                  }
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="builtin">Built-In OSS Hybrid (Free, Zero Key)</option>
                  <option value="ollama">Local Ollama (Llama 3.2 / Qwen 2.5)</option>
                  <option value="openai_compatible">Open-Source API (OpenRouter Free / Groq)</option>
                </select>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Searches all <strong>21 ERP tables</strong> +{" "}
                <strong>Wikipedia &amp; DuckDuckGo</strong> automatically. Choose
                Built-In (free out of the box), Local Ollama, or any open-source
                endpoint.
              </p>

              {llmMode === "ollama" && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    placeholder="http://127.0.0.1:11434"
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <select
                    value={ollamaModel}
                    onChange={(e) => setOllamaModel(e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="llama3.2">llama3.2 (Meta OSS)</option>
                    <option value="qwen2.5">qwen2.5 (Alibaba OSS)</option>
                    <option value="mistral">mistral (Apache 2.0)</option>
                    <option value="gemma2">gemma2 (Google Open)</option>
                  </select>
                </div>
              )}

              {llmMode === "openai_compatible" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={openAiBaseUrl}
                    onChange={(e) => setOpenAiBaseUrl(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={openAiModel}
                    onChange={(e) => setOpenAiModel(e.target.value)}
                    placeholder="meta-llama/llama-3.3-70b-instruct:free"
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={openAiApiKey}
                    onChange={(e) => setOpenAiApiKey(e.target.value)}
                    placeholder="Optional free API key"
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs bg-slate-50/40 dark:bg-slate-950/30">
            {messages.map((m) => {
              const traceOpen = Boolean(expandedTraceIds[m.id]);
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    style={
                      m.role === "user"
                        ? { background: activeTheme.background }
                        : undefined
                    }
                    className={`max-w-[93%] rounded-2xl px-3.5 py-2.5 ${
                      m.role === "user"
                        ? "text-white rounded-br-sm"
                        : "border border-slate-200 bg-white text-slate-700 rounded-bl-sm shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    }`}
                  >
                    {m.role === "assistant" && m.engine && (
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                        <Bot className="h-3 w-3" />
                        <span>{m.engine}</span>
                      </div>
                    )}

                    <div className="whitespace-pre-line leading-relaxed">
                      {m.role === "user" ? m.text : renderFormattedText(m.text)}
                    </div>

                    {/* Generative Draft Card (Copyable Email / SOP / Memo) */}
                    {m.draft && (
                      <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900 dark:bg-indigo-950/30">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
                            <FileText className="h-3.5 w-3.5" />
                            <span>{m.draft.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyDraft(m.id, m.draft!.content)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy Draft</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed bg-white/80 dark:bg-slate-900/70 rounded-lg p-2.5 border border-indigo-100 dark:border-slate-800">
                          {m.draft.content}
                        </pre>
                      </div>
                    )}

                    {/* Tool Reasoning Trace */}
                    {m.steps && m.steps.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTraceIds((prev) => ({
                              ...prev,
                              [m.id]: !traceOpen,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {traceOpen ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                          <Wrench className="h-3 w-3" />
                          <span>
                            Agent Tool Trace ({m.steps.length}{" "}
                            {m.steps.length === 1 ? "tool" : "tools"})
                          </span>
                        </button>
                        {traceOpen && (
                          <div className="mt-1.5 space-y-1.5">
                            {m.steps.map((s) => (
                              <div
                                key={s.step}
                                className="rounded-lg bg-slate-50 p-2 text-[10px] border border-slate-200/70 dark:bg-slate-950/60 dark:border-slate-800"
                              >
                                <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                  #{s.step} {s.tool}({s.input})
                                </div>
                                <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                                  {s.summary}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Structured ERP Insight Cards */}
                    {m.cards &&
                      m.cards.map((card) => (
                        <div
                          key={card.title}
                          className="mt-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/50"
                        >
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            {card.title}
                          </div>
                          <div className="space-y-1 text-[11px]">
                            {card.rows.map((r, idx) => (
                              <div
                                key={`${r.label}-${idx}`}
                                className="flex justify-between gap-3"
                              >
                                <span className="text-slate-500 dark:text-slate-400 shrink-0">
                                  {r.label}
                                </span>
                                <span className="font-semibold text-right text-slate-800 dark:text-slate-100">
                                  {r.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                    {/* Real-World Web Citations */}
                    {m.webSources && m.webSources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1.5">
                          <Globe className="h-3 w-3" />
                          <span>Real-World Web Sources</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {m.webSources.map((ws) => (
                            <a
                              key={`${ws.title}-${ws.provider}`}
                              href={ws.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300"
                            >
                              <span>
                                {ws.provider}: {ws.title.slice(0, 32)}
                              </span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pending Autonomous Action Confirmation */}
                    {m.pendingAction && !m.actionExecuted && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            executePendingAction(m.id, m.pendingAction!)
                          }
                          disabled={loading}
                          style={{ background: activeTheme.background }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:opacity-90 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {m.pendingActionLabel || "Confirm Action"}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Internal Module Deep Links */}
                    {m.links && m.links.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {m.links.map((lnk) => (
                          <Link
                            key={`${lnk.href}-${lnk.label}`}
                            href={lnk.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <span>{lnk.label}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Meta-Style Follow-Up Suggestions */}
                  {m.role === "assistant" &&
                    m.suggestions &&
                    m.suggestions.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[93%]">
                        {m.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => sendQuery(sug)}
                            disabled={loading}
                            className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-900 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            ✨ {sug}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-indigo-500" />
                <span>
                  Querying 21 ERP tables + live real-world web sources...
                </span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="shrink-0 border-t border-slate-100 bg-white px-3 py-2 flex gap-1.5 overflow-x-auto dark:border-slate-800 dark:bg-slate-900">
            {STARTER_PROMPTS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => sendQuery(sp)}
                disabled={loading}
                className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                {sp}
              </button>
            ))}
          </div>

          {/* Prompt Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuery();
            }}
            className="shrink-0 border-t border-slate-200 bg-white p-2.5 flex items-center gap-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask NEXORA AI about ${contextLabel} or real-world rules...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                background:
                  "linear-gradient(135deg, #0ea5e9 0%, #6366f1 60%, #ec4899 100%)",
              }}
              aria-label="Send prompt"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
