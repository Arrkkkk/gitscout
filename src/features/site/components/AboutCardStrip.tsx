import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { EXAMPLE_LOGINS } from "@/constants/example-players.constants"

import { getLangParam } from "@/helpers/localized-url"

import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/**
 * A small house ad between the About sections: a row of real cards and a call to make your own. It reads the
 * same well-known players as the home page's examples, from the cached list, and draws nothing until they load.
 */
export function AboutCardStrip() {
  const { data: players = [] } = useQuery(playersByLoginQueryOptions(EXAMPLE_LOGINS))
  if (players.length === 0) return null

  return (
    <aside
      aria-label={m.about_strip_cards_label()}
      className="surface flex max-w-3xl flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6"
    >
      <div className="flex flex-col gap-2 sm:w-52 sm:shrink-0">
        <p className="font-semibold text-balance">{m.about_strip_cards_title()}</p>
        <p className="text-sm text-pretty text-muted-foreground">{m.about_strip_cards_body()}</p>
        <Link
          to="/{-$lang}"
          params={{ lang: getLangParam() }}
          className={buttonVariants({ size: "sm", className: "mt-1 self-start" })}
        >
          {m.about_strip_cards_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:flex-1 sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0">
        {players.map((player) => (
          <li key={player.login} className="w-24 shrink-0 snap-start sm:w-auto">
            <MiniPlayerCard player={player} />
          </li>
        ))}
      </ul>
    </aside>
  )
}
