import { createFileRoute } from "@tanstack/react-router"

import { CREATOR_LOGIN_BATCHES } from "@/constants/creator-cards.constants"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { SpecialCardsSkeleton } from "@/components/shared/SpecialCardsSkeleton"
import { HallOfFamePage } from "@/features/leaderboard/components/HallOfFamePage"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/hall-of-fame")({
  loader: ({ context }) =>
    Promise.all(
      CREATOR_LOGIN_BATCHES.map((logins) =>
        context.queryClient.ensureQueryData(playersByLoginQueryOptions(logins))
      )
    ).catch(() => undefined),
  head: () => ({
    meta: pageMeta(m.meta_hall_of_fame(), m.meta_hall_of_fame_description(), "hall-of-fame"),
    links: hreflangLinks("/hall-of-fame")
  }),
  pendingComponent: SpecialCardsSkeleton,
  component: HallOfFamePage
})
