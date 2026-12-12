import { Copy } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { PlayerDetail } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { canShareNatively } from "@/helpers/can-share-natively"
import { localizedUrl } from "@/helpers/localized-url"
import { whatsappShareUrl, xIntentUrl } from "@/helpers/share-urls"

import { useCanShareNatively } from "@/hooks/use-can-share-natively"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { DuelSwordsIcon } from "@/features/players/components/DuelSwordsIcon"
import { DUEL_SLOT_CLASS } from "@/features/players/constants/card-actions.constants"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ChallengeButtonProps = {
  player: PlayerDetail
}

/**
 * The card owner's invite to a duel: the duel picker opens with this card already in the home corner and greets
 * the friend. Phones hand it to the system share sheet; elsewhere a menu in the site's style offers the channels.
 */
export function ChallengeButton({ player }: ChallengeButtonProps) {
  const native = useCanShareNatively()
  // Counted once the invite actually leaves, so a closed share sheet doesn't inflate it.
  const track = () => trackEvent({ name: "card_shared", login: player.login, target: "challenge" })

  const message = () => {
    const url = `${localizedUrl("/vs", getLocale())}?${new URLSearchParams({ left: player.login, challenge: "1" }).toString()}`
    return `${m.challenge_share_text({ name: player.name })} ${url}`
  }

  const shareNatively = () => {
    if (!canShareNatively()) return
    navigator
      .share({ text: message() })
      .then(track)
      .catch((error: unknown) => {
        // Closing the share sheet rejects too; only a real failure is worth a message.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          reportAndToast(error, m.duel_link_failed(), "Could not share the challenge link")
        }
      })
  }

  const open = (url: string) => {
    track()
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const copyMessage = () => {
    navigator.clipboard
      .writeText(message())
      .then(() => {
        track()
        toast.success(m.challenge_copied())
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the challenge link")
      )
  }

  if (native) {
    return (
      <Button
        variant="outline"
        size="sm"
        className={cn(DUEL_SLOT_CLASS, "duel-trigger")}
        onClick={shareNatively}
      >
        <DuelSwordsIcon />
        {m.challenge_friend()}
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          DUEL_SLOT_CLASS,
          "duel-trigger"
        )}
      >
        <DuelSwordsIcon />
        {m.challenge_friend()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-auto overscroll-contain whitespace-nowrap">
        <DropdownMenuItem onClick={() => open(whatsappShareUrl(message()))}>
          <Whatsapp aria-hidden />
          {m.share_on_whatsapp()}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => open(xIntentUrl({ text: message() }))}>
          <X aria-hidden className="dark:hidden" />
          <XDark aria-hidden className="hidden dark:block" />
          {m.share_on_x()}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={copyMessage}>
          <Copy aria-hidden />
          {m.challenge_copy_message()}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
