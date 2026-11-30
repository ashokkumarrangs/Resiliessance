"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles,
  X,
  Maximize2,
  Minimize2,
  Trash2,
  Send,
  Bot,
  User,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Cpu,
  Clock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolTraces?: Array<{ tool: string; args: Record<string, any>; resultSummary: string }>;
  tokens?: { promptTokens: number; candidatesTokens: number; totalTokens: number };
  durationMs?: number;
  createdAt: number;
}

const STORAGE_KEY = "resiliessance_agent_chat_history";

const SUGGESTED_PROMPTS = [
  { label: "💳 Spend Yesterday", query: "How much did I spend yesterday and on what?" },
  { label: "⭐ Tasks Due Today", query: "What tasks are scheduled for today?" },
  { label: "🐾 Pet Vaccine Check", query: "When did my pet take their last vaccine and what was it?" },
  { label: "📦 Inventory Search", query: "Where are my noise cancelling headphones?" },
  { label: "🎯 Budget & Savings", query: "What is my budget remaining this month and my savings goals?" },
  { label: "📊 Habits & Productivity", query: "Give me an audit of my active habits and task backlog. How is my discipline looking?" },
];

export function DataAgentChat({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 1. Load session history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setMessages(parsed);
        }
      }
    } catch (e) {
      console.warn("Could not load agent chat history:", e);
    }
  }, []);

  // 2. Persist session history
  const persistMessages = (newMessages: ChatMessage[]) => {
    setMessages(newMessages);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newMessages));
    } catch (e) {
      console.warn("Could not save agent chat history:", e);
    }
  };

  // 3. Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        scrollToBottom();
      }, 100);
    }
  }, [isOpen, messages.length]);

  // 4. Handle Clear Chat
  const handleClearChat = () => {
    if (window.confirm("Clear this conversation history?")) {
      persistMessages([]);
    }
  };

  // 5. Send Query to /api/ai/agent
  const handleSend = async (customQuery?: string) => {
    const textToSend = (customQuery ?? input).trim();
    if (!textToSend || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: textToSend,
      createdAt: Date.now(),
    };

    const updated = [...messages, userMessage];
    persistMessages(updated);
    setInput("");
    setIsLoading(true);

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const todayIso = new Date().toISOString().split("T")[0];

      const res = await fetch("/api/ai/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updated.map((m) => ({ role: m.role, content: m.content })),
          timezone,
          todayIso,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to receive answer from agent.");
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer,
        toolTraces: data.toolTraces,
        tokens: data.tokens,
        durationMs: data.durationMs,
        createdAt: Date.now(),
      };

      persistMessages([...updated, assistantMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `⚠️ **Error:** ${err?.message || "Something went wrong while connecting to the data agent. Please try again."}`,
        createdAt: Date.now(),
      };
      persistMessages([...updated, errorMessage]);
    } finally {
      setIsLoading(false);
      setTimeout(scrollToBottom, 50);
    }
  };

  const toggleTraces = (id: string) => {
    setExpandedTraces((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed z-[250] transition-all duration-300 flex flex-col bg-card border border-border shadow-2xl overflow-hidden ${
        isExpanded
          ? "inset-4 md:inset-8 lg:inset-12 rounded-3xl"
          : "bottom-5 right-5 w-[calc(100vw-2.5rem)] sm:w-[460px] h-[640px] max-h-[85vh] rounded-3xl"
      }`}
    >
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card/80 backdrop-blur-md select-none">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shadow-xs">
            <Sparkles size={18} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-sm tracking-tight text-foreground">Ask Resiliessance</h2>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Read-Only
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Gemini Data Intelligence Agent</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={handleClearChat}
              title="Clear conversation"
              className="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 size={16} />
            </button>
          )}

          <button
            onClick={() => setIsExpanded((v) => !v)}
            title={isExpanded ? "Collapse view" : "Expand to workspace"}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer hidden sm:flex"
          >
            {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          <button
            onClick={onClose}
            title="Close"
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* ── Messages Scroll Area ─────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center px-4 py-8">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 shadow-sm">
              <Bot size={28} />
            </div>
            <h3 className="font-bold text-base text-foreground mb-1">
              What would you like to know?
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mb-6">
              Ask any direct or analytical questions across your expenses, tasks, habits, inventory, pets, workouts, and notes.
            </p>

            {/* Quick Starters */}
            <div className="w-full flex flex-col gap-2 max-w-md">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-left pl-1">
                Suggested Queries
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTED_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(item.query)}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted/80 text-left text-xs text-foreground transition-all duration-150 hover:border-primary/40 cursor-pointer group shadow-2xs"
                  >
                    <span className="font-medium truncate pr-2">{item.label}</span>
                    <ArrowRight size={13} className="text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const showTraces = msg.toolTraces && msg.toolTraces.length > 0;
            const tracesOpen = !!expandedTraces[msg.id];

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex gap-2.5 max-w-[92%] sm:max-w-[85%] ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold ${
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted border border-border text-foreground"
                    }`}
                  >
                    {isUser ? <User size={14} /> : <Bot size={14} />}
                  </div>

                  {/* Bubble */}
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div
                      className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isUser
                          ? "bg-primary text-primary-foreground rounded-tr-xs"
                          : "bg-muted/60 border border-border/60 text-foreground rounded-tl-xs shadow-2xs"
                      }`}
                    >
                      {/* Markdown formatting rendering */}
                      <div className="prose prose-sm dark:prose-invert max-w-none break-words space-y-2 [&_table]:w-full [&_table]:border-collapse [&_table]:my-2 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1 [&_th]:bg-muted [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_h3]:font-bold [&_h3]:text-xs [&_h3]:uppercase [&_h3]:tracking-wider [&_h3]:mt-3">
                        {renderSimpleMarkdown(msg.content)}
                      </div>
                    </div>

                    {/* Tool Execution Traces Badge */}
                    {showTraces && (
                      <div className="flex flex-col gap-1 text-[11px]">
                        <button
                          onClick={() => toggleTraces(msg.id)}
                          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-[10px] font-medium transition-colors w-fit pl-1"
                        >
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted border border-border/60">
                            🔍 {msg.toolTraces!.length} {msg.toolTraces!.length === 1 ? "tool query" : "tool queries"} executed
                            {tracesOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </span>
                        </button>

                        {tracesOpen && (
                          <div className="flex flex-col gap-1 p-2 rounded-xl bg-card border border-border/70 text-[11px] text-muted-foreground mt-0.5">
                            {msg.toolTraces!.map((trace, i) => (
                              <div key={i} className="flex items-start gap-1.5">
                                <span className="text-emerald-500 font-mono text-[10px]">•</span>
                                <div>
                                  <p className="font-semibold text-foreground text-[11px]">
                                    {trace.resultSummary}
                                  </p>
                                  {Object.keys(trace.args).length > 0 && (
                                    <p className="font-mono text-[9px] text-muted-foreground/80">
                                      {JSON.stringify(trace.args)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Metadata Footer (tokens + duration) */}
                    {!isUser && msg.tokens && (
                      <div className="flex items-center gap-2 pl-1 text-[10px] text-muted-foreground/70">
                        {msg.durationMs && (
                          <span className="flex items-center gap-1">
                            <Clock size={10} /> {(msg.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Cpu size={10} /> {msg.tokens.totalTokens} tokens
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Loading Spinner / Thinking state */}
        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-muted border border-border text-foreground flex items-center justify-center shrink-0">
              <Bot size={14} className="animate-spin" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-tl-xs bg-muted/50 border border-border/60 text-xs text-muted-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              <span>Querying database and analyzing with Gemini...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Suggested Pill Strip (When active) ─────────────────────────── */}
      {messages.length > 0 && (
        <div className="px-4 py-1.5 border-t border-border/40 bg-muted/20 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {SUGGESTED_PROMPTS.slice(0, 4).map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(item.query)}
              disabled={isLoading}
              className="text-[10px] font-medium whitespace-nowrap px-2.5 py-1 rounded-full border border-border/60 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* ── Input Bar ──────────────────────────────────────────────── */}
      <div className="p-3 border-t border-border bg-card/90 backdrop-blur-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about spending, tasks, habits, inventory, pets..."
            disabled={isLoading}
            className="flex-1 bg-muted/60 border border-border/80 focus:border-primary focus:bg-background text-foreground text-xs sm:text-sm rounded-xl px-3.5 py-2.5 outline-hidden transition-all placeholder:text-muted-foreground/60 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center cursor-pointer transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 shadow-xs"
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Lightweight, safe client-side Markdown formatter for chat bubbles
 */
function renderSimpleMarkdown(content: string) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let inTable = false;

  const flushTable = (key: number) => {
    if (tableRows.length > 0) {
      const header = tableRows[0];
      const body = tableRows.slice(1).filter((r) => !r.every((c) => c.match(/^[:\-\s]+$/)));
      elements.push(
        <div key={`table-${key}`} className="overflow-x-auto my-2">
          <table className="w-full text-[11px] border-collapse border border-border">
            <thead>
              <tr className="bg-muted">
                {header.map((col, i) => (
                  <th key={i} className="border border-border px-2 py-1 text-left font-bold">
                    {parseInline(col.trim())}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/30">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="border border-border px-2 py-1">
                      {parseInline(cell.trim())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableRows = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    // Table row detection
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      inTable = true;
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      tableRows.push(cells);
      return;
    } else if (inTable) {
      inTable = false;
      flushTable(idx);
    }

    if (!trimmed) {
      elements.push(<div key={idx} className="h-1.5" />);
      return;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      elements.push(
        <h4 key={idx} className="font-bold text-xs uppercase tracking-wider text-foreground mt-2">
          {parseInline(trimmed.replace("### ", ""))}
        </h4>
      );
    } else if (trimmed.startsWith("## ")) {
      elements.push(
        <h3 key={idx} className="font-extrabold text-sm text-foreground mt-2.5">
          {parseInline(trimmed.replace("## ", ""))}
        </h3>
      );
    } else if (trimmed.startsWith("# ")) {
      elements.push(
        <h2 key={idx} className="font-extrabold text-base text-foreground mt-3">
          {parseInline(trimmed.replace("# ", ""))}
        </h2>
      );
    } else if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
      elements.push(
        <li key={idx} className="ml-4 list-disc text-foreground">
          {parseInline(trimmed.slice(2))}
        </li>
      );
    } else if (trimmed.match(/^\d+\.\s/)) {
      elements.push(
        <li key={idx} className="ml-4 list-decimal text-foreground">
          {parseInline(trimmed.replace(/^\d+\.\s/, ""))}
        </li>
      );
    } else if (trimmed.startsWith("> ")) {
      elements.push(
        <blockquote key={idx} className="border-l-2 border-primary/50 pl-2.5 my-1 text-muted-foreground italic">
          {parseInline(trimmed.slice(2))}
        </blockquote>
      );
    } else {
      elements.push(
        <p key={idx} className="text-foreground">
          {parseInline(trimmed)}
        </p>
      );
    }
  });

  if (inTable) {
    flushTable(lines.length);
  }

  return elements;
}

function parseInline(text: string): React.ReactNode {
  // Bold: **text**
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="px-1 py-0.5 rounded-md bg-muted text-primary font-mono text-[10px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
