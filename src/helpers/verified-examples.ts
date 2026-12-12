import type { ListPlayer } from "@/types/player.types"

import { seededRandom } from "@/helpers/seeded-random"

/** How many of the highest-rated verified accounts take turns in the row. */
const POOL_SIZE = 20
/** Letters the row's logins may add up to, so it stays on one line beside the card as the home page's does. */
const MAX_LOGIN_CHARS = 32

/**
 * The recap page's "Try:" row: a few verified accounts, drawn from the highest-rated ones and reshuffled with
 * each seed, so the row honours the people who verified without always showing the same faces. `players` must be
 * ordered by rating, as the cached list is; `exclude` holds lower-case logins already shown elsewhere on the page.
 * Long logins are skipped once the row is full, so it may hold fewer than `count`.
 */
export function verifiedExamples(
  players: readonly ListPlayer[],
  seed: number,
  count: number,
  exclude: ReadonlySet<string> = new Set()
): ListPlayer[] {
  const pool = players
    .filter((player) => player.verified === true && !exclude.has(player.login.toLowerCase()))
    .slice(0, POOL_SIZE)
  const random = seededRandom(seed)
  const shuffled = pool
    .map((player) => ({ player, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.player)
  const picked: ListPlayer[] = []
  let chars = 0
  for (const player of shuffled) {
    if (picked.length === count) break
    if (chars + player.login.length > MAX_LOGIN_CHARS) continue
    picked.push(player)
    chars += player.login.length
  }
  return picked
}
