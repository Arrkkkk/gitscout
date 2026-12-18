import { createFileRoute, stripSearchParams, useLocation } from "@tanstack/react-router"

import { homeSearchSchema, leaderboardSearchDefaults } from "@/schemas/leaderboard-search.schema"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"
import { websiteJsonLd } from "@/helpers/seo-json-ld"

import { useHome } from "@/hooks/use-home"
import { useRecentAdditions } from "@/hooks/use-recent-additions"

import { ExamplePlayers } from "@/components/shared/ExamplePlayers"
import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { HeroDotField } from "@/components/shared/HeroDotField"
import { HomeSkeleton } from "@/features/content/components/HomeSkeleton"
import { HomeSupport } from "@/features/content/components/HomeSupport"
import { HomeDuel } from "@/features/duels/components/HomeDuel"
import { HeroProof } from "@/features/leaderboard/components/HeroProof"
import { HomeRisers } from "@/features/leaderboard/components/HomeRisers"
import { HomeTopCountries } from "@/features/leaderboard/components/HomeTopCountries"
import { HomeTopList } from "@/features/leaderboard/components/HomeTopList"
import { RecentlyAdded } from "@/features/leaderboard/components/RecentlyAdded"
import type { TopView } from "@/features/leaderboard/components/TopViewSwitch"
import { HomeLeague } from "@/features/leagues/components/HomeLeague"
import { FeaturedCard } from "@/features/players/components/FeaturedCard"
import { HeroCardEntry } from "@/features/players/components/HeroCardEntry"
import { HeroHistoryPill } from "@/features/players/components/HeroHistoryPill"
import { HomeSpecialCards } from "@/features/players/components/HomeSpecialCards"
import { homeQueryOptions, recentAdditionsQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export const Route = createFileRoute("/{-$lang}/")({
  validateSearch: homeSearchSchema,
  search: { middlewares: [stripSearchParams(leaderboardSearchDefaults)] },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(homeQueryOptions()),
      context.queryClient.ensureQueryData(recentAdditionsQueryOptions())
    ])
  },
  head: () => ({
    meta: pageMeta(m.meta_home()),
    links: hreflangLinks("/"),
    scripts: [{ type: "application/ld+json", children: websiteJsonLd() }]
  }),
  pendingComponent: HomeSkeleton,
  component: HomePage
})

// The home page puts several features side by side: the hero, the top ten, then each feature's panel.
function HomePage() {
  const { data } = useHome()
  const { data: recent } = useRecentAdditions()
  const { top } = Route.useSearch()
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
          <HeroHistoryPill />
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
            lastDayCount={recent.lastDayCount}
          />
          <GithubStarLink placement="hero" className="self-start" />
        </section>
        {/* The prize up front: beside the title on wide screens, right under the hero on phones. */}
        {/* The showcase follows the page language, not the top-list switch. */}
        <FeaturedCard players={data.featured[getLocale() === "tr" ? "tr" : "world"]} />
      </div>

      <RecentlyAdded
        entries={recent.recent}
        lastDayCount={recent.lastDayCount}
        generatedAt={recent.generatedAt}
      />

      <HomeTopList
        players={players}
        view={view}
        canSwitch={canSwitch}
        poolSize={poolSize}
        worldTotal={data.totals.world}
      />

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
