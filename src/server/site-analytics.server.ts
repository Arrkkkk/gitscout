import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server"

import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { CREATOR_IDS } from "@/constants/creator-cards.constants"
import { TEAMS } from "@/constants/team.constants"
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
 * The special cards that exist. The browser's schema takes any slug so it stays free of the card constants;
 * here an unknown id is dropped, so made-up ids can't open event rows.
 */
const SPECIAL_CARD_IDS: ReadonlySet<string> = new Set([
  ...Object.keys(CARD_OCCASIONS),
  ...TEAMS,
  ...CREATOR_IDS
])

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
export async function saveEvent(
  event: AnalyticsEvent | SignInOutcomeEvent | SiteReferredEvent
): Promise<void> {
  if (event.name === "special_card_saved" && !SPECIAL_CARD_IDS.has(event.occasion)) return
  const visitor = countableVisitor()
  if (!visitor) return
  const { name, ...properties } = event
  const sql = getDb()
  await sql`select gitscout.record_event(${name}, ${sql.json(properties)}, ${visitor.ip}, ${visitor.userAgent})`
}
