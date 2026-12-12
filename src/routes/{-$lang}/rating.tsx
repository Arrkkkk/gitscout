import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { RatingPage } from "@/features/profile/components/RatingPage"
import { DEFAULT_EXAMPLE_LOGIN } from "@/features/profile/helpers/worked-example"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/rating")({
  // The worked example's card, read like a profile view; `prefetchQuery` never throws, so a failed read
  // leaves the example on its sample instead of breaking the page.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(playerQueryOptions(DEFAULT_EXAMPLE_LOGIN)),
  head: () => ({
    meta: pageMeta(m.meta_rating(), m.meta_rating_description(), "about"),
    links: hreflangLinks("/rating")
  }),
  component: RatingPage
})
