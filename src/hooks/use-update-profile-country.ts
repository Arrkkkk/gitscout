import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { CountryCode } from "@/constants/player-country.constants"

import { updateProfileCountry } from "@/api/account.functions"
import { viewerKeys } from "@/api/auth.queries"
import { playerKeys } from "@/api/query-keys"

/** Saves one's own country; settings, profile and lists are reloaded. */
export function useUpdateProfileCountry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (country: CountryCode | null) => updateProfileCountry({ data: { country } }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: viewerKeys.all }),
        queryClient.invalidateQueries({ queryKey: playerKeys.all })
      ])
  })
}
