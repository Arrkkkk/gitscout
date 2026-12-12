import { getRequestHeader } from "@tanstack/react-start/server"

import { isBot } from "@/helpers/is-bot"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"
import { getCurrentViewer } from "@/server/viewer.server"

/**
 * Counts one worked-out rating on the rating page: which player was looked at and, when someone is signed in,
 * by whom. Local development talks to the production database and bots aren't people, so neither is counted.
 * A failed write is reported, never thrown: it must not disturb the page.
 */
export async function saveRatingLookup(login: string): Promise<void> {
  if (import.meta.env.DEV || usesSampleData) return
  const userAgent = getRequestHeader("user-agent")
  if (!userAgent || isBot(userAgent)) return
  try {
    // Without a session cookie this doesn't touch the database.
    const viewer = await getCurrentViewer()
    const sql = getDb()
    await sql`select gitscout.record_rating_lookup(${login}, ${viewer?.githubId ?? null})`
  } catch (error) {
    console.error("[rating] could not record a lookup", error)
  }
}
