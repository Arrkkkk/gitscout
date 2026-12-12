import type { ListPlayer } from "@/types/player.types"

/** A rival within this many overall points keeps the duel open. */
const CLOSE_OVR = 6

/** A random player whose overall score is close to `ovr`; anyone when nobody is that close. */
export function pickRandomRival(
  players: readonly ListPlayer[],
  ovr: number | undefined,
  random: () => number = Math.random
): ListPlayer | null {
  const close =
    ovr === undefined
      ? []
      : players.filter((player) => Math.abs(player.ovrExact - ovr) <= CLOSE_OVR)
  const pool = close.length > 0 ? close : players
  return pool[Math.floor(random() * pool.length)] ?? null
}
