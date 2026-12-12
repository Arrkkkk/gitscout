import { cn } from "cn"

import type { Rarity } from "@/types/player.types"

const FAN_RARITIES: Rarity[] = ["bronze", "silver", "gold", "icon"]

/**
 * A small fan of unrevealed cards in every rarity, for the get-your-card boxes. It spreads wider while the
 * surrounding `.cta-band` is hovered; `className` places and sizes it.
 */
export function CtaCardFan({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("h-16 w-12", className)}>
      {FAN_RARITIES.map((rarity, index) => (
        <div
          key={rarity}
          data-rarity={rarity}
          className="cta-fan-card scout-card absolute top-0 left-1/2 rounded-md p-0.5"
          style={{ "--fan-index": index - 1.5 }}
        >
          <div className="scout-card-inner grid h-14 w-10 place-items-center rounded-[5px] text-sm font-bold">
            ?
          </div>
        </div>
      ))}
    </div>
  )
}
