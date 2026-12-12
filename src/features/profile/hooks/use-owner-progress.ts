import { useQuery } from "@tanstack/react-query"

import { ownerProgressQueryOptions } from "@/features/profile/api/owner-progress.queries"

/** The signed-in owner's progress for their own profile; nothing is fetched while `enabled` is false. */
export function useOwnerProgress(enabled: boolean) {
  return useQuery({ ...ownerProgressQueryOptions(), enabled })
}
