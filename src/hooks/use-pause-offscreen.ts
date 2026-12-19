import { useEffect, useRef } from "react"

/**
 * Marks the element with `data-paused` while it is off screen, so CSS can pause its looping animations.
 * An attribute instead of state: toggling it re-renders nothing. An element may render `data-paused` itself so
 * the loop stays still until the first check finds it on screen.
 */
export function usePauseOffscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const element = ref.current
    // Missing in jsdom and very old browsers; the loop then simply keeps running.
    if (!element || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return
      element.toggleAttribute("data-paused", !entry.isIntersecting)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return ref
}
