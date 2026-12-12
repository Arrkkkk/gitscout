import { Link } from "@tanstack/react-router"

import type { TopEntry } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { topName } from "@/helpers/leaderboard/top-text"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { TopIcon } from "@/components/shared/icons/TopIcon"
import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"

/** A country or language with its own top page: name, how many developers, and its number one. */
export function TopEntryCard({ entry }: { entry: TopEntry }) {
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
    </Link>
  )
}
