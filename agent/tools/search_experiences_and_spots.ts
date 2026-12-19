import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Find curated vacation spots, cultural landmarks, scenic neighborhoods, day trips, and solo- or group-friendly experiences in a destination.",
  inputSchema: z.object({
    destination: z.string().min(2),
    vibe: z
      .string()
      .optional()
      .describe("e.g. 'solo adventure + beaches', 'history & architecture', 'hidden gems'"),
    partyType: z
      .enum(["solo", "couple", "family", "group", "business"])
      .default("solo"),
  }),
  label: {
    start: ({ destination, partyType }) =>
      `Discover ${partyType} spots & experiences in ${destination}`,
  },
  async execute(input) {
    const vibePart = input.vibe ?? "top landmarks neighborhoods hidden gems day trips";
    const query = `best things to do in ${input.destination} for ${input.partyType} traveler ${vibePart} 2026 guide`;

    const res = await runExaSearch({
      query,
      objective: `Discover high-signal neighborhoods, landmarks, outdoor activities, and solo/group-friendly experiences in ${input.destination}.`,
      numResults: 6,
    });

    return {
      destination: input.destination,
      vibe: input.vibe ?? null,
      partyType: input.partyType,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
