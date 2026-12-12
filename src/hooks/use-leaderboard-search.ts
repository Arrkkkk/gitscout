import { useNavigate, useSearch } from "@tanstack/react-router"

import type { Position, Rarity } from "@/types/player.types"
import type { Language } from "@/constants/language.constants"
import type { CountryFilter } from "@/constants/player-country.constants"
import type { Feature } from "@/schemas/analytics.schema"
import {
  leaderboardSearchDefaults,
  leaderboardSearchSchema
} from "@/schemas/leaderboard-search.schema"
import type {
  ExtraColumn,
  HideableColumn,
  LeaderboardSearch
} from "@/schemas/leaderboard-search.schema"

import { trackFeatureOnce } from "@/lib/analytics"
import { parseExtraColumns, serializeExtraColumns } from "@/helpers/leaderboard/extra-columns"
import {
  parseCountry,
  parseHallOfFame,
  parseLanguage,
  parsePositions,
  parseRarities,
  parseStar,
  parseTeam,
  parseVerified,
  serializeCountry,
  serializeHallOfFame,
  serializeLanguage,
  serializePositions,
  serializeRarities,
  serializeStar,
  serializeTeam,
  serializeVerified
} from "@/helpers/leaderboard/filter-params"
import {
  hideableColumnOf,
  parseHiddenColumns,
  serializeHiddenColumns
} from "@/helpers/leaderboard/hidden-columns"

/** Which table control a search change came from, for its once-per-session count. */
function featureOf(patch: Partial<LeaderboardSearch>): Feature | undefined {
  if ("q" in patch) return "leaderboard_search"
  if ("limit" in patch) return "leaderboard_more"
  if ("sort" in patch || "dir" in patch) return "leaderboard_sort"
  return undefined
}

type Filters = {
  positions: Position[]
  rarities: Rarity[]
  country: CountryFilter | undefined
  language: Language | undefined
  star: boolean
  verified: boolean
  hallOfFame: boolean
  team: boolean
}

/**
 * The table's sort and filter state; reads and writes the URL without knowing which page it's on.
 * The home page and the leaderboard page use the same table.
 */
export function useLeaderboardSearch() {
  const search = leaderboardSearchSchema.parse(useSearch({ strict: false }))
  const navigate = useNavigate()
  const filters: Filters = {
    positions: parsePositions(search.pos),
    rarities: parseRarities(search.rarity),
    country: parseCountry(search.country),
    language: parseLanguage(search.language),
    star: parseStar(search.program),
    verified: parseVerified(search.verified),
    hallOfFame: parseHallOfFame(search.hof),
    team: parseTeam(search.team)
  }

  const extraColumns = parseExtraColumns(search)
  const hiddenColumns = parseHiddenColumns(search)

  const update = (patch: Partial<LeaderboardSearch>, feature = featureOf(patch)) => {
    if (feature) trackFeatureOnce(feature)
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false
    })
  }

  const setFilters = (next: Partial<Filters>) => {
    update(
      {
        pos: serializePositions(next.positions ?? filters.positions),
        rarity: serializeRarities(next.rarities ?? filters.rarities),
        country: serializeCountry("country" in next ? next.country : filters.country),
        language: serializeLanguage("language" in next ? next.language : filters.language),
        program: serializeStar(next.star ?? filters.star),
        verified: serializeVerified(next.verified ?? filters.verified),
        hof: serializeHallOfFame(next.hallOfFame ?? filters.hallOfFame),
        team: serializeTeam(next.team ?? filters.team)
      },
      "leaderboard_filter"
    )
  }

  /** Clears every filter and the search in one navigation, so neither change overwrites the other. */
  const clearFilters = () => {
    update(
      {
        q: undefined,
        pos: serializePositions([]),
        rarity: serializeRarities([]),
        country: serializeCountry(undefined),
        language: serializeLanguage(undefined),
        program: serializeStar(false),
        verified: serializeVerified(false),
        hof: serializeHallOfFame(false),
        team: serializeTeam(false)
      },
      "leaderboard_filter"
    )
  }

  /** Removing the sorted column also returns the table to its default sort. */
  const toggleColumn = (column: ExtraColumn, shown: boolean) => {
    const others = extraColumns.filter((item) => item !== column)
    update(
      {
        cols: serializeExtraColumns(shown ? [...others, column] : others),
        ...(!shown && search.sort === column
          ? { sort: leaderboardSearchDefaults.sort, dir: leaderboardSearchDefaults.dir }
          : {})
      },
      "leaderboard_columns"
    )
  }

  /** Hiding the sorted column also returns the table to its default sort. */
  const toggleHidden = (column: HideableColumn, shown: boolean) => {
    const others = hiddenColumns.filter((item) => item !== column)
    update(
      {
        hide: serializeHiddenColumns(shown ? others : [...others, column]),
        ...(!shown && hideableColumnOf(search.sort) === column
          ? { sort: leaderboardSearchDefaults.sort, dir: leaderboardSearchDefaults.dir }
          : {})
      },
      "leaderboard_columns"
    )
  }

  return {
    search,
    filters,
    extraColumns,
    hiddenColumns,
    update,
    setFilters,
    clearFilters,
    toggleColumn,
    toggleHidden
  }
}
