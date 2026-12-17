"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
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
  pendingAction?: PendingAction;
  pendingActionLabel?: string;
  actionExecuted?: boolean;
}

const STARTER_PROMPTS = [
  "Portfolio & NBV summary",
  "Check expiring warranties & insurance",
  "Show EMP-1042 assigned assets",
  "Calculate Ind AS 38 amortisation for AST-INT-001",
  "Create work order for AST-PUN-009 crane inspection",
];

function renderFormattedText(text: string) {
  // Simple safe **bold** inline renderer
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
  const { activeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Open-source local LLM (Ollama) optional configuration
  const [useOllama, setUseOllama] = useState(false);
  const [ollamaUrl, setOllamaUrl] = useState("http://127.0.0.1:11434");
  const [ollamaModel, setOllamaModel] = useState("llama3.2");

  const [expandedTraceIds, setExpandedTraceIds] = useState<Record<string, boolean>>({});

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      engine: "NEXORA Open-Source Tool Agent (Free)",
      text: "Hello! I am **NEXORA Agentic AI** — an open-source autonomous assistant for your Asset Management ERP. I can inspect Asset Master & Employee 360 links, check expiring warranties & insurance, run Ind AS 16 / Ind AS 38 Depreciation & Amortisation calculations, or create work orders & assignments directly.",
      links: [
        { label: "Asset Master", href: "/modules/AssetMaster" },
        { label: "Employee Master", href: "/modules/EmployeeMaster" },
        { label: "Dep. & Amortisation", href: "/modules/AssetDepreciation" },
      ],
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendQuery(promptText?: string) {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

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
          useOllama,
          ollamaUrl,
          ollamaModel,
        }),
      });
      const data = await res.json();
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        engine: data.engine || "NEXORA Open-Source Tool Agent",
        text: data.reply || data.error || "No response returned.",
        steps: data.steps,
        cards: data.cards,
        links: data.links,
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
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function resetChat() {
    setMessages((prev) => [prev[0]]);
  }

  return (
    <>
      {/* Floating Open-Source Agentic AI Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open NEXORA Agentic AI"
        title="NEXORA Agentic AI (Open Source & Free)"
        style={{ background: activeTheme.background }}
        className="fixed bottom-5 right-5 z-40 group flex items-center gap-2 rounded-full pl-3.5 pr-4 py-3 text-white shadow-xl hover:opacity-95 hover:scale-[1.03] transition cursor-pointer"
      >
        <Bot className="h-5 w-5" />
        <span className="text-xs font-bold tracking-wide hidden sm:inline">
          Agentic AI
        </span>
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase">
          OSS
        </span>
      </button>

      {/* Agentic AI Workspace Drawer */}
      {open && (
        <div
          className={`fixed bottom-20 right-4 sm:right-5 z-50 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden dark:border-slate-700 dark:bg-slate-900 ${
            expanded
              ? "w-[calc(100vw-2rem)] sm:w-[620px] h-[76vh]"
              : "w-[calc(100vw-2rem)] sm:w-[420px] h-[560px]"
          } transition-[width,height] duration-200`}
        >
          {/* Header */}
          <div
            style={{ background: activeTheme.background }}
            className="shrink-0 px-4 py-3 text-white flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">
                    NEXORA Agentic AI
                  </span>
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                    Open Source • Free
                  </span>
                </div>
                <div className="text-[10px] text-white/80 truncate">
                  {useOllama
                    ? `Local LLM: Ollama (${ollamaModel}) + ERP Tools`
                    : "Autonomous ERP Tool-Calling Agent"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setConfigOpen((v) => !v)}
                title="Open-Source Engine Settings (Ollama / Built-In)"
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <Settings2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="Reset conversation"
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
            <div className="shrink-0 border-b border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                  <Cpu className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Open-Source Agent Engine</span>
                </div>
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold">
                  <input
                    type="checkbox"
                    checked={useOllama}
                    onChange={(e) => setUseOllama(e.target.checked)}
                    style={{ accentColor: activeTheme.primary }}
                  />
                  <span>Connect Local Ollama LLM</span>
                </label>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Built-in MIT Tool Agent always runs free with zero API keys.
                Optionally enable local <strong>Ollama</strong> (Llama 3.2,
                Qwen 2.5, Mistral) for natural language synthesis on top of live
                ERP data.
              </p>
              {useOllama && (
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
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs bg-slate-50/40 dark:bg-slate-950/30">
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
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                      m.role === "user"
                        ? "text-white rounded-br-sm"
                        : "border border-slate-200 bg-white text-slate-700 rounded-bl-sm shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    }`}
                  >
                    {m.role === "assistant" && m.engine && (
                      <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        <Bot className="h-3 w-3" />
                        <span>{m.engine}</span>
                      </div>
                    )}

                    <div className="whitespace-pre-line leading-relaxed">
                      {m.role === "user" ? m.text : renderFormattedText(m.text)}
                    </div>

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
                            {m.steps.length === 1 ? "tool" : "tools"} executed)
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

                    {/* Structured Data Cards */}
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
                            {card.rows.map((r) => (
                              <div
                                key={r.label}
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

                    {/* Deep Links */}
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
                </div>
              );
            })}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-orange-500" />
                <span>Agent planning &amp; querying ERP modules...</span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Starter Prompts Strip */}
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
              placeholder="Ask Agentic AI (e.g. Check EMP-1042, compute AST-INT-001 amortisation)..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7a1818] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{ background: activeTheme.background }}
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
