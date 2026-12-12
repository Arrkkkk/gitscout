import type {
  LeaderboardFacets,
  LeaderboardPlayer,
  LeaderboardSlice,
  ListPlayer,
  RankedPlayer,
  Rarity
} from "@/types/player.types"
import { UNKNOWN_COUNTRY } from "@/constants/player-country.constants"
import { POSITIONS } from "@/schemas/leaderboard-search.schema"
import type { LeaderboardSearch } from "@/schemas/leaderboard-search.schema"

import { creatorCardFor } from "@/helpers/card/creator-card"
import { isGithubStar } from "@/helpers/github-star"
import { extraColumnValue, isSortableExtraColumn } from "@/helpers/leaderboard/extra-columns"
import {
  parseCountry,
  parseHallOfFame,
  parseLanguage,
  parsePositions,
  parseRarities,
  parseStar,
  parseTeam,
  parseVerified
} from "@/helpers/leaderboard/filter-params"
import { countPlayerCountries, playerCountryFilter } from "@/helpers/player-country"
import { countPlayerLanguages, playerLanguages } from "@/helpers/player-language"
import { matchesPlayer } from "@/helpers/search-text"

import type { Locale } from "@/paraglide/runtime.js"

type QueryParams = Pick<
  LeaderboardSearch,
  | "q"
  | "pos"
  | "rarity"
  | "country"
  | "language"
  | "program"
  | "verified"
  | "hof"
  | "team"
  | "sort"
  | "dir"
  | "limit"
>

/** Mirrors TanStack Table's basic comparator so server order matches what the table used to show. */
function compareBasic(a: string | number, b: string | number): number {
  return a === b ? 0 : a > b ? 1 : -1
}

function sortValue(player: LeaderboardPlayer, sort: QueryParams["sort"]): string | number {
  switch (sort) {
    case "ovr":
      return player.ovrExact
    // Same as TanStack's `text` sort function: lowercased string comparison.
    case "name":
      return player.name.toLowerCase()
    case "position":
      return player.position.toLowerCase()
    default:
      if (isSortableExtraColumn(sort)) return extraColumnValue(player, sort)
      return player.stats[sort].value
  }
}

type FilterParams = Pick<
  QueryParams,
  "pos" | "rarity" | "country" | "language" | "program" | "verified" | "hof" | "team"
>

/** The players the leaderboard's filters keep, in their incoming order; the search is not a filter. */
export function filterPlayers<T extends ListPlayer>(
  players: readonly T[],
  params: FilterParams
): T[] {
  const positions = parsePositions(params.pos)
  const rarities = parseRarities(params.rarity)
  const country = parseCountry(params.country)
  const language = parseLanguage(params.language)
  const star = parseStar(params.program)
  const verified = parseVerified(params.verified)
  const hallOfFame = parseHallOfFame(params.hof)
  const team = parseTeam(params.team)

  return players.filter(
    (player) =>
      (positions.length === 0 || positions.includes(player.position)) &&
      (rarities.length === 0 || rarities.includes(player.rarity)) &&
      (country === undefined || playerCountryFilter(player) === country) &&
      (language === undefined || playerLanguages(player).includes(language)) &&
      (!star || isGithubStar(player.login)) &&
      (!verified || player.verified === true) &&
      (!hallOfFame || creatorCardFor(player.login) !== undefined) &&
      (!team || player.cardTeam !== undefined)
  )
}

/**
 * Filters, sorts, ranks, searches and slices the leaderboard, in that order. The rank is the position inside
 * the filtered pool in the current sort and ignores the search, so a searched player keeps their real rank.
 * Ties keep the OVR order, like the table's stable sort did.
 */
export function queryLeaderboard(
  players: readonly LeaderboardPlayer[],
  params: QueryParams,
  locale: Locale
): LeaderboardSlice {
  const pool = filterPlayers(players, params)

  const direction = params.dir === "desc" ? -1 : 1
  const ranked: RankedPlayer[] = pool
    .map((player, index) => ({ player, index, value: sortValue(player, params.sort) }))
    .sort((a, b) => direction * compareBasic(a.value, b.value) || a.index - b.index)
    .map((entry, index) => ({ ...entry.player, rank: index + 1 }))

  const query = params.q ?? ""
  const matched = ranked.filter((player) => matchesPlayer(player, query, locale))

  return { players: matched.slice(0, params.limit), matched: matched.length, total: players.length }
}

/**
 * Filter options and summary counts. The country and language menus count what picking an option would list:
 * every other filter applies, the menu's own doesn't. The search is left out, as it is from the ranks. The rest
 * is taken from the whole list.
 */
export function leaderboardFacets(
  players: readonly ListPlayer[],
  params: FilterParams = {}
): LeaderboardFacets {
  const count = (rarity: Rarity) => players.filter((player) => player.rarity === rarity).length
  const rarityCounts = {
    icon: count("icon"),
    gold: count("gold"),
    silver: count("silver"),
    bronze: count("bronze")
  } satisfies Record<Rarity, number>
  const countryPool = filterPlayers(players, { ...params, country: undefined })
  const languagePool = filterPlayers(players, { ...params, language: undefined })
  const { countries, unknown } = countPlayerCountries(countryPool)
  const country = parseCountry(params.country)
  const language = parseLanguage(params.language)
  const languages = countPlayerLanguages(languagePool)
  // The picked option stays in its menu even when the other filters leave it empty.
  if (
    country !== undefined &&
    country !== UNKNOWN_COUNTRY &&
    !countries.some((entry) => entry.country === country)
  ) {
    countries.push({ country, count: 0 })
  }
  if (language !== undefined && !languages.some((entry) => entry.language === language)) {
    languages.push({ language, count: 0 })
  }
  return {
    total: players.length,
    rarityCounts,
    positions: POSITIONS.filter((position) =>
      players.some((player) => player.position === position)
    ),
    hasStars: players.some((player) => isGithubStar(player.login)),
    hasVerified: players.some((player) => player.verified === true),
    hasHallOfFame: players.some((player) => creatorCardFor(player.login) !== undefined),
    hasTeam: players.some((player) => player.cardTeam !== undefined),
    countries,
    unknownCountry: unknown,
    countryTotal: countryPool.length,
    languages,
    languageTotal: languagePool.length
  }
}
