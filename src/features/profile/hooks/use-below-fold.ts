import { useEffect, useRef, useState } from "react"

/**
 * Whether the element is still below the screen. Once it has been seen, it never counts as below again, so
 * whatever stands in for it doesn't come back after the person has scrolled past.
 */
export function useBelowFold<T extends Element>() {
  const ref = useRef<T>(null)
  const [below, setBelow] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return
      const waiting = !entry.isIntersecting && entry.boundingClientRect.top > 0
      setBelow(waiting)
      if (!waiting) observer.disconnect()
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, below }
}
