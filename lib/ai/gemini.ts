import { AI_CONFIG } from "./config";
import { GEMINI_RESPONSE_SCHEMA, buildSystemPrompt } from "./prompts";
import { DatabaseNamesContext } from "./matcher";

export interface ParsedEventEntity {
  entity_type: "category" | "subcategory" | "person" | "habit" | "vehicle" | "pet" | "skill" | "food";
  name: string;
  parent?: string;
  details?: string;
}

export interface ParsedEventItem {
  id: string;
  module: string;
  title: string;
  date: string;
  confidence: "high" | "medium" | "low";
  warning?: string;
  fields: Record<string, any>;
  new_entities?: ParsedEventEntity[];
}

export interface GeminiProcessResult {
  ok: boolean;
  summary?: string;
  events?: ParsedEventItem[];
  clarificationQuestion?: string;
  modelUsed?: string;
  tokens?: {
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
  };
  durationMs?: number;
  error?: string;
  status?: number;
}

/**
 * Calls Google Gemini REST API with structured JSON output mode and schema
 */
export async function callGeminiAgent(
  userText: string,
  todayIso: string,
  timezone: string,
  dbNames: DatabaseNamesContext,
  preferredModel?: string
): Promise<GeminiProcessResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      error: "Gemini API key is not configured. Please add GEMINI_API_KEY to your server environment or .env.local.",
      status: 500,
    };
  }

  const systemInstruction = buildSystemPrompt(todayIso, timezone, dbNames);

  const requestBody = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: `Here is what I did or need to record today:\n"${userText}"` }],
      },
    ],
    generationConfig: {
      temperature: 0.1, // Low temperature for high precision and consistent structured output
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  };

  // Primary model candidate and fallbacks
  const primaryModel = preferredModel || AI_CONFIG.GEMINI_MODEL;
  const candidateModels = Array.from(
    new Set([primaryModel, AI_CONFIG.GEMINI_MODEL, ...AI_CONFIG.FALLBACK_MODELS])
  );

  let lastError = "";
  let lastStatus = 500;
  const startTime = Date.now();

  for (const model of candidateModels) {
    try {
      const endpoint = `${AI_CONFIG.API_BASE_URL}/models/${model}:generateContent?key=${apiKey}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (res.status === 404) {
        const errorData = await res.json().catch(() => ({}));
        const message = (errorData as any)?.error?.message || `Model ${model} is not available.`;
        console.warn(`Model ${model} returned 404:`, message);
        lastError = message;
        lastStatus = 404;
        continue;
      }

      if (res.status === 429) {
        return {
          ok: false,
          error: "Google Gemini rate limit reached. Please wait a minute before retrying, or use the standard parser.",
          status: 429,
        };
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const message =
          (errorData as any)?.error?.message || `Gemini API request failed with status ${res.status}`;
        lastError = message;
        lastStatus = res.status;
        continue;
      }

      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        return {
          ok: false,
          error: "Gemini returned an empty response. Please retry.",
          status: 502,
        };
      }

      let parsed: any;
      try {
        parsed = JSON.parse(rawText);
      } catch (parseErr) {
        console.error("Failed to parse Gemini JSON:", rawText);
        return {
          ok: false,
          error: "Gemini response could not be parsed as valid JSON.",
          status: 502,
        };
      }

      const events: ParsedEventItem[] = Array.isArray(parsed.events) ? parsed.events : [];
      const summary = parsed.summary || `Parsed ${events.length} activities`;
      const clarificationQuestion = parsed.clarification_question?.trim() || "";
      const usage = json?.usageMetadata || {};
      const promptTokens = Number(usage.promptTokenCount || 0);
      const candidatesTokens = Number(usage.candidatesTokenCount || 0);
      const totalTokens = Number(usage.totalTokenCount || (promptTokens + candidatesTokens));
      const durationMs = Date.now() - startTime;

      return {
        ok: true,
        summary,
        events,
        clarificationQuestion,
        modelUsed: model,
        tokens: {
          promptTokens,
          candidatesTokens,
          totalTokens,
        },
        durationMs,
      };
    } catch (err: any) {
      console.error(`Error querying model ${model}:`, err);
      lastError = err?.message || "Network error while connecting to Gemini.";
      lastStatus = 500;
    }
  }

  return {
    ok: false,
    error: lastError || "Failed to contact Gemini API. Please check your network and API key.",
    status: lastStatus,
  };
}
