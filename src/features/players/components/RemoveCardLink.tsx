import { Link } from "@tanstack/react-router"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

/** Under a "get your card" call: for anyone who'd rather not be listed, the privacy page's removal note. */
export function RemoveCardLink() {
  return (
    <Link
      to="/{-$lang}/privacy"
      params={{ lang: getLangParam() }}
      hash="remove-card"
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_remove_card" })}
      className="mx-auto inline-flex min-h-6 items-center rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {m.remove_card_link()}
    </Link>
  )
}
