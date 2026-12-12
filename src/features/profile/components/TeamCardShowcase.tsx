import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"

import { CalendarDays, Search, Users } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { FLAG_CLASS } from "@/constants/country-flag.constants"
import { TEAM_COUNTRY_FLAG_URLS, TEAM_COUNTRY_NAMES } from "@/constants/team-country.constants"
import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"
import { siteConfig } from "@/config/site.config"

import { trackEvent, trackFeatureOnce } from "@/lib/analytics"
import { matchesText } from "@/helpers/search-text"
import { sortedTeamCountries, sortedTeams } from "@/helpers/team-sort"

import { useViewer } from "@/hooks/use-viewer"

import { FlagImage } from "@/components/shared/FlagImage"
import { TeamCrest } from "@/components/shared/icons/TeamCrest"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { SampleCardWithActions } from "@/features/profile/components/SpecialCardSample"
import { useTeamCardSearch } from "@/features/profile/hooks/use-team-card-search"
import * as m from "@/paraglide/messages.js"

/** Shown when neither the URL nor the viewer's favorite picks a team. */
const DEFAULT_TEAM: Team = "barcelona"

const LINK_CLASS =
  "rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"

/** Opens a prefilled GitHub issue for a new team request; the text is English because the repo is public. */
const teamRequestUrl = () => {
  const params = new URLSearchParams({
    title: "Team request: ",
    body: "Club:\nCountry:\nLogo (football-logos.cc link):\n"
  })
  return `${siteConfig.links.github}/issues/new?${params.toString()}`
}

type TeamCardShowcaseProps = {
  sample: ListPlayer
  settingsLink: ReactNode
}

/**
 * Showcase of team cards: a single sample card with a team picker beside it. Teams are grouped by country
 * rather than league; countries and teams are listed alphabetically, and search covers all countries.
 * The selected team is kept in the URL, and the link opens that card.
 */
export function TeamCardShowcase({ sample, settingsLink }: TeamCardShowcaseProps) {
  const { data: viewer } = useViewer()
  const { team: searchTeam, setTeam } = useTeamCardSearch()
  const team = searchTeam ?? viewer?.favoriteTeam ?? DEFAULT_TEAM
  const [query, setQuery] = useState("")
  const sectionRef = useRef<HTMLElement>(null)
  // Only the URL at first load is read: if a shared link has a team, the page scrolls straight to the team cards.
  // Picking a team while on the page changes the URL but does not scroll.
  const [linkedTeam] = useState(searchTeam)

  useEffect(() => {
    if (linkedTeam) sectionRef.current?.scrollIntoView({ block: "start" })
  }, [linkedTeam])

  const countries = sortedTeamCountries()
  const results = query.trim()
    ? countries
        .flatMap((item) => sortedTeams(item))
        .filter((item) => matchesText(TEAM_NAMES[item], query))
    : null
  const { icon: Icon, card } = CARD_OCCASIONS[team]
  const title = card()

  const pick = (next: Team) => {
    trackFeatureOnce("team_card_pick")
    setTeam(next)
    setQuery("")
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="team-cards-heading"
      className="flex scroll-mt-6 flex-col gap-10 border-t pt-10"
    >
      <div className="flex max-w-3xl flex-col gap-1">
        <h2 id="team-cards-heading" className="text-xl font-semibold">
          {m.special_teams_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.special_teams_lead()}</p>
      </div>

      <div className="grid items-start gap-10 md:grid-cols-[20rem_1fr] xl:grid-cols-[19rem_1fr]">
        <div className="flex flex-col items-center gap-6">
          {/* The card is rebuilt when the team changes: the crests glide in. */}
          <SampleCardWithActions key={team} player={sample} occasion={team} title={title} />
          <div className="flex w-full flex-col gap-3">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <Icon aria-hidden className="size-4 text-muted-foreground" />
              {title}
            </h3>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-start gap-2.5">
                <dt className="pt-0.5">
                  <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
                  <span className="sr-only">{m.special_cards_when()}</span>
                </dt>
                <dd className="text-pretty">{m.special_team_when()}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <dt className="pt-0.5">
                  <Users aria-hidden className="size-4 text-muted-foreground" />
                  <span className="sr-only">{m.special_cards_who()}</span>
                </dt>
                <dd className="text-pretty text-muted-foreground">
                  {m.special_team_who()} {settingsLink}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 md:sticky md:top-[calc(var(--site-header-h)+--spacing(6))]">
          <InputGroup className="sm:max-w-sm">
            <InputGroupAddon>
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={m.special_teams_search()}
              aria-label={m.special_teams_search()}
            />
          </InputGroup>

          {results ? (
            results.length > 0 ? (
              // Results are also the size of a country box: crests do not grow or shrink while searching.
              <div className="grid gap-3 sm:grid-cols-[repeat(2,max-content)]">
                <div className="surface p-3">
                  <TeamGrid teams={results} selected={team} onPick={pick} />
                </div>
              </div>
            ) : (
              <p className="py-6 text-sm text-balance text-muted-foreground">
                {m.special_teams_no_results({ query: query.trim() })}
              </p>
            )
          ) : (
            // Countries in two columns, alphabetical; crests in a three-column grid in each country box. Alphabetical order
            // puts countries with equal team counts side by side, so rows have no gaps. Boxes have a fixed size:
            // so the right side is not taller than the card preview on the left.
            <div className="grid items-start gap-3 sm:grid-cols-[repeat(2,max-content)]">
              {countries.map((item) => {
                const teams = sortedTeams(item)
                return (
                  <section
                    key={item}
                    aria-labelledby={`team-country-${item}`}
                    className="surface flex flex-col gap-2.5 p-3"
                  >
                    <h3
                      id={`team-country-${item}`}
                      className="flex items-center gap-2 text-xs font-semibold"
                    >
                      <FlagImage src={TEAM_COUNTRY_FLAG_URLS[item]} className={FLAG_CLASS} />
                      {TEAM_COUNTRY_NAMES[item]()}
                      <span className="font-normal text-muted-foreground tabular-nums">
                        {teams.length}
                      </span>
                    </h3>
                    <TeamGrid teams={teams} selected={team} onPick={pick} />
                  </section>
                )
              })}
            </div>
          )}

          {/* Source of the crests and the way to request a missing team. */}
          <p className="text-xs text-pretty text-muted-foreground">
            {m.special_teams_logo_source()}{" "}
            <a
              href="https://football-logos.cc"
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({
                  name: "outbound_clicked",
                  target: "football_logos",
                  placement: "special_cards"
                })
              }
              className={LINK_CLASS}
            >
              football-logos.cc
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
            . {m.special_teams_missing()}{" "}
            <a
              href={teamRequestUrl()}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({
                  name: "outbound_clicked",
                  target: "github_issue",
                  placement: "special_cards"
                })
              }
              className={LINK_CLASS}
            >
              {m.special_teams_request()}
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

type TeamGridProps = {
  teams: readonly Team[]
  selected: Team
  onPick: (team: Team) => void
}

/** Three-column selection grid of crests; the name shows only in the label and on hover. */
function TeamGrid({ teams, selected, onPick }: TeamGridProps) {
  return (
    <ul
      aria-label={m.special_teams_pick()}
      className="grid grid-cols-[repeat(3,--spacing(16))] gap-2"
    >
      {teams.map((item) => (
        <li key={item}>
          <button
            type="button"
            aria-pressed={item === selected}
            aria-label={TEAM_NAMES[item]}
            title={TEAM_NAMES[item]}
            onClick={() => onPick(item)}
            className={cn(
              "grid size-16 place-items-center rounded-lg border border-transparent p-2 transition-colors outline-none hover:bg-muted",
              "focus-visible:ring-[3px] focus-visible:ring-ring",
              "aria-pressed:ring-2 aria-pressed:ring-foreground aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
            )}
          >
            <TeamCrest team={item} adaptive loading="lazy" className="size-full" />
          </button>
        </li>
      ))}
    </ul>
  )
}
