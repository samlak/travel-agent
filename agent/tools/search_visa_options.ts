import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Search live visa options, durations (e.g. 30-day / 60-day / e-visa / visa-on-arrival / business visa), government fees, and processing timelines for a passport nationality visiting a destination.",
  inputSchema: z.object({
    passportCountry: z.string().min(2),
    destination: z.string().min(2),
    purpose: z
      .enum(["leisure", "business_conference", "relocation", "job_seeker"])
      .default("leisure"),
    requestedDuration: z
      .string()
      .optional()
      .describe("e.g. '1 month', '2 months', '14 days', 'compare 30 vs 60 day'"),
  }),
  label: {
    start: ({ passportCountry, destination }) =>
      `Search visa options (${passportCountry} -> ${destination})`,
    complete: (_input, output) => {
      const res = output as { sources?: unknown[] };
      return `Found ${res.sources?.length ?? 0} visa sources`;
    },
  },
  async execute(input) {
    const durationPart = input.requestedDuration
      ? `${input.requestedDuration} `
      : "30 day 60 day ";
    const purposePart =
      input.purpose === "business_conference"
        ? "business conference visa"
        : input.purpose === "relocation" || input.purpose === "job_seeker"
          ? "entry visa job seeker remote work visa"
          : "tourist visit visa";

    const query = `${input.destination} ${purposePart} ${durationPart}for ${input.passportCountry} passport citizens fees processing time requirements 2026`;

    const res = await runExaSearch({
      query,
      objective: `Find official visa eligibility, fees, validity periods, processing times, and required documents for ${input.passportCountry} citizens traveling to ${input.destination}.`,
      numResults: 6,
    });

    return {
      passportCountry: input.passportCountry,
      destination: input.destination,
      purpose: input.purpose,
      requestedDuration: input.requestedDuration ?? "standard short/medium stay",
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
