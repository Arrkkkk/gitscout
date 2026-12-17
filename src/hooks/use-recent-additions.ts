import { useSuspenseQuery } from "@tanstack/react-query"

import { recentAdditionsQueryOptions } from "@/api/players.queries"

export function useRecentAdditions() {
  return useSuspenseQuery(recentAdditionsQueryOptions())
}
