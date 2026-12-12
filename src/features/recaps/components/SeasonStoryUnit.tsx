import type { ReactNode } from "react"

import { step } from "@/features/recaps/helpers/season-story-step"
import type { StoryEnter } from "@/features/recaps/types/season-story.types"

export function SeasonStoryUnit({
  children,
  index,
  enter
}: {
  children: ReactNode
  index: number
  enter?: StoryEnter
}) {
  return (
    <p
      style={step(index)}
      data-enter={enter}
      className="season-share-headline text-[clamp(1.75rem,9cqw,3rem)]"
    >
      {children}
    </p>
  )
}
