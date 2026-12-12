import { useQuery } from "@tanstack/react-query"

import { emailPrefsQueryOptions } from "@/api/email-prefs.queries"

/** The signed-in owner's saved email choices; off while loading, signed out, or when `enabled` is false. */
export function useEmailPrefs(enabled = true) {
  const { data, isSuccess } = useQuery({ ...emailPrefsQueryOptions(), enabled })
  return {
    prefs: { weekly: data?.weekly ?? false, news: data?.news ?? false },
    loaded: isSuccess && data !== null
  }
}
