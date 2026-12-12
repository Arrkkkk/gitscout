import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { BADGE_CDN_SECONDS, badgeCacheHeaders } from "@/features/og/server/badge-cache.server"

const player = (verified: boolean) => ({ verified }) as ListPlayer

const cdnSeconds = (headers: Record<string, string>) =>
  Number(/max-age=(\d+)/.exec(headers["Vercel-CDN-Cache-Control"] ?? "")?.[1])

describe("badgeCacheHeaders", () => {
  it("keeps a verified card's badge for a day and an unverified one's for a week", () => {
    expect(cdnSeconds(badgeCacheHeaders("Ada", player(true)))).toBe(BADGE_CDN_SECONDS.verified)
    expect(cdnSeconds(badgeCacheHeaders("Ada", player(false)))).toBe(BADGE_CDN_SECONDS.unverified)
  })

  it("keeps an unknown name's badge briefly, tagged so adding the card purges it", () => {
    const headers = badgeCacheHeaders("ada", null)
    expect(cdnSeconds(headers)).toBe(BADGE_CDN_SECONDS.unranked)
    expect(headers["Vercel-Cache-Tag"]).toBe("player-ada")
  })

  it("leaves GitHub's image proxy at an hour", () => {
    expect(badgeCacheHeaders("ada", player(false))["Cache-Control"]).toBe("public, max-age=3600")
  })
})
