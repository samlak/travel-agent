import { notFound } from "next/navigation";
import {
  getTripById,
  getTripMessages,
  listSidebarTrips,
  listTripArtifacts,
} from "@/lib/db/queries";
import { TravelWorkspace } from "@/components/kiro/travel-workspace";
import type { TravelArtifactDTO, TripDetailDTO } from "@/components/kiro/types";

export const dynamic = "force-dynamic";

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default async function TripSessionPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const trip = getTripById(tripId);
  if (!trip) {
    notFound();
  }

  const initialTrips = listSidebarTrips(80);
  const rawMessages = getTripMessages(tripId);
  const rawArtifacts = listTripArtifacts(tripId);

  const activeTrip: TripDetailDTO = {
    id: trip.id,
    sessionId: trip.sessionId,
    title: trip.title,
    mode: trip.mode,
    category: trip.category,
    purpose: trip.purpose,
    passportCountry: trip.passportCountry,
    originCountry: trip.originCountry,
    destination: trip.destination,
    duration: trip.duration,
    budget: safeParse(trip.budgetJson, null),
    profile: safeParse(trip.profileJson, null),
    eveSession: safeParse(trip.eveSessionJson, null),
    createdAt: trip.createdAt,
    updatedAt: trip.updatedAt,
  };

  const artifacts: TravelArtifactDTO[] = rawArtifacts.map((a) => ({
    id: a.id,
    tripId: a.tripId,
    type: a.type,
    title: a.title,
    summary: a.summary,
    data: safeParse(a.dataJson, {}),
    sources: safeParse(a.sourcesJson, []),
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }));

  const messages = rawMessages.map((m) => ({
    id: m.id,
    role: m.role,
    text: m.text,
    createdAt: m.createdAt,
  }));

  return (
    <TravelWorkspace
      initialTrips={initialTrips}
      initialActiveTrip={activeTrip}
      initialArtifacts={artifacts}
      initialMessages={messages}
    />
  );
}
