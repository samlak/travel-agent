import crypto from "node:crypto";
import { getCachedSearch, setCachedSearch } from "../../lib/db/queries";

export type SearchSource = {
  title: string;
  url: string;
  snippet: string;
  publishedDate?: string;
  provider: "exa" | "gemini_search" | "fx_api";
};

export type LiveSearchResult = {
  query: string;
  sources: SearchSource[];
  groundingSummary?: string;
  cached: boolean;
};

function makeCacheKey(prefix: string, payload: unknown): string {
  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 24);
  return `${prefix}:${hash}`;
}

export async function runExaSearch(params: {
  query: string;
  objective?: string;
  numResults?: number;
  includeDomains?: string[];
  excludeDomains?: string[];
  ttlMs?: number;
}): Promise<LiveSearchResult> {
  const cacheKey = makeCacheKey("exa", {
    query: params.query,
    numResults: params.numResults ?? 6,
    includeDomains: params.includeDomains ?? [],
    excludeDomains: params.excludeDomains ?? [],
  });

  const cached = getCachedSearch<LiveSearchResult>(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const apiKey = process.env.EXA_API_KEY;
  const sources: SearchSource[] = [];
  let groundingSummary: string | undefined;

  if (apiKey) {
    try {
      const Exa = (await import("exa-js")).default;
      const exa = new Exa(apiKey);
      const response = await exa.search(
        params.query,
        {
          numResults: params.numResults ?? 6,
          includeDomains:
            params.includeDomains && params.includeDomains.length > 0
              ? params.includeDomains
              : undefined,
          excludeDomains:
            params.excludeDomains && params.excludeDomains.length > 0
              ? params.excludeDomains
              : undefined,
          objective: params.objective,
          contents: {
            highlights: { maxCharacters: 1200 },
          },
        },
        { timeout: 12_000 },
      );

      for (const item of response.results ?? []) {
        const record = item as {
          title?: string | null;
          url?: string;
          publishedDate?: string;
          highlights?: string[];
          text?: string;
        };
        if (!record.url) continue;
        const snippet =
          record.highlights?.join(" ... ").trim() ||
          record.text?.slice(0, 800).trim() ||
          "";
        sources.push({
          title: record.title?.trim() || record.url,
          url: record.url,
          snippet,
          publishedDate: record.publishedDate,
          provider: "exa",
        });
      }
    } catch (err) {
      groundingSummary = `Exa search note: ${err instanceof Error ? err.message : "unavailable"}`;
    }
  }

  if (
    sources.length === 0 ||
    process.env.ENABLE_GEMINI_SEARCH_GROUNDING === "true"
  ) {
    const geminiFallback = await tryGeminiSearchGrounding(params.query);
    if (geminiFallback.summary) {
      groundingSummary = geminiFallback.summary;
    }
    sources.push(...geminiFallback.sources);
  }

  const result: LiveSearchResult = {
    query: params.query,
    sources,
    groundingSummary,
    cached: false,
  };

  if (sources.length > 0 || groundingSummary) {
    setCachedSearch(cacheKey, "exa", result, params.ttlMs ?? 1000 * 60 * 30);
  }

  return result;
}

async function tryGeminiSearchGrounding(query: string): Promise<{
  summary?: string;
  sources: SearchSource[];
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { sources: [] };

  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: `Search the web and give concise, factual 2026 findings with prices/dates for: ${query}`,
      tools: [{ type: "google_search" }],
    });

    const summary = interaction.output_text?.trim() || undefined;
    const sources: SearchSource[] = [];
    const outputs = (
      (interaction as unknown as { outputs?: unknown[] }).outputs ?? []
    ) as Array<Record<string, unknown>>;
    for (const out of outputs) {
      if (out.type === "google_search_result" && Array.isArray(out.result)) {
        for (const r of out.result as Array<Record<string, unknown>>) {
          if (typeof r.url === "string") {
            sources.push({
              title:
                typeof r.title === "string" && r.title ? r.title : r.url,
              url: r.url,
              snippet: typeof r.snippet === "string" ? r.snippet : "",
              provider: "gemini_search",
            });
          }
        }
      }
    }
    return { summary, sources };
  } catch {
    return { sources: [] };
  }
}

export type ExchangeRateQuote = {
  from: string;
  to: string;
  rate: number;
  inverseRate: number;
  amount: number;
  convertedAmount: number;
  updatedAtUtc: string;
  sourceUrl: string;
  cached: boolean;
};

export async function fetchExchangeRate(params: {
  from: string;
  to: string;
  amount?: number;
}): Promise<ExchangeRateQuote> {
  const from = params.from.trim().toUpperCase();
  const to = params.to.trim().toUpperCase();
  const amount = params.amount ?? 1;

  if (from === to) {
    return {
      from,
      to,
      rate: 1,
      inverseRate: 1,
      amount,
      convertedAmount: amount,
      updatedAtUtc: new Date().toISOString(),
      sourceUrl: "https://open.er-api.com",
      cached: false,
    };
  }

  const cacheKey = makeCacheKey("fx", { from, to });
  const cached = getCachedSearch<{
    rate: number;
    updatedAtUtc: string;
    sourceUrl: string;
  }>(cacheKey);

  if (cached) {
    return {
      from,
      to,
      rate: cached.rate,
      inverseRate: Number((1 / cached.rate).toFixed(6)),
      amount,
      convertedAmount: Number((amount * cached.rate).toFixed(2)),
      updatedAtUtc: cached.updatedAtUtc,
      sourceUrl: cached.sourceUrl,
      cached: true,
    };
  }

  const endpoint = `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`;
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`FX API returned ${response.status} for ${from}`);
  }

  const data = (await response.json()) as {
    result?: string;
    time_last_update_utc?: string;
    rates?: Record<string, number>;
  };

  const rate = data.rates?.[to];
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Currency rate not found for ${from} -> ${to}`);
  }

  const updatedAtUtc =
    data.time_last_update_utc ?? new Date().toISOString();
  setCachedSearch(
    cacheKey,
    "fx",
    { rate, updatedAtUtc, sourceUrl: endpoint },
    1000 * 60 * 30,
  );

  return {
    from,
    to,
    rate,
    inverseRate: Number((1 / rate).toFixed(6)),
    amount,
    convertedAmount: Number((amount * rate).toFixed(2)),
    updatedAtUtc,
    sourceUrl: endpoint,
    cached: false,
  };
}
