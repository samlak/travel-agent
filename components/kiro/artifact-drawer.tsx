"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileCheck2,
  MapPin,
  X,
} from "lucide-react";
import type { ArtifactType, TravelArtifactDTO } from "./types";

const ARTIFACT_BADGE: Record<
  ArtifactType,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  visa_pack: { label: "Visa & Permits", Icon: FileCheck2 },
  housing_samples: { label: "Housing", Icon: Building2 },
  budget_chart: { label: "Budget & FX", Icon: BarChart3 },
  events_itinerary: { label: "Itinerary & Events", Icon: CalendarDays },
  relocation_checklist: { label: "Relocation Checklist", Icon: CheckCircle2 },
  local_guide: { label: "Local Guide", Icon: MapPin },
};

const BAR_COLORS = [
  "bg-[#14335A]",
  "bg-[#2F6FED]",
  "bg-[#0E9384]",
  "bg-[#D97706]",
  "bg-[#7C3AED]",
  "bg-[#475569]",
];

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
  const totalHome =
    data.totalUpfrontHome ?? data.totalHome ?? undefined;
  const maxVal = Math.max(...normalized.map((n) => n.amountLocal), 1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
          <div className="text-[11.5px] font-medium text-muted-foreground">
            Total ({localCurrency})
          </div>
          <div className="mt-1 font-mono text-[20px] font-bold text-foreground">
            {totalLocal.toLocaleString()} {localCurrency}
          </div>
        </div>
        {totalHome !== undefined && homeCurrency ? (
          <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
            <div className="text-[11.5px] font-medium text-muted-foreground">
              Equivalent ({homeCurrency})
            </div>
            <div className="mt-1 font-mono text-[20px] font-bold text-[#1D54A6] dark:text-primary">
              {Number(totalHome).toLocaleString()} {homeCurrency}
            </div>
          </div>
        ) : null}
      </div>

      {/* Stacked proportion bar */}
      {normalized.length > 0 && computedTotal > 0 ? (
        <div>
          <div className="mb-2 flex h-3 w-full overflow-hidden rounded-full bg-muted">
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
        </div>
      ) : null}

      {/* Itemized bars */}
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
                    className={`inline-block h-2.5 w-2.5 rounded-xs ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                  />
                  {item.label}
                </span>
                <span className="shrink-0 font-mono text-[12.5px] font-semibold text-foreground">
                  {item.amountLocal.toLocaleString()} {localCurrency}
                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                    ({sharePct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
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
  );
}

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
    <div className="space-y-4">
      {scalarEntries.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {scalarEntries.map(([key, value]) => (
            <div
              key={key}
              className="rounded-xl border border-border bg-secondary/35 px-3 py-2.5"
            >
              <div className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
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
                  className="flex w-full items-start gap-2.5 rounded-xl border border-border bg-card p-3 text-left text-[13.5px]"
                >
                  {isChecklist ? (
                    checked ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )
                  ) : null}
                  <span className={checked ? "line-through opacity-60" : ""}>
                    {entry}
                  </span>
                </button>
              );
            }

            if (entry && typeof entry === "object") {
              const obj = entry as Record<string, unknown>;
              const heading = String(
                obj.title ??
                  obj.name ??
                  obj.neighborhood ??
                  obj.area ??
                  obj.day ??
                  obj.step ??
                  obj.label ??
                  `Option ${idx + 1}`,
              );
              const sub =
                obj.price ??
                obj.monthlyRent ??
                obj.nightlyRate ??
                obj.fee ??
                obj.cost ??
                obj.date ??
                obj.timeline ??
                obj.duration;
              const checkKey = `${artifact.id}-${idx}`;
              const checked = !!checkedMap[checkKey];

              const details = Object.entries(obj).filter(
                ([k, v]) =>
                  ![
                    "title",
                    "name",
                    "neighborhood",
                    "area",
                    "day",
                    "step",
                    "label",
                    "price",
                    "monthlyRent",
                    "nightlyRate",
                    "fee",
                    "cost",
                    "date",
                    "timeline",
                    "duration",
                    "url",
                  ].includes(k) && v !== null && v !== undefined,
              );

              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-card p-3.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => isChecklist && onToggleCheck(checkKey)}
                      className="flex items-start gap-2 text-left"
                    >
                      {isChecklist ? (
                        checked ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )
                      ) : null}
                      <span
                        className={`text-[14px] font-semibold text-foreground ${
                          checked ? "line-through opacity-60" : ""
                        }`}
                      >
                        {heading}
                      </span>
                    </button>
                    {sub !== undefined ? (
                      <span className="shrink-0 rounded-full bg-[#EAF1FB] px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#14335A] dark:bg-accent dark:text-accent-foreground">
                        {String(sub)}
                      </span>
                    ) : null}
                  </div>

                  {details.length > 0 ? (
                    <div className="mt-2 space-y-1 text-[12.5px] text-foreground/85">
                      {details.map(([k, v]) => (
                        <div key={k} className="flex flex-wrap gap-1.5">
                          <span className="font-medium text-muted-foreground capitalize">
                            {k.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}:
                          </span>
                          <span>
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
                    <a
                      href={obj.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#1D54A6] hover:underline"
                    >
                      <span>View listing / source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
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

  if (!activeArtifactId || artifacts.length === 0) return null;
  const active =
    artifacts.find((a) => a.id === activeArtifactId) ?? artifacts[0];
  const badge = ARTIFACT_BADGE[active.type] ?? {
    label: active.type,
    Icon: FileCheck2,
  };
  const BadgeIcon = badge.Icon;

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[460px] flex-col border-l border-border bg-background shadow-xl lg:static lg:z-auto lg:w-[440px] lg:shadow-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#14335A] dark:bg-accent dark:text-accent-foreground">
            <BadgeIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {badge.label}
            </div>
            <h2 className="truncate text-[14.5px] font-semibold text-foreground">
              {active.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Close artifact drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Artifact Switcher Tabs */}
      {artifacts.length > 1 ? (
        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-card/60 px-4 py-2">
          {artifacts.map((art) => {
            const selected = art.id === active.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => onSelectArtifact(art.id)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  selected
                    ? "border-[#14335A] bg-[#14335A] text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {art.title}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Content */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <p className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground/85">
          {active.summary}
        </p>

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

        {/* Verified Sources */}
        {active.sources && active.sources.length > 0 ? (
          <div className="border-t border-border pt-4">
            <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
              Verified Live Sources ({active.sources.length})
            </h3>
            <div className="space-y-2">
              {active.sources.map((src, idx) => (
                <a
                  key={src.url + idx}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-border bg-card p-2.5 transition-colors hover:border-[#14335A]/35"
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-[#1D54A6] dark:text-primary">
                    <span className="line-clamp-1">{src.title || src.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </div>
                  {src.snippet ? (
                    <p className="mt-1 line-clamp-2 text-[11.5px] text-muted-foreground">
                      {src.snippet}
                    </p>
                  ) : null}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
