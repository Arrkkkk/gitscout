import { useSuspenseQuery } from "@tanstack/react-query"

import { seasonQueryOptions } from "@/api/players.queries"
import { getLocale } from "@/paraglide/runtime.js"

/** The recap in the page's language, which the route already loaded on the server under the same key. */
export function useSeason(username: string, year?: number) {
  return useSuspenseQuery(seasonQueryOptions(username, year, getLocale()))
}
