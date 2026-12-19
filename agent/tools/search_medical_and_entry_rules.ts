import { defineTool } from "eve/tools";
import { z } from "zod";
import { runExaSearch } from "../lib/live-search";

export default defineTool({
  description:
    "Check mandatory medical tests (e.g. residency fitness screening), required or recommended vaccinations, travel/health insurance mandates, and digital entry/customs forms for a destination.",
  inputSchema: z.object({
    originCountry: z.string().optional(),
    passportCountry: z.string().min(2),
    destination: z.string().min(2),
    stayType: z.enum(["short_visit", "long_term_residency"]).default("short_visit"),
  }),
  label: {
    start: ({ destination, stayType }) =>
      `Check ${destination} medical & entry rules (${stayType === "long_term_residency" ? "residency" : "visit"})`,
  },
  async execute(input) {
    const medicalFocus =
      input.stayType === "long_term_residency"
        ? "residency medical fitness test blood test chest x-ray mandatory health insurance"
        : "travel health insurance yellow fever vaccine entry declaration customs rules";
    const originPart = input.originCountry ? `from ${input.originCountry} ` : "";
    const query = `${input.destination} entry requirements ${originPart}for ${input.passportCountry} ${medicalFocus} 2026`;

    const res = await runExaSearch({
      query,
      objective: `Verify required vaccinations (such as yellow fever from transit/origin), residency medical screening tests, mandatory health insurance, and entry arrival forms for ${input.destination}.`,
      numResults: 5,
    });

    return {
      destination: input.destination,
      originCountry: input.originCountry ?? null,
      passportCountry: input.passportCountry,
      stayType: input.stayType,
      sources: res.sources,
      groundingSummary: res.groundingSummary,
      cached: res.cached,
    };
  },
});
