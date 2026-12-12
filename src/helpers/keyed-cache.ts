type KeyedCacheOptions<T> = {
  max: number
  ttlMs: number
  /** How long a loaded value lives, when it depends on the value; `ttlMs` otherwise. */
  ttlFor?: (value: T) => number
  clock?: () => number
}

type Entry<T> = { version: string; until: number; value: T }

/**
 * A small per-server memory: one value per key, kept while its version still matches and it is young enough.
 * Calls arriving together share one load. The least recently used key goes first once `max` is passed. Values
 * are handed out as stored, so callers must not change them. A rejected load is not kept and reaches every
 * caller waiting on it.
 */
export function createKeyedCache<T>({
  max,
  ttlMs,
  ttlFor = () => ttlMs,
  clock = Date.now
}: KeyedCacheOptions<T>) {
  const entries = new Map<string, Entry<T>>()
  const loading = new Map<string, Promise<T>>()

  return {
    /** `keep` decides whether a loaded value is stored; a value it turns down is still returned. */
    get(
      key: string,
      version: string,
      load: () => Promise<T>,
      keep: (value: T) => boolean = () => true
    ): Promise<T> {
      const hit = entries.get(key)
      if (hit && hit.version === version && hit.until > clock()) {
        // A map iterates in insertion order, so moving the hit to the end makes the first key the oldest.
        entries.delete(key)
        entries.set(key, hit)
        return Promise.resolve(hit.value)
      }
      const flight = `${key}\n${version}`
      let pending = loading.get(flight)
      if (!pending) {
        pending = load()
          .then((value) => {
            if (keep(value)) {
              entries.delete(key)
              entries.set(key, { version, until: clock() + ttlFor(value), value })
              const oldest = entries.keys().next()
              if (entries.size > max && !oldest.done) entries.delete(oldest.value)
            }
            return value
          })
          .finally(() => loading.delete(flight))
        loading.set(flight, pending)
      }
      return pending
    }
  }
}
