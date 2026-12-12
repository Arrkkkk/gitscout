import type { Badge } from "@/types/player.types"
import { FIRST_VERIFIED_LOGINS, MILESTONE_CARDS } from "@/constants/gitscout-badges.constants"

/**
 * Badges Gitscout itself hands out, not read from GitHub: one of the first verified accounts and the
 * round-numbered cards. Added at read time, so they never touch the score summary.
 */
export function gitscoutBadges(login: string): Badge[] {
  const key = login.toLowerCase()
  const badges: Badge[] = []
  const verifiedIndex = FIRST_VERIFIED_LOGINS.findIndex((entry) => entry === key)
  if (verifiedIndex >= 0) {
    badges.push({
      id: "first-verified",
      values: { order: verifiedIndex + 1, total: FIRST_VERIFIED_LOGINS.length }
    })
  }
  const milestone = MILESTONE_CARDS[key]
  if (milestone) badges.push({ id: "milestone-card", values: { order: milestone } })
  return badges
}
