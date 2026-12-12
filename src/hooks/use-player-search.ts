import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { useDebouncedValue } from "@/hooks/use-debounced-value"

import { playerSearchQueryOptions } from "@/api/players.queries"
import { getLocale } from "@/paraglide/runtime.js"

/** Typing pauses this long before the search goes to the server. */
const SEARCH_DEBOUNCE_MS = 200

/**
 * Server-side player search for pickers; earlier results stay while the next ones load. `current` says whether
 * the results are for what is typed now, not for an earlier query still on screen.
 */
export function usePlayerSearch(query: string, exclude: readonly string[] = []) {
  const typed = query.trim()
  const q = useDebouncedValue(typed, SEARCH_DEBOUNCE_MS)
  const result = useQuery({
    ...playerSearchQueryOptions({ q, exclude: [...exclude].sort(), locale: getLocale() }),
    placeholderData: keepPreviousData
  })
  return { ...result, current: q === typed && result.isSuccess && !result.isPlaceholderData }
}
