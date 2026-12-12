import { z } from "zod"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/** A player who named an employer, with this month's points worked out from their stored calendar. */
export type CompanyPlayerRow = {
  githubId: number | null
  login: string
  company: string
  points: number
}

/** A friend league for the public ranking: its members' points, never its code (the code is the invite). */
export type FriendLeagueRow = {
  /**
   * Lets the person's own list match a row. Made from the creation time and name, never the code: a hash of
   * the code could be searched back to the invite.
   */
  key: string
  name: string
  members: { githubId: number; login: string; points: number }[]
}

/**
 * This month's points from the calendar saved with the card, read from the `month_points` column the database
 * keeps from it (capped per day like the league itself), so the boards never open the large `facts`.
 */
const pointsSql = (month: string) =>
  getDb()`coalesce((p.month_points ->> ${month.slice(0, 7)})::int, 0)`

/**
 * Every player whose GitHub profile names a company. Points come from the calendar saved with the card (a week
 * old at most, a day for verified owners), so ranking a whole company costs GitHub nothing.
 */
export async function getCompanyPlayerRows(month: string): Promise<CompanyPlayerRow[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        github_id: z.coerce.number().nullable(),
        login: z.string(),
        company: z.string(),
        points: z.coerce.number()
      })
    )
    .parse(
      await sql`
        select p.github_id, p.login, p.company, ${pointsSql(month)} as points
        from players p
        where coalesce(btrim(p.company), '') <> ''
      `
    )
  return rows.map((row) => ({
    githubId: row.github_id,
    login: row.login,
    company: row.company,
    points: row.points
  }))
}

/** Friend leagues with at least `minMembers`, scored the same way as companies. */
export async function getFriendLeagueRows(
  month: string,
  minMembers: number
): Promise<FriendLeagueRow[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        key: z.string(),
        name: z.string(),
        members: z.array(
          z.object({ github_id: z.coerce.number(), login: z.string(), points: z.coerce.number() })
        )
      })
    )
    .parse(
      await sql`
        select left(encode(sha256(convert_to(l.created_at::text || ':' || l.name, 'UTF8')), 'hex'), 12) as key, l.name,
          jsonb_agg(jsonb_build_object(
            'github_id', m.github_id, 'login', p.login,
            -- The league's own page scores from account_months, refreshed hourly; the calendar only fills gaps.
            'points', coalesce(am.points, ${pointsSql(month)})
          )) as members
        from leagues l
        join league_members m on m.code = l.code
        join players p on p.github_id = m.github_id
        left join account_months am on am.github_id = m.github_id and am.month = ${month}::date
        group by l.code, l.name
        having count(*) >= ${minMembers}
      `
    )
  return rows.map((row) => ({
    key: row.key,
    name: row.name,
    members: row.members.map((member) => ({
      githubId: member.github_id,
      login: member.login,
      points: member.points
    }))
  }))
}
