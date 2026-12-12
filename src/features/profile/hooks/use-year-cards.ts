import { useQuery } from "@tanstack/react-query"

import { useViewer } from "@/hooks/use-viewer"

import { myYearCardsQueryOptions } from "@/features/profile/api/year-cards.queries"

export function useMyYearCards() {
  const { data: viewer } = useViewer()
  return useQuery({ ...myYearCardsQueryOptions(), enabled: Boolean(viewer) })
}
