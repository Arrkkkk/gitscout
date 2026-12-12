import { queryOptions } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { getAiToolsHidden } from "@/features/account/api/ai-tools-prefs.functions"

/** Under the viewer's key, so signing in or out drops it with the rest of the personal data. */
export const aiToolsHiddenQueryOptions = () =>
  queryOptions({
    queryKey: [...viewerKeys.all, "ai-tools-hidden"] as const,
    queryFn: ({ signal }) => getAiToolsHidden({ signal }),
    staleTime: 5 * 60_000
  })
