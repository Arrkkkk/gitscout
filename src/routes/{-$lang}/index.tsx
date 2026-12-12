import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { homeSearchSchema, leaderboardSearchDefaults } from "@/schemas/leaderboard-search.schema"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"
import { websiteJsonLd } from "@/helpers/seo-json-ld"

import { HomeSkeleton } from "@/features/home/components/HomeSkeleton"
import { ScoutHome } from "@/features/home/components/ScoutHome"
import { homeQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/")({
  validateSearch: homeSearchSchema,
  search: { middlewares: [stripSearchParams(leaderboardSearchDefaults)] },
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQueryOptions()),
  head: () => ({
    meta: pageMeta(m.meta_home()),
    links: hreflangLinks("/"),
    scripts: [{ type: "application/ld+json", children: websiteJsonLd() }]
  }),
  pendingComponent: HomeSkeleton,
  component: ScoutHome
})
