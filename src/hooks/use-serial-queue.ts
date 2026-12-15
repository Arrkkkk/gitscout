import { useRef } from "react"

/**
 * Runs async jobs one at a time, in the order they were added, for saves the screen shows as done before they
 * land: a quick second save then reaches the server after the first, never beside it. A job runs even when the
 * one before it failed; that failure belongs to its own caller.
 */
export function useSerialQueue() {
  const tail = useRef<Promise<unknown>>(Promise.resolve())

  return <TResult>(job: () => Promise<TResult>): Promise<TResult> => {
    const run = tail.current.then(job, job)
    tail.current = run
    return run
  }
}
