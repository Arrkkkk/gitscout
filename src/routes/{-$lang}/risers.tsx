import { createFileRoute } from "@tanstack/react-router"

import { risersSearchSchema } from "@/schemas/risers-search.schema"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { RisersPage } from "@/features/leaderboard/components/RisersPage"
import { risersQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/risers")({
  // The week stays in the address, so a link opens that week.
  validateSearch: risersSearchSchema,
  loaderDeps: ({ search }) => ({ week: search.week }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(risersQueryOptions(deps.week)),
  head: () => ({
    meta: pageMeta(m.meta_risers(), m.meta_risers_description(), "risers"),
    links: hreflangLinks("/risers")
  }),
  component: RisersPage
})
