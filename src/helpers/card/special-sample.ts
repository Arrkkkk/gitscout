import type { ListPlayer } from "@/types/player.types"

import { playerCountry } from "@/helpers/player-country"
import { seededRandom } from "@/helpers/seeded-random"

/** Only strong cards model the special looks on the home page. */
const SPECIAL_SAMPLE_MIN_OVR = 81

/**
 * The developer whose card shows the special looks on the home page: a random card above 80, from
 * Türkiye on the Turkish page and from anywhere else on the English one. The seed keeps server and
 * browser on the same pick; `exclude` keeps it apart from the hour's featured card.
 */
export function specialSample(
  players: readonly ListPlayer[],
  seed: number,
  pool: "tr" | "world",
  exclude?: string
): ListPlayer | null {
  const candidates = players.filter(
    (player) =>
      player.ovr >= SPECIAL_SAMPLE_MIN_OVR &&
      (playerCountry(player) === "TR") === (pool === "tr") &&
      player.login !== exclude
  )
  if (candidates.length === 0) return null
  const index = Math.floor(seededRandom(seed)() * candidates.length)
  return candidates[index] ?? null
}
