import { useSuspenseQuery } from "@tanstack/react-query"

import { homeQueryOptions } from "@/api/players.queries"

export function useHome() {
  return useSuspenseQuery(homeQueryOptions())
}
