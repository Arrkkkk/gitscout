import { cn } from "cn"

import type { LeaderboardFacets, Rarity } from "@/types/player.types"
import { RARITIES } from "@/schemas/leaderboard-search.schema"

import { rarityLabel } from "@/helpers/player-text"
import { rarityRange } from "@/helpers/scoring/rarity-range"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import * as m from "@/paraglide/messages.js"

const CHIP =
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
const IDLE =
  "bg-transparent text-muted-foreground ring-1 ring-border hover:bg-muted hover:text-foreground"
const ACTIVE = "bg-foreground text-background"

/**
 * Card type is the most used filter; it sits as chips picked with one click, not in a menu.
 * Single choice: pressing the selected chip again clears the filter. Only types present in the table are listed.
 */
export function RarityFilterChips({ counts }: { counts: LeaderboardFacets["rarityCounts"] }) {
  const { filters, setFilters } = useLeaderboardSearch()
  const rarities = RARITIES.filter((rarity) => counts[rarity] > 0)
  const selected = filters.rarities[0]

  const select = (rarity: Rarity | undefined) =>
    setFilters({ rarities: rarity && rarity !== selected ? [rarity] : [] })

  return (
    <div role="group" aria-label={m.filter_card()} className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-pressed={selected === undefined}
        onClick={() => select(undefined)}
        className={cn(CHIP, selected === undefined ? ACTIVE : IDLE)}
      >
        {m.filter_all_cards_short()}
      </button>
      {rarities.map((rarity) => (
        <button
          key={rarity}
          type="button"
          aria-pressed={selected === rarity}
          title={rarityRange(rarity)}
          onClick={() => select(rarity)}
          className={cn(CHIP, selected === rarity ? ACTIVE : IDLE)}
        >
          <span aria-hidden data-rarity={rarity} className="rarity-dot size-2.5 rounded-full" />
          {rarityLabel(rarity)}
        </button>
      ))}
    </div>
  )
}
