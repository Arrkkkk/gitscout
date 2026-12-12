import { useQueries } from "@tanstack/react-query"

import { playerQueryOptions } from "@/api/players.queries"

/**
 * Which of these usernames have no card, for a page that failed because one is missing. Each is asked once more
 * without retries; the list stays empty until every answer is in.
 */
export function useMissingPlayers(logins: readonly string[]) {
  return useQueries({
    queries: logins.map((login) => ({ ...playerQueryOptions(login), retry: false })),
    combine: (results) =>
      results.some((result) => result.isPending)
        ? []
        : logins.filter((_, index) => results[index]?.isError === true)
  })
}
