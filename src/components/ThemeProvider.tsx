"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface ThemeContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  darkMode: false,
  toggleDarkMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("nexora_dark_mode") === "true";
    setDarkMode(saved);
    document.documentElement.classList.toggle("dark", saved);
    setMounted(true);
  }, []);

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("nexora_dark_mode", String(next));
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
      {mounted ? children : <div className="min-h-screen bg-[#0b1324]" />}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
