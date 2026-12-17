import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { ThanksPage } from "@/features/content/components/ThanksPage"
import { thanksVerifiedQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/thanks")({
  // The checks are decoration: when the list can't be read, the page still renders without them.
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(thanksVerifiedQueryOptions()).catch((error: unknown) => {
      console.error("[thanks] verified checks unavailable", error)
    }),
  head: () => ({
    meta: pageMeta(m.meta_thanks(), m.meta_thanks_description(), "thanks"),
    links: hreflangLinks("/thanks")
  }),
  component: ThanksPage
})
