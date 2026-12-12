import { createFileRoute } from "@tanstack/react-router"

import { EXAMPLE_LOGINS } from "@/constants/example-players.constants"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { VerifiedBenefitList } from "@/features/accounts/components/VerifiedBenefitList"
import { AboutPage } from "@/features/content/components/AboutPage"
import { aboutFaqJsonLd } from "@/features/content/helpers/about-faq"
import { playersByLoginQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/about")({
  // The house-ad strips' cards: five players from the cached list. `prefetchQuery` never throws, so a failed
  // read only leaves the strips out.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(playersByLoginQueryOptions(EXAMPLE_LOGINS)),
  head: () => ({
    meta: pageMeta(m.meta_about(), m.meta_about_description(), "about"),
    links: hreflangLinks("/about"),
    scripts: [{ type: "application/ld+json", children: aboutFaqJsonLd() }]
  }),
  component: AboutRoute
})

function AboutRoute() {
  return <AboutPage verifiedBenefits={<VerifiedBenefitList layout="stacked" className="mt-3" />} />
}
