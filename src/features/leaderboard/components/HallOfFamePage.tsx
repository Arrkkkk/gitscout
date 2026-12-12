import { useQueries } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Trophy } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARDS, CREATOR_LOGIN_BATCHES } from "@/constants/creator-cards.constants"

import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"
import { getLangParam } from "@/helpers/localized-url"

import { CardShowcase } from "@/components/shared/player/CardShowcase"
import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/**
 * Hall of Fame: the creators' signature cards, in technology order. Live Gitscout profiles are
 * preferred; a creator whose card is not loaded yet falls back to the stored one.
 */
export function HallOfFamePage() {
  const lang = getLangParam()
  const livePlayers = useQueries({
    queries: CREATOR_LOGIN_BATCHES.map((logins) => playersByLoginQueryOptions(logins)),
    combine: (results) => results.flatMap((result) => result.data ?? [])
  })

  const byLogin = new Map<string, ListPlayer>(
    livePlayers.map((player) => [player.login.toLowerCase(), player])
  )
  const cards = CREATOR_CARDS.map((creator) => ({
    player: byLogin.get(creator.login.toLowerCase()) ?? toFallbackCreatorPlayer(creator),
    occasion: creator.id,
    style: { "--frame-2": creator.theme.line }
  }))

  return (
    <CardShowcase
      title={m.hall_of_fame_title()}
      lead={m.hall_of_fame_lead()}
      cards={cards}
      links={
        // The creators also have a filter on the leaderboard; this opens it, so they can be compared there.
        <Link
          to="/{-$lang}/leaderboard"
          params={{ lang }}
          search={{ hof: 1 }}
          className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
        >
          <Trophy aria-hidden />
          {m.hall_of_fame_on_leaderboard()}
        </Link>
      }
    />
  )
}
