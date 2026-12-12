import { queryOptions } from "@tanstack/react-query"

import { getOwnerProgress } from "@/features/players/api/owner-progress.functions"
import { viewerKeys } from "@/api/auth.queries"

/** Under the viewer's key, so signing in or out drops it with the rest of the personal data. */
export const ownerProgressQueryOptions = () =>
  queryOptions({
    queryKey: [...viewerKeys.all, "owner-progress"] as const,
    queryFn: ({ signal }) => getOwnerProgress({ signal }),
    // Snapshots come monthly and views add up slowly; one read per visit is plenty.
    staleTime: 10 * 60_000
  })
