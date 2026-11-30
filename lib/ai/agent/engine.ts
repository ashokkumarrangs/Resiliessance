import { AI_CONFIG } from "../config";
import { AGENT_FUNCTION_DECLARATIONS, executeAgentTool } from "./tools";
import { supabase } from "@/lib/supabase";

export interface AgentChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ToolTrace {
  tool: string;
  args: Record<string, any>;
  resultSummary: string;
}

export interface AgentQueryResult {
  ok: boolean;
  answer: string;
  toolTraces: ToolTrace[];
  modelUsed: string;
  tokens: {
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
  };
  durationMs: number;
  error?: string;
  status?: number;
}

function buildAgentSystemPrompt(todayIso: string, dayOfWeek: string, timezone: string): string {
  return `You are Resiliessance AI, an intelligent personal data assistant and analytical partner.
You have secure read-only access to the user's personal database across:
- Finance (daily expenses, budgets, savings goals, subscriptions)
- Action Tasks & Agenda (personal and work tasks, high priority, due dates)
- Habits & Consistency (active habits, streaks, completion history)
- Inventory & Belongings (locations like Bedroom, Garage, Study, item condition, warranties)
- Pets (profiles, rabies and other vaccinations, medical logs, care history)
- Vehicles & Assets (components, maintenance schedules, service logs)
- Workouts (scheduled workouts, templates, exercise sets)
- People & Second Brain (contacts, relationships, knowledge cards, notes)

CURRENT TEMPORAL CONTEXT:
- Today's Date: ${todayIso}
- Current Day of Week: ${dayOfWeek}
- Local Timezone: ${timezone}

INSTRUCTIONS:
1. ALWAYS use the provided query tools to look up real user data before answering factual or statistical questions. Never make up numbers, dates, or items.
2. For relative dates like "yesterday", "this week", "last month", "today", calculate the appropriate YYYY-MM-DD or YYYY-MM based on Today's Date (${todayIso}).
3. DEEP / ANALYTICAL QUESTIONS:
   - When asked complex questions (e.g., correlations between habits and spending, weekday vs weekend consistency, cross-domain overdue checks), you are encouraged to invoke multiple tools across turns to gather all necessary data before synthesizing.
   - Provide concrete numbers, percentages, differences, and insights.
4. TONE & FORMAT:
   - Be direct, concise, and helpful.
   - Use Markdown formatting: bold numbers, bullet lists, and tables when comparing multiple data points.
   - Mention specific entity names, dates, amounts (with currency if applicable, e.g., ₹ or $), and locations.
5. RESTRICTIONS:
   - You only have read access. If the user asks to modify or delete data, politely explain that you currently have read-only analytical access.
   - Never expose credentials or sensitive private keys.`;
}

/**
 * Executes a multi-turn ReAct loop with Gemini Function Calling
 */
export async function runAgentQuery(
  messages: AgentChatMessage[],
  options?: {
    preferredModel?: string;
    timezone?: string;
    todayIso?: string;
  }
): Promise<AgentQueryResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      answer: "Gemini API key is not configured. Please set GEMINI_API_KEY in your environment.",
      toolTraces: [],
      modelUsed: "none",
      tokens: { promptTokens: 0, candidatesTokens: 0, totalTokens: 0 },
      durationMs: 0,
      status: 500,
    };
  }

  const startTime = Date.now();
  const timezone = options?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const todayIso = options?.todayIso || new Date().toISOString().split("T")[0];
  const dayOfWeek = new Date().toLocaleDateString("en-US", { weekday: "long" });

  const systemInstruction = buildAgentSystemPrompt(todayIso, dayOfWeek, timezone);

  // Candidate models: prefer gemini-3.5-flash-lite for speed/efficiency, with gemini-3.8-flash and gemini-3.5-flash as fallbacks
  const requestedModel = options?.preferredModel || AI_CONFIG.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const candidateModels = Array.from(
    new Set([requestedModel, "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.5-flash"])
  );

  let selectedModel = candidateModels[0];
  const toolTraces: ToolTrace[] = [];
  const modulesUsed = new Set<string>();

  let totalPromptTokens = 0;
  let totalCandidatesTokens = 0;

  // Format incoming user conversation for Gemini
  // We keep last 6 messages to keep context focused and avoid token explosion
  const recentMessages = messages.slice(-6);
  const geminiContents: Array<{
    role: "user" | "model";
    parts: Array<any>;
  }> = [];

  for (const m of recentMessages) {
    geminiContents.push({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    });
  }

  if (geminiContents.length === 0) {
    return {
      ok: false,
      answer: "No user message provided.",
      toolTraces: [],
      modelUsed: selectedModel,
      tokens: { promptTokens: 0, candidatesTokens: 0, totalTokens: 0 },
      durationMs: 0,
      status: 400,
    };
  }

  const toolsPayload = [
    {
      function_declarations: AGENT_FUNCTION_DECLARATIONS,
    },
  ];

  let iterations = 0;
  const MAX_ITERATIONS = 5; // Allow up to 5 tool-calling turns for deep questions
  let finalAnswer = "";

  for (const model of candidateModels) {
    selectedModel = model;
    let turnSuccess = true;

    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const requestBody = {
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: geminiContents,
        tools: toolsPayload,
        generation_config: {
          temperature: 0.2,
        },
      };

      const endpoint = `${AI_CONFIG.API_BASE_URL}/models/${selectedModel}:generateContent?key=${apiKey}`;

      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });
      } catch (networkErr: any) {
        console.error(`Network error calling model ${selectedModel}:`, networkErr);
        turnSuccess = false;
        break;
      }

      if (!res.ok) {
        const errorText = await res.text();
        console.warn(`Model ${selectedModel} returned ${res.status}:`, errorText);
        turnSuccess = false;
        break; // Try next fallback model
      }

      const json = await res.json();
      const usage = json.usageMetadata;
      if (usage) {
        totalPromptTokens += usage.promptTokenCount || 0;
        totalCandidatesTokens += usage.candidatesTokenCount || 0;
      }

      const candidate = json.candidates?.[0];
      const modelContent = candidate?.content;
      if (!modelContent || !modelContent.parts || modelContent.parts.length === 0) {
        finalAnswer = "I couldn't retrieve an answer at this time. Please try asking again.";
        break;
      }

      // Check if model called a function
      const functionCallPart = modelContent.parts.find((p: any) => p.functionCall);

      if (functionCallPart && functionCallPart.functionCall) {
        const fnName = functionCallPart.functionCall.name;
        const fnArgs = functionCallPart.functionCall.args || {};

        // Track domain module
        if (fnName.includes("expense") || fnName.includes("budget") || fnName.includes("subscription")) modulesUsed.add("finance");
        if (fnName.includes("task")) modulesUsed.add("tasks");
        if (fnName.includes("habit")) modulesUsed.add("habits");
        if (fnName.includes("inventory")) modulesUsed.add("inventory");
        if (fnName.includes("pet")) modulesUsed.add("pets");
        if (fnName.includes("vehicle")) modulesUsed.add("vehicles");
        if (fnName.includes("workout")) modulesUsed.add("workout");
        if (fnName.includes("people") || fnName.includes("notes")) modulesUsed.add("second-brain");

        // Execute the tool
        const toolResult = await executeAgentTool(fnName, fnArgs);

        // Summarize trace for UI badge
        let summaryText = `Executed ${fnName}`;
        if (fnName === "query_expenses") {
          summaryText = `Checked expenses: ${toolResult.count ?? 0} transactions (Total: ₹${toolResult.totalSpent ?? 0})`;
        } else if (fnName === "query_tasks") {
          summaryText = `Checked tasks: ${toolResult.pendingCount ?? 0} pending`;
        } else if (fnName === "query_habits") {
          summaryText = `Checked habits: ${toolResult.activeHabitsCount ?? 0} active, ${toolResult.totalLogsRetrieved ?? 0} logs`;
        } else if (fnName === "query_inventory") {
          summaryText = `Checked inventory: ${toolResult.count ?? 0} items found`;
        } else if (fnName === "query_pets") {
          summaryText = `Checked pets: ${toolResult.pets?.length ?? 0} profiles, ${toolResult.vaccinationHistory?.length ?? 0} vaccines`;
        } else if (fnName === "query_budgets_and_savings") {
          summaryText = `Checked budgets for ${toolResult.month ?? "current month"}`;
        }

        toolTraces.push({
          tool: fnName,
          args: fnArgs,
          resultSummary: summaryText,
        });

        // Add model's tool call part to conversation (preserving thoughtSignature if present)
        geminiContents.push({
          role: "model",
          parts: [functionCallPart],
        });

        // Add user functionResponse part to conversation
        geminiContents.push({
          role: "user",
          parts: [
            {
              functionResponse: {
                name: fnName,
                response: { output: toolResult },
              },
            },
          ],
        });

        // Loop to let Gemini interpret the result or call another tool
        continue;
      }

      // No function call, model produced final text response
      const textPart = modelContent.parts.find((p: any) => p.text);
      if (textPart && textPart.text) {
        finalAnswer = textPart.text;
        break;
      }
    }

    if (turnSuccess && finalAnswer) {
      break; // Successfully got an answer
    }
  }

  const durationMs = Date.now() - startTime;
  const totalTokens = totalPromptTokens + totalCandidatesTokens;

  // Log to ai_token_logs table for cost and token transparency
  try {
    await supabase.from("ai_token_logs").insert({
      id: crypto.randomUUID(),
      date: todayIso,
      model: selectedModel,
      prompt_tokens: totalPromptTokens,
      candidates_tokens: totalCandidatesTokens,
      total_tokens: totalTokens,
      duration_ms: durationMs,
      action_summary: `Agent Query: ${messages[messages.length - 1]?.content.slice(0, 80) || "Data question"} (${toolTraces.length} tools executed)`,
      modules: Array.from(modulesUsed),
      status: finalAnswer ? "success" : "error",
    });
  } catch (logErr) {
    console.warn("Could not write to ai_token_logs:", logErr);
  }

  return {
    ok: !!finalAnswer,
    answer: finalAnswer || "Unable to answer question. Please check model connectivity.",
    toolTraces,
    modelUsed: selectedModel,
    tokens: {
      promptTokens: totalPromptTokens,
      candidatesTokens: totalCandidatesTokens,
      totalTokens,
    },
    durationMs,
  };
}
