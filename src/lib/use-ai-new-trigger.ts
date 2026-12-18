"use client";

import { useEffect, useRef } from "react";

export function useAiNewTrigger(moduleId: string, onOpenNew: () => void) {
  const cbRef = useRef(onOpenNew);
  cbRef.current = onOpenNew;

  useEffect(() => {
    if (typeof window === "undefined" || !moduleId) return;
    const params = new URLSearchParams(window.location.search);
    const pendingMod = sessionStorage.getItem("nexora_pending_open_new");
    if (params.get("action") === "new" || pendingMod === moduleId) {
      const timer = setTimeout(() => {
        sessionStorage.removeItem("nexora_pending_open_new");
        if (params.get("action") === "new") {
          params.delete("action");
          const nextUrl =
            window.location.pathname +
            (params.toString() ? `?${params.toString()}` : "");
          window.history.replaceState({}, "", nextUrl);
        }
        cbRef.current();
      }, 150);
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
        sessionStorage.removeItem("nexora_pending_open_new");
        cbRef.current();
      }
    }
    window.addEventListener("nexora-ai-action", handler);
    return () => window.removeEventListener("nexora-ai-action", handler);
  }, [moduleId]);
}
