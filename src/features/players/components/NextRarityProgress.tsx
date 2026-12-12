import { rarityLabel } from "@/helpers/player-text"

import { nextRarity } from "@/features/players/helpers/next-rarity"
import * as m from "@/paraglide/messages.js"

/** Steps drawn in the bar: the last three points before the next tier and the one that reaches it. */
const STEPS = 4

/** "2 points to Silver" under the card; nothing when the next tier is far or there is none. */
export function NextRarityProgress({ ovr }: { ovr: number }) {
  const next = nextRarity(ovr)
  if (!next) return null
  const done = STEPS - next.left

  return (
    <div
      data-rarity={next.rarity}
      className="surface flex w-full max-w-80 flex-col gap-2 px-4 py-3 text-sm"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">
          {m.next_rarity_left({ points: next.left, rarity: rarityLabel(next.rarity) })}
        </span>
        <span aria-hidden className="font-mono text-xs text-muted-foreground tabular-nums">
          {ovr} / {next.min}
        </span>
      </div>
      <div aria-hidden className="grid grid-cols-4 gap-1">
        {Array.from({ length: STEPS }, (_, index) => (
          <span
            key={index}
            className="h-1.5 rounded-full bg-muted"
            style={index < done ? { background: "var(--frame-2)" } : undefined}
          />
        ))}
      </div>
    </div>
  )
}
