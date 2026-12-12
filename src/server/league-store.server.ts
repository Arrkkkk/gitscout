import { randomInt } from "node:crypto"

import type postgres from "postgres"
import { z } from "zod"

import type { MyLeague } from "@/types/league.types"
import {
  LEAGUE_CODE_ALPHABET,
  LEAGUE_CODE_LENGTH,
  LEAGUE_FACES,
  LEAGUE_LIMITS
} from "@/constants/league.constants"

import { sampleLeagueChampions, sampleLeagueRow, sampleMonthPoints } from "@/helpers/sample-data"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/** GitHub is asked about a member at most once per hour, or sooner while there is nothing to show. */
const REFRESH_MINUTES = 60
const RETRY_MINUTES = 5

const newCode = () =>
  Array.from(
    { length: LEAGUE_CODE_LENGTH },
    () => LEAGUE_CODE_ALPHABET[randomInt(LEAGUE_CODE_ALPHABET.length)]
  ).join("")

const countSchema = z.array(z.object({ count: z.coerce.number() })).min(1)
const first = <T>(rows: T[]): T | undefined => rows[0]

type Tx = postgres.TransactionSql

/**
 * The oldest member other than the founder, in the league page's order; an account whose login passed
 * to someone else never inherits. Same rule as the `hand_over_leagues` trigger.
 */
const successorOf = (tx: Tx, code: string, ownerId: number) => tx`
  select m.github_id
  from league_members m join accounts a on a.github_id = m.github_id
  where m.code = ${code} and m.github_id <> ${ownerId} and a.login is not null
  order by m.joined_at, m.github_id
  limit 1
`

const leagueLock = (tx: Tx, code: string) =>
  tx`select pg_advisory_xact_lock(hashtext(${`league:${code}`}))`

/** Creates a league with its founder as the first member; `null` when they are in too many already. */
export async function insertLeague(githubId: number, name: string): Promise<string | null> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    // The account's row is locked so parallel requests can't go past the limit.
    await tx`select 1 from accounts where github_id = ${githubId} for update`
    const mine = countSchema.parse(
      await tx`select count(*) from league_members where github_id = ${githubId}`
    )
    if ((first(mine)?.count ?? 0) >= LEAGUE_LIMITS.perAccount) return null
    const code = newCode()
    await tx`insert into leagues (code, name, owner_id) values (${code}, ${name}, ${githubId})`
    await tx`insert into league_members (code, github_id) values (${code}, ${githubId})`
    return code
  })
}

/** Adds the person to the league; joining twice changes nothing. */
export async function insertLeagueMember(
  githubId: number,
  code: string
): Promise<"ok" | "not-found" | "full" | "too-many"> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    await tx`select 1 from accounts where github_id = ${githubId} for update`
    // Joins, leaves and deletes queue on one advisory lock per league.
    await leagueLock(tx, code)
    const [league] = z.array(z.object({ members: z.coerce.number(), joined: z.boolean() })).parse(
      await tx`
          select
            (select count(*) from league_members m where m.code = l.code) as members,
            exists (
              select 1 from league_members m where m.code = l.code and m.github_id = ${githubId}
            ) as joined
          from leagues l where l.code = ${code}
        `
    )
    if (!league) return "not-found"
    if (league.joined) return "ok"
    if (league.members >= LEAGUE_LIMITS.members) return "full"
    const mine = countSchema.parse(
      await tx`select count(*) from league_members where github_id = ${githubId}`
    )
    if ((first(mine)?.count ?? 0) >= LEAGUE_LIMITS.perAccount) return "too-many"
    await tx`insert into league_members (code, github_id) values (${code}, ${githubId})`
    return "ok"
  })
}

/**
 * Takes the person out. A founder hands the league to its oldest member first; a founder with no one
 * left takes the empty league down with them.
 */
export async function removeLeagueMember(githubId: number, code: string): Promise<boolean> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    // The same lock joins take, so no one slips in while ownership moves.
    await leagueLock(tx, code)
    const [league] = z
      .array(z.object({ owner_id: z.coerce.number() }))
      .parse(await tx`select owner_id from leagues where code = ${code}`)
    if (!league) return false
    if (league.owner_id === githubId) {
      const [next] = z
        .array(z.object({ github_id: z.coerce.number() }))
        .parse(await successorOf(tx, code, githubId))
      if (!next) {
        const rows = await tx`delete from leagues where code = ${code} returning 1`
        return rows.length > 0
      }
      await tx`update leagues set owner_id = ${next.github_id} where code = ${code}`
    }
    const rows = await tx`
      delete from league_members where code = ${code} and github_id = ${githubId} returning 1
    `
    return rows.length > 0
  })
}

/** Only a founder with no one else left can delete; otherwise they leave and the league goes on. */
export async function removeLeague(
  githubId: number,
  code: string
): Promise<"ok" | "not-found" | "has-members"> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    await leagueLock(tx, code)
    const [league] = z
      .array(z.object({ owner_id: z.coerce.number() }))
      .parse(await tx`select owner_id from leagues where code = ${code}`)
    if (!league || league.owner_id !== githubId) return "not-found"
    if ((await successorOf(tx, code, githubId)).length > 0) return "has-members"
    await tx`delete from leagues where code = ${code}`
    return "ok"
  })
}

export async function getLeaguesOf(
  githubId: number,
  month: string
): Promise<Omit<MyLeague, "daysLeft">[]> {
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        code: z.string(),
        board_key: z.string(),
        name: z.string(),
        members: z.coerce.number(),
        faces: z.array(z.object({ login: z.string(), avatar_url: z.string() })),
        points: z.number().nullable(),
        place: z.coerce.number()
      })
    )
    .parse(
      await sql`
        select l.code, l.name,
          left(encode(sha256(convert_to(l.created_at::text || ':' || l.name, 'UTF8')), 'hex'), 12) as board_key,
          (select count(*) from league_members x where x.code = l.code) as members,
          coalesce((
            select jsonb_agg(jsonb_build_object('login', f.login, 'avatar_url', f.avatar_url) order by f.joined_at)
            from (
              select a.login, a.avatar_url, x.joined_at
              from league_members x join accounts a on a.github_id = x.github_id
              where x.code = l.code
              order by x.joined_at
              limit ${LEAGUE_FACES}
            ) f
          ), '[]') as faces,
          own.points,
          -- Members ahead on points; ties are settled on the league page, so this is the best place they can share.
          1 + (
            select count(*)
            from league_members x
            join account_months am on am.github_id = x.github_id and am.month = ${month}::date
            where x.code = l.code and am.points > coalesce(own.points, -1)
          ) as place
        from league_members m join leagues l on l.code = m.code
        left join account_months own on own.github_id = m.github_id and own.month = ${month}::date
        where m.github_id = ${githubId}
        order by m.joined_at
      `
    )
  return rows.map(({ faces, board_key, points, place, ...league }) => ({
    ...league,
    boardKey: board_key,
    standing: points === null ? null : { place, points },
    faces: faces.map((face) => ({ login: face.login, avatarUrl: face.avatar_url }))
  }))
}

export type LeagueRow = {
  name: string
  ownerLogin: string | null
  members: { githubId: number; login: string; joinedAt: Date }[]
}

/** The league and its members; an account whose login passed to someone else is left out. */
export async function getLeagueRow(code: string): Promise<LeagueRow | null> {
  if (usesSampleData) return sampleLeagueRow(code)
  const sql = getDb()
  const [league] = z
    .array(z.object({ name: z.string(), owner_login: z.string().nullable() }))
    .parse(
      await sql`
        select l.name, a.login as owner_login
        from leagues l join accounts a on a.github_id = l.owner_id
        where l.code = ${code}
      `
    )
  if (!league) return null
  // The id breaks ties, so the member order (and the points cache's key built from it) never shifts.
  const members = z
    .array(z.object({ github_id: z.coerce.number(), login: z.string(), joined_at: z.date() }))
    .parse(
      await sql`
        select m.github_id, a.login, m.joined_at
        from league_members m join accounts a on a.github_id = m.github_id
        where m.code = ${code} and a.login is not null
        order by m.joined_at, m.github_id
      `
    )
  return {
    name: league.name,
    ownerLogin: league.owner_login,
    members: members.map((row) => ({
      githubId: row.github_id,
      login: row.login,
      joinedAt: row.joined_at
    }))
  }
}

/**
 * Picks the members GitHub should be asked about now and marks them, so requests arriving together
 * don't ask twice. With `finalAfter`, points fetched after that moment are final and never asked again.
 */
export async function claimStaleMonths(
  githubIds: number[],
  month: string,
  finalAfter: Date | null
): Promise<number[]> {
  if (usesSampleData || githubIds.length === 0) return []
  const sql = getDb()
  const rows = z.array(z.object({ github_id: z.coerce.number() })).parse(
    await sql`
      insert into account_months as t (github_id, month)
      select id, ${month}::date
      from unnest(string_to_array(${githubIds.join(",")}, ',')::bigint[]) as id
      on conflict (github_id, month) do update set attempted_at = now()
      where t.attempted_at < now() - make_interval(
          mins => case when t.fetched_at is null then ${RETRY_MINUTES}::int else ${REFRESH_MINUTES}::int end
        )
        and (
          ${finalAfter}::timestamptz is null
          or t.fetched_at is null
          or t.fetched_at < ${finalAfter}::timestamptz
        )
      returning t.github_id
    `
  )
  return rows.map((row) => row.github_id)
}

export async function saveMonthPoints(
  month: string,
  points: ReadonlyMap<number, number>
): Promise<void> {
  if (points.size === 0) return
  const sql = getDb()
  const ids = [...points.keys()].join(",")
  const values = [...points.values()].join(",")
  await sql`
    update account_months as t
    set points = v.points::smallint, fetched_at = now()
    from unnest(
      string_to_array(${ids}, ',')::bigint[],
      string_to_array(${values}, ',')::int[]
    ) as v(github_id, points)
    where t.github_id = v.github_id and t.month = ${month}::date
  `
}

export async function getMonthPoints(
  githubIds: number[],
  month: string
): Promise<Map<number, number>> {
  if (usesSampleData) return sampleMonthPoints(githubIds, month)
  if (githubIds.length === 0) return new Map()
  const sql = getDb()
  const rows = z.array(z.object({ github_id: z.coerce.number(), points: z.number() })).parse(
    await sql`
      select github_id, points from account_months
      where month = ${month}::date and points is not null
        and github_id = any(string_to_array(${githubIds.join(",")}, ',')::bigint[])
    `
  )
  return new Map(rows.map((row) => [row.github_id, row.points]))
}

/**
 * Whether every one of these members' points for the month were fetched after it closed for good, so a title
 * written from them never changes. A member GitHub hasn't answered for keeps the month open.
 */
export async function areMonthPointsFinal(
  githubIds: number[],
  month: string,
  finalAfter: Date
): Promise<boolean> {
  if (usesSampleData || githubIds.length === 0) return false
  const sql = getDb()
  const [row] = countSchema.parse(
    await sql`
      select count(*) from unnest(string_to_array(${githubIds.join(",")}, ',')::bigint[]) as id
      left join account_months t on t.github_id = id and t.month = ${month}::date
      where t.fetched_at is null or t.fetched_at < ${finalAfter}::timestamptz
    `
  )
  return (row?.count ?? 1) === 0
}

export type LeagueChampionRow = {
  /** First day of the month, YYYY-MM-DD. */
  month: string
  githubId: number
  /** Null when the account's login passed to someone else: the title can't be shown under it. */
  login: string | null
  points: number
}

/** Every title a league has recorded, newest month first. */
export async function getLeagueChampions(code: string): Promise<LeagueChampionRow[]> {
  if (usesSampleData) return sampleLeagueChampions(code)
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        month: z.string(),
        github_id: z.coerce.number(),
        login: z.string().nullable(),
        points: z.number()
      })
    )
    .parse(
      await sql`
        select to_char(c.month, 'YYYY-MM-DD') as month, c.github_id, a.login, c.points
        from league_champions c join accounts a on a.github_id = c.github_id
        where c.code = ${code}
        order by c.month desc, c.github_id
      `
    )
  return rows.map((row) => ({
    month: row.month,
    githubId: row.github_id,
    login: row.login,
    points: row.points
  }))
}

/** Writes a month's title once; a second writer for the same month changes nothing. */
export async function saveLeagueChampions(
  code: string,
  month: string,
  winners: readonly { githubId: number; points: number }[]
): Promise<void> {
  if (usesSampleData || winners.length === 0) return
  const sql = getDb()
  await sql`
    insert into league_champions (code, month, github_id, points)
    select ${code}, ${month}::date, v.github_id, v.points::smallint
    from unnest(
      string_to_array(${winners.map((winner) => winner.githubId).join(",")}, ',')::bigint[],
      string_to_array(${winners.map((winner) => winner.points).join(",")}, ',')::int[]
    ) as v(github_id, points)
    where not exists (
      select 1 from league_champions c where c.code = ${code} and c.month = ${month}::date
    )
    on conflict do nothing
  `
}
