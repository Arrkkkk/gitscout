import { notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import type {
  CompanyLeague,
  CompanyMember,
  CompanyRace,
  LeagueBoard,
  LeagueBoardEntry,
  LeagueFace,
  PlayerCompanies,
  ProfileCompany
} from "@/types/league.types"
import type { ListPlayer } from "@/types/player.types"
import {
  FRIEND_LEAGUE_PUBLIC_MIN,
  LEAGUE_ACTIVE_MIN,
  LEAGUE_FACES,
  LEAGUE_SCORE_TOP
} from "@/constants/league.constants"
import { companySlugSchema } from "@/schemas/league.schema"

import { isListedCompany } from "@/helpers/company/company-listing"
import { companyLogo, companyNames, pickCompanyLabel } from "@/helpers/company/company-name"
import { canSeeCompanyRace } from "@/helpers/company/company-race"
import { daysLeft } from "@/helpers/league-month"
import { sameLogin } from "@/helpers/same-login"

import {
  byLogin,
  cachedData,
  findCompanyLeague,
  findPlayerLeague,
  listMembers,
  raceOf,
  verifiedIn
} from "@/server/company-leagues.server"
import { cachedFriendLeagues } from "@/server/friend-leagues.server"
import { cachedPlayers } from "@/server/list-cache.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** The best members' average: a league of 25 doesn't win on headcount alone. */
const leagueScore = (points: readonly number[]) => {
  const top = [...points].sort((a, b) => b - a).slice(0, LEAGUE_SCORE_TOP)
  return top.length === 0 ? 0 : Math.round(top.reduce((sum, value) => sum + value, 0) / top.length)
}

const faceOf = (player: ListPlayer): LeagueFace => ({
  login: player.login,
  avatarUrl: player.avatarUrl
})

const initialOf = (player: ListPlayer) =>
  Array.from((player.name || player.login).trim())[0]?.toLocaleUpperCase("tr") ?? "?"

const byRating = (a: { player: ListPlayer }, b: { player: ListPlayer }) =>
  b.player.ovrExact - a.player.ovrExact || a.player.login.localeCompare(b.player.login)

/**
 * Monthly points only ever count for people who chose to take part: a friend league's members joined it, a
 * company league races its verified members once there are enough of them. Everyone else is only named there.
 */
function boardEntry(
  kind: LeagueBoardEntry["kind"],
  id: string,
  name: string,
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): Omit<LeagueBoardEntry, "rank" | "logo"> {
  const listed = listMembers(members, players)
  const verified = listed.filter(({ player }) => player.verified)
  if (kind === "friend") {
    return {
      kind,
      id,
      name,
      members: listed.length,
      verified: verified.length,
      score: leagueScore(listed.map(({ points }) => points)),
      // A friend league's members are for people with its link; the ranking shows only their initials.
      initials: [...listed]
        .sort((a, b) => b.points - a.points)
        .slice(0, LEAGUE_FACES)
        .map(({ player }) => initialOf(player)),
      faces: []
    }
  }
  return {
    kind,
    id,
    name,
    members: listed.length,
    verified: verified.length,
    score:
      verified.length >= LEAGUE_ACTIVE_MIN
        ? leagueScore(verified.map(({ points }) => points))
        : null,
    initials: [],
    // By card rating, which is public anyway: faces picked by points would give the race away.
    faces: [...listed]
      .sort(byRating)
      .slice(0, LEAGUE_FACES)
      .map(({ player }) => faceOf(player))
  }
}

/**
 * Every company league and every friend league with a few members. Leagues with a score are ranked by it; company
 * leagues without enough verified members follow alphabetically, so a company is easy to find.
 */
export const getLeagueBoard = createServerFn({ method: "GET" }).handler(
  async (): Promise<LeagueBoard> => {
    const data = await cachedData()
    const players = byLogin(await cachedPlayers())
    const companies = data.companies.flatMap((company) =>
      isListedCompany({ org: company.org, members: company.players }, verifiedIn(players))
        ? [
            {
              ...boardEntry("company", company.slug, company.name, company.players, players),
              logo: companyLogo(company.org)
            }
          ]
        : []
    )
    const friends = (await cachedFriendLeagues()).map((league) => ({
      ...boardEntry("friend", league.key, league.name, league.members, players),
      logo: null
    }))
    const entries = [
      ...companies,
      ...friends.filter((entry) => entry.members >= FRIEND_LEAGUE_PUBLIC_MIN)
    ]
    const ranked = entries
      .flatMap((entry) => (entry.score === null ? [] : [{ ...entry, score: entry.score }]))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .map((entry, index) => ({ ...entry, rank: index + 1 }))
    const listed = entries
      .filter((entry) => entry.score === null)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({ ...entry, rank: null }))
    return {
      month: data.month,
      daysLeft: daysLeft(data.month, new Date()),
      entries: [...ranked, ...listed]
    }
  }
)

const slugInput = z.object({ slug: companySlugSchema })

/**
 * A company's people for anyone, highest card first. Nothing in it depends on who is looking and it carries no
 * monthly points: being named at a company on GitHub isn't agreeing to have your month compared there.
 */
export const getCompanyLeague = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyLeague> => {
    const found = await findCompanyLeague(input.slug)
    if (!found) throw notFound()
    const players = byLogin(await cachedPlayers())
    const members: CompanyMember[] = listMembers(found.members, players)
      .sort(byRating)
      .map(({ player }) => ({ login: player.login, player }))
    return {
      slug: input.slug,
      name: found.company.name,
      logo: companyLogo(found.company.org),
      org: found.company.org,
      month: found.data.month,
      verified: members.filter((member) => member.player.verified).length,
      listed: isListedCompany(
        { org: found.company.org, members: found.members },
        verifiedIn(players)
      ),
      members
    }
  })

/**
 * The monthly race among a company's verified members, only for one of them: the viewer has to be verified and
 * named at the company on GitHub. Anyone else gets null, so the points never leave the server for them.
 */
export const getCompanyRace = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyRace | null> => {
    // The answer depends on who is asking: no shared cache may keep it.
    setResponseHeader("Cache-Control", "private, no-store")
    const found = await findCompanyLeague(input.slug)
    if (!found || !canSeeCompanyRace(await getCurrentViewer(), found.members)) return null
    const players = byLogin(await cachedPlayers())
    return {
      month: found.data.month,
      daysLeft: daysLeft(found.data.month, new Date()),
      members: raceOf(found.members, players)
    }
  })

/**
 * The companies a player's GitHub profile names, each with its league page when it is linked to a GitHub account,
 * and the league their first company puts them in. A plain name without an account is shown as text.
 */
export const getPlayerCompanyLeague = createServerFn({ method: "GET" })
  .validator(z.object({ login: z.string().min(1).max(39) }))
  .handler(async ({ data: input }): Promise<PlayerCompanies> => {
    // The person's own place rides along when they ask for themselves: no shared cache may keep it.
    setResponseHeader("Cache-Control", "private, no-store")
    const data = await cachedData()
    const login = input.login.toLowerCase()
    const viewer = await getCurrentViewer()
    const ownRace = viewer?.eligible === true && sameLogin(viewer.playerLogin, login)
    const league = await findPlayerLeague(data, login, ownRace)
    const companies = companyNames(data.people[login]).map((company): ProfileCompany => {
      const row = data.companies.find(
        (entry) => entry.slug === company.slug || entry.aliases.includes(company.slug)
      )
      const org = company.org ?? row?.org ?? null
      return {
        name: row?.name ?? pickCompanyLabel([company.label]),
        org,
        logo: companyLogo(org),
        slug: row?.slug ?? null
      }
    })
    return { league, companies }
  })
