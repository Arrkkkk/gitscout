import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import type { League, MyLeague } from "@/types/league.types"
import { LEAGUE_LIMITS } from "@/constants/league.constants"
import { createLeagueSchema, leagueCodeSchema } from "@/schemas/league.schema"

import { createKeyedCache } from "@/helpers/keyed-cache"
import {
  champions,
  daysLeft,
  monthEnd,
  monthPoints,
  monthStart,
  monthTitles,
  rankMembers
} from "@/helpers/league-month"

import { getCurrentViewer } from "@/api/auth.functions"
import { findListPlayers } from "@/api/player-list.functions"
import { fetchCalendars } from "@/server/get-github-data.server"
import {
  areMonthPointsFinal,
  claimStaleMonths,
  getLeagueChampions,
  getLeagueRow,
  getLeaguesOf,
  getMonthPoints,
  insertLeague,
  insertLeagueMember,
  removeLeague,
  removeLeagueMember,
  saveLeagueChampions,
  saveMonthPoints
} from "@/server/league-store.server"
import type { LeagueRow } from "@/server/league-store.server"
import { requireViewer } from "@/server/viewer-guard.server"

type Member = LeagueRow["members"][number]

const DAY_MS = 24 * 60 * 60_000

const codeInput = z.object({ code: z.string() })

/** A month's points for these members, asking GitHub only for the stale ones. Old points beat none. */
const loadPoints = createServerOnlyFn(
  async (members: Member[], month: string, now: Date): Promise<Map<number, number>> => {
    const ids = members.map((member) => member.githubId)
    const end = monthEnd(month)
    // Late contributions still count for a day after the month; what is fetched then is final.
    const finalAfter = end <= now ? new Date(end.getTime() + DAY_MS) : null
    const stale = new Set(await claimStaleMonths(ids, month, finalAfter))
    if (stale.size > 0) {
      try {
        const calendars = await fetchCalendars(
          members.filter((member) => stale.has(member.githubId)).map((member) => member.login),
          new Date(`${month}T00:00:00Z`),
          new Date(end.getTime() - 1000)
        )
        // Keyed by GitHub id, so a login that changed hands never scores for someone else.
        await saveMonthPoints(
          month,
          new Map(
            [...calendars].flatMap(([id, days]) =>
              stale.has(id) ? [[id, monthPoints(days, month)] as const] : []
            )
          )
        )
      } catch (error) {
        console.error("[league] could not refresh points", error)
      }
    }
    return getMonthPoints(ids, month)
  }
)

/** Points change at most hourly per member, so a server asks about a league's month this often at most. */
const POINTS_CACHE_MS = 60_000
const POINTS_MAX = 200
const pointsCache = createKeyedCache<Map<number, number>>({
  max: POINTS_MAX,
  ttlMs: POINTS_CACHE_MS
})

/** Keyed by who is in the league: a join or leave is a new key, so membership is never served stale. */
const cachedPoints = (code: string, members: Member[], month: string, now: Date) =>
  pointsCache.get(`${code}:${month}`, members.map((member) => member.githubId).join(","), () =>
    loadPoints(members, month, now)
  )

/**
 * Writes last month's title the first time the league is opened after its points closed for good: a day after
 * the month, once every competitor's points were fetched since. Before that the page shows the live result.
 */
const recordChampions = createServerOnlyFn(
  async (
    code: string,
    month: string,
    competitors: Member[],
    winners: { githubId: number; points: number | null }[],
    now: Date
  ): Promise<boolean> => {
    const finalAfter = new Date(monthEnd(month).getTime() + DAY_MS)
    if (now < finalAfter || winners.length === 0) return false
    try {
      const ids = competitors.map((member) => member.githubId)
      if (!(await areMonthPointsFinal(ids, month, finalAfter))) return false
      await saveLeagueChampions(
        code,
        month,
        winners.map((winner) => ({ githubId: winner.githubId, points: winner.points ?? 0 }))
      )
      return true
    } catch (error) {
      // The live result still shows; the next visit tries to record it again.
      console.error("[league] could not record champions", error)
      return false
    }
  }
)

/** Who takes over if the founder leaves: the oldest other member, as `removeLeagueMember` picks. */
const successorOf = (row: LeagueRow, nameOf: (login: string) => string) => {
  const next = row.members.find((member) => member.login !== row.ownerLogin)
  return next ? { login: next.login, name: nameOf(next.login) } : null
}

/**
 * A league for anyone with its link, or null when the code is malformed or unknown. The result never
 * depends on who is looking; the page and its preview image both read it.
 */
export const findLeague = createServerOnlyFn(async (input: string): Promise<League | null> => {
  const code = leagueCodeSchema.safeParse(input)
  const row = code.success ? await getLeagueRow(code.data) : null
  if (!code.success || !row) return null
  const now = new Date()
  const month = monthStart(now)
  const lastMonth = monthStart(now, -1)
  // Only people who were already members last month compete for its title.
  const veterans = row.members.filter((member) => member.joinedAt < monthEnd(lastMonth))
  // One after the other: the pooler connection can't take overlapping queries.
  const points = await cachedPoints(code.data, row.members, month, now)
  const lastPoints = await cachedPoints(code.data, veterans, lastMonth, now)
  const titles = await getLeagueChampions(code.data)
  const live = champions(
    veterans.map(({ githubId, login }) => ({
      githubId,
      login,
      points: lastPoints.get(githubId) ?? null
    }))
  )
  const recorded = titles.some((title) => title.month === lastMonth)
  // Once recorded, last month's title stays even if its winner leaves the league.
  const lastTitles =
    recorded || !(await recordChampions(code.data, lastMonth, veterans, live, now))
      ? titles
      : [...live.map(({ login }) => ({ month: lastMonth, login })), ...titles]
  const players = await findListPlayers([
    ...new Set([
      ...row.members.map((member) => member.login),
      ...titles.flatMap((title) => (title.login ? [title.login] : []))
    ])
  ])
  const nameOf = (login: string) => players.get(login)?.name ?? login
  const history = monthTitles(lastTitles, nameOf)
  return {
    code: code.data,
    name: row.name,
    ownerLogin: row.ownerLogin ?? "",
    successor: successorOf(row, nameOf),
    month,
    daysLeft: daysLeft(month, now),
    full: row.members.length >= LEAGUE_LIMITS.members,
    members: rankMembers(
      row.members.flatMap(({ githubId, login }) => {
        const player = players.get(login)
        return player ? [{ login, player, points: points.get(githubId) ?? null }] : []
      })
    ),
    champions:
      history.find((title) => title.month === lastMonth)?.names ??
      live.map(({ login }) => nameOf(login)),
    // Last month already has its own line above the list.
    pastChampions: history.filter((title) => title.month !== lastMonth)
  }
})

/** A league for anyone with its link. The result never depends on who is looking. */
export const getLeague = createServerFn({ method: "GET" })
  .validator(codeInput)
  .handler(async ({ data }): Promise<League> => {
    const league = await findLeague(data.code)
    if (!league) throw notFound()
    return league
  })

/** The signed-in person's own leagues; never cached between people. */
export const getMyLeagues = createServerFn({ method: "GET" }).handler(
  async (): Promise<MyLeague[]> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return []
    const now = new Date()
    const month = monthStart(now)
    const leagues = await getLeaguesOf(viewer.githubId, month)
    return leagues.map((league) => ({ ...league, daysLeft: daysLeft(month, now) }))
  }
)

export const createLeague = createServerFn({ method: "POST" })
  .validator(createLeagueSchema)
  .handler(async ({ data }): Promise<{ code: string }> => {
    const viewer = await requireViewer()
    const code = await insertLeague(viewer.githubId, data.name)
    if (!code) throw new Error("league:too-many")
    return { code }
  })

export const joinLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await insertLeagueMember(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
  })

export const leaveLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    if (!(await removeLeagueMember(viewer.githubId, data.code))) throw new Error("league:not-found")
  })

export const deleteLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await removeLeague(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
  })
