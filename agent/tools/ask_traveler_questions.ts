import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Ask the traveler 1 to 4 tailored clarifying questions with clickable quick-reply chips before running heavy research. Use this when key parameters (passport, dates, budget, purpose, or housing tier) are missing. Ends the turn so the UI displays the chips immediately.",
  endsTurn: true,
  inputSchema: z.object({
    intent: z
      .enum(["leisure", "business_conference", "relocation", "general"])
      .describe("Detected travel intent driving the question set."),
    headline: z
      .string()
      .describe("Short friendly intro sentence above the questions."),
    questions: z
      .array(
        z.object({
          id: z.string(),
          question: z.string(),
          chips: z.array(z.string()).min(2).max(6),
          allowCustom: z.boolean().default(true),
        }),
      )
      .min(1)
      .max(4),
  }),
  label: {
    start: ({ intent }) => `Prepare ${intent.replace("_", " ")} questions`,
    complete: ({ questions }) =>
      `Asked ${questions.length} clarifying question${questions.length === 1 ? "" : "s"}`,
  },
  async execute(input) {
    return {
      kind: "traveler_questions" as const,
      intent: input.intent,
      headline: input.headline,
      questions: input.questions,
    };
  },
});
