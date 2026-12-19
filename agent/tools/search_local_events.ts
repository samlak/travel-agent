import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Find concerts, tech/business conferences, festivals, exhibitions, sporting events, and seasonal happenings in a destination during the traveler's window.",
  inputSchema: z.object({
    destination: z.string().min(2),
    dateWindow: z
      .string()
      .describe("Month, date range, or season, e.g. 'December 2026' or 'Oct 12-18'"),
    interests: z
      .array(z.string())
      .optional()
      .describe("e.g. ['music', 'tech conference', 'art', 'food festival']"),
  }),
  label: {
    start: ({ destination, dateWindow }) =>
      `Search events in ${destination} (${dateWindow})`,
    complete: (_input, output) => {
      const res = output as { sources?: unknown[] };
      return `Found ${res.sources?.length ?? 0} event sources`;
    },
  },
  async execute(input) {
    const interestPart =
      input.interests && input.interests.length > 0
        ? input.interests.join(" ")
        : "concerts festivals conferences exhibitions";
    const query = `${input.destination} events ${input.dateWindow} ${interestPart} calendar tickets`;

    const res = await runExaSearch({
      query,
      objective: `Find real scheduled events, conferences, concerts, and seasonal festivals happening in ${input.destination} during ${input.dateWindow}.`,
      numResults: 6,
    });

    return {
      destination: input.destination,
      dateWindow: input.dateWindow,
      interests: input.interests ?? [],
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
