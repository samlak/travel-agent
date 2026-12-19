import { defineTool } from "eve/tools";
import { z } from "zod";
import { saveArtifact } from "../../lib/db/queries";
import { ARTIFACT_TYPES } from "../../lib/db/schema";
import { resolveOrCreateTrip } from "../lib/trip-context";

export default defineTool({
  description:
    "Persist a structured, clickable UI artifact card/chart for the trip in local SQLite (`visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`, `relocation_checklist`, `local_guide`). Pass `artifactId` when updating an existing artifact during follow-up refinement.",
  inputSchema: z.object({
    tripId: z.string().optional(),
    artifactId: z
      .string()
      .optional()
      .describe("Optional existing artifact ID to update in-place."),
    type: z.enum(ARTIFACT_TYPES),
    title: z.string().min(2).max(160),
    summary: z
      .string()
      .min(2)
      .max(240)
      .describe("Short subtitle shown on the clickable artifact pill, e.g. '6 monthly rentals · AED 5,200–7,800/mo'"),
    data: z
      .record(z.string(), z.unknown())
      .describe(
        "Structured payload for the UI drawer. Examples: { items: [...] }, { chartSeries: [{ label, amountLocal, amountHome, category }], currency, homeCurrency }, { options: [...] }, { days: [...] }, { steps: [...] }.",
      ),
    sources: z
      .array(
        z.object({
          title: z.string().optional(),
          url: z.string(),
          snippet: z.string().optional(),
        }),
      )
      .default([]),
  }),
  label: {
    start: ({ title }) => `Save artifact: ${title}`,
    complete: ({ type, title }) => `Saved ${type.replace("_", " ")}: ${title}`,
  },
  async execute(input, ctx) {
    const trip = resolveOrCreateTrip({
      tripId: input.tripId,
      sessionId: ctx.session.id,
      fallbackTitle: input.title,
    });

    const row = saveArtifact({
      id: input.artifactId,
      tripId: trip.id,
      type: input.type,
      title: input.title,
      summary: input.summary,
      data: input.data,
      sources: input.sources,
    });

    return {
      artifactId: row.id,
      tripId: row.tripId,
      type: row.type,
      title: row.title,
      summary: row.summary,
      data: input.data,
      sources: input.sources,
      updatedAt: row.updatedAt,
    };
  },
});
