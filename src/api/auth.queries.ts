import { queryOptions } from "@tanstack/react-query"

import { getViewer } from "@/api/auth.functions"

export const viewerKeys = {
  all: ["viewer"] as const
}

/** The sign-in state is not needed for the first paint; even if the page is cached, no person-specific data enters the HTML. */
export const viewerQueryOptions = () =>
  queryOptions({
    queryKey: viewerKeys.all,
    queryFn: ({ signal }) => getViewer({ signal }),
    staleTime: 5 * 60_000
  })
