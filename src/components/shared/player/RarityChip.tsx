import { cn } from "cn"

import type { Rarity } from "@/types/player.types"

import { rarityLabel } from "@/helpers/player-text"

type RarityChipProps = {
  ovr: number
  rarity: Rarity
  /** `sm`: tight places such as search lists. */
  size?: "sm" | "md"
  /** Text shown in place of the score (e.g. "75–89"); the card width grows with the text. */
  label?: string
}

/**
 * Overall score as the smallest form of the card: the card type's frame and background, score in the middle.
 * The card type's name is in the tooltip and for screen readers.
 */
export function RarityChip({ ovr, rarity, size = "md", label }: RarityChipProps) {
  return (
    <span
      data-rarity={rarity}
      title={rarityLabel(rarity)}
      className={cn(
        "scout-card inline-flex shrink-0",
        size === "md" ? "rounded-md p-0.5" : "rounded p-px"
      )}
    >
      {/* Highlighting a list item changes the color of all its children; the score must stay in the card color. */}
      <span
        className={cn(
          "scout-card-inner flex items-center justify-center font-mono font-bold text-(--card-ink)! tabular-nums",
          size === "md"
            ? "h-9 min-w-7 rounded-[5px] text-sm"
            : "h-7 min-w-5.5 rounded-[3px] text-[11px]",
          label && "px-2"
        )}
      >
        {label ?? ovr}
      </span>
      <span className="sr-only"> ({rarityLabel(rarity)})</span>
    </span>
  )
}
