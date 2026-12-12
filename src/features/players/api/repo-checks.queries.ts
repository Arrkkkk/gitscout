import { queryOptions } from "@tanstack/react-query"

import { getRepoChecks } from "@/features/players/api/repo-checks.functions"
import { viewerKeys } from "@/api/auth.queries"

/** Under the viewer's key: the list is personal, so signing in or out drops it. */
export const repoChecksQueryOptions = (login: string) =>
  queryOptions({
    queryKey: [...viewerKeys.all, "repo-checks", login.toLowerCase()] as const,
    queryFn: ({ signal }) => getRepoChecks({ data: { login }, signal }),
    staleTime: 10 * 60_000
  })
