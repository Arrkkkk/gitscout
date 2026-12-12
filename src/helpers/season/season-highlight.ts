import type { ListPlayer, Position } from "@/types/player.types"
import { LANGUAGE_PAGE_MIN } from "@/constants/language.constants"
import type { Language } from "@/constants/language.constants"
import type { CountryCode } from "@/constants/player-country.constants"

import { playerCountry } from "@/helpers/player-country"
import { playerLanguages, rankedLanguages } from "@/helpers/player-language"
import type { LanguageMix } from "@/helpers/season/season-mentors"
import { similarMatches, similarMatchesFrom } from "@/helpers/similar-matches"

/** A country with fewer developers in the field than this makes a local place meaningless. */
const MIN_FIELD_POOL = 25

/**
 * One more than the cards rated higher, by the unrounded rating as the leaderboard orders them: four cards
 * shown at 88 sit 1st to 4th there, so the recap must not call all four #1. Only an exact tie shares a place.
 */
function placeIn(pool: readonly ListPlayer[], player: ListPlayer): number {
  return pool.filter((other) => other.ovrExact > player.ovrExact).length + 1
}

/** The card's place by rating among the developers of its own field (Frontend, Backend…). */
export type SeasonFieldRank = {
  position: Position
  rank: number
  total: number
  /** The country the place is counted in; null when it is counted among everyone in the field. */
  country: CountryCode | null
  /** The place among everyone in the field too, when the place above is counted in a country. */
  world?: { rank: number; total: number } | null
}

/**
 * The place in the player's field, in their country first and among everyone when the country has too few
 * developers in that field. Ordered like the leaderboard: the unrounded rating breaks a tie in the shown one.
 */
export function seasonFieldRank(player: ListPlayer, all: readonly ListPlayer[]): SeasonFieldRank {
  // The player counts once, whether or not the cached list has them yet.
  const self = player.login.toLowerCase()
  const field = all.filter(
    (other) => other.position === player.position && other.login.toLowerCase() !== self
  )
  const country = playerCountry(player)
  const local = country ? field.filter((other) => playerCountry(other) === country) : []
  const inCountry = country !== undefined && local.length + 1 >= MIN_FIELD_POOL
  const pool = inCountry ? local : field
  return {
    position: player.position,
    rank: placeIn(pool, player),
    total: pool.length + 1,
    country: inCountry ? country : null,
    world: inCountry ? { rank: placeIn(field, player), total: field.length + 1 } : null
  }
}

/** The card's place by rating among the developers of its main language, as on that language's page. */
export type SeasonLanguageRank = {
  language: Language
  rank: number
  total: number
  /** The country the place is counted in; null when it is counted among everyone. */
  country: CountryCode | null
}

/**
 * Counted in the same country as the field place above it, so the two lines on one screen never mix a
 * local and a worldwide place; among everyone when the field place is, or when the country has too few of
 * the language's developers. Null without a main language that has its own page, or when that language has
 * too few developers for a place to mean something. Ordered like the leaderboard.
 */
export function seasonLanguageRank(
  player: ListPlayer,
  all: readonly ListPlayer[],
  fieldCountry: CountryCode | null
): SeasonLanguageRank | null {
  const language = rankedLanguages(player)[0]
  if (!language) return null
  // The player counts once, whether or not the cached list has them yet.
  const self = player.login.toLowerCase()
  const others = all.filter(
    (other) => other.login.toLowerCase() !== self && playerLanguages(other).includes(language)
  )
  const local = fieldCountry ? others.filter((other) => playerCountry(other) === fieldCountry) : []
  const inCountry = fieldCountry !== null && local.length + 1 >= LANGUAGE_PAGE_MIN
  const pool = inCountry ? local : others
  const total = pool.length + 1
  if (total < LANGUAGE_PAGE_MIN) return null
  return {
    language,
    rank: placeIn(pool, player),
    total,
    country: inCountry ? fieldCountry : null
  }
}

/** The closest card for the recap's rival screen, and whether it was picked from the player's country. */
export type SeasonRival = { player: ListPlayer; local: boolean; match: number | null }

/**
 * The profile's first similar developer: the best language match near the player's rating in the same field
 * (the closest rating without language data). A Turkish page prefers players in Türkiye while they match 60%
 * or more, whatever the player's own country; an English page picks among everyone.
 */
export function seasonRival(
  player: ListPlayer,
  all: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>,
  locale: "en" | "tr"
): SeasonRival | null {
  const pick =
    locale === "tr"
      ? similarMatchesFrom(player, all, mixes, "TR", 1)[0]
      : similarMatches(player, all, mixes, 1)[0]
  if (!pick) return null
  return {
    player: pick.player,
    local: locale === "tr" && playerCountry(pick.player) === "TR",
    match: pick.match
  }
}
