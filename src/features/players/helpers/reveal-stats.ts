import type { StatKey } from "@/types/player.types"

/**
 * The stats as they stand part-way through a card's reveal: each one at the same share of its value as the
 * score has counted to, so the six numbers and the radar climb with the score instead of giving it away.
 * `from` is where each stat starts (never above its own value): the radar starts at its 20% ring, not a dot.
 */
export function revealStats<T extends { value: number }>(
  stats: Record<StatKey, T>,
  shownOvr: number,
  ovr: number,
  { from = 0 }: { from?: number } = {}
): Record<StatKey, T> {
  const progress = ovr <= 0 ? 1 : Math.min(1, Math.max(0, shownOvr / ovr))
  const scale = (stat: T): T => {
    const start = Math.min(stat.value, from)
    return { ...stat, value: Math.round(start + (stat.value - start) * progress) }
  }
  return {
    act: scale(stats.act),
    imp: scale(stats.imp),
    com: scale(stats.com),
    rep: scale(stats.rep),
    con: scale(stats.con),
    exp: scale(stats.exp)
  }
}
