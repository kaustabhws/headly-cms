type RateLimitState = {
  count: number;
  resetAt: number;
};

type GlobalRateLimitStore = {
  map: Map<string, RateLimitState>;
  lastPrunedAt: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

const STORE_KEY = "__custom_cms_rate_limit_store__";
const PRUNE_INTERVAL_MS = 30_000;

function nowMs() {
  return Date.now();
}

function getStore(): GlobalRateLimitStore {
  const scopedGlobal = globalThis as typeof globalThis & {
    [STORE_KEY]?: GlobalRateLimitStore;
  };

  if (!scopedGlobal[STORE_KEY]) {
    scopedGlobal[STORE_KEY] = {
      map: new Map<string, RateLimitState>(),
      lastPrunedAt: 0,
    };
  }

  return scopedGlobal[STORE_KEY]!;
}

function pruneExpiredEntries(store: GlobalRateLimitStore, now: number) {
  if (now - store.lastPrunedAt < PRUNE_INTERVAL_MS) {
    return;
  }

  for (const [key, state] of store.map.entries()) {
    if (state.resetAt <= now) {
      store.map.delete(key);
    }
  }

  store.lastPrunedAt = now;
}

export function checkRateLimit(input: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const { key, limit, windowMs } = input;
  const now = nowMs();
  const store = getStore();
  pruneExpiredEntries(store, now);

  const current = store.map.get(key);

  if (!current || current.resetAt <= now) {
    const nextState: RateLimitState = {
      count: 1,
      resetAt: now + windowMs,
    };
    store.map.set(key, nextState);
    return {
      allowed: true,
      limit,
      remaining: Math.max(limit - 1, 0),
      resetAt: nextState.resetAt,
      retryAfterSeconds: 0,
    };
  }

  if (current.count >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((current.resetAt - now) / 1000),
    );
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt: current.resetAt,
      retryAfterSeconds,
    };
  }

  current.count += 1;
  store.map.set(key, current);

  return {
    allowed: true,
    limit,
    remaining: Math.max(limit - current.count, 0),
    resetAt: current.resetAt,
    retryAfterSeconds: 0,
  };
}

export function getClientIpAddress(headers: Headers): string {
  const candidates = [
    headers.get("x-forwarded-for"),
    headers.get("x-real-ip"),
    headers.get("x-vercel-forwarded-for"),
    headers.get("cf-connecting-ip"),
    headers.get("true-client-ip"),
  ];

  for (const rawValue of candidates) {
    if (!rawValue) {
      continue;
    }

    const value = rawValue
      .split(",")
      .map((part) => part.trim())
      .find((part) => part.length > 0);

    if (value) {
      return value;
    }
  }

  return "unknown";
}

export function createRateLimitHeaders(result: RateLimitResult) {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.floor(result.resetAt / 1000)),
    "Retry-After": String(result.retryAfterSeconds),
  };
}
