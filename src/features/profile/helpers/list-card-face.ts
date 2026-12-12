import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"

import { creatorCardFor } from "@/helpers/card/creator-card"
import { isGithubStar } from "@/helpers/github-star"

/**
 * The card a list player shows as on their profile, without the day's special cards: a Hall of Fame card, then the
 * face the verified owner chose (team, pixel or LEGO), then the GitHub Star card for Stars. Undefined for the real card.
 */
export function listCardFace(player: ListPlayer): CardOccasion | undefined {
  return (
    creatorCardFor(player.login) ??
    player.cardTeam ??
    player.cardStyle ??
    (isGithubStar(player.login) ? "github-star" : undefined)
  )
}
