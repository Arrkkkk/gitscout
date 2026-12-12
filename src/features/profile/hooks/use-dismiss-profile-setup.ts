import { useMutation, useQueryClient } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { dismissProfileSetup } from "@/api/account.functions"

/** Saves that the owner closed the profile setup box, then refreshes the viewer that decides whether it's offered. */
export function useDismissProfileSetup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => dismissProfileSetup(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: viewerKeys.all })
  })
}
