import { Link } from "@tanstack/react-router"

import type { ListPlayer } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useRecapStorySource } from "@/hooks/use-recap-story-source"

import * as m from "@/paraglide/messages.js"

type ExamplePlayersProps = {
  players: ListPlayer[]
  /** Where a name leads: the card page, or the recap with its story playing. */
  destination?: "card" | "recap"
}

/** The hero's "Try:" row; the server picks the example players that already have cards. */
export function ExamplePlayers({ players, destination = "card" }: ExamplePlayersProps) {
  const storySource = useRecapStorySource()
  if (players.length === 0) return null
  const lang = getLangParam()

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{m.home_try()}</span>
      <ul className="contents">
        {players.map((player) => (
          <li key={player.login}>
            <Link
              {...(destination === "recap"
                ? {
                    to: "/{-$lang}/u/$username/recap",
                    search: {},
                    state: { recapFrom: storySource },
                    "aria-label": m.recap_landing_showcase_open({ name: player.name })
                  }
                : {
                    to: "/{-$lang}/u/$username",
                    "aria-label": m.duel_open_card({ name: player.name })
                  })}
              params={{ lang, username: player.login }}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted ps-0.5 pe-2.5 font-mono text-xs text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <img
                src={avatarSrc(player.avatarUrl, 24)}
                alt=""
                width={24}
                height={24}
                // Above the fold, so not lazy; low priority keeps React from preloading every avatar.
                fetchPriority="low"
                decoding="async"
                className="size-6 rounded-full"
              />
              {player.login}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
