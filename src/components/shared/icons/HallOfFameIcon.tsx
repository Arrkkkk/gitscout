import type { CreatorId } from "@/constants/creator-cards.constants"

import { creatorHonorWish } from "@/helpers/card/creator-card"

import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * The logo of what a Hall of Fame creator built, next to their name in lists. It sits on a dark disc, as on the
 * mini cards, so white marks (Next.js, Express) stay visible in the light theme. The whole row is a link, so the
 * trigger sits above it with `z-10`; hovering names what they created.
 */
export function HallOfFameIcon({ creator }: { creator: CreatorId }) {
  const label = creatorHonorWish(creator)
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={label}
            className="relative z-10 flex size-4 shrink-0 items-center justify-center rounded-full bg-black/80 ring-1 ring-white/20"
          />
        }
      >
        <CreatorIcon creator={creator} size={10} />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
