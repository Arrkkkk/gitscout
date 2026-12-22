import type { AnimationEvent, FocusEvent, PointerEvent } from "react"
import { useState } from "react"

/** The last part of the logo's animation to finish (see `site-logo` in tailwind.css). */
const LAST_ANIMATION = "site-logo-blink"

/**
 * Props for a `site-logo` link. CSS `:hover` alone would cut the animation when the pointer leaves and restart it on
 * every return, so a started run is kept in state until it ends.
 */
export function useLogoPlay() {
  const [isPlaying, setIsPlaying] = useState(false)

  return {
    "data-playing": isPlaying || undefined,
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") setIsPlaying(true)
    },
    onFocus: (event: FocusEvent) => {
      if (event.currentTarget.matches(":focus-visible")) setIsPlaying(true)
    },
    onAnimationEnd: (event: AnimationEvent) => {
      if (event.animationName === LAST_ANIMATION) setIsPlaying(false)
    }
  }
}
