import { createServerOnlyFn } from "@tanstack/react-start"

import type { League } from "@/types/league.types"
import { LEAGUE_LIMITS } from "@/constants/league.constants"
import { leagueCodeSchema } from "@/schemas/league.schema"

import { createKeyedCache } from "@/helpers/keyed-cache"
import {
  champions,
  daysLeft,
  monthDays,
  monthEnd,
  monthPoints,
  monthStart,
  monthTitles,
  rankMembers
} from "@/helpers/league-month"

import {
  areCardsFetchedSince,
  getLeagueCalendars,
  getLeagueChampions,
  getLeagueRow,
  saveLeagueChampions
} from "@/server/league-store.server"
import type { LeagueRow } from "@/server/league-store.server"
import { findListPlayers } from "@/server/player-reads.server"

export type Member = LeagueRow["members"][number]
type Calendar = { date: string; count: number }[]

const DAY_MS = 24 * 60 * 60_000

/** Cards are refreshed once a day, so a league's calendars are read again at most this often. */
const CALENDAR_CACHE_MS = 10 * 60_000
const CALENDAR_MAX = 200
const calendarCache = createKeyedCache<Map<number, Calendar>>({
  max: CALENDAR_MAX,
  ttlMs: CALENDAR_CACHE_MS
})

/**
 * Members' stored calendars from `since` on. Keyed by who is in the league: a join or leave is a new key, so
 * membership is never served stale.
 */
const cachedCalendars = (code: string, members: Member[], since: string) =>
  calendarCache.get(`${code}:${since}`, members.map((member) => member.githubId).join(","), () =>
    getLeagueCalendars(
      members.map((member) => member.githubId),
      since
    )
  )

/**
 * Writes last month's title the first time the league is opened after its points closed for good: a day after
 * the month, once every competitor's card was fetched since. Before that the page shows the live result.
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
      if (!(await areCardsFetchedSince(ids, finalAfter))) return false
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
  const calendars = await cachedCalendars(code.data, row.members, lastMonth)
  const pointsIn = (githubId: number, of: string) => {
    const calendar = calendars.get(githubId)
    return calendar ? monthPoints(calendar, of) : null
  }
  const titles = await getLeagueChampions(code.data)
  const live = champions(
    veterans.map(({ githubId, login }) => ({
      githubId,
      login,
      points: pointsIn(githubId, lastMonth)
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
        if (!player) return []
        const calendar = calendars.get(githubId)
        return [
          {
            login,
            player,
            points: pointsIn(githubId, month),
            ...(calendar ? { days: monthDays(calendar, month, now) } : {})
          }
        ]
      })
    ),
    champions:
      history.find((title) => title.month === lastMonth)?.names ??
      live.map(({ login }) => nameOf(login)),
    // Last month already has its own line above the list.
    pastChampions: history.filter((title) => title.month !== lastMonth)
  }
})
