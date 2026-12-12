import type { ReactNode } from "react"

import { cn } from "cn"

/**
 * A part of a screen. On a portrait frame each part has its own band (words, visual, foot), so every
 * screen's words and pictures start at the same height; on a landscape frame the lead and the tail stack on the left, the visual fills the
 * right. A lead `alone` takes the whole width.
 */
export function SeasonStoryPart({
  children,
  kind,
  alone,
  deep,
  className
}: {
  children: ReactNode
  kind: "lead" | "visual" | "tail"
  alone?: boolean
  /** A visual on a screen without a tail, reaching down into the foot band too. */
  deep?: boolean
  className?: string
}) {
  return (
    <div
      data-part={kind}
      data-alone={alone || undefined}
      data-deep={deep || undefined}
      className={cn("season-story-part", className)}
    >
      {children}
    </div>
  )
}
