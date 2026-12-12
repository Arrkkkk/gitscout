import { ArrowDown, ArrowUp } from "lucide-react"
import { cn } from "cn"

import { number } from "@/helpers/player-text"

import * as m from "@/paraglide/messages.js"

type RankChangeBadgeProps = {
  /** Places moved since last week, up is positive and never zero. */
  change: number
}

/** A small arrow and number under the rank; new and unmoved rows show nothing, so movement stands out. */
export function RankChangeBadge({ change }: RankChangeBadgeProps) {
  const up = change > 0
  const count = number(Math.abs(change))
  const label = up ? m.change_up({ count }) : m.change_down({ count })
  const Arrow = up ? ArrowUp : ArrowDown
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-px align-middle font-mono text-[10px] leading-none font-semibold whitespace-nowrap tabular-nums",
        up ? "text-success" : "text-destructive"
      )}
    >
      <Arrow aria-hidden className="size-2.5" strokeWidth={3} />
      <span aria-hidden>{count}</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}
