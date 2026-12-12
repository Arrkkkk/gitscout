import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { LeagueStory } from "@/features/leagues/components/LeagueStory"
import * as m from "@/paraglide/messages.js"

/**
 * The home page's invitation to the leagues: a made-up league that plays out a month. It never
 * reads the session, so the cached page is the same for everyone; signing in happens on the league page.
 */
export function HomeLeague() {
  return (
    // A panel of the home "play" pair: the animated league tells the steps, so only the link is left.
    <section
      className="row-span-2 grid grid-rows-subgrid gap-4"
      aria-labelledby="home-league-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:flex-nowrap">
        <div className="flex max-w-md min-w-0 flex-col gap-1">
          <h2 id="home-league-heading" className="text-xl font-semibold">
            {m.league_board_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">{m.league_board_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/league"
          params={{ lang: getLangParam() }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_league" })}
          className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0" })}
        >
          {m.home_league_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <LeagueStory fill className="h-full max-w-none" />
    </section>
  )
}
