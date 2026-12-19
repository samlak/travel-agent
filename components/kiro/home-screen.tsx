"use client";

import React, { useRef, useState } from "react";
import {
  ArrowUp,
  CornerDownRight,
  Paperclip,
  Plus,
  X,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { STARTER_PROMPTS, type TripMode } from "./types";

export type AttachmentPayload = {
  filename: string;
  mediaType: string;
  data: string;
};

export function HomeScreen({
  onStartTrip,
  submitting,
}: {
  onStartTrip: (params: {
    prompt: string;
    mode: TripMode;
    attachments: AttachmentPayload[];
  }) => void;
  submitting: boolean;
}) {
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<AttachmentPayload[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  function submitCurrent() {
    const trimmed = prompt.trim();
    if ((!trimmed && attachments.length === 0) || submitting) return;
    onStartTrip({
      prompt: trimmed || "Please analyze the attached travel document.",
      mode: "full_plan",
      attachments,
    });
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-10 pb-6 sm:px-8">
      <div className="mx-auto w-full max-w-[680px]">

        {/* Brand header — compact, sits close to top */}
        <div className="mb-6 flex items-center gap-3">
          <BrandMark size="sm" />
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[#14335A] dark:text-foreground">
              Where are we heading next?
            </h1>
            <p className="text-[13px] text-muted-foreground">
              Ask anything — visa, housing, budget, itinerary, or a full plan.
            </p>
          </div>
        </div>

        {/* Composer Card */}
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs transition-shadow focus-within:border-[#14335A]/45 focus-within:shadow-sm">
          {attachments.length > 0 ? (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {attachments.map((file, idx) => (
                <span
                  key={`${file.filename}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-[12px] text-foreground"
                >
                  <Paperclip className="h-3 w-3 text-muted-foreground" />
                  <span className="max-w-[180px] truncate">{file.filename}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitCurrent();
              }
            }}
            placeholder="Ask about visas, hotels, budget, events, or a full trip plan..."
            className="w-full resize-none bg-transparent px-1.5 py-1 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />

          <div className="mt-2 flex items-center justify-between">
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
                title="Attach itinerary, visa letter, or lease PDF"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Plus className="h-4.5 w-4.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={submitCurrent}
              disabled={
                submitting || (prompt.trim().length === 0 && attachments.length === 0)
              }
              aria-label="Start trip"
              className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#14335A] text-white transition-opacity hover:bg-[#102948] disabled:opacity-40 dark:bg-primary dark:text-primary-foreground"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="mt-5 px-0.5">
          <p className="mb-3 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
            Try one of these
          </p>
          <div className="space-y-2">
            {STARTER_PROMPTS.map((item, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() =>
                  onStartTrip({
                    prompt: item.prompt,
                    mode: item.mode,
                    attachments: [],
                  })
                }
                className="group flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-secondary/60 disabled:opacity-50"
              >
                <CornerDownRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-[#1D54A6]" />
                <span className="text-[13.5px] leading-snug text-foreground/80 group-hover:text-foreground">
                  {item.prefix}
                  <span className="font-semibold text-[#1D54A6] dark:text-primary">
                    {item.highlight}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
