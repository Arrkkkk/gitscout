import { useQueries } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowUpRight, Star } from "lucide-react"

import {
  GITHUB_STAR_LOGIN_BATCHES,
  GITHUB_STARS_PROGRAM_URL
} from "@/constants/github-star.constants"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { CardShowcase } from "@/components/shared/player/CardShowcase"
import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/**
 * Showcase of every GitHub Stars member's card, in name order.
 * Members without a Gitscout card yet are left out rather than shown as placeholders.
 */
export function GithubStarsPage() {
  const lang = getLangParam()
  const cards = useQueries({
    queries: GITHUB_STAR_LOGIN_BATCHES.map((logins) => playersByLoginQueryOptions(logins)),
    combine: (results) =>
      results
        .flatMap((result) => result.data ?? [])
        .sort((a, b) => a.name.localeCompare(b.name, lang))
        .map((player) => ({ player, occasion: "github-star" as const }))
  })

  return (
    <CardShowcase
      title={m.github_stars_title()}
      lead={m.github_stars_lead()}
      cards={cards}
      links={
        <>
          {/* The leaderboard has the same people behind its GitHub Star filter, for comparing scores. */}
          <Link
            to="/{-$lang}/leaderboard"
            params={{ lang }}
            search={{ program: "star" }}
            className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
          >
            <Star aria-hidden />
            {m.github_stars_on_leaderboard()}
          </Link>
          {/* GitHub's own member list, so anyone can check who is in the program. */}
          <a
            href={GITHUB_STARS_PROGRAM_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent({
                name: "outbound_clicked",
                target: "github_stars_program",
                placement: "github_stars"
              })
            }
            className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
          >
            {m.github_stars_program_link()}
            <ArrowUpRight aria-hidden />
            <span className="sr-only"> {m.new_tab()}</span>
          </a>
        </>
      }
    />
  )
}
