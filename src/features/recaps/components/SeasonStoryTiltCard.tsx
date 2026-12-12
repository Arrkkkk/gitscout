import type { ReactNode } from "react"

import { cn } from "cn"

export type SeasonStoryIdle = "sway" | "float" | "breathe" | "bob" | "wobble" | "drift" | "pulse"

/**
 * A small dark card laid on a story screen at a slight angle, arriving once the screen's chart has played:
 * the contributions screen's comparison, the weekday split and the other screens' side facts share it.
 */
export function SeasonStoryTiltCard({
  label,
  tilt = "left",
  align = "start",
  delay,
  idle,
  className,
  children
}: {
  /** The small caption on top; left out when the card says it inline. */
  label?: string
  /** Which way the card leans, so two cards on one screen read as a loose stack. */
  tilt?: "left" | "right"
  /** Which side of the screen the card keeps to. */
  align?: "start" | "end"
  /** When the card rises, in ms; several cards on one screen arrive one after another. */
  delay?: number
  /** The slow loop the card keeps once it has risen; each card on a screen gets its own. */
  idle?: SeasonStoryIdle
  className?: string
  children: ReactNode
}) {
  return (
    <div
      style={delay === undefined ? undefined : { "--card-delay": `${delay}ms` }}
      data-idle={idle}
      className={cn(
        "season-story-after-chart flex flex-col gap-2 rounded-2xl px-4 py-3",
        align === "start" ? "self-start" : "self-end",
        tilt === "left" ? "season-story-growth" : "season-story-split",
        className
      )}
    >
      {label ? (
        <span className="font-mono text-[11px] font-semibold tracking-widest text-white/60 uppercase">
          {label}
        </span>
      ) : null}
      {children}
    </div>
  )
}
