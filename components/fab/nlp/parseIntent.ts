import { INTENT_PATTERNS, ModuleIntent } from "./intents";

export interface ParsedIntent {
  module: ModuleIntent;
  confidence: number; // 0.0 – 1.0
  suggestions: Record<string, string>; // extracted field suggestions (pre-highlight only, not auto-filled)
  rawInput: string;
}

/**
 * Parses raw user text and returns the most likely module intent plus
 * any field suggestions extracted from the text.
 *
 * IMPORTANT: Suggestions are ONLY for pre-highlighting chips in the Q&A flow.
 * They are NEVER automatically applied without user confirmation.
 */
export function parseIntent(rawInput: string): ParsedIntent {
  const input = rawInput.trim();

  if (!input) {
    return { module: "unknown", confidence: 0, suggestions: {}, rawInput };
  }

  let bestMatch: ParsedIntent = {
    module: "unknown",
    confidence: 0,
    suggestions: {},
    rawInput,
  };

  for (const intentDef of INTENT_PATTERNS) {
    for (const pattern of intentDef.patterns) {
      const match = input.match(pattern);
      if (match) {
        const suggestions = intentDef.extract(match);
        // Confidence scoring:
        // - Start at 0.5 for a pattern match
        // - +0.2 if amount was extracted (for finance)
        // - +0.1 per additional field extracted
        const fieldCount = Object.values(suggestions).filter(Boolean).length;
        const confidence = Math.min(0.5 + fieldCount * 0.15, 0.95);

        if (confidence > bestMatch.confidence) {
          bestMatch = {
            module: intentDef.module,
            confidence,
            suggestions,
            rawInput,
          };
        }
      }
    }
  }

  return bestMatch;
}
