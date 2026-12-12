import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import type { SimilarMatch } from "@/helpers/similar-matches"

import { DuelSwordsIcon } from "@/features/profile/components/DuelSwordsIcon"
import {
  SUGGESTION_BUTTON,
  SUGGESTION_FOCUS_RING,
  SUGGESTION_ROW,
  SuggestionCard,
  SuggestionLanguages,
  SuggestionMatch
} from "@/features/profile/components/SuggestionCard"
import * as m from "@/paraglide/messages.js"

type SimilarPlayersProps = {
  /** The profile being viewed; the duel buttons put them on the home side. */
  login: string
  players: SimilarMatch[]
}

/**
 * A light "where to next" row: same-position developers near the score, the most alike first, each with the
 * languages both write, how alike they are and a duel button. Phones scroll the row sideways.
 */
export function SimilarPlayers({ login, players }: SimilarPlayersProps) {
  if (players.length === 0) return null
  const lang = getLangParam()

  return (
    <section aria-labelledby="similar-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="similar-heading" className="text-xl font-semibold">
          {m.similar_title()}
        </h2>
        {/* Without language data the row is only the closest ratings. */}
        <p className="text-sm text-balance text-muted-foreground">
          {players.some(({ match }) => match !== null) ? m.similar_text() : m.similar_text_rating()}
        </p>
      </div>
      <ul className={SUGGESTION_ROW}>
        {players.map(({ player, shared, match }) => (
          <SuggestionCard
            key={player.login}
            player={player}
            showLogin={match === null}
            action={
              <>
                <Link
                  to="/{-$lang}/vs/$left/$right"
                  params={{ lang, left: login, right: player.login }}
                  aria-label={m.similar_duel({ name: player.name })}
                  onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_similar" })}
                  className={cn(
                    SUGGESTION_BUTTON,
                    "duel-trigger",
                    match !== null && "min-w-0 flex-1",
                    SUGGESTION_FOCUS_RING
                  )}
                >
                  <DuelSwordsIcon />
                  {m.similar_duel_short()}
                </Link>
                {match !== null ? <SuggestionMatch match={match} /> : null}
              </>
            }
          >
            <SuggestionLanguages languages={shared} />
          </SuggestionCard>
        ))}
      </ul>
    </section>
  )
}
