import { defineTool } from "eve/tools";
import { z } from "zod";
import { fetchExchangeRate } from "../lib/live-search";

export default defineTool({
  description:
    "Get live foreign exchange (FX) conversion rate between any two currencies (e.g., USD to AED, NGN to AED, GBP to EUR) and convert an amount.",
  inputSchema: z.object({
    fromCurrency: z.string().min(3).max(4).describe("ISO code e.g. USD, NGN, GBP, EUR"),
    toCurrency: z.string().min(3).max(4).describe("ISO code e.g. AED, EUR, JPY, SGD"),
    amount: z.number().positive().default(1),
  }),
  label: {
    start: ({ fromCurrency, toCurrency, amount }) =>
      `Convert ${amount.toLocaleString()} ${fromCurrency.toUpperCase()} -> ${toCurrency.toUpperCase()}`,
    complete: (_input, output) => {
      const q = output as { from?: string; rate?: number; to?: string };
      return q.rate ? `1 ${q.from} = ${q.rate} ${q.to}` : "Fetched exchange rate";
    },
  },
  async execute(input) {
    return await fetchExchangeRate({
      from: input.fromCurrency,
      to: input.toCurrency,
      amount: input.amount,
    });
  },
});
