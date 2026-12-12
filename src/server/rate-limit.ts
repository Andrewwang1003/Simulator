import "server-only";

/**
 * Small in-memory limiter for failed logins (per email). Good enough for a single
 * server process; use a shared store (e.g. Redis) if this is ever scaled out.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const store = ((globalThis as unknown as { __pidSimLoginFailures?: Map<string, { count: number; first: number }> })
  .__pidSimLoginFailures ??= new Map());

export function isLimited(key: string): boolean {
  const entry = store.get(key);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    store.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(key: string) {
  const entry = store.get(key);
  if (!entry || Date.now() - entry.first > WINDOW_MS) store.set(key, { count: 1, first: Date.now() });
  else entry.count++;
}

export function clearFailures(key: string) {
  store.delete(key);
}
