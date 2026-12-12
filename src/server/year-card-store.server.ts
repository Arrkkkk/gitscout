import { z } from "zod"

import type { YearCard } from "@/types/year-card.types"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { scoredPlayerSchema } from "@/schemas/player.schema"

import { toListPlayer } from "@/helpers/list-player"
import { listLanguages } from "@/helpers/player-language"

import { usesSampleData } from "@/env.server"
import { getDb, getRefreshDb } from "@/server/db.server"
import { accountColumnsSchema, keyOf, withAccount } from "@/server/player-store-shared.server"

/* ---------- Year-end cards ---------- */

/** Whether `year`'s cards are already kept. */
export async function hasYearEndCards(year: number): Promise<boolean> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ kept: z.boolean() }))
    .parse(await sql`select exists (select 1 from year_end_cards where year = ${year}) as kept`)
  return row?.kept ?? false
}

/**
 * Keeps every player's card for `year` in one statement, all with the same moment; returns the rows written.
 * The order is the leaderboard's. Nothing is written while some card still carries another formula, and a
 * second run for the same year writes nothing.
 */
export async function insertYearEndCards(year: number, capturedAt: Date): Promise<number> {
  const sql = getRefreshDb()
  const result = await sql`
    insert into year_end_cards (year, login, github_id, ovr, rank, score_version, scored, country, captured_at)
    select ${year}, login, github_id, ovr,
      row_number() over (order by coalesce((scored ->> 'ovrExact')::float8, ovr) desc, login),
      score_version, scored, country, ${capturedAt}
    from players
    where not exists (select 1 from players where score_version <> ${SCORE_VERSION})
    on conflict (year, login) do nothing
  `
  return result.count
}

const yearCardRowSchema = z.object({
  year: z.number(),
  rank: z.number(),
  captured_at: z.date(),
  scored: z.unknown(),
  ...accountColumnsSchema.shape
})

/**
 * The account's kept cards, newest year first, matched by GitHub account id so a login that changed hands
 * doesn't show someone else's cards. Cards kept before the id was stored fall back to the login.
 */
export async function getYearEndCards(githubId: number, login: string): Promise<YearCard[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z.array(yearCardRowSchema).parse(
    await sql`
      select y.year, y.rank, y.captured_at, y.scored, y.country as claimed_country,
        coalesce(a.eligible, false) as verified
      from year_end_cards y
      left join accounts a on a.github_id = ${githubId}
      where y.github_id = ${githubId} or (y.github_id is null and y.login = ${keyOf(login)})
      order by y.year desc
    `
  )
  return rows.flatMap((row) => {
    const parsed = scoredPlayerSchema.safeParse(row.scored)
    if (!parsed.success) {
      console.error("[db] unreadable year-end card", login, row.year)
      return []
    }
    // Special-day looks belong to the day the card is viewed, not to the year it was kept.
    const {
      birthdayToday: _birthday,
      womensDayToday: _womensDay,
      cardFace: _cardFace,
      ...scored
    } = parsed.data
    const card = withAccount({ ...toListPlayer(scored), ...listLanguages(scored) }, row)
    return [{ year: row.year, rank: row.rank, capturedAt: row.captured_at.toISOString(), card }]
  })
}
