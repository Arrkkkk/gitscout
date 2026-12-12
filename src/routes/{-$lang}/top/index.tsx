import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { LeaderboardSkeleton } from "@/features/leaderboard/components/LeaderboardSkeleton"
import { TopHubPage } from "@/features/leaderboard/components/TopHubPage"
import { topHubQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/top/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(topHubQueryOptions()),
  head: () => ({
    meta: pageMeta(m.meta_top(), m.meta_top_description(), "top"),
    links: hreflangLinks("/top")
  }),
  pendingComponent: LeaderboardSkeleton,
  component: TopHubPage
})
