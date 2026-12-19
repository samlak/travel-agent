import { defineTool } from "eve/tools";
import { z } from "zod";
import { listTripArtifacts } from "../../lib/db/queries";
import { ARTIFACT_TYPES } from "../../lib/db/schema";
import { resolveOrCreateTrip, safeParseJsonRecord } from "../lib/trip-context";

export default defineTool({
  description:
    "Read the active trip's profile and previously saved artifacts (`visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`, etc.) from local SQLite so follow-up turns can compare or refine them.",
  inputSchema: z.object({
    tripId: z.string().optional(),
    type: z.enum(ARTIFACT_TYPES).optional(),
  }),
  label: {
    start: ({ type }) =>
      type ? `Read saved ${type.replace("_", " ")}` : "Read saved trip artifacts",
  },
  async execute(input, ctx) {
    const trip = resolveOrCreateTrip({
      tripId: input.tripId,
      sessionId: ctx.session.id,
    });

    const rows = listTripArtifacts(trip.id, input.type);
    return {
      trip: {
        id: trip.id,
        title: trip.title,
        mode: trip.mode,
        purpose: trip.purpose,
        passportCountry: trip.passportCountry,
        originCountry: trip.originCountry,
        destination: trip.destination,
        duration: trip.duration,
        budget: safeParseJsonRecord(trip.budgetJson),
        profile: safeParseJsonRecord(trip.profileJson),
      },
      artifacts: rows.map((r) => ({
        artifactId: r.id,
        type: r.type,
        title: r.title,
        summary: r.summary,
        data: safeParseJsonRecord(r.dataJson),
        sources: (() => {
          try {
            return JSON.parse(r.sourcesJson);
          } catch {
            return [];
          }
        })(),
        updatedAt: r.updatedAt,
      })),
    };
  },
});
