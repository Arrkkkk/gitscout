import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server"

import { ipBucket, UNKNOWN_IP_BUCKET } from "@/helpers/ip-bucket"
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
    // The address is only hashed in the database, to count a player once per address a day; an unreadable one
    // isn't sent, so unknown addresses don't share one daily cap.
    const ip = ipBucket(getRequestIP({ xForwardedFor: true }))
    const sql = getDb()
    await sql`select gitscout.record_rating_lookup(${login}, ${viewer?.githubId ?? null}, ${ip === UNKNOWN_IP_BUCKET ? null : ip})`
  } catch (error) {
    console.error("[rating] could not record a lookup", error)
  }
}
