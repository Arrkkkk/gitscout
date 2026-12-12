import { queryOptions } from "@tanstack/react-query"

import { getMyYearCards } from "@/features/profile/api/year-cards.functions"
import { yearCardKeys } from "@/api/query-keys"

/** Only for signed-in people and only in the browser, so nothing personal ends up in the HTML. */
export const myYearCardsQueryOptions = () =>
  queryOptions({
    queryKey: yearCardKeys.mine(),
    queryFn: ({ signal }) => getMyYearCards({ signal }),
    // Kept cards never change; a new one appears once a year.
    staleTime: 60 * 60_000
  })
