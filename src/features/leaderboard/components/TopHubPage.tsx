import { Link } from "@tanstack/react-router"

import type { TopEntry, TopProgress } from "@/types/player.types"
import { LANGUAGE_MIN_SHARE } from "@/constants/language.constants"
import { RARITIES } from "@/schemas/leaderboard-search.schema"

import { topName } from "@/helpers/leaderboard/top-text"
import { getLangParam } from "@/helpers/localized-url"
import { number, rarityLabel } from "@/helpers/player-text"

import { TopIcon } from "@/components/shared/icons/TopIcon"
import { PageHeader } from "@/components/shared/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { TopEntryCard } from "@/features/leaderboard/components/TopEntryCard"
import { TopProgressBar } from "@/features/leaderboard/components/TopProgressBar"
import { useTopHub } from "@/features/leaderboard/hooks/use-top-hub"
import * as m from "@/paraglide/messages.js"

const COUNTRIES_ID = "countries"
const LANGUAGES_ID = "languages"

/** The "top developers" hub: countries, then languages, each with the pages about to open. */
export function TopHubPage() {
  const { data } = useTopHub()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.top_title()}>
        <p className="max-w-2xl font-mono text-balance text-muted-foreground">{m.top_lead()}</p>
      </PageHeader>

      {/* Two long lists: a link to each side, so neither is a scroll away and either can be shared. */}
      <nav aria-label={m.top_jump_label()} className="-mt-6 flex flex-wrap gap-2">
        <JumpLink id={COUNTRIES_ID} title={m.top_countries_title()} count={data.countries.length} />
        <JumpLink id={LANGUAGES_ID} title={m.top_languages_title()} count={data.languages.length} />
      </nav>

      <TopSection
        id={COUNTRIES_ID}
        title={m.top_countries_title()}
        lead={m.top_countries_lead()}
        entries={data.countries}
        upcoming={data.upcomingCountries}
        upcomingTitle={m.top_upcoming_countries_title()}
        upcomingLead={m.top_upcoming_countries_lead({ min: data.countryMin })}
      />
      <TopSection
        id={LANGUAGES_ID}
        title={m.top_languages_title()}
        lead={m.top_languages_lead({ share: LANGUAGE_MIN_SHARE * 100 })}
        entries={data.languages}
        upcoming={data.upcomingLanguages}
        upcomingTitle={m.top_upcoming_languages_title()}
        upcomingLead={m.top_upcoming_languages_lead({ min: data.languageMin })}
      />
    </main>
  )
}

type JumpLinkProps = { id: string; title: string; count: number }

function JumpLink({ id, title, count }: JumpLinkProps) {
  return (
    <a href={`#${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
      {title}
      <span className="font-mono text-xs text-muted-foreground tabular-nums">{number(count)}</span>
    </a>
  )
}

type TopSectionProps = {
  id: string
  title: string
  lead: string
  entries: TopEntry[]
  upcoming: TopProgress[]
  upcomingTitle: string
  upcomingLead: string
}

/** One kind of page: the open ones, then the ones a few developers away. */
function TopSection({
  id,
  title,
  lead,
  entries,
  upcoming,
  upcomingTitle,
  upcomingLead
}: TopSectionProps) {
  const headingId = `${id}-heading`
  const upcomingId = `${id}-upcoming-heading`
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-6" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-2xl font-semibold text-balance">
            {title}
          </h2>
          <p className="max-w-2xl text-sm text-balance text-muted-foreground">{lead}</p>
        </div>
        <RarityLegend />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <TopEntryCard entry={entry} showRarity />
          </li>
        ))}
      </ul>

      {upcoming.length > 0 ? (
        <section className="mt-2 flex flex-col gap-4" aria-labelledby={upcomingId}>
          <div className="flex flex-col gap-1">
            <h3 id={upcomingId} className="text-lg font-semibold">
              {upcomingTitle}
            </h3>
            <p className="max-w-2xl text-sm text-pretty text-muted-foreground">{upcomingLead}</p>
          </div>
          {/* The whole card opens the page, where the invite button lives. */}
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {upcoming.map((entry) => (
              <li key={entry.slug}>
                <TopProgressCard entry={entry} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  )
}

/** Names the tier colours once, so the cards' bars and counts stay a single line each. */
function RarityLegend() {
  return (
    <ul
      aria-label={m.filter_card()}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"
    >
      {RARITIES.map((rarity) => (
        <li key={rarity} className="inline-flex items-center gap-1.5">
          <span aria-hidden data-rarity={rarity} className="rarity-dot size-2 rounded-full" />
          {rarityLabel(rarity)}
        </li>
      ))}
    </ul>
  )
}

function TopProgressCard({ entry }: { entry: TopProgress }) {
  return (
    <Link
      to="/{-$lang}/top/$country"
      params={{ lang: getLangParam(), country: entry.slug }}
      className="surface card-lift flex h-full flex-col gap-3 p-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:p-4"
    >
      {/* Long names wrap instead of being cut off in the two-column phone layout. */}
      <span className="flex min-w-0 items-start gap-2 leading-snug font-medium">
        <TopIcon subject={entry} flagClassName="mt-1 h-3.5" languageClassName="mt-1 size-4" />
        <span className="min-w-0 text-pretty">{topName(entry)}</span>
      </span>
      {/* Pinned to the bottom so bars line up when a long name wraps to two lines. */}
      <span className="mt-auto">
        <TopProgressBar total={entry.total} min={entry.min} />
      </span>
    </Link>
  )
}
