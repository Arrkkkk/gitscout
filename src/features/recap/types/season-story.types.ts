import type { ReactNode } from "react"

export type SeasonStoryActions = {
  /** The share button that leads the finale. */
  share: ReactNode
  /** Set while the story waits on its first screen; the opening screen shows a button that starts it. */
  start?: () => void
}

/**
 * How a piece of a story screen arrives, so screens don't all rise from below the same way: from the left
 * or right with a spring, up from the bottom edge, tipping down, dropping in and bouncing, slamming down
 * from large, zooming out of a blur, uncovered from below, fading in, meeting from both edges ("clash"), or growing in place with a small bounce ("pop"). "none" keeps a wrapper still while its children move on their own.
 */
export type StoryEnter =
  | "left"
  | "right"
  | "below"
  | "flip"
  | "drop"
  | "slam"
  | "zoom"
  | "reveal"
  | "fade"
  | "clash"
  | "pop"
  | "none"
