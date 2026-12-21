import { z } from "zod"

import type { ListPlayer } from "@/types/player.types"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { listPlayerSchema } from "@/schemas/player.schema"

import type { LanguageMix } from "@/helpers/season/season-mentors"

import { usesSampleData } from "@/env.server"
import {
  countPlayers,
  countRecentPlayers,
  getLanguageMixes,
  getLatestAdditions,
  getLatestSnapshotRatings,
  getRankBaseline,
  getRankBaselineTakenAt,
  getRecentLogins,
  getRecentProfileViews,
  getRisesBetween,
  getSnapshotWeeks,
  getWeeklyTrends
} from "@/server/player-activity-store.server"
import { getListPlayers, mergeListPlayers } from "@/server/player-store.server"
import { readShared, writeShared } from "@/server/shared-cache.server"
import { createSharedSnapshot } from "@/server/shared-snapshot.server"
import type { Snapshot } from "@/server/shared-snapshot.server"

/** The strip's 8 cards are over-fetched so it still fills when entries with no match in the list (deleted, not yet listed) drop out. */
const LATEST_LIMIT = 12

/** A new card reaches every server within this time; the server that added it shows it at once. */
const LIST_CACHE_MS = 5 * 60_000

/**
 * The whole list is over 1 MB and grows with every card, so it is read once a day for all servers together; in
 * between only the changed players are. Every write to a player row, hand edits included, marks it changed; a
 * player deleted by hand shows as a smaller count and brings the full read forward.
 */
const FULL_LIST_MS = 24 * 60 * 60_000
/** Longer than the oldest full copy any server accepts (1.5 × `FULL_LIST_MS`). */
const SHARED_TTL_SECONDS = 48 * 60 * 60

/** Views move with every visit but only weigh rankings and duel picks, so they are read once an hour. */
const VIEWS_MS = 60 * 60_000

/** Trend lines follow the weekly card refreshes spread over the week; a few hours late is fine. */
const TRENDS_MS = 6 * 60 * 60_000

/**
 * Last month's ranks and the risers only change with a monthly snapshot. Each hour a few-row read checks for a new
 * one, and only then are they read again: a new snapshot shows within the hour, with no manual step.
 */
const SNAPSHOT_MS = 60 * 60_000
/** A safety net: read them whole once a week even if no check ever saw a change. */
const WEEK_MS = 7 * 24 * 60 * 60_000
/** Hours the home page's "added in the last week" count covers. */
const WEEK_HOURS = 7 * 24

/** Only the most viewed people weigh the ready-made duels. */
const DUEL_VIEWS_LIMIT = 300
/** Days the leaderboard's views column covers. */
const VIEWS_COLUMN_DAYS = 30

/** Weeks the trend column draws: about six months. */
const TREND_WEEKS = 26

const listDataSchema = z.object({
  players: z.array(listPlayerSchema),
  /** When recently changed players last changed, by lowercase login. */
  changedAt: z.record(z.string(), z.number()),
  recentLogins: z.array(z.string()),
  latest: z.array(z.object({ login: z.string(), addedAt: z.string() })),
  lastWeekCount: z.number()
})

type ListData = z.infer<typeof listDataSchema>

const viewsSchema = z.object({
  /** The most viewed people's views over the last week, for the ready-made duels. */
  profileViews: z.record(z.string(), z.number()),
  /** Everyone's views for the leaderboard column. */
  columnViews: z.record(z.string(), z.number())
})

type Views = z.infer<typeof viewsSchema>

const trendsSchema = z.record(z.string(), z.array(z.number()))
const languageMixesSchema = z.record(z.string(), z.array(z.tuple([z.string(), z.number()])))

const rankBaselineSchema = z.object({
  /** The snapshot the ranks come from; null when none is old enough. */
  takenAt: z.string().nullable(),
  ranks: z.record(z.string(), z.number())
})

type RankBaseline = z.infer<typeof rankBaselineSchema>

const storedRiseSchema = z.object({ login: z.string(), before: z.number(), after: z.number() })

const weekSchema = z.object({ takenAt: z.string(), previousAt: z.string() })

/** One week's rises, between the snapshots it names; both null until there are two comparable ones. */
export type Rises = {
  rises: z.infer<typeof storedRiseSchema>[]
  takenAt: string | null
  previousAt: string | null
}

/** Every week there is, newest first, with the newest week's rises. */
const risesSchema = z.object({
  weeks: z.array(weekSchema),
  rises: z.array(storedRiseSchema),
  /** The newest snapshot's ratings, which the live risers compare the list with until the next one. */
  baseline: z.object({ takenAt: z.string().nullable(), ratings: z.record(z.string(), z.number()) })
})

type RisesData = z.infer<typeof risesSchema>

/** A snapshot week as the shared copy keeps it. */
export type RiserWeek = z.infer<typeof weekSchema>

const loadRises = async (): Promise<RisesData> => {
  const weeks = await getSnapshotWeeks()
  const [latest] = weeks
  return {
    weeks: weeks.map((week) => ({
      takenAt: week.takenAt.toISOString(),
      previousAt: week.previousAt.toISOString()
    })),
    rises: latest ? await getRisesBetween(latest) : [],
    baseline: await loadBaseline()
  }
}

const loadBaseline = async (): Promise<RisesData["baseline"]> => {
  const { takenAt, ratings } = await getLatestSnapshotRatings()
  return { takenAt: takenAt?.toISOString() ?? null, ratings }
}

/** The risers again only when a newer snapshot came in; otherwise just the few-row list of weeks. */
const updateRises = async (data: RisesData): Promise<RisesData> => {
  const weeks = await getSnapshotWeeks()
  if (weeks[0]?.takenAt.toISOString() !== data.weeks[0]?.takenAt) return loadRises()
  return {
    ...data,
    weeks: weeks.map((week) => ({
      takenAt: week.takenAt.toISOString(),
      previousAt: week.previousAt.toISOString()
    }))
  }
}

const rankBaselineFrom = async (takenAt: string | null): Promise<RankBaseline> => ({
  takenAt,
  ranks: takenAt === null ? {} : await getRankBaseline()
})

/** Older weeks never change once the next snapshot is in, so each server keeps them once read. */
const pastRises = new Map<string, Rises["rises"]>()

/**
 * Shared copies outlive deployments, so a new deployment starts from the previous one's list instead of reading
 * it all again. Raise when what is stored changes without `SCORE_VERSION`: a field's shape, the list query's
 * projection, or a constant that decides the content (`TREND_WEEKS`, the views limits, `LANGUAGE_MIN_SHARE`,
 * the Gitscout badges). Older deployments still running write the same key, so they must agree on it.
 */
const FORMAT = 3
const sharedKey = (name: string) => `${name}:${SCORE_VERSION}.${FORMAT}`

/**
 * Without a database the list is made-up players, and the shared copy outlives deployments under the same key a
 * real one uses, so samples stay in this server's memory only.
 */
function sharedStore<T>(name: string, data: z.ZodType<T>) {
  const schema = z.object({ at: z.number(), fullAt: z.number(), data })
  return {
    read: () => (usesSampleData ? Promise.resolve(null) : readShared(sharedKey(name), schema)),
    write: (snapshot: Snapshot<T>) =>
      usesSampleData
        ? Promise.resolve()
        : writeShared(sharedKey(name), snapshot, SHARED_TTL_SECONDS)
  }
}

/** Queries run one after the other: overlapping ones on a transaction pooler connection used to hang. */
const list = createSharedSnapshot<ListData>({
  freshMs: LIST_CACHE_MS,
  fullMs: FULL_LIST_MS,
  ...sharedStore("list", listDataSchema),
  loadFull: async () => {
    // Latest additions are read before the list: so someone added in between isn't in the strip but missing from the list.
    const latest = await getLatestAdditions(LATEST_LIMIT)
    const { players, changedAt } = await getListPlayers()
    const recentLogins = await getRecentLogins()
    const lastWeekCount = await countRecentPlayers(WEEK_HOURS)
    return { players, changedAt, recentLogins, latest, lastWeekCount }
  },
  update: async (data, since) => {
    const latest = await getLatestAdditions(LATEST_LIMIT)
    const changed = await getListPlayers(since)
    const known = mergeListPlayers(data.players, changed.players).length
    // Fewer rows than the list knows means someone was deleted, which no change read can show.
    if ((await countPlayers()) < known) {
      const { players, changedAt } = await getListPlayers()
      return {
        players,
        changedAt,
        latest,
        recentLogins: await getRecentLogins(),
        lastWeekCount: await countRecentPlayers(WEEK_HOURS)
      }
    }
    return {
      ...data,
      players: mergeListPlayers(data.players, changed.players),
      changedAt: { ...data.changedAt, ...changed.changedAt },
      latest,
      recentLogins: await getRecentLogins(),
      lastWeekCount: await countRecentPlayers(WEEK_HOURS)
    }
  }
})

const loadViews = async (previous: Views | null): Promise<Views> => {
  const profileViews = await getRecentProfileViews(7, DUEL_VIEWS_LIMIT)
  const readViews = await getRecentProfileViews(VIEWS_COLUMN_DAYS, null)
  // A failed read comes back empty; the last known counts are better than a column of zeros.
  const columnViews =
    Object.keys(readViews).length > 0 ? readViews : (previous?.columnViews ?? readViews)
  return { profileViews, columnViews }
}

/** Kept apart from the list, so the list's change reads every few minutes never carry them. */
const views = createSharedSnapshot<Views>({
  freshMs: VIEWS_MS,
  fullMs: VIEWS_MS,
  ...sharedStore("views", viewsSchema),
  loadFull: loadViews,
  update: (data) => loadViews(data)
})

/**
 * Kept apart from the list, which every page loads: only the leaderboard and the home page draw the trend. The
 * lines hold full weeks, so they are only ever read whole.
 */
const trends = createSharedSnapshot<Record<string, number[]>>({
  freshMs: TRENDS_MS,
  fullMs: TRENDS_MS,
  ...sharedStore("trends", trendsSchema),
  loadFull: async () => Object.fromEntries(await getWeeklyTrends(TREND_WEEKS)),
  update: async () => Object.fromEntries(await getWeeklyTrends(TREND_WEEKS))
})

/** Like the trends: read whole, and only by the recap's people to follow. */
const languageMixes = createSharedSnapshot<Record<string, [string, number][]>>({
  freshMs: TRENDS_MS,
  fullMs: TRENDS_MS,
  ...sharedStore("language-mixes", languageMixesSchema),
  loadFull: async () => Object.fromEntries(await getLanguageMixes()),
  update: async () => Object.fromEntries(await getLanguageMixes())
})

/** Read whole only when a newer snapshot becomes the baseline; between those only its date is checked. */
const rankBaseline = createSharedSnapshot<RankBaseline>({
  freshMs: SNAPSHOT_MS,
  fullMs: WEEK_MS,
  ...sharedStore("rank-baseline", rankBaselineSchema),
  loadFull: async () => rankBaselineFrom(await getRankBaselineTakenAt()),
  update: async (data) => {
    const takenAt = await getRankBaselineTakenAt()
    return takenAt === data.takenAt ? data : rankBaselineFrom(takenAt)
  }
})

const rises = createSharedSnapshot<RisesData>({
  freshMs: SNAPSHOT_MS,
  fullMs: WEEK_MS,
  // A new key: copies kept under the old one have another shape.
  ...sharedStore("rises-live", risesSchema),
  loadFull: loadRises,
  update: updateRises
})

export async function cachedList(): Promise<ListData & { at: number; fullAt: number }> {
  const { at, fullAt, data } = await list.get()
  return { ...data, at, fullAt }
}

/** Every player, ranked. */
export async function cachedPlayers(): Promise<ListPlayer[]> {
  return (await list.get()).data.players
}

/** Call after writing something the list shows. */
export const markListStale = () => list.markStale()

/** Views by lowercase login; a failed read shows none instead of failing the page. */
export async function cachedViews(): Promise<Views> {
  try {
    return (await views.get()).data
  } catch (error) {
    console.error("Could not read profile views", error)
    return { profileViews: {}, columnViews: {} }
  }
}

/** Weekly lines by lowercase login; a failed read shows none instead of failing the table. */
/** Every developer's biggest languages with their shares, by login. */
export async function cachedLanguageMixes(): Promise<Record<string, LanguageMix>> {
  try {
    return (await languageMixes.get()).data
  } catch (error) {
    // Without the mixes the recap only leaves its people-to-follow screen out.
    console.error("Could not read language mixes", error)
    return {}
  }
}

export async function cachedTrends(): Promise<Record<string, number[]>> {
  try {
    return (await trends.get()).data
  } catch (error) {
    console.error("Could not read weekly trends", error)
    return {}
  }
}

/** Last week's ranks by lowercase login; a failed read shows no change instead of failing the table. */
export async function cachedRankBaseline(): Promise<Record<string, number>> {
  try {
    return (await rankBaseline.get()).data.ranks
  } catch (error) {
    console.error("Could not read the rank baseline", error)
    return {}
  }
}

/** Every snapshot week, newest first; a failed read shows none instead of failing the page. */
export async function cachedRiserWeeks(): Promise<RiserWeek[]> {
  try {
    return (await rises.get()).data.weeks
  } catch (error) {
    console.error("Could not read the risers weeks", error)
    return []
  }
}

/** The last week's score rises; a failed read shows none instead of failing the page. */
export async function cachedRises(): Promise<Rises> {
  try {
    const { weeks, rises: latest } = (await rises.get()).data
    const [week] = weeks
    return { rises: latest, takenAt: week?.takenAt ?? null, previousAt: week?.previousAt ?? null }
  } catch (error) {
    console.error("Could not read the weekly risers", error)
    return { rises: [], takenAt: null, previousAt: null }
  }
}

/** The newest snapshot's ratings by lowercase login; a failed read shows no live risers instead of failing the page. */
export async function cachedSnapshotRatings(): Promise<RisesData["baseline"]> {
  try {
    return (await rises.get()).data.baseline
  } catch (error) {
    console.error("Could not read the snapshot ratings", error)
    return { takenAt: null, ratings: {} }
  }
}

/** One week's rises: the newest from the shared copy, an older one read once per server and kept. */
export async function cachedWeekRises(week: RiserWeek): Promise<Rises> {
  const latest = await cachedRises()
  if (latest.takenAt === week.takenAt) return latest
  let stored = pastRises.get(week.takenAt)
  if (!stored) {
    stored = await getRisesBetween({
      takenAt: new Date(week.takenAt),
      previousAt: new Date(week.previousAt)
    })
    pastRises.set(week.takenAt, stored)
  }
  return { rises: stored, takenAt: week.takenAt, previousAt: week.previousAt }
}
