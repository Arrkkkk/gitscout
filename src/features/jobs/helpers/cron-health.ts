import { nextSnapshotSlot } from "@/helpers/season/snapshot-decision"

type SnapshotSchedule = { dayOfMonth: number; hourUtc: number; minGapDays: number }

type CronHealthState = {
  now: Date
  lastSnapshotAt: Date | null
  lastRefreshAt: Date | null
  schedule: SnapshotSchedule
  /** Hours past the monthly slot the snapshot may still wait for the refresh, plus some slack. */
  snapshotGraceHours: number
  /** The cron runs every two minutes; no card refreshed for this long means it stopped. */
  refreshMaxQuietHours: number
}

export type CronHealthProblem = "snapshot-missing" | "snapshot-overdue" | "refresh-stopped"

const HOUR_MS = 60 * 60_000

/** What looks broken in the scheduled jobs; an empty list means both run on time. */
export function cronHealthProblems({
  now,
  lastSnapshotAt,
  lastRefreshAt,
  schedule,
  snapshotGraceHours,
  refreshMaxQuietHours
}: CronHealthState): CronHealthProblem[] {
  const problems: CronHealthProblem[] = []
  if (!lastSnapshotAt) problems.push("snapshot-missing")
  else {
    const deadline =
      nextSnapshotSlot(lastSnapshotAt, schedule).getTime() + snapshotGraceHours * HOUR_MS
    if (now.getTime() > deadline) problems.push("snapshot-overdue")
  }
  if (!lastRefreshAt || now.getTime() - lastRefreshAt.getTime() > refreshMaxQuietHours * HOUR_MS) {
    problems.push("refresh-stopped")
  }
  return problems
}
