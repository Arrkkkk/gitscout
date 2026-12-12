import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"
import { readSignedInHint } from "@/helpers/signed-in-hint"

import { LeagueBoardSkeleton } from "@/features/leagues/components/LeagueBoardSkeleton"
import { LeaguesPage } from "@/features/leagues/components/LeaguesPage"
import { leagueBoardQueryOptions, myLeaguesQueryOptions } from "@/api/league.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/")({
  // The ranking is the same for everyone, so it comes with the page and opens at once. On hover or touch of a
  // link the person's own leagues start too, in the browser only and only for someone signed in last time:
  // the HTML is shared through the CDN and must carry nothing personal.
  loader: async ({ context }) => {
    if (typeof window !== "undefined" && readSignedInHint()) {
      void context.queryClient.prefetchQuery(myLeaguesQueryOptions())
    }
    await context.queryClient.ensureQueryData(leagueBoardQueryOptions())
  },
  head: () => ({
    meta: pageMeta(m.meta_leagues(), m.league_board_lead(), "league"),
    links: hreflangLinks("/league")
  }),
  pendingComponent: LeagueBoardSkeleton,
  component: LeaguesPage
})
