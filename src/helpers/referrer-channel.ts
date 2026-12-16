import type { ReferrerChannel } from "@/schemas/analytics.schema"

/** Host suffixes per channel; a host matches its suffix exactly or as a subdomain. */
const HOSTS: ReadonlyArray<readonly [ReferrerChannel, readonly string[]]> = [
  ["google", ["google.com", "google.com.tr", "google.co.uk", "google.de", "googlequicksearchbox"]],
  ["bing", ["bing.com"]],
  ["duckduckgo", ["duckduckgo.com"]],
  ["x", ["x.com", "twitter.com", "t.co", "com.twitter.android"]],
  ["linkedin", ["linkedin.com", "lnkd.in", "com.linkedin.android"]],
  ["reddit", ["reddit.com", "com.reddit.frontpage"]],
  ["devto", ["dev.to"]],
  ["github", ["github.com"]],
  ["producthunt", ["producthunt.com"]],
  ["hackernews", ["news.ycombinator.com"]],
  ["facebook", ["facebook.com", "fb.com", "com.facebook.katana"]],
  ["instagram", ["instagram.com", "com.instagram.android"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["whatsapp", ["whatsapp.com", "com.whatsapp"]],
  ["telegram", ["telegram.org", "t.me", "org.telegram.messenger"]],
  ["chatgpt", ["chatgpt.com", "chat.openai.com"]],
  ["perplexity", ["perplexity.ai"]]
]

const GOOGLE_COUNTRY = /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/

function matches(host: string, suffix: string): boolean {
  return host === suffix || host.endsWith(`.${suffix}`)
}

/**
 * The channel a visit arrived from, read from `document.referrer`. Only the channel is kept, never the address.
 * Returns `null` when there is no referrer or it is the site itself; Android apps send `android-app://<package>`.
 */
export function referrerChannel(referrer: string, ownHost: string): ReferrerChannel | null {
  if (!referrer) return null
  let host: string
  try {
    host = new URL(referrer).hostname.toLowerCase()
  } catch {
    // An address the browser can't parse still came from somewhere else.
    return "other"
  }
  if (!host) return null
  const own = ownHost.toLowerCase().replace(/^www\./, "")
  if (matches(host, own)) return null
  for (const [channel, suffixes] of HOSTS) {
    if (suffixes.some((suffix) => matches(host, suffix))) return channel
  }
  // Google answers from a domain per country (google.fr, google.co.jp).
  if (GOOGLE_COUNTRY.test(host)) return "google"
  return "other"
}
