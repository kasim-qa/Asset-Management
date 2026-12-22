"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Maximize2,
  Mic,
  Minimize2,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
  Workflow,
  Wrench,
  X,
} from "lucide-react";
import { speakNexoraReply, stopNexoraVoice } from "@/lib/nexora-voice";

function NexoraAiStarsIcon({
  className = "h-5 w-5",
  gradient = false,
  gradientStart = "#f97316",
  gradientEnd = "#ec4899",
}: {
  className?: string;
  gradient?: boolean;
  gradientStart?: string;
  gradientEnd?: string;
}) {
  const fillVal = gradient ? "url(#nx-stars-grad)" : "currentColor";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {gradient && (
        <defs>
          <linearGradient id="nx-stars-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradientStart} />
            <stop offset="100%" stopColor={gradientEnd} />
          </linearGradient>
        </defs>
      )}
      {/* Large 4-point star (bottom-left) */}
      <path
        fill={fillVal}
        d="M10.2 3.2C10.9 8.1 12.1 9.3 17 10C12.1 10.7 10.9 11.9 10.2 16.8C9.5 11.9 8.3 10.7 3.4 10C8.3 9.3 9.5 8.1 10.2 3.2Z"
      />
      {/* Smaller 4-point star (top-right) */}
      <path
        fill={fillVal}
        d="M18.6 2.5C19 4.8 19.6 5.4 21.9 5.8C19.6 6.2 19 6.8 18.6 9.1C18.2 6.8 17.6 6.2 15.3 5.8C17.6 5.4 18.2 4.8 18.6 2.5Z"
      />
    </svg>
  );
}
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
  provider:
    | "Google Search"
    | "Google News"
    | "Web Search"
    | "Wikipedia"
    | "DuckDuckGo"
    | "Statutory Knowledge Base";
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

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  engine: "Nexora AI",
  text: "Hello! I am **Nexora AI**. I can analyze your current web page to generate module-specific reports, open any module directly on command (e.g. *\"Open Asset Acquisition\"*), combine ERP records with real-world web knowledge, and draft notices or create work orders.",
  links: [
    { label: "Asset Master", href: "/modules/AssetMaster" },
    { label: "Asset Acquisition", href: "/modules/AssetAcquisition" },
    { label: "Employee Master", href: "/modules/EmployeeMaster" },
  ],
  suggestions: [
    "Open new Asset Master",
    "Export CSV in Asset Master",
    "Give report for this module",
  ],
};

const STARTER_PROMPTS = [
  "Open new Asset Master",
  "Export CSV in Asset Master",
  "Give report for this module",
  "Open Asset Acquisition",
  "Look up Thermax & check AST-BLR-012",
  "Draft renewal email for expiring insurance & warranty",
  "Check compliance & renewal alerts",
  "Open transfer",
  "Create new disposal",
  "Back to dashboard",
  "Full screen",
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((p, idx) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {p.slice(2, -2)}
        </strong>
      );
    }
    const linkMatch = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline text-sky-600 hover:text-sky-700 dark:text-sky-400"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>;
  });
}

export function AgenticAiAssistant() {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { activeTheme, settings, setDarkMode, updateSettings, updateAiSettings } =
    useTheme();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const aiCfg = settings.ai;
  const voiceEnabled = aiCfg.voiceEnabled;
  const voiceAccent = aiCfg.voiceAccent;
  const webSearchEnabled = aiCfg.webSearchEnabled;
  const llmMode = aiCfg.llmMode;
  const n8nWebhookUrl = aiCfg.n8nWebhookUrl;
  const n8nAuthToken = aiCfg.n8nAuthToken;
  const ollamaUrl = aiCfg.ollamaUrl;
  const ollamaModel = aiCfg.ollamaModel;
  const openAiBaseUrl = aiCfg.openAiBaseUrl;
  const openAiModel = aiCfg.openAiModel;
  const openAiApiKey = aiCfg.openAiApiKey;

  const voiceEnabledRef = useRef(voiceEnabled);
  const voiceAccentRef = useRef(voiceAccent);
  voiceEnabledRef.current = voiceEnabled;
  voiceAccentRef.current = voiceAccent;

  const [expandedTraceIds, setExpandedTraceIds] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  const contextLabel = pathname.startsWith("/modules/")
    ? getModuleDisplayName(pathname.replace("/modules/", "").split("/")[0])
    : pathname === "/settings"
    ? "Settings"
    : "Dashboard";

  useEffect(() => {
    try {
      const savedMsgs = sessionStorage.getItem("nexora_ai_messages");
      if (savedMsgs) {
        const arr = JSON.parse(savedMsgs);
        if (Array.isArray(arr) && arr.length > 0) setMessages(arr);
      }
      if (sessionStorage.getItem("nexora_ai_open") === "true") {
        setOpen(true);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem("nexora_ai_messages", JSON.stringify(messages.slice(-16)));
    } catch {
      // Ignore storage error
    }
  }, [messages]);

  useEffect(() => {
    try {
      sessionStorage.setItem("nexora_ai_open", String(open));
    } catch {
      // Ignore storage error
    }
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendQuery(promptText?: string) {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    stopNexoraVoice();
    setIsSpeaking(false);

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
          webSearchEnabled,
          llmMode,
          n8nWebhookUrl,
          n8nAuthToken,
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
        engine: data.engine || "Nexora AI",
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

      // AI voice reply (Global Tari or Indian Accent) after prompt response
      if (voiceEnabledRef.current && assistantMsg.text) {
        const nextVoiceLang =
          data.uiAction?.type === "set_language"
            ? data.uiAction.language
            : settings.language;
        speakNexoraReply(assistantMsg.text, {
          language: nextVoiceLang,
          accent: voiceAccentRef.current,
          onSpeakingChange: setIsSpeaking,
        });
      }

      // Direct CSV Download Trigger ("Export CSV in Asset master")
      if (data.csvDownload?.content && data.csvDownload?.filename) {
        const blob = new Blob([data.csvDownload.content], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = data.csvDownload.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      // Apply conversational UI preference actions (theme mode, color theme, language, fullscreen)
      if (data.uiAction?.type === "set_fullscreen") {
        const wantsFs = Boolean(data.uiAction.fullscreen);
        if (wantsFs) {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
          }
        } else if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        window.dispatchEvent(
          new CustomEvent("nexora-ai-action", { detail: data.uiAction })
        );
      } else if (data.uiAction?.type === "set_theme_mode") {
        setDarkMode(Boolean(data.uiAction.darkMode));
      } else if (
        data.uiAction?.type === "set_color_theme" &&
        data.uiAction.colorThemeId
      ) {
        updateSettings({ colorThemeId: String(data.uiAction.colorThemeId) });
      } else if (
        data.uiAction?.type === "set_language" &&
        ["en", "ta", "hi", "ml"].includes(data.uiAction.language)
      ) {
        updateSettings({ language: data.uiAction.language });
      } else if (
        typeof data.navigateTo === "string" &&
        data.navigateTo.startsWith("/")
      ) {
        const targetPathOnly = data.navigateTo.split("?")[0];
        if (data.uiAction?.type === "open_new" && data.uiAction?.moduleId) {
          try {
            sessionStorage.setItem(
              "nexora_pending_open_new",
              String(data.uiAction.moduleId)
            );
          } catch {
            // Ignore storage error
          }
        }
        if (targetPathOnly === pathname && data.uiAction?.type === "open_new") {
          window.dispatchEvent(
            new CustomEvent("nexora-ai-action", { detail: data.uiAction })
          );
        } else {
          router.push(data.navigateTo);
        }
      } else if (data.uiAction) {
        window.dispatchEvent(
          new CustomEvent("nexora-ai-action", { detail: data.uiAction })
        );
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          engine: "Nexora AI",
          text: "Could not reach the Nexora AI service route. Please verify the app server is running.",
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
          engine: data.engine || "Nexora AI",
          text: data.reply,
          steps: data.steps,
          links: data.links,
          suggestions: data.suggestions,
        },
      ]);
      if (voiceEnabledRef.current && data.reply) {
        speakNexoraReply(data.reply, {
          language: settings.language,
          accent: voiceAccentRef.current,
          onSpeakingChange: setIsSpeaking,
        });
      }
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
    stopNexoraVoice();
    setIsSpeaking(false);
    setMessages([WELCOME_MESSAGE]);
    sessionStorage.removeItem("nexora_ai_messages");
  }

  function toggleVoice() {
    const next = !voiceEnabled;
    voiceEnabledRef.current = next;
    updateAiSettings({ voiceEnabled: next });
    if (!next) {
      stopNexoraVoice();
      setIsSpeaking(false);
    }
  }

  function toggleVoiceAccent() {
    const next = voiceAccent === "indian" ? "tari" : "indian";
    voiceAccentRef.current = next;
    updateAiSettings({ voiceAccent: next });
    stopNexoraVoice();
    setIsSpeaking(false);
    if (voiceEnabledRef.current) {
      speakNexoraReply(
        next === "indian"
          ? "Switched to Indian accent AI voice."
          : "Switched to Global Tari voice.",
        {
          language: settings.language,
          accent: next,
          onSpeakingChange: setIsSpeaking,
        }
      );
    }
  }

  return (
    <>
      {/* Floating Stars AI Button (no circle background — just stars floating on webpage) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Nexora AI"
        title="Open Nexora AI"
        className="nx-bot-float fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center bg-transparent border-0 p-0 hover:scale-115 active:scale-95 transition-transform cursor-pointer focus:outline-none"
      >
        <NexoraAiStarsIcon
          gradient
          gradientStart={activeTheme.primary}
          gradientEnd="#ec4899"
          className="h-11 w-11"
        />
      </button>

      {/* Nexora AI Assistant Drawer */}
      {open && (
        <div
          className={`fixed bottom-22 right-4 sm:right-5 z-50 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden dark:border-slate-700 dark:bg-slate-900 ${
            expanded
              ? "w-[calc(100vw-2rem)] sm:w-[660px] h-[78vh]"
              : "w-[calc(100vw-2rem)] sm:w-[440px] h-[575px]"
          } transition-[width,height] duration-200`}
        >
          {/* Clean Header */}
          <div
            style={{ background: activeTheme.background }}
            className="shrink-0 px-4 py-3 text-white flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20">
                <NexoraAiStarsIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold truncate">Nexora AI</span>
                  {llmMode === "n8n" && (
                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                      n8n
                    </span>
                  )}
                  {voiceEnabled && isSpeaking && (
                    <span
                      title="Tari Voice Speaking"
                      className="inline-flex items-center gap-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold animate-pulse"
                    >
                      Voice
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-white/85 truncate">
                  Page Context: <strong>{contextLabel}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setConfigOpen((v) => !v)}
                title="n8n & AI Engine Settings"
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
                onClick={toggleVoice}
                aria-label={voiceEnabled ? "Mute AI voice" : "Unmute AI voice"}
                aria-pressed={voiceEnabled}
                data-voice-enabled={voiceEnabled ? "true" : "false"}
                data-speaking={isSpeaking ? "true" : "false"}
                title={
                  voiceEnabled
                    ? isSpeaking
                      ? `Speaking (${
                          voiceAccent === "indian" ? "Indian" : "Tari"
                        }) — click to mute`
                      : `AI Voice On (${
                          voiceAccent === "indian" ? "Indian Accent" : "Global Tari"
                        }) — click to mute`
                    : "AI Voice Muted — click to enable sound"
                }
                className={`rounded-lg p-1.5 hover:bg-white/15 cursor-pointer transition-colors ${
                  !voiceEnabled
                    ? "text-white/60"
                    : isSpeaking
                    ? "bg-white/25 text-white ring-1 ring-white/50"
                    : "text-white"
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleVoiceAccent}
                aria-label="Switch AI voice accent"
                data-voice-accent={voiceAccent}
                title={
                  voiceAccent === "indian"
                    ? "Voice: Indian Accent (en-IN) — click to switch to Global Tari"
                    : "Voice: Global Tari — click to switch to Indian Accent (en-IN)"
                }
                className={`inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-bold hover:bg-white/15 cursor-pointer transition-colors ${
                  voiceAccent === "indian"
                    ? "bg-white/25 text-white ring-1 ring-white/40"
                    : "text-white/90"
                }`}
              >
                <Mic className="h-3 w-3" />
                <span>{voiceAccent === "indian" ? "IN" : "Tari"}</span>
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
                onClick={() => {
                  stopNexoraVoice();
                  setIsSpeaking(false);
                  setOpen(false);
                }}
                aria-label="Close Nexora AI"
                className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* n8n & Engine Configuration Panel */}
          {configOpen && (
            <div className="shrink-0 border-b border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                  {llmMode === "n8n" ? (
                    <Workflow className="h-3.5 w-3.5 text-orange-500" />
                  ) : (
                    <Cpu className="h-3.5 w-3.5 text-sky-600" />
                  )}
                  <span>Nexora AI Optimization Engine</span>
                </div>
                <select
                  value={llmMode}
                  onChange={(e) =>
                    updateAiSettings({
                      llmMode: e.target.value as
                        | "builtin"
                        | "n8n"
                        | "ollama"
                        | "openai_compatible",
                    })
                  }
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="builtin">Nexora AI Built-In Engine</option>
                  <option value="n8n">n8n AI Workflow Webhook</option>
                  <option value="ollama">Local Ollama LLM</option>
                  <option value="openai_compatible">Custom AI Endpoint</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span>
                  Web &amp; Google Search + ERP reports. Configure full defaults in{" "}
                  <Link
                    href="/settings#nexora-ai"
                    className="font-semibold underline text-sky-600 dark:text-sky-400"
                  >
                    Settings
                  </Link>
                  .
                </span>
              </div>

              {llmMode === "n8n" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={n8nWebhookUrl}
                    onChange={(e) =>
                      updateAiSettings({ n8nWebhookUrl: e.target.value })
                    }
                    placeholder="http://localhost:5678/webhook/nexora-ai"
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={n8nAuthToken}
                    onChange={(e) =>
                      updateAiSettings({ n8nAuthToken: e.target.value })
                    }
                    placeholder="Optional n8n Bearer Token"
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}

              {llmMode === "ollama" && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ollamaUrl}
                    onChange={(e) =>
                      updateAiSettings({ ollamaUrl: e.target.value })
                    }
                    placeholder="http://127.0.0.1:11434"
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <select
                    value={ollamaModel}
                    onChange={(e) =>
                      updateAiSettings({ ollamaModel: e.target.value })
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="llama3.2">llama3.2</option>
                    <option value="qwen2.5">qwen2.5</option>
                    <option value="mistral">mistral</option>
                    <option value="gemma2">gemma2</option>
                  </select>
                </div>
              )}

              {llmMode === "openai_compatible" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={openAiBaseUrl}
                    onChange={(e) =>
                      updateAiSettings({ openAiBaseUrl: e.target.value })
                    }
                    placeholder="Base URL"
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={openAiModel}
                    onChange={(e) =>
                      updateAiSettings({ openAiModel: e.target.value })
                    }
                    placeholder="Model ID"
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={openAiApiKey}
                    onChange={(e) =>
                      updateAiSettings({ openAiApiKey: e.target.value })
                    }
                    placeholder="Optional API Key"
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
                      <div
                        style={{ color: activeTheme.primary }}
                        className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-bold uppercase tracking-wider dark:text-rose-400"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <NexoraAiStarsIcon className="h-3.5 w-3.5" />
                          <span>{m.engine}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            speakNexoraReply(m.text, {
                              language: settings.language,
                              accent: voiceAccent,
                              onSpeakingChange: setIsSpeaking,
                            })
                          }
                          title="Read aloud"
                          className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <Volume2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}

                    <div className="whitespace-pre-line leading-relaxed">
                      {m.role === "user" ? m.text : renderFormattedText(m.text)}
                    </div>

                    {/* Structured Module / ERP Cards */}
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

                    {/* Copyable Draft / Module Report Card */}
                    {m.draft && (
                      <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-950/50">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                            <FileText className="h-3.5 w-3.5" />
                            <span>{m.draft.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyDraft(m.id, m.draft!.content)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy Report</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed bg-white/90 dark:bg-slate-900/70 rounded-lg p-2.5 border border-slate-200/80 dark:border-slate-800">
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
                            Agent Trace ({m.steps.length}{" "}
                            {m.steps.length === 1 ? "step" : "steps"})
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

                    {/* Real-World Web Citations */}
                    {m.webSources && m.webSources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1.5">
                          <Globe className="h-3 w-3" />
                          <span>Real-World Sources</span>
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
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <span>{lnk.label}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Follow-Up Suggestion Chips */}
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
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-amber-500" />
                <span>Nexora AI is analyzing {contextLabel}...</span>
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
              placeholder={`Ask Nexora AI ("Open new Asset Master", "Export CSV")...`}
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
