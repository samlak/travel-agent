import type {
  ArtifactType,
  TripCategory,
  TripMode,
  TripPurpose,
} from "@/lib/db/schema";
import type {
  SearchMatchItem,
  SidebarTripItem,
} from "@/lib/db/queries";

export type { ArtifactType, SearchMatchItem, SidebarTripItem, TripCategory, TripMode, TripPurpose };

export type ModeOption = {
  id: TripMode;
  label: string;
  placeholder: string;
};

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: "full_plan",
    label: "Full Plan",
    placeholder: "Where are you traveling or moving, and what's the goal?",
  },
  {
    id: "visa_permits",
    label: "Visa & Permits",
    placeholder: "Check visa options, residency permits, fees & medical rules...",
  },
  {
    id: "housing",
    label: "Housing",
    placeholder: "Search hotels, short stays, or monthly neighborhood rentals...",
  },
  {
    id: "lifestyle_events",
    label: "Lifestyle & Events",
    placeholder: "Discover local events, food spots, coworking, and transit...",
  },
  {
    id: "cost_fx",
    label: "Cost & FX",
    placeholder: "Estimate living burn rate, move-in capital & currency FX...",
  },
  {
    id: "relocation",
    label: "Relocation",
    placeholder: "Plan a full move: permits, monthly rent, deposits & banking...",
  },
];

export const CATEGORY_LABELS: Array<{ id: TripCategory; label: string }> = [
  { id: "visa_entry", label: "Visa & Entry" },
  { id: "housing_stays", label: "Housing & Stays" },
  { id: "events_lifestyle", label: "Events & Lifestyle" },
  { id: "relocation", label: "Relocation" },
  { id: "trip_plans", label: "Trip Plans" },
];

export type StarterPrompt = {
  mode: TripMode;
  prefix: string;
  highlight: string;
  suffix?: string;
  prompt: string;
};

export const STARTER_PROMPTS: StarterPrompt[] = [
  {
    mode: "full_plan",
    prefix: "Plan a 7-day solo trip to ",
    highlight: "Dubai in December — visa, hotels, events & budget",
    prompt:
      "I want to plan a 7-day solo trip to Dubai in December. Walk me through visa options, hotels, local events, and budget.",
  },
  {
    mode: "relocation",
    prefix: "Relocate from Lagos to ",
    highlight: "Dubai — permits, medicals, monthly rent & move-in capital",
    prompt:
      "I want to relocate to Dubai from Lagos. Help me step-by-step with entry visas, residency permits, medical tests, monthly apartment rentals, and total move-in capital.",
  },
  {
    mode: "visa_permits",
    prefix: "Attend ",
    highlight: "GITEX in Dubai — business visa, DWTC hotels & metro",
    prompt:
      "I am attending a tech conference in Dubai near DWTC for 5 days. Check business visa rules, nearby hotels, and airport transit.",
  },
  {
    mode: "cost_fx",
    prefix: "Compare monthly living costs in ",
    highlight: "Lisbon vs Dubai — rent, food, transport & FX rates",
    prompt:
      "Compare the monthly cost of living in Lisbon and Dubai for a single professional. Include rent, food, transport, coworking, and current FX rates from USD.",
  },
  {
    mode: "full_plan",
    prefix: "Weekend escape to ",
    highlight: "Istanbul — neighborhoods, food trails & local transport",
    prompt:
      "Plan a 3-day weekend trip to Istanbul. I want to explore the best neighborhoods, local food, historic sites, and practical transport tips.",
  },
];

export type TravelArtifactDTO = {
  id: string;
  tripId: string;
  type: ArtifactType;
  title: string;
  summary: string;
  data: Record<string, unknown>;
  sources: Array<{ title?: string; url: string; snippet?: string }>;
  createdAt: number;
  updatedAt: number;
};

export type TravelerQuestionBlock = {
  kind: "traveler_questions";
  intent: string;
  headline: string;
  questions: Array<{
    id: string;
    question: string;
    chips: string[];
    allowCustom?: boolean;
  }>;
};

export type TripDetailDTO = {
  id: string;
  sessionId: string | null;
  title: string;
  mode: TripMode;
  category: TripCategory;
  purpose: TripPurpose | null;
  passportCountry: string | null;
  originCountry: string | null;
  destination: string | null;
  duration: string | null;
  budget: Record<string, unknown> | null;
  profile: Record<string, unknown> | null;
  eveSession: unknown;
  createdAt: number;
  updatedAt: number;
};

export function formatRelativeTime(timestampMs: number): string {
  const diff = Math.max(0, Date.now() - timestampMs);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(timestampMs).toLocaleDateString();
}
