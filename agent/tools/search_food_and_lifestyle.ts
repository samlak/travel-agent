import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Research local food culture, dietary options (halal, vegan, allergies), cafes/coworking spaces, gyms, safety norms, and cultural etiquette.",
  inputSchema: z.object({
    destination: z.string().min(2),
    dietaryNeeds: z.string().optional(),
    includeCoworkingAndGyms: z.boolean().default(true),
  }),
  label: {
    start: ({ destination }) =>
      `Research food, coworking & lifestyle in ${destination}`,
  },
  async execute(input) {
    const diet = input.dietaryNeeds ? `${input.dietaryNeeds} restaurants ` : "";
    const work = input.includeCoworkingAndGyms ? "best coworking cafes gyms " : "";
    const query = `${input.destination} local food neighborhoods ${diet}${work}cultural etiquette tips 2026`;

    const res = await runExaSearch({
      query,
      objective: `Find authentic local dining spots, dietary options, coworking cafes, gyms, and practical cultural etiquette in ${input.destination}.`,
      numResults: 5,
    });

    return {
      destination: input.destination,
      dietaryNeeds: input.dietaryNeeds ?? null,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
