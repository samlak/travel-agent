import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { searchTripsAndInfo } from "@/lib/db/queries";
import { TRIP_MODES, type TripMode } from "@/lib/db/schema";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get("q") ?? "";
  const modeParam = searchParams.get("mode");
  const destination = searchParams.get("destination") ?? undefined;
  const limitRaw = Number(searchParams.get("limit") ?? "25");
  const limit = Number.isFinite(limitRaw) ? limitRaw : 25;

  const mode =
    modeParam && (TRIP_MODES as readonly string[]).includes(modeParam)
      ? (modeParam as TripMode)
      : undefined;

  const results = searchTripsAndInfo({
    query,
    mode,
    destination,
    limit,
  });

  return NextResponse.json({ results });
}
