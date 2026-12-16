import { Link } from "@tanstack/react-router"

import type { Rarity, TopEntry } from "@/types/player.types"
import { RARITIES } from "@/schemas/leaderboard-search.schema"

import { avatarSrc } from "@/helpers/avatar-src"
import { topName } from "@/helpers/leaderboard/top-text"
import { getLangParam } from "@/helpers/localized-url"
import { number, rarityLabel } from "@/helpers/player-text"

import { TopIcon } from "@/components/shared/icons/TopIcon"
import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"

type TopEntryCardProps = {
  entry: TopEntry
  /** Adds how its cards split across the tiers; the hub shows it, the home page keeps the card short. */
  showRarity?: boolean
}

/** A country or language with its own top page: name, how many developers, and its number one. */
export function TopEntryCard({ entry, showRarity = false }: TopEntryCardProps) {
  const { leader } = entry
  return (
    <Link
      to="/{-$lang}/top/$country"
      params={{ lang: getLangParam(), country: entry.slug }}
      className="surface card-lift flex flex-col gap-4 p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="flex items-center gap-2">
        <TopIcon subject={entry} flagClassName="h-4" languageClassName="size-5" />
        <span className="text-lg font-semibold">{topName(entry)}</span>
        <span className="ms-auto text-sm text-muted-foreground">
          {m.top_count({ count: number(entry.total) })}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <img
          src={avatarSrc(leader.avatarUrl, 32)}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          className="size-8 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-muted-foreground">{m.top_leader()}</span>
          <span className="truncate text-sm font-medium">{leader.name}</span>
        </span>
        <RarityChip ovr={leader.ovr} rarity={leader.rarity} />
      </span>
      {showRarity ? <RaritySplit counts={entry.rarityCounts} total={entry.total} /> : null}
    </Link>
  )
}

/** The smallest width a tier with anyone in it keeps, so a handful of Icons still shows. */
const MIN_SHARE = 1.5

/** One bar split by the tiers' card colours, best first, with each tier's count under it. */
function RaritySplit({ counts, total }: { counts: Record<Rarity, number>; total: number }) {
  const tiers = RARITIES.filter((rarity) => counts[rarity] > 0)
  if (total === 0 || tiers.length === 0) return null

  return (
    <span className="flex flex-col gap-2">
      <span aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        {tiers.map((rarity) => (
          <span
            key={rarity}
            data-rarity={rarity}
            className="rarity-dot h-full basis-0"
            // Grows by its share, so the gaps between the tiers never push the bar past its width.
            style={{ flexGrow: Math.max(MIN_SHARE, (counts[rarity] / total) * 100) }}
          />
        ))}
      </span>
      {/* Four equal columns in every card, so a tier's count sits in the same place from card to card. */}
      <span className="grid grid-cols-4 gap-2">
        {RARITIES.map((rarity) => (
          <span key={rarity} className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
              <span
                aria-hidden
                data-rarity={rarity}
                className="rarity-dot size-2 shrink-0 rounded-full"
              />
              <span className="truncate">{rarityLabel(rarity)}</span>
            </span>
            <span className="font-mono text-sm font-medium tabular-nums">
              {number(counts[rarity])}
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}
