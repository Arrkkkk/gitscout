import { useState } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Play, Shuffle } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import { RECAP_YEAR } from "@/constants/recap.constants"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { countryName } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"
import { sameLogin } from "@/helpers/same-login"
import { SEASON_YEAR } from "@/helpers/season/season"

import { useRecapStorySource } from "@/hooks/use-recap-story-source"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { ExamplePlayers } from "@/components/shared/ExamplePlayers"
import { FlagImage } from "@/components/shared/FlagImage"
import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { HeroDotField } from "@/components/shared/HeroDotField"
import { OwnCardBar } from "@/components/shared/OwnCardBar"
import { Button, buttonVariants } from "@/components/ui/button"
import type { SeasonEntry } from "@/features/recaps/api/season-entry.functions"
import { RecapPeek } from "@/features/recaps/components/RecapPeek"
import { SeasonSnow } from "@/features/recaps/components/SeasonSnow"
import { SnowyCard } from "@/features/recaps/components/SnowyCard"
import { recapLandingQueryOptions } from "@/api/players.queries"
import type { RecapLandingData } from "@/api/recap-landing.functions"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Light snow: the username box and the cards below have to stay easy to read through it. */
const SNOW_FLAKES = 80

/**
 * The recap's home page: a large title, the home page's username box, verified accounts to try, how many recaps
 * are ready, and a New Year card that opens its recap. The box works as on the home page, finding the card or making it, but leads to the
 * recap with its story playing instead of the card page; anyone's name works. Signed in with a card, a button
 * plays the person's own recap and their card comes first; otherwise the card is the card of the hour.
 */
export function RecapLanding({ entry }: { entry: SeasonEntry }) {
  const { data } = useSuspenseQuery(recapLandingQueryOptions())
  const own = entry?.card ?? null
  const featured = data.featured[getLocale() === "tr" ? "tr" : "world"]
  // The person's own card leads; "Another card" still walks through the featured ones and back to it.
  const cards = own
    ? [own, ...featured.filter((player) => !sameLogin(player.login, own.login))]
    : featured

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <div className="home-hero recap-hero relative isolate grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        {/* The home hero's glow and dots; every card here wears its New Year face, so the tint stays wintry. */}
        <div aria-hidden className="home-hero-bg">
          <HeroDotField />
        </div>
        {/* Pinned to the top on wide screens, so the title and the box sit where the home page's do, under its pill. */}
        <section className="flex max-w-2xl flex-col gap-5 pt-2 sm:pt-4 lg:self-start lg:pt-20">
          <h1 className="season-share-headline text-5xl text-balance sm:text-6xl lg:text-7xl">
            {own ? m.recap_landing_title_own({ year: SEASON_YEAR }) : m.recap_landing_title()}
          </h1>
          <p className="max-w-xl font-mono text-balance text-muted-foreground sm:text-lg">
            {m.recap_landing_lead()}
          </p>

          <RecapCardEntry own={own} />
          <ExamplePlayers players={data.examples} destination="recap" />
          <Proof data={data} />
          <GithubStarLink placement="recap" className="self-start" />
        </section>
        <FeaturedRecapCard players={cards} />
      </div>
      <RecapPeek />
    </main>
  )
}

/**
 * The username box, as on the home page: someone signed in with a card sees it in its place, with a button that
 * plays their own recap and a magnifier that brings the box back to look up someone else's.
 */
function RecapCardEntry({ own }: { own: ListPlayer | null }) {
  const [lookingUp, setLookingUp] = useState(false)
  if (own && !lookingUp) {
    return (
      <OwnCardBar
        player={own}
        onLookUp={() => setLookingUp(true)}
        action={<WatchOwnRecap login={own.login} />}
      />
    )
  }
  return (
    <AddPlayerForm
      source="recap"
      variant="command"
      destination="recap"
      submitLabel={m.recap_landing_submit()}
      autoFocus={lookingUp}
    />
  )
}

/** Plays the person's own recap: their recap page opens with the story already running. */
function WatchOwnRecap({ login }: { login: string }) {
  const lang = getLangParam()
  const storySource = useRecapStorySource()
  return (
    <Link
      to="/{-$lang}/u/$username/recap"
      params={{ lang, username: login }}
      search={{}}
      state={{ recapFrom: storySource }}
      className={buttonVariants({ size: "lg", className: "h-11 shrink-0 rounded-lg px-4 md:h-10" })}
    >
      <Play aria-hidden className="fill-current" />
      <span className="max-sm:sr-only">{m.recap_landing_watch_own()}</span>
    </Link>
  )
}

/** How many recaps are ready, with the flags of the most common countries, as on the home page. */
function Proof({ data }: { data: RecapLandingData }) {
  if (data.total === 0) return null
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      {data.countries.top.length > 0 ? (
        <ul className="flex shrink-0 -space-x-1.5">
          {data.countries.top.map((country) => {
            return (
              <li
                key={country}
                className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-background"
              >
                <FlagImage
                  src={COUNTRY_FLAG_URLS[country]}
                  label={countryName(country)}
                  className="h-full w-auto max-w-none shrink-0"
                />
              </li>
            )
          })}
        </ul>
      ) : null}
      <p>
        {m.recap_landing_proof({ count: number(data.total), year: String(RECAP_YEAR) })}
        {data.countries.total > 0 ? (
          <span className="whitespace-nowrap">
            {" "}
            · {m.home_proof_countries({ count: number(data.countries.total) })}
          </span>
        ) : null}
      </p>
    </div>
  )
}

/**
 * A New Year card opening that person's recap: the signed-in person's own first, otherwise the home page's card
 * of the hour. "Another card" walks through the featured order in the browser; the server draws the first.
 */
function FeaturedRecapCard({ players }: { players: readonly ListPlayer[] }) {
  const [offset, setOffset] = useState(0)
  const lang = getLangParam()
  const storySource = useRecapStorySource()
  const player = players[offset % Math.max(players.length, 1)]
  if (!player) return null

  return (
    <div className="mx-auto flex w-full max-w-80 flex-col items-center gap-3 lg:mx-0 lg:w-80">
      <Link
        to="/{-$lang}/u/$username/recap"
        params={{ lang, username: player.login }}
        search={{}}
        state={{ recapFrom: storySource }}
        aria-label={m.recap_landing_showcase_open({ name: player.name })}
        className="w-full rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {/* `key` restarts the swap animation on each change; the first card has none, so LCP isn't held. */}
        <div key={offset} className={cn("flex justify-center", offset > 0 && "card-swap")}>
          <SnowyCard player={player} />
        </div>
      </Link>
      <div className="flex w-full items-center justify-between gap-3">
        <Link
          to="/{-$lang}/u/$username/recap"
          params={{ lang, username: player.login }}
          search={{}}
          state={{ recapFrom: storySource }}
          aria-live="polite"
          className="min-w-0 text-sm font-medium text-pretty underline-offset-4 hover:underline"
        >
          {m.recap_landing_watch({ name: player.name })}
        </Link>
        {players.length > 1 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              trackFeatureOnce("recap_landing_next")
              setOffset((value) => value + 1)
            }}
          >
            <Shuffle aria-hidden />
            {m.featured_next()}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
