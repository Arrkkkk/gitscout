import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { EmailPrefsInput } from "@/schemas/email-prefs.schema"

import { updateEmailPrefs } from "@/api/email-prefs.functions"
import { emailPrefsQueryOptions } from "@/api/email-prefs.queries"

/** Saves the owner's email choices, then rereads them. */
export function useUpdateEmailPrefs() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (prefs: EmailPrefsInput) => updateEmailPrefs({ data: prefs }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: emailPrefsQueryOptions().queryKey })
  })
}
