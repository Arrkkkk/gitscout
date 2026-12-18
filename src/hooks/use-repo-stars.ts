import { useQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"

import { repoStarsQueryOptions } from "@/api/repo-stars.queries"

/**
 * The repo's star count, or `undefined` until the page has hydrated. The server draws the page before the
 * count arrives, while the browser often has it by its first render; showing it only after hydration keeps
 * both first renders the same, so React does not throw the server's HTML away (hydration error #418).
 */
export function useRepoStars(): number | undefined {
  const hydrated = useHydrated()
  const { data } = useQuery(repoStarsQueryOptions())
  return hydrated && typeof data === "number" ? data : undefined
}
