import { queryOptions } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { getRepoChecks } from "@/features/profile/api/repo-checks.functions"

/** Under the viewer's key: the list is personal, so signing in or out drops it. */
export const repoChecksQueryOptions = (login: string) =>
  queryOptions({
    queryKey: [...viewerKeys.all, "repo-checks", login.toLowerCase()] as const,
    queryFn: ({ signal }) => getRepoChecks({ data: { login }, signal }),
    staleTime: 10 * 60_000
  })
