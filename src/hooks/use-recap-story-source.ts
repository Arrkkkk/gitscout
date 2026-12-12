import { useLocation } from "@tanstack/react-router"

import type { RecapStorySource } from "@/schemas/analytics.schema"

/**
 * What the recap's home page hands on to a story it opens: the menu or the hero when it was reached through
 * one of them, otherwise the home page itself.
 */
export function useRecapStorySource(): RecapStorySource {
  return useLocation({ select: (location) => location.state.recapEntry ?? "landing" })
}
