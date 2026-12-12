import { z } from "zod"

import type { CardFace, Gender } from "@/constants/account.constants"
import type { Team } from "@/constants/team.constants"
import { emailPrefsSchema } from "@/schemas/email-prefs.schema"
import type { EmailPrefs } from "@/schemas/email-prefs.schema"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/**
 * Writes the verified account's birth date; it can be changed any number of times. `birth_date_changes` only
 * counts the writes. Returns `false` when nothing was written (the account isn't verified).
 */
export async function updateAccountBirthDate(
  githubId: number,
  birthDate: string
): Promise<boolean> {
  const sql = getDb()
  const rows = await sql`
    update accounts
    set birth_date = ${birthDate}::date, birth_date_changes = birth_date_changes + 1, updated_at = now()
    where github_id = ${githubId}
      and eligible
    returning github_id
  `
  return rows.length > 0
}

/**
 * Writes the verified owner's country to `players.country`, the single source the cards read; `null` falls back to
 * the GitHub location. The rate limit lives in SQL: nothing is written until this many seconds pass since the last change.
 */
export async function updateAccountCountry(
  githubId: number,
  country: string | null,
  minIntervalSeconds: number
): Promise<boolean> {
  const sql = getDb()
  const rows = await sql`
    with account as (
      update accounts
      set country_updated_at = now(), updated_at = now()
      where github_id = ${githubId}
        and eligible
        and login is not null
        and (country_updated_at is null
          or country_updated_at < now() - make_interval(secs => ${minIntervalSeconds}))
      returning github_id
    )
    update players as p
    set country = ${country}
    from account
    where p.github_id = account.github_id
    returning p.login
  `
  return rows.length > 0
}

/** Profile details are saved at least this many seconds apart; throttles back-to-back writes. */
const PROFILE_UPDATE_INTERVAL_SECONDS = 3

/** Remembers that the owner closed the profile setup box; the first close is kept. */
export async function dismissAccountProfileSetup(githubId: number): Promise<void> {
  const sql = getDb()
  await sql`
    update accounts set profile_setup_dismissed_at = now()
    where github_id = ${githubId} and profile_setup_dismissed_at is null
  `
}

/** The owner's email choices; both off for an unknown account. */
export async function getAccountEmailPrefs(githubId: number): Promise<EmailPrefs> {
  if (usesSampleData) return { weekly: false, news: false }
  const sql = getDb()
  const [row] = z.array(emailPrefsSchema).parse(
    await sql`
      select email_weekly_at is not null as weekly, email_news_at is not null as news
      from accounts where github_id = ${githubId}
    `
  )
  return row ?? { weekly: false, news: false }
}

/** Saves the given choices; turning one on records when, and an already given consent keeps its first date. */
export async function setAccountEmailPrefs(
  githubId: number,
  prefs: Partial<EmailPrefs>
): Promise<void> {
  const sql = getDb()
  if (prefs.weekly !== undefined) {
    await sql`
      update accounts
      set email_weekly_at = ${prefs.weekly ? sql`coalesce(email_weekly_at, now())` : null}
      where github_id = ${githubId}
    `
  }
  if (prefs.news !== undefined) {
    await sql`
      update accounts
      set email_news_at = ${prefs.news ? sql`coalesce(email_news_at, now())` : null}
      where github_id = ${githubId}
    `
  }
}

export type AccountProfileDetails = {
  city?: string | null
  gender?: Gender | null
  /** Usernames in the chosen order; an empty array clears the squad. */
  dreamTeam?: string[]
  favoriteTeam?: Team | null
  cardFace?: CardFace | null
}

/**
 * Writes a verified account's optional profile details in one operation; only the fields sent change.
 * The squad is deleted and rewritten. Nothing is written if the account isn't verified or the squad
 * contains a player not in the list: checks run before any write.
 */
export async function updateAccountProfileDetails(
  githubId: number,
  details: AccountProfileDetails
): Promise<"ok" | "not-eligible" | "unknown-player" | "rate-limit"> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    // Row is locked: two simultaneous saves are processed in turn, so the rate limit can't be bypassed.
    const [account] = z.array(z.object({ recent: z.boolean() })).parse(
      await tx`
          select coalesce(profile_updated_at > now() - make_interval(secs => ${PROFILE_UPDATE_INTERVAL_SECONDS}), false) as recent
          from accounts where github_id = ${githubId} and eligible
          for update
        `
    )
    if (!account) return "not-eligible"
    if (account.recent) return "rate-limit"

    const logins = details.dreamTeam
    if (logins && logins.length > 0) {
      const [found] = z
        .array(z.object({ count: z.coerce.number() }))
        .parse(await tx`select count(*) from players where login in ${tx(logins)}`)
      if (found?.count !== logins.length) return "unknown-player"
    }

    if (details.city !== undefined) {
      await tx`
        update accounts set city = ${details.city}, city_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and city is distinct from ${details.city}
      `
    }
    if (details.gender !== undefined) {
      await tx`
        update accounts set gender = ${details.gender}, gender_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and gender is distinct from ${details.gender}
      `
    }
    if (details.favoriteTeam !== undefined) {
      await tx`
        update accounts
        set favorite_team = ${details.favoriteTeam}, favorite_team_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and favorite_team is distinct from ${details.favoriteTeam}
      `
    }
    if (details.cardFace !== undefined) {
      await tx`
        update accounts set card_face = ${details.cardFace}, updated_at = now()
        where github_id = ${githubId} and card_face is distinct from ${details.cardFace}
      `
    }
    if (logins !== undefined) {
      await tx`delete from dream_team_picks where github_id = ${githubId}`
      for (const [index, login] of logins.entries()) {
        await tx`
          insert into dream_team_picks (github_id, slot, player_login)
          values (${githubId}, ${index + 1}, ${login})
        `
      }
    }
    await tx`update accounts set profile_updated_at = now(), updated_at = now() where github_id = ${githubId}`
    return "ok"
  })
}

/** Whether the verified owner hid the AI assist card on their profile; false for anyone else. */
export async function getAccountAiToolsHidden(githubId: number): Promise<boolean> {
  if (usesSampleData) return false
  const sql = getDb()
  const [row] = z.array(z.object({ hidden: z.boolean() })).parse(
    await sql`
      select p.ai_tools_hidden as hidden
      from players p join accounts a on a.github_id = p.github_id
      where a.github_id = ${githubId} and a.eligible
    `
  )
  return row?.hidden ?? false
}

/** Hides or shows the verified owner's AI assist card. Returns `false` when nothing was written. */
export async function setAccountAiToolsHidden(githubId: number, hidden: boolean): Promise<boolean> {
  const sql = getDb()
  const rows = await sql`
    update players as p
    set ai_tools_hidden = ${hidden}
    from accounts a
    where a.github_id = p.github_id and a.github_id = ${githubId} and a.eligible
    returning p.login
  `
  return rows.length > 0
}
