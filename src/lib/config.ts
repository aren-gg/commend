// Server-only settings. The site and its demo run with none of these set.
const production = process.env.NODE_ENV === "production";
const databaseUrl = process.env.DATABASE_URL || "";
const secret = process.env.APP_SECRET || "";
const localDb = !production || process.env.ALLOW_LOCAL_DB === "true";

export const config = {
  databaseUrl,
  /** Signs private links. Changing it breaks every link already sent. */
  secret: secret || (localDb ? "local-development-only-secret-000" : ""),
  /** False on a deployment with no database or secret: only the site and demo are available. */
  isLive: localDb || (databaseUrl !== "" && secret.length >= 32),
  baseUrl: (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, ""),
  resendKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "",
  /** Any service that speaks the OpenAI chat format. Groq is free and doesn't keep what people type by default. */
  aiKey: process.env.AI_API_KEY || "",
  aiUrl: (process.env.AI_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/+$/, ""),
  aiModels: (process.env.AI_MODELS || "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",").map((m) => m.trim()),
  /** Only turns recordings into text. */
  geminiKey: process.env.GEMINI_API_KEY || "",
  geminiModels: (process.env.GEMINI_MODELS || "gemini-3.5-flash-lite,gemini-3.8-flash").split(",").map((m) => m.trim()),
};

export const canEmail = () => config.resendKey !== "" && config.emailFrom !== "";
export const canUseAi = () => config.aiKey !== "";
export const canTranscribe = () => config.geminiKey !== "";
