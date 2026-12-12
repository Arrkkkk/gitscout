import { useSteppedCount } from "@/hooks/use-stepped-count"

type CountUpOptions = {
  /** Wait before the first increment; so the cards' entrance can finish. */
  delay?: number
  /** Time between steps. */
  step?: number
}

/**
 * Counts from 0 to the target one by one (0, 1, 2…). With reduced-motion preference the result shows directly.
 * The counter is kept in sync with a timer; if the target changes, the component must be remounted with `key`.
 */
export function useCountUp(target: number, { delay = 450, step = 200 }: CountUpOptions = {}) {
  return useSteppedCount(target, { delay, step })
}
