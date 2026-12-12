import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import type { StatKey } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { statLabel } from "@/helpers/player-text"
import type { SeasonMentor, SeasonMentors } from "@/helpers/season/season-mentors"

import {
  SUGGESTION_BUTTON,
  SUGGESTION_FOCUS_RING,
  SUGGESTION_ROW,
  SuggestionCard,
  SuggestionLanguages,
  SuggestionMatch
} from "@/features/players/components/SuggestionCard"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ProfileMentorsProps = {
  /** The profile's own scores, quoted when the names were picked for its gaps. */
  stats: Record<StatKey, { value: number }>
  mentors: SeasonMentors
}

/**
 * The recap's people to learn from, under the similar developers: the same names, each with why they were
 * picked (the languages both write, and the strengths they share or their scores in the card's gaps).
 */
export function ProfileMentors({ stats, mentors }: ProfileMentorsProps) {
  if (mentors.list.length === 0) return null
  const lang = getLangParam()
  const list = new Intl.ListFormat(getLocale(), { type: "conjunction" })
  const gapScores = list.format(
    mentors.gaps.map((stat) => `${statLabel(stat)} (${stats[stat].value})`)
  )

  return (
    <section aria-labelledby="mentors-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="mentors-heading" className="text-xl font-semibold">
          {m.profile_mentors_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">
          {mentors.gaps.length > 0
            ? m.profile_mentors_gaps_text({ gaps: gapScores })
            : m.profile_mentors_text()}
        </p>
      </div>
      <ul className={SUGGESTION_ROW}>
        {mentors.list.map((mentor) => (
          <SuggestionCard
            key={mentor.player.login}
            player={mentor.player}
            showLogin={false}
            action={
              <>
                <Link
                  to="/{-$lang}/u/$username"
                  params={{ lang, username: mentor.player.login }}
                  aria-label={m.profile_mentors_view({ login: mentor.player.login })}
                  onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_mentor" })}
                  className={cn(SUGGESTION_BUTTON, "min-w-0 flex-1", SUGGESTION_FOCUS_RING)}
                >
                  <span className="truncate">@{mentor.player.login}</span>
                </Link>
                <SuggestionMatch match={mentor.match} />
              </>
            }
          >
            <MentorReason mentor={mentor} gaps={mentors.gaps} />
          </SuggestionCard>
        ))}
      </ul>
    </section>
  )
}

/** Why this person: the languages both write, then their gap scores or the strengths both share. */
function MentorReason({ mentor, gaps }: { mentor: SeasonMentor; gaps: StatKey[] }) {
  const strengths = new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
    mentor.sharedStrengths.map((key) => statLabel(key))
  )
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <SuggestionLanguages languages={mentor.shared} />
      {gaps.length > 0 ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {gaps.map((stat) => `${statLabel(stat)} ${mentor.player.stats[stat].value}`).join(" · ")}
        </p>
      ) : mentor.sharedStrengths.length > 0 ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {m.profile_mentors_strengths({ stats: strengths })}
        </p>
      ) : null}
    </div>
  )
}
