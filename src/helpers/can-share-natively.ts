/**
 * Whether to hand sharing to the system share sheet. Desktop browsers have `navigator.share` too, but their
 * sheet looks nothing like the site, so only touch devices get it; everyone else gets the site's own menu.
 */
export function canShareNatively(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof matchMedia === "function" &&
    matchMedia("(pointer: coarse)").matches
  )
}
