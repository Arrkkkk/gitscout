import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight, History, Snowflake } from "lucide-react"
import { cn } from "cn"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { getLangParam } from "@/helpers/localized-url"
import { historyAnnounced } from "@/helpers/year-end"

import * as m from "@/paraglide/messages.js"

const PILL =
  "group items-center gap-2 self-start rounded-full bg-card py-1 ps-1 pe-3 text-sm ring-1 ring-border transition-colors outline-none hover:ring-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring"

/**
 * December's announcement above the hero title; sits in the space the title already leaves above it. For a
 * month after a year's card is kept, a signed-in visitor sees that instead. The swap reads the signed-in hint
 * on `<html>`, so the server draws both and the right one shows from the first paint.
 */
export function HeroRecapPill() {
  const lang = getLangParam()
  const kept = historyAnnounced(new Date())

  return (
    <>
      <Link
        to="/{-$lang}/recap"
        params={{ lang }}
        state={{ recapEntry: "hero" }}
        className={cn(PILL, "inline-flex", kept !== null && "in-data-signed-in:hidden")}
      >
        <PillBody icon={<Snowflake aria-hidden className="size-3" />}>
          {m.home_recap_pill({ year: RECAP_YEAR })}
        </PillBody>
      </Link>
      {kept !== null ? (
        <Link
          to="/{-$lang}/history"
          params={{ lang }}
          className={cn(PILL, "hidden in-data-signed-in:inline-flex")}
        >
          <PillBody icon={<History aria-hidden className="size-3" />}>
            {m.home_history_pill({ year: String(kept) })}
          </PillBody>
        </Link>
      ) : null}
    </>
  )
}

function PillBody({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
        {icon}
        {m.nav_new()}
      </span>
      {children}
      <ArrowRight
        aria-hidden
        className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
      />
    </>
  )
}
