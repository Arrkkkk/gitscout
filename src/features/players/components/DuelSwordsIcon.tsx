import { Sword, Swords } from "lucide-react"
import { cn } from "cn"

import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

/** The last animation of a swing: the crossed swords fading back in. */
const SWING_END = "season-sword-in"

/**
 * Starts a swing on the icon's `.duel-trigger` when the pointer enters it or keyboard focus reaches it, and
 * lets a started swing finish: entering again mid-swing doesn't restart it.
 */
function attachSwing(node: HTMLSpanElement | null) {
  const trigger = node?.closest<HTMLElement>(".duel-trigger")
  if (!trigger) return
  const start = (event: Event) => {
    if (event.type === "focusin" && !trigger.matches(":focus-visible")) return
    if (prefersReducedMotion()) return
    trigger.dataset.swinging = ""
  }
  const end = (event: AnimationEvent) => {
    if (event.animationName === SWING_END) delete trigger.dataset.swinging
  }
  trigger.addEventListener("pointerenter", start)
  trigger.addEventListener("focusin", start)
  trigger.addEventListener("animationend", end)
  return () => {
    trigger.removeEventListener("pointerenter", start)
    trigger.removeEventListener("focusin", start)
    trigger.removeEventListener("animationend", end)
  }
}

/**
 * The crossed swords on a duel button. Inside a `.duel-trigger`, hovering or focusing it swings a blade in
 * from each side to clash in the middle before the crossed swords return, as on the recap's rival screen.
 */
export function DuelSwordsIcon({ className }: { className?: string }) {
  return (
    <span
      ref={attachSwing}
      aria-hidden
      className={cn("relative inline-block size-4 shrink-0", className)}
    >
      <Sword data-side="left" className="duel-sword absolute inset-0 size-full" />
      <Sword data-side="right" className="duel-sword absolute inset-0 size-full" />
      <Swords className="duel-swords absolute inset-0 size-full" />
    </span>
  )
}
