import type { ReactNode } from "react"

import { cn } from "cn"

import { step } from "@/features/recap/helpers/season-story-step"
import type { StoryEnter } from "@/features/recap/types/season-story.types"

export function SeasonStoryFacts({
  children,
  index,
  enter,
  className
}: {
  children: ReactNode
  index: number
  enter?: StoryEnter
  className?: string
}) {
  return (
    <ul
      style={step(index)}
      data-enter={enter}
      className={cn("flex flex-col gap-1 text-[17px] text-(--ink-soft)", className)}
    >
      {children}
    </ul>
  )
}
