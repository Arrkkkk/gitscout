import { createFileRoute } from "@tanstack/react-router"

import { ogImageMeta, pageMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import { ogVersion } from "@/helpers/card/og-version"
import { hreflangLinks } from "@/helpers/localized-url"

import { DuelPicker } from "@/features/duels/components/DuelPicker"
import { DuelPickerSkeleton } from "@/features/duels/components/DuelPickerSkeleton"
import { duelSearchSchema } from "@/features/duels/schemas/duel-search.schema"
import { duelPresetsQueryOptions, playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/vs/")({
  validateSearch: duelSearchSchema,
  loaderDeps: ({ search }) => ({ left: search.left }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(duelPresetsQueryOptions()),
      deps.left
        ? context.queryClient.ensureQueryData(playersByLoginQueryOptions([deps.left]))
        : undefined
    ]),
  head: ({ loaderData, match, params }) => {
    const links = hreflangLinks("/vs")
    // With one side picked, the preview shows that player's card against a question mark.
    const left = match.search.left ? loaderData?.[1]?.[0] : undefined
    if (!left) return { meta: pageMeta(m.meta_duel(), m.meta_duel_description(), "vs"), links }
    const prefix = params.lang ? `/${params.lang}` : ""
    const image = `${siteConfig.url}${prefix}/og/vs/${left.login}?v=${ogVersion(Date.parse(left.fetchedAt))}`
    // A challenge link keeps its invitation title.
    const meta =
      match.search.challenge === 1
        ? pageMeta(
            m.meta_challenge({ name: left.name }),
            m.meta_challenge_description({ name: left.name })
          )
        : pageMeta(m.meta_duel(), m.meta_duel_description())
    return { meta: [...meta, ...ogImageMeta(image)], links }
  },
  pendingComponent: DuelPickerSkeleton,
  component: DuelPicker
})
