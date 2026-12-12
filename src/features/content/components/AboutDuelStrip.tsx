import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Swords } from "lucide-react"

import { EXAMPLE_LOGINS } from "@/constants/example-players.constants"

import { getLangParam } from "@/helpers/localized-url"

import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/** The two example players the strip pits against each other: the middle of the home page's examples. */
const [, , LEFT, RIGHT] = EXAMPLE_LOGINS

/**
 * A second house ad, after the FAQ: two real cards face to face and a link to that duel. It shares the card
 * strip's query, so it costs no request of its own.
 */
export function AboutDuelStrip() {
  const { data: players = [] } = useQuery(playersByLoginQueryOptions(EXAMPLE_LOGINS))
  const left = players.find((player) => player.login.toLowerCase() === LEFT)
  const right = players.find((player) => player.login.toLowerCase() === RIGHT)
  if (!left || !right) return null

  return (
    <aside
      aria-label={m.about_strip_duel_label()}
      className="surface flex max-w-3xl flex-col gap-4 p-4 sm:flex-row-reverse sm:items-center sm:gap-6"
    >
      <div className="flex flex-col gap-2 sm:flex-1">
        <p className="font-semibold text-balance">{m.about_strip_duel_title()}</p>
        <p className="text-sm text-pretty text-muted-foreground">{m.about_strip_duel_body()}</p>
        <Link
          to="/{-$lang}/vs/$left/$right"
          params={{ lang: getLangParam(), left: left.login, right: right.login }}
          className={buttonVariants({ size: "sm", className: "mt-1 self-start" })}
        >
          <Swords aria-hidden />
          {m.about_strip_duel_cta({ left: left.name, right: right.name })}
        </Link>
      </div>
      <div className="flex items-center justify-center gap-3">
        <div className="w-24">
          <MiniPlayerCard player={left} />
        </div>
        <span aria-hidden className="font-mono text-sm font-bold text-muted-foreground uppercase">
          {m.duel_vs()}
        </span>
        <div className="w-24">
          <MiniPlayerCard player={right} />
        </div>
      </div>
    </aside>
  )
}
