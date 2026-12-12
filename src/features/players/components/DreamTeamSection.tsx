import { Link } from "@tanstack/react-router"

import type { ListPlayer } from "@/types/player.types"

import { getLangParam } from "@/helpers/localized-url"

import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import * as m from "@/paraglide/messages.js"

type DreamTeamSectionProps = {
  /** Whose profile this is. */
  owner: { login: string; name: string }
  /** The owner's picks in order; empty when they haven't picked any. */
  players: ListPlayer[]
}

/**
 * The profile owner's dream team as medium cards, each opening that player's profile; hidden with no picks.
 * The prompts to build one and to start a league are in `ProfilePrompts`, at the foot of the page.
 */
export function DreamTeamSection({ owner, players }: DreamTeamSectionProps) {
  if (players.length === 0) return null

  return (
    <section aria-labelledby="dream-team-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="dream-team-heading" className="text-xl font-semibold">
          {m.dream_team_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">
          {m.dream_team_lead({ name: owner.name })}
        </p>
      </div>

      {/* Phones: one row that scrolls sideways and snaps per card, like "Recently added"; the next card
          peeks in so the swipe is obvious. Wide screens: all five side by side. */}
      <ol className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
        {players.map((player) => (
          <li key={player.login} className="w-40 shrink-0 snap-start lg:w-auto">
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang: getLangParam(), username: player.login }}
              aria-label={m.duel_open_card({ name: player.name })}
              className="card-lift block rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <PlayerCardMedium player={player} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
