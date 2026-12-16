import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import type { WeeklyRisers } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { buttonVariants } from "@/components/ui/button"
import { RiserItem } from "@/features/leaderboard/components/RiserItem"
import * as m from "@/paraglide/messages.js"

/** The week's biggest risers on the home page, linking to the full list; hidden in a week with none. */
export function HomeRisers({ risers }: { risers: WeeklyRisers | undefined }) {
  if (!risers || risers.entries.length === 0) return null

  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-risers-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl flex-col gap-1">
          <h2 id="home-risers-heading" className="text-xl font-semibold text-balance">
            {m.home_risers_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">{m.home_risers_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/risers"
          params={{ lang: getLangParam() }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_risers" })}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.home_risers_all({ count: number(risers.total) })}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      {/* Scrolls on its own on narrow screens; eight cards fit one row on wide ones, like the other strips. */}
      <ul className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0 lg:pb-0">
        {risers.entries.map((entry) => (
          <li
            key={entry.player.login}
            className="flex w-28 shrink-0 snap-start flex-col gap-1.5 lg:w-auto"
          >
            <RiserItem {...entry} />
          </li>
        ))}
      </ul>
    </section>
  )
}
