export type Snapshot<T> = {
  /** When the data was last brought up to date. */
  at: number
  /** When it was last read from the database in full. */
  fullAt: number
  data: T
}

type SharedSnapshotOptions<T> = {
  /** A server answers from its own memory this long before it looks at the shared copy. */
  freshMs: number
  /** The whole data is read again once it is this old. */
  fullMs: number
  read: () => Promise<Snapshot<T> | null>
  write: (snapshot: Snapshot<T>) => Promise<void>
  /** Reads everything; `previous` is the last known data, if any. */
  loadFull: (previous: T | null) => Promise<T>
  /** Brings `data` up to date with only what changed since `since`. */
  update: (data: T, since: Date) => Promise<T>
  /** How long a server keeps its updates to itself before writing them to the shared copy. */
  shareMs?: number
  clock?: () => number
  random?: () => number
}

/** Changes are read from a little before the last look: the database's clock and this server's can differ. */
const OVERLAP_MS = 2 * 60_000

/**
 * Updates are shared this often; a server starting from an older copy reads the few changes itself. Each write
 * of the list is metered per 8 KB and the list is over 1 MB, while the change read it saves is a few rows.
 */
const SHARE_MS = 6 * 60 * 60_000

/**
 * Data every server needs, read from the database once and shared. A server first uses its memory, then the
 * shared copy, then asks the database for what changed, and only rarely for everything.
 */
export function createSharedSnapshot<T>({
  freshMs,
  fullMs,
  read,
  write,
  loadFull,
  update,
  shareMs = SHARE_MS,
  clock = Date.now,
  random = Math.random
}: SharedSnapshotOptions<T>) {
  // Servers give up on the full copy at different times, so one of them reads it and the rest find it shared.
  const fullLimit = fullMs * (1 + random() / 2)
  let local: Snapshot<T> | null = null
  let loading: Promise<Snapshot<T>> | null = null
  /** Number of `markStale` calls, and how many of them the local copy already covers. */
  let marks = 0
  let covered = 0

  /** The shared copy's age as far as this server knows. */
  let sharedAt = 0

  const isFresh = (snapshot: Snapshot<T>) => clock() - snapshot.at < freshMs
  const needsFull = (snapshot: Snapshot<T>) => clock() - snapshot.fullAt >= fullLimit

  const refresh = async (): Promise<Snapshot<T>> => {
    const mark = marks
    let base = local
    // Shared reads are metered, so a server with a usable copy only asks the database for the changes.
    if (!base || needsFull(base)) {
      const shared = await read()
      if (shared && (!base || shared.at > base.at)) {
        base = shared
        sharedAt = shared.at
      }
    }
    if (base && isFresh(base) && !needsFull(base) && covered === mark) {
      local = base
      return base
    }
    // Taken before the queries: what changes while they run is picked up next time.
    const at = clock()
    const full = !base || needsFull(base)
    local =
      !base || full
        ? { at, fullAt: at, data: await loadFull(base?.data ?? null) }
        : {
            at,
            fullAt: base.fullAt,
            data: await update(base.data, new Date(base.at - OVERLAP_MS))
          }
    covered = mark
    if (full || at - sharedAt >= shareMs) {
      sharedAt = at
      await write(local)
    }
    return local
  }

  return {
    async get(): Promise<Snapshot<T>> {
      for (;;) {
        if (local && isFresh(local) && covered === marks) return local
        const wanted = marks
        loading ??= refresh().finally(() => {
          loading = null
        })
        const snapshot = await loading
        // A load already under way when `markStale` was called may have missed the change.
        if (covered >= wanted) return snapshot
      }
    },
    /** This server just changed the data: the next read looks at the database again. */
    markStale(): void {
      marks += 1
    }
  }
}
