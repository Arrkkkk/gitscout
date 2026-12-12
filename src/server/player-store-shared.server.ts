import type { Sql } from "postgres"
import { z } from "zod"

import type { ListPlayer, ScoredPlayer, StoredPlayer } from "@/types/player.types"
import { COUNTRIES, HIDDEN_COUNTRY } from "@/constants/player-country.constants"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { TEAMS } from "@/constants/team.constants"
import { storedPlayerSchema } from "@/schemas/player.schema"

import { gitscoutBadges } from "@/helpers/card/gitscout-badges"
import { scorePlayer } from "@/helpers/scoring/score-player"

import { getDb } from "@/server/db.server"

/** Pieces every player store file shares: row keys, rescoring and the account columns added to each read. */

const factsRowSchema = z.object({
  login: z.string(),
  facts: z.unknown(),
  fetched_at: z.date()
})

export const keyOf = (login: string) => login.toLowerCase()

/** Scores from raw data; scored as of the time the data was fetched, so results don't drift over time. */
export function scoreStored(stored: StoredPlayer): ScoredPlayer {
  return scorePlayer(stored, new Date(stored.fetchedAt))
}

/**
 * Local development is connected to the live database. So a local formula experiment doesn't overwrite
 * live scores, rescoring happens only in memory locally and is not written to the database.
 */
export const PERSIST_RESCORE = !import.meta.env.DEV

/** Recomputes summaries written with an old formula version from raw data and updates them in one query. */
export async function rescore(logins: string[], sql: Sql = getDb()): Promise<ScoredPlayer[]> {
  if (logins.length === 0) return []
  const rows = z
    .array(factsRowSchema)
    .parse(await sql`select login, facts, fetched_at from players where login in ${sql(logins)}`)

  const scored: { login: string; player: ScoredPlayer }[] = []
  for (const row of rows) {
    const parsed = storedPlayerSchema.safeParse({
      login: row.login,
      fetchedAt: row.fetched_at.toISOString(),
      facts: row.facts
    })
    if (!parsed.success) {
      // A record whose shape no longer fits is dropped from the list; the raw data is kept as is.
      console.error("[db] puanlanamayan kayıt", row.login)
      continue
    }
    scored.push({ login: row.login, player: scoreStored(parsed.data) })
  }

  if (PERSIST_RESCORE && scored.length > 0) {
    const values = scored.map(({ login, player }) => [login, JSON.stringify(player), player.ovr])
    await sql`
      update players as p
      set scored = v.scored::jsonb, score_version = ${SCORE_VERSION}, ovr = v.ovr::smallint
      from (values ${sql(values)}) as v(login, scored, ovr)
      where p.login = v.login
    `
  }
  return scored.map(({ player }) => player)
}

/** Verification comes from the account table, country from the `players.country` column. Not written into the score summary; added on every read. */
export const accountColumnsSchema = z.object({
  verified: z.boolean(),
  claimed_country: z.string().nullable(),
  // Only the list read selects it; the other reads leave it out and get null.
  card_team: z.enum(TEAMS).nullable().catch(null),
  card_style: z.enum(["pixel", "lego"]).nullable().catch(null)
})

export type AccountColumns = z.infer<typeof accountColumnsSchema>

/** Verification and the database country are added to the player; the field is written only when set, so the list payload doesn't grow. */
export function withAccount<T extends ListPlayer | ScoredPlayer>(
  player: T,
  account: AccountColumns
): T {
  const claimedCountry = COUNTRIES.find((country) => country === account.claimed_country)
  const hidesLocationCountry = account.claimed_country === HIDDEN_COUNTRY
  return {
    ...player,
    ...(hidesLocationCountry ? { country: undefined } : {}),
    ...(account.verified ? { verified: true } : {}),
    // Gitscout's own badges lead so they also make the card's four badge slots.
    badges: [...gitscoutBadges(player.login), ...player.badges],
    ...(claimedCountry ? { claimedCountry } : {}),
    ...(account.card_team ? { cardTeam: account.card_team } : {}),
    ...(account.card_style ? { cardStyle: account.card_style } : {})
  }
}
