import type { Rarity, StatKey } from "@/types/player.types"
import { RARITY_THRESHOLDS } from "@/constants/scoring.constants"

import { computeRarity } from "@/helpers/scoring/score-player"

/** Tiers from lowest to highest, so two tiers compare by position. */
const TIER_ORDER: Rarity[] = ["bronze", "silver", "gold", "icon"]

const tierIndex = (rarity: Rarity) => TIER_ORDER.indexOf(rarity)

/** How far below the next tier the count starts when the stored rating is already past it. */
const LEAD_IN_POINTS = 3

/** The card in one monthly snapshot; `stats` is `null` in rounds taken before they were stored. */
export type SnapshotCard = { ovr: number; stats: Record<StatKey, number> | null }

/**
 * A tier the owner's card reached and hasn't been shown yet. The count runs from `start` to the card's rating;
 * `stats` are the old card's six stats when a stored round had them, else `null` (nothing is made up).
 */
export type LevelUp = {
  from: Rarity
  to: Rarity
  start: number
  stats: Record<StatKey, number> | null
}

type LevelUpInput = {
  ovr: number
  /** The highest tier already celebrated in this browser for this card; `null` before the first visit. */
  celebrated: Rarity | null
  /** The card in each monthly snapshot, newest first; empty before the first one. */
  history: SnapshotCard[]
}

/**
 * Whether the owner's card moved up a tier since it was last seen. The baseline is the highest tier already
 * celebrated here, else the last snapshot's tier, so a rise between snapshots is caught once and a card that
 * hovers on a threshold doesn't play it again. Without either there is nothing to compare: no moment.
 */
export function levelUpFor({ ovr, celebrated, history }: LevelUpInput): LevelUp | null {
  const latest = history[0]
  const from = celebrated ?? (latest ? computeRarity(latest.ovr) : null)
  if (from === null) return null
  const to = computeRarity(ovr)
  if (tierIndex(to) <= tierIndex(from)) return null
  // The old card is the newest round still in the old tier, so a month that already reads as the new tier is skipped.
  const before = history.find((card) => computeRarity(card.ovr) === from)
  if (before) return { from, to, start: Math.min(before.ovr, ovr), stats: before.stats }
  // No stored round in that tier: count from just under the next one, with no old stats to show.
  const start = tierMin(TIER_ORDER[tierIndex(from) + 1] ?? to) - LEAD_IN_POINTS
  return { from, to, start: Math.max(0, Math.min(start, ovr)), stats: null }
}

/** The higher of two tiers; what the browser keeps as celebrated never goes down. */
export function higherTier(a: Rarity | null, b: Rarity): Rarity {
  return a !== null && tierIndex(a) > tierIndex(b) ? a : b
}

/** Reads a stored tier back, ignoring anything that isn't one. */
export function parseTier(value: string | null): Rarity | null {
  return TIER_ORDER.find((tier) => tier === value) ?? null
}

function tierMin(rarity: Rarity): number {
  return RARITY_THRESHOLDS.find((threshold) => threshold.rarity === rarity)?.min ?? 0
}
