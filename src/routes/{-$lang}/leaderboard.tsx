import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import {
  leaderboardPageSearchSchema,
  leaderboardSearchDefaults,
  leaderboardSearchSchema
} from "@/schemas/leaderboard-search.schema"
import { pageMeta } from "@/config/seo.config"

import { showsTrend } from "@/helpers/leaderboard/extra-columns"
import { showsChange } from "@/helpers/leaderboard/hidden-columns"
import { hreflangLinks } from "@/helpers/localized-url"

import { LeaderboardPage } from "@/features/leaderboard/components/LeaderboardPage"
import { LeaderboardSkeleton } from "@/features/leaderboard/components/LeaderboardSkeleton"
import { leaderboardSliceQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export const Route = createFileRoute("/{-$lang}/leaderboard")({
  validateSearch: leaderboardPageSearchSchema,
  search: { middlewares: [stripSearchParams(leaderboardSearchDefaults)] },
  // The search box is left out of the deps: typing is debounced in the page, not reloaded per keystroke.
  // A shared link with `?q=` still renders server-side because the loader reads it once from the URL.
  // `top` only switches between two lists the page already has, `hide` mostly hides columns, and `cols` mostly
  // shows fields the rows already carry, so they don't reload; the trend and the rank change bring their own data.
  loaderDeps: ({ search: { q: _q, top: _top, hide, cols, ...rest } }) => ({
    ...rest,
    trend: showsTrend(cols),
    change: showsChange(hide)
  }),
  loader: ({ context, deps, location }) =>
    context.queryClient.ensureQueryData(
      leaderboardSliceQueryOptions({
        ...deps,
        q: leaderboardSearchSchema.parse(location.search).q,
        locale: getLocale()
      })
    ),
  head: () => ({
    meta: pageMeta(m.meta_leaderboard(), m.meta_leaderboard_description(), "leaderboard"),
    links: hreflangLinks("/leaderboard")
  }),
  pendingComponent: LeaderboardSkeleton,
  component: LeaderboardPage
})
