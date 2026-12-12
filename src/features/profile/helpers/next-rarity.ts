import type { Rarity } from "@/types/player.types"
import { RARITY_THRESHOLDS } from "@/constants/scoring.constants"

export type NextRarity = {
  rarity: Rarity
  /** The score the next tier starts at. */
  min: number
  /** Points left to reach it. */
  left: number
}

/** Only worth showing this close to the next tier: scores move slowly, a far goal would look stuck. */
const NEAR_POINTS = 3

/** The next tier when the score is within reach of it; `null` further away or at the top. */
export function nextRarity(ovr: number): NextRarity | null {
  const next = RARITY_THRESHOLDS.filter((threshold) => threshold.min > ovr).sort(
    (a, b) => a.min - b.min
  )[0]
  if (!next) return null
  const left = next.min - ovr
  return left <= NEAR_POINTS ? { rarity: next.rarity, min: next.min, left } : null
}
