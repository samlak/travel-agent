import { defineTool } from "eve/tools";
import { z } from "zod";
import { searchTripsAndInfo } from "../../lib/db/queries";
import { TRIP_MODES } from "../../lib/db/schema";

export default defineTool({
  description:
    "Search past trips, saved conversations, destinations, and travel artifacts in local SQLite (FTS5) to recall prior research or compare trips.",
  inputSchema: z.object({
    query: z.string().default(""),
    mode: z.enum(TRIP_MODES).optional(),
    destination: z.string().optional(),
    limit: z.number().int().min(1).max(20).default(8),
  }),
  label: {
    start: ({ query }) =>
      query ? `Search saved trips for "${query}"` : "List recent saved trips",
  },
  async execute(input) {
    const matches = searchTripsAndInfo({
      query: input.query,
      mode: input.mode,
      destination: input.destination,
      limit: input.limit,
    });
    return {
      count: matches.length,
      matches,
    };
  },
});
