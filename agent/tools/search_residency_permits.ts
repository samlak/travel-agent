import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Research long-term residency permits, work/freelance/remote-work/golden visas, sponsorship paths, minimum income or capital criteria, renewals, and dependent rules for relocation.",
  inputSchema: z.object({
    passportCountry: z.string().min(2),
    destination: z.string().min(2),
    sponsorshipPath: z
      .string()
      .optional()
      .describe(
        "e.g. 'remote work', 'freelance', 'employment sponsorship', 'company formation', 'golden visa'",
      ),
    includeDependents: z.boolean().default(false),
  }),
  label: {
    start: ({ destination, sponsorshipPath }) =>
      sponsorshipPath
        ? `Research ${destination} ${sponsorshipPath} residency`
        : `Research ${destination} residency permits`,
    complete: (_input, output) => {
      const res = output as { sources?: unknown[] };
      return `Checked ${res.sources?.length ?? 0} residency sources`;
    },
  },
  async execute(input) {
    const pathTerm = input.sponsorshipPath ?? "work freelance remote work golden visa";
    const depTerm = input.includeDependents ? "dependent family sponsorship " : "";
    const query = `${input.destination} long term residence visa permit ${pathTerm} ${depTerm}eligibility cost renewal requirements ${input.passportCountry} 2026`;

    const res = await runExaSearch({
      query,
      objective: `Find official residency permit pathways, income thresholds, visa sponsorship fees, renewal cycles, and dependent rules in ${input.destination}.`,
      numResults: 6,
    });

    return {
      passportCountry: input.passportCountry,
      destination: input.destination,
      sponsorshipPath: input.sponsorshipPath ?? "all major paths",
      includeDependents: input.includeDependents,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
