import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const TRIP_MODES = [
  "full_plan",
  "visa_permits",
  "housing",
  "lifestyle_events",
  "cost_fx",
  "relocation",
] as const;
export type TripMode = (typeof TRIP_MODES)[number];

export const TRIP_CATEGORIES = [
  "visa_entry",
  "housing_stays",
  "events_lifestyle",
  "relocation",
  "trip_plans",
] as const;
export type TripCategory = (typeof TRIP_CATEGORIES)[number];

export const TRIP_PURPOSES = [
  "leisure",
  "business_conference",
  "relocation",
] as const;
export type TripPurpose = (typeof TRIP_PURPOSES)[number];

export const ARTIFACT_TYPES = [
  "visa_pack",
  "housing_samples",
  "budget_chart",
  "events_itinerary",
  "relocation_checklist",
  "local_guide",
] as const;
export type ArtifactType = (typeof ARTIFACT_TYPES)[number];

export const trips = sqliteTable("trips", {
  id: text("id").primaryKey(),
  sessionId: text("session_id"),
  title: text("title").notNull(),
  mode: text("mode").$type<TripMode>().notNull().default("full_plan"),
  category: text("category")
    .$type<TripCategory>()
    .notNull()
    .default("trip_plans"),
  purpose: text("purpose").$type<TripPurpose | null>(),
  passportCountry: text("passport_country"),
  originCountry: text("origin_country"),
  destination: text("destination"),
  duration: text("duration"),
  budgetJson: text("budget_json"),
  profileJson: text("profile_json"),
  eveSessionJson: text("eve_session_json"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
  updatedAt: integer("updated_at")
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
});

export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id, { onDelete: "cascade" }),
  role: text("role").$type<"user" | "assistant">().notNull(),
  text: text("text").notNull().default(""),
  partsJson: text("parts_json").notNull(),
  stepsJson: text("steps_json"),
  quickRepliesJson: text("quick_replies_json"),
  followUpsJson: text("follow_ups_json"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
});

export const travelArtifacts = sqliteTable("travel_artifacts", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id, { onDelete: "cascade" }),
  type: text("type").$type<ArtifactType>().notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  dataJson: text("data_json").notNull(),
  sourcesJson: text("sources_json").notNull().default("[]"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
  updatedAt: integer("updated_at")
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
});

export const searchCache = sqliteTable("search_cache", {
  cacheKey: text("cache_key").primaryKey(),
  provider: text("provider").notNull(),
  resultsJson: text("results_json").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export type TripRow = typeof trips.$inferSelect;
export type NewTripRow = typeof trips.$inferInsert;
export type MessageRow = typeof messages.$inferSelect;
export type TravelArtifactRow = typeof travelArtifacts.$inferSelect;
