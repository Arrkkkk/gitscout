import { useMutation, useQueryClient } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { updateBirthDate } from "@/api/account.functions"
import { playerKeys } from "@/api/query-keys"

/** Saves the birth date; settings and the profile card are reloaded. */
export function useUpdateBirthDate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (birthDate: string) => updateBirthDate({ data: { birthDate } }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: viewerKeys.all }),
        queryClient.invalidateQueries({ queryKey: playerKeys.details() })
      ])
  })
}
