// Configuration for AI Voice Agent
// Central constant for the Gemini model as requested

export const AI_CONFIG = {
  // Primary model name (configurable in one place)
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",

  // Google Gemini Free-Tier limit for Flash models is 1,500 RPD
  DAILY_REQUEST_CAP: Number(process.env.DAILY_REQUEST_CAP) || 1500,

  // Gemini REST API base URL
  API_BASE_URL: "https://generativelanguage.googleapis.com/v1beta",

  // Max clarification questions to ask per note
  MAX_CLARIFYING_QUESTIONS: 1,

  // Fallback models if needed
  FALLBACK_MODELS: ["gemini-3.5-flash", "gemini-2.5-flash"],
};
