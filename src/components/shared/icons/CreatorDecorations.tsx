import type { CreatorId } from "@/constants/creator-cards.constants"

import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"

/**
 * Corner watermark behind the creator portrait and chip, aligned to the card's top-right edge
 * so text and stat numbers stay crisp and uncluttered.
 */
export function CreatorDecorations({ creator }: { creator: CreatorId }) {
  const isGo = creator === "robpike"
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px] opacity-[0.28]"
    >
      <CreatorIcon
        creator={creator}
        variant="watermark"
        size={124}
        className={
          isGo
            ? "card-float-in absolute top-20 -right-2 rotate-[8deg]"
            : "card-float-in absolute top-14 -right-2 rotate-[8deg]"
        }
      />
    </div>
  )
}
