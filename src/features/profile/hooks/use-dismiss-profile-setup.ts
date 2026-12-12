import { useMutation, useQueryClient } from "@tanstack/react-query"

import { dismissProfileSetup } from "@/api/account.functions"
import { viewerKeys } from "@/api/auth.queries"

/** Saves that the owner closed the profile setup box, then refreshes the viewer that decides whether it's offered. */
export function useDismissProfileSetup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => dismissProfileSetup(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: viewerKeys.all })
  })
}
