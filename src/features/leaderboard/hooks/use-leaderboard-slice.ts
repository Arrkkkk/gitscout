import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { showsTrend } from "@/helpers/leaderboard/extra-columns"
import { showsChange } from "@/helpers/leaderboard/hidden-columns"

import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { leaderboardSliceQueryOptions } from "@/api/players.queries"
import { getLocale } from "@/paraglide/runtime.js"

/** Typing pauses this long before the search goes to the server. */
const SEARCH_DEBOUNCE_MS = 250

/**
 * The leaderboard page the URL asks for, filtered and sorted on the server. While the next page loads the
 * previous one stays on screen, so typing or sorting never flashes an empty table.
 */
export function useLeaderboardSlice() {
  const { search } = useLeaderboardSearch()
  const q = useDebouncedValue(search.q, SEARCH_DEBOUNCE_MS)
  const { pos, rarity, country, language, program, verified, hof, team, sort, dir, limit } = search
  return useQuery({
    ...leaderboardSliceQueryOptions({
      q,
      pos,
      rarity,
      country,
      language,
      program,
      verified,
      hof,
      team,
      sort,
      dir,
      limit,
      trend: showsTrend(search.cols),
      change: showsChange(search.hide),
      locale: getLocale()
    }),
    placeholderData: keepPreviousData
  })
}
