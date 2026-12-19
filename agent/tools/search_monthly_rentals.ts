import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Search real monthly and annual apartment/house rentals for relocation or long stays, comparing neighborhood price ranges, furnished vs unfurnished options, and lease terms.",
  inputSchema: z.object({
    destination: z.string().min(2),
    neighborhoods: z
      .array(z.string())
      .optional()
      .describe("Optional neighborhoods to compare, e.g. ['JVC', 'Business Bay', 'Al Nahda']"),
    unitType: z
      .enum(["studio", "1_bedroom", "2_bedroom", "3_bedroom_or_villa", "shared_room"])
      .default("1_bedroom"),
    furnished: z.enum(["furnished", "unfurnished", "both"]).default("both"),
    maxMonthlyBudgetLocal: z.number().optional(),
    localCurrency: z.string().default("USD"),
  }),
  label: {
    start: ({ destination, unitType }) =>
      `Search ${unitType.replace("_", " ")} monthly rentals in ${destination}`,
    complete: (_input, output) => {
      const res = output as { sources?: unknown[] };
      return `Found ${res.sources?.length ?? 0} rental market sources`;
    },
  },
  async execute(input) {
    const areaPart =
      input.neighborhoods && input.neighborhoods.length > 0
        ? input.neighborhoods.join(" ")
        : "popular expat & affordable neighborhoods";
    const budgetPart = input.maxMonthlyBudgetLocal
      ? `under ${input.maxMonthlyBudgetLocal} ${input.localCurrency} per month`
      : "monthly annual rent prices";
    const furnishedPart =
      input.furnished === "both" ? "furnished unfurnished" : input.furnished;

    const query = `${input.destination} ${input.unitType.replace("_", " ")} apartment rent ${areaPart} ${furnishedPart} ${budgetPart} 2026`;

    const res = await runExaSearch({
      query,
      objective: `Find current monthly and annual rental price ranges, sample apartment listings, payment cheque/deposit norms, and neighborhood comparisons in ${input.destination}.`,
      numResults: 7,
    });

    return {
      destination: input.destination,
      neighborhoods: input.neighborhoods ?? [],
      unitType: input.unitType,
      furnished: input.furnished,
      maxMonthlyBudgetLocal: input.maxMonthlyBudgetLocal ?? null,
      localCurrency: input.localCurrency,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
