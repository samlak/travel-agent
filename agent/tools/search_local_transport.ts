import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Research airport transfers, metro/rail passes, ride-hailing apps, intercity transport, and driving/license conversion rules for a destination.",
  inputSchema: z.object({
    destination: z.string().min(2),
    focusArea: z
      .string()
      .optional()
      .describe("Optional route or venue, e.g. 'DXB airport to DWTC'"),
    includeDrivingRules: z.boolean().default(false),
  }),
  label: {
    start: ({ destination }) => `Check transit & airport routes in ${destination}`,
  },
  async execute(input) {
    const route = input.focusArea ? `${input.focusArea} ` : "";
    const driving = input.includeDrivingRules
      ? "international driving permit license conversion "
      : "";
    const query = `${input.destination} airport transfer metro card transit pass ride hailing apps ${route}${driving}2026`;

    const res = await runExaSearch({
      query,
      objective: `Verify airport transfer options, transit smartcards/fares, popular ride-hailing apps, and local transport tips in ${input.destination}.`,
      numResults: 5,
    });

    return {
      destination: input.destination,
      focusArea: input.focusArea ?? null,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
