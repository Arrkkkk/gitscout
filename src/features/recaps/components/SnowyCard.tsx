import type { Ref } from "react"

import type { ListPlayer } from "@/types/player.types"

import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { SnowCap } from "@/features/recaps/icons/SnowCap"

type SnowyCardProps = {
  player: ListPlayer
  ref?: Ref<HTMLElement>
}

/**
 * The season's card: the New Year face with frosted corners, a glow in the tier's colours and snow
 * settled on its top edge. The snow sits outside the captured card, so downloads stay clean.
 */
export function SnowyCard({ player, ref }: SnowyCardProps) {
  return (
    <div data-rarity={player.rarity} className="relative flex w-full max-w-80 justify-center">
      {/* Narrow sideways: the page clips anything wider than its 16–24px gutter. */}
      <div
        aria-hidden
        className="scout-card-glow pointer-events-none absolute -inset-x-3 -inset-y-10"
      />
      <div className="card-lift relative">
        <div className="season-frost relative">
          <PlayerCard player={player} ref={ref} occasion="new-year" />
        </div>
        <SnowCap className="pointer-events-none absolute -top-3 -right-1.5 -left-1.5 h-10 w-[calc(100%+0.75rem)]" />
      </div>
    </div>
  )
}
