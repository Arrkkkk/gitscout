import { z } from "zod"

import type { StatKey } from "@/types/player.types"
import { RANK_CHANGE_MAX_DAYS, SCORE_VERSION } from "@/constants/scoring.constants"

import {
  sampleAdditions,
  sampleListPlayers,
  sampleRankBaseline,
  sampleRisers,
  sampleTrends
} from "@/helpers/sample-data"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"
import { keyOf } from "@/server/player-store-shared.server"

/** Usernames of players added in the last 24 hours; they're highlighted on the home page showcase. */
export async function getRecentLogins(): Promise<string[]> {
  if (usesSampleData) return sampleAdditions().map((entry) => entry.login)
  const sql = getDb()
  const rows = z
    .array(z.object({ login: z.string() }))
    .parse(await sql`select login from players where created_at > now() - interval '24 hours'`)
  return rows.map((row) => row.login)
}

/** Most recently added players, newest first; for the "Recently added" strip on the home page. */
export async function getLatestAdditions(
  limit: number
): Promise<{ login: string; addedAt: string }[]> {
  if (usesSampleData) return sampleAdditions().slice(0, limit)
  const sql = getDb()
  const rows = z
    .array(z.object({ login: z.string(), created_at: z.date() }))
    .parse(await sql`select login, created_at from players order by created_at desc limit ${limit}`)
  return rows.map((row) => ({ login: row.login, addedAt: row.created_at.toISOString() }))
}

/** Every stored player; the list compares it with its own count to notice deletions. */
export async function countPlayers(): Promise<number> {
  if (usesSampleData) return sampleListPlayers().length
  const sql = getDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(await sql`select count(*) as count from players`)
  return row?.count ?? 0
}

/** Number of players added in the last `hours` hours. The hourly count limits bulk adds without storing personal data; the weekly count is shown on the home page. */
export async function countRecentPlayers(hours = 1): Promise<number> {
  if (usesSampleData) return sampleAdditions().length
  const sql = getDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(
      await sql`select count(*) as count from players where created_at > now() - make_interval(hours => ${hours})`
    )
  return row?.count ?? 0
}

/**
 * Profile views over the last `days` UTC days by lowercase login, for the `limit` most viewed people (null: everyone).
 * Weighs the ready-made duels and fills the leaderboard's views column. The counters are side data: when they
 * can't be read the error is reported and the result is empty, so the pages keep working without them.
 */
export async function getRecentProfileViews(
  days: number,
  limit: number | null
): Promise<Record<string, number>> {
  if (usesSampleData) return {}
  try {
    const sql = getDb()
    const rows = z.array(z.object({ login: z.string(), views: z.coerce.number() })).parse(
      await sql`
        select login, sum(views) as views
        from profile_views
        where day > (now() at time zone 'utc')::date - ${days}::int
        group by login
        order by views desc
        limit ${limit}::int
      `
    )
    return Object.fromEntries(rows.map((row) => [row.login, row.views]))
  } catch (error) {
    console.error("Could not read profile views", error)
    return {}
  }
}

/**
 * Everyone's contributions per week over the last `weeks` full weeks by lowercase login, oldest first. The
 * newest stored week is left out: it is still running, so every line would end in a fall.
 */
export async function getWeeklyTrends(weeks: number): Promise<Map<string, number[]>> {
  if (usesSampleData) return sampleTrends(weeks)
  const sql = getDb()
  const rows = z.array(z.object({ login: z.string(), weeks: z.array(z.number()) })).parse(
    await sql`
      select login, jsonb_path_query_array(
        scored -> 'year' -> 'weeklyTotals',
        '$[last - $weeks to last - 1]',
        jsonb_build_object('weeks', ${weeks}::int)
      ) as weeks
      from players
      where scored -> 'year' ? 'weeklyTotals'
    `
  )
  return new Map(rows.map((row) => [row.login, row.weeks]))
}

/** How many of each developer's languages the mentor match reads. */
const MIX_LANGUAGES = 8

/**
 * Every developer's biggest languages with their shares, for the recap's people to follow: the list only
 * carries the languages over 20%, too few to tell a mostly-JavaScript developer from one who also writes Rust.
 */
export async function getLanguageMixes(): Promise<Map<string, [string, number][]>> {
  if (usesSampleData) return new Map()
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        login: z.string(),
        mix: z.array(z.tuple([z.string(), z.number()])).nullable()
      })
    )
    .parse(
      await sql`
        select login, (
          select jsonb_agg(jsonb_build_array(l ->> 'name', round((l ->> 'share')::numeric, 3)::float8))
          from (
            select l from jsonb_array_elements(scored -> 'positionBreakdown' -> 'languages') as l
            limit ${MIX_LANGUAGES}
          ) top
        ) as mix
        from players
      `
    )
  return new Map(rows.map((row) => [row.login, row.mix ?? []]))
}

/**
 * The snapshot the rank change column compares with: the one before the newest, since comparing with the newest
 * would empty the column on the day it is taken. Nothing older than `RANK_CHANGE_MAX_DAYS` counts.
 */
const baselineTakenAt = (sql: ReturnType<typeof getDb>) => sql`
  select distinct taken_at
  from player_snapshots
  where taken_at > now() - make_interval(days => ${RANK_CHANGE_MAX_DAYS})
  order by taken_at desc
  offset 1
  limit 1
`

/**
 * When the snapshot the rank change column compares with was taken; it moves when a new snapshot comes in, so
 * this one-row read tells whether the ranks need reading again.
 */
export async function getRankBaselineTakenAt(): Promise<string | null> {
  if (usesSampleData) return null
  const sql = getDb()
  const [row] = z.array(z.object({ taken_at: z.date() })).parse(await baselineTakenAt(sql))
  return row?.taken_at.toISOString() ?? null
}

/**
 * The ranks the leaderboard's change column compares with, by lowercase login: those of the snapshot before the
 * newest. Empty when there is none, or when it was scored by another formula.
 */
export async function getRankBaseline(): Promise<Record<string, number>> {
  if (usesSampleData) return sampleRankBaseline()
  const sql = getDb()
  const rows = z.array(z.object({ login: z.string(), rank: z.number() })).parse(
    await sql`
      select login, rank
      from player_snapshots
      where score_version = ${SCORE_VERSION}
        and taken_at = (${baselineTakenAt(sql)})
    `
  )
  return Object.fromEntries(rows.map((row) => [keyOf(row.login), row.rank]))
}

/** A score change between two snapshots; ranks are left out, as the list grows between them. */
export type StoredRise = { login: string; before: number; after: number }

/** Two consecutive snapshots scored by the same formula: one period on the risers page. */
export type SnapshotWeek = { takenAt: Date; previousAt: Date }

/** Snapshots scored by different formulas do not compare, so their pair is not a period. */
export async function getSnapshotWeeks(): Promise<SnapshotWeek[]> {
  if (usesSampleData) {
    const { takenAt, previousAt } = sampleRisers()
    return takenAt && previousAt ? [{ takenAt, previousAt }] : []
  }
  const sql = getDb()
  const rounds = z.array(z.object({ taken_at: z.date(), score_version: z.number() })).parse(
    await sql`
      select taken_at, min(score_version) as score_version
      from player_snapshots
      group by taken_at
      order by taken_at desc
    `
  )
  return rounds.flatMap((round, index) => {
    const previous = rounds[index + 1]
    return previous && previous.score_version === round.score_version
      ? [{ takenAt: round.taken_at, previousAt: previous.taken_at }]
      : []
  })
}

/** The newest snapshot's ratings by lowercase login, if it was scored by this formula. */
export type SnapshotRatings = { takenAt: Date | null; ratings: Record<string, number> }

/** Each card's rating in the newest snapshot: what this week's live risers are measured against. */
export async function getLatestSnapshotRatings(): Promise<SnapshotRatings> {
  if (usesSampleData) return { takenAt: null, ratings: {} }
  const sql = getDb()
  const rows = z.array(z.object({ login: z.string(), ovr: z.number(), taken_at: z.date() })).parse(
    await sql`
      select login, ovr, taken_at
      from player_snapshots
      where score_version = ${SCORE_VERSION}
        and taken_at = (select max(taken_at) from player_snapshots)
    `
  )
  return {
    takenAt: rows[0]?.taken_at ?? null,
    ratings: Object.fromEntries(rows.map((row) => [keyOf(row.login), row.ovr]))
  }
}

/** Matches a snapshot time to the millisecond: the database keeps microseconds, a Date only milliseconds. */
const MS = 1

/** Cards whose score rose between two snapshots, biggest gain first. */
export async function getRisesBetween({
  takenAt,
  previousAt
}: SnapshotWeek): Promise<StoredRise[]> {
  if (usesSampleData) return sampleRisers().rises
  const sql = getDb()
  const takenEnd = new Date(takenAt.getTime() + MS)
  const previousEnd = new Date(previousAt.getTime() + MS)
  return z.array(z.object({ login: z.string(), before: z.number(), after: z.number() })).parse(
    await sql`
      select now_.login, before_.ovr as before, now_.ovr as after
      from player_snapshots now_
      join player_snapshots before_
        on before_.login = now_.login
        and before_.taken_at >= ${previousAt} and before_.taken_at < ${previousEnd}
      where now_.taken_at >= ${takenAt} and now_.taken_at < ${takenEnd}
        and now_.ovr > before_.ovr
      order by now_.ovr - before_.ovr desc, now_.ovr desc, now_.login
    `
  )
}

/** One person's last stored standing and how often their profile was opened; for their own profile only. */
export type OwnerActivity = {
  /**
   * The newest snapshot scored by this formula, with how many cards it ranked; `null` before the first one.
   * The list grows between snapshots, so a rank only compares as a share of that count.
   */
  snapshot: { takenAt: Date; ovr: number; rank: number; total: number } | null
  /**
   * The card in each stored round, newest first and at most a year back: the level-up dialog draws its "before" card
   * from the newest round still in the old tier. `stats` is `null` in rounds taken before they were stored.
   */
  history: { ovr: number; stats: Record<StatKey, number> | null }[]
  /** Profile views over the last 30 UTC days. */
  views: number
}

/** Rounds come monthly: a year of them is plenty to find the card's last one in its old tier. */
const HISTORY_ROUNDS = 13

type StatColumns = Record<StatKey, number | null>

/** The six stored stats, or `null` when the round didn't store them. */
function snapshotStats(row: StatColumns): Record<StatKey, number> | null {
  const { act, imp, com, rep, con, exp } = row
  if (act === null || imp === null || com === null || rep === null || con === null || exp === null)
    return null
  return { act, imp, com, rep, con, exp }
}

/** Small indexed reads by login and snapshot time, so the owner's panel costs almost nothing per visit. */
export async function getOwnerActivity(login: string): Promise<OwnerActivity> {
  if (usesSampleData) return { snapshot: null, history: [], views: 0 }
  const sql = getDb()
  const [snapshot] = z
    .array(
      z.object({
        taken_at: z.date(),
        ovr: z.number(),
        rank: z.number(),
        total: z.coerce.number()
      })
    )
    .parse(
      await sql`
        select own.taken_at, own.ovr, own.rank,
          (select count(*) from player_snapshots all_ where all_.taken_at = own.taken_at) as total
        from player_snapshots own
        where own.login = ${keyOf(login)} and own.score_version = ${SCORE_VERSION}
        order by own.taken_at desc
        limit 1
      `
    )
  const history = z
    .array(
      z.object({
        ovr: z.number(),
        act: z.number().nullable(),
        imp: z.number().nullable(),
        com: z.number().nullable(),
        rep: z.number().nullable(),
        con: z.number().nullable(),
        exp: z.number().nullable()
      })
    )
    .parse(
      await sql`
        select ovr, act, imp, com, rep, con, exp
        from player_snapshots
        where login = ${keyOf(login)} and score_version = ${SCORE_VERSION}
        order by taken_at desc
        limit ${HISTORY_ROUNDS}
      `
    )
  const [views] = z.array(z.object({ views: z.coerce.number() })).parse(
    await sql`
      select coalesce(sum(views), 0) as views
      from profile_views
      where login = ${keyOf(login)} and day > (now() at time zone 'utc')::date - 30
    `
  )
  return {
    snapshot: snapshot
      ? {
          takenAt: snapshot.taken_at,
          ovr: snapshot.ovr,
          rank: snapshot.rank,
          total: snapshot.total
        }
      : null,
    history: history.map((row) => ({ ovr: row.ovr, stats: snapshotStats(row) })),
    views: views?.views ?? 0
  }
}
