import { queryOptions } from "@tanstack/react-query"

import {
  getCompanyLeague,
  getCompanyRace,
  getLeagueBoard,
  getPlayerCompanyLeague
} from "@/api/company-league.functions"
import { getLeague, getMyLeagues } from "@/api/league.functions"
import { leagueKeys } from "@/api/query-keys"

const MINUTE_MS = 60_000

export const leagueQueryOptions = (code: string) =>
  queryOptions({
    queryKey: leagueKeys.detail(code),
    queryFn: ({ signal }) => getLeague({ data: { code }, signal }),
    staleTime: 5 * MINUTE_MS
  })

/** Only for signed-in people and only in the browser, so nothing personal ends up in the HTML. */
export const myLeaguesQueryOptions = () =>
  queryOptions({
    queryKey: leagueKeys.mine(),
    queryFn: ({ signal }) => getMyLeagues({ signal }),
    staleTime: MINUTE_MS
  })

/** The public ranking; the same for everyone, so the page's server render carries it. */
export const leagueBoardQueryOptions = () =>
  queryOptions({
    queryKey: leagueKeys.board(),
    queryFn: ({ signal }) => getLeagueBoard({ signal }),
    staleTime: 5 * MINUTE_MS
  })

export const companyLeagueQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: leagueKeys.company(slug),
    queryFn: ({ signal }) => getCompanyLeague({ data: { slug }, signal }),
    staleTime: 5 * MINUTE_MS
  })

/** Only for the company's verified members and only in the browser, so no points end up in the HTML. */
export const companyRaceQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: leagueKeys.companyRace(slug),
    queryFn: ({ signal }) => getCompanyRace({ data: { slug }, signal }),
    staleTime: 5 * MINUTE_MS
  })

export const playerCompanyLeagueQueryOptions = (login: string) =>
  queryOptions({
    queryKey: leagueKeys.companyOf(login),
    queryFn: ({ signal }) => getPlayerCompanyLeague({ data: { login }, signal }),
    staleTime: 30 * MINUTE_MS
  })
