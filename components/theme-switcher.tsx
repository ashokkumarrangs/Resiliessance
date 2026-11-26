"use client";

import { useEffect, useState } from "react";
import { Palette, Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-32 right-6 z-[100]">
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-card border border-border shadow-2xl p-2 rounded-2xl flex flex-col gap-1 w-48 animate-in fade-in zoom-in-95 duration-200">
          <div className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/60 text-center mb-1 mt-1">
            Theme Mode
          </div>
          
          <button
            onClick={() => { setTheme("light"); setIsOpen(false); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              theme === "light" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"
            }`}
          >
            <Sun size={15} className="text-amber-500" />
            <span>Light</span>
          </button>

          <button
            onClick={() => { setTheme("dark"); setIsOpen(false); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              theme === "dark" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"
            }`}
          >
            <Moon size={15} className="text-indigo-400" />
            <span>OLED Dark</span>
          </button>

          <button
            onClick={() => { setTheme("system"); setIsOpen(false); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              theme === "system" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"
            }`}
          >
            <Monitor size={15} className="text-muted-foreground" />
            <span>System Auto</span>
          </button>
        </div>
      )}

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-all border-2 border-background cursor-pointer"
        aria-label="Toggle theme selector"
      >
        <Palette size={20} />
      </button>
    </div>
  );
}
