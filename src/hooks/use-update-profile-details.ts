import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { ProfileDetailsInput } from "@/schemas/profile.schema"

import { viewerKeys } from "@/lib/auth.queries"

import { updateProfileDetails } from "@/api/account.functions"
import { playerKeys } from "@/api/query-keys"

/**
 * Saves city, gender, dream team, favorite team and the persistent card face. Along with settings, player
 * details are refreshed too: the profile page reads the persistent card face from there and it stays fresh in the cache for a day.
 */
export function useUpdateProfileDetails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details: ProfileDetailsInput) => updateProfileDetails({ data: details }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: viewerKeys.all }),
        queryClient.invalidateQueries({ queryKey: playerKeys.details() })
      ])
  })
}
