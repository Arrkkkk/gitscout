import { createFileRoute } from "@tanstack/react-router"

import { siteConfig } from "@/config/site.config"

import { recapOgPath, recapOgVersion } from "@/helpers/card/og-version"
import { hreflangLinks } from "@/helpers/localized-url"
import { SEASON_YEAR } from "@/helpers/season/season"

import { RecapNotFound } from "@/features/recaps/components/RecapNotFound"
import { SeasonPage } from "@/features/recaps/components/SeasonPage"
import { SeasonPageSkeleton } from "@/features/recaps/components/SeasonPageSkeleton"
import { seasonSearchSchema } from "@/features/recaps/schemas/season-search.schema"
import { seasonQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export const Route = createFileRoute("/{-$lang}/u/$username_/recap")({
  validateSearch: seasonSearchSchema,
  loaderDeps: ({ search }) => ({ year: search.year }),
  loader: ({ context, params, deps }) =>
    context.queryClient.ensureQueryData(
      seasonQueryOptions(params.username, deps.year, getLocale())
    ),
  head: ({ params, loaderData }) => {
    const name = loaderData?.player.name ?? params.username
    const year = loaderData?.season.year ?? SEASON_YEAR
    const title = m.season_meta_title({ name, year })
    const prefix = params.lang ? `/${params.lang}` : ""
    const description = m.season_meta_description({ name, year })
    // The preview draws the current season; another year's page keeps the site's own image.
    const image =
      loaderData && year === SEASON_YEAR
        ? `${siteConfig.url}${prefix}${recapOgPath(loaderData.player.login)}?v=${recapOgVersion(loaderData.player.fetchedAt)}`
        : null
    return {
      meta: [
        { title },
        { name: "description", content: description },
        // A draft until the season closes; kept out of search results.
        { name: "robots", content: "noindex" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        {
          property: "og:url",
          content: `${siteConfig.url}${prefix}/u/${params.username.toLowerCase()}/recap`
        },
        ...(image
          ? [
              { property: "og:image", content: image },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { name: "twitter:card", content: "summary_large_image" },
              { name: "twitter:title", content: title },
              { name: "twitter:description", content: description },
              { name: "twitter:image", content: image }
            ]
          : [])
      ],
      links: hreflangLinks(`/u/${params.username.toLowerCase()}/recap`)
    }
  },
  pendingComponent: SeasonPageSkeleton,
  notFoundComponent: RecapNotFoundPage,
  component: SeasonRoute
})

function SeasonRoute() {
  const { username } = Route.useParams()
  const { year, s } = Route.useSearch()
  return <SeasonPage username={username} year={year} screen={s} />
}

function RecapNotFoundPage() {
  const { username } = Route.useParams()
  return <RecapNotFound username={username} />
}
