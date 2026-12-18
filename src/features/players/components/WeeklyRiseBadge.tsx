import { Link } from "@tanstack/react-router"
import { ArrowUp } from "lucide-react"

import type { PlayerDetail } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

type WeeklyRiseBadgeProps = {
  rise: NonNullable<PlayerDetail["weeklyRise"]>
}

/** The week's gain under the profile's rank, styled like the risers page badge and linking to it. */
export function WeeklyRiseBadge({ rise: { before, after } }: WeeklyRiseBadgeProps) {
  const gain = after - before

  return (
    <Link
      to="/{-$lang}/risers"
      params={{ lang: getLangParam() }}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_weekly_rise" })}
      aria-label={m.profile_rise_label({ gain, before, after })}
      className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 py-1 ps-1 pe-3 text-xs text-emerald-800 ring-1 ring-emerald-500/30 transition-colors outline-none hover:bg-emerald-500/20 focus-visible:ring-[3px] focus-visible:ring-ring dark:text-emerald-300"
    >
      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-sm font-bold tabular-nums">
        <ArrowUp aria-hidden className="size-3.5" strokeWidth={3} />
        {gain}
      </span>
      <span>{m.profile_rise()}</span>
      <span className="font-mono tabular-nums opacity-80">
        {before} → {after}
      </span>
    </Link>
  )
}
