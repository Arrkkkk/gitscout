import { useQuery } from "@tanstack/react-query"

import { playerCountry } from "@/helpers/player-country"

import { playerQueryOptions } from "@/api/players.queries"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * Same-position players closest in score to `login`; a Turkish page suggests players in Türkiye first
 * when the picked player is from Türkiye.
 * A Hall of Fame creator is matched with the creators closest in score instead.
 * Nothing is fetched until someone is picked.
 */
export function useRivals(login: string | undefined) {
  const isTurkish = getLocale() === "tr"
  return useQuery({
    ...playerQueryOptions(login ?? ""),
    enabled: login !== undefined,
    select: (player) => {
      if (player.similarCreators.length > 0) return player.similarCreators
      return (isTurkish && playerCountry(player) === "TR" ? player.similarTr : player.similar).map(
        (match) => match.player
      )
    }
  })
}
