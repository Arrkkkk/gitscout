import { track } from "@vercel/analytics"
import { z } from "zod"

import { RECAP_YEAR } from "@/constants/recap.constants"
import type { AnalyticsEvent, Feature } from "@/schemas/analytics.schema"

import { recordEvent } from "@/api/site-analytics.functions"

/**
 * Sends a custom event to both Vercel Web Analytics and Supabase. No cookies are used and no personal data
 * is sent; only GitHub usernames, which are already public, and error codes go out.
 * It is sent in the background; if it fails the user is not affected and the error is written to the console.
 */
export function trackEvent(event: AnalyticsEvent) {
  const { name, ...properties } = event
  track(name, properties)
  recordEvent({ data: event }).catch((error: unknown) => {
    console.error("Could not record analytics event", error)
  })
}

/** The keys of events already sent in this tab's session. */
const SENT_KEY = "gitscout-events-sent"
const sentKeysSchema = z.array(z.string())

/**
 * Sends an event at most once per browser session for the same `key`, so opening a story again or saving
 * the same image twice costs no extra writes. Without session storage it still sends, once per page load.
 */
function trackEventOnce(event: AnalyticsEvent, key: string) {
  if (!firstTimeThisSession(key, sessionStorageOrNull())) return
  trackEvent(event)
}

const sentThisLoad = new Set<string>()

function sessionStorageOrNull(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    // Blocked storage: the in-memory set below still keeps one page load to one event.
    return null
  }
}

/** True the first time `key` is seen in this session (or this page load, without storage). */
export function firstTimeThisSession(key: string, storage: Storage | null): boolean {
  if (sentThisLoad.has(key)) return false
  sentThisLoad.add(key)
  if (!storage) return true
  try {
    const stored = sentKeysSchema.safeParse(JSON.parse(storage.getItem(SENT_KEY) ?? "[]"))
    // A value this code did not write: as with unreadable storage, the in-memory set has let it through once.
    if (!stored.success) return true
    const sent = new Set(stored.data)
    if (sent.has(key)) return false
    sent.add(key)
    storage.setItem(SENT_KEY, JSON.stringify([...sent]))
    return true
  } catch {
    // Unreadable storage: the in-memory set has already let this one through once.
    return true
  }
}

/** Counts a smaller control once per session: whether it is used at all, not how often. */
export function trackFeatureOnce(feature: Feature) {
  trackEventOnce({ name: "feature_used", feature }, `feature_used:${feature}`)
}

type RecapEvent = Extract<AnalyticsEvent, { year: number }>
type WithoutYear<T> = T extends unknown ? Omit<T, "year"> : never

/**
 * Sends a recap event once per session for this login, year and `detail` (which image, for example). Only
 * the current recap counts: a past year's page sends nothing.
 */
export function trackRecapEventOnce(year: number, event: WithoutYear<RecapEvent>, detail = "") {
  if (year !== RECAP_YEAR) return
  // The union loses its link to `name` through the spread; every member takes the same `year`.
  const full = { ...event, year: RECAP_YEAR } as RecapEvent
  trackEventOnce(full, [event.name, event.login.toLowerCase(), year, detail].join(":"))
}
