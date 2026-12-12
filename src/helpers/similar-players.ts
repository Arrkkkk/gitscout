import type { ListPlayer } from "@/types/player.types"

import { creatorCardFor } from "@/helpers/card/creator-card"

/** How many creators the duel picker suggests. */
const SIMILAR_LIMIT = 4

/**
 * Hall of Fame creators closest in overall score to `player`, nearest first, whatever their position: the
 * duel picker pits a creator against other creators. Empty when `player` is not a creator.
 */
export function similarCreators(
  player: { login: string; ovrExact: number },
  players: readonly ListPlayer[],
  limit: number = SIMILAR_LIMIT
): ListPlayer[] {
  const self = player.login.toLowerCase()
  if (creatorCardFor(self) === undefined) return []
  return players
    .map((candidate, index) => ({ candidate, index }))
    .filter(
      ({ candidate }) =>
        candidate.login.toLowerCase() !== self && creatorCardFor(candidate.login) !== undefined
    )
    .sort(
      (a, b) =>
        Math.abs(a.candidate.ovrExact - player.ovrExact) -
          Math.abs(b.candidate.ovrExact - player.ovrExact) || a.index - b.index
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate)
}
