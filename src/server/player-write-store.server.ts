import { z } from "zod"

import type { ScoredPlayer, StoredPlayer } from "@/types/player.types"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { storedPlayerSchema } from "@/schemas/player.schema"

import { getDb, getRefreshDb } from "@/server/db.server"
import { keyOf, rescore, scoreStored } from "@/server/player-store-shared.server"
import { getScoredPlayer } from "@/server/player-store.server"

/**
 * Spends one new-card lookup allowance for the IP bucket. If the limit is full, nothing is spent and `false` returns.
 * The count is kept in the database; it's shared across server instances and can't be exceeded by concurrent requests.
 */
export async function takeLookup(
  bucket: string,
  limits: { hour: number; day: number }
): Promise<boolean> {
  const sql = getDb()
  const [row] = z
    .array(z.object({ ok: z.boolean() }))
    .parse(await sql`select gitscout.take_lookup(${bucket}, ${limits.hour}, ${limits.day}) as ok`)
  return row?.ok ?? false
}

/**
 * Saves a new player. If the record already exists nothing changes and the existing summary returns:
 * of two simultaneous requests, the first wins.
 */
export async function insertPlayer(input: StoredPlayer): Promise<ScoredPlayer> {
  const stored = storedPlayerSchema.parse(input)
  const player = scoreStored(stored)
  const sql = getDb()
  await sql`
    insert into players (login, facts, scored, score_version, ovr, fetched_at)
    values (
      ${keyOf(stored.facts.login)},
      ${sql.json(stored.facts)},
      ${sql.json(player)},
      ${SCORE_VERSION},
      ${player.ovr},
      ${stored.fetchedAt}
    )
    on conflict (login) do nothing
  `
  return (await getScoredPlayer(stored.facts.login)) ?? player
}

/* ---------- Weekly refresh (only with the gitscout_refresher role) ---------- */

/**
 * Cards fetched before `before`, and verified owners' cards fetched before `verifiedBefore`, join the queue:
 * Türkiye first, then the oldest data.
 */
export async function getStaleLogins(
  limit: number,
  before: Date,
  verifiedBefore: Date
): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select p.login from players p
      where p.fetched_at < ${before}
        or (
          p.fetched_at < ${verifiedBefore}
          and exists (select 1 from accounts a where a.github_id = p.github_id and a.eligible)
        )
      -- Türkiye first: most of the site's visitors are there, so their cards go stale the least.
      order by coalesce(p.country = 'TR', false) desc, p.fetched_at asc
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}

/** Cards fetched before `before`; the snapshot waits for them while the pre-snapshot refresh runs. */
export async function countStaleBefore(before: Date): Promise<number> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(await sql`select count(*) as count from players where fetched_at < ${before}`)
  return row?.count ?? 0
}

/** Cards scored by an older formula, best first; `exclude` skips the ones this run already tried. */
export async function getOutdatedLogins(limit: number, exclude: string[]): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select login from players
      where score_version < ${SCORE_VERSION}
        ${exclude.length > 0 ? sql`and login not in ${sql(exclude)}` : sql``}
      order by ovr desc, login
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}

/** Rescores the given cards from their raw data; returns how many were rescored. */
export async function rescorePlayers(logins: string[]): Promise<number> {
  return (await rescore(logins, getRefreshDb())).length
}

/** Replaces the card's raw data and score summary with data newly fetched from GitHub. */
export async function replacePlayerFacts(login: string, input: StoredPlayer): Promise<void> {
  const stored = storedPlayerSchema.parse(input)
  const player = scoreStored(stored)
  const sql = getRefreshDb()
  await sql`
    update players
    set facts = ${sql.json(stored.facts)},
        scored = ${sql.json(player)},
        score_version = ${SCORE_VERSION},
        ovr = ${player.ovr},
        fetched_at = ${stored.fetchedAt}
    where login = ${keyOf(login)}
  `
}

/** An account no longer found on GitHub goes to the end of the queue; its data stays as is. */
export async function postponePlayer(login: string): Promise<void> {
  const sql = getRefreshDb()
  await sql`update players set fetched_at = now() where login = ${keyOf(login)}`
}

/* ---------- Score and rank history (only with the gitscout_refresher role) ---------- */

/** Time of the last round and formula version; `null` if the table is empty. */
export async function getLatestSnapshot(): Promise<{ takenAt: Date; scoreVersion: number } | null> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ taken_at: z.date(), score_version: z.number() }))
    .parse(
      await sql`select taken_at, score_version from player_snapshots order by taken_at desc limit 1`
    )
  return row ? { takenAt: row.taken_at, scoreVersion: row.score_version } : null
}

/** Number of players whose score was written with a formula version different from this code's. */
export async function countUnsettledScores(): Promise<number> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(await sql`select count(*) as count from players where score_version <> ${SCORE_VERSION}`)
  return row?.count ?? 0
}

/**
 * Writes every player's score, rank and six stats in one round with the same moment; returns the rows written.
 * Rank is the same as the leaderboard: by unrounded score, ties by username. If after counting
 * a player appears whose score was written with another version, the round isn't written (returns 0).
 */
export async function insertSnapshot(takenAt: Date): Promise<number> {
  const sql = getRefreshDb()
  // Two overlapping cron runs could both decide a snapshot is due. The transaction lock makes the second wait,
  // and the recent-round check then finds the first one's rows and writes nothing. A transaction lock, not a
  // session one, because the pooler hands each transaction its own connection.
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('gitscout.snapshot'))`
    const result = await tx`
    insert into player_snapshots (login, taken_at, ovr, rank, score_version, act, imp, com, rep, con, exp)
    select login, ${takenAt}, ovr,
      row_number() over (order by coalesce((scored ->> 'ovrExact')::float8, ovr) desc, login),
      score_version,
      -- The six stats as shown on the card, so a week's change can be told per stat.
      (scored #>> '{stats,act,value}')::smallint,
      (scored #>> '{stats,imp,value}')::smallint,
      (scored #>> '{stats,com,value}')::smallint,
      (scored #>> '{stats,rep,value}')::smallint,
      (scored #>> '{stats,con,value}')::smallint,
      (scored #>> '{stats,exp,value}')::smallint
    from players
    where not exists (select 1 from players where score_version <> ${SCORE_VERSION})
      and not exists (
        select 1 from player_snapshots where taken_at > ${takenAt}::timestamptz - interval '10 minutes'
      )
  `
    return result.count
  })
}

/** When a card was last fetched from GitHub; the health check reads it to tell whether the refresh runs. */
export async function getLastRefreshAt(): Promise<Date | null> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ at: z.date().nullable() }))
    .parse(await sql`select max(fetched_at) as at from players`)
  return row?.at ?? null
}
