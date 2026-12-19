"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileCheck2,
  GripVertical,
  MapPin,
  X,
} from "lucide-react";
import type { ArtifactType, TravelArtifactDTO } from "./types";

const ARTIFACT_META: Record<
  ArtifactType,
  {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    accent: string;
    bg: string;
    border: string;
  }
> = {
  visa_pack: {
    label: "Visa & Permits",
    Icon: FileCheck2,
    accent: "text-[#1D54A6]",
    bg: "bg-[#EAF1FB]",
    border: "border-[#1D54A6]/20",
  },
  housing_samples: {
    label: "Housing",
    Icon: Building2,
    accent: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-200 dark:border-emerald-900",
  },
  budget_chart: {
    label: "Budget & FX",
    Icon: BarChart3,
    accent: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-900",
  },
  events_itinerary: {
    label: "Itinerary & Events",
    Icon: CalendarDays,
    accent: "text-violet-700 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-950/40",
    border: "border-violet-200 dark:border-violet-900",
  },
  relocation_checklist: {
    label: "Relocation Checklist",
    Icon: CheckCircle2,
    accent: "text-teal-700 dark:text-teal-400",
    bg: "bg-teal-50 dark:bg-teal-950/40",
    border: "border-teal-200 dark:border-teal-900",
  },
  local_guide: {
    label: "Local Guide",
    Icon: MapPin,
    accent: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-200 dark:border-rose-900",
  },
};

const BAR_COLORS = [
  "bg-[#14335A]",
  "bg-[#2F6FED]",
  "bg-[#0E9384]",
  "bg-[#D97706]",
  "bg-[#7C3AED]",
  "bg-[#475569]",
];

/* ─── Sources strip ──────────────────────────────────────────────────────── */

function SourcesStrip({
  sources,
}: {
  sources: TravelArtifactDTO["sources"];
}) {
  if (!sources || sources.length === 0) return null;
  return (
    <div className="border-t border-border pt-3">
      <span className="mr-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        Sources
      </span>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {sources.map((src, idx) => (
          <a
            key={src.url + idx}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            title={src.snippet ?? src.title ?? src.url}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11.5px] font-medium text-[#1D54A6] transition-colors hover:border-[#14335A]/40 hover:bg-secondary dark:text-primary"
          >
            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            <span className="max-w-[140px] truncate">
              {src.title || new URL(src.url).hostname.replace("www.", "")}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ─── Budget view ────────────────────────────────────────────────────────── */

function BudgetChartView({ data }: { data: Record<string, unknown> }) {
  const rawSeries = (
    Array.isArray(data.breakdown)
      ? data.breakdown
      : Array.isArray(data.chartSeries)
        ? data.chartSeries
        : Array.isArray(data.items)
          ? data.items
          : []
  ) as Array<Record<string, unknown>>;

  const localCurrency = String(
    data.localCurrency ?? data.currency ?? "USD",
  ).toUpperCase();
  const homeCurrency = String(data.homeCurrency ?? "").toUpperCase();

  const normalized = rawSeries.map((row) => {
    const amountLocal = Number(
      row.amountLocal ?? row.amount ?? row.costLocal ?? row.value ?? 0,
    );
    const amountHome =
      row.amountHome !== undefined ? Number(row.amountHome) : undefined;
    return {
      label: String(row.label ?? row.name ?? row.category ?? "Item"),
      amountLocal: Number.isFinite(amountLocal) ? amountLocal : 0,
      amountHome:
        amountHome !== undefined && Number.isFinite(amountHome)
          ? amountHome
          : undefined,
      note: typeof row.note === "string" ? row.note : undefined,
    };
  });

  const computedTotal = normalized.reduce((s, r) => s + r.amountLocal, 0);
  const totalLocal = Number(
    data.totalUpfrontLocal ?? data.totalLocal ?? data.total ?? computedTotal,
  );
  const totalHome = data.totalUpfrontHome ?? data.totalHome ?? undefined;
  const maxVal = Math.max(...normalized.map((n) => n.amountLocal), 1);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-[#EAF1FB] to-white p-4 dark:from-accent/40 dark:to-background">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Total ({localCurrency})
          </div>
          <div className="mt-1.5 font-mono text-[20px] font-bold tracking-tight text-[#14335A] dark:text-foreground">
            {totalLocal.toLocaleString()}
            <span className="ml-1 text-[13px] font-semibold">{localCurrency}</span>
          </div>
        </div>
        {totalHome !== undefined && homeCurrency ? (
          <div className="rounded-2xl border border-border bg-gradient-to-br from-amber-50 to-white p-4 dark:from-amber-950/30 dark:to-background">
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Equivalent ({homeCurrency})
            </div>
            <div className="mt-1.5 font-mono text-[20px] font-bold tracking-tight text-amber-700 dark:text-amber-400">
              {Number(totalHome).toLocaleString()}
              <span className="ml-1 text-[13px] font-semibold">{homeCurrency}</span>
            </div>
          </div>
        ) : null}
      </div>

      {normalized.length > 0 && computedTotal > 0 ? (
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="mb-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Breakdown
          </div>
          <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            {normalized.map((item, idx) => {
              const pct = Math.max(2, (item.amountLocal / computedTotal) * 100);
              return (
                <div
                  key={item.label + idx}
                  style={{ width: `${pct}%` }}
                  className={`${BAR_COLORS[idx % BAR_COLORS.length]} h-full border-r border-background last:border-0`}
                  title={`${item.label}: ${item.amountLocal.toLocaleString()} ${localCurrency}`}
                />
              );
            })}
          </div>
          <div className="space-y-3">
            {normalized.map((item, idx) => {
              const widthPct = Math.max(4, (item.amountLocal / maxVal) * 100);
              const sharePct =
                computedTotal > 0
                  ? ((item.amountLocal / computedTotal) * 100).toFixed(1)
                  : "0";
              return (
                <div key={item.label + idx} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span
                        className={`inline-block h-2 w-2 rounded-sm ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                      />
                      {item.label}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] font-semibold text-foreground">
                      {item.amountLocal.toLocaleString()} {localCurrency}
                      <span className="ml-1 text-[10.5px] font-normal text-muted-foreground">
                        ({sharePct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                    />
                  </div>
                  {item.amountHome !== undefined && homeCurrency ? (
                    <div className="text-right font-mono text-[11px] text-muted-foreground">
                      ≈ {item.amountHome.toLocaleString()} {homeCurrency}
                    </div>
                  ) : null}
                  {item.note ? (
                    <p className="text-[11.5px] text-muted-foreground">{item.note}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ─── Generic structured view ────────────────────────────────────────────── */

function GenericStructuredView({
  artifact,
  checkedMap,
  onToggleCheck,
}: {
  artifact: TravelArtifactDTO;
  checkedMap: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
}) {
  const data = artifact.data;
  const listKey = ["items", "options", "listings", "days", "steps", "neighborhoods"].find(
    (k) => Array.isArray(data[k]),
  );
  const rows = listKey ? (data[listKey] as Array<unknown>) : null;
  const isChecklist = artifact.type === "relocation_checklist";

  const scalarEntries = Object.entries(data).filter(
    ([k, v]) =>
      k !== listKey &&
      (typeof v === "string" || typeof v === "number" || typeof v === "boolean"),
  );

  return (
    <div className="space-y-5">
      {scalarEntries.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {scalarEntries.map(([key, value]) => (
            <div
              key={key}
              className="rounded-xl border border-border bg-secondary/30 px-3.5 py-2.5"
            >
              <div className="text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
              </div>
              <div className="mt-0.5 text-[13.5px] font-semibold text-foreground">
                {String(value)}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {rows ? (
        <div className="space-y-2.5">
          {rows.map((entry, idx) => {
            if (typeof entry === "string") {
              const checkKey = `${artifact.id}-${idx}`;
              const checked = !!checkedMap[checkKey];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => isChecklist && onToggleCheck(checkKey)}
                  className="flex w-full items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-left text-[13.5px] transition-colors hover:bg-secondary/30"
                >
                  {isChecklist ? (
                    checked ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )
                  ) : null}
                  <span className={`leading-relaxed ${checked ? "line-through opacity-50" : ""}`}>
                    {entry}
                  </span>
                </button>
              );
            }

            if (entry && typeof entry === "object") {
              const obj = entry as Record<string, unknown>;
              const heading = String(
                obj.title ?? obj.name ?? obj.neighborhood ?? obj.area ??
                  obj.day ?? obj.step ?? obj.label ?? `Option ${idx + 1}`,
              );
              const sub =
                obj.price ?? obj.monthlyRent ?? obj.nightlyRate ??
                obj.fee ?? obj.cost ?? obj.date ?? obj.timeline ?? obj.duration;
              const checkKey = `${artifact.id}-${idx}`;
              const checked = !!checkedMap[checkKey];

              const details = Object.entries(obj).filter(
                ([k, v]) =>
                  !["title", "name", "neighborhood", "area", "day", "step",
                    "label", "price", "monthlyRent", "nightlyRate", "fee",
                    "cost", "date", "timeline", "duration", "url"].includes(k) &&
                  v !== null && v !== undefined,
              );

              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-border/60 bg-secondary/20 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => isChecklist && onToggleCheck(checkKey)}
                      className="flex items-start gap-2.5 text-left"
                    >
                      {isChecklist ? (
                        checked ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )
                      ) : (
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground">
                          {idx + 1}
                        </span>
                      )}
                      <span
                        className={`text-[14px] font-semibold leading-snug text-foreground ${
                          checked ? "line-through opacity-50" : ""
                        }`}
                      >
                        {heading}
                      </span>
                    </button>
                    {sub !== undefined ? (
                      <span className="shrink-0 rounded-full bg-[#EAF1FB] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#14335A] dark:bg-accent dark:text-accent-foreground">
                        {String(sub)}
                      </span>
                    ) : null}
                  </div>

                  {details.length > 0 ? (
                    <div className="divide-y divide-border/60">
                      {details.map(([k, v]) => (
                        <div key={k} className="flex items-start gap-3 px-4 py-2.5 text-[12.5px]">
                          <span className="w-24 shrink-0 pt-0.5 font-semibold capitalize text-muted-foreground">
                            {k.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                          </span>
                          <span className="text-foreground/90">
                            {Array.isArray(v)
                              ? v.join(", ")
                              : typeof v === "object"
                                ? JSON.stringify(v)
                                : String(v)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {typeof obj.url === "string" ? (
                    <div className="border-t border-border/60 px-4 py-2.5">
                      <a
                        href={obj.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1D54A6] hover:underline dark:text-primary"
                      >
                        <span>View listing</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : null}
                </div>
              );
            }

            return null;
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ─── Resizable artifact drawer ──────────────────────────────────────────── */

const MIN_WIDTH = 320;
const MAX_WIDTH = 760;
const DEFAULT_WIDTH = 480;

export function ArtifactDrawer({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onClose,
}: {
  artifacts: TravelArtifactDTO[];
  activeArtifactId: string | null;
  onSelectArtifact: (id: string) => void;
  onClose: () => void;
}) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(DEFAULT_WIDTH);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    startX.current = e.clientX;
    startWidth.current = width;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, [width]);

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      const delta = startX.current - e.clientX;
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth.current + delta));
      setWidth(next);
    }
    function onMouseUp() {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  if (!activeArtifactId || artifacts.length === 0) return null;
  const active = artifacts.find((a) => a.id === activeArtifactId) ?? artifacts[0];
  const meta = ARTIFACT_META[active.type] ?? {
    label: active.type,
    Icon: FileCheck2,
    accent: "text-foreground",
    bg: "bg-secondary",
    border: "border-border",
  };
  const BadgeIcon = meta.Icon;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 flex flex-col border-l border-border bg-background shadow-2xl lg:static lg:z-auto lg:shadow-none"
      style={{ width: `${width}px`, minWidth: `${MIN_WIDTH}px`, maxWidth: `${MAX_WIDTH}px` }}
    >
      {/* Drag handle */}
      <div
        onMouseDown={onMouseDown}
        className="absolute inset-y-0 left-0 z-10 flex w-3 cursor-col-resize items-center justify-center group"
        title="Drag to resize"
        role="separator"
        aria-orientation="vertical"
      >
        <div className="h-16 w-1 rounded-full bg-border transition-colors group-hover:bg-muted-foreground/40" />
        <GripVertical className="absolute h-4 w-4 text-muted-foreground/0 transition-opacity group-hover:text-muted-foreground/50" />
      </div>

      {/* Header */}
      <div className={`flex items-center justify-between gap-3 border-b px-5 py-3.5 ${meta.bg} ${meta.border}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.border} bg-white/60 dark:bg-black/20 ${meta.accent}`}>
            <BadgeIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className={`text-[10.5px] font-bold tracking-widest uppercase ${meta.accent} opacity-80`}>
              {meta.label}
            </div>
            <h2 className="mt-0.5 truncate text-[14.5px] font-bold leading-snug text-foreground">
              {active.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-black/10 hover:text-foreground dark:hover:bg-white/10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tab switcher */}
      {artifacts.length > 1 ? (
        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-secondary/30 px-4 py-2">
          {artifacts.map((art) => {
            const selected = art.id === active.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => onSelectArtifact(art.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                  selected
                    ? "border-[#14335A] bg-[#14335A] text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-[#14335A]/40 hover:text-foreground"
                }`}
              >
                {art.title}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Summary */}
      <div className="border-b border-border/60 px-5 py-3">
        <p className="text-[13px] leading-relaxed text-foreground/80">
          {active.summary}
        </p>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-5 p-5">
          {active.type === "budget_chart" ? (
            <BudgetChartView data={active.data} />
          ) : (
            <GenericStructuredView
              artifact={active}
              checkedMap={checkedMap}
              onToggleCheck={(key) =>
                setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }))
              }
            />
          )}

          <SourcesStrip sources={active.sources} />
        </div>
      </div>
    </aside>
  );
}
