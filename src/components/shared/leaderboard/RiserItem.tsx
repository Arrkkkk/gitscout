import { ArrowUp } from "lucide-react"

import type { RiserEntry } from "@/types/player.types"

import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import * as m from "@/paraglide/messages.js"

/** A riser's small card with the week's gain as a badge and the rating before and after under it. */
export function RiserItem({ player, before, after }: RiserEntry) {
  return (
    <>
      <MiniPlayerCard player={player} />
      <span
        className="flex flex-col items-center gap-0.5"
        aria-label={m.risers_change_label({ before, after })}
      >
        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-sm font-bold text-emerald-700 tabular-nums ring-1 ring-emerald-500/30 dark:text-emerald-400">
          <ArrowUp aria-hidden className="size-3.5" strokeWidth={3} />
          {after - before}
        </span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {before} → {after}
        </span>
      </span>
    </>
  )
}
