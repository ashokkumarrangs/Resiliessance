"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Database, Send, Sparkles, Trash2 } from "lucide-react";
import { Button, Chip, Pill, Textarea } from "@/components/v2/ui";

const formatCount = (n: number) => Math.round(n).toLocaleString("en-IN");

interface ToolTrace {
  tool: string;
  args: Record<string, unknown>;
  rowCount: number;
  preview?: string;
}

interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolTraces?: ToolTrace[];
  tokens?: { promptTokens: number; completionTokens: number; totalTokens: number };
  durationMs?: number;
  createdAt: number;
}

const HISTORY_STORAGE_KEY = "resiliessance_agent_chat_history";

const SUGGESTED_PROMPTS = [
  "How much did I spend this month by category?",
  "What are my longest active habit streaks?",
  "Compare my nutrition protein vs targets this week",
  "Summarize my open work and personal tasks",
  "Which vehicle had the highest fuel expense recently?",
  "Any upcoming birthdays in the next 30 days?",
];

export function DataAgentPanel() {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {
      // ignore corrupted history
    }
  }, []);

  const persist = useCallback((next: AgentMessage[]) => {
    const trimmed = next.slice(-50);
    setMessages(trimmed);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (promptText?: string) => {
    const content = (promptText ?? input).trim();
    if (!content || loading) return;

    const userMsg: AgentMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    persist(nextHistory);
    if (!promptText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          todayIso: new Date().toISOString().split("T")[0],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Agent request failed");
      }

      const reply: AgentMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer || "No response text returned.",
        toolTraces: data.toolTraces,
        tokens: data.tokens,
        durationMs: data.durationMs,
        createdAt: Date.now(),
      };
      persist([...nextHistory, reply]);
    } catch (err) {
      const errorMsg: AgentMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: err instanceof Error ? err.message : "Could not reach the Data Agent.",
        createdAt: Date.now(),
      };
      persist([...nextHistory, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  };

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      {/* Header strip */}
      <div className="flex items-center justify-between gap-2 rounded-[var(--rs-r-lg)] border border-line bg-sunk px-3 py-2">
        <div className="flex items-center gap-2">
          <Sparkles size={15} className="text-brand" />
          <span className="rs-xs font-medium text-ink">Read-only Supabase analyst</span>
          <Pill variant="ok">Safe</Pill>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearHistory}>
            <Trash2 size={13} />
            Clear
          </Button>
        )}
      </div>

      {/* Transcript */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto pr-1 max-h-[56vh]"
      >
        {messages.length === 0 ? (
          <div className="space-y-3 py-2">
            <p className="rs-sm text-ink-2">
              Ask questions across your finances, habits, workouts, meals, vehicles, or tasks.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((q) => (
                <Chip key={q} size="sm" onClick={() => sendMessage(q)}>
                  {q}
                </Chip>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const traceOpen = Boolean(expandedTraces[msg.id]);
            return (
              <div
                key={msg.id}
                className={`flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-[var(--rs-r-lg)] px-3.5 py-2.5 rs-sm whitespace-pre-wrap ${
                    isUser
                      ? "bg-brand text-on-brand"
                      : "border border-line bg-surface text-ink"
                  }`}
                >
                  {msg.content}
                </div>

                {!isUser && ((msg.toolTraces && msg.toolTraces.length > 0) || msg.tokens) && (
                  <div className="flex flex-wrap items-center gap-2 px-1 rs-xs text-subtle">
                    {msg.toolTraces && msg.toolTraces.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTraces((p) => ({ ...p, [msg.id]: !p[msg.id] }))
                        }
                        className="inline-flex items-center gap-1 text-ink-2 hover:text-ink cursor-pointer"
                      >
                        <Database size={12} />
                        {msg.toolTraces.length} queries
                        {traceOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      </button>
                    )}
                    {msg.tokens && (
                      <span className="tabular-nums">
                        {formatCount(msg.tokens.totalTokens)} tokens
                      </span>
                    )}
                    {msg.durationMs !== undefined && (
                      <span className="tabular-nums">{formatCount(msg.durationMs)} ms</span>
                    )}
                  </div>
                )}

                {traceOpen && msg.toolTraces && (
                  <div className="w-full rounded-[var(--rs-r-md)] border border-line bg-sunk p-2.5 space-y-1.5">
                    {msg.toolTraces.map((tr, idx) => (
                      <div key={idx} className="rs-xs text-ink-2">
                        <span className="font-mono text-ink">{tr.tool}</span>{" "}
                        <span className="text-subtle">({tr.rowCount} rows)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {loading && (
          <div className="inline-flex items-center gap-2 rounded-[var(--rs-r-lg)] border border-line bg-surface px-3 py-2 rs-xs text-ink-2">
            <Sparkles size={13} className="animate-pulse text-brand" />
            Querying workspace tables…
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-end gap-2 border-t border-line pt-3"
      >
        <Textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about spending, habits, meals, workouts, or tasks…"
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
        />
        <Button type="submit" variant="primary" size="md" loading={loading} aria-label="Send query">
          <Send size={15} />
        </Button>
      </form>
    </div>
  );
}
