import { Link } from "@tanstack/react-router"
import { ArrowRight, History } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"
import { historyAnnounced } from "@/helpers/year-end"

import * as m from "@/paraglide/messages.js"

/**
 * For a month after a year's card is kept, the announcement above the hero title, in the space the title already
 * leaves above it. Only signed-in visitors have a kept card, so it reads the signed-in hint on `<html>`: the server
 * draws it hidden and it shows from the first paint.
 */
export function HeroHistoryPill() {
  const lang = getLangParam()
  const kept = historyAnnounced(new Date())
  if (kept === null) return null

  return (
    <Link
      to="/{-$lang}/history"
      params={{ lang }}
      className="group hidden items-center gap-2 self-start rounded-full bg-card py-1 ps-1 pe-3 text-sm text-balance ring-1 ring-border transition-colors outline-none hover:ring-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring in-data-signed-in:inline-flex"
    >
      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
        <History aria-hidden className="size-3" />
        {m.nav_new()}
      </span>
      {m.home_history_pill({ year: String(kept) })}
      <ArrowRight
        aria-hidden
        className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
      />
    </Link>
  )
}
