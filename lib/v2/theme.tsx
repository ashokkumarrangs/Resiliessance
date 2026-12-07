"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type V2Theme = "light" | "dark" | "system";
export type V2ResolvedTheme = "light" | "dark";

export const V2_THEME_STORAGE_KEY = "resiliessance_v2_ui_theme";

interface V2ThemeContextValue {
  theme: V2Theme;
  resolvedTheme: V2ResolvedTheme;
  setTheme: (theme: V2Theme) => void;
  toggleTheme: () => void;
}

const V2ThemeContext = createContext<V2ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

function getSystemTheme(): V2ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredTheme(): V2Theme {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(V2_THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // ignore storage errors
  }
  return "system";
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function applyV2ThemeToDom(resolved: V2ResolvedTheme) {
  const root = document.getElementById("rs-v2-root");
  if (!root) return;
  root.classList.toggle("dark", resolved === "dark");
  const bg = getComputedStyle(root).getPropertyValue("--rs-canvas").trim();
  if (bg) {
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-rs-v2="true"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.setAttribute("data-rs-v2", "true");
      document.head.appendChild(meta);
    }
    meta.content = bg;
  }
}

export function V2ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<V2Theme>("system");
  const [systemTheme, setSystemTheme] = useState<V2ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setThemeState(readStoredTheme());
    setSystemTheme(getSystemTheme());
    setMounted(true);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", onChange);

    return () => {
      mq.removeEventListener("change", onChange);
      document.documentElement.style.backgroundColor = "";
      document.body.style.backgroundColor = "";
      const meta = document.querySelector('meta[name="theme-color"][data-rs-v2="true"]');
      if (meta) meta.remove();
    };
  }, []);

  const resolvedTheme: V2ResolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    if (!mounted) return;
    applyV2ThemeToDom(resolvedTheme);
  }, [mounted, resolvedTheme]);

  const setTheme = useCallback((next: V2Theme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(V2_THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    const nextResolved = next === "system" ? getSystemTheme() : next;
    applyV2ThemeToDom(nextResolved);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: V2Theme = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
  }, [resolvedTheme, setTheme]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() !== "d") return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      toggleTheme();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleTheme]);

  return (
    <V2ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </V2ThemeContext.Provider>
  );
}

export function useV2Theme() {
  return useContext(V2ThemeContext);
}
