import { lazy } from "react"

import { createFileRoute, Link, useLocation } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { ogVersion } from "@/helpers/card/og-version"
import { getLangParam, hreflangLinks } from "@/helpers/localized-url"
import { profileJsonLd } from "@/helpers/seo-json-ld"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { LostCard } from "@/components/shared/LostCard"
import { PrivateContributionsTip } from "@/features/accounts/components/PrivateContributionsTip"
import { PlayerDetail } from "@/features/players/components/PlayerDetail"
import { PlayerDetailSkeleton } from "@/features/players/components/PlayerDetailSkeleton"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

// Only a card's owner ever sees the setup, and it pulls the date picker and form code: visitors skip it.
const ProfileSetup = lazy(() =>
  import("@/features/accounts/components/ProfileSetup").then((module) => ({
    default: module.ProfileSetup
  }))
)

const renderPrivateTip = (login: string) => (
  <PrivateContributionsTip login={login} placement="profile" />
)

export const Route = createFileRoute("/{-$lang}/u/$username")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(playerQueryOptions(params.username)),
  head: ({ params, loaderData }) => {
    const title = loaderData ? `${loaderData.name} · Gitscout` : `${params.username} · Gitscout`
    // GitHub logins are case-insensitive: every casing of the address points to the lowercase one.
    const path = `/u/${params.username.toLowerCase()}`
    if (!loaderData) return { meta: [{ title }], links: hreflangLinks(path) }

    // The image address carries the card's refresh date: when the card refreshes, platforms fetch the new image.
    const prefix = params.lang ? `/${params.lang}` : ""
    const version = ogVersion(Date.parse(loaderData.fetchedAt))
    const image = `${siteConfig.url}${prefix}/og/${loaderData.login}?v=${version}`
    const description = m.og_description({ name: loaderData.name, ovr: loaderData.ovr })
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:url", content: `${siteConfig.url}${prefix}${path}` },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image }
      ],
      links: hreflangLinks(path),
      scripts: [{ type: "application/ld+json", children: profileJsonLd(loaderData, path) }]
    }
  },
  pendingComponent: PlayerDetailSkeleton,
  notFoundComponent: PlayerNotFound,
  component: PlayerPage
})

function PlayerPage() {
  const { username } = Route.useParams()
  // The local replay button sets a new value, which remounts the profile so its reveal plays again.
  const replay = useLocation({ select: (location) => location.state.revealReplay })
  return (
    <PlayerDetail
      key={replay}
      username={username}
      ProfileSetup={ProfileSetup}
      renderPrivateTip={renderPrivateTip}
    />
  )
}

function PlayerNotFound() {
  const { username } = Route.useParams()
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-4 py-16 outline-none sm:px-6 md:grid-cols-[auto_1fr] md:gap-16 md:py-24"
    >
      <meta name="robots" content="noindex" />
      <div className="flex justify-center">
        <LostCard name={`@${username}`} subtitle={m.lost_card_player_subtitle()} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-4xl">
          {m.player_not_found_title({ username })}
        </h1>
        <p className="max-w-lg font-mono text-pretty text-muted-foreground">
          {m.player_not_found_description()}
        </p>
        <div className="mt-2 w-full max-w-xl">
          <AddPlayerForm source="not_found" defaultUsername={username} variant="command" />
        </div>
        <Link
          to="/{-$lang}/leaderboard"
          params={{ lang: getLangParam() }}
          className="mt-2 inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {m.leaderboard_title()}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </main>
  )
}
