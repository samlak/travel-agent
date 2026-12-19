import {
  createTrip,
  getTripById,
  getTripBySessionId,
  updateTrip,
} from "../../lib/db/queries";
import type { TripRow } from "../../lib/db/schema";

export function resolveOrCreateTrip(params: {
  tripId?: string | null;
  sessionId?: string | null;
  fallbackTitle?: string;
}): TripRow {
  if (params.tripId) {
    const byId = getTripById(params.tripId);
    if (byId) {
      if (params.sessionId && !byId.sessionId) {
        return updateTrip(byId.id, { sessionId: params.sessionId }) ?? byId;
      }
      return byId;
    }
  }

  if (params.sessionId) {
    const bySession = getTripBySessionId(params.sessionId);
    if (bySession) {
      return bySession;
    }
  }

  return createTrip({
    id: params.tripId || undefined,
    sessionId: params.sessionId ?? null,
    title: params.fallbackTitle ?? "New Trip Plan",
  });
}

export function safeParseJsonRecord(
  raw: string | null | undefined,
): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
