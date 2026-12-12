import { cn } from "cn"

import { RARITIES } from "@/schemas/leaderboard-search.schema"

import { rarityLabel } from "@/helpers/player-text"
import { rarityRange } from "@/helpers/scoring/rarity-range"

import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"

/** Card types and score ranges: each with a mini card in its own color. */
export function RarityLegend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {RARITIES.map((rarity) => (
        <li key={rarity} className="surface flex items-center gap-2.5 py-1.5 ps-1.5 pe-3 text-sm">
          <span aria-hidden className="flex">
            <RarityChip ovr={0} rarity={rarity} label={rarityRange(rarity)} />
          </span>
          <span className="sr-only">
            {m.about_rarity({ rarity: rarityLabel(rarity), range: rarityRange(rarity) })}
          </span>
          <span aria-hidden>{rarityLabel(rarity)}</span>
        </li>
      ))}
    </ul>
  )
}
