import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Research newcomer banking, digital fintech accounts, SIM/eSIM mobile plans, national/residency ID steps, and essential arrival setup for a destination.",
  inputSchema: z.object({
    destination: z.string().min(2),
    stayType: z
      .enum(["short_visit", "relocation"])
      .default("relocation"),
    passportCountry: z.string().optional(),
  }),
  label: {
    start: ({ destination, stayType }) =>
      stayType === "relocation"
        ? `Research banking, SIM & newcomer setup in ${destination}`
        : `Check SIM, payments & arrival setup for ${destination}`,
  },
  async execute(input) {
    const focus =
      input.stayType === "relocation"
        ? "expat bank account opening requirements digital banks SIM card residency ID utility setup"
        : "best tourist eSIM prepaid SIM card contactless payments cash ATM rules";

    const query = `${input.destination} ${focus} 2026`;
    const res = await runExaSearch({
      query,
      objective: `Find up-to-date rules for opening bank/fintech accounts, getting mobile SIM/eSIM, and essential newcomer setup steps in ${input.destination}.`,
      numResults: 5,
    });

    return {
      destination: input.destination,
      stayType: input.stayType,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
