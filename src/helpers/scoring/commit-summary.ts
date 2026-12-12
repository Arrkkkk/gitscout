import type { CommitSample, CommitSummary } from "@/types/player.types"

import { isConventional } from "@/helpers/scoring/compute-stats"

type LocalTime = { hour: number; weekday: number }

/** Hours are localized either with an IANA time zone or with a fixed UTC offset derived from the commits. */
export type BadgeClock = { timeZone: string } | { offsetMinutes: number }

function localTime(date: string, clock: BadgeClock): LocalTime {
  if ("offsetMinutes" in clock) {
    const shifted = new Date(new Date(date).getTime() + clock.offsetMinutes * 60_000)
    return { hour: shifted.getUTCHours(), weekday: shifted.getUTCDay() }
  }
  const timeZone = clock.timeZone
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
    weekday: "short"
  }).formatToParts(new Date(date))
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0)
  const weekdayName = parts.find((p) => p.type === "weekday")?.value ?? "Mon"
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayName)
  return { hour, weekday }
}

/**
 * The counts the badges need from a commit sample. Worked out while the card is fetched so that only these
 * numbers are stored, never a commit's time, message or id. Without a clock the time counts stay 0.
 */
export function summarizeCommits(
  commits: readonly Pick<CommitSample, "date" | "message">[],
  clock: BadgeClock | null
): CommitSummary {
  const times = clock ? commits.map((commit) => localTime(commit.date, clock)) : []
  return {
    sampled: commits.length,
    night: times.filter((time) => time.hour < 6).length,
    early: times.filter((time) => time.hour >= 5 && time.hour < 9).length,
    weekend: times.filter((time) => time.weekday === 0 || time.weekday === 6).length,
    conventional: commits.filter((commit) => isConventional(commit.message)).length,
    timed: clock !== null
  }
}
