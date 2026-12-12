import type { Archetype, Rarity, Stat, StatKey } from "@/types/player.types"
import { STAT_ORDER } from "@/constants/scoring.constants"

/** Stats below this value become advice; those above count as strengths. */
const ARCHETYPE_WEAK_BELOW = 70

/** Number of items in the scout note. */
const NOTE_ITEMS = 3

/**
 * Seniority only measures elapsed time; it says nothing as a strength or as advice.
 * So it goes last in both lists and is written only when there is no other option.
 */
const LAST_RESORT: StatKey = "exp"

const lastResortLast = (keys: StatKey[]) => [
  ...keys.filter((key) => key !== LAST_RESORT),
  ...keys.filter((key) => key === LAST_RESORT)
]

/** Maximum strengths shown for a player with a weak side; the rest of the room goes to advice. */
const MAX_STRENGTHS_WITH_GROWTH = 2

/**
 * The scout note always has three items: with no weak side, the three strongest stats; otherwise at most two strengths,
 * the remaining slots are advice starting from the weakest. A low-score player thus gets three pieces of advice.
 */
export function computeArchetype(stats: Record<StatKey, Stat>, rarity: Rarity): Archetype {
  const ranked = [...STAT_ORDER].sort((a, b) => stats[b].raw - stats[a].raw)
  const strong = lastResortLast(ranked.filter((key) => stats[key].value >= ARCHETYPE_WEAK_BELOW))
  const weak = lastResortLast(
    ranked.filter((key) => stats[key].value < ARCHETYPE_WEAK_BELOW).reverse()
  )

  if (weak.length === 0) return { rarity, strengths: strong.slice(0, NOTE_ITEMS), growth: [] }

  const strengths = strong.slice(0, MAX_STRENGTHS_WITH_GROWTH)
  return { rarity, strengths, growth: weak.slice(0, NOTE_ITEMS - strengths.length) }
}

/**
 * The year recap's scout note, longer than the profile's: every one of the card's six stats, the strong
 * ones first (strongest first), then the weak ones to work on (weakest first). Seniority stays last in
 * both, as on the card.
 */
export function seasonScoutNote(stats: Record<StatKey, Stat>): {
  strengths: StatKey[]
  growth: StatKey[]
} {
  const ranked = [...STAT_ORDER].sort((a, b) => stats[b].raw - stats[a].raw)
  return {
    strengths: lastResortLast(ranked.filter((key) => stats[key].value >= ARCHETYPE_WEAK_BELOW)),
    growth: lastResortLast(
      ranked.filter((key) => stats[key].value < ARCHETYPE_WEAK_BELOW).reverse()
    )
  }
}
