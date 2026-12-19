"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Building2,
  CalendarHeart,
  ChevronDown,
  ChevronRight,
  Compass,
  FileCheck2,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  PlaneTakeoff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import {
  CATEGORY_LABELS,
  MODE_OPTIONS,
  formatRelativeTime,
  type SearchMatchItem,
  type SidebarTripItem,
  type TripCategory,
} from "./types";

const CATEGORY_ICON: Record<TripCategory, React.ComponentType<{ className?: string }>> = {
  visa_entry: FileCheck2,
  housing_stays: Building2,
  events_lifestyle: CalendarHeart,
  relocation: PlaneTakeoff,
  trip_plans: Compass,
};

function getModeLabel(modeId: string): string {
  return MODE_OPTIONS.find((m) => m.id === modeId)?.label ?? "Full Plan";
}

export function KiroSidebar({
  trips,
  activeTripId,
  collapsed,
  onToggleCollapse,
  onNewTrip,
  onSelectTrip,
  onDeleteTrip,
}: {
  trips: SidebarTripItem[];
  activeTripId: string | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNewTrip: () => void;
  onSelectTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchMatchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [openCategories, setOpenCategories] = useState<Record<TripCategory, boolean>>({
    visa_entry: true,
    housing_stays: true,
    events_lifestyle: true,
    relocation: true,
    trip_plans: true,
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (collapsed) onToggleCollapse();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 30);
      } else if (event.key === "Escape" && searchOpen) {
        setSearchOpen(false);
        setQuery("");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [collapsed, onToggleCollapse, searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/trips/search?q=${encodeURIComponent(query.trim())}&limit=25`,
        );
        if (res.ok && active) {
          const data = (await res.json()) as { results?: SearchMatchItem[] };
          setSearchResults(data.results ?? []);
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, searchOpen, trips]);

  if (collapsed) {
    return (
      <aside className="hidden h-full w-13 shrink-0 flex-col items-center border-r border-sidebar-border bg-sidebar py-3 md:flex">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand sidebar"
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onNewTrip}
          title="New Trip"
          className="mt-3 rounded-lg border border-border p-2 text-foreground transition-colors hover:bg-muted"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleCollapse();
            setSearchOpen(true);
            setTimeout(() => searchInputRef.current?.focus(), 60);
          }}
          title="Search trips (⌘K)"
          className="mt-2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Search className="h-4 w-4" />
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar select-none">
      {/* Top Brand Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
        <button
          type="button"
          onClick={onNewTrip}
          className="flex items-center gap-2 text-left"
        >
          <BrandMark size="sm" />
          <span className="text-[16px] font-bold tracking-tight text-[#14335A] dark:text-foreground">
            kiro travel
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse sidebar"
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Actions: + New Trip & Search ⌘K */}
      <div className="space-y-1.5 px-3 pb-3">
        <button
          type="button"
          onClick={onNewTrip}
          className="flex w-full items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-[13.5px] font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary/60"
        >
          <Plus className="h-4 w-4 text-muted-foreground" />
          <span>New Trip</span>
        </button>

        {!searchOpen ? (
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true);
              setTimeout(() => searchInputRef.current?.focus(), 30);
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span>Search</span>
            </span>
            <kbd className="rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        ) : (
          <div className="rounded-xl border border-[#14335A]/30 bg-background p-2 shadow-xs">
            <div className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search trips, visas, cities..."
                className="w-full bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                }}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Close search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Body: Either Search Results List OR Categorized Trip History */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3">
        {searchOpen ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1.5 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <span>{searching ? "Searching..." : `Matches (${searchResults.length})`}</span>
            </div>
            {searchResults.length === 0 && !searching ? (
              <p className="px-2 py-4 text-center text-[12.5px] text-muted-foreground">
                No matching trips or saved artifacts yet.
              </p>
            ) : (
              searchResults.map((item) => {
                const isActive = item.tripId === activeTripId;
                return (
                  <button
                    key={`${item.tripId}-${item.matchedId}`}
                    type="button"
                    onClick={() => onSelectTrip(item.tripId)}
                    className={`w-full rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? "border-[#14335A]/25 bg-sidebar-accent text-sidebar-accent-foreground"
                        : "border-transparent bg-card/60 hover:border-border hover:bg-secondary/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 text-[13px] font-semibold text-foreground">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-[10.5px] text-muted-foreground">
                        {formatRelativeTime(item.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {item.destination ? (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] font-medium text-foreground/80">
                          <MapPin className="h-2.5 w-2.5" />
                          {item.destination}
                        </span>
                      ) : null}
                      <span className="rounded-md bg-[#14335A]/8 px-1.5 py-0.5 text-[10.5px] font-medium text-[#14335A] dark:bg-primary/15 dark:text-primary">
                        {getModeLabel(item.mode)}
                      </span>
                      {item.matchedType !== "trip" ? (
                        <span className="rounded-md border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {item.matchedType}
                        </span>
                      ) : null}
                    </div>
                    {item.snippet ? (
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-muted-foreground">
                        {item.snippet}
                      </p>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {CATEGORY_LABELS.map(({ id, label }) => {
              const Icon = CATEGORY_ICON[id];
              const categoryTrips = trips.filter((t) => t.category === id);
              const isOpen = openCategories[id];

              return (
                <div key={id}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenCategories((prev) => ({ ...prev, [id]: !prev[id] }))
                    }
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[13px] font-medium text-foreground/85 transition-colors hover:bg-secondary/60"
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{label}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>

                  {isOpen ? (
                    <div className="mt-0.5 space-y-0.5 pl-4">
                      {categoryTrips.length === 0 ? (
                        <div className="px-3 py-1.5 text-[12.5px] text-muted-foreground/75">
                          Nothing yet
                        </div>
                      ) : (
                        categoryTrips.map((trip) => {
                          const isActive = trip.id === activeTripId;
                          return (
                            <div
                              key={trip.id}
                              className={`group flex items-center justify-between rounded-lg transition-colors ${
                                isActive
                                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                  : "text-foreground/80 hover:bg-secondary/60"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onSelectTrip(trip.id)}
                                className="min-w-0 flex-1 px-2.5 py-1.5 text-left"
                              >
                                <div className="truncate text-[13px] font-medium">
                                  {trip.title}
                                </div>
                                {trip.destination ? (
                                  <div className="truncate text-[11px] text-muted-foreground">
                                    {trip.destination}
                                    {trip.artifactCount > 0
                                      ? ` · ${trip.artifactCount} pack${trip.artifactCount === 1 ? "" : "s"}`
                                      : ""}
                                  </div>
                                ) : null}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTrip(trip.id);
                                }}
                                title="Delete trip"
                                className="mr-1.5 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-background hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Footer */}
      <div className="border-t border-sidebar-border px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-[#14335A] dark:text-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-foreground">
              Kiro Travel Agent
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              Gemini Helium · Exa · SQLite
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
