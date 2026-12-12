import { getRequest, setResponseHeader } from "@tanstack/react-start/server"
import { dangerouslyDeleteByTag, invalidateByTag } from "@vercel/functions"

/** Tag on every page and badge that shows one player's own card. */
export const playerCacheTag = (login: string) => `player-${login.toLowerCase()}`

/**
 * Tags per purge call. Vercel limits purges by calls, not tags, and keeps 128 tags per cached response; a
 * smaller batch keeps one failure from leaving many players out of date.
 */
const PURGE_BATCH = 64

/**
 * Takes players' pages out of Vercel's CDN. `"refresh"` marks them stale, so the next visitor still gets the old
 * page while a new one is drawn: right after a card refresh. `"delete"` removes them, so the next visit draws the
 * page first: right after the owner edits something visible, so they never see their old value. A failure is
 * reported, not thrown: the edit or the refresh itself has already been saved.
 */
export async function purgePlayerPages(
  logins: readonly string[],
  mode: "refresh" | "delete"
): Promise<void> {
  const tags = [...new Set(logins.map(playerCacheTag))]
  for (let index = 0; index < tags.length; index += PURGE_BATCH) {
    const batch = tags.slice(index, index + PURGE_BATCH)
    try {
      await (mode === "delete" ? dangerouslyDeleteByTag(batch) : invalidateByTag(batch))
    } catch (error) {
      console.error(new Error(`[cdn] purge failed: ${batch.join(",")}`, { cause: error }))
    }
  }
}

/**
 * How long a list's answer (home, leaderboard, search, top) stays at the CDN. Lists are never purged one by one,
 * and an hour keeps client navigation close to the latest refresh while a crowd still shares one answer.
 */
export const LIST_ANSWER_SECONDS = 60 * 60

/** An expired answer is still served for a day while the next one is drawn, as for pages. */
const STALE_WHILE_REVALIDATE_SECONDS = 24 * 60 * 60

/**
 * Lets Vercel's CDN keep a public server function's answer to the browser, so preloading a link on hover and
 * client-side navigation stop reaching the server. Only for functions whose answer is the same for everyone: the
 * URL carries the whole input. Skipped during server rendering, where the function runs inside the page's own
 * request and the page sets its policy, and for requests that aren't the app's own RPC call, whose answer can be
 * shaped differently.
 */
export function cacheServerFnAnswer(policy: {
  maxAgeSeconds: number
  tags?: readonly string[]
}): void {
  if (getRequest().headers.get("x-tsr-serverfn") !== "true") return
  setResponseHeader(
    "Vercel-CDN-Cache-Control",
    `max-age=${policy.maxAgeSeconds}, stale-while-revalidate=${STALE_WHILE_REVALIDATE_SECONDS}`
  )
  if (policy.tags && policy.tags.length > 0)
    setResponseHeader("Vercel-Cache-Tag", policy.tags.join(","))
}
