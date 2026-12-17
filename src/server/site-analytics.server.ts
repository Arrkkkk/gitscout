import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server"

import type {
  AnalyticsEvent,
  ReferrerChannel,
  SignInOutcomeEvent,
  SiteReferredEvent
} from "@/schemas/analytics.schema"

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
 * duel is counted once per UTC day; the app role cannot write to the tables directly. A visit's first page
 * view also names the site it came from, counted as a `site_referred` event in the same request.
 */
export async function savePageView(path: string, referrer?: ReferrerChannel): Promise<void> {
  const visitor = countableVisitor()
  if (!visitor) return
  const sql = getDb()
  await sql`select gitscout.record_page_view(${path}, ${visitor.ip}, ${visitor.userAgent})`
  if (referrer) await saveEvent({ name: "site_referred", from: referrer })
}

/**
 * Writes a custom event to Supabase; the same person's same event with the same data is counted once a day.
 * Server-only events, such as how a sign-in ended, go through here too, so the browser can't send them itself.
 */
export async function saveEvent({
  name,
  ...properties
}: AnalyticsEvent | SignInOutcomeEvent | SiteReferredEvent): Promise<void> {
  const visitor = countableVisitor()
  if (!visitor) return
  const sql = getDb()
  await sql`select gitscout.record_event(${name}, ${sql.json(properties)}, ${visitor.ip}, ${visitor.userAgent})`
}
