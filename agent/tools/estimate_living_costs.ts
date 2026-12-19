import { defineTool } from "eve/tools";
import { z } from "zod";
import { fetchExchangeRate, runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Research and estimate ongoing living costs (groceries, dining, public transit/ride-hailing, utilities, mobile SIM/data, and lifestyle buffer) for a destination in both local and home currency.",
  inputSchema: z.object({
    destination: z.string().min(2),
    localCurrency: z.string().min(3).max(4).default("USD"),
    homeCurrency: z.string().min(3).max(4).default("USD"),
    lifestyleTier: z
      .enum(["frugal", "balanced", "comfortable", "premium"])
      .default("balanced"),
    days: z
      .number()
      .int()
      .min(1)
      .max(365)
      .default(30)
      .describe("Number of days for the estimate (e.g. 7 for a week, 30 for monthly burn rate)."),
    housingCostLocal: z
      .number()
      .min(0)
      .optional()
      .describe("Optional monthly rent or stay total to include in the chart."),
  }),
  label: {
    start: ({ destination, days }) =>
      `Estimate ${days}-day living costs in ${destination}`,
  },
  async execute(input) {
    const search = await runExaSearch({
      query: `${input.destination} cost of living 2026 groceries dining metro transit mobile plan utilities monthly budget`,
      objective: `Gather current 2026 everyday prices for groceries, casual and mid-range dining, public transport, utilities, and mobile plans in ${input.destination}.`,
      numResults: 4,
    });

    let fxRate = 1;
    try {
      const quote = await fetchExchangeRate({
        from: input.localCurrency,
        to: input.homeCurrency,
        amount: 1,
      });
      fxRate = quote.rate;
    } catch {
      fxRate = 1;
    }

    return {
      destination: input.destination,
      localCurrency: input.localCurrency.toUpperCase(),
      homeCurrency: input.homeCurrency.toUpperCase(),
      fxRate,
      days: input.days,
      lifestyleTier: input.lifestyleTier,
      housingCostLocal: input.housingCostLocal ?? null,
      sources: search.sources,
      groundingSummary: search.groundingSummary,
      cached: search.cached,
    };
  },
});
