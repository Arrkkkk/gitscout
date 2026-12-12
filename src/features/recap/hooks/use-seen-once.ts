import { useEffect, useRef } from "react"

/**
 * Marks the element with `data-seen` the first time it comes on screen, so CSS can hold its one-off animations
 * until then. An attribute instead of state: setting it re-renders nothing.
 */
export function useSeenOnce<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    // Missing in jsdom and very old browsers; the animations then simply play at once.
    if (typeof IntersectionObserver === "undefined") {
      element.setAttribute("data-seen", "")
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        element.setAttribute("data-seen", "")
        observer.disconnect()
      },
      { threshold: 0.25 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return ref
}
