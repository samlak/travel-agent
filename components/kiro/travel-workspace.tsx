"use client";

import React, { useCallback, useState } from "react";
import { useTheme } from "next-themes";
import {
  Layers,
  MapPin,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { ArtifactDrawer } from "./artifact-drawer";
import { ConversationView } from "./conversation-view";
import { HomeScreen, type AttachmentPayload } from "./home-screen";
import { KiroSidebar } from "./sidebar";
import type {
  SidebarTripItem,
  TravelArtifactDTO,
  TripDetailDTO,
  TripMode,
} from "./types";

function setBrowserPath(nextPath: string) {
  if (typeof window === "undefined") return;
  if (window.location.pathname === nextPath) return;
  History.prototype.replaceState.call(
    window.history,
    window.history.state,
    "",
    nextPath,
  );
}

export function TravelWorkspace({
  initialTrips,
  initialActiveTrip = null,
  initialArtifacts = [],
  initialMessages = [],
}: {
  initialTrips: SidebarTripItem[];
  initialActiveTrip?: TripDetailDTO | null;
  initialArtifacts?: TravelArtifactDTO[];
  initialMessages?: Array<{
    id: string;
    role: "user" | "assistant";
    text: string;
    createdAt: number;
  }>;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [trips, setTrips] = useState<SidebarTripItem[]>(initialTrips);
  const [activeTrip, setActiveTrip] = useState<TripDetailDTO | null>(
    initialActiveTrip,
  );
  const [artifacts, setArtifacts] =
    useState<TravelArtifactDTO[]>(initialArtifacts);
  const [persistedMessages, setPersistedMessages] = useState(initialMessages);
  const [pendingInitialPrompt, setPendingInitialPrompt] = useState<{
    tripId: string;
    prompt: string;
    attachments: AttachmentPayload[];
  } | null>(null);

  const [selectedMode, setSelectedMode] = useState<TripMode>("full_plan");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null);
  const [creatingTrip, setCreatingTrip] = useState(false);

  const refreshSidebarTrips = useCallback(async () => {
    try {
      const res = await fetch("/api/trips");
      if (res.ok) {
        const data = (await res.json()) as { trips?: SidebarTripItem[] };
        if (data.trips) setTrips(data.trips);
      }
    } catch {
      // Ignore transient refresh failure
    }
  }, []);

  const refreshActiveTrip = useCallback(
    async (tripId: string) => {
      try {
        const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`);
        if (res.ok) {
          const data = (await res.json()) as {
            trip: Record<string, unknown>;
            artifacts: Array<Record<string, unknown>>;
            messages: Array<{
              id: string;
              role: "user" | "assistant";
              text: string;
              createdAt: number;
            }>;
          };
          const t = data.trip;
          setActiveTrip({
            id: String(t.id),
            sessionId: (t.sessionId as string | null) ?? null,
            title: String(t.title ?? "Trip Plan"),
            mode: (t.mode as TripMode) ?? "full_plan",
            category: (t.category as TripDetailDTO["category"]) ?? "trip_plans",
            purpose: (t.purpose as TripDetailDTO["purpose"]) ?? null,
            passportCountry: (t.passportCountry as string | null) ?? null,
            originCountry: (t.originCountry as string | null) ?? null,
            destination: (t.destination as string | null) ?? null,
            duration: (t.duration as string | null) ?? null,
            budget: null,
            profile: null,
            eveSession:
              typeof t.eveSessionJson === "string"
                ? JSON.parse(t.eveSessionJson)
                : null,
            createdAt: Number(t.createdAt ?? Date.now()),
            updatedAt: Number(t.updatedAt ?? Date.now()),
          });

          setArtifacts(
            (data.artifacts ?? []).map((a) => ({
              id: String(a.id),
              tripId: String(a.tripId),
              type: a.type as TravelArtifactDTO["type"],
              title: String(a.title),
              summary: String(a.summary),
              data:
                typeof a.dataJson === "string" ? JSON.parse(a.dataJson) : {},
              sources:
                typeof a.sourcesJson === "string"
                  ? JSON.parse(a.sourcesJson)
                  : [],
              createdAt: Number(a.createdAt ?? Date.now()),
              updatedAt: Number(a.updatedAt ?? Date.now()),
            })),
          );
          setPersistedMessages(data.messages ?? []);
        }
      } catch {
        // Ignore transient sync error
      }
      await refreshSidebarTrips();
    },
    [refreshSidebarTrips],
  );

  async function handleStartTrip({
    prompt,
    mode,
    attachments,
  }: {
    prompt: string;
    mode: TripMode;
    attachments: AttachmentPayload[];
  }) {
    if (creatingTrip) return;
    setCreatingTrip(true);
    try {
      const compactTitle =
        prompt.length > 64 ? `${prompt.slice(0, 61).trim()}...` : prompt;

      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: compactTitle,
          mode,
          purpose: mode === "relocation" ? "relocation" : undefined,
        }),
      });
      if (!res.ok) return;
      const { trip } = (await res.json()) as {
        trip: {
          id: string;
          title: string;
          mode: TripMode;
          category: TripDetailDTO["category"];
          purpose: TripDetailDTO["purpose"];
          createdAt: number;
          updatedAt: number;
        };
      };

      const nextTrip: TripDetailDTO = {
        id: trip.id,
        sessionId: null,
        title: trip.title,
        mode: trip.mode,
        category: trip.category,
        purpose: trip.purpose,
        passportCountry: null,
        originCountry: null,
        destination: null,
        duration: null,
        budget: null,
        profile: null,
        eveSession: null,
        createdAt: trip.createdAt,
        updatedAt: trip.updatedAt,
      };

      setPendingInitialPrompt({
        tripId: trip.id,
        prompt,
        attachments,
      });
      setArtifacts([]);
      setPersistedMessages([]);
      setActiveArtifactId(null);
      setActiveTrip(nextTrip);
      setBrowserPath(`/s/${encodeURIComponent(trip.id)}`);
      await refreshSidebarTrips();
    } finally {
      setCreatingTrip(false);
    }
  }

  async function handleSelectTrip(tripId: string) {
    setMobileSidebarOpen(false);
    setPendingInitialPrompt(null);
    setActiveArtifactId(null);
    setBrowserPath(`/s/${encodeURIComponent(tripId)}`);
    await refreshActiveTrip(tripId);
  }

  function handleNewTrip() {
    setMobileSidebarOpen(false);
    setPendingInitialPrompt(null);
    setActiveTrip(null);
    setArtifacts([]);
    setPersistedMessages([]);
    setActiveArtifactId(null);
    setBrowserPath("/");
  }

  async function handleDeleteTrip(tripId: string) {
    const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    if (activeTrip?.id === tripId) {
      handleNewTrip();
    }
    await refreshSidebarTrips();
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <KiroSidebar
          trips={trips}
          activeTripId={activeTrip?.id ?? null}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNewTrip={handleNewTrip}
          onSelectTrip={handleSelectTrip}
          onDeleteTrip={handleDeleteTrip}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/35"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <KiroSidebar
              trips={trips}
              activeTripId={activeTrip?.id ?? null}
              collapsed={false}
              onToggleCollapse={() => setMobileSidebarOpen(false)}
              onNewTrip={handleNewTrip}
              onSelectTrip={handleSelectTrip}
              onDeleteTrip={handleDeleteTrip}
            />
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="m-2 h-8 w-8 rounded-full bg-background/90 p-1.5 text-foreground shadow"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-border/60 bg-background/80 px-4 backdrop-blur-xs">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            {activeTrip ? (
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-[14.5px] font-semibold text-foreground">
                  {activeTrip.title}
                </h1>
                {activeTrip.destination ? (
                  <span className="hidden items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11.5px] font-medium text-foreground/80 sm:inline-flex">
                    <MapPin className="h-3 w-3" />
                    {activeTrip.destination}
                  </span>
                ) : null}
                {activeTrip.passportCountry ? (
                  <span className="hidden rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground lg:inline-flex">
                    {activeTrip.passportCountry} passport
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="text-[13px] font-medium text-muted-foreground">
                New trip workspace
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeTrip && artifacts.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setActiveArtifactId((prev) =>
                    prev ? null : artifacts[0]?.id ?? null,
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors ${
                  activeArtifactId
                    ? "border-[#14335A] bg-[#EAF1FB] text-[#14335A] dark:border-primary dark:bg-accent dark:text-accent-foreground"
                    : "border-border bg-card text-foreground hover:bg-secondary/60"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Artifacts ({artifacts.length})</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              title="Toggle theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground"
            >
              <Sun className="hidden h-3.5 w-3.5 dark:block" />
              <Moon className="block h-3.5 w-3.5 dark:hidden" />
            </button>
          </div>
        </header>

        {/* Body + Optional Artifact Drawer */}
        <div className="flex min-h-0 flex-1">
          {!activeTrip ? (
            <HomeScreen
              selectedMode={selectedMode}
              onSelectMode={setSelectedMode}
              onStartTrip={handleStartTrip}
              submitting={creatingTrip}
            />
          ) : (
            <ConversationView
              key={activeTrip.id}
              trip={activeTrip}
              initialPrompt={
                pendingInitialPrompt?.tripId === activeTrip.id
                  ? pendingInitialPrompt.prompt
                  : null
              }
              initialAttachments={
                pendingInitialPrompt?.tripId === activeTrip.id
                  ? pendingInitialPrompt.attachments
                  : []
              }
              artifacts={artifacts}
              persistedMessages={persistedMessages}
              onOpenArtifact={(id) => setActiveArtifactId(id)}
              onTripUpdated={() => refreshActiveTrip(activeTrip.id)}
            />
          )}

          {activeTrip ? (
            <ArtifactDrawer
              artifacts={artifacts}
              activeArtifactId={activeArtifactId}
              onSelectArtifact={(id) => setActiveArtifactId(id)}
              onClose={() => setActiveArtifactId(null)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
