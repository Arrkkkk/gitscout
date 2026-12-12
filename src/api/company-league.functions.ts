import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import type {
  CompanyLeague,
  CompanyMember,
  CompanyRace,
  LeagueBoard,
  LeagueBoardEntry,
  LeagueFace,
  LeagueMember,
  PlayerCompanies,
  PlayerCompanyLeague,
  ProfileCompany
} from "@/types/league.types"
import type { ListPlayer } from "@/types/player.types"
import {
  FRIEND_LEAGUE_PUBLIC_MIN,
  LEAGUE_ACTIVE_MIN,
  LEAGUE_SCORE_TOP
} from "@/constants/league.constants"
import { companySlugSchema } from "@/schemas/league.schema"

import { groupCompanies } from "@/helpers/company/company-groups"
import { isListedCompany } from "@/helpers/company/company-listing"
import { companyLogo, companyNames, pickCompanyLabel } from "@/helpers/company/company-name"
import { canSeeCompanyRace } from "@/helpers/company/company-race"
import { daysLeft, monthStart, rankMembers } from "@/helpers/league-month"

import { getCurrentViewer } from "@/api/auth.functions"
import { usesSampleData } from "@/env.server"
import { getCompanyPlayerRows, getFriendLeagueRows } from "@/server/company-store.server"
import { cachedPlayers } from "@/server/list-cache.server"
import { readShared, writeShared } from "@/server/shared-cache.server"

/**
 * Company points come from calendars that refresh daily at best, so the companies and friend leagues are read together
 * twice an hour, for every server through the shared cache.
 */
const DATA_MS = 30 * 60_000
const SHARED_KEY = "company-leagues:v8"

const playerSchema = z.object({
  githubId: z.number().nullable(),
  login: z.string(),
  points: z.number()
})

const dataSchema = z.object({
  at: z.number(),
  month: z.string(),
  companies: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      org: z.string().nullable(),
      /** Slugs of plain names that joined this league because the account name holds them. */
      aliases: z.array(z.string()),
      players: z.array(playerSchema)
    })
  ),
  /** Every player's raw company field by lowercased login, for the companies on their profile. */
  people: z.record(z.string(), z.string()),
  friends: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      members: z.array(playerSchema.extend({ githubId: z.number() }))
    })
  )
})

type CompanyData = z.infer<typeof dataSchema>

/** Every company league's people this month, small companies kept for their profiles, and the friend leagues. */
async function loadData(month: string): Promise<CompanyData> {
  // One after the other: the pooler connection can't take overlapping queries.
  const players = await getCompanyPlayerRows(month)
  const friends = await getFriendLeagueRows(month, FRIEND_LEAGUE_PUBLIC_MIN)
  const people = Object.fromEntries(
    players.map((player) => [player.login.toLowerCase(), player.company])
  )
  const companies = groupCompanies(
    players.map((player) => ({
      company: player.company,
      player: { githubId: player.githubId, login: player.login, points: player.points }
    }))
  )
  return { at: Date.now(), month, companies, people, friends }
}

let local: CompanyData | null = null
let loading: Promise<CompanyData> | null = null

/** The shared copy outlives its freshness, so a failed read can still fall back to it. */
const SHARED_TTL_S = 24 * 60 * 60
const RETRY_MS = 60_000

const isUsable = (data: CompanyData, month: string) =>
  data.month === month && Date.now() - data.at < DATA_MS

/**
 * This server's copy, then the shared one, then the database; a new month always reads again. When the database
 * fails, an older copy of the same month is served instead of an error page.
 */
const cachedData = createServerOnlyFn(async (): Promise<CompanyData> => {
  const month = monthStart(new Date())
  if (local && isUsable(local, month)) return local
  loading ??= (async () => {
    const shared = usesSampleData ? null : await readShared(SHARED_KEY, dataSchema)
    if (shared && isUsable(shared, month)) return shared
    try {
      const fresh = await loadData(month)
      if (!usesSampleData) await writeShared(SHARED_KEY, fresh, SHARED_TTL_S)
      return fresh
    } catch (error) {
      const stale = [local, shared].find((data) => data?.month === month)
      if (!stale) throw new Error("Could not load the company leagues", { cause: error })
      console.error("[company-leagues] load failed, serving an older copy", error)
      // Fresh for one more minute on this server only, so a struggling database isn't asked on every request.
      return { ...stale, at: Date.now() - DATA_MS + RETRY_MS }
    }
  })().finally(() => {
    loading = null
  })
  local = await loading
  return local
})

const byLogin = (players: readonly ListPlayer[]) =>
  new Map(players.map((player) => [player.login.toLowerCase(), player]))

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

type ListedMember = { player: ListPlayer; points: number }

/** Whether a login belongs to a verified account, from the cached player list. */
const verifiedIn = (players: Map<string, ListPlayer>) => (login: string) =>
  players.get(login.toLowerCase())?.verified === true

const listMembers = (
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): ListedMember[] =>
  members.flatMap((member) => {
    const player = players.get(member.login.toLowerCase())
    return player ? [{ player, points: member.points }] : []
  })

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
        .slice(0, 3)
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
      .slice(0, 3)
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
    const friends = data.friends.map((league) => ({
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

/** The slugs of every company league page, for the sitemap; read from the same cache as the pages. */
export const getCompanyLeagueSlugs = createServerOnlyFn(async (): Promise<string[]> => {
  const data = await cachedData()
  const players = byLogin(await cachedPlayers())
  return data.companies
    .filter((company) =>
      isListedCompany({ org: company.org, members: company.players }, verifiedIn(players))
    )
    .map((company) => company.slug)
})

/**
 * One company's members, however few: every company linked to a GitHub account has a page, so a profile can
 * always point to it. Only listed companies (`isListedCompany`) are on the board and in the sitemap.
 */
const findCompanyLeague = createServerOnlyFn(async (slug: string) => {
  const data = await cachedData()
  const company = data.companies.find((row) => row.slug === slug)
  if (!company) return null
  return { data, company, members: company.players }
})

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

/** The company's verified members ranked by this month's points. */
const raceOf = (
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
) =>
  rankMembers(
    listMembers(members, players)
      .filter(({ player }) => player.verified)
      .map(({ player, points }): Omit<LeagueMember, "rank"> => ({
        login: player.login,
        player,
        points
      }))
  )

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
 * The company league a player's GitHub profile puts them in; null without one. Their place in its race is
 * worked out only for the verified person themselves.
 */
const findPlayerLeague = createServerOnlyFn(
  async (
    data: CompanyData,
    login: string,
    ownRace: boolean
  ): Promise<PlayerCompanyLeague | null> => {
    // Their first company with a league, in the order their GitHub field names them.
    const company = companyNames(data.people[login])
      .map((name) =>
        data.companies.find((row) => row.slug === name.slug || row.aliases.includes(name.slug))
      )
      .find((row) => row?.players.some((player) => player.login.toLowerCase() === login))
    if (!company) return null
    const found = await findCompanyLeague(company.slug)
    if (!found) return null
    const race = ownRace ? raceOf(found.members, byLogin(await cachedPlayers())) : []
    return {
      slug: company.slug,
      name: company.name,
      logo: companyLogo(company.org),
      rank: race.find((member) => member.login.toLowerCase() === login)?.rank ?? null,
      members: found.members.length
    }
  }
)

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
    const ownRace = viewer?.eligible === true && viewer.login.toLowerCase() === login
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
