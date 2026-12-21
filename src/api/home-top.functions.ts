import { notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import type {
  HomeData,
  ListPlayer,
  RecentAdditions,
  RisersPageData,
  Top,
  TopHub,
  TopProgress,
  WeeklyRisers
} from "@/types/player.types"
import { COUNTRY_PAGE_MIN, UPCOMING_LIMIT, UPCOMING_MIN } from "@/constants/country-pages.constants"
import { EXAMPLE_LOGINS, TR_DUEL_SAMPLE_LOGINS } from "@/constants/example-players.constants"
import { LANGUAGE_PAGE_MIN } from "@/constants/language.constants"
import { risersSearchSchema } from "@/schemas/risers-search.schema"

import { specialSample } from "@/helpers/card/special-sample"
import { featuredOrder } from "@/helpers/featured-players"
import { liveRisers } from "@/helpers/leaderboard/live-risers"
import { weekId } from "@/helpers/leaderboard/riser-weeks"
import { weeklyRisers } from "@/helpers/leaderboard/weekly-risers"
import { countPlayerCountries, playerCountry } from "@/helpers/player-country"

import { cacheServerFnAnswer, LIST_ANSWER_SECONDS } from "@/server/cdn-cache.server"
import {
  cachedList,
  cachedPlayers,
  cachedRiserWeeks,
  cachedRises,
  cachedSnapshotRatings,
  cachedTrends,
  cachedWeekRises
} from "@/server/list-cache.server"
import { countryGroups, findTop, languageGroups, topEntries } from "@/server/top-pages.server"
import type { TopGroup } from "@/server/top-pages.server"

const HOUR_MS = 60 * 60_000

/**
 * How long the CDN keeps the "recently added" answer. The rest of the home page is kept an hour; a new card
 * should show within minutes, and one answer a minute per region still costs next to nothing.
 */
const RECENT_ANSWER_SECONDS = 60

/** Rows in each home page top list. */
const HOME_TOP_LIMIT = 10
/** Cards in the "recently added" strip; the wide grid fits eight in one row. */
const HOME_RECENT_LIMIT = 8
/** Risers on the home strip: one row of the wide grid. */
const HOME_RISERS_LIMIT = 8
/** Featured cards sent with the page; "Another card" cycles through them. */
const HOME_FEATURED_LIMIT = 12
/** Cards per tab in the home page's "top by country / language" section; two rows of three. */
const HOME_TOP_ENTRIES = 6
/** Flags in the hero's proof line. */
const HOME_COUNTRY_FLAGS = 5

const ranked = (players: readonly ListPlayer[], trends: Record<string, number[]>) =>
  players.slice(0, HOME_TOP_LIMIT).map((player, index) => ({
    ...player,
    rank: index + 1,
    trend: trends[player.login.toLowerCase()]
  }))

/** The home page's data: a few dozen players instead of the whole list. */
export const getHome = createServerFn({ method: "GET" }).handler(async (): Promise<HomeData> => {
  const { players, recentLogins } = await cachedList()
  // Read after the list: queries share one connection.
  const trends = await cachedTrends()
  const rises = await cachedRises()
  const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
  const turkish = players.filter((player) => playerCountry(player) === "TR")
  const seed = Math.floor(Date.now() / HOUR_MS)
  const recentSet = new Set(recentLogins)
  const { countries } = countPlayerCountries(players)
  const featured = {
    world: featuredOrder(players, recentSet, seed).slice(0, HOME_FEATURED_LIMIT),
    tr: featuredOrder(players, recentSet, seed, "TR").slice(0, HOME_FEATURED_LIMIT)
  }
  cacheServerFnAnswer({ maxAgeSeconds: LIST_ANSWER_SECONDS })
  return {
    top: { world: ranked(players, trends), tr: ranked(turkish, trends) },
    totals: { world: players.length, tr: turkish.length },
    examples: EXAMPLE_LOGINS.flatMap((login) => byLogin.get(login) ?? []),
    featured,
    // A different seed from the featured card, which is also left out, so the two never show the same person.
    specialSample: {
      world: specialSample(players, seed + 1, "world", featured.world[0]?.login),
      tr: specialSample(players, seed + 1, "tr", featured.tr[0]?.login)
    },
    duelSample: { tr: TR_DUEL_SAMPLE_LOGINS.flatMap((login) => byLogin.get(login) ?? []) },
    topCountries: topEntries(countryGroups(players)).slice(0, HOME_TOP_ENTRIES),
    topLanguages: topEntries(languageGroups(players)).slice(0, HOME_TOP_ENTRIES),
    risers: weeklyRisers(rises, players, HOME_RISERS_LIMIT),
    countries: {
      top: countries.slice(0, HOME_COUNTRY_FLAGS).map((entry) => entry.country),
      total: countries.length
    },
    verifiedTotal: players.filter((player) => player.verified).length
  }
})

/** The home page's newest cards and the last day's count, on a much shorter CDN time than `getHome`. */
export const getRecentAdditions = createServerFn({ method: "GET" }).handler(
  async (): Promise<RecentAdditions> => {
    const { at, players, latest, lastWeekCount } = await cachedList()
    const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
    cacheServerFnAnswer({ maxAgeSeconds: RECENT_ANSWER_SECONDS })
    return {
      recent: latest
        .flatMap((entry) => {
          const player = byLogin.get(entry.login.toLowerCase())
          return player ? [{ player, addedAt: entry.addedAt }] : []
        })
        .slice(0, HOME_RECENT_LIMIT),
      lastWeekCount,
      generatedAt: new Date(at).toISOString()
    }
  }
)

/** Weeks looked back through for one where someone rose, when nobody did in the newest. */
const RISERS_FALLBACK_WEEKS = 8

/**
 * One week's risers for the risers page: the asked week, or by default the newest week anyone rose in. The
 * next update always comes from the newest snapshot, whichever week is shown.
 */
export const getRisers = createServerFn({ method: "GET" })
  .validator(risersSearchSchema)
  .handler(async ({ data }): Promise<RisersPageData> => {
    const [players, weeks] = await Promise.all([cachedPlayers(), cachedRiserWeeks()])
    const options = weeks.map((week) => ({ id: weekId(week.takenAt), ...week }))
    const newest = weeklyRisers(await cachedRises(), players)
    const baseline = await cachedSnapshotRatings()
    const live = {
      entries: liveRisers(players, baseline.ratings),
      since: baseline.takenAt
    }
    const page = (risers: WeeklyRisers, week: string | null, fallback: boolean) => ({
      ...risers,
      nextAt: newest.nextAt,
      weeks: options,
      week,
      fallback,
      live
    })

    const asked = data.week ? weeks.find((week) => weekId(week.takenAt) === data.week) : undefined
    if (asked) {
      return page(weeklyRisers(await cachedWeekRises(asked), players), weekId(asked.takenAt), false)
    }
    for (const [index, week] of weeks.slice(0, RISERS_FALLBACK_WEEKS).entries()) {
      const risers = weeklyRisers(await cachedWeekRises(week), players)
      if (risers.entries.length > 0) return page(risers, weekId(week.takenAt), index > 0)
    }
    const [latest] = weeks
    return page(newest, latest ? weekId(latest.takenAt) : null, false)
  })

/** Countries and languages with their own page, each with those closest to one, for the "top developers" hub. */
export const getTopHub = createServerFn({ method: "GET" }).handler(async (): Promise<TopHub> => {
  const players = await cachedPlayers()
  const countries = countryGroups(players)
  const languages = languageGroups(players)
  const upcoming = (groups: TopGroup[]): TopProgress[] =>
    groups
      .filter((group) => group.players.length < group.min && group.players.length >= UPCOMING_MIN)
      .sort((a, b) => b.players.length - a.players.length)
      .slice(0, UPCOMING_LIMIT)
      .map(({ players: group, ...rest }) => ({ ...rest, total: group.length }))
  cacheServerFnAnswer({ maxAgeSeconds: LIST_ANSWER_SECONDS })
  return {
    countries: topEntries(countries),
    languages: topEntries(languages),
    upcomingCountries: upcoming(countries),
    upcomingLanguages: upcoming(languages),
    countryMin: COUNTRY_PAGE_MIN,
    languageMin: LANGUAGE_PAGE_MIN
  }
})

/** One country's or language's page by its URL segment; an unknown segment is a 404. */
export const getTop = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().max(60) }))
  .handler(async ({ data }): Promise<Top> => {
    const top = await findTop(data.slug)
    if (!top) throw notFound()
    return top
  })
