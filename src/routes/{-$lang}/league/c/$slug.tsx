import { createFileRoute, redirect } from "@tanstack/react-router"

import { COMPANY_ALIASES } from "@/constants/company-aliases.constants"
import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { CompanyLeagueNotFound } from "@/features/leagues/components/CompanyLeagueNotFound"
import { CompanyLeaguePage } from "@/features/leagues/components/CompanyLeaguePage"
import { LeagueBoardSkeleton } from "@/features/leagues/components/LeagueBoardSkeleton"
import { companyLeagueQueryOptions } from "@/api/league.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/c/$slug")({
  beforeLoad: ({ params }) => {
    const canonical = COMPANY_ALIASES[params.slug]
    if (canonical) {
      throw redirect({
        to: "/{-$lang}/league/c/$slug",
        params: { ...params, slug: canonical },
        statusCode: 301
      })
    }
  },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(companyLeagueQueryOptions(params.slug)),
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? [
          ...pageMeta(
            m.meta_company_league({ name: loaderData.name }),
            m.meta_company_league_description({ name: loaderData.name }),
            "company-league"
          ),
          // A company with only a few people is reached from their profiles; search engines get the listed ones.
          ...(loaderData.listed ? [] : [{ name: "robots", content: "noindex" }])
        ]
      : pageMeta(m.meta_leagues(), m.league_board_lead(), "league"),
    links: hreflangLinks(`/league/c/${params.slug}`)
  }),
  pendingComponent: () => <LeagueBoardSkeleton ranked={false} />,
  notFoundComponent: CompanyLeagueNotFound,
  component: CompanyLeagueRoute
})

function CompanyLeagueRoute() {
  const { slug } = Route.useParams()
  return <CompanyLeaguePage slug={slug} />
}
