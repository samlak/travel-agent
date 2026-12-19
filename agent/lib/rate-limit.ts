/**
 * Sliding-window throttle for outbound provider requests (Exa, Gemini
 * grounding, FX API).
 *
 * The agent may fire several research tools concurrently within a single
 * turn, which can burst past a provider's requests-per-second allowance.
 * Every outbound call is therefore funneled through `rateLimited`, which
 * serializes calls and delays any request that would exceed
 * OUTBOUND_RATE_LIMIT_RPS (default 10) within the trailing 1000 ms window.
 */
const WINDOW_MS = 1000;

function resolveLimit(): number {
  const raw = Number(process.env.OUTBOUND_RATE_LIMIT_RPS ?? "10");
  if (!Number.isFinite(raw) || raw < 1) return 10;
  return Math.floor(raw);
}

const recentCallTimes: number[] = [];
let queueTail: Promise<unknown> = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function reserveSlot(): Promise<void> {
  const now = Date.now();
  while (
    recentCallTimes.length > 0 &&
    recentCallTimes[0] <= now - WINDOW_MS
  ) {
    recentCallTimes.shift();
  }

  if (recentCallTimes.length < resolveLimit()) {
    recentCallTimes.push(now);
    return Promise.resolve();
  }

  const waitMs = recentCallTimes[0] + WINDOW_MS - now + 1;
  return sleep(waitMs).then(() => reserveSlot());
}

export function rateLimited<T>(task: () => Promise<T>): Promise<T> {
  const result = queueTail.then(async () => {
    await reserveSlot();
    return task();
  });
  queueTail = result.catch(() => undefined);
  return result;
}
