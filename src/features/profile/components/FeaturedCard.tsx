import { useState } from "react"

import { Link } from "@tanstack/react-router"
import { Shuffle } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { statLabel, statShort } from "@/helpers/player-text"

import { CardTilt } from "@/components/shared/player/CardTilt"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { Button } from "@/components/ui/button"
import { listCardFace } from "@/features/profile/helpers/list-card-face"
import * as m from "@/paraglide/messages.js"

type FeaturedCardProps = {
  /** The hour's card first, in the server's featured order. */
  players: ListPlayer[]
}

/**
 * Home page showcase: the hour's card, picked from Gold and above, shown as its owner shows it on the profile. "Another card" opens the next
 * card in the browser only; the first card drawn on the server is always the hour's card.
 */
export function FeaturedCard({ players }: FeaturedCardProps) {
  const [offset, setOffset] = useState(0)
  const player = players[offset % Math.max(players.length, 1)]
  if (!player) return null

  return (
    // Same card and "Another card" button on phones; there it sits under the hero, centered.
    <div className="mx-auto flex w-full max-w-80 flex-col gap-3 lg:mx-0 lg:w-80">
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: player.login }}
        aria-label={m.duel_open_card({ name: player.name })}
        className="card-lift rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {/* `key` restarts the animation on every change; no animation on first load, so LCP isn't affected. */}
        <div key={offset} className={offset > 0 ? "card-swap" : undefined}>
          <CardTilt idle>
            <PlayerCard player={player} occasion={listCardFace(player)} />
          </CardTilt>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {offset === 0 ? m.featured_label() : m.featured_label_next({ name: player.name })}
        </p>
        {players.length > 1 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              trackFeatureOnce("featured_next")
              setOffset((value) => value + 1)
            }}
          >
            <Shuffle aria-hidden />
            {m.featured_next()}
          </Button>
        ) : null}
      </div>
      {/* The card's six short labels, spelled out once for someone seeing a card for the first time. */}
      <dl className="grid grid-cols-[repeat(3,auto)] justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {STAT_ORDER.map((key) => (
          <div key={key} className="flex gap-1">
            <dt className="font-semibold text-foreground/80">{statShort(key)}</dt>
            <dd>{statLabel(key)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
