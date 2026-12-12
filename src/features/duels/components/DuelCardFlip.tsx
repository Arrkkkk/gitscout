import type { ReactNode } from "react"

import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import type { DuelSide } from "@/helpers/duel"

import { GithubMark } from "@/components/shared/GithubMark"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"

type DuelCardFlipProps = {
  side: DuelSide
  player: ListPlayer
  /** Off for a player already picked when the page opens: their card is simply there. */
  animate: boolean
}

/**
 * The picked player's card. It arrives face down and turns over once; the back never waits on screen.
 * Wide screens get the full card, named like the duel page's corner so it slides there.
 */
export function DuelCardFlip({ side, player, animate }: DuelCardFlipProps) {
  return (
    <>
      <div
        className={cn(
          "max-lg:hidden",
          side === "left"
            ? "lg:[view-transition-name:duel-card-left]"
            : "lg:[view-transition-name:duel-card-right]"
        )}
      >
        <Flip side={side} animate={animate} radius="lg">
          <PlayerCard player={player} />
        </Flip>
      </div>
      <div className="lg:hidden">
        <Flip side={side} animate={animate} radius="sm">
          <PlayerCardMedium player={player} />
        </Flip>
      </div>
    </>
  )
}

type FlipProps = {
  side: DuelSide
  animate: boolean
  radius: "sm" | "lg"
  children: ReactNode
}

/** The two sides turn outward, away from each other. */
function Flip({ side, animate, radius, children }: FlipProps) {
  return (
    <div data-side={side} data-animate={animate} className="duel-flip">
      <div className="duel-flip-inner relative">
        <div className="duel-face duel-face-front">{children}</div>
        {animate ? (
          <div
            aria-hidden
            className={cn(
              "duel-face duel-card-back absolute inset-0 flex",
              radius === "lg" ? "rounded-[28px] p-2" : "rounded-2xl p-1.5"
            )}
          >
            <span
              className={cn(
                "duel-card-back-inner flex flex-1 items-center justify-center",
                radius === "lg" ? "rounded-[20px]" : "rounded-xl"
              )}
            >
              <GithubMark className="size-14 text-white/25" />
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
