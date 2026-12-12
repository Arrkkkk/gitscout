import { useSuspenseQuery } from "@tanstack/react-query"

import { specialCardsSampleQueryOptions } from "@/api/players.queries"

export function useSpecialCardsSample() {
  return useSuspenseQuery(specialCardsSampleQueryOptions())
}
