import type { Benchmark, BenchmarkKey, ListPlayer, Position } from "@/types/player.types"

const METRICS: { key: BenchmarkKey; read: (player: ListPlayer) => number }[] = [
  { key: "commits", read: (player) => player.year.commits },
  { key: "activeDays", read: (player) => player.year.activeDays },
  { key: "longestStreak", read: (player) => player.year.longestStreak },
  { key: "stars", read: (player) => player.career.stars },
  { key: "followers", read: (player) => player.career.followers }
]

/**
 * Compares the player with all registered developers. Percentile is used instead of the average:
 * distributions are very skewed, and a single extreme account pulls the average above everyone.
 * Half of those with equal values count as "behind", so the result is 50% when everyone is the same.
 */
export function computeBenchmarks(player: ListPlayer, all: ListPlayer[]): Benchmark[] {
  const others = all.filter((other) => other.login !== player.login)
  return METRICS.map(({ key, read }) => {
    const value = read(player)
    const otherValues = others.map(read)
    const below = otherValues.filter((other) => other < value).length
    const equal = otherValues.filter((other) => other === value).length
    return {
      key,
      value,
      aheadShare: others.length === 0 ? null : (below + equal / 2) / others.length
    }
  })
}

/** A position needs this many developers before its own pool is fair to compare against. */
const POSITION_POOL_MIN = 150

/**
 * Who the player is compared with: developers in the same position, so a frontend developer is measured
 * against frontend developers; everyone while that position is too small for a fair percentile.
 */
export function benchmarkPool(
  player: { position: Position },
  all: ListPlayer[]
): { position: Position | null; players: ListPlayer[] } {
  const same = all.filter((other) => other.position === player.position)
  return same.length >= POSITION_POOL_MIN
    ? { position: player.position, players: same }
    : { position: null, players: all }
}
