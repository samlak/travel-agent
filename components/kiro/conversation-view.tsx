"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { openInteractions, activeTurn } from "eve/events";
import {
  useEveAgent,
  type EveMessage,
  type EveToolPart,
} from "eve/react";
import type { ClientSessionState } from "eve/client";
import {
  ArrowUp,
  BarChart3,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  FileCheck2,
  Loader2,
  MapPin,
  Paperclip,
  Plus,
  Square,
  X,
} from "lucide-react";
import { MarkdownContent } from "./markdown-content";
import type { AttachmentPayload } from "./home-screen";
import {
  formatRelativeTime,
  type ArtifactType,
  type TravelArtifactDTO,
  type TravelerQuestionBlock,
  type TripDetailDTO,
} from "./types";

const ARTIFACT_ICON: Record<
  ArtifactType,
  React.ComponentType<{ className?: string }>
> = {
  visa_pack: FileCheck2,
  housing_samples: Building2,
  budget_chart: BarChart3,
  events_itinerary: CalendarDays,
  relocation_checklist: CheckCircle2,
  local_guide: MapPin,
};

function extractPlainText(message: EveMessage): string {
  return message.parts
    .filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
    .map((p) => p.text)
    .join("\n")
    .trim();
}

function StepTrace({
  toolParts,
  isStreaming,
  elapsedSeconds,
}: {
  toolParts: EveToolPart[];
  isStreaming: boolean;
  elapsedSeconds?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  if (toolParts.length === 0) return null;

  const visibleParts = toolParts.filter((p) => !p.hidden);
  if (visibleParts.length === 0) return null;

  const runningPart = visibleParts.find(
    (p) =>
      p.state === "streaming" ||
      p.state === "running" ||
      p.state === "requested",
  );
  const stepWord = visibleParts.length === 1 ? "step" : "steps";
  const summaryLabel = isStreaming || runningPart
    ? `${runningPart?.label || "Working"} · ${visibleParts.length} ${stepWord}`
    : `Worked${elapsedSeconds ? ` for ${elapsedSeconds}s` : ""} · ${visibleParts.length} ${stepWord}`;

  return (
    <div className="mb-2.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        {isStreaming || runningPart ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D54A6]" />
        ) : expanded ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
        <span>{summaryLabel}</span>
      </button>

      {expanded ? (
        <div className="mt-2 space-y-1.5 rounded-xl border border-border bg-card/80 p-2.5 text-[12px]">
          {visibleParts.map((part) => {
            const done = part.state === "completed";
            const failed = part.state === "failed" || part.state === "rejected";
            return (
              <div
                key={part.callId}
                className="flex items-center justify-between gap-2 rounded-lg px-2 py-1"
              >
                <span className="flex min-w-0 items-center gap-2 text-foreground/85">
                  {done ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : failed ? (
                    <X className="h-3.5 w-3.5 shrink-0 text-destructive" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#1D54A6]" />
                  )}
                  <span className="truncate font-medium">{part.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                  {part.name}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function ClarifyingQuestionsCard({
  block,
  disabled,
  onSubmitAnswers,
}: {
  block: TravelerQuestionBlock;
  disabled: boolean;
  onSubmitAnswers: (text: string) => void;
}) {
  const [selectedByQ, setSelectedByQ] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const isSingle = block.questions.length === 1;
  const selectedCount = Object.keys(selectedByQ).length;

  function handleChipClick(questionId: string, questionText: string, chip: string) {
    if (disabled || submitted) return;
    if (isSingle) {
      setSubmitted(true);
      onSubmitAnswers(`${questionText}: ${chip}`);
      return;
    }
    setSelectedByQ((prev) => ({ ...prev, [questionId]: chip }));
  }

  function handleSendMulti() {
    if (disabled || submitted || selectedCount === 0) return;
    const lines = block.questions
      .filter((q) => selectedByQ[q.id])
      .map((q) => `- ${q.question}: ${selectedByQ[q.id]}`);
    setSubmitted(true);
    onSubmitAnswers(lines.join("\n"));
  }

  return (
    <div className="my-3 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
      <p className="text-[14px] font-medium text-foreground">{block.headline}</p>
      <div className="space-y-3">
        {block.questions.map((q) => (
          <div key={q.id} className="space-y-1.5">
            <div className="text-[13.5px] font-semibold text-foreground/90">
              {q.question}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {q.chips.map((chip) => {
                const isSelected = selectedByQ[q.id] === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    disabled={disabled || submitted}
                    onClick={() => handleChipClick(q.id, q.question, chip)}
                    className={`rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors ${
                      isSelected
                        ? "border-[#14335A] bg-[#14335A] text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
                        : "border-border bg-background text-foreground/85 hover:border-[#14335A]/45 hover:bg-[#EAF1FB]/70 dark:hover:bg-accent"
                    } disabled:opacity-55`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {!isSingle && selectedCount > 0 && !submitted ? (
        <div className="pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={handleSendMulti}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#14335A] px-4 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#102948] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
          >
            <span>Send {selectedCount} selection{selectedCount === 1 ? "" : "s"}</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ConversationView({
  trip,
  initialPrompt,
  initialAttachments,
  artifacts,
  persistedMessages,
  onOpenArtifact,
  onTripUpdated,
}: {
  trip: TripDetailDTO;
  initialPrompt?: string | null;
  initialAttachments?: AttachmentPayload[];
  artifacts: TravelArtifactDTO[];
  persistedMessages: Array<{
    id: string;
    role: "user" | "assistant";
    text: string;
    createdAt: number;
  }>;
  onOpenArtifact: (artifactId: string) => void;
  onTripUpdated: () => Promise<void> | void;
}) {
  const [composerText, setComposerText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentPayload[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef(false);
  const turnStartTimeRef = useRef<Record<string, number>>({});
  const [turnDurations, setTurnDurations] = useState<Record<string, number>>({});

  const initialSessionState = useMemo(() => {
    if (
      trip.eveSession &&
      typeof trip.eveSession === "object" &&
      "sessionId" in (trip.eveSession as Record<string, unknown>)
    ) {
      return trip.eveSession as ClientSessionState;
    }
    if (trip.sessionId) {
      return { sessionId: trip.sessionId, streamIndex: 0 } as ClientSessionState;
    }
    return undefined;
  }, [trip.eveSession, trip.sessionId]);

  const agent = useEveAgent({
    initialSession: initialSessionState,
    resume: Boolean(initialSessionState),
    prepareSend: (input) => ({
      ...input,
      clientContext: {
        tripId: trip.id,
        mode: trip.mode,
        destination: trip.destination ?? null,
        passportCountry: trip.passportCountry ?? null,
      },
    }),
    onSessionChange: async (nextSession) => {
      if (!nextSession) return;
      try {
        await fetch(`/api/trips/${encodeURIComponent(trip.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: nextSession.sessionId,
            eveSession: nextSession,
          }),
        });
      } catch {
        // Ignore transient sync errors
      }
    },
    onFinish: async () => {
      // Auto-rename the trip title after the first agent turn completes.
      // We derive a clean title from the first user message if the current
      // title still looks like the raw prompt (longer than 60 chars or ends in …).
      const currentTitle = trip.title ?? "";
      const needsRename =
        currentTitle.length > 60 ||
        currentTitle.endsWith("...") ||
        currentTitle.endsWith("…");
      if (needsRename) {
        const firstUserMsg = agent.messages.find((m) => m.role === "user");
        const rawText = firstUserMsg
          ? firstUserMsg.parts
              .filter(
                (p): p is Extract<typeof p, { type: "text" }> =>
                  p.type === "text",
              )
              .map((p) => p.text)
              .join(" ")
              .trim()
          : "";
        if (rawText.length > 0) {
          // Build a concise title: take up to 8 words, strip trailing punctuation
          const words = rawText.replace(/\s+/g, " ").split(" ").slice(0, 8);
          const compact = words.join(" ").replace(/[.,!?:;]+$/, "");
          const smartTitle =
            compact.length < rawText.length
              ? `${compact}…`
              : compact;
          try {
            await fetch(`/api/trips/${encodeURIComponent(trip.id)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: smartTitle }),
            });
          } catch {
            // Ignore rename failures — cosmetic only
          }
        }
      }
      await onTripUpdated();
    },
  });

  const isResuming = agent.status === "resuming";
  const isBusy = agent.status === "busy" || activeTurn(agent.view) !== undefined;

  // Fire initial prompt once when launched from HomeScreen
  useEffect(() => {
    if (!initialPrompt || sentInitialRef.current || isResuming) return;
    sentInitialRef.current = true;
    const parts: Array<
      | { type: "text"; text: string }
      | { type: "file"; data: string; mediaType: string; filename?: string }
    > = [{ type: "text", text: initialPrompt }];
    for (const file of initialAttachments ?? []) {
      parts.push({
        type: "file",
        data: file.data,
        mediaType: file.mediaType,
        filename: file.filename,
      });
    }
    void agent.send(parts.length === 1 ? initialPrompt : parts);
  }, [agent, initialAttachments, initialPrompt, isResuming]);

  // Track approximate turn durations and persist messages to SQLite FTS5
  useEffect(() => {
    for (const msg of agent.messages) {
      const turnId = msg.metadata?.turnId;
      if (msg.role === "assistant" && turnId) {
        if (msg.metadata?.status === "streaming" && !turnStartTimeRef.current[turnId]) {
          turnStartTimeRef.current[turnId] = Date.now();
        }
        if (
          msg.metadata?.status === "complete" &&
          turnStartTimeRef.current[turnId] &&
          !turnDurations[turnId]
        ) {
          const secs = Math.max(
            1,
            Math.round((Date.now() - turnStartTimeRef.current[turnId]) / 1000),
          );
          setTurnDurations((prev) => ({ ...prev, [turnId]: secs }));
        }
      }
    }
  }, [agent.messages, turnDurations]);

  useEffect(() => {
    if (agent.messages.length === 0) return;
    const timer = setTimeout(async () => {
      const payloadMessages = agent.messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: extractPlainText(m),
        parts: [...m.parts],
      }));
      try {
        await fetch(`/api/trips/${encodeURIComponent(trip.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: payloadMessages,
          }),
        });
        await onTripUpdated();
      } catch {
        // Ignore transient network sync
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [agent.messages, onTripUpdated, trip.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agent.messages.length, isBusy]);

  function handleSendText(text: string) {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || isResuming) return;

    if (attachments.length > 0) {
      const parts: Array<
        | { type: "text"; text: string }
        | { type: "file"; data: string; mediaType: string; filename?: string }
      > = [];
      if (trimmed) parts.push({ type: "text", text: trimmed });
      for (const f of attachments) {
        parts.push({
          type: "file",
          data: f.data,
          mediaType: f.mediaType,
          filename: f.filename,
        });
      }
      setComposerText("");
      setAttachments([]);
      void agent.send(parts);
      return;
    }

    setComposerText("");
    void agent.send(trimmed);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 3);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === "string") {
          setAttachments((prev) => [
            ...prev,
            {
              filename: file.name,
              mediaType: file.type || "application/octet-stream",
              data: result,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
    event.target.value = "";
  }

  const pendingInteractions = openInteractions(agent.view).filter(
    (item) => item.request.kind !== "sign-in" && item.answer === undefined,
  );

  const displayMessages: EveMessage[] =
    agent.messages.length > 0
      ? [...agent.messages]
      : persistedMessages.map((m) => ({
          id: m.id,
          role: m.role,
          metadata: { status: "complete" as const },
          parts: [{ type: "text" as const, text: m.text }],
        }));

  const followUpSuggestions = useMemo(() => {
    if (trip.purpose === "relocation" || trip.mode === "relocation") {
      return [
        "Switch to cheaper neighborhoods",
        "Compare 1-month vs 2-month entry visa",
        "Break down upfront move-in & feeder costs",
      ];
    }
    if (trip.purpose === "business_conference") {
      return [
        "Show hotels within 10 mins of the venue",
        "Check airport transfer & metro pass options",
        "Estimate daily per-diem & dining costs",
      ];
    }
    return [
      "Find live events during my dates",
      "Switch to more budget-friendly stays",
      "Build a day-by-day local itinerary",
    ];
  }, [trip.mode, trip.purpose]);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-[740px] space-y-6">
          {displayMessages.map((msg, msgIdx) => {
            if (msg.role === "user") {
              const text = extractPlainText(msg);
              const files = msg.parts.filter(
                (p): p is Extract<typeof p, { type: "file" }> => p.type === "file",
              );
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div className="max-w-[82%] rounded-2xl bg-[#E8F0FA] px-4 py-2.5 text-[14.5px] leading-relaxed text-[#14253D] dark:bg-accent dark:text-accent-foreground">
                    {text ? <p className="whitespace-pre-wrap">{text}</p> : null}
                    {files.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {files.map((f, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-md bg-white/70 px-2 py-0.5 text-[11.5px]"
                          >
                            <Paperclip className="h-3 w-3" />
                            {f.filename ?? "Attachment"}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <span className="mt-1 text-[11px] text-muted-foreground">
                    {msg.metadata?.status === "submitted" ? "sending..." : "just now"}
                  </span>
                </div>
              );
            }

            // Assistant message
            const toolParts = msg.parts.filter(
              (p): p is EveToolPart => p.type === "tool",
            );
            const textParts = msg.parts.filter(
              (p): p is Extract<typeof p, { type: "text" }> => p.type === "text",
            );
            const isStreamingMsg = msg.metadata?.status === "streaming";
            const turnId = msg.metadata?.turnId;

            const questionBlocks = toolParts
              .filter(
                (t) =>
                  t.name === "ask_traveler_questions" &&
                  t.state === "completed" &&
                  t.output &&
                  typeof t.output === "object" &&
                  (t.output as { kind?: string }).kind === "traveler_questions",
              )
              .map((t) => t.output as TravelerQuestionBlock);

            const savedArtifactsInMsg = toolParts
              .filter(
                (t) =>
                  t.name === "save_travel_artifact" &&
                  t.state === "completed" &&
                  t.output &&
                  typeof t.output === "object",
              )
              .map(
                (t) =>
                  t.output as {
                    artifactId: string;
                    type: ArtifactType;
                    title: string;
                    summary: string;
                  },
              );

            const isLastAssistant =
              msgIdx === displayMessages.length - 1 && !isStreamingMsg;

            return (
              <div key={msg.id} className="space-y-2.5">
                <StepTrace
                  toolParts={toolParts}
                  isStreaming={isStreamingMsg}
                  elapsedSeconds={turnId ? turnDurations[turnId] : undefined}
                />

                {textParts.map((part, pIdx) => (
                  <MarkdownContent key={part.id ?? pIdx} content={part.text} />
                ))}

                {questionBlocks.map((qBlock, qIdx) => (
                  <ClarifyingQuestionsCard
                    key={qIdx}
                    block={qBlock}
                    disabled={isResuming || isBusy}
                    onSubmitAnswers={handleSendText}
                  />
                ))}

                {savedArtifactsInMsg.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {savedArtifactsInMsg.map((art) => {
                      const Icon = ARTIFACT_ICON[art.type] ?? FileCheck2;
                      return (
                        <button
                          key={art.artifactId}
                          type="button"
                          onClick={() => onOpenArtifact(art.artifactId)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left shadow-2xs transition-colors hover:border-[#14335A]/40 hover:bg-secondary/35"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#14335A] dark:bg-accent dark:text-accent-foreground">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0">
                              <span className="mr-2 font-semibold text-foreground text-[13.5px]">
                                {art.title}
                              </span>
                              <span className="text-[12.5px] text-muted-foreground">
                                {art.summary}
                              </span>
                            </span>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {isLastAssistant && !isBusy && questionBlocks.length === 0 ? (
                  <div className="space-y-1.5 pt-2">
                    {followUpSuggestions.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleSendText(chip)}
                        className="flex items-center gap-2 text-left text-[13px] font-medium text-[#1D54A6] transition-colors hover:text-[#14335A] hover:underline dark:text-primary"
                      >
                        <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                ) : null}

                {!isStreamingMsg ? (
                  <div className="pt-0.5 text-[11px] text-muted-foreground">
                    {formatRelativeTime(trip.updatedAt)}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Fallback Artifacts Bar if persisted session was reloaded */}
          {displayMessages.length > 0 &&
          artifacts.length > 0 &&
          agent.messages.length === 0 ? (
            <div className="space-y-2 border-t border-border pt-4">
              <div className="text-[12px] font-semibold text-muted-foreground uppercase">
                Saved Trip Packs
              </div>
              {artifacts.map((art) => {
                const Icon = ARTIFACT_ICON[art.type] ?? FileCheck2;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onOpenArtifact(art.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left shadow-2xs transition-colors hover:border-[#14335A]/40"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#14335A]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="mr-2 text-[13.5px] font-semibold text-foreground">
                          {art.title}
                        </span>
                        <span className="text-[12.5px] text-muted-foreground">
                          {art.summary}
                        </span>
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Eve Native Human-in-the-Loop Interactions (if any) */}
          {pendingInteractions.map(({ interactionId, request }) => (
            <div
              key={interactionId}
              className="rounded-2xl border border-[#14335A]/25 bg-card p-4 shadow-xs"
            >
              <div className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
                {request.kind === "approval" ? "Approval required" : "Question"}
              </div>
              <p className="mt-1 text-[14px] text-foreground">{request.prompt}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {request.options?.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isResuming}
                    onClick={() =>
                      void agent.respond([{ interactionId, optionId: option.id }])
                    }
                    className="rounded-full border border-border bg-background px-3.5 py-1 text-[12.5px] font-medium hover:border-[#14335A] hover:bg-[#EAF1FB]"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {agent.error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">
              {/quota|billing|limit/i.test(agent.error.message)
                ? "Your Google AI quota has been exceeded. Check your plan at aistudio.google.com/billing, or add an EXA_API_KEY to avoid Gemini search calls."
                : agent.error.message || "Something went wrong during the agent turn."}
            </div>
          ) : null}

          {/* Thinking bubble — shows immediately when agent is busy but hasn't streamed text yet */}
          {isBusy && !agent.messages.some((m) => m.role === "assistant" && m.metadata?.status === "streaming") ? (
            <div className="flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF1FB] dark:bg-accent">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14335A] dark:text-accent-foreground" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-secondary/60 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Persistent Bottom Composer */}
      <div className="border-t border-border/50 bg-background/95 px-4 pt-3 pb-4 backdrop-blur-xs sm:px-8">
        <div className="mx-auto max-w-[740px]">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-xs focus-within:border-[#14335A]/45">
            {attachments.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {attachments.map((file, idx) => (
                  <span
                    key={`${file.filename}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-[12px]"
                  >
                    <Paperclip className="h-3 w-3 text-muted-foreground" />
                    <span className="max-w-[160px] truncate">{file.filename}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            <textarea
              rows={2}
              value={composerText}
              disabled={isResuming}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendText(composerText);
                }
              }}
              placeholder="Ask for a change, or a follow-up..."
              className="w-full resize-none bg-transparent px-1 text-[14.5px] text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-50"
            />

            <div className="mt-1.5 flex items-center justify-between">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.txt,.md"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach travel document or screenshot"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Plus className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {isBusy ? (
                  <button
                    type="button"
                    onClick={() => void agent.cancel()}
                    title="Stop current run"
                    className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:bg-destructive hover:text-white"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => handleSendText(composerText)}
                  disabled={
                    isResuming ||
                    (composerText.trim().length === 0 && attachments.length === 0)
                  }
                  aria-label="Send message"
                  className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#14335A] text-white transition-opacity hover:bg-[#102948] disabled:opacity-40 dark:bg-primary dark:text-primary-foreground"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Verify official embassy visa fees and lease contracts before payment.
          </p>
        </div>
      </div>
    </div>
  );
}
