import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import { ArrowRight } from "lucide-react"

import type { PlayerDetail, StatKey } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { shareOnLinkedIn } from "@/helpers/linkedin-share-url"
import { rarityLabel } from "@/helpers/player-text"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import type { LevelUp } from "@/features/players/helpers/level-up"
import { shareText } from "@/features/players/helpers/share-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** After the confetti has had its moment, so the dialog doesn't cover the card the instant it lands. */
const OPEN_DELAY_MS = 1200

type LevelUpDialogProps = {
  player: PlayerDetail
  levelUp: LevelUp
  /** The card has counted up to its new rating; the dialog opens a little after. */
  ready: boolean
  onDismiss: () => void
}

/**
 * The owner's level-up, once the card has counted up: the old card beside today's, and a way to share the move.
 * Closing it ends the moment; nothing of it stays on the profile.
 */
export function LevelUpDialog({ player, levelUp, ready, onDismiss }: LevelUpDialogProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!ready) return
    // A timer is an outside clock: the dialog waits for the confetti, or opens at once without motion.
    const timer = window.setTimeout(() => setOpen(true), prefersReducedMotion() ? 0 : OPEN_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [ready])

  const from = rarityLabel(levelUp.from)
  const to = rarityLabel(levelUp.to)
  const tiers = { from: levelUp.from, to: levelUp.to }
  // Only stored values: the old rating and tier, its stats when that round kept them, and the title in the old tier.
  const oldStats = levelUp.stats
  const before = {
    ...player,
    ovr: levelUp.start,
    rarity: levelUp.from,
    title: { ...player.title, rarity: levelUp.from },
    stats: oldStats
      ? mapStats(player.stats, (key, stat) => ({ ...stat, value: oldStats[key] }))
      : player.stats
  }
  const statsHidden = oldStats === null

  const shareOnX = () => {
    trackEvent({ name: "card_shared", login: player.login, target: "x" })
    const text = shareText(player, "x", getLocale(), "own", tiers)
    window.open(
      `https://x.com/intent/post?${new URLSearchParams({ text }).toString()}`,
      "_blank",
      "noopener,noreferrer"
    )
  }

  const shareOnLinkedin = () => {
    void shareOnLinkedIn(shareText(player, "linkedin", getLocale(), "own", tiers)).then(
      (result) => {
        if (result === "opened")
          trackEvent({ name: "card_shared", login: player.login, target: "linkedin" })
      }
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) onDismiss()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100%-1.5rem)] max-w-xl gap-5 p-4 sm:p-6 md:[@media(min-height:45rem)]:max-w-3xl"
      >
        <DialogHeader className="items-center text-center">
          <DialogTitle className="text-lg text-balance">
            {m.level_up_title({ from, to })}
          </DialogTitle>
          <DialogDescription className="text-balance">
            {m.level_up_body({ to, ovr: player.ovr })}
          </DialogDescription>
        </DialogHeader>

        {/* Full cards where the screen is wide and tall enough for both; the compact ones everywhere else. */}
        <div className="hidden md:[@media(min-height:45rem)]:block">
          <BeforeAfter
            before={<PlayerCard player={before} plain statsHidden={statsHidden} />}
            after={<PlayerCard player={player} plain />}
          />
        </div>
        <div className="md:[@media(min-height:45rem)]:hidden">
          <BeforeAfter
            before={
              <PlayerCardMedium player={before} className="min-w-0" statsHidden={statsHidden} />
            }
            after={<PlayerCardMedium player={player} className="min-w-0" />}
          />
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-center">
          <Button size="sm" onClick={shareOnX}>
            <X aria-hidden className="hidden dark:block" />
            <XDark aria-hidden className="dark:hidden" />
            {m.share_on_x()}
          </Button>
          <Button size="sm" variant="outline" onClick={shareOnLinkedin}>
            <Linkedin aria-hidden />
            {m.share_on_linkedin()}
          </Button>
          <DialogClose render={<Button size="sm" variant="ghost" />}>
            {m.level_up_close()}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Labels on their own row, so the arrow centres on the cards and sits in its own column between them. */
function BeforeAfter({ before, after }: { before: ReactNode; after: ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center justify-items-center gap-x-1.5 gap-y-1.5 sm:gap-x-3">
      <span className="text-xs font-medium text-muted-foreground">{m.level_up_before()}</span>
      <span aria-hidden />
      <span className="text-xs font-medium text-muted-foreground">{m.level_up_now()}</span>
      {before}
      <ArrowRight aria-hidden className="size-4 text-muted-foreground sm:size-5" />
      {after}
    </div>
  )
}

function mapStats<T>(
  stats: Record<StatKey, T>,
  map: (key: StatKey, stat: T) => T
): Record<StatKey, T> {
  return {
    act: map("act", stats.act),
    imp: map("imp", stats.imp),
    com: map("com", stats.com),
    rep: map("rep", stats.rep),
    con: map("con", stats.con),
    exp: map("exp", stats.exp)
  }
}
