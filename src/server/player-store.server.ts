import { z } from "zod"

import type { ListPlayer, ScoredPlayer, WorkStyle } from "@/types/player.types"
import { CARD_FACES } from "@/constants/account.constants"
import type { CardFace } from "@/constants/account.constants"
import { LANGUAGE_MIN_SHARE } from "@/constants/language.constants"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { TEAMS } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"
import {
  aiToolUsageSchema,
  listPlayerSchema,
  scoredPlayerSchema,
  socialLinksSchema
} from "@/schemas/player.schema"

import { specialDayFlags } from "@/helpers/card/special-days"
import type { DayInputs } from "@/helpers/card/special-days"
import { isGithubStar } from "@/helpers/github-star"
import { toListPlayer } from "@/helpers/list-player"
import { listLanguages } from "@/helpers/player-language"
import type { RepoCheckInput } from "@/helpers/repo-checks"
import { sampleListPlayers, sampleProfile } from "@/helpers/sample-data"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"
import {
  accountColumnsSchema,
  keyOf,
  PERSIST_RESCORE,
  rescore,
  withAccount
} from "@/server/player-store-shared.server"

/**
 * Players live in the `gitscout.players` table in Supabase. Each player is fetched from GitHub once and
 * never changes again; the app role has no permission to delete or update raw data.
 * Lists are fed from a ~3 KB score summary; the ~70 KB raw data is read only for scoring.
 */

const summaryRowSchema = z.object({
  login: z.string(),
  scored: scoredPlayerSchema,
  score_version: z.number()
})

/** Local development only: outdated summaries the list rescores in memory, so a formula trial shows up there. */
const DEV_RESCORE_LIMIT = 25

/** Is the summary older than this code's formula? A newer version (new deploy) is used as is, not scored back. */
const isOutdated = (version: number) => version < SCORE_VERSION

/** How far back `changedAt` reaches; longer than a kept profile may live. */
const CHANGED_HOURS = 30

const byRank = (a: ListPlayer, b: ListPlayer) =>
  b.ovrExact - a.ovrExact || a.login.localeCompare(b.login)

/** The list with `changed` players replaced or added, back in rank order. */
export function mergeListPlayers(players: ListPlayer[], changed: ListPlayer[]): ListPlayer[] {
  const merged = new Map(players.map((player) => [keyOf(player.login), player]))
  for (const player of changed) merged.set(keyOf(player.login), player)
  return [...merged.values()].sort(byRank)
}

/** All players, sorted by overall score. */
const listRowSchema = accountColumnsSchema.extend({
  login: z.string(),
  summary: listPlayerSchema,
  score_version: z.number(),
  changed_at: z.date().nullable()
})

/**
 * All players, with as much data as list screens need, sorted by overall score. Slimming
 * is done in SQL: the database is in a remote region, so every byte moved adds to request time.
 * Role distribution, repos, archetype and stat parts are dropped; of the stats only the visible score remains.
 * With `since`, only the players whose row (added, refreshed, rescored or edited by hand) or account changed
 * after it. `changedAt` tells, for
 * the recent ones, when that last happened: a profile kept from before it is out of date.
 */
export async function getListPlayers(
  since?: Date
): Promise<{ players: ListPlayer[]; changedAt: Record<string, number> }> {
  if (usesSampleData) return { players: sampleListPlayers(), changedAt: {} }
  const sql = getDb()
  const rows = z.array(listRowSchema).parse(
    await sql`
      select p.login, p.score_version,
        (p.scored - 'positionBreakdown' - 'topRepos' - 'archetype' - 'stats' #- '{year,weeklyTotals}')
          || jsonb_build_object('stats', (
            select jsonb_object_agg(k, jsonb_build_object('key', k, 'value', v -> 'value'))
            from jsonb_each(p.scored -> 'stats') as s(k, v)
          ), 'languages', jsonb_path_query_array(
            p.scored,
            '$.positionBreakdown.languages[*] ? (@.share >= $min).name',
            jsonb_build_object('min', ${LANGUAGE_MIN_SHARE}::numeric)
          ))
          -- Sent only for the few it is shown for: the list travels often.
          || case
            when jsonb_path_exists(
              p.scored,
              '$.positionBreakdown.languages[*] ? (@.share >= $min)',
              jsonb_build_object('min', ${LANGUAGE_MIN_SHARE}::numeric)
            ) then '{}'::jsonb
            else jsonb_strip_nulls(
              jsonb_build_object('topLanguage', p.scored #> '{positionBreakdown,languages,0,name}')
            )
          end as summary,
        coalesce(a.eligible, false) as verified,
        p.country as claimed_country,
        case when a.eligible and a.card_face = 'team' then a.favorite_team end as card_team,
        case when a.eligible and a.card_face in ('pixel', 'lego') then a.card_face end as card_style,
        case when greatest(p.updated_at, a.updated_at) > now() - make_interval(hours => ${CHANGED_HOURS})
          then greatest(p.updated_at, a.updated_at) end as changed_at
      from players p
      -- Linked by GitHub's account id, never the login: a login can change hands.
      left join accounts a on a.github_id = p.github_id
      ${since ? sql`where p.updated_at > ${since} or a.updated_at > ${since}` : sql``}
      order by p.ovr desc, p.login
    `
  )

  // A visitor's request never rescores the list: each card's raw data is ~55 KB, and parallel servers would
  // read the same cards again. The hourly job does it; until then the older summaries show.
  const outdated = PERSIST_RESCORE
    ? []
    : rows.filter((row) => isOutdated(row.score_version)).map((row) => row.login)
  const rescored = new Map(
    (await rescore(outdated.slice(0, DEV_RESCORE_LIMIT))).map((player) => [
      keyOf(player.login),
      { ...toListPlayer(player), ...listLanguages(player) }
    ])
  )
  return {
    players: rows
      .map((row) => withAccount(rescored.get(keyOf(row.login)) ?? row.summary, row))
      .sort(byRank),
    changedAt: Object.fromEntries(
      rows.flatMap((row) => (row.changed_at ? [[row.login, row.changed_at.getTime()]] : []))
    )
  }
}

/**
 * When the player's row or account last changed, read live. A server's list notices changes only every few
 * minutes, and a page drawn from it right after a purge would go back into the CDN for a month.
 */
export async function getChangedAt(login: string): Promise<number | null> {
  if (usesSampleData) return null
  const sql = getDb()
  const [row] = z.array(z.object({ changed_at: z.date().nullable() })).parse(
    await sql`
      select greatest(p.updated_at, a.updated_at) as changed_at
      from players p
      left join accounts a on a.github_id = p.github_id
      where p.login = ${keyOf(login)}
    `
  )
  return row?.changed_at?.getTime() ?? null
}

/**
 * Turns the saved card face into the card to show on the profile. If the condition no longer holds (team removed,
 * person left the GitHub Stars list) it falls back to the real card.
 */
function resolveCardFace(
  login: string,
  face: CardFace | null,
  team: Team | null
): Team | "github-star" | "pixel" | "lego" | undefined {
  if (face === "team" && team) return team
  if (face === "github-star" && isGithubStar(login)) return "github-star"
  if (face === "pixel" || face === "lego") return face
  return undefined
}

const workStyleSchema = z.object({
  commits: z.number(),
  own: z.number(),
  repos: z.number(),
  top: z.string().nullable(),
  topCommits: z.number(),
  private: z.number(),
  capped: z.boolean(),
  orgRepos: z.number()
})

const profileRowSchema = summaryRowSchema.extend(accountColumnsSchema.shape).extend({
  birth_month_day: z.string().nullable(),
  utc_offset_minutes: z.number().nullable(),
  female: z.boolean(),
  card_face: z.enum(CARD_FACES).nullable().catch(null),
  favorite_team: z.enum(TEAMS).nullable().catch(null),
  social_links: socialLinksSchema.nullable(),
  company: z.string().nullable(),
  work_style: workStyleSchema.nullable().catch(null),
  ai_tools: aiToolUsageSchema.nullable().catch(null),
  dream_team: z.array(z.string()),
  seasons: z.array(z.number())
})

type ProfileRow = z.infer<typeof profileRowSchema>

/** A profile's own data: the card, the dream team's logins in slot order and the frozen seasons, newest first. */
export type Profile = { player: ScoredPlayer; dreamTeam: string[]; seasons: number[] }

async function readProfileRows(logins: string[]): Promise<ProfileRow[]> {
  const sql = getDb()
  return z.array(profileRowSchema).parse(
    await sql`
      select p.login, p.scored, p.score_version,
        coalesce(a.eligible, false) as verified,
        p.country as claimed_country,
        case when a.eligible then to_char(a.birth_date, 'MM-DD') end as birth_month_day,
        coalesce(a.eligible and a.gender = 'female', false) as female,
        case when a.eligible then a.card_face end as card_face,
        case when a.eligible then a.favorite_team end as favorite_team,
        -- Small generated columns instead of facts: reading any key of facts decompresses all of it.
        p.social_links,
        nullif(btrim(p.company), '') as company,
        -- Left out when the owner hid it in settings or asked for it in an issue.
        case when p.ai_tools_hidden then null else p.ai_tools end as ai_tools,
        -- A few numbers from the last year's public commits per repo, and the private contributions GitHub
        -- counts when the player lets it, for the scout note's notes on how the player works; the repo list
        -- itself never leaves the database. The profile README and .github repos
        -- hold no code, so they're left out, as everywhere else.
        (
          select jsonb_build_object(
            'commits', coalesce(sum(c.commits), 0),
            'own', coalesce(sum(c.commits) filter (where lower(c.owner) = p.login), 0),
            'repos', count(*),
            'top', (array_agg(c.repo order by c.commits desc))[1],
            'topCommits', coalesce(max(c.commits), 0),
            'private', coalesce(p.private_contributions, 0),
            -- GitHub lists at most 50 repos (maxRepositories in the GitHub query): a full list means "at least".
            'capped', jsonb_array_length(coalesce(p.repo_commits, '[]')) >= 50,
            -- The organization repos whose stars reach the rating: the same filter as orgCredits in compute-stats.
            'orgRepos', (
              select count(*)
              from jsonb_array_elements(coalesce(p.facts -> 'activeRepos', '[]')) as o
              where (o ->> 'isOrg')::boolean
                and (o ->> 'yearCommits')::int > 0
                and (o ->> 'userYearCommits')::int > 0
            )
          )
          from (
            select r ->> 'repo' as repo, split_part(r ->> 'repo', '/', 1) as owner,
              (r ->> 'commits')::int as commits
            from jsonb_array_elements(coalesce(p.repo_commits, '[]')) as r
            where lower(split_part(r ->> 'repo', '/', 2)) not in (p.login, '.github')
              and (r ->> 'commits')::int > 0
          ) c
        ) as work_style,
        -- Raw data is read only if a birth date was entered, and only for that field.
        case when a.eligible and a.birth_date is not null
          then p.utc_offset_minutes end as utc_offset_minutes,
        -- Only verified accounts have a dream team, the same rule as every other profile field.
        coalesce((
          select jsonb_agg(d.player_login order by d.slot)
          from dream_team_picks d
          where a.eligible and d.github_id = a.github_id
        ), '[]') as dream_team,
        coalesce((
          select jsonb_agg(s.year order by s.year desc)
          from seasons s
          where s.github_id = p.github_id or (p.github_id is null and s.login = p.login)
        ), '[]') as seasons
      from players p
      -- Linked by GitHub's account id, never the login: a login can change hands.
      left join accounts a on a.github_id = p.github_id
      where p.login in ${sql(logins.map(keyOf))}
    `
  )
}

function dayInputsOf(row: ProfileRow): DayInputs {
  return {
    birthMonthDay: row.birth_month_day,
    utcOffsetMinutes: row.utc_offset_minutes,
    female: row.female
  }
}

function workStyleOf({ orgRepos: _, ...style }: z.infer<typeof workStyleSchema>): WorkStyle {
  return style
}

/** A profile without the flags that depend on the day, so it can be kept across days. */
function toStableProfile(row: ProfileRow, scored: ScoredPlayer): Profile {
  const cardFace = resolveCardFace(row.login, row.card_face, row.favorite_team)
  return {
    player: {
      ...withAccount(scored, row),
      ...(cardFace ? { cardFace } : {}),
      ...(row.social_links ? { socialLinks: row.social_links } : {}),
      ...(row.company ? { company: row.company } : {}),
      ...(row.work_style && (row.work_style.commits > 0 || row.work_style.private > 0)
        ? { workStyle: workStyleOf(row.work_style) }
        : {}),
      // Also for a year without public commits: those are the profiles where a cross explains the most.
      ...(row.work_style
        ? {
            scoreSources: {
              private: row.work_style.private > 0,
              orgRepos: row.work_style.orgRepos
            }
          }
        : {}),
      ...(row.ai_tools ? { aiTools: row.ai_tools } : {})
    },
    dreamTeam: row.dream_team,
    seasons: row.seasons
  }
}

function toProfile(row: ProfileRow, scored: ScoredPlayer): Profile {
  const profile = toStableProfile(row, scored)
  // Only whether today is a special day reaches the browser, never the birth date or gender.
  return {
    ...profile,
    player: { ...profile.player, ...specialDayFlags(dayInputsOf(row), new Date()) }
  }
}

/** One profile as it stands now. */
export async function getProfile(login: string): Promise<Profile | null> {
  if (usesSampleData) return sampleProfile(login)
  const [row] = await readProfileRows([login])
  if (!row) return null
  const player = isOutdated(row.score_version) ? (await rescore([row.login]))[0] : row.scored
  return player ? toProfile(row, player) : null
}

/**
 * A profile as kept in the shared cache. `day` holds what the special-day flags are derived from, so they are
 * worked out when the profile is served rather than when it was stored; it must never reach the browser.
 */
export type CacheableProfile = Profile & { day?: DayInputs }

/**
 * The profiles that can be kept for a day, by lowercase login, without the day-dependent flags. Left out: cards
 * scored by an older formula; `complete` says whether any was.
 */
export async function getCacheableProfiles(
  logins: string[]
): Promise<{ profiles: Record<string, CacheableProfile>; complete: boolean }> {
  const rows = await readProfileRows(logins)
  const current = rows.filter((row) => !isOutdated(row.score_version))
  return {
    profiles: Object.fromEntries(
      current.map((row) => {
        const day = dayInputsOf(row)
        const profile: CacheableProfile = {
          ...toStableProfile(row, row.scored),
          ...(day.birthMonthDay !== null || day.female ? { day } : {})
        }
        return [row.login, profile]
      })
    ),
    complete: current.length === rows.length
  }
}

export async function getScoredPlayer(login: string): Promise<ScoredPlayer | null> {
  return (await getProfile(login))?.player ?? null
}

const repoCheckRowSchema = z.object({
  name: z.string(),
  stars: z.number(),
  isArchived: z.boolean(),
  pushedAt: z.string(),
  hasDescription: z.boolean(),
  hasHomepage: z.boolean(),
  topicCount: z.number(),
  license: z.string().nullable(),
  readmeBytes: z.number()
})

/** The fields of a player's owned repos the repo checklist reads; nothing else of the raw data leaves the row. */
export async function getOwnedRepoFields(login: string): Promise<RepoCheckInput[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = await sql`
    select coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', r ->> 'name',
        'stars', (r ->> 'stars')::int,
        'isArchived', (r ->> 'isArchived')::boolean,
        'pushedAt', r ->> 'pushedAt',
        'hasDescription', (r ->> 'hasDescription')::boolean,
        'hasHomepage', (r ->> 'hasHomepage')::boolean,
        'topicCount', (r ->> 'topicCount')::int,
        'license', r ->> 'license',
        'readmeBytes', (r ->> 'readmeBytes')::int
      ))
      from jsonb_array_elements(p.facts -> 'ownedRepos') as r
    ), '[]') as repos
    from players p
    where p.login = ${keyOf(login)}
  `
  return z.array(repoCheckRowSchema).parse(rows[0]?.repos ?? [])
}
