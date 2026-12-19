import { createOpenAI } from "@ai-sdk/openai";
import { defineAgent } from "eve";

// --- Active: Meta Muse Ember 1.1 ---
const meta = createOpenAI({
  baseURL: "https://api.meta.ai/v1",
  apiKey: process.env.META_API_KEY,
});

// --- Gemini (commented out, swap back by uncommenting) ---
// import { createGoogleGenerativeAI } from "@ai-sdk/google";
// const google = createGoogleGenerativeAI({
//   apiKey:
//     process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY,
// });

export default defineAgent({
  model: meta("muse-ember-1.1"),
  modelContextWindowTokens: 1_048_576,
  reasoning: "medium",
  build: {
    externalDependencies: ["better-sqlite3"],
  },
});
