import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"
import { SEASON_YEAR } from "@/helpers/season/season"

import { getSeasonEntry } from "@/features/recaps/api/season-entry.functions"
import { RecapLanding } from "@/features/recaps/components/RecapLanding"
import { recapLandingQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/**
 * The recap's home page, for everyone. Signed out, it shows the card of the hour and two ways in; signed in, the
 * person's own New Year card and a button that plays their recap, or the way to make a card first. Who is
 * looking is read on the server, so the right version is drawn from the start.
 */
export const Route = createFileRoute("/{-$lang}/recap")({
  // The featured cards and counts come from the cached player list; no season is read here.
  loader: async ({ context }) => {
    const [entry] = await Promise.all([
      getSeasonEntry(),
      context.queryClient.ensureQueryData(recapLandingQueryOptions())
    ])
    return { entry }
  },
  head: () => ({
    meta: pageMeta(
      m.recap_landing_meta_title({ year: SEASON_YEAR }),
      m.recap_landing_meta_description({ year: SEASON_YEAR }),
      "recap"
    ),
    links: hreflangLinks("/recap")
  }),
  component: RecapRoute
})

function RecapRoute() {
  const { entry } = Route.useLoaderData()
  return <RecapLanding entry={entry} />
}
