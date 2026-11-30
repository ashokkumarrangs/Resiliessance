"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Plus, X, Mic, Search, Sparkles, Bot } from "lucide-react";
import { VoicePanel } from "./VoicePanel";
import { SearchPanel } from "./SearchPanel";
import { QuickAddPanel } from "./QuickAddPanel";
import { DataAgentChat } from "@/components/ai/DataAgentChat";

type ActivePanel = "voice" | "search" | "add" | "agent" | null;

export function FloatingActionButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [pendingAddText, setPendingAddText] = useState<string>("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActivePanel((prev) => (prev === "search" ? null : "search"));
        setIsOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setActivePanel((prev) => (prev === "agent" ? null : "agent"));
        setIsOpen(false);
      }
    };

    const handleCustomOpenSearch = () => {
      setActivePanel("search");
      setIsOpen(false);
    };

    const handleCustomOpenAgent = () => {
      setActivePanel("agent");
      setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-search-panel", handleCustomOpenSearch);
    window.addEventListener("open-agent-panel", handleCustomOpenAgent);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-search-panel", handleCustomOpenSearch);
      window.removeEventListener("open-agent-panel", handleCustomOpenAgent);
    };
  }, []);

  const openPanel = useCallback((panel: ActivePanel) => {
    setActivePanel(panel);
    setIsOpen(false);
  }, []);

  const closePanel = useCallback(() => {
    setActivePanel(null);
    setPendingAddText("");
  }, []);

  const handleVoiceSendToAdd = useCallback((text: string) => {
    setPendingAddText(text);
    setActivePanel("add");
  }, []);

  const actions = [
    {
      id: "agent" as const,
      icon: <Bot size={18} />,
      label: "Ask Agent",
      color: "bg-primary text-primary-foreground shadow-md shadow-primary/20",
    },
    {
      id: "add" as const,
      icon: <Sparkles size={18} />,
      label: "Add",
      color: "bg-primary text-primary-foreground",
    },
    {
      id: "search" as const,
      icon: <Search size={18} />,
      label: "Search",
      color: "bg-card text-foreground border border-border",
    },
    {
      id: "voice" as const,
      icon: <Mic size={18} />,
      label: "Voice",
      color: "bg-card text-foreground border border-border",
    },
  ];

  return (
    <>
      {/* ── FAB Stack ─────────────────────────────────────────────── */}
      <div className="fixed bottom-6 right-5 z-[200] flex flex-col items-end gap-3">
        {/* Action items — animate up when open */}
        {actions.map((action, i) => (
          <div
            key={action.id}
            className={`flex items-center gap-2.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              isOpen
                ? "opacity-100 translate-y-0 pointer-events-auto"
                : "opacity-0 translate-y-4 pointer-events-none"
            }`}
            style={{ transitionDelay: isOpen ? `${i * 50}ms` : `${(actions.length - 1 - i) * 30}ms` }}
          >
            {/* Label */}
            <span className="text-xs font-bold text-foreground bg-card border border-border px-2.5 py-1 rounded-full shadow-sm select-none">
              {action.label}
            </span>
            {/* Button */}
            <button
              onClick={() => openPanel(action.id)}
              className={`w-11 h-11 rounded-full shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${action.color}`}
            >
              {action.icon}
            </button>
          </div>
        ))}

        {/* Main FAB toggle */}
        <button
          onClick={() => setIsOpen((v) => !v)}
          className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-[0_4px_24px_rgba(0,0,0,0.18)] flex items-center justify-center cursor-pointer transition-all duration-300 active:scale-95 hover:shadow-[0_6px_32px_rgba(0,0,0,0.22)]"
          aria-label={isOpen ? "Close menu" : "Open quick actions"}
        >
          <div
            className={`transition-all duration-300 ${
              isOpen ? "rotate-45 scale-90" : "rotate-0 scale-100"
            }`}
          >
            {isOpen ? <X size={22} /> : <Plus size={22} />}
          </div>
        </button>
      </div>

      {/* ── Backdrop (when FAB menu open) ─────────────────────────── */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[199]"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* ── Panels ────────────────────────────────────────────────── */}
      <DataAgentChat
        isOpen={activePanel === "agent"}
        onClose={closePanel}
      />
      <VoicePanel
        isOpen={activePanel === "voice"}
        onClose={closePanel}
        onSendToAdd={handleVoiceSendToAdd}
      />
      <SearchPanel
        isOpen={activePanel === "search"}
        onClose={closePanel}
      />
      <QuickAddPanel
        isOpen={activePanel === "add"}
        onClose={closePanel}
        initialText={pendingAddText}
      />
    </>
  );
}
