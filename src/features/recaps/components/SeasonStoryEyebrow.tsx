import type { ReactNode } from "react"

import { step } from "@/features/recaps/helpers/season-story-step"
import type { StoryEnter } from "@/features/recaps/types/season-story.types"

export function SeasonStoryEyebrow({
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
      className="font-mono text-base font-semibold text-(--mark)"
    >
      {children}
    </p>
  )
}
