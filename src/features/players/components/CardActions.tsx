import { Link } from "@tanstack/react-router"
import { Download, FileText, ImageDown, Link2, Share2 } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { PlayerDetail } from "@/types/player.types"
import type { CARD_SHARE_TARGETS } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { isImageSaved } from "@/helpers/card/save-image"
import type { SaveImageResult } from "@/helpers/card/save-image"
import { shareOnLinkedIn } from "@/helpers/linkedin-share-url"
import { getLangParam, localizedUrl } from "@/helpers/localized-url"
import { whatsappShareUrl } from "@/helpers/share-urls"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ChallengeButton } from "@/features/players/components/ChallengeButton"
import { DreamTeamButton } from "@/features/players/components/DreamTeamButton"
import { DuelSwordsIcon } from "@/features/players/components/DuelSwordsIcon"
import { showReadmeBadge } from "@/features/players/components/ReadmeBadgeSection"
import { shareText } from "@/features/players/helpers/share-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type CardActionsProps = {
  player: PlayerDetail
  onDownload: () => Promise<SaveImageResult | "skipped">
  isDownloading: boolean
  /** The card's picture is made and waits for a tap that opens the phone's share sheet. */
  isSaveReady: boolean
  /** Id of the README badge section further down the page. */
  readmeBadgeId: string
  /** The viewer owns this card (signed in as it, or just created it): a challenge replaces the duel link. */
  isOwner: boolean
  /** The signed-in visitor's login: their duel with this card opens at once, with no pick left to make. */
  viewerLogin?: string
}

export function CardActions({
  player,
  onDownload,
  isDownloading,
  isSaveReady,
  readmeBadgeId,
  isOwner,
  viewerLogin
}: CardActionsProps) {
  const trackDuel = () => trackEvent({ name: "cta_clicked", placement: "profile_card_duel" })
  const track = (target: (typeof CARD_SHARE_TARGETS)[number]) =>
    trackEvent({ name: "card_shared", login: player.login, target })

  const handleDownload = () => {
    onDownload()
      .then((result) => {
        if (isImageSaved(result)) trackEvent({ name: "card_downloaded", login: player.login })
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.download_failed(), "Could not download the card image")
      )
  }

  // First person only when the sharer is known to be the owner; anyone else, or a signed-out owner, gets
  // wording that reads right from either.
  const voice = isOwner ? "own" : "neutral"
  // The short X text already ends with the card's link, so no target adds the URL a second time.
  const text = () => shareText(player, "x", getLocale(), voice)
  // Canonical card URL: no query string, in the page's language.
  const cardUrl = () => localizedUrl(`/u/${player.login}`, getLocale())

  const openUrl = (target: "x" | "whatsapp", url: string) => {
    track(target)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const shareOnX = () =>
    openUrl("x", `https://x.com/intent/post?${new URLSearchParams({ text: text() }).toString()}`)

  // The longer LinkedIn text carries the card's link, so the card's OG image becomes the preview.
  const shareOnLinkedin = () => {
    void shareOnLinkedIn(shareText(player, "linkedin", getLocale(), voice)).then((result) => {
      if (result === "opened") track("linkedin")
    })
  }

  // The text ends with the card's link, so the chat shows the card's OG image as its preview.
  const shareOnWhatsapp = () =>
    openUrl("whatsapp", whatsappShareUrl(shareText(player, "whatsapp", getLocale(), voice)))

  const copyLink = () => {
    track("link")
    navigator.clipboard
      .writeText(cardUrl())
      .then(() => toast.success(m.duel_link_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the card link")
      )
  }

  // Its own placement beside the profile's README card, so the two can be compared.
  const openReadmeBadge = () => {
    trackEvent({ name: "cta_clicked", placement: "profile_share_readme" })
    showReadmeBadge(readmeBadgeId)
  }

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {isSaveReady ? (
        // The picture is made; this fresh tap opens the share sheet, whose "Save Image" keeps it in Photos.
        <Button variant="outline" size="sm" onClick={handleDownload}>
          <ImageDown aria-hidden />
          {m.save_image_ready()}
        </Button>
      ) : (
        <>
          {/* Download reads from its icon alone, so share and the duel or challenge keep their labels. */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={handleDownload}
                  disabled={isDownloading}
                  aria-label={isDownloading ? m.download_preparing() : m.download()}
                />
              }
            >
              <Download aria-hidden />
            </TooltipTrigger>
            <TooltipContent>{isDownloading ? m.download_preparing() : m.download()}</TooltipContent>
          </Tooltip>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger className={buttonVariants({ variant: "default", size: "sm" })}>
          <Share2 aria-hidden />
          {m.share()}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-auto overscroll-contain whitespace-nowrap">
          <DropdownMenuItem onClick={shareOnX}>
            <X aria-hidden className="dark:hidden" />
            <XDark aria-hidden className="hidden dark:block" />
            {m.share_on_x()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={shareOnLinkedin}>
            <Linkedin aria-hidden />
            {m.share_on_linkedin()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={shareOnWhatsapp}>
            <Whatsapp aria-hidden />
            {m.share_on_whatsapp()}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={copyLink}>
            <Link2 aria-hidden />
            {m.duel_copy_link()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openReadmeBadge}>
            <FileText aria-hidden />
            {m.readme_badge()}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isOwner ? (
        <ChallengeButton player={player} />
      ) : viewerLogin ? (
        // The same side order as the duel card further down, so both open the same page.
        <Link
          to="/{-$lang}/vs/$left/$right"
          params={{ lang: getLangParam(), left: viewerLogin, right: player.login }}
          onClick={trackDuel}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "duel-trigger")}
        >
          <DuelSwordsIcon />
          {m.duel_button()}
        </Link>
      ) : (
        // Signed out, this card waits on the left and the picker offers matched rivals for the other side.
        <Link
          to="/{-$lang}/vs"
          params={{ lang: getLangParam() }}
          search={{ left: player.login }}
          onClick={trackDuel}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "duel-trigger")}
        >
          <DuelSwordsIcon />
          {m.duel_button()}
        </Link>
      )}
      {/* Both read "Duel" and share one width, so they draw at once and swap in place when the session says
          whose card this is. Nobody picks themselves, so the owner's row then ends at the challenge. */}
      {isOwner ? null : <DreamTeamButton player={player} />}
    </div>
  )
}
