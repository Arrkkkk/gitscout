import type { ListPlayer, Position, ScoredPlayer } from "@/types/player.types"

type YearSummary = ScoredPlayer["year"]

export type PeerMetric = "prs" | "reviews" | "activeDays" | "commits" | "longestStreak"

export type PeerRow = { key: PeerMetric; value: number; average: number }

/** The player's last year beside the average card a few points above them. */
export type TierPeers = {
  /** The rating range the pool holds, both ends included. */
  min: number
  max: number
  /** The position the pool is limited to; null when the position has too few cards in the range. */
  position: Position | null
  count: number
  rows: PeerRow[]
}

const METRICS: { key: PeerMetric; read: (year: YearSummary) => number }[] = [
  { key: "prs", read: (year) => year.prs },
  { key: "reviews", read: (year) => year.reviews },
  { key: "activeDays", read: (year) => year.activeDays },
  { key: "commits", read: (year) => year.commits },
  { key: "longestStreak", read: (year) => year.longestStreak }
]

/** Fewer cards than this make an average that one account can swing. */
const MIN_POOL = 30

/**
 * How far above the rating the pool reaches: 30% of the distance to 100, at least 3 points. Points get harder
 * to earn as the rating climbs, so a 30 looks at 31–51, a 50 at 51–65, a 79 at 80–85 and a 91 at 92–94.
 */
const REACH_SHARE = 0.3
const MIN_REACH = 3

export function peerRange(ovr: number): { min: number; max: number } | null {
  if (ovr >= 100) return null
  const reach = Math.max(MIN_REACH, Math.round((100 - ovr) * REACH_SHARE))
  return { min: ovr + 1, max: Math.min(100, ovr + reach) }
}

/** The share of cards dropped from each end before averaging, so one huge account can't lift the average. */
const TRIM_SHARE = 0.1

/** The average without the top and bottom tenth. */
function trimmedAverage(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const cut = Math.floor(sorted.length * TRIM_SHARE)
  const kept = sorted.slice(cut, sorted.length - cut)
  return kept.length === 0
    ? 0
    : Math.round(kept.reduce((sum, value) => sum + value, 0) / kept.length)
}

/**
 * The player's last-year counts beside the average card (without the extremes) a few points above them in their position,
 * so the comparison is with the next step rather than the top. Everyone in the range when the position has
 * too few there; the range widens a point at a time, up to 100, until the pool is big enough; else null.
 */
export function tierPeers(
  player: { login: string; ovr: number; position: Position; year: YearSummary },
  all: ListPlayer[]
): TierPeers | null {
  const range = peerRange(player.ovr)
  if (!range) return null
  const others = all.filter((other) => other.login.toLowerCase() !== player.login.toLowerCase())

  for (let max = range.max; max <= 100; max += 1) {
    const inRange = others.filter((other) => other.ovr >= range.min && other.ovr <= max)
    const samePosition = inRange.filter((other) => other.position === player.position)
    const pool = samePosition.length >= MIN_POOL ? samePosition : inRange
    if (pool.length < MIN_POOL) continue
    return {
      min: range.min,
      max,
      position: pool === samePosition ? player.position : null,
      count: pool.length,
      rows: METRICS.map(({ key, read }) => ({
        key,
        value: read(player.year),
        average: trimmedAverage(pool.map((other) => read(other.year)))
      })).filter((row) => row.value > 0 || row.average > 0)
    }
  }
  return null
}
