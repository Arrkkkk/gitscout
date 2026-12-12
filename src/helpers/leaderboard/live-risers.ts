import type { ListPlayer, RiserEntry } from "@/types/player.types"

/**
 * Verified owners' cards whose rating rose since the newest snapshot, biggest gain first, like the weekly list.
 * Only theirs refresh daily, which makes this a perk of verifying; everyone else waits for the weekly list. A
 * card added since has no rating to compare and is left out.
 */
export function liveRisers(
  players: readonly ListPlayer[],
  ratings: Readonly<Record<string, number>>
): RiserEntry[] {
  return players
    .flatMap((player) => {
      const before = ratings[player.login.toLowerCase()]
      return player.verified === true && before !== undefined && player.ovr > before
        ? [{ player, before, after: player.ovr }]
        : []
    })
    .sort(
      (a, b) =>
        b.after - b.before - (a.after - a.before) ||
        b.after - a.after ||
        a.player.login.localeCompare(b.player.login)
    )
}
