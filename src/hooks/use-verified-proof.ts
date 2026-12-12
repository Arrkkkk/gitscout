import { useSuspenseQuery } from "@tanstack/react-query"

import { verifiedProofQueryOptions } from "@/api/players.queries"

export function useVerifiedProof() {
  return useSuspenseQuery(verifiedProofQueryOptions())
}
