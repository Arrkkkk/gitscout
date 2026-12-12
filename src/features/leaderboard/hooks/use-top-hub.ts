import { useSuspenseQuery } from "@tanstack/react-query"

import { topHubQueryOptions } from "@/api/players.queries"

export function useTopHub() {
  return useSuspenseQuery(topHubQueryOptions())
}
