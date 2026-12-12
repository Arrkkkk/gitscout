import { useQuery } from "@tanstack/react-query"

import { aiToolsHiddenQueryOptions } from "@/features/accounts/api/ai-tools-prefs.queries"

/** Whether the verified owner hid the AI assist card; false while loading or for anyone else. */
export function useAiToolsHidden() {
  const { data, isSuccess } = useQuery(aiToolsHiddenQueryOptions())
  return { hidden: data ?? false, loaded: isSuccess && data !== null }
}
