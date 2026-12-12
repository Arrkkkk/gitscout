import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateAiToolsHidden } from "@/features/accounts/api/ai-tools-prefs.functions"
import { aiToolsHiddenQueryOptions } from "@/features/accounts/api/ai-tools-prefs.queries"

/** Saves whether the owner's AI assist card is hidden, then rereads it. */
export function useUpdateAiToolsHidden() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (hidden: boolean) => updateAiToolsHidden({ data: { hidden } }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: aiToolsHiddenQueryOptions().queryKey })
  })
}
