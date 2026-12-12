import type { ListPlayer, Position, Rarity } from "@/types/player.types"
import { POSITIONS } from "@/schemas/leaderboard-search.schema"

import { seededRandom } from "@/helpers/seeded-random"

export type DuelPreset = {
  position: Position
  rarity: Rarity
  left: ListPlayer
  right: ListPlayer
}

export type DuelPresetGroup = {
  position: Position
  /** Frontend, Backend or Full Stack: shown in the top row. */
  isMain: boolean
  presets: DuelPreset[]
}

/** The most crowded fields: two duels from each, in the top row. */
const MAIN_POSITIONS: readonly Position[] = ["Frontend", "Backend", "Full Stack"]

/** These are tried first after the main fields; the remaining slots are filled from other fields. */
const PREFERRED_OTHERS: readonly Position[] = ["Mobile", "Data"]

type PresetPoolSize = {
  /** Duels from each main position. */
  perMain: number
  /** How many other positions join, one duel each. */
  otherCount: number
}

const DEFAULT_POOL: PresetPoolSize = { perMain: 2, otherCount: 3 }

/** Three times the six shown, so "shuffle" brings different faces. */
const POPULAR_POOL: PresetPoolSize = { perMain: 4, otherCount: 6 }

const RARITY_ORDER: readonly Rarity[] = ["icon", "gold", "silver", "bronze"]

const TRY_ORDER: readonly Rarity[] = [
  "icon",
  "gold",
  "gold",
  "silver",
  "silver",
  "bronze",
  "bronze"
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const current = result[index]
    const swap = result[other]
    if (current === undefined || swap === undefined) continue
    result[index] = swap
    result[other] = current
  }
  return result
}

/**
 * Picks an item by weight. The weight is `1 + views`: someone nobody has looked at can still be picked,
 * a much-viewed one is picked more often.
 */
function weightedPick<T>(
  items: T[],
  weight: (item: T) => number,
  random: () => number
): T | undefined {
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  let threshold = random() * total
  for (const item of items) {
    threshold -= weight(item)
    if (threshold < 0) return item
  }
  return items.at(-1)
}

/**
 * Ready-made matchups on the duel page, grouped by field; 9 duels in total by default. Two each from Frontend, Backend and
 * Full Stack, and one each from the other fields (Mobile and Data first). Icon is tried first, then
 * Gold; if that isn't enough, another Gold pair, and last Silver and Bronze. A person appears on a single
 * card. One side of each matchup is more likely to be one of those whose profile was viewed most in recent days,
 * and the opponent is drawn at random from the same group.
 * The same seed gives the same list everywhere, so the server and the browser draw the same matchups.
 */
export function duelPresetGroups(
  players: ListPlayer[],
  seed: number,
  profileViews: Readonly<Record<string, number>> = {},
  { perMain, otherCount }: PresetPoolSize = DEFAULT_POOL
): DuelPresetGroup[] {
  const random = seededRandom(seed)
  const used = new Set<string>()
  const pair = (position: Position, rarity: Rarity): DuelPreset | null => {
    const group = shuffle(
      players.filter(
        (player) =>
          player.position === position && player.rarity === rarity && !used.has(player.login)
      ),
      random
    )
    const left = weightedPick(
      group,
      (player) => 1 + (profileViews[player.login.toLowerCase()] ?? 0),
      random
    )
    const right = shuffle(
      group.filter((player) => player !== left),
      random
    )[0]
    if (!left || !right) return null
    used.add(left.login)
    used.add(right.login)
    return { position, rarity, left, right }
  }

  /**
   * Tries card types from top to bottom. Only one pair is taken from Icon (few people in most fields); a second pair
   * may be taken from Gold, Silver and Bronze if needed. So a field with no Icon fills up with two Gold duels.
   */
  const presetsFor = (position: Position, count: number): DuelPreset[] => {
    const presets: DuelPreset[] = []
    for (const rarity of TRY_ORDER) {
      if (presets.length === count) break
      const preset = pair(position, rarity)
      if (preset) presets.push(preset)
    }
    return presets
  }

  const groups: DuelPresetGroup[] = MAIN_POSITIONS.map((position) => ({
    position,
    isMain: true,
    presets: presetsFor(position, perMain)
  }))

  // Other fields: Mobile and Data first, then those with the top card-type pair.
  const bestRank = (position: Position) => {
    const rank = RARITY_ORDER.findIndex(
      (rarity) =>
        players.filter((player) => player.position === position && player.rarity === rarity)
          .length >= 2
    )
    return rank === -1 ? RARITY_ORDER.length : rank
  }
  const others = shuffle(
    POSITIONS.filter(
      (position) => !MAIN_POSITIONS.includes(position) && !PREFERRED_OTHERS.includes(position)
    ),
    random
  ).sort((a, b) => bestRank(a) - bestRank(b))
  for (const position of [...PREFERRED_OTHERS, ...others]) {
    if (groups.filter((group) => !group.isMain).length === otherCount) break
    const presets = presetsFor(position, 1)
    if (presets.length > 0) groups.push({ position, isMain: false, presets })
  }

  return groups.filter((group) => group.presets.length > 0)
}

/**
 * The most-viewed pairs among the seeded presets: both sides' profile views from the last week added up.
 * Used for the duel page's "popular duels" row.
 */
export function popularPresets(
  players: ListPlayer[],
  seed: number,
  profileViews: Readonly<Record<string, number>>,
  count: number
): DuelPreset[] {
  const interest = (preset: DuelPreset) =>
    (profileViews[preset.left.login.toLowerCase()] ?? 0) +
    (profileViews[preset.right.login.toLowerCase()] ?? 0)
  return duelPresetGroups(players, seed, profileViews, POPULAR_POOL)
    .flatMap((group) => group.presets)
    .sort((a, b) => interest(b) - interest(a))
    .slice(0, count)
}
