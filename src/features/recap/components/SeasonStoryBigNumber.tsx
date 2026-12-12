import type { ReactNode } from "react"

import { cn } from "cn"

import { storyFigureSize } from "@/helpers/season/season-story"

import { step } from "@/features/recap/helpers/season-story-step"
import type { StoryEnter } from "@/features/recap/types/season-story.types"

/** As large as the frame allows: a short number fills the width, a long one shrinks to fit. */
export function SeasonStoryBigNumber({
  children,
  index,
  text,
  className,
  enter
}: {
  children: ReactNode
  index: number
  /** The number as printed, which sets its size. */
  text: string
  className?: string
  enter?: StoryEnter
}) {
  return (
    <p
      style={{
        ...step(index),
        fontSize: `min(${storyFigureSize(text)}cqw, 15rem, var(--story-figure-max, 15rem))`
      }}
      data-enter={enter}
      className={cn("season-share-headline -mb-2 whitespace-nowrap tabular-nums", className)}
    >
      {children}
    </p>
  )
}
