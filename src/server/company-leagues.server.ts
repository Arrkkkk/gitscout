import { createServerOnlyFn } from "@tanstack/react-start"
import { z } from "zod"

import type { LeagueMember, PlayerCompanyLeague } from "@/types/league.types"
import type { ListPlayer } from "@/types/player.types"
import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import { groupCompanies } from "@/helpers/company/company-groups"
import { isListedCompany } from "@/helpers/company/company-listing"
import { companyLogo, companyNames } from "@/helpers/company/company-name"
import { monthStart, rankMembers } from "@/helpers/league-month"

import { usesSampleData } from "@/env.server"
import { getCompanyPlayerRows, getFriendLeagueRows } from "@/server/company-store.server"
import { cachedPlayers } from "@/server/list-cache.server"
import { readShared, writeShared } from "@/server/shared-cache.server"

/**
 * Company points come from calendars that refresh daily at best, so the companies and friend leagues are read together
 * twice an hour, for every server through the shared cache.
 */
const DATA_MS = 30 * 60_000
const SHARED_KEY = "company-leagues:v9"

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

export type CompanyData = z.infer<typeof dataSchema>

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

/** The shared copy outlives its freshness, so a failed read can still fall back to it. */
const SHARED_TTL_S = 24 * 60 * 60
const RETRY_MS = 60_000

const isUsable = (data: CompanyData, month: string) =>
  data.month === month && Date.now() - data.at < DATA_MS

/**
 * This server's copy, then the shared one, then the database; a new month always reads again. When the database
 * fails, an older copy of the same month is served instead of an error page.
 */
export const cachedData = createServerOnlyFn(async (): Promise<CompanyData> => {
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

export const byLogin = (players: readonly ListPlayer[]) =>
  new Map(players.map((player) => [player.login.toLowerCase(), player]))

/** Whether a login belongs to a verified account, from the cached player list. */
export const verifiedIn = (players: Map<string, ListPlayer>) => (login: string) =>
  players.get(login.toLowerCase())?.verified === true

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
export const findCompanyLeague = createServerOnlyFn(async (slug: string) => {
  const data = await cachedData()
  const company = data.companies.find((row) => row.slug === slug)
  if (!company) return null
  return { data, company, members: company.players }
})

/**
 * The company league a player's GitHub profile puts them in; null without one. Their place in its race is
 * worked out only for the verified person themselves.
 */
export const findPlayerLeague = createServerOnlyFn(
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

let local: CompanyData | null = null
let loading: Promise<CompanyData> | null = null

/** The company's verified members ranked by this month's points. */
export const raceOf = (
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

export type ListedMember = { player: ListPlayer; points: number }

export const listMembers = (
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): ListedMember[] =>
  members.flatMap((member) => {
    const player = players.get(member.login.toLowerCase())
    return player ? [{ player, points: member.points }] : []
  })
