import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Search hotels, boutique stays, and serviced apartments for short trips or conferences, including nightly/weekly rate ranges, neighborhood vibe, and proximity to venues or transit.",
  inputSchema: z.object({
    destination: z.string().min(2),
    neighborhoodOrVenue: z
      .string()
      .optional()
      .describe("Target district or conference venue, e.g. 'Downtown Dubai / DWTC'"),
    checkInWindow: z.string().optional(),
    budgetTier: z
      .enum(["budget", "mid_range", "upscale", "luxury"])
      .default("mid_range"),
    stayStyle: z
      .enum(["hotel", "serviced_apartment", "hostel_or_guesthouse", "any"])
      .default("any"),
  }),
  label: {
    start: ({ destination, neighborhoodOrVenue }) =>
      neighborhoodOrVenue
        ? `Search stays near ${neighborhoodOrVenue}, ${destination}`
        : `Search hotels & short stays in ${destination}`,
    complete: (_input, output) => {
      const res = output as { sources?: unknown[] };
      return `Found ${res.sources?.length ?? 0} stay sources`;
    },
  },
  async execute(input) {
    const area = input.neighborhoodOrVenue ? `near ${input.neighborhoodOrVenue} ` : "";
    const style =
      input.stayStyle === "any" ? "hotels serviced apartments" : input.stayStyle.replace("_", " ");
    const tier = input.budgetTier.replace("_", " ");
    const dates = input.checkInWindow ? `${input.checkInWindow} ` : "";

    const query = `best ${tier} ${style} in ${input.destination} ${area}${dates}nightly price per night neighborhood guide 2026`;

    const res = await runExaSearch({
      query,
      objective: `Find real ${tier} hotels and short-stay options in ${input.destination} ${area}with nightly/weekly rates, pros/cons, and transit access.`,
      numResults: 6,
    });

    return {
      destination: input.destination,
      neighborhoodOrVenue: input.neighborhoodOrVenue ?? "citywide",
      budgetTier: input.budgetTier,
      stayStyle: input.stayStyle,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
