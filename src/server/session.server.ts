import { createHash, randomBytes } from "node:crypto"

import { serializeCookieHeader } from "@supabase/ssr"
import { z } from "zod"

import { CARD_FACES, GENDERS, SESSION } from "@/constants/account.constants"
import type { CardFace, Gender } from "@/constants/account.constants"
import { TEAMS } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/**
 * The app's own session. The browser holds only a random 32-byte key, in an httpOnly cookie;
 * the database stores the key's SHA-256 digest, not the key itself, so a session cannot be stolen even if the table leaks.
 * Only server code imports it.
 */

/** The signed-in person; used only for permission checks on the server. */
export type Viewer = {
  githubId: number
  login: string
  avatarUrl: string
  eligible: boolean
  country: string | null
  /** When first counted as verified (ISO); `null` if not verified. */
  verifiedAt: string | null
  /** Declared birth date (YYYY-MM-DD); shown only to the person themselves. */
  birthDate: string | null
  /** Declared city; shown only to the person themselves. */
  city: string | null
  /** Declared gender; shown only to the person themselves. */
  gender: Gender | null
  /** Usernames of the players in the dream team, in the order chosen (at most five). */
  dreamTeam: string[]
  /** Favourite team; shown only to the person themselves. */
  favoriteTeam: Team | null
  /** Default card face on the profile; the real card if empty. */
  cardFace: CardFace | null
  /** Whether the owner closed the profile setup box for good. */
  profileSetupDismissed: boolean
  /**
   * Private contributions GitHub reported in the last year of the stored card; `null` without a card. Zero
   * usually means the GitHub setting that counts them is off. Only shown to the person themselves.
   */
  privateContributions: number | null
  /**
   * The login of the card whose GitHub id is this account's; `null` without a card. Owner-only reads match on
   * this, not on `login`: `login` is saved at sign-in, so after a rename someone else may hold that name.
   */
  playerLogin: string | null
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
const MAX_AGE_SECONDS = SESSION.maxAgeDays * 24 * 60 * 60

const hashToken = (token: string) => createHash("sha256").update(token).digest()

const cookieOptions = (maxAge: number) => ({
  path: "/",
  httpOnly: true,
  secure: !import.meta.env.DEV,
  sameSite: "lax" as const,
  maxAge
})

/** `setCookie` / `Set-Cookie` options for the session cookie. */
export const sessionCookie = {
  name: SESSION.cookieName,
  options: cookieOptions(MAX_AGE_SECONDS),
  serialize: (token: string) =>
    serializeCookieHeader(SESSION.cookieName, token, cookieOptions(MAX_AGE_SECONDS)),
  serializeRemoval: (name: string = SESSION.cookieName) =>
    serializeCookieHeader(name, "", cookieOptions(0))
}

/** Opens a new session and returns the key to write to the browser. The account's expired sessions are cleaned up too. */
export async function createSession(githubId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url")
  const sql = getDb()
  await sql`delete from sessions where github_id = ${githubId} and expires_at < now()`
  await sql`
    insert into sessions (token_hash, github_id, expires_at)
    values (${hashToken(token)}, ${githubId}, now() + make_interval(secs => ${MAX_AGE_SECONDS}))
  `
  return token
}

const viewerRowSchema = z.object({
  github_id: z.coerce.number(),
  login: z.string(),
  avatar_url: z.string(),
  eligible: z.boolean(),
  country: z.string().nullable(),
  verified_at: z.date().nullable(),
  birth_date: z.string().nullable(),
  city: z.string().nullable(),
  // An unrecognised value counts as empty; the column's own constraint already allows only these two.
  gender: z.enum(GENDERS).nullable().catch(null),
  dream_team: z.array(z.string()),
  favorite_team: z.enum(TEAMS).nullable().catch(null),
  card_face: z.enum(CARD_FACES).nullable().catch(null),
  profile_setup_dismissed: z.boolean(),
  private_contributions: z.number().nullable(),
  player_login: z.string().nullable()
})

/** Returns the person if the key's session is valid. If the username has moved to another account, the session does not count. */
export async function findViewer(token: string | undefined): Promise<Viewer | null> {
  if (usesSampleData || !token || !TOKEN_PATTERN.test(token)) return null
  const sql = getDb()
  const [row] = z.array(viewerRowSchema).parse(
    await sql`
      select a.github_id, a.login, a.avatar_url, a.eligible,
        (select p.country from players p where p.github_id = a.github_id limit 1) as country, a.verified_at,
        to_char(a.birth_date, 'YYYY-MM-DD') as birth_date, a.city, a.gender,
        a.favorite_team, a.card_face, a.profile_setup_dismissed_at is not null as profile_setup_dismissed,
        -- A small column, not facts: this runs on every signed-in request.
        (select p.private_contributions from players p where p.github_id = a.github_id limit 1)
          as private_contributions,
        -- After a rename an old row may share the id until its refresh: the newest one is the person's card.
        (select p.login from players p where p.github_id = a.github_id order by p.updated_at desc limit 1)
          as player_login,
        coalesce(
          (select jsonb_agg(d.player_login order by d.slot) from dream_team_picks d where d.github_id = a.github_id),
          '[]'
        ) as dream_team
      from sessions s
      join accounts a on a.github_id = s.github_id
      where s.token_hash = ${hashToken(token)} and s.expires_at > now() and a.login is not null
    `
  )
  if (!row) return null
  return {
    githubId: row.github_id,
    login: row.login,
    avatarUrl: row.avatar_url,
    eligible: row.eligible,
    country: row.country,
    verifiedAt: row.verified_at?.toISOString() ?? null,
    birthDate: row.birth_date,
    city: row.city,
    gender: row.gender,
    dreamTeam: row.dream_team,
    favoriteTeam: row.favorite_team,
    cardFace: row.card_face,
    profileSetupDismissed: row.profile_setup_dismissed,
    privateContributions: row.private_contributions,
    playerLogin: row.player_login
  }
}

export async function deleteSession(token: string | undefined): Promise<void> {
  if (usesSampleData || !token || !TOKEN_PATTERN.test(token)) return
  const sql = getDb()
  await sql`delete from sessions where token_hash = ${hashToken(token)}`
}

/**
 * Marks the account as active today (UTC), at most one row a day. Only whether a signed-in person came back
 * is kept, never what they looked at. A failed write must not break the page, so it is reported, not thrown.
 */
export async function recordActiveDay(githubId: number): Promise<void> {
  // Local development talks to the production database.
  if (import.meta.env.DEV) return
  try {
    const sql = getDb()
    await sql`insert into account_active_days (github_id) values (${githubId}) on conflict do nothing`
  } catch (error) {
    console.error("[auth] could not record active day", error)
  }
}
