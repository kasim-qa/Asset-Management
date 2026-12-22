"use client";

import type { LanguageCode } from "@/lib/i18n";

export type VoiceAccentMode = "tari" | "indian";

let activeSpeechSession = 0;

/**
 * Strip Markdown, URLs, and parenthesized route paths so the voice reads
 * replies naturally like a conversational assistant.
 */
export function formatTextForSpeech(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\(\s*`?\/[a-zA-Z0-9_/?=&-]+`?\s*\)/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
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
  } else if (lang.startsWith("en-us") || lang.startsWith("en-gb")) {
    score += 115;
  } else if (lang.startsWith("en")) {
    score += 95;
  }

  if (name.includes("online (natural)") || name.includes("natural")) score += 65;
  if (name.includes("ava")) score += 55;
  if (name.includes("aria")) score += 52;
  if (name.includes("jenny")) score += 48;
  if (name.includes("sonia") || name.includes("natasha")) score += 42;
  if (name.includes("google uk english female")) score += 45;
  if (name.includes("google us english")) score += 40;
  if (name.includes("samantha") || name.includes("karen")) score += 36;
  if (name.includes("zira") || name.includes("hazel")) score += 26;
  if (v.localService === false) score += 10;

  return score;
}

function scoreIndianAccentVoice(
  v: SpeechSynthesisVoice,
  preferLangPrefix: string
): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;

  if (
    preferLangPrefix &&
    preferLangPrefix !== "en" &&
    lang.startsWith(preferLangPrefix.toLowerCase())
  ) {
    score += 320;
  } else if (lang.startsWith("en-in") || name.includes("india")) {
    score += 280;
  } else if (lang.startsWith("hi-in")) {
    score += 140;
  } else if (lang.startsWith("en-gb")) {
    score += 90;
  } else if (lang.startsWith("en")) {
    score += 75;
  }

  if (name.includes("neerja")) score += 90;
  if (name.includes("prabhat")) score += 82;
  if (name.includes("heera") || name.includes("ravi") || name.includes("veena") || name.includes("rishi")) {
    score += 75;
  }
  if (name.includes("google") && name.includes("india")) score += 75;
  if (name.includes("online (natural)") || name.includes("natural")) score += 50;
  if (v.localService === false) score += 10;

  return score;
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  text: string,
  accent: VoiceAccentMode,
  appLanguage?: LanguageCode
): { voice: SpeechSynthesisVoice | null; lang: string; rate: number; pitch: number } {
  const defaultEnglishLang = accent === "indian" ? "en-IN" : "en-US";
  let targetLang = defaultEnglishLang;

  if (/[\u0B80-\u0BFF]/.test(text) || appLanguage === "ta") {
    targetLang = /[\u0B80-\u0BFF]/.test(text) ? "ta-IN" : defaultEnglishLang;
  } else if (/[\u0900-\u097F]/.test(text)) {
    targetLang = "hi-IN";
  } else if (/[\u0D00-\u0D7F]/.test(text)) {
    targetLang = "ml-IN";
  }

  const rate = accent === "indian" ? 0.98 : 1.03;
  const pitch = accent === "indian" ? 1.01 : 1.05;

  if (voices.length === 0) {
    return { voice: null, lang: targetLang, rate, pitch };
  }

  const prefix = targetLang.slice(0, 2);
  const hasNativeVoice = voices.some((v) =>
    v.lang.toLowerCase().startsWith(prefix)
  );
  const effectiveLangPrefix = hasNativeVoice ? prefix : "en";
  const resolvedLang = hasNativeVoice ? targetLang : defaultEnglishLang;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const sc =
      accent === "indian"
        ? scoreIndianAccentVoice(v, effectiveLangPrefix)
        : scoreTariStyleVoice(v, effectiveLangPrefix);
    if (sc > bestScore) {
      bestScore = sc;
      best = v;
    }
  }

  const finalLang =
    accent === "indian" && best && !best.lang.toLowerCase().includes("in")
      ? "en-IN"
      : best?.lang || resolvedLang;

  return { voice: best, lang: finalLang, rate, pitch };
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
    accent?: VoiceAccentMode;
    onSpeakingChange?: (speaking: boolean) => void;
  }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const chunks = splitSpeechChunks(text);
  if (chunks.length === 0) return;

  const accent: VoiceAccentMode = options?.accent === "indian" ? "indian" : "tari";
  const sessionId = ++activeSpeechSession;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const startSpeaking = () => {
    if (sessionId !== activeSpeechSession) return;
    const voices = window.speechSynthesis.getVoices();
    const { voice, lang, rate, pitch } = pickBestVoice(
      voices,
      text,
      accent,
      options?.language
    );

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
      utter.rate = rate;
      utter.pitch = pitch;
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
