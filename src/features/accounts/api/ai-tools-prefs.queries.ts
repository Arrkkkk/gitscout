import { queryOptions } from "@tanstack/react-query"

import { getAiToolsHidden } from "@/features/accounts/api/ai-tools-prefs.functions"
import { viewerKeys } from "@/api/auth.queries"

/** Under the viewer's key, so signing in or out drops it with the rest of the personal data. */
export const aiToolsHiddenQueryOptions = () =>
  queryOptions({
    queryKey: [...viewerKeys.all, "ai-tools-hidden"] as const,
    queryFn: ({ signal }) => getAiToolsHidden({ signal }),
    staleTime: 5 * 60_000
  })
