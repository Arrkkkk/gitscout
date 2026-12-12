import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import { ogVersion } from "@/helpers/card/og-version"
import { hreflangLinks } from "@/helpers/localized-url"

import { DuelNotFound } from "@/features/duels/components/DuelNotFound"
import { DuelSkeleton } from "@/features/duels/components/DuelSkeleton"
import { DuelView } from "@/features/duels/components/DuelView"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/vs/$left/$right")({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(playerQueryOptions(params.left)),
      context.queryClient.ensureQueryData(playerQueryOptions(params.right))
    ]),
  head: ({ params, loaderData }) => {
    const title = m.meta_duel_pair({ left: params.left, right: params.right })
    const description = m.meta_duel_pair_description({ left: params.left, right: params.right })
    // Logins are case-insensitive, so the canonical address is the lowercase one.
    const pairPath = `/vs/${params.left.toLowerCase()}/${params.right.toLowerCase()}`
    const links = hreflangLinks(pairPath)
    // Without both cards there is no pair to draw, so the duel page's own preview stands in.
    if (!loaderData) return { meta: pageMeta(title, description, "vs"), links }
    const meta = pageMeta(title, description)

    // The image address carries the later refresh date of the two cards: when either refreshes, platforms fetch the new image.
    const [left, right] = loaderData
    const prefix = params.lang ? `/${params.lang}` : ""
    const version = ogVersion(Date.parse(left.fetchedAt), Date.parse(right.fetchedAt))
    const path = `${left.login}/${right.login}`
    const image = `${siteConfig.url}${prefix}/og/vs/${path}?v=${version}`
    return {
      meta: [
        ...meta,
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${siteConfig.url}${prefix}${pairPath}` },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image }
      ],
      links
    }
  },
  pendingComponent: DuelSkeleton,
  notFoundComponent: DuelNotFoundPage,
  component: DuelPage
})

function DuelPage() {
  const { left, right } = Route.useParams()
  return <DuelView left={left} right={right} />
}

function DuelNotFoundPage() {
  const { left, right } = Route.useParams()
  return <DuelNotFound left={left} right={right} />
}
