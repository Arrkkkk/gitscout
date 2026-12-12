import { queryOptions } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { getEmailPrefs } from "@/api/email-prefs.functions"

/** Under the viewer's key, so signing in or out drops it with the rest of the personal data. */
export const emailPrefsQueryOptions = () =>
  queryOptions({
    queryKey: [...viewerKeys.all, "email-prefs"] as const,
    queryFn: ({ signal }) => getEmailPrefs({ signal }),
    staleTime: 5 * 60_000
  })
