import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteTrip,
  getTripById,
  getTripMessages,
  listTripArtifacts,
  syncTripMessages,
  updateTrip,
} from "@/lib/db/queries";
import { TRIP_CATEGORIES, TRIP_MODES, TRIP_PURPOSES } from "@/lib/db/schema";

const syncMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  parts: z.array(z.unknown()),
  steps: z.unknown().optional(),
  quickReplies: z.unknown().optional(),
  followUps: z.unknown().optional(),
  createdAt: z.number().optional(),
});

const patchTripSchema = z.object({
  sessionId: z.string().min(1).nullable().optional(),
  title: z.string().max(200).optional(),
  mode: z.enum(TRIP_MODES).optional(),
  category: z.enum(TRIP_CATEGORIES).optional(),
  purpose: z.enum(TRIP_PURPOSES).nullable().optional(),
  passportCountry: z.string().nullable().optional(),
  originCountry: z.string().nullable().optional(),
  destination: z.string().nullable().optional(),
  duration: z.string().nullable().optional(),
  budget: z.record(z.string(), z.unknown()).nullable().optional(),
  profile: z.record(z.string(), z.unknown()).nullable().optional(),
  eveSession: z.unknown().optional(),
  messages: z.array(syncMessageSchema).optional(),
});

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ tripId: string }> },
) {
  const { tripId } = await ctx.params;
  const trip = getTripById(tripId);
  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  const tripMessages = getTripMessages(tripId);
  const artifacts = listTripArtifacts(tripId);

  return NextResponse.json({
    trip,
    messages: tripMessages,
    artifacts,
  });
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ tripId: string }> },
) {
  const { tripId } = await ctx.params;
  const existing = getTripById(tripId);
  if (!existing) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchTripSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { messages: incomingMessages, ...tripPatch } = parsed.data;
  const updated = updateTrip(tripId, tripPatch);
  if (incomingMessages && incomingMessages.length > 0) {
    syncTripMessages(tripId, incomingMessages);
  }

  return NextResponse.json({
    trip: updated,
    artifacts: listTripArtifacts(tripId),
  });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ tripId: string }> },
) {
  const { tripId } = await ctx.params;
  const deleted = deleteTrip(tripId);
  if (!deleted) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
