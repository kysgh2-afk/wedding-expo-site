/** Short-lived public data only. Never use for auth decisions or user sessions. */
export function createTimedCache<T>(ttlMs: number, now = Date.now) {
  let entry: { promise: Promise<T>; expiresAt: number } | undefined;
  let generation = 0;
  return {
    clear() { generation++; entry = undefined; },
    get(load: () => Promise<T>): Promise<T> {
      if (entry && entry.expiresAt > now()) return entry.promise;
      const version = generation;
      const next = { promise: undefined as unknown as Promise<T>, expiresAt: Infinity };
      next.promise = Promise.resolve().then(load).then(
        value => {
          if (generation === version && entry === next) next.expiresAt = now() + ttlMs;
          return value;
        },
        error => {
          if (entry === next) entry = undefined;
          throw error;
        },
      );
      entry = next;
      return next.promise;
    },
  };
}
