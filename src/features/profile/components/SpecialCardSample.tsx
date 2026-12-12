import type { Ref } from "react"

import { Copy, Download, ImageDown } from "lucide-react"
import { toast } from "sonner"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { BIRTHDAY_OVR } from "@/helpers/birthday"
import { isImageSaved } from "@/helpers/card/save-image"

import { CardTilt } from "@/components/shared/player/CardTilt"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { Button } from "@/components/ui/button"
import { useCardDownload } from "@/features/profile/hooks/use-card-download"
import * as m from "@/paraglide/messages.js"

type SampleCardProps = {
  player: ListPlayer
  occasion: CardOccasion
  cardRef: Ref<HTMLElement>
}

function SampleCard({ player, occasion, cardRef }: SampleCardProps) {
  if (occasion === "birthday") {
    return (
      <PlayerCard
        player={{ ...player, ovr: BIRTHDAY_OVR, ovrExact: BIRTHDAY_OVR, rarity: "icon" }}
        occasion="birthday"
        ref={cardRef}
      />
    )
  }
  return <PlayerCard player={player} occasion={occasion} ref={cardRef} />
}

/** Sample card with download / copy below; the image is generated the same way as the profile page download. */
export function SampleCardWithActions({
  player,
  occasion,
  title
}: {
  player: ListPlayer
  occasion: CardOccasion
  /** The card's name; added to the label so the same-named buttons across six cards are distinguishable for screen readers. */
  title: string
}) {
  const { cardRef, download, isDownloading, isSaveReady, copy, isCopying } = useCardDownload(
    `gitscout-${player.login}-${occasion}`
  )

  const handleDownload = () => {
    download()
      .then((result) => {
        if (isImageSaved(result)) {
          trackEvent({ name: "special_card_saved", login: player.login, occasion, via: "download" })
        }
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.download_failed(), "Could not download the sample card")
      )
  }
  const handleCopy = () => {
    copy()
      .then((result) => {
        trackEvent({ name: "special_card_saved", login: player.login, occasion, via: "copy" })
        if (result === "copied") toast.success(m.card_copied())
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.card_copy_failed(), "Could not copy the sample card")
      )
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        data-rarity={occasion === "birthday" ? "icon" : player.rarity}
        className="relative xl:h-114 xl:w-76"
      >
        <div
          aria-hidden
          className="scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10"
        />
        {/* Wide screens fit three cards in the page. The scale sits outside the card: downloads capture the
            card node itself, so the image keeps its full size. */}
        <div className="xl:w-80 xl:origin-top-left xl:scale-95">
          <div className="card-lift relative">
            <CardTilt>
              <SampleCard player={player} occasion={occasion} cardRef={cardRef} />
            </CardTilt>
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={handleDownload}
          disabled={isDownloading}
          aria-label={`${isSaveReady ? m.save_image_ready() : m.download()}: ${title}`}
        >
          {isSaveReady ? <ImageDown aria-hidden /> : <Download aria-hidden />}
          {isDownloading
            ? m.download_preparing()
            : isSaveReady
              ? m.save_image_ready()
              : m.download()}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleCopy}
          disabled={isCopying}
          aria-label={`${m.copy_card()}: ${title}`}
        >
          <Copy aria-hidden />
          {m.copy_card()}
        </Button>
      </div>
    </div>
  )
}
