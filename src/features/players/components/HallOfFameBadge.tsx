import { Link } from "@tanstack/react-router"
import { Crown } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

/** Shown under a creator's card on their profile; links to the Hall of Fame page that features it. */
export function HallOfFameBadge() {
  return (
    <Link
      to="/{-$lang}/hall-of-fame"
      params={{ lang: getLangParam() }}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_hall_of_fame" })}
      className="inline-flex min-h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <Crown aria-hidden className="size-3.5 text-amber-400" />
      {m.nav_hall_of_fame()}
    </Link>
  )
}
