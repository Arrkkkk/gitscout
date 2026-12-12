import { createServerFn } from "@tanstack/react-start"
import { getRequestHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import { usernameSchema } from "@/schemas/player.schema"

import { isBot } from "@/helpers/is-bot"

import { getCurrentViewer } from "@/api/auth.functions"
import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/**
 * Counts one worked-out rating on the rating page: which player was looked at and, when someone is signed in,
 * by whom. Local development talks to the production database and bots aren't people, so neither is counted.
 * A failed write is reported, never thrown: it must not disturb the page.
 */
export const recordRatingLookup = createServerFn({ method: "POST" })
  .validator(z.object({ login: usernameSchema }))
  .handler(async ({ data }) => {
    if (import.meta.env.DEV || usesSampleData) return
    const userAgent = getRequestHeader("user-agent")
    if (!userAgent || isBot(userAgent)) return
    try {
      // Without a session cookie this doesn't touch the database.
      const viewer = await getCurrentViewer()
      const sql = getDb()
      await sql`select gitscout.record_rating_lookup(${data.login}, ${viewer?.githubId ?? null})`
    } catch (error) {
      console.error("[rating] could not record a lookup", error)
    }
  })
