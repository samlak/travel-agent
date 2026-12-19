import { defineTool } from "eve/tools";
import { z } from "zod";
import { updateTrip } from "../../lib/db/queries";
import { TRIP_CATEGORIES, TRIP_MODES, TRIP_PURPOSES } from "../../lib/db/schema";
import { resolveOrCreateTrip } from "../lib/trip-context";

export default defineTool({
  description:
    "Create or update the active trip's structured profile (title, destination, passport country, origin, duration, purpose, mode, and budget) in local SQLite.",
  inputSchema: z.object({
    tripId: z.string().optional(),
    title: z.string().max(180).optional(),
    mode: z.enum(TRIP_MODES).optional(),
    category: z.enum(TRIP_CATEGORIES).optional(),
    purpose: z.enum(TRIP_PURPOSES).optional(),
    passportCountry: z.string().optional(),
    originCountry: z.string().optional(),
    destination: z.string().optional(),
    duration: z.string().optional(),
    budget: z
      .object({
        tier: z.string().optional(),
        amount: z.number().optional(),
        currency: z.string().optional(),
        monthlyHousingBudget: z.number().optional(),
        upfrontMoveInCapital: z.number().optional(),
        notes: z.string().optional(),
      })
      .optional(),
    profile: z
      .object({
        travelDates: z.string().optional(),
        partyType: z.string().optional(),
        interests: z.array(z.string()).optional(),
        eventOrVenue: z.string().optional(),
        sponsorshipPath: z.string().optional(),
        commuteTolerance: z.string().optional(),
        accommodationPreference: z.string().optional(),
        notes: z.string().optional(),
      })
      .optional(),
  }),
  label: {
    start: ({ destination, title }) =>
      destination
        ? `Save trip profile for ${destination}`
        : title
          ? `Update trip: ${title}`
          : "Update trip profile",
  },
  async execute(input, ctx) {
    const trip = resolveOrCreateTrip({
      tripId: input.tripId,
      sessionId: ctx.session.id,
      fallbackTitle:
        input.title ??
        (input.destination ? `${input.destination} Plan` : "New Trip Plan"),
    });

    const updated =
      updateTrip(trip.id, {
        sessionId: ctx.session.id,
        title: input.title,
        mode: input.mode,
        category: input.category,
        purpose: input.purpose,
        passportCountry: input.passportCountry,
        originCountry: input.originCountry,
        destination: input.destination,
        duration: input.duration,
        budget: input.budget,
        profile: input.profile,
      }) ?? trip;

    return {
      tripId: updated.id,
      title: updated.title,
      mode: updated.mode,
      category: updated.category,
      purpose: updated.purpose,
      passportCountry: updated.passportCountry,
      originCountry: updated.originCountry,
      destination: updated.destination,
      duration: updated.duration,
    };
  },
});
