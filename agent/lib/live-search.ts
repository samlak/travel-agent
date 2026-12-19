import crypto from "node:crypto";
import { getCachedSearch, setCachedSearch } from "../../lib/db/queries";
import { rateLimited } from "./rate-limit";

export type SearchSource = {
  title: string;
  url: string;
  snippet: string;
  publishedDate?: string;
  provider: "exa" | "fx_api";
};

export type LiveSearchResult = {
  query: string;
  sources: SearchSource[];
  error?: string;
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

/**
 * Search the web via Exa. Gemini is not used here — it is only used by
 * the agent model itself (agent/agent.ts) for reasoning and tool orchestration.
 *
 * Results are cached in SQLite for `ttlMs` (default 30 minutes) so repeated
 * questions within a session cost zero outbound requests.
 */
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
  if (!apiKey) {
    return {
      query: params.query,
      sources: [],
      error: "EXA_API_KEY is not set. Add it to .env to enable live search.",
      cached: false,
    };
  }

  try {
    const Exa = (await import("exa-js")).default;
    const exa = new Exa(apiKey);
    const response = await rateLimited(() =>
      exa.search(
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
      ),
    );

    const sources: SearchSource[] = [];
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

    const result: LiveSearchResult = {
      query: params.query,
      sources,
      cached: false,
    };

    if (sources.length > 0) {
      setCachedSearch(cacheKey, "exa", result, params.ttlMs ?? 1000 * 60 * 30);
    }

    return result;
  } catch (err) {
    return {
      query: params.query,
      sources: [],
      error: `Exa search failed: ${err instanceof Error ? err.message : "unavailable"}`,
      cached: false,
    };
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
  const response = await rateLimited(() =>
    fetch(endpoint, { signal: AbortSignal.timeout(8000) }),
  );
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

  const updatedAtUtc = data.time_last_update_utc ?? new Date().toISOString();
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
