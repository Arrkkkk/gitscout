import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server"
import { z } from "zod"

import { analyticsEventSchema, pagePathSchema } from "@/schemas/analytics.schema"
import type { SignInOutcomeEvent } from "@/schemas/analytics.schema"

import { ipBucket } from "@/helpers/ip-bucket"
import { isBot } from "@/helpers/is-bot"

import { usesSampleData } from "@/env.server"
import { getDb } from "@/server/db.server"

/**
 * Local development is connected to the live database and rows cannot be deleted, so local browsing is not written to the counters.
 */
const PERSIST = !import.meta.env.DEV

type Visitor = { ip: string; userAgent: string }

/**
 * IP and user agent used to recognise a visitor. Their raw forms are never written anywhere: the database
 * function hashes them with a daily salt and uses them only for deduplication within that day.
 * Returns `null` for bots and local development; nothing is recorded.
 */
function countableVisitor(): Visitor | null {
  if (!PERSIST || usesSampleData) return null
  const userAgent = getRequestHeader("user-agent")
  if (!userAgent || isBot(userAgent)) return null
  // Vercel writes the X-Forwarded-For header itself; a value sent by the client is not used.
  // IPv6 is counted per /64 block: one connection can rotate freely inside it.
  const ip = ipBucket(getRequestIP({ xForwardedFor: true }))
  return { ip, userAgent: userAgent.slice(0, 512) }
}

/**
 * Writes the page view to Supabase (`source = 'site'`). The same person's same path, profile or
 * duel is counted once per UTC day; the app role cannot write to the tables directly.
 */
export const recordPageView = createServerFn({ method: "POST" })
  .validator(z.object({ path: pagePathSchema }))
  .handler(async ({ data }) => {
    const visitor = countableVisitor()
    if (!visitor) return
    const sql = getDb()
    await sql`select gitscout.record_page_view(${data.path}, ${visitor.ip}, ${visitor.userAgent})`
  })

/** Writes a custom event to Supabase; the same person's same event with the same data is counted once a day. */
export const recordEvent = createServerFn({ method: "POST" })
  .validator(analyticsEventSchema)
  .handler(async ({ data: { name, ...properties } }) => {
    const visitor = countableVisitor()
    if (!visitor) return
    const sql = getDb()
    await sql`select gitscout.record_event(${name}, ${sql.json(properties)}, ${visitor.ip}, ${visitor.userAgent})`
  })

/**
 * Records an event that only the server knows about, such as how a sign-in ended, with the same daily
 * deduplication as `recordEvent`. It is not a server function, so the browser can't send these events itself.
 */
export const recordServerEvent = createServerOnlyFn(
  async ({ name, ...properties }: SignInOutcomeEvent): Promise<void> => {
    const visitor = countableVisitor()
    if (!visitor) return
    const sql = getDb()
    await sql`select gitscout.record_event(${name}, ${sql.json(properties)}, ${visitor.ip}, ${visitor.userAgent})`
  }
)
