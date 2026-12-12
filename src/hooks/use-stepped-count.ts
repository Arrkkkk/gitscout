import { useEffect, useState } from "react"

import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

type SteppedCountOptions = {
  /** Wait before the first step. */
  delay: number
  /** Time before the step after `index`: a fixed number, or a stable function (module-level, never inline). */
  step: number | ((index: number, target: number) => number)
}

/**
 * Counts 0, 1, 2… up to `target`, one timer per step. With `target` 0 or below nothing runs. Reduced motion
 * shows the target right away.
 */
export function useSteppedCount(target: number, { delay, step }: SteppedCountOptions): number {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (target <= 0) return
    const reduce = prefersReducedMotion()
    let current = 0
    let timer = 0
    const tick = () => {
      current = reduce ? target : current + 1
      setValue(current)
      if (current < target) {
        timer = window.setTimeout(tick, typeof step === "number" ? step : step(current, target))
      }
    }
    timer = window.setTimeout(tick, reduce ? 0 : delay)
    return () => window.clearTimeout(timer)
  }, [target, delay, step])

  return value
}
