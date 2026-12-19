import { NextResponse } from "next/server";
import { z } from "zod";
import { createTrip, listSidebarTrips } from "@/lib/db/queries";
import { TRIP_CATEGORIES, TRIP_MODES, TRIP_PURPOSES } from "@/lib/db/schema";

const createTripSchema = z.object({
  id: z.string().min(1).optional(),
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
});

export async function GET() {
  const items = listSidebarTrips(80);
  return NextResponse.json({ trips: items });
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = createTripSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid trip payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const trip = createTrip(parsed.data);
  return NextResponse.json({ trip }, { status: 201 });
}
