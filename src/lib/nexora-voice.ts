"use client";

import type { LanguageCode } from "@/lib/i18n";

let activeSpeechSession = 0;

/**
 * Strip Markdown, URLs, and parenthesized route paths so the voice reads
 * replies naturally like a conversational assistant.
 */
export function formatTextForSpeech(raw: string): string {
  if (!raw) return "";
  return raw
    // Convert markdown links [Label](url) -> Label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Drop parenthesized app routes like (`\/dashboard` or `\/modules\/AssetMaster`)
    .replace(/\(\s*`?\/[a-zA-Z0-9_/?=&-]+`?\s*\)/g, "")
    // Drop bare URLs
    .replace(/https?:\/\/\S+/g, "")
    // Strip markdown bold/italic/code markers and headings
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    // Convert INR symbol and common separators to natural spoken phrasing
    .replace(/₹\s*/g, "Rupees ")
    .replace(/[•|]/g, ", ")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\s{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

function splitSpeechChunks(text: string, maxLen = 175): string[] {
  const clean = formatTextForSpeech(text);
  if (!clean) return [];

  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let buffer = "";

  for (const s of sentences) {
    if (s.length > maxLen) {
      if (buffer) {
        chunks.push(buffer.trim());
        buffer = "";
      }
      // Split overly long sentence on commas/semicolons
      const subParts = s.split(/(?<=[,;:])\s+/).filter(Boolean);
      for (const part of subParts) {
        if ((buffer + " " + part).trim().length <= maxLen) {
          buffer = (buffer + " " + part).trim();
        } else {
          if (buffer) chunks.push(buffer.trim());
          buffer = part.slice(0, maxLen).trim();
        }
      }
      continue;
    }

    if ((buffer + " " + s).trim().length <= maxLen) {
      buffer = (buffer + " " + s).trim();
    } else {
      if (buffer) chunks.push(buffer.trim());
      buffer = s;
    }
  }

  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks;
}

function scoreTariStyleVoice(
  v: SpeechSynthesisVoice,
  preferLangPrefix: string
): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;

  if (preferLangPrefix && lang.startsWith(preferLangPrefix.toLowerCase())) {
    score += 200;
  } else if (lang.startsWith("en-in")) {
    score += 115;
  } else if (lang.startsWith("en-us") || lang.startsWith("en-gb")) {
    score += 110;
  } else if (lang.startsWith("en")) {
    score += 95;
  }

  // Prioritize warm, crisp, natural assistant voices ("Tari in Antigravity" style)
  if (name.includes("online (natural)") || name.includes("natural")) score += 65;
  if (name.includes("ava")) score += 55;
  if (name.includes("aria")) score += 52;
  if (name.includes("jenny")) score += 48;
  if (name.includes("neerja")) score += 46;
  if (name.includes("sonia") || name.includes("natasha")) score += 42;
  if (name.includes("google uk english female")) score += 45;
  if (name.includes("google us english")) score += 40;
  if (name.includes("samantha") || name.includes("karen") || name.includes("veena")) {
    score += 36;
  }
  if (name.includes("zira") || name.includes("heera") || name.includes("hazel")) {
    score += 26;
  }
  if (v.localService === false) score += 10;

  return score;
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  text: string,
  appLanguage?: LanguageCode
): { voice: SpeechSynthesisVoice | null; lang: string } {
  let targetLang = "en-US";
  if (/[\u0B80-\u0BFF]/.test(text) || appLanguage === "ta") {
    targetLang = /[\u0B80-\u0BFF]/.test(text) ? "ta-IN" : "en-US";
  } else if (/[\u0900-\u097F]/.test(text)) {
    targetLang = "hi-IN";
  } else if (/[\u0D00-\u0D7F]/.test(text)) {
    targetLang = "ml-IN";
  }

  if (voices.length === 0) return { voice: null, lang: targetLang };

  // If non-English script was detected, only use non-English voice if one actually exists
  const prefix = targetLang.slice(0, 2);
  const hasNativeVoice = voices.some((v) =>
    v.lang.toLowerCase().startsWith(prefix)
  );
  const effectiveLangPrefix = hasNativeVoice ? prefix : "en";
  const resolvedLang = hasNativeVoice ? targetLang : "en-US";

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const sc = scoreTariStyleVoice(v, effectiveLangPrefix);
    if (sc > bestScore) {
      bestScore = sc;
      best = v;
    }
  }
  return { voice: best, lang: best?.lang || resolvedLang };
}

export function stopNexoraVoice(): void {
  activeSpeechSession++;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

export function speakNexoraReply(
  text: string,
  options?: {
    language?: LanguageCode;
    onSpeakingChange?: (speaking: boolean) => void;
  }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const chunks = splitSpeechChunks(text);
  if (chunks.length === 0) return;

  const sessionId = ++activeSpeechSession;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const startSpeaking = () => {
    if (sessionId !== activeSpeechSession) return;
    const voices = window.speechSynthesis.getVoices();
    const { voice, lang } = pickBestVoice(voices, text, options?.language);

    let index = 0;
    options?.onSpeakingChange?.(true);

    const speakNext = () => {
      if (sessionId !== activeSpeechSession || index >= chunks.length) {
        if (sessionId === activeSpeechSession) {
          options?.onSpeakingChange?.(false);
        }
        return;
      }

      const utter = new SpeechSynthesisUtterance(chunks[index]);
      if (voice) utter.voice = voice;
      utter.lang = lang;
      // Warm, clear, responsive Tari-like cadence
      utter.rate = 1.03;
      utter.pitch = 1.05;
      utter.volume = 1;

      utter.onend = () => {
        index += 1;
        if (sessionId !== activeSpeechSession) return;
        if (index < chunks.length) {
          speakNext();
        } else {
          options?.onSpeakingChange?.(false);
        }
      };

      utter.onerror = () => {
        if (sessionId === activeSpeechSession) {
          options?.onSpeakingChange?.(false);
        }
      };

      try {
        window.speechSynthesis.speak(utter);
      } catch {
        options?.onSpeakingChange?.(false);
      }
    };

    speakNext();
  };

  const existingVoices = window.speechSynthesis.getVoices();
  if (existingVoices.length > 0) {
    startSpeaking();
  } else {
    let handled = false;
    const handleVoicesChanged = () => {
      if (handled) return;
      handled = true;
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        handleVoicesChanged
      );
      startSpeaking();
    };
    window.speechSynthesis.addEventListener(
      "voiceschanged",
      handleVoicesChanged
    );
    // Fallback if browser never fires voiceschanged (e.g. headless Chromium)
    setTimeout(() => {
      if (!handled) {
        handled = true;
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          handleVoicesChanged
        );
        startSpeaking();
      }
    }, 150);
  }
}
