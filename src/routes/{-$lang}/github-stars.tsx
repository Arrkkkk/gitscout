import { createFileRoute } from "@tanstack/react-router"

import { GITHUB_STAR_LOGIN_BATCHES } from "@/constants/github-star.constants"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { SpecialCardsSkeleton } from "@/components/shared/SpecialCardsSkeleton"
import { GithubStarsPage } from "@/features/profile/components/GithubStarsPage"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/github-stars")({
  loader: ({ context }) =>
    Promise.all(
      GITHUB_STAR_LOGIN_BATCHES.map((logins) =>
        context.queryClient.ensureQueryData(playersByLoginQueryOptions(logins))
      )
    ).catch(() => undefined),
  head: () => ({
    meta: pageMeta(m.meta_github_stars(), m.meta_github_stars_description(), "github-stars"),
    links: hreflangLinks("/github-stars")
  }),
  pendingComponent: SpecialCardsSkeleton,
  component: GithubStarsPage
})
