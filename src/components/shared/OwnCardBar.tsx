import type { ReactNode } from "react"

import { Search } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"

import { RarityChip } from "@/components/shared/player/RarityChip"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type OwnCardBarProps = {
  player: ListPlayer
  /** Swaps the bar for the search form, to look up someone else. */
  onLookUp: () => void
  /** The bar's main link, such as opening the card or playing its recap. */
  action: ReactNode
}

/**
 * Stands in for the hero's username box when the signed-in person already has a card: their card, a magnifier
 * to look up someone else, and the page's own link. It has the command form's height, so the swap doesn't move the page.
 */
export function OwnCardBar({ player, onLookUp, action }: OwnCardBarProps) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <div className="flex h-14 items-center gap-3 rounded-xl bg-card py-1.5 ps-2 pe-1.5 ring-1 ring-input md:h-12 md:py-1 md:pe-1">
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 md:size-8 dark:outline-white/10"
        />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-xs text-muted-foreground">{m.home_my_card_label()}</span>
          <span className="truncate font-medium">{player.name}</span>
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} />
        {/* Inside the bar, so it keeps the form's height exactly. */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onLookUp}
          aria-label={m.home_my_card_other()}
          title={m.home_my_card_other()}
          className="shrink-0 text-muted-foreground"
        >
          <Search aria-hidden />
        </Button>
        {action}
      </div>
    </div>
  )
}
