import { createFileRoute } from "@tanstack/react-router"

import { ogImageMeta, pageMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import { ogVersion, weekStamp } from "@/helpers/card/og-version"
import { topMeta } from "@/helpers/leaderboard/top-text"
import { hreflangLinks } from "@/helpers/localized-url"

import { LeaderboardSkeleton } from "@/features/leaderboard/components/LeaderboardSkeleton"
import { TopNotFound } from "@/features/leaderboard/components/TopNotFound"
import { TopPage } from "@/features/leaderboard/components/TopPage"
import { topQueryOptions } from "@/api/players.queries"

/** One top page: the segment is a country (`/top/turkiye`) or a programming language (`/top/typescript`). */
export const Route = createFileRoute("/{-$lang}/top/$country")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(topQueryOptions(params.country)),
  head: ({ loaderData, params }) => {
    if (!loaderData) return {}
    const { title, description } = topMeta(loaderData)
    // The image address carries the week, so platforms get a fresh preview once a week.
    const prefix = params.lang ? `/${params.lang}` : ""
    const image = ogImageMeta(
      `${siteConfig.url}${prefix}/og/top/${loaderData.slug}?v=${ogVersion(weekStamp())}`
    )
    const meta = [...pageMeta(title, description), ...image]
    // A page still waiting for its developers stays out of search results until it opens.
    if (!loaderData.unlocked) return { meta: [...meta, { name: "robots", content: "noindex" }] }
    return { meta, links: hreflangLinks(`/top/${loaderData.slug}`) }
  },
  pendingComponent: LeaderboardSkeleton,
  notFoundComponent: TopNotFound,
  component: TopPage
})
