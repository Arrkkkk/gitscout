export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/** False where the preference can't be read: on the server, and in jsdom, which has no `matchMedia`. */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia(REDUCED_MOTION_QUERY).matches
}
