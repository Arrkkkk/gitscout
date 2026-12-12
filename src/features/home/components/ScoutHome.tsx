import { getRouteApi, Link, useLocation } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import type { ExtraColumn, HideableColumn } from "@/schemas/leaderboard-search.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { ExamplePlayers } from "@/components/shared/ExamplePlayers"
import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { HeroDotField } from "@/components/shared/HeroDotField"
import { EmptyLeaderboard } from "@/components/shared/leaderboard/EmptyLeaderboard"
import { LeaderboardTable } from "@/components/shared/leaderboard/LeaderboardTable"
import { TopViewSwitch } from "@/components/shared/leaderboard/TopViewSwitch"
import type { TopView } from "@/components/shared/leaderboard/TopViewSwitch"
import { RarityLegend } from "@/components/shared/player/RarityLegend"
import { buttonVariants } from "@/components/ui/button"
import { FeaturedCard } from "@/features/home/components/FeaturedCard"
import { HeroCardEntry } from "@/features/home/components/HeroCardEntry"
import { HeroProof } from "@/features/home/components/HeroProof"
import { HeroRecapPill } from "@/features/home/components/HeroRecapPill"
import { HomeDuel } from "@/features/home/components/HomeDuel"
import { HomeLeague } from "@/features/home/components/HomeLeague"
import { HomeRisers } from "@/features/home/components/HomeRisers"
import { HomeSpecialCards } from "@/features/home/components/HomeSpecialCards"
import { HomeSupport } from "@/features/home/components/HomeSupport"
import { HomeTopCountries } from "@/features/home/components/HomeTopCountries"
import { RecentlyAdded } from "@/features/home/components/RecentlyAdded"
import { useHome } from "@/features/home/hooks/use-home"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Rows in the top list; must match the server's home top limit. */
const HOME_LIMIT = 10

const HOME_EXTRA_COLUMNS: readonly ExtraColumn[] = ["trend"]
/** The home page's top ten doesn't load the rank change. */
const HOME_HIDDEN_COLUMNS: readonly HideableColumn[] = ["change"]

const routeApi = getRouteApi("/{-$lang}/")

export function ScoutHome() {
  const { data } = useHome()
  const { top } = routeApi.useSearch()
  // A profile's "get your card" box sends visitors here, so the card they make counts as the profile's.
  const cardSource = useLocation({ select: (location) => location.state.cardFrom ?? "home" })

  // Only the Turkish page has the Türkiye list, and it's the default there; English always shows everyone.
  const canSwitch = getLocale() === "tr" && data.totals.tr > 0
  const view: TopView = canSwitch && top !== "world" ? "tr" : "world"
  const players = data.top[view]
  const poolSize = data.totals[view]

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <div className="home-hero relative isolate grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        {/* The featured card's rarity tints the hero, the same light the season share images use. */}
        <div aria-hidden className="home-hero-bg">
          <HeroDotField />
        </div>
        <section className="flex max-w-2xl flex-col gap-5 pt-2 sm:pt-4">
          <HeroRecapPill />
          <h1 className="season-share-headline text-5xl text-balance sm:text-6xl lg:text-7xl">
            {m.home_title()}
          </h1>
          <p className="max-w-xl font-mono text-balance text-muted-foreground sm:text-lg">
            {m.home_lead()}
          </p>
          <HeroCardEntry source={cardSource} />
          <ExamplePlayers players={data.examples} />
          <HeroProof
            countries={data.countries}
            total={data.totals.world}
            lastDayCount={data.lastDayCount}
          />
          <GithubStarLink placement="hero" className="self-start" />
        </section>
        {/* The prize up front: beside the title on wide screens, right under the hero on phones. */}
        {/* The showcase follows the page language, not the top-list switch. */}
        <FeaturedCard players={data.featured[getLocale() === "tr" ? "tr" : "world"]} />
      </div>

      <RecentlyAdded
        entries={data.recent}
        lastDayCount={data.lastDayCount}
        generatedAt={data.generatedAt}
      />

      <section className="flex flex-col gap-4" aria-labelledby="leaderboard-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id="leaderboard-heading" className="text-xl font-semibold">
              {m.home_top({ count: HOME_LIMIT })}
            </h2>
            {canSwitch ? <TopViewSwitch view={view} label={m.home_top_switch_label()} /> : null}
          </div>
          {poolSize > HOME_LIMIT ? (
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang: getLangParam() }}
              search={view === "tr" ? { country: "tr" } : {}}
              onClick={() => trackEvent({ name: "cta_clicked", placement: "home_leaderboard" })}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {view === "tr"
                ? m.home_full_table_tr({ count: number(poolSize) })
                : m.home_full_table({ count: number(poolSize) })}
              <ArrowRight aria-hidden />
            </Link>
          ) : null}
        </div>

        {data.totals.world === 0 ? (
          <EmptyLeaderboard />
        ) : (
          <>
            <LeaderboardTable
              players={players}
              extraColumns={HOME_EXTRA_COLUMNS}
              hiddenColumns={HOME_HIDDEN_COLUMNS}
            />
            <RarityLegend className="justify-center" />
          </>
        )}
      </section>

      {/* The sections below the leaderboard get more air than the hero area above. */}
      <div className="flex flex-col gap-16 pt-4 sm:gap-20 sm:pt-8">
        {/* The week's movers read as a follow-up to the top 10, before the panels. */}
        <HomeRisers risers={data.risers} />

        {/* Right after the top 10, the two ways to measure yourself against others, side by side. */}
        <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2">
          <HomeDuel
            players={data.top.world}
            pair={getLocale() === "tr" ? data.duelSample?.tr : undefined}
          />
          <HomeLeague />
        </div>

        <HomeSpecialCards
          player={data.specialSample?.[getLocale() === "tr" ? "tr" : "world"] ?? null}
        />

        <HomeTopCountries countries={data.topCountries ?? []} languages={data.topLanguages ?? []} />

        <HomeSupport />
      </div>
    </main>
  )
}
