import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { z } from "zod"

import type { LeaderboardFacets, LeaderboardSlice, ListPlayer } from "@/types/player.types"
import { SPECIAL_CARDS_SAMPLE_LOGIN } from "@/constants/profile.constants"
import { leaderboardSearchSchema } from "@/schemas/leaderboard-search.schema"

import { popularPresets } from "@/helpers/duel-presets"
import type { DuelPreset } from "@/helpers/duel-presets"
import { dailyBest } from "@/helpers/leaderboard/daily-best"
import type { DailyBestSlot } from "@/helpers/leaderboard/daily-best"
import {
  filterPlayers,
  leaderboardFacets,
  queryLeaderboard
} from "@/helpers/leaderboard/leaderboard-query"
import { pickRandomRival } from "@/helpers/pick-random-rival"
import { playerCountry } from "@/helpers/player-country"
import { rankChanges } from "@/helpers/scoring/rank-change"
import { matchesPlayer } from "@/helpers/search-text"

import { locales } from "@/paraglide/runtime.js"
import { cacheServerFnAnswer, LIST_ANSWER_SECONDS } from "@/server/cdn-cache.server"
import {
  cachedList,
  cachedPlayers,
  cachedRankBaseline,
  cachedTrends,
  cachedViews
} from "@/server/list-cache.server"

const HOUR_MS = 60 * 60_000

const leaderboardSliceSchema = leaderboardSearchSchema
  .pick({
    q: true,
    pos: true,
    rarity: true,
    country: true,
    language: true,
    program: true,
    verified: true,
    hof: true,
    team: true,
    sort: true,
    dir: true,
    limit: true
  })
  .extend({
    locale: z.enum(locales),
    trend: z.boolean().default(false),
    change: z.boolean().default(false)
  })

/** One page of the leaderboard plus its filter options; the table never receives the whole list. */
export const getLeaderboardSlice = createServerFn({ method: "GET" })
  .validator(leaderboardSliceSchema)
  .handler(
    async ({
      data
    }): Promise<{
      slice: LeaderboardSlice
      facets: LeaderboardFacets
      dailyBest: { world: DailyBestSlot[]; tr: DailyBestSlot[] }
    }> => {
      const { players, recentLogins } = await cachedList()
      // Read after the list: queries share one connection.
      const { columnViews } = await cachedViews()
      const viewed = players.map((player) => ({
        ...player,
        views: columnViews[player.login.toLowerCase()] ?? 0
      }))
      const slice = queryLeaderboard(viewed, data, data.locale)
      // Only the rows on screen carry these. Read after the list: queries share one connection.
      const trends = data.trend ? await cachedTrends() : null
      // Worked out inside the filtered list, like the rank beside it; another sort or the search doesn't change it.
      const changes = data.change
        ? rankChanges(
            filterPlayers(players, data).map((player) => player.login),
            await cachedRankBaseline()
          )
        : null
      cacheServerFnAnswer({ maxAgeSeconds: LIST_ANSWER_SECONDS })
      return {
        slice: {
          ...slice,
          players: slice.players.map((player) => {
            const login = player.login.toLowerCase()
            return {
              ...player,
              ...(trends ? { trend: trends[login] } : {}),
              ...(changes ? { change: changes.get(login) } : {})
            }
          })
        },
        facets: leaderboardFacets(players, data),
        dailyBest: {
          world: dailyBest(players, recentLogins),
          tr: dailyBest(
            players.filter((player) => playerCountry(player) === "TR"),
            recentLogins
          )
        }
      }
    }
  )

/** Rows a player search returns; the picker shows a short list and narrows as you type. */
const SEARCH_LIMIT = 20

const loginSchema = z.string().min(1).max(39)

const searchPlayersSchema = z.object({
  q: z.string().max(100),
  /** Logins to leave out, e.g. the other side of a duel or players already picked. */
  exclude: z.array(loginSchema).max(10).default([]),
  locale: z.enum(locales)
})

/** Players matching a name or login, best OVR first; an empty query returns the top players. */
export const searchPlayers = createServerFn({ method: "GET" })
  .validator(searchPlayersSchema)
  .handler(async ({ data }): Promise<ListPlayer[]> => {
    const players = await cachedPlayers()
    const excluded = new Set(data.exclude.map((login) => login.toLowerCase()))
    const results: ListPlayer[] = []
    for (const player of players) {
      if (results.length === SEARCH_LIMIT) break
      if (excluded.has(player.login.toLowerCase())) continue
      if (matchesPlayer(player, data.q, data.locale)) results.push(player)
    }
    cacheServerFnAnswer({ maxAgeSeconds: LIST_ANSWER_SECONDS })
    return results
  })

/** The listed players in the given order; unknown logins are skipped. */
export const getPlayersByLogin = createServerFn({ method: "GET" })
  .validator(z.object({ logins: z.array(loginSchema).max(10) }))
  .handler(async ({ data }): Promise<ListPlayer[]> => {
    const players = await cachedPlayers()
    const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
    return data.logins.flatMap((login) => byLogin.get(login.toLowerCase()) ?? [])
  })

/** Cached list data for the given logins, keyed by lower-case login; for other server code. */
export const findListPlayers = createServerOnlyFn(
  async (logins: readonly string[]): Promise<Map<string, ListPlayer>> => {
    const wanted = new Set(logins.map((login) => login.toLowerCase()))
    return new Map(
      (await cachedPlayers()).flatMap((player) =>
        wanted.has(player.login.toLowerCase())
          ? [[player.login.toLowerCase(), player] as const]
          : []
      )
    )
  }
)

/** A random player for the duel picker's dice button, never one of `exclude`; close to `ovr` when given. */
export const getRandomPlayer = createServerFn({ method: "GET" })
  .validator(
    z.object({ exclude: z.array(loginSchema).max(2).default([]), ovr: z.number().optional() })
  )
  .handler(async ({ data }): Promise<ListPlayer | null> => {
    const excluded = new Set(data.exclude.map((login) => login.toLowerCase()))
    const pool = (await cachedPlayers()).filter(
      (player) => !excluded.has(player.login.toLowerCase())
    )
    return pickRandomRival(pool, data.ovr)
  })

/** Popular duels shown under the picker. */
const POPULAR_PRESETS = 6

/**
 * Popular duel suggestions for Türkiye and the world. Without a seed the current hour is used, so the
 * server and the browser draw the same pairs; "shuffle" asks again with a random seed.
 */
export const getDuelPresets = createServerFn({ method: "GET" })
  .validator(z.object({ seed: z.number().int().nonnegative().optional() }))
  .handler(async ({ data }): Promise<{ seed: number; tr: DuelPreset[]; world: DuelPreset[] }> => {
    const { players } = await cachedList()
    const { profileViews } = await cachedViews()
    const seed = data.seed ?? Math.floor(Date.now() / HOUR_MS)
    const turkish = players.filter((player) => playerCountry(player) === "TR")
    return {
      seed,
      tr: popularPresets(turkish, seed, profileViews, POPULAR_PRESETS),
      world: popularPresets(players, seed, profileViews, POPULAR_PRESETS)
    }
  })

/**
 * The fallback card on the special cards page: the site owner's, else the top player. Nothing personal,
 * since pages may be cached; the browser swaps in the viewer's own card after sign-in is known.
 */
export const getSpecialCardsSample = createServerFn({ method: "GET" }).handler(
  async (): Promise<ListPlayer | null> => {
    const players = await cachedPlayers()
    const owner = SPECIAL_CARDS_SAMPLE_LOGIN.toLowerCase()
    return players.find((player) => player.login.toLowerCase() === owner) ?? players[0] ?? null
  }
)
