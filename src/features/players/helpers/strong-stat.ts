import type { Rarity, Stat, StatKey } from "@/types/player.types"
import { RARITY_THRESHOLDS, STAT_ORDER } from "@/constants/scoring.constants"

export type StrongStat = { key: StatKey; value: number; rarity: Rarity }

/** Stats this close to the best one count as equally strong. */
const TIE_MARGIN = 3

const tierOf = (value: number): Rarity =>
  RARITY_THRESHOLDS.find((threshold) => value >= threshold.min)?.rarity ?? "bronze"

/**
 * The stat of a bronze or silver card that plays in a higher tier than the card; `null` when none does.
 * Activity is the best stat of most cards, so another one in the same tier and nearly as high goes first;
 * experience only measures time, so it never takes its place.
 */
export function strongStat(
  stats: Record<StatKey, Pick<Stat, "value">>,
  rarity: Rarity
): StrongStat | null {
  if (rarity !== "bronze" && rarity !== "silver") return null
  const ranked = STAT_ORDER.map((key) => ({
    key,
    value: stats[key].value,
    rarity: tierOf(stats[key].value)
  })).sort((a, b) => b.value - a.value)
  const best = ranked[0]
  const cardMin = RARITY_THRESHOLDS.find((threshold) => threshold.rarity === rarity)?.min ?? 0
  const bestMin = RARITY_THRESHOLDS.find((threshold) => threshold.rarity === best?.rarity)?.min ?? 0
  if (!best || bestMin <= cardMin) return null
  const tied = ranked.filter(
    (stat) => stat.rarity === best.rarity && stat.value >= best.value - TIE_MARGIN
  )
  return tied.find((stat) => stat.key !== "act" && stat.key !== "exp") ?? best
}
