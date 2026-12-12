import { useQueryClient } from "@tanstack/react-query"

import { playerQueryOptions } from "@/api/players.queries"

/** Prefetches a player page's data in the background so the switch to a duel opens without waiting. */
export function usePrefetchPlayer() {
  const queryClient = useQueryClient()
  return (login: string) => {
    void queryClient.prefetchQuery(playerQueryOptions(login))
  }
}
