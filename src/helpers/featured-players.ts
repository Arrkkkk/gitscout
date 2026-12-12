import type { ListPlayer } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { playerCountry } from "@/helpers/player-country"
import { seededRandom } from "@/helpers/seeded-random"

/** These card types appear on the showcase; if none exists, everyone is a candidate. */
const FEATURED_RARITIES = new Set<ListPlayer["rarity"]>(["icon", "gold"])
/** A strong Silver card joins the showcase too, so it isn't always gold; Bronze never does. */
const FEATURED_SILVER_MIN = 70

/**
 * Never shown as the card of the hour or in its "Another card" queue: matched on both the hand-set country
 * and the one derived from the GitHub location, so either alone is enough to leave a card out.
 */
const EXCLUDED_COUNTRY = "IL"

const isExcluded = (player: ListPlayer) =>
  player.claimedCountry === EXCLUDED_COUNTRY || player.country === EXCLUDED_COUNTRY

const isFeatured = (player: ListPlayer) =>
  FEATURED_RARITIES.has(player.rarity) ||
  (player.rarity === "silver" && player.ovr >= FEATURED_SILVER_MIN)

/** Selection weight of a card added in the last 24 hours; others get 1. */
const RECENT_WEIGHT = 3

/**
 * Icons are few (a handful per country) and strong Silvers many, so the shuffle leans by rarity: an Icon
 * still turns up most hours, a Silver now and then.
 */
const RARITY_WEIGHT: Partial<Record<ListPlayer["rarity"], number>> = { icon: 4, gold: 2, silver: 1 }

/**
 * Showcase order: Gold and above cards, plus strong Silver ones, in a seeded, weighted shuffle.
 * The same seed gives the same order everywhere, so server and browser show the same card.
 * The first entry is the "card of the hour"; "Another card" walks through the rest.
 * With `country`, only that country's cards are candidates; if it has none, the global pool is used.
 */
export function featuredOrder(
  players: ListPlayer[],
  recentLogins: ReadonlySet<string>,
  seed: number,
  country?: CountryCode
): ListPlayer[] {
  const eligible = players.filter((player) => !isExcluded(player))
  const elite = eligible.filter(isFeatured)
  const ranked = elite.length > 0 ? elite : eligible
  const local = country ? ranked.filter((player) => playerCountry(player) === country) : []
  const pool = local.length > 0 ? local : ranked
  const random = seededRandom(seed)
  // Efraimidis-Spirakis: giving each item the key u^(1/weight) and sorting from largest to smallest is a weighted shuffle.
  return pool
    .map((player) => {
      const weight =
        (recentLogins.has(player.login) ? RECENT_WEIGHT : 1) * (RARITY_WEIGHT[player.rarity] ?? 1)
      return { player, key: random() ** (1 / weight) }
    })
    .sort((a, b) => b.key - a.key)
    .map((entry) => entry.player)
}
