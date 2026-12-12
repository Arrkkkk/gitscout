import type { Rarity } from "@/types/player.types"
import { DISPLAY_CURVE, RARITY_THRESHOLDS } from "@/constants/scoring.constants"

/**
 * The raw score (0-100) the display curve turns into `rating`: the inverse of `toExactDisplayScore`, read
 * from the same `DISPLAY_CURVE` points so the two can't drift apart.
 */
export function rawForRating(rating: number): number {
  for (let index = 1; index < DISPLAY_CURVE.length; index += 1) {
    const [x0, y0] = DISPLAY_CURVE[index - 1] ?? [0, 0]
    const [x1, y1] = DISPLAY_CURVE[index] ?? [100, 100]
    if (rating <= y1) return x0 + ((rating - y0) / (y1 - y0)) * (x1 - x0)
  }
  return DISPLAY_CURVE[DISPLAY_CURVE.length - 1]?.[0] ?? 100
}

/**
 * The raw score each rarity starts at. Rarity follows the rounded rating, so a tier starting at 75 is
 * reached from a rating of 74.5; the bottom tier starts at the curve's floor.
 */
export function rarityRawThresholds(): { rarity: Rarity; raw: number }[] {
  return RARITY_THRESHOLDS.filter((threshold) => threshold.min > 0).map((threshold) => ({
    rarity: threshold.rarity,
    raw: rawForRating(threshold.min - 0.5)
  }))
}
