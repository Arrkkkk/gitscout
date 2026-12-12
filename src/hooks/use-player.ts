import { useSuspenseQuery } from "@tanstack/react-query"

import { playerQueryOptions } from "@/api/players.queries"

export function usePlayer(username: string) {
  return useSuspenseQuery(playerQueryOptions(username))
}
