import { useSuspenseQuery } from "@tanstack/react-query"

import { topQueryOptions } from "@/api/players.queries"

export function useTop(slug: string) {
  return useSuspenseQuery(topQueryOptions(slug))
}
