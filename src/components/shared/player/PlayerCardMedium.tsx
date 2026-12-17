import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { fitCardName } from "@/helpers/card/card-name"
import { creatorCardFor, creatorCardVars } from "@/helpers/card/creator-card"
import { statShort, titleText } from "@/helpers/player-text"

import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"
import { VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import * as m from "@/paraglide/messages.js"

type PlayerCardMediumProps = {
  player: ListPlayer
  className?: string
  /** Keeps the stat row's space but leaves it blank, for an old card whose stats weren't stored. */
  statsHidden?: boolean
}

/**
 * Compact version of the full card: score, avatar, name and six stats. Wide enough (~165px) for two cards
 * side by side in a narrow space; the medium README badge draws the same layout.
 */
export function PlayerCardMedium({ player, className, statsHidden }: PlayerCardMediumProps) {
  const creator = creatorCardFor(player.login)
  return (
    <figure
      data-rarity={player.rarity}
      data-creator={creator}
      style={creator ? creatorCardVars(creator) : undefined}
      className={cn("scout-card flex w-full flex-col rounded-2xl p-1.5", className)}
    >
      <figcaption className="sr-only">
        {m.card_caption({
          name: player.name,
          ovr: player.ovr,
          position: player.position,
          title: titleText(player.title)
        })}
      </figcaption>

      <div className="scout-card-inner relative flex flex-1 flex-col rounded-xl px-3 pt-3 pb-2.5">
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-xl"
        />

        <div aria-hidden className="relative flex items-start justify-between gap-2">
          <img
            src={avatarSrc(player.avatarUrl, 56)}
            alt=""
            width={56}
            height={56}
            className="scout-card-avatar size-12 shrink-0 rounded-full bg-muted object-cover min-[360px]:size-14"
          />
          <div className="flex flex-col items-end">
            <span className="scout-card-accent font-mono text-3xl leading-none font-bold tracking-tighter tabular-nums min-[360px]:text-4xl">
              {player.ovr}
            </span>
            <span
              lang="en"
              className={cn(
                "mt-1 font-semibold whitespace-nowrap uppercase",
                // "Full Stack" wraps onto a second line in the narrow card, so long roles get a smaller, tighter label.
                player.position.length > 8
                  ? "text-[9px] tracking-normal"
                  : "text-[10px] tracking-wider min-[360px]:tracking-widest"
              )}
            >
              {player.position}
            </span>
            {creator ? (
              <CreatorIcon creator={creator} size={11} className="mt-1 opacity-90" />
            ) : null}
          </div>
        </div>

        <div aria-hidden className="relative mt-2.5 flex min-w-0 flex-col">
          <span className="flex min-w-0 items-center gap-1">
            <span className="truncate text-sm leading-tight font-semibold">
              {fitCardName(player.name, "medium")}
            </span>
            {player.verified ? <VerifiedMark size={14} color="var(--card-verified)" /> : null}
          </span>
          <span className="scout-card-muted mt-0.5 truncate text-[11px]">
            {titleText(player.title)}
          </span>
        </div>

        <div aria-hidden className="scout-card-rule relative mt-2.5 w-full border-t" />

        {/* Hidden rather than removed, so a card without its stats keeps the same height as the one beside it. */}
        <dl
          aria-hidden={statsHidden || undefined}
          className={cn(
            "relative mt-2 grid grid-cols-3 gap-x-1 gap-y-2",
            statsHidden && "invisible"
          )}
        >
          {STAT_ORDER.map((key) => {
            const value = player.stats[key].value
            return (
              <div key={key} className="flex flex-col items-center gap-0.5">
                <dt className="scout-card-muted text-[10px] font-semibold tracking-wider">
                  {statShort(key)}
                </dt>
                <dd className="font-mono text-base leading-none font-bold tabular-nums">{value}</dd>
              </div>
            )
          })}
        </dl>
      </div>
    </figure>
  )
}
