import { z } from "zod"

import type { ScoredPlayer } from "@/types/player.types"
import type { FrozenSeason, RepoCommitCount } from "@/types/season.types"
import { COUNTRIES } from "@/constants/player-country.constants"
import { listPlayerSchema, scoredPlayerSchema } from "@/schemas/player.schema"

import { sampleSeasonFacts } from "@/helpers/sample-data"
import { seasonLanguages } from "@/helpers/season/season-languages"
import type { LanguageShare } from "@/helpers/season/season-languages"

import { usesSampleData } from "@/env.server"
import { getDb, getRefreshDb } from "@/server/db.server"
import { keyOf } from "@/server/player-store-shared.server"

const seasonReposSchema = z
  .array(
    z.object({
      languages: z.array(z.object({ name: z.string(), size: z.number() })),
      commits: z.number()
    })
  )
  .catch([])

/**
 * The repos the player committed to over the year, cut from the stored active repos to the two fields the
 * season's languages need, so the rest of each repo (checks, file lists) stays in the database.
 */
const yearReposColumn = (sql: ReturnType<typeof getDb>) => sql`
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'languages', coalesce(r -> 'languages', '[]'::jsonb),
      'commits', (r ->> 'userCommitsLastYear')::int
    ))
    from jsonb_array_elements(coalesce(p.facts -> 'activeRepos', '[]'::jsonb)) r
    where coalesce((r ->> 'userCommitsLastYear')::int, 0) > 0
  ), '[]'::jsonb)
`

const seasonFactsSchema = z.object({
  calendar: z.array(z.object({ date: z.string(), count: z.number() })),
  yearly: z.array(
    z.object({ year: z.number(), total: z.number(), reviews: z.number().optional() })
  ),
  /** Public repos with commits in the last year; missing in older records. */
  repoCommits: z.array(z.object({ repo: z.string(), commits: z.number() })).optional(),
  /** Repos with the player's commits in the last year and their languages; the season's languages. */
  yearRepos: seasonReposSchema
})

/**
 * The raw fields the season page needs, read without the rest of the ~70 KB facts. Null when the
 * player isn't stored or the stored record has another shape.
 */
export async function getSeasonFacts(
  login: string
): Promise<z.infer<typeof seasonFactsSchema> | null> {
  if (usesSampleData) return sampleSeasonFacts(login)
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        calendar: z.unknown(),
        yearly: z.unknown(),
        repoCommits: z.unknown(),
        yearRepos: z.unknown()
      })
    )
    .parse(
      await sql`
      select p.facts -> 'calendar' as calendar, p.facts -> 'yearly' as yearly,
        p.facts -> 'repoCommits' as "repoCommits", ${yearReposColumn(sql)} as "yearRepos"
      from players p
      where p.login = ${keyOf(login)}
    `
    )
  const row = rows[0]
  if (!row) return null
  const parsed = seasonFactsSchema.safeParse({ ...row, repoCommits: row.repoCommits ?? undefined })
  return parsed.success ? parsed.data : null
}

/* ---------- Frozen seasons ---------- */

const frozenSeasonSchema = z.object({
  format: z.literal(1),
  login: z.string(),
  githubId: z.number(),
  year: z.number(),
  counts: z.array(z.number()),
  total: z.number(),
  reviews: z.number(),
  yearly: z.array(
    z.object({ year: z.number(), total: z.number(), reviews: z.number().optional() })
  ),
  repoCommits: z.array(z.object({ repo: z.string(), commits: z.number() })).optional(),
  languages: z.array(z.object({ name: z.string(), share: z.number() })).optional(),
  card: listPlayerSchema
}) satisfies z.ZodType<FrozenSeason>

/**
 * The player's frozen season, matched by GitHub account id so a login that changed hands doesn't show
 * someone else's year. Cards stored before the id was kept fall back to the login.
 */
export async function getFrozenSeason(login: string, year: number): Promise<FrozenSeason | null> {
  if (usesSampleData) return null
  const sql = getDb()
  const rows = z.array(z.object({ data: z.unknown() })).parse(
    await sql`
      select s.data
      from players p
      join seasons s on s.year = ${year}
        and (s.github_id = p.github_id or (p.github_id is null and s.login = p.login))
      where p.login = ${keyOf(login)}
      order by s.frozen_at desc
      limit 1
    `
  )
  const row = rows[0]
  if (!row) return null
  const parsed = frozenSeasonSchema.safeParse(row.data)
  if (!parsed.success) {
    console.error("[db] unreadable frozen season", login, year)
    return null
  }
  return parsed.data
}

/** What freezing takes from one stored card. */
export type FreezeInputs = {
  login: string
  yearly: FrozenSeason["yearly"]
  repoCommits: RepoCommitCount[]
  languages: LanguageShare[]
  scored: ScoredPlayer
}

/**
 * What freezing takes from the stored cards: the yearly totals, the repo commits and the card. The card is
 * the one kept when the year ended (`year_end_cards`, midnight in Türkiye) where there is one, so every
 * season carries the card as the year left it, however late it is frozen; the live card otherwise.
 */
export async function getFreezeInputs(
  logins: readonly string[],
  year: number,
  db: "app" | "refresh"
): Promise<FreezeInputs[]> {
  if (logins.length === 0) return []
  const sql = db === "app" ? getDb() : getRefreshDb()
  const rows = z
    .array(
      z.object({
        login: z.string(),
        yearly: z.unknown(),
        repo_commits: z.unknown(),
        year_repos: z.unknown(),
        scored: z.unknown(),
        claimed_country: z.string().nullable()
      })
    )
    .parse(
      await sql`
        select p.login, p.facts -> 'yearly' as yearly, p.facts -> 'repoCommits' as repo_commits,
          ${yearReposColumn(sql)} as year_repos,
          coalesce(y.scored, p.scored) as scored,
          case when y.scored is null then p.country else y.country end as claimed_country
        from players p
        left join lateral (
          select scored, country from year_end_cards
          where year = ${year}
            and (github_id = p.github_id or (github_id is null and login = p.login))
          limit 1
        ) y on true
        where p.login in ${sql(logins.map(keyOf))}
      `
    )
  return rows.flatMap((row) => {
    const scored = scoredPlayerSchema.safeParse(row.scored)
    if (!scored.success) {
      console.error("[db] unreadable card to freeze", row.login, year)
      return []
    }
    const yearly = frozenSeasonSchema.shape.yearly.safeParse(row.yearly)
    const repoCommits = frozenSeasonSchema.shape.repoCommits.safeParse(row.repo_commits)
    return [
      {
        login: row.login,
        yearly: yearly.success ? yearly.data : [],
        repoCommits: repoCommits.success ? (repoCommits.data ?? []) : [],
        languages: seasonLanguages(seasonReposSchema.parse(row.year_repos)),
        scored: {
          ...scored.data,
          claimedCountry: COUNTRIES.find((code) => code === row.claimed_country)
        }
      }
    ]
  })
}

/** Writes a closed season once; a second write for the same account and year is ignored. */
export async function insertFrozenSeason(row: FrozenSeason, db: "app" | "refresh"): Promise<void> {
  const data = frozenSeasonSchema.parse(row)
  const sql = db === "app" ? getDb() : getRefreshDb()
  await sql`
    insert into seasons (github_id, year, login, format, data)
    values (${data.githubId}, ${data.year}, ${keyOf(data.login)}, ${data.format}, ${sql.json(data)})
    on conflict (github_id, year) do nothing
  `
}

/** Players whose season `year` isn't frozen yet: Türkiye first, each group in random order. */
export async function getUnfrozenLogins(year: number, limit: number): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select p.login from players p
      where not exists (
        select 1 from seasons s
        where s.year = ${year}
          and (s.github_id = p.github_id or (p.github_id is null and s.login = p.login))
      )
      -- Türkiye first, where most visitors are; random within each group, so an account that keeps
      -- failing can't hold the front of the queue.
      order by coalesce(p.country = 'TR', false) desc, random()
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}
