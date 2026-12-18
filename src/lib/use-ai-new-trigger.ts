"use client";

import { useEffect, useRef } from "react";

export function useAiNewTrigger(moduleId: string, onOpenNew: () => void) {
  const cbRef = useRef(onOpenNew);
  cbRef.current = onOpenNew;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "new") {
      params.delete("action");
      const nextUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", nextUrl);
      const timer = setTimeout(() => cbRef.current(), 80);
      return () => clearTimeout(timer);
    }
  }, [moduleId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    function handler(e: Event) {
      const detail = (e as CustomEvent<{ action?: string; moduleId?: string }>)
        ?.detail;
      if (
        detail?.action === "open_new" &&
        (!detail.moduleId || detail.moduleId === moduleId)
      ) {
        cbRef.current();
      }
    }
    window.addEventListener("nexora-ai-action", handler);
    return () => window.removeEventListener("nexora-ai-action", handler);
  }, [moduleId]);
}
