import { useQuery } from "@tanstack/react-query"

import { sameLogin } from "@/helpers/same-login"

import { useViewer } from "@/hooks/use-viewer"

import { Skeleton } from "@/components/ui/skeleton"
import { LeagueRow } from "@/features/leagues/components/LeagueRow"
import { companyRaceQueryOptions } from "@/api/league.queries"
import * as m from "@/paraglide/messages.js"

/**
 * The monthly race among a company's verified members, asked for in the browser only by one of them. The server
 * decides who gets it; this only keeps everyone else from asking.
 */
export function CompanyRace({ slug }: { slug: string }) {
  const { data: viewer } = useViewer()
  const { data: race, isPending } = useQuery(companyRaceQueryOptions(slug))
  const login = viewer?.login

  if (isPending) return <Skeleton className="h-40 w-full rounded-xl" />
  if (!race) return null
  const max = Math.max(0, ...race.members.map((member) => member.points ?? 0))

  return (
    <section aria-labelledby="company-race-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="company-race-heading" className="text-lg font-semibold">
          {m.company_race_heading()}
        </h2>
        <p className="text-sm text-muted-foreground">
          {m.company_race_meta({ count: race.members.length, days: race.daysLeft })}
        </p>
      </div>
      <ol className="surface flex flex-col divide-y overflow-hidden">
        {race.members.map((member) => (
          <LeagueRow
            key={member.login}
            member={member}
            max={max}
            isViewer={sameLogin(member.login, login)}
          />
        ))}
      </ol>
      <p className="text-xs text-pretty text-muted-foreground">{m.company_race_note()}</p>
    </section>
  )
}
