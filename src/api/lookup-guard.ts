/**
 * How a lookup failure is handled:
 * - `not-found`: GitHub was called, quota spent; the same name is rejected for a while without asking GitHub.
 * - `costly`: GitHub was called, quota spent; only counted.
 * - `free`: GitHub wasn't called (limit reached, no token); not counted.
 */
export type LookupFailure = "not-found" | "costly" | "free"

type LookupGuardOptions = {
  /** The window in which failed lookups are counted. */
  windowMs: number
  /** How long a not-found name is remembered. */
  notFoundTtlMs: number
  classify: (error: unknown) => LookupFailure
  clock?: () => number
}

/**
 * Protects new-card lookups against the GitHub quota. A lookup in flight for the same name is shared, failed
 * lookups are kept so they count toward the hourly limit, and not-found names are remembered for a while. State lives in
 * the server instance's memory: not shared across instances, but it cuts repeats hitting the same instance.
 */
export function createLookupGuard({
  windowMs,
  notFoundTtlMs,
  classify,
  clock = Date.now
}: LookupGuardOptions) {
  const inFlight = new Map<string, Promise<unknown>>()
  const notFound = new Map<string, { until: number; error: unknown }>()
  let failures: number[] = []

  const prune = (now: number) => {
    failures = failures.filter((at) => now - at < windowMs)
    for (const [key, entry] of notFound) if (entry.until <= now) notFound.delete(key)
  }

  return {
    /** Number of failed lookups in the window that spent quota. */
    recentFailures(): number {
      prune(clock())
      return failures.length
    },

    /** Runs `task` once for `key`; simultaneous calls wait for the same result. */
    run<T>(key: string, task: () => Promise<T>): Promise<T> {
      const now = clock()
      prune(now)
      const remembered = notFound.get(key)
      if (remembered) return Promise.reject(remembered.error)

      const pending = inFlight.get(key)
      if (pending) return pending as Promise<T>

      const promise = task()
        .catch((error: unknown) => {
          const kind = classify(error)
          if (kind !== "free") failures.push(clock())
          if (kind === "not-found") notFound.set(key, { until: clock() + notFoundTtlMs, error })
          throw error
        })
        .finally(() => inFlight.delete(key))
      inFlight.set(key, promise)
      return promise
    }
  }
}
