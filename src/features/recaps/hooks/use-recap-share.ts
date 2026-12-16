import { toast } from "sonner"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { shareOnLinkedIn } from "@/helpers/linkedin-share-url"
import { whatsappShareUrl, xIntentUrl } from "@/helpers/share-urls"

import { seasonRecapUrl, seasonShareText } from "@/features/recaps/helpers/season-share-text"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * The recap's share actions: X and WhatsApp with their own text, LinkedIn with the longer one, and copy link.
 * Sharing again in the same session doesn't add a count; a past year's recap sends nothing.
 */
export function useRecapShare(input: SeasonShareInput) {
  const locale = getLocale()
  const login = input.card.login
  const track = (target: "x" | "linkedin" | "whatsapp" | "link") =>
    trackRecapEventOnce(input.season.year, { name: "recap_shared", login, target }, target)

  const shareX = () => {
    const text = seasonShareText(input, "x", locale)
    window.open(xIntentUrl({ text }), "_blank", "noopener,noreferrer")
    track("x")
  }

  const shareLinkedIn = () => {
    void shareOnLinkedIn(seasonShareText(input, "linkedin", locale)).then((result) => {
      if (result === "opened") track("linkedin")
    })
  }

  const shareWhatsapp = () => {
    const text = seasonShareText(input, "whatsapp", locale)
    window.open(whatsappShareUrl(text), "_blank", "noopener,noreferrer")
    track("whatsapp")
  }

  const copyLink = () => {
    track("link")
    navigator.clipboard
      .writeText(seasonRecapUrl(login, input.season.year, locale))
      .then(() => toast.success(m.duel_link_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the recap link")
      )
  }

  return { shareX, shareLinkedIn, shareWhatsapp, copyLink }
}
