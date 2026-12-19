import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getDb, getSqlite } from "./index";
import {
  messages,
  searchCache,
  travelArtifacts,
  trips,
  type ArtifactType,
  type MessageRow,
  type TravelArtifactRow,
  type TripCategory,
  type TripMode,
  type TripPurpose,
  type TripRow,
} from "./schema";

export type TripBudget = {
  tier?: string;
  amount?: number;
  currency?: string;
  monthlyHousingBudget?: number;
  upfrontMoveInCapital?: number;
  notes?: string;
};

export type TripProfileMeta = {
  travelDates?: string;
  partyType?: string;
  interests?: string[];
  eventOrVenue?: string;
  sponsorshipPath?: string;
  commuteTolerance?: string;
  accommodationPreference?: string;
  notes?: string;
};

export type SidebarTripItem = {
  id: string;
  sessionId: string | null;
  title: string;
  mode: TripMode;
  category: TripCategory;
  purpose: TripPurpose | null;
  destination: string | null;
  passportCountry: string | null;
  originCountry: string | null;
  duration: string | null;
  artifactCount: number;
  updatedAt: number;
  createdAt: number;
};

export type SearchMatchItem = {
  tripId: string;
  sessionId: string | null;
  title: string;
  destination: string | null;
  mode: TripMode;
  category: TripCategory;
  matchedType: "trip" | "message" | "artifact";
  matchedId: string;
  matchedTitle: string;
  snippet: string;
  updatedAt: number;
  artifactCount: number;
};

export type UpsertTripInput = {
  id?: string;
  sessionId?: string | null;
  title?: string;
  mode?: TripMode;
  category?: TripCategory;
  purpose?: TripPurpose | null;
  passportCountry?: string | null;
  originCountry?: string | null;
  destination?: string | null;
  duration?: string | null;
  budget?: TripBudget | null;
  profile?: TripProfileMeta | null;
  eveSession?: unknown;
};

export type SyncMessageInput = {
  id: string;
  role: "user" | "assistant";
  text: string;
  parts: unknown[];
  steps?: unknown;
  quickReplies?: unknown;
  followUps?: unknown;
  createdAt?: number;
};

export type SaveArtifactInput = {
  id?: string;
  tripId: string;
  type: ArtifactType;
  title: string;
  summary: string;
  data: Record<string, unknown>;
  sources?: Array<{ title?: string; url: string; snippet?: string }>;
};

const MODE_TO_CATEGORY: Record<TripMode, TripCategory> = {
  full_plan: "trip_plans",
  visa_permits: "visa_entry",
  housing: "housing_stays",
  lifestyle_events: "events_lifestyle",
  cost_fx: "trip_plans",
  relocation: "relocation",
};

export function categoryForModeOrPurpose(
  mode?: TripMode | null,
  purpose?: TripPurpose | null,
): TripCategory {
  if (purpose === "relocation") return "relocation";
  if (mode && MODE_TO_CATEGORY[mode]) return MODE_TO_CATEGORY[mode];
  return "trip_plans";
}

function safeJsonParse<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function upsertFtsEntry(params: {
  tripId: string;
  itemType: "trip" | "message" | "artifact";
  itemId: string;
  title: string;
  destination: string;
  body: string;
}) {
  const sqlite = getSqlite();
  sqlite
    .prepare(
      "DELETE FROM trip_search_fts WHERE trip_id = ? AND item_type = ? AND item_id = ?",
    )
    .run(params.tripId, params.itemType, params.itemId);

  sqlite
    .prepare(
      `INSERT INTO trip_search_fts (trip_id, item_type, item_id, title, destination, body)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.tripId,
      params.itemType,
      params.itemId,
      params.title,
      params.destination,
      params.body,
    );
}

function buildTripFtsBody(trip: TripRow): string {
  const parts = [
    trip.mode,
    trip.purpose,
    trip.passportCountry ? `passport ${trip.passportCountry}` : null,
    trip.originCountry ? `from ${trip.originCountry}` : null,
    trip.destination ? `to ${trip.destination}` : null,
    trip.duration,
    trip.budgetJson,
    trip.profileJson,
  ].filter(Boolean);
  return parts.join(" ");
}

export function createTrip(input: UpsertTripInput): TripRow {
  const db = getDb();
  const now = Date.now();
  const id = input.id ?? crypto.randomUUID();
  const mode = input.mode ?? "full_plan";
  const purpose = input.purpose ?? null;
  const category = input.category ?? categoryForModeOrPurpose(mode, purpose);

  const row: typeof trips.$inferInsert = {
    id,
    sessionId: input.sessionId ?? null,
    title: input.title?.trim() || "New Trip Plan",
    mode,
    category,
    purpose,
    passportCountry: input.passportCountry ?? null,
    originCountry: input.originCountry ?? null,
    destination: input.destination ?? null,
    duration: input.duration ?? null,
    budgetJson: input.budget ? JSON.stringify(input.budget) : null,
    profileJson: input.profile ? JSON.stringify(input.profile) : null,
    eveSessionJson:
      input.eveSession !== undefined ? JSON.stringify(input.eveSession) : null,
    createdAt: now,
    updatedAt: now,
  };

  db.insert(trips).values(row).run();
  const created = db.select().from(trips).where(eq(trips.id, id)).get()!;
  upsertFtsEntry({
    tripId: created.id,
    itemType: "trip",
    itemId: created.id,
    title: created.title,
    destination: created.destination ?? "",
    body: buildTripFtsBody(created),
  });
  return created;
}

export function getTripById(tripId: string): TripRow | undefined {
  return getDb().select().from(trips).where(eq(trips.id, tripId)).get();
}

export function getTripBySessionId(sessionId: string): TripRow | undefined {
  return getDb()
    .select()
    .from(trips)
    .where(eq(trips.sessionId, sessionId))
    .get();
}

export function updateTrip(
  tripId: string,
  patch: UpsertTripInput,
): TripRow | undefined {
  const db = getDb();
  const existing = getTripById(tripId);
  if (!existing) return undefined;

  const existingBudget = safeJsonParse<TripBudget>(existing.budgetJson) ?? {};
  const existingProfile =
    safeJsonParse<TripProfileMeta>(existing.profileJson) ?? {};

  const nextMode = patch.mode ?? existing.mode;
  const nextPurpose =
    patch.purpose !== undefined ? patch.purpose : existing.purpose;
  const nextCategory =
    patch.category ??
    (patch.purpose !== undefined || patch.mode !== undefined
      ? categoryForModeOrPurpose(nextMode, nextPurpose)
      : existing.category);

  const mergedBudget =
    patch.budget !== undefined
      ? patch.budget === null
        ? null
        : JSON.stringify({ ...existingBudget, ...patch.budget })
      : existing.budgetJson;

  const mergedProfile =
    patch.profile !== undefined
      ? patch.profile === null
        ? null
        : JSON.stringify({ ...existingProfile, ...patch.profile })
      : existing.profileJson;

  const now = Date.now();
  db.update(trips)
    .set({
      sessionId:
        patch.sessionId !== undefined ? patch.sessionId : existing.sessionId,
      title:
        patch.title !== undefined && patch.title.trim().length > 0
          ? patch.title.trim()
          : existing.title,
      mode: nextMode,
      category: nextCategory,
      purpose: nextPurpose,
      passportCountry:
        patch.passportCountry !== undefined
          ? patch.passportCountry
          : existing.passportCountry,
      originCountry:
        patch.originCountry !== undefined
          ? patch.originCountry
          : existing.originCountry,
      destination:
        patch.destination !== undefined
          ? patch.destination
          : existing.destination,
      duration:
        patch.duration !== undefined ? patch.duration : existing.duration,
      budgetJson: mergedBudget,
      profileJson: mergedProfile,
      eveSessionJson:
        patch.eveSession !== undefined
          ? JSON.stringify(patch.eveSession)
          : existing.eveSessionJson,
      updatedAt: now,
    })
    .where(eq(trips.id, tripId))
    .run();

  const updated = getTripById(tripId)!;
  upsertFtsEntry({
    tripId: updated.id,
    itemType: "trip",
    itemId: updated.id,
    title: updated.title,
    destination: updated.destination ?? "",
    body: buildTripFtsBody(updated),
  });
  return updated;
}

export function deleteTrip(tripId: string): boolean {
  const sqlite = getSqlite();
  sqlite.prepare("DELETE FROM trip_search_fts WHERE trip_id = ?").run(tripId);
  const res = sqlite.prepare("DELETE FROM trips WHERE id = ?").run(tripId);
  return res.changes > 0;
}

export function listSidebarTrips(limit = 60): SidebarTripItem[] {
  const sqlite = getSqlite();
  const rows = sqlite
    .prepare(
      `SELECT
        t.id,
        t.session_id AS sessionId,
        t.title,
        t.mode,
        t.category,
        t.purpose,
        t.destination,
        t.passport_country AS passportCountry,
        t.origin_country AS originCountry,
        t.duration,
        t.updated_at AS updatedAt,
        t.created_at AS createdAt,
        (SELECT COUNT(*) FROM travel_artifacts a WHERE a.trip_id = t.id) AS artifactCount
      FROM trips t
      ORDER BY t.updated_at DESC
      LIMIT ?`,
    )
    .all(limit) as SidebarTripItem[];

  return rows;
}

export function syncTripMessages(
  tripId: string,
  incoming: SyncMessageInput[],
): MessageRow[] {
  const db = getDb();
  const sqlite = getSqlite();
  const trip = getTripById(tripId);
  if (!trip) {
    throw new Error(`Trip ${tripId} not found`);
  }

  const upsertStmt = sqlite.prepare(`
    INSERT INTO messages (id, trip_id, role, text, parts_json, steps_json, quick_replies_json, follow_ups_json, created_at)
    VALUES (@id, @tripId, @role, @text, @partsJson, @stepsJson, @quickRepliesJson, @followUpsJson, @createdAt)
    ON CONFLICT(id) DO UPDATE SET
      text = excluded.text,
      parts_json = excluded.parts_json,
      steps_json = excluded.steps_json,
      quick_replies_json = excluded.quick_replies_json,
      follow_ups_json = excluded.follow_ups_json
  `);

  const tx = sqlite.transaction((items: SyncMessageInput[]) => {
    const baseTime = Date.now();
    for (let i = 0; i < items.length; i += 1) {
      const m = items[i];
      upsertStmt.run({
        id: m.id,
        tripId,
        role: m.role,
        text: m.text,
        partsJson: JSON.stringify(m.parts ?? []),
        stepsJson: m.steps !== undefined ? JSON.stringify(m.steps) : null,
        quickRepliesJson:
          m.quickReplies !== undefined ? JSON.stringify(m.quickReplies) : null,
        followUpsJson:
          m.followUps !== undefined ? JSON.stringify(m.followUps) : null,
        createdAt: m.createdAt ?? baseTime + i,
      });

      if (m.text.trim().length > 0) {
        upsertFtsEntry({
          tripId,
          itemType: "message",
          itemId: m.id,
          title: trip.title,
          destination: trip.destination ?? "",
          body: m.text,
        });
      }
    }
    sqlite
      .prepare("UPDATE trips SET updated_at = ? WHERE id = ?")
      .run(Date.now(), tripId);
  });

  tx(incoming);
  return db
    .select()
    .from(messages)
    .where(eq(messages.tripId, tripId))
    .orderBy(messages.createdAt)
    .all();
}

export function getTripMessages(tripId: string): MessageRow[] {
  return getDb()
    .select()
    .from(messages)
    .where(eq(messages.tripId, tripId))
    .orderBy(messages.createdAt)
    .all();
}

export function saveArtifact(input: SaveArtifactInput): TravelArtifactRow {
  const db = getDb();
  const trip = getTripById(input.tripId);
  if (!trip) {
    throw new Error(`Trip ${input.tripId} not found`);
  }

  const now = Date.now();
  const id = input.id ?? crypto.randomUUID();
  const existing = db
    .select()
    .from(travelArtifacts)
    .where(eq(travelArtifacts.id, id))
    .get();

  const dataJson = JSON.stringify(input.data);
  const sourcesJson = JSON.stringify(input.sources ?? []);

  if (existing) {
    db.update(travelArtifacts)
      .set({
        type: input.type,
        title: input.title,
        summary: input.summary,
        dataJson,
        sourcesJson,
        updatedAt: now,
      })
      .where(eq(travelArtifacts.id, id))
      .run();
  } else {
    db.insert(travelArtifacts)
      .values({
        id,
        tripId: input.tripId,
        type: input.type,
        title: input.title,
        summary: input.summary,
        dataJson,
        sourcesJson,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  }

  getSqlite()
    .prepare("UPDATE trips SET updated_at = ? WHERE id = ?")
    .run(now, input.tripId);

  upsertFtsEntry({
    tripId: input.tripId,
    itemType: "artifact",
    itemId: id,
    title: input.title,
    destination: trip.destination ?? "",
    body: `${input.type} ${input.summary} ${dataJson}`,
  });

  return db
    .select()
    .from(travelArtifacts)
    .where(eq(travelArtifacts.id, id))
    .get()!;
}

export function listTripArtifacts(
  tripId: string,
  type?: ArtifactType,
): TravelArtifactRow[] {
  const rows = getDb()
    .select()
    .from(travelArtifacts)
    .where(eq(travelArtifacts.tripId, tripId))
    .orderBy(desc(travelArtifacts.updatedAt))
    .all();

  return type ? rows.filter((r) => r.type === type) : rows;
}

function toFtsPrefixQuery(raw: string): string {
  const tokens = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .slice(0, 8);
  if (tokens.length === 0) return "";
  return tokens.map((t) => `"${t.replace(/"/g, "")}"*`).join(" AND ");
}

export function searchTripsAndInfo(params: {
  query?: string;
  mode?: TripMode;
  destination?: string;
  limit?: number;
}): SearchMatchItem[] {
  const sqlite = getSqlite();
  const limit = Math.min(Math.max(params.limit ?? 25, 1), 60);
  const q = params.query?.trim() ?? "";

  if (!q) {
    const filterClauses: string[] = [];
    const bindValues: unknown[] = [];

    if (params.mode) {
      filterClauses.push("t.mode = ?");
      bindValues.push(params.mode);
    }
    if (params.destination) {
      filterClauses.push("LOWER(t.destination) LIKE ?");
      bindValues.push(`%${params.destination.toLowerCase()}%`);
    }

    const where =
      filterClauses.length > 0 ? `WHERE ${filterClauses.join(" AND ")}` : "";

    return sqlite
      .prepare(
        `SELECT
          t.id AS tripId,
          t.session_id AS sessionId,
          t.title,
          t.destination,
          t.mode,
          t.category,
          'trip' AS matchedType,
          t.id AS matchedId,
          t.title AS matchedTitle,
          COALESCE(
            (SELECT a.summary FROM travel_artifacts a WHERE a.trip_id = t.id ORDER BY a.updated_at DESC LIMIT 1),
            (SELECT substr(m.text, 1, 140) FROM messages m WHERE m.trip_id = t.id ORDER BY m.created_at DESC LIMIT 1),
            COALESCE(t.destination, 'New trip plan')
          ) AS snippet,
          t.updated_at AS updatedAt,
          (SELECT COUNT(*) FROM travel_artifacts a WHERE a.trip_id = t.id) AS artifactCount
        FROM trips t
        ${where}
        ORDER BY t.updated_at DESC
        LIMIT ?`,
      )
      .all(...bindValues, limit) as SearchMatchItem[];
  }

  const ftsQuery = toFtsPrefixQuery(q);
  if (ftsQuery) {
    try {
      const filterClauses = ["trip_search_fts MATCH ?"];
      const bindValues: unknown[] = [ftsQuery];
      if (params.mode) {
        filterClauses.push("t.mode = ?");
        bindValues.push(params.mode);
      }
      if (params.destination) {
        filterClauses.push("LOWER(t.destination) LIKE ?");
        bindValues.push(`%${params.destination.toLowerCase()}%`);
      }

      const ftsRows = sqlite
        .prepare(
          `SELECT
            t.id AS tripId,
            t.session_id AS sessionId,
            t.title,
            t.destination,
            t.mode,
            t.category,
            f.item_type AS matchedType,
            f.item_id AS matchedId,
            f.title AS matchedTitle,
            snippet(trip_search_fts, 5, '', '', '…', 20) AS snippet,
            t.updated_at AS updatedAt,
            (SELECT COUNT(*) FROM travel_artifacts a WHERE a.trip_id = t.id) AS artifactCount
          FROM trip_search_fts f
          JOIN trips t ON t.id = f.trip_id
          WHERE ${filterClauses.join(" AND ")}
          ORDER BY bm25(trip_search_fts, 2.0, 2.0, 1.0), t.updated_at DESC
          LIMIT ?`,
        )
        .all(...bindValues, limit) as SearchMatchItem[];

      if (ftsRows.length > 0) {
        return ftsRows;
      }
    } catch {
      // Fall back to LIKE query if FTS syntax cannot parse unusual user input
    }
  }

  const likeTerm = `%${q.toLowerCase()}%`;
  return sqlite
    .prepare(
      `SELECT
        t.id AS tripId,
        t.session_id AS sessionId,
        t.title,
        t.destination,
        t.mode,
        t.category,
        'trip' AS matchedType,
        t.id AS matchedId,
        t.title AS matchedTitle,
        COALESCE(t.destination, t.title) AS snippet,
        t.updated_at AS updatedAt,
        (SELECT COUNT(*) FROM travel_artifacts a WHERE a.trip_id = t.id) AS artifactCount
      FROM trips t
      WHERE LOWER(t.title) LIKE ? OR LOWER(COALESCE(t.destination, '')) LIKE ?
      ORDER BY t.updated_at DESC
      LIMIT ?`,
    )
    .all(likeTerm, likeTerm, limit) as SearchMatchItem[];
}

export function getCachedSearch<T>(cacheKey: string): T | null {
  const row = getDb()
    .select()
    .from(searchCache)
    .where(eq(searchCache.cacheKey, cacheKey))
    .get();
  if (!row) return null;
  if (row.expiresAt < Date.now()) {
    getDb()
      .delete(searchCache)
      .where(eq(searchCache.cacheKey, cacheKey))
      .run();
    return null;
  }
  return safeJsonParse<T>(row.resultsJson);
}

export function setCachedSearch(
  cacheKey: string,
  provider: string,
  results: unknown,
  ttlMs = 1000 * 60 * 30,
) {
  const db = getDb();
  const expiresAt = Date.now() + ttlMs;
  const resultsJson = JSON.stringify(results);
  db.insert(searchCache)
    .values({ cacheKey, provider, resultsJson, expiresAt })
    .onConflictDoUpdate({
      target: searchCache.cacheKey,
      set: { provider, resultsJson, expiresAt },
    })
    .run();
}
