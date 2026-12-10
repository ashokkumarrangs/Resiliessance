"use client";

import { Menu, Settings, Sun, Moon, Search, Bot } from "lucide-react";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const [dateStr, setDateStr] = useState("");
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const d = new Date();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    const formatted = `${days[d.getDay()]}\n${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    const timer = setTimeout(() => {
      setDateStr(formatted);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleOpenSearch = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-search-panel"));
    }
  };

  const handleOpenAgent = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-agent-panel"));
    }
  };

  return (
    <header className="absolute top-0 left-0 right-0 h-[64px] bg-background/80 backdrop-blur-md border-b border-border/40 flex items-center justify-between px-4 sm:px-6 z-40 text-foreground">
      {/* Mobile Hamburger Menu */}
      <button 
        onClick={onMenuClick} 
        className="min-w-[44px] min-h-[44px] p-2 flex items-center justify-center -ml-2 text-foreground hover:bg-muted active:bg-muted rounded-xl transition-colors lg:hidden"
        aria-label="Open Navigation"
      >
        <Menu size={22} />
      </button>

      {/* Desktop Search & Agent Triggers */}
      <div className="hidden lg:flex items-center gap-2">
        <button
          onClick={handleOpenSearch}
          className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold transition-all border border-border/50 cursor-pointer shadow-xs"
          title="Search anything (Cmd+K)"
        >
          <Search size={14} className="text-muted-foreground" />
          <span>Search anything…</span>
          <kbd className="text-[10px] bg-card border border-border px-1.5 py-0.5 rounded font-mono shadow-xs">⌘K</kbd>
        </button>

        <button
          onClick={handleOpenAgent}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold transition-all cursor-pointer shadow-xs"
          title="Ask Resiliessance Agent (Cmd+J)"
        >
          <Bot size={14} />
          <span>Ask Agent</span>
          <kbd className="text-[10px] bg-background border border-primary/30 text-primary px-1.5 py-0.5 rounded font-mono shadow-xs">⌘J</kbd>
        </button>
      </div>
      
      {/* Mobile Center Logo */}
      <Link 
        href="/" 
        className="absolute left-1/2 -translate-x-1/2 text-2xl font-black tracking-tighter flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer select-none lg:hidden"
        title="Home"
      >
        <Image src="/logo.svg" alt="Resiliessance Logo" width={24} height={24} className="rounded-md object-contain" />
        <span>Resiliessance</span>
      </Link>
      
      {/* Right Controls: Date, V2 Switch, Theme Toggle, Settings */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="hidden sm:block text-[9px] font-black text-muted-foreground text-right uppercase tracking-widest leading-tight pr-1">
          {dateStr}
        </div>

        {/* TEMP: Switch to V2 home */}
        <Link
          href="/v2"
          className="h-8 px-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold inline-flex items-center transition-colors shrink-0"
          title="Switch to V2 Home (temporary)"
        >
          V2
        </Link>

        {/* Theme Toggle Button */}
        {mounted && (
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="min-w-[40px] min-h-[40px] p-2 flex items-center justify-center text-foreground hover:bg-muted active:bg-muted rounded-xl transition-colors cursor-pointer"
            title={resolvedTheme === "dark" ? "Switch to Light Mode (D)" : "Switch to OLED Dark Mode (D)"}
            aria-label="Toggle Dark Mode"
          >
            {resolvedTheme === "dark" ? (
              <Sun size={18} className="text-amber-400" />
            ) : (
              <Moon size={18} className="text-slate-600" />
            )}
          </button>
        )}

        <Link 
          href="/settings" 
          className="min-w-[40px] min-h-[40px] p-2 flex items-center justify-center text-foreground hover:bg-muted active:bg-muted rounded-xl transition-colors -mr-1 sm:-mr-2" 
          title="Settings"
        >
          <Settings size={19} />
        </Link>
      </div>
    </header>
  );
}
