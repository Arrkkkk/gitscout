import { UserPlus } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { canShareNatively } from "@/helpers/can-share-natively"
import { localizedUrl } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type InviteButtonProps = {
  /** The country or language the page is about. */
  name: string
  /** The page the invite links to; it shows how close the page is to opening. */
  slug: string
  variant?: "default" | "outline"
}

/** Shares an invite to a top page: the system share sheet on phones, the clipboard elsewhere. */
export function InviteButton({ name, slug, variant = "outline" }: InviteButtonProps) {
  const invite = () => {
    const url = localizedUrl(`/top/${slug}`, getLocale())
    const text = m.top_invite_text({ name })
    if (canShareNatively()) {
      navigator
        .share({ text, url })
        .then(() => trackEvent({ name: "invite_shared", kind: "top", via: "native" }))
        .catch((error: unknown) => {
          // Closing the share sheet rejects too; only a real failure is worth a message.
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            reportAndToast(error, m.top_invite_failed(), "Could not share the top page invite")
          }
        })
      return
    }
    navigator.clipboard
      .writeText(`${text} ${url}`)
      .then(() => {
        toast.success(m.top_invite_copied())
        trackEvent({ name: "invite_shared", kind: "top", via: "copy_message" })
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.top_invite_failed(), "Could not copy the top page invite")
      )
  }

  return (
    <Button variant={variant} size="sm" onClick={invite}>
      <UserPlus aria-hidden />
      {m.top_invite()}
    </Button>
  )
}
