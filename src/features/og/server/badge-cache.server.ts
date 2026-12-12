import type { ListPlayer } from "@/types/player.types"

import { playerCacheTag } from "@/server/cdn-cache.server"

const HOUR_SECONDS = 60 * 60
const DAY_SECONDS = 24 * HOUR_SECONDS

/**
 * How long Vercel's CDN keeps a README badge. The badge shows only the card, and a refresh or an owner's edit
 * takes it out by tag, so the time only bounds one race: a badge drawn in the minutes after a refresh, while the
 * shared list still holds the old card. A verified card refreshes daily, so a day; any other card monthly, so a
 * week. An unknown name is kept briefly: adding its card purges it, but the same race applies.
 */
export const BADGE_CDN_SECONDS = {
  verified: DAY_SECONDS,
  unverified: 7 * DAY_SECONDS,
  unranked: HOUR_SECONDS
} as const

/**
 * Cache headers for a badge. GitHub's image proxy keeps it for the browser's hour; the CDN keeps it longer and
 * drops it when the card changes.
 */
export function badgeCacheHeaders(
  login: string | null,
  player: ListPlayer | null
): Record<string, string> {
  const seconds = !player
    ? BADGE_CDN_SECONDS.unranked
    : player.verified
      ? BADGE_CDN_SECONDS.verified
      : BADGE_CDN_SECONDS.unverified
  return {
    "Cache-Control": "public, max-age=3600",
    "Vercel-CDN-Cache-Control": `max-age=${seconds}, stale-while-revalidate=${DAY_SECONDS}`,
    ...(login ? { "Vercel-Cache-Tag": playerCacheTag(login) } : {})
  }
}
