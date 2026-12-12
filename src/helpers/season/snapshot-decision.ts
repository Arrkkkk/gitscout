type LastSnapshot = { takenAt: Date; scoreVersion: number }

/**
 * - `due`: a snapshot should be taken.
 * - `not-due`: the last snapshot was taken with the current formula and the next monthly moment hasn't come.
 * - `pending-rescore`: a snapshot should be taken but some players' scores haven't been computed with the current formula yet;
 *   it waits so a round with mixed versions isn't written.
 */
export type SnapshotDecision = "due" | "not-due" | "pending-rescore"

type SnapshotSchedule = { dayOfMonth: number; hourUtc: number; minGapDays: number }

type SnapshotState = {
  last: LastSnapshot | null
  /** Number of players whose score was written with a version different from the current formula. */
  unsettled: number
  now: Date
  scoreVersion: number
  schedule: SnapshotSchedule
}

const HOUR_MS = 60 * 60_000
const DAY_MS = 24 * HOUR_MS

type SnapshotCatchUp = { hoursBefore: number; maxWaitHours: number }

/** The slot (`dayOfMonth` at the hour, UTC) of the month `offset` months after `date`'s. */
const monthSlot = (date: Date, offset: number, { dayOfMonth, hourUtc }: SnapshotSchedule) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, dayOfMonth, hourUtc))

/** The latest monthly slot at or before `now`. */
export function latestSnapshotSlot(now: Date, schedule: SnapshotSchedule): Date {
  const slot = monthSlot(now, 0, schedule)
  return slot.getTime() > now.getTime() ? monthSlot(now, -1, schedule) : slot
}

/** The first monthly slot after `last` that the schedule takes; what the site shows as the next update. */
export function nextSnapshotSlot(last: Date, schedule: SnapshotSchedule): Date {
  const latest = latestSnapshotSlot(last, schedule)
  let offset = 1
  while (
    monthSlot(latest, offset, schedule).getTime() - last.getTime() <
    schedule.minGapDays * DAY_MS
  )
    offset += 1
  return monthSlot(latest, offset, schedule)
}

/**
 * While the refresh before the next monthly snapshot runs, its start: cards fetched before it are due, and the
 * snapshot waits for them. Null outside that window, or before the first snapshot.
 */
export function catchUpStart(
  now: Date,
  last: LastSnapshot | null,
  schedule: SnapshotSchedule,
  { hoursBefore, maxWaitHours }: SnapshotCatchUp
): Date | null {
  if (!last) return null
  const slot = nextSnapshotSlot(last.takenAt, schedule).getTime()
  const start = slot - hoursBefore * HOUR_MS
  return now.getTime() >= start && now.getTime() < slot + maxWaitHours * HOUR_MS
    ? new Date(start)
    : null
}

/** Whether a new round should be written to the score and rank history. If the table is empty, the first round is taken at once. */
export function snapshotDecision({
  last,
  unsettled,
  now,
  scoreVersion,
  schedule
}: SnapshotState): SnapshotDecision {
  const due =
    last === null ||
    last.scoreVersion !== scoreVersion ||
    now.getTime() >= nextSnapshotSlot(last.takenAt, schedule).getTime()
  if (!due) return "not-due"
  return unsettled > 0 ? "pending-rescore" : "due"
}
